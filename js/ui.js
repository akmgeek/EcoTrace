/**
 * @fileoverview Main dashboard UI update.
 * Called on every slider input event; performs a single DOM-update pass
 * to keep repaints minimal.
 */

'use strict';

/**
 * Reads all slider values, recalculates emissions, and updates every
 * dynamic element in the tracker, breakdown, tips, and metrics panels.
 */
function update() {
  const em     = calcEmissions();
  const total  = calcTotal(em);
  const maxVal = Math.max(...Object.values(em), 0.01);

  // Slider value labels
  document.getElementById('val-drive').textContent = document.getElementById('s-drive').value + ' km/day';
  document.getElementById('val-fly').textContent   = document.getElementById('s-fly').value   + ' hrs/yr';
  document.getElementById('val-elec').textContent  = document.getElementById('s-elec').value  + ' kWh/mo';
  document.getElementById('val-meat').textContent  = document.getElementById('s-meat').value  + ' meals/wk';
  document.getElementById('val-shop').textContent  = document.getElementById('s-shop').value  + ' items/mo';

  // Total
  document.getElementById('total-num').textContent = total.toFixed(2);

  // Score bar
  const score  = calcScorePct(total);
  const fillEl = document.getElementById('score-fill');
  fillEl.style.width      = score.toFixed(1) + '%';
  fillEl.style.background = score > 65 ? '#22c55e' : score > 35 ? '#f59e0b' : '#ef4444';

  const verdictEl      = document.getElementById('score-verdict');
  verdictEl.textContent = score > 65 ? 'Great — below global average' : score > 40 ? 'Moderate — room to improve' : 'High — urgent action needed';
  verdictEl.style.color = score > 65 ? '#16a34a' : score > 40 ? '#d97706' : '#dc2626';

  // Comparison metrics
  const indiaRatio = (total - INDIA_AVG)  / INDIA_AVG  * 100;
  const indiaEl    = document.getElementById('m-india');
  indiaEl.textContent = (indiaRatio >= 0 ? '+' : '') + Math.round(indiaRatio) + '%';
  indiaEl.style.color = indiaRatio <= 0 ? '#16a34a' : '#dc2626';

  const globalRatio = (total - GLOBAL_AVG) / GLOBAL_AVG * 100;
  const globalEl    = document.getElementById('m-global');
  globalEl.textContent = (globalRatio >= 0 ? '+' : '') + Math.round(globalRatio) + '%';
  globalEl.style.color = globalRatio <= 0 ? '#16a34a' : '#dc2626';

  document.getElementById('m-trees').textContent = Math.round(total * 45);

  const parisGap = total - PARIS_2030;
  const parisEl  = document.getElementById('m-paris');
  parisEl.textContent = (parisGap >= 0 ? '+' : '') + parisGap.toFixed(1) + 't';
  parisEl.style.color = parisGap <= 0 ? '#16a34a' : '#dc2626';

  // Breakdown bars
  document.getElementById('breakdown-bars').innerHTML = Object.keys(CAT_LABELS).map(id => {
    const pct = (em[id] / maxVal * 100).toFixed(1);
    return `
      <div class="bar-row">
        <span class="bar-category">${CAT_LABELS[id]}</span>
        <div class="bar-track">
          <div class="bar-fill-inner" style="width:${pct}%;background:${BAR_COLORS[id]}"></div>
        </div>
        <span class="bar-amount">${em[id].toFixed(2)} t</span>
      </div>`;
  }).join('');

  // Equivalents
  document.getElementById('equivalents').innerHTML = getEquivalents(total)
    .map(e => `<span class="equiv-pill">${e}</span>`).join('');

  // Tips — re-ordered by emission magnitude on every update
  const sorted   = sortedEmissions(em);
  const tipCards = [];
  sorted.forEach(([cat]) => (TIPS[cat] || []).forEach(t => tipCards.push(t)));
  document.getElementById('tips-grid').innerHTML = tipCards.slice(0, 6).map(t => `
    <div class="tip-card">
      <span class="tip-impact impact-${t.impact}">${t.impact} impact</span>
      <span class="tip-emoji" aria-hidden="true">${t.emoji}</span>
      <div class="tip-title">${t.title}</div>
      <p class="tip-desc">${t.desc}</p>
      <div class="tip-saving">${t.saving}</div>
    </div>`).join('');

  // Refresh goal roadmap if one is active
  const goalInput = document.getElementById('goal-input');
  if (goalInput.dataset.active === 'true') {
    renderGoalResult(parseFloat(goalInput.value));
  }
}
