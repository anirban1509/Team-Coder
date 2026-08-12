// ==========================================
// HealthMate AI - Login Script
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.getElementById("loginForm");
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

        const googleButton = document.getElementById("googleLoginButton");
        const googleNotice = document.getElementById("googleLoginNotice");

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

    if (!loginForm) return;

    const googleNotice = document.getElementById("googleLoginNotice");
    const isGoogleConfigured = GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_ID.includes("YOUR_GOOGLE_CLIENT_ID");
    const googleButton = document.getElementById("googleLoginButton");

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

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const emailInput = document.getElementById("email");
        const passwordInput = document.getElementById("password");

        if (!emailInput || !passwordInput) return;

        const email = emailInput.value.trim();
        const password = passwordInput.value.trim();

        if (email === "" || password === "") {
            alert("Please fill in all fields.");
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            alert("Please enter a valid email address.");
            return;
        }

        try {
            const response = await fetch(apiUrl("/api/login"), {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();

            if (response.ok && result.success) {
                alert("Login Successful!");
                localStorage.setItem("isLoggedIn", "true");
                localStorage.setItem("username", result.name || "User");
                window.location.href = "dashboard.html";
            } else {
                alert(result.message || "Invalid Email or Password.");
            }
        } catch (error) {
            console.error(error);
            alert("Unable to connect to the backend. Please try again later.");
        }

    });

});
