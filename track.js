/* =====================================================================
   track.js
   Looks up a booking by Booking ID (BK-101) or Roll Number.

   Uses this Flask API route:
       GET /api/track/<query>
   ===================================================================== */

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("trackForm");
    const queryInput = document.getElementById("trackQuery");
    const button = document.getElementById("trackBtn");
    const message = document.getElementById("trackMessage");
    const results = document.getElementById("trackResults");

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

    // ---------- Render the matching bookings ----------
    function renderBookings(bookings) {
        let html = "";

        bookings.forEach(function (booking) {
            html += '<article class="tk-card">';

            html += '<div class="tk-card-top">';
            html += "<div>";
            html += "<h2>" + escapeHtml(booking.lodge_name) + "</h2>";
            html += '<p class="tk-id">Booking ID: '
                + escapeHtml(booking.booking_id) + "</p>";
            html += "</div>";
            html += '<span class="tk-badge ' + statusClass(booking.status) + '">'
                + escapeHtml(booking.status) + "</span>";
            html += "</div>";

            html += '<div class="tk-details">';
            html += "<div><span>Student</span><strong>"
                + escapeHtml(booking.student_name) + "</strong></div>";
            html += "<div><span>Roll No</span><strong>"
                + escapeHtml(booking.roll_no) + "</strong></div>";
            html += "<div><span>Room Type</span><strong>"
                + escapeHtml(booking.room_type || "Any") + "</strong></div>";
            html += "<div><span>Visit Date</span><strong>"
                + formatDate(booking.visit_date) + "</strong></div>";
            html += "</div>";

            html += "</article>";
        });

        results.innerHTML = html;
    }

    // ---------- Search ----------
    form.addEventListener("submit", function (event) {
        event.preventDefault();

        const query = queryInput.value.trim();

        if (!query) {
            message.textContent = "Please enter a Booking ID or Roll Number.";
            return;
        }

        message.textContent = "Checking...";
        results.innerHTML = "";
        button.disabled = true;

        fetch("/api/track/" + encodeURIComponent(query))
            .then(function (response) {
                return response.json().then(function (data) {
                    return { status: response.status, data: data };
                });
            })
            .then(function (result) {
                button.disabled = false;

                if (!result.data.success) {
                    message.textContent =
                        result.data.message || "No booking found.";
                    return;
                }

                message.textContent = "";
                renderBookings(result.data.bookings);
            })
            .catch(function () {
                button.disabled = false;
                message.textContent =
                    "Could not reach the database. Please refresh the page.";
            });
    });

});
