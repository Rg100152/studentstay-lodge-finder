/* =====================================================================
   booking.js
   Adds booking to every page.

   1. Lodge detail pages (Deepak.html, Naina.html, ...):
      shows the floating " Book Visit" button.

   2. Homepage and lodge list (index.html, lodges.html):
      adds a small "Book" button to every lodge card.

   Both open the same popup. The form sends the booking to the Flask API:
       POST /api/bookings
   ===================================================================== */

document.addEventListener("DOMContentLoaded", function () {
    // ---------- 1. Find the lodge name on this page ----------
    // Only lodge detail pages have a ".lodge-title" block. This check
    // stops the homepage <h1> ("Find the Best Lodge...") from being
    // used as a lodge name.
    const titleElement = document.querySelector(".lodge-title h1") || document.querySelector(".lodge-info h1");
    const detailLodgeName = titleElement ? titleElement.textContent.trim() : "";

    // ---------- 2. Load the popup stylesheet ----------
    if (!document.querySelector('link[href="css/booking.css"]')) {
        const styleLink = document.createElement("link");
        styleLink.rel = "stylesheet";
        styleLink.href = "css/booking.css";
        document.head.appendChild(styleLink);
    }

    // ---------- 3. Build the button + popup HTML ----------
    const wrapper = document.createElement("div");
    wrapper.innerHTML = `
        <div class="ssb-overlay" id="ssbOverlay">
            <div class="ssb-modal" role="dialog" aria-modal="true">
                <button type="button" class="ssb-close" id="ssbCloseBtn"
                        aria-label="Close"></button>

                <h2>Book a Visit</h2>
                <p class="ssb-lodge-name" id="ssbLodgeName">${detailLodgeName}</p>

                <form id="ssbForm">
                    <input type="hidden" id="ssbLodge" value="${detailLodgeName}">

                    <div class="ssb-field">
                        <label for="ssbName">Full Name</label>
                        <input type="text" id="ssbName" placeholder="Enter your full name" required>
                    </div>

                    <div class="ssb-field">
                        <label for="ssbRoll">University Roll Number</label>
                        <input type="text" id="ssbRoll" placeholder="Enter your roll number" required>
                    </div>

                    <div class="ssb-field">
                        <label for="ssbPhone">Phone Number</label>
                        <input type="tel" id="ssbPhone" placeholder="Enter your phone number"
                               pattern="[0-9+ ]{10,15}" required>
                    </div>

                    <div class="ssb-field">
                        <label for="ssbRoom">Room Type</label>
                        <select id="ssbRoom">
                            <option value="Any">Any</option>
                            <option value="Single Occupancy">Single Occupancy</option>
                            <option value="Double Occupancy">Double Occupancy</option>
                            <option value="Triple Occupancy">Triple Occupancy</option>
                            <option value="Flat">Flat</option>
                        </select>
                    </div>

                    <div class="ssb-field">
                        <label for="ssbDate">Visit Date</label>
                        <input type="date" id="ssbDate" required>
                    </div>

                    <div class="ssb-field">
                        <label for="ssbMessage">Message (optional)</label>
                        <textarea id="ssbMessage" placeholder="Any question for the lodge owner?"></textarea>
                    </div>

                    <div class="ssb-actions">
                        <button type="submit" class="ssb-submit" id="ssbSubmitBtn">Send Request</button>
                        <button type="button" class="ssb-cancel" id="ssbCancelBtn">Cancel</button>
                    </div>

                    <p class="ssb-message" id="ssbMessageBox"></p>
                </form>
            </div>
        </div>
    `;
    document.body.appendChild(wrapper);

    // Inject clean themed action buttons into the lodge details panel.
    if (detailLodgeName) {
        const lodgeTitle = document.querySelector(".lodge-title") || document.querySelector(".lodge-info");
        if (lodgeTitle && !document.getElementById("ssbOpenBtn")) {
            const actions = document.createElement("div");
            actions.className = "lodge-actions";

            const bookBtn = document.createElement("button");
            bookBtn.type = "button";
            bookBtn.id = "ssbOpenBtn";
            bookBtn.className = "btn-primary";
            bookBtn.textContent = "Book a Visit";
            actions.appendChild(bookBtn);

            const phoneSource = (document.querySelector(".owner-badge") && document.querySelector(".owner-badge").textContent) ||
                (document.querySelector(".lodge-title .sub") && document.querySelector(".lodge-title .sub").textContent) || "";
            const phoneMatch = phoneSource.match(/\d{10}/);
            if (phoneMatch) {
                const callLink = document.createElement("a");
                callLink.href = "tel:" + phoneMatch[0];
                callLink.className = "btn-outline";
                callLink.textContent = "Call Owner";
                actions.appendChild(callLink);
            }

            lodgeTitle.appendChild(actions);
        }
    }

    // ---------- 4. Get the elements ----------
    const overlay = document.getElementById("ssbOverlay");
    const openBtn = document.getElementById("ssbOpenBtn");
    const closeBtn = document.getElementById("ssbCloseBtn");
    const cancelBtn = document.getElementById("ssbCancelBtn");
    const form = document.getElementById("ssbForm");
    const dateInput = document.getElementById("ssbDate");
    const nameInput = document.getElementById("ssbName");
    const rollInput = document.getElementById("ssbRoll");
    const messageBox = document.getElementById("ssbMessageBox");
    const submitBtn = document.getElementById("ssbSubmitBtn");
    const lodgeInput = document.getElementById("ssbLodge");
    const lodgeLabel = document.getElementById("ssbLodgeName");
    const roomSelect = document.getElementById("ssbRoom");

    // Do not allow past dates in the date picker.
    const today = new Date().toISOString().split("T")[0];
    dateInput.min = today;

    function validateBookingForm(data) {
        const errors = [];
        const name = String(data.student_name || "").trim();
        if (name.length < 3) {
            errors.push("Full name must be at least 3 characters.");
        }
        if (name && !/^[a-zA-Z\s.]+$/.test(name)) {
            errors.push("Full name can only contain letters, spaces and dots.");
        }
        const phone = String(data.phone || "").trim();
        if (!/^[6-9]\d{9}$/.test(phone)) {
            errors.push("Enter a valid 10-digit Indian mobile number.");
        }
        if (!data.visit_date) {
            errors.push("Please select a visit date.");
        } else {
            const todayDate = new Date();
            todayDate.setHours(0, 0, 0, 0);
            const selected = new Date(data.visit_date);
            if (selected < todayDate) {
                errors.push("Visit date cannot be in the past.");
            }
        }
        const roll = String(data.roll_no || "").trim();
        if (roll && roll.toUpperCase() !== "N/A") {
            if (roll.length < 3) {
                errors.push("Roll number must be at least 3 characters.");
            }
            if (!/^[a-zA-Z0-9\-\/]+$/.test(roll)) {
                errors.push("Roll number format is invalid.");
            }
        }
        return errors;
    }

    // ---------- 5. Open / close the popup ----------
    function openPopup(lodgeName, roomType) {
        const name = (lodgeName || "").trim();

        lodgeInput.value = name;
        lodgeLabel.textContent = name;
        roomSelect.value = roomType || "Any";

        overlay.classList.add("ssb-show");
        messageBox.textContent = "";
        messageBox.className = "ssb-message";

        // If the student is logged in, fill the name automatically.
        fetch("/api/me")
            .then(function (response) { return response.json(); })
            .then(function (data) {
                if (data.student && data.student.name && !nameInput.value) {
                    nameInput.value = data.student.name;
                }
                if (data.student && data.student.roll_no && !rollInput.value) {
                    rollInput.value = data.student.roll_no;
                }
            })
            .catch(function () {
                // Not logged in, or the API is not running. Not a problem.
            });
    }

    function closePopup() {
        overlay.classList.remove("ssb-show");
    }

    if (openBtn) {
        openBtn.addEventListener("click", function (e) {
            if (e && e.preventDefault) e.preventDefault();
            openPopup(detailLodgeName, "Any");
        });
    }

    closeBtn.addEventListener("click", closePopup);
    cancelBtn.addEventListener("click", closePopup);

    overlay.addEventListener("click", function (event) {
        if (event.target === overlay) {
            closePopup();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closePopup();
        }
    });

    // ---------- 6. Add "Book" buttons to lodge cards ----------
    // Works on index.html and lodges.html. The lodge name is taken from
    // the card's <h3>, so no extra HTML edits are needed.
    document.querySelectorAll(".lodge-card").forEach(function (card) {
        const heading = card.querySelector("h3");
        const priceLine = card.querySelector(".price-line");

        if (!heading || !priceLine) return;

        const lodgeName = heading.textContent.trim();
        if (!lodgeName) return;

        let actions = priceLine.querySelector(".ssb-card-actions");

        if (!actions) {
            actions = document.createElement("div");
            actions.className = "ssb-card-actions";

            // Move the existing "View Details" button into the group.
            const detailsButton = priceLine.querySelector("button");
            if (detailsButton) {
                actions.appendChild(detailsButton);
            }
            priceLine.appendChild(actions);
        }

        if (actions.querySelector(".ssb-card-book")) return;

        const bookButton = document.createElement("button");
        bookButton.type = "button";
        bookButton.className = "ssb-card-book";
        bookButton.dataset.lodge = lodgeName;
        bookButton.textContent = "Book";

        actions.insertBefore(bookButton, actions.firstChild);
    });

    // One click listener handles every "Book" button.
    document.addEventListener("click", function (event) {
        const button = event.target.closest(".ssb-card-book");
        if (!button) return;

        openPopup(button.dataset.lodge, "Any");
    });

    // ---------- 7. Send the booking ----------
    form.addEventListener("submit", function (event) {
        event.preventDefault();

        const booking = {
            student_name: document.getElementById("ssbName").value.trim(),
            roll_no: document.getElementById("ssbRoll").value.trim(),
            phone: document.getElementById("ssbPhone").value.trim(),
            lodge_name: lodgeInput.value.trim(),
            room_type: roomSelect.value,
            visit_date: dateInput.value,
            message: document.getElementById("ssbMessage").value.trim()
        };

        if (!booking.lodge_name) {
            messageBox.textContent = "Please choose a lodge first.";
            messageBox.className = "ssb-message ssb-error";
            return;
        }

        const validationErrors = validateBookingForm(booking);
        if (validationErrors.length) {
            messageBox.textContent = validationErrors.join(" ");
            messageBox.className = "ssb-message ssb-error";
            return;
        }

        messageBox.textContent = "";
        messageBox.className = "ssb-message";
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";

        fetch("/api/bookings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(booking)
        })
            .then(function (response) { return response.json(); })
            .then(function (data) {
                if (data.success) {
                    messageBox.textContent = data.message;
                    messageBox.classList.add("ssb-success");

                    const currentLodge = lodgeInput.value;
                    form.reset();
                    dateInput.value = "";
                    lodgeInput.value = currentLodge;
                    lodgeLabel.textContent = currentLodge;

                    setTimeout(closePopup, 2500);
                } else {
                    messageBox.textContent = data.message || "Something went wrong.";
                    messageBox.classList.add("ssb-error");
                }
            })
            .catch(function () {
                messageBox.textContent =
                    "Could not reach the database. Please refresh the page.";
                messageBox.classList.add("ssb-error");
            })
            .finally(function () {
                submitBtn.disabled = false;
                submitBtn.textContent = "Send Request";
            });
    });
});
