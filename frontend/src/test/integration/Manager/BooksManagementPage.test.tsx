import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import BooksManagementPage from "@/pages/Manager/BooksManagementPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockManagerUser, mockBooks } from "@/test/msw/handlers";

describe("BooksManagementPage (integration)", () => {
    it("renders books table", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockManagerUser)),
            http.get("/api/books/", () =>
                HttpResponse.json({ results: mockBooks, count: mockBooks.length })
            )
        );

        renderWithProviders(<BooksManagementPage />);

        expect(await screen.findByText(/Manage Books/i)).toBeInTheDocument();
        expect(await screen.findByText(mockBooks[0].title)).toBeInTheDocument();
    });
});
