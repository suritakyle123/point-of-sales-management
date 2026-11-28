document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "/capstone/api/product.php";

    const tableBody = document.getElementById("productTableBody");
    const searchInput = document.getElementById("searchProduct");
    const stockFilter = document.getElementById("stockFilter");

    const totalProducts = document.getElementById("totalProducts");
    const totalStock = document.getElementById("totalStock");
    const lowStock = document.getElementById("lowStock");
    const productCount = document.getElementById("productCount");

    let products = [];

    if (!tableBody) {
        console.error("Product table body was not found.");
        return;
    }

    async function loadProducts() {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6">Loading products...</td>
            </tr>
        `;

        try {
            const response = await fetch(API_URL, {
                method: "GET",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json"
                }
            });

            const responseText = await response.text();

            console.log("FAZBEAR Staff Products JS loaded.");
            console.log("API Status:", response.status);
            console.log("API Response:", responseText);

            let data;

            try {
                data = JSON.parse(responseText);
            } catch {
                throw new Error("Invalid API response. Please check product.php.");
            }

            if (!response.ok) {
                throw new Error(data.message || "Failed to load products.");
            }

            if (!Array.isArray(data)) {
                throw new Error(data.message || "Product data is not in the expected format.");
            }

            products = data;

            updateSummary();
            renderProducts();

        } catch (error) {
            console.error("Product loading error:", error);

            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        ${escapeHTML(error.message)}
                    </td>
                </tr>
            `;

            if (productCount) {
                productCount.textContent = "Unable to load products.";
            }
        }
    }

    function getStatus(product) {
        const quantity = Number(product.stock_quantity) || 0;
        const minimum = Number(product.minimum_stock) || 0;

        if (quantity <= 0) {
            return "out";
        }

        if (minimum > 0 && quantity <= minimum) {
            return "low";
        }

        return "available";
    }

    function updateSummary() {
        if (totalProducts) {
            totalProducts.textContent = products.length;
        }

        if (totalStock) {
            totalStock.textContent = products.reduce((sum, product) => {
                return sum + (Number(product.stock_quantity) || 0);
            }, 0);
        }

        if (lowStock) {
            lowStock.textContent = products.filter(product => {
                return getStatus(product) === "low";
            }).length;
        }
    }

    function renderProducts() {
        const search = searchInput
            ? searchInput.value.toLowerCase().trim()
            : "";

        const selectedStatus = stockFilter
            ? stockFilter.value
            : "all";

        const filteredProducts = products.filter(product => {
            const name = String(product.product_name || "").toLowerCase();
            const category = String(product.category || "").toLowerCase();

            const matchesSearch =
                name.includes(search) ||
                category.includes(search);

            const status = getStatus(product);

            const matchesStatus =
                selectedStatus === "all" ||
                status === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        if (filteredProducts.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        No products found.
                    </td>
                </tr>
            `;
        } else {
            tableBody.innerHTML = filteredProducts.map(product => {
                const status = getStatus(product);

                let statusHTML;

                if (status === "low") {
                    statusHTML = `
                        <span class="status-low">Low Stock</span>
                    `;
                } else if (status === "out") {
                    statusHTML = `
                        <span class="status-out">Out of Stock</span>
                    `;
                } else {
                    statusHTML = `
                        <span class="status-available">In Stock</span>
                    `;
                }

                return `
                    <tr>
                        <td>${escapeHTML(product.product_name)}</td>
                        <td>${escapeHTML(product.category || "Uncategorized")}</td>
                        <td>${formatCurrency(product.cost_price)}</td>
                        <td>${formatCurrency(product.selling_price)}</td>
                        <td>${Number(product.stock_quantity) || 0}</td>
                        <td>${statusHTML}</td>
                    </tr>
                `;
            }).join("");
        }

        if (productCount) {
            productCount.textContent =
                `Showing ${filteredProducts.length} of ${products.length} products`;
        }
    }

    function formatCurrency(value) {
        return "₱" + (Number(value) || 0).toFixed(2);
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return characters[character];
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", renderProducts);
    }

    if (stockFilter) {
        stockFilter.addEventListener("change", renderProducts);
    }

    loadProducts();
});