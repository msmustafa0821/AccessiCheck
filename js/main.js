// =====================================
// ACCESSICHECK - MAIN JAVASCRIPT
// Shared by every page
// =====================================

const THEME_KEY = "accessiCheckTheme";

function initializeIcons() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}


// =====================================
// THEME (dark default, light optional)
// =====================================

function getTheme() {
    return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;

    try {
        localStorage.setItem(THEME_KEY, theme);
    } catch {
        // Storage may be blocked; the theme still applies for this page
    }

    const button = document.getElementById("themeToggle");

    if (button) {
        const isLight = theme === "light";
        const label = isLight ? "Switch to dark theme" : "Switch to light theme";

        button.setAttribute("aria-label", label);
        button.setAttribute("title", label);
        button.innerHTML = isLight
            ? '<i data-lucide="moon"></i>'
            : '<i data-lucide="sun"></i>';

        initializeIcons();
    }
}

function createThemeToggle() {
    if (document.getElementById("themeToggle")) return;

    const button = document.createElement("button");
    button.id = "themeToggle";
    button.type = "button";
    button.className = "theme-toggle";

    const navActions = document.querySelector(".nav-actions");
    const topbarActions = document.querySelector(
        ".dashboard-topbar .topbar-right, .dashboard-topbar .topbar-actions"
    );

    if (navActions) {
        navActions.prepend(button);
    } else if (topbarActions) {
        topbarActions.prepend(button);
    } else {
        return;
    }

    button.addEventListener("click", () => {
        applyTheme(getTheme() === "light" ? "dark" : "light");
    });

    applyTheme(getTheme());
}


// =====================================
// SIGN-OUT BUTTON (sidebar, shown when signed in)
// Loads auth lazily so pages without auth still work
// =====================================

async function createSignOutButton() {
    const sidebarBottom = document.querySelector(".sidebar-bottom");

    if (!sidebarBottom || document.getElementById("signOutBtn")) return;

    try {
        const { onUserChange, signOutUser } = await import("./auth.js");

        const button = document.createElement("button");
        button.id = "signOutBtn";
        button.type = "button";
        button.className = "sidebar-link sign-out-link";
        button.hidden = true;
        button.innerHTML = '<i data-lucide="log-out"></i><span>Sign out</span>';

        sidebarBottom.prepend(button);

        onUserChange(user => {
            button.hidden = !user;
        });

        button.addEventListener("click", async () => {
            await signOutUser();
            window.location.replace("index.html");
        });

        initializeIcons();
    } catch (error) {
        console.error("Sign-out button could not load:", error);
    }
}


// =====================================
// PUBLIC NAVBAR (index.html, about.html, login.html)
// =====================================

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
        const isOpen = navLinks.classList.toggle("show");

        menuToggle.setAttribute("aria-expanded", String(isOpen));

        menuToggle.innerHTML = isOpen
            ? '<i data-lucide="x"></i>'
            : '<i data-lucide="menu"></i>';

        initializeIcons();
    });

    navLinks.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("show");
            menuToggle.setAttribute("aria-expanded", "false");
        });
    });
}


// =====================================
// APP SIDEBAR (all sidebar pages)
// =====================================

const sidebarToggle = document.getElementById("sidebarToggle");
const sidebar = document.getElementById("sidebar");

if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener("click", () => {
        const isOpen = sidebar.classList.toggle("open");

        sidebarToggle.setAttribute("aria-expanded", String(isOpen));
    });

    document.addEventListener("click", event => {
        if (window.innerWidth > 900) return;

        const clickedInside =
            sidebar.contains(event.target) ||
            sidebarToggle.contains(event.target);

        if (!clickedInside && sidebar.classList.contains("open")) {
            sidebar.classList.remove("open");
            sidebarToggle.setAttribute("aria-expanded", "false");
        }
    });
}


// =====================================
// ACTIVE PAGE HIGHLIGHT (public navbar)
// =====================================

const currentPage = window.location.pathname.split("/").pop() || "index.html";

document.querySelectorAll(".nav-links a").forEach(link => {
    link.classList.toggle("active", link.getAttribute("href") === currentPage);
});


// =====================================
// INITIALIZATION
// =====================================

document.addEventListener("DOMContentLoaded", () => {
    createThemeToggle();
    createSignOutButton();
    initializeIcons();
});
// =====================================
// ACCESSIBILITY FIRST PANEL (sidebar)
// =====================================

const principlesToggle = document.getElementById("principlesToggle");
const principlesPanel = document.getElementById("principlesPanel");

if (principlesToggle && principlesPanel) {
    principlesToggle.addEventListener("click", () => {
        const willOpen = principlesPanel.hidden;

        principlesPanel.hidden = !willOpen;
        principlesToggle.setAttribute("aria-expanded", String(willOpen));
    });
}