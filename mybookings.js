/* =====================================================================
   mybookings.js
   Shows the logged-in student's own booking requests.

   Uses these Flask API routes:
       GET  /api/me
       GET  /api/my-bookings
       POST /api/my-bookings/<id>/cancel
       POST /api/logout
   ===================================================================== */

document.addEventListener("DOMContentLoaded", function () {

    const welcome = document.getElementById("mbWelcome");
    const message = document.getElementById("mbMessage");
    const list = document.getElementById("mbList");
    const summary = document.getElementById("mbSummary");
    const logoutBtn = document.getElementById("mbLogout");

    const totalEl = document.getElementById("mbTotal");
    const pendingEl = document.getElementById("mbPending");
    const approvedEl = document.getElementById("mbApproved");

    // ---------- Helpers ----------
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

    function statusClass(status) {
        return String(status || "Pending").toLowerCase();
    }

    function showLoginNotice(text) {
        welcome.textContent = text;
        summary.hidden = true;
        logoutBtn.style.display = "none";

        message.innerHTML = `
            <div class="login-box">
                <p>Please login with your student account to see your bookings.</p>
                <a href="slogin.html">Student Login</a>
            </div>
        `;
    }

    // ---------- Load the current student ----------
    fetch("/api/me")
        .then(function (response) { return response.json(); })
        .then(function (data) {
            if (!data.student) {
                showLoginNotice("You are not logged in.");
                return;
            }

            welcome.textContent = "Welcome, " + data.student.name;
            loadBookings();
        })
        .catch(function () {
            showLoginNotice("Could not reach the server.");
        });

    // ---------- Load bookings ----------
    function loadBookings() {
        fetch("/api/my-bookings")
            .then(function (response) {
                return response.json().then(function (data) {
                    return { status: response.status, data: data };
                });
            })
            .then(function (result) {
                if (result.status === 401) {
                    showLoginNotice("Your session has expired.");
                    return;
                }

                if (!result.data.success) {
                    message.textContent =
                        result.data.message || "Could not load your bookings.";
                    return;
                }

                renderBookings(result.data.bookings);
            })
            .catch(function () {
                message.textContent =
                    "Could not reach the database. Please refresh the page.";
            });
    }

    // ---------- Render the booking cards ----------
    function renderBookings(bookings) {
        summary.hidden = false;

        const pending = bookings.filter(function (booking) {
            return booking.status === "Pending";
        }).length;

        const approved = bookings.filter(function (booking) {
            return booking.status === "Approved";
        }).length;

        totalEl.textContent = bookings.length;
        pendingEl.textContent = pending;
        approvedEl.textContent = approved;

        if (!bookings.length) {
            list.innerHTML = `
                <div class="empty-bookings">
                    <h2>No bookings yet</h2>
                    <p>Browse a lodge and send your first visit request.</p>
                    <a href="lodges.html">Find a Lodge</a>
                </div>
            `;
            return;
        }

        let html = "";

        bookings.forEach(function (booking) {
            const canCancel = booking.status === "Pending";

            html += '<article class="booking-card">';

            html += '<div class="booking-top">';
            html += "<div>";
            html += "<h3>" + escapeHtml(booking.lodge_name) + "</h3>";
            html += '<p class="booking-id">Booking ID: '
                + escapeHtml(booking.booking_id || booking.id) + "</p>";
            html += "</div>";
            html += '<span class="status-badge ' + statusClass(booking.status) + '">'
                + escapeHtml(booking.status) + "</span>";
            html += "</div>";

            html += '<div class="booking-details">';
            html += "<div><span>Room Type</span><strong>"
                + escapeHtml(booking.room_type || "Any") + "</strong></div>";
            html += "<div><span>Visit Date</span><strong>"
                + formatDate(booking.visit_date) + "</strong></div>";
            html += "</div>";

            if (booking.message) {
                html += '<p class="booking-message">'
                    + escapeHtml(booking.message) + "</p>";
            }

            html += '<div class="booking-footer">';
            html += '<span class="booking-created">Requested on '
                + formatDate(booking.created_at) + "</span>";

            if (canCancel) {
                html += '<button type="button" class="cancel-booking" '
                    + 'data-cancel="' + booking.id + '">Cancel Booking</button>';
            }

            html += "</div>";
            html += "</article>";
        });

        list.innerHTML = html;
    }

    // ---------- Cancel a pending booking ----------
    list.addEventListener("click", function (event) {
        const button = event.target.closest(".cancel-booking");
        if (!button) return;

        const bookingId = button.dataset.cancel;

        if (!confirm("Cancel booking #" + bookingId + "?")) {
            return;
        }

        button.disabled = true;
        button.textContent = "Cancelling...";

        fetch("/api/my-bookings/" + bookingId + "/cancel", {
            method: "POST"
        })
            .then(function (response) { return response.json(); })
            .then(function (data) {
                if (data.success) {
                    message.textContent = "Booking #" + bookingId + " cancelled.";
                    message.style.color = "#22ff65";
                    loadBookings();
                } else {
                    message.textContent = data.message || "Could not cancel booking.";
                    message.style.color = "#ff6b6b";
                    button.disabled = false;
                    button.textContent = "Cancel Booking";
                }
            })
            .catch(function () {
                message.textContent = "Could not reach the server.";
                message.style.color = "#ff6b6b";
                button.disabled = false;
                button.textContent = "Cancel Booking";
            });
    });

    // ---------- Logout ----------
    logoutBtn.addEventListener("click", function () {
        fetch("/api/logout", { method: "POST" })
            .then(function () { window.location.href = "index.html"; })
            .catch(function () { window.location.href = "index.html"; });
    });

});
