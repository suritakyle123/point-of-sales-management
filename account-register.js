document.addEventListener("DOMContentLoaded", () => {
    const registerForm = document.getElementById("registerForm");
    const registerButton = document.getElementById("registerButton");
    const registerMessage = document.getElementById("registerMessage");

    if (!registerForm) return;

    function showMessage(message, type) {
        registerMessage.textContent = message;
        registerMessage.className = "message " + type;
    }

    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const fullName = document.getElementById("fullName").value.trim();
        const loginId = document.getElementById("loginId").value.trim();
        const role = document.getElementById("position").value;
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        if (!fullName || !loginId || !role || !password || !confirmPassword) {
            showMessage("Please complete all fields.", "error");
            return;
        }

        if (!["staff", "cashier"].includes(role)) {
            showMessage("Choose Staff or Cashier.", "error");
            return;
        }

        if (password.length < 8) {
            showMessage("Password must be at least 8 characters.", "error");
            return;
        }

        if (password !== confirmPassword) {
            showMessage("Passwords do not match.", "error");
            return;
        }

        registerButton.disabled = true;
        registerButton.textContent = "Registering...";

        try {
            const response = await fetch("api/users.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    full_name: fullName,
                    login_id: loginId,
                    role: role,
                    password: password
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Registration failed.");
            }

            registerForm.reset();

            showMessage(
                data.message || "Employee account successfully created.",
                "success"
            );

        } catch (error) {
            console.error("Registration error:", error);
            showMessage(error.message || "Unable to register account.", "error");
        } finally {
            registerButton.disabled = false;
            registerButton.textContent = "Register Account";
        }
    });
});