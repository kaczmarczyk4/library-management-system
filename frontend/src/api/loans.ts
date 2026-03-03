import apiClient from "./client";
import { Loan } from "@/types";

export const loansApi = {
    getLoans: async (params?: any) => {
        const response = await apiClient.get<{ results: Loan[]; count: number }>("/loans/", {
            params,
        });
        return response.data;
    },

    getMyLoans: async (status?: string) => {
        const params = status ? { status } : {};
        const response = await apiClient.get<Loan[]>("/loans/my_loans/", { params });
        return response.data;
    },

    createLoan: async (data: { user: number; book_copy: number; reservation?: number }) => {
        const response = await apiClient.post<Loan>("/loans/", data);
        return response.data;
    },

    returnLoan: async (loanId: number) => {
        const response = await apiClient.post("/loans/return_loan/", { loan: loanId });
        return response.data;
    },

    extendLoan: async (loanId: number, days?: number) => {
        const data = days ? { days } : {};
        const response = await apiClient.post(`/loans/${loanId}/extend/`, data);
        return response.data;
    },

    getOverdueLoans: async () => {
        const response = await apiClient.get<Loan[]>("/loans/overdue/");
        return response.data;
    },
};
