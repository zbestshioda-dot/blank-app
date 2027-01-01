'use strict';
// Exercise the actual client handlers with disposable state and no DOM or network.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const read = file => require('node:fs').readFileSync(require.resolve('../public/' + file + '.js'), 'utf8');
function part(file, start, end) {
  const src = file ? read(file) : require('./client_src').src(), a = src.indexOf(start), b = src.indexOf(end, a + 1);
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
    vm.runInNewContext(part('', 'const townNotes =', 'function talkToTown'), state);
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
// 💼 the job board (public/jobview.js): locked jobs say what they need, the filter hides them, secret jobs never show
const board = options => vm.runInNewContext(part('jobview', 'const jbWho =', '\n') + part('jobview', 'function jbFind', 'FKPOP.jbOne') + 'jbFind(p)',
  { ...state, p: options, svJ: JSON.stringify, JB_BG: {}, AREA: {}, pplMe: () => ({}), pplPic: () => '' });
assert.match(board({}), /lockedJob/);
assert.doesNotMatch(board({ licensedOnly: true }), /lockedJob|secretJob/);
assert.match(board({ licensedOnly: true }), /openJob/);
// 👥 the friends window (public/friends.js) with stand-ins for the shared pieces
const friendsWin = (options, coop) => vm.runInNewContext(part('friends', 'const frBg', 'FKPOP.friend') + 'friendsPanel(p)', { ...state, COOPV: { ...state.COOPV, ...coop }, p: options, hourNow: () => 12, pplIn: () => null, pplMe: () => ({}),
  pplPic: o => o.L.map(x => x.n).join(' '), pplFace: () => '', CTC_FACE: null, CAREER_ICON: id, svJ: JSON.stringify, ctcAsk() {}, ctcTel: '', fkName: id, fkRow: (i, t) => t, friendSeenTxt: () => 'seen' });
const friends = friendsWin({ availableOnly: true }, { me: 0 });
assert.match(friends, /awake/);
assert.doesNotMatch(friends, /away/);
assert.match(friends, / 2 trees /);
assert.match(friendsWin({}), /away/);
assert.doesNotMatch(friendsWin({}), /-1 trees/);
// 🛋️ a piece put down leads back to the row of things, at home and in the gang base (user-set 25 Dec); anywhere else decorating ends
for (const [home, base, want] of [[true, false, 'row'], [false, true, 'row'], [false, false, 'end']]) {
  let got = '';
  vm.runInNewContext(`let placing = { k: 'sbed' }, decoBack = true;` + part('homedeco', 'function endPlace()', '// 🏠 จัดบ้าน works only') + 'endPlace()',
    { decoBtns() {}, inMyHome: () => home, ghqHere: () => base, startPick: () => { got = 'row'; }, endPick: () => { got = 'end'; } });
  assert.equal(got, want);
}
console.log('ok   eight town endings, time slots, visible relationships, jobs, friends, goal and decorating at home');

// The global .hidden rule is !important, so inline display alone cannot show the controls.
const bar = { classList: { toggle: (key, value) => { bar[key] = value; } } };
const meal = { disabled: false }, water = {}, who = {};
const controls = { '#homeSocBar': bar, '#hWaterBtn': water, '#hDineBtn': meal, '#hWho': who };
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
home.G = { homeLv: [1, 2] };
const homes = { ...home, tr, B: id, esc: id, money: id, clockOff: 0, homeBookHtml: () => '', fkName: id, fkCoin: id, pplFace: () => '', svJ: JSON.stringify, mhPic: () => '' };
vm.runInNewContext(part('couple', 'let HOMES =', 'let homeActionUntil =') + part('homesview', 'const hmPic', 'function bus99Panel') +
  'HOMES = { prizes: [], board: [], open: [{ id: 22, n: "Oak" }] };', homes);
assert.match(homes.homesPanel(), /สวนอยากได้น้ำ 2 แปลง/);
home.me.waterLeft = 0;
assert.doesNotMatch(homes.homesPanel(), /สวนอยากได้น้ำ/);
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
assert.equal(bar.hidden, false); assert.equal(bar.gst, true); assert.match(who.textContent, /Oak/);   // a guest reads whose home it is, without the buttons
home.me.guest = 0;
home.me.house = 0;
tick();
assert.equal(bar.hidden, true);
home.me.house = 1;
home.wd.houses[0] = [''];
tick();
assert.equal(bar.hidden, true);
console.log('ok   guest controls, own and empty homes, meal status and reset');

const book = { tr, svJ: JSON.stringify };
vm.runInNewContext(part('coupleview', 'const CP_STORY', 'const cpRing'), book);
const page = (results, waiting = false) => book.familyBookHtml({ since: 5, book: { chapter: results.length, results, waiting } });
assert.equal(book.familyBookHtml({}), '');
for (const n of [0, 1, 2]) {
  assert.match(page(Array(n).fill(1)), /familyPage/);
  assert.doesNotMatch(page(Array(n).fill(1), true), /familyPage/);
  assert.doesNotMatch(page([n, n, n]), /familyPage|[ก-๙]/);
}
const stall = (() => { const src = part('stallview', 'const ST_MAX', 'const stSell'), fn = part('stallview', 'function stTotal', 'FKPOP.stBuy'), net = part('stallview', 'const stNet', 'function stallsNew'), book = part('stallview', 'function stSales', 'const stHot');
  return ctx => vm.runInNewContext(src + net + fn + book + ';({ stNet, stTotal, stSales })', ctx); })();
{
  const { stNet } = stall({ me: {} });   // how many, price each, how many I own, the highest price allowed
  assert.equal(stNet(3, 50, 3, 50), 144);
  for (const price of [0, 51, 1.5, NaN]) assert.equal(stNet(3, price, 3, 50), 0);
  for (const n of [0, 4, 1.5, NaN]) assert.equal(stNet(n, 1, 3, 50), 0);
}
console.log('ok   family book choices, English outcomes and stall fee preview');

const dailyMeal = (meals, results) => book.familyDayHtml({ since: 5, book: { chapter: results.length, results, meals } });
assert.match(dailyMeal([true, false], []), /1\/2/);
assert.match(dailyMeal([true, true], []), /One meal at your place/);
for (const n of [0, 1, 2]) assert.doesNotMatch(dailyMeal([true, true], [n]), /[ก-๙]|undefined/);
const sales = { tr, money: id, esc: id, me: { money: 0, bank: 0 }, G: { items: { water: { name: 'Water' } } } }, { stSales, stTotal } = stall(sales);
assert.equal(stSales(null), '');
assert.equal(stSales({ units: 0, gross: 0, net: 0, recent: [] }), '');
const totals = stSales({ units: 3, gross: 150, net: 145, recent: [{ item: 'water', qty: 2, gross: 100, net: 97 }] });
assert.match(totals, /\+145/);
assert.match(totals, / 5<\/em>/);
assert.match(totals, /Water ×2.*\+97/);
console.log('ok   household meal notes and private sales totals');

const listing = { item: 'water', price: 37, id: 7, qty: 75 };
for (let qty = 1; qty <= 50; qty++) {
  for (const delta of [-1, 0, 1]) {
    sales.me.money = 10;
    sales.me.bank = qty * 37 - 10 + delta;
    const t = stTotal('41', listing, qty);
    assert.equal(t.lack, delta < 0 ? 1 : 0);
    assert.equal(t.sum, qty * 37);
    assert.equal(t.max, 50);
    assert.equal(JSON.stringify(t.m), JSON.stringify({ t: 'stall', op: 'buy', owner: '41', id: 7, qty, price: 37, item: 'water' }));
  }
}
for (const qty of [0, 51, 1.5, NaN, undefined]) assert.equal(stTotal('41', listing, qty).m.qty, 1);
assert.equal(stTotal('41', { ...listing, qty: 1 }, 5).max, 1);
console.log('ok   150 stall purchase totals, mixed funds and stock cap');
