import React, { useEffect, useState } from "react";
import { Table, Typography, Tag, Radio, Space, Input, Button, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { SearchOutlined, StopOutlined } from "@ant-design/icons";
import { reservationsApi } from "@/api/reservations";
import { Reservation } from "@/types";
import { loansApi } from "@/api/loans";
import { booksApi } from "@/api/books";

const { Title } = Typography;

type Mode = "active" | "all";

const ReservationsManagementPage: React.FC = () => {
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [mode, setMode] = useState<Mode>("active");
    const [page, setPage] = useState<number>(1);
    const [total, setTotal] = useState<number>(0);
    const [search, setSearch] = useState<string>("");

    useEffect(() => {
        fetchReservations();
    }, [mode, page]);

    const fetchReservations = async (): Promise<void> => {
        try {
            setLoading(true);
            const params: any = { page };

            if (mode === "active") params.status = "ACTIVE";

            const data = await reservationsApi.getReservations(params);
            setReservations(data.results);
            setTotal(data.count);
        } catch (err) {
            console.error(err);
            message.error("Failed to load reservations");
        } finally {
            setLoading(false);
        }
    };

    const handleCancelReservation = async (reservation: Reservation): Promise<void> => {
        try {
            await reservationsApi.cancelReservation(reservation.id);
            message.success("Reservation cancelled");
            fetchReservations();
        } catch (err: any) {
            console.error(err);
            const errorMsg =
                err.response?.data?.error ||
                err.response?.data?.detail ||
                "Failed to cancel reservation";
            message.error(errorMsg);
        }
    };

    const handleCreateLoanFromReservation = async (reservation: Reservation): Promise<void> => {
        try {
            setLoading(true);

            const copies = await booksApi.getBookCopies(reservation.book);
            const availableCopy = (copies as any[]).find((c) => c.status === "AVAILABLE");

            if (!availableCopy) {
                message.error("No available copy for this book.");
                return;
            }

            await loansApi.createLoan({
                user: reservation.user,
                book_copy: availableCopy.id,
                reservation: reservation.id,
            });

            message.success("Loan created from reservation.");
            await fetchReservations();
        } catch (err: any) {
            console.error(err);
            const errorMsg =
                err.response?.data?.error ||
                err.response?.data?.detail ||
                "Failed to create loan from reservation";
            message.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    const filtered = reservations.filter((r) => {
        if (!search) return true;
        const s = search.toLowerCase();
        return (
            r.user_username?.toLowerCase().includes(s) || r.book_title?.toLowerCase().includes(s)
        );
    });

    const columns: ColumnsType<Reservation> = [
        {
            title: "User",
            dataIndex: "user_username",
            key: "user_username",
            render: (text: string, record) => (
                <Space
                    direction="vertical"
                    size={0}
                >
                    <span>{text || "-"}</span>
                    <span style={{ fontSize: 12, color: "#999" }}>ID: {record.user}</span>
                </Space>
            ),
        },
        {
            title: "Book",
            dataIndex: "book_title",
            key: "book_title",
            render: (text: string, record) => (
                <Space
                    direction="vertical"
                    size={0}
                >
                    <span>{text || "-"}</span>
                    <span style={{ fontSize: 12, color: "#999" }}>
                        Catalog: {record.book_catalog_number}
                    </span>
                </Space>
            ),
        },
        {
            title: "Reserved at",
            dataIndex: "reserved_at",
            key: "reserved_at",
            render: (text: string) => new Date(text).toLocaleString(),
        },
        {
            title: "Expires at",
            dataIndex: "expires_at",
            key: "expires_at",
            render: (text: string, record: Reservation) => {
                const date = new Date(text);
                const now = new Date();
                const isExpired = record.status === "EXPIRED" || date < now;
                return <Tag color={isExpired ? "red" : "orange"}>{date.toLocaleString()}</Tag>;
            },
        },
        {
            title: "Status",
            dataIndex: "status_display",
            key: "status_display",
            render: (text: string, record: Reservation) => {
                let color: string = "default";
                if (record.status === "ACTIVE") color = "green";
                if (record.status === "EXPIRED") color = "red";
                if (record.status === "CANCELLED") color = "default";
                if (record.status === "COMPLETED") color = "blue";
                return <Tag color={color}>{text}</Tag>;
            },
        },
        {
            title: "Action",
            key: "action",
            render: (_: any, record: Reservation) =>
                record.status === "ACTIVE" ? (
                    <Space>
                        <Button
                            type="primary"
                            size="small"
                            onClick={() => handleCreateLoanFromReservation(record)}
                        >
                            Make loan
                        </Button>
                        <Button
                            danger
                            size="small"
                            icon={<StopOutlined />}
                            onClick={() => handleCancelReservation(record)}
                        >
                            Cancel
                        </Button>
                    </Space>
                ) : null,
        },
    ];

    return (
        <div>
            <Title level={2}>Reservations Management</Title>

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

            <Table<Reservation>
                rowKey="id"
                loading={loading}
                dataSource={filtered}
                columns={columns}
                pagination={{
                    current: page,
                    total,
                    pageSize: 20,
                    onChange: (p) => setPage(p),
                    showSizeChanger: false,
                }}
            />
        </div>
    );
};

export default ReservationsManagementPage;
