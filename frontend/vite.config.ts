import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
    server: {
        port: 5173,
        proxy: {
            "/api": {
                target: "http://localhost:8000",
                changeOrigin: true,
            },
            "/media": {
                target: "http://localhost:8000",
                changeOrigin: true,
            },
        },
    },
    test: {
        environment: "jsdom",
        globals: true,

        setupFiles: ["./src/test/setup.ts"],

        css: true,

        include: ["src/**/*.{test,spec}.{ts,tsx}"],

        coverage: {
            provider: "v8",
            reporter: ["text", "text-summary"],

            include: ["src/**/*.{ts,tsx}"],

            exclude: [
                "**/node_modules/**",
                "**/dist/**",
                "**/coverage/**",

                "**/*.d.ts",
                "src/vite-env.d.ts",

                "src/main.tsx",
                "src/router/**",

                "src/test/**",
                "src/tests/**",
                "src/**/__tests__/**",
                "src/mocks/**",

                "**/*.test.{ts,tsx}",
                "**/*.spec.{ts,tsx}",
            ],
            thresholds: {
                statements: 40,
                branches: 30,
                functions: 40,
                lines: 45,
            },
            watermarks: {
                statements: [20, 40],
                branches: [20, 30],
                functions: [20, 40],
                lines: [20, 45],
            },
        },
    },
});
