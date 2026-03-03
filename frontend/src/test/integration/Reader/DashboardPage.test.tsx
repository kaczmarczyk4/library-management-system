import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import DashboardPage from "@/pages/DashboardPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockReaderUser, mockDashboardReader } from "@/test/msw/handlers";

describe("DashboardPage for reader (integration)", () => {
    it("shows reader-specific statistics", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockReaderUser)),
            http.get("/api/dashboard/", () => HttpResponse.json(mockDashboardReader))
        );

        renderWithProviders(<DashboardPage />);

        expect(await screen.findByText(/Dashboard - Reader/i)).toBeInTheDocument();
        expect(screen.getByText(/Active Loans/i)).toBeInTheDocument();
    });
});
