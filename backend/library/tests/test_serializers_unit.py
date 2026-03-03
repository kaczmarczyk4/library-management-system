import pytest
from django.utils import timezone
from rest_framework.request import Request
from rest_framework.test import APIRequestFactory

from library.serializers import (
    UserDetailSerializer,
    BookListSerializer,
    ReservationCreateSerializer,
)
from library.models import BookCopy, Loan


@pytest.fixture
def drf_rf():
    return APIRequestFactory()


@pytest.mark.unit
def test_user_detail_serializer_aggregates_counts(
    user,
    make_loan,
    make_reservation,
    system_settings,
    available_copy,
    book,
    make_copy,
):
    make_loan(user=user, book_copy=available_copy)

    other_copy = make_copy(book=book, status=BookCopy.Status.AVAILABLE)
    make_loan(
        user=user,
        book_copy=other_copy,
        status=Loan.Status.RETURNED,
        returned_at=timezone.now(),
    )

    make_reservation(user=user, book=book)

    serializer = UserDetailSerializer(user)
    data = serializer.data

    assert data["active_loans_count"] == 1
    assert data["active_reservations_count"] == 1
    assert data["active_block"] is None
    assert data["unpaid_fines_total"] == 0


@pytest.mark.unit
def test_book_list_serializer_cover_url_uses_cover_image(
    drf_rf,
    make_book,
    image_file,
):
    request = drf_rf.get("/api/books/")
    book = make_book()
    book.cover_image.save("cover.jpg", image_file, save=True)

    serializer = BookListSerializer(book, context={"request": Request(request)})
    data = serializer.data

    assert data["cover_url"] is not None
    assert data["cover_url"].startswith("http")


@pytest.mark.unit
def test_book_list_serializer_cover_url_falls_back_to_open_library_id(
    drf_rf,
    make_book,
):
    request = drf_rf.get("/api/books/")
    book = make_book()
    book.open_library_cover_id = "12345"
    book.save()

    serializer = BookListSerializer(book, context={"request": Request(request)})
    data = serializer.data

    assert "covers.openlibrary.org" in data["cover_url"]


@pytest.mark.unit
def test_reservation_create_serializer_requires_authenticated_reader(
    book,
    available_copy,
    system_settings,
):
    serializer = ReservationCreateSerializer(data={"book": book.id}, context={})
    assert serializer.is_valid() is False
    assert "user must be logged in" in str(serializer.errors).lower()
