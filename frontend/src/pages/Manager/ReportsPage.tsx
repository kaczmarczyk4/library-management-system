import React, { useEffect, useState } from "react";
import { Card, List, Button, Typography, message } from "antd";
import { FilePdfOutlined } from "@ant-design/icons";
import apiClient from "@/api/client";

const { Title } = Typography;

interface ReportInfo {
    type: string;
    description: string;
}

const ReportsPage: React.FC = () => {
    const [reports, setReports] = useState<ReportInfo[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        fetchReports();
    }, []);

    const fetchReports = async () => {
        try {
            setLoading(true);
            const response = await apiClient.get<{ available_reports: ReportInfo[] }>("/reports/");
            setReports(response.data.available_reports || []);
        } catch (err) {
            console.error(err);
            message.error("Failed to load reports list");
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = (type: string) => {
        const url = `/api/reports/${type}/`;
        window.open(url, "_blank", "noopener,noreferrer");
    };

    return (
        <div>
            <Title level={2}>Reports</Title>

            <Card loading={loading}>
                <List
                    itemLayout="horizontal"
                    dataSource={reports}
                    locale={{ emptyText: "No reports available" }}
                    renderItem={(report) => {
                        return (
                            <List.Item
                                actions={[
                                    <Button
                                        key="download"
                                        type="primary"
                                        icon={<FilePdfOutlined />}
                                        onClick={() => handleDownload(report.type)}
                                    >
                                        Download PDF
                                    </Button>,
                                ]}
                            >
                                <List.Item.Meta title={<span>{report.description} </span>} />
                            </List.Item>
                        );
                    }}
                />
            </Card>
        </div>
    );
};

export default ReportsPage;
