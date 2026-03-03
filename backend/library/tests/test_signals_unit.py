import pytest

from django.contrib.auth import get_user_model

from library.models import Book, BookCopy


User = get_user_model()


@pytest.mark.unit
def test_generate_username_for_new_reader_without_username(db):
    user = User(
        username="",
        email="reader@example.com",
        is_staff=False,
        is_superuser=False,
    )
    user.set_password("pass12345")
    user.save()

    assert user.username.isdigit()
    assert len(user.username) == 7


@pytest.mark.unit
def test_preserve_username_for_existing_user(db):
    u = User.objects.create_user(
        username="1234567",
        password="pass12345",
        email="reader@example.com",
    )
    old_username = u.username
    u.first_name = "Changed"
    u.save()

    u.refresh_from_db()
    assert u.username == old_username


@pytest.mark.unit
def test_generate_catalog_number_for_book_without_number(db):
    book = Book.objects.create(
        catalog_number="",
        title="Signal test book",
    )
    assert book.catalog_number.isdigit()
    assert len(book.catalog_number) == 8


@pytest.mark.unit
def test_generate_inventory_number_for_bookcopy_without_number(db, make_book):
    book = make_book()
    copy = BookCopy.objects.create(book=book, inventory_number="")
    assert copy.inventory_number.isdigit()
    assert len(copy.inventory_number) == 10
