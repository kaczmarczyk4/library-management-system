export interface User {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    role: "MANAGER" | "LIBRARIAN" | "READER";
    role_display: string;
    is_active: boolean;
    created_at: string;
    active_loans_count?: number;
    active_reservations_count?: number;
    active_block?: {
        reason: string;
        blocked_until: string;
    } | null;
    unpaid_fines_total?: number;
}

export interface Author {
    id: number;
    full_name: string;
    open_library_author_id?: string;
    books_count?: number;
}

export interface Book {
    id: number;
    catalog_number: string;
    title: string;
    authors: Author[];
    authors_text?: string;
    isbn_10?: string;
    isbn_13?: string;
    publication_year?: number;
    genre?: string;
    genre_display?: string;
    cover_image?: string;
    cover_url?: string;
    available_copies: number;
    total_copies: number;
    created_by?: number;
    created_by_username?: string;
    created_at?: string;
}

export interface BookCopy {
    id: number;
    inventory_number: string;
    book: Book;
    status: "AVAILABLE" | "RESERVED" | "BORROWED" | "DAMAGED" | "LOST";
    status_display: string;
    created_at: string;
}

export interface Reservation {
    id: number;
    user: number;
    user_username: string;
    book: number;
    book_title: string;
    book_catalog_number: string;
    status: "ACTIVE" | "COMPLETED" | "CANCELLED" | "EXPIRED";
    status_display: string;
    reserved_at: string;
    expires_at: string;
    is_expired?: boolean;
}

export interface Loan {
    id: number;
    user: number;
    user_username: string;
    book_copy: number;
    book_title: string;
    book_catalog_number: string;
    inventory_number: string;
    borrowed_at: string;
    due_date: string;
    returned_at?: string;
    status: "ACTIVE" | "RETURNED" | "OVERDUE";
    status_display: string;
    days_overdue: number;
    librarian?: number;
    librarian_username?: string;
}

export interface Fine {
    id: number;
    loan: number;
    user_username: string;
    book_title: string;
    amount: string;
    days_overdue: number;
    is_paid: boolean;
    paid_at?: string;
    paid_to_librarian?: number;
    paid_to_librarian_username?: string;
    created_at: string;
}

export interface SystemSettings {
    id: number;
    max_loan_days: number;
    reservation_expiry_days: number;
    max_loans_per_user: number;
    block_days_after_overdue: number;
    fine_per_day: string;
    updated_at: string;
    updated_by?: number;
    updated_by_username?: string;
}

export interface DashboardData {
    role: string;
    [key: string]: any;
}

export interface Statistics {
    books: {
        total_books: number;
        total_copies: number;
        available_copies: number;
        borrowed_copies: number;
    };
    users: {
        total_users: number;
        active_users_with_loans: number;
    };
    loans: {
        active_loans: number;
        overdue_loans: number;
    };
    reservations: {
        active_reservations: number;
    };
    fines: {
        total_fines: number;
        unpaid_fines: number;
    };
    popular_books: Array<{
        book: Book;
        loan_count: number;
    }>;
}
