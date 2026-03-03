import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import AccountPage from "@/pages/AccountPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockReaderUser } from "@/test/msw/handlers";

describe("AccountPage (integration)", () => {
    it("shows reader basic data", async () => {
        server.use(http.get("/api/users/me/", () => HttpResponse.json(mockReaderUser)));

        renderWithProviders(<AccountPage />);

        expect(await screen.findByText(/My Account/i)).toBeInTheDocument();
        expect(await screen.findByText(mockReaderUser.username)).toBeInTheDocument();
        expect(screen.getByText(mockReaderUser.role_display)).toBeInTheDocument();
    });
});
