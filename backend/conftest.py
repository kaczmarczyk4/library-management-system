from __future__ import annotations

from datetime import datetime, timedelta
from decimal import Decimal
from io import BytesIO
from pathlib import Path
from typing import Any, Callable, Optional
from freezegun import freeze_time as fg_freeze_time

import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from model_bakery import baker
from rest_framework.test import APIClient


from library.models import (
    Author,
    Book,
    BookCopy,
    Reservation,
    Loan,
    Fine,
    UserBlock,
    SystemSettings,
)

DEFAULT_TEST_PASSWORD = "pass12345"


@pytest.fixture(autouse=True)
def _test_env(settings, tmp_path: Path):
    settings.DEBUG = False

    if not getattr(settings, "SECRET_KEY", None):
        settings.SECRET_KEY = "test-secret-key"

    settings.ALLOWED_HOSTS = ["testserver", "localhost", "127.0.0.1"]
    settings.MEDIA_ROOT = tmp_path / "media"
    yield


@pytest.fixture
def system_settings(db) -> SystemSettings:
    return SystemSettings.get_settings()


@pytest.fixture
def api_client() -> APIClient:
    return APIClient()


@pytest.fixture
def csrf_enforced_client() -> APIClient:
    return APIClient(enforce_csrf_checks=True)


@pytest.fixture
def as_user(api_client: APIClient):
    def _as_user(u):
        api_client.force_authenticate(user=u)
        return api_client

    return _as_user


@pytest.fixture
def auth_client(api_client: APIClient, user):
    api_client.force_authenticate(user=user)
    return api_client


@pytest.fixture
def librarian_client(api_client: APIClient, librarian_user):
    api_client.force_authenticate(user=librarian_user)
    return api_client


@pytest.fixture
def manager_client(api_client: APIClient, manager_user):
    api_client.force_authenticate(user=manager_user)
    return api_client


@pytest.fixture
def session_client(user) -> APIClient:
    c = APIClient()
    ok = c.login(username=user.username, password=DEFAULT_TEST_PASSWORD)
    assert ok, "session_client: login failed (check username/password)."
    return c


@pytest.fixture
def UserModel():
    return get_user_model()


def _seven_digit(n: int) -> str:
    return f"{n:07d}"


@pytest.fixture
def make_user(db, UserModel) -> Callable[..., Any]:
    counter = {"n": 1}

    def _make_user(
        *,
        role: Optional[str] = None,
        username: Optional[str] = None,
        password: str = DEFAULT_TEST_PASSWORD,
        is_staff: bool = False,
        is_superuser: bool = False,
        is_active: bool = True,
        email: Optional[str] = None,
        first_name: str = "",
        last_name: str = "",
        **kwargs: Any,
    ):
        if role is None and hasattr(UserModel, "Role"):
            role = UserModel.Role.READER

        if username is None:
            if is_staff or is_superuser:
                username = f"staff{counter['n']}"
            else:
                username = _seven_digit(counter["n"])
            counter["n"] += 1

        if email is None:
            email = f"{username}@example.com"

        if is_superuser:
            u = UserModel.objects.create_superuser(
                username=username,
                password=password,
                email=email,
                **kwargs,
            )
        else:
            u = UserModel.objects.create_user(
                username=username,
                password=password,
                email=email,
                first_name=first_name,
                last_name=last_name,
                is_active=is_active,
                **kwargs,
            )
            if hasattr(u, "role") and role is not None:
                u.role = role
            u.is_staff = bool(is_staff)
            u.is_superuser = bool(is_superuser)
            u.is_active = bool(is_active)
            u.save()

        return u

    return _make_user


@pytest.fixture
def reader_user(make_user, UserModel):
    return make_user(role=UserModel.Role.READER, username="0000001")


@pytest.fixture
def librarian_user(make_user, UserModel):
    return make_user(role=UserModel.Role.LIBRARIAN, username="0000002")


@pytest.fixture
def manager_user(make_user, UserModel):
    return make_user(role=UserModel.Role.MANAGER, username="0000003")


@pytest.fixture
def superuser(make_user):
    return make_user(username="admin", is_staff=True, is_superuser=True)


@pytest.fixture
def user(reader_user):
    return reader_user


@pytest.fixture
def make(db) -> Callable[..., Any]:
    def _make(model_label: str, **kwargs):
        return baker.make(model_label, **kwargs)

    return _make


@pytest.fixture
def author(db) -> Author:
    return baker.make(Author, full_name="Test Author")


@pytest.fixture
def make_book(db, librarian_user) -> Callable[..., Book]:
    def _make_book(
        *,
        title: str = "Test Book",
        created_by=None,
        **kwargs,
    ) -> Book:
        created_by = librarian_user if created_by is None else created_by
        defaults = {
            "catalog_number": "",
            "title": title,
            "created_by": created_by,
        }
        defaults.update(kwargs)
        return Book.objects.create(**defaults)

    return _make_book


@pytest.fixture
def book(make_book) -> Book:
    return make_book()


@pytest.fixture
def make_copy(db, book) -> Callable[..., BookCopy]:
    def _make_copy(
        *,
        book: Book = book,
        status: str = BookCopy.Status.AVAILABLE,
        **kwargs,
    ) -> BookCopy:
        copy = BookCopy.objects.create(book=book, status=status, **kwargs)
        assert copy.inventory_number, "Signal did not generate inventory_number."
        return copy

    return _make_copy


@pytest.fixture
def available_copy(make_copy) -> BookCopy:
    return make_copy(status=BookCopy.Status.AVAILABLE)


@pytest.fixture
def reserved_copy(make_copy) -> BookCopy:
    return make_copy(status=BookCopy.Status.RESERVED)


@pytest.fixture
def borrowed_copy(make_copy) -> BookCopy:
    return make_copy(status=BookCopy.Status.BORROWED)


@pytest.fixture
def make_reservation(db, system_settings: SystemSettings) -> Callable[..., Reservation]:
    def _make_reservation(
        *,
        user,
        book: Book,
        book_copy: BookCopy | None = None,
        status: str = Reservation.Status.ACTIVE,
        expires_at=None,
        **kwargs,
    ) -> Reservation:
        if expires_at is None:
            expires_at = timezone.now() + timedelta(
                days=system_settings.reservation_expiry_days
            )
        return Reservation.objects.create(
            user=user,
            book=book,
            book_copy=book_copy,
            status=status,
            expires_at=expires_at,
            **kwargs,
        )

    return _make_reservation


@pytest.fixture
def make_loan(db, system_settings: SystemSettings) -> Callable[..., Loan]:
    def _make_loan(
        *,
        user,
        book_copy: BookCopy,
        librarian=None,
        status: str = Loan.Status.ACTIVE,
        due_date=None,
        reservation: Reservation | None = None,
        returned_at=None,
        **kwargs,
    ) -> Loan:
        if due_date is None:
            due_date = timezone.now() + timedelta(days=system_settings.max_loan_days)
        return Loan.objects.create(
            user=user,
            book_copy=book_copy,
            librarian=librarian,
            status=status,
            due_date=due_date,
            reservation=reservation,
            returned_at=returned_at,
            **kwargs,
        )

    return _make_loan


@pytest.fixture
def make_fine(db, system_settings: SystemSettings) -> Callable[..., Fine]:
    def _make_fine(
        *,
        loan: Loan,
        amount: Decimal | None = None,
        days_overdue: int = 1,
        paid_at=None,
        paid_to_librarian=None,
        **kwargs,
    ) -> Fine:
        if amount is None:
            amount = system_settings.fine_per_day * days_overdue
        return Fine.objects.create(
            loan=loan,
            amount=amount,
            days_overdue=days_overdue,
            paid_at=paid_at,
            paid_to_librarian=paid_to_librarian,
            **kwargs,
        )

    return _make_fine


@pytest.fixture
def make_block(db, system_settings: SystemSettings) -> Callable[..., UserBlock]:
    def _make_block(
        *,
        user,
        reason: str = UserBlock.Reason.OVERDUE,
        blocked_from=None,
        blocked_until=None,
        created_by=None,
        **kwargs,
    ) -> UserBlock:
        now_ = timezone.now()
        if blocked_from is None:
            blocked_from = now_
        if blocked_until is None:
            blocked_until = now_ + timedelta(
                days=system_settings.block_days_after_overdue
            )
        return UserBlock.objects.create(
            user=user,
            reason=reason,
            blocked_from=blocked_from,
            blocked_until=blocked_until,
            created_by=created_by,
            **kwargs,
        )

    return _make_block


@pytest.fixture
def image_file() -> SimpleUploadedFile:
    from PIL import Image

    img = Image.new("RGB", (10, 10), color=(255, 0, 0))
    buf = BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    return SimpleUploadedFile("cover.png", buf.read(), content_type="image/png")


@pytest.fixture
def fixed_now() -> datetime:
    return timezone.make_aware(datetime(2026, 1, 1, 12, 0, 0))


@pytest.fixture
def freeze_fixed_now(fixed_now):
    with fg_freeze_time(fixed_now):
        yield


@pytest.fixture
def freeze_at():
    freezer: Optional[Any] = None

    def _freeze(when: str | datetime):
        nonlocal freezer

        if freezer is not None:
            freezer.stop()

        freezer = fg_freeze_time(when)
        freezer.start()
        return freezer

    yield _freeze

    if freezer is not None:
        freezer.stop()


@pytest.fixture
def frozen_now(freeze_at, fixed_now):
    freeze_at(fixed_now)
    return timezone.now()
