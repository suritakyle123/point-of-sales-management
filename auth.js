
const SESSION_KEY = "fricium_session";

const DESTINATIONS = {
    super_admin: "super-admin/dashboard.html",
    admin: "index.html",
    cashier: "cashier.html",
    staff: "staff.html"
};

/* REDIRECT USER AFTER SUCCESSFUL LOGIN */

function redirectUser(user) {
    const role = String(user.role || "").trim().toLowerCase();
    const destination = DESTINATIONS[role];

    if (!destination) {
        throw new Error("This account has an invalid role.");
    }

    const session = {
        id: user.id,
        name: user.full_name || user.name || user.login_id,
        businessId: user.login_id,
        role: role,
        business_id: user.business_id ?? null
    };

    sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify(session)
    );

    window.location.assign(destination);
}

/* LOGIN FUNCTION */

async function login(event) {
    event.preventDefault();

    const idInput = document.getElementById("loginBusinessId");
    const passwordInput = document.getElementById("loginPassword");
    const message = document.getElementById("loginMessage");
    const button = document.getElementById("loginButton");

    if (!idInput || !passwordInput || !message || !button) {
        console.error("Login form elements are missing.");
        return;
    }

    const loginId = idInput.value.trim();
    const password = passwordInput.value;

    message.textContent = "";

    button.disabled = true;
    button.textContent = "Logging in...";

    try {
        const response = await fetch("api/login.php", {
            method: "POST",
            credentials: "same-origin",
            cache: "no-store",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify({
                login_id: loginId,
                password: password
            })
        });

        let result;

        try {
            result = await response.json();
        } catch (error) {
            throw new Error(
                "Invalid server response. Check api/login.php."
            );
        }

        if (!response.ok || !result.success || !result.user) {
            throw new Error(
                result.message || "Invalid Login ID or password."
            );
        }

        console.log("LOGIN RESPONSE:", result);
        console.log("USER ROLE:", result.user.role);

        redirectUser(result.user);

    } catch (error) {
        console.error("Login error:", error);

        message.textContent =
            error.message || "Unable to connect to the server.";

    } finally {
        button.disabled = false;
        button.textContent = "Log In";
    }
}

/* LOGOUT FUNCTION */

function logout(event) {
    if (event) {
        event.preventDefault();
    }

    const confirmed = confirm("Are you sure you want to log out?");

    if (!confirmed) {
        return;
    }

    // Clear browser session data
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);

    // Clear PHP session through logout API
    window.location.replace("/capstone/api/logout.php");
}

/* INITIALIZE LOGIN AND LOGOUT */

document.addEventListener("DOMContentLoaded", function () {

    console.log("FAZBEAR AUTH INITIALIZED");

    // LOGIN
    const form = document.getElementById("loginForm");

    if (form) {
        form.addEventListener("submit", login);
        console.log("Login event listener attached.");
    }

    // LOGOUT
    const logoutBtn = document.getElementById("logoutBtn");
    const logoutButton = document.getElementById("logoutButton");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", logout);
        console.log("Logout event listener attached.");
    }

    if (logoutButton && logoutButton !== logoutBtn) {
        logoutButton.addEventListener("click", logout);
        console.log("Logout button event listener attached.");
    }

});
