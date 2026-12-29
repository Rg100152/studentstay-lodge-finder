/* =====================================================================
   admin.js
   Controls the admin login and dashboard.

   It uses these Flask API routes:
       POST   /api/admin/login
       POST   /api/admin/logout
       GET    /api/admin/me
       GET    /api/admin/stats
       GET    /api/admin/bookings
       GET    /api/admin/students
       POST   /api/admin/bookings/<id>/status
       DELETE /api/admin/bookings/<id>
   ===================================================================== */

document.addEventListener("DOMContentLoaded", function () {

    // ---------- Elements ----------
    const loginCard = document.getElementById("loginCard");
    const dashboard = document.getElementById("dashboard");
    const headerActions = document.getElementById("headerActions");
    const welcomeText = document.getElementById("welcomeText");
    const adminLoginForm = document.getElementById("adminLoginForm");
    const loginMessage = document.getElementById("loginMessage");
    const logoutBtn = document.getElementById("logoutBtn");
    const refreshBtn = document.getElementById("refreshBtn");
    const bookingsBody = document.getElementById("bookingsBody");
    const studentsBody = document.getElementById("studentsBody");
    const toast = document.getElementById("toast");
    let currentBookings = [];

    // ---------- Small helpers ----------
    function escapeHtml(value) {
        return String(value === null || value === undefined ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function formatDate(value) {
        if (!value) return "-";
        const text = String(value).split("T")[0];
        const parts = text.split("-");
        if (parts.length !== 3) return text;
        return parts[2] + "-" + parts[1] + "-" + parts[0];
    }

    function formatDateTime(value) {
        if (!value) return "-";
        return String(value).replace("T", " ").slice(0, 16);
    }

    function showToast(text, isError) {
        toast.textContent = text;
        toast.classList.toggle("error", Boolean(isError));
        toast.classList.add("show");

        setTimeout(function () {
            toast.classList.remove("show");
        }, 3000);
    }

    function showLogin() {
        loginCard.classList.remove("hidden");
        dashboard.classList.remove("show");
        headerActions.style.display = "none";
    }

    function showDashboard(username) {
        loginCard.classList.add("hidden");
        dashboard.classList.add("show");
        headerActions.style.display = "flex";
        welcomeText.textContent = "Welcome, " + username;
    }

    // ---------- API helper ----------
    function api(url, options) {
        return fetch(url, options).then(function (response) {
            return response.json().then(function (data) {
                return { status: response.status, data: data };
            });
        });
    }

    // ---------- Check if already logged in ----------
    api("/api/admin/me")
        .then(function (result) {
            if (result.status === 200 && result.data.success) {
                showDashboard(result.data.admin.username);
                loadDashboard();
            } else {
                showLogin();
            }
        })
        .catch(function () {
            showLogin();
        });

    // ---------- Admin login ----------
    adminLoginForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const username = document.getElementById("adminUsername").value.trim();
        const password = document.getElementById("adminPassword").value;

        loginMessage.textContent = "Please wait...";
        loginMessage.style.color = "#00eaff";

        api("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: username, password: password })
        })
            .then(function (result) {
                if (result.data.success) {
                    loginMessage.textContent = "";
                    adminLoginForm.reset();
                    showDashboard(result.data.admin.username);
                    loadDashboard();
                } else {
                    loginMessage.textContent =
                        result.data.message || "Login failed.";
                    loginMessage.style.color = "#ff6b6b";
                }
            })
            .catch(function () {
                loginMessage.textContent =
                    "Could not reach the database. Please refresh the page.";
                loginMessage.style.color = "#ff6b6b";
            });
    });

    // ---------- Logout ----------
    logoutBtn.addEventListener("click", function () {
        api("/api/admin/logout", { method: "POST" })
            .then(function () {
                showLogin();
                showToast("Logged out successfully.");
            })
            .catch(function () {
                showToast("Could not reach the server.", true);
            });
    });

    // ---------- Refresh ----------
    refreshBtn.addEventListener("click", loadDashboard);

    // ---------- Load all dashboard data ----------
    function loadDashboard() {
        Promise.all([
            api("/api/admin/stats"),
            api("/api/admin/bookings"),
            api("/api/admin/students")
        ])
            .then(function (results) {
                const statsResult = results[0];
                const bookingsResult = results[1];
                const studentsResult = results[2];

                if (statsResult.status === 401) {
                    showLogin();
                    return;
                }

                if (statsResult.data.success) {
                    renderStats(statsResult.data.stats);
                }

                if (bookingsResult.data.success) {
                    renderBookings(bookingsResult.data.bookings);
                }

                if (studentsResult.data.success) {
                    renderStudents(studentsResult.data.students);
                }
            })
            .catch(function () {
                showToast("Could not load dashboard data.", true);
            });
    }

    // ---------- Render statistic cards ----------
    function renderStats(stats) {
        document.getElementById("statStudents").textContent = stats.total_students;
        document.getElementById("statBookings").textContent = stats.total_bookings;
        document.getElementById("statPending").textContent = stats.pending_bookings;
        document.getElementById("statApproved").textContent = stats.approved_bookings;
    }

    // ---------- Render bookings table ----------
    function renderBookings(bookings) {
        currentBookings = bookings || [];
        if (!bookings.length) {
            bookingsBody.innerHTML =
                '<tr><td colspan="11" class="empty-row">No booking requests yet.</td></tr>';
            return;
        }

        let html = "";

        bookings.forEach(function (booking) {
            html += "<tr>";
            html += "<td>" + escapeHtml(booking.booking_id) + "</td>";
            html += "<td>" + escapeHtml(booking.student_name) + "</td>";
            html += "<td>" + escapeHtml(booking.roll_no) + "</td>";
            html += "<td>" + escapeHtml(booking.phone) + "</td>";
            html += "<td>" + escapeHtml(booking.lodge_name) + "</td>";
            html += "<td>" + escapeHtml(booking.room_type) + "</td>";
            html += "<td>" + formatDate(booking.visit_date) + "</td>";
            html += '<td class="wrap">' + escapeHtml(booking.message || "-") + "</td>";
            html += "<td>" + statusSelect(booking) + "</td>";
            html += '<td><button type="button" class="delete-btn" '
                + 'data-delete="' + booking.id + '">Delete</button></td>';
            html += "</tr>";
        });

        bookingsBody.innerHTML = html;
    }

    function statusSelect(booking) {
        const statuses = ["Pending", "Approved", "Rejected"];
        let html = '<select class="status-select" data-id="' + booking.id + '">';

        statuses.forEach(function (status) {
            const selected = booking.status === status ? " selected" : "";
            html += '<option value="' + status + '"' + selected + ">"
                + status + "</option>";
        });

        html += "</select>";
        return html;
    }

    // ---------- Render students table ----------
    function renderStudents(students) {
        if (!students.length) {
            studentsBody.innerHTML =
                '<tr><td colspan="5" class="empty-row">No students registered yet.</td></tr>';
            return;
        }

        let html = "";

        students.forEach(function (student) {
            html += "<tr>";
            html += "<td>" + student.id + "</td>";
            html += "<td>" + escapeHtml(student.full_name) + "</td>";
            html += "<td>" + escapeHtml(student.roll_no) + "</td>";
            html += "<td>" + escapeHtml(student.email) + "</td>";
            html += "<td>" + formatDateTime(student.created_at) + "</td>";
            html += "</tr>";
        });

        studentsBody.innerHTML = html;
    }

    // ---------- Change booking status ----------
    bookingsBody.addEventListener("change", function (event) {
        const select = event.target.closest(".status-select");
        if (!select) return;

        const bookingId = select.dataset.id;
        const newStatus = select.value;

        api("/api/admin/bookings/" + bookingId + "/status", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: newStatus })
        })
            .then(function (result) {
                if (result.data.success) {
                    showToast("Booking #" + bookingId + " is now " + newStatus + ".");
                    loadDashboard();
                } else {
                    showToast(result.data.message || "Update failed.", true);
                }
            })
            .catch(function () {
                showToast("Could not reach the server.", true);
            });
    });

    // ---------- Delete a booking ----------
    bookingsBody.addEventListener("click", function (event) {
        const button = event.target.closest(".delete-btn");
        if (!button) return;

        const bookingId = button.dataset.delete;
        const booking = currentBookings.find(function (item) {
            return String(item.id) === String(bookingId);
        });
        const displayId = booking ? booking.booking_id : ("#" + bookingId);

        if (!confirm("Delete booking " + displayId + "? This cannot be undone.")) {
            return;
        }

        api("/api/admin/bookings/" + bookingId, { method: "DELETE" })
            .then(function (result) {
                if (result.data.success) {
                    showToast("Booking " + displayId + " deleted.");
                    loadDashboard();
                } else {
                    showToast(result.data.message || "Delete failed.", true);
                }
            })
            .catch(function () {
                showToast("Could not reach the server.", true);
            });
    });

});
