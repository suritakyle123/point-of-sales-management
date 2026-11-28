let transactions = [];
let filteredTransactions = [];

const peso = (value) =>
    "₱" + Number(value || 0).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function getReceiptId(transaction) {
    return transaction.id ?? "";
}

function getDate(transaction) {
    return transaction.sale_date || "";
}

function getCashier(transaction) {
    return transaction.cashier_name || "Unknown";
}

function getTotal(transaction) {
    return transaction.total_amount || 0;
}

function formatDate(value) {
    if (!value) return "N/A";

    const date = new Date(value.replace(" ", "T"));

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString("en-PH");
}

async function loadTransactions() {
    const table = document.getElementById("historyTable");

    table.innerHTML = `
        <tr>
            <td colspan="6" class="message">Loading transactions...</td>
        </tr>
    `;

    try {
        const response = await fetch("api/transactions.php", {
            method: "GET",
            credentials: "same-origin",
            headers: {
                "Accept": "application/json"
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load transactions.");
        }

        transactions = Array.isArray(data.transactions)
            ? data.transactions
            : [];

        document.getElementById("totalTransactions").textContent =
            data.totalTransactions ?? transactions.length;

        document.getElementById("totalSales").textContent =
            peso(data.totalSales);

        document.getElementById("todayTransactions").textContent =
            data.todayTransactions ?? 0;

        renderTransactions();

    } catch (error) {
        console.error("Cashier history error:", error);

        table.innerHTML = `
            <tr>
                <td colspan="6" class="message">
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}

function renderTransactions() {
    const table = document.getElementById("historyTable");

    const search = document.getElementById("searchInput")
        .value.trim().toLowerCase();

    const selectedDate = document.getElementById("dateFilter").value;

    filteredTransactions = transactions.filter(transaction => {
        const receipt = String(getReceiptId(transaction)).toLowerCase();
        const cashier = getCashier(transaction).toLowerCase();
        const date = getDate(transaction);

        const matchesSearch =
            receipt.includes(search) || cashier.includes(search);

        const matchesDate =
            !selectedDate || date.substring(0, 10) === selectedDate;

        return matchesSearch && matchesDate;
    });

    if (filteredTransactions.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="message">
                    No transactions found.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = filteredTransactions.map((transaction, index) => `
        <tr>
            <td>#${escapeHTML(getReceiptId(transaction))}</td>
            <td>${escapeHTML(formatDate(getDate(transaction)))}</td>
            <td>${escapeHTML(getCashier(transaction))}</td>
            <td>${escapeHTML(transaction.payment_method || "Cash")}</td>
            <td>${peso(getTotal(transaction))}</td>
            <td>
                <button class="view-btn" data-index="${index}">
                    View Receipt
                </button>
            </td>
        </tr>
    `).join("");

    table.querySelectorAll(".view-btn").forEach(button => {
        button.addEventListener("click", () => {
            viewReceipt(Number(button.dataset.index));
        });
    });
}

function viewReceipt(index) {
    const transaction = filteredTransactions[index];

    if (!transaction) return;

    const items = Array.isArray(transaction.items)
        ? transaction.items
        : [];

    document.getElementById("receiptDetails").innerHTML = `
        <div class="receipt-line">
            <span>Receipt No.</span>
            <span>#${escapeHTML(getReceiptId(transaction))}</span>
        </div>

        <div class="receipt-line">
            <span>Date</span>
            <span>${escapeHTML(formatDate(getDate(transaction)))}</span>
        </div>

        <div class="receipt-line">
            <span>Cashier</span>
            <span>${escapeHTML(getCashier(transaction))}</span>
        </div>

        <div class="receipt-line">
            <span>Payment</span>
            <span>${escapeHTML(transaction.payment_method || "Cash")}</span>
        </div>
    `;

    if (items.length === 0) {
        document.getElementById("receiptItems").innerHTML =
            "<p>There are no item details for this receipt.</p>";
    } else {
        document.getElementById("receiptItems").innerHTML =
            items.map(item => `
                <div class="receipt-line">
                    <span>
                        ${escapeHTML(item.product_name)}
                        × ${Number(item.quantity)}
                    </span>
                    <span>${peso(item.subtotal)}</span>
                </div>
            `).join("");
    }

    document.getElementById("receiptTotals").innerHTML = `
        <div class="receipt-line receipt-total">
            <span>Total</span>
            <span>${peso(transaction.total_amount)}</span>
        </div>

        <div class="receipt-line">
            <span>Amount Paid</span>
            <span>${peso(transaction.payment_amount)}</span>
        </div>

        <div class="receipt-line">
            <span>Change</span>
            <span>${peso(transaction.change_amount)}</span>
        </div>
    `;

    document.getElementById("receiptModal").style.display = "flex";
}

function closeReceipt() {
    document.getElementById("receiptModal").style.display = "none";
}

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("searchInput")
        .addEventListener("input", renderTransactions);

    document.getElementById("dateFilter")
        .addEventListener("change", renderTransactions);

    document.getElementById("closeReceiptBtn")
        .addEventListener("click", closeReceipt);

    document.getElementById("printReceiptBtn")
        .addEventListener("click", () => window.print());

    document.getElementById("receiptModal")
        .addEventListener("click", event => {
            if (event.target.id === "receiptModal") {
                closeReceipt();
            }
        });

    loadTransactions();
});