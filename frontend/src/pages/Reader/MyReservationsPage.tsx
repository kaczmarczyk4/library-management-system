import React, { useEffect, useState } from "react";
import { Table, Button, message, Tag, Typography } from "antd";
import { reservationsApi } from "@/api/reservations";
import { Reservation } from "@/types";

const { Title } = Typography;

const MyReservationsPage: React.FC = () => {
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchReservations();
    }, []);

    const fetchReservations = async () => {
        try {
            const data = await reservationsApi.getMyReservations();
            setReservations(data);
        } catch (err) {
            message.error("Failed to load reservations");
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = async (id: number) => {
        try {
            await reservationsApi.cancelReservation(id);
            message.success("Reservation cancelled");
            fetchReservations();
        } catch (err: any) {
            message.error(err.response?.data?.error || "Failed to cancel");
        }
    };

    const columns = [
        { title: "Book", dataIndex: "book_title", key: "book_title" },
        {
            title: "Reserved At",
            dataIndex: "reserved_at",
            key: "reserved_at",
            render: (text: string) => new Date(text).toLocaleDateString(),
        },
        {
            title: "Expires At",
            dataIndex: "expires_at",
            key: "expires_at",
            render: (text: string) => new Date(text).toLocaleDateString(),
        },
        {
            title: "Status",
            dataIndex: "status_display",
            key: "status",
            render: (text: string, record: Reservation) => (
                <Tag color={record.status === "ACTIVE" ? "green" : "default"}>{text}</Tag>
            ),
        },
        {
            title: "Action",
            key: "action",
            render: (_: any, record: Reservation) =>
                record.status === "ACTIVE" && (
                    <Button
                        danger
                        size="small"
                        onClick={() => handleCancel(record.id)}
                    >
                        Cancel
                    </Button>
                ),
        },
    ];

    return (
        <div>
            <Title level={2}>My Reservations</Title>
            <Table
                columns={columns}
                dataSource={reservations}
                rowKey="id"
                loading={loading}
            />
        </div>
    );
};

export default MyReservationsPage;
