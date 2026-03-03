import apiClient from "./client";
import { Reservation } from "@/types";

export const reservationsApi = {
    getReservations: async (params?: any) => {
        const response = await apiClient.get<{ results: Reservation[]; count: number }>(
            "/reservations/",
            { params }
        );
        return response.data;
    },

    getMyReservations: async (status?: string) => {
        const params = status ? { status } : {};
        const response = await apiClient.get<Reservation[]>("/reservations/my_reservations/", {
            params,
        });
        return response.data;
    },

    createReservation: async (bookId: number) => {
        const response = await apiClient.post<Reservation>("/reservations/", { book: bookId });
        return response.data;
    },

    cancelReservation: async (id: number) => {
        const response = await apiClient.post(`/reservations/${id}/cancel/`);
        return response.data;
    },

    getExpiredReservations: async () => {
        const response = await apiClient.get<Reservation[]>("/reservations/expired/");
        return response.data;
    },
};
