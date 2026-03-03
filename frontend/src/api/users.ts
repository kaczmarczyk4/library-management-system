import apiClient from "./client";
import { User } from "@/types";

export const usersApi = {
    getUsers: async (params?: any) => {
        const response = await apiClient.get<{ results: User[]; count: number }>("/users/", {
            params,
        });
        return response.data;
    },

    getUser: async (id: number) => {
        const response = await apiClient.get<User>(`/users/${id}/`);
        return response.data;
    },

    createUser: async (data: {
        first_name: string;
        last_name: string;
        role: string;
        password?: string;
    }) => {
        const response = await apiClient.post<User>("/users/", data);
        return response.data;
    },

    updateUser: async (id: number, data: Partial<User>) => {
        const response = await apiClient.patch<User>(`/users/${id}/`, data);
        return response.data;
    },

    deleteUser: async (id: number) => {
        await apiClient.delete(`/users/${id}/`);
    },

    resetPassword: async (id: number, newPassword: string) => {
        const response = await apiClient.post(`/users/${id}/reset_password/`, {
            new_password: newPassword,
        });
        return response.data;
    },

    getUserLoans: async (id: number, status?: string) => {
        const params = status ? { status } : {};
        const response = await apiClient.get(`/users/${id}/loans/`, { params });
        return response.data;
    },

    getUserReservations: async (id: number, status?: string) => {
        const params = status ? { status } : {};
        const response = await apiClient.get(`/users/${id}/reservations/`, { params });
        return response.data;
    },

    getUserFines: async (id: number, unpaidOnly?: boolean) => {
        const params = unpaidOnly ? { unpaid: "true" } : {};
        const response = await apiClient.get(`/users/${id}/fines/`, { params });
        return response.data;
    },

    getUserStatistics: async (id: number) => {
        const response = await apiClient.get(`/users/${id}/statistics/`);
        return response.data;
    },
};
