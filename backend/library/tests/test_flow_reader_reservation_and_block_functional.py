import pytest
from django.urls import reverse
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APIClient

from library.models import Reservation, Loan, Fine, UserBlock, Book, BookCopy


@pytest.mark.functional
def test_flow_reservation_then_overdue_and_block(
    librarian_user,
    reader_user,
    system_settings,
):
    librarian_client = APIClient()
    librarian_client.force_authenticate(user=librarian_user)

    create_book_url = reverse("book-list")
    resp_book = librarian_client.post(
        create_book_url,
        {"title": "Flow reservation book", "authors_text": "Anon"},
        format="multipart",
    )
    assert resp_book.status_code == 201, resp_book.data

    book = Book.objects.get(title="Flow reservation book")
    book_id = book.id

    copies_url = reverse("book-copies", args=[book_id])
    resp_copies = librarian_client.get(copies_url)
    assert resp_copies.status_code == 200
    assert len(resp_copies.data) >= 1

    copy_id = resp_copies.data[0]["id"]
    copy = BookCopy.objects.get(id=copy_id)

    reader_client = APIClient()
    login_url = reverse("login")
    resp_login = reader_client.post(
        login_url,
        {"username": reader_user.username, "password": "pass12345"},
        format="json",
    )
    assert resp_login.status_code == 200

    reservation_url = reverse("reservation-list")
    resp_res = reader_client.post(
        reservation_url,
        {"book": book_id},
        format="json",
    )
    assert resp_res.status_code == 201, resp_res.data

    reservation = Reservation.objects.get(user=reader_user, book=book)
    reservation_id = reservation.id
    assert reservation.status == Reservation.Status.ACTIVE

    loan_create_url = reverse("loan-list")
    resp_loan = librarian_client.post(
        loan_create_url,
        {
            "user": reader_user.id,
            "book_copy": copy_id,
            "reservation": reservation_id,
        },
        format="json",
    )
    assert resp_loan.status_code == 201, resp_loan.data

    loan = Loan.objects.get(user=reader_user, book_copy=copy, reservation=reservation)
    loan_id = loan.id

    loan.due_date = timezone.now() - timedelta(days=3)
    loan.save()

    return_url = reverse("loan-return-loan")
    resp_return = librarian_client.post(return_url, {"loan": loan_id}, format="json")
    assert resp_return.status_code == 200, resp_return.data

    loan.refresh_from_db()
    assert loan.status == Loan.Status.RETURNED

    fine = Fine.objects.get(loan=loan)
    block = UserBlock.objects.get(user=reader_user)
    assert fine.amount > 0
    assert fine.is_paid is False
    assert block.is_active

    dashboard_url = reverse("dashboard")
    resp_dash = reader_client.get(dashboard_url)
    assert resp_dash.status_code == 200

    data = resp_dash.data
    assert data["role"] == "reader"
    assert data["unpaid_fines"] > 0
    assert data["active_block"] is not None
