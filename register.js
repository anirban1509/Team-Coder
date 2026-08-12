// ==========================================
// HealthMate AI - Register Script
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    const registerForm = document.getElementById("registerForm");
    const API_BASE_URL = window.APP_CONFIG?.API_BASE_URL || "";
    const apiUrl = (path) => `${API_BASE_URL}${path}`;

    const GOOGLE_CLIENT_ID = window.APP_CONFIG?.GOOGLE_CLIENT_ID || "";

        async function handleGoogleCredential(response) {
        if (!response?.credential) {
            alert("Google sign-in failed. Please try again.");
            return;
        }

        try {
            const apiResponse = await fetch(apiUrl("/api/google-login"), {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ credential: response.credential })
            });

            const result = await apiResponse.json();
            if (apiResponse.ok && result.success) {
                alert(`Welcome ${result.name || "Google User"}! You are now signed in with Google.`);
                localStorage.setItem("isLoggedIn", "true");
                localStorage.setItem("username", result.name || "Google User");
                window.location.href = "dashboard.html";
            } else {
                alert(result.message || "Unable to complete Google login.");
            }
        } catch (error) {
            console.error(error);
            alert("Unable to connect to the backend for Google login. Please try again later.");
        }
    }

    function initGoogleSignIn() {
        if (!window.google?.accounts?.id) return;

        google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleGoogleCredential,
            cancel_on_tap_outside: true
        });

        const googleButton = document.getElementById("googleRegisterButton");
        const googleNotice = document.getElementById("googleRegisterNotice");

        if (googleButton) {
            google.accounts.id.renderButton(googleButton, {
                theme: "outline",
                size: "large",
                width: "100%"
            });
        }

        if (googleNotice) {
            googleNotice.textContent = "Google sign-in is enabled.";
        }

        google.accounts.id.prompt();
    }

    const googleNotice = document.getElementById("googleRegisterNotice");
    const isGoogleConfigured = GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_ID.includes("YOUR_GOOGLE_CLIENT_ID");
    const googleButton = document.getElementById("googleRegisterButton");

    if (!isGoogleConfigured) {
        if (googleButton) {
            googleButton.style.display = "none";
        }
        if (googleNotice) {
            googleNotice.textContent = "Google sign-in is disabled. Set your Google OAuth client ID in config.js.";
        }
    } else {
        const googleInitInterval = setInterval(() => {
            if (window.google?.accounts?.id) {
                clearInterval(googleInitInterval);
                initGoogleSignIn();
            }
        }, 200);

        setTimeout(() => {
            if (!window.google?.accounts?.id && googleNotice) {
                googleNotice.textContent = "Google script did not load. Check your internet connection.";
            }
        }, 5000);
    }

    if (!registerForm) return;

    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const nameInput = document.getElementById("fullname");
        const emailInput = document.getElementById("email");
        const phoneInput = document.getElementById("phone");
        const ageInput = document.getElementById("age");
        const genderInput = document.getElementById("gender");
        const passInput = document.getElementById("password");
        const confirmInput = document.getElementById("confirmPassword");

        if (!nameInput || !emailInput || !phoneInput || !ageInput || !genderInput || !passInput || !confirmInput) return;

        const fullName = nameInput.value.trim();
        const email = emailInput.value.trim();
        const phone = phoneInput.value.trim();
        const age = ageInput.value.trim();
        const gender = genderInput.value;
        const password = passInput.value;
        const confirmPassword = confirmInput.value;

        if (fullName === "" || email === "" || phone === "" || age === "" || gender === "" || password === "" || confirmPassword === "") {
            alert("Please fill in all fields.");
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            alert("Please enter a valid email address.");
            return;
        }

        if (password.length < 6) {
            alert("Password must be at least 6 characters long.");
            return;
        }

        if (password !== confirmPassword) {
            alert("Passwords do not match.");
            return;
        }

        try {
            const response = await fetch(apiUrl("/api/register"), {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ fullname: fullName, email, phone, age, gender, password })
            });

            const result = await response.json();

            if (response.ok && result.success) {
                alert(result.message || "Registration Successful!");
                window.location.href = "login.html";
            } else {
                alert(result.message || "Unable to register. Please try again.");
            }
        } catch (error) {
            console.error(error);
            alert("Unable to connect to the backend. Please try again later.");
        }

    });

});
