import React, { useEffect, useMemo, useState } from "react";
import { Table, Typography, Tag, Space, Select, Input, Card, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { SearchOutlined } from "@ant-design/icons";
import apiClient from "@/api/client";

const { Title, Text } = Typography;
const { Option } = Select;

interface SystemLog {
    id: number;
    action: string;
    action_display?: string;
    performed_by?: number | null;
    performed_by_username?: string | null;
    target_user?: number | null;
    target_user_username?: string | null;
    timestamp: string;
    details?: string | null;
}

interface SystemLogResponse {
    results: SystemLog[];
    count: number;
}

const actionColorMap: Record<string, string> = {
    USER_REGISTERED: "green",
    USER_DELETED: "red",
    BOOK_ADDED: "blue",
    BOOK_EDITED: "gold",
    BOOK_DELETED: "red",
    LOAN_EXTENDED: "purple",
    RESERVATION_CANCELLED: "orange",
};

const SystemLogsPage: React.FC = () => {
    const [logs, setLogs] = useState<SystemLog[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [page, setPage] = useState<number>(1);
    const [total, setTotal] = useState<number>(0);
    const [actionFilter, setActionFilter] = useState<string | undefined>(undefined);
    const [search, setSearch] = useState<string>("");

    useEffect(() => {
        fetchLogs();
    }, [page, actionFilter]);

    const fetchLogs = async () => {
        try {
            setLoading(true);
            const params: any = { page };
            if (actionFilter) params.action = actionFilter;

            const response = await apiClient.get<SystemLogResponse>("/system-logs/", {
                params,
            });
            setLogs(response.data.results);
            setTotal(response.data.count);
        } catch (err) {
            console.error(err);
            message.error("Failed to load system logs");
        } finally {
            setLoading(false);
        }
    };

    const uniqueActions = useMemo(() => {
        const set = new Set<string>();
        logs.forEach((log) => {
            if (log.action) set.add(log.action);
        });
        return Array.from(set).sort();
    }, [logs]);

    const filteredLogs = useMemo(() => {
        if (!search) return logs;
        const s = search.toLowerCase();
        return logs.filter((log) => {
            const fields = [
                log.action,
                log.action_display,
                log.performed_by_username,
                log.target_user_username,
                log.details,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            return fields.includes(s);
        });
    }, [logs, search]);

    const columns: ColumnsType<SystemLog> = [
        {
            title: "Time",
            dataIndex: "timestamp",
            key: "timestamp",
            render: (text: string) => new Date(text).toLocaleString(),
            width: 180,
        },
        {
            title: "Action",
            dataIndex: "action",
            key: "action",
            render: (_: any, record) => {
                const label = record.action_display || record.action;
                const color = actionColorMap[record.action] || "default";
                return <Tag color={color}>{label}</Tag>;
            },
            width: 180,
        },
        {
            title: "Performed by",
            dataIndex: "performed_by_username",
            key: "performed_by_username",
            render: (text: string | undefined, record) =>
                text ? (
                    <Space
                        direction="vertical"
                        size={0}
                    >
                        <span>{text}</span>
                        <Text
                            type="secondary"
                            style={{ fontSize: 12 }}
                        >
                            ID: {record.performed_by}
                        </Text>
                    </Space>
                ) : (
                    "-"
                ),
            width: 200,
        },
        {
            title: "Target user",
            dataIndex: "target_user_username",
            key: "target_user_username",
            render: (text: string | undefined, record) =>
                text ? (
                    <Space
                        direction="vertical"
                        size={0}
                    >
                        <span>{text}</span>
                        <Text
                            type="secondary"
                            style={{ fontSize: 12 }}
                        >
                            ID: {record.target_user}
                        </Text>
                    </Space>
                ) : (
                    "-"
                ),
            width: 200,
        },
        {
            title: "Details",
            dataIndex: "details",
            key: "details",
            render: (text?: string) =>
                text ? (
                    <Text ellipsis={{ tooltip: text }}>{text}</Text>
                ) : (
                    <Text type="secondary">-</Text>
                ),
        },
    ];

    return (
        <div>
            <Title level={2}>System logs</Title>

            <Card style={{ marginBottom: 16 }}>
                <Space wrap>
                    <Select
                        allowClear
                        placeholder="Filter by action"
                        style={{ minWidth: 220 }}
                        value={actionFilter}
                        onChange={(value) => {
                            setActionFilter(value);
                            setPage(1);
                        }}
                    >
                        {uniqueActions.map((action) => (
                            <Option
                                key={action}
                                value={action}
                            >
                                {action}
                            </Option>
                        ))}
                    </Select>

                    <Input
                        placeholder="Search in logs (user, action, details...)"
                        prefix={<SearchOutlined />}
                        allowClear
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{ width: 320 }}
                    />
                </Space>
            </Card>

            <Table<SystemLog>
                rowKey="id"
                loading={loading}
                dataSource={filteredLogs}
                columns={columns}
                pagination={{
                    current: page,
                    total,
                    pageSize: 20,
                    onChange: (p) => setPage(p),
                    showSizeChanger: false,
                }}
                scroll={{ x: 900 }}
            />
        </div>
    );
};

export default SystemLogsPage;
