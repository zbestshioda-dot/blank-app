'use strict';
// ☀️ node tools/today.test.js: the "วันนี้" tab (public/today.js): the right card for every kind of player, and only commands the page has
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), D = require('../server/data'), Q = require('../server/quests'), TR = require('../server/tour'), S3 = require('../server/season3');
const pub = f => path.join(__dirname, '../public/', f), day = Math.floor((Date.now() + 7 * 36e5) / 864e5), dk = Q.dayKey();
const G = { careers: D.CAREERS, tour: TR.book(), s2: [{ ch: 11, t: 'S2', bg: 's2_ch11', gate: { fish: 5 }, steps: [{}] }], s3: { ch: S3.CH } };
let near = false, auto = 1, folk = [], goal = null; const sent = [];
const SD = require('../server/data'); let zz = ''; Object.assign(G, { hours: SD.HOURS });
const ctx = vm.createContext({ G, me: null, panel: {}, FOLKS: null, MSV: null, COOPV: null, FN: {}, Date, Math, Object, Number, esc: String, tr: x => x, svJ: JSON.stringify, send: m => sent.push(m), B: (l, m, c) => `[${l}|${JSON.stringify(m)}|${c}]`,
  wkCard: () => '', cpCard: () => '', nghRow: () => '', dropRow: () => '', gwRow: () => '', gstTop: () => '', mtCard: () => null, mtRow: () => '', plCard: () => null, plRow: () => '', sftKind: c => c === 'police' ? 'police' : '', sftUrl: f => f, sftHere: () => near, workTarget: c => 'at_' + c, fkCoin: n => n + 'LC', fkGem: n => n + 'gem', fkToday: () => folk, fkPic: () => 'pic', fkNm: f => f.name, fkMeet: f => `[ไปหา${f.name}]`, fkMs: k => `ms/${k}`, msHint: () => 'hint', msGo() { },
  fkRow: (i, t, s, m) => `<row ${t} ${JSON.stringify(m)}>`, r9Auto: () => auto, achTodo: () => [], tbOwed: () => [], tbKeys: () => TR.KEYS, tbHas: k => ctx.me.tour.s[k] !== undefined, tbPic: k => k, tbNext: () => TR.KEYS.find(k => !ctx.tbHas(k)), qbTabs: t => `<tabs ${t}>`, ngOn: () => !!goal, ngCur: () => goal, ngHint: () => 'h', ngDo() { }, bkTop: () => '', nbQuiet: () => false, STN: id => SD.STATIONS.find(s => s.id === id), isOpen: k => k !== zz, hoursTxt: k => 'เปิด ' + k, bkNext: () => '<next>', closePanel() { }, $: () => ({ addEventListener() { } }) });
vm.runInContext(fs.readFileSync(pub('today.js'), 'utf8') + ';this.X={tdTry,tdNew,tdWork,tdFolk,tdStory,todayPanel}', ctx); const X = ctx.X;
const q = (type, p, n, done) => ({ type, p, n, done, reward: 100, text: Q.view({ career: 'none' }) && 'ทำงาน (ก/ข) 4 ครั้ง', career: 'police' });
const me = o => ctx.me = { career: 'police', money: 5000, stats: {}, tour: { s: {}, r: [] }, quests: { list: [q('job_police', 1, 4)], bonusAmount: 600, streak: 0 }, ...o };
// work
me({ career: 'none' }); assert(/เลือกงานแรก/.test(X.tdWork().t) && /"career"/.test(X.tdWork().b));
me(); let c = X.tdWork(); assert(/sftOpen/.test(c.b) && c.p === 'ทำงาน 4 ครั้ง' && /1\/4/.test(c.bar) && !c.done, c.p);
me({ career: 'brahmin', quests: { list: [] } }); assert(/at_brahmin/.test(X.tdWork().b) && !X.tdWork().bar);
me({ mis: { title: 'ตามหมา', i: 1, steps: [{ text: 'a' }, { text: 'b' }] } }); c = X.tdWork(); assert(c.t === 'ตามหมา' && c.p === 'b');
me({ quests: { list: [q('job_police', 4, 4, true)] } }); assert(X.tdWork().done);
// people
assert(!X.tdFolk().b, 'waits for the list'); ctx.FOLKS = [{ name: 'A', req: { done: 0 } }, { name: 'B', gone: 1 }]; folk = [{ f: ctx.FOLKS[0], sc: 4, p: 'why' }]; c = X.tdFolk(); assert(/ไปหาA/.test(c.b) && /openJournal/.test(c.b) && c.p === 'why' && !c.done);
folk = []; assert(X.tdFolk().done);
// story: season 1, then 2 (letter, played, waiting), then 3 (open, half way, tomorrow), then something new, then nothing
me(); assert(!X.tdStory().b); ctx.MSV = { step: { k: 'scene' }, ch: 2, total: 8, chs: ['a', 'b', 'c'] }; c = X.tdStory(); assert(c.t === 'c' && c.bg === 'ms/ch3' && /tdMs/.test(c.b));
auto = 2; me({ s2: { ch: 0, st: 0, dDay: '' } }); assert(/อ่านจดหมาย/.test(X.tdStory().b)); me({ s2: { ch: 0, st: 0, dDay: dk }, stats: { fish: 9 } }); assert(/ฉากใหม่/.test(X.tdStory().p));
me({ s2: { ch: 0, st: 0, dDay: dk } }); c = X.tdStory(); assert(/ลองของใหม่/.test(c.tag) && /tbGo/.test(c.b));
auto = 3; me({ s2: { done: 'x' }, s3: { ch: 2, st: 0, cday: day - 1 } }); assert.strictEqual(X.tdStory().t, S3.CH[2].t); me({ s3: { ch: 2, st: 0, cday: day } }); assert(/ลองของใหม่/.test(X.tdStory().tag), 'the next chapter opens tomorrow'); me({ s3: { ch: 2, st: 1, cday: day } }); assert(/ค้างไว้/.test(X.tdStory().p));
me({ s3: { ch: 2, st: 0, cday: day }, tour: { s: Object.fromEntries(TR.KEYS.filter(k => !['gift', 'job', 'story'].includes(k)).map(k => [k, 1])), r: [] } }); assert(X.tdStory().done, 'never what the other two cards are about');
me({ s3: { ch: S3.CH.length, st: 0, cday: day } }); assert(X.tdStory().t, 'after the last chapter');
// 🌟 one thing a day: a stamp of the book or one of MORE, ticked, never for a newcomer, never said twice on the page
{ G.tour = TR.book(); const at = (n, s = {}) => { me({ tour: { s, r: [], n } }); return X.tdTry(); };
  assert.strictEqual(at(null), ''); let h = at(['claw', 0], { ride: 1, arcade: 1 }); assert(/tbGo/.test(h) && /ตู้คีบตุ๊กตา/.test(h) && /อีก 2 อย่างครบแถว/.test(h)); assert.strictEqual(X.tdNew(), null, 'not twice');
  assert(/ครบแถวพอดี/.test(at(['claw', 0], { ride: 1, arcade: 1, sing: 1 }))); assert(/class="tdN ok"/.test(at(['claw', 1], { claw: 5 })));
  for (const k of Object.keys(TR.MORE)) assert(at([k, 0]).includes(TR.MORE[k].go) && at([k, 0]).includes(TR.MORE[k].t), k); assert.strictEqual(at(['zzz', 0]), '');
  assert(!/ตอนนี้ปิด/.test(at(['dress', 0]))); zz = 'fashion'; assert(/ตอนนี้ปิด เปิด fashion/.test(at(['dress', 0])), 'a shut shop says so'); zz = 'craft'; assert(/ตอนนี้ปิด/.test(at(['craft', 0]))); zz = '';
  goal = { t: 'x' }; assert.strictEqual(at(['claw', 0]), '', 'a newcomer has the signs'); goal = null; }
// every chapter's small picture is there
for (const b of [...S3.CH.map(x => x.bg), ...Array.from({ length: 8 }, (_, i) => 'ch' + (i + 1)), 'n_pier_dawn']) assert(fs.existsSync(pub(`assets/ms/s/${b}.webp`)), b);
// the page: asks for the townsfolk once, a newcomer's goal first, the town's goal
ctx.COOPV = { name: 'ตกปลา', me: 1, min: 5, unit: 'ตัว', gems: 3, got: 10, n: 600 }; goal = { t: 'ขายปลา' }; ctx.panel = {}; sent.length = 0; let h = X.todayPanel(); X.todayPanel(); assert.strictEqual(sent.filter(m => m.t === 'folks' && m.td).length, 1);
assert(h.indexOf('เป้าหมายตอนนี้') < h.indexOf('tdL') && (h.match(/class="tdC/g) || []).length === 3 && /10\/600/.test(h)); goal = null; assert(!/เป้าหมายตอนนี้/.test(X.todayPanel()));
const all = require('./client_src').src(); for (const f of new Set([...fs.readFileSync(pub('today.js'), 'utf8').matchAll(/fn: '(\w+)'/g)].map(m => m[1]))) assert(new RegExp(`\\b${f}\\s*(\\(|:)|FN\\.${f} =`).test(all), 'no command ' + f);
console.log('ok   today tab: work, person, story for every kind of player; asks once');
// the page loading its lists is nobody using them: God → 🧭 counts the page and its cards instead
{ const src = require('./server_src').src(), a = src.indexOf('const TD_K'), b = src.indexOf('const USE_N', a), T = { useLog: {} }, X2 = vm.createContext({ UG: require('../server/usage'), useLog: T.useLog, isAdmin: () => false, ST: {}, stKey: () => '', USE_SKIP: new Set(), dayNum: () => 5, lk: x => x.login });
  vm.runInContext(src.slice(a, b) + ';this.U=useMark', X2); const p = { login: 'x' }; for (const m of [{ t: 'td' }, { t: 'folks', td: 1 }, { t: 'ms', a: 'view', td: 1 }, { t: 'td', k: 'work' }, { t: 'td', k: '__proto__' }, { t: 'folks' }]) X2.U(p, m);
  assert.deepStrictEqual(Object.fromEntries(Object.entries(T.useLog[5]).filter(([k]) => k !== '__t').map(([k, e]) => [k, e[0]])), { td_open: 2, td_work: 1, folks: 1 }); console.log('ok   today tab: counted by itself, not as the systems it shows'); }
