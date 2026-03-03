import { describe, it, expect } from "vitest";
import { dashboardApi } from "@/api/dashboard";
import { mockDashboardReader, mockStatistics } from "@/test/msw/handlers";

describe("dashboardApi", () => {
    it("gets dashboard data", async () => {
        const data = await dashboardApi.getDashboard();
        expect(data.role).toBe(mockDashboardReader.role);
    });

    it("gets statistics", async () => {
        const stats = await dashboardApi.getStatistics();
        expect(stats.books.total_books).toBe(mockStatistics.books.total_books);
    });
});
