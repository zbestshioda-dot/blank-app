'use strict';
// 📝 admin reviews: the admin asks one question ("how is the new home decorating?"), players vote 1–4, everyone sees the bars; they may type an answer too (admins only read those)
const LABELS = ['😞 ไม่ชอบ', '😐 เฉยๆ', '🙂 ดี', '😍 ดีมาก'];   // 1..4
const SAY = 300, SAYS = 1000;   // letters in one answer, answers kept per question
const MAX = 20;   // polls kept (oldest dropped)

// a new open poll; returns it or an error string
function make(list, q, id, t) {
  q = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (q.length < 3) return 'พิมพ์คำถามอย่างน้อย 3 ตัวอักษร';
  const p = { id, q, t, open: true, v: {} };
  list.push(p); while (list.length > MAX) list.shift();
  return p;
}
// one vote per account (a later vote replaces the earlier one while the poll is open); '' = ok
function vote(p, login, n) {
  if (!p) return 'ไม่พบโพลนี้แล้ว';
  if (!p.open) return 'โพลนี้ปิดโหวตแล้ว';
  n = Math.floor(+n); if (!(n >= 1 && n <= 4)) return 'เลือก 1–4';
  p.v[login] = n; return '';
}
// a typed answer, with or without a vote (one per account: a later one replaces it); '' = ok
function answer(p, who, m, t) {
  if (!p) return 'ไม่พบคำถามนี้แล้ว';
  if (!p.open) return 'คำถามนี้ปิดแล้ว';
  const s = typeof m.s === 'string' ? m.s.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, SAY) : '', n = Math.floor(+m.n) || 0;
  if (!s && !n) return 'เลือกหน้า หรือพิมพ์ก่อนส่ง';
  if (n) { const e = vote(p, who.l, n); if (e) return e; }
  if (s) { p.x = p.x || {}; if (!Object.hasOwn(p.x, who.l) && Object.keys(p.x).length >= SAYS) return 'คำตอบเต็มแล้ว ขอบคุณนะ'; p.x[who.l] = { s, t, n: who.n }; }
  return '';
}
function tally(p) {
  const c = [0, 0, 0, 0]; for (const n of Object.values(p.v || {})) if (n >= 1 && n <= 4) c[n - 1]++;
  const total = c.reduce((s, x) => s + x, 0);
  return { c, total, avg: total ? +(c.reduce((s, x, i) => s + x * (i + 1), 0) / total).toFixed(2) : 0 };
}
// the newest open poll this player has not voted on yet (shown as a pop-up)
const pending = (list, login) => [...list].reverse().find(p => p.open && !Object.hasOwn(p.v, login) && !Object.hasOwn(p.x || {}, login)) || null;
// what a player sees: the question, their vote and the result bars
const view = (p, login) => ({ id: p.id, q: p.q, open: p.open, mine: p.v[login] || 0, say: p.x?.[login]?.s || '', ...tally(p) });
// what an admin sees on top of that: every typed answer, newest first
const full = (p, login) => ({ ...view(p, login), says: Object.entries(p.x || {}).map(([l, x]) => ({ l, n: x.n, s: x.s, t: x.t, v: p.v[l] || 0 })).sort((a, b) => b.t - a.t) });

module.exports = { LABELS, make, vote, answer, tally, pending, view, full };
