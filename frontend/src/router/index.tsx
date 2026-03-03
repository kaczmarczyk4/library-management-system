import { createBrowserRouter } from "react-router-dom";
import MainLayout from "@/components/Layout/MainLayout";
import ProtectedRoute from "@/components/ProtectedRoute";

import HomePage from "@/pages/HomePage";
import BooksPage from "@/pages/BooksPage";
import BookDetailPage from "@/pages/BookDetailPage";
import LoginPage from "@/pages/LoginPage";
import AccessDeniedPage from "@/pages/AccessDeniedPage";
import NotFoundPage from "@/pages/NotFoundPage";

import DashboardPage from "@/pages/DashboardPage";

import MyReservationsPage from "@/pages/Reader/MyReservationsPage";
import MyLoansPage from "@/pages/Reader/MyLoansPage";
import MyFinesPage from "@/pages/Reader/MyFinesPage";
import MyHistoryPage from "@/pages/Reader/MyHistoryPage";
import AccountPage from "@/pages/AccountPage";

import UsersManagementPage from "@/pages/Librarian/UsersManagementPage";
import UserDetailPage from "@/pages/Librarian/UserDetailPage";
import LoansManagementPage from "@/pages/Librarian/LoansManagementPage";
import ReservationsManagementPage from "@/pages/Librarian/ReservationsManagementPage";
import BlocksManagementPage from "@/pages/Librarian/BlocksManagementPage";
import FinesManagementPage from "@/pages/Librarian/FinesManagementPage";

import LibrariansManagementPage from "@/pages/Manager/LibrariansManagementPage";
import BooksManagementPage from "@/pages/Manager/BooksManagementPage";
import ReportsPage from "@/pages/Manager/ReportsPage";
import StatisticsPage from "@/pages/Manager/StatisticsPage";
import SystemLogsPage from "@/pages/Manager/SystemLogsPage";
import SystemSettingsPage from "@/pages/Manager/SystemSettingsPage";

export const router = createBrowserRouter([
    {
        path: "/login",
        element: <LoginPage />,
    },
    {
        path: "/",
        element: (
            <MainLayout>
                <BooksPage />
            </MainLayout>
        ),
    },
    {
        path: "/books",
        element: (
            <MainLayout>
                <BooksPage />
            </MainLayout>
        ),
    },
    {
        path: "/books/:id",
        element: (
            <MainLayout>
                <BookDetailPage />
            </MainLayout>
        ),
    },
    {
        path: "/home",
        element: (
            <MainLayout>
                <HomePage />
            </MainLayout>
        ),
    },

    {
        path: "/dashboard",
        element: (
            <MainLayout>
                <ProtectedRoute>
                    <DashboardPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/my-reservations",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["READER"]}>
                    <MyReservationsPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/my-loans",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["READER"]}>
                    <MyLoansPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/my-fines",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["READER"]}>
                    <MyFinesPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/my-history",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["READER"]}>
                    <MyHistoryPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/account",
        element: (
            <MainLayout>
                <ProtectedRoute>
                    <AccountPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/users",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["LIBRARIAN"]}>
                    <UsersManagementPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/users/:id",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["LIBRARIAN"]}>
                    <UserDetailPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/loans",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["LIBRARIAN", "MANAGER"]}>
                    <LoansManagementPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/reservations",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["LIBRARIAN"]}>
                    <ReservationsManagementPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/blocks",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["LIBRARIAN"]}>
                    <BlocksManagementPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/fines",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["LIBRARIAN"]}>
                    <FinesManagementPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/librarians",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                    <LibrariansManagementPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/books-management",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                    <BooksManagementPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/reports",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                    <ReportsPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/statistics",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                    <StatisticsPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/system-logs",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                    <SystemLogsPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },
    {
        path: "/system-settings",
        element: (
            <MainLayout>
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                    <SystemSettingsPage />
                </ProtectedRoute>
            </MainLayout>
        ),
    },

    {
        path: "/access-denied",
        element: (
            <MainLayout>
                <AccessDeniedPage />
            </MainLayout>
        ),
    },
    {
        path: "*",
        element: (
            <MainLayout>
                <NotFoundPage />
            </MainLayout>
        ),
    },
]);
