import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Button,
    Card,
    Col,
    Descriptions,
    Row,
    Spin,
    Alert,
    Tabs,
    Table,
    Tag,
    Typography,
    Space,
    message,
    Form,
    Input,
    Modal,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { usersApi } from "@/api/users";
import apiClient from "@/api/client";
import { User, Loan, Reservation, Fine, BookCopy } from "@/types";
import { booksApi } from "@/api/books";
import { loansApi } from "@/api/loans";

const { Title } = Typography;

interface UserWithDetails extends User {
    active_loans_count?: number;
    active_reservations_count?: number;
    active_block?: {
        reason: string;
        blocked_until: string;
    } | null;
    unpaid_fines_total?: number;
}

interface UserStatistics {
    total_loans: number;
    active_loans: number;
    overdue_loans: number;
    total_fines: number;
    unpaid_fines: number;
}

interface UserBlock {
    id: number;
    user: number;
    reason: string;
    reason_display?: string;
    blocked_until: string;
    created_at?: string;
}

const UserDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [user, setUser] = useState<UserWithDetails | null>(null);
    const [loans, setLoans] = useState<Loan[]>([]);
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [fines, setFines] = useState<Fine[]>([]);
    const [blocks, setBlocks] = useState<UserBlock[]>([]);
    const [stats, setStats] = useState<UserStatistics | null>(null);

    const [loading, setLoading] = useState(true);

    const [loanModalVisible, setLoanModalVisible] = useState<boolean>(false);
    const [creatingLoan, setCreatingLoan] = useState<boolean>(false);
    const [loanForm] = Form.useForm();

    useEffect(() => {
        if (id) {
            fetchAll(+id);
        }
    }, [id]);

    const fetchAll = async (userId: number): Promise<void> => {
        try {
            setLoading(true);

            const [userDetail, userLoans, userReservations, userFines, blocksRes, statsRes] =
                await Promise.all([
                    usersApi.getUser(userId),
                    usersApi.getUserLoans(userId),
                    usersApi.getUserReservations(userId),
                    usersApi.getUserFines(userId),
                    apiClient.get<UserBlock[]>(`/users/${userId}/blocks/`),
                    usersApi.getUserStatistics(userId),
                ]);

            setUser(userDetail as UserWithDetails);
            setLoans(userLoans as Loan[]);
            setReservations(userReservations as Reservation[]);
            setFines(userFines as Fine[]);
            setBlocks(blocksRes.data);
            setStats(statsRes as UserStatistics);
        } catch (err) {
            console.error(err);
            message.error("Failed to load user details");
        } finally {
            setLoading(false);
        }
    };

    const handleCreateLoan = async (values: { catalog_number: string }): Promise<void> => {
        if (!user) return;

        try {
            setCreatingLoan(true);
            const catalog = values.catalog_number.trim();

            const booksResponse = await booksApi.getBooks({ search: catalog });
            const book = booksResponse.results.find((b) => b.catalog_number === catalog);

            if (!book) {
                message.error("Book with this catalog number was not found.");
                return;
            }

            const copies = await booksApi.getBookCopies(book.id);
            const availableCopy = (copies as BookCopy[]).find((c) => c.status === "AVAILABLE");

            if (!availableCopy) {
                message.error("No available copy of this book.");
                return;
            }

            await loansApi.createLoan({
                user: user.id,
                book_copy: availableCopy.id,
            });

            message.success("Loan created successfully.");
            setLoanModalVisible(false);
            loanForm.resetFields();

            await fetchAll(user.id);
        } catch (err: any) {
            console.error(err);
            const errorMsg =
                err.response?.data?.error || err.response?.data?.detail || "Failed to create loan";
            message.error(errorMsg);
        } finally {
            setCreatingLoan(false);
        }
    };

    if (loading) {
        return (
            <div style={{ textAlign: "center", padding: 50 }}>
                <Spin size="large" />
            </div>
        );
    }

    if (!user) {
        return (
            <Alert
                message="User not found"
                type="error"
                showIcon
            />
        );
    }

    const loansColumns: ColumnsType<Loan> = [
        {
            title: "Book",
            dataIndex: "book_title",
            key: "book_title",
            render: (text: string, record) => (
                <Space
                    direction="vertical"
                    size={0}
                >
                    <span>{text}</span>
                    <span style={{ fontSize: 12, color: "#999" }}>
                        Catalog: {record.book_catalog_number} | Inv: {record.inventory_number}
                    </span>
                </Space>
            ),
        },
        {
            title: "Borrowed",
            dataIndex: "borrowed_at",
            key: "borrowed_at",
            render: (text: string) => new Date(text).toLocaleString(),
        },
        {
            title: "Due date",
            dataIndex: "due_date",
            key: "due_date",
            render: (text: string) => {
                const d = new Date(text);
                const now = new Date();
                const isOverdue = d < now;
                return <Tag color={isOverdue ? "red" : "default"}>{d.toLocaleDateString()}</Tag>;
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
    ];

    const reservationsColumns: ColumnsType<Reservation> = [
        {
            title: "Book",
            dataIndex: "book_title",
            key: "book_title",
            render: (text: string, record) => (
                <Space
                    direction="vertical"
                    size={0}
                >
                    <span>{text}</span>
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
                const d = new Date(text);
                const now = new Date();
                const isExpired = record.status === "EXPIRED" || d < now;
                return <Tag color={isExpired ? "red" : "orange"}>{d.toLocaleString()}</Tag>;
            },
        },
        {
            title: "Status",
            dataIndex: "status_display",
            key: "status_display",
            render: (text: string, record: Reservation) => {
                let color = "default";
                if (record.status === "ACTIVE") color = "green";
                if (record.status === "EXPIRED") color = "red";
                if (record.status === "CANCELLED") color = "default";
                if (record.status === "COMPLETED") color = "blue";
                return <Tag color={color}>{text}</Tag>;
            },
        },
    ];

    const finesColumns: ColumnsType<Fine> = [
        {
            title: "Book",
            dataIndex: "book_title",
            key: "book_title",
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
            title: "Paid",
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

    const blocksColumns: ColumnsType<UserBlock> = [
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
                const d = new Date(text);
                const active = d > new Date();
                return <Tag color={active ? "orange" : "default"}>{d.toLocaleString()}</Tag>;
            },
        },
        {
            title: "Created at",
            dataIndex: "created_at",
            key: "created_at",
            render: (text?: string) => (text ? new Date(text).toLocaleString() : "-"),
        },
    ];

    const activeLoans = loans.filter((l) => l.status === "ACTIVE" || l.status === "OVERDUE");
    const historyLoans = loans;

    return (
        <div>
            <Space style={{ marginBottom: 16 }}>
                <Button
                    icon={<ArrowLeftOutlined />}
                    onClick={() => navigate("/users")}
                >
                    Back to readers list
                </Button>
                <Button
                    type="primary"
                    onClick={() => setLoanModalVisible(true)}
                >
                    Create loan
                </Button>
            </Space>

            <Title level={2}>
                Reader details - {user.first_name} {user.last_name}
            </Title>

            <Row
                gutter={16}
                style={{ marginBottom: 16 }}
            >
                <Col
                    xs={24}
                    md={14}
                >
                    <Card title="Basic info">
                        <Descriptions column={1}>
                            <Descriptions.Item label="Username / Card number">
                                {user.username}
                            </Descriptions.Item>
                            <Descriptions.Item label="First name">
                                {user.first_name}
                            </Descriptions.Item>
                            <Descriptions.Item label="Last name">
                                {user.last_name}
                            </Descriptions.Item>
                            <Descriptions.Item label="Role">{user.role_display}</Descriptions.Item>
                            <Descriptions.Item label="Active">
                                <Tag color={user.is_active ? "green" : "red"}>
                                    {user.is_active ? "Active" : "Disabled"}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="Created at">
                                {new Date(user.created_at).toLocaleString()}
                            </Descriptions.Item>
                        </Descriptions>
                    </Card>
                </Col>
                <Col
                    xs={24}
                    md={10}
                >
                    <Card title="Summary">
                        <Row gutter={[8, 8]}>
                            <Col span={24}>
                                <Space>
                                    <Tag color="blue">Active loans:</Tag>
                                    <span>{user.active_loans_count ?? activeLoans.length}</span>
                                </Space>
                            </Col>
                            <Col span={24}>
                                <Space>
                                    <Tag color="gold">Active reservations:</Tag>
                                    <span>
                                        {user.active_reservations_count ??
                                            reservations.filter((r) => r.status === "ACTIVE")
                                                .length}
                                    </span>
                                </Space>
                            </Col>
                            <Col span={24}>
                                <Space>
                                    <Tag color="volcano">Unpaid fines:</Tag>
                                    <span>
                                        {(user.unpaid_fines_total ?? stats?.unpaid_fines ?? 0) +
                                            " zł"}
                                    </span>
                                </Space>
                            </Col>
                            {user.active_block && (
                                <Col span={24}>
                                    <Alert
                                        type="warning"
                                        showIcon
                                        message="User is currently blocked"
                                        description={
                                            <>
                                                Reason: {user.active_block.reason}
                                                <br />
                                                Until:{" "}
                                                {new Date(
                                                    user.active_block.blocked_until
                                                ).toLocaleString()}
                                            </>
                                        }
                                    />
                                </Col>
                            )}
                        </Row>
                    </Card>
                </Col>
            </Row>

            <Tabs
                defaultActiveKey="loans"
                items={[
                    {
                        key: "loans",
                        label: `Active loans (${activeLoans.length})`,
                        children: (
                            <Table<Loan>
                                rowKey="id"
                                dataSource={activeLoans}
                                columns={loansColumns}
                                pagination={{ pageSize: 10 }}
                            />
                        ),
                    },
                    {
                        key: "history",
                        label: `Loans history (${historyLoans.length})`,
                        children: (
                            <Table<Loan>
                                rowKey="id"
                                dataSource={historyLoans}
                                columns={loansColumns}
                                pagination={{ pageSize: 10 }}
                            />
                        ),
                    },
                    {
                        key: "reservations",
                        label: `Reservations (${reservations.length})`,
                        children: (
                            <Table<Reservation>
                                rowKey="id"
                                dataSource={reservations}
                                columns={reservationsColumns}
                                pagination={{ pageSize: 10 }}
                            />
                        ),
                    },
                    {
                        key: "fines",
                        label: `Fines (${fines.length})`,
                        children: (
                            <Table<Fine>
                                rowKey="id"
                                dataSource={fines}
                                columns={finesColumns}
                                pagination={{ pageSize: 10 }}
                            />
                        ),
                    },
                    {
                        key: "blocks",
                        label: `Blocks (${blocks.length})`,
                        children: (
                            <Table<UserBlock>
                                rowKey="id"
                                dataSource={blocks}
                                columns={blocksColumns}
                                pagination={{ pageSize: 10 }}
                            />
                        ),
                    },
                ]}
            />

            <Modal
                title="Create loan for this reader"
                open={loanModalVisible}
                onCancel={() => setLoanModalVisible(false)}
                onOk={() => loanForm.submit()}
                confirmLoading={creatingLoan}
            >
                <Form
                    form={loanForm}
                    layout="vertical"
                    onFinish={handleCreateLoan}
                >
                    <Form.Item
                        name="catalog_number"
                        label="Book catalog number"
                        rules={[
                            { required: true, message: "Please enter catalog number" },
                            {
                                len: 8,
                                message: "Catalog number must be exactly 8 digits (e.g. 00000001)",
                            },
                        ]}
                    >
                        <Input placeholder="e.g. 00000001" />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default UserDetailPage;
