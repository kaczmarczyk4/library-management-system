import React, { createContext, useState, useContext, useEffect, ReactNode } from "react";
import { authApi } from "@/api/auth";
import { User } from "@/types";
import { message } from "antd";

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (username: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const initAuth = async () => {
            try {
                await authApi.getCsrfToken();
                await refreshUser();
            } catch (error) {
                console.error("Failed to initialize auth:", error);
            } finally {
                setLoading(false);
            }
        };

        initAuth();
    }, []);

    const refreshUser = async () => {
        try {
            const userData = await authApi.getCurrentUser();
            setUser(userData);
        } catch (error) {
            setUser(null);
        }
    };

    const login = async (username: string, password: string) => {
        try {
            const response = await authApi.login(username, password);
            setUser(response.user);
            message.success("Successfully logged in!");
        } catch (error: any) {
            const errorMsg = error.response?.data?.error || "Login failed";
            message.error(errorMsg);
            throw error;
        }
    };

    const logout = async () => {
        try {
            await authApi.logout();
            setUser(null);
            message.success("Successfully logged out!");
        } catch (error) {
            message.error("Logout failed");
            throw error;
        }
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};
