import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import React from "react";
import { useAuth, AuthProvider } from "@/context/AuthContext";
import { server } from "@/test/msw/server";
import { http, HttpResponse } from "msw";
import { mockReaderUser } from "@/test/msw/handlers";

const TestConsumer: React.FC = () => {
    const { user, login } = useAuth();

    return (
        <div>
            <div data-testid="username">{user?.username ?? "no-user"}</div>
            <button onClick={() => login("reader1", "password")}>do-login</button>
        </div>
    );
};

describe("AuthContext", () => {
    it("initially has no user (401 from /users/me/)", async () => {
        renderWithProviders(
            <AuthProvider>
                <TestConsumer />
            </AuthProvider>
        );

        expect(screen.getByTestId("username")).toHaveTextContent("no-user");
    });

    it("sets user after successful login", async () => {
        renderWithProviders(
            <AuthProvider>
                <TestConsumer />
            </AuthProvider>
        );

        await screen.findByText("do-login");
        screen.getByText("do-login").click();

        await waitFor(() => {
            expect(screen.getByTestId("username")).toHaveTextContent("reader1");
        });
    });

    it("can load current user from /users/me/", async () => {
        server.use(http.get("/api/users/me/", () => HttpResponse.json(mockReaderUser)));

        renderWithProviders(
            <AuthProvider>
                <TestConsumer />
            </AuthProvider>
        );

        await waitFor(() => {
            expect(screen.getByTestId("username")).toHaveTextContent("reader1");
        });
    });
});
