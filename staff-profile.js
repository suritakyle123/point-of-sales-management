document.addEventListener("DOMContentLoaded", function () {
    loadStaffProfile();
    loadProfilePicture();
    setupProfilePicture();
    setupPasswordForm();
});

function getStaffSession() {
    try {
        return JSON.parse(
            sessionStorage.getItem("fricium_session") || "{}"
        );
    } catch (error) {
        console.error("Session parsing error:", error);
        return {};
    }
}

function loadStaffProfile() {
    const session = getStaffSession();

    const name =
        session.full_name ||
        session.name ||
        session.username ||
        "Staff User";

    const role = session.role || "Staff";

    const loginId =
        session.login_id ||
        session.business_login_id ||
        "Not available";

    const accountId =
        session.user_id ||
        session.id ||
        "Not available";

    setText("profileName", name);
    setText("bannerName", name);
    setText("fullName", name);

    setText("profileRole", role);
    setText("bannerRole", role);
    setText("accountRole", role);

    setText("loginId", loginId);
    setText("accountId", accountId);

    const initial = name.trim().charAt(0).toUpperCase() || "S";

    setAvatarInitial("profileAvatar", initial);
    setAvatarInitial("largeAvatar", initial);
}

function setText(elementId, value) {
    const element = document.getElementById(elementId);

    if (element) {
        element.textContent = value;
    }
}

function setAvatarInitial(elementId, initial) {
    const avatar = document.getElementById(elementId);

    if (!avatar) return;

    const image = avatar.querySelector("img");

    avatar.textContent = initial;

    if (image) {
        avatar.appendChild(image);
    }
}

async function loadProfilePicture() {
    try {
        const response = await fetch("api/profile-picture.php", {
            method: "GET",
            credentials: "same-origin",
            headers: {
                "Accept": "application/json"
            }
        });

        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch (error) {
            throw new Error(
                responseText.trim()
                    ? "Invalid JSON response from profile-picture.php."
                    : "Empty response from profile-picture.php."
            );
        }

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to load profile picture."
            );
        }

        displayProfilePicture(result.profile_image || "");

    } catch (error) {
        console.error("Profile picture loading error:", error);
    }
}

function displayProfilePicture(imagePath) {
    const imageElements = [
        document.getElementById("smallProfileImage"),
        document.getElementById("largeProfileImage")
    ];

    imageElements.forEach(function (image) {
        if (!image) return;

        if (imagePath) {
            image.src = imagePath + "?t=" + Date.now();
            image.style.display = "block";
        } else {
            image.removeAttribute("src");
            image.style.display = "none";
        }
    });

    const avatarElements = [
        document.getElementById("profileAvatar"),
        document.getElementById("largeAvatar")
    ];

    avatarElements.forEach(function (avatar) {
        if (!avatar) return;

        avatar.style.display = "flex";
    });
}

function setupProfilePicture() {
    const fileInput = document.getElementById("profilePictureInput");
    const previewButton = document.getElementById("uploadPictureButton");
    const saveButton = document.getElementById("savePictureButton");
    const cancelButton = document.getElementById("cancelPictureButton");

    if (!fileInput || !previewButton || !saveButton || !cancelButton) {
        return;
    }

    let selectedFile = null;
    let previewUrl = null;

    previewButton.addEventListener("click", function () {
        fileInput.click();
    });

    fileInput.addEventListener("change", function () {
        const file = fileInput.files[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            showPictureMessage(
                "Please select a JPG, PNG, or WEBP image.",
                "error"
            );

            fileInput.value = "";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            showPictureMessage(
                "Image size must not exceed 2 MB.",
                "error"
            );

            fileInput.value = "";
            return;
        }

        selectedFile = file;

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }

        previewUrl = URL.createObjectURL(file);

        displayProfilePicture(previewUrl);

        saveButton.style.display = "inline-block";
        cancelButton.style.display = "inline-block";

        showPictureMessage(
            "Preview ready. Click Save Picture to update your profile.",
            "success"
        );
    });

    cancelButton.addEventListener("click", function () {
        selectedFile = null;
        fileInput.value = "";

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }

        saveButton.style.display = "none";
        cancelButton.style.display = "none";

        loadProfilePicture();

        showPictureMessage("", "");
    });

    saveButton.addEventListener("click", async function () {
        if (!selectedFile) {
            showPictureMessage(
                "Please select a picture first.",
                "error"
            );
            return;
        }

        const formData = new FormData();

        formData.append("profile_picture", selectedFile);

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {
            const response = await fetch("api/profile-picture.php", {
                method: "POST",
                credentials: "same-origin",
                body: formData
            });

            const responseText = await response.text();

            let result;

            try {
                result = JSON.parse(responseText);
            } catch (error) {
                throw new Error(
                    responseText.trim()
                        ? "The PHP API returned invalid JSON."
                        : "The PHP API returned an empty response. Check profile-picture.php."
                );
            }

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to save profile picture."
                );
            }

            selectedFile = null;
            fileInput.value = "";

            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
                previewUrl = null;
            }

            displayProfilePicture(result.profile_image || "");

            saveButton.style.display = "none";
            cancelButton.style.display = "none";

            showPictureMessage(
                result.message || "Profile picture updated successfully.",
                "success"
            );

        } catch (error) {
            console.error("Profile picture upload error:", error);

            showPictureMessage(error.message, "error");

        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Save Picture";
        }
    });
}

function showPictureMessage(message, type) {
    const messageElement = document.getElementById("pictureMessage");

    if (!messageElement) return;

    messageElement.textContent = message;
    messageElement.className = "message";

    if (type) {
        messageElement.classList.add(type);
    }
}

function setupPasswordForm() {
    const form = document.getElementById("changePasswordForm");

    if (!form) return;

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const currentPassword =
            document.getElementById("currentPassword").value;

        const newPassword =
            document.getElementById("newPassword").value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;

        const submitButton = form.querySelector("button[type='submit']");

        if (newPassword.length < 8) {
            showMessage(
                "New password must contain at least 8 characters.",
                "error"
            );
            return;
        }

        if (newPassword !== confirmPassword) {
            showMessage(
                "New passwords do not match.",
                "error"
            );
            return;
        }

        if (currentPassword === newPassword) {
            showMessage(
                "Your new password must be different from your current password.",
                "error"
            );
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Updating...";

        try {
            const response = await fetch("api/change-password.php", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    current_password: currentPassword,
                    new_password: newPassword,
                    confirm_password: confirmPassword
                })
            });

            const responseText = await response.text();

            console.log("Change Password Status:", response.status);
            console.log("Change Password Response:", responseText);

            let result;

            try {
                result = JSON.parse(responseText);
            } catch (error) {
                throw new Error(
                    responseText.trim()
                        ? "The PHP API returned invalid JSON. Check the Network Response or PHP errors."
                        : "The PHP API returned an empty response. Check change-password.php."
                );
            }

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to change password."
                );
            }

            showMessage(
                result.message || "Password changed successfully.",
                "success"
            );

            form.reset();

        } catch (error) {
            console.error("Change password error:", error);

            showMessage(error.message, "error");

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Change Password";
        }
    });
}

function showMessage(message, type) {
    const messageElement = document.getElementById("passwordMessage");

    if (!messageElement) return;

    messageElement.textContent = message;
    messageElement.className = "message " + type;
}