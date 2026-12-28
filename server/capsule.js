'use strict';
// 📮 the time capsule of New Year 2570 (28 Dec, user ask): letters to yourself and to friends, buried by the fountain at midnight on 31 December, opened from 31 January 19:00.
// Plain rules. A letter stays with whoever wrote it (a.cap), what waits for a friend is looked up from there. Design: docs/design/capsule.md · glue town_capsule.js · page public/capsuleview.js · test capsule.test.js
const T = { shut: Date.parse('2027-01-01T00:00:00+07:00'), open: Date.parse('2027-01-31T19:00:00+07:00') };
const LEN = 300, FRIENDS = 3;
const phase = t => t < T.shut ? 'write' : t < T.open ? 'shut' : 'open';
// put a letter in, change it, or take it out again (no text). to = '' for yourself, else { l: login, n: name } → { ok } or { err: what to tell them }
function put(a, to, text, t, snap) {
  if (phase(t) !== 'write') return { err: 'ฝังแคปซูลไปแล้ว เปิดไม่ได้จนกว่าจะถึงวัน' };
  const c = a.cap || (a.cap = {});   // save-ok (made only when there is none yet)
  if (!to) { if (text) c.me = { x: text, t, s: snap }; else delete c.me; return { ok: 1 }; }
  const L = c.fr || [], i = L.findIndex(x => x.to === to.l);
  if (!text) { if (i >= 0) L.splice(i, 1); } else if (i >= 0) L[i] = { ...L[i], x: text, t }; else if (L.length >= FRIENDS) return { err: `ฝากถึงเพื่อนได้ ${FRIENDS} คน` }; else L.push({ to: to.l, n: to.n, x: text, t });
  c.fr = L; return { ok: 1 };
}
// everything in the capsule by who it is for: login → [{ from: account, x, t }]
function box(P) {
  const M = new Map(); let n = 0;
  for (const a of P) { if (a.ban) continue; if (a.cap?.me) n++; for (const l of a.cap?.fr || []) { n++; if (!M.has(l.to)) M.set(l.to, []); M.get(l.to).push({ from: a, x: l.x, t: l.t }); } }
  return { M, n };
}
// one line for the phone of somebody who is away (19:00): the last evening to write, or the day it opens. n = letters waiting for them
function nudge(a, t, n) {
  if (t < T.shut && T.shut - t < 864e5 && !a.cap?.me) return { t: '📮 คืนนี้ฝังแคปซูลเวลา', b: 'เขียนถึงตัวเองในอีก 1 เดือน ก่อนเที่ยงคืนที่ลานน้ำพุ' };
  if (t >= T.open && n && !a.cap?.op) { const d = Math.floor((t - T.open) / 864e5); if (d === 0 || d === 3 || d === 14) return { t: `📮 จดหมาย ${n} ฉบับในแคปซูลเปิดได้แล้ว`, b: a.cap?.me ? 'มีฉบับที่คุณเขียนถึงตัวเองเมื่อปีใหม่ด้วย' : 'มีคนเขียนถึงคุณไว้เมื่อปีใหม่' }; }
  return null;
}
module.exports = { T, LEN, FRIENDS, phase, put, box, nudge };
