import React, { useState } from "react";
import {
    Card,
    Descriptions,
    Tag,
    Typography,
    Row,
    Col,
    Form,
    Input,
    Button,
    message,
    Alert,
} from "antd";
import { LockOutlined } from "@ant-design/icons";
import { useAuth } from "@/context/AuthContext";
import { authApi } from "@/api/auth";

const { Title, Paragraph, Text } = Typography;

const AccountPage: React.FC = () => {
    const { user, refreshUser } = useAuth();
    const [form] = Form.useForm();
    const [saving, setSaving] = useState(false);

    if (!user) {
        return (
            <Alert
                type="error"
                message="Not authenticated"
                description="You must be logged in to view your account."
                showIcon
            />
        );
    }

    const handleChangePassword = async (values: { old_password: string; new_password: string }) => {
        try {
            setSaving(true);
            await authApi.changePassword(values.old_password, values.new_password);
            message.success("Password changed successfully");
            form.resetFields();
            await refreshUser();
        } catch (err: any) {
            console.error(err);
            const errorMsg =
                err.response?.data?.old_password?.[0] ||
                err.response?.data?.new_password?.[0] ||
                err.response?.data?.detail ||
                err.response?.data?.error ||
                "Failed to change password";
            message.error(errorMsg);
        } finally {
            setSaving(false);
        }
    };

    const isReader = user.role === "READER";

    return (
        <div>
            <Title level={2}>My Account</Title>
            <Paragraph type="secondary">
                Here you can view your account details and change your password.
            </Paragraph>

            <Row gutter={16}>
                <Col
                    xs={24}
                    md={12}
                >
                    <Card title="Profile">
                        <Descriptions column={1}>
                            <Descriptions.Item label="Username / Card number">
                                <Text code>{user.username}</Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="First name">
                                {user.first_name}
                            </Descriptions.Item>
                            <Descriptions.Item label="Last name">
                                {user.last_name}
                            </Descriptions.Item>
                            <Descriptions.Item label="Role">
                                <Tag color="blue">{user.role_display}</Tag>
                            </Descriptions.Item>
                        </Descriptions>

                        {isReader && (
                            <>
                                <div style={{ marginTop: 16 }}>
                                    <Title level={5}>Reader status</Title>
                                    <Descriptions
                                        column={1}
                                        size="small"
                                    >
                                        <Descriptions.Item label="Active loans">
                                            {user.active_loans_count ?? 0}
                                        </Descriptions.Item>
                                        <Descriptions.Item label="Active reservations">
                                            {user.active_reservations_count ?? 0}
                                        </Descriptions.Item>
                                        <Descriptions.Item label="Unpaid fines">
                                            {(user.unpaid_fines_total ?? 0) + " zł"}
                                        </Descriptions.Item>
                                    </Descriptions>
                                </div>

                                {user.active_block && (
                                    <div style={{ marginTop: 16 }}>
                                        <Alert
                                            type="warning"
                                            showIcon
                                            message="Your account is currently blocked"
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
                                    </div>
                                )}
                            </>
                        )}
                    </Card>
                </Col>

                <Col
                    xs={24}
                    md={12}
                >
                    <Card title="Change password">
                        <Form
                            form={form}
                            layout="vertical"
                            onFinish={handleChangePassword}
                        >
                            <Form.Item
                                label="Current password"
                                name="old_password"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please enter your current password",
                                    },
                                ]}
                            >
                                <Input.Password
                                    prefix={<LockOutlined />}
                                    placeholder="Current password"
                                />
                            </Form.Item>

                            <Form.Item
                                label="New password"
                                name="new_password"
                                rules={[
                                    { required: true, message: "Please enter a new password" },
                                    { min: 8, message: "Password must be at least 8 characters" },
                                ]}
                            >
                                <Input.Password
                                    prefix={<LockOutlined />}
                                    placeholder="New password"
                                />
                            </Form.Item>

                            <Form.Item
                                label="Confirm new password"
                                name="confirm_new_password"
                                dependencies={["new_password"]}
                                rules={[
                                    { required: true, message: "Please confirm your new password" },
                                    ({ getFieldValue }) => ({
                                        validator(_, value) {
                                            if (!value || getFieldValue("new_password") === value) {
                                                return Promise.resolve();
                                            }
                                            return Promise.reject(
                                                new Error("The two passwords do not match")
                                            );
                                        },
                                    }),
                                ]}
                            >
                                <Input.Password
                                    prefix={<LockOutlined />}
                                    placeholder="Repeat new password"
                                />
                            </Form.Item>

                            <Form.Item>
                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    loading={saving}
                                    block
                                >
                                    Change password
                                </Button>
                            </Form.Item>
                        </Form>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default AccountPage;
