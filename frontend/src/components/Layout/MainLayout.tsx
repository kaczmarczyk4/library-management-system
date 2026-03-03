import React from "react";
import { Layout, Menu, Button, Avatar, Dropdown } from "antd";
import type { MenuProps } from "antd";
import { useNavigate, useLocation } from "react-router-dom";
import Footer from "@/components/Layout/Footer";
import { useAuth } from "@/context/AuthContext";
import {
    BookOutlined,
    UserOutlined,
    DashboardOutlined,
    LogoutOutlined,
    SettingOutlined,
    FileTextOutlined,
    TeamOutlined,
    BlockOutlined,
} from "@ant-design/icons";

const { Header, Content, Sider } = Layout;

interface MainLayoutProps {
    children: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, logout } = useAuth();

    const handleLogout = async () => {
        navigate("/");

        try {
            await logout();
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    const getMenuItems = (): MenuProps["items"] => {
        const commonItems: MenuProps["items"] = [
            {
                key: "/",
                icon: <BookOutlined />,
                label: "Books Catalog",
            },
        ];

        if (!user) return commonItems;

        const roleItems: MenuProps["items"] = [];

        if (user.role === "READER") {
            roleItems.push(
                {
                    key: "/dashboard",
                    icon: <DashboardOutlined />,
                    label: "Dashboard",
                },
                {
                    key: "/my-reservations",
                    icon: <BookOutlined />,
                    label: "My Reservations",
                },
                {
                    key: "/my-loans",
                    icon: <FileTextOutlined />,
                    label: "My Loans",
                },
                {
                    key: "/my-fines",
                    icon: <FileTextOutlined />,
                    label: "My Fines",
                },
                {
                    key: "/my-history",
                    icon: <FileTextOutlined />,
                    label: "My History",
                },
                {
                    key: "/account",
                    icon: <UserOutlined />,
                    label: "Account",
                }
            );
        }

        if (user.role === "LIBRARIAN") {
            roleItems.push(
                {
                    key: "/dashboard",
                    icon: <DashboardOutlined />,
                    label: "Dashboard",
                },
                {
                    key: "/users",
                    icon: <TeamOutlined />,
                    label: "Readers",
                },
                {
                    key: "/loans",
                    icon: <FileTextOutlined />,
                    label: "Loans",
                },
                {
                    key: "/reservations",
                    icon: <BookOutlined />,
                    label: "Reservations",
                },
                {
                    key: "/blocks",
                    icon: <BlockOutlined />,
                    label: "Blocks",
                },
                {
                    key: "/fines",
                    icon: <SettingOutlined />,
                    label: "Fines",
                },
                {
                    key: "/account",
                    icon: <UserOutlined />,
                    label: "Account",
                }
            );
        }

        if (user.role === "MANAGER") {
            roleItems.push(
                {
                    key: "/dashboard",
                    icon: <DashboardOutlined />,
                    label: "Dashboard",
                },
                {
                    key: "/librarians",
                    icon: <TeamOutlined />,
                    label: "Librarians",
                },
                {
                    key: "/books-management",
                    icon: <BookOutlined />,
                    label: "Manage Books",
                },
                {
                    key: "/reports",
                    icon: <FileTextOutlined />,
                    label: "Reports",
                },
                {
                    key: "/statistics",
                    icon: <FileTextOutlined />,
                    label: "Statistics",
                },
                {
                    key: "/system-settings",
                    icon: <SettingOutlined />,
                    label: "Settings",
                },
                {
                    key: "/system-logs",
                    icon: <FileTextOutlined />,
                    label: "System Logs",
                },
                {
                    key: "/account",
                    icon: <UserOutlined />,
                    label: "Account",
                }
            );
        }

        return [...commonItems, ...roleItems];
    };

    const userMenu: MenuProps = user
        ? {
              items: [
                  {
                      key: "account",
                      icon: <UserOutlined />,
                      label: "Account",
                      onClick: () => navigate("/account"),
                  },
                  {
                      key: "logout",
                      icon: <LogoutOutlined />,
                      label: "Logout",
                      onClick: handleLogout,
                  },
              ],
          }
        : { items: [] };

    const menuItems = getMenuItems() || [];
    const menuKeys = menuItems.map((item) => (item ? String(item.key) : ""));
    const matchedKey =
        menuKeys.find((key) =>
            key !== "/" ? location.pathname.startsWith(key) : location.pathname === "/"
        ) || location.pathname;

    return (
        <Layout style={{ minHeight: "100vh" }}>
            <Header
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0 24px",
                }}
            >
                <div
                    style={{
                        color: "white",
                        fontSize: 20,
                        fontWeight: "bold",
                        cursor: "pointer",
                    }}
                    onClick={() => navigate("/")}
                >
                    Library System
                </div>
                <div>
                    {user ? (
                        <Dropdown
                            menu={userMenu}
                            placement="bottomRight"
                        >
                            <div
                                style={{
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    color: "white",
                                }}
                            >
                                <Avatar
                                    icon={<UserOutlined />}
                                    style={{ marginRight: 8 }}
                                />
                                <span>
                                    {user.first_name} {user.last_name} ({user.role_display})
                                </span>
                            </div>
                        </Dropdown>
                    ) : (
                        <Button
                            type="primary"
                            onClick={() => navigate("/login")}
                        >
                            Log in
                        </Button>
                    )}
                </div>
            </Header>
            <Layout>
                {user && (
                    <Sider
                        width={200}
                        theme="light"
                    >
                        <Menu
                            mode="inline"
                            selectedKeys={[matchedKey]}
                            style={{ height: "100%", borderRight: 0 }}
                            items={menuItems}
                            onClick={({ key }) => navigate(String(key))}
                        />
                    </Sider>
                )}
                <Layout style={{ padding: "24px" }}>
                    <Content
                        style={{
                            background: "#fff",
                            padding: 24,
                            margin: 0,
                            minHeight: 280,
                        }}
                    >
                        {children}
                    </Content>
                    <Footer />
                </Layout>
            </Layout>
        </Layout>
    );
};

export default MainLayout;
