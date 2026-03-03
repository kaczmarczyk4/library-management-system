import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import { Routes, Route } from "react-router-dom";
import MainLayout from "@/components/Layout/MainLayout";
import UsersManagementPage from "@/pages/Librarian/UsersManagementPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockLibrarianUser, mockReaders } from "@/test/msw/handlers";

describe("Librarian main flow (functional)", () => {
    it("shows librarian menu and readers management", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockLibrarianUser)),
            http.get("/api/users/", ({ request }) => {
                const url = new URL(request.url);
                if (url.searchParams.get("role") === "READER") {
                    return HttpResponse.json({
                        results: mockReaders,
                        count: mockReaders.length,
                    });
                }
                return HttpResponse.json({ results: [], count: 0 });
            })
        );

        renderWithProviders(
            <Routes>
                <Route
                    path="/users"
                    element={
                        <MainLayout>
                            <UsersManagementPage />
                        </MainLayout>
                    }
                />
            </Routes>,
            {
                routerProps: { initialEntries: ["/users"] },
            }
        );

        expect(await screen.findByText(/Readers Management/i)).toBeInTheDocument();

        expect(screen.getByRole("menuitem", { name: /Readers/i })).toBeInTheDocument();
    }, 10000);
});
