import React, { useEffect, useState } from "react";
import { Table, Typography, Tag, Radio, Space, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { Fine } from "@/types";
import { useAuth } from "@/context/AuthContext";
import apiClient from "@/api/client";

const { Title } = Typography;

type Mode = "all" | "unpaid";

const MyFinesPage: React.FC = () => {
    const { user } = useAuth();
    const [fines, setFines] = useState<Fine[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [mode, setMode] = useState<Mode>("unpaid");

    useEffect(() => {
        if (!user) return;
        fetchFines();
    }, [user, mode]);

    const fetchFines = async () => {
        if (!user) return;
        try {
            setLoading(true);
            const params: any = {};
            if (mode === "unpaid") {
                params.unpaid = "true";
            }
            const response = await apiClient.get<Fine[]>(`/users/${user.id}/fines/`, { params });
            setFines(response.data);
        } catch (err) {
            console.error(err);
            message.error("Failed to load fines");
        } finally {
            setLoading(false);
        }
    };

    const columns: ColumnsType<Fine> = [
        {
            title: "Book",
            dataIndex: "book_title",
            key: "book_title",
            render: (text: string) => text || "-",
        },
        {
            title: "Amount",
            dataIndex: "amount",
            key: "amount",
            render: (text: string) => <Tag color="volcano">{text} zł</Tag>,
        },
        {
            title: "Days overdue",
            dataIndex: "days_overdue",
            key: "days_overdue",
        },
        {
            title: "Created at",
            dataIndex: "created_at",
            key: "created_at",
            render: (text: string) => new Date(text).toLocaleString(),
        },
        {
            title: "Status",
            dataIndex: "is_paid",
            key: "is_paid",
            render: (_: any, record: Fine) =>
                record.is_paid ? <Tag color="green">Paid</Tag> : <Tag color="red">Unpaid</Tag>,
        },
        {
            title: "Paid at",
            dataIndex: "paid_at",
            key: "paid_at",
            render: (text?: string) => (text ? new Date(text).toLocaleString() : "-"),
        },
    ];

    return (
        <div>
            <Title level={2}>My fines</Title>

            <Space
                style={{ marginBottom: 16 }}
                wrap
            >
                <Radio.Group
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                >
                    <Radio.Button value="unpaid">Unpaid only</Radio.Button>
                    <Radio.Button value="all">All fines</Radio.Button>
                </Radio.Group>
            </Space>

            <Table<Fine>
                rowKey="id"
                loading={loading}
                dataSource={fines}
                columns={columns}
                pagination={{ pageSize: 10 }}
            />
        </div>
    );
};

export default MyFinesPage;
