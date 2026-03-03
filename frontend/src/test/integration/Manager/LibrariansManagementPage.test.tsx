import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import LibrariansManagementPage from "@/pages/Manager/LibrariansManagementPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockManagerUser, mockLibrarians } from "@/test/msw/handlers";

describe("LibrariansManagementPage (integration)", () => {
    it("renders librarians table", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockManagerUser)),
            http.get("/api/users/", ({ request }) => {
                const url = new URL(request.url);
                if (url.searchParams.get("role") === "LIBRARIAN") {
                    return HttpResponse.json({
                        results: mockLibrarians,
                        count: mockLibrarians.length,
                    });
                }
                return HttpResponse.json({ results: [], count: 0 });
            })
        );

        renderWithProviders(<LibrariansManagementPage />);

        expect(await screen.findByText(/Librarians Management/i)).toBeInTheDocument();
        expect(await screen.findByText(mockLibrarians[0].username)).toBeInTheDocument();
    });
});
