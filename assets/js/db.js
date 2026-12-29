/* =====================================================================
   sql-db.js
   Zero-installation browser database layer using SQL.js (WebAssembly).

   This file keeps the existing frontend code unchanged: every page still
   calls fetch("/api/..."). Those calls are intercepted here and answered
   from an in-browser SQLite database that is saved in localStorage.
   ===================================================================== */

(function () {
    "use strict";

    const nativeFetch = window.fetch.bind(window);

    const STORAGE_KEY = "studentstay_sql_db";
    const STUDENT_KEY = "studentstay_logged_in";
    const ADMIN_KEY = "admin_session";

    let SQL = null;
    let db = null;

    function toBase64(bytes) {
        let binary = "";
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
            binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(binary);
    }

    function fromBase64(text) {
        const binary = atob(text);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    }

    async function hashPassword(password) {
        try {
            if (window.crypto && window.crypto.subtle) {
                const data = new TextEncoder().encode(password);
                const digest = await window.crypto.subtle.digest("SHA-256", data);
                return Array.from(new Uint8Array(digest))
                    .map(function (b) { return b.toString(16).padStart(2, "0"); })
                    .join("");
            }
        } catch (error) {
            // Fall through to the simple fallback below.
        }

        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            hash = ((hash << 5) - hash) + password.charCodeAt(i);
            hash |= 0;
        }
        return "h" + (hash >>> 0).toString(16);
    }

    function createTables() {
        db.run("CREATE TABLE IF NOT EXISTS students (" +
            "id INTEGER PRIMARY KEY AUTOINCREMENT, " +
            "full_name TEXT NOT NULL, " +
            "year TEXT NOT NULL DEFAULT '1st Year', " +
            "roll_no TEXT DEFAULT 'N/A', " +
            "email TEXT NOT NULL UNIQUE, " +
            "password TEXT NOT NULL, " +
            "created_at TEXT DEFAULT CURRENT_TIMESTAMP" +
            ")");

        db.run("CREATE TABLE IF NOT EXISTS bookings (" +
            "id INTEGER PRIMARY KEY AUTOINCREMENT, " +
            "booking_id TEXT NOT NULL UNIQUE, " +
            "student_id INTEGER, " +
            "student_name TEXT NOT NULL, " +
            "roll_no TEXT DEFAULT 'N/A', " +
            "phone TEXT NOT NULL, " +
            "lodge_name TEXT NOT NULL, " +
            "room_type TEXT DEFAULT 'Any', " +
            "visit_date TEXT NOT NULL, " +
            "message TEXT, " +
            "status TEXT DEFAULT 'Pending', " +
            "created_at TEXT DEFAULT CURRENT_TIMESTAMP" +
            ")");

        db.run("CREATE TABLE IF NOT EXISTS admins (" +
            "id INTEGER PRIMARY KEY AUTOINCREMENT, " +
            "username TEXT NOT NULL UNIQUE, " +
            "password_hash TEXT NOT NULL, " +
            "created_at TEXT DEFAULT CURRENT_TIMESTAMP" +
            ")");
    }

    async function seedAdmin() {
        const defaults = [
            { username: "admin", password: "admin123" },
            { username: "owner", password: "owner123" }
        ];

        for (let i = 0; i < defaults.length; i++) {
            const account = defaults[i];
            const existing = oneRow(
                "SELECT id FROM admins WHERE username = ?",
                [account.username]
            );
            if (!existing) {
                const hash = await hashPassword(account.password);
                db.run("INSERT INTO admins (username, password_hash) VALUES (?, ?)",
                    [account.username, hash]);
            }
        }
    }

    function saveDb() {
        if (!db) return;
        const bytes = db.export();
        localStorage.setItem(STORAGE_KEY, toBase64(bytes));
    }

    function runSql(sql, params) {
        if (params && params.length) {
            db.run(sql, params);
        } else {
            db.run(sql);
        }
        saveDb();
    }

    function allRows(sql, params) {
        const stmt = db.prepare(sql);
        if (params && params.length) {
            stmt.bind(params);
        }
        const rows = [];
        const columns = stmt.getColumnNames();
        while (stmt.step()) {
            const values = stmt.get();
            const row = {};
            columns.forEach(function (column, index) {
                row[column] = values[index];
            });
            rows.push(row);
        }
        stmt.free();
        return rows;
    }

    function oneRow(sql, params) {
        const rows = allRows(sql, params);
        return rows.length ? rows[0] : null;
    }

    function getStudentSession() {
        try {
            const value = JSON.parse(localStorage.getItem(STUDENT_KEY));
            if (value && !value.full_name && value.name) {
                value.full_name = value.name;
            }
            return value;
        } catch (error) {
            return null;
        }
    }

    function setStudentSession(student) {
        localStorage.setItem(STUDENT_KEY, JSON.stringify(student));
    }

    function clearStudentSession() {
        localStorage.removeItem(STUDENT_KEY);
    }

    function getAdminSession() {
        try {
            return JSON.parse(localStorage.getItem(ADMIN_KEY));
        } catch (error) {
            return null;
        }
    }

    function setAdminSession(admin) {
        localStorage.setItem(ADMIN_KEY, JSON.stringify(admin));
    }

    function clearAdminSession() {
        localStorage.removeItem(ADMIN_KEY);
    }

    function json(data, status) {
        return new Response(JSON.stringify(data), {
            status: status || 200,
            headers: { "Content-Type": "application/json" }
        });
    }

    async function handleApi(path, parsed, init) {
        const method = ((init && init.method) || "GET").toUpperCase();
        const params = parsed ? parsed.searchParams : new URLSearchParams();
        let body = {};

        if (init && init.body && typeof init.body === "string") {
            try {
                body = JSON.parse(init.body);
            } catch (error) {
                body = {};
            }
        }

        if (path === "/api/health") {
            return json({ success: true, mode: "sql.js" });
        }

        /* ---------- Student registration ---------- */
        if (path === "/api/register" && method === "POST") {
            const name = String(body.name || body.full_name || "").trim();
            const year = String(body.year || "1st Year").trim();
            let rollNo = String(body.roll_no || body.roll_number || "").trim();
            if (year === "1st Year") {
                rollNo = "N/A";
            } else if (rollNo === "") {
                return json({ success: false, message: "Roll Number is required for 2nd/3rd/4th year students." }, 400);
            }
            const email = String(body.email || "").trim().toLowerCase();
            const password = String(body.password || "").trim();

            if (!name || !email || !password) {
                return json({ success: false, message: "Please fill all the details." }, 400);
            }
            if (email.indexOf("@") === -1) {
                return json({ success: false, message: "Please enter a valid email address." }, 400);
            }
            if (password.length < 6) {
                return json({ success: false, message: "Password must be at least 6 characters long." }, 400);
            }

            const existing = oneRow(
                "SELECT id FROM students WHERE email = ?",
                [email]
            );
            if (existing) {
                return json({ success: false, message: "This email is already registered. Please login." }, 409);
            }

            const passwordHash = await hashPassword(password);
            runSql("INSERT INTO students (full_name, year, roll_no, email, password) VALUES (?, ?, ?, ?, ?)",
                [name, year, rollNo, email, passwordHash]);

            const student = oneRow(
                "SELECT id, full_name, year, roll_no, email FROM students WHERE email = ?",
                [email]
            );
            setStudentSession({ id: student.id, full_name: student.full_name, year: student.year, roll_no: student.roll_no });

            return json({
                success: true,
                message: "Account created successfully.",
                student: {
                    id: student.id,
                    full_name: student.full_name,
                    year: student.year,
                    roll_no: student.roll_no,
                    email: student.email
                }
            });
        }

        /* ---------- Student login ---------- */
        if (path === "/api/login" && method === "POST") {
            const loginId = String(body.email || body.roll_no || body.roll_number || body.login || "").trim();
            const password = String(body.password || "").trim();

            if (!loginId || !password) {
                return json({ success: false, message: "Please enter your email/roll number and password." }, 400);
            }

            const student = oneRow(
                "SELECT id, full_name, year, roll_no, email, password FROM students WHERE email = ? OR roll_no = ?",
                [loginId.toLowerCase(), loginId]
            );

            if (!student || await hashPassword(password) !== student.password) {
                return json({ success: false, message: "Invalid email/roll number or password." }, 401);
            }

            setStudentSession({ id: student.id, full_name: student.full_name, year: student.year, roll_no: student.roll_no });

            return json({
                success: true,
                message: "Login successful.",
                student: {
                    id: student.id,
                    full_name: student.full_name,
                    year: student.year,
                    roll_no: student.roll_no,
                    email: student.email
                }
            });
        }

        /* ---------- Student logout ---------- */
        if (path === "/api/logout" && method === "POST") {
            clearStudentSession();
            return json({ success: true, message: "Logged out successfully." });
        }

        /* ---------- Current student ---------- */
        if (path === "/api/me" && method === "GET") {
            const student = getStudentSession();
            if (!student) {
                return json({ success: true, student: null });
            }
            return json({
                success: true,
                student: {
                    id: student.id,
                    name: student.full_name || student.name,
                    full_name: student.full_name || student.name,
                    year: student.year,
                    roll_no: student.roll_no
                }
            });
        }

        /* ---------- Student's own bookings ---------- */
        if (path === "/api/my-bookings" && method === "GET") {
            const student = getStudentSession();
            if (!student) {
                return json({ success: false, message: "Please login to see your bookings." }, 401);
            }

            const bookings = allRows(
                "SELECT id, booking_id, lodge_name, room_type, visit_date, message, status, created_at " +
                "FROM bookings WHERE student_id = ? ORDER BY id DESC",
                [student.id]
            );

            return json({ success: true, bookings: bookings });
        }

        /* ---------- Cancel own booking ---------- */
        if (path.indexOf("/api/my-bookings/") === 0 && path.slice(-7) === "/cancel" && method === "POST") {
            const student = getStudentSession();
            if (!student) {
                return json({ success: false, message: "Please login to cancel a booking." }, 401);
            }

            const parts = path.split("/");
            const bookingId = parseInt(parts[3], 10);
            db.run("UPDATE bookings SET status = 'Cancelled' WHERE id = ? AND student_id = ? AND status = 'Pending'",
                [bookingId, student.id]);
            const changes = db.getRowsModified();
            saveDb();

            if (changes === 0) {
                return json({ success: false, message: "Booking not found, or it can no longer be cancelled." }, 404);
            }
            return json({ success: true, message: "Booking cancelled." });
        }

        /* ---------- Create booking ---------- */
        if ((path === "/api/bookings" || path === "/api/book") && method === "POST") {
            const student = getStudentSession();

            const studentName = String(body.student_name || "").trim();
            let rollNo = String(body.roll_no || body.roll_number || "").trim();
            const phone = String(body.phone || "").trim();
            const lodgeName = String(body.lodge_name || "").trim();
            const roomType = String(body.room_type || "Any").trim();
            const visitDate = String(body.visit_date || "").trim();
            const message = String(body.message || "").trim();

            if (!rollNo) {
                rollNo = (student && student.roll_no) ? student.roll_no : "N/A";
            }

            if (!studentName || !phone || !lodgeName || !visitDate) {
                return json({ success: false, message: "Please fill name, roll number, phone, lodge and visit date." }, 400);
            }
            if (phone.length < 10) {
                return json({ success: false, message: "Please enter a valid phone number." }, 400);
            }

            const studentId = student ? student.id : null;
            const temporaryId = "TMP-" + Math.random().toString(36).slice(2, 12);

            runSql("INSERT INTO bookings (booking_id, student_id, student_name, roll_no, phone, lodge_name, room_type, visit_date, message, status) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')",
                [temporaryId, studentId, studentName, rollNo, phone, lodgeName, roomType, visitDate, message]);

            const row = oneRow("SELECT id FROM bookings WHERE booking_id = ?", [temporaryId]);
            const bookingId = "BK-" + (100 + row.id);

            runSql("UPDATE bookings SET booking_id = ? WHERE id = ?", [bookingId, row.id]);

            return json({
                success: true,
                message: "Booking request sent. Your Booking ID is " + bookingId + ".",
                booking_id: bookingId
            });
        }

        /* ---------- Admin / owner register ---------- */
        if ((path === "/api/owner/register" || path === "/api/admin/register") && method === "POST") {
            const username = String(body.username || "").trim();
            const password = String(body.password || "").trim();

            if (!username || !password) {
                return json({ success: false, message: "Please enter username and password." }, 400);
            }
            if (password.length < 6) {
                return json({ success: false, message: "Password must be at least 6 characters long." }, 400);
            }

            const existing = oneRow(
                "SELECT id FROM admins WHERE username = ?",
                [username]
            );
            if (existing) {
                return json({ success: false, message: "This username is already taken." }, 409);
            }

            const passwordHash = await hashPassword(password);
            runSql("INSERT INTO admins (username, password_hash) VALUES (?, ?)",
                [username, passwordHash]);

            const admin = oneRow(
                "SELECT id, username FROM admins WHERE username = ?",
                [username]
            );
            setAdminSession({ id: admin.id, username: admin.username });

            return json({
                success: true,
                message: "Account created successfully.",
                admin: { id: admin.id, username: admin.username }
            });
        }

        /* ---------- Admin / owner login ---------- */
        if ((path === "/api/admin/login" || path === "/api/owner/login") && method === "POST") {
            const username = String(body.username || "").trim();
            const password = String(body.password || "").trim();

            if (!username || !password) {
                return json({ success: false, message: "Please enter username and password." }, 400);
            }

            const admin = oneRow(
                "SELECT id, username, password_hash FROM admins WHERE username = ?",
                [username]
            );

            if (!admin || await hashPassword(password) !== admin.password_hash) {
                return json({ success: false, message: "Invalid admin username or password." }, 401);
            }

            setAdminSession({ id: admin.id, username: admin.username });

            return json({
                success: true,
                message: "Admin login successful.",
                admin: { id: admin.id, username: admin.username }
            });
        }

        /* ---------- Admin logout ---------- */
        if (path === "/api/admin/logout" && method === "POST") {
            clearAdminSession();
            return json({ success: true, message: "Admin logged out." });
        }

        /* ---------- Admin session check ---------- */
        if (path === "/api/admin/me" && method === "GET") {
            const admin = getAdminSession();
            if (!admin) {
                return json({ success: false, message: "Please login as admin." }, 401);
            }
            return json({ success: true, admin: { username: admin.username } });
        }

        /* ---------- Admin stats ---------- */
        if (path === "/api/admin/stats" && method === "GET") {
            const admin = getAdminSession();
            if (!admin) {
                return json({ success: false, message: "Please login as admin." }, 401);
            }

            const totalStudents = oneRow("SELECT COUNT(*) AS total FROM students").total;
            const totalBookings = oneRow("SELECT COUNT(*) AS total FROM bookings").total;
            const pending = oneRow("SELECT COUNT(*) AS total FROM bookings WHERE status = 'Pending'").total;
            const approved = oneRow("SELECT COUNT(*) AS total FROM bookings WHERE status = 'Approved'").total;

            return json({
                success: true,
                stats: {
                    total_students: totalStudents,
                    total_bookings: totalBookings,
                    pending_bookings: pending,
                    approved_bookings: approved
                }
            });
        }

        /* ---------- Admin students ---------- */
        if (path === "/api/admin/students" && method === "GET") {
            const admin = getAdminSession();
            if (!admin) {
                return json({ success: false, message: "Please login as admin." }, 401);
            }

            const students = allRows(
                "SELECT id, full_name, roll_no, email, created_at FROM students ORDER BY id DESC"
            );
            return json({ success: true, students: students });
        }

        /* ---------- Admin bookings ---------- */
        if (path === "/api/admin/bookings" && method === "GET") {
            const admin = getAdminSession();
            if (!admin) {
                return json({ success: false, message: "Please login as admin." }, 401);
            }

            const bookings = allRows(
                "SELECT id, booking_id, student_id, student_name, roll_no, phone, lodge_name, " +
                "room_type, visit_date, message, status, created_at FROM bookings ORDER BY id DESC"
            );
            return json({ success: true, bookings: bookings });
        }

        /* ---------- Admin booking status ---------- */
        if (path.indexOf("/api/admin/bookings/") === 0 && path.slice(-7) === "/status" && method === "POST") {
            const admin = getAdminSession();
            if (!admin) {
                return json({ success: false, message: "Please login as admin." }, 401);
            }

            const bookingId = parseInt(path.split("/")[3], 10);
            const status = String(body.status || "").trim();

            if (["Pending", "Approved", "Rejected", "Cancelled"].indexOf(status) === -1) {
                return json({ success: false, message: "Status must be Pending, Approved or Rejected." }, 400);
            }

            db.run("UPDATE bookings SET status = ? WHERE id = ?", [status, bookingId]);
            const changes = db.getRowsModified();
            saveDb();

            if (changes === 0) {
                return json({ success: false, message: "Booking not found." }, 404);
            }
            return json({ success: true, message: "Booking status updated." });
        }

        /* ---------- Admin delete booking ---------- */
        if (path.indexOf("/api/admin/bookings/") === 0 && method === "DELETE") {
            const admin = getAdminSession();
            if (!admin) {
                return json({ success: false, message: "Please login as admin." }, 401);
            }

            const bookingId = parseInt(path.split("/")[3], 10);
            db.run("DELETE FROM bookings WHERE id = ?", [bookingId]);
            const changes = db.getRowsModified();
            saveDb();

            if (changes === 0) {
                return json({ success: false, message: "Booking not found." }, 404);
            }
            return json({ success: true, message: "Booking deleted." });
        }

        /* ---------- Track booking ---------- */
        if (path === "/api/track" && method === "GET") {
            const query = String(params.get("q") || "").trim();
            if (!query) {
                return json({ success: false, message: "Please enter a Booking ID or Roll Number." }, 400);
            }

            const bookings = allRows(
                "SELECT booking_id, student_name, roll_no, lodge_name, room_type, visit_date, status, created_at " +
                "FROM bookings WHERE booking_id = ? OR roll_no = ? OR phone = ? ORDER BY id DESC",
                [query.toUpperCase(), query, query]
            );

            if (bookings.length === 0) {
                return json({ success: false, message: "No booking found for " + query + "." }, 404);
            }
            return json({ success: true, bookings: bookings });
        }

        if (path.indexOf("/api/track/") === 0 && method === "GET") {
            const query = decodeURIComponent(path.slice("/api/track/".length)).trim();
            if (!query) {
                return json({ success: false, message: "Please enter a Booking ID or Roll Number." }, 400);
            }

            const bookings = allRows(
                "SELECT booking_id, student_name, roll_no, lodge_name, room_type, visit_date, status, created_at " +
                "FROM bookings WHERE booking_id = ? OR roll_no = ? OR phone = ? ORDER BY id DESC",
                [query.toUpperCase(), query, query]
            );

            if (bookings.length === 0) {
                return json({ success: false, message: "No booking found for " + query + "." }, 404);
            }
            return json({ success: true, bookings: bookings });
        }

        /* ---------- Owner bookings ---------- */
        if (path === "/api/owner/bookings" && method === "GET") {
            const admin = getAdminSession();
            if (!admin) {
                return json({ success: false, message: "Please enter the owner password." }, 401);
            }

            const lodge = String(params.get("lodge") || "").trim();
            let bookings;

            if (lodge) {
                bookings = allRows(
                    "SELECT id, booking_id, student_name, roll_no, phone, lodge_name, room_type, " +
                    "visit_date, status, created_at FROM bookings WHERE lodge_name = ? ORDER BY id DESC",
                    [lodge]
                );
            } else {
                bookings = allRows(
                    "SELECT id, booking_id, student_name, roll_no, phone, lodge_name, room_type, " +
                    "visit_date, status, created_at FROM bookings ORDER BY id DESC"
                );
            }

            return json({ success: true, bookings: bookings });
        }

        /* ---------- Owner update status ---------- */
        if (path === "/api/owner/update-status" && method === "POST") {
            const admin = getAdminSession();
            if (!admin) {
                return json({ success: false, message: "Please enter the owner password." }, 401);
            }

            const status = String(body.status || "").trim();
            if (["Pending", "Approved", "Rejected"].indexOf(status) === -1) {
                return json({ success: false, message: "Status must be Pending, Approved or Rejected." }, 400);
            }

            const bookingRef = String(body.booking_id || body.id || "").trim();
            if (!bookingRef) {
                return json({ success: false, message: "Please send a Booking ID." }, 400);
            }

            if (/^\d+$/.test(bookingRef)) {
                db.run("UPDATE bookings SET status = ? WHERE id = ?", [status, parseInt(bookingRef, 10)]);
            } else {
                db.run("UPDATE bookings SET status = ? WHERE booking_id = ?", [status, bookingRef.toUpperCase()]);
            }

            const changes = db.getRowsModified();
            saveDb();

            if (changes === 0) {
                return json({ success: false, message: "Booking not found." }, 404);
            }
            return json({ success: true, message: "Booking status updated." });
        }

        return json({ success: false, message: "Unknown API route." }, 404);
    }

    let backendMode = false;
    const healthPromise = (async function () {
        try {
            const r = await nativeFetch("/api/health", { method: "GET" });
            if (r && r.ok) { backendMode = true; return true; }
        } catch (e) { /* no backend */ }
        backendMode = false;
        return false;
    })();

    const dbReady = (async function () {
        await healthPromise;
        if (backendMode) return; // Flask backend handles data
        if (!window.initSqlJs || !window.SQL_WASM_BASE64) return;
        try {
            const initSqlJs = window.initSqlJs;
            const config = { wasmBinary: fromBase64(window.SQL_WASM_BASE64) };
            SQL = await initSqlJs(config);
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                try { db = new SQL.Database(fromBase64(saved)); }
                catch (error) { db = new SQL.Database(); }
            } else {
                db = new SQL.Database();
            }
            createTables();
            await seedAdmin();
            saveDb();
        } catch (error) {
            // Ignore.
        }
    })();

    /* ---------- Header student session + export/load buttons ---------- */
    function escapeSqlValue(value) {
        if (value === null || value === undefined) return "NULL";
        return "'" + String(value).replace(/'/g, "''") + "'";
    }

    async function dumpDatabase() {
        try {
            const response = await fetch("/api/export");
            const text = await response.text();
            if (window.showSaveFilePicker) {
                try {
                    const handle = await window.showSaveFilePicker({
                        suggestedName: "studentstay.sql",
                        types: [{ description: "SQL file", accept: { "application/sql": [".sql"] } }]
                    });
                    const writable = await handle.createWritable();
                    await writable.write(text);
                    await writable.close();
                    return;
                } catch (error) {
                    if (error && error.name === "AbortError") return;
                }
            }
            const blob = new Blob([text], { type: "text/plain" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "studentstay.sql";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        } catch (error) {
            alert("Could not export database.");
        }
    }

    function loadSqlFile(file) {
        const reader = new FileReader();
        reader.onload = function () {
            try {
                db.exec(String(reader.result || ""));
                saveDb();
                alert("Database restored. Reloading page.");
                window.location.reload();
            } catch (error) {
                alert("Could not load SQL file.");
            }
        };
        reader.readAsText(file);
    }

    function setupHeaderAndTools() {
        const button = document.querySelector(".student-login");
        fetch("/api/me")
            .then(function (response) { return response.json(); })
            .then(function (data) {
                if (data.student && button) {
                    button.innerHTML = "";
                    const span = document.createElement("span");
                    span.textContent = (data.student.full_name || data.student.name) + " (" + (data.student.year || "") + ")";
                    button.appendChild(span);

                    const logout = document.createElement("button");
                    logout.type = "button";
                    logout.textContent = "Logout";
                    logout.style.marginLeft = "8px";
                    logout.addEventListener("click", function () {
                        fetch("/api/logout", { method: "POST" })
                            .then(function () { window.location.reload(); })
                            .catch(function () { window.location.reload(); });
                    });
                    button.appendChild(logout);
                }
            })
            .catch(function () {
                // Ignore if the API is not ready.
            });

        if (!document.getElementById("ssExportSql")) {
            const panel = document.createElement("div");
            panel.id = "ssSqlTools";
            panel.style.position = "fixed";
            panel.style.bottom = "12px";
            panel.style.right = "12px";
            panel.style.zIndex = "9999";
            panel.style.display = "flex";
            panel.style.gap = "8px";

            const exportBtn = document.createElement("button");
            exportBtn.id = "ssExportSql";
            exportBtn.type = "button";
            exportBtn.textContent = "Export .SQL";
            exportBtn.addEventListener("click", dumpDatabase);

            const loadBtn = document.createElement("button");
            loadBtn.id = "ssLoadSql";
            loadBtn.type = "button";
            loadBtn.textContent = "Load .SQL";
            const fileInput = document.createElement("input");
            fileInput.type = "file";
            fileInput.accept = ".sql";
            fileInput.style.display = "none";
            loadBtn.addEventListener("click", function () { fileInput.click(); });
            fileInput.addEventListener("change", function () {
                if (fileInput.files && fileInput.files[0]) {
                    loadSqlFile(fileInput.files[0]);
                }
            });

            panel.appendChild(exportBtn);
            panel.appendChild(loadBtn);
            panel.appendChild(fileInput);
            document.body.appendChild(panel);
        }
    }

    if (typeof document !== "undefined" && typeof document.createElement === "function" && typeof document.getElementById === "function" && document.body) {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", setupHeaderAndTools);
        } else {
            setupHeaderAndTools();
        }
    }

    window.studentStayDbReady = dbReady;

    dbReady.then(function () {
        window.StudentStayDB = {
            query: function (sql) {
                // synchronous fallback not available; callers should use fetch
                return [];
            },
            export: dumpDatabase,
            reset: function () {
                alert("Reset not supported in server mode. Delete database/studentstay.db and restart.");
            }
        };

        window.StudentStayExec = function (sql) {
            return fetch("/api/sql", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ sql: sql })
            }).then(function (r) { return r.json(); }).then(function (data) {
                function htmlEscape(value) {
                    return String(value === null || value === undefined ? "" : value)
                        .replace(/&/g, "&amp;")
                        .replace(/</g, "&lt;")
                        .replace(/>/g, "&gt;");
                }
                if (!data.success) return "Error: " + (data.message || "");
                if (data.rows) {
                    const cols = data.columns;
                    let html = "<table border='1' cellpadding='4'><tr>";
                    cols.forEach(function (c) { html += "<th>" + htmlEscape(c) + "</th>"; });
                    html += "</tr>";
                    data.rows.forEach(function (row) {
                        html += "<tr>";
                        cols.forEach(function (c) { html += "<td>" + htmlEscape(row[c]) + "</td>"; });
                        html += "</tr>";
                    });
                    html += "</table>";
                    return html;
                }
                return data.message || "Query executed.";
            }).catch(function (e) { return "Error: " + e.message; });
        };
    });

    window.fetch = async function (input, init) {
        await healthPromise;
        if (backendMode) {
            init = init || {};
            init.credentials = "include";
            return nativeFetch(input, init);
        }
        // Offline SQL.js mode: intercept /api/*
        let url = "";
        if (typeof input === "string") url = input;
        else if (input && input.url) url = input.url;
        let parsed = null;
        try { parsed = new URL(url, window.location.href); } catch (e) { parsed = null; }
        const path = parsed ? parsed.pathname : url;
        if (path && path.indexOf("/api/") === 0) {
            await dbReady;
            return handleApi(path, parsed, init);
        }
        return nativeFetch(input, init);
    };
})();
