import pytest

from rest_framework import serializers

from library.views import normalize_isbn, isbn10_to_isbn13, isbn13_to_isbn10


@pytest.mark.unit
@pytest.mark.parametrize(
    "raw,expected",
    [
        ("0-321-14653-0", "0321146530"),
        ("0321146530", "0321146530"),
        ("9780306406157", "9780306406157"),
        ("978-0-306-40615-7", "9780306406157"),
    ],
)
def test_normalize_isbn_valid(raw, expected):
    assert normalize_isbn(raw) == expected


@pytest.mark.unit
@pytest.mark.parametrize("raw", ["", "123", "abc", "12345678901", "1234567890X1"])
def test_normalize_isbn_invalid_raises(raw):
    with pytest.raises(serializers.ValidationError):
        normalize_isbn(raw)


@pytest.mark.unit
def test_isbn10_to_isbn13_roundtrip():
    isbn10 = "0306406152"
    isbn13 = isbn10_to_isbn13(isbn10)
    assert len(isbn13) == 13
    assert isbn13.startswith("978")
    back = isbn13_to_isbn10(isbn13)
    assert back == isbn10


@pytest.mark.unit
def test_isbn10_to_isbn13_invalid_length_raises():
    with pytest.raises(ValueError):
        isbn10_to_isbn13("123456789")


@pytest.mark.unit
def test_isbn13_to_isbn10_only_works_for_prefix_978():
    assert isbn13_to_isbn10("9790306406157") is None
