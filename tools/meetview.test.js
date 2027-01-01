'use strict';
// 📅🃏 node tools/meetview.test.js: appointments (public/meetview.js) and แผนซ้อนแผน (public/plotview.js): who waits where, the cards on "วันนี้", the window, what comes after a scene
const fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert'), rd = f => fs.readFileSync(path.join(__dirname, '../public/', f), 'utf8').replace("'use strict';", '');
const sent = [], pops = [], toasts = [], DAY = 864e5; let t = 50 * DAY - 7 * 36e5 + 1000, at = { x: 28, y: 66 }, area = 'town';
const X = vm.createContext({ FN: {}, FK_V: 1, G: { items: { sausage: { name: 'ไส้กรอก' } } }, me: {}, clockOff: 0, Date: { now: () => t }, performance: { now: () => 9 }, setInterval() { }, P: { get: () => at }, myId: 1, areaOf: () => ({ id: area }), blockedAt: (x, y) => x < 26, TS: 32, actCd: 0,
  esc: s => String(s).replace(/</g, '&lt;'), B: (l, m) => `[${l}|${JSON.stringify(m)}]`, fkName: t => t, fkCoin: n => n + 'LC', fkGem: n => n + 'gem', fkRow: (i, a, b) => a + b, toast: x => toasts.push(x), send: m => sent.push(m), popup: (h, b) => pops.push([h, b]), FX: { play() { } }, newDay: () => X.nd, obOn: () => false,
  panel: null, refreshPanel() { X.fresh = 1; }, closePanel() { }, openPanel: o => { X.opened = o.kind; }, setGuide: g => { X.guide = g; }, msClose() { X.closed = 1; }, ssGo: m => sent.push(m), walkTo() { }, autoNav: false });
vm.runInContext(rd('meetview.js') + rd('plotview.js') + ';this.T={mtNew,plNew,mtCard,mtRow,plCard,plRow,plotPanel,plNext,wtEnts,wtNear,wtGo,WT}', X); const T = X.T;
const dam = { f: 'dam', n: 'พี่ดำ', g: 'm', lk: {}, of: '', w: 'ตกปลา', do: 'ตกปลา 1 ตัว', ask: 'มาไหม', pl: 'ท่า', at: { x: 26, y: 67, area: 'town', label: 'จุดนัด' } }, joe = { ...dam, f: 'joe', n: 'พี่โจ้' }, base = { k: 1, of: 3, gems: 5, cur: null, nx: null, no: 0 };
// asked → the answer goes to the server; nothing stands anywhere yet
T.mtNew({ ...base, nx: dam, pop: 1 }); A.match(pops[0][0], /มาไหม/); pops[0][1][0][2](); A.deepStrictEqual({ ...sent.pop() }, { t: 'meet', op: 'yes', f: 'dam' }); A.match(T.mtRow(), /นัดเลย/); X.nd = 1; A.strictEqual(T.mtRow(), '', 'quiet on the first day'); X.nd = 0;
const E = () => { const L = []; T.wtEnts(L, () => true); return L; };
T.mtNew({ ...base, cur: { ...dam, st: 0, on: 51 * DAY - 7 * 36e5 } }); A.strictEqual(T.mtCard(), null, 'not today'); A.strictEqual(E().length, 0); A.strictEqual(T.mtRow(), '');
// the next day: they stand on free ground, the card leads there, the button talks; once met it is free for the fishing
t += DAY; T.mtNew({ ...base, cur: { ...dam, st: 0, on: 51 * DAY - 7 * 36e5 } }); A.match(T.mtCard().t, /พี่ดำ/); A.strictEqual(E().length, 1); A(T.WT.act[0].x >= 26); X.FN.mtGo(); A(Math.abs(X.guide.x - T.WT.act[0].x) === 1, 'beside them'); A.strictEqual(T.wtNear(at, 9).b.type, 'wait'); T.wtGo('meet'); A.strictEqual(sent.pop().op, 'at');
area = 'temple'; A.strictEqual(E().length, 0); A.strictEqual(T.wtNear(at, 9), null); area = 'town'; T.mtNew({ ...base, cur: { ...dam, st: 1, on: 0 } }); A.strictEqual(T.wtNear(at, 9), null); T.plNext({ mt: 1 }); A.match(toasts.pop(), /1 ตัว/);
T.mtNew({ ...base, k: 3, nx: joe, done: { f: 'dam', n: 'พี่ดำ', x: 'ขอบใจ', it: 'sausage', lc: 300, p: 3, gems: 5 } }); A.match(pops.at(-1)[0], /ขอบใจ[\s\S]*300LC5gem[\s\S]*พี่โจ้/); A.strictEqual(E().length, 1, 'stays until you walk away'); T.wtEnts([], () => false); A.strictEqual(E().length, 0);
// แผนซ้อนแผน
const pl = { d: 0, st: 0, all: 7, ts: ['เหรียญ', '', '', '', '', '', ''], lock: 0, open: 0, z: '', go: '', at: null, n: 0, end: '', e: [], ends: 3, en: {}, pay: { money: 500, gems: 2 } };
T.plNew(pl); A.match(T.plCard().b, /เปิดซอง/); X.nd = 1; A.strictEqual(T.plCard(), null); X.nd = 0; A.strictEqual((T.plotPanel().match(/ยังไม่เปิด/g) || []).length, 6);
T.plNew({ ...pl, st: 1, go: 'ไปธนาคาร', at: { x: 60, y: 12, area: 'town', label: 'x' } }); A.match(T.plCard().b, /พาไปเลย/); A.strictEqual(E().length, 1); T.plNext({ pl: 1, walk: 1 }); A.match(pops.at(-1)[0], /ไปธนาคาร/); pops.at(-1)[1][0][2](); A.strictEqual(X.guide.area, 'town'); T.plNext({ pl: 1, adv: 1 }); A.strictEqual(sent.pop().op, 'next');
T.plNew({ ...pl, d: 1, lock: 1, open: t + 9, z: 'ลายมือใคร' }); A.strictEqual(T.plCard().done, 1); A.match(T.plCard().p, /ลายมือใคร/); A(!/plGo/.test(T.plotPanel())); t += 10; A(!T.plCard().done, 'midnight passed: open without coming in again');
T.plNew({ ...pl, d: 7, n: 1, e: ['k_swap'], en: { k_swap: 'คนที่เดินนำ' }, ts: Array(7).fill('ก') }); A.strictEqual(T.plCard(), null); A.match(T.plRow(), /1\/3/); A.match(T.plotPanel(), /คนที่เดินนำ[\s\S]*plAgain/); A.strictEqual((T.plotPanel().match(/plRe/g) || []).length, 7);
console.log('ok   appointments and แผนซ้อนแผน: who waits, the cards, the window, after a scene');
