/* =====================================================================
   slogin.js
   Handles the Login / Register tabs and talks to the Flask API:
       POST /api/login
       POST /api/register
   ===================================================================== */

document.addEventListener("DOMContentLoaded", function () {

    // ---------- Conditional roll number by year ----------
    const yearSelect = document.getElementById("studentYear");
    const rollGroup = document.getElementById("rollGroup");
    const rollInput = document.getElementById("rollNumber");

    function updateRollField() {
        if (!yearSelect || !rollGroup || !rollInput) return;
        if (yearSelect.value === "1st Year") {
            rollGroup.style.display = "none";
            rollInput.value = "";
            rollInput.required = false;
        } else {
            rollGroup.style.display = "block";
            rollInput.required = true;
        }
    }

    if (yearSelect) {
        yearSelect.addEventListener("change", updateRollField);
        updateRollField();
    }

    // ---------- Tab switching ----------
    const tabs = document.querySelectorAll(".tab");
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");

    tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
            tabs.forEach(function (item) {
                item.classList.remove("active");
            });
            tab.classList.add("active");

            if (tab.dataset.tab === "register") {
                loginForm.classList.add("form-hidden");
                registerForm.classList.remove("form-hidden");
            } else {
                registerForm.classList.add("form-hidden");
                loginForm.classList.remove("form-hidden");
            }
        });
    });

    // ---------- Helper: show a message under a form ----------
    function showMessage(element, text, isSuccess) {
        element.textContent = text;
        element.style.color = isSuccess ? "#00ff88" : "#ff6b6b";
    }

    // ---------- Login ----------
    loginForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;
        const message = document.getElementById("loginMessage");

        showMessage(message, "Please wait...", true);

        fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, password: password })
        })
            .then(function (response) { return response.json(); })
            .then(function (data) {
                if (data.success) {
                    showMessage(message, "Login successful! Redirecting...", true);
                    setTimeout(function () {
                        window.location.href = "index.html";
                    }, 1000);
                } else {
                    showMessage(message, data.message || "Login failed.", false);
                }
            })
            .catch(function () {
                showMessage(
                    message,
                    "Could not reach the database. Please refresh and try again.",
                    false
                );
            });
    });

    // ---------- Register ----------
    registerForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const year = document.getElementById("studentYear").value;
        const rollValue = document.getElementById("rollNumber").value.trim();

        if (year !== "1st Year" && rollValue === "") {
            const message = document.getElementById("registerMessage");
            showMessage(message, "Roll Number is required for 2nd/3rd/4th year students.", false);
            return;
        }

        const nameValue = document.getElementById("studentName").value.trim();
        const emailValue = document.getElementById("registerEmail").value.trim();
        const passwordValue = document.getElementById("registerPassword").value;
        const regMessage = document.getElementById("registerMessage");
        const regErrors = [];
        if (nameValue.length < 3) {
            regErrors.push("Full name must be at least 3 characters.");
        }
        if (nameValue && !/^[a-zA-Z\s.]+$/.test(nameValue)) {
            regErrors.push("Full name can only contain letters, spaces and dots.");
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
            regErrors.push("Please enter a valid email address.");
        }
        if (passwordValue.length < 6) {
            regErrors.push("Password must be at least 6 characters long.");
        }
        if (year !== "1st Year" && rollValue && !/^[a-zA-Z0-9\-\/]+$/.test(rollValue)) {
            regErrors.push("Roll number format is invalid.");
        }
        if (regErrors.length) {
            showMessage(regMessage, regErrors.join(" "), false);
            return;
        }

        const student = {
            name: document.getElementById("studentName").value.trim(),
            year: year,
            roll_no: rollValue,
            email: document.getElementById("registerEmail").value.trim(),
            password: document.getElementById("registerPassword").value
        };

        const message = document.getElementById("registerMessage");

        showMessage(message, "Please wait...", true);

        fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(student)
        })
            .then(function (response) { return response.json(); })
            .then(function (data) {
                if (data.success) {
                    showMessage(
                        message,
                        "Account created successfully! Redirecting...",
                        true
                    );
                    setTimeout(function () {
                        window.location.href = "index.html";
                    }, 1200);
                } else {
                    showMessage(
                        message,
                        data.message || "Registration failed.",
                        false
                    );
                }
            })
            .catch(function () {
                showMessage(
                    message,
                    "Could not reach the database. Please refresh and try again.",
                    false
                );
            });
    });

});
