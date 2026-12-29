document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("heroSearch");
    const input = document.getElementById("heroSearchInput");

    if (form && input) {
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            const q = input.value.trim();
            if (q) {
                window.location.href = "lodges.html?q=" + encodeURIComponent(q);
            } else {
                window.location.href = "lodges.html";
            }
        });
    }

});