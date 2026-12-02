-- =====================================================================
-- StudentStay Lodge Finder - SQLite schema (SQL.js / WASM)
-- =====================================================================

CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    year TEXT NOT NULL DEFAULT '1st Year',
    roll_no TEXT DEFAULT 'N/A',
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id TEXT NOT NULL UNIQUE,
    student_id INTEGER,
    student_name TEXT NOT NULL,
    roll_no TEXT DEFAULT 'N/A',
    phone TEXT NOT NULL,
    lodge_name TEXT NOT NULL,
    room_type TEXT DEFAULT 'Any',
    visit_date TEXT NOT NULL,
    message TEXT,
    status TEXT DEFAULT 'Pending',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);