import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import ReportsPage from "@/pages/Manager/ReportsPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockManagerUser } from "@/test/msw/handlers";

const mockReports = [
    { type: "loans_last_month", description: "Loans in the last month" },
    { type: "overdue_loans", description: "Overdue loans report" },
];

describe("ReportsPage (integration)", () => {
    it("renders list of reports", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockManagerUser)),
            http.get("/api/reports/", () => HttpResponse.json({ available_reports: mockReports }))
        );

        renderWithProviders(<ReportsPage />);

        expect(await screen.findByText(/Reports/i)).toBeInTheDocument();
        expect(await screen.findByText(/Loans in the last month/i)).toBeInTheDocument();
    });
});
