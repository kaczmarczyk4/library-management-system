import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import SystemSettingsPage from "@/pages/Manager/SystemSettingsPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockManagerUser, mockSystemSettings } from "@/test/msw/handlers";

describe("SystemSettingsPage (integration)", () => {
    it("renders settings form with values", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockManagerUser)),
            http.get("/api/system-settings/", () => HttpResponse.json(mockSystemSettings))
        );

        renderWithProviders(<SystemSettingsPage />);

        expect(await screen.findByText(/System Settings/i)).toBeInTheDocument();
        expect(
            await screen.findByDisplayValue(String(mockSystemSettings.max_loan_days))
        ).toBeInTheDocument();
    });
});
