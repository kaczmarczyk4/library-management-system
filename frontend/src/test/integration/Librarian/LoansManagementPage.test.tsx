import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import LoansManagementPage from "@/pages/Librarian/LoansManagementPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockLibrarianUser, mockLoans } from "@/test/msw/handlers";

describe("LoansManagementPage (integration)", () => {
    it("shows active (ACTIVE + OVERDUE) loans table by default", async () => {
        server.use(
            http.get("*/api/users/me/", () => HttpResponse.json(mockLibrarianUser)),
            http.get("*/api/loans/", ({ request }) => {
                const url = new URL(request.url);
                const statusIn = url.searchParams.get("status__in");

                if (statusIn === "ACTIVE,OVERDUE") {
                    const activeOrOverdue = mockLoans.filter(
                        (l) => l.status === "ACTIVE" || l.status === "OVERDUE"
                    );
                    return HttpResponse.json({
                        results: activeOrOverdue,
                        count: activeOrOverdue.length,
                    });
                }

                return HttpResponse.json({
                    results: mockLoans,
                    count: mockLoans.length,
                });
            })
        );

        renderWithProviders(<LoansManagementPage />);

        expect(await screen.findByText(/Loans Management/i)).toBeInTheDocument();

        const expectedLoan = mockLoans.find((l) => l.status === "ACTIVE" || l.status === "OVERDUE");
        expect(expectedLoan).toBeTruthy();

        expect(await screen.findByText(expectedLoan!.book_title)).toBeInTheDocument();
    });
});
