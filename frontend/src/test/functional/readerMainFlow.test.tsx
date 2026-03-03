import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import { Routes, Route } from "react-router-dom";
import MainLayout from "@/components/Layout/MainLayout";
import DashboardPage from "@/pages/DashboardPage";
import MyLoansPage from "@/pages/Reader/MyLoansPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockReaderUser, mockDashboardReader, mockLoans } from "@/test/msw/handlers";

describe("Reader main flow (functional)", () => {
    it("allows reader to see dashboard and My Loans", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockReaderUser)),
            http.get("/api/dashboard/", () => HttpResponse.json(mockDashboardReader)),
            http.get("/api/loans/my/", () => HttpResponse.json(mockLoans))
        );

        renderWithProviders(
            <Routes>
                <Route
                    path="/dashboard"
                    element={
                        <MainLayout>
                            <DashboardPage />
                        </MainLayout>
                    }
                />
                <Route
                    path="/my-loans"
                    element={
                        <MainLayout>
                            <MyLoansPage />
                        </MainLayout>
                    }
                />
            </Routes>,
            {
                routerProps: { initialEntries: ["/dashboard"] },
            }
        );

        expect(await screen.findByText(/Dashboard - Reader/i)).toBeInTheDocument();
        expect(screen.getByText(/My Loans/i)).toBeInTheDocument();
    }, 10000);
});
