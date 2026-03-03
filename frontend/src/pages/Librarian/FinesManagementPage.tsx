import React, { useEffect, useState } from "react";
import { Table, Typography, Tag, Radio, Space, Input, Button, Popconfirm, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { SearchOutlined, CheckOutlined } from "@ant-design/icons";
import { finesApi } from "@/api/fines";
import { Fine } from "@/types";

const { Title } = Typography;

type Mode = "all" | "unpaid";

const FinesManagementPage: React.FC = () => {
    const [fines, setFines] = useState<Fine[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [mode, setMode] = useState<Mode>("unpaid");
    const [page, setPage] = useState<number>(1);
    const [total, setTotal] = useState<number>(0);
    const [search, setSearch] = useState<string>("");

    useEffect(() => {
        fetchFines();
    }, [mode, page]);

    const fetchFines = async () => {
        try {
            setLoading(true);
            if (mode === "all") {
                const data = await finesApi.getFines({ page });
                setFines(data.results);
                setTotal(data.count);
            } else {
                const data = await finesApi.getUnpaidFines();
                setFines(data);
                setTotal(data.length);
            }
        } catch (err) {
            console.error(err);
            message.error("Failed to load fines");
        } finally {
            setLoading(false);
        }
    };

    const handleMarkPaid = async (fine: Fine) => {
        try {
            await finesApi.payFine(fine.id);
            message.success("Fine marked as paid");
            if (mode === "unpaid") {
                setFines((prev) => prev.filter((f) => f.id !== fine.id));
            } else {
                fetchFines();
            }
        } catch (err: any) {
            console.error(err);
            const errorMsg =
                err.response?.data?.error ||
                err.response?.data?.detail ||
                "Failed to mark fine as paid";
            message.error(errorMsg);
        }
    };

    const filtered = fines.filter((f) => {
        if (!search) return true;
        const s = search.toLowerCase();
        return (
            f.user_username?.toLowerCase().includes(s) || f.book_title?.toLowerCase().includes(s)
        );
    });

    const columns: ColumnsType<Fine> = [
        {
            title: "User",
            dataIndex: "user_username",
            key: "user_username",
            render: (text: string) => text || "-",
        },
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
            title: "Paid at",
            dataIndex: "paid_at",
            key: "paid_at",
            render: (text?: string) => (text ? new Date(text).toLocaleString() : "-"),
        },
        {
            title: "Status",
            dataIndex: "is_paid",
            key: "is_paid",
            render: (_: any, record: Fine) =>
                record.is_paid ? <Tag color="green">Paid</Tag> : <Tag color="red">Unpaid</Tag>,
        },
        {
            title: "Action",
            key: "action",
            render: (_: any, record: Fine) =>
                record.is_paid ? null : (
                    <Popconfirm
                        title="Mark as paid"
                        description="Confirm that this fine has been paid at the desk?"
                        okText="Yes"
                        cancelText="No"
                        onConfirm={() => handleMarkPaid(record)}
                    >
                        <Button
                            type="primary"
                            size="small"
                            icon={<CheckOutlined />}
                        >
                            Mark paid
                        </Button>
                    </Popconfirm>
                ),
        },
    ];

    return (
        <div>
            <Title level={2}>Fines Management</Title>

            <Space
                style={{ marginBottom: 16 }}
                wrap
            >
                <Radio.Group
                    value={mode}
                    onChange={(e) => {
                        setMode(e.target.value);
                        setPage(1);
                    }}
                >
                    <Radio.Button value="unpaid">Unpaid only</Radio.Button>
                    <Radio.Button value="all">All fines</Radio.Button>
                </Radio.Group>

                <Input
                    placeholder="Filter by user or book"
                    prefix={<SearchOutlined />}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    allowClear
                    style={{ width: 260 }}
                />
            </Space>

            <Table<Fine>
                rowKey="id"
                loading={loading}
                dataSource={filtered}
                columns={columns}
                pagination={
                    mode === "all"
                        ? {
                              current: page,
                              total,
                              pageSize: 20,
                              onChange: (p) => setPage(p),
                              showSizeChanger: false,
                          }
                        : false
                }
            />
        </div>
    );
};

export default FinesManagementPage;
