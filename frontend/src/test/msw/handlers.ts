import { http, HttpResponse } from "msw";
import type {
    Book,
    User,
    Statistics,
    DashboardData,
    Loan,
    Reservation,
    Fine,
    SystemSettings,
} from "@/types";

const API_BASE = "/api";

export const mockBooks: Book[] = [
    {
        id: 1,
        catalog_number: "00000001",
        title: "Test Book",
        authors: [{ id: 1, full_name: "John Doe" }],
        authors_text: "John Doe",
        isbn_10: "1234567890",
        isbn_13: "1234567890123",
        publication_year: 2020,
        genre: "FANTASY",
        genre_display: "Fantasy",
        cover_url: "/placeholder-book.png",
        available_copies: 2,
        total_copies: 3,
    },
    {
        id: 2,
        catalog_number: "00000002",
        title: "Another Book",
        authors: [{ id: 2, full_name: "Jane Doe" }],
        authors_text: "Jane Doe",
        isbn_10: "0987654321",
        isbn_13: "0987654321098",
        publication_year: 2021,
        genre: "CLASSIC",
        genre_display: "Classic",
        cover_url: "/placeholder-book.png",
        available_copies: 1,
        total_copies: 1,
    },
];

export const mockReaderUser: User = {
    id: 1,
    username: "reader1",
    first_name: "Jan",
    last_name: "Kowalski",
    role: "READER",
    role_display: "Reader",
    is_active: true,
    created_at: new Date().toISOString(),
    active_loans_count: 1,
    active_reservations_count: 1,
    active_block: null,
    unpaid_fines_total: 5,
};

export const mockLibrarianUser: User = {
    id: 2,
    username: "librarian1",
    first_name: "Anna",
    last_name: "Nowak",
    role: "LIBRARIAN",
    role_display: "Librarian",
    is_active: true,
    created_at: new Date().toISOString(),
};

export const mockManagerUser: User = {
    id: 3,
    username: "manager1",
    first_name: "Marek",
    last_name: "Zarządca",
    role: "MANAGER",
    role_display: "Manager",
    is_active: true,
    created_at: new Date().toISOString(),
};

export const mockReaders: User[] = [
    mockReaderUser,
    {
        id: 4,
        username: "reader2",
        first_name: "Ewa",
        last_name: "Czytelniczka",
        role: "READER",
        role_display: "Reader",
        is_active: true,
        created_at: new Date().toISOString(),
    },
];

export const mockLibrarians: User[] = [
    mockLibrarianUser,
    {
        id: 5,
        username: "librarian2",
        first_name: "Piotr",
        last_name: "Bibliotekarz",
        role: "LIBRARIAN",
        role_display: "Librarian",
        is_active: true,
        created_at: new Date().toISOString(),
    },
];

export const mockLoans: Loan[] = [
    {
        id: 1,
        user: mockReaderUser.id,
        user_username: mockReaderUser.username,
        book_copy: 1,
        book_title: mockBooks[0].title,
        book_catalog_number: mockBooks[0].catalog_number,
        inventory_number: "INV-0001",
        borrowed_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        due_date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        returned_at: undefined,
        status: "ACTIVE",
        status_display: "Active",
        days_overdue: 0,
        librarian: mockLibrarianUser.id,
        librarian_username: mockLibrarianUser.username,
    },
    {
        id: 2,
        user: mockReaderUser.id,
        user_username: mockReaderUser.username,
        book_copy: 2,
        book_title: mockBooks[1].title,
        book_catalog_number: mockBooks[1].catalog_number,
        inventory_number: "INV-0002",
        borrowed_at: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
        due_date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        returned_at: undefined,
        status: "OVERDUE",
        status_display: "Overdue",
        days_overdue: 10,
        librarian: mockLibrarianUser.id,
        librarian_username: mockLibrarianUser.username,
    },
    {
        id: 3,
        user: mockReaderUser.id,
        user_username: mockReaderUser.username,
        book_copy: 1,
        book_title: mockBooks[0].title,
        book_catalog_number: mockBooks[0].catalog_number,
        inventory_number: "INV-0001",
        borrowed_at: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
        due_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        returned_at: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
        status: "RETURNED",
        status_display: "Returned",
        days_overdue: 5,
        librarian: mockLibrarianUser.id,
        librarian_username: mockLibrarianUser.username,
    },
];

export const mockReservations: Reservation[] = [
    {
        id: 1,
        user: mockReaderUser.id,
        user_username: mockReaderUser.username,
        book: mockBooks[0].id,
        book_title: mockBooks[0].title,
        book_catalog_number: mockBooks[0].catalog_number,
        status: "ACTIVE",
        status_display: "Active",
        reserved_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        expires_at: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        is_expired: false,
    },
    {
        id: 2,
        user: mockReaderUser.id,
        user_username: mockReaderUser.username,
        book: mockBooks[1].id,
        book_title: mockBooks[1].title,
        book_catalog_number: mockBooks[1].catalog_number,
        status: "COMPLETED",
        status_display: "Completed",
        reserved_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        expires_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        is_expired: true,
    },
];

export const mockFines: Fine[] = [
    {
        id: 1,
        loan: mockLoans[1].id,
        user_username: mockReaderUser.username,
        book_title: mockLoans[1].book_title,
        amount: "5.00",
        days_overdue: 5,
        is_paid: false,
        created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        paid_at: undefined,
        paid_to_librarian: undefined,
        paid_to_librarian_username: undefined,
    },
    {
        id: 2,
        loan: mockLoans[2].id,
        user_username: mockReaderUser.username,
        book_title: mockLoans[2].book_title,
        amount: "10.00",
        days_overdue: 10,
        is_paid: true,
        created_at: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
        paid_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        paid_to_librarian: mockLibrarianUser.id,
        paid_to_librarian_username: mockLibrarianUser.username,
    },
];

interface UserBlock {
    id: number;
    user: number;
    reason: string;
    reason_display?: string;
    blocked_until: string;
    created_at?: string;
}

export const mockUserBlocks: UserBlock[] = [
    {
        id: 1,
        user: mockReaderUser.id,
        reason: "OVERDUE_LOAN",
        reason_display: "Overdue loan",
        blocked_until: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date().toISOString(),
    },
];

export const mockSystemSettings: SystemSettings = {
    id: 1,
    max_loan_days: 14,
    reservation_expiry_days: 3,
    max_loans_per_user: 5,
    block_days_after_overdue: 7,
    fine_per_day: "1.50",
    updated_at: new Date().toISOString(),
    updated_by: mockManagerUser.id,
    updated_by_username: mockManagerUser.username,
};

interface SystemLog {
    id: number;
    action: string;
    action_display?: string;
    performed_by?: number | null;
    performed_by_username?: string | null;
    target_user?: number | null;
    target_user_username?: string | null;
    timestamp: string;
    details?: string | null;
}

export const mockSystemLogs: SystemLog[] = [
    {
        id: 1,
        action: "BOOK_ADDED",
        action_display: "Book added",
        performed_by: mockLibrarianUser.id,
        performed_by_username: mockLibrarianUser.username,
        target_user: null,
        target_user_username: null,
        timestamp: new Date().toISOString(),
        details: `Book "${mockBooks[0].title}" added`,
    },
    {
        id: 2,
        action: "USER_REGISTERED",
        action_display: "User registered",
        performed_by: null,
        performed_by_username: null,
        target_user: mockReaderUser.id,
        target_user_username: mockReaderUser.username,
        timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        details: `Reader ${mockReaderUser.username} created`,
    },
];

export const mockDashboardReader: DashboardData = {
    role: "reader",
    active_loans_count: 1,
    active_reservations_count: 1,
    unpaid_fines: 5,
    active_block: null,
};

export const mockStatistics: Statistics = {
    books: {
        total_books: mockBooks.length,
        total_copies: mockBooks.reduce((sum, b) => sum + b.total_copies, 0),
        available_copies: mockBooks.reduce((sum, b) => sum + b.available_copies, 0),
        borrowed_copies: mockBooks.reduce(
            (sum, b) => sum + (b.total_copies - b.available_copies),
            0
        ),
    },
    users: {
        total_users: mockReaders.length + mockLibrarians.length + 1,
        active_users_with_loans: 1,
    },
    loans: {
        active_loans: mockLoans.filter((l) => l.status === "ACTIVE").length,
        overdue_loans: mockLoans.filter((l) => l.status === "OVERDUE").length,
    },
    reservations: {
        active_reservations: mockReservations.filter((r) => r.status === "ACTIVE").length,
    },
    fines: {
        total_fines: mockFines.reduce((sum, f) => sum + parseFloat(f.amount), 0),
        unpaid_fines: mockFines
            .filter((f) => !f.is_paid)
            .reduce((sum, f) => sum + parseFloat(f.amount), 0),
    },
    popular_books: [
        {
            book: mockBooks[0],
            loan_count: 5,
        },
    ],
};

export const handlers = [
    http.get(`${API_BASE}/auth/csrf/`, () => {
        return HttpResponse.json({ csrftoken: "test-token" });
    }),

    http.get(`${API_BASE}/users/me/`, () => {
        return new HttpResponse(null, { status: 401 });
    }),

    http.post(`${API_BASE}/auth/login/`, async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as {
            username?: string;
            password?: string;
        };

        if (body.username === "reader1" && body.password === "password") {
            return HttpResponse.json({
                message: "ok",
                user: mockReaderUser,
            });
        }

        return HttpResponse.json(
            { error: "Invalid credentials" },
            {
                status: 401,
            }
        );
    }),

    http.post(`${API_BASE}/auth/logout/`, () => {
        return HttpResponse.json({ message: "Logged out" });
    }),

    http.get(`${API_BASE}/books/`, ({ request }) => {
        const url = new URL(request.url);
        const search = url.searchParams.get("search")?.toLowerCase() ?? "";
        const page = Number(url.searchParams.get("page") ?? "1");
        const pageSize = 20;

        const filtered = search
            ? mockBooks.filter((b) => b.title.toLowerCase().includes(search))
            : mockBooks;

        const start = (page - 1) * pageSize;
        const end = start + pageSize;

        return HttpResponse.json({
            results: filtered.slice(start, end),
            count: filtered.length,
        });
    }),

    http.get(`${API_BASE}/books/:id/`, ({ params }) => {
        const id = Number(params.id);
        const book = mockBooks.find((b) => b.id === id);

        if (!book) {
            return HttpResponse.json(
                { detail: "Not found" },
                {
                    status: 404,
                }
            );
        }

        return HttpResponse.json(book);
    }),

    http.get(`${API_BASE}/books/:id/copies/`, ({ params }) => {
        const bookId = Number(params.id);
        const book = mockBooks.find((b) => b.id === bookId);

        if (!book) {
            return HttpResponse.json([], { status: 200 });
        }

        return HttpResponse.json([
            {
                id: 1,
                inventory_number: "INV-0001",
                book,
                status: "AVAILABLE",
                status_display: "Available",
                created_at: new Date().toISOString(),
            },
            {
                id: 2,
                inventory_number: "INV-0002",
                book,
                status: "BORROWED",
                status_display: "Borrowed",
                created_at: new Date().toISOString(),
            },
            {
                id: 3,
                inventory_number: "INV-0003",
                book,
                status: "RESERVED",
                status_display: "Reserved",
                created_at: new Date().toISOString(),
            },
        ]);
    }),

    http.post(`${API_BASE}/books/:id/copies/`, () => {
        return HttpResponse.json(
            {
                id: 999,
                inventory_number: "INV-0999",
                status: "AVAILABLE",
                status_display: "Available",
                created_at: new Date().toISOString(),
            },
            { status: 201 }
        );
    }),

    http.post(`${API_BASE}/books/add_by_isbn/`, async ({ request }) => {
        await request.json().catch(() => ({}));
        return HttpResponse.json(
            {
                success: true,
            },
            { status: 201 }
        );
    }),

    http.post(`${API_BASE}/books/`, async () => {
        return HttpResponse.json({ id: 1000 }, { status: 201 });
    }),

    http.patch(`${API_BASE}/books/:id/`, async () => {
        return HttpResponse.json({ success: true }, { status: 200 });
    }),

    http.delete(`${API_BASE}/books/:id/`, () => {
        return new HttpResponse(null, { status: 204 });
    }),

    http.get(`${API_BASE}/popular-books/`, () => {
        return HttpResponse.json(
            mockStatistics.popular_books.map((pb) => ({
                book: pb.book,
                loan_count: pb.loan_count,
            }))
        );
    }),

    http.get(`${API_BASE}/users/`, ({ request }) => {
        const url = new URL(request.url);
        const role = url.searchParams.get("role");

        let data: User[] = [];
        if (role === "READER") data = mockReaders;
        else if (role === "LIBRARIAN") data = mockLibrarians;
        else data = [mockReaderUser, mockLibrarianUser, mockManagerUser];

        return HttpResponse.json({
            results: data,
            count: data.length,
        });
    }),

    http.get(`${API_BASE}/users/:id/`, ({ params }) => {
        const id = Number(params.id);
        const all = [
            mockReaderUser,
            mockLibrarianUser,
            mockManagerUser,
            ...mockReaders,
            ...mockLibrarians,
        ];
        const user = all.find((u) => u.id === id);

        if (!user) {
            return HttpResponse.json(
                { detail: "Not found" },
                {
                    status: 404,
                }
            );
        }

        return HttpResponse.json(user);
    }),

    http.post(`${API_BASE}/users/`, async () => {
        return HttpResponse.json({ id: 999 }, { status: 201 });
    }),

    http.patch(`${API_BASE}/users/:id/`, async () => {
        return HttpResponse.json({ success: true }, { status: 200 });
    }),

    http.delete(`${API_BASE}/users/:id/`, () => {
        return new HttpResponse(null, { status: 204 });
    }),

    http.get(`${API_BASE}/users/:id/loans/`, () => {
        return HttpResponse.json(mockLoans);
    }),

    http.get(`${API_BASE}/users/:id/reservations/`, () => {
        return HttpResponse.json(mockReservations);
    }),

    http.get(`${API_BASE}/users/:id/fines/`, ({ request }) => {
        const url = new URL(request.url);
        const unpaid = url.searchParams.get("unpaid") === "true";
        const data = unpaid ? mockFines.filter((f) => !f.is_paid) : mockFines;
        return HttpResponse.json(data);
    }),

    http.get(`${API_BASE}/users/:id/blocks/`, () => {
        return HttpResponse.json(mockUserBlocks);
    }),

    http.get(`${API_BASE}/users/:id/statistics/`, () => {
        return HttpResponse.json({
            total_loans: mockLoans.length,
            active_loans: mockLoans.filter((l) => l.status === "ACTIVE").length,
            overdue_loans: mockLoans.filter((l) => l.status === "OVERDUE").length,
            total_fines: mockFines.reduce((sum, f) => sum + parseFloat(f.amount), 0),
            unpaid_fines: mockFines
                .filter((f) => !f.is_paid)
                .reduce((sum, f) => sum + parseFloat(f.amount), 0),
        });
    }),

    http.get(`${API_BASE}/loans/`, ({ request }) => {
        const url = new URL(request.url);
        const status = url.searchParams.get("status");
        const page = Number(url.searchParams.get("page") ?? "1");
        const pageSize = 20;

        let data = mockLoans;
        if (status) {
            data = data.filter((l) => l.status === status);
        }

        const start = (page - 1) * pageSize;
        const end = start + pageSize;

        return HttpResponse.json({
            results: data.slice(start, end),
            count: data.length,
        });
    }),

    http.get(`${API_BASE}/loans/my/`, () => {
        return HttpResponse.json(mockLoans);
    }),

    http.get(`${API_BASE}/loans/my_loans/`, ({ request }) => {
        const url = new URL(request.url);
        const status = url.searchParams.get("status");

        let data = mockLoans;

        if (status && status !== "all") {
            data = data.filter((loan) => loan.status === status);
        }

        return HttpResponse.json(data);
    }),

    http.post(`${API_BASE}/loans/`, async ({ request }) => {
        await request.json().catch(() => ({}));
        return HttpResponse.json(
            {
                ...mockLoans[0],
                id: 999,
                id_user: mockReaderUser.id,
            },
            { status: 201 }
        );
    }),

    http.post(`${API_BASE}/loans/:id/return/`, () => {
        return HttpResponse.json({ success: true }, { status: 200 });
    }),

    http.get(`${API_BASE}/reservations/`, ({ request }) => {
        const url = new URL(request.url);
        const status = url.searchParams.get("status");
        const page = Number(url.searchParams.get("page") ?? "1");
        const pageSize = 20;

        let data = mockReservations;
        if (status) {
            data = data.filter((r) => r.status === status);
        }

        const start = (page - 1) * pageSize;
        const end = start + pageSize;

        return HttpResponse.json({
            results: data.slice(start, end),
            count: data.length,
        });
    }),

    http.get(`${API_BASE}/reservations/my/`, () => {
        return HttpResponse.json(mockReservations);
    }),

    http.get(`${API_BASE}/reservations/my_reservations/`, () => {
        return HttpResponse.json(mockReservations);
    }),

    http.post(`${API_BASE}/reservations/:id/cancel/`, () => {
        return HttpResponse.json({ success: true }, { status: 200 });
    }),

    http.get(`${API_BASE}/fines/`, ({ request }) => {
        const url = new URL(request.url);
        const unpaid = url.searchParams.get("unpaid") === "true";
        const data = unpaid ? mockFines.filter((f) => !f.is_paid) : mockFines;

        return HttpResponse.json({
            results: data,
            count: data.length,
        });
    }),

    http.post(`${API_BASE}/fines/:id/pay/`, () => {
        return HttpResponse.json({ success: true }, { status: 200 });
    }),

    http.get(`${API_BASE}/system-settings/`, () => {
        return HttpResponse.json(mockSystemSettings);
    }),

    http.patch(`${API_BASE}/system-settings/`, async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as Partial<SystemSettings>;
        const updated: SystemSettings = {
            ...mockSystemSettings,
            ...body,
            updated_at: new Date().toISOString(),
        };
        return HttpResponse.json(updated);
    }),

    http.get(`${API_BASE}/system-logs/`, ({ request }) => {
        const url = new URL(request.url);
        const page = Number(url.searchParams.get("page") ?? "1");
        const pageSize = 20;
        const action = url.searchParams.get("action");

        let data = mockSystemLogs;
        if (action) {
            data = data.filter((log) => log.action === action);
        }

        const start = (page - 1) * pageSize;
        const end = start + pageSize;

        return HttpResponse.json({
            results: data.slice(start, end),
            count: data.length,
        });
    }),

    http.get(`${API_BASE}/reports/`, () => {
        return HttpResponse.json({
            available_reports: [
                { type: "loans_last_month", description: "Loans in the last month" },
                { type: "overdue_loans", description: "Overdue loans report" },
            ],
        });
    }),

    http.get(`${API_BASE}/dashboard/`, () => {
        return HttpResponse.json(mockDashboardReader);
    }),

    http.get(`${API_BASE}/statistics/`, () => {
        return HttpResponse.json(mockStatistics);
    }),
];
