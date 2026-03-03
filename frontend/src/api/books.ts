import apiClient from "./client";
import { Book } from "@/types";

export const booksApi = {
    getBooks: async (params?: any) => {
        const response = await apiClient.get<{ results: Book[]; count: number }>("/books/", {
            params,
        });
        return response.data;
    },

    getBook: async (id: number) => {
        const response = await apiClient.get<Book>(`/books/${id}/`);
        return response.data;
    },

    getPopularBooks: async () => {
        const response =
            await apiClient.get<Array<{ book: Book; loan_count: number }>>("/popular-books/");
        return response.data;
    },

    getAvailableBooks: async () => {
        const response = await apiClient.get<Book[]>("/books/available/");
        return response.data;
    },

    createBook: async (data: any) => {
        const response = await apiClient.post<Book>("/books/", data);
        return response.data;
    },

    addBookByIsbn: async (isbn: string, copiesCount: number = 1, genre?: string) => {
        const payload: any = {
            isbn,
            copies_count: copiesCount,
        };

        if (genre) payload.genre = genre;

        const response = await apiClient.post<Book>("/books/add-by-isbn/", payload);
        return response.data;
    },

    updateBook: async (id: number, data: any) => {
        const response = await apiClient.patch<Book>(`/books/${id}/`, data);
        return response.data;
    },

    deleteBook: async (id: number) => {
        await apiClient.delete(`/books/${id}/`);
    },

    getBookCopies: async (bookId: number) => {
        const response = await apiClient.get(`/books/${bookId}/copies/`);
        return response.data;
    },

    addBookCopy: async (bookId: number) => {
        const response = await apiClient.post(`/books/${bookId}/add_copy/`);
        return response.data;
    },
};
