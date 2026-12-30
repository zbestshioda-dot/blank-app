'use strict';
// 💞 node tools/folks.test.js: the townsfolk + story windows (public/folks.js, public/route99.js) drawn for every kind of player: no crash, every picture is there, every button has something behind it
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), R = p => path.join(__dirname, '..', p);
const D = require('../server/data'), MS = require('../server/mainstory'), S3 = require('../server/season3'), FS = require('../server/folkstory'), src = require('./client_src.js').src(), pub = f => fs.readFileSync(R('public/' + f), 'utf8');
const folk = [...D.FOLK.town, ...D.FOLK.housing, ...require('../server/deskfolk')], dlg = src, obj = n => vm.runInNewContext('(' + dlg.match(new RegExp(`const ${n} = (\\{[\\s\\S]*?\\});`))[1] + ')'), PICS = obj('PICS');
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), un = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const picOf = n => PICS[String(n).trim()] || PICS[String(n).replace(/\s*\(.*$/, '').trim()], svJ = o => esc(JSON.stringify(o));
const me = { inv: {}, stats: {}, id: 1 }, G = { items: D.ITEMS, folkLv: D.FOLK_LV, folkPay: D.FOLK_REWARD, months: Array.from({ length: 12 }, (_, i) => 'm' + (i + 1)), s2: MS.S2, s3: { open: 1, ch: S3.CH, letter: S3.LETTER || {}, ld: 7, ends: Object.fromEntries(Object.entries(S3.ENDS).map(([k, e]) => [k, [e.t, e.h, e.bg]])) }, map: { buildings: [] }, stations: D.STATIONS };
const ctx = vm.createContext({ G, me, esc, svJ, picOf, window: {}, console, myId: 1, P: new Map([[1, { x: 10, y: 10 }]]), areaOf: () => ({ id: 'town' }), tr: s => s, money: n => n + ' LC', FN: {}, STN: id => D.STATIONS.find(s => s.id === id), STARS: new Set(['bread']), LOVEV: { id: 'may' }, TACHIE: new Set(Object.values(PICS)),
  B: (l, m, c, dis) => `<button class="${c || ''}"${dis ? ' disabled' : ''} data-m="${svJ(m)}">${l}</button>`, folkFace: () => '<i>🙂</i>', itemIco: () => '<i></i>', tcSrc: k => `assets/tachie/${k}_n.webp`, tcFit: () => '', warmFilter() { }, starFirst: () => 0, itemWhere: () => 'ตลาด', storyHint: s => s.step?.label || s.state, msHint: s => s?.label || s?.k || '', stTxt: l => typeof l === 'string' ? l : l.x || '', waitTxt: () => 'อีก 5 นาที',
  document: { addEventListener() { } }, $: () => null, FOLKS: null, FKPOP: {}, wd: {}, clockOff: 0, pplFace: () => '<i></i>', qcdTxt: () => '1 วัน', STORIES: [], STORYLOG: null, MSV: null, dlgQ: null, setInterval() { }, panel: { kind: 'folks' } }); ctx.folkById = id => ctx.FOLKS?.find(f => f.id === id); ctx.msNm = id => ctx.folkById(id)?.name || '';
vm.runInContext(pub('family.js').replace(/^'use strict';/, '') + '\n' + pub('folks.js').replace(/^'use strict';/, '') + '\n' + pub('route99.js').replace(/^'use strict';/, '') + '\n;this.X={folksPanel,folkPage,storiesPanel,folkGiftPanel,storyLogPanel,msPanel,fkToday,fkNext,FK_CHIPS,FK_SEC,fkSec,picOf}', ctx);
const X = ctx.X, seen = new Set(), fns = new Set();
// every page goes through here: the pictures it shows must exist, the messages on its buttons must be readable, nothing says "undefined"
function look(html, what) {
  assert(!/undefined|NaN|\[object/.test(html), `${what}: ${(html.match(/.{0,70}(undefined|NaN|\[object).{0,40}/) || [''])[0]}`);
  for (const m of html.matchAll(/(?:src="|url\(\/?)(assets\/[^"')?]+)/g)) if (!seen.has(m[1])) { assert(fs.existsSync(R('public/' + m[1])), `${what}: no picture ${m[1]} (python3 tools/cut_folks.py)`); seen.add(m[1]); }
  for (const m of html.matchAll(/data-m="([^"]*)"/g)) { const o = JSON.parse(un(m[1])); assert(o.fn || o.t, what); if (o.fn) fns.add(o.fn); }
  assert.strictEqual((html.match(/<(div|section|details)\b/g) || []).length, (html.match(/<\/(div|section|details)>/g) || []).length, what + ': a box is not closed'); return html;
}
// a townsperson the way the server sends them, with p points
const lvOf = p => D.FOLK_LV.filter(n => p >= n).length - 1;
const person = (f, i, p, o = {}) => ({ id: f.id, name: f.name, about: f.about, npc: i % 2 ? i + 100 : null, x: i % 3 ? 20 + i : null, y: 12, area: 'town', p, lv: lvOf(p), next: D.FOLK_LV[lvOf(p) + 1] ?? null, talked: i % 4 === 0, gave: i % 5 === 0, today: false, bday: [1 + i % 12, 5], doing: 'เดินเล่นในเมือง', likes: p >= 10 ? f.likes : [], love: p >= 25 ? f.love : null,
  rel: [{ w: folk[(i + 1) % folk.length].id, n: 'เพื่อน', d: 'รู้จักกันมานาน', ic: '🙂' }, { w: null, n: '???', d: '', ic: '🔒' }], req: { item: (f.asks || f.likes)[0], n: 2, done: i % 7 === 0, pay: 200 }, plan: i % 2 ? { time: '20:00', activity: 'พักผ่อน' } : null, ...o });
assert(look(X.folksPanel({ kind: 'folks' }), 'loading').includes('กำลังโหลด')); look(X.msPanel({ kind: 'ms' }), 'loading');
// married to a townsperson, with children (public/family.js): their page in every state
{ const kid = (n, g, s) => ({ n, g, lk: { hair: 'black', skin: 'fair' }, of: 'kidstripe', s, days: s * 3, left: s < 2 ? 2 : 0, c: [1, 0, 0] }), base = { id: 'may', vow: 0, since: 1, need: null, help: 0, hug: 0, wish: 0, bk: 0, kids: [] };
  ctx.FOLKS = folk.map((f, i) => person(f, i, 80));
  for (const [what, fam] of [['sweethearts', { ...base, id: '', since: 0, need: [['dates', 1, 3], ['pts', 75, 75], ['ring', 0, 1], ['home', 1, 1]] }], ['said yes', { ...base, vow: 1, since: 0 }], ['married', base], ['wished', { ...base, wish: 9e7 }], ['a basket', { ...base, wish: 1, bk: 'f' }], ['children', { ...base, kids: [kid('ก', 'f', 0), kid('ข', 'm', 2)] }]]) { me.fam = fam; assert(look(X.folksPanel({ kind: 'folks', fo: 'may' }), what).includes(fam.id ? fam.kids.length ? 'ลูกของเรา' : fam.vow ? 'คู่หมั้น' : 'คู่ชีวิต' : 'ขอแต่งงาน'), what); }
  delete me.fam; }
const list = Object.entries(require('../server/stories')).filter(([, S]) => S.ch);
for (const [who, pt, inv] of [['a new player', () => 0, {}], ['a friend of some', i => [0, 4, 12, 26, 55, 80, 100][i % 7], { bread: 3, durian: 1, corn: 2 }], ['everyone\'s friend', () => 100, { bread: 30, water: 9 }]]) {
  me.inv = inv; ctx.FOLKS = folk.map((f, i) => person(f, i, pt(i)));
  for (const ff of ['', 'talk', 'gift', 'new', 'nonsense']) look(X.folksPanel({ kind: 'folks', ff, fq: 'พี่' }), `${who}: album ${ff}`);
  assert.strictEqual((X.folksPanel({ kind: 'folks' }).match(/class="fkC /g) || []).length, folk.length, 'everyone is in the album');
  // every story in every state it can be in
  for (const ch of [0, 1, 5, 9, 10]) for (const st of [0, 1, 2]) {
    ctx.STORIES = list.filter(([, S]) => !S.ch[ch] || S.ch[ch].steps[st]).map(([o, S], i) => FS.view(o, S, { ch, st, day: i % 5 ? 0 : 7 }, pt(i), 7, () => 1));
    for (const sf of ['', ...X.FK_SEC.map(x => x[0])]) look(X.folksPanel({ kind: 'folks', tab: 'story', sf }), `${who}: shelf ${ch}/${st} ${sf}`);
    if (st < 2) for (const f of ctx.FOLKS) { look(X.folksPanel({ kind: 'folks', fo: f.id }), `${who}: ${f.id}`); look(X.folksPanel({ kind: 'folks', fo: f.id, tab: 'story', from: 'ms' }), `${who}: ${f.id} story`); }
  }
  for (const f of ctx.FOLKS.slice(0, 6)) look(X.folkGiftPanel({ fid: f.id, npc: 3 }), 'gift'); look(X.folkGiftPanel({ fid: 'nobody' }), 'gift, nobody');
}
// who is worth a visit: a birthday first, then a level that is one talk away, then a wish that is already in the bag; three at most
me.inv = { durian: 1 }; const [a, b, c, d] = folk; ctx.STORIES = []; const free = { talked: false, gave: false, req: null, npc: 5, love: null, likes: [] };
ctx.FOLKS = [person(a, 1, 30, { ...free, talked: true, req: { item: 'durian', n: 1, done: 0, pay: 9 } }), person(b, 2, 9, free), person(c, 3, 40, { ...free, today: true }), person(d, 4, 0, free), person(folk[4], 5, 100, { ...free, talked: true, gave: true })];
assert.strictEqual(X.fkToday().map(x => x.f.id).join(), [c, b, a].map(f => f.id).join()); ctx.FOLKS = ctx.FOLKS.slice(4); assert.strictEqual(X.fkToday().length, 0); look(X.folksPanel({ kind: 'folks' }), 'nobody to visit');
assert.strictEqual(X.fkNext(person(a, 1, 100)).top, 1); assert.strictEqual(JSON.stringify(X.fkNext(person(a, 1, 25))), JSON.stringify({ left: 25, pct: 0, nm: 'เหมือนครอบครัว', pay: D.FOLK_REWARD[4] }));
// points are called points: "+3 ❤️" next to ten hearts of 10 points each read as three whole hearts (bug 23 Dec), and the number stands by the hearts
me.inv = { bread: 1, rice: 1 }; { const j = folk.find(f => f.id === 'james'); ctx.FOLKS = [person(j, 1, 15, { talked: false, gave: false, likes: ['bread'], love: '' })]; const pg = look(X.folksPanel({ kind: 'folks', fo: 'james' }), 'james'), gf = look(X.folkGiftPanel({ fid: 'james', npc: -42 }), 'a present for james');
  for (const h of [pg, gf]) { assert(h.includes('15/100')); assert(h.includes('+3 แต้ม') && h.includes('+1 แต้ม')); assert(!/\+\d[^<]{0,3}❤/.test(h), 'points must not look like hearts'); } assert(gf.includes('10 แต้ม ได้หัวใจ 1 ดวง')); }
// the main story: every chapter and step of the three seasons, fresh, half way and over
ctx.FOLKS = folk.map((f, i) => person(f, i, 30)); const ends = (got = {}) => MS.END_ORDER.map(k => ({ k, icon: '', tag: MS.ENDS[k].tag, name: got[k] ? MS.ENDS[k].name : null, hint: MS.ENDS[k].hint, run: got[k] || 0 }));
const V = (ch, si, step, o = {}) => ({ run: 1, ch, si, step, bg: MS.bgOf(ch, Math.max(0, si - 1)), total: MS.CH.length, chs: MS.CH.map((c, i) => i <= ch ? c.t : ''), clues: 2, b: [['somjai', 3], ['may', 0]], log: [[0, 'จำไม่ได้']], end: null, pay: 1500, endings: ends(), sn: MS.CH[ch].steps.length, ...o });
MS.CH.forEach((c, i) => c.steps.forEach((s, k) => { ctx.MSV = V(i, k, s); look(X.msPanel({ kind: 'ms' }), `season 1 ch ${i + 1} step ${k}`); }));
for (const k of MS.END_ORDER) { ctx.MSV = V(7, 0, null, { end: k, endings: ends({ [k]: 1 }) }); for (const ep of [null, { st: 1 }, { done: 'architect' }, { done: 'guardian' }]) { me.ep = ep; me.s2 = {}; look(X.msPanel({ kind: 'ms', ss: 1 }), 'ending ' + k); } }
MS.S2.forEach((c, i) => { for (let st = 0; st <= c.steps.length; st++) for (const shards of [0, 99]) { me.s2 = { ch: i, st, shards }; look(X.msPanel({ kind: 'ms', ss: 2 }), `season 2 ch ${i} step ${st}`); } });
me.s2 = { done: Object.keys(MS.S2_ENDS || {})[0] || 1, ch: 99 }; for (const e of [...(MS.S2[MS.S2.length - 1].choices || []).map(o => o.id), 1]) { me.s2.done = e; look(X.msPanel({ kind: 'ms', ss: 2 }), 'season 2 over'); }
S3.CH.forEach((c, i) => { for (let st = 0; st < c.steps.length; st++) for (const f of [{}, null]) { me.s3 = { ch: i, st, f: f || {}, cday: 0, dead: {}, lt: {} }; look(X.msPanel({ kind: 'ms', ss: 3 }), `season 3 ch ${i} step ${st}`); } }); me.s3 = { ch: 99, st: 0, f: {}, cday: 0, dead: { x: 1 }, lt: {}, end: { home: 5 }, rd: 5 }; look(X.msPanel({ kind: 'ms', ss: 3 }), 'season 3 over');
// reading back: who speaks gets a face, in the language of the save
ctx.STORYLOG = { o: 'choei', name: 'ชายผู้ไม่พูด', chs: [{ t: 'บทแรก', done: 1, lines: ['💬 ตาเฉย', '(ยิ้ม)', '📍 ที่ท่าน้ำ', '❓ ไปไหน', 'สวัสดี'] }] }; assert(/fkSay"><span class="fkF"><img/.test(look(X.storyLogPanel({ o: 'choei' }), 'read back'))); look(X.storyLogPanel({ o: 'may' }), 'read back, loading');
// everything a button asks for exists; nothing still calls the old windows
for (const f of fns) assert(new RegExp(`(^|[\\s,{])(async )?${f}\\s*(\\(|:)`, 'm').test(src), `FN.${f} does not exist`);
for (const f of ['storyTabs', 'storiesBox', 'heartBar', 's3Box']) assert(!new RegExp(`\\b${f}\\(`).test(src), `${f}() was taken away but is still called`);
// each townsperson with a portrait has both faces, each chapter a clear and a fogged window
for (const f of folk) if (picOf(f.name)) for (const m of 'nh') assert(fs.existsSync(R(`public/assets/folk/${picOf(f.name)}_${m}.webp`)), `${f.name}: python3 tools/cut_folks.py ${picOf(f.name)}`);
// one class name, one meaning: .fkCh = the chat window (and the room of two in LifeWork), whose sheet does not scroll (24 Dec: the story box had it too, and nobody could scroll a person's page)
for (const f of fs.readdirSync(path.join(__dirname, '../public')).filter(f => f.endsWith('.js') && !['chatroom.js', 'panels.js', 'lifework.js'].includes(f))) assert(!/\bfkCh\b/.test(fs.readFileSync(path.join(__dirname, '../public', f), 'utf8')), f + ' uses the chat window\'s class fkCh');
console.log(`ok   townsfolk + story windows: ${folk.length} people, ${list.length} stories, 3 seasons · ${seen.size} pictures there, ${fns.size} actions exist`);
