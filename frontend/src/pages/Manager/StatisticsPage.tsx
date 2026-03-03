import React, { useEffect, useState } from "react";
import { Row, Col, Card, Statistic, Table, Typography, Spin, Alert } from "antd";
import type { ColumnsType } from "antd/es/table";
import { dashboardApi } from "@/api/dashboard";
import { Statistics, Book } from "@/types";

const { Title } = Typography;

interface PopularBookRow {
    key: number;
    title: string;
    authors: string;
    loan_count: number;
    genre?: string;
    publication_year?: number;
    book: Book;
}

const StatisticsPage: React.FC = () => {
    const [stats, setStats] = useState<Statistics | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                setLoading(true);
                const data = await dashboardApi.getStatistics();
                setStats(data);
                setError(null);
            } catch (err) {
                console.error(err);
                setError("Failed to load statistics");
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    if (loading) {
        return (
            <div style={{ textAlign: "center", padding: 50 }}>
                <Spin size="large" />
            </div>
        );
    }

    if (error || !stats) {
        return (
            <Alert
                message="Error"
                description={error || "No data"}
                type="error"
                showIcon
            />
        );
    }

    const popularData: PopularBookRow[] = stats.popular_books.map((item, index) => ({
        key: index,
        title: item.book.title,
        authors: item.book.authors?.map((a) => a.full_name).join(", ") || "Unknown",
        loan_count: item.loan_count,
        genre: item.book.genre_display,
        publication_year: item.book.publication_year,
        book: item.book,
    }));

    const popularColumns: ColumnsType<PopularBookRow> = [
        {
            title: "Title",
            dataIndex: "title",
            key: "title",
        },
        {
            title: "Authors",
            dataIndex: "authors",
            key: "authors",
        },
        {
            title: "Genre",
            dataIndex: "genre",
            key: "genre",
        },
        {
            title: "Year",
            dataIndex: "publication_year",
            key: "publication_year",
        },
        {
            title: "Loans (last 30 days)",
            dataIndex: "loan_count",
            key: "loan_count",
        },
    ];

    return (
        <div>
            <Title level={2}>Library Statistics</Title>

            <Row
                gutter={[16, 16]}
                style={{ marginBottom: 16 }}
            >
                <Col
                    xs={24}
                    sm={12}
                    md={6}
                >
                    <Card>
                        <Statistic
                            title="Total books"
                            value={stats.books.total_books}
                        />
                    </Card>
                </Col>
                <Col
                    xs={24}
                    sm={12}
                    md={6}
                >
                    <Card>
                        <Statistic
                            title="Total copies"
                            value={stats.books.total_copies}
                        />
                    </Card>
                </Col>
                <Col
                    xs={24}
                    sm={12}
                    md={6}
                >
                    <Card>
                        <Statistic
                            title="Available copies"
                            value={stats.books.available_copies}
                        />
                    </Card>
                </Col>
                <Col
                    xs={24}
                    sm={12}
                    md={6}
                >
                    <Card>
                        <Statistic
                            title="Borrowed copies"
                            value={stats.books.borrowed_copies}
                        />
                    </Card>
                </Col>
            </Row>

            <Row
                gutter={[16, 16]}
                style={{ marginBottom: 16 }}
            >
                <Col
                    xs={24}
                    sm={12}
                    md={6}
                >
                    <Card>
                        <Statistic
                            title="Total readers"
                            value={stats.users.total_users}
                        />
                    </Card>
                </Col>
                <Col
                    xs={24}
                    sm={12}
                    md={6}
                >
                    <Card>
                        <Statistic
                            title="Readers with active loans"
                            value={stats.users.active_users_with_loans}
                        />
                    </Card>
                </Col>
                <Col
                    xs={24}
                    sm={12}
                    md={6}
                >
                    <Card>
                        <Statistic
                            title="Active loans"
                            value={stats.loans.active_loans}
                        />
                    </Card>
                </Col>
                <Col
                    xs={24}
                    sm={12}
                    md={6}
                >
                    <Card>
                        <Statistic
                            title="Overdue loans"
                            value={stats.loans.overdue_loans}
                        />
                    </Card>
                </Col>
            </Row>

            <Row
                gutter={[16, 16]}
                style={{ marginBottom: 16 }}
            >
                <Col
                    xs={24}
                    sm={12}
                    md={6}
                >
                    <Card>
                        <Statistic
                            title="Active reservations"
                            value={stats.reservations.active_reservations}
                        />
                    </Card>
                </Col>
                <Col
                    xs={24}
                    sm={12}
                    md={6}
                >
                    <Card>
                        <Statistic
                            title="Total fines"
                            value={stats.fines.total_fines}
                            precision={2}
                            suffix="zł"
                        />
                    </Card>
                </Col>
                <Col
                    xs={24}
                    sm={12}
                    md={6}
                >
                    <Card>
                        <Statistic
                            title="Unpaid fines"
                            value={stats.fines.unpaid_fines}
                            precision={2}
                            suffix="zł"
                        />
                    </Card>
                </Col>
            </Row>

            <Card
                title="Most popular books (last 30 days)"
                style={{ marginTop: 16 }}
            >
                <Table
                    rowKey="key"
                    dataSource={popularData}
                    columns={popularColumns}
                    pagination={{ pageSize: 10 }}
                />
            </Card>
        </div>
    );
};

export default StatisticsPage;
