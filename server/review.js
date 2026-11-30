'use strict';
// 📝 admin reviews: the admin asks one question ("how is the new home decorating?"), players vote 1–4, everyone sees the bars
const LABELS = ['😞 ไม่ชอบ', '😐 เฉยๆ', '🙂 ดี', '😍 ดีมาก'];   // 1..4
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
function tally(p) {
  const c = [0, 0, 0, 0]; for (const n of Object.values(p.v || {})) if (n >= 1 && n <= 4) c[n - 1]++;
  const total = c.reduce((s, x) => s + x, 0);
  return { c, total, avg: total ? +(c.reduce((s, x, i) => s + x * (i + 1), 0) / total).toFixed(2) : 0 };
}
// the newest open poll this player has not voted on yet (shown as a pop-up)
const pending = (list, login) => [...list].reverse().find(p => p.open && !(login in p.v)) || null;
// what a player sees: the question, their vote and the result bars
const view = (p, login) => ({ id: p.id, q: p.q, open: p.open, mine: p.v[login] || 0, ...tally(p) });

module.exports = { LABELS, make, vote, tally, pending, view };
