const express = require("express");
const path = require("path");
const fs = require("fs");
const https = require("https");
const crypto = require("crypto");
const { promisify } = require("util");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const APP_CONFIG = require("./config");

// Load local .env values when running the backend directly with `node server.js`.
// Docker/hosting platforms can still provide environment variables normally.
function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const equals = trimmed.indexOf("=");
    if (equals < 0) continue;
    const key = trimmed.slice(0, equals).trim();
    let value = trimmed.slice(equals + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key && (!process.env[key] || process.env[key].trim() === "")) process.env[key] = value;
  }
}

loadDotEnv(path.join(__dirname, ".env"));

const app = express();
const port = Number(process.env.PORT) || 3000;
const dataPath = path.join(__dirname, "data");
const usersFile = path.join(dataPath, "users.json");
const messagesFile = path.join(dataPath, "messages.json");
const symptomsFile = path.join(dataPath, "symptoms.json");
const scryptAsync = promisify(crypto.scrypt);
const sessions = new Map();
const refreshSessions = new Map();
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const JWT_SECRET = process.env.JWT_SECRET || "replace-with-a-secure-secret";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "replace-with-a-secure-refresh-secret";
const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || "healthmate_session";
const REFRESH_COOKIE_NAME = process.env.REFRESH_COOKIE_NAME || "healthmate_refresh";
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: SESSION_TTL_MS
};
const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: REFRESH_TOKEN_TTL_MS
};

let activePort = port;

function ensureDataFiles() {
  if (!fs.existsSync(dataPath)) fs.mkdirSync(dataPath, { recursive: true });
  if (!fs.existsSync(usersFile)) fs.writeFileSync(usersFile, "[]", "utf8");
  if (!fs.existsSync(messagesFile)) fs.writeFileSync(messagesFile, "[]", "utf8");
  if (!fs.existsSync(symptomsFile)) fs.writeFileSync(symptomsFile, "[]", "utf8");
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8") || "[]");
  } catch (error) {
    console.error(`Failed to read ${filePath}:`, error);
    return [];
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

function validateEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function buildResponse(success, message, payload = {}) {
  return { success, message, ...payload };
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = await scryptAsync(password, salt, 64);
  return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

async function verifyPassword(password, storedHash) {
  if (typeof storedHash !== "string" || !storedHash.startsWith("scrypt$")) return false;
  const [, salt, keyHex] = storedHash.split("$");
  if (!salt || !keyHex) return false;

  try {
    const derivedKey = await scryptAsync(password, salt, 64);
    const storedKey = Buffer.from(keyHex, "hex");
    return storedKey.length === derivedKey.length && crypto.timingSafeEqual(storedKey, derivedKey);
  } catch {
    return false;
  }
}

function createSession(user) {
  const sessionId = crypto.randomBytes(16).toString("hex");
  const refreshTokenId = crypto.randomBytes(16).toString("hex");

  const accessToken = jwt.sign(
    { sessionId, email: user.email, name: user.name || "" },
    JWT_SECRET,
    { expiresIn: "1d" }
  );

  const refreshToken = jwt.sign(
    { refreshTokenId, sessionId, email: user.email },
    JWT_REFRESH_SECRET,
    { expiresIn: "7d" }
  );

  sessions.set(sessionId, {
    userEmail: user.email,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS,
    refreshTokenId
  });

  refreshSessions.set(refreshTokenId, {
    sessionId,
    expiresAt: Date.now() + REFRESH_TOKEN_TTL_MS
  });

  return { accessToken, refreshToken, sessionId };
}

function getSession(req) {
  const header = req.get("authorization") || "";
  let token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token && req.cookies) {
    token = req.cookies[AUTH_COOKIE_NAME] || "";
  }
  if (!token) return null;

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const sessionId = payload.sessionId;
    if (!sessionId) return null;

    const session = sessions.get(sessionId);
    if (!session) return null;
    if (session.expiresAt <= Date.now()) {
      sessions.delete(sessionId);
      if (session.refreshTokenId) refreshSessions.delete(session.refreshTokenId);
      return null;
    }

    return { token, sessionId, ...session };
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const session = getSession(req);
  if (!session) return res.status(401).json(buildResponse(false, "Your session has expired. Please log in again."));

  const users = readJson(usersFile);
  const user = users.find((item) => item.email.toLowerCase() === session.userEmail.toLowerCase());
  if (!user) {
    sessions.delete(session.sessionId);
    return res.status(401).json(buildResponse(false, "Account not found. Please log in again."));
  }

  req.user = user;
  req.sessionId = session.sessionId;
  req.sessionToken = session.token;
  next();
}

function verifyGoogleIdToken(idToken) {
  return new Promise((resolve, reject) => {
    if (!APP_CONFIG.GOOGLE_CLIENT_ID || APP_CONFIG.GOOGLE_CLIENT_ID.includes("YOUR_GOOGLE_CLIENT_ID")) {
      return reject(new Error("Google sign-in is not configured on this server."));
    }

    const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`;
    https.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => {
        if (res.statusCode !== 200) return reject(new Error("Invalid Google token."));
        try {
          const payload = JSON.parse(data);
          if (payload.aud !== APP_CONFIG.GOOGLE_CLIENT_ID) return reject(new Error("Google token audience mismatch."));
          if (!["accounts.google.com", "https://accounts.google.com"].includes(payload.iss)) return reject(new Error("Invalid token issuer."));
          if (Number(payload.exp) * 1000 < Date.now()) return reject(new Error("Google token has expired."));
          if (payload.email_verified !== "true" && payload.email_verified !== true) return reject(new Error("Google email is not verified."));
          resolve(payload);
        } catch {
          reject(new Error("Unable to parse Google token payload."));
        }
      });
    }).on("error", reject);
  });
}

ensureDataFiles();

app.disable("x-powered-by");
app.use(helmet());
app.use(cookieParser());
app.use(cors({ origin: true, credentials: true }));
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later." }
});
app.use("/api/", apiLimiter);
app.use(express.json({ limit: "32kb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.use(express.static(__dirname));

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.post("/api/register", async (req, res) => {
  const { fullname, email, phone, age, gender, password } = req.body || {};

  if (!fullname || !email || !phone || !age || !gender || !password) {
    return res.status(400).json(buildResponse(false, "All registration fields are required."));
  }
  if (!validateEmail(email)) return res.status(400).json(buildResponse(false, "Please enter a valid email address."));
  if (String(fullname).trim().length < 2) return res.status(400).json(buildResponse(false, "Please enter your full name."));
  if (String(password).length < 6) return res.status(400).json(buildResponse(false, "Password must be at least 6 characters long."));

  const users = readJson(usersFile);
  const normalizedEmail = email.trim().toLowerCase();
  if (users.some((user) => user.email.toLowerCase() === normalizedEmail)) {
    return res.status(409).json(buildResponse(false, "An account with this email already exists."));
  }

  const newUser = {
    name: String(fullname).trim(),
    email: normalizedEmail,
    phone: String(phone).trim(),
    age: String(age).trim(),
    gender: String(gender).trim(),
    password: await hashPassword(password),
    registeredAt: new Date().toISOString()
  };

  users.push(newUser);
  writeJson(usersFile, users);
  return res.json(buildResponse(true, "Registration successful. You can now log in."));
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json(buildResponse(false, "Email and password are required."));
  if (!validateEmail(email)) return res.status(400).json(buildResponse(false, "Please enter a valid email address."));

  const users = readJson(usersFile);
  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find((item) => item.email.toLowerCase() === normalizedEmail);

  if (!user || !(await verifyPassword(password, user.password))) {
    return res.status(401).json(buildResponse(false, "Invalid email or password."));
  }

  const { accessToken, refreshToken } = createSession(user);
  res.cookie(AUTH_COOKIE_NAME, accessToken, COOKIE_OPTIONS);
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, REFRESH_COOKIE_OPTIONS);
  return res.json(buildResponse(true, "Login successful.", { name: user.name }));
});

app.post("/api/google-login", async (req, res) => {
  const { credential } = req.body || {};
  if (!credential) return res.status(400).json(buildResponse(false, "Google credential is required."));

  try {
    const payload = await verifyGoogleIdToken(credential);
    const email = String(payload.email).toLowerCase();
    const users = readJson(usersFile);
    let user = users.find((item) => item.email.toLowerCase() === email);

    if (!user) {
      user = {
        name: payload.name || payload.email,
        email,
        phone: "",
        age: "",
        gender: "",
        password: null,
        googleId: payload.sub,
        registeredAt: new Date().toISOString()
      };
      users.push(user);
      writeJson(usersFile, users);
    }

    const { accessToken, refreshToken } = createSession(user);
    res.cookie(AUTH_COOKIE_NAME, accessToken, COOKIE_OPTIONS);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, REFRESH_COOKIE_OPTIONS);
    return res.json(buildResponse(true, "Google login successful.", { name: user.name }));
  } catch (error) {
    console.error("Google login error:", error.message);
    return res.status(401).json(buildResponse(false, error.message || "Invalid Google token."));
  }
});

app.post("/api/logout", requireAuth, (req, res) => {
  const session = sessions.get(req.sessionId);
  if (session?.refreshTokenId) {
    refreshSessions.delete(session.refreshTokenId);
  }
  sessions.delete(req.sessionId);
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict"
  });
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict"
  });
  res.json(buildResponse(true, "Logged out successfully."));
});

app.get("/api/me", requireAuth, (req, res) => {
  const { password, ...safeUser } = req.user;
  res.json(buildResponse(true, "Authenticated.", { user: safeUser }));
});

app.post("/api/token/refresh", (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] || "";
  if (!refreshToken) {
    return res.status(401).json(buildResponse(false, "Refresh token missing."));
  }

  try {
    const payload = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    const { refreshTokenId, sessionId, email } = payload;
    if (!refreshTokenId || !sessionId || !email) {
      throw new Error("Invalid refresh token payload.");
    }

    const refreshSession = refreshSessions.get(refreshTokenId);
    if (!refreshSession || refreshSession.sessionId !== sessionId || refreshSession.expiresAt <= Date.now()) {
      return res.status(401).json(buildResponse(false, "Refresh token expired or invalid."));
    }

    const user = readJson(usersFile).find((item) => item.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(401).json(buildResponse(false, "User not found."));
    }

    const accessToken = jwt.sign(
      { sessionId, email: user.email, name: user.name || "" },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.cookie(AUTH_COOKIE_NAME, accessToken, COOKIE_OPTIONS);
    return res.json(buildResponse(true, "Token refreshed."));
  } catch (error) {
    return res.status(401).json(buildResponse(false, "Unable to refresh token."));
  }
});

app.post("/api/contact", (req, res) => {
  const { name, email, message } = req.body || {};
  if (!name || !email || !message) return res.status(400).json(buildResponse(false, "Name, email, and message are required."));
  if (!validateEmail(email)) return res.status(400).json(buildResponse(false, "Please enter a valid email address."));
  if (String(message).trim().length > 5000) return res.status(400).json(buildResponse(false, "Message is too long."));

  const messages = readJson(messagesFile);
  messages.push({
    name: String(name).trim(),
    email: email.trim().toLowerCase(),
    message: String(message).trim(),
    createdAt: new Date().toISOString()
  });
  writeJson(messagesFile, messages);
  return res.json(buildResponse(true, "Your message has been received. Thank you!"));
});

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;

function getGeminiConfigurationError() {
  if (!GEMINI_API_KEY) {
    return "Gemini is not configured. Set GEMINI_API_KEY to an API key created in Google AI Studio.";
  }

  // Google AI Studio API keys use the AIza prefix. OAuth access tokens, OAuth
  // client secrets, and service-account credentials cannot authenticate to this
  // API-key endpoint and produce an ACCESS_TOKEN_TYPE_UNSUPPORTED 401 response.
  if (!/^AIza[\w-]+$/.test(GEMINI_API_KEY)) {
    return "Gemini authentication is invalid. GEMINI_API_KEY must be a Google AI Studio API key (starts with AIza), not an OAuth token, OAuth client secret, or service-account credential.";
  }

  return null;
}

async function callGeminiAI(question) {
  const configurationError = getGeminiConfigurationError();
  if (configurationError) throw new Error(configurationError);

  const payload = {
    system_instruction: {
      parts: [{
        text: "You are HealthMate AI, a cautious health-information assistant. Give concise educational information, do not diagnose or prescribe, identify emergency warning signs when relevant, and encourage a qualified clinician for persistent, severe, or concerning symptoms."
      }]
    },
    contents: [{
      role: "user",
      parts: [{ text: question }]
    }],
    generationConfig: {
      maxOutputTokens: 320
    }
  };

  const response = await fetch(GEMINI_API_URL, {
    method: "POST",
    headers: {
      "x-goog-api-key": GEMINI_API_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error: ${response.status} ${errorText.slice(0, 500)}`);
  }

  const result = await response.json();
  const candidateText = result?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();

  return candidateText || null;
}

app.post("/api/ai/question", requireAuth, async (req, res) => {
  const { question } = req.body || {};
  if (!question || typeof question !== "string" || question.trim().length === 0) {
    return res.status(400).json(buildResponse(false, "Please send a valid health question."));
  }
  if (question.length > 2000) return res.status(400).json(buildResponse(false, "Question is too long."));

  try {
    const geminiAnswer = await callGeminiAI(question.trim());
    if (geminiAnswer) return res.json(buildResponse(true, "AI response generated.", { answer: geminiAnswer }));
  } catch (error) {
    console.error("Gemini integration error:", error.message);
    return res.status(503).json(buildResponse(false, error.message));
  }

  return res.status(502).json(buildResponse(false, "Gemini returned no response. Please try again."));
});

function analyzeSymptoms({ symptoms, severity }) {
  const text = symptoms.toLowerCase();
  const severityNumber = Number(severity);
  const emergency = /(chest pain|pressure in chest|difficulty breathing|shortness of breath|can't breathe|cannot breathe|fainting|passed out|seizure|stroke|one-sided weakness|severe bleeding|vomiting blood|blood in vomit)/i.test(text);

  let risk = severityNumber >= 8 ? "High" : severityNumber >= 5 ? "Moderate" : "Low";
  let riskClass = risk === "High" ? "high" : risk === "Moderate" ? "medium" : "low";
  let possibleCondition = "Non-specific symptoms";
  let recommendations = [
    "Rest and stay hydrated unless a clinician has told you to restrict fluids.",
    "Monitor whether symptoms improve, persist, or worsen.",
    "Consider speaking with a qualified healthcare professional if symptoms persist or concern you."
  ];

  if (/(fever|high temperature)/i.test(text) && /(cough|sore throat|runny nose|congestion)/i.test(text)) {
    possibleCondition = "A respiratory infection may be possible";
    recommendations.push("Monitor your temperature and consider testing or clinical advice if symptoms worsen.");
  } else if (/(cough|sore throat|runny nose|congestion)/i.test(text)) {
    possibleCondition = "A mild respiratory illness may be possible";
    recommendations.push("Warm fluids and rest may help with comfort.");
  } else if (/(headache|migraine)/i.test(text)) {
    possibleCondition = "Headache has several possible causes";
    recommendations.push("Rest in a quiet environment and seek care for a sudden or unusually severe headache.");
  } else if (/(stomach pain|abdominal pain|nausea|vomiting|diarrhea)/i.test(text)) {
    possibleCondition = "A gastrointestinal illness or irritation may be possible";
    recommendations.push("Maintain hydration and seek care if there is severe pain, dehydration, blood, or persistent vomiting.");
  }

  if (emergency) {
    risk = "Urgent";
    riskClass = "high";
    possibleCondition = "Potential emergency symptoms";
    recommendations = [
      "Seek urgent medical attention now or contact your local emergency service.",
      "Do not rely on this symptom checker to determine the cause.",
      "If you are alone and feel seriously unwell, ask someone nearby to stay with you."
    ];
  }

  return {
    disease: possibleCondition,
    risk,
    riskClass,
    confidence: null,
    recommendations,
    generatedAt: new Date().toISOString()
  };
}

app.post("/api/symptom-check", requireAuth, (req, res) => {
  const { symptoms, age, gender, duration, severity } = req.body || {};
  const severityNumber = Number(severity);
  const ageNumber = Number(age);

  if (!symptoms || typeof symptoms !== "string" || symptoms.trim() === "" || !age || !gender || !duration || !Number.isFinite(severityNumber)) {
    return res.status(400).json(buildResponse(false, "All symptom check fields are required."));
  }
  if (!Number.isInteger(ageNumber) || ageNumber < 1 || ageNumber > 120) return res.status(400).json(buildResponse(false, "Please enter a valid age."));
  if (severityNumber < 1 || severityNumber > 10) return res.status(400).json(buildResponse(false, "Severity must be between 1 and 10."));
  if (symptoms.length > 2000) return res.status(400).json(buildResponse(false, "Symptoms description is too long."));

  const result = analyzeSymptoms({ symptoms: symptoms.trim(), severity: severityNumber });
  const symptomLog = readJson(symptomsFile);
  symptomLog.push({
    userEmail: req.user.email,
    symptoms: symptoms.trim(),
    age: String(age).trim(),
    gender: String(gender).trim(),
    duration: String(duration).trim(),
    severity: severityNumber,
    result
  });
  writeJson(symptomsFile, symptomLog);

  return res.json(buildResponse(true, "Symptom assessment completed.", { analysis: result }));
});

app.get("/api/health/tips", requireAuth, (_req, res) => {
  const tips = [
    "Stay hydrated throughout the day.",
    "Get regular physical activity to support your heart and mood.",
    "Practice mindful breathing or meditation to reduce stress.",
    "Eat balanced meals and avoid processed foods when possible.",
    "Schedule routine health checkups with your provider."
  ];
  return res.json({ success: true, tips });
});

app.get("/api/status", (_req, res) => {
  return res.json(buildResponse(true, "Backend is available", {
    status: "online",
    port: activePort,
    geminiEnabled: !getGeminiConfigurationError(),
    geminiModel: GEMINI_MODEL
  }));
});

const fallbackPorts = [3000, 3001, 3002, 3003, 3004, 3005, 3006, 3007, 3008, 3009];

function startServer(index = 0) {
  const listenPort = process.env.PORT ? Number(process.env.PORT) : fallbackPorts[index];
  activePort = listenPort;
  const server = app.listen(listenPort, () => {
    console.log(`HealthMate AI backend server is running on http://localhost:${listenPort}`);
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE" && !process.env.PORT) {
      const nextIndex = index + 1;
      if (nextIndex < fallbackPorts.length) return startServer(nextIndex);
    }
    console.error("Failed to start server:", error);
    process.exit(1);
  });
}

startServer();
