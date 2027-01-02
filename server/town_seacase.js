'use strict';
// 🕯️ the house nobody speaks of: what runs in town (a part, joined by server/cmd.js `join`). Words and rules = seacase.js; the friendship it needs = town_seabond.js; the four = town_sea.js.
const D = require('./data'), C = require('./seacase'), B = require('./seabond');
module.exports = town => {
const {
  areaId, dayKey, dist, markMe, seaFolk, seaKeep, send, stat, toast,
} = town;
const own = a => (a.sea ||= {}).s ||= {}, step = () => town.sea?.step || 0, at = (a, c) => areaId(a) === 'sea' && D.STATIONS.some(s => s.type === 'seacase' && s.c === c && dist(a, s) < s.r + 1.2);
const faces = () => Object.fromEntries(seaFolk.map(n => [n.sf, { name: n.name, g: n.g, of: n.of, lk: n.look, small: n.small }]));
// only what this player found out goes out: the rest of the story never leaves the server
function view(a, more) {
  const s = a.sea?.s || {}, me = a.sea || {};
  return {
    t: 'seacase', step: step(), F: faces(), q: Object.keys(C.ASK).map(id => [id, s.q?.includes(id) ? C.ASK[id].sum : '', B.level(B.pts(me, id)) >= C.LV ? 1 : 0]), c: Object.entries(C.CLUE).map(([id, c]) => [id, s.c?.includes(id) ? c.n : '', s.c?.includes(id) ? c.sum : c.at]),
    can: C.can(s, step()) ? 1 : 0, wait: s.g === dayKey() ? 1 : 0, k: s.k || 0, p: s.p || 0, e: s.e || 0, ...(s.p ? { back: C.BACK, d: (a.created || town.now()) - 13 * 864e5 } : {}), ...more,
  };
}
const play = (a, title, L, then, bg) => send(a, view(a, { ti: title, ...(bg ? { bg } : {}), L: L.map(([w, x]) => [w, x.replaceAll('{n}', a.name)]), then: then || '' }));
const HOUSE = 'บ้านที่ไม่มีใครพูดถึง';
function seaCase(a, m) {
  const s = own(a), id = String(m.id || ''), save = () => { a.sd = true; markMe(a); };
  if (m.op === 'case') return send(a, view(a));
  if (m.op === 'ask') {
    const A = Object.hasOwn(C.ASK, id) && C.ASK[id], n = A && seaFolk.find(q => q.sf === id); if (!A || n.away || areaId(a) !== 'sea' || dist(a, n) > 6) return toast(a, 'เดินไปหาเขาก่อนนะ', '🐚', false);
    if (B.level(B.pts(a.sea, id)) < C.LV) { toast(a, 'สนิทกันกว่านี้ก่อน ถึงจะยอมเล่า', '💞', false); return play(a, HOUSE, [[id, A.no]]); }
    n.hold = Math.max(n.hold || 0, town.now() + 30000); if (C.put(s, 'q', id)) { save(); stat(a, 'seaCase', 1); } return play(a, `${n.name}เล่า`, A.L, 'case');
  }
  if (m.op === 'look') {
    const c = Object.hasOwn(C.CLUE, id) && C.CLUE[id]; if (!c || step() < C.STEP || !at(a, id)) return; if (C.put(s, 'c', id)) save(); return play(a, c.n, c.L, 'case');
  }
  if (m.op === 'guess') {
    if (!C.can(s, step()) || areaId(a) !== 'sea' || !Object.hasOwn(C.ASK, id) || !Object.hasOwn(C.CLUE, String(m.c))) return send(a, view(a)); const r = C.guess(s, id, String(m.c), dayKey());
    if (r === 'wait') return toast(a, 'วันนี้ถามผิดคนไปแล้ว พรุ่งนี้ค่อยลองใหม่', '🕯️', false); save(); if (r === 'ok') stat(a, 'seaKey', 1);
    return play(a, HOUSE, r === 'ok' ? C.TRUTH : r === 'weak' ? C.WEAK[m.c] : C.WRONG[id], 'case');
  }
  if (m.op === 'enter') {
    if (!at(a, 'door') || step() < C.STEP) return; if (!s.k) return play(a, HOUSE, C.SHUT, 'case'); if (!s.p) { s.p = 1; save(); return play(a, HOUSE, C.ROOM, 'photo', 'sv_room'); } return send(a, view(a, { then: 'photo' }));
  }
  if (m.op === 'hood') {
    if (!at(a, 'hood')) return; const k = C.stage(s, step()); if (k === 'last') { s.e = 1; a.sea.p = (a.sea.p || 0) + C.PAY; seaKeep(a, 'sea_photo'); save(); stat(a, 'seaEnd', 1); return play(a, 'คนบนเรือ', C.HOOD.last, 'end'); }
    return play(a, 'คนบนเรือ', C.HOOD[k], s.q?.length && !s.e ? 'case' : '');
  }
}
const seaAfter = (a, id) => a.sea?.s?.e ? C.AFTER[id] : '', seaAsk = (a, id) => !a.sea?.s?.q?.includes(id);
return {
  seaAfter, seaAsk, seaCase,
};
};
