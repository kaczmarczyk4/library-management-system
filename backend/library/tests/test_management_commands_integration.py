import pytest
from django.core.management import call_command
from django.utils import timezone
from datetime import timedelta

from library.models import Reservation, Loan, BookCopy, SystemLog


@pytest.mark.integration
def test_process_expired_reservations_marks_them_expired_and_releases_copy(
    make_reservation, user, book, available_copy, system_settings
):
    expired_at = timezone.now() - timedelta(days=1)
    reservation = make_reservation(
        user=user,
        book=book,
        book_copy=available_copy,
        expires_at=expired_at,
    )

    available_copy.status = BookCopy.Status.RESERVED
    available_copy.save()

    call_command("process_expired_reservations")

    reservation.refresh_from_db()
    available_copy.refresh_from_db()

    assert reservation.status == Reservation.Status.EXPIRED
    assert available_copy.status == BookCopy.Status.AVAILABLE


@pytest.mark.integration
def test_process_overdue_loans_marks_loans_overdue_and_creates_block(
    make_loan, reader_user, available_copy, system_settings
):
    past_due = timezone.now() - timedelta(days=2)
    loan = make_loan(user=reader_user, book_copy=available_copy, due_date=past_due)

    call_command("process_overdue_loans")

    loan.refresh_from_db()
    assert loan.status == Loan.Status.OVERDUE

    assert reader_user.blocks.count() == 1
    assert SystemLog.objects.filter(
        target_user=reader_user,
        action=SystemLog.Action.USER_BLOCK_CREATED,
    ).exists()
