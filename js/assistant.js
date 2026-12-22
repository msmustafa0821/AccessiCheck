// =====================================
// ACCESSICHECK - AI ASSISTANT PANEL
// =====================================

import { waitForUser } from "./auth.js";

const ASSISTANT_API = "https://accessicheck-docker.onrender.com/api/assistant";

const toggle = document.getElementById("assistantToggle");
const panel = document.getElementById("assistantPanel");
const closeButton = document.getElementById("assistantClose");
const form = document.getElementById("assistantForm");
const input = document.getElementById("assistantInput");
const log = document.getElementById("assistantLog");
const sendButton = document.getElementById("assistantSend");

function addMessage(text, role) {
    const item = document.createElement("div");
    item.className = `assistant-message ${role}`;
    item.textContent = text;
    log.appendChild(item);
    log.scrollTop = log.scrollHeight;
}

function setOpen(isOpen) {
    panel.hidden = !isOpen;
    toggle.setAttribute("aria-expanded", String(isOpen));

    if (isOpen) {
        input.focus();
    }
}

async function askAssistant(question) {
    const user = await waitForUser();

    if (!user) {
        throw new Error("Please sign in to use the assistant.");
    }

    const token = await user.getIdToken();

    const response = await fetch(ASSISTANT_API, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ question })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "The assistant is unavailable.");
    }

    return data.answer;
}

toggle?.addEventListener("click", () => setOpen(panel.hidden));
closeButton?.addEventListener("click", () => setOpen(false));

form?.addEventListener("submit", async event => {
    event.preventDefault();

    const question = input.value.trim();

    if (!question) return;

    addMessage(question, "user");
    input.value = "";
    sendButton.disabled = true;

    const thinking = document.createElement("div");
    thinking.className = "assistant-message bot";
    thinking.textContent = "Thinking...";
    log.appendChild(thinking);

    try {
        const answer = await askAssistant(question);
        thinking.textContent = answer;
    } catch (error) {
        thinking.textContent = error.message;
        thinking.classList.add("error");
    } finally {
        sendButton.disabled = false;
        log.scrollTop = log.scrollHeight;
    }
});