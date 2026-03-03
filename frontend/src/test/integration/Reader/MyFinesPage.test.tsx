import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import MyFinesPage from "@/pages/Reader/MyFinesPage";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockFines, mockReaderUser } from "@/test/msw/handlers";

describe("MyFinesPage (integration)", () => {
    it("renders fines table with data from API", async () => {
        server.use(
            http.get("/api/users/me/", () => HttpResponse.json(mockReaderUser)),
            http.get(`/api/users/${mockReaderUser.id}/fines/`, () => HttpResponse.json(mockFines))
        );

        renderWithProviders(<MyFinesPage />);

        expect(await screen.findByText(/My fines/i)).toBeInTheDocument();

        expect(await screen.findByText(/Book/i)).toBeInTheDocument();
        expect(await screen.findByText(/Amount/i)).toBeInTheDocument();

        expect(await screen.findByText("Another Book")).toBeInTheDocument();
        expect(await screen.findByText("Test Book")).toBeInTheDocument();

        expect(await screen.findByText(/5\.00/i)).toBeInTheDocument();
        expect(await screen.findByText(/10\.00/i)).toBeInTheDocument();
    });
});
