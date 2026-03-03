import React, { useEffect, useState } from "react";
import { Table, Tag, Typography, Radio, Space } from "antd";
import type { ColumnsType } from "antd/es/table";
import { loansApi } from "@/api/loans";
import { Loan } from "@/types";

const { Title } = Typography;

type FilterStatus = "all" | "ACTIVE" | "OVERDUE" | "RETURNED";

const MyHistoryPage: React.FC = () => {
    const [loans, setLoans] = useState<Loan[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");

    useEffect(() => {
        fetchLoans();
    }, []);

    const fetchLoans = async () => {
        try {
            setLoading(true);
            const data = await loansApi.getMyLoans();
            setLoans(data);
        } finally {
            setLoading(false);
        }
    };

    const filteredLoans = loans.filter((loan) => {
        if (filterStatus === "all") return true;
        return loan.status === filterStatus;
    });

    const columns: ColumnsType<Loan> = [
        {
            title: "Book",
            dataIndex: "book_title",
            key: "book_title",
            render: (text: string, record) => (
                <div>
                    <div>{text}</div>
                    <div style={{ fontSize: 12, color: "#999" }}>
                        Catalog: {record.book_catalog_number} | Inv: {record.inventory_number}
                    </div>
                </div>
            ),
        },
        {
            title: "Borrowed",
            dataIndex: "borrowed_at",
            key: "borrowed_at",
            render: (text: string) => new Date(text).toLocaleDateString(),
        },
        {
            title: "Due date",
            dataIndex: "due_date",
            key: "due_date",
            render: (text: string) => {
                const due = new Date(text);
                return due.toLocaleDateString();
            },
        },
        {
            title: "Returned at",
            dataIndex: "returned_at",
            key: "returned_at",
            render: (text?: string) => (text ? new Date(text).toLocaleDateString() : "—"),
        },
        {
            title: "Status",
            dataIndex: "status_display",
            key: "status",
            render: (text: string, record: Loan) => {
                const now = new Date();
                const due = new Date(record.due_date);
                const isOverdue =
                    record.status === "OVERDUE" || (record.status === "ACTIVE" && due < now);

                let color: string = "default";
                if (record.status === "ACTIVE") color = "green";
                if (record.status === "RETURNED") color = "blue";
                if (isOverdue) color = "red";

                return <Tag color={color}>{text}</Tag>;
            },
        },
        {
            title: "Days overdue",
            dataIndex: "days_overdue",
            key: "days_overdue",
            render: (value: number) => (value > 0 ? value : "—"),
        },
    ];

    return (
        <div>
            <Title level={2}>Loans history</Title>

            <Space
                style={{ marginBottom: 16 }}
                wrap
            >
                <Radio.Group
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                >
                    <Radio.Button value="all">All</Radio.Button>
                    <Radio.Button value="ACTIVE">Active</Radio.Button>
                    <Radio.Button value="OVERDUE">Overdue</Radio.Button>
                    <Radio.Button value="RETURNED">Returned</Radio.Button>
                </Radio.Group>
            </Space>

            <Table<Loan>
                columns={columns}
                dataSource={filteredLoans}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
            />
        </div>
    );
};

export default MyHistoryPage;
