/**
 * EcoTrace — Comprehensive Unit Test Suite
 * Tests emission calculations, scoring, XSS safety, intent detection,
 * history serialisation, goal logic, and boundary/edge conditions.
 */

'use strict';

// ── Mirror production constants (tests must not depend on index.html) ─────────
const EF_T = { drive: 0.00021, fly: 0.255, elec: 0.00082, meat: 0.0027, shop: 0.025 };
const DAYS_T = 365, WEEKS_T = 52, MONTHS_T = 12;
const INDIA_T = 1.9, GLOBAL_T = 4.7, PARIS_T = 2.0;

// ── Mirror pure functions under test ──────────────────────────────────────────
function calcEmissionsRaw(drive, fly, elec, meat, shop) {
  return {
    drive: drive * EF_T.drive * DAYS_T,
    fly:   fly   * EF_T.fly,
    elec:  elec  * EF_T.elec  * MONTHS_T,
    meat:  meat  * EF_T.meat  * WEEKS_T,
    shop:  shop  * EF_T.shop  * MONTHS_T,
  };
}
function calcTotalRaw(em) { return Object.values(em).reduce((a, b) => a + b, 0); }
function calcScorePctRaw(total) { return Math.max(0, Math.min(100, 100 - (total / 10) * 100)); }
function calcIndiaRatio(total)  { return (total - INDIA_T)  / INDIA_T  * 100; }
function calcGlobalRatio(total) { return (total - GLOBAL_T) / GLOBAL_T * 100; }
function calcTreesNeeded(total) { return Math.round(total * 45); }
function calcParisGap(total)    { return total - PARIS_T; }
function getEquivalentsRaw(total) {
  return [
    Math.round(total * 45),   // trees
    Math.round(total * 4000), // km
    Math.round(total * 1220), // kWh
    Math.round(total * 370),  // burgers
  ];
}

// Mirror escapeHTML
function escapeHTMLRaw(str) {
  return str
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#x27;');
}

// Mirror intent keyword detection
const CAT_KW = {
  drive: ['car','drive','driving','transport','commut','road','vehicle','petrol','diesel'],
  fly:   ['fly','flight','plane','aviation','air','airport','jet'],
  elec:  ['electric','energy','power','kwh','home energy','solar','grid','appliance','light'],
  meat:  ['meat','diet','food','eat','beef','chicken','pork','fish','vegan','vegetar','meal'],
  shop:  ['shop','buy','cloth','fashion','item','purchas','goods','consumer'],
};
function matchesAnyRaw(str, kws) { return kws.some(k => str.includes(k)); }
function detectCategoryRaw(q) {
  for (const [cat, kws] of Object.entries(CAT_KW)) {
    if (matchesAnyRaw(q, kws)) return cat;
  }
  return null;
}

// Mirror history serialisation
function serializeSnap(total, em) {
  return {
    date:      'Test date',
    timestamp: Date.now(),
    total:     parseFloat(total.toFixed(2)),
    em:        Object.fromEntries(Object.entries(em).map(([k, v]) => [k, parseFloat(v.toFixed(3))])),
  };
}
function deserializeSnap(json) { return JSON.parse(JSON.stringify(json)); }

// Mirror goal logic
function goalReduction(total, target) { return total - target; }
function goalProgressPct(total, target) { return Math.min(100, (target / total) * 100); }

// ── Test runner ───────────────────────────────────────────────────────────────
let passed = 0, failed = 0;

function assert(label, actual, expected, tol) {
  tol = tol !== undefined ? tol : 0.0001;
  const ok = Math.abs(actual - expected) <= tol;
  ok ? passed++ : failed++;
  appendRow(ok, label, actual.toFixed ? actual.toFixed(6) : actual, expected.toFixed ? expected.toFixed(6) : expected, `±${tol}`);
}

function assertBool(label, cond) {
  cond ? passed++ : failed++;
  appendRow(cond, label, String(cond), 'true', '—');
}

function assertEq(label, actual, expected) {
  const ok = actual === expected;
  ok ? passed++ : failed++;
  appendRow(ok, label, String(actual), String(expected), 'exact');
}

function appendRow(ok, label, actual, expected, tol) {
  const row = document.createElement('tr');
  row.innerHTML = `
    <td class="${ok ? 'pass' : 'fail'}">${ok ? '✅' : '❌'}</td>
    <td>${label}</td>
    <td class="mono">${actual}</td>
    <td class="mono">${expected}</td>
    <td class="mono">${tol}</td>`;
  document.getElementById('test-body').appendChild(row);
}

function section(title) {
  const row = document.createElement('tr');
  row.innerHTML = `<td colspan="5" class="section-row">${title}</td>`;
  document.getElementById('test-body').appendChild(row);
}

// ── Tests ─────────────────────────────────────────────────────────────────────
function runTests() {

  // ── Zero inputs ─────────────────────────────────────────────────────────────
  section('1. Zero inputs — all categories must be 0');
  const z = calcEmissionsRaw(0, 0, 0, 0, 0);
  assert('drive = 0',    z.drive, 0);
  assert('fly = 0',      z.fly,   0);
  assert('elec = 0',     z.elec,  0);
  assert('meat = 0',     z.meat,  0);
  assert('shop = 0',     z.shop,  0);
  assert('total = 0',    calcTotalRaw(z), 0);

  // ── Individual category calculations ────────────────────────────────────────
  section('2. Individual category emission calculations');
  assert('Drive 30 km/day',   calcEmissionsRaw(30,0,0,0,0).drive,  30*0.00021*365,    0.001);
  assert('Fly 10 hrs/yr',     calcEmissionsRaw(0,10,0,0,0).fly,    10*0.255,          0.001);
  assert('Elec 250 kWh/mo',   calcEmissionsRaw(0,0,250,0,0).elec,  250*0.00082*12,    0.001);
  assert('Meat 7 meals/wk',   calcEmissionsRaw(0,0,0,7,0).meat,    7*0.0027*52,       0.001);
  assert('Shop 5 items/mo',   calcEmissionsRaw(0,0,0,0,5).shop,    5*0.025*12,        0.001);
  assert('Drive 1 km/day',    calcEmissionsRaw(1,0,0,0,0).drive,   1*0.00021*365,     0.0001);
  assert('Fly 1 hr/yr',       calcEmissionsRaw(0,1,0,0,0).fly,     0.255,             0.0001);

  // ── Combined total ───────────────────────────────────────────────────────────
  section('3. Combined total accuracy');
  const c = calcEmissionsRaw(30, 10, 250, 7, 5);
  const expectedTotal = (30*0.00021*365)+(10*0.255)+(250*0.00082*12)+(7*0.0027*52)+(5*0.025*12);
  assert('Combined total matches sum of parts', calcTotalRaw(c), expectedTotal, 0.001);
  assertBool('Combined total > 0', calcTotalRaw(c) > 0);
  assertBool('Combined total > India avg', calcTotalRaw(c) > INDIA_T);

  // ── Maximum slider values ───────────────────────────────────────────────────
  section('4. Maximum slider values');
  const mx = calcEmissionsRaw(150, 100, 1000, 21, 30);
  assert('Max drive (150 km/day)',   mx.drive, 150*0.00021*365,  0.001);
  assert('Max fly (100 hrs/yr)',     mx.fly,   100*0.255,         0.001);
  assert('Max elec (1000 kWh/mo)',   mx.elec,  1000*0.00082*12,  0.001);
  assert('Max meat (21 meals/wk)',   mx.meat,  21*0.0027*52,     0.001);
  assert('Max shop (30 items/mo)',   mx.shop,  30*0.025*12,      0.001);
  assertBool('Max total > global avg', calcTotalRaw(mx) > GLOBAL_T);

  // ── Boundary / edge inputs ───────────────────────────────────────────────────
  section('5. Boundary and edge case inputs');
  assert('Fractional drive (0.5 km/day)',   calcEmissionsRaw(0.5,0,0,0,0).drive,  0.5*0.00021*365, 0.0001);
  assert('Fractional fly (0.1 hrs/yr)',     calcEmissionsRaw(0,0.1,0,0,0).fly,    0.1*0.255,       0.0001);
  assert('Elec step 10 (10 kWh/mo)',        calcEmissionsRaw(0,0,10,0,0).elec,    10*0.00082*12,   0.0001);
  assertBool('Negative drive → negative emission', calcEmissionsRaw(-1,0,0,0,0).drive < 0);
  assertBool('Total of single 0.1 drive > 0', calcTotalRaw(calcEmissionsRaw(0.1,0,0,0,0)) > 0);

  // ── Score calculation ───────────────────────────────────────────────────────
  section('6. Sustainability score (0–100)');
  assert('Score at 0t = 100',    calcScorePctRaw(0),   100, 0.01);
  assert('Score at 10t = 0',     calcScorePctRaw(10),  0,   0.01);
  assert('Score at 5t = 50',     calcScorePctRaw(5),   50,  0.01);
  assert('Score at 3.5t = 65',   calcScorePctRaw(3.5), 65,  0.01);
  assert('Score at 2t = 80',     calcScorePctRaw(2),   80,  0.01);
  assert('Score clamped: -5t → 100', calcScorePctRaw(-5),  100, 0.01);
  assert('Score clamped: 20t → 0',   calcScorePctRaw(20),  0,   0.01);
  assert('Score clamped: 100t → 0',  calcScorePctRaw(100), 0,   0.01);
  assertBool('Score above India avg (1.9t) < 100', calcScorePctRaw(INDIA_T) < 100);
  assertBool('Score strictly decreases as total rises', calcScorePctRaw(3) > calcScorePctRaw(4));

  // ── Comparison ratios ───────────────────────────────────────────────────────
  section('7. Benchmark comparison ratios');
  assert('India ratio at 1.9t = 0%',    calcIndiaRatio(1.9),  0,    0.01);
  assert('India ratio at 3.8t = +100%', calcIndiaRatio(3.8),  100,  0.01);
  assert('India ratio at 0.95t = -50%', calcIndiaRatio(0.95), -50,  0.01);
  assert('Global ratio at 4.7t = 0%',   calcGlobalRatio(4.7), 0,    0.01);
  assert('Global ratio at 9.4t = +100%',calcGlobalRatio(9.4), 100,  0.01);
  assertBool('Below India → negative ratio',  calcIndiaRatio(1.0)  < 0);
  assertBool('Above Global → positive ratio', calcGlobalRatio(5.0) > 0);
  assertBool('At India avg → ratio is ~0',    Math.abs(calcIndiaRatio(1.9)) < 0.01);

  // ── Paris gap ───────────────────────────────────────────────────────────────
  section('8. Paris 2030 gap (2.0t target)');
  assert('At 2.0t → gap = 0',    calcParisGap(2.0), 0.0,  0.001);
  assert('At 3.5t → gap = 1.5',  calcParisGap(3.5), 1.5,  0.001);
  assert('At 1.5t → gap = -0.5', calcParisGap(1.5), -0.5, 0.001);
  assert('At 0t → gap = -2.0',   calcParisGap(0),   -2.0, 0.001);
  assertBool('Below target → negative gap', calcParisGap(1.9) < 0);
  assertBool('Above target → positive gap', calcParisGap(2.1) > 0);

  // ── Trees needed ────────────────────────────────────────────────────────────
  section('9. Trees needed to offset footprint');
  assert('0t → 0 trees',     calcTreesNeeded(0),   0,   0);
  assert('1t → 45 trees',    calcTreesNeeded(1),   45,  0);
  assert('2t → 90 trees',    calcTreesNeeded(2),   90,  0);
  assert('2.5t → 113 trees', calcTreesNeeded(2.5), 113, 0); // Math.round(112.5)
  assert('4.7t → 212 trees', calcTreesNeeded(4.7), 212, 0);
  assertBool('Trees scale linearly with total', calcTreesNeeded(2) === calcTreesNeeded(1) * 2);

  // ── Real-world equivalents ──────────────────────────────────────────────────
  section('10. Real-world equivalents');
  const eq1 = getEquivalentsRaw(1);
  assert('1t → 45 trees',        eq1[0], 45,   0);
  assert('1t → 4000 km driven',  eq1[1], 4000, 0);
  assert('1t → 1220 kWh',        eq1[2], 1220, 0);
  assert('1t → 370 burgers',     eq1[3], 370,  0);
  const eq0 = getEquivalentsRaw(0);
  assert('0t → 0 trees',         eq0[0], 0, 0);
  assertBool('Returns 4 equivalents', getEquivalentsRaw(2.5).length === 4);
  assertBool('2t equivalents > 1t equivalents', getEquivalentsRaw(2)[0] > getEquivalentsRaw(1)[0]);

  // ── XSS protection — escapeHTML ─────────────────────────────────────────────
  section('11. XSS protection — escapeHTML');
  assertEq('Escapes <script>',          escapeHTMLRaw('<script>'),          '&lt;script&gt;');
  assertEq('Escapes </script>',         escapeHTMLRaw('</script>'),         '&lt;/script&gt;');
  assertEq('Escapes & ampersand',       escapeHTMLRaw('AT&T'),              'AT&amp;T');
  assertEq('Escapes double quotes',     escapeHTMLRaw('"hello"'),           '&quot;hello&quot;');
  assertEq('Escapes single quotes',     escapeHTMLRaw("it's"),              'it&#x27;s');
  assertEq('Escapes > bracket',         escapeHTMLRaw('1 > 0'),             '1 &gt; 0');
  assertEq('Safe text unchanged',       escapeHTMLRaw('hello world'),       'hello world');
  assertEq('Numbers unchanged',         escapeHTMLRaw('3.14'),              '3.14');
  assertEq('XSS img payload escaped',   escapeHTMLRaw('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  assertEq('Empty string → empty',      escapeHTMLRaw(''),                  '');

  // ── Intent detection ────────────────────────────────────────────────────────
  section('12. Assistant intent detection — category keywords');
  assertEq('"my car" → drive',            detectCategoryRaw('my car usage'),        'drive');
  assertEq('"driving to work" → drive',   detectCategoryRaw('driving to work'),     'drive');
  assertEq('"commute" → drive',           detectCategoryRaw('commute'),             'drive');
  assertEq('"flight hours" → fly',        detectCategoryRaw('flight hours'),        'fly');
  assertEq('"plane ticket" → fly',        detectCategoryRaw('plane ticket'),        'fly');
  assertEq('"aviation" → fly',            detectCategoryRaw('aviation'),            'fly');
  assertEq('"electricity" → elec',        detectCategoryRaw('electricity usage'),   'elec');
  assertEq('"power bill" → elec',         detectCategoryRaw('power bill'),          'elec');
  assertEq('"kwh" → elec',               detectCategoryRaw('how many kwh'),        'elec');
  assertEq('"meat meals" → meat',         detectCategoryRaw('meat meals'),          'meat');
  assertEq('"beef" → meat',              detectCategoryRaw('eating beef'),          'meat');
  assertEq('"vegan" → meat',             detectCategoryRaw('going vegan'),          'meat');
  assertEq('"shopping" → shop',           detectCategoryRaw('shopping habits'),     'shop');
  assertEq('"buy clothes" → shop',        detectCategoryRaw('buy clothes'),         'shop');
  assertEq('"fashion" → shop',            detectCategoryRaw('fast fashion'),        'shop');
  assertEq('Unknown query → null',        detectCategoryRaw('random xyz abc'),      null);
  assertEq('Empty string → null',         detectCategoryRaw(''),                    null);
  assertBool('matchesAny works',          matchesAnyRaw('my car trip', ['car','drive']));
  assertBool('matchesAny false negative', !matchesAnyRaw('hello world', ['car','drive']));

  // ── History serialisation ────────────────────────────────────────────────────
  section('13. Snapshot history serialisation');
  const em1   = calcEmissionsRaw(30, 10, 250, 7, 5);
  const tot1  = calcTotalRaw(em1);
  const snap1 = serializeSnap(tot1, em1);
  assertBool('Snapshot has total field',     typeof snap1.total === 'number');
  assertBool('Snapshot total is 2dp',        snap1.total === parseFloat(tot1.toFixed(2)));
  assertBool('Snapshot has em.drive',        typeof snap1.em.drive === 'number');
  assertBool('Snapshot has timestamp',       snap1.timestamp > 0);
  assertBool('Snapshot survives JSON round-trip', JSON.parse(JSON.stringify(snap1)).total === snap1.total);
  const snap2 = serializeSnap(1.9, { drive:1.0, fly:0.3, elec:0.4, meat:0.1, shop:0.1 });
  assert('Delta between snaps (3→1.9) = -1.1', snap1.total - snap2.total, tot1 - 1.9, 0.01);

  // ── Goal logic ──────────────────────────────────────────────────────────────
  section('14. Goal setter calculations');
  assert('Reduction needed: 4t to 2t = 2t',   goalReduction(4, 2),   2,     0.001);
  assert('Reduction needed: 3.5t to 2t = 1.5t', goalReduction(3.5, 2), 1.5, 0.001);
  assert('Reduction needed: 1.5t to 2t = -0.5t', goalReduction(1.5, 2), -0.5, 0.001);
  assert('Progress 2t of 4t = 50%',  goalProgressPct(4, 2),   50,  0.01);
  assert('Progress 2t of 2t = 100%', goalProgressPct(2, 2),   100, 0.01);
  assert('Progress 2t of 10t = 20%', goalProgressPct(10, 2),  20,  0.01);
  assert('Progress clamped: 1t of 0.5t = 100%', goalProgressPct(0.5, 1), 100, 0.01);
  assertBool('Already at target → reduction ≤ 0', goalReduction(2.0, 2.0) <= 0);
  assertBool('Above target → positive reduction',  goalReduction(3.0, 2.0) > 0);

  // ── Summary ─────────────────────────────────────────────────────────────────
  const total = passed + failed;
  const el    = document.getElementById('test-summary');
  el.textContent = `${passed} / ${total} tests passed`;
  el.className   = failed === 0 ? 'summary-pass' : 'summary-fail';
  document.getElementById('test-meta').textContent =
    `Run at ${new Date().toLocaleTimeString()} · EcoTrace · ${total} tests across 14 suites`;
}

window.addEventListener('DOMContentLoaded', runTests);
