from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.models import Group

from .models import (
    CustomUser,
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


admin.site.unregister(Group)


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    model = CustomUser

    list_display = (
        "username",
        "first_name",
        "last_name",
        "email",
        "role",
        "is_staff",
        "is_active",
    )
    list_filter = ("role", "is_staff", "is_superuser", "is_active")
    search_fields = ("username", "first_name", "last_name", "email")

    fieldsets = (
        (None, {"fields": ("username", "password")}),
        ("Personal data", {"fields": ("first_name", "last_name", "email")}),
        ("Role in the system", {"fields": ("role",)}),
        (
            "Permissions",
            {"fields": ("is_active", "is_staff", "is_superuser", "user_permissions")},
        ),
        ("Important dates", {"fields": ("last_login", "date_joined")}),
    )

    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("first_name", "last_name", "password1", "password2", "role"),
            },
        ),
    )


@admin.register(Author)
class AuthorAdmin(admin.ModelAdmin):
    list_display = ("full_name", "open_library_author_id", "created_at")
    search_fields = ("full_name",)


@admin.register(Book)
class BookAdmin(admin.ModelAdmin):
    list_display = (
        "catalog_number",
        "title",
        "genre",
        "available_copies_count",
        "total_copies_count",
        "created_by",
    )
    list_filter = ("genre",)
    search_fields = (
        "catalog_number",
        "title",
        "authors__full_name",
        "isbn_10",
        "isbn_13",
    )
    filter_horizontal = ("authors",)
    readonly_fields = ("created_at", "updated_at")


@admin.register(BookCopy)
class BookCopyAdmin(admin.ModelAdmin):
    list_display = ("inventory_number", "book", "status")
    list_filter = ("status",)
    search_fields = ("inventory_number", "book__title")


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = ("user", "book", "status", "reserved_at", "expires_at")
    list_filter = ("status", "reserved_at")
    search_fields = ("user__username", "book__title")
    readonly_fields = ("reserved_at",)


@admin.register(Loan)
class LoanAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "book_copy",
        "status",
        "borrowed_at",
        "due_date",
        "returned_at",
        "librarian",
    )
    list_filter = ("status", "borrowed_at", "due_date")
    search_fields = (
        "user__username",
        "book_copy__inventory_number",
        "book_copy__book__title",
    )
    readonly_fields = ("borrowed_at",)


@admin.register(Fine)
class FineAdmin(admin.ModelAdmin):
    list_display = (
        "loan",
        "amount",
        "days_overdue",
        "is_paid",
        "paid_at",
        "paid_to_librarian",
    )
    list_filter = ("paid_at",)
    search_fields = ("loan__user__username", "loan__book_copy__book__title")
    readonly_fields = ("created_at",)


@admin.register(UserBlock)
class UserBlockAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "reason",
        "is_active",
        "blocked_from",
        "blocked_until",
        "created_by",
        "created_at",
    )
    list_filter = ("reason", "blocked_from", "blocked_until")
    search_fields = ("user__username",)
    readonly_fields = ("created_at",)


@admin.register(SystemSettings)
class SystemSettingsAdmin(admin.ModelAdmin):
    list_display = (
        "max_loan_days",
        "reservation_expiry_days",
        "max_loans_per_user",
        "block_days_after_overdue",
        "fine_per_day",
        "updated_at",
        "updated_by",
    )
    readonly_fields = ("updated_at",)

    def has_add_permission(self, request):
        if SystemSettings.objects.exists():
            return False
        return super().has_add_permission(request)

    def has_delete_permission(self, request, obj=None):
        return False

    def save_model(self, request, obj, form, change):
        obj.updated_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(SystemLog)
class SystemLogAdmin(admin.ModelAdmin):
    list_display = ("timestamp", "action", "performed_by", "target_user")
    list_filter = ("action", "timestamp")
    search_fields = ("performed_by__username", "target_user__username")
    readonly_fields = ("action", "performed_by", "target_user", "timestamp")

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_view_permission(self, request, obj=None):
        return request.user.is_active and request.user.is_staff
