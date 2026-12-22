
require("dotenv").config();

const express = require("express");
const lighthouse = require("lighthouse").default;
const chromeLauncher = require("chrome-launcher");
const cors = require("cors");
const path = require("path");
const { pathToFileURL } = require("url");

const { initializeApp, applicationDefault } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

const app = express();
const PORT = process.env.PORT || 3000;

// =====================================
// FIREBASE ADMIN INITIALIZATION
// =====================================

initializeApp({
    credential: applicationDefault(),
    projectId: "accessicheck-afad1"
});

// =====================================
// CORS CONFIGURATION
// =====================================

const allowedOrigins = [
    "https://msmustafa0821.github.io",
    "https://accessicheck-docker.onrender.com",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:3000",
    "http://127.0.0.1:3000"
];

const corsOptions = {
    origin: function (origin, callback) {
        // Allow requests without an Origin header (health checks, etc.)
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        console.warn("Blocked CORS origin:", origin);

        return callback(new Error("Origin not allowed by CORS"));
    },

    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    optionsSuccessStatus: 204
};

// Apply CORS before all routes and middleware.
app.use(cors(corsOptions));

// Explicitly handle browser preflight requests.
app.options(/.*/, cors(corsOptions));

// =====================================
// BODY PARSER
// =====================================

app.use(express.json({
    limit: "1mb"
}));

// =====================================
// STATIC FILES
// =====================================

app.use(express.static(__dirname));

// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

async function requireAuth(req, res, next) {
    const header = req.headers.authorization || "";

    const match = header.match(/^Bearer (.+)$/);

    if (!match) {
        return res.status(401).json({
            error: "Please sign in to run an audit."
        });
    }

    try {
        req.user = await getAuth().verifyIdToken(match[1]);

        next();

    } catch (error) {
        console.error(
            "Token verification failed:",
            error.code || error.message
        );

        return res.status(401).json({
            error: "Your session has expired. Please sign in again."
        });
    }
}

// =====================================
// ROOT / HEALTH CHECK
// =====================================

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "OK",
        service: "AccessiCheck Backend",
        cors: "Configured",
        timestamp: new Date().toISOString()
    });
});

// =====================================
// LIGHTHOUSE ACCESSIBILITY AUDIT
// =====================================

let auditInProgress = false;

app.post("/api/audit", requireAuth, async (req, res) => {

    let chrome;

    if (auditInProgress) {
        return res.status(429).json({
            error: "Another audit is running. Please try again shortly."
        });
    }

    auditInProgress = true;

    try {
        const {
            url,
            strategy = "desktop"
        } = req.body;

        if (!url || !["desktop", "mobile"].includes(strategy)) {
            return res.status(400).json({
                error: "A valid URL and device strategy are required."
            });
        }

        let target;

        try {
            target = new URL(url);
        } catch {
            return res.status(400).json({
                error: "Please enter a valid website URL."
            });
        }

        if (!["http:", "https:"].includes(target.protocol)) {
            return res.status(400).json({
                error: "Only HTTP and HTTPS URLs are supported."
            });
        }

        if (
            target.hostname === "localhost" ||
            target.hostname.endsWith(".local") ||
            target.hostname.endsWith(".internal")
        ) {
            return res.status(400).json({
                error: "Please enter a public website."
            });
        }

        const configFile =
            strategy === "desktop"
                ? "desktop-config.js"
                : "default-config.js";

        const configPath = path.join(
            __dirname,
            "node_modules",
            "lighthouse",
            "core",
            "config",
            configFile
        );

        const { default: lighthouseConfig } = await import(
            pathToFileURL(configPath).href
        );

        console.log("Launching Chromium...");

        chrome = await chromeLauncher.launch({
            chromeFlags: [
                "--headless",
                "--no-sandbox",
                "--disable-gpu",
                "--disable-dev-shm-usage",
                "--disable-extensions",
                "--disable-background-networking",
                "--disable-sync",
                "--no-zygote"
            ]
        });

        console.log("Chromium launched successfully.");

        const options = {
            logLevel: "error",
            output: "json",
            port: chrome.port,
            onlyCategories: ["accessibility"]
        };

        console.log(
            `[${req.user.uid}] Starting ${strategy} audit: ${target.href}`
        );

        const runnerResult = await lighthouse(
            target.href,
            options,
            lighthouseConfig
        );

        if (!runnerResult) {
            throw new Error("Lighthouse did not return a report.");
        }

        const report = runnerResult.lhr;

        const accessibility = report.categories.accessibility;

        const audits = accessibility.auditRefs.map(reference => {

            const audit = report.audits[reference.id];

            return {
                id: audit.id,
                title: audit.title,
                description: audit.description,
                score: audit.score,
                scoreDisplayMode: audit.scoreDisplayMode,
                displayValue: audit.displayValue || "",
                weight: reference.weight || 0,
                details: audit.details || null,
                tags: audit.tags || []
            };
        });

        console.log(
            `Audit completed. Accessibility score: ${accessibility.score}`
        );

        return res.json({
            score: accessibility.score,
            finalUrl: report.finalDisplayedUrl,
            fetchTime: report.fetchTime,
            strategy,
            audits
        });

    } catch (error) {

        console.error("Audit error:", error);

        if (!res.headersSent) {
            return res.status(500).json({
                error: error.message || "Accessibility audit failed."
            });
        }

    } finally {

        if (chrome) {
            try {
                await chrome.kill();

                console.log("Chromium closed successfully.");

            } catch (error) {
                console.error(
                    "Chrome cleanup error:",
                    error.message
                );
            }
        }

        auditInProgress = false;
    }
});

// =====================================
// AI ASSISTANT
// =====================================

const GEMINI_MODEL = "gemini-3.5-flash-lite";

const MAX_QUESTION_LENGTH = 1000;

const SYSTEM_PROMPT = `
You are the AccessiCheck AI Assistant.

You help users understand digital accessibility.

Your topics include:
- WCAG guidelines
- Accessible HTML
- ARIA attributes
- Colour contrast
- Keyboard navigation
- Accessible forms
- Alternative text
- Screen reader accessibility
- Lighthouse accessibility audit results
- Website accessibility improvements

If a question is outside digital accessibility,
politely explain that you can only help with
digital accessibility topics.

Give clear, accurate, beginner-friendly and
practical answers.

Use short code examples whenever useful.
`;

let geminiClient = null;

async function getGeminiClient() {

    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing.");
    }

    if (!geminiClient) {

        const { GoogleGenAI } = await import("@google/genai");

        geminiClient = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });
    }

    return geminiClient;
}

// =====================================
// AI ASSISTANT API
// =====================================

app.post("/api/assistant", requireAuth, async (req, res) => {

    try {

        const question = String(
            req.body.question || ""
        ).trim();

        if (!question) {
            return res.status(400).json({
                error: "Please enter a question."
            });
        }

        if (question.length > MAX_QUESTION_LENGTH) {
            return res.status(400).json({
                error: `Please keep questions under ${MAX_QUESTION_LENGTH} characters.`
            });
        }

        const ai = await getGeminiClient();

        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: question,
            config: {
                systemInstruction: SYSTEM_PROMPT
            }
        });

        return res.json({
            answer: response.text
        });

    } catch (error) {

        console.error("Assistant error:", error);

        return res.status(500).json({
            error: "The assistant could not answer right now. Please try again later."
        });
    }
});

// =====================================
// GLOBAL ERROR HANDLER
// =====================================

app.use((err, req, res, next) => {

    console.error("Server error:", err.message);

    if (res.headersSent) {
        return next(err);
    }

    return res.status(500).json({
        error: "An unexpected server error occurred."
    });
});

// =====================================
// START SERVER
// =====================================

app.listen(PORT, "0.0.0.0", () => {

    console.log("----------------------------------");
    console.log("AccessiCheck Backend Started");
    console.log(`Port: ${PORT}`);
    console.log("CORS enabled for:");
    allowedOrigins.forEach(origin => console.log(`- ${origin}`));
    console.log("----------------------------------");

});
