import React, { useEffect, useState } from "react";
import { Card, Row, Col, Typography, Spin, Alert, Statistic } from "antd";
import { dashboardApi } from "@/api/dashboard";
import { useAuth } from "@/context/AuthContext";
import { DashboardData } from "@/types";

const { Title } = Typography;

const DashboardPage: React.FC = () => {
    const { user } = useAuth();
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboard();
    }, []);

    const fetchDashboard = async () => {
        try {
            const result = await dashboardApi.getDashboard();
            setData(result);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div style={{ textAlign: "center", padding: "50px" }}>
                <Spin size="large" />
            </div>
        );
    }

    if (!data) {
        return (
            <Alert
                message="Failed to load dashboard"
                type="error"
            />
        );
    }

    return (
        <div>
            <Title level={2}>Dashboard - {user?.role_display}</Title>

            {data.role === "reader" && (
                <Row gutter={[16, 16]}>
                    <Col
                        xs={24}
                        sm={12}
                        md={6}
                    >
                        <Card>
                            <Statistic
                                title="Active Loans"
                                value={data.active_loans_count}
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
                                title="Active Reservations"
                                value={data.active_reservations_count}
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
                                title="Unpaid Fines"
                                value={data.unpaid_fines}
                                precision={2}
                                suffix="zł"
                            />
                        </Card>
                    </Col>
                    {data.active_block && (
                        <Col xs={24}>
                            <Alert
                                message={`Account blocked until: ${new Date(data.active_block.blocked_until).toLocaleDateString()}`}
                                type="warning"
                                showIcon
                            />
                        </Col>
                    )}
                </Row>
            )}

            {data.role === "librarian" && (
                <Row gutter={[16, 16]}>
                    <Col
                        xs={24}
                        sm={12}
                        md={6}
                    >
                        <Card>
                            <Statistic
                                title="Overdue Loans"
                                value={data.overdue_loans_count}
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
                                title="Active Reservations"
                                value={data.active_reservations_count}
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
                                title="Unpaid Fines"
                                value={data.unpaid_fines_total}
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
                                title="Total Readers"
                                value={data.total_readers}
                            />
                        </Card>
                    </Col>
                </Row>
            )}

            {data.role === "manager" && (
                <Row gutter={[16, 16]}>
                    <Col
                        xs={24}
                        sm={12}
                        md={6}
                    >
                        <Card>
                            <Statistic
                                title="Total Librarians"
                                value={data.total_librarians}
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
                                title="Total Readers"
                                value={data.total_readers}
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
                                title="Total Books"
                                value={data.total_books}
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
                                title="Overdue Loans"
                                value={data.overdue_loans_count}
                            />
                        </Card>
                    </Col>
                </Row>
            )}
        </div>
    );
};

export default DashboardPage;
