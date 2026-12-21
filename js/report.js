/* =========================================
   ACCESSICHECK - REPORTS PAGE
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const STORAGE_KEY = "accessiCheckAuditHistory";

    // =========================================
    // 1. ELEMENTS
    // =========================================

    const totalAuditsEl = document.getElementById("reportTotalAudits");
    const totalWebsitesEl = document.getElementById("reportTotalWebsites");
    const averageScoreEl = document.getElementById("reportAverageScore");
    const totalIssuesEl = document.getElementById("reportTotalIssues");

    const searchInput = document.getElementById("reportSearch");
    const historyTable = document.getElementById("reportHistoryTable");
    const emptyState = document.getElementById("reportEmptyState");

    const detailedReport = document.getElementById("detailedReport");
    const closeButton = document.getElementById("closeDetailedReport");
    const downloadPDFButton = document.getElementById("downloadPDF");

    // ID of the audit currently shown in the detail view
    let selectedAuditId = null;


    // =========================================
    // 2. HELPERS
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

    function refreshIcons() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    function getHostname(url) {
        try {
            return new URL(url).hostname.replace(/^www\./, "");
        } catch {
            return String(url || "Unknown website");
        }
    }

    function formatDate(dateValue) {
        if (!dateValue) return "Date unavailable";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    // Score tier used for the badge class
    function getScoreTier(score) {
        if (score === null) return "na";
        if (score >= 75) return "good";
        if (score >= 50) return "average";
        return "poor";
    }


    // =========================================
    // 3. LOAD AND NORMALISE HISTORY
    // Score is always 0 to 100, or null if missing.
    // =========================================

    function getAuditHistory() {
        try {
            const savedData = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            if (!Array.isArray(savedData)) {
                return [];
            }

            return savedData.map((audit, index) => {

                let score = null;

                if (typeof audit.score === "number" && Number.isFinite(audit.score)) {
                    // Older records may hold a 0 to 1 value
                    const value = audit.score <= 1 && audit.score !== 0
                        ? audit.score * 100
                        : audit.score;

                    score = Math.max(0, Math.min(100, Math.round(value)));
                }

                return {
                    ...audit,

                    id: String(audit.id ?? `audit-${index}`),

                    website: audit.website || audit.finalUrl || "Unknown website",

                    date: audit.date || audit.fetchTime || null,

                    strategy: audit.strategy || "Unknown",

                    score,

                    passed: Number(audit.passed ?? audit.passedCount ?? 0),

                    failed: Number(audit.failed ?? audit.failedCount ?? 0),

                    manual: Number(audit.manual ?? audit.manualCount ?? 0),

                    issues: Array.isArray(audit.issues) ? audit.issues : []
                };
            });

        } catch (error) {
            console.error("Unable to read audit history:", error);
            return [];
        }
    }

    const auditHistory = getAuditHistory().sort((a, b) => {
        const dateA = new Date(a.date || 0).getTime() || 0;
        const dateB = new Date(b.date || 0).getTime() || 0;

        return dateB - dateA;
    });


    // =========================================
    // 4. STATISTICS
    // =========================================

    function updateStatistics() {

        if (totalAuditsEl) {
            totalAuditsEl.textContent = auditHistory.length;
        }

        const uniqueWebsites = new Set(
            auditHistory.map(audit => getHostname(audit.website))
        );

        if (totalWebsitesEl) {
            totalWebsitesEl.textContent = uniqueWebsites.size;
        }

        const scored = auditHistory.filter(audit => audit.score !== null);

        const average = scored.length
            ? Math.round(
                scored.reduce((total, audit) => total + audit.score, 0) /
                scored.length
            )
            : null;

        if (averageScoreEl) {
            averageScoreEl.textContent = average !== null ? `${average}%` : "N/A";
        }

        if (totalIssuesEl) {
            totalIssuesEl.textContent = auditHistory.reduce(
                (total, audit) => total + audit.failed,
                0
            );
        }
    }


    // =========================================
    // 5. HISTORY TABLE
    // =========================================

    function renderHistory(searchTerm = "") {

        if (!historyTable) return;

        const term = searchTerm.toLowerCase();

        const filteredAudits = auditHistory.filter(audit =>
            audit.website.toLowerCase().includes(term)
        );

        if (filteredAudits.length === 0) {

            historyTable.innerHTML = "";

            if (emptyState) {
                emptyState.hidden = false;

                const emptyMessage = emptyState.querySelector("p");

                if (emptyMessage) {
                    emptyMessage.textContent = auditHistory.length === 0
                        ? "Run an accessibility audit to create your first report."
                        : "No reports match your search.";
                }
            }

            return;
        }

        if (emptyState) {
            emptyState.hidden = true;
        }

        historyTable.innerHTML = filteredAudits.map(audit => {

            const tier = getScoreTier(audit.score);

            const scoreText = audit.score !== null
                ? `${audit.score}%`
                : "N/A";

            return `
                <tr>
                    <td>
                        <strong>${escapeHTML(getHostname(audit.website))}</strong>
                        <small>${escapeHTML(audit.website)}</small>
                    </td>

                    <td>${escapeHTML(formatDate(audit.date))}</td>

                    <td>${escapeHTML(audit.strategy)}</td>

                    <td>
                        <span class="report-score ${tier}">${scoreText}</span>
                    </td>

                    <td>${escapeHTML(audit.failed)}</td>

                    <td>
                        <button
                            type="button"
                            class="report-view-btn"
                            data-audit-id="${escapeHTML(audit.id)}">
                            View Report
                        </button>
                    </td>
                </tr>
            `;
        }).join("");

        refreshIcons();
    }


    // =========================================
    // 6. DETAIL VIEW
    // =========================================

    function setText(id, value) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    }

    function showDetailedReport(audit) {

        if (!detailedReport) return;

        selectedAuditId = audit.id;

        setText("detailWebsite", audit.website);
        setText("detailScore", audit.score !== null ? `${audit.score}%` : "Unavailable");
        setText("detailPassed", audit.passed);
        setText("detailFailed", audit.failed);
        setText("detailManual", audit.manual);
        setText("detailDate", formatDate(audit.date));
        setText("detailStrategy", audit.strategy);

        const issuesContainer = document.getElementById("detailIssues");

        if (issuesContainer) {

            if (audit.issues.length > 0) {

                issuesContainer.innerHTML = audit.issues.map(issue => {

                    const references = Array.isArray(issue.wcagReferences)
                        ? issue.wcagReferences
                        : [];

                    const referenceHTML = references.map(reference => `
                        <span class="wcag-tag">
                            ${escapeHTML(
                                typeof reference === "string"
                                    ? reference
                                    : reference.name || reference.id || "WCAG reference"
                            )}
                        </span>
                    `).join("");

                    return `
                        <div class="report-issue-card">
                            <h4>${escapeHTML(issue.title || "Accessibility issue")}</h4>
                            <p>${escapeHTML(issue.description || "No additional description was saved.")}</p>
                            ${referenceHTML}
                        </div>
                    `;

                }).join("");

            } else {

                issuesContainer.innerHTML = `
                    <p class="report-info-message">
                        No detailed findings are saved for this audit.
                        Older records may contain counts only.
                    </p>
                `;
            }
        }

        const manualContainer = document.getElementById("detailManualChecks");

        if (manualContainer) {
            manualContainer.innerHTML = `
                <p class="report-info-message">
                    Manual checks recorded: <strong>${escapeHTML(audit.manual)}</strong>.
                    Individual manual check descriptions are not stored in this audit record.
                </p>
            `;
        }

        detailedReport.hidden = false;

        detailedReport.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        refreshIcons();
    }

    function hideDetailedReport() {
        if (detailedReport) {
            detailedReport.hidden = true;
        }

        selectedAuditId = null;
    }


    // =========================================
    // 7. EVENTS
    // =========================================

    if (historyTable) {
        historyTable.addEventListener("click", event => {

            const button = event.target.closest(".report-view-btn");

            if (!button) return;

            const selectedAudit = auditHistory.find(
                audit => audit.id === button.dataset.auditId
            );

            if (selectedAudit) {
                showDetailedReport(selectedAudit);
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", event => {
            renderHistory(event.target.value.trim());
        });
    }

    if (closeButton) {
        closeButton.addEventListener("click", hideDetailedReport);
    }


    // =========================================
    // 8. PDF REPORT
    // =========================================

    function downloadAuditPDF(audit) {

        if (!window.jspdf || !window.jspdf.jsPDF) {
            alert("PDF library not loaded. Please check your internet connection and refresh the page.");
            return;
        }

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF();

        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        const margin = 18;
        const contentWidth = pageWidth - margin * 2;
        let y = 20;

        function addText(text, options = {}) {

            const {
                size = 10,
                bold = false,
                color = [55, 65, 81],
                gap = 6
            } = options;

            pdf.setFont("helvetica", bold ? "bold" : "normal");
            pdf.setFontSize(size);
            pdf.setTextColor(...color);

            const lines = pdf.splitTextToSize(String(text ?? ""), contentWidth);
            const requiredHeight = lines.length * (size * 0.45) + gap;

            if (y + requiredHeight > pageHeight - 18) {
                pdf.addPage();
                y = 20;
            }

            pdf.text(lines, margin, y);
            y += requiredHeight;
        }

        function addSection(title) {

            y += 3;

            if (y + 15 > pageHeight - 18) {
                pdf.addPage();
                y = 20;
            }

            pdf.setFillColor(17, 17, 17);
            pdf.roundedRect(margin, y - 5, contentWidth, 10, 2, 2, "F");

            addText(title, {
                size: 11,
                bold: true,
                color: [255, 107, 53],
                gap: 7
            });
        }

        // Header band in the brand's jet black with soft white text
        pdf.setFillColor(17, 17, 17);
        pdf.rect(0, 0, pageWidth, 43, "F");

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(22);
        pdf.setTextColor(245, 243, 239);
        pdf.text("AccessiCheck", margin, 19);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);
        pdf.setTextColor(245, 243, 239);
        pdf.text("Website Accessibility Audit Report", margin, 29);

        y = 55;

        addSection("WEBSITE INFORMATION");
        addText(`Website: ${audit.website}`, { bold: true });
        addText(`Audit Date: ${formatDate(audit.date)}`);
        addText(`Device Strategy: ${audit.strategy}`);

        addSection("ACCESSIBILITY SCORE");
        addText(
            audit.score !== null ? `${audit.score}%` : "Score unavailable for this audit",
            {
                size: 22,
                bold: true,
                color: [255, 107, 53]
            }
        );

        addSection("AUDIT SUMMARY");
        addText(`Passed Checks: ${audit.passed}`);
        addText(`Failed Checks: ${audit.failed}`);
        addText(`Manual Checks Recorded: ${audit.manual}`);

        addSection("ACCESSIBILITY FINDINGS");

        if (audit.issues.length > 0) {

            audit.issues.forEach((issue, index) => {

                addText(`${index + 1}. ${issue.title || "Accessibility issue"}`, {
                    bold: true,
                    color: [17, 17, 17],
                    gap: 5
                });

                addText(issue.description || "No additional description available.", {
                    gap: 4
                });

                const references = Array.isArray(issue.wcagReferences)
                    ? issue.wcagReferences
                        .map(reference =>
                            typeof reference === "string"
                                ? reference
                                : reference.name || reference.id || ""
                        )
                        .filter(Boolean)
                    : [];

                if (references.length > 0) {
                    addText(`WCAG References: ${references.join(", ")}`, {
                        size: 9,
                        color: [255, 107, 53]
                    });
                }

                y += 3;
            });

        } else {
            addText("Detailed Lighthouse findings were not saved for this audit record.");
        }

        addSection("MANUAL REVIEW");
        addText(`Manual checks recorded: ${audit.manual}.`);
        addText("Individual manual check descriptions are not stored in this audit record.");

        // Footer on every page, drawn after all pages exist
        const totalPages = pdf.internal.getNumberOfPages();

        for (let page = 1; page <= totalPages; page++) {

            pdf.setPage(page);
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(8);
            pdf.setTextColor(120, 120, 120);

            pdf.text("Generated by AccessiCheck", margin, pageHeight - 9);

            pdf.text(
                `Page ${page} of ${totalPages}`,
                pageWidth - margin,
                pageHeight - 9,
                { align: "right" }
            );
        }

        const safeFilename = getHostname(audit.website).replace(/[^a-z0-9.-]/gi, "_");

        pdf.save(`AccessiCheck_Report_${safeFilename}.pdf`);
    }

    if (downloadPDFButton) {
        downloadPDFButton.addEventListener("click", () => {

            if (!detailedReport || detailedReport.hidden || !selectedAuditId) {
                return;
            }

            // Look up by stored ID, so two audits of one website stay distinct
            const selectedAudit = auditHistory.find(
                audit => audit.id === selectedAuditId
            );

            if (selectedAudit) {
                downloadAuditPDF(selectedAudit);
            }
        });
    }


    // =========================================
    // 9. INITIALISE
    // =========================================

    updateStatistics();
    renderHistory();
    refreshIcons();

});