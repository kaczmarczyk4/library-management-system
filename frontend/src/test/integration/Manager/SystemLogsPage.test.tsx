import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import SystemLogsPage from "@/pages/Manager/SystemLogsPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockManagerUser, mockSystemLogs } from "@/test/msw/handlers";

describe("SystemLogsPage (integration)", () => {
    it("renders system logs table", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockManagerUser)),
            http.get("/api/system-logs/", () =>
                HttpResponse.json({
                    results: mockSystemLogs,
                    count: mockSystemLogs.length,
                })
            )
        );

        renderWithProviders(<SystemLogsPage />);

        expect(await screen.findByText(/System logs/i)).toBeInTheDocument();
        expect(await screen.findByText(/Book added/i)).toBeInTheDocument();
    });
});
