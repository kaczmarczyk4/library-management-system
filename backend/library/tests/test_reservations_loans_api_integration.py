import pytest
from django.urls import reverse

from library.models import Reservation, Loan, BookCopy


@pytest.mark.integration
def test_reader_can_create_reservation_for_available_book(
    auth_client,
    user,
    book,
    available_copy,
    system_settings,
):
    url = reverse("reservation-list")
    resp = auth_client.post(url, {"book": book.id}, format="json")
    assert resp.status_code == 201, resp.data

    reservation = Reservation.objects.get(
        user=user,
        book=book,
        status=Reservation.Status.ACTIVE,
    )

    assert reservation.user == user
    assert reservation.book == book
    assert reservation.book_copy is not None
    reservation.book_copy.refresh_from_db()
    assert reservation.book_copy.status == BookCopy.Status.RESERVED


@pytest.mark.integration
def test_reader_cannot_reserve_when_no_available_copies(
    auth_client,
    user,
    book,
    reserved_copy,
    system_settings,
):
    url = reverse("reservation-list")
    resp = auth_client.post(url, {"book": book.id}, format="json")
    assert resp.status_code == 400
    assert "No available copies for reservation." in str(resp.data)


@pytest.mark.integration
def test_librarian_can_create_loan_for_reader(
    librarian_client,
    reader_user,
    available_copy,
    system_settings,
):
    url = reverse("loan-list")
    payload = {
        "user": reader_user.id,
        "book_copy": available_copy.id,
    }
    resp = librarian_client.post(url, payload, format="json")
    assert resp.status_code == 201, resp.data

    loan = Loan.objects.get(
        user=reader_user,
        book_copy=available_copy,
        status=Loan.Status.ACTIVE,
    )

    assert loan.user == reader_user
    assert loan.book_copy == available_copy
    available_copy.refresh_from_db()
    assert available_copy.status == BookCopy.Status.BORROWED


@pytest.mark.integration
def test_librarian_can_return_loan_and_mark_copy_available(
    librarian_client,
    make_loan,
    reader_user,
    available_copy,
    system_settings,
):
    loan = make_loan(user=reader_user, book_copy=available_copy)
    url = reverse("loan-return-loan")

    resp = librarian_client.post(url, {"loan": loan.id}, format="json")
    assert resp.status_code == 200, resp.data

    loan.refresh_from_db()
    available_copy.refresh_from_db()

    assert loan.status == Loan.Status.RETURNED
    assert available_copy.status == BookCopy.Status.AVAILABLE
