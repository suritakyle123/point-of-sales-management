
(function () {
    const SESSION_KEY = "fricium_session";

    const pageRoles = {
        "index.html": ["admin"],
        "cashier.html": ["cashier"],
        "staff.html": ["staff"],
        "staff-product.html": ["staff"],
        "staff-stock.html": ["staff"],
        "products.html": ["admin"],
        "add-product.html": ["admin"],
        "stock-in.html": ["admin", "staff"],
        "business-setup.html": ["admin"]
    };

    const destinations = {
        admin: "index.html",
        cashier: "cashier.html",
        staff: "staff.html"
    };

    async function checkSession() {
        const page = window.location.pathname
            .split("/")
            .pop()
            .toLowerCase();

        const requiredRoles = pageRoles[page];

        if (!requiredRoles) return;

        let user = null;

        try {
            user = JSON.parse(
                sessionStorage.getItem(SESSION_KEY) || "null"
            );
        } catch (error) {
            console.error("Unable to read browser session:", error);
        }

        if (
            !user ||
            !user.id ||
            typeof user.businessId !== "string" ||
            !user.businessId.trim() ||
            typeof user.role !== "string"
        ) {
            sessionStorage.removeItem(SESSION_KEY);
            window.location.replace("login.html");
            return;
        }

        const role = user.role.trim().toLowerCase();

        if (!requiredRoles.includes(role)) {
            window.location.replace(
                destinations[role] || "login.html"
            );
            return;
        }

        try {
            const response = await fetch("api/session-check.php", {
                method: "GET",
                credentials: "same-origin",
                cache: "no-store",
                headers: {
                    "Accept": "application/json"
                }
            });

            const result = await response.json();

            if (
                !response.ok ||
                !result.success ||
                !result.user
            ) {
                throw new Error("PHP session is not authorized.");
            }

            const serverRole = String(
                result.user.role || ""
            ).trim().toLowerCase();

            if (
                !requiredRoles.includes(serverRole) ||
                Number(result.user.id) !== Number(user.id)
            ) {
                throw new Error("Account session mismatch.");
            }

        } catch (error) {
            console.error("Session verification failed:", error);
            sessionStorage.removeItem(SESSION_KEY);
            window.location.replace("login.html");
        }
    }

    checkSession();
})();
