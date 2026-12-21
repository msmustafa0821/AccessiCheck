/* =========================================
   ACCESSICHECK - DASHBOARD
   Reads saved audit history from localStorage
========================================= */

const STORAGE_KEY = "accessiCheckAuditHistory";


// =====================================
// GOVERNMENT WEBSITE DIRECTORY
// =====================================

const websites = [
    {
        id: 1,
        name: "India.gov.in",
        abbreviation: "IN",
        category: "National Portal",
        url: "https://www.india.gov.in/",
        description: "National portal providing access to Indian government information and services."
    },
    {
        id: 2,
        name: "UIDAI",
        abbreviation: "UA",
        category: "Identity Services",
        url: "https://uidai.gov.in/",
        description: "Official Aadhaar identity and authentication services."
    },
    {
        id: 3,
        name: "Income Tax Portal",
        abbreviation: "IT",
        category: "Tax Services",
        url: "https://www.incometax.gov.in/",
        description: "Online income tax filing and taxpayer services."
    },
    {
        id: 4,
        name: "Passport Seva",
        abbreviation: "PS",
        category: "Passport Services",
        url: "https://www.passportindia.gov.in/",
        description: "Passport application and citizen passport services."
    },
    {
        id: 5,
        name: "MyGov",
        abbreviation: "MG",
        category: "Citizen Engagement",
        url: "https://www.mygov.in/",
        description: "Citizen participation and government engagement platform."
    },
    {
        id: 6,
        name: "DigiLocker",
        abbreviation: "DL",
        category: "Digital Documents",
        url: "https://www.digilocker.gov.in/",
        description: "Digital document storage and verification platform."
    },
    {
        id: 7,
        name: "Voters' Service Portal",
        abbreviation: "VS",
        category: "Election Services",
        url: "https://voters.eci.gov.in/",
        description: "Election-related registration and voter services."
    },
    {
        id: 8,
        name: "National Career Service",
        abbreviation: "NCS",
        category: "Employment",
        url: "https://www.ncs.gov.in/",
        description: "Employment, career and job-seeking services."
    },
    {
        id: 9,
        name: "EPFO",
        abbreviation: "EP",
        category: "Social Security",
        url: "https://www.epfindia.gov.in/",
        description: "Employees' provident fund and pension-related services."
    },
    {
        id: 10,
        name: "IRCTC",
        abbreviation: "IR",
        category: "Transport",
        url: "https://www.irctc.co.in/",
        description: "Indian railway ticket booking and travel services."
    }
];


// =====================================
// READ SAVED AUDIT HISTORY
// Score is returned as a 0 to 1 value so the
// existing averaging logic keeps working.
// =====================================

function getAuditHistory() {
    try {
        const history = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

        if (!Array.isArray(history)) return [];

        return history.map(audit => {
            let score = null;

            if (typeof audit.score === "number" && Number.isFinite(audit.score)) {
                // Stored as 0 to 100 by audit.js; older records may be 0 to 1
                score = audit.score > 1 ? audit.score / 100 : audit.score;
            }

            return {
                ...audit,
                finalUrl: audit.finalUrl || audit.website,
                fetchTime: audit.fetchTime || audit.date,
                score,
                failedCount: Number(audit.failedCount ?? audit.failed ?? 0),
                passedCount: Number(audit.passedCount ?? audit.passed ?? 0),
                manualCount: Number(audit.manualCount ?? audit.manual ?? 0),
                issues: Array.isArray(audit.issues) ? audit.issues : []
            };
        });

    } catch (error) {
        console.error("Could not read audit history:", error);
        return [];
    }
}


// =====================================
// WEBSITE IDENTIFICATION
// =====================================

function getWebsiteKey(url) {
    try {
        return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
        return String(url || "").toLowerCase();
    }
}


// =====================================
// LATEST AUDIT PER WEBSITE
// =====================================

function getLatestWebsiteAudits(history) {

    const latestAudits = new Map();

    history.forEach(audit => {

        if (!audit.finalUrl) return;

        const key = getWebsiteKey(audit.finalUrl);
        const existing = latestAudits.get(key);

        const currentTime = new Date(audit.fetchTime).getTime() || 0;
        const existingTime = existing
            ? new Date(existing.fetchTime).getTime() || 0
            : 0;

        if (!existing || currentTime >= existingTime) {
            latestAudits.set(key, audit);
        }
    });

    return latestAudits;
}


// =====================================
// DASHBOARD DATE
// =====================================

function displayCurrentDate() {

    const dateElement = document.getElementById("currentDate");

    if (!dateElement) return;

    dateElement.textContent = new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


// =====================================
// DASHBOARD STATISTICS
// =====================================

function loadDashboardStats() {

    const history = getAuditHistory();
    const latestAudits = [...getLatestWebsiteAudits(history).values()];

    const totalWebsites = document.getElementById("totalWebsites");
    const averageScore = document.getElementById("averageScore");
    const totalViolations = document.getElementById("totalViolations");
    const totalAudits = document.getElementById("totalAudits");

    if (totalWebsites) {
        totalWebsites.textContent = websites.length;
    }

    const scoredAudits = latestAudits.filter(
        audit => typeof audit.score === "number"
    );

    if (averageScore) {
        if (scoredAudits.length) {
            const average = scoredAudits.reduce(
                (sum, audit) => sum + audit.score,
                0
            ) / scoredAudits.length;

            averageScore.textContent = `${Math.round(average * 100)}%`;
        } else {
            averageScore.textContent = "--";
        }
    }

    if (totalViolations) {
        const violations = latestAudits.reduce(
            (sum, audit) => sum + audit.failedCount,
            0
        );

        totalViolations.textContent = latestAudits.length ? violations : "--";
    }

    if (totalAudits) {
        totalAudits.textContent = history.length;
    }
}


// =====================================
// SCORE DISTRIBUTION CHART
// Uses the .chart-column and .chart-bar classes from dashboard.css
// =====================================

function renderScoreChart() {

    const chart = document.getElementById("scoreChart");

    if (!chart) return;

    const latestAudits = [
        ...getLatestWebsiteAudits(getAuditHistory()).values()
    ].filter(audit => typeof audit.score === "number");

    if (!latestAudits.length) {
        chart.innerHTML = `
            <div class="chart-placeholder">
                No verified accessibility scores yet.
                <br>
                Complete website audits to generate this chart.
            </div>
        `;
        return;
    }

    const ranges = [
        { label: "Strong", min: 90, max: 100, tone: "green-dot" },
        { label: "Good", min: 75, max: 89, tone: "blue-dot" },
        { label: "Needs improvement", min: 50, max: 74, tone: "orange-dot" },
        { label: "Poor", min: 0, max: 49, tone: "red-dot" }
    ];

    const counts = ranges.map(range =>
        latestAudits.filter(audit => {
            const score = Math.round(audit.score * 100);
            return score >= range.min && score <= range.max;
        }).length
    );

    const maxCount = Math.max(...counts, 1);

    chart.innerHTML = ranges.map((range, index) => {

        const count = counts[index];
        const heightPercent = Math.round((count / maxCount) * 100);

        return `
            <div class="chart-column">
                <strong>${count}</strong>
                <div class="chart-bar ${range.tone}" style="height:${heightPercent}%"></div>
                <small>${range.label}</small>
            </div>
        `;

    }).join("");
}


// =====================================
// FAILED CHECKS BY TYPE
// Uses the .severity-* classes from dashboard.css
// =====================================

function renderFindingsChart() {

    const chart = document.getElementById("severityChart");

    if (!chart) return;

    const latestAudits = [
        ...getLatestWebsiteAudits(getAuditHistory()).values()
    ];

    if (!latestAudits.length) {
        chart.innerHTML = `
            <div class="chart-placeholder">
                No recorded violations yet.
                <br>
                Audit findings will appear here.
            </div>
        `;
        return;
    }

    let binaryCount = 0;
    let numericCount = 0;

    latestAudits.forEach(audit => {
        audit.issues.forEach(issue => {
            if (issue.scoreDisplayMode === "binary") binaryCount++;
            if (issue.scoreDisplayMode === "numeric") numericCount++;
        });
    });

    const total = binaryCount + numericCount;

    const rows = [
        { label: "Binary failed checks", count: binaryCount, fill: "var(--soft-white)" },
        { label: "Numeric failed checks", count: numericCount, fill: "var(--flame-orange)" }
    ];

    chart.innerHTML = rows.map(row => {

        const width = total ? Math.round((row.count / total) * 100) : 0;

        return `
            <div class="severity-item">
                <div class="severity-label">
                    <span>${row.label}</span>
                    <span>${row.count}</span>
                </div>
                <div class="severity-track">
                    <div class="severity-fill" style="width:${width}%; background:${row.fill}"></div>
                </div>
            </div>
        `;

    }).join("") + `
        <p class="chart-placeholder" style="padding:10px 0 0; text-align:left;">
            Based on the latest audit for each website.
        </p>
    `;
}


// =====================================
// WCAG COVERAGE INFORMATION
// =====================================

function renderPrincipleInformation() {

    const principleList = document.getElementById("principleList");

    if (!principleList) return;

    principleList.innerHTML = `
        <div class="empty-message">
            <strong>Manual principle mapping pending</strong>
            <p>
                Lighthouse provides WCAG-related tags for individual checks,
                but these alone do not establish complete coverage of the four
                WCAG principles: Perceivable, Operable, Understandable and Robust.
            </p>
            <p>A separate mapping and manual review workflow will be added in a future milestone.</p>
        </div>
    `;
}


// =====================================
// DASHBOARD WEBSITE TABLE
// =====================================

function loadDashboardWebsiteTable() {

    const table = document.getElementById("dashboardWebsiteTable");

    if (!table) return;

    const latestAudits = getLatestWebsiteAudits(getAuditHistory());

    table.innerHTML = "";

    websites.slice(0, 5).forEach(website => {

        const audit = latestAudits.get(getWebsiteKey(website.url));

        const row = document.createElement("tr");

        const nameCell = `
            <div class="website-name">
                <div class="website-avatar">${website.abbreviation}</div>
                ${website.name}
            </div>
        `;

        if (audit && typeof audit.score === "number") {

            const score = Math.round(audit.score * 100);

            row.innerHTML = `
                <td>${nameCell}</td>
                <td>${website.category}</td>
                <td><span class="score-pill">${score}%</span></td>
                <td>${audit.failedCount}</td>
                <td><span class="status-pill status-success">Evaluated</span></td>
                <td>
                    <a href="audit.html?url=${encodeURIComponent(website.url)}" class="table-action">
                        Re-evaluate
                    </a>
                </td>
            `;

        } else {

            row.innerHTML = `
                <td>${nameCell}</td>
                <td>${website.category}</td>
                <td><span class="score-pill status-pending">Not evaluated</span></td>
                <td>--</td>
                <td><span class="status-pill status-pending">Pending</span></td>
                <td>
                    <a href="audit.html?url=${encodeURIComponent(website.url)}" class="table-action">
                        Evaluate
                    </a>
                </td>
            `;
        }

        table.appendChild(row);
    });
}


// =====================================
// WEBSITE DIRECTORY
// =====================================

function renderWebsiteCards(list) {

    const websiteGrid = document.getElementById("websiteGrid");
    const resultCount = document.getElementById("resultCount");
    const websiteCount = document.getElementById("websiteCount");
    const noResults = document.getElementById("noResults");

    if (!websiteGrid) return;

    const latestAudits = getLatestWebsiteAudits(getAuditHistory());

    websiteGrid.innerHTML = "";

    if (resultCount) {
        resultCount.textContent = `Showing ${list.length} of ${websites.length} websites`;
    }

    if (websiteCount) {
        websiteCount.textContent = list.length;
    }

    if (!list.length) {
        if (noResults) noResults.hidden = false;
        return;
    }

    if (noResults) noResults.hidden = true;

    list.forEach(website => {

        const audit = latestAudits.get(getWebsiteKey(website.url));

        const hasScore = audit && typeof audit.score === "number";
        const score = hasScore ? `${Math.round(audit.score * 100)}%` : "--";

        const card = document.createElement("article");
        card.className = "website-card";

        card.innerHTML = `
            <div class="website-card-top">
                <div class="website-logo">${website.abbreviation}</div>
                <span class="status-pill ${hasScore ? "status-success" : "status-pending"}">
                    ${hasScore ? "Evaluated" : "Not evaluated"}
                </span>
            </div>

            <h3>${website.name}</h3>
            <p class="website-category">${website.category}</p>
            <p class="website-category">${website.description}</p>

            <a href="${website.url}" target="_blank" rel="noopener noreferrer" class="website-url">
                Visit official website ↗
            </a>

            <div class="website-card-meta">
                <span>WCAG 2.2 AA target</span>
                <span>Score: ${score}</span>
            </div>

            <div class="website-card-footer">
                <span class="status-pill ${hasScore ? "status-success" : "status-pending"}">
                    ${hasScore ? `${audit.failedCount} failed checks` : "Audit pending"}
                </span>

                <a href="audit.html?url=${encodeURIComponent(website.url)}">
                    Evaluate
                    <i data-lucide="arrow-up-right"></i>
                </a>
            </div>
        `;

        websiteGrid.appendChild(card);
    });

    if (window.lucide) {
        window.lucide.createIcons();
    }
}


// =====================================
// SEARCH AND FILTER
// =====================================

function setupWebsiteFilters() {

    const searchInput = document.getElementById("websiteSearch");
    const categoryFilter = document.getElementById("categoryFilter");
    const resetButton = document.getElementById("resetFilters");

    if (!searchInput || !categoryFilter) return;

    function applyFilters() {

        const searchValue = searchInput.value.toLowerCase().trim();
        const selectedCategory = categoryFilter.value;

        const filteredWebsites = websites.filter(website => {

            const matchesSearch =
                website.name.toLowerCase().includes(searchValue) ||
                website.category.toLowerCase().includes(searchValue) ||
                website.description.toLowerCase().includes(searchValue);

            const matchesCategory =
                selectedCategory === "all" ||
                website.category === selectedCategory;

            return matchesSearch && matchesCategory;
        });

        renderWebsiteCards(filteredWebsites);
    }

    searchInput.addEventListener("input", applyFilters);
    categoryFilter.addEventListener("change", applyFilters);

    resetButton?.addEventListener("click", () => {
        searchInput.value = "";
        categoryFilter.value = "all";
        renderWebsiteCards(websites);
    });
}


// =====================================
// INITIALIZATION
// The sidebar toggle now lives in main.js.
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    const currentPage = document.body.dataset.page;

    if (currentPage === "dashboard") {
        displayCurrentDate();
        loadDashboardStats();
        loadDashboardWebsiteTable();
        renderScoreChart();
        renderFindingsChart();
        renderPrincipleInformation();
    }

    if (currentPage === "websites") {
        renderWebsiteCards(websites);
        setupWebsiteFilters();
    }

    if (window.lucide) {
        window.lucide.createIcons();
    }
});