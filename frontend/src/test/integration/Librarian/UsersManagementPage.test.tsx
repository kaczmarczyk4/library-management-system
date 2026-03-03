import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import UsersManagementPage from "@/pages/Librarian/UsersManagementPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockLibrarianUser, mockReaders } from "@/test/msw/handlers";

describe("UsersManagementPage (integration)", () => {
    it("renders list of readers", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockLibrarianUser)),
            http.get("/api/users/", ({ request }) => {
                const url = new URL(request.url);
                if (url.searchParams.get("role") === "READER") {
                    return HttpResponse.json({ results: mockReaders, count: mockReaders.length });
                }
                return HttpResponse.json({ results: [], count: 0 });
            })
        );

        renderWithProviders(<UsersManagementPage />);

        expect(await screen.findByText(/Readers Management/i)).toBeInTheDocument();
        expect(await screen.findByText(mockReaders[0].username)).toBeInTheDocument();
    });
});
