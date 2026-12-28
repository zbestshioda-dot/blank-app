'use strict';
// 🎬 the story of the week: what runs in town (a part, how it is joined: server/cmd.js `join`). Rules = townweek.js, the stories themselves = weekstories.js, design = docs/design/town_week.md.
// town.week = { cur: the story now, done: [{ id, at, star, n, top }] } (saved with the town) · a.wkS = a player's own part. Everything is counted here, the page only asks.
const D = require('./data'), W = require('./townweek'), LIST = require('./weekstories'), ANYF = require('./anyfish')(D.ANY);
module.exports = town => {
const {
  ST, accounts, addItem, areaId, dayKey, dist, feed, hourNow, isAdmin, lk, markMe, now, online, pay, pick, send, stat, toast,
} = town;
const DISH = new Set(D.RECIPES.map(r => r.id)), FISH = [...D.ANY.any_fish.ids, ...D.ANY.any_sea.ids];
const ids = kind => kind === 'fish' ? FISH : kind === 'dish' ? [...DISH] : ['wood'];
const story = id => LIST.find(s => s.id === id), cur = () => town.week.cur, S = () => cur() && story(cur().id), on = () => !!cur()?.goal;
const built = id => cur()?.id === id && cur().open ? cur() : town.week.done.find(d => d.id === id);
const PARTY = 40 * 6e4, partyOn = (t = now()) => !!cur()?.open && t < cur().open + PARTY;
const gather = t => { const c = cur(); if (!on()) return false; const T = W.times(c.from); return partyOn(t) || !c.open && t >= T.party - 10 * 6e4 && t < T.party + 6e4 && W.part(c) >= W.EASY; };
const guests = () => { const c = cur(), inv = Object.entries(c.inv).sort((a, b) => b[1] - a[1]).map(x => x[0]); return [...new Set([...inv, 'somjai', 'dam', 'joe', 'may', 'nuan', 'tonkla'])].filter(f => town.npcs.some(n => n.fid === f)).slice(0, 8); };
let gst = null, gstAt = 0;
// a townsperson who is asked to the party: where they stand, round the front of the cart. null = nothing on
function wkGuest(fid) {
  const t = now(); if (!gather(t)) { gst = null; return null; }
  if (!gst || t > gstAt) { gst = guests(); gstAt = t + 6e4; }
  const i = gst.indexOf(fid), s = ST[S().st]; if (i < 0) return null; const a = Math.PI * (.12 + .76 * i / Math.max(1, gst.length - 1));
  return { x: s.x + Math.cos(a) * 3, y: s.y + .4 + Math.sin(a) * 1.3 };
}
const near = a => { const s = S() || story(town.week.done.at(-1)?.id), p = s && ST[s.st]; return !!p && areaId(a) === p.area && dist(a, p) < 4; };
function weekView(a) {
  const c = cur(), t = now(), w = c && a.wkS, my = c ? W.mine(w, c) : null, last = town.week.done.at(-1); if (!c && !last) return { t: 'week' };
  if (!c) return { t: 'week', id: last.id, ph: 'done', open: last.at, star: last.star, n: last.n, top: last.top };
  const T = W.times(c.from), day = dayKey(), v = [0, 0]; for (const x of Object.values(c.vote)) v[x ? 1 : 0]++;
  return { t: 'week', id: c.id, ph: !c.goal ? 'wait' : c.open ? 'open' : 'run', from: c.from, T, goal: c.goal, got: c.got, pct: Math.floor(W.part(c) * 100), day: Math.floor((t - c.from) / 864e5),
    me: my ? { r: my.r, i: my.i, n: my.n, g: my.g, fin: my.fin, bowl: my.bowl, pts: c.by[lk(a)]?.[0] || 0 } : null, room: c.goal ? Object.fromEntries(W.KINDS.map(k => [k, W.room(S(), my || {}, c, k, day)])) : null,
    vote: { n: v, on: t >= T.vote && t < T.shut ? 1 : 0, mine: c.vote[lk(a)] ?? null }, open: c.open, star: c.star, party: partyOn(t) ? c.open + PARTY : 0, n: Object.keys(c.by).length, top: W.top(c), inv: Object.keys(c.inv).length, buy: my?.b?.[0] === day ? my.b[1] : 0 };
}
const show = a => { if (a.ws) send(a, weekView(a)); }, showAll = () => { for (const o of online.values()) show(o); };
let sent = '', dirty = 0;
const nm = f => String(town.FOLK_DEF[f]?.name || '').replace(/\s*\(.*$/, '');
const save = a => { a.sd = true; town.dirty = true; town.noteAt = 0; markMe(a); };
function told(a, r) {   // a step is done: say what is next, or pay the part
  const s = S(), w = a.wkS; if (!r || r === 'more') return show(a);
  if (r === 'step') toast(a, `🎬 ${s.name} · เสร็จขั้นที่ ${w.i} แล้ว ต่อไป: ${s.roles[w.r].steps[w.i].t}`, '🎬');
  else {
    a.gems = (a.gems || 0) + s.gems; const k = s.gift, f = D.FURNITURE[k];
    if (![...(a.furniture || []), ...(a.keep || [])].some(x => String(x).split('#')[0] === k)) { if (a.hown) { a.furniture = [...(a.furniture || []), k]; town.wdAt = 0; } else a.keep = [...(a.keep || []), k]; }
    stat(a, 'weekRole'); town.joy(a, 15); toast(a, `🎬 ทำบท${s.roles[w.r].name}ครบแล้ว! ได้ 💎${s.gems} กับ${f.name} ชื่อคุณอยู่บนป้ายแล้ว`, '🎬');
    if (!isAdmin(a)) feed(`🎬 ${a.name} ทำบท${s.roles[w.r].name}ใน "${s.name}" ครบแล้ว`);
  }
  save(a); show(a);
}
// something happened in town: k = q (quest type x), eat / gift (item x), ask (townsperson x)
function wkEv(a, k, x, n = 1) {
  if (!on() || !a.wkS) return; const c = cur(), w = W.mine(a.wkS, c); if (!w || (k === 'eat' || k === 'gift') && !DISH.has(x)) return;
  const r = W.did(S(), w, k, x, n); if (!r) return; if (k === 'ask') { c.inv[x] = (c.inv[x] || 0) + 1; toast(a, `🏮 ${nm(x)}: "ไปสิ! เจอกันที่รถเข็นคืนวันเสาร์ทุ่มนึงนะ"`, '🏮'); }
  a.sd = true; told(a, r);
}
function giveOp(a, m) {
  const s = S(), c = cur(), kind = String(m.k || ''); if (!on() || !W.KINDS.includes(kind)) return; if (!near(a)) return toast(a, 'ต้องมาส่งที่รถเข็นข้างลานน้ำพุ', '🏮', false);
  if (!W.mine(a.wkS, c)) return toast(a, 'เลือกบทของคุณก่อน', '🎬', false);
  const w = a.wkS, day = dayKey(), max = W.room(s, w, c, kind, day); if (!max) return toast(a, c.open || c.got[kind] >= c.goal[kind] ? 'ของชนิดนี้ครบแล้ว' : `วันนี้ส่งครบ ${W.CAP} ชิ้นแล้ว พรุ่งนี้มาใหม่นะ`, '🏮', false);
  const no = ANYF.no(m.no), L = ids(kind).filter(i => (a.inv[i] || 0) > 0 && !no.includes(i)).sort((x, y) => D.ITEMS[x].base - D.ITEMS[y].base), have = L.reduce((t, i) => t + a.inv[i], 0), n = Math.min(max, have, m.n > 0 ? Math.floor(m.n) : max);
  if (!(n > 0)) return toast(a, 'ยังไม่มีของชนิดนี้ในกระเป๋า', '🏮', false);
  let left = n; for (const i of L) { const q = Math.min(left, a.inv[i]); if (q > 0) { addItem(a, i, -q); left -= q; } if (!left) break; }   // the cheapest first
  const r = W.give(s, w, isAdmin(a) ? { ...c, got: { ...c.got }, by: {} } : c, kind, n, day, lk(a), a.name);   // an admin tries it out: nothing counts for the town
  send(a, { t: 'weekgive', k: kind, n }); save(a); told(a, r);
}
const price = (s, id, i) => Math.round(D.ITEMS[id].base * (i ? s.shop.x : s.shop.star));
const goods = (s, star) => { const o = s.vote.o.map(x => x[0]); return [o[star], ...s.shop.also, o[1 - star]]; };
function buyOp(a, m) {
  const b = built('late'), s = story('late'); if (!b || !near(a)) return; if (!W.inHours(s, hourNow()) && !partyOn()) return toast(a, `รถเข็นเปิด ${s.shop.from}:00–0${s.shop.to}:00`, '🏮', false);
  const L = goods(s, b.star), i = L.indexOf(String(m.id)), day = dayKey(), w = a.wkS || (a.wkS = {}); if (i < 0) return; if (w.b?.[0] !== day) w.b = [day, 0];
  if (w.b[1] >= s.shop.max) return toast(a, `คืนนี้ป้าขายให้คนละ ${s.shop.max} อย่าง เหลือไว้ให้คนอื่นบ้างนะ`, '🏮', false); if (!pay(a, price(s, L[i], i))) return;
  w.b[1]++; addItem(a, L[i], 1); save(a); const it = D.ITEMS[L[i]]; toast(a, `ซื้อ${it.name}แล้ว อยู่ในกระเป๋า`, it.icon); show(a);
}
function weekOp(a, m) {
  const op = m.op, c = cur(), s = S();
  if (op === 'pick') { if (!on()) return; const w = W.pick(s, a.wkS, c, String(m.r)); if (!w) return toast(a, 'ทำขั้นแรกเสร็จแล้ว เปลี่ยนบทได้สัปดาห์หน้านะ', '🎬', false); if (a.wkS?.b) w.b = a.wkS.b; a.wkS = w; save(a); }
  else if (op === 'vote') { const T = c && W.times(c.from), v = m.v ? 1 : 0; if (!on() || now() < T.vote || now() >= T.shut) return toast(a, 'โหวตได้วันพุธถึงวันศุกร์', '🗳️', false); if (c.vote[lk(a)] !== undefined) return toast(a, 'โหวตไปแล้ว', '🗳️', false); c.vote[lk(a)] = v; town.dirty = true; toast(a, `โหวต${D.ITEMS[s.vote.o[v][0]].name}แล้ว`, '🗳️'); }
  else if (op === 'give') return giveOp(a, m);
  else if (op === 'buy') return buyOp(a, m);
  else if (op === 'bowl') {   // the first pot: everybody at the party, helpers until the story closes
    if (!c?.open || !near(a)) return toast(a, 'ต้องมาที่รถเข็นก่อน', '🏮', false); const w = W.mine(a.wkS, c); if (w?.bowl) return toast(a, 'รับไปแล้ว ขอบคุณที่มานะ', '🥣', false); if (!partyOn() && !c.by[lk(a)]) return toast(a, 'หมดหม้อแล้ว ซื้อได้ตอนรถเข็นเปิด', '🥣', false);
    a.wkS = { ...(w || { id: c.id, i: 0, n: 0, ...(a.wkS?.b ? { b: a.wkS.b } : {}) }), bowl: 1 }; const id = s.vote.o[c.star][0]; addItem(a, id, 1); town.joy(a, 10); save(a); toast(a, `ป้าแดงตัก${D.ITEMS[id].name}ให้ 1 ที่`, D.ITEMS[id].icon);
  }
  show(a);
}
const fireworks = () => { for (const o of online.values()) send(o, { t: 'fw', k: 'm', n: 'ป้าแดง' }); };
let fwAt = 0, sayAt = 0;
function weekTick(t = now()) {
  const wk = town.week; let c = wk.cur;
  if (c && t >= W.times(c.from).end) { wk.done.push({ id: c.id, at: c.open || t, star: c.star, n: Object.keys(c.by).length, top: W.top(c) }); c = wk.cur = null; town.dirty = true; showAll(); }
  if (!c) { const s = LIST.find(x => !wk.done.some(d => d.id === x.id)); if (!s) return; c = wk.cur = W.fresh(s, W.startAt(t)); town.dirty = true; }
  if (t < c.from) return; const s = story(c.id), T = W.times(c.from), say = (n, text) => { if (c.told >= n) return; c.told = n; town.dirty = true; if (text) feed(text); };
  if (!c.goal) { const day = Math.floor((t + 7 * 36e5) / 864e5), n = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x) && (x.seen || []).some(d => d >= day - 6)).length; c.goal = W.goal(s, n, c.from, t); town.paperAdd(`🎬 ${nm(s.who)}ขอแรงคนทั้งเมืองช่วยเปิด "${s.name}"`, ['npc:' + s.who]); say(1, `🎬 เรื่องของเมืองสัปดาห์นี้: ${s.name} เลือกบทของคุณได้ในหน้า "วันนี้"`); showAll(); }
  if (t >= T.vote && t < T.shut) say(2, `🗳️ โหวตได้แล้วถึงวันศุกร์: ${s.vote.t}`);
  if (t >= T.shut && c.told < 3) { c.star = W.winner(c); say(3, `🗳️ ผลโหวตออกแล้ว จานเด่นของรถเข็นคือ${D.ITEMS[s.vote.o[c.star][0]].name}`); showAll(); }
  if (t >= T.party - 10 * 6e4 && t < T.party) say(4, `🏮 อีก 10 นาที งานเปิด "${s.name}" ข้างลานน้ำพุ มากินด้วยกันนะ`);
  if (W.opens(c, t)) {
    c.open = t; c.told = 9; town.dirty = true; const top = Object.entries(c.by).sort((x, y) => y[1][0] - x[1][0]).slice(0, 2).map(x => x[0]);
    feed(`🏮 "${s.name}" เปิดแล้ว! สร้างโดยคนในเมือง ${Object.keys(c.by).length} คน มารับจานแรกได้ที่ข้างลานน้ำพุ`); town.paperAdd(`🎬 "${s.name}" เปิดแล้ว ฝีมือคนในเมือง ${Object.keys(c.by).length} คน`, top.length ? top : ['npc:' + s.who]); fwAt = t + 10 * 6e4; fireworks(); showAll();
  } else if (t >= T.party && !c.open) say(5, `🏮 "${s.name}" ของยังไม่ครบ ช่วยกันส่งต่อได้ เปิดไม่เกินวันเสาร์หน้า`);
  if (partyOn(t)) {
    if (t >= fwAt) { fwAt = t + 10 * 6e4; fireworks(); }
    if (t >= sayAt) { sayAt = t + 11000; const L = (gst || []).map(f => town.npcs.find(n => n.fid === f)).filter(n => n && n.area === 'town' && !n.away && n.fid !== 'choei' && wkGuest(n.fid) && dist(n, wkGuest(n.fid)) < 3); if (L.length) { const n = pick(L), text = pick(s.say); for (const o of online.values()) if (areaId(o) === 'town' && dist(o, n) <= 14) send(o, { t: 'chat', id: n.id, name: n.name, text, ts: now(), npc: 1 }); } }
  }
  if (t >= dirty) { dirty = t + 4000; const k = JSON.stringify([c.got, Object.keys(c.vote).length, c.open, partyOn(t)]); if (k !== sent) { sent = k; showAll(); } }
}
setInterval(() => { try { weekTick(); } catch (e) { console.error('weekTick', e); } }, 2000).unref?.();
const wkBusy = () => gather(now());   // big town events wait until the party is over

return {
  weekOp, weekView, wkBusy, wkEv, wkGuest,
};
};
