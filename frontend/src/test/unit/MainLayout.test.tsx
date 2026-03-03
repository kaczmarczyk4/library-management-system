import { describe, it, expect, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { ConfigProvider } from "antd";

const mockUseAuth = vi.fn();

vi.mock("@/context/AuthContext", () => ({
    useAuth: () => mockUseAuth(),
}));

import MainLayout from "@/components/Layout/MainLayout";

describe("MainLayout", () => {
    const renderLayout = () =>
        render(
            <ConfigProvider theme={{ token: { colorPrimary: "#1890ff" } }}>
                <MemoryRouter>
                    <MainLayout>
                        <div>Page content</div>
                    </MainLayout>
                </MemoryRouter>
            </ConfigProvider>
        );

    it("shows login button when no user", () => {
        mockUseAuth.mockReturnValue({
            user: null,
            logout: vi.fn(),
        });

        renderLayout();

        expect(screen.getByText("Library System")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /log in/i })).toBeInTheDocument();
    });

    it("shows user name and role when logged in", () => {
        mockUseAuth.mockReturnValue({
            user: {
                first_name: "Jan",
                last_name: "Kowalski",
                role_display: "Reader",
                role: "READER",
            },
            logout: vi.fn(),
        });

        renderLayout();

        expect(screen.getByText(/Jan Kowalski \(Reader\)/i)).toBeInTheDocument();
    });
});
