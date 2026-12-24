'use strict';
// Run the phone event handlers against disposable elements without starting a browser.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:fs').readFileSync(require.resolve('../public/phone.js'), 'utf8');
const events = {}, motion = { matches: false };
const app = textContent => ({ textContent, style: {}, classList: { add(c) { this.v = c; } }, cloneNode() { return app(textContent); }, click() { this.hit = 1; }, remove() { found.splice(found.indexOf(this), 1); } });
const apps = ['แผนที่', 'Quest'].map(app), dock = [app('แชท')], found = [];   // found = the bottom bar's apps the search shows again
const page = { scrollHeight: 200, clientHeight: 100, scrollTop: 50 };
let search, empty, scroll;
const pages = {
  children: apps, clientWidth: 240, scrollLeft: 0, matches: () => false,
  closest: () => true, scrollTo: opts => { scroll = opts; },
  classList: { contains: () => search, toggle: (_, on) => { search = on; } },
  parentNode: { classList: { toggle() {} }, querySelectorAll: sel => sel === '.phDock .phApp' ? dock : [] }, prepend: b => found.unshift(b),
  querySelectorAll: sel => sel === '.phCp' ? [...found] : apps, querySelector: () => empty, appendChild: node => { empty = node; }
};
const document = {
  addEventListener: (type, fn) => { events[type] = fn; }, querySelector: () => pages,
  createElement: () => ({ remove() { empty = null; } })
};
vm.runInNewContext(src.slice(src.indexOf('let phPg ='), src.indexOf('// 📱 the ☰ list')), {
  document, matchMedia: () => motion, performance: { now: () => 1000 },
  tr: key => key === 'ไม่พบแอปชื่อ' ? 'No app named' : key
});
function wheel(deltaX, deltaY) {
  scroll = null;
  pages._wT = 0;
  events.wheel({ target: { closest: selector => selector === '.phPages' ? pages : page },
    deltaX, deltaY, preventDefault() {} });
  return scroll;
}
const find = value => events.input({ target: { value, classList: { contains: () => true } } });
assert.equal(wheel(0, 1), null);
page.scrollTop = 100;
assert.equal(wheel(0, 1).left, 240);
find(' QUEst ');
assert.deepEqual(apps.map(app => app.style.display), ['none', '']);
assert.equal(wheel(0, 1), null);
find('missing');
assert.equal(empty.textContent, 'No app named "missing"');
find('แผน');
assert.equal(empty, null);
assert.deepEqual(apps.map(app => app.style.display), ['', 'none']);
find('');
assert.deepEqual(apps.map(app => app.style.display), ['', '']);
assert.equal(wheel(1, 0).behavior, 'smooth');
motion.matches = true;
assert.equal(wheel(1, 0).behavior, 'instant');
motion.matches = false;
find('แช');   // an app of the bottom bar: found too, a tap opens the real one
assert.equal(found.length, 1); assert.equal(empty, null); found[0].onclick(); assert.equal(dock[0].hit, 1);
find('');
assert.equal(found.length, 0);
apps[0].dataset = { n: 'กิจกรรม' };
apps[0].textContent = 'ปฏิทินเมือง';
for (const query of ['กิจกรรม', 'ปฏิทิน']) {
  find(query);
  assert.deepEqual(apps.map(app => app.style.display), ['', 'none']);
}
find('');
const dots = Array.from({ length: 5 }, () => ({ closest: () => ({ querySelector: () => pages }) }));
for (const dot of dots) dot.parentNode = { children: dots };
for (const i of [4, 0, 2]) {
  events.click({ target: { closest: () => dots[i] } });
  assert.equal(scroll.left, i * pages.clientWidth);
  assert.equal(scroll.behavior, 'instant');
}
console.log('ok   phone search, scroll boundaries and reduced motion');

// 📱 the home screen: every app has its card, the cards fit the screen, an order the player made is never lost
{
  const store = {}, win = { addEventListener() {} }, box = { window: win, document: { addEventListener() {}, querySelector() {} }, matchMedia: () => motion, FN: {}, me: { name: 'A' }, Math, JSON,
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } };
  vm.runInNewContext(src + ';window.T = { phoneGrid, phonePack, phoneGroups, PH_GROUPS, PH_DOCK, PH_APPS, PH_MORE, PH_OUT }', box);
  const { T } = win, all = [...T.PH_APPS, ...T.PH_MORE].map(a => a[0]).filter(n => !T.PH_OUT.has(n)), carded = T.PH_GROUPS.flatMap(g => g[2]);
  for (const n of all) assert.equal(carded.filter(c => c === n).length, 1, n + ' is on one card');
  for (const n of carded) assert(all.includes(n) || n === 'ไรเดอร์', n + ' is a real app');
  for (const n of T.PH_DOCK) assert(all.includes(n), n + ' in the bottom bar');
  for (const [w, h, most] of [[320, 568, 3], [360, 640, 2], [375, 667, 2], [360, 740, 2], [390, 844, 2], [412, 915, 2], [430, 932, 2], [768, 1024, 2], [1280, 720, 2], [1920, 1080, 2], [667, 375, 2], [740, 360, 2], [844, 390, 2], [932, 430, 2]]) {
    Object.assign(box, { innerWidth: w, innerHeight: h });
    const g = T.phoneGrid(), secs = T.PH_GROUPS.map(([k, , names]) => [k, names.filter(n => !T.PH_DOCK.includes(n) && !['God', 'ดูโฆษณา', 'กาชา'].includes(n)).length]), pages = T.phonePack(secs, g);
    assert(pages.length <= most, `${w}x${h}: ${pages.length} pages`); assert(g.row >= 50 && g.ic >= 37, 'apps stay big enough to tap');
    for (const ix of pages) { const tall = ix.reduce((s, i) => { const r = Math.ceil(secs[i][1] / g.cols); return s + g.head + r * g.row + (r - 1) * 5 + 6; }, -6); assert(tall <= g.avail + 1, `${w}x${h}: a page is ${tall} of ${g.avail}`); }
  }
  const names = () => T.phoneGroups().flatMap(g => [...g[2]]), same = [...carded].sort().join();
  assert.equal([...names()].sort().join(), same);
  store.lt_ph2 = JSON.stringify({ 'เกม': ['แก๊ง', 'ตั้งค่า'], 'ผู้คน': ['เพื่อน'] });   // แก๊ง moved to another card; the rest was never saved (an app added later)
  assert.equal([...names()].sort().join(), same); assert.equal(T.phoneGroups().find(g => g[0] === 'เกม')[2][0], 'แก๊ง'); assert(!T.phoneGroups().find(g => g[0] === 'ผู้คน')[2].includes('แก๊ง'));
  delete store.lt_ph2; store.lt_ph1 = JSON.stringify(['ตั้งค่า', 'แก๊ง']);
  assert.equal(JSON.stringify(T.phoneGroups()), JSON.stringify([['*', 'แอปของฉัน', ['ตั้งค่า', 'แก๊ง']]]), 'an order from before the cards stays as it was');
  console.log('ok   phone home: cards, sizes and saved orders');
}

// Search collapses the horizontal grid. Clearing it should restore the selected page.
pages.parentNode.querySelectorAll = () => [];
pages.classList.contains = name => name === 'phPages' || (name === 'srch' && search);
pages.scrollLeft = 240;
events.scroll({ target: pages });
find('Quest');
pages.scrollLeft = 0;
events.scroll({ target: pages });
find('');
assert.equal(pages.scrollLeft, 240);

const toastSrc = require('node:fs').readFileSync(require.resolve('../public/toasts.js'), 'utf8');
const notices = [], timers = [], gains = [];
const context = {
  gainSay() {}, isGain: m => /ได้ \d+ LC/.test(m), gainText: m => gains.push(m), stgBlocked: () => !!(context.panel || context.phoneOrigin),   // 🎁 public/gainfeed.js
  phoneOrigin: true, tr: s => s, esc: s => s, nbQuiet: () => false,
  performance: { now: () => 10000 }, popMoved() {}, document: { createElement: () => ({
    style: {}, classList: { add() {} }, remove() {}
  }) },
  $: () => ({ children: [], prepend: d => notices.push(d) }),
  setTimeout: (f, ms) => timers.push({ f, ms })
};
vm.runInNewContext(toastSrc.slice(0, toastSrc.indexOf('const heads')), context);
context.toast('reward');
context.toast('reward');
assert.equal(notices.length, 0);
context.toastNow('fish');
context.toast('warning', '!', false);
assert.equal(notices.length, 2);
context.phoneOrigin = false;
context.drainPhoneNotices();
assert.match(notices[2].innerHTML, /reward/);
timers.find(t => t.ms === 2500).f();
assert.equal(notices.length, 3);
console.log('ok   phone page restoration and notice queue');

context.panel = { kind: 'bag' };
context.toast('🎁 Starter equipment');
context.drainPhoneNotices();
assert.equal(notices.length, 3);
context.toast('Purchase complete');
assert.match(notices[3].innerHTML, /Purchase complete/);
context.panel = null;
context.drainPhoneNotices();
assert.match(notices[4].innerHTML, /Starter equipment/);
console.log('ok   defer gifts while keeping purchase feedback visible');
timers.filter(t => t.ms === 2500).at(-1).f();
context.panel = {kind: 'quests'};
context.toast('New letter', '📬');
assert.equal(notices.length, 5);
context.panel = null;
context.drainPhoneNotices();
assert.match(notices[5].innerHTML, /New letter/);
console.log('ok   incoming mail does not cover quest controls');

timers.filter(t => t.ms === 2500).at(-1).f();
const noticeBox = context.$();
let catchShowing = false;
context.$ = sel => sel === '#notices' ? noticeBox : sel === '.catchPop' && catchShowing;
context.me = { cast: { state: 'fight' } };
context.toast('Background reward');
context.toast('Background reward');
context.toast('Danger', '!', false);
assert.equal(notices.length, 7);
assert.match(notices[6].innerHTML, /Danger/);
context.drainPhoneNotices();
assert.equal(notices.length, 7);
context.me.cast = null;
catchShowing = true;
context.drainPhoneNotices();
assert.equal(notices.length, 7);
catchShowing = false;
context.drainPhoneNotices();
assert.equal(notices.length, 8);
assert.match(notices[7].innerHTML, /Background reward/);
console.log('ok   fishing defers routine notices until the catch closes and keeps warnings visible');

context.$ = sel => sel === '#notices' ? noticeBox : null; context.me = null; context.panel = null;
const n0 = notices.length;
context.toast('ส่งงานเรียบร้อย ได้ 350 LC', '💰');
context.toast('ได้ ⚪ชิ้นส่วนอุปกรณ์หมอ (เทา)', '🔩');
assert.equal(notices.length, n0); assert.equal(gains.length, 1);
context.panel = { kind: 'bag' };
context.toast('ขายแล้ว ได้ 90 LC', '💰');
assert.equal(notices.length, n0 + 1); assert.equal(gains.length, 1);
console.log('ok   what you got goes to the lines on the left; in a window it stays next to what you tapped');
// 👈👉 a finger's sideways swipe starts on a page (.phPage) and must reach the row of pages (.phPages): "contain" both ways on the page swallows it (bug 24 Dec)
{ const css = require('fs').readFileSync(require('path').join(__dirname, '../public/style.css'), 'utf8').replace(/\/\*[^]*?\*\//g, ''), page = [...css.matchAll(/\.phPage\s*\{([^}]*)\}/g)].map(m => m[1]).join(';');
  assert(/overscroll-behavior-y:contain/.test(page) && !/overscroll-behavior(-x)?\s*:/.test(page), 'the phone pages must let a sideways swipe through'); console.log('ok   the phone pages can be swiped with a finger'); }
