/**
 * @fileoverview Context-aware AI assistant.
 * Detects intent from free-text input and generates personalised replies
 * grounded in the user's live slider state.
 */

'use strict';

/**
 * Keyword map from category ID to search terms.
 * Used by detectCategory() for category-specific questions.
 * @type {Object<string, string[]>}
 */
const CAT_KEYWORDS = {
  drive: ['car','drive','driving','transport','commut','road','vehicle','petrol','diesel'],
  fly:   ['fly','flight','plane','aviation','air','airport','jet'],
  elec:  ['electric','energy','power','kwh','home energy','solar','grid','appliance','light'],
  meat:  ['meat','diet','food','eat','beef','chicken','pork','fish','vegan','vegetar','meal'],
  shop:  ['shop','buy','cloth','fashion','item','purchas','goods','consumer'],
};

/**
 * Returns true if the string contains at least one of the given keywords.
 * @param {string} str - Lowercased query string
 * @param {string[]} keywords
 * @returns {boolean}
 */
function matchesAny(str, keywords) {
  return keywords.some(k => str.includes(k));
}

/**
 * Identifies which emission category the user is asking about, if any.
 * @param {string} q - Lowercased query string
 * @returns {string|null} Category key or null if no category detected
 */
function detectCategory(q) {
  for (const [cat, kws] of Object.entries(CAT_KEYWORDS)) {
    if (matchesAny(q, kws)) return cat;
  }
  return null;
}

/**
 * Generates a personalised assistant reply for the given user input.
 * Reads live emission values from the DOM on each call.
 * @param {string} rawInput - Raw user message (unsanitised)
 * @returns {string} HTML reply string (safe — only assistant-authored markup)
 */
function assistantReply(rawInput) {
  const q      = rawInput.toLowerCase().trim();
  const em     = calcEmissions();
  const total  = calcTotal(em);

  if (total === 0) {
    return "Your footprint is showing as zero — try adjusting the sliders to reflect your lifestyle, then ask me anything.";
  }

  const sorted   = sortedEmissions(em);
  const topCat   = sorted[0][0];
  const topVal   = sorted[0][1];

  // ── Greeting / help ──────────────────────────────────────────────────────
  if (matchesAny(q, ['hello','hi','hey','help','what can you','start'])) {
    return `Hi! I'm your EcoTrace assistant. Your current footprint is <strong>${total.toFixed(2)} tCO₂e/year</strong>.<br><br>
I can help you understand what's driving your footprint, compare you to global averages, check your Paris target progress, and recommend what to change first. Try asking:<br>
<em>"What's my biggest source?"</em> or <em>"How do I reduce transport emissions?"</em>`;
  }

  // ── Biggest / highest emitting category ──────────────────────────────────
  if (matchesAny(q, ['biggest','worst','most','top','highest','main','largest','dominant'])) {
    const pct = (topVal / total * 100).toFixed(0);
    const tip = TIPS[topCat] && TIPS[topCat][0];
    return `Your biggest emission source is <strong>${CAT_LABELS[topCat]}</strong> at <strong>${topVal.toFixed(2)}t</strong> — ${pct}% of your ${total.toFixed(2)}t total.<br><br>
${tip ? `Top action: ${tip.emoji} <strong>${tip.title}</strong> — ${tip.saving}.` : 'See the Tips section for specific actions.'}`;
  }

  // ── Tree offset ───────────────────────────────────────────────────────────
  if (matchesAny(q, ['tree','offset','plant','forest','carbon neutral','neutralise','neutralize'])) {
    const trees = Math.round(total * 45);
    return `To offset your <strong>${total.toFixed(2)}t</strong> footprint you'd need approximately <strong>${trees} trees</strong> growing for a decade.<br><br>
⚠️ Tree planting is a last resort — cutting 1t of actual emissions is far more effective than planting 45 trees.`;
  }

  // ── Comparison vs. benchmarks ─────────────────────────────────────────────
  if (matchesAny(q, ['compar','india','global','world','average','avg','benchmark'])) {
    const indiaDir  = total > INDIA_AVG
      ? `${((total - INDIA_AVG)  / INDIA_AVG  * 100).toFixed(0)}% above`
      : `${((INDIA_AVG  - total) / INDIA_AVG  * 100).toFixed(0)}% below`;
    const globalDir = total > GLOBAL_AVG
      ? `${((total - GLOBAL_AVG) / GLOBAL_AVG * 100).toFixed(0)}% above`
      : `${((GLOBAL_AVG - total) / GLOBAL_AVG * 100).toFixed(0)}% below`;
    return `Your footprint of <strong>${total.toFixed(2)}t</strong>:<br>
• vs India avg (1.9t): <strong>${indiaDir}</strong><br>
• vs Global avg (4.7t): <strong>${globalDir}</strong><br>
• vs Paris 2030 target (2.0t): ${total <= PARIS_2030
  ? "<strong>you're already there!</strong>"
  : `need to cut <strong>${(total - PARIS_2030).toFixed(2)}t</strong> more`}`;
  }

  // ── Score / overall rating ────────────────────────────────────────────────
  if (matchesAny(q, ['score','good','bad','doing','rating','am i','overall','how am i'])) {
    const score  = calcScorePct(total);
    const label  = score > 65 ? 'Great' : score > 40 ? 'Moderate' : 'High impact';
    const advice = score > 65
      ? "You're below the global average — keep it up."
      : score > 40
      ? `Meaningful room to improve. Start with ${CAT_LABELS[topCat]}.`
      : `Urgent action needed. Top priority: ${CAT_LABELS[topCat]} (${topVal.toFixed(2)}t, ${(topVal/total*100).toFixed(0)}% of total).`;
    return `Sustainability score: <strong>${Math.round(score)}/100 — ${label}</strong>.<br><br>${advice}`;
  }

  // ── Paris 2030 target ─────────────────────────────────────────────────────
  if (matchesAny(q, ['paris','2030','1.5','climate goal','net zero','on track','target'])) {
    const gap = total - PARIS_2030;
    if (gap <= 0) {
      return `You're already at <strong>${total.toFixed(2)}t</strong> — at or below the Paris 2030 target of 2.0t. You're ${Math.abs(gap).toFixed(2)}t ahead. Excellent!`;
    }
    return `Paris 2030 target: <strong>2.0t per person</strong>. You're at <strong>${total.toFixed(2)}t</strong> — <strong>${gap.toFixed(2)}t above</strong>.<br><br>
Fastest path: cut ${CAT_LABELS[topCat]} first (${(topVal/total*100).toFixed(0)}% of your total). Use the Goal Setter to build a roadmap.`;
  }

  // ── History / progress ────────────────────────────────────────────────────
  if (matchesAny(q, ['history','past','before','previous','progress','trend','saved','snapshot'])) {
    const history = loadHistory();
    if (history.length === 0) {
      return `No snapshots saved yet. Hit <strong>📸 Save snapshot</strong> in the tracker to record your footprint and track progress over time.`;
    }
    const latest = history[0];
    const delta  = total - latest.total;
    return `Last snapshot: <strong>${latest.total.toFixed(2)}t</strong> on ${latest.date}. Now: <strong>${total.toFixed(2)}t</strong> — ${Math.abs(delta).toFixed(2)}t ${delta < 0 ? '▼ lower (great progress!)' : delta > 0 ? '▲ higher (time to act)' : 'unchanged'}.<br><br>See the Snapshot History section for your full log.`;
  }

  // ── Category-specific deep-dive ───────────────────────────────────────────
  const cat = detectCategory(q);
  if (cat) {
    const val  = em[cat];
    const pct  = (val / total * 100).toFixed(0);
    const tips = (TIPS[cat] || []).map(t => `• ${t.emoji} <strong>${t.title}</strong> — ${t.saving}`).join('<br>');
    return `<strong>${CAT_LABELS[cat]}</strong> emissions: <strong>${val.toFixed(2)}t/yr</strong> (${pct}% of your total).<br><br>Ways to reduce:<br>${tips}`;
  }

  // ── General reduction advice ──────────────────────────────────────────────
  if (matchesAny(q, ['reduce','lower','cut','improve','how','what should','action','step','change','better','less'])) {
    const top3    = sorted.slice(0, 3);
    const top3Pct = (top3.reduce((s, [, v]) => s + v, 0) / total * 100).toFixed(0);
    const list    = top3.map(([c, v], i) => {
      const tip = TIPS[c] && TIPS[c][0];
      return `${i + 1}. ${CAT_LABELS[c]} (${v.toFixed(2)}t)${tip ? ` — ${tip.emoji} ${tip.title}` : ''}`;
    }).join('<br>');
    return `Focus here first (${top3Pct}% of your total):<br><br>${list}<br><br>Or use the <strong>Goal Setter</strong> to pick a target and get a full ranked roadmap.`;
  }

  // ── Fallback ──────────────────────────────────────────────────────────────
  return `Your current footprint is <strong>${total.toFixed(2)}t/yr</strong>. Biggest lever: <strong>${CAT_LABELS[topCat]}</strong> (${topVal.toFixed(2)}t, ${(topVal/total*100).toFixed(0)}% of total).<br><br>
Ask me about any category, your score vs averages, the Paris target, or how to reduce.`;
}
