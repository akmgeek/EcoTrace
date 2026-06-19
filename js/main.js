/**
 * @fileoverview Application entry point.
 * Wires all DOM event listeners after the page is fully loaded.
 * All business logic lives in the dedicated module files.
 *
 * Script load order (defined in index.html):
 *   emissions.js → history.js → assistant.js → goal.js → ui.js → pledge.js → chat.js → main.js
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {

  // ── Sliders ────────────────────────────────────────────────────────────────
  ['s-drive', 's-fly', 's-elec', 's-meat', 's-shop'].forEach(id => {
    document.getElementById(id).addEventListener('input', update);
  });

  // ── Header CTA ─────────────────────────────────────────────────────────────
  document.getElementById('btn-start').addEventListener('click', () => {
    document.getElementById('tracker').scrollIntoView({ behavior: 'smooth' });
  });

  // ── Snapshot ───────────────────────────────────────────────────────────────
  document.getElementById('btn-save-snapshot').addEventListener('click', saveSnapshot);

  // ── Chat ───────────────────────────────────────────────────────────────────
  document.getElementById('btn-send').addEventListener('click', sendChat);
  document.getElementById('chat-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') sendChat();
  });

  // Quick-question chips
  document.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.q;
      addMessage(escapeHTML(q), 'user');
      setTimeout(() => addMessage(assistantReply(q), 'assistant'), 350);
    });
  });

  // ── Goal setter ────────────────────────────────────────────────────────────
  document.querySelectorAll('.goal-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.goal-preset').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activateGoal(parseFloat(btn.dataset.target));
    });
  });

  document.getElementById('btn-set-goal').addEventListener('click', () => {
    const val = parseFloat(document.getElementById('goal-input').value);
    if (!isNaN(val) && val > 0) {
      document.getElementById('goal-input').dataset.active = 'true';
      document.querySelectorAll('.goal-preset').forEach(b => b.classList.remove('active'));
      renderGoalResult(val);
    }
  });

  // ── Pledge ─────────────────────────────────────────────────────────────────
  document.getElementById('pledge-btn').addEventListener('click', makePledge);
  document.getElementById('btn-share-twitter').addEventListener('click', shareTwitter);
  document.getElementById('btn-copy-pledge').addEventListener('click', copyPledge);

  // ── Initial render ─────────────────────────────────────────────────────────
  update();
  renderHistory();

  // Greeting fires after first paint to avoid blocking the initial render
  setTimeout(() => {
    addMessage(
      "Hi! I'm your EcoTrace assistant. Adjust the sliders to match your lifestyle, then ask me anything — biggest source, how to reduce, Paris target, and more.",
      'assistant'
    );
  }, 400);
});
