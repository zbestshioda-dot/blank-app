'use strict';
// 🧰 LifeWork (30 Dec, user ask): players hire each other. Rules only (no sockets): town_lifework.js runs them, page = public/lifework.js, design docs/design/lifework.md
// a.lw = { p: [posts], d: [deals where a is the one who PAYS], n: jobs done, h: jobs paid for, x: jobs called off by a as the payer, s: [sum of stars, how many] }
// A deal lives with the payer only, the locked money (`held`) too: one record, so a crash can never keep one half of it.
const POSTS = 3, ROOMS = 12, MSGS = 40, H = 36e5, POST_LIFE = 7 * 24 * H, TALK_LIFE = 3 * 24 * H, WORK_LIFE = 3 * 24 * H, AUTO_PAY = 24 * H, AWAY_BACK = 7 * 24 * H, KEEP = 3 * 24 * H, MAX_LC = 5e6, MIN_LC = 10;
// k = what the game counts by itself (water, fish), any = the payer says when it is done
const KINDS = { water: { n: 'รดน้ำสวน', u: 'ช่อง', max: 100 }, fish: { n: 'ตกปลา', u: 'ตัว', max: 50 }, any: { n: 'งานอื่นๆ', u: '', max: 1 } };
const own = (o, k) => Object.hasOwn(o, k), int = v => { const n = Math.floor(Number(v)); return Number.isSafeInteger(n) ? n : 0; };
const box = a => (a.lw ||= {}), posts = a => a.lw?.p || [], deals = a => a.lw?.d || [];
const live = d => d.st === 'talk' || d.st === 'work' || d.st === 'sent', busy = d => d.st === 'work' || d.st === 'sent';
const held = a => deals(a).reduce((s, d) => s + (busy(d) ? d.lc : 0), 0);
const badTerms = (k, q, lc) => !own(KINDS, k) ? 'เลือกงานก่อน' : q < 1 || q > KINDS[k].max ? `จำนวนต้องเป็น 1 ถึง ${KINDS[k].max}` : lc < MIN_LC || lc > MAX_LC ? `ราคาต้องเป็น ${MIN_LC} ถึง ${MAX_LC.toLocaleString('en-US')} LC` : '';

// a post: s 'hire' = I pay for this · 'offer' = I do this for money. x = the words (already masked)
function post(a, m, id, t) {
  const k = String(m.k || ''), q = k === 'any' ? 1 : int(m.q), lc = int(m.lc), s = m.s === 'offer' ? 'offer' : 'hire', err = badTerms(k, q, lc); if (err) return { err };
  if (posts(a).length >= POSTS) return { err: `ลงประกาศพร้อมกันได้ ${POSTS} อัน` };
  if (k === 'any' && [...(m.x || '')].length < 4) return { err: 'บอกหน่อยว่าเป็นงานอะไร' };
  if (s === 'hire' && (a.money || 0) < lc) return { err: `ต้องมีเงิน ${lc.toLocaleString('en-US')} LC ก่อน` };
  const p = { id, s, k, q, r: k === 'fish' ? Math.max(1, Math.min(4, int(m.r) || 1)) : 0, lc, x: m.x || '', t }; box(a).p = [p, ...posts(a)]; return { p };
}
const unpost = (a, id) => { const n = posts(a).length; if (a.lw?.p) a.lw.p = posts(a).filter(p => p.id !== id); return posts(a).length < n; };

const say = (d, w, x, t) => { d.m = [...d.m, [w, x, t]].slice(-MSGS); d.at = t; if (w !== 's') d[w === 'b' ? 'rb' : 'rw'] = t; };
const unread = (d, w) => { const r = d[w === 'b' ? 'rb' : 'rw'] || 0; return d.m.some(m => m[0] !== w && m[2] > r); };
// somebody taps a post: a room of two. boss = who pays, w = login of who works
function open(boss, w, p, by, id, t) {
  const d = { id, p: p.id, w, k: p.k, q: p.q, r: p.r, x: p.x, lc: p.lc, st: 'talk', okb: 0, okw: 0, got: 0, t, at: t, m: [], rb: 0, rw: 0 }; d[by === 'b' ? 'rb' : 'rw'] = t;
  box(boss).d = [d, ...deals(boss)]; return d;
}
// a new price (and how many): whoever says it agrees to it, the other one has to answer
function bid(d, w, q, lc, t) {
  if (d.st !== 'talk') return 'ตกลงกันไปแล้ว'; if (d.k === 'any') q = 1; const e = badTerms(d.k, q, lc); if (e) return e;
  d.q = q; d.lc = lc; d.okb = w === 'b' ? 1 : 0; d.okw = w === 'w' ? 1 : 0; say(d, w, `เสนอ ${d.k === 'any' ? '' : `${q} ${KINDS[d.k].u} `}${lc.toLocaleString('en-US')} LC`, t); return '';
}
// "ตกลง": q + lc = what the page showed, so nobody agrees to a price that has just changed. Both said yes = the money is locked and the work starts
function agree(d, w, boss, m, t) {
  if (d.st !== 'talk') return { err: 'ตกลงกันไปแล้ว' }; if (int(m.lc) !== d.lc || int(m.q) !== d.q) return { err: 'ราคาเพิ่งเปลี่ยน ดูอีกทีก่อนตกลง' };
  const poor = (boss.money || 0) < d.lc; if (w === 'b' && poor) return { err: `เงินไม่พอ ต้องมี ${d.lc.toLocaleString('en-US')} LC` };
  d[w === 'b' ? 'okb' : 'okw'] = 1; if (!(d.okb && d.okw)) { say(d, 's', w === 'b' ? 'ผู้จ้างตกลงราคานี้แล้ว' : 'ผู้รับจ้างตกลงราคานี้แล้ว', t); d[w === 'b' ? 'rb' : 'rw'] = t; return {}; }
  if (poor) { d.okb = 0; say(d, 's', 'ตอนนี้ผู้จ้างเงินไม่พอ', t); return { err: 'ตอนนี้ผู้จ้างเงินไม่พอ' }; }
  boss.money -= d.lc; d.st = 'work'; d.t = t; say(d, 's', 'ตกลงจ้างแล้ว เงินล็อกไว้กับ LifeWork', t); return { start: 1 };
}
// the end: → { pay: to the worker, back: to the payer }. The caller moves the money at once
function finish(d, full, t) {
  if (!busy(d)) return null; const pay = full ? d.lc : d.k === 'any' ? 0 : Math.floor(d.lc * Math.min(d.got, d.q) / d.q);
  d.st = full ? 'done' : 'end'; d.pd = pay; say(d, 's', full ? `งานเสร็จ จ่ายแล้ว ${pay.toLocaleString('en-US')} LC` : pay ? `เลิกงาน จ่ายตามที่ทำไป ${pay.toLocaleString('en-US')} LC` : 'เลิกงาน คืนเงินให้ผู้จ้างแล้ว', t); return { pay, back: d.lc - pay };
}
const shut = (d, x, t) => { if (d.st !== 'talk') return false; d.st = 'end'; say(d, 's', x, t); return true; };
const thirsty = (pl, t) => Array.isArray(pl) && pl[2] === 0 && pl[1] > t;
// which fish go: the cheapest that are good enough, never a legend (4 up stay unless asked for that much)
function fishPick(inv, ITEMS, need, r) {
  const out = []; let n = 0; const top = Math.max(3, r);
  for (const id of Object.keys(inv || {}).filter(k => inv[k] > 0 && ITEMS[k]?.kind === 'fish' && !ITEMS[k].nosell && (ITEMS[k].rar || 1) >= r && (ITEMS[k].rar || 1) <= top).sort((x, y) => (ITEMS[x].base || 0) - (ITEMS[y].base || 0))) {
    const q = Math.min(need - n, inv[id]); if (q <= 0) break; out.push([id, q]); n += q;
  }
  return out;
}
function star(d, worker, n) { n = int(n); if (d.st !== 'done' || d.sr || n < 1 || n > 5) return false; d.sr = n; const L = box(worker), s = L.s || [0, 0]; L.s = [s[0] + n, s[1] + 1]; return true; }
// "done" on a job the game cannot count: the 24 hours to look at it start when the one who pays is in town (d.sv), not when the worker taps (2 Jan: a tap without any work was paid while the payer was away).
// Nobody came for 7 days: the money goes back. → the deals seen for the first time
const sentEnd = d => d.sv ? d.sv + AUTO_PAY : d.ts + AWAY_BACK;
const see = (a, t) => deals(a).filter(d => d.st === 'sent' && !d.sv && (d.sv = t));
// what time does to a player's posts and deals → the deals that ended by the clock [[deal, full]]; the caller calls finish()
function age(a, t) {
  const due = []; let ch = 0; if (!a.lw) return { due, ch };
  const P = posts(a).filter(p => t - p.t < POST_LIFE); if (P.length !== posts(a).length) { a.lw.p = P; ch = 1; }
  for (const d of deals(a)) {
    if (d.st === 'sent') { if (t >= sentEnd(d)) due.push([d, !!d.sv]); } else if (d.st === 'work' && t - d.t >= WORK_LIFE) due.push([d, false]);
    else if (shutLate(d, t)) ch = 1;
  }
  const L = deals(a).filter(d => live(d) || t - d.at < KEEP); if (L.length !== deals(a).length) { a.lw.d = L; ch = 1; }
  return { due, ch };
}
const shutLate = (d, t) => d.st === 'talk' && t - d.at >= TALK_LIFE && shut(d, 'เงียบไป 3 วัน ปิดห้องแล้ว', t);
module.exports = { POSTS, ROOMS, MSGS, POST_LIFE, TALK_LIFE, WORK_LIFE, AUTO_PAY, AWAY_BACK, sentEnd, see, KEEP, MIN_LC, MAX_LC, KINDS, box, posts, deals, live, busy, held, post, unpost, say, unread, open, bid, agree, finish, shut, thirsty, fishPick, star, age, int };
