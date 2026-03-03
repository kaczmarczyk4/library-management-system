import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import MyReservationsPage from "@/pages/Reader/MyReservationsPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockReservations, mockReaderUser } from "@/test/msw/handlers";

describe("MyReservationsPage (integration)", () => {
    it("renders my reservations", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockReaderUser)),
            http.get("/api/reservations/my/", () => HttpResponse.json(mockReservations))
        );

        renderWithProviders(<MyReservationsPage />);

        expect(await screen.findByText(/My Reservations/i)).toBeInTheDocument();
        expect(await screen.findByText(mockReservations[0].book_title)).toBeInTheDocument();
    });
});
