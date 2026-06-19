/**
 * @fileoverview Pledge system — commit, share, and copy pledge text.
 */

'use strict';

/** @type {string} The currently selected pledge text */
let currentPledge = '';

/**
 * Validates the pledge dropdown and reveals the confirmation panel.
 * Highlights the select element if no pledge is chosen.
 */
function makePledge() {
  const sel = document.getElementById('pledge-select');
  if (!sel.value) {
    sel.focus();
    sel.style.borderColor = '#ef4444';
    setTimeout(() => { sel.style.borderColor = ''; }, 1500);
    return;
  }
  currentPledge = sel.value;
  document.getElementById('pledge-done-text').textContent = '"' + currentPledge + '"';
  sel.style.display = 'none';
  document.getElementById('pledge-btn').style.display = 'none';
  document.getElementById('pledge-result').style.display = 'block';
}

/**
 * Opens a pre-filled Twitter/X intent URL with the pledge text.
 * Uses noopener,noreferrer to prevent tab-napping.
 */
function shareTwitter() {
  const text = encodeURIComponent(
    '🌿 I just pledged to: ' + currentPledge +
    '\n\nTracking my carbon footprint with EcoTrace. Every action counts. #ClimateAction #EcoTrace'
  );
  window.open('https://twitter.com/intent/tweet?text=' + text, '_blank', 'noopener,noreferrer');
}

/**
 * Copies the pledge message to the clipboard and provides visual feedback.
 */
function copyPledge() {
  const text = '🌿 I just pledged to: ' + currentPledge +
    '\n\nTracking my carbon footprint with EcoTrace. Every action counts. #ClimateAction';
  navigator.clipboard.writeText(text).then(() => {
    const btn  = document.getElementById('btn-copy-pledge');
    const orig = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = orig; }, 2000);
  });
}
