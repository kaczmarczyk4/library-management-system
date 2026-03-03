import React, { useEffect, useState } from "react";
import { Row, Col, Typography, Spin, Alert } from "antd";
import { booksApi } from "@/api/books";
import BookCard from "@/components/BookCard";
import { Book } from "@/types";

const { Title } = Typography;

const HomePage: React.FC = () => {
    const [popularBooks, setPopularBooks] = useState<Array<{ book: Book; loan_count: number }>>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchPopularBooks();
    }, []);

    const fetchPopularBooks = async () => {
        try {
            setLoading(true);
            const data = await booksApi.getPopularBooks();
            setPopularBooks(data);
            setError(null);
        } catch (err: any) {
            setError("Failed to load popular books");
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

    if (error) {
        return (
            <Alert
                message="Error"
                description={error}
                type="error"
                showIcon
            />
        );
    }

    return (
        <div>
            <Title level={2}>Popular Books (Last 30 Days)</Title>
            <Row gutter={[16, 16]}>
                {popularBooks.map(({ book }) => (
                    <Col
                        xs={24}
                        sm={12}
                        md={8}
                        lg={6}
                        key={book.id}
                    >
                        <BookCard book={book} />
                    </Col>
                ))}
            </Row>
            {popularBooks.length === 0 && (
                <Alert
                    message="No popular books available"
                    type="info"
                    showIcon
                />
            )}
        </div>
    );
};

export default HomePage;
