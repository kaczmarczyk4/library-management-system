import pytest
from django.urls import reverse
from rest_framework.test import APIClient


@pytest.mark.functional
def test_manager_can_view_statistics_dashboard_and_reports(
    manager_user,
    make_book,
    make_copy,
    make_loan,
    make_fine,
    reader_user,
    system_settings,
):
    book1 = make_book(title="Stats book 1")
    copy1 = make_copy(book=book1)
    loan1 = make_loan(user=reader_user, book_copy=copy1)
    fine1 = make_fine(loan=loan1, days_overdue=2)

    manager_client = APIClient()
    manager_client.force_authenticate(user=manager_user)

    stats_url = reverse("statistics")
    resp_stats = manager_client.get(stats_url)
    assert resp_stats.status_code == 200
    assert "books" in resp_stats.data
    assert "users" in resp_stats.data
    assert "loans" in resp_stats.data
    assert "fines" in resp_stats.data

    dashboard_url = reverse("dashboard")
    resp_dash = manager_client.get(dashboard_url)
    assert resp_dash.status_code == 200
    assert resp_dash.data["role"] == "manager"
    assert "total_books" in resp_dash.data
    assert "total_loans" in resp_dash.data

    report_books_url = reverse("report-books")
    resp_report = manager_client.get(report_books_url)
    assert resp_report.status_code == 200
    assert resp_report["Content-Type"] == "application/pdf"
