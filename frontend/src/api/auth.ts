import apiClient from "./client";
import { User } from "@/types";

export const authApi = {
    getCsrfToken: async () => {
        return apiClient.get("/auth/csrf/");
    },

    login: async (username: string, password: string) => {
        const response = await apiClient.post<{ message: string; user: User }>("/auth/login/", {
            username,
            password,
        });
        return response.data;
    },

    logout: async () => {
        const response = await apiClient.post<{ message: string }>("/auth/logout/");
        return response.data;
    },

    getCurrentUser: async () => {
        const response = await apiClient.get<User>("/users/me/");
        return response.data;
    },

    changePassword: async (oldPassword: string, newPassword: string) => {
        const response = await apiClient.post("/users/change_password/", {
            old_password: oldPassword,
            new_password: newPassword,
        });
        return response.data;
    },
};
