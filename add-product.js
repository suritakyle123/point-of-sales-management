
document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("addProductForm");
    const message = document.getElementById("formMessage");
    const saveButton = document.getElementById("saveProductButton");

    if (!form || !message || !saveButton) {
        console.error("Form elements not found.");
        return;
    }

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        const productName = document.getElementById("productName");
        const category = document.getElementById("category");
        const costPrice = document.getElementById("costPrice");
        const sellingPrice = document.getElementById("sellingPrice");
        const initialStock = document.getElementById("initialStock");

        if (!productName || !category || !costPrice || !sellingPrice || !initialStock) {
            message.textContent = "Please check your HTML input fields.";
            message.style.color = "red";
            return;
        }

        const product = {
            product_name: productName.value.trim(),
            category: category.value.trim(),
            cost_price: costPrice.value,
            selling_price: sellingPrice.value,
            stock_quantity: initialStock.value
        };

        if (
            !product.product_name ||
            !product.category ||
            product.cost_price === "" ||
            product.selling_price === "" ||
            product.stock_quantity === "" ||
            !Number.isFinite(Number(product.cost_price)) ||
            !Number.isFinite(Number(product.selling_price)) ||
            Number(product.cost_price) < 0 ||
            Number(product.selling_price) < 0 ||
            !/^\d+$/.test(product.stock_quantity) ||
            Number(product.stock_quantity) > 2147483647
        ) {
            message.textContent = "Please enter valid product information.";
            message.style.color = "red";
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("addProductForm");
    const message = document.getElementById("formMessage");
    const saveButton = document.getElementById("saveProductButton");

    if (!form || !message || !saveButton) {
        console.error("Form elements not found.");
        return;
    }

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        const productName = document.getElementById("productName");
        const category = document.getElementById("category");
        const costPrice = document.getElementById("costPrice");
        const sellingPrice = document.getElementById("sellingPrice");
        const initialStock = document.getElementById("initialStock");
        const minimumStock = document.getElementById("minimumStock");

        if (
            !productName ||
            !category ||
            !costPrice ||
            !sellingPrice ||
            !initialStock
        ) {
            message.textContent = "Please check your HTML input fields.";
            message.style.color = "red";
            return;
        }

        const product = {
            product_name: productName.value.trim(),
            category: category.value.trim(),
            cost_price: costPrice.value,
            selling_price: sellingPrice.value,
            stock_quantity: initialStock.value
        };

        if (minimumStock && minimumStock.value !== "") {
            product.minimum_stock = minimumStock.value;
        }

        if (
            !product.product_name ||
            !product.category ||
            product.cost_price === "" ||
            product.selling_price === "" ||
            product.stock_quantity === "" ||
            !Number.isFinite(Number(product.cost_price)) ||
            !Number.isFinite(Number(product.selling_price)) ||
            Number(product.cost_price) < 0 ||
            Number(product.selling_price) < 0 ||
            Number(product.cost_price) > 999999999 ||
            Number(product.selling_price) > 999999999 ||
            !/^\d+$/.test(product.stock_quantity) ||
            Number(product.stock_quantity) > 2147483647 ||
            (
                product.minimum_stock !== undefined &&
                (
                    !/^\d+$/.test(product.minimum_stock) ||
                    Number(product.minimum_stock) > 2147483647
                )
            )
        ) {
            message.textContent = "Please enter valid product information.";
            message.style.color = "red";
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {

            const response = await fetch("api/product.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify(product)
            });

            const result = await response.json();

            if (!response.ok || result.success === false) {
                throw new Error(
                    result.message || "Failed to save product."
                );
            }

            message.textContent = "Product successfully added!";
            message.style.color = "green";

            form.reset();

            setTimeout(() => {
                window.location.href = "products.html";
            }, 1000);

        } catch (error) {

            console.error(error);
            message.textContent = error.message;
            message.style.color = "red";

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = "Save Product";

        }

    });

});



            const response = await fetch("api/product.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(product)
            });

            const result = await response.json();

            if (!response.ok || result.success === false) {
                throw new Error(result.message || "Failed to save product.");
            }

            message.textContent = "Product successfully added!";
            message.style.color = "green";

            form.reset();

            setTimeout(() => {
                window.location.href = "products.html";
            }, 1000);

        } catch (error) {

            console.error(error);
            message.textContent = error.message;
            message.style.color = "red";

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = "Save Product";

        }

    });

});
