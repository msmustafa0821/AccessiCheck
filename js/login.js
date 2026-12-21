// =====================================
// ACCESSICHECK - LOGIN PAGE
// =====================================

import {
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    friendlyAuthError,
    waitForUser
} from "./auth.js";

const tabSignIn = document.getElementById("tabSignIn");
const tabSignUp = document.getElementById("tabSignUp");
const form = document.getElementById("authForm");
const nameField = document.querySelector(".login-name");
const nameInput = document.getElementById("authName");
const emailInput = document.getElementById("authEmail");
const passwordInput = document.getElementById("authPassword");
const submitButton = document.getElementById("authSubmit");
const errorBox = document.getElementById("authError");
const googleButton = document.getElementById("googleSignIn");
const title = document.getElementById("loginTitle");
const subtitle = document.getElementById("loginSubtitle");

let mode = "signin";

// Only allow same-site relative paths in ?next= to avoid open redirects
function safeNextPage() {
    const next = new URLSearchParams(window.location.search).get("next") || "dashboard.html";
    const isLocal = /^[a-z0-9_-]+\.html(\?[^#]*)?$/i.test(next);
    return isLocal ? next : "dashboard.html";
}

function goNext() {
    window.location.replace(safeNextPage());
}

function setMode(newMode) {
    mode = newMode;
    const isSignUp = mode === "signup";

    tabSignIn.classList.toggle("active", !isSignUp);
    tabSignUp.classList.toggle("active", isSignUp);
    tabSignIn.setAttribute("aria-selected", String(!isSignUp));
    tabSignUp.setAttribute("aria-selected", String(isSignUp));

    nameField.hidden = !isSignUp;
    passwordInput.autocomplete = isSignUp ? "new-password" : "current-password";

    title.textContent = isSignUp ? "Create your account" : "Sign in to AccessiCheck";
    subtitle.textContent = isSignUp
        ? "Save your audits and reports in one place."
        : "Continue to your audits and reports.";
    submitButton.textContent = isSignUp ? "Create account" : "Sign in";

    showError("");
}

function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = !message;
}

function setBusy(isBusy) {
    submitButton.disabled = isBusy;
    googleButton.disabled = isBusy;
}

tabSignIn.addEventListener("click", () => setMode("signin"));
tabSignUp.addEventListener("click", () => setMode("signup"));

form.addEventListener("submit", async event => {
    event.preventDefault();
    showError("");

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
        showError("Please enter your email and password.");
        return;
    }

    setBusy(true);

    try {
        if (mode === "signup") {
            await signUpWithEmail(nameInput.value.trim(), email, password);
        } else {
            await signInWithEmail(email, password);
        }

        goNext();
    } catch (error) {
        showError(friendlyAuthError(error));
    } finally {
        setBusy(false);
    }
});

googleButton.addEventListener("click", async () => {
    showError("");
    setBusy(true);

    try {
        await signInWithGoogle();
        goNext();
    } catch (error) {
        showError(friendlyAuthError(error));
    } finally {
        setBusy(false);
    }
});

// Already signed in? Skip the form.
waitForUser().then(user => {
    if (user) goNext();
});

setMode("signin");