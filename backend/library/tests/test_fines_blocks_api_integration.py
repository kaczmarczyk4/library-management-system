import pytest
from django.urls import reverse
from django.utils import timezone
from datetime import timedelta

from library.models import Loan, Fine, UserBlock, BookCopy


@pytest.mark.integration
def test_return_overdue_loan_creates_fine_and_block(
    librarian_client, make_loan, reader_user, available_copy, system_settings
):
    past_due = timezone.now() - timedelta(days=3)
    loan = make_loan(user=reader_user, book_copy=available_copy, due_date=past_due)

    assert Fine.objects.count() == 0
    assert UserBlock.objects.count() == 0

    url = reverse("loan-return-loan")
    resp = librarian_client.post(url, {"loan": loan.id}, format="json")
    assert resp.status_code == 200, resp.data

    loan.refresh_from_db()
    available_copy.refresh_from_db()

    assert loan.status == Loan.Status.RETURNED
    assert available_copy.status == BookCopy.Status.AVAILABLE

    fine = Fine.objects.get(loan=loan)
    assert fine.days_overdue > 0
    assert fine.amount > 0

    block = UserBlock.objects.get(user=reader_user)
    assert block.is_active


@pytest.mark.integration
def test_pay_fine_marks_it_as_paid(
    librarian_client, make_loan, make_fine, reader_user, available_copy, system_settings
):
    loan = make_loan(user=reader_user, book_copy=available_copy)
    fine = make_fine(loan=loan, days_overdue=2)

    url = reverse("fine-pay")
    resp = librarian_client.post(url, {"fine": fine.id}, format="json")
    assert resp.status_code == 200, resp.data

    fine.refresh_from_db()
    assert fine.is_paid is True
    assert fine.paid_to_librarian is not None
