import "@testing-library/jest-dom/vitest";
import { beforeAll, afterEach, afterAll } from "vitest";
import { server } from "./msw/server";

beforeAll(() =>
    server.listen({
        onUnhandledRequest: "error",
    })
);

afterEach(() => server.resetHandlers());
afterAll(() => server.close());

if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
    Object.defineProperty(window, "matchMedia", {
        writable: true,
        configurable: true,
        value: (query: string) => ({
            matches: false,
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
        }),
    });
}

if (typeof window !== "undefined" && typeof (window as any).ResizeObserver === "undefined") {
    class ResizeObserver {
        observe(_target: Element) {}

        unobserve(_target: Element) {}

        disconnect() {}
    }

    (window as any).ResizeObserver = ResizeObserver;
}
