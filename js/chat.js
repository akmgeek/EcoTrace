/**
 * @fileoverview Chat UI — message rendering and send handling.
 * All user-supplied text is sanitised through escapeHTML before insertion.
 */

'use strict';

/**
 * Escapes HTML special characters to prevent XSS.
 * Applied to all user input before it is inserted into the DOM.
 * @param {string} str - Raw user input
 * @returns {string} HTML-escaped string
 */
function escapeHTML(str) {
  return str
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#x27;');
}

/**
 * Appends a message bubble to the chat window and scrolls to the bottom.
 * @param {string} html  - Message content (HTML for assistant, escaped for user)
 * @param {'user'|'assistant'} role
 */
function addMessage(html, role) {
  const win  = document.getElementById('chat-window');
  const msg  = document.createElement('div');
  const time = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  msg.className = `chat-msg chat-msg-${role}`;
  msg.innerHTML = `<div class="chat-bubble">${html}</div><div class="chat-time">${time}</div>`;
  win.appendChild(msg);
  win.scrollTop = win.scrollHeight;
}

/**
 * Reads the chat input, displays the user message, clears the field,
 * then shows the assistant reply after a short simulated delay.
 */
function sendChat() {
  const input = document.getElementById('chat-input');
  const text  = input.value.trim();
  if (!text) return;

  addMessage(escapeHTML(text), 'user');
  input.value = '';

  setTimeout(() => addMessage(assistantReply(text), 'assistant'), 350);
}
