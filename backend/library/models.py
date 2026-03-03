from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q, UniqueConstraint
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinValueValidator, MaxValueValidator, RegexValidator
from django.utils import timezone
import re


class CustomUser(AbstractUser):
    USERNAME_FIELD = "username"
    REQUIRED_FIELDS = []

    class Role(models.TextChoices):
        MANAGER = "MANAGER", "Manager"
        LIBRARIAN = "LIBRARIAN", "Librarian"
        READER = "READER", "Reader"

    username = models.CharField(max_length=30, unique=True, blank=True)

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.READER)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["pk"]

    def __str__(self):
        return f"{self.username} - {self.get_role_display()}"

    @property
    def is_manager(self):
        return self.role == self.Role.MANAGER

    @property
    def is_librarian(self):
        return self.role == self.Role.LIBRARIAN

    @property
    def is_reader(self):
        return self.role == self.Role.READER

    def clean(self):
        super().clean()

        if self.is_staff or self.is_superuser:
            if not self.username:
                raise ValidationError({"username": "Username is required."})
            return

        if not self.username:
            return

        if not re.match(r"^\d{7}$", self.username):
            raise ValidationError({"username": "Users must have a 7-digit username."})


class Author(models.Model):
    open_library_author_id = models.CharField(
        max_length=100, unique=True, blank=True, null=True
    )
    full_name = models.CharField(max_length=300, unique=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["pk"]

    def __str__(self):
        return self.full_name


class Book(models.Model):
    class Genre(models.TextChoices):
        FANTASY = "FANTASY", "Fantasy"
        SCIENCE_FICTION = "SCIENCE_FICTION", "Science Fiction"
        HORROR = "HORROR", "Horror"
        MYSTERY = "MYSTERY", "Mystery"
        THRILLER = "THRILLER", "Thriller"
        ROMANCE = "ROMANCE", "Romance"
        NONFICTION = "NONFICTION", "Non-fiction"
        KIDS = "KIDS", "Kids"
        YOUNG_ADULT = "YOUNG_ADULT", "Young Adult"
        CLASSIC = "CLASSIC", "Classic"

    catalog_number = models.CharField(
        max_length=8,
        unique=True,
        validators=[
            RegexValidator(
                regex=r"^\d{8}$",
                message="Catalog number must be exactly 8 digits (e.g. 00000001).",
            )
        ],
    )

    open_library_book_id = models.CharField(
        max_length=100, unique=True, blank=True, null=True
    )
    isbn_10 = models.CharField(max_length=10, unique=True, blank=True, null=True)
    isbn_13 = models.CharField(max_length=13, unique=True, blank=True, null=True)
    title = models.CharField(max_length=500)
    authors = models.ManyToManyField(Author, related_name="books", blank=True)
    authors_text = models.CharField(max_length=500, blank=True)
    publication_year = models.IntegerField(blank=True, null=True)
    genre = models.CharField(max_length=50, choices=Genre.choices, blank=True)
    open_library_cover_id = models.CharField(max_length=100, blank=True)
    cover_image = models.ImageField(upload_to="book_covers/", blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="books_created",
    )

    class Meta:
        ordering = ["pk"]

    def __str__(self):
        return f"{self.catalog_number} - {self.title}"

    @property
    def available_copies_count(self):
        return self.copies.filter(status=BookCopy.Status.AVAILABLE).count()

    @property
    def total_copies_count(self):
        return self.copies.count()


class BookCopy(models.Model):
    class Status(models.TextChoices):
        AVAILABLE = "AVAILABLE", "Available"
        RESERVED = "RESERVED", "Reserved"
        BORROWED = "BORROWED", "Borrowed"
        DAMAGED = "DAMAGED", "Damaged"
        LOST = "LOST", "Lost"

    inventory_number = models.CharField(
        max_length=10,
        unique=True,
        validators=[
            RegexValidator(
                regex=r"^\d{10}$",
                message="Inventory number must be exactly 10 digits (e.g. 0000000001).",
            )
        ],
    )

    book = models.ForeignKey(Book, on_delete=models.CASCADE, related_name="copies")
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.AVAILABLE
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["pk"]

    def __str__(self):
        return f"{self.inventory_number} - {self.book.title}"

    @property
    def is_available(self):
        return self.status == self.Status.AVAILABLE

    @property
    def is_reserved(self):
        return self.status == self.Status.RESERVED

    @property
    def is_borrowed(self):
        return self.status == self.Status.BORROWED

    @property
    def is_damaged(self):
        return self.status == self.Status.DAMAGED

    @property
    def is_lost(self):
        return self.status == self.Status.LOST


class Reservation(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"
        EXPIRED = "EXPIRED", "Expired"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reservations"
    )
    book = models.ForeignKey(
        Book, on_delete=models.CASCADE, related_name="reservations"
    )
    book_copy = models.ForeignKey(
        BookCopy,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reservations",
    )
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.ACTIVE
    )

    reserved_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    completed_at = models.DateTimeField(blank=True, null=True)
    cancelled_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        ordering = ["-reserved_at"]
        constraints = [
            UniqueConstraint(
                fields=["user", "book"],
                condition=Q(status="ACTIVE"),
                name="unique_active_reservation_per_user_book",
            )
        ]

    def __str__(self):
        return f"{self.user.username} - {self.book.title}"

    @property
    def is_active(self):
        return self.status == self.Status.ACTIVE

    @property
    def is_completed(self):
        return self.status == self.Status.COMPLETED

    @property
    def is_cancelled(self):
        return self.status == self.Status.CANCELLED

    @property
    def is_expired(self):
        return self.status == self.Status.EXPIRED


class Loan(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        RETURNED = "RETURNED", "Returned"
        OVERDUE = "OVERDUE", "Overdue"

    reservation = models.OneToOneField(
        Reservation,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="loan",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="loans"
    )
    book_copy = models.ForeignKey(
        BookCopy, on_delete=models.CASCADE, related_name="loans"
    )

    borrowed_at = models.DateTimeField(auto_now_add=True)
    due_date = models.DateTimeField()
    returned_at = models.DateTimeField(blank=True, null=True)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.ACTIVE
    )
    librarian = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="loans_processed",
    )

    class Meta:
        ordering = ["-borrowed_at"]
        constraints = [
            UniqueConstraint(
                fields=["book_copy"],
                condition=Q(status__in=["ACTIVE", "OVERDUE"]),
                name="unique_active_loan_per_copy",
            )
        ]

    def __str__(self):
        return f"{self.user.username} - {self.book_copy.book.title}"

    @property
    def is_active(self):
        return self.status == self.Status.ACTIVE

    @property
    def is_returned(self):
        return self.status == self.Status.RETURNED

    @property
    def is_overdue(self):
        return (
            self.status in [self.Status.ACTIVE, self.Status.OVERDUE]
            and timezone.now() > self.due_date
        )

    @property
    def days_overdue(self):
        if self.returned_at:
            return max(0, (self.returned_at.date() - self.due_date.date()).days)
        else:
            return max(0, (timezone.now().date() - self.due_date.date()).days)


class Fine(models.Model):
    loan = models.OneToOneField(Loan, on_delete=models.CASCADE, related_name="fine")
    amount = models.DecimalField(
        max_digits=6, decimal_places=2, validators=[MinValueValidator(0)]
    )
    days_overdue = models.IntegerField(validators=[MinValueValidator(0)])
    paid_at = models.DateTimeField(blank=True, null=True)
    paid_to_librarian = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="fines_collected",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["pk"]

    def __str__(self):
        return f"{self.loan.user.username} - {self.amount}"

    @property
    def is_paid(self):
        return self.paid_at is not None


class UserBlock(models.Model):
    class Reason(models.TextChoices):
        OVERDUE = "OVERDUE", "Overdue book"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="blocks"
    )
    reason = models.CharField(
        max_length=20, choices=Reason.choices, default=Reason.OVERDUE
    )
    blocked_from = models.DateTimeField()
    blocked_until = models.DateTimeField()

    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="blocks_created",
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username} - {self.blocked_until.date()}"

    @property
    def is_active(self):
        return self.blocked_until > timezone.now()


class SystemSettings(models.Model):
    max_loan_days = models.IntegerField(
        default=30, validators=[MinValueValidator(1), MaxValueValidator(365)]
    )
    reservation_expiry_days = models.IntegerField(
        default=3, validators=[MinValueValidator(1), MaxValueValidator(30)]
    )
    max_loans_per_user = models.IntegerField(
        default=5, validators=[MinValueValidator(1), MaxValueValidator(20)]
    )
    block_days_after_overdue = models.IntegerField(
        default=3, validators=[MinValueValidator(0), MaxValueValidator(30)]
    )
    fine_per_day = models.DecimalField(
        max_digits=5, decimal_places=2, default=0.20, validators=[MinValueValidator(0)]
    )

    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, blank=True, null=True
    )

    def __str__(self):
        return f"System settings (updated: {self.updated_at.date()})"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def get_settings(cls):
        settings, created = cls.objects.get_or_create(pk=1)
        return settings


class SystemLog(models.Model):
    class Action(models.TextChoices):
        BOOK_ADDED = "BOOK_ADDED", "Book added"
        BOOK_EDITED = "BOOK_EDITED", "Book edited"
        BOOK_DELETED = "BOOK_DELETED", "Book deleted"

        USER_REGISTERED = "USER_REGISTERED", "User registered"
        USER_DELETED = "USER_DELETED", "User deleted"

        RESERVATION_CREATED = "RESERVATION_CREATED", "Reservation created"
        RESERVATION_CANCELLED = "RESERVATION_CANCELLED", "Reservation cancelled"
        RESERVATION_EXPIRED = "RESERVATION_EXPIRED", "Reservation expired"

        LOAN_CREATED = "LOAN_CREATED", "Loan created"
        LOAN_RETURNED = "LOAN_RETURNED", "Loan returned"
        LOAN_OVERDUE = "LOAN_OVERDUE", "Loan marked as overdue"
        LOAN_EXTENDED = "LOAN_EXTENDED", "Loan extended"

        USER_BLOCK_CREATED = "USER_BLOCK_CREATED", "User block created"
        USER_BLOCK_REMOVED = "USER_BLOCK_REMOVED", "User block removed"

        FINE_IMPOSED = "FINE_IMPOSED", "Fine imposed"
        FINE_PAID = "FINE_PAID", "Fine paid"

    action = models.CharField(max_length=30, choices=Action.choices)
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="logs",
    )
    target_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="logs_as_target",
    )
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-timestamp"]

    def __str__(self):
        return f"{self.timestamp} - {self.get_action_display()}"

    @classmethod
    def log(cls, *, action, performed_by=None, target_user=None):
        return cls.objects.create(
            action=action, performed_by=performed_by, target_user=target_user
        )
