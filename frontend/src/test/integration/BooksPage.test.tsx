import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import BooksPage from "@/pages/BooksPage";
import { mockBooks } from "@/test/msw/handlers";

describe("BooksPage (integration)", () => {
    it("renders list of books from API", async () => {
        renderWithProviders(<BooksPage />);

        for (const book of mockBooks) {
            expect(await screen.findByText(book.title)).toBeInTheDocument();
        }
    });

    it("shows search input and genre select", () => {
        renderWithProviders(<BooksPage />);

        expect(screen.getByPlaceholderText(/search by title, author, isbn/i)).toBeInTheDocument();

        expect(screen.getByRole("combobox")).toBeInTheDocument();

        expect(screen.getByText(/All Genres/i)).toBeInTheDocument();
    });
});
