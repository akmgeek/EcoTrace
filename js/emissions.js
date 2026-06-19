/**
 * @fileoverview Emission constants and pure calculation functions.
 * All factors sourced from IPCC AR6, EPA, FAO, and Our World in Data.
 */

'use strict';

/** @type {Object<string, number>} Emission factors in tCO₂e per unit */
const EF = {
  drive: 0.00021,   // tCO₂e per km  — EPA avg petrol car (0.21 kg/km)
  fly:   0.255,     // tCO₂e per hr  — IPCC incl. radiative forcing
  elec:  0.00082,   // tCO₂e per kWh — India national grid average
  meat:  0.0027,    // tCO₂e per meal — FAO beef/poultry blend (2.7 kg/meal)
  shop:  0.025,     // tCO₂e per item — Ellen MacArthur Foundation
};

const DAYS   = 365;
const WEEKS  = 52;
const MONTHS = 12;

const INDIA_AVG  = 1.9;  // tCO₂e/person/yr — Our World in Data 2022
const GLOBAL_AVG = 4.7;  // tCO₂e/person/yr — Our World in Data 2022
const PARIS_2030 = 2.0;  // tCO₂e/person/yr — IPCC SR1.5 pathway

/** @type {Object<string, string>} Human-readable category labels */
const CAT_LABELS = {
  drive: '🚗 Transport',
  fly:   '✈️ Aviation',
  elec:  '⚡ Energy',
  meat:  '🥩 Diet',
  shop:  '🛍️ Shopping',
};

/** @type {Object<string, string>} Chart bar colours per category */
const BAR_COLORS = {
  drive: '#3b82f6',
  fly:   '#f97316',
  elec:  '#eab308',
  meat:  '#22c55e',
  shop:  '#a855f7',
};

/** @type {Object<string, Array<{emoji:string, title:string, desc:string, saving:string, impact:string}>>} */
const TIPS = {
  drive: [
    { emoji: '🚌', title: 'Switch to public transit',   desc: 'Replace 3 car trips a week with bus or metro — one of the highest-impact switches you can make.', saving: 'Saves ~0.3–0.6 tCO₂e/yr', impact: 'high' },
    { emoji: '🚴', title: 'Cycle short trips',           desc: 'Trips under 5 km account for a large share of city driving. A bike cuts those emissions to zero.', saving: 'Saves ~0.15–0.3 tCO₂e/yr', impact: 'medium' },
  ],
  fly: [
    { emoji: '🚂', title: 'Choose trains over short flights', desc: 'Rail travel emits up to 90% less CO₂ per km. For trips under 500 km, trains are often faster too.', saving: 'Saves ~0.5–2 tCO₂e/trip', impact: 'high' },
    { emoji: '📹', title: 'Replace one work trip with video', desc: "A single return intercontinental flight can exceed a year's worth of other savings combined.", saving: 'Saves ~1–3 tCO₂e/trip', impact: 'high' },
  ],
  elec: [
    { emoji: '☀️', title: 'Switch to renewable energy', desc: 'Rooftop solar or a green energy plan can slash your home energy footprint by 80–100%.', saving: 'Saves ~0.3–1.2 tCO₂e/yr', impact: 'high' },
    { emoji: '💡', title: 'Switch to LED lighting',     desc: 'LEDs use 75% less energy than incandescent bulbs and last 25× longer.', saving: 'Saves ~0.05–0.1 tCO₂e/yr', impact: 'low' },
  ],
  meat: [
    { emoji: '🥦', title: 'Go plant-rich 3 days a week', desc: 'Replacing beef with legumes is one of the highest-impact dietary changes available to individuals.', saving: 'Saves ~0.3–0.8 tCO₂e/yr', impact: 'high' },
    { emoji: '🍗', title: 'Replace beef with chicken',   desc: 'Beef emits 4–5× more CO₂e per meal than chicken. An easy swap with big results.', saving: 'Saves ~0.1–0.3 tCO₂e/yr', impact: 'medium' },
  ],
  shop: [
    { emoji: '👗', title: 'Buy secondhand clothing', desc: 'Manufacturing new clothes is highly carbon-intensive. Secondhand extends garment life and cuts demand.', saving: 'Saves ~0.1–0.4 tCO₂e/yr', impact: 'medium' },
    { emoji: '🔧', title: 'Repair before replacing', desc: 'Repairing electronics, furniture, and appliances avoids the manufacturing emissions of a new item.', saving: 'Saves ~0.05–0.2 tCO₂e/yr', impact: 'low' },
  ],
};

const HISTORY_KEY = 'ecotrace_snapshots';
const MAX_HISTORY = 5;

// ── Pure calculation functions ─────────────────────────────────────────────────

/**
 * Reads slider values from the DOM and returns annual emissions per category.
 * @returns {{ drive: number, fly: number, elec: number, meat: number, shop: number }}
 */
function calcEmissions() {
  return {
    drive: +document.getElementById('s-drive').value * EF.drive * DAYS,
    fly:   +document.getElementById('s-fly').value   * EF.fly,
    elec:  +document.getElementById('s-elec').value  * EF.elec  * MONTHS,
    meat:  +document.getElementById('s-meat').value  * EF.meat  * WEEKS,
    shop:  +document.getElementById('s-shop').value  * EF.shop  * MONTHS,
  };
}

/**
 * Sums all emission category values into a single annual total.
 * @param {{ [key: string]: number }} em - Emissions by category
 * @returns {number} Total tCO₂e per year
 */
function calcTotal(em) {
  return Object.values(em).reduce((acc, val) => acc + val, 0);
}

/**
 * Returns emission categories sorted by value descending (highest first).
 * @param {{ [key: string]: number }} em
 * @returns {Array<[string, number]>}
 */
function sortedEmissions(em) {
  return Object.entries(em).sort((a, b) => b[1] - a[1]);
}

/**
 * Generates real-world equivalents for a given annual footprint.
 * @param {number} total - tCO₂e per year
 * @returns {string[]}
 */
function getEquivalents(total) {
  return [
    `🌳 ${Math.round(total * 45)} trees to offset`,
    `🚗 ${Math.round(total * 4000)} km driven`,
    `💡 ${Math.round(total * 1220)} kWh of electricity`,
    `🍔 ${Math.round(total * 370)} beef burgers`,
  ];
}

/**
 * Calculates the sustainability score (0–100, higher = better).
 * @param {number} total - tCO₂e per year
 * @returns {number}
 */
function calcScorePct(total) {
  return Math.max(0, Math.min(100, 100 - (total / 10) * 100));
}
