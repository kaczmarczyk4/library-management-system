from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from library.models import Loan, UserBlock, SystemSettings, SystemLog


class Command(BaseCommand):
    help = "Marks overdue loans and creates user blocks when needed."

    def handle(self, *args, **options):
        now = timezone.now()
        settings = SystemSettings.get_settings()

        loans = Loan.objects.select_related(
            "user", "book_copy", "book_copy__book"
        ).filter(
            status__in=[Loan.Status.ACTIVE, Loan.Status.OVERDUE],
            returned_at__isnull=True,
            due_date__lt=now,
        )

        self.stdout.write(f"Found {loans.count()} overdue/active loans past due date.")

        processed_user_ids = set()

        for loan in loans:
            with transaction.atomic():
                if loan.status == Loan.Status.ACTIVE:
                    loan.status = Loan.Status.OVERDUE
                    loan.save(update_fields=["status"])

                    SystemLog.log(
                        action=SystemLog.Action.LOAN_OVERDUE,
                        performed_by=None,
                        target_user=loan.user,
                    )

                if loan.user_id in processed_user_ids:
                    continue

                processed_user_ids.add(loan.user_id)

                blocked_until = now + timedelta(days=settings.block_days_after_overdue)

                UserBlock.objects.create(
                    user=loan.user,
                    reason=UserBlock.Reason.OVERDUE,
                    blocked_from=now,
                    blocked_until=blocked_until,
                    created_by=None,
                )

                SystemLog.log(
                    action=SystemLog.Action.USER_BLOCK_CREATED,
                    performed_by=None,
                    target_user=loan.user,
                )

                self.stdout.write(
                    self.style.WARNING(
                        f"New overdue block created for user: {loan.user.username}"
                    )
                )

        self.stdout.write(self.style.SUCCESS("Processing overdue loans finished."))
