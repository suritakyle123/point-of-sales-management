const PRODUCT_API = "api/product.php";
const EMPLOYEE_API = "api/users.php";
const BUSINESS_API = "api/business.php";
const TRANSACTIONS_API = "api/transactions.php";
const STOCK_IN_API = "api/stock-in.php";
const SALES_ANALYTICS_API = "api/sales.php";
const PROFILE_API = "api/profile-picture.php";
const DASHBOARD_SESSION_KEY = "fricium_session";

let products = [];
let employees = [];
let dashboardTransactions = [];
let dashboardProductList = [];

let businessSettings = {
    businessName: "FAZBEAR",
    businessType: "",
    ownerName: "",
    businessContact: "",
    businessEmail: "",
    businessAddress: "",
    businessCurrency: "PHP",
    defaultMinimumStock: 5
};

const CURRENCY_SYMBOLS = {
    PHP: "₱",
    USD: "$",
    EUR: "€",
    JPY: "¥",
    SGD: "S$"
};

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatDashboardMoney(value) {
    const currency = businessSettings.businessCurrency || "PHP";
    const symbol = CURRENCY_SYMBOLS[currency] || "₱";

    return symbol + Number(value || 0).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDashboardCompactMoney(value) {
    const currency = businessSettings.businessCurrency || "PHP";
    const symbol = CURRENCY_SYMBOLS[currency] || "₱";
    const amount = Number(value || 0);

    if (Math.abs(amount) >= 1000) {
        return symbol + (amount / 1000).toFixed(1) + "k";
    }

    return symbol + Math.round(amount);
}

async function fetchDashboardJSON(url, options = {}) {
    const response = await fetch(url, {
        method: options.method || "GET",
        credentials: "same-origin",
        headers: {
            "Accept": "application/json",
            ...(options.headers || {})
        },
        body: options.body
    });

    let data;

    try {
        data = await response.json();
    } catch (error) {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || data.success === false) {
        throw new Error(
            data.message || `Unable to load data. Status: ${response.status}`
        );
    }

    return data;
}

/* PROFILE PICTURE */

async function displayAccountProfile() {
    const profileName = document.getElementById("profileName");
    const profileRole = document.getElementById("profileRole");
    const profileAvatar = document.getElementById("profileAvatar");

    const SESSION_KEY = "fricium_session";

    if (!profileAvatar) {
        console.error("Profile avatar element not found.");
        return;
    }

    let session = {};

    try {
        session = JSON.parse(
            sessionStorage.getItem(SESSION_KEY) || "{}"
        );
    } catch (error) {
        console.error("Session loading error:", error);
    }

    const accountName = session.name || "Administrator";

    const accountRole = session.role
        ? session.role.charAt(0).toUpperCase() +
          session.role.slice(1).toLowerCase()
        : "Account";

    if (profileName) {
        profileName.textContent = accountName;
    }

    if (profileRole) {
        profileRole.textContent = accountRole;
    }

    function showInitial() {
        profileAvatar.replaceChildren(
            document.createTextNode(
                accountName.charAt(0).toUpperCase()
            )
        );
    }

    showInitial();

    try {
        const data = await fetchDashboardJSON(PROFILE_API);

        console.log("Profile API response:", data);

        if (!data.profile_image) {
            return;
        }

        const image = document.createElement("img");

        image.alt = "Profile Picture";
        image.style.width = "100%";
        image.style.height = "100%";
        image.style.objectFit = "cover";
        image.style.borderRadius = "50%";

        image.onload = function () {
            profileAvatar.replaceChildren(image);
            console.log("Profile picture displayed successfully.");
        };

        image.onerror = function () {
            console.error(
                "Unable to load profile picture:",
                image.src
            );

            showInitial();
        };

        image.src = new URL(
            data.profile_image.replace(/^\/+/, ""),
            "http://localhost/capstone/"
        ).href + "?t=" + Date.now();

    } catch (error) {
        console.error("Profile picture loading error:", error);
        showInitial();
    }
}

/* NOTIFICATIONS */

function showBusinessNotification(message, type = "success") {
    const existing = document.getElementById("businessNotification");

    if (existing) {
        clearTimeout(existing.notificationTimer);
        existing.remove();
    }

    const isSuccess = type === "success";

    const notification = document.createElement("div");
    notification.id = "businessNotification";

    Object.assign(notification.style, {
        position: "fixed",
        top: "25px",
        right: "25px",
        zIndex: "999999",
        width: "350px",
        maxWidth: "calc(100% - 30px)",
        display: "flex",
        alignItems: "center",
        gap: "12px",
        padding: "16px",
        background: "#ffffff",
        borderLeft: `5px solid ${isSuccess ? "#28a745" : "#dc3545"}`,
        borderRadius: "10px",
        boxShadow: "0 5px 25px rgba(0,0,0,0.20)",
        fontFamily: "Arial, sans-serif",
        opacity: "0",
        transform: "translateX(30px)",
        transition: "all 0.3s ease"
    });

    const icon = document.createElement("div");
    icon.textContent = isSuccess ? "✓" : "!";

    Object.assign(icon.style, {
        width: "35px",
        height: "35px",
        minWidth: "35px",
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: isSuccess ? "#e5f5eb" : "#fdeaea",
        color: isSuccess ? "#26834a" : "#c0392b",
        fontSize: "20px",
        fontWeight: "bold"
    });

    const content = document.createElement("div");

    Object.assign(content.style, {
        flex: "1",
        display: "flex",
        flexDirection: "column",
        gap: "5px"
    });

    const title = document.createElement("strong");
    title.textContent = isSuccess ? "Success!" : "Error!";

    Object.assign(title.style, {
        color: "#333333",
        fontSize: "14px"
    });

    const description = document.createElement("span");
    description.textContent = message;

    Object.assign(description.style, {
        color: "#666666",
        fontSize: "13px",
        lineHeight: "1.4",
        overflowWrap: "anywhere"
    });

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.textContent = "×";

    Object.assign(closeButton.style, {
        border: "none",
        background: "transparent",
        color: "#888888",
        fontSize: "24px",
        cursor: "pointer"
    });

    function closeNotification() {
        clearTimeout(notification.notificationTimer);
        notification.style.opacity = "0";
        notification.style.transform = "translateX(30px)";

        setTimeout(() => notification.remove(), 300);
    }

    closeButton.addEventListener("click", closeNotification);

    content.appendChild(title);
    content.appendChild(description);

    notification.appendChild(icon);
    notification.appendChild(content);
    notification.appendChild(closeButton);

    document.body.appendChild(notification);

    requestAnimationFrame(() => {
        notification.style.opacity = "1";
        notification.style.transform = "translateX(0)";
    });

    notification.notificationTimer = setTimeout(() => {
        closeNotification();
    }, 4000);
}

/* LOGOUT */

function initializeLogout() {
    const logoutButton = document.getElementById("logoutBtn");

    if (!logoutButton || logoutButton.dataset.initialized === "true") {
        return;
    }

    logoutButton.dataset.initialized = "true";

    logoutButton.addEventListener("click", function(event) {
        event.preventDefault();

        sessionStorage.removeItem(DASHBOARD_SESSION_KEY);
        localStorage.removeItem(DASHBOARD_SESSION_KEY);

        window.location.href = "login.html";
    });
}

/* PRODUCTS AND EMPLOYEES */

async function fetchProducts() {
    const data = await fetchDashboardJSON(PRODUCT_API);

    products = Array.isArray(data)
        ? data
        : data.products || [];

    return products;
}

async function fetchEmployees() {
    const data = await fetchDashboardJSON(EMPLOYEE_API);

    employees = Array.isArray(data)
        ? data
        : data.users || data.employees || [];

    return employees;
}

async function renderEmployeeStats() {
    try {
        const list = await fetchEmployees();

        const employeeCount = document.getElementById("totalEmployees");

        if (employeeCount) {
            employeeCount.textContent = list.length;
        }

    } catch (error) {
        console.error("Employee statistics error:", error);
    }
}

/* BUSINESS SETUP */

function showBusinessMessage(message, type = "success") {
    const messageElement =
        document.getElementById("businessSetupMessage");

    if (!messageElement) return;

    messageElement.textContent = message;

    messageElement.style.color =
        type === "success" ? "#26834a" : "#c0392b";

    messageElement.style.display = "block";
}

function updateBusinessPreview() {
    const businessName =
        document.getElementById("businessName")?.value.trim()
        || "My Business";

    const businessType =
        document.getElementById("businessType")?.value
        || "Your business information will appear here.";

    const previewName =
        document.getElementById("setupBusinessPreview");

    const previewType =
        document.getElementById("setupBusinessTypePreview");

    if (previewName) {
        previewName.textContent = businessName;
    }

    if (previewType) {
        previewType.textContent = businessType;
    }
}

function updateDashboardBusinessInformation() {
    const dashboardBusinessName =
        document.getElementById("dashboardBusinessName");

    const dashboardBusinessDescription =
        document.getElementById("dashboardBusinessDescription");

    if (dashboardBusinessName) {
        dashboardBusinessName.textContent =
            "Welcome to " + businessSettings.businessName;
    }

    if (dashboardBusinessDescription) {
        dashboardBusinessDescription.textContent =
            businessSettings.businessType
                ? "Business Type: " +
                  businessSettings.businessType +
                  ". Manage your products, monitor stock levels, and track your business activities."
                : "Manage your products, monitor stock levels, and track your business activities.";
    }
}

async function loadBusinessSettings() {
    try {
        const data = await fetchDashboardJSON(BUSINESS_API);
        const business = data.business || {};

        businessSettings = {
            businessName: business.businessName || "FAZBEAR",
            businessType: business.businessType || "",
            ownerName: business.ownerName || "",
            businessContact: business.businessContact || "",
            businessEmail: business.businessEmail || "",
            businessAddress: business.businessAddress || "",
            businessCurrency: business.businessCurrency || "PHP",
            defaultMinimumStock: business.defaultMinimumStock ?? 5
        };

        const fields = {
            businessName: businessSettings.businessName,
            businessType: businessSettings.businessType,
            ownerName: businessSettings.ownerName,
            businessContact: businessSettings.businessContact,
            businessEmail: businessSettings.businessEmail,
            businessAddress: businessSettings.businessAddress,
            businessCurrency: businessSettings.businessCurrency,
            defaultMinimumStock: businessSettings.defaultMinimumStock
        };

        Object.entries(fields).forEach(([id, value]) => {
            const element = document.getElementById(id);

            if (element) {
                element.value = value;
            }
        });

        updateBusinessPreview();
        updateDashboardBusinessInformation();

        return businessSettings;

    } catch (error) {
        console.error("Business settings loading error:", error);
        return null;
    }
}

function initializeBusinessSetupPage() {
    const businessForm =
        document.getElementById("businessSetupForm");

    const dashboardElement =
        document.getElementById("dashboardBusinessName");

    const isDashboard =
        document.getElementById("totalProducts") !== null;

    const hasBusinessInterface =
        businessForm || dashboardElement || isDashboard;

    if (!hasBusinessInterface) {
        return Promise.resolve(null);
    }

    const settingsPromise = loadBusinessSettings();

    if (!businessForm ||
        businessForm.dataset.initialized === "true") {
        return settingsPromise;
    }

    businessForm.dataset.initialized = "true";

    ["businessName", "businessType"].forEach(id => {
        const element = document.getElementById(id);

        if (element) {
            element.addEventListener("input", updateBusinessPreview);
            element.addEventListener("change", updateBusinessPreview);
        }
    });

   
businessForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const submitButton =
        businessForm.querySelector('button[type="submit"]');

    const formData = new FormData(businessForm);
    const businessData = Object.fromEntries(formData.entries());

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Saving...";
    }

    try {
        const data = await fetchDashboardJSON(BUSINESS_API, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(businessData)
        });

        const updatedSettings = await loadBusinessSettings();

        if (!updatedSettings) {
            throw new Error(
                "Settings were saved, but the updated information could not be reloaded."
            );
        }

        showBusinessNotification(
            data.message || "Business settings updated successfully.",
            "success"
        );

    } catch (error) {
        console.error("Business settings save error:", error);

        showBusinessNotification(
            error.message || "Unable to update business settings.",
            "error"
        );

    } finally {
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "Save Business Settings";
        }
    }
});


    businessForm.addEventListener("reset", function() {
        setTimeout(updateBusinessPreview, 0);
    });

    return settingsPromise;
}
/* DASHBOARD */

async function renderDashboard() {
    try {
        const list = await fetchProducts();

        const totalProducts = list.length;

        const totalStock = list.reduce(
            (sum, product) =>
                sum + Number(product.stock_quantity || 0),
            0
        );

        const lowStockProducts = list.filter(product => {
            const stock = Number(product.stock_quantity || 0);

            const minimum = Number(
                product.minimum_stock ??
                businessSettings.defaultMinimumStock ?? 5
            );

            return stock <= minimum;
        });

        const inventoryValue = list.reduce(
            (sum, product) =>
                sum +
                Number(product.cost_price || 0) *
                Number(product.stock_quantity || 0),
            0
        );

        const productElement =
            document.getElementById("totalProducts");

        const stockElement =
            document.getElementById("totalStock");

        const lowStockElement =
            document.getElementById("lowStockItems");

        const inventoryElement =
            document.getElementById("inventoryValue");

        if (productElement) {
            productElement.textContent = totalProducts;
        }

        if (stockElement) {
            stockElement.textContent = totalStock;
        }

        if (lowStockElement) {
            lowStockElement.textContent = lowStockProducts.length;
        }

        if (inventoryElement) {
            inventoryElement.textContent =
                formatDashboardMoney(inventoryValue);
        }

        renderLowStockTable(lowStockProducts);

        await Promise.all([
            renderSalesAnalytics(list),
            renderPurchaseSummary(),
            renderDashboardSalesAnalytics()
        ]);

    } catch (error) {
        console.error("Dashboard loading error:", error);
    }
}

function renderLowStockTable(lowStockProducts) {
    const tableBody =
        document.getElementById("lowStockTableBody");

    if (!tableBody) return;

    if (!lowStockProducts.length) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5">No low-stock products found.</td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = lowStockProducts.map(product => `
        <tr>
            <td>${escapeHTML(product.product_name)}</td>
            <td>${escapeHTML(product.category || "Uncategorized")}</td>
            <td>${Number(product.stock_quantity || 0)}</td>
            <td>${Number(product.minimum_stock || 0)}</td>
            <td>
                <span class="status low-stock">Low Stock</span>
            </td>
        </tr>
    `).join("");
}

/* DATE FILTER */

function dashboardDateKey(value) {
    if (!value) return "";

    const date = new Date(String(value).replace(" ", "T"));

    if (Number.isNaN(date.getTime())) return "";

    return localDateKey(date);
}

function localDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getRevenueDateRange(filterValue) {
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const start = new Date(today);
    const end = new Date(today);

    let label = "Today";

    switch (filterValue) {
        case "yesterday":
            start.setDate(start.getDate() - 1);
            end.setDate(end.getDate() - 1);
            label = "Yesterday";
            break;

        case "7days":
            start.setDate(start.getDate() - 6);
            label = "Last 7 Days";
            break;

        case "30days":
            start.setDate(start.getDate() - 29);
            label = "Last 30 Days";
            break;

        case "thisMonth":
            start.setDate(1);
            label = "This Month";
            break;

        case "lastMonth":
            start.setDate(1);
            start.setMonth(start.getMonth() - 1);
            end.setDate(0);
            label = "Last Month";
            break;

        case "all":
            return {
                start: null,
                end: null,
                label: "All Time"
            };
    }

    return { start, end, label };
}

function initializeRevenueDateFilter() {
    const filter =
        document.getElementById("revenueDateFilter");

    if (!filter || filter.dataset.initialized === "true") {
        return;
    }

    filter.dataset.initialized = "true";

    filter.addEventListener(
        "change",
        renderRevenueAnalyticsForSelection
    );
}

/* SALES ANALYTICS */

async function renderSalesAnalytics(productList) {
    const revenueCostChart =
        document.getElementById("revenueCostChart");

    const categoryChart =
        document.getElementById("categoryChart");

    try {
        const data =
            await fetchDashboardJSON(TRANSACTIONS_API);

        const transactions = Array.isArray(data)
            ? data
            : data.transactions || [];

        dashboardTransactions = transactions;
        dashboardProductList = productList;

        initializeRevenueDateFilter();
        renderRevenueAnalyticsForSelection();

        const productMap = new Map();

        productList.forEach(product => {
            productMap.set(String(product.id), product);
        });

        const categories = new Map();

        transactions.forEach(transaction => {
            const items = Array.isArray(transaction.items)
                ? transaction.items
                : [];

            items.forEach(item => {
                const product =
                    productMap.get(String(item.product_id));

                const category =
                    item.category ||
                    product?.category ||
                    "Uncategorized";

                const quantity = Number(item.quantity || 0);

                const subtotal = Number(
                    item.subtotal ??
                    item.line_total ??
                    item.total ??
                    (Number(item.unit_price || 0) * quantity)
                );

                if (subtotal <= 0) return;

                categories.set(
                    category,
                    (categories.get(category) || 0) + subtotal
                );
            });
        });

        renderCategoryChart(categories, categoryChart);

    } catch (error) {
        console.error("Sales analytics error:", error);

        if (revenueCostChart) {
            revenueCostChart.innerHTML = `
                <div class="analytics-empty">
                    Unable to load revenue and cost data.
                </div>
            `;
        }

        if (categoryChart) {
            categoryChart.innerHTML = `
                <div class="analytics-empty">
                    Unable to load category sales.
                </div>
            `;
        }
    }
}

function renderRevenueAnalyticsForSelection() {
    const filter =
        document.getElementById("revenueDateFilter");

    const chart =
        document.getElementById("revenueCostChart");

    const description =
        document.getElementById("revenueCostDescription");

    if (!chart) return;

    const selectedFilter = filter?.value || "7days";
    const range = getRevenueDateRange(selectedFilter);

    const productMap = new Map();

    dashboardProductList.forEach(product => {
        productMap.set(String(product.id), product);
    });

    const daily = new Map();

    dashboardTransactions.forEach(transaction => {
        const dateKey =
            dashboardDateKey(transaction.sale_date);

        if (!dateKey) return;

        const transactionDate =
            new Date(dateKey + "T00:00:00");

        if (range.start && transactionDate < range.start) return;
        if (range.end && transactionDate > range.end) return;

        if (!daily.has(dateKey)) {
            daily.set(dateKey, {
                revenue: 0,
                cost: 0
            });
        }

        const dayData = daily.get(dateKey);

        const items = Array.isArray(transaction.items)
            ? transaction.items
            : [];

        items.forEach(item => {
            const quantity = Number(item.quantity || 0);

            const subtotal = Number(
                item.subtotal ??
                item.line_total ??
                item.total ??
                (Number(item.unit_price || 0) * quantity)
            );

            const product =
                productMap.get(String(item.product_id));

            const costPrice =
                Number(product?.cost_price || 0);

            dayData.revenue += subtotal;
            dayData.cost += costPrice * quantity;
        });
    });

    if (selectedFilter !== "all" && range.start && range.end) {
        const current = new Date(range.start);

        while (current <= range.end) {
            const key = localDateKey(current);

            if (!daily.has(key)) {
                daily.set(key, {
                    revenue: 0,
                    cost: 0
                });
            }

            current.setDate(current.getDate() + 1);
        }
    }

    const sortedDaily = new Map(
        [...daily.entries()].sort(
            (a, b) => a[0].localeCompare(b[0])
        )
    );

    if (description) {
        description.textContent =
            `Showing sales revenue and estimated product costs for ${range.label.toLowerCase()}.`;
    }

    renderRevenueCostChart(sortedDaily, chart);
}

function renderRevenueCostChart(daily, chartElement) {
    if (!chartElement) return;

    const entries = [...daily.entries()];

    if (!entries.length) {
        chartElement.innerHTML = `
            <div class="analytics-empty">
                No sales recorded for the selected period.
            </div>
        `;
        return;
    }

    const totalRevenue = entries.reduce(
        (sum, [, values]) =>
            sum + Number(values.revenue || 0),
        0
    );

    const totalCost = entries.reduce(
        (sum, [, values]) =>
            sum + Number(values.cost || 0),
        0
    );

    const difference = totalRevenue - totalCost;

    const width = 760;
    const height = 230;

    const padding = {
        top: 20,
        right: 20,
        bottom: 35,
        left: 65
    };

    const plotWidth =
        width - padding.left - padding.right;

    const plotHeight =
        height - padding.top - padding.bottom;

    const maxValue = Math.max(
        100,
        ...entries.map(([, value]) =>
            Math.max(
                Number(value.revenue || 0),
                Number(value.cost || 0)
            )
        )
    );

    const roundedMax =
        Math.ceil(maxValue / 100) * 100 || 100;

    const getX = index =>
        padding.left +
        (entries.length === 1
            ? plotWidth / 2
            : (index / (entries.length - 1)) * plotWidth);

    const getY = value =>
        padding.top + plotHeight -
        (Number(value || 0) / roundedMax) * plotHeight;

    const revenuePoints = entries.map(([, value], index) =>
        `${getX(index)},${getY(value.revenue)}`
    ).join(" ");

    const costPoints = entries.map(([, value], index) =>
        `${getX(index)},${getY(value.cost)}`
    ).join(" ");

    const gridLines = Array.from({ length: 5 }, (_, index) => {
        const value = roundedMax - (roundedMax / 4) * index;
        const y = getY(value);

        return `
            <line x1="${padding.left}" y1="${y}"
                x2="${width - padding.right}" y2="${y}"
                stroke="#eee8f3" stroke-width="1" />

            <text x="${padding.left - 10}" y="${y + 4}"
                text-anchor="end" fill="#999" font-size="11">
                ${formatDashboardCompactMoney(value)}
            </text>
        `;
    }).join("");

    const labelInterval =
        Math.max(1, Math.ceil(entries.length / 7));

    const dateLabels = entries.map(([dateKey], index) => {
        if (
            index % labelInterval !== 0 &&
            index !== entries.length - 1
        ) {
            return "";
        }

        const date = new Date(dateKey + "T12:00:00");

        const label = date.toLocaleDateString("en-PH", {
            month: "short",
            day: "numeric"
        });

        return `
            <text x="${getX(index)}" y="${height - 10}"
                text-anchor="middle" fill="#888" font-size="10">
                ${escapeHTML(label)}
            </text>
        `;
    }).join("");

    const revenueDots = entries.map(([dateKey, value], index) => `
        <circle cx="${getX(index)}" cy="${getY(value.revenue)}"
            r="3.5" fill="#76519a" stroke="white" stroke-width="1.5">
            <title>${escapeHTML(dateKey)} - Revenue:
                ${formatDashboardMoney(value.revenue)}</title>
        </circle>
    `).join("");

    const costDots = entries.map(([dateKey, value], index) => `
        <circle cx="${getX(index)}" cy="${getY(value.cost)}"
            r="3.5" fill="#c8b4dc" stroke="white" stroke-width="1.5">
            <title>${escapeHTML(dateKey)} - Estimated Cost:
                ${formatDashboardMoney(value.cost)}</title>
        </circle>
    `).join("");

    chartElement.innerHTML = `
        <div class="revenue-infographic">
            <div class="revenue-infographic-summary">
                <div class="revenue-metric">
                    <span class="metric-label">Total Revenue</span>
                    <strong class="revenue-value">
                        ${formatDashboardMoney(totalRevenue)}
                    </strong>
                    <span class="metric-caption">Recorded sales</span>
                </div>

                <div class="revenue-metric">
                    <span class="metric-label">Estimated Costs</span>
                    <strong class="cost-value">
                        ${formatDashboardMoney(totalCost)}
                    </strong>
                    <span class="metric-caption">Product costs</span>
                </div>

                <div class="revenue-metric">
                    <span class="metric-label">Estimated Difference</span>
                    <strong class="${difference >= 0 ? "profit-value" : "loss-value"}">
                        ${formatDashboardMoney(difference)}
                    </strong>
                    <span class="metric-caption">Revenue minus costs</span>
                </div>
            </div>

            <div class="revenue-infographic-legend">
                <span><i class="revenue-legend-line"></i>Revenue</span>
                <span><i class="cost-legend-line"></i>Estimated Costs</span>
            </div>

            <div class="revenue-infographic-chart">
                <svg viewBox="0 0 ${width} ${height}"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label="Revenue and estimated costs line chart">

                    ${gridLines}

                    <polyline points="${revenuePoints}"
                        fill="none" stroke="#76519a" stroke-width="3"
                        stroke-linecap="round" stroke-linejoin="round" />

                    <polyline points="${costPoints}"
                        fill="none" stroke="#c8b4dc" stroke-width="3"
                        stroke-linecap="round" stroke-linejoin="round" />

                    ${revenueDots}
                    ${costDots}
                    ${dateLabels}

                </svg>
            </div>
        </div>
    `;
}

function renderCategoryChart(categories, chartElement) {
    if (!chartElement) return;

    const entries = [...categories.entries()]
        .map(([category, revenue]) => [
            category || "Uncategorized",
            Number(revenue || 0)
        ])
        .filter(([, revenue]) =>
            Number.isFinite(revenue) && revenue > 0
        )
        .sort((a, b) => b[1] - a[1]);

    if (!entries.length) {
        chartElement.innerHTML = `
            <div class="analytics-empty">
                No category sales recorded yet.
            </div>
        `;
        return;
    }

    const colors = [
        "#FF6384",
        "#36A2EB",
        "#FFCE56",
        "#4BC0C0",
        "#9966FF",
        "#FF9F40",
        "#2ECC71",
        "#E74C3C",
        "#17A2B8",
        "#A3CB38",
        "#F368E0",
        "#576574"
    ];

    const totalRevenue = entries.reduce(
        (sum, [, revenue]) => sum + revenue,
        0
    );

    let currentAngle = 0;

    const gradientParts = entries.map(
        ([category, revenue], index) => {
            const percentage =
                (revenue / totalRevenue) * 100;

            const startAngle = currentAngle;
            const endAngle = currentAngle + (percentage * 3.6);

            currentAngle = endAngle;

            return `${colors[index % colors.length]} ${startAngle}deg ${endAngle}deg`;
        }
    );

    const gradient =
        `conic-gradient(${gradientParts.join(", ")})`;

    const legendHTML = entries.map(
        ([category, revenue], index) => {
            const percentage =
                (revenue / totalRevenue) * 100;

            const color = colors[index % colors.length];

            return `
                <div class="category-legend-item">
                    <span class="category-legend-color"
                        style="background: ${color};"></span>

                    <div class="category-legend-details">
                        <span>${escapeHTML(category)}</span>

                        <strong>
                            ${formatDashboardMoney(revenue)}
                            (${percentage.toFixed(1)}%)
                        </strong>
                    </div>
                </div>
            `;
        }
    ).join("");

    chartElement.innerHTML = `
        <div class="category-pie-wrapper">
            <div class="category-pie"
                style="background: ${gradient};"
                role="img"
                aria-label="Sales distribution by product category">

                <div class="category-pie-center">
                    <span>Total Sales</span>
                    <strong>${formatDashboardMoney(totalRevenue)}</strong>
                </div>
            </div>
        </div>

        <div class="category-legend">
            ${legendHTML}
        </div>
    `;
}
/* DASHBOARD SALES PERFORMANCE */

async function renderDashboardSalesAnalytics() {
    const bestSellingBody =
        document.getElementById("bestSellingTableBody");

    const dailySalesBody =
        document.getElementById("dailySalesTableBody");

    const cashierPerformanceBody =
        document.getElementById("cashierPerformanceTableBody");

    try {
        const data =
            await fetchDashboardJSON(SALES_ANALYTICS_API);

        const bestSellingProducts =
            Array.isArray(data.best_selling_products)
                ? data.best_selling_products
                : [];

        if (bestSellingBody) {
            bestSellingBody.innerHTML =
                bestSellingProducts.length
                    ? bestSellingProducts.map((product, index) => `
                        <tr>
                            <td>
                                <span class="analytics-rank">
                                    ${index + 1}
                                </span>
                            </td>

                            <td>${escapeHTML(product.product_name)}</td>

                            <td>
                                ${escapeHTML(product.category || "Uncategorized")}
                            </td>

                            <td>${Number(product.units_sold || 0)}</td>

                            <td class="analytics-revenue">
                                ${formatDashboardMoney(product.revenue)}
                            </td>
                        </tr>
                    `).join("")
                    : `
                        <tr>
                            <td colspan="5">
                                No product sales recorded yet.
                            </td>
                        </tr>
                    `;
        }

        const dailySales =
            Array.isArray(data.daily_sales)
                ? data.daily_sales
                : [];

        if (dailySalesBody) {
            dailySalesBody.innerHTML =
                dailySales.length
                    ? dailySales.map(day => {
                        const date =
                            new Date(String(day.date) + "T12:00:00");

                        const formattedDate =
                            Number.isNaN(date.getTime())
                                ? day.date
                                : date.toLocaleDateString("en-PH", {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric"
                                });

                        return `
                            <tr>
                                <td>${escapeHTML(formattedDate)}</td>

                                <td>
                                    ${Number(day.transactions || 0)}
                                </td>

                                <td>
                                    ${Number(day.units_sold || 0)}
                                </td>

                                <td class="analytics-revenue">
                                    ${formatDashboardMoney(day.revenue)}
                                </td>

                                <td>
                                    ${formatDashboardMoney(day.average_transaction)}
                                </td>
                            </tr>
                        `;
                    }).join("")
                    : `
                        <tr>
                            <td colspan="5">
                                No daily sales records found.
                            </td>
                        </tr>
                    `;
        }

        const cashierPerformance =
            Array.isArray(data.cashier_performance)
                ? data.cashier_performance
                : [];

        if (cashierPerformanceBody) {
            cashierPerformanceBody.innerHTML =
                cashierPerformance.length
                    ? cashierPerformance.map((cashier, index) => `
                        <tr>
                            <td>
                                <span class="analytics-rank">
                                    ${index + 1}
                                </span>
                            </td>

                            <td>
                                ${escapeHTML(cashier.cashier_name || "Unknown Cashier")}
                            </td>

                            <td>
                                ${Number(cashier.transactions || 0)}
                            </td>

                            <td>
                                ${Number(cashier.units_sold || 0)}
                            </td>

                            <td class="analytics-revenue">
                                ${formatDashboardMoney(cashier.total_sales)}
                            </td>
                        </tr>
                    `).join("")
                    : `
                        <tr>
                            <td colspan="5">
                                No cashier sales records found.
                            </td>
                        </tr>
                    `;
        }

    } catch (error) {
        console.error("Dashboard sales analytics error:", error);

        const errorRow = `
            <tr>
                <td colspan="5">
                    Unable to load sales analytics.
                </td>
            </tr>
        `;

        if (bestSellingBody) {
            bestSellingBody.innerHTML = errorRow;
        }

        if (dailySalesBody) {
            dailySalesBody.innerHTML = errorRow;
        }

        if (cashierPerformanceBody) {
            cashierPerformanceBody.innerHTML = errorRow;
        }
    }
}

/* STOCK-IN SUMMARY */

async function renderPurchaseSummary() {
    const countElement =
        document.getElementById("totalStockIns");

    const unitsElement =
        document.getElementById("totalUnitsReceived");

    const tableBody =
        document.getElementById("recentStockInTableBody");

    try {
        const data =
            await fetchDashboardJSON(STOCK_IN_API);

        const history = Array.isArray(data.history)
            ? data.history
            : [];

        const stats = data.stats || {};

        const totalUnits = history.reduce(
            (sum, item) =>
                sum + Number(item.quantity || 0),
            0
        );

        if (countElement) {
            countElement.textContent =
                Number(stats.record_count ?? history.length);
        }

        if (unitsElement) {
            unitsElement.textContent = totalUnits;
        }

        if (!tableBody) return;

        if (!history.length) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5">
                        No stock-in records found.
                    </td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = history.slice(0, 8).map(item => `
            <tr>
                <td>
                    ${escapeHTML(item.date || item.created_at || "")}
                </td>

                <td>${escapeHTML(item.product_name || "")}</td>

                <td>${Number(item.quantity || 0)}</td>

                <td>${escapeHTML(item.supplier || "—")}</td>

                <td>${escapeHTML(item.recorded_by || "—")}</td>
            </tr>
        `).join("");

    } catch (error) {
        console.error("Stock-in summary error:", error);

        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5">
                        Unable to load stock-in records.
                    </td>
                </tr>
            `;
        }
    }
}

/* INITIALIZATION */

document.addEventListener("DOMContentLoaded", async function() {
    displayAccountProfile();

    initializeLogout();
    initializeRevenueDateFilter();

    const businessLoad =
        initializeBusinessSetupPage();

    if (document.getElementById("totalProducts")) {
        await businessLoad;
        await renderDashboard();
        renderEmployeeStats();
    }
});