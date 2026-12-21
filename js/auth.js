// =====================================
// ACCESSICHECK - FIREBASE AUTHENTICATION
// Loaded as a module on every page that needs sign-in state.
// =====================================

import { firebaseConfig } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    signOut,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Pages anyone can view without signing in
const PUBLIC_PAGES = ["index.html", "about.html", "login.html", ""];


// =====================================
// SESSION HELPERS
// =====================================

export function currentUser() {
    return auth.currentUser;
}

// Resolves once Firebase has finished restoring the session
export function waitForUser() {
    return new Promise(resolve => {
        const unsubscribe = onAuthStateChanged(auth, user => {
            unsubscribe();
            resolve(user);
        });
    });
}

export function onUserChange(callback) {
    return onAuthStateChanged(auth, callback);
}


// =====================================
// SIGN-IN AND SIGN-UP
// =====================================

export async function signInWithEmail(email, password) {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    return credential.user;
}

export async function signUpWithEmail(name, email, password) {
    const credential = await createUserWithEmailAndPassword(auth, email, password);

    if (name) {
        await updateProfile(credential.user, { displayName: name });
    }

    return credential.user;
}

export async function signInWithGoogle() {
    const credential = await signInWithPopup(auth, googleProvider);
    return credential.user;
}

export async function signOutUser() {
    await signOut(auth);
}


// =====================================
// ERROR MESSAGES (friendly text for the login page)
// =====================================

export function friendlyAuthError(error) {
    const code = error?.code || "";

    const messages = {
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/missing-password": "Please enter your password.",
        "auth/weak-password": "Password must be at least 6 characters.",
        "auth/email-already-in-use": "An account already exists with this email.",
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/user-not-found": "Incorrect email or password.",
        "auth/wrong-password": "Incorrect email or password.",
        "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
        "auth/network-request-failed": "Network error. Check your connection and try again.",
        "auth/popup-closed-by-user": "Google sign-in was cancelled.",
        "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups and try again."
    };

    return messages[code] || "Something went wrong. Please try again.";
}


// =====================================
// PAGE GUARD
// Sends signed-out visitors from protected pages to login.html
// =====================================

export async function requireSignIn() {
    const page = window.location.pathname.split("/").pop() || "";

    if (PUBLIC_PAGES.includes(page)) {
        return null;
    }

    const user = await waitForUser();

    if (!user) {
        const next = encodeURIComponent(window.location.pathname.split("/").pop() + window.location.search);
        window.location.replace(`login.html?next=${next}`);
        return null;
    }

    return user;
}