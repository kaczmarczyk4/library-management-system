import React, { useEffect, useState } from "react";
import {
    Table,
    Button,
    Modal,
    Form,
    Input,
    InputNumber,
    Select,
    Space,
    Popconfirm,
    message,
    Typography,
    Tag,
    Drawer,
    Upload,
} from "antd";
import { SearchOutlined, PlusOutlined, BookOutlined, InboxOutlined } from "@ant-design/icons";
import type { UploadFile } from "antd/es/upload/interface";

import { booksApi } from "@/api/books";
import { Book, BookCopy } from "@/types";

const { Title } = Typography;
const { Option } = Select;

const genres = [
    { value: "", label: "All genres" },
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

const PAGE_SIZE: number = 20;

const MAX_COVER_SIZE = 5 * 1024 * 1024;

const getAuthorsLabel = (book: Book) => {
    const apiAuthors = (book?.authors ?? []).map((a: any) => a.full_name).filter(Boolean);

    if (apiAuthors.length > 0) return apiAuthors.join(", ");

    const manual = (book?.authors_text ?? "").trim();
    return manual || "Unknown";
};

const BooksManagementPage: React.FC = () => {
    const [books, setBooks] = useState<Book[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState("");
    const [genreFilter, setGenreFilter] = useState<string>("");

    const [isbnModalVisible, setIsbnModalVisible] = useState(false);
    const [manualModalVisible, setManualModalVisible] = useState(false);
    const [editingBook, setEditingBook] = useState<Book | null>(null);

    const [isbnForm] = Form.useForm();
    const [manualForm] = Form.useForm();

    const [copiesDrawerVisible, setCopiesDrawerVisible] = useState(false);
    const [copiesLoading, setCopiesLoading] = useState(false);
    const [copies, setCopies] = useState<BookCopy[]>([]);
    const [copiesBook, setCopiesBook] = useState<Book | null>(null);

    useEffect(() => {
        fetchBooks();
    }, [page, search, genreFilter]);

    const fetchBooks = async () => {
        try {
            setLoading(true);

            const params: any = { page };
            if (search) params.search = search;
            if (genreFilter) params.genre = genreFilter;

            const data = await booksApi.getBooks(params);

            setBooks(data.results);
            setTotal(data.count);
        } catch (err: any) {
            if (err?.response?.status === 404 && page > 1) {
                setPage((p) => p - 1);
                return;
            }

            console.error(err);
            message.error("Failed to load books");
        } finally {
            setLoading(false);
        }
    };

    const openIsbnModal = () => {
        isbnForm.resetFields();
        setIsbnModalVisible(true);
    };

    const handleAddByIsbnSubmit = async () => {
        try {
            const values = await isbnForm.validateFields();
            const { isbn, copies_count, genre } = values;

            await booksApi.addBookByIsbn(isbn, copies_count || 1, genre);
            message.success("Book added via Open Library");
            setIsbnModalVisible(false);
            fetchBooks();
        } catch (err: any) {
            if (err?.errorFields) {
                return;
            }
            const errorMsg =
                err.response?.data?.error ||
                err.response?.data?.detail ||
                "Failed to add book by ISBN";
            message.error(errorMsg);
        }
    };

    const openManualCreateModal = () => {
        setEditingBook(null);
        manualForm.resetFields();
        setManualModalVisible(true);
    };

    const openManualEditModal = (book: Book) => {
        setEditingBook(book);
        manualForm.resetFields();
        manualForm.setFieldsValue({
            title: book.title,
            isbn_10: book.isbn_10 || "",
            isbn_13: book.isbn_13 || "",
            publication_year: book.publication_year,
            genre: book.genre || "",
            authors_text: (book as any).authors_text || "",
        });
        setManualModalVisible(true);
    };

    const normFile = (e: any) => {
        if (Array.isArray(e)) return e;
        return e?.fileList;
    };

    const validateCoverBeforeUpload = (file: File) => {
        const okType = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
        if (!okType) {
            message.error("Allowed image types: JPG, PNG, WEBP.");
            return Upload.LIST_IGNORE;
        }

        const okSize = file.size <= MAX_COVER_SIZE;
        if (!okSize) {
            message.error("Cover image must be at most 5 MB.");
            return Upload.LIST_IGNORE;
        }

        return false;
    };

    const hasOpenLibraryAuthors = Boolean(
        editingBook?.authors?.some((a: any) => Boolean(a.open_library_author_id))
    );

    const handleManualSubmit = async () => {
        try {
            const values = await manualForm.validateFields();

            const fd = new FormData();
            fd.append("title", values.title);

            if (values.isbn_10) fd.append("isbn_10", values.isbn_10);
            if (values.isbn_13) fd.append("isbn_13", values.isbn_13);
            const shouldSendAuthorsText = !(editingBook && hasOpenLibraryAuthors);
            if (shouldSendAuthorsText) {
                fd.append("authors_text", (values.authors_text ?? "").trim());
            }
            if (values.publication_year !== undefined && values.publication_year !== null) {
                fd.append("publication_year", String(values.publication_year));
            }
            if (values.genre) fd.append("genre", values.genre);

            if (!editingBook) {
                fd.append("copies_count", String(values.copies_count || 1));
            }

            const fileList = values.cover_image as UploadFile[] | undefined;
            const fileObj = fileList?.[0]?.originFileObj as File | undefined;
            if (fileObj) {
                fd.append("cover_image", fileObj);
            }

            if (editingBook) {
                await booksApi.updateBook(editingBook.id, fd);
                message.success("Book updated successfully");
            } else {
                await booksApi.createBook(fd);
                message.success("Book created successfully");
            }

            setManualModalVisible(false);
            fetchBooks();
        } catch (err: any) {
            if (err?.errorFields) return;

            const errorMsg =
                err.response?.data?.error || err.response?.data?.detail || "Failed to save book";
            message.error(errorMsg);
        }
    };

    const handleDeleteBook = async (book: Book) => {
        try {
            await booksApi.deleteBook(book.id);
            message.success("Book deleted");

            const nextTotal = Math.max(0, total - 1);
            const maxPage = Math.max(1, Math.ceil(nextTotal / PAGE_SIZE));

            if (page > maxPage) {
                setPage(maxPage);
            } else {
                fetchBooks();
            }
        } catch (err: any) {
            const errorMsg =
                err.response?.data?.error || err.response?.data?.detail || "Failed to delete book";
            message.error(errorMsg);
        }
    };

    const openCopiesDrawer = async (book: Book) => {
        setCopiesBook(book);
        setCopies([]);
        setCopiesDrawerVisible(true);
        await fetchCopies(book.id);
    };

    const fetchCopies = async (bookId: number) => {
        try {
            setCopiesLoading(true);
            const data = await booksApi.getBookCopies(bookId);
            setCopies(data as BookCopy[]);
        } catch (err) {
            message.error("Failed to load copies");
        } finally {
            setCopiesLoading(false);
        }
    };

    const handleAddCopy = async () => {
        if (!copiesBook) return;
        try {
            await booksApi.addBookCopy(copiesBook.id);
            message.success("Copy added");
            fetchCopies(copiesBook.id);
            fetchBooks();
        } catch (err) {
            message.error("Failed to add copy");
        }
    };

    const columns = [
        {
            title: "Catalog #",
            dataIndex: "catalog_number",
            key: "catalog_number",
        },
        {
            title: "Title",
            dataIndex: "title",
            key: "title",
            render: (text: string, record: Book) => (
                <Space
                    direction="vertical"
                    size={0}
                >
                    <span>{text}</span>
                    <span style={{ fontSize: 12, color: "#888" }}>{getAuthorsLabel(record)}</span>
                </Space>
            ),
        },
        {
            title: "ISBN-10",
            dataIndex: "isbn_10",
            key: "isbn_10",
        },
        {
            title: "ISBN-13",
            dataIndex: "isbn_13",
            key: "isbn_13",
        },
        {
            title: "Genre",
            dataIndex: "genre_display",
            key: "genre_display",
            render: (text: string | undefined) =>
                text ? <Tag color="blue">{text}</Tag> : <Tag>None</Tag>,
        },
        {
            title: "Year",
            dataIndex: "publication_year",
            key: "publication_year",
        },
        {
            title: "Copies",
            key: "copies",
            render: (_: any, record: Book) => (
                <Space>
                    <Tag color="green">Avail: {record.available_copies}</Tag>
                    <Tag>Total: {record.total_copies}</Tag>
                </Space>
            ),
        },
        {
            title: "Actions",
            key: "actions",
            render: (_: any, record: Book) => (
                <Space>
                    <Button
                        size="small"
                        onClick={() => openManualEditModal(record)}
                    >
                        Edit
                    </Button>
                    <Button
                        size="small"
                        icon={<BookOutlined />}
                        onClick={() => openCopiesDrawer(record)}
                    >
                        Copies
                    </Button>
                    <Popconfirm
                        title="Delete book"
                        description="Are you sure you want to delete this book?"
                        onConfirm={() => handleDeleteBook(record)}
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
            <Title level={2}>Manage Books</Title>

            <Space
                style={{ marginBottom: 16 }}
                wrap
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
                    style={{ width: 280 }}
                />
                <Select
                    value={genreFilter}
                    onChange={(value) => {
                        setGenreFilter(value);
                        setPage(1);
                    }}
                    style={{ width: 200 }}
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
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={openIsbnModal}
                >
                    Add by ISBN (Open Library)
                </Button>
                <Button onClick={openManualCreateModal}>Add manually</Button>
            </Space>

            <Table
                rowKey="id"
                columns={columns}
                dataSource={books}
                loading={loading}
                pagination={{
                    current: page,
                    total,
                    pageSize: PAGE_SIZE,
                    onChange: (p) => setPage(p),
                    showSizeChanger: false,
                }}
            />

            <Modal
                title="Add Book by ISBN (Open Library)"
                open={isbnModalVisible}
                onOk={handleAddByIsbnSubmit}
                onCancel={() => setIsbnModalVisible(false)}
                okText="Add"
            >
                <Form
                    form={isbnForm}
                    layout="vertical"
                >
                    <Form.Item
                        name="isbn"
                        label="ISBN-10 or ISBN-13"
                        rules={[{ required: true, message: "Please enter ISBN" }]}
                    >
                        <Input placeholder="e.g. 9788324147429" />
                    </Form.Item>

                    <Form.Item
                        name="genre"
                        label="Genre"
                        rules={[{ required: true, message: "Please select genre" }]}
                    >
                        <Select placeholder="Select genre">
                            {genres
                                .filter((g) => g.value)
                                .map((g) => (
                                    <Option
                                        key={g.value}
                                        value={g.value}
                                    >
                                        {g.label}
                                    </Option>
                                ))}
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="copies_count"
                        label="Number of copies"
                        initialValue={1}
                        tooltip="How many physical copies to create"
                    >
                        <InputNumber
                            min={1}
                            style={{ width: "100%" }}
                        />
                    </Form.Item>
                </Form>
            </Modal>

            <Modal
                title={editingBook ? "Edit Book" : "Add Book Manually"}
                open={manualModalVisible}
                onOk={handleManualSubmit}
                onCancel={() => setManualModalVisible(false)}
                okText={editingBook ? "Save" : "Create"}
            >
                <Form
                    form={manualForm}
                    layout="vertical"
                >
                    <Form.Item
                        name="title"
                        label="Title"
                        rules={[{ required: true, message: "Title is required" }]}
                    >
                        <Input />
                    </Form.Item>

                    <Form.Item
                        name="isbn_10"
                        label="ISBN-10"
                    >
                        <Input />
                    </Form.Item>

                    <Form.Item
                        name="isbn_13"
                        label="ISBN-13"
                    >
                        <Input />
                    </Form.Item>

                    {editingBook && hasOpenLibraryAuthors ? (
                        <Form.Item label="Authors">
                            <Space wrap>
                                {editingBook.authors.map((a) => (
                                    <Tag key={a.id}>{a.full_name}</Tag>
                                ))}
                            </Space>
                            <div style={{ fontSize: 12, color: "#888", marginTop: 6 }}>
                                Authors from Open Library cannot be edited.
                            </div>
                        </Form.Item>
                    ) : (
                        <Form.Item
                            name="authors_text"
                            label="Author"
                        >
                            <Input />
                        </Form.Item>
                    )}

                    <Form.Item
                        name="publication_year"
                        label="Publication year"
                    >
                        <InputNumber
                            min={0}
                            max={9999}
                            style={{ width: "100%" }}
                        />
                    </Form.Item>

                    <Form.Item
                        name="genre"
                        label="Genre"
                        rules={
                            !editingBook ? [{ required: true, message: "Please select genre" }] : []
                        }
                    >
                        <Select
                            placeholder="Select genre"
                            allowClear
                        >
                            {genres
                                .filter((g) => g.value)
                                .map((g) => (
                                    <Option
                                        key={g.value}
                                        value={g.value}
                                    >
                                        {g.label}
                                    </Option>
                                ))}
                        </Select>
                    </Form.Item>

                    {editingBook?.cover_url && (
                        <div style={{ marginBottom: 12 }}>
                            <div style={{ fontSize: 12, color: "#888", marginBottom: 6 }}>
                                Current cover:
                            </div>
                            <img
                                src={editingBook.cover_url}
                                alt="cover"
                                style={{
                                    width: 120,
                                    height: "auto",
                                    borderRadius: 6,
                                    border: "1px solid #eee",
                                }}
                            />
                        </div>
                    )}

                    <Form.Item
                        name="cover_image"
                        label={
                            editingBook
                                ? "Replace cover image (optional)"
                                : "Cover image (optional)"
                        }
                        valuePropName="fileList"
                        getValueFromEvent={normFile}
                        extra="JPG/PNG/WEBP, max 5 MB"
                    >
                        <Upload.Dragger
                            multiple={false}
                            maxCount={1}
                            beforeUpload={validateCoverBeforeUpload}
                            accept="image/jpeg,image/png,image/webp"
                        >
                            <p className="ant-upload-drag-icon">
                                <InboxOutlined />
                            </p>
                            <p className="ant-upload-text">Click or drag file to upload</p>
                            <p className="ant-upload-hint">
                                The file will be uploaded when you click Create/Save.
                            </p>
                        </Upload.Dragger>
                    </Form.Item>

                    {!editingBook && (
                        <Form.Item
                            name="copies_count"
                            label="Number of copies"
                            initialValue={1}
                        >
                            <InputNumber
                                min={1}
                                style={{ width: "100%" }}
                            />
                        </Form.Item>
                    )}
                </Form>
            </Modal>

            <Drawer
                title={copiesBook ? `Copies of "${copiesBook.title}"` : "Book copies"}
                width={480}
                open={copiesDrawerVisible}
                onClose={() => setCopiesDrawerVisible(false)}
                extra={
                    <Button
                        type="primary"
                        onClick={handleAddCopy}
                    >
                        Add copy
                    </Button>
                }
            >
                <Table<BookCopy>
                    rowKey="id"
                    loading={copiesLoading}
                    dataSource={copies}
                    pagination={false}
                    columns={[
                        {
                            title: "Inventory #",
                            dataIndex: "inventory_number",
                            key: "inventory_number",
                        },
                        {
                            title: "Status",
                            dataIndex: "status_display",
                            key: "status_display",
                            render: (text: string, record: BookCopy) => {
                                let color = "default";
                                if (record.status === "AVAILABLE") color = "green";
                                if (record.status === "BORROWED") color = "blue";
                                if (record.status === "RESERVED") color = "orange";
                                if (record.status === "DAMAGED") color = "red";
                                if (record.status === "LOST") color = "red";
                                return <Tag color={color}>{text}</Tag>;
                            },
                        },
                    ]}
                />
            </Drawer>
        </div>
    );
};

export default BooksManagementPage;
