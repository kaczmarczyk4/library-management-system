import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, Row, Col, Typography, Tag, Button, Spin, Alert, message, Descriptions } from "antd";
import { booksApi } from "@/api/books";
import { reservationsApi } from "@/api/reservations";
import { Book } from "@/types";
import { useAuth } from "@/context/AuthContext";

const { Title, Paragraph } = Typography;

const getAuthorsLabel = (book: Book) => {
    const apiAuthors = (book?.authors ?? []).map((a: any) => a.full_name).filter(Boolean);

    if (apiAuthors.length > 0) return apiAuthors.join(", ");

    const manual = (book?.authors_text ?? "").trim();
    return manual || "Unknown";
};

const BookDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [book, setBook] = useState<Book | null>(null);
    const [loading, setLoading] = useState(true);
    const [reserving, setReserving] = useState(false);

    useEffect(() => {
        if (id) {
            fetchBook();
        }
    }, [id]);

    const fetchBook = async () => {
        try {
            setLoading(true);
            const data = await booksApi.getBook(Number(id));
            setBook(data);
        } catch (err: any) {
            message.error("Failed to load book details");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleReserve = async () => {
        if (!book) return;

        try {
            setReserving(true);
            await reservationsApi.createReservation(book.id);
            message.success("Book reserved successfully!");
            navigate("/my-reservations");
        } catch (err: any) {
            const errorMsg = err.response?.data?.non_field_errors?.[0] || "Failed to reserve book";
            message.error(errorMsg);
        } finally {
            setReserving(false);
        }
    };

    if (loading) {
        return (
            <div style={{ textAlign: "center", padding: "50px" }}>
                <Spin size="large" />
            </div>
        );
    }

    if (!book) {
        return (
            <Alert
                message="Book not found"
                type="error"
                showIcon
            />
        );
    }

    return (
        <div>
            <Button
                onClick={() => navigate(-1)}
                style={{ marginBottom: 16 }}
            >
                Back
            </Button>

            <Row gutter={24}>
                <Col
                    xs={24}
                    md={8}
                >
                    <Card
                        cover={
                            <div
                                style={{
                                    height: 400,
                                    overflow: "hidden",
                                    backgroundColor: "#f0f0f0",
                                }}
                            >
                                <img
                                    alt={book.title}
                                    src={book.cover_url || "/placeholder-book.png"}
                                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).src =
                                            "/placeholder-book.png";
                                    }}
                                />
                            </div>
                        }
                    >
                        <Tag
                            color={book.available_copies > 0 ? "green" : "red"}
                            style={{ marginBottom: 16 }}
                        >
                            Available: {book.available_copies}/{book.total_copies}
                        </Tag>

                        {user?.role === "READER" && book.available_copies > 0 && (
                            <Button
                                type="primary"
                                block
                                onClick={handleReserve}
                                loading={reserving}
                            >
                                Reserve This Book
                            </Button>
                        )}
                    </Card>
                </Col>

                <Col
                    xs={24}
                    md={16}
                >
                    <Card>
                        <Title level={2}>{book.title}</Title>
                        <Paragraph style={{ fontSize: 16 }}>
                            <strong>Authors:</strong> {getAuthorsLabel(book)}
                        </Paragraph>

                        <Descriptions
                            column={1}
                            bordered
                        >
                            <Descriptions.Item label="Catalog Number">
                                {book.catalog_number}
                            </Descriptions.Item>
                            {book.isbn_10 && (
                                <Descriptions.Item label="ISBN-10">
                                    {book.isbn_10}
                                </Descriptions.Item>
                            )}
                            {book.isbn_13 && (
                                <Descriptions.Item label="ISBN-13">
                                    {book.isbn_13}
                                </Descriptions.Item>
                            )}
                            {book.publication_year && (
                                <Descriptions.Item label="Publication Year">
                                    {book.publication_year}
                                </Descriptions.Item>
                            )}
                            {book.genre_display && (
                                <Descriptions.Item label="Genre">
                                    {book.genre_display}
                                </Descriptions.Item>
                            )}
                            <Descriptions.Item label="Total Copies">
                                {book.total_copies}
                            </Descriptions.Item>
                            <Descriptions.Item label="Available Copies">
                                {book.available_copies}
                            </Descriptions.Item>
                        </Descriptions>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default BookDetailPage;
