import React, { useEffect, useState } from "react";
import { Table, Tag, Typography } from "antd";
import { loansApi } from "@/api/loans";
import { Loan } from "@/types";

const { Title } = Typography;

const MyLoansPage: React.FC = () => {
    const [loans, setLoans] = useState<Loan[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchLoans();
    }, []);

    const fetchLoans = async () => {
        try {
            const data = await loansApi.getMyLoans();
            setLoans(data);
        } finally {
            setLoading(false);
        }
    };

    const columns = [
        { title: "Book", dataIndex: "book_title", key: "book_title" },
        {
            title: "Borrowed",
            dataIndex: "borrowed_at",
            key: "borrowed_at",
            render: (text: string) => new Date(text).toLocaleDateString(),
        },
        {
            title: "Due Date",
            dataIndex: "due_date",
            key: "due_date",
            render: (text: string) => new Date(text).toLocaleDateString(),
        },
        {
            title: "Status",
            dataIndex: "status_display",
            render: (_: any, record: Loan) => {
                const isOverdue =
                    record.status === "OVERDUE" ||
                    (record.status === "ACTIVE" && new Date(record.due_date) < new Date());
                return (
                    <Tag
                        color={
                            isOverdue ? "red" : record.status === "RETURNED" ? "default" : "green"
                        }
                    >
                        {record.status_display}
                    </Tag>
                );
            },
        },
    ];

    return (
        <div>
            <Title level={2}>My Loans</Title>
            <Table
                columns={columns}
                dataSource={loans}
                rowKey="id"
                loading={loading}
            />
        </div>
    );
};

export default MyLoansPage;
