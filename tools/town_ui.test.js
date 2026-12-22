'use strict';
// Exercise the actual client handlers with disposable state and no DOM or network.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const read = file => require('node:fs').readFileSync(require.resolve('../public/' + file + '.js'), 'utf8');
function part(file, start, end) {
  const src = read(file), a = src.indexOf(start), b = src.indexOf(end, a + 1);
  assert(a >= 0 && b > a, file);
  return src.slice(a, b);
}
new vm.Script(require('./client_src').src());
const window = { LT_EN: {} };
vm.runInNewContext(read('lang_en'), { window });
const tr = key => window.LT_EN[key] || key;
const endings = new Set();
for (const [weather, today, roll] of [['rain', false, 0], ['', true, 0], ['', false, 0], ['', false, .9]]) {
  for (const pick of [0, 1]) {
    let current, hour = 9;
    const state = { me: { date: { year: 2569, month: 1, day: 1 } }, hourNow: () => hour,
      wd: { ev: { id: weather } }, Math: { floor: Math.floor, random: () => roll },
      dialog: d => { current = d; }, tr };
    vm.runInNewContext(part('daily', 'const townNotes =', 'function talkToTown'), state);
    const visit = fid => state.townNote({ fid }, { today, lv: 3, rel: [
      { w: false, n: 'secret', d: 'hidden' }, { w: true, n: 'known', d: 'friend' }] });
    visit('a');
    assert.match(current.lines.join(' '), /morning.*known/);
    assert.doesNotMatch(JSON.stringify(current), /secret|[ก-๙]/);
    current.choices[pick].fn();
    const ending = current.lines[0];
    endings.add(ending);
    visit('a');
    assert.equal(current.lines[0], ending);
    visit('b');
    assert.equal(current.choices.length, 3);
    hour = 12; visit('a');
    assert.match(current.lines[0], /afternoon/);
    hour = 18; visit('a');
    assert.match(current.lines[0], /Tonight/);
  }
}
assert.equal(endings.size, 8);
const id = s => s;
const state = { tr, esc: id, B: id, money: id, itemRowRaw: (...parts) => parts.join(' '),
  me: { career: 'none', friends: [{ n: 'awake', on: true }, { n: 'away', on: true, afk: true }] },
  P: new Map([[2, { id: 2, name: 'away' }]]), myId: 1, call: null, STAFF: [],
  STN: () => null, lic: () => false, licOk: () => false, licExp: () => false, caseBook: () => '', ownRow: () => '',
  G: { fishing: { rod: 10 }, licenses: { a: { name: 'permit' } }, careers: {
    a: { name: 'lockedJob', need: ['a'] }, b: { name: 'openJob' }, c: { name: 'secretJob', secret: true } } },
  COOPV: { name: 'plant', unit: 'trees', got: 3, n: 20, min: 2, me: 3 } };
function panel(kind, options) {
  const code = part('gang', "case '" + kind + "': {", '\n    }');
  return vm.runInNewContext('(function(){' + code.slice(code.indexOf('{') + 1) + '})()', { ...state, p: options });
}
assert.match(panel('career', {}), /lockedJob/);
assert.doesNotMatch(panel('career', { licensedOnly: true }), /lockedJob|secretJob/);
assert.match(panel('career', { licensedOnly: true }), /openJob/);
const friends = panel('friends', { availableOnly: true });
assert.match(friends, /awake/);
assert.doesNotMatch(friends, /away/);
assert.match(friends, /0 trees/);
assert.match(panel('friends', {}), /away/);
const furniture = { chair: { name: 'chair' }, hedge: { name: 'hedge', cat: 'garden' } };
for (const yard of [false, true]) {
  const list = vm.runInNewContext(part('homedeco', 'const fits = b =>', '  const html =') + 'list',
    { yard, trayLocal: true, G: { shop: { furniture } }, groups: new Map(Object.entries(furniture)) });
  assert.equal(list.length, 1);
  assert.equal(list[0][0], yard ? 'hedge' : 'chair');
}
console.log('ok   eight town endings, time slots, visible relationships, jobs, friends, goal and home filters');

// The global .hidden rule is !important, so inline display alone cannot show the controls.
const bar = { classList: { toggle: (key, value) => { bar[key] = value; } } };
const meal = { disabled: false }, water = {};
const controls = { '#homeSocBar': bar, '#hWaterBtn': water, '#hDineBtn': meal };
const home = { me: { house: 1 }, wd: { houses: [['Oak'], ['Pine'], ['']] },
  areaOf: () => ({ id: 'yard0' }), $: key => controls[key], tr };
let tick;
vm.runInNewContext(part('couple', 'let HOMES =', "$('#likeBtn').onclick"), {
  ...home, performance: { now: () => 1 }, setInterval: fn => { tick = fn; }
});
tick();
assert.equal(bar.hidden, false);
assert.equal(water.disabled, true);
home.wd.houses[0][10] = { a: ['rice', 1, 0], b: ['corn', 1, 1], c: ['rice', 1, 0] };
tick();
assert.equal(water.disabled, false);
assert.match(water.textContent, /×2$/);
home.wd.houses[0][13] = 22;
const homes = { ...home, tr, B: id, esc: id, money: id };
vm.runInNewContext(part('couple', 'let HOMES =', 'let homeActionUntil =') +
  'HOMES = { prizes: [], board: [], open: [{ id: 22, n: "Oak" }] };', homes);
assert.match(homes.homesPanel(), /Needs water ×2/);
home.me.waterLeft = 0;
assert.doesNotMatch(homes.homesPanel(), /Needs water/);
tick();
assert.equal(water.disabled, true);
assert.match(water.textContent, /Daily limit/);
home.me.waterLeft = 10;
home.me.dinedAt = 0;
tick();
assert.equal(meal.disabled, true);
assert.match(meal.textContent, /Already ate/);
home.me.dinedAt = -1;
tick();
assert.equal(meal.disabled, false);
home.me.guest = 1;
tick();
assert.equal(bar.hidden, true);
home.me.guest = 0;
home.me.house = 0;
tick();
assert.equal(bar.hidden, true);
home.me.house = 1;
home.wd.houses[0] = [''];
tick();
assert.equal(bar.hidden, true);
console.log('ok   guest controls, own and empty homes, meal status and reset');

const book = { tr, B: (label, m) => label + JSON.stringify(m) };
vm.runInNewContext(part('couple', 'function familyBookHtml', 'function wedHtml'), book);
const page = (results, waiting = false) => book.familyBookHtml({ since: 5, book: { chapter: results.length, results, waiting } });
assert.equal(book.familyBookHtml({}), '');
for (const n of [0, 1, 2]) {
  assert.match(page(Array(n).fill(1)), /familyPage/);
  assert.doesNotMatch(page(Array(n).fill(1), true), /familyPage/);
  assert.doesNotMatch(page([n, n, n]), /familyPage|[ก-๙]/);
}
const fields = { '#stItem': { value: 'a' }, '#stQty': { value: '3' }, '#stPrice': { value: '50' }, '#stNet': {}, '#stSubmit': {} };
const market = { tr, money: id, me: { inv: { a: 3 } }, G: { items: { a: { base: 10 } } } };
vm.runInNewContext(part('panels', 'function stallPreview', 'function bindPanel'), market);
market.stallPreview({ querySelector: key => fields[key] });
assert.equal(fields['#stSubmit'].disabled, false);
assert.match(fields['#stNet'].textContent, /48.*144$/);
for (const value of ['0', '51', '1.5', '']) {
  fields['#stPrice'].value = value;
  fields['#stPrice'].oninput();
  assert.equal(fields['#stSubmit'].disabled, true);
  assert.match(fields['#stNet'].textContent, /Invalid/);
}
fields['#stPrice'].value = '1';
fields['#stQty'].value = '4';
fields['#stQty'].oninput();
assert.match(fields['#stNet'].textContent, /Invalid/);
console.log('ok   family book choices, English outcomes and stall fee preview');

const dailyMeal = (meals, results) => book.familyBookHtml({ since: 5, book: { chapter: results.length, results, meals } });
assert.match(dailyMeal([true, false], []), /1\/2/);
assert.match(dailyMeal([true, true], []), /One meal at your place/);
for (const n of [0, 1, 2]) assert.doesNotMatch(dailyMeal([true, true], [n]), /[ก-๙]|undefined/);
const sales = { tr, money: id, esc: id, G: { items: { water: { name: 'Water' } } } };
vm.runInNewContext(part('gang', 'function stallSalesHtml', 'function renderPanel'), sales);
assert.equal(sales.stallSalesHtml(null), '');
const totals = sales.stallSalesHtml({ units: 3, gross: 150, net: 145, recent: [{ item: 'water', qty: 2, gross: 100, net: 97 }] });
assert.match(totals, /150.*5<\/div>/);
assert.match(totals, /145/);
assert.match(totals, /Water ×2 · 100 → 97/);
console.log('ok   household meal notes and private sales totals');

let buy;
const buyer = {
  me: { money: 0, bank: 0 }, G: sales.G, money: n => n + ' LC', tr, esc: id,
  B: (label, payload, cls, disabled) => { buy = { label, payload, disabled }; return label; }
};
vm.runInNewContext(part('gang', 'function stallBuyHtml', 'function stallSalesHtml'), buyer);
const listing = { item: 'water', price: 37, id: 7, qty: 75 };
for (let qty = 1; qty <= 50; qty++) {
  for (const delta of [-1, 0, 1]) {
    buyer.me.money = 10;
    buyer.me.bank = qty * 37 - 10 + delta;
    const html = buyer.stallBuyHtml('vendor', listing, { id: 7, qty });
    assert.equal(buy.disabled, delta < 0);
    assert.equal(buy.label, 'Buy ' + qty * 37 + ' LC');
    assert.equal(buy.payload.qty, qty);
    assert.equal(buy.payload.price, 37);
    assert.equal(buy.payload.item, 'water');
    assert.equal(buy.payload.owner, 'vendor');
    assert.equal((html.match(/<option /g) || []).length, 50);
    assert(html.includes('value="' + qty + '" selected'));
  }
}
for (const qty of [0, 51, 1.5, NaN]) {
  buyer.stallBuyHtml('vendor', listing, { id: 7, qty });
  assert.equal(buy.payload.qty, 1);
}
buyer.stallBuyHtml('vendor', listing, { id: 8, qty: 5 });
assert.equal(buy.payload.qty, 1);
assert.doesNotMatch(buyer.stallBuyHtml('vendor', { ...listing, qty: 1 }), /<select/);
console.log('ok   150 stall purchase totals, mixed funds, stock cap and selection isolation');
