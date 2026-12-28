
// Get login form elements
let loginForm = document.getElementById("loginForm");
let emailInput = document.getElementById("email");
let passwordInput = document.getElementById("password");
let togglePassword = document.getElementById("togglePassword");
let authMessage = document.getElementById("authMessage");

// Show or hide password
togglePassword.addEventListener("click", () => {

    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        togglePassword.textContent = "Hide";
    } else {
        passwordInput.type = "password";
        togglePassword.textContent = "Show";
    }

});

// Handle login form
loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    let email = emailInput.value.trim();
    let password = passwordInput.value;

    authMessage.textContent = "";

    if (email === "" || password === "") {
        authMessage.textContent = "Please fill in all fields.";
        return;
    }

    if (password.length < 8) {
        authMessage.textContent =
            "Password must contain at least 8 characters.";
        return;
    }

    let submitButton = loginForm.querySelector(
        'button[type="submit"]'
    );

    try {

        authMessage.textContent = "Verifying your account...";

        if (submitButton) {
            submitButton.disabled = true;
        }

        let response = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        let data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed.");
        }

        authMessage.textContent = data.message;

        window.location.href = "/dashboard.html";

    } catch (error) {

        authMessage.textContent =
            error.message || "Unable to login. Please try again.";

    } finally {

        if (submitButton) {
            submitButton.disabled = false;
        }

    }

});
