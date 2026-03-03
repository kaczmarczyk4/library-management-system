import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Spin } from "antd";

interface ProtectedRouteProps {
    children: React.ReactNode;
    allowedRoles?: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div
                role="status"
                aria-label="loading"
                style={{
                    display: "flex",
                    justifyContent: "center",
                    paddingTop: 40,
                }}
            >
                <Spin size="large" />
            </div>
        );
    }

    if (!user) {
        return (
            <Navigate
                to="/login"
                replace
                data-testid="redirect-login"
            />
        );
    }

    const isAuthorized = !allowedRoles?.length || allowedRoles.includes(user.role);

    if (!isAuthorized) {
        return (
            <Navigate
                to="/access-denied"
                replace
                data-testid="redirect-denied"
            />
        );
    }

    return <>{children}</>;
};

export default ProtectedRoute;
