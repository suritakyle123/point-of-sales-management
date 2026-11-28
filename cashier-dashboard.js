
const API_URL = "api/transactions.php";

document.addEventListener("DOMContentLoaded", () => {
    loadCashierName();
    loadDashboard();

    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", logout);
    }
});

// DISPLAY CASHIER NAME
function loadCashierName() {
    const cashierName = document.getElementById("cashierName");
    const welcomeName = document.getElementById("welcomeName");

    let name = "Cashier";

    try {
        const session = JSON.parse(
            sessionStorage.getItem("fricium_session") || "{}"
        );

        name =
            session.full_name ||
            session.name ||
            session.username ||
            session.user?.full_name ||
            session.user?.name ||
            session.user?.username ||
            "Cashier";

    } catch (error) {
        console.error("Unable to read cashier session:", error);
    }

    if (cashierName) cashierName.textContent = name;
    if (welcomeName) welcomeName.textContent = name;
}

// LOAD DASHBOARD DATA
async function loadDashboard() {
    const historyBody = document.getElementById("historyBody");

    try {
        const response = await fetch(API_URL, {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store"
        });

        const data = await response.json();

        if (!response.ok || data.success === false) {
            throw new Error(
                data.message || "Unable to load transactions."
            );
        }

        const todaySales = Number(data.todaySales ?? 0);
        const todayTransactions = Number(data.todayTransactions ?? 0);

        const salesElement = document.getElementById("todaySales");
        const transactionsElement = document.getElementById("todayTransactions");

        if (salesElement) {
            salesElement.textContent = formatCurrency(todaySales);
        }

        if (transactionsElement) {
            transactionsElement.textContent =
                todayTransactions.toLocaleString();
        }

        const transactions = Array.isArray(data.transactions)
            ? data.transactions
            : [];

        displayTransactions(transactions);

        const lastUpdated = document.getElementById("lastUpdated");

        if (lastUpdated) {
            lastUpdated.textContent =
                "Updated " + new Date().toLocaleTimeString("en-PH", {
                    hour: "2-digit",
                    minute: "2-digit"
                });
        }

    } catch (error) {
        console.error("Dashboard error:", error);

        const salesElement = document.getElementById("todaySales");
        const transactionsElement = document.getElementById("todayTransactions");
        const lastUpdated = document.getElementById("lastUpdated");

        if (salesElement) salesElement.textContent = "₱0.00";
        if (transactionsElement) transactionsElement.textContent = "0";

        if (historyBody) {
            historyBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        Unable to load transactions. Please refresh the page.
                    </td>
                </tr>
            `;
        }

        if (lastUpdated) {
            lastUpdated.textContent = "Update failed";
        }
    }
}

// DISPLAY TRANSACTIONS
function displayTransactions(transactions) {
    const historyBody = document.getElementById("historyBody");

    if (!historyBody) return;

    if (!transactions.length) {
        historyBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    No transactions found yet.
                </td>
            </tr>
        `;
        return;
    }

    historyBody.innerHTML = "";

    transactions.slice(0, 10).forEach(transaction => {
        const id =
            transaction.transaction_id ??
            transaction.id ??
            "N/A";

        // API uses sale_date
        const date =
            transaction.sale_date ??
            transaction.created_at ??
            transaction.transaction_date ??
            transaction.date ??
            null;

        const payment =
            transaction.payment_method ??
            transaction.payment ??
            "N/A";

        const items =
            transaction.items_count ??
            transaction.total_items ??
            transaction.item_count ??
            transaction.items?.length ??
            0;

        const total = Number(
            transaction.total_amount ??
            transaction.total ??
            transaction.grand_total ??
            0
        );

        const row = document.createElement("tr");

        const values = [
            id,
            formatDate(date),
            payment,
            items,
            formatCurrency(total)
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const statusCell = document.createElement("td");
        const status = document.createElement("span");

        status.className = "status";
        status.textContent = transaction.status || "Completed";

        statusCell.appendChild(status);
        row.appendChild(statusCell);

        historyBody.appendChild(row);
    });
}

// FORMAT CURRENCY
function formatCurrency(amount) {
    return "₱" + Number(amount || 0).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// FORMAT DATE AND TIME
function formatDate(value) {
    if (!value || value === "N/A") return "N/A";

    // Handle MySQL datetime format: YYYY-MM-DD HH:MM:SS
    const normalizedValue = String(value).trim().replace(" ", "T");

    const date = new Date(normalizedValue);

    if (isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

// LOGOUT
let isLoggingOut = false;

async function logout() {
    if (isLoggingOut) return;

    isLoggingOut = true;

    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.disabled = true;
        logoutBtn.textContent = "Logging out...";
    }

    try {
        const response = await fetch("api/logout.php", {
            method: "POST",
            credentials: "same-origin",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Server logout failed.");
        }

        sessionStorage.removeItem("fricium_session");
        localStorage.removeItem("fricium_session");

        window.location.replace("login.html");

    } catch (error) {
        console.error("Logout error:", error);

        alert("Unable to log out. Please try again.");

        isLoggingOut = false;

        if (logoutBtn) {
            logoutBtn.disabled = false;
            logoutBtn.textContent = "Logout";
        }
    }
}
