import os
import sqlite3
import hashlib

try:
    from werkzeug.security import generate_password_hash as _wp_hash
    _HAS_WERKZEUG = True
except Exception:  # pragma: no cover
    _HAS_WERKZEUG = False

from config import DATABASE_PATH

def get_db():
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    os.makedirs(os.path.dirname(DATABASE_PATH), exist_ok=True)
    conn = get_db()
    cur = conn.cursor()
    cur.executescript("""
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
    """)
    # seed default admins (overridable via env vars)
    def hash_pw(p):
        if _HAS_WERKZEUG:
            return _wp_hash(p, method="pbkdf2:sha256")
        return hashlib.sha256(p.encode()).hexdigest()
    admin_user = os.environ.get("ADMIN_USERNAME", "admin")
    admin_pass = os.environ.get("ADMIN_PASSWORD", "admin123")
    owner_user = os.environ.get("OWNER_USERNAME", "owner")
    owner_pass = os.environ.get("OWNER_PASSWORD", "owner123")
    for username, password in [(admin_user, admin_pass), (owner_user, owner_pass)]:
        cur.execute("SELECT id FROM admins WHERE username = ?", (username,))
        if not cur.fetchone():
            cur.execute("INSERT INTO admins (username, password_hash) VALUES (?, ?)",
                        (username, hash_pw(password)))
    conn.commit()
    conn.close()
    print("Database initialized at", DATABASE_PATH)

if __name__ == "__main__":
    init_db()