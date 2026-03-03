import React, { useEffect, useMemo, useState } from "react";
import { Table, Typography, Tag, Space, Input, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { SearchOutlined } from "@ant-design/icons";
import apiClient from "@/api/client";

const { Title } = Typography;

interface UserBlock {
    id: number;
    user: number;
    user_username?: string;
    reason: string;
    reason_display?: string;
    blocked_until: string;
    created_at?: string;
}

const BlocksManagementPage: React.FC = () => {
    const [blocks, setBlocks] = useState<UserBlock[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [search, setSearch] = useState("");

    useEffect(() => {
        fetchActiveBlocks();
    }, []);

    const fetchActiveBlocks = async () => {
        try {
            setLoading(true);

            const response = await apiClient.get<UserBlock[]>("/blocks/active/");
            setBlocks(response.data ?? []);
        } catch (err) {
            console.error(err);
            message.error("Failed to load active blocks");
            setBlocks([]);
        } finally {
            setLoading(false);
        }
    };

    const filteredBlocks = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return blocks;

        return blocks.filter(
            (b) => b.user_username?.toLowerCase().includes(q) || String(b.user).includes(q)
        );
    }, [blocks, search]);

    const columns: ColumnsType<UserBlock> = [
        {
            title: "User",
            dataIndex: "user_username",
            key: "user_username",
            render: (_text, record) => (
                <Space
                    direction="vertical"
                    size={0}
                >
                    <span>{record.user_username || `ID: ${record.user}`}</span>
                    <span style={{ fontSize: 12, color: "#999" }}>ID: {record.user}</span>
                </Space>
            ),
        },
        {
            title: "Reason",
            dataIndex: "reason",
            key: "reason",
            render: (_text, record) => (
                <Tag color="red">{record.reason_display || record.reason}</Tag>
            ),
        },
        {
            title: "Blocked until",
            dataIndex: "blocked_until",
            key: "blocked_until",
            render: (text: string) => {
                const date = new Date(text);
                const isActive = date > new Date();
                return (
                    <Tag color={isActive ? "orange" : "default"}>
                        {date.toLocaleDateString()}{" "}
                        {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </Tag>
                );
            },
        },
        {
            title: "Created at",
            dataIndex: "created_at",
            key: "created_at",
            render: (text?: string) => (text ? new Date(text).toLocaleString() : "-"),
        },
    ];

    return (
        <div>
            <Title level={2}>Active User Blocks</Title>

            <Space
                style={{ marginBottom: 16 }}
                wrap
            >
                <Input
                    placeholder="Filter by username or user ID"
                    prefix={<SearchOutlined />}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    allowClear
                    style={{ width: 260 }}
                />
            </Space>

            <Table<UserBlock>
                rowKey="id"
                columns={columns}
                dataSource={filteredBlocks}
                loading={loading}
                pagination={{ pageSize: 20 }}
            />
        </div>
    );
};

export default BlocksManagementPage;
