import React, { useEffect, useState } from "react";
import { Table, Button, Modal, Form, Input, message, Typography, Space, Popconfirm } from "antd";
import { usersApi } from "@/api/users";
import { User } from "@/types";

const { Title } = Typography;

const LibrariansManagementPage: React.FC = () => {
    const [librarians, setLibrarians] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);

    const [modalVisible, setModalVisible] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [form] = Form.useForm();

    useEffect(() => {
        fetchLibrarians();
    }, []);

    const fetchLibrarians = async () => {
        try {
            const data = await usersApi.getUsers({ role: "LIBRARIAN" });
            setLibrarians(data.results);
        } finally {
            setLoading(false);
        }
    };

    const openCreateModal = () => {
        setEditingUser(null);
        form.resetFields();
        setModalVisible(true);
    };

    const openEditModal = (user: User) => {
        setEditingUser(user);
        form.setFieldsValue({
            first_name: user.first_name,
            last_name: user.last_name,
        });
        setModalVisible(true);
    };

    const handleSubmit = async (values: any) => {
        try {
            if (editingUser) {
                await usersApi.updateUser(editingUser.id, {
                    first_name: values.first_name,
                    last_name: values.last_name,
                });
                message.success("Librarian updated successfully");
            } else {
                await usersApi.createUser({ ...values, role: "LIBRARIAN" });
                message.success("Librarian created successfully");
            }

            setModalVisible(false);
            form.resetFields();
            fetchLibrarians();
        } catch (err) {
            message.error("Failed to save librarian");
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await usersApi.deleteUser(id);
            message.success("Librarian deleted");
            fetchLibrarians();
        } catch (err) {
            message.error("Failed to delete librarian");
        }
    };

    const columns = [
        { title: "Username", dataIndex: "username", key: "username" },
        {
            title: "Name",
            key: "name",
            render: (_: any, record: User) => `${record.first_name} ${record.last_name}`,
        },
        {
            title: "Created",
            dataIndex: "created_at",
            key: "created",
            render: (text: string) => new Date(text).toLocaleDateString(),
        },
        {
            title: "Actions",
            key: "actions",
            render: (_: any, record: User) => (
                <Space>
                    <Button
                        size="small"
                        onClick={() => openEditModal(record)}
                    >
                        Edit
                    </Button>
                    <Popconfirm
                        title="Delete librarian"
                        description="Are you sure you want to delete this librarian?"
                        onConfirm={() => handleDelete(record.id)}
                        okText="Yes"
                        cancelText="No"
                    >
                        <Button
                            size="small"
                            danger
                        >
                            Delete
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div>
            <Title level={2}>Librarians Management</Title>

            <Button
                type="primary"
                onClick={openCreateModal}
                style={{ marginBottom: 16 }}
            >
                Add Librarian
            </Button>

            <Table
                columns={columns}
                dataSource={librarians}
                rowKey="id"
                loading={loading}
            />

            <Modal
                title={editingUser ? "Edit Librarian" : "Add Librarian"}
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                footer={null}
            >
                <Form
                    form={form}
                    onFinish={handleSubmit}
                    layout="vertical"
                >
                    <Form.Item
                        name="first_name"
                        label="First Name"
                        rules={[{ required: true }]}
                    >
                        <Input />
                    </Form.Item>
                    <Form.Item
                        name="last_name"
                        label="Last Name"
                        rules={[{ required: true }]}
                    >
                        <Input />
                    </Form.Item>

                    {!editingUser && (
                        <Form.Item
                            name="password"
                            label="Password"
                            rules={[{ required: true, min: 8 }]}
                        >
                            <Input.Password />
                        </Form.Item>
                    )}

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            block
                        >
                            {editingUser ? "Save changes" : "Create"}
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default LibrariansManagementPage;
