import React from "react";
import { Card, Tag, Button } from "antd";
import { Book } from "@/types";
import { useNavigate } from "react-router-dom";

interface BookCardProps {
    book: Book;
    authorsLabel?: string;
    showReserveButton?: boolean;
    onReserve?: (bookId: number) => void;
}

const BookCard: React.FC<BookCardProps> = ({
    book,
    authorsLabel,
    showReserveButton = false,
    onReserve,
}) => {
    const navigate = useNavigate();

    const handleCardClick = () => {
        navigate(`/books/${book.id}`);
    };

    return (
        <Card
            hoverable
            style={{ height: "100%" }}
            onClick={handleCardClick}
            cover={
                <div style={{ height: 280, overflow: "hidden", backgroundColor: "#f0f0f0" }}>
                    <img
                        alt={book.title}
                        src={book.cover_url || "/placeholder-book.png"}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        onError={(e) => {
                            (e.target as HTMLImageElement).src = "/placeholder-book.png";
                        }}
                    />
                </div>
            }
        >
            <Card.Meta
                title={<div style={{ height: 48, overflow: "hidden" }}>{book.title}</div>}
                description={
                    <div>
                        <div style={{ marginBottom: 8 }}>
                            {authorsLabel ??
                                (book.authors.map((author) => author.full_name).join(", ") ||
                                    "Unknown author")}
                        </div>
                        <div style={{ marginBottom: 8 }}>
                            {book.genre_display && <Tag color="blue">{book.genre_display}</Tag>}
                            {book.publication_year && <Tag>{book.publication_year}</Tag>}
                        </div>
                        <div>
                            <Tag color={book.available_copies > 0 ? "green" : "red"}>
                                Available: {book.available_copies}/{book.total_copies}
                            </Tag>
                        </div>
                        {showReserveButton && book.available_copies > 0 && onReserve && (
                            <Button
                                type="primary"
                                style={{ marginTop: 8 }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onReserve(book.id);
                                }}
                            >
                                Reserve
                            </Button>
                        )}
                    </div>
                }
            />
        </Card>
    );
};

export default BookCard;
