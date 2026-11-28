
document.addEventListener("DOMContentLoaded", () => {
    const API_PRODUCTS = "/capstone/api/product.php";
    const API_STOCK = "/capstone/api/stock-in.php";

    const form = document.getElementById("stockInForm");
    const productSelect = document.getElementById("stockProduct");
    const dateInput = document.getElementById("stockDate");
    const quantityInput = document.getElementById("stockQuantity");
    const currentStock = document.getElementById("currentStock");
    const resultingStock = document.getElementById("resultingStock");
    const supplierInput = document.getElementById("supplier");
    const referenceInput = document.getElementById("stockReference");
    const notesInput = document.getElementById("stockNotes");
    const message = document.getElementById("stockMessage");
    const historyBody = document.getElementById("stockHistoryBody");
    const searchInput = document.getElementById("searchStock");

    const totalRecords = document.getElementById("totalRecords");
    const totalUnits = document.getElementById("totalUnits");
    const availableProducts = document.getElementById("availableProducts");
    const historyCount = document.getElementById("stockHistoryCount");

    const submitButton = form?.querySelector('button[type="submit"]');

    let products = [];
    let stockRecords = [];

    function setToday() {
        if (!dateInput) return;

        const today = new Date();
        dateInput.value = new Date(
            today.getTime() - today.getTimezoneOffset() * 60000
        ).toISOString().split("T")[0];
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

    async function apiRequest(url, options = {}) {
        const response = await fetch(url, {
            credentials: "same-origin",
            ...options,
            headers: {
                "Accept": "application/json",
                ...(options.body ? {
                    "Content-Type": "application/json"
                } : {}),
                ...options.headers
            }
        });

        const responseText = await response.text();

        console.log("API URL:", url);
        console.log("API Method:", options.method || "GET");
        console.log("API Status:", response.status);
        console.log("API Response:", responseText);

        let result;

        try {
            result = JSON.parse(responseText);
        } catch {
            throw new Error("Invalid server response. Check your PHP API.");
        }

        if (!response.ok || result.success === false) {
            throw new Error(
                result.message ||
                result.error ||
                "Request failed."
            );
        }

        return result;
    }

    function extractList(result, keys) {
        if (Array.isArray(result)) return result;

        for (const key of keys) {
            if (Array.isArray(result[key])) {
                return result[key];
            }
        }

        return [];
    }

    function showMessage(text, type = "success") {
        if (!message) {
            alert(text);
            return;
        }

        message.textContent = text;
        message.className = `form-message ${type}`;
        message.style.display = "block";
    }

    function renderProducts() {
        if (!productSelect) return;

        productSelect.innerHTML =
            '<option value="">Select Product</option>';

        products.forEach(product => {
            productSelect.innerHTML += `
                <option value="${escapeHTML(product.id)}">
                    ${escapeHTML(product.product_name)}
                    (Stock: ${escapeHTML(product.stock_quantity)})
                </option>
            `;
        });
    }

    function updateProductStock() {
        const product = products.find(
            item => String(item.id) === String(productSelect?.value)
        );

        if (!product) {
            if (currentStock) currentStock.value = "";
            if (resultingStock) resultingStock.value = "";
            return;
        }

        const stock = Number(product.stock_quantity) || 0;
        const quantity = Number(quantityInput?.value) || 0;

        if (currentStock) currentStock.value = stock;
        if (resultingStock) resultingStock.value = stock + quantity;
    }

    function updateResultingStock() {
        const current = Number(currentStock?.value) || 0;
        const quantity = Number(quantityInput?.value) || 0;

        if (resultingStock) {
            resultingStock.value = current + quantity;
        }
    }

    function getQuantity(record) {
        return Number(record.quantity || 0);
    }

    function formatDate(value) {
        if (!value) return "—";

        const date = new Date(value + (
            value.length === 10 ? "T00:00:00" : ""
        ));

        if (Number.isNaN(date.getTime())) return value;

        return date.toLocaleDateString("en-PH", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    function updateSummary(stats = null) {
        if (totalRecords) {
            totalRecords.textContent =
                stats?.record_count ?? stockRecords.length;
        }

        if (totalUnits) {
            totalUnits.textContent =
                stats?.total_units ??
                products.reduce(
                    (total, product) =>
                        total + Number(product.stock_quantity || 0),
                    0
                );
        }

        if (availableProducts) {
            availableProducts.textContent =
                stats?.product_count ?? products.length;
        }
    }

    function renderHistory() {
        if (!historyBody) return;

        const search = searchInput?.value.trim().toLowerCase() || "";

        const filtered = stockRecords.filter(record => {
            const product = String(record.product_name || "").toLowerCase();
            const supplier = String(record.supplier || "").toLowerCase();

            return product.includes(search) ||
                supplier.includes(search);
        });

        if (filtered.length === 0) {
            historyBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        No stock-in records found.
                    </td>
                </tr>
            `;
        } else {
            historyBody.innerHTML = filtered.map(record => `
                <tr>
                    <td>${escapeHTML(formatDate(record.stock_date))}</td>
                    <td>${escapeHTML(record.product_name)}</td>
                    <td>${escapeHTML(record.quantity)}</td>
                    <td>${escapeHTML(record.supplier || "—")}</td>
                    <td>${escapeHTML(record.recorded_by || "—")}</td>
                    <td>${escapeHTML(record.notes || "—")}</td>
                </tr>
            `).join("");
        }

        if (historyCount) {
            historyCount.textContent =
                `Showing ${filtered.length} of ${stockRecords.length} records`;
        }
    }

    async function loadStockData() {
        const result = await apiRequest(API_STOCK);

        products = extractList(result, ["products"]);
        stockRecords = extractList(result, ["history"]);

        renderProducts();
        renderHistory();
        updateSummary(result.stats);
        updateProductStock();
    }

    async function submitStock(event) {
        event.preventDefault();

        const productId = Number(productSelect?.value);
        const quantity = Number(quantityInput?.value);
        const supplier = supplierInput?.value.trim();
        const stockDate = dateInput?.value;
        const referenceNumber = referenceInput?.value.trim() || "";
        const notes = notesInput?.value.trim() || "";

        if (!productId) {
            showMessage("Please select a product.", "error");
            return;
        }

        if (!Number.isInteger(quantity) || quantity <= 0) {
            showMessage("Please enter a valid quantity.", "error");
            return;
        }

        if (!supplier) {
            showMessage("Please enter the supplier.", "error");
            return;
        }

        if (!stockDate) {
            showMessage("Please select the stock date.", "error");
            return;
        }

        try {
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Saving...";
            }

            const result = await apiRequest(API_STOCK, {
                method: "POST",
                body: JSON.stringify({
                    product_id: productId,
                    quantity: quantity,
                    supplier: supplier,
                    reference_number: referenceNumber,
                    notes: notes,
                    stock_date: stockDate
                })
            });

            showMessage(
                `${result.message} New stock: ${result.new_stock}`,
                "success"
            );

            form.reset();
            setToday();

            await loadStockData();

            if (currentStock) currentStock.value = "";
            if (resultingStock) resultingStock.value = "";

        } catch (error) {
            console.error("Stock submission error:", error);
            showMessage(error.message, "error");

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Record Stock In";
            }
        }
    }

    if (form) {
        form.addEventListener("submit", submitStock);
    }

    if (productSelect) {
        productSelect.addEventListener("change", updateProductStock);
    }

    if (quantityInput) {
        quantityInput.addEventListener("input", updateResultingStock);
    }

    if (searchInput) {
        searchInput.addEventListener("input", renderHistory);
    }

    console.log("FAZBEAR Staff Stock JS loaded.");

    setToday();

    loadStockData().catch(error => {
        console.error("Staff Stock Error:", error);
        showMessage(error.message, "error");
    });
});
