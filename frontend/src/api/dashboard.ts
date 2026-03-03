import apiClient from "./client";
import { DashboardData, Statistics } from "@/types";

export const dashboardApi = {
    getDashboard: async () => {
        const response = await apiClient.get<DashboardData>("/dashboard/");
        return response.data;
    },

    getStatistics: async () => {
        const response = await apiClient.get<Statistics>("/statistics/");
        return response.data;
    },
};
