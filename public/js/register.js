
let registerForm = document.getElementById("registerForm");

let fullName = document.getElementById("fullName");
let email = document.getElementById("registerEmail");
let password = document.getElementById("registerPassword");
let confirmPassword = document.getElementById("confirmPassword");

let toggleRegisterPassword =
    document.getElementById("toggleRegisterPassword");

let toggleConfirmPassword =
    document.getElementById("toggleConfirmPassword");

let registerMessage =
    document.getElementById("registerMessage");

// Show or hide password
toggleRegisterPassword.addEventListener("click", () => {

    if (password.type === "password") {
        password.type = "text";
        toggleRegisterPassword.textContent = "Hide";
    } else {
        password.type = "password";
        toggleRegisterPassword.textContent = "Show";
    }

});

// Show or hide confirm password
toggleConfirmPassword.addEventListener("click", () => {

    if (confirmPassword.type === "password") {
        confirmPassword.type = "text";
        toggleConfirmPassword.textContent = "Hide";
    } else {
        confirmPassword.type = "password";
        toggleConfirmPassword.textContent = "Show";
    }

});

// Registration form submission
registerForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    registerMessage.textContent = "";
    registerMessage.style.color = "";

    let nameValue = fullName.value.trim();
    let emailValue = email.value.trim();
    let passwordValue = password.value;
    let confirmValue = confirmPassword.value;

    // Frontend validation
    if (
        nameValue === "" ||
        emailValue === "" ||
        passwordValue === "" ||
        confirmValue === ""
    ) {
        registerMessage.textContent =
            "Please complete all fields.";
        return;
    }

    if (passwordValue.length < 8) {
        registerMessage.textContent =
            "Password must contain at least 8 characters.";
        return;
    }

    if (passwordValue !== confirmValue) {
        registerMessage.textContent =
            "Passwords do not match.";
        return;
    }

    let submitButton = registerForm.querySelector(
        'button[type="submit"]'
    );

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Creating Account...";
    }

    try {

        // Send registration details to backend
        let response = await fetch("/api/register", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                fullName: nameValue,
                email: emailValue,
                password: passwordValue
            })

        });

        let data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed.");
        }

        registerMessage.textContent = data.message;
        registerMessage.style.color = "#22c55e";

        // Clear form after successful registration
        registerForm.reset();

    } catch (error) {

        registerMessage.textContent = error.message;
        registerMessage.style.color = "#ef4444";

    } finally {

        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "Create Account";
        }

    }

});
