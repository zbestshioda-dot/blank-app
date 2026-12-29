'use strict';
// 🌅 node tools/backview.test.js: coming back (public/backview.js): when things wait, what came in while away, the bonus leads to the page of today
const fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert'), pub = f => path.join(__dirname, '../public/', f);
const sent = [], pops = [], opened = []; let push = 'off';
const X = vm.createContext({ FN: {}, GSV: null, cpNext: () => [], gstNames: () => 'พี่โจ้', cpDay: () => '31 ม.ค.', G: { vapid: 'k' }, me: { quests: {} }, panel: null, clockOff: 0, Date, Math, String, navigator: { userAgent: 'Android' }, tr: x => x, esc: String, money: n => n + ' LC', fkCoin: n => n + 'c', fkGem: n => n + 'g', B: (l, m) => `[${l}|${m.fn}]`, pushState: () => push, pushOn: async () => { push = 'on'; },
  send: m => sent.push(m), popup: h => pops.push(h), eerWelcome: () => 'ยินดีต้อนรับ', refreshPanel() { X.drawn = (X.drawn || 0) + 1; }, openPanel: p => { X.panel = p; opened.push(p); }, ngOn: () => X.ng, obOn: () => false, setTimeout: f => f() });
vm.runInContext(fs.readFileSync(pub('backview.js'), 'utf8') + ';this.T={bkWhen,bkNext,bkTop,bkRecap,bkOn,bkOpen,bkWalk,BK_T,set:o=>{if("s" in o)BKS=o.s;if("d" in o)BKD=o.d;if("r" in o)BKR=o.r}}', X); const T = X.T;
const th = (d, h, m = 0) => Date.UTC(2027, 0, d, h - 7, m), now = th(4, 21);
A.deepStrictEqual([th(4, 22, 5), th(5, 0), th(5, 5), th(6, 0), th(9, 19)].map(t => T.bkWhen(t, now)), ['วันนี้ 22:05', 'พรุ่งนี้', 'พรุ่งนี้ 5:00', 'วันพุธ', 'วันเสาร์ 19:00']);
A.strictEqual(T.bkWhen(th(31, 19), now), '31 ม.ค. 19:00', 'more than a week ahead = the date');
for (const [p] of Object.values(T.BK_T)) A(fs.existsSync(pub(`assets/${p}.webp`)), p);
for (const k of [...fs.readFileSync(path.join(__dirname, '../server/back.js'), 'utf8').matchAll(/k: '(\w+)'/g)].map(m => m[1]).concat('story', 'letter', 'ride', 'gift', 'pay')) A(T.BK_T[k], 'no words for ' + k);
const soon = Date.now() + 36e5; A.strictEqual(T.bkNext(), ''); T.set({ s: [{ k: 'egg', at: soon, n: 'ปุย' }, { k: 'pay', at: soon, n: 80, g: 2 }, { k: 'vote', at: 1 }] }); let h = T.bkNext();
A(/ไข่ของปุยฟัก/.test(h) && /80c/.test(h) && !/โหวต/.test(h) && /bkBell/.test(h), 'what has begun is gone, the button asks the phone'); push = 'on'; A(!/bkBell/.test(T.bkNext()) && /จะเตือน/.test(T.bkNext())); push = 'denied'; A(!/bkBell|จะเตือน/.test(T.bkNext()));
A(T.bkOn()); X.ng = true; A(!T.bkOn(), 'newcomers keep their signs'); X.ng = false;
T.set({ d: 0 }); T.bkRecap({ offMin: 1500, earned: 900, unread: 2, ripe: 5 }); A(pops.length === 1 && /900 LC/.test(pops[0]) && /1 วัน/.test(pops[0]) && !/ผัก|สุก/.test(pops[0]), 'the garden is never announced');
T.set({ d: 1 }); T.bkRecap({ offMin: 90, earned: 900, unread: 0 }); A.strictEqual(pops.length, 1, 'the page of today tells it'); T.bkOpen(); A(opened[0].auto && /900 LC/.test(T.bkTop())); T.bkWalk(); A.strictEqual(pops.length, 2, 'walked past the page: the notice comes');
T.set({ r: { offMin: 5, earned: 0 } }); A.strictEqual(T.bkTop(), '');
console.log('ok   coming back: times, what waits, one place for the news');
