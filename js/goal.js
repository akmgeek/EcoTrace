/**
 * @fileoverview Goal setter and reduction roadmap.
 * Compares the user's current footprint to a chosen target
 * and renders a ranked action plan sorted by emission size.
 */

'use strict';

/**
 * Renders the goal result panel for a given target.
 * If already at/below target, shows an achievement state.
 * Otherwise renders a progress bar and a ranked action roadmap.
 * @param {number} target - Target tCO₂e per year
 */
function renderGoalResult(target) {
  const resultEl = document.getElementById('goal-result');
  if (!target || isNaN(target) || target <= 0) {
    resultEl.innerHTML = '';
    return;
  }

  const em    = calcEmissions();
  const total = calcTotal(em);

  if (total <= target) {
    resultEl.innerHTML = `
      <div class="goal-achieved">
        <div class="goal-achieved-icon">🎉</div>
        <strong>You're already at or below your target of ${target}t!</strong>
        <div class="goal-achieved-sub">Current: ${total.toFixed(2)}t — ${(target - total).toFixed(2)}t under target.</div>
      </div>`;
    return;
  }

  const reduction   = (total - target).toFixed(2);
  const progressPct = Math.min(100, (target / total * 100)).toFixed(1);
  const sorted      = sortedEmissions(em).filter(([, v]) => v > 0);

  resultEl.innerHTML = `
    <div class="goal-summary">
      <div class="goal-progress-wrap">
        <div class="goal-progress-labels">
          <span>Current: <strong>${total.toFixed(2)}t</strong></span>
          <span>Target: <strong>${target}t</strong></span>
        </div>
        <div class="goal-progress-bar"
          role="progressbar"
          aria-valuenow="${progressPct}"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Progress toward goal">
          <div class="goal-progress-fill" style="width:${progressPct}%"></div>
        </div>
        <div class="goal-need">Cut <strong>${reduction}t CO₂e/yr</strong> to reach your target.</div>
      </div>
      <div class="goal-roadmap">
        <div class="goal-roadmap-title">Recommended focus order:</div>
        ${sorted.map(([cat, val], i) => {
          const tip = TIPS[cat] && TIPS[cat][0];
          const pct = (val / total * 100).toFixed(0);
          return `
            <div class="roadmap-step">
              <div class="roadmap-rank">${i + 1}</div>
              <div class="roadmap-body">
                <div class="roadmap-cat">${CAT_LABELS[cat]} — ${val.toFixed(2)}t (${pct}%)</div>
                ${tip ? `<div class="roadmap-tip">${tip.emoji} ${tip.title} · <em>${tip.saving}</em></div>` : ''}
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

/**
 * Sets the goal input value and triggers a roadmap render.
 * Also marks the input as active so it refreshes on slider changes.
 * @param {number} target - tCO₂e per year
 */
function activateGoal(target) {
  const input      = document.getElementById('goal-input');
  input.value      = target;
  input.dataset.active = 'true';
  renderGoalResult(target);
}
