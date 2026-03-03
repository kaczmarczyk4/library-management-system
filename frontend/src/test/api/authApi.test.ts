import { describe, it, expect } from "vitest";
import { authApi } from "@/api/auth";
import { mockReaderUser } from "@/test/msw/handlers";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";

describe("authApi", () => {
    it("gets CSRF token", async () => {
        const res = await authApi.getCsrfToken();
        expect(res.status).toBe(200);
    });

    it("logs in and returns user", async () => {
        const result = await authApi.login("reader1", "password");
        expect(result.user.username).toBe(mockReaderUser.username);
    });

    it("getCurrentUser returns mocked user", async () => {
        server.use(http.get("/api/users/me/", () => HttpResponse.json(mockReaderUser)));

        const user = await authApi.getCurrentUser();
        expect(user.username).toBe(mockReaderUser.username);
    });
});
