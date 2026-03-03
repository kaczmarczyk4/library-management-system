import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { screen } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import BookCard from "@/components/BookCard";
import { mockBooks } from "@/test/msw/handlers";

describe("BookCard", () => {
    it("renders book title, authors and availability", () => {
        const book = mockBooks[0];

        renderWithProviders(<BookCard book={book} />);

        expect(screen.getByText(book.title)).toBeInTheDocument();
        expect(screen.getByText(/John Doe/i)).toBeInTheDocument();
        expect(
            screen.getByText(`Available: ${book.available_copies}/${book.total_copies}`)
        ).toBeInTheDocument();
    });

    it("calls onReserve when reserve button is clicked", async () => {
        const user = userEvent.setup();
        const book = mockBooks[0];
        const onReserve = vi.fn();

        renderWithProviders(
            <BookCard
                book={book}
                showReserveButton
                onReserve={onReserve}
            />
        );

        const reserveBtn = screen.getByRole("button", { name: /reserve/i });
        await user.click(reserveBtn);

        expect(onReserve).toHaveBeenCalledWith(book.id);
    });
});
