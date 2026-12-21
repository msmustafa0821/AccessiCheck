/* =========================================
   ACCESSICHECK - IMPROVEMENT LAB
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // =========================================
    // 1. HELPERS
    // =========================================

    function refreshIcons() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }


    // =========================================
    // 2. ACCESSIBILITY LEARNING MODULES
    // =========================================

    const modules = {

        "alt-text": {
            title: "Alternative Text for Images",

            description:
                "Alternative text helps people using screen readers understand the purpose and meaning of informative images.",

            problem:
                "Images without meaningful alternative text may be announced as just 'image' or their filename, leaving users without important information.",

            impact:
                "Screen reader users may miss important visual information. Alternative text provides an accessible text equivalent for informative images.",

            badCode: `<img src="student.jpg">`,

            goodCode: `<img
    src="student.jpg"
    alt="Student reading a book in the library"
>`,

            wcag:
                "WCAG 2.2 - 1.1.1 Non-text Content (Level A). Informative non-text content must have a text alternative."
        },

        "contrast": {
            title: "Color Contrast",

            description:
                "Good color contrast makes text easier to read for people with low vision or color vision deficiencies.",

            problem:
                "Light gray text on a white background may be difficult to read, especially for people with low vision.",

            impact:
                "Insufficient contrast can make important information difficult or impossible to read. WCAG specifies minimum contrast ratios.",

            badCode: `/* Poor contrast */

.text {
    color: #cccccc;
    background: #ffffff;
}`,

            goodCode: `/* Improved contrast */

.text {
    color: #1f2937;
    background: #ffffff;
}`,

            wcag:
                "WCAG 2.2 - 1.4.3 Contrast (Minimum) (Level AA). Normal text generally requires a contrast ratio of at least 4.5:1."
        },

        "keyboard": {
            title: "Keyboard Accessibility",

            description:
                "A website should be usable with a keyboard without requiring a mouse or touchscreen.",

            problem:
                "Using clickable elements such as divs without keyboard support can prevent keyboard users from activating important actions.",

            impact:
                "People who cannot use a mouse may be unable to navigate or interact with the website.",

            badCode: `<div onclick="submitForm()">
    Submit
</div>`,

            goodCode: `<button
    type="button"
    onclick="submitForm()">
    Submit
</button>`,

            wcag:
                "WCAG 2.2 - 2.1.1 Keyboard (Level A). All functionality must be operable through a keyboard interface."
        },

        "forms": {
            title: "Accessible Forms",

            description:
                "Every form control should have a clear, programmatically associated label.",

            problem:
                "A placeholder alone does not provide a persistent accessible label for a form field.",

            impact:
                "Screen reader users may not understand what information is expected in a form field.",

            badCode: `<input
    type="email"
    placeholder="Enter your email"
>`,

            goodCode: `<label for="email">
    Email Address
</label>

<input
    type="email"
    id="email"
    name="email"
>`,

            wcag:
                "WCAG 2.2 - 3.3.2 Labels or Instructions (Level A). Labels or instructions must be provided when content requires user input."
        },

        "headings": {
            title: "Heading Hierarchy",

            description:
                "Semantic headings organize content into meaningful sections and help users navigate a webpage.",

            problem:
                "Using heading levels randomly can create a confusing document structure.",

            impact:
                "Screen reader users often navigate pages by headings. An illogical structure makes finding information harder.",

            badCode: `<h1>Welcome</h1>

<h4>Our Services</h4>

<h2>About Us</h2>`,

            goodCode: `<h1>Welcome</h1>

<h2>About Us</h2>

<h2>Our Services</h2>`,

            wcag:
                "WCAG 2.2 - 1.3.1 Info and Relationships (Level A). Information and relationships conveyed through presentation must be programmatically determinable."
        },

        "buttons": {
            title: "Accessible Buttons",

            description:
                "Interactive controls need meaningful accessible names and visible keyboard focus indicators.",

            problem:
                "An icon-only button without an accessible name may not communicate its purpose to screen reader users.",

            impact:
                "Users may not understand what an interactive control does, and keyboard users may lose track of their current position.",

            badCode: `<button>
    <i class="search-icon"></i>
</button>`,

            goodCode: `<button
    type="button"
    aria-label="Search">
    <i class="search-icon"
       aria-hidden="true"></i>
</button>

<style>
button:focus-visible {
    outline: 3px solid #FF6B35;
    outline-offset: 3px;
}
</style>`,

            wcag:
                "WCAG 2.2 - 4.1.2 Name, Role, Value (Level A) and 2.4.7 Focus Visible (Level AA). Interactive controls need accessible names and visible keyboard focus."
        }
    };


    // =========================================
    // 3. ELEMENTS
    // =========================================

    const solutionSection = document.getElementById("solutionSection");
    const solutionTitle = document.getElementById("solutionTitle");
    const solutionDescription = document.getElementById("solutionDescription");
    const solutionProblem = document.getElementById("solutionProblem");
    const solutionImpact = document.getElementById("solutionImpact");
    const badCode = document.getElementById("badCode");
    const goodCode = document.getElementById("goodCode");
    const wcagReference = document.getElementById("wcagReference");
    const closeSolution = document.getElementById("closeSolution");

    // Button that opened the panel, so focus can return to it on close
    let lastOpenedButton = null;


    // =========================================
    // 4. OPEN AND CLOSE THE SOLUTION PANEL
    // =========================================

    function openModule(moduleId, triggerButton) {

        const module = modules[moduleId];

        if (!module || !solutionSection) {
            return;
        }

        lastOpenedButton = triggerButton || null;

        solutionTitle.textContent = module.title;
        solutionDescription.textContent = module.description;
        solutionProblem.textContent = module.problem;
        solutionImpact.textContent = module.impact;
        badCode.textContent = module.badCode;
        goodCode.textContent = module.goodCode;
        wcagReference.textContent = module.wcag;

        solutionSection.hidden = false;

        // Scroll so the panel sits below the sticky topbar on app pages
        solutionSection.style.scrollMarginTop = "110px";

        solutionSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        // Move focus to the heading so screen reader and keyboard users land on the new content
        solutionTitle.setAttribute("tabindex", "-1");
        solutionTitle.focus({ preventScroll: true });

        refreshIcons();
    }

    function closeModule() {

        if (!solutionSection || solutionSection.hidden) {
            return;
        }

        solutionSection.hidden = true;

        // Return focus to the button that opened the panel
        if (lastOpenedButton && document.body.contains(lastOpenedButton)) {
            lastOpenedButton.focus();
        }

        lastOpenedButton = null;
    }


    // =========================================
    // 5. EVENTS
    // =========================================

    document.querySelectorAll("[data-module]").forEach(button => {
        button.addEventListener("click", () => {
            openModule(button.dataset.module, button);
        });
    });

    if (closeSolution) {
        closeSolution.addEventListener("click", closeModule);
    }

    // Escape closes the open panel
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeModule();
        }
    });


    // =========================================
    // 6. INITIALISE
    // =========================================

    refreshIcons();

});