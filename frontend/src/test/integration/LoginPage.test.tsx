import { describe, it, expect } from "vitest";
import userEvent from "@testing-library/user-event";
import { screen, waitFor } from "@/test/utils";
import { renderWithProviders } from "@/test/utils";
import LoginPage from "@/pages/LoginPage";

describe("LoginPage (integration)", () => {
    it("renders login form", () => {
        renderWithProviders(<LoginPage />);

        expect(screen.getByText("Library System")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /log in/i })).toBeInTheDocument();
    });

    it("tries to login with provided credentials", async () => {
        const user = userEvent.setup();

        renderWithProviders(<LoginPage />);

        await user.type(screen.getByPlaceholderText(/username/i), "reader1");
        await user.type(screen.getByPlaceholderText(/password/i), "password");
        await user.click(screen.getByRole("button", { name: /log in/i }));

        await waitFor(() => {
            expect(screen.getByRole("button", { name: /log in/i })).not.toHaveAttribute("disabled");
        });
    });
});
