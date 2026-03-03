import apiClient from "./client";
import { Fine } from "@/types";

export const finesApi = {
    getFines: async (params?: any) => {
        const response = await apiClient.get<{ results: Fine[]; count: number }>("/fines/", {
            params,
        });
        return response.data;
    },

    getUnpaidFines: async () => {
        const response = await apiClient.get<Fine[]>("/fines/unpaid/");
        return response.data;
    },

    payFine: async (fineId: number) => {
        const response = await apiClient.post("/fines/pay/", { fine: fineId });
        return response.data;
    },
};
