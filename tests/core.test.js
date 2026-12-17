// Checks the pure functions of src/ui.html: the code between its "core" and "page" marker lines.
// Run: node tests/core.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const assert = require('assert/strict');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'src', 'ui.html'), 'utf8').replace(/\r\n/g, '\n');  // CRLF on a Windows checkout
const from = html.indexOf('// ---------- core (pure: no DOM) ----------');
const to = html.indexOf('// ---------- page ----------');
assert.ok(from > 0 && to > from, 'marker lines not found in src/ui.html');
const ctx = vm.createContext({});
vm.runInContext(html.slice(from, to), ctx);
const get = name => vm.runInContext(name, ctx);

let failed = 0, passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (e) {
    failed++;
    console.log(`FAIL ${name}\n  ${e.message.split('\n').join('\n  ')}`);
  }
}

const WORDS = get('WORDS'), setLanguage = get('setLanguage'), tr = get('tr'), money = get('money'), price = get('price');
const RULES = get('BUILTIN_RULES'), RULES_SCHEMA = get('RULES_SCHEMA');
const checkRules = get('checkRules'), usableRules = get('usableRules'), newerRules = get('newerRules'), pickRules = get('pickRules'), tariffAt = get('tariffAt');
const parseAmount = get('parseAmount'), parseInputs = get('parseInputs'), inputsString = get('inputsString');
const tieredMonth = get('tieredMonth'), periodShares = get('periodShares'), touMonth = get('touMonth'), plans = get('plans'), cheapest = get('cheapest');
const PROFILES = get('PROFILES'), APPLIANCES = get('APPLIANCES'), parseApps = get('parseApps'), appsString = get('appsString');
const appKwh = get('appKwh'), appCost = get('appCost'), summaryText = get('summaryText');
const plain = v => JSON.parse(JSON.stringify(v));
const clone = v => JSON.parse(JSON.stringify(v));
const T = RULES.tariffs[0];
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what || ''} ${a} != ${b}`);

test('both languages have the same words', () => {
  assert.deepEqual(Object.keys(WORDS['zh-TW']).sort(), Object.keys(WORDS.en).sort());
  for (const [a] of APPLIANCES) assert.ok(WORDS.en['a_' + a] && WORDS['zh-TW']['a_' + a], a);
});

test('every data-t key exists', () => {
  for (const m of html.matchAll(/data-t="([^"]+)"/g)) assert.ok(WORDS.en[m[1]] !== undefined, m[1]);
});

test('BUILTIN_RULES is rules.json (node tools/sync-rules.mjs --write)', () => {
  const line = execFileSync(process.execPath, [path.join(root, 'tools', 'sync-rules.mjs')], { encoding: 'utf8' }).trim();
  assert.ok(html.includes('\n' + line + '\n'), 'run node tools/sync-rules.mjs --write');
  assert.deepEqual(plain(RULES), JSON.parse(fs.readFileSync(path.join(root, 'rules.json'), 'utf8')));
  assert.ok(checkRules(RULES) && usableRules(RULES));
  assert.equal(RULES.schema, RULES_SCHEMA);
});

test("Taipower's rates of 2025-10-01", () => {
  assert.equal(T.from, '2025-10-01');
  assert.deepEqual(plain(T.summerMonths), [6, 7, 8, 9]);
  assert.deepEqual(plain(T.tiered), [[120, 1.78, 1.78], [330, 2.55, 2.26], [500, 3.8, 3.13], [700, 5.14, 4.24], [1000, 6.44, 5.27], [null, 8.86, 7.03]]);
  assert.deepEqual(plain(T.tou2.price), { peak: [5.16, 4.93], off: [2.06, 1.99] });
  assert.deepEqual(plain(T.tou3.price), { peak: [7.13, 0], semi: [4.69, 4.48], off: [2.06, 1.99] });
  for (const t of [T.tou2, T.tou3]) {
    assert.equal(t.base, 75);
    assert.deepEqual(plain(t.over), [2000, 1.04]);
  }
  assert.deepEqual(plain(T.tou2.hours), { summer: { peak: [[9, 24]] }, nonSummer: { peak: [[6, 11], [14, 24]] } });
  assert.deepEqual(plain(T.tou3.hours), { summer: { peak: [[16, 22]], semi: [[9, 16], [22, 24]] }, nonSummer: { semi: [[6, 11], [14, 24]] } });
});

test('checking and choosing rules', () => {
  const bad = f => { const r = clone(RULES); f(r); return checkRules(r); };
  assert.ok(!checkRules(null) && !checkRules({ schema: 1, updated: '2026-12-17', tariffs: [] }));
  assert.ok(!bad(r => { r.tariffs[0].tiered[5][0] = 2000; }));
  assert.ok(!bad(r => { r.tariffs[0].tiered[1][0] = 100; }));
  assert.ok(!bad(r => { r.tariffs[0].summerMonths = [13]; }));
  assert.ok(!bad(r => { r.tariffs[0].tou2.hours.summer.peak = [[9, 25]]; }));
  assert.ok(!bad(r => { r.tariffs[0].tou2.hours.summer.semi = [[9, 10]]; }));   // no semi price
  assert.ok(!bad(r => { delete r.tariffs[0].tou3.price.off; }));
  assert.ok(!bad(r => { r.tariffs[0].from = '2025/10/01'; }));
  const later = clone(RULES), more = clone(RULES), future = clone(RULES);
  later.updated = '2027-04-01';
  more.tariffs.push(Object.assign(clone(T), { from: '2027-04-01' }));
  future.schema = RULES_SCHEMA + 1;
  future.updated = '2099-01-01';
  assert.ok(checkRules(future) && !usableRules(future));
  assert.ok(newerRules(later, RULES) && newerRules(more, RULES) && !newerRules(RULES, more));
  assert.equal(pickRules([RULES, later]).updated, '2027-04-01');
  assert.equal(pickRules([RULES, future, null]), RULES);
  // The tariff in force on a date.
  more.tariffs[1].tiered[0][1] = 9;
  assert.equal(tariffAt(more, '2027-03-31').from, '2025-10-01');
  assert.equal(tariffAt(more, '2027-04-01').from, '2027-04-01');
  assert.equal(tariffAt(more, '2020-01-01').from, '2025-10-01');
});

test('inputs', () => {
  assert.deepEqual(plain(parseInputs('')), { summer: 400, nonSummer: 300, months: 2, profile: 0, weekend: 29 });
  assert.deepEqual(plain(parseInputs('1200,800,1,2,40')), { summer: 1200, nonSummer: 800, months: 1, profile: 2, weekend: 40 });
  assert.deepEqual(plain(parseInputs('x,999999,5,9,150')), { summer: 400, nonSummer: 99999, months: 2, profile: 2, weekend: 100 });
  assert.equal(inputsString(parseInputs('1,2,1,1,0')), '1,2,1,1,0');
  assert.equal(parseAmount('1,200 度'), 1200);
  assert.equal(parseAmount('35%'), 35);
  assert.ok(Number.isNaN(parseAmount('abc')) && Number.isNaN(parseAmount('-5')));
});

test('the standard (tiered) rate', () => {
  // 400 kWh in summer: 120 × 1.78 + 210 × 2.55 + 70 × 3.80 (Taipower's own example uses 418).
  let m = tieredMonth(T, 400, true);
  near(m.total, 213.6 + 535.5 + 266, 'summer 400');
  assert.equal(m.rows.length, 3);
  assert.deepEqual(plain(m.rows[2]), { from: 331, to: 500, kwh: 70, price: 3.8, amount: 266 });
  near(tieredMonth(T, 418, true).total, 213.6 + 535.5 + 88 * 3.8, 'summer 418');
  near(tieredMonth(T, 300, false).total, 213.6 + 180 * 2.26, 'other 300');
  near(tieredMonth(T, 1200, true).total, 213.6 + 535.5 + 646 + 1028 + 1932 + 200 * 8.86, 'summer 1200');
  assert.equal(tieredMonth(T, 0, true).total, 0);
  assert.equal(tieredMonth(T, 0, true).rows.length, 0);
  assert.equal(tieredMonth(T, 120, false).rows.length, 1);
});

test('time-of-use shares and cost', () => {
  for (const p of [0, 1, 2]) for (const tou of [T.tou2, T.tou3]) for (const s of [true, false]) {
    const x = periodShares(tou, s, p, 0.29);
    near(x.peak + x.semi + x.off, 1, 'shares add up');
  }
  // Home in the daytime: weights 1 (0-8h), 1.2 (9-17h), 1.4 (18-23h); summer two-period peak is 9-24.
  const home = periodShares(T.tou2, true, 1, 0);
  near(home.peak, 19.2 / 28.2, 'home peak');
  assert.equal(home.semi, 0);
  // Weekends are all off-peak.
  const all = periodShares(T.tou2, true, 1, 1);
  assert.equal(all.peak, 0);
  assert.equal(all.off, 1);
  // Three-period outside summer has no peak.
  assert.equal(periodShares(T.tou3, false, 0, 0.29).peak, 0);
  // Cost: 75 a month, the prices by share, 1.04 more above 2,000 kWh.
  const half = { peak: 0.5, semi: 0, off: 0.5 };
  near(touMonth(T.tou2, 400, true, half), 75 + 200 * 5.16 + 200 * 2.06, 'tou2 summer');
  near(touMonth(T.tou2, 3000, false, half), 75 + 1500 * 4.93 + 1500 * 1.99 + 1000 * 1.04, 'tou2 over 2000');
  near(touMonth(T.tou3, 100, true, { peak: 0.2, semi: 0.3, off: 0.5 }), 75 + 20 * 7.13 + 30 * 4.69 + 50 * 2.06, 'tou3');
  assert.equal(PROFILES.length, 3);
  assert.ok(PROFILES.every(p => p.length === 24));
});

test('comparing the plans', () => {
  const ps = plans(T, plain(parseInputs('400,300,2,0,29')));
  assert.deepEqual(plain(ps.map(p => p.id)), ['tiered', 'tou2', 'tou3']);
  const tiered = ps[0];
  assert.equal(tiered.billSummer, Math.round(2 * 1015.1));
  assert.equal(tiered.billOther, Math.round(2 * 620.4));
  assert.equal(tiered.year, Math.round(4 * 1015.1 + 8 * 620.4));   // about 9,000 a year
  assert.equal(cheapest(ps).id, 'tiered');                          // a small home: tiered wins
  // A big home charging at night: time-of-use wins.
  const big = plans(T, plain(parseInputs('1500,1000,2,2,29')));
  assert.notEqual(cheapest(big).id, 'tiered');
  assert.ok(big.every(p => p.year > 0));
  // One-month bills are half of two-month ones (before rounding).
  const one = plans(T, plain(parseInputs('400,300,1,0,29')));
  assert.equal(one[0].billSummer, Math.round(1015.1));
  assert.equal(one[0].year, tiered.year);
});

test('appliances', () => {
  const list = plain(parseApps('ac:1000:8:30;fridge:60:24:30;junk;nope:1:1:1;tv:120:4.5:31;custom:99999999:30:99'));
  assert.deepEqual(list, [
    { type: 'ac', watts: 1000, hours: 8, days: 30 }, { type: 'fridge', watts: 60, hours: 24, days: 30 },
    { type: 'tv', watts: 120, hours: 4.5, days: 31 }, { type: 'custom', watts: 99999, hours: 24, days: 31 },
  ]);
  assert.equal(appsString(list.slice(0, 2)), 'ac:1000:8:30;fridge:60:24:30');
  assert.equal(parseApps('').length, 0);
  assert.equal(parseApps(Array(40).fill('fan:40:8:30').join(';')).length, 30);
  assert.equal(appKwh(list[0]), 240);
  near(appKwh(list[1]), 43.2);
  // The AC's 240 kWh at 400 a month in summer: the bill at 400 less the bill at 160.
  near(appCost(T, 400, true, 240), 1015.1 - (213.6 + 40 * 2.55), 'ac cost');
  near(appCost(T, 100, true, 240), 178, 'more than the whole use');
});

test('words', () => {
  setLanguage('zh-TW');
  assert.equal(money(2030.2), '2,030 元');
  assert.equal(price(1.78), '1.78 元');
  const I = plain(parseInputs('400,300,2,0,29'));
  const ps = plans(T, I);
  const text = summaryText(T, I, ps, plain(parseApps('ac:1000:8:30')));
  assert.ok(text.startsWith('電費試算（2025-10-01 起的電價）\n用電：夏月每月 400 度，非夏月每月 300 度\n\n累進電價\n夏月一期：2,030 元\n非夏月一期：1,241 元\n全年：9,024 元\n'));
  assert.ok(text.includes('\n最省：累進電價\n'));
  assert.ok(text.endsWith('\n家電耗電\n冷氣：每月 240.0 度，夏月 700 元、非夏月 514 元'));
  setLanguage('en');
  assert.equal(money(1234567), 'NT$1,234,567');
  const big = plans(T, plain(parseInputs('1500,1000,2,2,29')));
  const t2 = summaryText(T, plain(parseInputs('1500,1000,2,2,29')), big, []);
  assert.match(t2, /\nCheapest: Time-of-use, (two|three)-period, NT\$[\d,]+ less a year$/);
  assert.equal(tr('nope'), 'nope');
});

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
