
document.addEventListener("DOMContentLoaded", () => {
    const API_PRODUCTS = "/capstone/api/product.php";
    const API_STOCK = "/capstone/api/stock-in.php";

    const form = document.getElementById("stockInForm");
    const productSelect = document.getElementById("stockProduct");
    const currentStock = document.getElementById("currentStock");
    const quantityInput = document.getElementById("stockQuantity");
    const resultingStock = document.getElementById("resultingStock");
    const supplierInput = document.getElementById("stockSupplier");
    const dateInput = document.getElementById("stockDate");
    const referenceInput = document.getElementById("stockReference");
    const notesInput = document.getElementById("stockNotes");
    const message = document.getElementById("stockInMessage");
    const historyTable = document.getElementById("stockInHistoryTable");

    const productCount = document.getElementById("stockInProductCount");
    const totalUnits = document.getElementById("stockInTotalUnits");
    const recordCount = document.getElementById("stockInRecordCount");

    const submitButton = form?.querySelector('button[type="submit"]');
    const clearButton = document.getElementById("clearStockInForm");

    let products = [];
    let history = [];

    function getToday() {
        const today = new Date();
        return new Date(
            today.getTime() - today.getTimezoneOffset() * 60000
        ).toISOString().split("T")[0];
    }

    function setToday() {
        if (dateInput) {
            dateInput.value = getToday();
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

        console.log("API:", url);
        console.log("Status:", response.status);
        console.log("Response:", responseText);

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
        if (Array.isArray(result)) {
            return result;
        }

        for (const key of keys) {
            if (Array.isArray(result[key])) {
                return result[key];
            }
        }

        return [];
    }

    function showMessage(text, type = "success") {
        if (!message) return;

        message.textContent = text;
        message.className = `form-message ${type}`;
        message.style.display = "block";
    }

    function renderProducts() {
        if (!productSelect) return;

        if (products.length === 0) {
            productSelect.innerHTML =
                '<option value="">No products available</option>';
            return;
        }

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
        const selectedProduct = products.find(
            product => String(product.id) === String(productSelect?.value)
        );

        if (!selectedProduct) {
            if (currentStock) currentStock.value = "";
            if (resultingStock) resultingStock.value = "";
            return;
        }

        const stock = Number(selectedProduct.stock_quantity) || 0;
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

    function updateSummary(stats = null) {
        if (productCount) {
            productCount.textContent =
                stats?.product_count ?? products.length;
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

        if (recordCount) {
            recordCount.textContent =
                stats?.record_count ?? history.length;
        }
    }

    function formatDate(value) {
        if (!value) return "—";

        const date = new Date(value + (value.length === 10 ? "T00:00:00" : ""));

        if (Number.isNaN(date.getTime())) {
            return value;
        }

        return date.toLocaleDateString("en-PH", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    function renderHistory() {
        if (!historyTable) return;

        if (history.length === 0) {
            historyTable.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        No stock-in records found.
                    </td>
                </tr>
            `;
            return;
        }

        historyTable.innerHTML = history.map(record => `
            <tr>
                <td>${escapeHTML(formatDate(record.stock_date))}</td>
                <td>${escapeHTML(record.product_name)}</td>
                <td>${escapeHTML(record.quantity)}</td>
                <td>${escapeHTML(record.supplier || "—")}</td>
                <td>${escapeHTML(record.reference_number || "—")}</td>
            </tr>
        `).join("");
    }

    async function loadStockData() {
        if (productSelect) {
            productSelect.innerHTML =
                '<option value="">Loading products...</option>';
        }

        const result = await apiRequest(API_STOCK);

        products = extractList(result, ["products", "data"]);
        history = extractList(result, ["history", "records"]);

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

        if (!Number.isInteger(quantity) || quantity < 1) {
            showMessage("Please enter a valid quantity.", "error");
            return;
        }

        if (!supplier) {
            showMessage("Please enter the supplier name.", "error");
            return;
        }

        if (!stockDate) {
            showMessage("Please select the delivery date.", "error");
            return;
        }

        const selectedProduct = products.find(
            product => Number(product.id) === productId
        );

        if (!selectedProduct) {
            showMessage("Selected product was not found.", "error");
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
            console.error("Stock-in error:", error);
            showMessage(error.message, "error");

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "+ Record Stock In";
            }
        }
    }

    if (productSelect) {
        productSelect.addEventListener("change", updateProductStock);
    }

    if (quantityInput) {
        quantityInput.addEventListener("input", updateResultingStock);
    }

    if (form) {
        form.addEventListener("submit", submitStock);
    }

    if (clearButton) {
        clearButton.addEventListener("click", () => {
            setTimeout(() => {
                if (currentStock) currentStock.value = "";
                if (resultingStock) resultingStock.value = "";
                if (message) message.style.display = "none";
                setToday();
            }, 0);
        });
    }

    setToday();

    loadStockData().catch(error => {
        console.error("Unable to load stock data:", error);

        if (productSelect) {
            productSelect.innerHTML =
                '<option value="">Failed to load products</option>';
        }

        if (historyTable) {
            historyTable.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        ${escapeHTML(error.message)}
                    </td>
                </tr>
            `;
        }

        showMessage(error.message, "error");
    });
});
