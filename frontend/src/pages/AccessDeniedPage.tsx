import React from "react";
import { Result, Button } from "antd";
import { useNavigate } from "react-router-dom";

const AccessDeniedPage: React.FC = () => {
    const navigate = useNavigate();

    return (
        <Result
            status="403"
            title="Access denied"
            subTitle="You don't have permission to view this page."
            extra={
                <>
                    <Button
                        type="primary"
                        onClick={() => navigate("/")}
                    >
                        Go to home
                    </Button>
                    <Button
                        style={{ marginLeft: 8 }}
                        onClick={() => navigate("/login")}
                    >
                        Login with another account
                    </Button>
                </>
            }
        />
    );
};

export default AccessDeniedPage;
