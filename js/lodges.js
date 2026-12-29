document.addEventListener("DOMContentLoaded", function () {

    const params = new URLSearchParams(window.location.search);

    const q = params.get("q");
    const maxRentParam = params.get("maxRent");
    const roomTypeParam = params.get("roomType");

    const searchInput = document.getElementById("lodgeSearch");
    const suggestions = document.getElementById("lodgeSuggestions");
    const cards = Array.from(document.querySelectorAll(".lodge-card"));

    function getPrices(card) {
        return ["single", "double", "triple", "flat"]
            .map(function (key) { return Number(card.dataset[key]); })
            .filter(function (n) { return n > 0; });
    }

    function cardName(card) {
        const h = card.querySelector("h3");
        return h ? h.textContent.trim() : "";
    }

    function matches(card, query) {
        if (!query) return true;
        const needle = query.toLowerCase().trim();
        const name = cardName(card).toLowerCase();
        if (name.includes(needle)) return true;

        const num = Number(needle);
        if (!isNaN(num) && needle !== "") {
            const prices = getPrices(card);
            // similar rent: within 500 of the typed price
            if (prices.some(function (p) { return Math.abs(p - num) <= 500; })) {
                return true;
            }
            // also show affordable lodges under the typed price
            if (prices.some(function (p) { return p <= num; })) {
                return true;
            }
        }
        return false;
    }

    function applyFilter(query) {
        cards.forEach(function (card) {
            card.style.display = matches(card, query) ? "" : "none";
        });
    }

    function showSuggestions(query) {
        if (!suggestions) return;
        suggestions.innerHTML = "";
        if (!query) {
            suggestions.style.display = "none";
            return;
        }
        const needle = query.toLowerCase().trim();
        const matched = cards.filter(function (card) {
            return matches(card, query);
        }).map(cardName).filter(Boolean);

        if (!matched.length) {
            suggestions.style.display = "none";
            return;
        }

        matched.slice(0, 8).forEach(function (name) {
            const li = document.createElement("li");
            li.textContent = name;
            li.addEventListener("click", function () {
                if (searchInput) searchInput.value = name;
                applyFilter(name);
                suggestions.style.display = "none";
            });
            suggestions.appendChild(li);
        });
        suggestions.style.display = "block";
    }

    if (searchInput) {
        // prefill from ?q=
        if (q) {
            searchInput.value = q;
        }
        applyFilter(searchInput.value);

        searchInput.addEventListener("input", function () {
            applyFilter(searchInput.value);
            showSuggestions(searchInput.value);
        });

        document.addEventListener("click", function (e) {
            if (suggestions && !suggestions.contains(e.target) && e.target !== searchInput) {
                suggestions.style.display = "none";
            }
        });
    }

    // existing maxRent/roomType filtering
    if (maxRentParam && roomTypeParam) {
        const maxRent = Number(maxRentParam);
        const roomType = roomTypeParam.toLowerCase();

        cards.forEach(function (card) {
            let price = 0;

            if (roomType === "single") {
                price = Number(card.dataset.single);
            } else if (roomType === "double") {
                price = Number(card.dataset.double);
            } else if (roomType === "triple") {
                price = Number(card.dataset.triple);
            } else if (roomType === "flat") {
                price = Number(card.dataset.flat);
            } else if (roomType === "any") {
                const single = Number(card.dataset.single);
                const double = Number(card.dataset.double);
                const triple = Number(card.dataset.triple);
                const flat = Number(card.dataset.flat);

                const match =
                    (single > 0 && single <= maxRent) ||
                    (double > 0 && double <= maxRent) ||
                    (triple > 0 && triple <= maxRent) ||
                    (flat > 0 && flat <= maxRent);

                card.style.display = match ? "" : "none";
                return;
            }

            if (price > 0 && price <= maxRent) {
                card.style.display = "";
            } else {
                card.style.display = "none";
            }
        });
    } else if (!searchInput || !searchInput.value) {
        cards.forEach(function (card) {
            card.style.display = "";
        });
    }

});