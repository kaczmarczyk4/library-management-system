import pytest
from rest_framework.test import APIRequestFactory

from library.permissions import (
    IsSuperUser,
    IsManager,
    IsLibrarianOrManager,
    IsLibrarian,
    IsReader,
)


@pytest.fixture
def rf():
    return APIRequestFactory()


@pytest.mark.unit
def test_is_superuser_permission_allows_only_superuser(rf, superuser, user):
    view = object()

    req_super = rf.get("/")
    req_super.user = superuser

    req_normal = rf.get("/")
    req_normal.user = user

    perm = IsSuperUser()

    assert perm.has_permission(req_super, view) is True
    assert perm.has_permission(req_normal, view) is False


@pytest.mark.unit
def test_is_manager_allows_only_manager(rf, manager_user, librarian_user, user):
    view = object()
    perm = IsManager()

    req_manager = rf.get("/")
    req_manager.user = manager_user

    req_librarian = rf.get("/")
    req_librarian.user = librarian_user

    req_reader = rf.get("/")
    req_reader.user = user

    assert perm.has_permission(req_manager, view) is True
    assert perm.has_permission(req_librarian, view) is False
    assert perm.has_permission(req_reader, view) is False


@pytest.mark.unit
def test_is_librarian_allows_only_librarian(rf, librarian_user, manager_user, user):
    view = object()
    perm = IsLibrarian()

    req_librarian = rf.get("/")
    req_librarian.user = librarian_user

    req_manager = rf.get("/")
    req_manager.user = manager_user

    req_reader = rf.get("/")
    req_reader.user = user

    assert perm.has_permission(req_librarian, view) is True
    assert perm.has_permission(req_manager, view) is False
    assert perm.has_permission(req_reader, view) is False


@pytest.mark.unit
def test_is_librarian_or_manager_allows_both(rf, librarian_user, manager_user, user):
    view = object()
    perm = IsLibrarianOrManager()

    req_librarian = rf.get("/")
    req_librarian.user = librarian_user

    req_manager = rf.get("/")
    req_manager.user = manager_user

    req_reader = rf.get("/")
    req_reader.user = user

    assert perm.has_permission(req_librarian, view) is True
    assert perm.has_permission(req_manager, view) is True
    assert perm.has_permission(req_reader, view) is False


@pytest.mark.unit
def test_is_reader_allows_only_reader(rf, librarian_user, manager_user, user):
    view = object()
    perm = IsReader()

    req_reader = rf.get("/")
    req_reader.user = user

    req_librarian = rf.get("/")
    req_librarian.user = librarian_user

    req_manager = rf.get("/")
    req_manager.user = manager_user

    assert perm.has_permission(req_reader, view) is True
    assert perm.has_permission(req_librarian, view) is False
    assert perm.has_permission(req_manager, view) is False
