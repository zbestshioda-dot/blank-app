'use strict';
// 🍱 the neighbours' square (a part, how it is joined: server/cmd.js `join`): the pinto that goes round, two true and one made up, looking after a neighbour's hens, the evening pot (20:30). Rules = pinto.js tales.js hens.js townpot.js, page = public/neighview.js, design = docs/design/neighbours.md
// Town: town.neigh = { pin, pot } (in __meta). Player: a.ng = { tl, tg (tales.js), pd: [day, pintos brought to me today], hc: [day, homes I looked after], hs: hens cared for, ev: [day, pintos begun] }
const D = require('./data'), H = require('./hens')(D.ITEMS, D.ANY), PT = require('./pinto'), TL = require('./tales'), POT = require('./townpot'), CTC = require('./contacts'), PUSH = require('./push'), S3 = require('./season3'), SF = require('./safety'), SHABU = require('./shabu');
const HOMES = 3, SEE = 5, BRING = 2, NEAR = 5, SNACK = ['kanomchan', 'tongyib', 'luukchup', 'popcorn', 'thaitea', 'kanomkrok'], KIND = new Set(['crop', 'fish', 'meal']);
const NOTE = ['ไก่สบายดี ไม่ต้องห่วงนะ', 'ตัวหนึ่งวิ่งไล่จิกเราด้วย', 'น่ารักทุกตัวเลย', 'กลับมาเร็วๆ ไก่คิดถึง'];
module.exports = town => {
const {
  ST, accounts, addItem, areaId, cd, clean, dist, faceOf, feed, isAdmin, joy, lk, markMe, muted, now, online, pay, send, stat, toast,
} = town;
const day = () => H.hday(now()), save = a => { a.sd = true; town.dirty = true; markMe(a); }, G = a => a.ng ||= {};
const N = () => { const n = town.neigh; n.pin ||= PT.fresh(); n.pot = POT.roll(n.pot, now()); return n; };
const bare = f => String(town.FOLK_DEF[f]?.name || '').replace(/\s*\(.*$/, ''), off = (a, o) => SF.blocks(a, o, isAdmin) || SF.blocks(o, a, isAdmin), at = (a, t = 'nbpot') => areaId(a) === ST[t].area && dist(a, ST[t]) < NEAR;
// who put a thing there, as player a may see them: a townsperson, or a player with a name and a face, never a login
const folkFace = f => { const d = town.FOLK_DEF[f] || {}; return { g: d.g, lk: d.look || {}, of: d.of || '' }; };
function who(a, l, n) { if (l[0] === '@') { const f = l.slice(1); return S3.gone(a, f) ? { n: 'ชาวเมือง', f: null } : { n: bare(f), f: folkFace(f), k: f }; } const o = accounts.get(l); return { n: o?.name || n, f: o ? faceOf(o) : null, me: o === a ? 1 : 0 }; }
let IDX = { t: 0, tale: [], hen: [] };   // everybody with a card or hens: looked up once in half a minute, not at every look
const idx = () => { const t = now(); if (t - IDX.t > 3e4) { IDX = { t, tale: [], hen: [] }; for (const o of accounts.values()) { if (o.ban || o.guest) continue; if (o.ng?.tl) IDX.tale.push(o); if (o.hen && o.hown) IDX.hen.push(o); } } return IDX; };

// ---- 🍱 the pinto
const pinRow = (a, p) => { const l = lk(a), i = PT.at(p, l); return p.done ? { id: p.id, n: p.lay.length, done: p.done, got: p.got.includes(l) ? 1 : 0, i, lay: p.got.includes(l) ? p.lay.map((x, k) => ({ ...who(a, x[0], x[1]), it: x[2], x: x[3], h: p.hr[k]?.length || 0, my: p.hr[k]?.includes(l) ? 1 : 0 })) : 0 } : { id: p.id, n: p.lay.length, i }; };
const begun = a => G(a).ev === day(), pinOk = (a, p) => PT.may(p, lk(a)) && !p.lay.some(x => { const o = accounts.get(x[0]); return o && off(a, o); });
function bring(a, P) {   // one that is waiting for somebody comes to this player
  if (a.guest || PT.held(P, lk(a))) return null; const g = G(a), d = day(); if (g.pd?.[0] !== d) g.pd = [d, 0]; if (g.pd[1] >= BRING) return null;
  const p = P.L.find(q => pinOk(a, q)); if (!p) return null; PT.give(p, lk(a), now()); g.pd[1]++; a.sd = town.dirty = true; return p;
}
function pinDone(p) {
  if (!p.done) return; for (const x of p.lay) { const o = accounts.get(x[0]); if (!o) continue; if (o.ws) { toast(o, 'ปิ่นโตครบ 4 ชั้นแล้ว เปิดดูได้เลยว่าใครใส่อะไร', '🍱'); ngbSend(o); } else PUSH.send(o, '🍱 ปิ่นโตครบ 4 ชั้นแล้ว', 'มาเปิดดูว่าใครใส่อะไรมา แล้วรับกับข้าวของคนถัดไป', { tag: 'pinto' }); }
}
function pinOp(a, m) {
  const P = N().pin, l = lk(a), t = now();
  if (m.op === 'put') {   // m.id = the pinto that came to me, none = a new one of my own
    if (a.guest) return toast(a, 'สมัครไอดีก่อนนะ คนอื่นจะได้รู้ว่าใครส่งมา', '🍱', false); const it = String(m.it || ''), I = Object.hasOwn(D.ITEMS, it) && D.ITEMS[it]; if (!I || !PT.dish(I) || !(a.inv?.[it] > 0)) return;
    const x = clean(m.x, PT.LEN); if (x && !isAdmin(a) && muted(a)) return; let p;
    if (m.id) { p = PT.get(P, +m.id); if (!p || !PT.fill(p, l, a.name, it, x, t)) return toast(a, 'ปิ่นโตเถานี้ไปต่อแล้ว', '🍱', false); }
    else { if (begun(a)) return toast(a, 'วันนี้เริ่มเถาใหม่ไปแล้ว พรุ่งนี้เริ่มได้อีก', '🍱', false); const r = PT.start(P, l, a.name, it, x, t); if (r.err) return toast(a, r.err, '🍱', false); p = r.p; G(a).ev = day(); }
    addItem(a, it, -1); joy(a, 4); stat(a, 'pinto'); save(a); toast(a, p.done ? 'ชั้นสุดท้ายแล้ว เปิดปิ่นโตกันเลย' : `ใส่แล้ว ปิ่นโตกำลังเดินทางต่อ เหลืออีก ${PT.LAY - p.lay.length} ชั้น`, '🍱'); pinDone(p);
  } else if (m.op === 'pass') { const p = PT.get(P, +m.id); if (p && PT.pass(p, l)) { town.dirty = true; toast(a, 'ส่งต่อให้คนอื่นแล้ว', '🍱'); } }
  else if (m.op === 'open') {
    const p = PT.get(P, +m.id), it = p && PT.open(p, l); if (!it) return; addItem(a, it, 1); joy(a, 8); save(a); const w = who(a, ...p.lay[(PT.at(p, l) + 1) % p.lay.length]); toast(a, `เปิดปิ่นโต ได้${D.ITEMS[it].name}ของ${w.me ? 'คุณ' : w.n}`, '🍱');
  } else if (m.op === 'love') {
    const p = PT.get(P, +m.id), i = Math.floor(+m.i); if (!p || !p.got.includes(l) || !PT.heart(p, l, i)) return; town.dirty = true; const o = accounts.get(p.lay[i][0]); if (o) { G(o).hr = (o.ng.hr || 0) + 1; o.sd = true; if (o.ws && !off(a, o)) toast(o, `${a.name} ชอบกับข้าวที่คุณใส่ปิ่นโต`, '💗'); }
  } else if (m.op === 'rep') { const p = PT.get(P, +m.id), x = p?.got.includes(l) && p.lay[Math.floor(+m.i)], o = x && accounts.get(x[0]); if (o && o !== a) town.reportPlayer(a, { why: `ข้อความในปิ่นโต: ${x[3]}` }, o); }
}

// ---- 🦊 two true, one made up
function taleList(a) {
  const g = G(a), t = now(), d = day(), L = idx().tale.filter(o => o !== a && TL.open(o.ng?.tl, t) && !TL.seen(g, lk(o), o.ng.tl) && !off(a, o)).sort((x, y) => y.ng.tl.t - x.ng.tl.t).slice(0, TL.SHOW);
  const out = L.map(o => ({ id: tid(o), n: o.name, f: faceOf(o), x: o.ng.tl.x }));
  if (out.length < 3) for (let i = 0; i < TL.FOLK.length && out.length < 3; i++) { const f = TL.FOLK[(i + d) % TL.FOLK.length][0], c = TL.folkCard(f); if (!town.FOLK_DEF[f] || S3.gone(a, f) || TL.seen(g, '@' + f, c)) continue; out.push({ id: '@' + f, n: bare(f), f: folkFace(f), x: c.x }); }
  return out;
}
const TID = new Map(), TIL = new Map(); const tid = o => { const l = lk(o); let k = TIL.get(l); if (!k) { k = 'c' + (TID.size + 1).toString(36); TID.set(k, l); TIL.set(l, k); } return k; };   // (a card is asked for by a number that says nothing about whose login it is)
function taleOp(a, m) {
  const g = G(a), t = now();
  if (m.op === 'write') {
    if (a.guest) return toast(a, 'สมัครไอดีก่อน แล้วค่อยเล่าเรื่องของคุณ', '🦊', false); if (!isAdmin(a) && muted(a)) return; const e = TL.put(g, (Array.isArray(m.x) ? m.x : []).slice(0, 3).map(s => clean(s, TL.LEN)), +m.k, t, H.hday); if (e) return toast(a, e, '🦊', false);
    IDX.t = 0; stat(a, 'tales'); save(a); return toast(a, 'แปะเรื่องของคุณแล้ว รอดูว่าใครจะโดนหลอก', '🦊');
  }
  const id = String(m.id || ''), f = id[0] === '@' ? id.slice(1) : '', o = f ? null : accounts.get(TID.get(id)), c = f ? TL.folkCard(f) : o?.ng?.tl; if (!c || o === a || !f && (!TL.open(c, t) || off(a, o))) return;
  if (m.op === 'tell') { if (!o) return; if (!c.bad.includes(lk(a))) { c.bad.push(lk(a)); o.sd = town.dirty = true; } (g.tg ||= { d: day(), r: 0, s: {}, ok: 0, all: 0 }).s[lk(o)] = c.t; a.sd = true; return town.reportPlayer(a, { why: `เรื่องหลอก: ${c.x.join(' / ')}` }, o); }
  if (m.op !== 'guess') return; const r = TL.guess(g, f ? '@' + f : lk(o), c, Math.floor(+m.k), day(), !!f); if (!r) return; let it = '';
  if (r.prize) { it = SNACK[Math.floor(Math.random() * SNACK.length)]; addItem(a, it, 1); } if (r.ok) joy(a, 2); stat(a, 'taleguess'); save(a);
  if (o) { o.sd = true; if (o.ws) { if (!r.ok && cd(o, 'taleT', 6e4, true)) toast(o, `${a.name} โดนคุณหลอกเข้าแล้ว`, '🦊'); ngbSend(o); } }
  send(a, { t: 'ngbtale', id, ok: r.ok ? 1 : 0, k: r.k, my: Math.floor(+m.k), it, x: c.x, n: f ? bare(f) : o.name, f: f ? folkFace(f) : faceOf(o) });
}

// ---- 🐔 a neighbour's hens
const cared = a => { const g = G(a), d = day(); if (g.hc?.[0] !== d) g.hc = [d, []]; return g.hc[1]; }, needy = (a, o, t) => o !== a && !o.ws && H.lonely(o.hen, t) && !o.ban && !off(a, o);
function henList(a) {
  const t = now(), done = cared(a), L = idx().hen.filter(o => needy(a, o, t) && !done.includes(lk(o))), pal = o => CTC.has(a, o.phone) ? 1 : 0;
  return L.sort((x, y) => pal(y) - pal(x) || (y.lastOff || 0) - (x.lastOff || 0)).slice(0, SEE).map(o => { const e = o.hen.eggs ? o.hen.eggs.reduce((s, r) => s + r[0] + r[1], 0) : 0; return { id: tid(o), n: o.name, f: faceOf(o), pal: pal(o), L: o.hen.L.map(h => h[0]).join(''), nm: o.hen.L.map(h => h[1]), e: e || o.hen.fed ? 1 : 0, h: Math.floor((t - (o.lastOff || t)) / 36e5) }; });
}
function henCare(a, m) {
  if (m.op === 'basket') {
    const b = a.hen?.bk; if (!b) return; if (b.e) addItem(a, 'r_egg', b.e); if (b.g) { addItem(a, 'gold_egg', b.g); toast(a, 'ในตะกร้ามีไข่ทองคำด้วย!', '🥚'); } stat(a, 'eggs', b.e + b.g); delete a.hen.bk; save(a); town.henSend(a);   // save-ok (the basket is emptied into the bag)
    return toast(a, b.e + b.g ? `ได้ไข่จากตะกร้า ${b.e + b.g} ใบ` : 'ไก่กินอิ่มแล้ว พรุ่งนี้ตีห้ามีไข่', '🧺');
  }
  const o = accounts.get(TID.get(String(m.id || ''))), L = cared(a), t = now(); if (!o || !needy(a, o, t) || L.includes(lk(o))) return toast(a, 'มีคนดูแลให้ไปแล้ว', '🐔', false); if (L.length >= HOMES) return toast(a, `วันนี้ดูแลครบ ${HOMES} บ้านแล้ว`, '🐔', false);
  const no = (Array.isArray(m.no) ? m.no : []).slice(0, 200), v = Object.keys(a.inv || {}).filter(k => a.inv[k] > 0 && D.ITEMS[k]?.kind === 'crop' && !D.ITEMS[k].ranch && !no.includes(k)).sort((x, y) => D.ITEMS[x].base - D.ITEMS[y].base)[0];
  if (!v && !pay(a, H.FEED)) return; if (!H.care(o, a.name, Math.max(0, Math.min(NOTE.length - 1, Math.floor(+m.k) || 0)), t)) return; if (v) addItem(a, v, -1);
  L.push(lk(o)); G(a).hs = (a.ng.hs || 0) + 1; addItem(a, 'r_egg', 1); joy(a, 4); stat(a, 'hencare'); save(a); o.sd = true; toast(a, `ไก่บ้าน ${o.name} อิ่มแล้ว คุณได้ไข่ 1 ฟอง`, '🐔');
  PUSH.send(o, '🧺 มีคนมาดูไก่ให้', `${a.name} ให้อาหารไก่ที่บ้านคุณแล้ว เก็บไข่ใส่ตะกร้าไว้ให้ด้วย`, { tag: 'hencare' });
}

// ---- 🍲 the evening pot (20:30)
let potDirty = 0;
function potOp(a, m) {
  const P = N().pot, l = lk(a), t = now();
  if (m.op === 'bag') { if (!POT.bag(P, l)) return; P.y.got.push(l); addItem(a, 'shabu', 1); save(a); return toast(a, 'ได้ชาบูห่อกลับบ้านจากเมื่อคืน', '🍲'); }
  if (m.op === 'say') { const k = Math.floor(+m.k); if (![0, 1, 2].includes(k) || P.an[l] === k) return; P.an[l] = k; town.dirty = true; potDirty = 1; return; }
  if (!at(a)) return toast(a, 'ต้องมาที่หม้อกลางลานก่อน', '🍲', false);
  if (m.op === 'drop') {
    const it = String(m.it || ''), I = Object.hasOwn(D.ITEMS, it) && D.ITEMS[it]; if (!I || !KIND.has(I.kind) || !(a.inv?.[it] > 0)) return; const e = POT.put(P, l, a.name, it, t); if (e) return toast(a, e, '🍲', false);
    addItem(a, it, -1); joy(a, 3); stat(a, 'potdrop'); save(a); potDirty = 1; send(a, { t: 'ngbplop', it }); toast(a, POT.phase(t) === 'eat' ? 'ใส่แล้ว ตักกินได้เลย' : POT.ny(P.d) ? 'ใส่แล้ว ห้าทุ่มมากินด้วยกัน' : 'ใส่แล้ว สองทุ่มครึ่งมากินด้วยกัน', '🍲');
  } else if (m.op === 'eat') { const r = POT.eat(P, l, t); if (r.err) return toast(a, r.err, '🍲', false); const c = SHABU.boost(a, r.gain, t); joy(a, 8); stat(a, 'poteat'); save(a); potDirty = 1; toast(a, `อิ่มแล้ว เพดานพลังงาน +${c} นาน 30 นาที`, '🍲'); }
}
const sit = (a, P) => [...P.ate.map(l => accounts.get(l)).filter(o => o?.ws && !off(a, o)).slice(-5).map(o => ({ n: o.name, f: faceOf(o) })), ...P.L.filter(x => x[0][0] === '@').map(x => who(a, x[0])).filter(x => x.f).map(x => ({ n: x.n, f: x.f, k: x.k }))].slice(0, 6);
function potView(a, P, t) {
  const l = lk(a), c = [0, 0, 0]; for (const k of Object.values(P.an)) c[k]++; const [q, as] = POT.ask(P.d), T = POT.tier(P), nx = POT.next(P);
  return { ph: POT.phase(t), at: POT.start(P.d), end: POT.end(P.d), ny: POT.ny(P.d) ? 1 : 0, snap: town.nypYear(), n: P.L.length, L: P.L.slice(-14).map(x => [who(a, x[0], x[1]).n, x[2]]), nm: T.name, gain: T.gain, nx: nx ? [nx.n, nx.name, nx.gain] : 0, has: POT.has(P, l) ? 1 : 0, ate: P.ate.includes(l) ? 1 : 0, all: P.ate.length, bag: POT.bag(P, l) ? 1 : 0, q, as, c, my: P.an[l] ?? -1, sit: sit(a, P) };
}
function ngbView(a) {
  const { pin: P, pot } = N(), g = G(a), t = now(), l = lk(a), h = PT.held(P, l), b = a.hen?.bk, tg = g.tg;
  return { t: 'ngb', pin: { hold: h ? { id: h.id, n: h.lay.length, till: h.h[1] } : null, L: PT.mine(P, l).map(p => pinRow(a, p)).sort((x, y) => (y.done && !y.got ? 1 : 0) - (x.done && !x.got ? 1 : 0) || y.id - x.id).slice(0, 6), can: begun(a) || P.L.some(p => !p.done && p.lay[0][0] === l) ? 0 : 1, hr: g.hr || 0, of: PT.LAY, len: PT.LEN },
    tale: { me: g.tl ? { x: g.tl.x, k: g.tl.k, n: g.tl.n, w: g.tl.w, hid: g.tl.bad.length >= TL.HIDE ? 1 : 0 } : null, can: g.tl && H.hday(g.tl.t) === H.hday(t) ? 0 : 1, L: taleList(a), left: TL.PRIZE - (tg?.d === day() ? tg.r : 0), ok: tg?.ok || 0, all: tg?.all || 0, min: TL.MIN, len: TL.LEN },
    hen: { L: henList(a), left: HOMES - cared(a).length, of: HOMES, hs: g.hs || 0, note: NOTE, pay: H.FEED, bk: b ? { e: b.e, g: b.g, d: b.d, x: b.x.map(x => [x[0], x[1]]) } : null }, pot: potView(a, pot, t) };
}
const ngbSend = a => { if (a.ws) send(a, ngbView(a)); };
// what "วันนี้" and the map need, without the lists
function ngbLite(a) { const { pin: P, pot } = N(), l = lk(a), T = POT.phase(now()); return { t: 'ngbl', hold: PT.held(P, l) ? 1 : 0, open: P.L.some(p => p.done && PT.at(p, l) >= 0 && !p.got.includes(l)) ? 1 : 0, bk: a.hen?.bk ? a.hen.bk.x.map(x => x[0]) : 0, ph: T, at: POT.start(pot.d), n: pot.L.length, has: POT.has(pot, l) ? 1 : 0, ate: pot.ate.includes(l) ? 1 : 0, bag: POT.bag(pot, l) ? 1 : 0, card: town.pcdNew(a), eve: POT.eve(pot.d) ? 1 : 0, ny: POT.ny(pot.d) ? 1 : 0, snap: town.nypNew(), sit: T === 'eat' ? sit(a, pot).filter(x => x.k) : [] }; }
const ngbLiteSend = a => { if (a.ws) send(a, ngbLite(a)); };
function ngbOp(a, m) {
  const op = String(m.op || ''); if (!op) { const p = bring(a, N().pin); if (p) toast(a, 'มีปิ่นโตเถาหนึ่งมาถึงคุณ', '🍱'); if (a.hen && H.wake(a, now())) save(a); return ngbSend(a); } if (!cd(a, 'ngb', 250, true)) return;
  const k = op.slice(0, 1), q = { ...m, op: op.slice(2) }; (k === 'p' ? pinOp : k === 't' ? taleOp : k === 'h' ? henCare : k === 's' ? potOp : () => { })(a, q); ngbSend(a); ngbLiteSend(a);
}
const ngbPot = a => { const P = N().pot; return POT.has(P, lk(a)) ? POT.start(P.d) : 0; };   // for "กลับมาแล้วเจออะไร"
let was = POT.phase(now()), wasD = POT.key(now()), warn = 0;
function ngbTick(t = now()) {
  const n = N(), P = n.pot, ph = POT.phase(t), s = POT.start(P.d), eve = POT.ny(P.d); if (ph !== 'shut' && POT.folk(P, t)) { town.dirty = true; potDirty = 1; }
  if (warn !== P.d && t >= s - 5 * 6e4 && t < s) { warn = P.d; feed(eve ? '🍲 อีก 5 นาทีห้าทุ่ม หม้อข้ามปีกลางลานน้ำพุจะเปิดแล้ว กินเสร็จรอดูพลุแล้วถ่ายรูปหมู่ด้วยกัน' : '🍲 อีก 5 นาทีสองทุ่มครึ่ง หม้อชาบูกลางลานน้ำพุจะเปิดแล้ว ใครยังไม่ได้ใส่ของรีบมา'); }
  if (ph !== was || POT.key(t) !== wasD) {
    if (eve && ph === 'drop') feed('🍲 หม้อข้ามปีตั้งแล้วที่ลานน้ำพุ ใส่ของได้อีกคนละ 1 อย่าง ห้าทุ่มมากินด้วยกัน');
    if (eve && ph === 'eat' && was === 'drop') { feed(`🍲 หม้อข้ามปีเปิดแล้ว ในหม้อมีของ ${P.L.length} อย่าง กินได้ถึงเที่ยงคืนครึ่ง เที่ยงคืนดูพลุแล้วถ่ายรูปหมู่`); town.nypCall(P); }
    else if (ph === 'eat' && was === 'drop') { feed(`🍲 วงชาบูสองทุ่มครึ่งเปิดแล้ว ในหม้อมีของ ${P.L.length} อย่าง มากินด้วยกันที่ลานน้ำพุถึงสามทุ่ม`); for (const [l] of P.L) { const o = accounts.get(l); if (o && !o.ws) PUSH.send(o, '🍲 หม้อชาบูเปิดแล้ว', 'ของที่คุณใส่สุกแล้ว มากินกันถึงสามทุ่ม', { tag: 'pot', ttl: 1500 }); } }
    was = ph; wasD = POT.key(t); potDirty = 1;
  }
  const lone = PT.tick(n.pin, t); for (const p of lone) { const f = PT.FOLK.find(x => PT.at(p, '@' + x[0]) < 0 && (p.id + x[1].length) % 3 < 2) || PT.FOLK.find(x => PT.at(p, '@' + x[0]) < 0); if (f && PT.fill(p, '@' + f[0], f[0], f[1], f[2], t)) { town.dirty = true; pinDone(p); } }
  if (n.pin.L.some(p => !p.done && !p.h)) for (const o of online.values()) if (o.ws && !o.afk && !o.guest && bring(o, n.pin)) { toast(o, 'มีปิ่นโตเถาหนึ่งมาถึงคุณ เปิดดูที่ลานเพื่อนบ้าน', '🍱'); ngbLiteSend(o); }
  if (potDirty) { potDirty = 0; for (const o of online.values()) ngbLiteSend(o); }
}
setInterval(() => { try { ngbTick(); } catch (e) { console.error('ngbTick', e); } }, 5000).unref?.();

return {
  ngbLiteSend, ngbOp, ngbPot,
};
};
