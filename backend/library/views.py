from django.core.files.base import ContentFile
from django.db import transaction
from django.db.models import Count, Q, Sum
from django.utils import timezone
from django.http import HttpResponse
from rest_framework import viewsets, status, permissions, serializers
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from io import BytesIO
from datetime import timedelta
import re
import requests
from django.contrib.auth import authenticate, login, logout
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework.decorators import (
    api_view,
    permission_classes,
    authentication_classes,
)

from .permissions import (
    IsSuperUser,
    IsManager,
    IsLibrarianOrManager,
    IsLibrarian,
    IsReader,
)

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

from .serializers import (
    UserListSerializer,
    UserDetailSerializer,
    UserCreateSerializer,
    UserUpdateSerializer,
    PasswordResetSerializer,
    PasswordChangeSerializer,
    AuthorSerializer,
    AuthorSimpleSerializer,
    BookListSerializer,
    BookDetailSerializer,
    BookCreateSerializer,
    BookCopyListSerializer,
    BookCopyDetailSerializer,
    ReservationListSerializer,
    ReservationDetailSerializer,
    ReservationCreateSerializer,
    LoanListSerializer,
    LoanDetailSerializer,
    LoanCreateSerializer,
    LoanReturnSerializer,
    FineSerializer,
    FinePaymentSerializer,
    UserBlockSerializer,
    SystemSettingsSerializer,
    SystemLogSerializer,
    PopularBooksSerializer,
    UserStatisticsSerializer,
)

from django.contrib.auth import get_user_model

User = get_user_model()


# ==================== USER VIEWS ====================


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = [
        "role",
        "is_active",
        "date_joined",
    ]
    search_fields = [
        "username",
        "first_name",
        "last_name",
        "email",
    ]
    ordering_fields = ["username", "created_at", "role", "date_joined"]

    def get_serializer_class(self):
        if self.action == "list":
            return UserListSerializer
        elif self.action == "create":
            return UserCreateSerializer
        elif self.action in ["update", "partial_update"]:
            return UserUpdateSerializer
        elif self.action == "reset_password":
            return PasswordResetSerializer
        elif self.action == "change_password":
            return PasswordChangeSerializer
        return UserDetailSerializer

    def get_permissions(self):
        if self.action in [
            "create",
            "destroy",
            "update",
            "partial_update",
            "reset_password",
        ]:
            return [IsLibrarianOrManager()]

        if self.action == "change_password":
            return [permissions.IsAuthenticated()]

        if self.action == "me":
            return [permissions.IsAuthenticated()]

        if self.action in ["loans", "reservations", "fines", "blocks", "statistics"]:
            return [permissions.IsAuthenticated()]

        return [IsLibrarianOrManager()]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        if user.is_superuser:
            return queryset

        queryset = queryset.filter(is_staff=False, is_superuser=False)

        if user.is_manager:
            return queryset.filter(role=User.Role.LIBRARIAN)

        if user.is_librarian:
            return queryset.filter(role=User.Role.READER)

        return queryset.filter(pk=user.pk)

    def perform_create(self, serializer):
        user = self.request.user
        role = serializer.validated_data.get("role")

        if user.is_manager and role != User.Role.LIBRARIAN:
            raise serializers.ValidationError(
                "Manager can only create librarian accounts."
            )

        if user.is_librarian and role != User.Role.READER:
            raise serializers.ValidationError(
                "Librarian can only create reader accounts."
            )

        created_user = serializer.save()
        SystemLog.log(
            action=SystemLog.Action.USER_REGISTERED,
            performed_by=user,
            target_user=created_user,
        )

    def perform_destroy(self, instance):
        user = self.request.user

        if instance.is_superuser or instance.is_staff:
            raise serializers.ValidationError(
                "Staff and superuser accounts cannot be deleted via this API."
            )

        if user.is_manager and instance.role != User.Role.LIBRARIAN:
            raise serializers.ValidationError(
                "Manager can only delete librarian accounts."
            )

        if user.is_librarian and instance.role != User.Role.READER:
            raise serializers.ValidationError(
                "Librarian can only delete reader accounts."
            )

        SystemLog.log(
            action=SystemLog.Action.USER_DELETED,
            performed_by=user,
            target_user=instance,
        )
        instance.delete()

    @action(detail=False, methods=["get"])
    def me(self, request):
        serializer = UserDetailSerializer(request.user)
        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def reset_password(self, request, pk=None):
        user = self.get_object()
        serializer = PasswordResetSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user.set_password(serializer.validated_data["new_password"])
        user.save()

        return Response({"message": "Password has been reset successfully."})

    @action(detail=False, methods=["post"])
    def change_password(self, request):
        serializer = PasswordChangeSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)

        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save()

        return Response({"message": "Password has been changed successfully."})

    @action(detail=True, methods=["get"])
    def loans(self, request, pk=None):
        user = self.get_object()
        loans = user.loans.all()

        status_filter = request.query_params.get("status")
        if status_filter:
            loans = loans.filter(status=status_filter)

        serializer = LoanListSerializer(loans, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["get"])
    def reservations(self, request, pk=None):
        user = self.get_object()
        reservations = user.reservations.all()

        status_filter = request.query_params.get("status")
        if status_filter:
            reservations = reservations.filter(status=status_filter)

        serializer = ReservationListSerializer(reservations, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["get"])
    def fines(self, request, pk=None):
        user = self.get_object()
        fines = Fine.objects.filter(loan__user=user)

        unpaid_only = request.query_params.get("unpaid")
        if unpaid_only == "true":
            fines = fines.filter(paid_at__isnull=True)

        serializer = FineSerializer(fines, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["get"])
    def blocks(self, request, pk=None):
        user = self.get_object()
        blocks = user.blocks.all()

        active_only = request.query_params.get("active")
        if active_only == "true":
            blocks = blocks.filter(blocked_until__gt=timezone.now())

        serializer = UserBlockSerializer(blocks, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["get"])
    def statistics(self, request, pk=None):
        user = self.get_object()

        total_loans = user.loans.count()
        active_loans = user.loans.filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE]
        ).count()
        overdue_loans = user.loans.filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE],
            due_date__lt=timezone.now(),
        ).count()

        all_fines = Fine.objects.filter(loan__user=user)
        total_fines = sum(fine.amount for fine in all_fines)
        unpaid_fines = sum(fine.amount for fine in all_fines if not fine.is_paid)

        data = {
            "total_loans": total_loans,
            "active_loans": active_loans,
            "overdue_loans": overdue_loans,
            "total_fines": total_fines,
            "unpaid_fines": unpaid_fines,
        }

        serializer = UserStatisticsSerializer(data)
        return Response(serializer.data)


# ==================== AUTHOR VIEWS ====================


class AuthorViewSet(viewsets.ModelViewSet):
    queryset = Author.objects.all()
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = [
        "id",
        "open_library_author_id",
    ]
    search_fields = ["full_name", "open_library_author_id"]
    ordering_fields = ["full_name", "created_at"]

    def get_serializer_class(self):
        if self.action == "list":
            return AuthorSimpleSerializer
        return AuthorSerializer

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsLibrarianOrManager()]

        if self.action in ["list", "retrieve", "books"]:
            return [permissions.AllowAny()]

        return [permissions.IsAuthenticated()]

    @action(detail=True, methods=["get"])
    def books(self, request, pk=None):
        author = self.get_object()
        books = author.books.all()
        serializer = BookListSerializer(books, many=True, context={"request": request})
        return Response(serializer.data)


# ==================== BOOK VIEWS ====================


def normalize_isbn(raw: str) -> str:
    if not raw:
        raise serializers.ValidationError("ISBN is required.")

    cleaned = re.sub(r"[^0-9Xx]", "", raw).upper()

    if len(cleaned) not in (10, 13):
        raise serializers.ValidationError(
            "ISBN must have 10 or 13 characters (digits or X)."
        )

    if len(cleaned) == 10:
        if not re.fullmatch(r"\d{9}[\dX]", cleaned):
            raise serializers.ValidationError("Invalid ISBN-10 format.")
    else:
        if not re.fullmatch(r"\d{13}", cleaned):
            raise serializers.ValidationError("Invalid ISBN-13 format.")

    return cleaned


def isbn10_to_isbn13(isbn10: str) -> str:
    if len(isbn10) != 10:
        raise ValueError("ISBN-10 must have 10 characters.")

    core = "978" + isbn10[:-1]
    total = 0
    for i, ch in enumerate(core):
        n = int(ch)
        total += n if i % 2 == 0 else 3 * n

    check = (10 - (total % 10)) % 10
    return core + str(check)


def isbn13_to_isbn10(isbn13: str):
    if len(isbn13) != 13 or not isbn13.startswith("978"):
        return None

    core = isbn13[3:-1]

    total = 0
    for i, ch in enumerate(core, start=1):
        n = int(ch)
        total += n * (11 - i)

    check_val = (11 - (total % 11)) % 11
    check = "X" if check_val == 10 else str(check_val)
    return core + check


def download_and_save_cover(book, cover_id):
    if not cover_id:
        return

    sizes = ["L", "M", "S"]
    for size in sizes:
        url = f"https://covers.openlibrary.org/b/id/{cover_id}-{size}.jpg"
        try:
            resp = requests.get(url, timeout=5)
        except requests.RequestException:
            continue

        if resp.status_code == 200 and resp.content:
            filename = f"book_{book.id}_cover_{size}.jpg"
            book.cover_image.save(filename, ContentFile(resp.content), save=True)
            return


class BookViewSet(viewsets.ModelViewSet):
    queryset = Book.objects.all()
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = [
        "genre",
        "publication_year",
        "isbn_10",
        "isbn_13",
        "authors",
        "created_by",
    ]
    search_fields = [
        "title",
        "catalog_number",
        "isbn_10",
        "isbn_13",
        "authors__full_name",
    ]
    ordering_fields = ["title", "publication_year", "created_at"]

    def get_serializer_class(self):
        if self.action == "list":
            return BookListSerializer
        elif self.action == "create":
            return BookCreateSerializer
        return BookDetailSerializer

    def get_permissions(self):
        if self.action in [
            "create",
            "update",
            "partial_update",
            "destroy",
            "add_copy",
            "add_by_isbn",
            "copies",
        ]:
            return [IsLibrarianOrManager()]

        if self.action in ["list", "retrieve", "available"]:
            return [permissions.AllowAny()]

        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        book = serializer.save(created_by=self.request.user)
        SystemLog.log(
            action=SystemLog.Action.BOOK_ADDED, performed_by=self.request.user
        )

    def perform_update(self, serializer):
        serializer.save()
        SystemLog.log(
            action=SystemLog.Action.BOOK_EDITED, performed_by=self.request.user
        )

    def perform_destroy(self, instance):
        SystemLog.log(
            action=SystemLog.Action.BOOK_DELETED, performed_by=self.request.user
        )
        instance.delete()

    @action(detail=True, methods=["get"])
    def copies(self, request, pk=None):
        book = self.get_object()
        copies = book.copies.all()

        status_filter = request.query_params.get("status")
        if status_filter:
            copies = copies.filter(status=status_filter)

        serializer = BookCopyListSerializer(
            copies, many=True, context={"request": request}
        )
        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def add_copy(self, request, pk=None):
        book = self.get_object()
        copy = BookCopy.objects.create(book=book, inventory_number="")
        serializer = BookCopyDetailSerializer(copy, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"])
    def available(self, request):
        books = Book.objects.annotate(
            available_count=Count(
                "copies", filter=Q(copies__status=BookCopy.Status.AVAILABLE)
            )
        ).filter(available_count__gt=0)

        serializer = BookListSerializer(books, many=True, context={"request": request})
        return Response(serializer.data)

    @action(detail=False, methods=["post"], url_path="add-by-isbn")
    def add_by_isbn(self, request):
        raw_isbn = request.data.get("isbn")
        copies_count = int(request.data.get("copies_count", 1))
        genre = request.data.get("genre") or ""

        valid_genres = {choice[0] for choice in Book.Genre.choices}
        if genre and genre not in valid_genres:
            return Response(
                {"error": "Invalid genre."}, status=status.HTTP_400_BAD_REQUEST
            )

        if copies_count < 1:
            return Response(
                {"error": "copies_count must be >= 1"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            isbn = normalize_isbn(raw_isbn)
        except serializers.ValidationError as e:
            return Response({"error": e.detail[0]}, status=status.HTTP_400_BAD_REQUEST)

        isbn_10 = None
        isbn_13 = None

        if len(isbn) == 10:
            isbn_10 = isbn
            try:
                isbn_13 = isbn10_to_isbn13(isbn)
            except ValueError:
                return Response(
                    {"error": "Invalid ISBN-10."}, status=status.HTTP_400_BAD_REQUEST
                )
        else:
            isbn_13 = isbn
            isbn_10 = isbn13_to_isbn10(isbn)

        if Book.objects.filter(Q(isbn_10=isbn_10) | Q(isbn_13=isbn_13)).exists():
            return Response(
                {"error": "A book with this ISBN already exists in the system."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        url = f"https://openlibrary.org/isbn/{isbn}.json"
        try:
            resp = requests.get(url, timeout=5)
        except requests.RequestException:
            return Response(
                {"error": "Error connecting to Open Library API."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        if resp.status_code == 404:
            return Response(
                {"error": "Book not found in Open Library."},
                status=status.HTTP_404_NOT_FOUND,
            )
        if resp.status_code != 200:
            return Response(
                {"error": "Open Library returned an error."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        data = resp.json()

        title = data.get("title") or "Unknown title"
        publish_date = data.get("publish_date") or ""
        m = re.search(r"(\d{4})", publish_date)
        publication_year = int(m.group(1)) if m else None

        open_library_book_id = data.get("key")
        if open_library_book_id and open_library_book_id.startswith("/books/"):
            open_library_book_id = open_library_book_id[len("/books/") :]

        covers = data.get("covers") or []
        open_library_cover_id = str(covers[0]) if covers else ""

        authors_data = data.get("authors") or []
        author_objs = []
        for a in authors_data:
            a_key = a.get("key")
            if not a_key:
                continue
            author_olid = a_key.split("/")[-1]

            try:
                a_resp = requests.get(f"https://openlibrary.org{a_key}.json", timeout=5)
                if a_resp.status_code == 200:
                    a_json = a_resp.json()
                    full_name = a_json.get("name") or author_olid
                else:
                    full_name = author_olid
            except requests.RequestException:
                full_name = author_olid

            author_obj, _ = Author.objects.get_or_create(
                open_library_author_id=author_olid, defaults={"full_name": full_name}
            )
            author_objs.append(author_obj)

        with transaction.atomic():
            book = Book.objects.create(
                catalog_number="",
                open_library_book_id=open_library_book_id,
                isbn_10=isbn_10,
                isbn_13=isbn_13,
                title=title,
                publication_year=publication_year,
                open_library_cover_id=open_library_cover_id,
                genre=genre,
                created_by=request.user,
            )
            book.authors.set(author_objs)

            for _ in range(copies_count):
                BookCopy.objects.create(book=book, inventory_number="")

            SystemLog.log(action=SystemLog.Action.BOOK_ADDED, performed_by=request.user)

        if open_library_cover_id:
            try:
                download_and_save_cover(book, open_library_cover_id)
            except Exception:
                pass

        serializer = BookDetailSerializer(book, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


# ==================== BOOK COPY VIEWS ====================


class BookCopyViewSet(viewsets.ModelViewSet):
    queryset = BookCopy.objects.all()
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = [
        "status",
        "book",
        "book__isbn_13",
        "book__isbn_10",
    ]
    search_fields = [
        "inventory_number",
        "book__title",
        "book__catalog_number",
    ]
    ordering_fields = ["inventory_number", "created_at", "status"]

    def get_serializer_class(self):
        if self.action == "list":
            return BookCopyListSerializer
        return BookCopyDetailSerializer

    def get_permissions(self):
        return [IsLibrarianOrManager()]

    @action(detail=True, methods=["post"])
    def mark_damaged(self, request, pk=None):
        copy = self.get_object()
        copy.status = BookCopy.Status.DAMAGED
        copy.save()
        return Response({"message": "Copy marked as damaged."})

    @action(detail=True, methods=["post"])
    def mark_lost(self, request, pk=None):
        copy = self.get_object()
        copy.status = BookCopy.Status.LOST
        copy.save()
        return Response({"message": "Copy marked as lost."})

    @action(detail=True, methods=["post"])
    def mark_available(self, request, pk=None):
        copy = self.get_object()

        if copy.loans.filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE]
        ).exists():
            return Response(
                {"error": "Cannot mark as available - copy is currently borrowed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        copy.status = BookCopy.Status.AVAILABLE
        copy.save()
        return Response({"message": "Copy marked as available."})


# ==================== RESERVATION VIEWS ====================


class ReservationViewSet(viewsets.ModelViewSet):
    queryset = Reservation.objects.all()
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = [
        "status",
        "user",
        "book",
        "book__isbn_13",
    ]
    ordering_fields = ["reserved_at", "expires_at"]

    def get_serializer_class(self):
        if self.action == "list":
            return ReservationListSerializer
        elif self.action == "create":
            return ReservationCreateSerializer
        return ReservationDetailSerializer

    def get_permissions(self):
        if self.action == "create":
            return [IsReader()]
        elif self.action in ["cancel", "my_reservations"]:
            return [permissions.IsAuthenticated()]
        return [IsLibrarianOrManager()]

    def get_queryset(self):
        queryset = super().get_queryset()

        if self.request.user.is_reader and not (
            self.request.user.is_librarian or self.request.user.is_manager
        ):
            queryset = queryset.filter(user=self.request.user)

        return queryset

    @action(detail=False, methods=["get"])
    def my_reservations(self, request):
        reservations = Reservation.objects.filter(user=request.user)

        status_filter = request.query_params.get("status")
        if status_filter:
            reservations = reservations.filter(status=status_filter)

        serializer = ReservationListSerializer(reservations, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        reservation = self.get_object()

        if not (
            reservation.user == request.user
            or request.user.is_librarian
            or request.user.is_manager
        ):
            return Response(
                {"error": "You can only cancel your own reservations."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if not reservation.is_active:
            return Response(
                {"error": "Only active reservations can be cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            if (
                reservation.book_copy
                and reservation.book_copy.status == BookCopy.Status.RESERVED
            ):
                reservation.book_copy.status = BookCopy.Status.AVAILABLE
                reservation.book_copy.save()

            reservation.status = Reservation.Status.CANCELLED
            reservation.cancelled_at = timezone.now()
            reservation.save()

            SystemLog.log(
                action=SystemLog.Action.RESERVATION_CANCELLED,
                performed_by=request.user,
                target_user=reservation.user,
            )

        return Response({"message": "Reservation cancelled successfully."})

    @action(detail=False, methods=["get"])
    def expired(self, request):
        expired_reservations = Reservation.objects.filter(
            status=Reservation.Status.ACTIVE, expires_at__lt=timezone.now()
        )
        serializer = ReservationListSerializer(expired_reservations, many=True)
        return Response(serializer.data)


# ==================== LOAN VIEWS ====================


class LoanViewSet(viewsets.ModelViewSet):
    queryset = Loan.objects.all()
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = {
        "status": ["exact", "in"],
        "user": ["exact"],
        "book_copy__book": ["exact"],
        "book_copy__book__isbn_13": ["exact"],
        "book_copy__book__isbn_10": ["exact"],
    }
    ordering_fields = ["borrowed_at", "due_date", "returned_at"]

    def get_serializer_class(self):
        if self.action == "list":
            return LoanListSerializer
        elif self.action == "create":
            return LoanCreateSerializer
        elif self.action == "return_loan":
            return LoanReturnSerializer
        return LoanDetailSerializer

    def get_permissions(self):
        if self.action in ["create", "return_loan", "extend"]:
            return [IsLibrarianOrManager()]
        elif self.action == "my_loans":
            return [permissions.IsAuthenticated()]
        return [IsLibrarianOrManager()]

    def get_queryset(self):
        queryset = super().get_queryset()

        if self.request.user.is_reader and not (
            self.request.user.is_librarian or self.request.user.is_manager
        ):
            queryset = queryset.filter(user=self.request.user)

        return queryset

    @action(detail=False, methods=["get"])
    def my_loans(self, request):
        loans = Loan.objects.filter(user=request.user)

        status_filter = request.query_params.get("status")
        if status_filter:
            loans = loans.filter(status=status_filter)

        serializer = LoanListSerializer(loans, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["post"])
    def return_loan(self, request):
        serializer = LoanReturnSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        loan = serializer.save()

        return Response(
            {
                "message": "Book returned successfully.",
                "loan": LoanDetailSerializer(loan, context={"request": request}).data,
            }
        )

    @action(detail=True, methods=["post"])
    def extend(self, request, pk=None):
        loan = self.get_object()

        if loan.status not in [Loan.Status.ACTIVE, Loan.Status.OVERDUE]:
            return Response(
                {"error": "Only active loans can be extended."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if loan.is_overdue:
            return Response(
                {"error": "Cannot extend overdue loans."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        settings = SystemSettings.get_settings()
        raw_days = request.data.get("days")

        if raw_days is None:
            extension_days = settings.max_loan_days // 2
        else:
            try:
                extension_days = int(raw_days)
            except (TypeError, ValueError):
                return Response(
                    {"error": "Days must be an integer."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        if extension_days <= 0:
            return Response(
                {"error": "Days must be positive."}, status=status.HTTP_400_BAD_REQUEST
            )

        loan.due_date = loan.due_date + timedelta(days=extension_days)
        loan.save()

        SystemLog.log(
            action=SystemLog.Action.LOAN_EXTENDED,
            performed_by=request.user,
            target_user=loan.user,
        )

        return Response(
            {
                "message": f"Loan extended by {extension_days} days.",
                "new_due_date": loan.due_date,
            }
        )

    @action(detail=False, methods=["get"])
    def overdue(self, request):
        overdue_loans = Loan.objects.filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE],
            due_date__lt=timezone.now(),
        )
        serializer = LoanListSerializer(overdue_loans, many=True)
        return Response(serializer.data)


# ==================== FINE VIEWS ====================


class FineViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Fine.objects.all()
    serializer_class = FineSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = [
        "loan__user",
        "paid_at",
    ]
    ordering_fields = ["created_at", "amount"]

    def get_permissions(self):
        if self.action == "pay":
            return [IsLibrarianOrManager()]
        return [IsLibrarianOrManager()]

    @action(detail=False, methods=["post"])
    def pay(self, request):
        serializer = FinePaymentSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        fine = serializer.save()

        return Response(
            {"message": "Fine paid successfully.", "fine": FineSerializer(fine).data}
        )

    @action(detail=False, methods=["get"])
    def unpaid(self, request):
        unpaid_fines = Fine.objects.filter(paid_at__isnull=True)
        serializer = FineSerializer(unpaid_fines, many=True)
        return Response(serializer.data)


# ==================== USER BLOCK VIEWS ====================


class UserBlockViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = UserBlock.objects.all()
    serializer_class = UserBlockSerializer
    permission_classes = [IsLibrarianOrManager]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ["user", "reason"]
    ordering_fields = ["created_at", "blocked_until"]

    @action(detail=False, methods=["get"])
    def active(self, request):
        active_blocks = UserBlock.objects.filter(blocked_until__gt=timezone.now())
        serializer = UserBlockSerializer(active_blocks, many=True)
        return Response(serializer.data)


# ==================== SYSTEM SETTINGS VIEWS ====================


class SystemSettingsView(APIView):
    permission_classes = [IsManager]

    def get(self, request):
        settings = SystemSettings.get_settings()
        serializer = SystemSettingsSerializer(settings)
        return Response(serializer.data)

    def patch(self, request):
        settings = SystemSettings.get_settings()
        serializer = SystemSettingsSerializer(settings, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save(updated_by=request.user)

        return Response(serializer.data)


# ==================== SYSTEM LOG VIEWS ====================


class SystemLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SystemLog.objects.all()
    serializer_class = SystemLogSerializer
    permission_classes = [IsManager]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ["action", "performed_by", "target_user"]
    ordering_fields = ["timestamp"]


# ==================== PDF REPORTS VIEWS ====================


class ReportView(APIView):
    permission_classes = [IsManager]

    def get(self, request, *args, **kwargs):
        report_type = kwargs.get("report_type")

        if report_type is None:
            return Response(
                {
                    "available_reports": [
                        {"type": "books", "description": "List of books"},
                        {"type": "users", "description": "List of users"},
                        {"type": "loans", "description": "List of loans"},
                        {"type": "overdue", "description": "List of overdue returns"},
                    ]
                }
            )

        if report_type == "books":
            return self._books_report()
        if report_type == "users":
            return self._users_report()
        if report_type == "loans":
            return self._loans_report()
        if report_type == "overdue":
            return self._overdue_report()

        return Response({"error": "Unknown report type."}, status=400)

    def _build_pdf_response(
        self,
        title_text: str,
        data: list[list[str]],
        filename: str,
        *,
        landscape_mode: bool = False,
    ):
        buffer = BytesIO()
        pagesize = landscape(A4) if landscape_mode else A4

        doc = SimpleDocTemplate(buffer, pagesize=pagesize)
        styles = getSampleStyleSheet()
        elements = []

        elements.append(Paragraph(title_text, styles["Title"]))
        elements.append(Spacer(1, 12))

        table = Table(data, repeatRows=1)
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.grey),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                    ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, 0), 10),
                    ("BOTTOMPADDING", (0, 0), (-1, 0), 10),
                    ("BACKGROUND", (0, 1), (-1, -1), colors.beige),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.black),
                ]
            )
        )

        elements.append(table)
        doc.build(elements)

        buffer.seek(0)
        resp = HttpResponse(buffer, content_type="application/pdf")
        resp["Content-Disposition"] = f'attachment; filename="{filename}"'
        return resp

    def _books_report(self):
        books = Book.objects.all().order_by("id")

        data = [["Catalog number", "Title", "Authors", "Genre", "Copies"]]
        for book in books:
            authors_qs = book.authors.all()

            if authors_qs.exists():
                authors_value = ", ".join(a.full_name for a in authors_qs)
            else:
                authors_value = (book.authors_text or "").strip()

            authors_value = (authors_value or "-")[:40]

            data.append(
                [
                    str(getattr(book, "catalog_number", "-") or "-")[:30],
                    (getattr(book, "title", "-") or "-")[:40],
                    authors_value,
                    (book.get_genre_display() if getattr(book, "genre", None) else "-")[
                        :30
                    ],
                    str(getattr(book, "total_copies_count", 0)),
                ]
            )

        return self._build_pdf_response(
            title_text="Report: Book list",
            data=data,
            filename="books_report.pdf",
            landscape_mode=True,
        )

    def _users_report(self):
        User = get_user_model()
        users = User.objects.all().order_by("id")

        data = [["ID", "Username", "Role", "Joined"]]

        for u in users:
            data.append(
                [
                    str(u.id),
                    (getattr(u, "username", "") or "-")[:30],
                    u.get_role_display() if hasattr(u, "get_role_display") else "-",
                    u.date_joined.strftime("%Y-%m-%d") if u.date_joined else "-",
                ]
            )

        return self._build_pdf_response(
            title_text="Report: Users list",
            data=data,
            filename="users_report.pdf",
            landscape_mode=True,
        )

    def _loans_report(self):
        loans = Loan.objects.select_related("user", "book_copy__book").order_by("-id")

        data = [["ID", "User", "Book", "Book copy", "Borrowed", "Due", "Returned"]]
        for l in loans:
            book_title = (
                getattr(l.book_copy.book, "title", "-")
                if getattr(l, "book_copy", None)
                else "-"
            )
            data.append(
                [
                    str(l.id),
                    (getattr(l.user, "username", "") or f"ID:{l.user_id}")[:20],
                    (book_title or "-")[:30],
                    (
                        getattr(l.book_copy, "inventory_number", "-")
                        if getattr(l, "book_copy", None)
                        else "-"
                    ),
                    (
                        l.borrowed_at.strftime("%Y-%m-%d")
                        if getattr(l, "borrowed_at", None)
                        else "-"
                    ),
                    (
                        l.due_date.strftime("%Y-%m-%d")
                        if getattr(l, "due_date", None)
                        else "-"
                    ),
                    (
                        l.returned_at.strftime("%Y-%m-%d")
                        if getattr(l, "returned_at", None)
                        else "-"
                    ),
                ]
            )

        return self._build_pdf_response(
            title_text="Report: Loans list",
            data=data,
            filename="loans_report.pdf",
            landscape_mode=True,
        )

    def _overdue_report(self):
        now = timezone.now()

        overdue = (
            Loan.objects.select_related("user", "book_copy__book")
            .filter(
                due_date__lt=now,
                returned_at__isnull=True,
            )
            .order_by("due_date")
        )

        data = [["Loan ID", "User", "Book", "Book copy", "Due date", "Days overdue"]]
        for l in overdue:
            due = l.due_date
            days = (now.date() - due.date()).days if due else 0
            book_title = l.book_copy.book.title if l.book_copy_id else "-"
            data.append(
                [
                    str(l.id),
                    (l.user.username if l.user_id else "-")[:20],
                    book_title[:40],
                    l.book_copy.inventory_number if l.book_copy_id else "-",
                    due.strftime("%Y-%m-%d") if due else "-",
                    str(days),
                ]
            )

        return self._build_pdf_response(
            title_text="Report: Overdue loans",
            data=data,
            filename="overdue_report.pdf",
            landscape_mode=True,
        )


# ==================== STATISTICS VIEWS ====================


class StatisticsView(APIView):
    permission_classes = [IsManager]

    def get(self, request):
        total_books = Book.objects.count()
        total_copies = BookCopy.objects.count()
        available_copies = BookCopy.objects.filter(
            status=BookCopy.Status.AVAILABLE
        ).count()
        borrowed_copies = BookCopy.objects.filter(
            status=BookCopy.Status.BORROWED
        ).count()

        total_users = User.objects.filter(role=User.Role.READER).count()
        active_users_with_loans = (
            User.objects.filter(
                loans__status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE]
            )
            .distinct()
            .count()
        )

        active_loans = Loan.objects.filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE]
        ).count()
        overdue_loans = Loan.objects.filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE],
            due_date__lt=timezone.now(),
        ).count()

        active_reservations = Reservation.objects.filter(
            status=Reservation.Status.ACTIVE
        ).count()

        total_fines = Fine.objects.aggregate(total=Sum("amount"))["total"] or 0
        unpaid_fines = (
            Fine.objects.filter(paid_at__isnull=True).aggregate(total=Sum("amount"))[
                "total"
            ]
            or 0
        )

        thirty_days_ago = timezone.now() - timedelta(days=30)
        popular_books = Book.objects.annotate(
            loan_count=Count(
                "copies__loans",
                filter=Q(copies__loans__borrowed_at__gte=thirty_days_ago),
            )
        ).order_by("-loan_count")[:10]

        data = {
            "books": {
                "total_books": total_books,
                "total_copies": total_copies,
                "available_copies": available_copies,
                "borrowed_copies": borrowed_copies,
            },
            "users": {
                "total_users": total_users,
                "active_users_with_loans": active_users_with_loans,
            },
            "loans": {
                "active_loans": active_loans,
                "overdue_loans": overdue_loans,
            },
            "reservations": {
                "active_reservations": active_reservations,
            },
            "fines": {
                "total_fines": float(total_fines),
                "unpaid_fines": float(unpaid_fines),
            },
            "popular_books": PopularBooksSerializer(
                [
                    {"book": book, "loan_count": book.loan_count}
                    for book in popular_books
                ],
                many=True,
                context={"request": request},
            ).data,
        }

        return Response(data)


# ==================== DASHBOARD VIEWS ====================


class DashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user

        if user.is_reader:
            active_loans = user.loans.filter(
                status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE]
            )
            active_reservations = user.reservations.filter(
                status=Reservation.Status.ACTIVE
            )
            unpaid_fines = (
                Fine.objects.filter(loan__user=user, paid_at__isnull=True).aggregate(
                    total=Sum("amount")
                )["total"]
                or 0
            )

            active_block = (
                user.blocks.filter(blocked_until__gt=timezone.now())
                .order_by("-blocked_until")
                .first()
            )

            data = {
                "role": "reader",
                "active_loans_count": active_loans.count(),
                "active_loans": LoanListSerializer(active_loans, many=True).data,
                "active_reservations_count": active_reservations.count(),
                "active_reservations": ReservationListSerializer(
                    active_reservations, many=True
                ).data,
                "unpaid_fines": float(unpaid_fines),
                "active_block": (
                    UserBlockSerializer(active_block).data if active_block else None
                ),
            }

        elif user.is_librarian:
            data = {
                "role": "librarian",
                "overdue_loans_count": Loan.objects.filter(
                    status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE],
                    due_date__lt=timezone.now(),
                ).count(),
                "active_reservations_count": Reservation.objects.filter(
                    status=Reservation.Status.ACTIVE
                ).count(),
                "unpaid_fines_total": float(
                    Fine.objects.filter(paid_at__isnull=True).aggregate(
                        total=Sum("amount")
                    )["total"]
                    or 0
                ),
                "books_available": BookCopy.objects.filter(
                    status=BookCopy.Status.AVAILABLE
                ).count(),
                "total_readers": User.objects.filter(role=User.Role.READER).count(),
            }

        elif user.is_manager:
            data = {
                "role": "manager",
                "total_librarians": User.objects.filter(
                    role=User.Role.LIBRARIAN
                ).count(),
                "total_readers": User.objects.filter(role=User.Role.READER).count(),
                "total_books": Book.objects.count(),
                "total_loans": Loan.objects.count(),
                "overdue_loans_count": Loan.objects.filter(
                    status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE],
                    due_date__lt=timezone.now(),
                ).count(),
                "unpaid_fines_total": float(
                    Fine.objects.filter(paid_at__isnull=True).aggregate(
                        total=Sum("amount")
                    )["total"]
                    or 0
                ),
            }
        else:
            data = {"error": "Unknown role"}

        return Response(data)


# ==================== POPULAR BOOKS ====================


class PopularBooksView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        thirty_days_ago = timezone.now() - timedelta(days=30)

        popular_books = (
            Book.objects.annotate(
                loan_count=Count(
                    "copies__loans",
                    filter=Q(copies__loans__borrowed_at__gte=thirty_days_ago),
                )
            )
            .filter(loan_count__gt=0)
            .order_by("-loan_count")[:20]
        )

        serializer = PopularBooksSerializer(
            [{"book": book, "loan_count": book.loan_count} for book in popular_books],
            many=True,
            context={"request": request},
        )

        return Response(serializer.data)


# ==================== AUTH VIEWS ====================


@ensure_csrf_cookie
@api_view(["GET"])
@permission_classes([])
@authentication_classes([])
def csrf(request):
    return Response({"detail": "CSRF cookie set"})


class SessionLoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def dispatch(self, *args, **kwargs):
        return super().dispatch(*args, **kwargs)

    def post(self, request):
        username = request.data.get("username")
        password = request.data.get("password")

        if not username or not password:
            return Response(
                {"error": "Username and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(request, username=username, password=password)

        if user is None:
            return Response(
                {"error": "Invalid credentials."}, status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.is_active:
            return Response(
                {"error": "User account is disabled."}, status=status.HTTP_403_FORBIDDEN
            )

        if user.is_staff or user.is_superuser:
            return Response(
                {
                    "error": "superuser_login_not_allowed",
                    "detail": "Superuser must log in through /admin/",
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        login(request, user)

        return Response(
            {
                "message": "Logged in successfully.",
                "user": UserDetailSerializer(user).data,
            }
        )


class SessionLogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def dispatch(self, *args, **kwargs):
        return super().dispatch(*args, **kwargs)

    def post(self, request):
        logout(request)
        return Response({"message": "Logged out successfully."})
