import { describe, it, expect } from "vitest";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import { Routes, Route } from "react-router-dom";
import BookDetailPage from "@/pages/BookDetailPage";
import { mockBooks } from "@/test/msw/handlers";

describe("BookDetailPage (integration)", () => {
    it("renders details of existing book", async () => {
        const book = mockBooks[0];

        renderWithProviders(
            <Routes>
                <Route
                    path="/books/:id"
                    element={<BookDetailPage />}
                />
            </Routes>,
            {
                routerProps: {
                    initialEntries: [`/books/${book.id}`],
                },
            }
        );

        expect(await screen.findByText(book.title)).toBeInTheDocument();
        expect(screen.getByText(new RegExp(book.catalog_number))).toBeInTheDocument();
    });

    it("shows error when book not found", async () => {
        renderWithProviders(
            <Routes>
                <Route
                    path="/books/:id"
                    element={<BookDetailPage />}
                />
            </Routes>,
            {
                routerProps: {
                    initialEntries: [`/books/99999`],
                },
            }
        );

        expect(await screen.findByText(/book not found/i)).toBeInTheDocument();
    });
});
