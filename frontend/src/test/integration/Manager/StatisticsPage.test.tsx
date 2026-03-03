import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import StatisticsPage from "@/pages/Manager/StatisticsPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockManagerUser, mockStatistics } from "@/test/msw/handlers";

describe("StatisticsPage (integration)", () => {
    it("renders summary statistics", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockManagerUser)),
            http.get("/api/statistics/", () => HttpResponse.json(mockStatistics))
        );

        renderWithProviders(<StatisticsPage />);

        expect(await screen.findByText(/Library Statistics/i)).toBeInTheDocument();
        expect(await screen.findByText(/Total books/i)).toBeInTheDocument();
    });
});
