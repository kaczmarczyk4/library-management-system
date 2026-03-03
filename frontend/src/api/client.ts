import axios from "axios";

const apiClient = axios.create({
    baseURL: "/api",
    withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
    config.headers = config.headers ?? {};

    const csrfToken = getCookie("csrftoken");
    if (csrfToken) {
        config.headers["X-CSRFToken"] = csrfToken;
    }

    const isFD = typeof FormData !== "undefined" && config.data instanceof FormData;

    if (!isFD) {
        config.headers["Content-Type"] = "application/json";
    } else {
        delete config.headers["Content-Type"];
    }

    return config;
});

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const url = error.config?.url || "";

        if (error.response?.status === 401) {
            if (!url.includes("/auth/login")) {
                window.location.href = "/login";
            }
        }
        return Promise.reject(error);
    }
);

function getCookie(name: string): string | null {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop()?.split(";").shift() || null;
    return null;
}

export default apiClient;
