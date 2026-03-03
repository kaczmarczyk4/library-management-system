import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import MyHistoryPage from "@/pages/Reader/MyHistoryPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockLoans, mockReaderUser } from "@/test/msw/handlers";

describe("MyHistoryPage (integration)", () => {
    it("renders loans history table", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockReaderUser)),
            http.get("/api/loans/my/", () => HttpResponse.json(mockLoans))
        );

        renderWithProviders(<MyHistoryPage />);

        expect(await screen.findByText(/Loans history/i)).toBeInTheDocument();

        const title = mockLoans[0].book_title;
        const matches = await screen.findAllByText(title);
        expect(matches.length).toBeGreaterThan(0);
    });
});
