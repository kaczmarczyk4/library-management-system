import { describe, it, expect } from "vitest";
import { usersApi } from "@/api/users";
import { mockReaders } from "@/test/msw/handlers";

describe("usersApi", () => {
    it("gets readers list", async () => {
        const res = await usersApi.getUsers({ role: "READER" });
        expect(res.results.length).toBe(mockReaders.length);
    });

    it("gets single user by id", async () => {
        const user = await usersApi.getUser(mockReaders[0].id);
        expect(user.username).toBe(mockReaders[0].username);
    });
});
