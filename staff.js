
const SESSION_KEY = "fricium_session";
const PRODUCTS_KEY = "fricium_products";

function getProducts() {
    try {
        const products = JSON.parse(localStorage.getItem(PRODUCTS_KEY));
        return Array.isArray(products) ? products : [];
    } catch {
        return [];
    }
}

function getProductName(product) {
    return product.name || product.productName || "Unnamed Product";
}

function getCategory(product) {
    return product.category || "Uncategorized";
}

function getStock(product) {
    const value = product.stockQuantity ?? product.stock ?? product.quantity ?? 0;
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
}

function getMinimumStock(product) {
    const value = product.minimumStock ?? product.minStock ?? product.lowStockThreshold ?? 5;
    const number = Number(value);
    return Number.isFinite(number) ? number : 5;
}

function renderDashboard() {
    const products = getProducts();

    const lowStockProducts = products.filter(product =>
        getStock(product) <= getMinimumStock(product)
    );

    const totalStock = products.reduce(
        (total, product) => total + getStock(product),
        0
    );

    document.getElementById("totalProducts").textContent = products.length;
    document.getElementById("lowStockCount").textContent = lowStockProducts.length;
    document.getElementById("totalStock").textContent = totalStock;

    const table = document.getElementById("lowStockTable");

    if (lowStockProducts.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No low-stock products found.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = lowStockProducts.map(product => `
        <tr>
            <td>${escapeHTML(getProductName(product))}</td>
            <td>${escapeHTML(getCategory(product))}</td>
            <td>${getStock(product)}</td>
            <td>${getMinimumStock(product)}</td>
            <td><span class="status-low">Low Stock</span></td>
        </tr>
    `).join("");
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function loadStaffSession() {
    try {
        const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");

        if (session && session.name) {
            document.getElementById("staffName").textContent = session.name;
            document.querySelector(".avatar").textContent =
                session.name.trim().charAt(0).toUpperCase() || "S";
        }
    } catch (error) {
        console.error("Unable to load staff session:", error);
    }
}

document.addEventListener("DOMContentLoaded", function () {
    loadStaffSession();
    renderDashboard();

    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", function () {
            if (!confirm("Are you sure you want to log out?")) {
                return;
            }

            sessionStorage.removeItem(SESSION_KEY);
            window.location.replace("login.html");
        });
    }
});
