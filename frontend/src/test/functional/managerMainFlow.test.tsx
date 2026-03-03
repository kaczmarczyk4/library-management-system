import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import { Routes, Route } from "react-router-dom";
import MainLayout from "@/components/Layout/MainLayout";
import BooksManagementPage from "@/pages/Manager/BooksManagementPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockManagerUser, mockBooks } from "@/test/msw/handlers";

describe("Manager main flow (functional)", () => {
    it("shows manager menu and books management", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockManagerUser)),
            http.get("/api/books/", () =>
                HttpResponse.json({ results: mockBooks, count: mockBooks.length })
            )
        );

        renderWithProviders(
            <Routes>
                <Route
                    path="/books-management"
                    element={
                        <MainLayout>
                            <BooksManagementPage />
                        </MainLayout>
                    }
                />
            </Routes>,
            {
                routerProps: { initialEntries: ["/books-management"] },
            }
        );

        expect(await screen.findByText(/Manage Books/i)).toBeInTheDocument();

        expect(screen.getByRole("menuitem", { name: /Manage Books/i })).toBeInTheDocument();
    }, 10000);
});
