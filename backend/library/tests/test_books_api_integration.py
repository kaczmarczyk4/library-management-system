import pytest
from django.urls import reverse

from library.models import Book, BookCopy


@pytest.mark.integration
def test_librarian_can_create_book_with_copies(librarian_client):
    url = reverse("book-list")
    payload = {
        "title": "API created book",
        "authors_text": "Anon",
        "copies_count": 2,
    }

    resp = librarian_client.post(url, payload, format="multipart")
    assert resp.status_code == 201, resp.data

    book = Book.objects.get(title="API created book")

    assert book.title == "API created book"
    assert book.catalog_number is not None
    assert BookCopy.objects.filter(book=book).count() == 2


@pytest.mark.integration
def test_books_list_returns_created_book(api_client, librarian_client):
    create_url = reverse("book-list")
    payload = {"title": "List test book", "authors_text": "Anon"}
    resp_create = librarian_client.post(create_url, payload, format="multipart")
    assert resp_create.status_code == 201, resp_create.data

    list_url = reverse("book-list")
    resp = api_client.get(list_url)
    assert resp.status_code == 200

    if isinstance(resp.data, list):
        results = resp.data
    else:
        results = resp.data.get("results", [])

    assert any(b["title"] == "List test book" for b in results)


@pytest.mark.integration
def test_add_copy_creates_new_bookcopy(librarian_client):
    create_url = reverse("book-list")
    resp = librarian_client.post(
        create_url,
        {"title": "Copy test", "authors_text": "Anon"},
        format="multipart",
    )
    assert resp.status_code == 201, resp.data

    book = Book.objects.get(title="Copy test")

    assert BookCopy.objects.filter(book=book).count() == 1

    add_copy_url = reverse("book-add-copy", args=[book.id])
    resp2 = librarian_client.post(add_copy_url, {}, format="json")
    assert resp2.status_code == 201, resp2.data
    assert BookCopy.objects.filter(book=book).count() == 2


@pytest.mark.integration
def test_available_books_endpoint_returns_only_books_with_available_copies(
    librarian_client,
):
    create_url = reverse("book-list")

    resp1 = librarian_client.post(
        create_url,
        {"title": "Available book", "authors_text": "Anon"},
        format="multipart",
    )
    assert resp1.status_code == 201, resp1.data
    book1 = Book.objects.get(title="Available book")
    assert BookCopy.objects.filter(book=book1).count() == 1

    resp2 = librarian_client.post(
        create_url,
        {"title": "Borrowed book", "authors_text": "Anon"},
        format="multipart",
    )
    assert resp2.status_code == 201, resp2.data
    book2 = Book.objects.get(title="Borrowed book")
    copy2 = book2.copies.first()
    copy2.status = BookCopy.Status.BORROWED
    copy2.save()

    url = reverse("book-available")
    resp = librarian_client.get(url)
    assert resp.status_code == 200

    titles = [b["title"] for b in resp.data]
    assert "Available book" in titles
    assert "Borrowed book" not in titles
