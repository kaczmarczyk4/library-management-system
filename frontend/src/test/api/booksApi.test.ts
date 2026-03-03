import { describe, it, expect } from "vitest";
import { booksApi } from "@/api/books";
import { mockBooks } from "@/test/msw/handlers";

describe("booksApi", () => {
    it("gets paginated list of books", async () => {
        const res = await booksApi.getBooks({ page: 1 });
        expect(res.results.length).toBe(mockBooks.length);
    });

    it("gets single book by id", async () => {
        const book = await booksApi.getBook(mockBooks[0].id);
        expect(book.title).toBe(mockBooks[0].title);
    });
});
