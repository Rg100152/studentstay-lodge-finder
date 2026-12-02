/* =====================================================================
   database.js
   Shows the live SQLite tables and runs custom SQL queries via Flask.
   ===================================================================== */

document.addEventListener("DOMContentLoaded", function () {

    const studentsBody = document.getElementById("dbStudentsBody");
    const bookingsBody = document.getElementById("dbBookingsBody");
    const sqlInput = document.getElementById("dbSqlInput");
    const sqlOutput = document.getElementById("dbSqlOutput");
    const runBtn = document.getElementById("dbRunSql");
    const exportBtn = document.getElementById("dbExport");
    const importBtn = document.getElementById("dbImport");
    const importFile = document.getElementById("dbImportFile");
    const resetBtn = document.getElementById("dbReset");

    function escapeHtml(value) {
        return String(value === null || value === undefined ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function renderTable(tbody, rows) {
        if (!rows || !rows.length) {
            tbody.innerHTML = '<tr><td colspan="20" class="empty-row">No records yet.</td></tr>';
            return;
        }
        const columns = Object.keys(rows[0]);
        let html = "<tr>";
        columns.forEach(function (column) {
            html += "<th>" + escapeHtml(column) + "</th>";
        });
        html += "</tr>";
        rows.forEach(function (row) {
            html += "<tr>";
            columns.forEach(function (column) {
                html += "<td>" + escapeHtml(row[column]) + "</td>";
            });
            html += "</tr>";
        });
        tbody.innerHTML = html;
    }

    async function loadTables() {
        try {
            const sr = await fetch("/api/admin/students", { credentials: "include" });
            const sd = await sr.json();
            if (sd.success) renderTable(studentsBody, sd.students);
            const br = await fetch("/api/admin/bookings", { credentials: "include" });
            const bd = await br.json();
            if (bd.success) renderTable(bookingsBody, bd.bookings);
        } catch (error) {
            sqlOutput.textContent = error.message;
        }
    }

    async function runQuery() {
        const sql = sqlInput.value.trim();
        if (!sql) {
            sqlOutput.textContent = "Please type a SQL query.";
            return;
        }
        try {
            const r = await fetch("/api/sql", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ sql: sql })
            });
            const data = await r.json();
            if (!data.success) {
                sqlOutput.textContent = data.message || "Error";
                return;
            }
            if (data.rows) {
                const cols = data.columns;
                let html = "<table border='1' cellpadding='4'><tr>";
                cols.forEach(function (c) { html += "<th>" + escapeHtml(c) + "</th>"; });
                html += "</tr>";
                data.rows.forEach(function (row) {
                    html += "<tr>";
                    cols.forEach(function (c) { html += "<td>" + escapeHtml(row[c]) + "</td>"; });
                    html += "</tr>";
                });
                html += "</table>";
                sqlOutput.innerHTML = html;
            } else {
                sqlOutput.textContent = data.message || "Query executed.";
            }
            loadTables();
        } catch (error) {
            sqlOutput.textContent = error.message;
        }
    }

    if (runBtn) runBtn.addEventListener("click", runQuery);

    if (exportBtn) {
        exportBtn.addEventListener("click", async function () {
            const r = await fetch("/api/export", { credentials: "include" });
            const text = await r.text();
            const blob = new Blob([text], { type: "text/plain" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "studentstay.sql";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        });
    }

    if (importBtn && importFile) {
        importBtn.addEventListener("click", function () { importFile.click(); });
        importFile.addEventListener("change", async function () {
            if (!importFile.files || !importFile.files[0]) return;
            const reader = new FileReader();
            reader.onload = async function () {
                try {
                    const r = await fetch("/api/sql", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({ sql: String(reader.result || "") })
                    });
                    const data = await r.json();
                    sqlOutput.textContent = data.success ? "Database imported." : (data.message || "Import failed.");
                    loadTables();
                } catch (error) {
                    sqlOutput.textContent = error.message;
                }
            };
            reader.readAsText(importFile.files[0]);
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener("click", function () {
            if (!confirm("Reset the database? This cannot be undone.")) return;
            alert("Reset not supported in server mode. Delete database/studentstay.db and restart.");
        });
    }

    loadTables();
});