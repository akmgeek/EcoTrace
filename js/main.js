/**
 * EcoTrace — AI Carbon Footprint Assistant
 * Emission factors sourced from IPCC AR6, EPA, and Our World in Data.
 */

'use strict';

// ── Constants ─────────────────────────────────────────────────────────────────
const EF = {
  drive: 0.00021,   // tCO2e per km  (avg petrol car, EPA)
  fly:   0.255,     // tCO2e per flight-hour (IPCC incl. radiative forcing)
  elec:  0.00082,   // tCO2e per kWh (India grid avg ~0.82 kg/kWh)
  meat:  0.0027,    // tCO2e per meal (~2.7 kg avg beef/poultry mix, FAO)
  shop:  0.025,     // tCO2e per item (clothing/consumer goods, Ellen MacArthur)
};

const DAYS   = 365;
const WEEKS  = 52;
const MONTHS = 12;

const INDIA_AVG  = 1.9;
const GLOBAL_AVG = 4.7;
const PARIS_2030 = 2.0;

const CAT_LABELS = {
  drive: '🚗 Transport',
  fly:   '✈️ Aviation',
  elec:  '⚡ Energy',
  meat:  '🥩 Diet',
  shop:  '🛍️ Shopping',
};

const BAR_COLORS = {
  drive: '#3b82f6',
  fly:   '#f97316',
  elec:  '#eab308',
  meat:  '#22c55e',
  shop:  '#a855f7',
};

const TIPS = {
  drive: [
    { emoji: '🚌', title: 'Switch to public transit', desc: 'Replace 3 car trips a week with bus or metro — one of the highest-impact switches you can make.', saving: 'Saves ~0.3–0.6 tCO₂e/yr', impact: 'high' },
    { emoji: '🚴', title: 'Cycle short trips', desc: 'Trips under 5 km account for a large share of city driving. A bike cuts those emissions to zero.', saving: 'Saves ~0.15–0.3 tCO₂e/yr', impact: 'medium' },
  ],
  fly: [
    { emoji: '🚂', title: 'Choose trains over short flights', desc: 'Rail travel emits up to 90% less CO₂ per km. For trips under 500 km, trains are often faster too.', saving: 'Saves ~0.5–2 tCO₂e/trip', impact: 'high' },
    { emoji: '📹', title: 'Replace one work trip with video', desc: "A single return intercontinental flight can exceed a year's worth of other savings combined.", saving: 'Saves ~1–3 tCO₂e/trip', impact: 'high' },
  ],
  elec: [
    { emoji: '☀️', title: 'Switch to renewable energy', desc: 'Rooftop solar or a green energy plan can slash your home energy footprint by 80–100%.', saving: 'Saves ~0.3–1.2 tCO₂e/yr', impact: 'high' },
    { emoji: '💡', title: 'Switch to LED lighting', desc: 'LEDs use 75% less energy than incandescent bulbs and last 25× longer.', saving: 'Saves ~0.05–0.1 tCO₂e/yr', impact: 'low' },
  ],
  meat: [
    { emoji: '🥦', title: 'Go plant-rich 3 days a week', desc: 'Replacing beef with legumes is one of the highest-impact dietary changes available to individuals.', saving: 'Saves ~0.3–0.8 tCO₂e/yr', impact: 'high' },
    { emoji: '🍗', title: 'Replace beef with chicken or fish', desc: 'Beef emits 4–5× more CO₂e per meal than chicken. An easy swap with big results.', saving: 'Saves ~0.1–0.3 tCO₂e/yr', impact: 'medium' },
  ],
  shop: [
    { emoji: '👗', title: 'Buy secondhand clothing', desc: 'Manufacturing new clothes is highly carbon-intensive. Secondhand extends garment life and cuts demand.', saving: 'Saves ~0.1–0.4 tCO₂e/yr', impact: 'medium' },
    { emoji: '🔧', title: 'Repair before replacing', desc: 'Repairing electronics, furniture, and appliances avoids the manufacturing emissions of a new item.', saving: 'Saves ~0.05–0.2 tCO₂e/yr', impact: 'low' },
  ],
};

const HISTORY_KEY = 'ecotrace_snapshots';
const MAX_HISTORY = 5;

// ── Core Calculations ─────────────────────────────────────────────────────────
function calcEmissions() {
  return {
    drive: +document.getElementById('s-drive').value * EF.drive * DAYS,
    fly:   +document.getElementById('s-fly').value   * EF.fly,
    elec:  +document.getElementById('s-elec').value  * EF.elec  * MONTHS,
    meat:  +document.getElementById('s-meat').value  * EF.meat  * WEEKS,
    shop:  +document.getElementById('s-shop').value  * EF.shop  * MONTHS,
  };
}

function calcTotal(em) {
  return Object.values(em).reduce((a, b) => a + b, 0);
}

function sortedEmissions(em) {
  return Object.entries(em).sort((a, b) => b[1] - a[1]);
}

function getEquivalents(total) {
  return [
    `🌳 ${Math.round(total * 45)} trees to offset`,
    `🚗 ${Math.round(total * 4000)} km driven`,
    `💡 ${Math.round(total * 1220)} kWh of electricity`,
    `🍔 ${Math.round(total * 370)} beef burgers`,
  ];
}

// ── Main UI Update ─────────────────────────────────────────────────────────────
function update() {
  const em    = calcEmissions();
  const total = calcTotal(em);
  const maxVal = Math.max(...Object.values(em), 0.01);

  // Slider labels
  document.getElementById('val-drive').textContent = document.getElementById('s-drive').value + ' km/day';
  document.getElementById('val-fly').textContent   = document.getElementById('s-fly').value   + ' hrs/yr';
  document.getElementById('val-elec').textContent  = document.getElementById('s-elec').value  + ' kWh/mo';
  document.getElementById('val-meat').textContent  = document.getElementById('s-meat').value  + ' meals/wk';
  document.getElementById('val-shop').textContent  = document.getElementById('s-shop').value  + ' items/mo';

  // Total
  document.getElementById('total-num').textContent = total.toFixed(2);

  // Score bar
  const scorePct = Math.max(0, Math.min(100, 100 - (total / 10) * 100));
  const fillEl   = document.getElementById('score-fill');
  fillEl.style.width      = scorePct.toFixed(1) + '%';
  fillEl.style.background = scorePct > 65 ? '#22c55e' : scorePct > 35 ? '#f59e0b' : '#ef4444';

  const verdict    = scorePct > 65 ? 'Great — below global average' : scorePct > 40 ? 'Moderate — room to improve' : 'High — urgent action needed';
  const verdictEl  = document.getElementById('score-verdict');
  verdictEl.textContent = verdict;
  verdictEl.style.color = scorePct > 65 ? '#16a34a' : scorePct > 40 ? '#d97706' : '#dc2626';

  // Metrics
  const indiaRatio = (total - INDIA_AVG) / INDIA_AVG * 100;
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
  const cats = ['drive','fly','elec','meat','shop'];
  document.getElementById('breakdown-bars').innerHTML = cats.map(id => {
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

  // Tips — sorted by emission size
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

// ── Pledge ────────────────────────────────────────────────────────────────────
let currentPledge = '';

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

function shareTwitter() {
  const text = encodeURIComponent(
    '🌿 I just pledged to: ' + currentPledge +
    '\n\nTracking my carbon footprint with EcoTrace. Every action counts. #ClimateAction #EcoTrace'
  );
  window.open('https://twitter.com/intent/tweet?text=' + text, '_blank', 'noopener,noreferrer');
}

function copyPledge() {
  const text = '🌿 I just pledged to: ' + currentPledge +
    '\n\nTracking my carbon footprint with EcoTrace. Every action counts. #ClimateAction';
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('btn-copy-pledge');
    const orig = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = orig; }, 2000);
  });
}

// ── History ───────────────────────────────────────────────────────────────────
function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); }
  catch { return []; }
}

function persistHistory(history) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); }
  catch { /* storage unavailable */ }
}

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

  const btn = document.getElementById('btn-save-snapshot');
  const orig = btn.textContent;
  btn.textContent = '✅ Saved!';
  setTimeout(() => { btn.textContent = orig; }, 2000);
}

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

// ── Goal & Roadmap ────────────────────────────────────────────────────────────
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

  const reduction = (total - target).toFixed(2);
  const progressPct = Math.min(100, (target / total * 100)).toFixed(1);
  const sorted = sortedEmissions(em).filter(([, v]) => v > 0);

  resultEl.innerHTML = `
    <div class="goal-summary">
      <div class="goal-progress-wrap">
        <div class="goal-progress-labels">
          <span>Current: <strong>${total.toFixed(2)}t</strong></span>
          <span>Target: <strong>${target}t</strong></span>
        </div>
        <div class="goal-progress-bar" role="progressbar" aria-valuenow="${progressPct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress to goal">
          <div class="goal-progress-fill" style="width:${progressPct}%"></div>
        </div>
        <div class="goal-need">You need to cut <strong>${reduction}t CO₂e</strong> per year to reach your target.</div>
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
                <div class="roadmap-cat">${CAT_LABELS[cat]} — ${val.toFixed(2)}t (${pct}% of total)</div>
                ${tip ? `<div class="roadmap-tip">${tip.emoji} ${tip.title} · <em>${tip.saving}</em></div>` : ''}
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

function activateGoal(target) {
  const input = document.getElementById('goal-input');
  input.value = target;
  input.dataset.active = 'true';
  renderGoalResult(target);
}

// ── AI Assistant ──────────────────────────────────────────────────────────────
const CAT_KEYWORDS = {
  drive: ['car','drive','driving','transport','commut','road','vehicle','petrol','diesel'],
  fly:   ['fly','flight','plane','aviation','air','airport','jet'],
  elec:  ['electric','energy','power','kwh','home energy','solar','grid','appliance','light'],
  meat:  ['meat','diet','food','eat','beef','chicken','pork','fish','vegan','vegetar','meal'],
  shop:  ['shop','buy','cloth','fashion','item','purchas','goods','consumer'],
};

function matchesAny(str, keywords) {
  return keywords.some(k => str.includes(k));
}

function detectCategory(q) {
  for (const [cat, kws] of Object.entries(CAT_KEYWORDS)) {
    if (matchesAny(q, kws)) return cat;
  }
  return null;
}

function assistantReply(rawInput) {
  const q     = rawInput.toLowerCase().trim();
  const em    = calcEmissions();
  const total = calcTotal(em);

  if (total === 0) {
    return "Your footprint is showing as zero — try adjusting the sliders to reflect your lifestyle, then ask me anything.";
  }

  const sorted = sortedEmissions(em);
  const [topCat, topVal] = sorted[0];

  // Greeting / help
  if (matchesAny(q, ['hello','hi','hey','help','what can you','start'])) {
    return `Hi! I'm your EcoTrace assistant. Your current footprint is <strong>${total.toFixed(2)} tCO₂e/year</strong>.<br><br>
I can help you understand what's driving your footprint, compare you to global averages, check your Paris target progress, and recommend what to change first. Try asking:<br>
<em>"What's my biggest source?"</em> or <em>"How do I reduce transport emissions?"</em>`;
  }

  // Biggest / worst source
  if (matchesAny(q, ['biggest','worst','most','top','highest','main','largest','dominant','number one'])) {
    const pct = (topVal / total * 100).toFixed(0);
    const tip = TIPS[topCat] && TIPS[topCat][0];
    return `Your biggest emission source is <strong>${CAT_LABELS[topCat]}</strong> at <strong>${topVal.toFixed(2)}t</strong> — that's ${pct}% of your ${total.toFixed(2)}t total.<br><br>
${tip ? `Top action: ${tip.emoji} <strong>${tip.title}</strong> — ${tip.saving}.` : 'See the Tips section for specific actions.'}`;
  }

  // Trees / offset
  if (matchesAny(q, ['tree','offset','plant','forest','carbon neutral','neutralise','neutralize'])) {
    const trees = Math.round(total * 45);
    return `To offset your <strong>${total.toFixed(2)}t</strong> footprint you'd need to plant approximately <strong>${trees} trees</strong> and let them grow for a decade.<br><br>
⚠️ Tree planting is a last resort — cutting 1t of actual emissions is far more effective than planting 45 trees.`;
  }

  // Compare to averages
  if (matchesAny(q, ['compar','india','global','world','average','avg','how do i compare','benchmark'])) {
    const indiaDir  = total > INDIA_AVG  ? `${((total - INDIA_AVG)  / INDIA_AVG  * 100).toFixed(0)}% above` : `${((INDIA_AVG  - total) / INDIA_AVG  * 100).toFixed(0)}% below`;
    const globalDir = total > GLOBAL_AVG ? `${((total - GLOBAL_AVG) / GLOBAL_AVG * 100).toFixed(0)}% above` : `${((GLOBAL_AVG - total) / GLOBAL_AVG * 100).toFixed(0)}% below`;
    return `Your footprint of <strong>${total.toFixed(2)}t</strong>:<br>
• vs India avg (1.9t): <strong>${indiaDir}</strong><br>
• vs Global avg (4.7t): <strong>${globalDir}</strong><br>
• vs Paris 2030 target (2.0t): ${total <= PARIS_2030 ? "<strong>you're already there!</strong>" : `you need to cut <strong>${(total - PARIS_2030).toFixed(2)}t</strong> more`}`;
  }

  // Score / rating
  if (matchesAny(q, ['score','good','bad','doing','rating','am i','overall','how am i'])) {
    const scorePct = Math.max(0, Math.min(100, 100 - (total / 10) * 100));
    const label    = scorePct > 65 ? 'Great' : scorePct > 40 ? 'Moderate' : 'High impact';
    const advice   = scorePct > 65
      ? "You're doing well — below the global average. Keep it up."
      : scorePct > 40
      ? `There's meaningful room to improve. Start with ${CAT_LABELS[topCat]}.`
      : `Urgent action needed. Your top priority is ${CAT_LABELS[topCat]} (${topVal.toFixed(2)}t, ${(topVal/total*100).toFixed(0)}% of total).`;
    return `Your sustainability score is <strong>${Math.round(scorePct)}/100 — ${label}</strong>.<br><br>${advice}`;
  }

  // Paris target
  if (matchesAny(q, ['paris','2030','1.5','climate goal','net zero','on track','target'])) {
    const gap = total - PARIS_2030;
    if (gap <= 0) {
      return `You're already at <strong>${total.toFixed(2)}t</strong> — at or below the Paris 2030 target of <strong>2.0t</strong>. You're ${Math.abs(gap).toFixed(2)}t ahead. Excellent!`;
    }
    return `The Paris 2030 target is <strong>2.0t per person per year</strong>. You're at <strong>${total.toFixed(2)}t</strong> — <strong>${gap.toFixed(2)}t above</strong>.<br><br>
Fastest path: cut ${CAT_LABELS[topCat]} first — it's ${(topVal/total*100).toFixed(0)}% of your total. Use the Goal Setter section to build a roadmap.`;
  }

  // History / progress
  if (matchesAny(q, ['history','past','before','previous','last time','progress','trend','saved','snapshot'])) {
    const history = loadHistory();
    if (history.length === 0) {
      return `No snapshots saved yet. Hit the <strong>📸 Save snapshot</strong> button in the tracker to record your current footprint and track progress over time.`;
    }
    const latest = history[0];
    const delta  = total - latest.total;
    return `Last snapshot: <strong>${latest.total.toFixed(2)}t</strong> on ${latest.date}. You're now at <strong>${total.toFixed(2)}t</strong> — ${Math.abs(delta).toFixed(2)}t ${delta < 0 ? '▼ lower (great progress!)' : delta > 0 ? '▲ higher (time to act)' : 'unchanged'}.<br><br>See the Snapshot History section for your full log.`;
  }

  // Category-specific question
  const detectedCat = detectCategory(q);
  if (detectedCat) {
    const val  = em[detectedCat];
    const pct  = (val / total * 100).toFixed(0);
    const tips = (TIPS[detectedCat] || []).map(t => `• ${t.emoji} <strong>${t.title}</strong> — ${t.saving}`).join('<br>');
    return `Your <strong>${CAT_LABELS[detectedCat]}</strong> emissions: <strong>${val.toFixed(2)}t/yr</strong> (${pct}% of total).<br><br>Ways to reduce:<br>${tips}`;
  }

  // General reduction question
  if (matchesAny(q, ['reduce','lower','cut','improve','how','what should','what to','action','step','change','better','less'])) {
    const top3    = sorted.slice(0, 3);
    const top3Pct = (top3.reduce((s, [, v]) => s + v, 0) / total * 100).toFixed(0);
    const list    = top3.map(([cat, val], i) => {
      const tip = TIPS[cat] && TIPS[cat][0];
      return `${i + 1}. ${CAT_LABELS[cat]} (${val.toFixed(2)}t)${tip ? ` — ${tip.emoji} ${tip.title}` : ''}`;
    }).join('<br>');
    return `Focus here first (${top3Pct}% of your total):<br><br>${list}<br><br>Or use the <strong>Goal Setter</strong> to pick a target and get a full roadmap.`;
  }

  // Fallback
  return `Your current footprint is <strong>${total.toFixed(2)}t/yr</strong>. Your biggest lever is <strong>${CAT_LABELS[topCat]}</strong> (${topVal.toFixed(2)}t, ${(topVal/total*100).toFixed(0)}% of total).<br><br>
I can answer questions about any category, your score vs averages, the Paris target, or how to reduce. What would you like to know?`;
}

// ── Chat UI ───────────────────────────────────────────────────────────────────
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function addMessage(html, role) {
  const win = document.getElementById('chat-window');
  const msg = document.createElement('div');
  msg.className = `chat-msg chat-msg-${role}`;
  const time = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  msg.innerHTML = `<div class="chat-bubble">${html}</div><div class="chat-time">${time}</div>`;
  win.appendChild(msg);
  win.scrollTop = win.scrollHeight;
}

function sendChat() {
  const input = document.getElementById('chat-input');
  const text  = input.value.trim();
  if (!text) return;
  addMessage(escapeHTML(text), 'user');
  input.value = '';
  setTimeout(() => addMessage(assistantReply(text), 'assistant'), 350);
}

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Sliders
  ['s-drive','s-fly','s-elec','s-meat','s-shop'].forEach(id => {
    document.getElementById(id).addEventListener('input', update);
  });

  // Header CTA
  document.getElementById('btn-start').addEventListener('click', () => {
    document.getElementById('tracker').scrollIntoView({ behavior: 'smooth' });
  });

  // Snapshot
  document.getElementById('btn-save-snapshot').addEventListener('click', saveSnapshot);

  // Pledge
  document.getElementById('pledge-btn').addEventListener('click', makePledge);
  document.getElementById('btn-share-twitter').addEventListener('click', shareTwitter);
  document.getElementById('btn-copy-pledge').addEventListener('click', copyPledge);

  // Chat
  document.getElementById('btn-send').addEventListener('click', sendChat);
  document.getElementById('chat-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') sendChat();
  });

  // Chat quick-question chips
  document.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.q;
      addMessage(escapeHTML(q), 'user');
      setTimeout(() => addMessage(assistantReply(q), 'assistant'), 350);
    });
  });

  // Goal presets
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

  // Initial state
  update();
  renderHistory();

  // Greeting message
  setTimeout(() => {
    addMessage(
      "Hi! I'm your EcoTrace assistant. Adjust the sliders above to match your lifestyle, then ask me anything — biggest source, how to reduce, Paris target comparison, and more.",
      'assistant'
    );
  }, 400);
});
