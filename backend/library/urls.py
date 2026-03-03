from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    UserViewSet,
    AuthorViewSet,
    BookViewSet,
    BookCopyViewSet,
    ReservationViewSet,
    LoanViewSet,
    FineViewSet,
    UserBlockViewSet,
    SystemSettingsView,
    SystemLogViewSet,
    StatisticsView,
    DashboardView,
    ReportView,
    PopularBooksView,
    SessionLoginView,
    SessionLogoutView,
    csrf,
)

router = DefaultRouter()
router.register(r"users", UserViewSet, basename="user")
router.register(r"authors", AuthorViewSet, basename="author")
router.register(r"books", BookViewSet, basename="book")
router.register(r"book-copies", BookCopyViewSet, basename="bookcopy")
router.register(r"reservations", ReservationViewSet, basename="reservation")
router.register(r"loans", LoanViewSet, basename="loan")
router.register(r"fines", FineViewSet, basename="fine")
router.register(r"blocks", UserBlockViewSet, basename="userblock")
router.register(r"system-logs", SystemLogViewSet, basename="systemlog")

urlpatterns = [
    path("auth/csrf/", csrf, name="csrf"),
    path("auth/login/", SessionLoginView.as_view(), name="login"),
    path("auth/logout/", SessionLogoutView.as_view(), name="logout"),
    path("", include(router.urls)),
    path("system-settings/", SystemSettingsView.as_view(), name="system-settings"),
    path("statistics/", StatisticsView.as_view(), name="statistics"),
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("reports/", ReportView.as_view(), name="reports"),
    path(
        "reports/books/",
        ReportView.as_view(),
        {"report_type": "books"},
        name="report-books",
    ),
    path(
        "reports/users/",
        ReportView.as_view(),
        {"report_type": "users"},
        name="report-users",
    ),
    path(
        "reports/loans/",
        ReportView.as_view(),
        {"report_type": "loans"},
        name="report-loans",
    ),
    path(
        "reports/overdue/",
        ReportView.as_view(),
        {"report_type": "overdue"},
        name="report-overdue",
    ),
    path("popular-books/", PopularBooksView.as_view(), name="popular-books"),
]
