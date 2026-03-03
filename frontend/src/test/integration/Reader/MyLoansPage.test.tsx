import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import MyLoansPage from "@/pages/Reader/MyLoansPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockLoans, mockReaderUser } from "@/test/msw/handlers";

describe("MyLoansPage (integration)", () => {
    it("renders list of my loans", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockReaderUser)),
            http.get("/api/loans/my/", () => HttpResponse.json(mockLoans))
        );

        renderWithProviders(<MyLoansPage />);

        expect(await screen.findByText(/My Loans/i)).toBeInTheDocument();

        const uniqueTitles = Array.from(new Set(mockLoans.map((loan) => loan.book_title)));

        for (const title of uniqueTitles) {
            const matches = await screen.findAllByText(title);
            expect(matches.length).toBeGreaterThan(0);
        }
    });
});
