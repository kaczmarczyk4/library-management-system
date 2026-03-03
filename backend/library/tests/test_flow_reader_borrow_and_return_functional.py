import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from library.models import Loan, Book, BookCopy


@pytest.mark.functional
def test_full_flow_reader_sees_borrow_and_return(
    librarian_user,
    reader_user,
    system_settings,
):
    librarian_client = APIClient()
    librarian_client.force_authenticate(user=librarian_user)

    create_book_url = reverse("book-list")
    resp_book = librarian_client.post(
        create_book_url,
        {"title": "Flow book", "authors_text": "Anon"},
        format="multipart",
    )
    assert resp_book.status_code == 201, resp_book.data

    book = Book.objects.get(title="Flow book")
    book_id = book.id

    copies_url = reverse("book-copies", args=[book_id])
    resp_copies = librarian_client.get(copies_url)
    assert resp_copies.status_code == 200
    assert len(resp_copies.data) >= 1

    copy_id = resp_copies.data[0]["id"]
    copy = BookCopy.objects.get(id=copy_id)

    loan_create_url = reverse("loan-list")
    resp_loan = librarian_client.post(
        loan_create_url,
        {"user": reader_user.id, "book_copy": copy_id},
        format="json",
    )
    assert resp_loan.status_code == 201, resp_loan.data

    loan = Loan.objects.get(user=reader_user, book_copy=copy)
    loan_id = loan.id

    reader_client = APIClient()
    login_url = reverse("login")
    resp_login = reader_client.post(
        login_url,
        {"username": reader_user.username, "password": "pass12345"},
        format="json",
    )
    assert resp_login.status_code == 200

    my_loans_url = "/api/loans/my_loans/"
    resp_my_loans = reader_client.get(my_loans_url)
    assert resp_my_loans.status_code == 200
    assert any(l["id"] == loan_id for l in resp_my_loans.data)

    return_url = reverse("loan-return-loan")
    resp_return = librarian_client.post(
        return_url,
        {"loan": loan_id},
        format="json",
    )
    assert resp_return.status_code == 200, resp_return.data

    resp_my_loans_after = reader_client.get(my_loans_url)
    assert resp_my_loans_after.status_code == 200
    loan_data = next(l for l in resp_my_loans_after.data if l["id"] == loan_id)
    assert loan_data["status"] == Loan.Status.RETURNED
