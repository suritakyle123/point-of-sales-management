
document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "api/product.php";
    const BUSINESS_API_URL = "api/business.php";

    const tableBody = document.getElementById("productsTableBody");
    const searchInput = document.getElementById("productSearch");
    const categoryFilter = document.getElementById("categoryFilter");
    const stockFilter = document.getElementById("stockStatusFilter");
    const clearButton = document.getElementById("clearProductFilters");
    const resultCount = document.getElementById("productsResultCount");

    let products = [];
    let defaultMinimumStock = 5;

    if (!tableBody) return;

    searchInput?.addEventListener("input", renderProducts);
    categoryFilter?.addEventListener("change", renderProducts);
    stockFilter?.addEventListener("change", renderProducts);

    clearButton?.addEventListener("click", () => {
        if (searchInput) searchInput.value = "";
        if (categoryFilter) categoryFilter.value = "";
        if (stockFilter) stockFilter.value = "";

        renderProducts();
    });

    loadProducts();

    async function loadProducts() {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8">Loading products...</td>
            </tr>
        `;

        try {
            await loadBusinessSettings();

            const response = await fetch(API_URL, {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                },
                credentials: "same-origin"
            });

            const responseText = await response.text();
            let data;

            try {
                data = JSON.parse(responseText);
            } catch {
                console.error("Invalid product API response:", responseText);
                throw new Error("Product API did not return valid JSON.");
            }

            if (!response.ok) {
                throw new Error(data.message || "Unable to load products.");
            }

            if (Array.isArray(data)) {
                products = data;
            } else if (Array.isArray(data.products)) {
                products = data.products;
            } else {
                throw new Error(data.message || "Invalid products data.");
            }

            renderProducts();

        } catch (error) {
            console.error("Products error:", error);

            tableBody.innerHTML = `
                <tr>
                    <td colspan="8">${escapeHTML(error.message)}</td>
                </tr>
            `;

            updateStatistics([]);

            if (resultCount) {
                resultCount.textContent = "0 products found";
            }
        }
    }

    async function loadBusinessSettings() {
        try {
            const response = await fetch(BUSINESS_API_URL, {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                },
                credentials: "same-origin"
            });

            if (!response.ok) return;

            const data = await response.json();
            const settings = data.business || data;

            const minimum = Number(settings.defaultMinimumStock);

            if (
                settings.defaultMinimumStock !== undefined &&
                settings.defaultMinimumStock !== null &&
                settings.defaultMinimumStock !== "" &&
                Number.isFinite(minimum) &&
                minimum >= 0
            ) {
                defaultMinimumStock = minimum;
            }

        } catch (error) {
            console.error("Business settings error:", error);
        }
    }

    function getProductStatus(product) {
        const stock = Number(product.stock_quantity) || 0;
        const minimum = defaultMinimumStock;

        if (stock <= 0) {
            return "out";
        }

        if (stock <= minimum) {
            return "low";
        }

        return "in";
    }

    function getStatusLabel(status) {
        const labels = {
            in: "In Stock",
            low: "Low Stock",
            out: "Out of Stock"
        };

        return labels[status] || "Unknown";
    }

    function getStatusClass(status) {
        const classes = {
            in: "in-stock",
            low: "low-stock",
            out: "out-stock"
        };

        return classes[status] || "";
    }

    function renderProducts() {
        const search = normalize(searchInput?.value || "");
        const category = normalize(categoryFilter?.value || "");
        const selectedStatus = stockFilter?.value || "";

        const filteredProducts = products.filter(product => {
            const name = normalize(product.product_name || "");
            const productCategory = normalize(product.category || "");
            const productStatus = getProductStatus(product);

            const matchesSearch = name.includes(search);

            const matchesCategory =
                !category || productCategory === category;

            const matchesStatus =
                !selectedStatus || selectedStatus === productStatus;

            return matchesSearch && matchesCategory && matchesStatus;
        });

        updateStatistics(products);

        if (resultCount) {
            resultCount.textContent =
                `${filteredProducts.length} product${filteredProducts.length === 1 ? "" : "s"} found`;
        }

        if (filteredProducts.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="8">No products found.</td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = filteredProducts.map(product => {
            const status = getProductStatus(product);
            const stock = Number(product.stock_quantity) || 0;

            return `
                <tr>
                    <td>${escapeHTML(product.product_name || "")}</td>
                    <td>-</td>
                    <td>${escapeHTML(product.category || "Uncategorized")}</td>
                    <td>${formatCurrency(product.cost_price)}</td>
                    <td>${formatCurrency(product.selling_price)}</td>
                    <td>${stock}</td>
                    <td>
                        <span class="stock-status ${getStatusClass(status)}">
                            ${getStatusLabel(status)}
                        </span>
                    </td>
                    <td>
                        <button
                            type="button"
                            class="delete-product-btn"
                            data-id="${Number(product.id)}"
                        >
                            Archive
                        </button>
                    </td>
                </tr>
            `;
        }).join("");

        tableBody.querySelectorAll(".delete-product-btn")
            .forEach(button => {
                button.addEventListener("click", () => {
                    archiveProduct(button.dataset.id);
                });
            });
    }

    function updateStatistics(productList) {
        const total = productList.length;

        const inStock = productList.filter(
            product => getProductStatus(product) === "in"
        ).length;

        const lowStock = productList.filter(
            product => getProductStatus(product) === "low"
        ).length;

        const outOfStock = productList.filter(
            product => getProductStatus(product) === "out"
        ).length;

        setText("productsTotalCount", total);
        setText("productsInStockCount", inStock);
        setText("productsLowStockCount", lowStock);
        setText("productsOutOfStockCount", outOfStock);
    }

    async function archiveProduct(productId) {
        const product = products.find(
            item => String(item.id) === String(productId)
        );

        const productName = product
            ? product.product_name
            : "this product";

        if (!confirm(
            `Are you sure you want to archive ${productName}?\n\nIt will disappear from active products and cashier selections. Existing sales history will be preserved.`
        )) {
            return;
        }

        try {
            const response = await fetch(API_URL, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify({
                    id: productId
                })
            });

            const responseText = await response.text();
            let data;

            try {
                data = JSON.parse(responseText);
            } catch {
                throw new Error("The server returned an invalid response.");
            }

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to archive product.");
            }

            alert(data.message || "Product archived successfully.");

            await loadProducts();

        } catch (error) {
            console.error("Archive error:", error);
            alert(error.message);
        }
    }

    function formatCurrency(value) {
        return "₱" + (Number(value) || 0).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function setText(id, value) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    }

    function normalize(value) {
        return String(value).trim().toLowerCase();
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }
});
