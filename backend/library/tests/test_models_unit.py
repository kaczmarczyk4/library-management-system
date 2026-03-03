import pytest
from django.utils import timezone
from datetime import timedelta

from library.models import (
    BookCopy,
    UserBlock,
    Reservation,
)


@pytest.mark.unit
def test_book_available_and_total_copies_count(make_book, make_copy):
    book = make_book()
    copy1 = make_copy(book=book, status=BookCopy.Status.AVAILABLE)
    copy2 = make_copy(book=book, status=BookCopy.Status.AVAILABLE)
    copy3 = make_copy(book=book, status=BookCopy.Status.BORROWED)

    assert book.total_copies_count == 3
    assert book.available_copies_count == 2
    assert copy1.book == book
    assert copy2.book == book
    assert copy3.book == book


@pytest.mark.unit
def test_bookcopy_status_properties(make_copy):
    copy_available = make_copy(status=BookCopy.Status.AVAILABLE)
    copy_reserved = make_copy(status=BookCopy.Status.RESERVED)
    copy_borrowed = make_copy(status=BookCopy.Status.BORROWED)
    copy_damaged = make_copy(status=BookCopy.Status.DAMAGED)
    copy_lost = make_copy(status=BookCopy.Status.LOST)

    assert copy_available.is_available
    assert not copy_available.is_reserved
    assert not copy_available.is_borrowed

    assert copy_reserved.is_reserved
    assert not copy_reserved.is_available

    assert copy_borrowed.is_borrowed
    assert not copy_borrowed.is_available

    assert copy_damaged.is_damaged
    assert copy_lost.is_lost


@pytest.mark.unit
def test_reservation_status_properties(make_reservation, user, book, available_copy):
    reservation = make_reservation(
        user=user,
        book=book,
        book_copy=available_copy,
        status=Reservation.Status.ACTIVE,
    )
    assert reservation.is_active
    assert not reservation.is_completed
    assert not reservation.is_cancelled
    assert not reservation.is_expired

    reservation.status = Reservation.Status.CANCELLED
    assert reservation.is_cancelled
    assert not reservation.is_active


@pytest.mark.unit
def test_loan_is_overdue_and_days_overdue(
    make_loan,
    user,
    available_copy,
    make_copy,
    system_settings,
    freeze_at,
):
    past_due = timezone.now() - timedelta(days=5)
    future_due = timezone.now() + timedelta(days=5)

    loan_overdue = make_loan(user=user, book_copy=available_copy, due_date=past_due)

    other_copy = make_copy(book=available_copy.book, status=BookCopy.Status.AVAILABLE)
    loan_not_overdue = make_loan(
        user=user,
        book_copy=other_copy,
        due_date=future_due,
    )

    freeze_at(timezone.now())

    assert loan_overdue.is_overdue is True
    assert loan_not_overdue.is_overdue is False

    days = loan_overdue.days_overdue
    assert days >= 5


@pytest.mark.unit
def test_loan_days_overdue_returned_uses_returned_at(
    make_loan, user, available_copy, system_settings
):
    due_date = timezone.now() - timedelta(days=3)
    loan = make_loan(user=user, book_copy=available_copy, due_date=due_date)

    loan.returned_at = loan.due_date + timedelta(days=2)
    loan.save()

    assert loan.days_overdue == 2


@pytest.mark.unit
def test_fine_is_paid_property(
    make_fine, make_loan, user, available_copy, system_settings
):
    loan = make_loan(user=user, book_copy=available_copy)
    fine = make_fine(loan=loan, days_overdue=3)

    assert fine.is_paid is False

    fine.paid_at = timezone.now()
    fine.save()

    assert fine.is_paid is True


@pytest.mark.unit
def test_userblock_is_active_property(make_block, user, system_settings, freeze_at):
    now = timezone.now()
    future = now + timedelta(days=3)
    past = now - timedelta(days=3)

    block_active = make_block(
        user=user,
        reason=UserBlock.Reason.OVERDUE,
        blocked_from=past,
        blocked_until=future,
    )
    block_inactive = make_block(
        user=user,
        reason=UserBlock.Reason.OVERDUE,
        blocked_from=past,
        blocked_until=past,
    )

    freeze_at(now)

    assert block_active.is_active is True
    assert block_inactive.is_active is False
