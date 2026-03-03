import React, { ReactElement, PropsWithChildren } from "react";
import { render, RenderOptions } from "@testing-library/react";
import { MemoryRouter, MemoryRouterProps } from "react-router-dom";
import { ConfigProvider } from "antd";

import { AuthProvider } from "@/context/AuthContext";

interface RenderWithProvidersOptions extends Omit<RenderOptions, "wrapper"> {
    route?: string;

    routerProps?: Omit<MemoryRouterProps, "children">;
}

const AllProviders: React.FC<
    PropsWithChildren<{ route?: string; routerProps?: Omit<MemoryRouterProps, "children"> }>
> = ({ children, route = "/", routerProps }) => {
    const memoryRouterProps: MemoryRouterProps = {
        initialEntries: [route],
        ...routerProps,
    };

    return (
        <ConfigProvider theme={{ token: { colorPrimary: "#1890ff" } }}>
            <AuthProvider>
                <MemoryRouter {...memoryRouterProps}>{children}</MemoryRouter>
            </AuthProvider>
        </ConfigProvider>
    );
};

export const renderWithProviders = (ui: ReactElement, options: RenderWithProvidersOptions = {}) => {
    const { route, routerProps, ...renderOptions } = options;

    return render(ui, {
        wrapper: ({ children }) => (
            <AllProviders
                route={route}
                routerProps={routerProps}
            >
                {children}
            </AllProviders>
        ),
        ...renderOptions,
    });
};

export * from "@testing-library/react";
