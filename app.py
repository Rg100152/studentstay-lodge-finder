import os
import sqlite3
import hashlib
from flask import Flask, request, jsonify, session, send_from_directory

try:
    from werkzeug.security import generate_password_hash as _wp_hash, check_password_hash as _wp_check
    _HAS_WERKZEUG = True
except Exception:  # pragma: no cover
    _HAS_WERKZEUG = False

from config import DATABASE_PATH, SECRET_KEY

app = Flask(__name__, static_folder=".", static_url_path="")
app.secret_key = SECRET_KEY

def get_db():
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def hash_password(password):
    if _HAS_WERKZEUG:
        return _wp_hash(password, method="pbkdf2:sha256")
    return hashlib.sha256(password.encode()).hexdigest()

def check_password(stored, password):
    """Verify a password against a stored hash (supports werkzeug and legacy sha256)."""
    if stored is None:
        return False
    stored = str(stored)
    if _HAS_WERKZEUG and stored.startswith("pbkdf2:"):
        try:
            return _wp_check(stored, password)
        except Exception:
            return False
    # Legacy SHA-256 (and unsalted) fallback
    return hashlib.sha256(password.encode()).hexdigest() == stored

def rows_to_list(rows):
    return [dict(row) for row in rows]

# Serve frontend files
@app.route("/")
def index():
    return send_from_directory(".", "index.html")

@app.route("/<path:path>")
def static_files(path):
    if os.path.exists(path):
        return send_from_directory(".", path)
    return "Not found", 404

@app.route("/api/health")
def health():
    return jsonify(success=True, mode="flask")

@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    name = str(data.get("name") or data.get("full_name") or "").strip()
    year = str(data.get("year") or "1st Year").strip()
    roll_no = str(data.get("roll_no") or data.get("roll_number") or "").strip()
    email = str(data.get("email") or "").strip().lower()
    password = str(data.get("password") or "").strip()

    if year == "1st Year":
        roll_no = "N/A"
    elif not roll_no:
        return jsonify(success=False, message="Roll Number is required for 2nd/3rd/4th year students."), 400

    if not name or not email or not password:
        return jsonify(success=False, message="Please fill all the details."), 400
    if "@" not in email:
        return jsonify(success=False, message="Please enter a valid email address."), 400
    if len(password) < 6:
        return jsonify(success=False, message="Password must be at least 6 characters long."), 400

    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id FROM students WHERE email = ?", (email,))
    if cur.fetchone():
        conn.close()
        return jsonify(success=False, message="This email is already registered. Please login."), 409

    cur.execute("INSERT INTO students (full_name, year, roll_no, email, password) VALUES (?,?,?,?,?)",
                (name, year, roll_no, email, hash_password(password)))
    conn.commit()
    cur.execute("SELECT id, full_name, year, roll_no, email FROM students WHERE email = ?", (email,))
    student = dict(cur.fetchone())
    conn.close()

    session["student_id"] = student["id"]
    return jsonify(success=True, message="Account created successfully.", student=student)

@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    login_id = str(data.get("email") or data.get("roll_no") or data.get("roll_number") or data.get("login") or "").strip()
    password = str(data.get("password") or "").strip()
    if not login_id or not password:
        return jsonify(success=False, message="Please enter your email/roll number and password."), 400

    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id, full_name, year, roll_no, email, password FROM students WHERE email = ? OR roll_no = ?",
                (login_id.lower(), login_id))
    row = cur.fetchone()
    conn.close()
    if not row or not check_password(row["password"], password):
        return jsonify(success=False, message="Invalid email/roll number or password."), 401

    student = dict(row)
    session["student_id"] = student["id"]
    return jsonify(success=True, message="Login successful.", student={
        "id": student["id"], "full_name": student["full_name"], "year": student["year"],
        "roll_no": student["roll_no"], "email": student["email"]
    })

@app.route("/api/logout", methods=["POST"])
def logout():
    session.pop("student_id", None)
    session.pop("admin", None)
    return jsonify(success=True, message="Logged out successfully.")

@app.route("/api/me")
def me():
    sid = session.get("student_id")
    if not sid:
        return jsonify(success=True, student=None)
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id, full_name, year, roll_no FROM students WHERE id = ?", (sid,))
    row = cur.fetchone()
    conn.close()
    if not row:
        return jsonify(success=True, student=None)
    student = dict(row)
    return jsonify(success=True, student={
        "id": student["id"], "name": student["full_name"], "full_name": student["full_name"],
        "year": student["year"], "roll_no": student["roll_no"]
    })

@app.route("/api/my-bookings")
def my_bookings():
    sid = session.get("student_id")
    if not sid:
        return jsonify(success=False, message="Please login to see your bookings."), 401
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id, booking_id, lodge_name, room_type, visit_date, message, status, created_at FROM bookings WHERE student_id = ? ORDER BY id DESC", (sid,))
    rows = rows_to_list(cur.fetchall())
    conn.close()
    return jsonify(success=True, bookings=rows)

@app.route("/api/my-bookings/<int:bid>/cancel", methods=["POST"])
def cancel_booking(bid):
    sid = session.get("student_id")
    if not sid:
        return jsonify(success=False, message="Please login to cancel a booking."), 401
    conn = get_db()
    cur = conn.cursor()
    cur.execute("UPDATE bookings SET status = 'Cancelled' WHERE id = ? AND student_id = ? AND status = 'Pending'", (bid, sid))
    conn.commit()
    changes = cur.rowcount
    conn.close()
    if changes == 0:
        return jsonify(success=False, message="Booking not found, or it can no longer be cancelled."), 404
    return jsonify(success=True, message="Booking cancelled.")

@app.route("/api/bookings", methods=["POST"])
@app.route("/api/book", methods=["POST"])
def create_booking():
    data = request.get_json() or {}
    sid = session.get("student_id")
    student_name = str(data.get("student_name") or "").strip()
    roll_no = str(data.get("roll_no") or data.get("roll_number") or "").strip()
    phone = str(data.get("phone") or "").strip()
    lodge_name = str(data.get("lodge_name") or "").strip()
    room_type = str(data.get("room_type") or "Any").strip()
    visit_date = str(data.get("visit_date") or "").strip()
    message = str(data.get("message") or "").strip()

    if not roll_no:
        if sid:
            conn = get_db()
            cur = conn.cursor()
            cur.execute("SELECT roll_no FROM students WHERE id = ?", (sid,))
            r = cur.fetchone()
            conn.close()
            roll_no = r["roll_no"] if r else "N/A"
        else:
            roll_no = "N/A"

    if not student_name or not phone or not lodge_name or not visit_date:
        return jsonify(success=False, message="Please fill name, roll number, phone, lodge and visit date."), 400
    if len(phone) < 10:
        return jsonify(success=False, message="Please enter a valid phone number."), 400

    conn = get_db()
    cur = conn.cursor()
    temp_id = "TMP-" + os.urandom(6).hex()
    cur.execute("""INSERT INTO bookings (booking_id, student_id, student_name, roll_no, phone, lodge_name, room_type, visit_date, message, status)
                  VALUES (?,?,?,?,?,?,?,?,?,'Pending')""",
               (temp_id, sid, student_name, roll_no, phone, lodge_name, room_type, visit_date, message))
    conn.commit()
    cur.execute("SELECT id FROM bookings WHERE booking_id = ?", (temp_id,))
    row = cur.fetchone()
    bid = "BK-" + str(100 + row["id"])
    cur.execute("UPDATE bookings SET booking_id = ? WHERE id = ?", (bid, row["id"]))
    conn.commit()
    conn.close()
    return jsonify(success=True, message="Booking request sent. Your Booking ID is " + bid + ".", booking_id=bid)

@app.route("/api/admin/login", methods=["POST"])
@app.route("/api/owner/login", methods=["POST"])
def admin_login():
    data = request.get_json() or {}
    username = str(data.get("username") or "").strip()
    password = str(data.get("password") or "").strip()
    if not username or not password:
        return jsonify(success=False, message="Please enter username and password."), 400
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id, username, password_hash FROM admins WHERE username = ?", (username,))
    row = cur.fetchone()
    conn.close()
    if not row or not check_password(row["password_hash"], password):
        return jsonify(success=False, message="Invalid admin username or password."), 401
    session["admin"] = {"id": row["id"], "username": row["username"]}
    return jsonify(success=True, message="Admin login successful.", admin={"id": row["id"], "username": row["username"]})

@app.route("/api/owner/register", methods=["POST"])
@app.route("/api/admin/register", methods=["POST"])
def admin_register():
    data = request.get_json() or {}
    username = str(data.get("username") or "").strip()
    password = str(data.get("password") or "").strip()
    if not username or not password:
        return jsonify(success=False, message="Please enter username and password."), 400
    if len(password) < 6:
        return jsonify(success=False, message="Password must be at least 6 characters long."), 400
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id FROM admins WHERE username = ?", (username,))
    if cur.fetchone():
        conn.close()
        return jsonify(success=False, message="This username is already taken."), 409
    cur.execute("INSERT INTO admins (username, password_hash) VALUES (?, ?)",
                (username, hash_password(password)))
    conn.commit()
    cur.execute("SELECT id, username FROM admins WHERE username = ?", (username,))
    admin = dict(cur.fetchone())
    conn.close()
    session["admin"] = {"id": admin["id"], "username": admin["username"]}
    return jsonify(success=True, message="Account created successfully.", admin={"id": admin["id"], "username": admin["username"]})

@app.route("/api/admin/logout", methods=["POST"])
def admin_logout():
    session.pop("admin", None)
    return jsonify(success=True, message="Admin logged out.")

@app.route("/api/admin/me")
def admin_me():
    admin = session.get("admin")
    if not admin:
        return jsonify(success=False, message="Please login as admin."), 401
    return jsonify(success=True, admin={"username": admin["username"]})

@app.route("/api/admin/stats")
def admin_stats():
    admin = session.get("admin")
    if not admin:
        return jsonify(success=False, message="Please login as admin."), 401
    conn = get_db()
    cur = conn.cursor()
    total_students = cur.execute("SELECT COUNT(*) FROM students").fetchone()[0]
    total_bookings = cur.execute("SELECT COUNT(*) FROM bookings").fetchone()[0]
    pending = cur.execute("SELECT COUNT(*) FROM bookings WHERE status = 'Pending'").fetchone()[0]
    approved = cur.execute("SELECT COUNT(*) FROM bookings WHERE status = 'Approved'").fetchone()[0]
    conn.close()
    return jsonify(success=True, stats={
        "total_students": total_students, "total_bookings": total_bookings,
        "pending_bookings": pending, "approved_bookings": approved
    })

@app.route("/api/admin/students")
def admin_students():
    admin = session.get("admin")
    if not admin:
        return jsonify(success=False, message="Please login as admin."), 401
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id, full_name, roll_no, email, created_at FROM students ORDER BY id DESC")
    rows = rows_to_list(cur.fetchall())
    conn.close()
    return jsonify(success=True, students=rows)

@app.route("/api/admin/bookings")
def admin_bookings():
    admin = session.get("admin")
    if not admin:
        return jsonify(success=False, message="Please login as admin."), 401
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id, booking_id, student_id, student_name, roll_no, phone, lodge_name, room_type, visit_date, message, status, created_at FROM bookings ORDER BY id DESC")
    rows = rows_to_list(cur.fetchall())
    conn.close()
    return jsonify(success=True, bookings=rows)

@app.route("/api/admin/bookings/<int:bid>/status", methods=["POST"])
def admin_booking_status(bid):
    admin = session.get("admin")
    if not admin:
        return jsonify(success=False, message="Please login as admin."), 401
    data = request.get_json() or {}
    status = str(data.get("status") or "").strip()
    if status not in ("Pending", "Approved", "Rejected", "Cancelled"):
        return jsonify(success=False, message="Status must be Pending, Approved or Rejected."), 400
    conn = get_db()
    cur = conn.cursor()
    cur.execute("UPDATE bookings SET status = ? WHERE id = ?", (status, bid))
    conn.commit()
    changes = cur.rowcount
    conn.close()
    if changes == 0:
        return jsonify(success=False, message="Booking not found."), 404
    return jsonify(success=True, message="Booking status updated.")

@app.route("/api/admin/bookings/<int:bid>", methods=["DELETE"])
def admin_delete_booking(bid):
    admin = session.get("admin")
    if not admin:
        return jsonify(success=False, message="Please login as admin."), 401
    conn = get_db()
    cur = conn.cursor()
    cur.execute("DELETE FROM bookings WHERE id = ?", (bid,))
    conn.commit()
    changes = cur.rowcount
    conn.close()
    if changes == 0:
        return jsonify(success=False, message="Booking not found."), 404
    return jsonify(success=True, message="Booking deleted.")

@app.route("/api/track")
@app.route("/api/track/<path:q>")
def track(q=None):
    query = (q or request.args.get("q") or "").strip()
    if not query:
        return jsonify(success=False, message="Please enter a Booking ID or Roll Number."), 400
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT booking_id, student_name, roll_no, lodge_name, room_type, visit_date, status, created_at FROM bookings WHERE booking_id = ? OR roll_no = ? OR phone = ? ORDER BY id DESC",
                (query.upper(), query, query))
    rows = rows_to_list(cur.fetchall())
    conn.close()
    if not rows:
        return jsonify(success=False, message="No booking found for " + query + "."), 404
    return jsonify(success=True, bookings=rows)

@app.route("/api/owner/bookings")
def owner_bookings():
    admin = session.get("admin")
    if not admin:
        return jsonify(success=False, message="Please enter the owner password."), 401
    lodge = (request.args.get("lodge") or "").strip()
    conn = get_db()
    cur = conn.cursor()
    if lodge:
        cur.execute("SELECT id, booking_id, student_name, roll_no, phone, lodge_name, room_type, visit_date, status, created_at FROM bookings WHERE lodge_name = ? ORDER BY id DESC", (lodge,))
    else:
        cur.execute("SELECT id, booking_id, student_name, roll_no, phone, lodge_name, room_type, visit_date, status, created_at FROM bookings ORDER BY id DESC")
    rows = rows_to_list(cur.fetchall())
    conn.close()
    return jsonify(success=True, bookings=rows)

@app.route("/api/owner/update-status", methods=["POST"])
def owner_update_status():
    admin = session.get("admin")
    if not admin:
        return jsonify(success=False, message="Please enter the owner password."), 401
    data = request.get_json() or {}
    status = str(data.get("status") or "").strip()
    if status not in ("Pending", "Approved", "Rejected"):
        return jsonify(success=False, message="Status must be Pending, Approved or Rejected."), 400
    booking_ref = str(data.get("booking_id") or data.get("id") or "").strip()
    if not booking_ref:
        return jsonify(success=False, message="Please send a Booking ID."), 400
    conn = get_db()
    cur = conn.cursor()
    if booking_ref.isdigit():
        cur.execute("UPDATE bookings SET status = ? WHERE id = ?", (status, int(booking_ref)))
    else:
        cur.execute("UPDATE bookings SET status = ? WHERE booking_id = ?", (status, booking_ref.upper()))
    conn.commit()
    changes = cur.rowcount
    conn.close()
    if changes == 0:
        return jsonify(success=False, message="Booking not found."), 404
    return jsonify(success=True, message="Booking status updated.")

@app.route("/api/sql", methods=["POST"])
def run_sql():
    admin = session.get("admin")
    if not admin:
        return jsonify(success=False, message="Please login as admin."), 401
    data = request.get_json() or {}
    sql = str(data.get("sql") or "").strip()
    if not sql:
        return jsonify(success=False, message="Please type a SQL query."), 400
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(sql)
        if sql.lower().startswith("select") or sql.lower().startswith("pragma"):
            cols = [d[0] for d in cur.description] if cur.description else []
            rows = [dict(zip(cols, r)) for r in cur.fetchall()]
            conn.commit()
            conn.close()
            return jsonify(success=True, columns=cols, rows=rows)
        conn.commit()
        changes = cur.rowcount
        conn.close()
        return jsonify(success=True, message="Query executed. Rows modified: " + str(changes))
    except Exception as e:
        conn.close()
        return jsonify(success=False, message=str(e)), 400

@app.route("/api/export")
def export_db():
    admin = session.get("admin")
    if not admin:
        return jsonify(success=False, message="Please login as admin."), 401
    conn = get_db()
    cur = conn.cursor()
    tables = ["students", "bookings", "admins"]
    lines = ["-- StudentStay SQL backup", "PRAGMA foreign_keys = OFF;", ""]
    for t in tables:
        cur.execute("SELECT * FROM " + t)
        rows = cur.fetchall()
        if not rows:
            continue
        cols = [d[0] for d in cur.description]
        lines.append("-- Data for " + t)
        for r in rows:
            vals = []
            for c in cols:
                v = r[c]
                if v is None:
                    vals.append("NULL")
                else:
                    vals.append("'" + str(v).replace("'", "''") + "'")
            lines.append("INSERT INTO " + t + " (" + ",".join(cols) + ") VALUES (" + ",".join(vals) + ");")
        lines.append("")
    conn.close()
    from flask import Response
    return Response("\n".join(lines), mimetype="text/plain",
                    headers={"Content-Disposition": "attachment; filename=studentstay.sql"})

if __name__ == "__main__":
    if not os.path.exists(DATABASE_PATH):
        import init_db
        init_db.init_db()
    app.run(host="0.0.0.0", port=5000, debug=False)