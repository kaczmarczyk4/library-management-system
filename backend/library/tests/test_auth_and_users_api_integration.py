import pytest
from decimal import Decimal
from django.urls import reverse


@pytest.mark.integration
def test_login_with_valid_credentials(api_client, user):
    url = reverse("login")
    resp = api_client.post(
        url,
        {"username": user.username, "password": "pass12345"},
        format="json",
    )
    assert resp.status_code == 200
    assert resp.data["user"]["username"] == user.username


@pytest.mark.integration
def test_login_with_invalid_credentials(api_client, user):
    url = reverse("login")
    resp = api_client.post(
        url,
        {"username": user.username, "password": "wrong"},
        format="json",
    )
    assert resp.status_code == 401


@pytest.mark.integration
def test_logout_requires_authentication(api_client):
    logout_url = reverse("logout")
    resp = api_client.post(logout_url, format="json")
    assert resp.status_code in (401, 403)


@pytest.mark.integration
def test_user_list_for_manager_shows_only_librarians(
    manager_client, librarian_user, reader_user
):
    url = reverse("user-list")
    resp = manager_client.get(url)
    assert resp.status_code == 200

    if isinstance(resp.data, list):
        results = resp.data
    else:
        results = resp.data.get("results", [])

    usernames = [u["username"] for u in results]
    assert librarian_user.username in usernames
    assert reader_user.username not in usernames


@pytest.mark.integration
def test_user_list_for_librarian_shows_only_readers(
    librarian_client, librarian_user, reader_user
):
    url = reverse("user-list")
    resp = librarian_client.get(url)
    assert resp.status_code == 200

    if isinstance(resp.data, list):
        results = resp.data
    else:
        results = resp.data.get("results", [])

    usernames = [u["username"] for u in results]
    assert reader_user.username in usernames
    assert librarian_user.username not in usernames


@pytest.mark.integration
def test_user_me_returns_current_user(auth_client, user):
    url = reverse("user-me")
    resp = auth_client.get(url)
    assert resp.status_code == 200
    assert resp.data["username"] == user.username


@pytest.mark.integration
def test_user_fines_endpoint_returns_all_fines(
    auth_client, make_loan, make_fine, user, available_copy, system_settings
):
    loan = make_loan(user=user, book_copy=available_copy)
    fine = make_fine(loan=loan, days_overdue=2)

    url = reverse("user-fines", args=[user.id])
    resp = auth_client.get(url)
    assert resp.status_code == 200
    assert len(resp.data) == 1

    response_amount = Decimal(str(resp.data[0]["amount"]))
    fine_amount = Decimal(str(fine.amount))

    assert response_amount == fine_amount
