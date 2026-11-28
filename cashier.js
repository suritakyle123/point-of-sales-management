
const SESSION_KEY = "fricium_session";

let products = [];
let cart = [];
let lastReceipt = "";
let checkoutInProgress = false;

const money = amount => {
    return "₱" + Number(amount || 0).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};

function getElement(id) {
    return document.getElementById(id);
}

function getSession() {
    try {
        return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    } catch {
        return null;
    }
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function showMessage(message, type = "success") {
    const element = getElement("message");

    if (!element) return;

    element.textContent = message;
    element.className = `message ${type}`;
}

async function fetchJSON(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const text = await response.text();

    let data;

    try {
        data = JSON.parse(text);
    } catch {
        throw new Error(
            `Invalid response from ${url}: ${text.slice(0, 200)}`
        );
    }

    if (!response.ok) {
        throw new Error(
            data.message || data.error || `HTTP Error ${response.status}`
        );
    }

    return data;
}

/* LOAD PRODUCTS */

async function loadProducts() {
    const productList = getElement("productList");

    try {
        if (productList) {
            productList.innerHTML = "<p>Loading products...</p>";
        }

        const result = await fetchJSON("api/product.php");

        if (!Array.isArray(result)) {
            throw new Error("Invalid product data received from server.");
        }

        products = result.map(product => ({
            id: Number(product.id),
            name: String(product.product_name || ""),
            category: String(product.category || "Uncategorized"),
            sellingPrice: Number(product.selling_price || 0),
            stockQuantity: Number(product.stock_quantity || 0)
        }));

        renderProducts();

        if (products.length === 0) {
            showMessage("No products found in the database.", "error");
        }

    } catch (error) {
        console.error("Product loading error:", error);

        if (productList) {
            productList.innerHTML = `
                <p class="empty-message">Unable to load products.</p>
            `;
        }

        showMessage(error.message, "error");
    }
}

function renderProducts() {
    const productList = getElement("productList");

    if (!productList) return;

    const searchValue = (
        getElement("productSearch")?.value || ""
    ).toLowerCase().trim();

    const filteredProducts = products.filter(product =>
        product.name.toLowerCase().includes(searchValue) ||
        product.category.toLowerCase().includes(searchValue)
    );

    productList.innerHTML = "";

    if (filteredProducts.length === 0) {
        productList.innerHTML = `
            <p class="empty-message">No products available.</p>
        `;
        return;
    }

    filteredProducts.forEach(product => {
        const card = document.createElement("div");

        card.className = "product-card";

        card.innerHTML = `
            <h3>${escapeHTML(product.name)}</h3>
            <p class="category">${escapeHTML(product.category)}</p>
            <div class="product-price">${money(product.sellingPrice)}</div>
            <p class="stock-label">Available stock: ${product.stockQuantity}</p>

            <button
                type="button"
                ${product.stockQuantity <= 0 ? "disabled" : ""}
            >
                ${product.stockQuantity <= 0 ? "Out of Stock" : "Add to Cart"}
            </button>
        `;

        card.querySelector("button").addEventListener("click", () => {
            addToCart(product.id);
        });

        productList.appendChild(card);
    });
}

/* CART MANAGEMENT */

function addToCart(productId) {
    const product = products.find(
        item => item.id === Number(productId)
    );

    if (!product) return;

    const existingItem = cart.find(
        item => item.id === product.id
    );

    const currentQuantity = existingItem
        ? existingItem.quantity
        : 0;

    if (currentQuantity >= product.stockQuantity) {
        showMessage("Not enough stock available.", "error");
        return;
    }

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.sellingPrice,
            quantity: 1
        });
    }

    renderCart();
    showMessage(`${product.name} added to cart.`);
}

function updateCartQuantity(productId, quantity) {
    const item = cart.find(
        item => item.id === Number(productId)
    );

    const product = products.find(
        item => item.id === Number(productId)
    );

    if (!item || !product) return;

    quantity = Number(quantity);

    if (quantity <= 0) {
        removeFromCart(productId);
        return;
    }

    if (quantity > product.stockQuantity) {
        showMessage("Not enough stock available.", "error");
        return;
    }

    item.quantity = quantity;
    renderCart();
}

function removeFromCart(productId) {
    cart = cart.filter(
        item => item.id !== Number(productId)
    );

    renderCart();
}

function getCartTotal() {
    return cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );
}

function renderCart() {
    const cartList = getElement("cartList");

    if (!cartList) return;

    cartList.innerHTML = "";

    if (cart.length === 0) {
        cartList.innerHTML = `
            <div class="empty-cart">Your cart is currently empty.</div>
        `;
    }

    cart.forEach(item => {
        const row = document.createElement("div");

        row.className = "cart-item";

        row.innerHTML = `
            <div class="cart-item-info">
                <strong>${escapeHTML(item.name)}</strong>
                <p>${money(item.price)} each</p>

                <div class="cart-item-bottom">
                    <div class="cart-item-controls">
                        <button type="button" class="minus-btn">−</button>
                        <span>${item.quantity}</span>
                        <button type="button" class="plus-btn">+</button>
                        <button type="button" class="remove-btn" title="Remove item">×</button>
                    </div>

                    <strong class="cart-item-total">
                        ${money(item.price * item.quantity)}
                    </strong>
                </div>
            </div>
        `;

        row.querySelector(".minus-btn").addEventListener("click", () => {
            updateCartQuantity(item.id, item.quantity - 1);
        });

        row.querySelector(".plus-btn").addEventListener("click", () => {
            updateCartQuantity(item.id, item.quantity + 1);
        });

        row.querySelector(".remove-btn").addEventListener("click", () => {
            removeFromCart(item.id);
        });

        cartList.appendChild(row);
    });

    const total = getCartTotal();

    if (getElement("totalAmount")) {
        getElement("totalAmount").textContent = money(total);
    }

    calculateChange();
}

/* PAYMENT */

function calculateChange() {
    const amountPaid = Number(
        getElement("amountPaid")?.value || 0
    );

    const total = getCartTotal();
    const change = amountPaid - total;

    if (getElement("changeAmount")) {
        getElement("changeAmount").textContent = money(
            change > 0 ? change : 0
        );
    }
}

/* RECEIPT GENERATOR */

function generateReceiptHTML(receiptData) {
    const {
        receiptNumber,
        date,
        cashier,
        items,
        total,
        paymentMethod,
        amountPaid,
        change
    } = receiptData;

    const receiptDate = date.toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });

    const receiptTime = date.toLocaleTimeString("en-PH", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    });

    const itemRows = items.map(item => `
        <div class="receipt-item">
            <div class="receipt-item-name">
                <strong>${escapeHTML(item.name)}</strong>
                <small>${item.quantity} × ${money(item.price)}</small>
            </div>

            <strong class="receipt-item-price">
                ${money(item.price * item.quantity)}
            </strong>
        </div>
    `).join("");

    return `
        <div class="receipt-header">
            <div class="receipt-logo">FAZBEAR</div>
            <div class="receipt-subtitle">INVENTORY MANAGEMENT SYSTEM</div>
            <div class="receipt-title">SALES RECEIPT</div>
            <div class="receipt-paid">PAID</div>
        </div>

        <div class="receipt-details">
            <div>
                <span>Receipt No.</span>
                <strong>#${escapeHTML(receiptNumber)}</strong>
            </div>

            <div>
                <span>Date</span>
                <strong>${escapeHTML(receiptDate)}</strong>
            </div>

            <div>
                <span>Time</span>
                <strong>${escapeHTML(receiptTime)}</strong>
            </div>

            <div>
                <span>Cashier</span>
                <strong>${escapeHTML(cashier)}</strong>
            </div>
        </div>

        <div class="receipt-items">
            <div class="receipt-section-title">PURCHASE DETAILS</div>
            ${itemRows}
        </div>

        <div class="receipt-total">
            <div class="receipt-grand-total">
                <span>TOTAL</span>
                <strong>${money(total)}</strong>
            </div>
        </div>

        <div class="receipt-payment">
            <div class="receipt-section-title">PAYMENT INFORMATION</div>

            <div>
                <span>Payment Method</span>
                <strong>${escapeHTML(paymentMethod)}</strong>
            </div>

            <div>
                <span>Amount Paid</span>
                <strong>${money(amountPaid)}</strong>
            </div>

            <div>
                <span>Change</span>
                <strong>${money(change)}</strong>
            </div>
        </div>

        <div class="receipt-footer">
            <strong>THANK YOU FOR YOUR PURCHASE!</strong>
            <p>Please come again.</p>
            <small>FAZBEAR Inventory Management System</small>
        </div>
    `;
}

function showReceipt(receiptHTML) {
    const receipt = getElement("receipt");
    const receiptPanel = getElement("receiptPanel");

    if (!receipt) return;

    receipt.innerHTML = receiptHTML;

    if (receiptPanel) {
        receiptPanel.style.display = "block";
        receiptPanel.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

/* CHECKOUT */

async function checkout() {
    if (checkoutInProgress) return;

    if (cart.length === 0) {
        showMessage("Please add products to your cart.", "error");
        return;
    }

    const total = getCartTotal();

    const amountPaid = Number(
        getElement("amountPaid")?.value || 0
    );

    const paymentMethod =
        getElement("paymentMethod")?.value || "Cash";

    if (!Number.isFinite(amountPaid) || amountPaid < total) {
        showMessage("Insufficient payment amount.", "error");
        return;
    }

    const session = getSession();

    const cashierName =
        session?.name ||
        session?.username ||
        "Cashier";

    const completedCart = cart.map(item => ({
        ...item
    }));

    checkoutInProgress = true;

    const checkoutButton = getElement("checkoutBtn");

    if (checkoutButton) {
        checkoutButton.disabled = true;
        checkoutButton.textContent = "Processing...";
    }

    try {
        const result = await fetchJSON("api/checkout.php", {
            method: "POST",
            body: JSON.stringify({
                items: cart.map(item => ({
                    product_id: item.id,
                    quantity: item.quantity,
                    price: item.price
                })),
                payment_method: paymentMethod,
                payment_amount: amountPaid,
                cashier: cashierName
            })
        });

        if (result.success === false) {
            throw new Error(result.message || "Checkout failed.");
        }

        const receiptNumber =
            result.receipt_number ||
            result.transaction_id ||
            result.sale_id ||
            "Completed";

        const receiptData = {
            receiptNumber,
            date: new Date(),
            cashier: cashierName,
            items: completedCart,
            total,
            paymentMethod,
            amountPaid,
            change: amountPaid - total
        };

        lastReceipt = generateReceiptHTML(receiptData);

        showReceipt(lastReceipt);

        cart = [];
        renderCart();

        if (getElement("amountPaid")) {
            getElement("amountPaid").value = "";
        }

        await loadProducts();
        await loadSummaryAndHistory();

        showMessage("Transaction completed successfully.");

    } catch (error) {
        console.error("Checkout error:", error);
        showMessage(error.message, "error");

    } finally {
        checkoutInProgress = false;

        if (checkoutButton) {
            checkoutButton.disabled = false;
            checkoutButton.textContent = "Complete Sale";
        }
    }
}

/* PRINT RECEIPT */

function printReceipt() {
    if (!lastReceipt) {
        showMessage("No receipt available.", "error");
        return;
    }

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        showMessage("Please allow pop-ups to print the receipt.", "error");
        return;
    }

    printWindow.document.open();

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>FAZBEAR Sales Receipt</title>

            <style>
                @page {
                    size: 80mm auto;
                    margin: 3mm;
                }

                * {
                    box-sizing: border-box;
                }

                html,
                body {
                    width: 74mm;
                    margin: 0 auto;
                    padding: 0;
                    background: white;
                    color: #222;
                    font-family: "Courier New", monospace;
                    font-size: 11px;
                    line-height: 1.45;
                }

                .receipt-content {
                    width: 100%;
                    padding: 0;
                    margin: 0;
                    background: white;
                }

                .receipt-header {
                    text-align: center;
                    padding-bottom: 15px;
                    border-bottom: 1px dashed #888;
                }

                .receipt-logo {
                    font-family: Arial, sans-serif;
                    font-size: 25px;
                    font-weight: 900;
                    letter-spacing: 3px;
                    color: black;
                }

                .receipt-subtitle {
                    font-size: 8px;
                    letter-spacing: 0.5px;
                    margin-top: 3px;
                }

                .receipt-title {
                    font-weight: bold;
                    margin-top: 12px;
                }

                .receipt-paid {
                    display: inline-block;
                    border: 1px solid black;
                    padding: 3px 12px;
                    margin-top: 7px;
                    font-weight: bold;
                    font-size: 10px;
                }

                .receipt-details,
                .receipt-payment {
                    padding: 12px 0;
                    border-bottom: 1px dashed #888;
                }

                .receipt-details div,
                .receipt-payment div {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    gap: 8px;
                    margin: 6px 0;
                }

                .receipt-details span,
                .receipt-payment span {
                    flex: 1;
                }

                .receipt-details strong,
                .receipt-payment strong {
                    text-align: right;
                    max-width: 60%;
                    overflow-wrap: anywhere;
                }

                .receipt-items {
                    padding: 13px 0;
                    border-bottom: 1px dashed #888;
                }

                .receipt-section-title {
                    font-weight: bold;
                    margin-bottom: 12px;
                }

                .receipt-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    gap: 8px;
                    margin: 10px 0;
                }

                .receipt-item-name {
                    flex: 1;
                    min-width: 0;
                    overflow-wrap: anywhere;
                }

                .receipt-item-name strong,
                .receipt-item-name small {
                    display: block;
                }

                .receipt-item-name small {
                    font-size: 9px;
                    margin-top: 3px;
                }

                .receipt-item-price {
                    white-space: nowrap;
                    text-align: right;
                }

                .receipt-total {
                    padding: 14px 0;
                    border-bottom: 1px dashed #888;
                }

                .receipt-grand-total {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 8px;
                    font-size: 16px;
                    font-weight: bold;
                }

                .receipt-grand-total strong {
                    font-size: 18px;
                }

                .receipt-footer {
                    text-align: center;
                    padding: 18px 0 5px;
                }

                .receipt-footer strong {
                    display: block;
                    font-size: 10px;
                    margin-bottom: 7px;
                }

                .receipt-footer p {
                    font-size: 9px;
                    margin-bottom: 8px;
                }

                .receipt-footer small {
                    font-size: 8px;
                }

                @media screen {
                    body {
                        padding: 15px 0;
                    }
                }
            </style>
        </head>

        <body>
            <div class="receipt-content">
                ${lastReceipt}
            </div>

            <script>
                window.onload = function() {
                    window.focus();
                    window.print();
                };
            <\/script>
        </body>
        </html>
    `);

    printWindow.document.close();
}

/* TRANSACTION HISTORY */

async function loadSummaryAndHistory() {
    try {
        const result = await fetchJSON("api/transactions.php");

        const transactions = Array.isArray(result)
            ? result
            : (result.transactions || result.data || []);

        renderTransactionHistory(transactions);

        if (getElement("todayTransactions")) {
            getElement("todayTransactions").textContent =
                result.todayTransactions ?? transactions.length;
        }

        if (getElement("todaySales")) {
            getElement("todaySales").textContent =
                money(result.todaySales ?? 0);
        }

    } catch (error) {
        console.error("Transaction history error:", error);
    }
}

function renderTransactionHistory(transactions) {
    const historyBody = getElement("historyBody");

    if (!historyBody) return;

    historyBody.innerHTML = "";

    if (!Array.isArray(transactions) || transactions.length === 0) {
        historyBody.innerHTML = `
            <tr>
                <td colspan="5">No transactions found.</td>
            </tr>
        `;
        return;
    }

    transactions.forEach(transaction => {
        const row = document.createElement("tr");

        const transactionId =
            transaction.id || transaction.sale_id || "";

        const transactionDate =
            transaction.sale_date || transaction.created_at || "";

        const formattedDate = transactionDate
            ? new Date(transactionDate.replace(" ", "T")).toLocaleString("en-PH", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true
            })
            : "—";

        const payment =
            transaction.payment_method || "—";

        const items = Array.isArray(transaction.items)
            ? transaction.items.map(item => {
                const productName =
                    item.product_name || item.name || "Product";

                const quantity =
                    Number(item.quantity || 0);

                return `${productName} × ${quantity}`;
            }).join(", ")
            : (transaction.items || transaction.item_count || "—");

        const total =
            transaction.total_amount ?? transaction.total ?? 0;

        row.innerHTML = `
            <td>${escapeHTML(transactionId)}</td>
            <td>${escapeHTML(formattedDate)}</td>
            <td>${escapeHTML(payment)}</td>
            <td>${escapeHTML(items)}</td>
            <td>${money(total)}</td>
        `;

        historyBody.appendChild(row);
    });
}

/* LOGOUT */

async function logout() {
    try {
        await fetchJSON("api/logout.php", {
            method: "POST"
        });
    } catch (error) {
        console.warn("Logout request:", error.message);
    }

    sessionStorage.removeItem(SESSION_KEY);
    window.location.replace("login.html");
}

/* INITIALIZE */

function initializeCashier() {
    const session = getSession();

    if (getElement("cashierName")) {
        getElement("cashierName").textContent =
            session?.name ||
            session?.username ||
            "Cashier";
    }

    getElement("productSearch")?.addEventListener(
        "input",
        renderProducts
    );

    getElement("amountPaid")?.addEventListener(
        "input",
        calculateChange
    );

    getElement("checkoutBtn")?.addEventListener(
        "click",
        checkout
    );

    getElement("printReceiptBtn")?.addEventListener(
        "click",
        printReceipt
    );

    getElement("logoutBtn")?.addEventListener(
        "click",
        logout
    );

    renderCart();
    loadProducts();
    loadSummaryAndHistory();
}

document.addEventListener(
    "DOMContentLoaded",
    initializeCashier
);
