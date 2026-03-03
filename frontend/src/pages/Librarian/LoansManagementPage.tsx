import React, { useEffect, useState } from "react";
import { Table, Button, Modal, message, Typography, Radio, Space, Input, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { SearchOutlined } from "@ant-design/icons";
import { loansApi } from "@/api/loans";
import { Loan } from "@/types";

const { Title } = Typography;

type Mode = "active" | "all";

const LoansManagementPage: React.FC = () => {
    const [loans, setLoans] = useState<Loan[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    const [mode, setMode] = useState<Mode>("active");
    const [page, setPage] = useState<number>(1);
    const [total, setTotal] = useState<number>(0);
    const [search, setSearch] = useState<string>("");

    const [returnModalVisible, setReturnModalVisible] = useState<boolean>(false);
    const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);

    useEffect(() => {
        fetchLoans();
    }, [mode, page]);

    const fetchLoans = async (): Promise<void> => {
        try {
            setLoading(true);
            const params: any = { page };

            if (mode === "active") {
                params.status__in = "ACTIVE,OVERDUE";
            }

            const data = await loansApi.getLoans(params);
            setLoans(data.results);
            setTotal(data.count);
        } catch (err) {
            console.error(err);
            message.error("Failed to load loans");
        } finally {
            setLoading(false);
        }
    };

    const handleReturn = async (): Promise<void> => {
        if (!selectedLoan) return;

        try {
            await loansApi.returnLoan(selectedLoan.id);
            message.success("Book returned successfully");
            setReturnModalVisible(false);
            setSelectedLoan(null);
            fetchLoans();
        } catch (err: any) {
            console.error(err);
            const errorMsg =
                err.response?.data?.error || err.response?.data?.detail || "Failed to return book";
            message.error(errorMsg);
        }
    };

    const filtered = loans.filter((l) => {
        if (!search) return true;
        const s = search.toLowerCase();
        return (
            l.user_username?.toLowerCase().includes(s) || l.book_title?.toLowerCase().includes(s)
        );
    });

    const columns: ColumnsType<Loan> = [
        { title: "User", dataIndex: "user_username", key: "user_username" },
        { title: "Book", dataIndex: "book_title", key: "book_title" },
        {
            title: "Due Date",
            dataIndex: "due_date",
            key: "due_date",
            render: (text: string, record: Loan) => {
                const due = new Date(text);
                const now = new Date();
                const isOverdue = record.status === "OVERDUE" || due < now;
                return <Tag color={isOverdue ? "red" : "orange"}>{due.toLocaleString()}</Tag>;
            },
        },
        {
            title: "Status",
            dataIndex: "status_display",
            key: "status_display",
            render: (text: string, record: Loan) => {
                let color = "default";
                if (record.status === "ACTIVE") color = "green";
                if (record.status === "OVERDUE") color = "red";
                if (record.status === "RETURNED") color = "blue";
                return <Tag color={color}>{text}</Tag>;
            },
        },
        {
            title: "Actions",
            key: "actions",
            render: (_: any, record: Loan) =>
                record.status === "ACTIVE" || record.status === "OVERDUE" ? (
                    <Button
                        onClick={() => {
                            setSelectedLoan(record);
                            setReturnModalVisible(true);
                        }}
                    >
                        Return
                    </Button>
                ) : null,
        },
    ];

    return (
        <div>
            <Title level={2}>Loans Management</Title>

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
                    <Radio.Button value="active">Active</Radio.Button>
                    <Radio.Button value="all">All</Radio.Button>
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

            <Table<Loan>
                columns={columns}
                dataSource={filtered}
                rowKey="id"
                loading={loading}
                pagination={{
                    current: page,
                    total,
                    pageSize: 20,
                    onChange: (p) => setPage(p),
                    showSizeChanger: false,
                }}
            />

            <Modal
                title="Return Book"
                open={returnModalVisible}
                onOk={handleReturn}
                onCancel={() => {
                    setReturnModalVisible(false);
                    setSelectedLoan(null);
                }}
            >
                <p>Are you sure you want to return this book?</p>
            </Modal>
        </div>
    );
};

export default LoansManagementPage;
