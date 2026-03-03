from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from library.models import Reservation, BookCopy, SystemLog


class Command(BaseCommand):
    help = "Marks expired reservations and releases reserved book copies."

    def handle(self, *args, **options):
        now = timezone.now()

        reservations = Reservation.objects.select_related(
            "user", "book", "book_copy"
        ).filter(
            status=Reservation.Status.ACTIVE,
            expires_at__lt=now,
        )

        total = reservations.count()
        self.stdout.write(f"Found {total} active reservations past expiry date.")

        processed = 0

        for reservation in reservations:
            with transaction.atomic():
                book_copy = reservation.book_copy
                if book_copy and book_copy.status == BookCopy.Status.RESERVED:
                    book_copy.status = BookCopy.Status.AVAILABLE
                    book_copy.save(update_fields=["status"])

                reservation.status = Reservation.Status.EXPIRED
                reservation.save(update_fields=["status"])

                SystemLog.log(
                    action=SystemLog.Action.RESERVATION_EXPIRED,
                    performed_by=None,
                    target_user=reservation.user,
                )

                processed += 1

                self.stdout.write(
                    self.style.WARNING(
                        f"Reservation {reservation.id} for user "
                        f"{reservation.user.username} marked as EXPIRED."
                    )
                )

        self.stdout.write(
            self.style.SUCCESS(
                f"Processing expired reservations finished. "
                f"Updated {processed} of {total} reservations."
            )
        )
