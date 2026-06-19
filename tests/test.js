/**
 * EcoTrace — Unit Test Suite
 * Tests core emission calculation logic without DOM dependencies.
 */

'use strict';

// ── Mirror of production constants ────────────────────────────────────────────
const EF = {
  drive: 0.00021,
  fly:   0.255,
  elec:  0.00082,
  meat:  0.0027,
  shop:  0.025,
};
const DAYS   = 365;
const WEEKS  = 52;
const MONTHS = 12;
const INDIA_AVG  = 1.9;
const GLOBAL_AVG = 4.7;
const PARIS_2030 = 2.0;

// ── Pure functions under test ─────────────────────────────────────────────────
function calcEmissionsRaw(drive, fly, elec, meat, shop) {
  return {
    drive: drive * EF.drive * DAYS,
    fly:   fly   * EF.fly,
    elec:  elec  * EF.elec  * MONTHS,
    meat:  meat  * EF.meat  * WEEKS,
    shop:  shop  * EF.shop  * MONTHS,
  };
}

function calcTotalRaw(em) {
  return Object.values(em).reduce((a, b) => a + b, 0);
}

function calcScorePct(total) {
  return Math.max(0, Math.min(100, 100 - (total / 10) * 100));
}

function calcIndiaRatio(total) {
  return (total - INDIA_AVG) / INDIA_AVG * 100;
}

function calcGlobalRatio(total) {
  return (total - GLOBAL_AVG) / GLOBAL_AVG * 100;
}

function calcTreesNeeded(total) {
  return Math.round(total * 45);
}

function calcParisGap(total) {
  return total - PARIS_2030;
}

// ── Test runner ───────────────────────────────────────────────────────────────
let passed = 0;
let failed = 0;

function assert(label, actual, expected, tolerance) {
  const tol = tolerance !== undefined ? tolerance : 0.0001;
  const ok  = Math.abs(actual - expected) <= tol;
  if (ok) { passed++; } else { failed++; }

  const row = document.createElement('tr');
  row.innerHTML = `
    <td class="${ok ? 'pass' : 'fail'}">${ok ? '✅' : '❌'}</td>
    <td>${label}</td>
    <td class="mono">${typeof actual === 'number' ? actual.toFixed(6) : actual}</td>
    <td class="mono">${typeof expected === 'number' ? expected.toFixed(6) : expected}</td>
    <td class="mono">±${tol}</td>`;
  document.getElementById('test-body').appendChild(row);
}

function assertBool(label, condition) {
  if (condition) { passed++; } else { failed++; }
  const row = document.createElement('tr');
  row.innerHTML = `
    <td class="${condition ? 'pass' : 'fail'}">${condition ? '✅' : '❌'}</td>
    <td>${label}</td>
    <td class="mono" colspan="3">${condition ? 'true (expected)' : 'false (UNEXPECTED)'}</td>`;
  document.getElementById('test-body').appendChild(row);
}

function section(title) {
  const row = document.createElement('tr');
  row.innerHTML = `<td colspan="5" class="section-row">${title}</td>`;
  document.getElementById('test-body').appendChild(row);
}

// ── Tests ─────────────────────────────────────────────────────────────────────
function runTests() {
  // Zero inputs
  section('Zero inputs');
  const zero = calcEmissionsRaw(0, 0, 0, 0, 0);
  assert('All zeros — drive',  zero.drive, 0);
  assert('All zeros — fly',    zero.fly,   0);
  assert('All zeros — elec',   zero.elec,  0);
  assert('All zeros — meat',   zero.meat,  0);
  assert('All zeros — shop',   zero.shop,  0);
  assert('All zeros — total',  calcTotalRaw(zero), 0);

  // Individual categories
  section('Individual category calculations');
  assert('Drive 30 km/day', calcEmissionsRaw(30,0,0,0,0).drive, 30 * 0.00021 * 365, 0.001);
  assert('Fly 10 hrs/yr',   calcEmissionsRaw(0,10,0,0,0).fly,   10 * 0.255,          0.001);
  assert('Elec 250 kWh/mo', calcEmissionsRaw(0,0,250,0,0).elec, 250 * 0.00082 * 12,  0.001);
  assert('Meat 7 meals/wk', calcEmissionsRaw(0,0,0,7,0).meat,   7 * 0.0027 * 52,     0.001);
  assert('Shop 5 items/mo', calcEmissionsRaw(0,0,0,0,5).shop,   5 * 0.025 * 12,      0.001);

  // Combined total
  section('Combined total');
  const combined = calcEmissionsRaw(30, 10, 250, 7, 5);
  const expectedTotal = (30*0.00021*365) + (10*0.255) + (250*0.00082*12) + (7*0.0027*52) + (5*0.025*12);
  assert('Combined — drive', combined.drive, 30 * 0.00021 * 365, 0.001);
  assert('Combined — fly',   combined.fly,   10 * 0.255,         0.001);
  assert('Combined — total', calcTotalRaw(combined), expectedTotal, 0.001);
  assertBool('Total is positive', calcTotalRaw(combined) > 0);

  // Max values
  section('Maximum slider values');
  const maxEm    = calcEmissionsRaw(150, 100, 1000, 21, 30);
  const maxTotal = calcTotalRaw(maxEm);
  assert('Max drive (150 km/day)', maxEm.drive, 150 * 0.00021 * 365, 0.001);
  assert('Max fly (100 hrs/yr)',   maxEm.fly,   100 * 0.255,          0.001);
  assert('Max elec (1000 kWh/mo)',  maxEm.elec,  1000 * 0.00082 * 12, 0.001);
  assert('Max meat (21 meals/wk)', maxEm.meat,  21 * 0.0027 * 52,    0.001);
  assert('Max shop (30 items/mo)', maxEm.shop,  30 * 0.025 * 12,     0.001);
  assertBool('Max total > India avg',  maxTotal > INDIA_AVG);
  assertBool('Max total > Global avg', maxTotal > GLOBAL_AVG);

  // Score calculation
  section('Sustainability score (0–100, higher = better)');
  assert('Score at 0t = 100',   calcScorePct(0),    100, 0.01);
  assert('Score at 10t = 0',    calcScorePct(10),   0,   0.01);
  assert('Score at 5t = 50',    calcScorePct(5),    50,  0.01);
  assert('Score at 3.5t = 65',  calcScorePct(3.5),  65,  0.01);
  assert('Score clamped at 0',  calcScorePct(20),   0,   0.01);
  assert('Score clamped at 100',calcScorePct(-5),   100, 0.01);

  // Comparison ratios
  section('Comparison ratios vs. benchmarks');
  assert('India ratio at 1.9t = 0%',     calcIndiaRatio(1.9),  0,   0.01);
  assert('India ratio at 3.8t = +100%',  calcIndiaRatio(3.8),  100, 0.01);
  assert('India ratio at 0.95t = -50%',  calcIndiaRatio(0.95), -50, 0.01);
  assert('Global ratio at 4.7t = 0%',    calcGlobalRatio(4.7), 0,   0.01);
  assertBool('Below India avg → negative ratio',  calcIndiaRatio(1.0) < 0);
  assertBool('Above Global avg → positive ratio', calcGlobalRatio(5.0) > 0);

  // Trees
  section('Trees needed to offset');
  assert('2.5t → 113 trees', calcTreesNeeded(2.5), 113, 0);
  assert('0t → 0 trees',     calcTreesNeeded(0),   0,   0);
  assert('1t → 45 trees',    calcTreesNeeded(1),   45,  0);
  assert('4.7t → 212 trees', calcTreesNeeded(4.7), 212, 0);

  // Paris gap
  section('Gap from Paris 2030 target (2.0t)');
  assert('At 2.0t → gap = 0',  calcParisGap(2.0), 0.0,  0.001);
  assert('At 3.5t → gap = 1.5', calcParisGap(3.5), 1.5, 0.001);
  assert('At 1.5t → gap = -0.5 (ahead)', calcParisGap(1.5), -0.5, 0.001);
  assertBool('Below target → negative gap', calcParisGap(1.9) < 0);
  assertBool('Above target → positive gap', calcParisGap(2.1) > 0);

  // Summary
  const total   = passed + failed;
  const summaryEl = document.getElementById('test-summary');
  summaryEl.textContent = `${passed} / ${total} tests passed`;
  summaryEl.className   = failed === 0 ? 'summary-pass' : 'summary-fail';

  document.getElementById('test-meta').textContent =
    `Run at ${new Date().toLocaleTimeString()} · EcoTrace v1.0`;
}

window.addEventListener('DOMContentLoaded', runTests);
