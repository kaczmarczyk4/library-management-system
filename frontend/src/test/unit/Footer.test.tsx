import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import Footer from "@/components/Layout/Footer";

describe("Footer", () => {
    it("renders Open Library information", () => {
        const { getByText } = render(<Footer />);
        expect(
            getByText(/open library \(openlibrary\.org\) via its public apis/i)
        ).toBeInTheDocument();
    });
});
