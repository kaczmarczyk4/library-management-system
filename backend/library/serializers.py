import secrets
import io
from django.core.files.base import ContentFile
from PIL import Image, ImageOps
from django.db import transaction
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta

from .models import (
    Author,
    Book,
    BookCopy,
    Reservation,
    Loan,
    Fine,
    UserBlock,
    SystemSettings,
    SystemLog,
)

User = get_user_model()


# ==================== USER SERIALIZERS ====================


class UserListSerializer(serializers.ModelSerializer):
    role_display = serializers.CharField(source="get_role_display", read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "role",
            "role_display",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "username", "created_at"]


class UserDetailSerializer(serializers.ModelSerializer):
    role_display = serializers.CharField(source="get_role_display", read_only=True)
    active_loans_count = serializers.SerializerMethodField()
    active_reservations_count = serializers.SerializerMethodField()
    active_block = serializers.SerializerMethodField()
    unpaid_fines_total = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "role",
            "role_display",
            "is_active",
            "active_loans_count",
            "active_reservations_count",
            "active_block",
            "unpaid_fines_total",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "username", "created_at", "updated_at"]

    def get_active_loans_count(self, obj):
        return obj.loans.filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE]
        ).count()

    def get_active_reservations_count(self, obj):
        return obj.reservations.filter(status=Reservation.Status.ACTIVE).count()

    def get_active_block(self, obj):
        block = (
            obj.blocks.filter(blocked_until__gt=timezone.now())
            .order_by("-blocked_until")
            .first()
        )
        if not block:
            return None
        return {
            "reason": block.get_reason_display(),
            "blocked_until": block.blocked_until,
        }

    def get_unpaid_fines_total(self, obj):
        fines = Fine.objects.filter(loan__user=obj, paid_at__isnull=True)
        return sum(fine.amount for fine in fines)


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = ["id", "username", "password", "first_name", "last_name", "role"]
        read_only_fields = ["id", "username"]

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        user = User(**validated_data)

        if password:
            user.set_password(password)
        else:
            temp_password = secrets.token_urlsafe(6)
            user.set_password(temp_password)

        user.save()
        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["first_name", "last_name", "is_active"]


class PasswordResetSerializer(serializers.Serializer):
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_new_password(self, value):
        if len(value) < 8:
            raise serializers.ValidationError(
                "The password must be at least 8 characters long."
            )
        return value


class PasswordChangeSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_old_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Incorrect old password.")
        return value


# ==================== AUTHOR SERIALIZERS ====================


class AuthorSerializer(serializers.ModelSerializer):
    books_count = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Author
        fields = [
            "id",
            "full_name",
            "open_library_author_id",
            "books_count",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def get_books_count(self, obj):
        return obj.books.count()


class AuthorSimpleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Author
        fields = ["id", "full_name", "open_library_author_id"]
        read_only_fields = ["id"]


# ==================== BOOK SERIALIZERS ====================

MAX_COVER_SIZE = 5 * 1024 * 1024
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}


def process_cover_image(uploaded_file, *, book_id: int, size_label: str = "L"):
    if uploaded_file.size > MAX_COVER_SIZE:
        raise serializers.ValidationError("Cover image must be at most 5 MB.")

    try:
        image = Image.open(uploaded_file)
    except Exception:
        raise serializers.ValidationError("Uploaded file is not a valid image.")

    if image.format not in ALLOWED_IMAGE_FORMATS:
        raise serializers.ValidationError("Allowed image types: JPG, PNG, WEBP.")

    image = ImageOps.exif_transpose(image)

    if image.mode in ("RGBA", "LA") or (
        image.mode == "P" and "transparency" in image.info
    ):
        bg = Image.new("RGB", image.size, (255, 255, 255))
        bg.paste(image.convert("RGBA"), mask=image.convert("RGBA").split()[-1])
        image = bg
    else:
        image = image.convert("RGB")

    max_width, max_height = 800, 1200
    image.thumbnail((max_width, max_height))

    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", quality=85, optimize=True, progressive=True)
    buffer.seek(0)

    filename = f"book_{book_id}_cover_{size_label}.jpg"
    return ContentFile(buffer.read(), name=filename)


class BookListSerializer(serializers.ModelSerializer):
    authors = AuthorSimpleSerializer(many=True, read_only=True)
    genre_display = serializers.CharField(source="get_genre_display", read_only=True)
    available_copies = serializers.IntegerField(
        source="available_copies_count", read_only=True
    )
    total_copies = serializers.IntegerField(source="total_copies_count", read_only=True)

    cover_url = serializers.SerializerMethodField()

    class Meta:
        model = Book
        fields = [
            "id",
            "catalog_number",
            "title",
            "authors",
            "isbn_10",
            "isbn_13",
            "publication_year",
            "authors_text",
            "genre",
            "genre_display",
            "open_library_cover_id",
            "cover_image",
            "cover_url",
            "available_copies",
            "total_copies",
        ]
        read_only_fields = ["id", "catalog_number"]

    def get_cover_url(self, obj):
        request = self.context.get("request")

        if obj.cover_image:
            url = obj.cover_image.url
        elif getattr(obj, "open_library_cover_id", None):
            url = (
                f"https://covers.openlibrary.org/b/id/{obj.open_library_cover_id}-L.jpg"
            )
        else:
            return None

        if request:
            return request.build_absolute_uri(url)
        return url


class BookDetailSerializer(serializers.ModelSerializer):
    authors = AuthorSimpleSerializer(many=True, read_only=True)
    author_ids = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Author.objects.all(),
        source="authors",
        write_only=True,
        required=False,
    )
    genre_display = serializers.CharField(source="get_genre_display", read_only=True)
    available_copies = serializers.IntegerField(
        source="available_copies_count", read_only=True
    )
    total_copies = serializers.IntegerField(source="total_copies_count", read_only=True)
    created_by_username = serializers.CharField(
        source="created_by.username", read_only=True
    )

    cover_url = serializers.SerializerMethodField()

    class Meta:
        model = Book
        fields = [
            "id",
            "catalog_number",
            "open_library_book_id",
            "isbn_10",
            "isbn_13",
            "title",
            "authors",
            "author_ids",
            "authors_text",
            "publication_year",
            "genre",
            "genre_display",
            "open_library_cover_id",
            "cover_image",
            "cover_url",
            "available_copies",
            "total_copies",
            "created_by",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "catalog_number",
            "created_by",
            "created_at",
            "updated_at",
        ]

    def get_cover_url(self, obj):
        request = self.context.get("request")

        if obj.cover_image:
            url = obj.cover_image.url
        elif getattr(obj, "open_library_cover_id", None):
            url = (
                f"https://covers.openlibrary.org/b/id/{obj.open_library_cover_id}-L.jpg"
            )
        else:
            return None

        if request:
            return request.build_absolute_uri(url)
        return url

    def validate(self, data):
        title = data.get("title")
        if self.instance and "title" not in data:
            return data
        if not title:
            raise serializers.ValidationError("The book title is required.")
        return data

    def update(self, instance, validated_data):
        cover = validated_data.pop("cover_image", None)
        instance = super().update(instance, validated_data)

        if cover:
            processed = process_cover_image(cover, book_id=instance.id, size_label="L")
            instance.cover_image.save(processed.name, processed, save=True)

        return instance


class BookCreateSerializer(serializers.ModelSerializer):
    author_ids = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Author.objects.all(), source="authors", required=False
    )
    copies_count = serializers.IntegerField(write_only=True, min_value=1, default=1)

    class Meta:
        model = Book
        fields = [
            "catalog_number",
            "open_library_book_id",
            "isbn_10",
            "isbn_13",
            "title",
            "author_ids",
            "authors_text",
            "publication_year",
            "genre",
            "open_library_cover_id",
            "cover_image",
            "copies_count",
        ]
        read_only_fields = ["catalog_number"]

    def create(self, validated_data):
        copies_count = validated_data.pop("copies_count", 1)
        authors = validated_data.pop("authors", [])

        cover = validated_data.pop("cover_image", None)

        with transaction.atomic():
            book = Book.objects.create(catalog_number="", **validated_data)
            book.authors.set(authors)

            if cover:
                processed = process_cover_image(cover, book_id=book.id, size_label="L")
                book.cover_image.save(processed.name, processed, save=True)

            for _ in range(copies_count):
                BookCopy.objects.create(book=book, inventory_number="")

        return book


# ==================== BOOK COPY SERIALIZERS ====================


class BookCopyListSerializer(serializers.ModelSerializer):
    book_title = serializers.CharField(source="book.title", read_only=True)
    book_catalog_number = serializers.CharField(
        source="book.catalog_number", read_only=True
    )
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = BookCopy
        fields = [
            "id",
            "inventory_number",
            "book",
            "book_title",
            "book_catalog_number",
            "status",
            "status_display",
            "created_at",
        ]
        read_only_fields = ["id", "inventory_number", "created_at"]


class BookCopyDetailSerializer(serializers.ModelSerializer):
    book = BookListSerializer(read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    current_loan = serializers.SerializerMethodField()

    class Meta:
        model = BookCopy
        fields = [
            "id",
            "inventory_number",
            "book",
            "status",
            "status_display",
            "current_loan",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "inventory_number", "created_at", "updated_at"]

    def get_current_loan(self, obj):
        try:
            loan = obj.loans.get(status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE])
            return {
                "user_username": loan.user.username,
                "borrowed_at": loan.borrowed_at,
                "due_date": loan.due_date,
                "is_overdue": loan.is_overdue,
            }
        except Loan.DoesNotExist:
            return None


# ==================== RESERVATION SERIALIZERS ====================


class ReservationListSerializer(serializers.ModelSerializer):
    user_username = serializers.CharField(source="user.username", read_only=True)
    book_title = serializers.CharField(source="book.title", read_only=True)
    book_catalog_number = serializers.CharField(
        source="book.catalog_number", read_only=True
    )
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    is_expired = serializers.BooleanField(read_only=True)
    book_copy_inventory_number = serializers.CharField(
        source="book_copy.inventory_number", read_only=True
    )

    class Meta:
        model = Reservation
        fields = [
            "id",
            "user",
            "user_username",
            "book",
            "book_title",
            "book_catalog_number",
            "status",
            "status_display",
            "reserved_at",
            "expires_at",
            "is_expired",
            "book_copy_inventory_number",
        ]
        read_only_fields = ["id", "reserved_at"]


class ReservationDetailSerializer(serializers.ModelSerializer):
    user = UserListSerializer(read_only=True)
    book = BookListSerializer(read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    book_copy = BookCopyListSerializer(read_only=True)

    class Meta:
        model = Reservation
        fields = [
            "id",
            "user",
            "book",
            "status",
            "status_display",
            "reserved_at",
            "expires_at",
            "completed_at",
            "cancelled_at",
            "book_copy",
        ]
        read_only_fields = ["id", "reserved_at", "completed_at", "cancelled_at"]


class ReservationCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Reservation
        fields = ["book"]

    def validate(self, data):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            raise serializers.ValidationError(
                "The user must be logged in to place a reservation."
            )

        user = request.user
        book = data.get("book")

        if not user.is_reader:
            raise serializers.ValidationError("Only a reader can create reservations.")

        if Reservation.objects.filter(
            user=user, book=book, status=Reservation.Status.ACTIVE
        ).exists():
            raise serializers.ValidationError(
                "You already have an active reservation for this book."
            )

        if Loan.objects.filter(
            user=user,
            book_copy__book=book,
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE],
        ).exists():
            raise serializers.ValidationError(
                "You already have a borrowed copy of this book."
            )

        available_copy = BookCopy.objects.filter(
            book=book,
            status=BookCopy.Status.AVAILABLE,
        ).first()

        if not available_copy:
            raise serializers.ValidationError("No available copies for reservation.")

        settings = SystemSettings.get_settings()
        active_loans = user.loans.filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE]
        ).count()
        active_reservations = user.reservations.filter(
            status=Reservation.Status.ACTIVE
        ).count()

        if active_loans + active_reservations >= settings.max_loans_per_user:
            raise serializers.ValidationError(
                f"The limit of loans and reservations has been reached ({settings.max_loans_per_user})."
            )

        has_overdue_loans = user.loans.filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE],
            due_date__lt=timezone.now(),
        ).exists()
        if has_overdue_loans:
            raise serializers.ValidationError(
                "You have overdue loans. You cannot make new reservations."
            )

        if user.blocks.filter(blocked_until__gt=timezone.now()).exists():
            raise serializers.ValidationError(
                "Your account is blocked. You cannot make reservations."
            )

        data["book_copy"] = available_copy
        return data

    def create(self, validated_data):
        request = self.context.get("request")
        user = request.user

        settings = SystemSettings.get_settings()
        expires_at = timezone.now() + timedelta(days=settings.reservation_expiry_days)

        book = validated_data["book"]
        book_copy = validated_data["book_copy"]

        with transaction.atomic():
            reservation = Reservation.objects.create(
                user=user,
                book=book,
                book_copy=book_copy,
                expires_at=expires_at,
                status=Reservation.Status.ACTIVE,
            )

            book_copy.status = BookCopy.Status.RESERVED
            book_copy.save()

            SystemLog.log(
                action=SystemLog.Action.RESERVATION_CREATED,
                performed_by=user,
                target_user=user,
            )

        return reservation


# ==================== LOAN SERIALIZERS ====================


class LoanListSerializer(serializers.ModelSerializer):
    user_username = serializers.CharField(source="user.username", read_only=True)
    book_title = serializers.CharField(source="book_copy.book.title", read_only=True)
    book_catalog_number = serializers.CharField(
        source="book_copy.book.catalog_number", read_only=True
    )
    inventory_number = serializers.CharField(
        source="book_copy.inventory_number", read_only=True
    )
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    librarian_username = serializers.CharField(
        source="librarian.username", read_only=True
    )
    days_overdue = serializers.IntegerField(read_only=True)

    class Meta:
        model = Loan
        fields = [
            "id",
            "user",
            "user_username",
            "book_copy",
            "book_title",
            "book_catalog_number",
            "inventory_number",
            "borrowed_at",
            "due_date",
            "returned_at",
            "status",
            "status_display",
            "days_overdue",
            "librarian",
            "librarian_username",
        ]
        read_only_fields = ["id", "borrowed_at"]


class LoanDetailSerializer(serializers.ModelSerializer):
    user = UserListSerializer(read_only=True)
    book_copy = BookCopyDetailSerializer(read_only=True)
    librarian = UserListSerializer(read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    days_overdue = serializers.IntegerField(read_only=True)
    fine_details = serializers.SerializerMethodField()

    class Meta:
        model = Loan
        fields = [
            "id",
            "reservation",
            "user",
            "book_copy",
            "borrowed_at",
            "due_date",
            "returned_at",
            "status",
            "status_display",
            "days_overdue",
            "librarian",
            "fine_details",
        ]
        read_only_fields = ["id", "borrowed_at"]

    def get_fine_details(self, obj):
        try:
            fine = obj.fine
            return {
                "amount": fine.amount,
                "days_overdue": fine.days_overdue,
                "is_paid": fine.is_paid,
                "paid_at": fine.paid_at,
            }
        except Fine.DoesNotExist:
            return None


class LoanCreateSerializer(serializers.Serializer):
    user = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())
    book_copy = serializers.PrimaryKeyRelatedField(queryset=BookCopy.objects.all())
    reservation = serializers.PrimaryKeyRelatedField(
        queryset=Reservation.objects.all(), required=False, allow_null=True
    )

    def validate(self, data):
        user = data.get("user")
        book_copy = data.get("book_copy")
        reservation = data.get("reservation")

        if reservation:
            if reservation.user != user:
                raise serializers.ValidationError(
                    "The reservation does not belong to this user."
                )

            if reservation.book != book_copy.book:
                raise serializers.ValidationError(
                    "The reservation concerns a different book."
                )

            if not reservation.is_active:
                raise serializers.ValidationError("The reservation is not active.")

            if reservation.book_copy and reservation.book_copy != book_copy:
                raise serializers.ValidationError(
                    "The reservation is for a different copy of this book."
                )

            if book_copy.status not in [
                BookCopy.Status.AVAILABLE,
                BookCopy.Status.RESERVED,
            ]:
                raise serializers.ValidationError(
                    "The copy is not available for borrowing."
                )
        else:
            if not book_copy.is_available:
                raise serializers.ValidationError(
                    "The copy is not available for borrowing."
                )

        if user.blocks.filter(blocked_until__gt=timezone.now()).exists():
            raise serializers.ValidationError(
                "The user is blocked and cannot borrow books."
            )

        settings = SystemSettings.get_settings()
        active_loans = user.loans.filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE]
        ).count()

        if active_loans >= settings.max_loans_per_user:
            raise serializers.ValidationError(
                f"The user has reached the maximum number of borrowings ({settings.max_loans_per_user})."
            )

        has_overdue_loans = user.loans.filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE],
            due_date__lt=timezone.now(),
        ).exists()
        if has_overdue_loans:
            raise serializers.ValidationError(
                "The user has overdue loans and cannot borrow more books."
            )

        return data

    def create(self, validated_data):
        user = validated_data["user"]
        book_copy = validated_data["book_copy"]
        reservation = validated_data.get("reservation")
        librarian = (
            self.context.get("request").user if self.context.get("request") else None
        )

        settings = SystemSettings.get_settings()
        due_date = timezone.now() + timedelta(days=settings.max_loan_days)

        with transaction.atomic():
            loan = Loan.objects.create(
                user=user,
                book_copy=book_copy,
                reservation=reservation,
                due_date=due_date,
                librarian=librarian,
                status=Loan.Status.ACTIVE,
            )

            book_copy.status = BookCopy.Status.BORROWED
            book_copy.save()

            if reservation:
                reservation.status = Reservation.Status.COMPLETED
                reservation.completed_at = timezone.now()
                reservation.save()

            SystemLog.log(
                action=SystemLog.Action.LOAN_CREATED,
                performed_by=librarian,
                target_user=user,
            )

        return loan


class LoanReturnSerializer(serializers.Serializer):
    loan = serializers.PrimaryKeyRelatedField(queryset=Loan.objects.all())

    def validate_loan(self, value):
        if value.status == Loan.Status.RETURNED:
            raise serializers.ValidationError(
                "This borrowing has already been returned."
            )
        return value

    def save(self):
        loan = self.validated_data["loan"]
        librarian = (
            self.context.get("request").user if self.context.get("request") else None
        )
        settings = SystemSettings.get_settings()

        now = timezone.now()

        with transaction.atomic():
            loan.returned_at = now
            loan.status = Loan.Status.RETURNED
            loan.save()

            loan.book_copy.status = BookCopy.Status.AVAILABLE
            loan.book_copy.save()

            days_overdue = loan.days_overdue

            if days_overdue > 0 and not Fine.objects.filter(loan=loan).exists():
                fine_amount = settings.fine_per_day * days_overdue

                Fine.objects.create(
                    loan=loan, amount=fine_amount, days_overdue=days_overdue
                )

                blocked_until = now + timedelta(days=settings.block_days_after_overdue)

                UserBlock.objects.create(
                    user=loan.user,
                    reason=UserBlock.Reason.OVERDUE,
                    blocked_from=now,
                    blocked_until=blocked_until,
                    created_by=librarian,
                )

                SystemLog.log(
                    action=SystemLog.Action.USER_BLOCK_CREATED,
                    performed_by=librarian,
                    target_user=loan.user,
                )

                SystemLog.log(
                    action=SystemLog.Action.FINE_IMPOSED,
                    performed_by=librarian,
                    target_user=loan.user,
                )

            SystemLog.log(
                action=SystemLog.Action.LOAN_RETURNED,
                performed_by=librarian,
                target_user=loan.user,
            )

        return loan


# ==================== FINE SERIALIZERS ====================


class FineSerializer(serializers.ModelSerializer):
    user_username = serializers.CharField(source="loan.user.username", read_only=True)
    book_title = serializers.CharField(
        source="loan.book_copy.book.title", read_only=True
    )
    paid_to_librarian_username = serializers.CharField(
        source="paid_to_librarian.username", read_only=True
    )

    is_paid = serializers.BooleanField(read_only=True)

    class Meta:
        model = Fine
        fields = [
            "id",
            "loan",
            "user_username",
            "book_title",
            "amount",
            "days_overdue",
            "is_paid",
            "paid_at",
            "paid_to_librarian",
            "paid_to_librarian_username",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "loan",
            "amount",
            "days_overdue",
            "is_paid",
            "paid_at",
            "paid_to_librarian",
            "created_at",
        ]


class FinePaymentSerializer(serializers.Serializer):
    fine = serializers.PrimaryKeyRelatedField(queryset=Fine.objects.all())

    def validate_fine(self, value):
        if value.is_paid:
            raise serializers.ValidationError("This fine has already been paid.")
        return value

    def save(self):
        fine = self.validated_data["fine"]
        librarian = (
            self.context.get("request").user if self.context.get("request") else None
        )

        with transaction.atomic():
            fine.paid_at = timezone.now()
            fine.paid_to_librarian = librarian
            fine.save()

            SystemLog.log(
                action=SystemLog.Action.FINE_PAID,
                performed_by=librarian,
                target_user=fine.loan.user,
            )

        return fine


# ==================== USER BLOCK SERIALIZERS ====================


class UserBlockSerializer(serializers.ModelSerializer):
    user_username = serializers.CharField(source="user.username", read_only=True)
    reason_display = serializers.CharField(source="get_reason_display", read_only=True)
    created_by_username = serializers.CharField(
        source="created_by.username", read_only=True
    )

    class Meta:
        model = UserBlock
        fields = [
            "id",
            "user",
            "user_username",
            "reason",
            "reason_display",
            "blocked_from",
            "blocked_until",
            "created_at",
            "created_by",
            "created_by_username",
        ]
        read_only_fields = ["id", "created_at", "created_by"]


# ==================== SYSTEM SETTINGS SERIALIZERS ====================


class SystemSettingsSerializer(serializers.ModelSerializer):
    updated_by_username = serializers.CharField(
        source="updated_by.username", read_only=True
    )

    class Meta:
        model = SystemSettings
        fields = [
            "id",
            "max_loan_days",
            "reservation_expiry_days",
            "max_loans_per_user",
            "block_days_after_overdue",
            "fine_per_day",
            "updated_at",
            "updated_by",
            "updated_by_username",
        ]
        read_only_fields = ["id", "updated_at", "updated_by"]


# ==================== SYSTEM LOG SERIALIZERS ====================


class SystemLogSerializer(serializers.ModelSerializer):
    action_display = serializers.CharField(source="get_action_display", read_only=True)
    performed_by_username = serializers.CharField(
        source="performed_by.username", read_only=True
    )
    target_user_username = serializers.CharField(
        source="target_user.username", read_only=True
    )

    class Meta:
        model = SystemLog
        fields = [
            "id",
            "action",
            "action_display",
            "performed_by",
            "performed_by_username",
            "target_user",
            "target_user_username",
            "timestamp",
        ]
        read_only_fields = fields


# ==================== STATISTICS SERIALIZERS ====================


class PopularBooksSerializer(serializers.Serializer):
    book = BookListSerializer(read_only=True)
    loan_count = serializers.IntegerField(read_only=True)


class UserStatisticsSerializer(serializers.Serializer):
    total_loans = serializers.IntegerField(read_only=True)
    active_loans = serializers.IntegerField(read_only=True)
    overdue_loans = serializers.IntegerField(read_only=True)
    total_fines = serializers.DecimalField(
        max_digits=8, decimal_places=2, read_only=True
    )
    unpaid_fines = serializers.DecimalField(
        max_digits=8, decimal_places=2, read_only=True
    )
