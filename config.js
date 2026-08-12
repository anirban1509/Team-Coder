const APP_CONFIG = {
  // Set this to your deployed backend URL, for example:
  // "https://healthmate-api.onrender.com"
  // Leave empty when the frontend is served by this backend. Relative API URLs
  // automatically use the active backend port (including fallback ports).
  // Set this only when the frontend and backend are hosted separately.
  API_BASE_URL: "",

  // Replace with your actual Google OAuth 2.0 Client ID from Google Cloud Console.
  // Example: "1234567890-abcdefg.apps.googleusercontent.com"
  GOOGLE_CLIENT_ID:
    typeof process !== "undefined" &&
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_ID !== ""
      ? process.env.GOOGLE_CLIENT_ID
      : "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com"
};

if (typeof window !== "undefined") {
  window.APP_CONFIG = APP_CONFIG;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = APP_CONFIG;
}
