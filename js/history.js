/**
 * @fileoverview Snapshot history — localStorage persistence and rendering.
 * Stores up to MAX_HISTORY footprint snapshots keyed by HISTORY_KEY.
 */

'use strict';

/**
 * Loads the stored snapshot array from localStorage.
 * Returns an empty array if storage is unavailable or data is malformed.
 * @returns {Array<{date:string, timestamp:number, total:number, em:Object}>}
 */
function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

/**
 * Persists the snapshot array to localStorage.
 * Silently no-ops when storage is unavailable (private browsing, quota exceeded).
 * @param {Array} history
 */
function persistHistory(history) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch { /* storage unavailable */ }
}

/**
 * Captures the current slider state as a snapshot and prepends it to history.
 * Trims the list to MAX_HISTORY entries, then re-renders the history section.
 */
function saveSnapshot() {
  const em    = calcEmissions();
  const total = calcTotal(em);
  const snap  = {
    date:      new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    timestamp: Date.now(),
    total:     parseFloat(total.toFixed(2)),
    em:        Object.fromEntries(Object.entries(em).map(([k, v]) => [k, parseFloat(v.toFixed(3))])),
  };

  const history = loadHistory();
  history.unshift(snap);
  if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
  persistHistory(history);
  renderHistory();

  const btn  = document.getElementById('btn-save-snapshot');
  const orig = btn.textContent;
  btn.textContent = '✅ Saved!';
  setTimeout(() => { btn.textContent = orig; }, 2000);
}

/**
 * Renders the snapshot history list into the DOM.
 * Shows delta badges comparing each snapshot to the one before it.
 */
function renderHistory() {
  const history = loadHistory();
  const listEl  = document.getElementById('history-list');
  const emptyEl = document.getElementById('history-empty');

  if (history.length === 0) {
    listEl.innerHTML = '';
    emptyEl.style.display = '';
    return;
  }
  emptyEl.style.display = 'none';

  listEl.innerHTML = history.map((snap, i) => {
    const prev      = history[i + 1];
    const delta     = prev ? snap.total - prev.total : null;
    const deltaHTML = delta !== null
      ? `<span class="snap-delta ${delta < 0 ? 'delta-down' : delta > 0 ? 'delta-up' : 'delta-same'}">
           ${delta < 0 ? '▼' : delta > 0 ? '▲' : '—'} ${Math.abs(delta).toFixed(2)}t vs prev
         </span>`
      : '<span class="snap-delta delta-same">First snapshot</span>';

    return `
      <div class="snap-card">
        <div class="snap-meta">
          <div class="snap-date">${snap.date}</div>
          ${deltaHTML}
        </div>
        <div class="snap-total">${snap.total.toFixed(2)}<span class="snap-unit"> t CO₂e/yr</span></div>
        <div class="snap-cats">
          ${Object.entries(snap.em).map(([k, v]) =>
            `<span class="snap-cat" style="border-left:3px solid ${BAR_COLORS[k]}">${CAT_LABELS[k].split(' ')[1]}: ${v.toFixed(2)}t</span>`
          ).join('')}
        </div>
      </div>`;
  }).join('');
}
