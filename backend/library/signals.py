from django.db import transaction
from django.dispatch import receiver
from django.db.models.signals import pre_save, post_delete
from django.core.files.storage import default_storage

from .models import CustomUser, Book, BookCopy


@receiver(pre_save, sender=CustomUser)
def generate_user_number(sender, instance: CustomUser, **kwargs):
    if instance.pk:
        return

    if instance.username:
        return

    if instance.is_staff or instance.is_superuser:
        return

    with transaction.atomic():
        last_user = (
            CustomUser.objects.select_for_update()
            .filter(is_staff=False, is_superuser=False)
            .filter(username__regex=r"^\d{7}$")
            .order_by("-username")
            .first()
        )

        if last_user:
            next_number = int(last_user.username) + 1
        else:
            next_number = 1

        instance.username = f"{next_number:07d}"


@receiver(pre_save, sender=Book)
def generate_catalog_number(sender, instance: Book, **kwargs):
    if instance.pk:
        return

    if instance.catalog_number:
        return

    with transaction.atomic():
        last_book = (
            Book.objects.select_for_update()
            .filter(catalog_number__regex=r"^\d{8}$")
            .order_by("-catalog_number")
            .first()
        )

        if last_book:
            next_number = int(last_book.catalog_number) + 1
        else:
            next_number = 1

        instance.catalog_number = f"{next_number:08d}"


@receiver(pre_save, sender=BookCopy)
def generate_inventory_number(sender, instance: BookCopy, **kwargs):
    if instance.pk:
        return

    if instance.inventory_number:
        return

    with transaction.atomic():
        last_book_copy = (
            BookCopy.objects.select_for_update()
            .filter(inventory_number__regex=r"^\d{10}$")
            .order_by("-inventory_number")
            .first()
        )

        if last_book_copy:
            next_number = int(last_book_copy.inventory_number) + 1
        else:
            next_number = 1

        instance.inventory_number = f"{next_number:010d}"


@receiver(pre_save, sender=Book)
def delete_old_cover_on_update(sender, instance: Book, **kwargs):
    if not instance.pk:
        return

    try:
        old = Book.objects.get(pk=instance.pk)
    except Book.DoesNotExist:
        return

    if old.cover_image and old.cover_image != instance.cover_image:
        if default_storage.exists(old.cover_image.name):
            default_storage.delete(old.cover_image.name)


@receiver(post_delete, sender=Book)
def delete_cover_on_book_delete(sender, instance: Book, **kwargs):
    if instance.cover_image:
        try:
            if default_storage.exists(instance.cover_image.name):
                default_storage.delete(instance.cover_image.name)
        except Exception:
            pass
