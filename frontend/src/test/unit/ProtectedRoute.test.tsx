import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("react-router-dom", async () => {
    const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    return {
        ...actual,
        Navigate: ({ to, ...rest }: { to: string } & Record<string, any>) => (
            <div {...rest}>REDIRECT:{to}</div>
        ),
    };
});

const mockUseAuth = vi.fn();

vi.mock("@/context/AuthContext", () => ({
    useAuth: () => mockUseAuth(),
}));

import { MemoryRouter } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";

describe("ProtectedRoute", () => {
    it("shows spinner while loading", () => {
        mockUseAuth.mockReturnValue({ user: null, loading: true });

        render(
            <MemoryRouter>
                <ProtectedRoute>
                    <div>Secret</div>
                </ProtectedRoute>
            </MemoryRouter>
        );

        expect(screen.getByRole("status")).toBeInTheDocument();
    });

    it("redirects to /login when user is not authenticated", () => {
        mockUseAuth.mockReturnValue({ user: null, loading: false });

        render(
            <MemoryRouter>
                <ProtectedRoute>
                    <div>Secret</div>
                </ProtectedRoute>
            </MemoryRouter>
        );

        expect(screen.getByTestId("redirect-login")).toBeInTheDocument();
        expect(screen.getByText("REDIRECT:/login")).toBeInTheDocument();
    });

    it("renders children when user has allowed role", () => {
        mockUseAuth.mockReturnValue({
            user: { role: "READER" },
            loading: false,
        });

        render(
            <MemoryRouter>
                <ProtectedRoute allowedRoles={["READER"]}>
                    <div>Secret</div>
                </ProtectedRoute>
            </MemoryRouter>
        );

        expect(screen.getByText("Secret")).toBeInTheDocument();
    });

    it("redirects to /access-denied when role is not allowed", () => {
        mockUseAuth.mockReturnValue({
            user: { role: "READER" },
            loading: false,
        });

        render(
            <MemoryRouter>
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                    <div>Secret</div>
                </ProtectedRoute>
            </MemoryRouter>
        );

        expect(screen.getByTestId("redirect-denied")).toBeInTheDocument();
        expect(screen.getByText("REDIRECT:/access-denied")).toBeInTheDocument();
    });
});
