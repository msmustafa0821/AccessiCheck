/* =========================================
   ACCESSICHECK - ACCESSIBILITY AUDIT
   Uses local Express + Lighthouse backend
========================================= */

import { waitForUser } from "./auth.js";

// Use the local backend when the page runs on localhost,
// and the Render backend when the page is hosted on GitHub Pages.
const AUDIT_API =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
        ? "http://localhost:3000/api/audit"
        : "https://accessicheck-docker.onrender.com/api/audit";

const STORAGE_KEY = "accessiCheckAuditHistory";

// Palette colours used for the score ring (no light-theme hex values)
const SCORE_COLORS = {
    strong: "#F5F3EF",   // soft white: 90 and above
    good: "#F5F3EF",     // soft white: 75 to 89
    fair: "#FF6B35",     // flame orange: 50 to 74
    poor: "#FF6B35"      // flame orange: below 50
};


// =========================================
// DOM ELEMENTS
// =========================================

const auditForm = document.getElementById("auditForm");
const websiteUrlInput = document.getElementById("websiteUrl");
const auditStrategy = document.getElementById("auditStrategy");
const startAuditBtn = document.getElementById("startAuditBtn");

const auditLoading = document.getElementById("auditLoading");
const auditError = document.getElementById("auditError");
const auditResults = document.getElementById("auditResults");
const auditHelp = document.getElementById("auditHelp");

const accessibilityScore = document.getElementById("accessibilityScore");
const scoreCircle = document.getElementById("scoreCircle");
const scoreDescription = document.getElementById("scoreDescription");

const failedCount = document.getElementById("failedCount");
const passedCount = document.getElementById("passedCount");
const manualCount = document.getElementById("manualCount");

const resultWebsite = document.getElementById("resultWebsite");
const issuesList = document.getElementById("issuesList");
const manualList = document.getElementById("manualList");
const issueFilter = document.getElementById("issueFilter");
const newAuditBtn = document.getElementById("newAuditBtn");

let currentIssues = [];


// =========================================
// SAFE HTML HELPER
// =========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


// =========================================
// URL VALIDATION
// =========================================

function validateWebsiteURL(value) {
    let url;

    try {
        url = new URL(value);
    } catch {
        throw new Error("Please enter a valid website URL.");
    }

    if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Only HTTP and HTTPS websites are supported.");
    }

    if (url.username || url.password) {
        throw new Error("URLs containing login credentials are not allowed.");
    }

    const hostname = url.hostname.toLowerCase();

    const blockedHosts = [
        "localhost",
        "localhost.localdomain"
    ];

    if (
        blockedHosts.includes(hostname) ||
        hostname.endsWith(".local") ||
        hostname.endsWith(".internal")
    ) {
        throw new Error("Please enter a publicly accessible website.");
    }

    const ipv4Match = hostname.match(
        /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/
    );

    if (ipv4Match) {
        const octets = ipv4Match.slice(1).map(Number);

        if (octets.some(octet => octet > 255)) {
            throw new Error("The IP address is invalid.");
        }

        const [a, b] = octets;

        const privateOrReserved =
            a === 0 ||
            a === 10 ||
            a === 127 ||
            a >= 224 ||
            (a === 169 && b === 254) ||
            (a === 172 && b >= 16 && b <= 31) ||
            (a === 192 && b === 168);

        if (privateOrReserved) {
            throw new Error("Please enter a publicly accessible website.");
        }
    }

    if (!hostname.includes(".")) {
        throw new Error("Please enter a valid public domain name.");
    }

    return url.href;
}


// =========================================
// LOADING AND ERROR STATES
// =========================================

function refreshIcons() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

function showLoading(isLoading) {
    if (auditLoading) {
        auditLoading.hidden = !isLoading;
    }

    if (startAuditBtn) {
        startAuditBtn.disabled = isLoading;

        startAuditBtn.innerHTML = isLoading
            ? '<i data-lucide="loader-circle"></i> Running Audit...'
            : '<i data-lucide="play"></i> Start Accessibility Audit';
    }

    refreshIcons();
}

function showError(message) {
    if (!auditError) return;

    auditError.textContent = message;
    auditError.hidden = false;
}

function clearError() {
    if (!auditError) return;

    auditError.textContent = "";
    auditError.hidden = true;
}


// =========================================
// SAVE AUDIT HISTORY
// Score is always stored as a whole number from 0 to 100.
// =========================================

function saveAuditHistory(report, results) {
    try {
        const storedHistory = localStorage.getItem(STORAGE_KEY);

        const history = storedHistory
            ? JSON.parse(storedHistory)
            : [];

        if (!Array.isArray(history)) {
            throw new Error("Saved audit history is not a valid array.");
        }

        const record = {
            id: Date.now(),

            website: report.finalUrl,

            score: Math.round(report.score * 100),

            strategy: report.strategy,

            date: new Date().toISOString(),

            passed: results.passed.length,

            failed: results.failed.length,

            manual: results.manual.length,

            issues: results.failed.map(issue => ({
                title: issue.title || "Accessibility issue",
                description: issue.description || "",
                scoreDisplayMode: issue.scoreDisplayMode || "",
                wcagReferences: issue.wcagReferences || []
            }))
        };

        history.push(record);

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(history.slice(-100))
        );

        return true;

    } catch (error) {
        console.error("AccessiCheck: could not save audit history.", error);

        return false;
    }
}


// =========================================
// CALL THE AUDIT BACKEND
// =========================================

async function runAccessibilityAudit(url, strategy) {

    // Wait for Firebase to restore the session, then get a fresh token
    const user = await waitForUser();

    if (!user) {
        throw new Error("Please sign in to run an audit.");
    }

    const token = await user.getIdToken();

    let response;

    try {
        response = await fetch(AUDIT_API, {
            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },

            body: JSON.stringify({
                url: url,
                strategy: strategy
            })
        });
    } catch (networkError) {
        // "Failed to fetch" means the browser could not get any response,
        // for example during a CORS block, a server crash, or a cold start.
        throw new Error(
            "Could not reach the audit server. It may be starting up " +
            "(free hosting can take up to a minute). Please try again."
        );
    }

    // Read the body as text first so non-JSON error pages do not break parsing
    const text = await response.text();

    let data = {};

    try {
        data = text ? JSON.parse(text) : {};
    } catch {
        data = {};
    }

    if (!response.ok) {
        throw new Error(
            data.error ||
            data.message ||
            `Audit failed with HTTP status ${response.status}.`
        );
    }

    if (!Array.isArray(data.audits)) {
        throw new Error(
            "The backend response does not contain a valid audits array."
        );
    }

    if (
        typeof data.score !== "number" ||
        !Number.isFinite(data.score) ||
        data.score < 0 ||
        data.score > 1
    ) {
        throw new Error(
            "The backend returned an invalid accessibility score."
        );
    }

    return {
        score: data.score,
        audits: data.audits,
        finalUrl: data.finalUrl || url,
        fetchTime: data.fetchTime || new Date().toISOString(),
        strategy: data.strategy || strategy
    };
}


// =========================================
// PROCESS WCAG REFERENCES
// =========================================

function getWCAGReferences(tags = []) {

    if (!Array.isArray(tags)) {
        return [];
    }

    return tags.filter(tag =>
        typeof tag === "string" &&
        /^wcag/i.test(tag)
    );
}


// =========================================
// PROCESS AUDIT RESULTS
// =========================================

function processAuditResults(report) {

    const failed = [];
    const passed = [];
    const manual = [];

    report.audits.forEach(audit => {

        if (!audit || typeof audit !== "object") {
            return;
        }

        const mode = audit.scoreDisplayMode;
        const score = audit.score;

        if (mode === "manual") {
            manual.push(audit);
            return;
        }

        if (
            mode === "notApplicable" ||
            mode === "informative" ||
            mode === "error"
        ) {
            return;
        }

        if (typeof score !== "number") {
            return;
        }

        if (score === 1) {
            passed.push(audit);
        } else if (score < 1) {
            failed.push({
                ...audit,
                wcagReferences: getWCAGReferences(audit.tags || [])
            });
        }
    });

    return {
        failed,
        passed,
        manual
    };
}


// =========================================
// SCORE DISPLAY
// The ring fill is driven by two CSS variables set here;
// audit.css draws the track and the arc.
// =========================================

function updateScore(score) {

    const numericScore = Math.round(score * 100);
    const degrees = Math.round(numericScore * 3.6);

    let color = SCORE_COLORS.poor;
    let description = "Needs significant improvement";

    if (numericScore >= 90) {
        color = SCORE_COLORS.strong;
        description = "Good automated accessibility score";
    } else if (numericScore >= 75) {
        color = SCORE_COLORS.good;
        description = "Good automated accessibility score";
    } else if (numericScore >= 50) {
        color = SCORE_COLORS.fair;
        description = "Accessibility improvements recommended";
    }

    if (accessibilityScore) {
        accessibilityScore.textContent = numericScore;
    }

    if (scoreCircle) {
        scoreCircle.style.setProperty("--score-fill", color);
        scoreCircle.style.setProperty("--score-degrees", `${degrees}deg`);
    }

    if (scoreDescription) {
        scoreDescription.textContent = description;
    }
}


// =========================================
// RENDER FAILED CHECKS
// =========================================

function renderIssues(issues) {

    if (!issuesList) return;

    if (!issues.length) {

        issuesList.innerHTML = `
            <div class="empty-issues">
                No failed automated accessibility checks were returned.
                This does not guarantee full WCAG compliance.
            </div>
        `;

        return;
    }

    issuesList.innerHTML = issues.map(issue => {

        const title = escapeHTML(
            issue.title || "Accessibility issue"
        );

        const description = escapeHTML(
            issue.description || "No description provided."
        );

        const displayValue = escapeHTML(
            issue.displayValue || "No additional details"
        );

        const mode = issue.scoreDisplayMode === "numeric"
            ? "Numeric check"
            : "Binary check";

        const wcag = issue.wcagReferences.length
            ? issue.wcagReferences.map(tag =>
                `<span>${escapeHTML(tag)}</span>`
              ).join("")
            : "<span>No WCAG tag supplied by Lighthouse</span>";

        return `
            <article class="issue-card">

                <div class="issue-card-header">
                    <div>
                        <h4>${title}</h4>
                        <p>${description}</p>
                    </div>

                    <span class="issue-severity">${escapeHTML(mode)}</span>
                </div>

                <div class="issue-meta">
                    ${wcag}
                    <span>${displayValue}</span>
                </div>

            </article>
        `;

    }).join("");
}


// =========================================
// RENDER MANUAL CHECKS
// =========================================

function renderManualChecks(checks) {

    if (!manualList) return;

    if (!checks.length) {

        manualList.innerHTML = `
            <div class="empty-issues">
                No manual checks were returned in this report.
                Human verification is still recommended.
            </div>
        `;

        return;
    }

    manualList.innerHTML = checks.map(check => `
        <div class="manual-item">
            <i data-lucide="clipboard-check"></i>
            <p>
                <strong>${escapeHTML(check.title || "Manual verification")}</strong>
                <br>
                ${escapeHTML(check.description || "This requirement needs human review.")}
            </p>
        </div>
    `).join("");
}


// =========================================
// DISPLAY COMPLETE RESULTS
// =========================================

function displayResults(report) {

    const results = processAuditResults(report);

    saveAuditHistory(report, results);

    currentIssues = results.failed;

    updateScore(report.score);

    if (failedCount) failedCount.textContent = results.failed.length;
    if (passedCount) passedCount.textContent = results.passed.length;
    if (manualCount) manualCount.textContent = results.manual.length;

    if (resultWebsite) {
        resultWebsite.textContent = report.finalUrl;
    }

    if (issueFilter) {
        issueFilter.value = "all";
    }

    renderIssues(currentIssues);
    renderManualChecks(results.manual);

    if (auditResults) auditResults.hidden = false;
    if (auditHelp) auditHelp.hidden = true;

    refreshIcons();

    if (auditResults) {
        auditResults.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}


// =========================================
// FORM SUBMISSION
// =========================================

if (auditForm) {

    auditForm.addEventListener("submit", async event => {

        event.preventDefault();

        clearError();

        if (auditResults) auditResults.hidden = true;

        try {

            const url = validateWebsiteURL(
                websiteUrlInput.value.trim()
            );

            const strategy = auditStrategy.value.trim().toLowerCase();

            if (!["desktop", "mobile"].includes(strategy)) {
                throw new Error("Please select a valid audit strategy.");
            }

            showLoading(true);

            const report = await runAccessibilityAudit(url, strategy);

            displayResults(report);

        } catch (error) {

            console.error("AccessiCheck audit error:", error);

            showError(
                error.message ||
                "Something went wrong while evaluating this website."
            );

            if (auditError) {
                auditError.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });
            }

        } finally {

            showLoading(false);

        }

    });
}


// =========================================
// ISSUE FILTER
// Filters by Lighthouse display mode (binary or numeric)
// =========================================

if (issueFilter) {

    issueFilter.addEventListener("change", () => {

        const selectedType = issueFilter.value;

        let filteredIssues = currentIssues;

        if (selectedType === "binary" || selectedType === "numeric") {
            filteredIssues = currentIssues.filter(issue =>
                issue.scoreDisplayMode === selectedType
            );
        }

        renderIssues(filteredIssues);

        refreshIcons();
    });
}


// =========================================
// NEW AUDIT BUTTON
// =========================================

if (newAuditBtn) {

    newAuditBtn.addEventListener("click", () => {

        if (auditForm) auditForm.reset();

        if (auditResults) auditResults.hidden = true;
        if (auditHelp) auditHelp.hidden = false;

        currentIssues = [];

        clearError();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });
}


// =========================================
// PREFILL FROM ?url= (Re-evaluate links)
// =========================================

function prefillFromQuery() {

    if (!websiteUrlInput) return;

    const params = new URLSearchParams(window.location.search);
    const url = params.get("url");

    if (url) {
        websiteUrlInput.value = url;
    }
}


// =========================================
// INITIALIZATION
// =========================================

document.addEventListener("DOMContentLoaded", () => {

    prefillFromQuery();

    refreshIcons();

});