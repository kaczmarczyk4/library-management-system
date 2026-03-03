import { RouterProvider } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { router } from "@/router";
import { ConfigProvider } from "antd";

function App() {
    return (
        <ConfigProvider theme={{ token: { colorPrimary: "#1890ff" } }}>
            <AuthProvider>
                <RouterProvider router={router} />
            </AuthProvider>
        </ConfigProvider>
    );
}

export default App;
