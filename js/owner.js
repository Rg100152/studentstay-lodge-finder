/* =====================================================================
   owner.js
   Lodge owner dashboard: login, lodge-wise requests, approve / reject.

   Uses these Flask API routes:
       POST /api/owner/login
       POST /api/admin/logout
       GET  /api/admin/me
       GET  /api/owner/bookings?lodge=<name>
       POST /api/owner/update-status
   ===================================================================== */

document.addEventListener("DOMContentLoaded", function () {

    // ---------- Elements ----------
    const loginCard = document.getElementById("ownerLogin");
    const dashboard = document.getElementById("ownerDashboard");
    const loginForm = document.getElementById("ownerLoginForm");
    const loginMessage = document.getElementById("ownerLoginMessage");
    const registerForm = document.getElementById("ownerRegisterForm");
    const registerMessage = document.getElementById("ownerRegisterMessage");
    const ownerTabs = document.querySelectorAll(".ow-tab");
    const logoutBtn = document.getElementById("ownerLogout");
    const refreshBtn = document.getElementById("ownerRefresh");
    const lodgeFilter = document.getElementById("ownerLodgeFilter");
    const bookingsBody = document.getElementById("ownerBookingsBody");
    const welcome = document.getElementById("ownerWelcome");
    const toast = document.getElementById("ownerToast");

    let allBookings = [];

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

    function showToast(text, isError) {
        toast.textContent = text;
        toast.classList.toggle("error", Boolean(isError));
        toast.classList.add("show");

        setTimeout(function () {
            toast.classList.remove("show");
        }, 3000);
    }

    function showLogin() {
        loginCard.style.display = "block";
        dashboard.classList.remove("show");
        logoutBtn.style.display = "none";
    }

    function showDashboard(username) {
        loginCard.style.display = "none";
        dashboard.classList.add("show");
        logoutBtn.style.display = "inline-block";
        welcome.textContent = "Logged in as " + username;
        loadBookings();
    }

    function api(url, options) {
        return fetch(url, options).then(function (response) {
            return response.json().then(function (data) {
                return { status: response.status, data: data };
            });
        });
    }

    // ---------- Already logged in? ----------
    api("/api/admin/me")
        .then(function (result) {
            if (result.status === 200 && result.data.success) {
                showDashboard(result.data.admin.username);
            } else {
                showLogin();
            }
        })
        .catch(showLogin);

    // ---------- Tab switching ----------
    ownerTabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
            ownerTabs.forEach(function (item) { item.classList.remove("active"); });
            tab.classList.add("active");
            if (tab.dataset.tab === "register") {
                loginForm.style.display = "none";
                registerForm.style.display = "block";
            } else {
                registerForm.style.display = "none";
                loginForm.style.display = "block";
            }
        });
    });

    // ---------- Login ----------
    loginForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const username = document.getElementById("ownerUsername").value.trim();
        const password = document.getElementById("ownerPassword").value;

        loginMessage.textContent = "Please wait...";
        loginMessage.style.color = "#38bdf8";

        api("/api/owner/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: username, password: password })
        })
            .then(function (result) {
                if (result.data.success) {
                    loginMessage.textContent = "";
                    loginForm.reset();
                    showDashboard(result.data.admin.username);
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

    // ---------- Register ----------
    if (registerForm) {
        registerForm.addEventListener("submit", function (event) {
            event.preventDefault();

            const username = document.getElementById("ownerRegUsername").value.trim();
            const password = document.getElementById("ownerRegPassword").value;

            registerMessage.textContent = "Please wait...";
            registerMessage.style.color = "#38bdf8";

            api("/api/owner/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: username, password: password })
            })
                .then(function (result) {
                    if (result.data.success) {
                        registerMessage.textContent = "";
                        registerForm.reset();
                        if (result.data.admin) {
                            showDashboard(result.data.admin.username);
                        } else {
                            // Switch back to login tab.
                            ownerTabs.forEach(function (t) { t.classList.remove("active"); });
                            ownerTabs[0].classList.add("active");
                            registerForm.style.display = "none";
                            loginForm.style.display = "block";
                        }
                    } else {
                        registerMessage.textContent =
                            result.data.message || "Registration failed.";
                        registerMessage.style.color = "#ff6b6b";
                    }
                })
                .catch(function () {
                    registerMessage.textContent =
                        "Could not reach the database. Please refresh the page.";
                    registerMessage.style.color = "#ff6b6b";
                });
        });
    }

    // ---------- Logout ----------
    logoutBtn.addEventListener("click", function () {
        api("/api/admin/logout", { method: "POST" }).then(showLogin);
    });

    // ---------- Load bookings ----------
    function loadBookings() {
        const lodge = lodgeFilter.value;

        let url = "/api/owner/bookings";
        if (lodge) {
            url += "?lodge=" + encodeURIComponent(lodge);
        }

        api(url)
            .then(function (result) {
                if (result.status === 401) {
                    showLogin();
                    return;
                }

                if (!result.data.success) {
                    showToast(result.data.message || "Could not load requests.", true);
                    return;
                }

                allBookings = result.data.bookings;
                renderSummary(allBookings);
                renderTable(allBookings);
                fillLodgeFilter(allBookings);
            })
            .catch(function () {
                showToast("Could not reach the server.", true);
            });
    }

    // ---------- Summary numbers ----------
    function renderSummary(bookings) {
        const pending = bookings.filter(function (b) {
            return b.status === "Pending";
        }).length;

        const approved = bookings.filter(function (b) {
            return b.status === "Approved";
        }).length;

        document.getElementById("owTotal").textContent = bookings.length;
        document.getElementById("owPending").textContent = pending;
        document.getElementById("owApproved").textContent = approved;
    }

    // ---------- Lodge dropdown ----------
    function fillLodgeFilter(bookings) {
        const current = lodgeFilter.value;
        const names = [];

        bookings.forEach(function (booking) {
            if (booking.lodge_name && names.indexOf(booking.lodge_name) === -1) {
                names.push(booking.lodge_name);
            }
        });

        let html = '<option value="">All lodges</option>';

        names.sort().forEach(function (name) {
            html += '<option value="' + escapeHtml(name) + '">'
                + escapeHtml(name) + "</option>";
        });

        lodgeFilter.innerHTML = html;
        lodgeFilter.value = current;
    }

    // ---------- Bookings table ----------
    function renderTable(bookings) {
        if (!bookings.length) {
            bookingsBody.innerHTML =
                '<tr><td colspan="9" class="ow-empty">No booking requests yet.</td></tr>';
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
            html += "<td>" + escapeHtml(booking.room_type || "Any") + "</td>";
            html += "<td>" + formatDate(booking.visit_date) + "</td>";
            html += '<td><span class="ow-status '
                + String(booking.status || "Pending").toLowerCase() + '">'
                + escapeHtml(booking.status) + "</span></td>";

            html += "<td>" + actionsFor(booking) + "</td>";
            html += "</tr>";
        });

        bookingsBody.innerHTML = html;
    }

    function actionsFor(booking) {
        if (booking.status !== "Pending") {
            return '<span class="ow-empty">-</span>';
        }

        return '<button type="button" class="ow-action ow-approve" '
            + 'data-booking="' + escapeHtml(booking.booking_id) + '" '
            + 'data-status="Approved">Approve</button>'
            + '<button type="button" class="ow-action ow-reject" '
            + 'data-booking="' + escapeHtml(booking.booking_id) + '" '
            + 'data-status="Rejected">Reject</button>';
    }

    // ---------- Approve / reject ----------
    bookingsBody.addEventListener("click", function (event) {
        const button = event.target.closest(".ow-action");
        if (!button) return;

        const bookingId = button.dataset.booking;
        const status = button.dataset.status;

        button.disabled = true;

        api("/api/owner/update-status", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ booking_id: bookingId, status: status })
        })
            .then(function (result) {
                if (result.data.success) {
                    showToast(bookingId + " is now " + status + ".");
                    loadBookings();
                } else {
                    button.disabled = false;
                    showToast(result.data.message || "Update failed.", true);
                }
            })
            .catch(function () {
                button.disabled = false;
                showToast("Could not reach the server.", true);
            });
    });

    // ---------- Refresh + filter ----------
    refreshBtn.addEventListener("click", loadBookings);
    lodgeFilter.addEventListener("change", loadBookings);

});
