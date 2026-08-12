# HealthMate AI 🩺

HealthMate AI is a local web application for wellness tracking, medicine reminders, a symptom **assessment** tool, and an optional Gemini-powered health information assistant.

> **Important:** This project is a demo/educational application. It is not a medical device and does not diagnose conditions or replace a qualified healthcare professional.

## Requirements

- Node.js 18 or newer
- A modern browser
- Optional: Gemini API key for live AI responses
- Optional: Google OAuth Web Client ID for Google sign-in

## Run locally

The application uses an Express backend, so **do not double-click `index.html`**.

```bash
cd "Healthmate Ai"
npm install
npm start
```

Then open the exact URL printed by the server (not the HTML file directly), normally:

```text
http://localhost:3000
```

If port 3000 is busy, the server automatically tries ports 3001–3009.

## Environment variables

Copy `.env.example` to `.env` and set values in your shell/environment. The project intentionally does not load `.env` itself, so secrets are never bundled into frontend code.

```text
GEMINI_API_KEY=AIza_your_google_ai_studio_api_key
GEMINI_MODEL=gemini-3.5-flash
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
PORT=3000
```

### Gemini AI

When `GEMINI_API_KEY` is configured, the backend sends health questions to Gemini's `generateContent` REST endpoint using the `x-goog-api-key` header. Without a key, the app shows a clear “AI not configured” response instead of pretending that a random canned tip came from AI.

### Google sign-in

Set `GOOGLE_CLIENT_ID` in the server environment and put the same client ID in `config.js` for the browser Google Identity Services button. Add your local application origin (for example `http://localhost:3000`) to the authorized JavaScript origins in Google Cloud.

## Demo login

A demo account is created in `data/users.json` when the project is first prepared:

- Email: `admin@gmail.com`
- Password: `1234`

Passwords are stored as scrypt hashes, not plaintext.

## What was repaired

- Replaced the obsolete Gemini API request with the current `generateContent` request format.
- Added server-side session authentication with expiring bearer tokens.
- Added `/api/me` and `/api/logout` endpoints.
- Replaced plaintext password storage with Node.js `crypto.scrypt` hashes.
- Added validation for registration, symptom input, and AI question length.
- Protected AI and symptom APIs with authentication.
- Removed the fake diagnostic confidence score from symptom assessment logic.
- Added urgent-symptom triage for major warning signs instead of claiming a diagnosis.
- Fixed the symptom-checker response property mismatch.
- Fixed the duplicate Water Intake dashboard card.
- Fixed the Sleep card's navigation target.
- Fixed dynamic calendar date selection after month changes.
- Prevented repeated medicine-reminder alerts for the same scheduled minute.
- Moved notification permission behind the notification setting instead of requesting it on page load.
- Replaced several unsafe `innerHTML` insertions with `textContent`/DOM nodes.
- Added basic security response headers and request-size limits.
- Updated the setup instructions so the backend is always started correctly.

## Data storage

The demo still uses JSON files in `data/` rather than a production database. This is suitable for a local college/demo project, but a real healthcare deployment should use a properly secured database, encrypted transport/storage, stronger access controls, audit logging, and professional security/privacy review.
