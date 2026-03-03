import React, { useEffect, useState } from "react";
import { Row, Col, Input, Select, Typography, Spin, Alert, Pagination } from "antd";
import { booksApi } from "@/api/books";
import BookCard from "@/components/BookCard";
import { Book } from "@/types";
import { SearchOutlined } from "@ant-design/icons";

const { Title } = Typography;
const { Option } = Select;

const PAGE_SIZE: number = 20;

const getAuthorsLabel = (book: Book) => {
    const apiAuthors = (book?.authors ?? []).map((a: any) => a.full_name).filter(Boolean);

    if (apiAuthors.length > 0) return apiAuthors.join(", ");

    const manual = (book?.authors_text ?? "").trim();
    return manual || "Unknown";
};

const BooksPage: React.FC = () => {
    const [books, setBooks] = useState<Book[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState("");
    const [genre, setGenre] = useState("");
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        fetchBooks();
    }, [search, genre, page]);

    const fetchBooks = async () => {
        try {
            setLoading(true);

            const params: any = { page };
            if (search) params.search = search;
            if (genre) params.genre = genre;

            const data = await booksApi.getBooks(params);

            setBooks(data.results);
            setTotal(data.count);
            setError(null);
        } catch (err: any) {
            if (err?.response?.status === 404 && page > 1) {
                setPage((p) => p - 1);
                return;
            }

            setError("Failed to load books");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const genres = [
        { value: "", label: "All Genres" },
        { value: "FANTASY", label: "Fantasy" },
        { value: "SCIENCE_FICTION", label: "Science Fiction" },
        { value: "HORROR", label: "Horror" },
        { value: "MYSTERY", label: "Mystery" },
        { value: "THRILLER", label: "Thriller" },
        { value: "ROMANCE", label: "Romance" },
        { value: "NONFICTION", label: "Non-fiction" },
        { value: "KIDS", label: "Kids" },
        { value: "YOUNG_ADULT", label: "Young Adult" },
        { value: "CLASSIC", label: "Classic" },
    ];

    return (
        <div>
            <Title level={2}>Books Catalog</Title>

            <Row
                gutter={16}
                style={{ marginBottom: 24 }}
            >
                <Col
                    xs={24}
                    sm={16}
                >
                    <Input
                        placeholder="Search by title, author, ISBN..."
                        prefix={<SearchOutlined />}
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        allowClear
                    />
                </Col>
                <Col
                    xs={24}
                    sm={8}
                >
                    <Select
                        style={{ width: "100%" }}
                        placeholder="Select genre"
                        value={genre}
                        onChange={(value) => {
                            setGenre(value);
                            setPage(1);
                        }}
                    >
                        {genres.map((g) => (
                            <Option
                                key={g.value}
                                value={g.value}
                            >
                                {g.label}
                            </Option>
                        ))}
                    </Select>
                </Col>
            </Row>

            {loading ? (
                <div style={{ textAlign: "center", padding: "50px" }}>
                    <Spin size="large" />
                </div>
            ) : error ? (
                <Alert
                    message="Error"
                    description={error}
                    type="error"
                    showIcon
                />
            ) : (
                <>
                    <Row gutter={[16, 16]}>
                        {books.map((book) => (
                            <Col
                                xs={24}
                                sm={12}
                                md={8}
                                lg={6}
                                key={book.id}
                            >
                                <BookCard
                                    book={book}
                                    authorsLabel={getAuthorsLabel(book)}
                                />
                            </Col>
                        ))}
                    </Row>
                    {books.length === 0 && (
                        <Alert
                            message="No books found"
                            type="info"
                            showIcon
                            style={{ marginTop: 16 }}
                        />
                    )}
                    {total > PAGE_SIZE && (
                        <div style={{ marginTop: 24, textAlign: "center" }}>
                            <Pagination
                                current={page}
                                total={total}
                                pageSize={PAGE_SIZE}
                                onChange={(page) => setPage(page)}
                                showSizeChanger={false}
                            />
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default BooksPage;
