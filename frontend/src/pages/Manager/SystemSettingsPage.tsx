import React, { useEffect, useState } from "react";
import { Card, Form, InputNumber, Button, Typography, message, Spin, Row, Col } from "antd";
import apiClient from "@/api/client";
import { SystemSettings } from "@/types";

const { Title, Paragraph, Text } = Typography;

const SystemSettingsPage: React.FC = () => {
    const [form] = Form.useForm();
    const [settings, setSettings] = useState<SystemSettings | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            setLoading(true);
            const response = await apiClient.get<SystemSettings>("/system-settings/");
            setSettings(response.data);

            form.setFieldsValue({
                max_loan_days: response.data.max_loan_days,
                reservation_expiry_days: response.data.reservation_expiry_days,
                max_loans_per_user: response.data.max_loans_per_user,
                block_days_after_overdue: response.data.block_days_after_overdue,
                fine_per_day: parseFloat(response.data.fine_per_day),
            });
        } catch (err) {
            console.error(err);
            message.error("Failed to load system settings");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (values: any) => {
        try {
            setSaving(true);

            const payload: Partial<SystemSettings> = {
                max_loan_days: values.max_loan_days,
                reservation_expiry_days: values.reservation_expiry_days,
                max_loans_per_user: values.max_loans_per_user,
                block_days_after_overdue: values.block_days_after_overdue,
                fine_per_day:
                    values.fine_per_day !== undefined && values.fine_per_day !== null
                        ? values.fine_per_day.toString()
                        : undefined,
            };

            const response = await apiClient.patch<SystemSettings>("/system-settings/", payload);
            setSettings(response.data);
            message.success("Settings updated successfully");
        } catch (err: any) {
            console.error(err);
            const errorMsg = err.response?.data?.detail || "Failed to update settings";
            message.error(errorMsg);
        } finally {
            setSaving(false);
        }
    };

    if (loading && !settings) {
        return (
            <div style={{ textAlign: "center", padding: 50 }}>
                <Spin size="large" />
            </div>
        );
    }

    return (
        <div>
            <Title level={2}>System Settings</Title>
            <Paragraph type="secondary">
                These global settings control the rules of the library: loan duration, reservation
                time, limits per user and fine per overdue day. Changing them does not modify
                existing loans & reservations.
            </Paragraph>

            <Card>
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSave}
                    initialValues={{
                        max_loan_days: settings?.max_loan_days,
                        reservation_expiry_days: settings?.reservation_expiry_days,
                        max_loans_per_user: settings?.max_loans_per_user,
                        block_days_after_overdue: settings?.block_days_after_overdue,
                        fine_per_day: settings ? parseFloat(settings.fine_per_day) : undefined,
                    }}
                >
                    <Row gutter={16}>
                        <Col
                            xs={24}
                            md={12}
                        >
                            <Form.Item
                                label="Max loan days"
                                name="max_loan_days"
                                rules={[
                                    { required: true, message: "Please set max loan days" },
                                    { type: "number", min: 1, message: "Must be at least 1" },
                                ]}
                            >
                                <InputNumber
                                    min={1}
                                    step={1}
                                    style={{ width: "100%" }}
                                />
                            </Form.Item>
                        </Col>

                        <Col
                            xs={24}
                            md={12}
                        >
                            <Form.Item
                                label="Reservation expiry (days)"
                                name="reservation_expiry_days"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please set reservation expiry days",
                                    },
                                    { type: "number", min: 1, message: "Must be at least 1" },
                                ]}
                            >
                                <InputNumber
                                    min={1}
                                    step={1}
                                    style={{ width: "100%" }}
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={16}>
                        <Col
                            xs={24}
                            md={12}
                        >
                            <Form.Item
                                label="Max loans per user"
                                name="max_loans_per_user"
                                rules={[
                                    { required: true, message: "Please set max loans per user" },
                                    { type: "number", min: 1, message: "Must be at least 1" },
                                ]}
                            >
                                <InputNumber
                                    min={1}
                                    step={1}
                                    style={{ width: "100%" }}
                                />
                            </Form.Item>
                        </Col>

                        <Col
                            xs={24}
                            md={12}
                        >
                            <Form.Item
                                label="Block days after overdue"
                                name="block_days_after_overdue"
                                extra="How many days the user must wait after returning an overdue book."
                                rules={[
                                    { required: true, message: "Please set block days" },
                                    { type: "number", min: 0, message: "Cannot be negative" },
                                ]}
                            >
                                <InputNumber
                                    min={0}
                                    step={1}
                                    style={{ width: "100%" }}
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={16}>
                        <Col
                            xs={24}
                            md={12}
                        >
                            <Form.Item
                                label="Fine per overdue day (zł)"
                                name="fine_per_day"
                                rules={[
                                    { required: true, message: "Please set fine per day" },
                                    { type: "number", min: 0, message: "Cannot be negative" },
                                ]}
                            >
                                <InputNumber
                                    min={0}
                                    step={0.1}
                                    style={{ width: "100%" }}
                                />
                            </Form.Item>
                        </Col>
                        {settings && (
                            <Col
                                xs={24}
                                md={12}
                                style={{ display: "flex", alignItems: "center" }}
                            >
                                <Text type="secondary">
                                    Last updated: {new Date(settings.updated_at).toLocaleString()}
                                </Text>
                            </Col>
                        )}
                    </Row>

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            loading={saving}
                        >
                            Save changes
                        </Button>
                    </Form.Item>
                </Form>
            </Card>
        </div>
    );
};

export default SystemSettingsPage;
