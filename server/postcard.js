'use strict';
// 💌 a postcard to a friend who has been away for a week (29 Dec, docs/design/invites.md): ready-made words only, a link to send outside the game, and something to eat for both when the friend comes home. Plain rules, town_card.js is the glue.
// town.neigh.card = [{ id, a: who sent it, to: login, m: which words, p: which picture, t: sent, back: came home, seen }]
const DAY = 864e5, AWAY = 7 * DAY, WEEK = 3, AGAIN = 14 * DAY, WAIT = 3, KEEP = 30 * DAY, MAX = 400, FRONTS = 4;
const WORDS = ['คิดถึงนะ กลับมาเดินเล่นด้วยกันอีกไหม', 'เมืองมีของใหม่เยอะเลย อยากให้มาเห็น', 'สองทุ่มครึ่งทุกคืนมีวงชาบู เก็บที่นั่งไว้ให้แล้ว', 'บ้านยังอยู่ที่เดิมนะ ของก็อยู่ครบ', 'ไม่ต้องรีบ ว่างเมื่อไรแวะมาทักกันก็พอ', 'ขอให้ปีนี้เป็นปีที่ดี แล้วมาเล่นด้วยกันอีกนะ'];
const NEWYEAR = 5, words = t => { const d = new Date(t + 7 * 36e5), k = d.getUTCMonth() * 100 + d.getUTCDate(); return WORDS.map((_, i) => i).filter(i => i !== NEWYEAR || k >= 1125 || k <= 15); };   // the last one from 25 December to 15 January
const away = (o, t) => !!o && !o.ws && o.lastOff > 0 && t - o.lastOff >= AWAY;
const trim = (L, t) => { const N = L.filter(c => t - c.t < KEEP); return N.slice(-MAX); };
const left = (L, a, t) => Math.max(0, WEEK - L.filter(c => c.a === a && t - c.t < 7 * DAY).length);
const last = (L, a, to) => L.findLast(c => c.a === a && c.to === to);
function why(L, a, to, t) {
  if (!left(L, a, t)) return `ส่งได้สัปดาห์ละ ${WEEK} ใบ รอสัปดาห์หน้านะ`;
  const c = last(L, a, to); if (c && t - c.t < AGAIN) return 'ส่งหาคนนี้ไปแล้ว รอให้โปสการ์ดไปถึงก่อนนะ';
  return L.filter(x => x.to === to && !x.back).length >= WAIT ? 'มีเพื่อนส่งหาคนนี้หลายใบแล้ว' : '';
}
const make = (L, id, a, to, m, p, t) => { const c = { id, a, to, m, p, t }; L.push(c); return c; };
// the friend is in town again: every card that was waiting for them, once
const home = (L, to, t) => { const N = L.filter(c => c.to === to && !c.back); for (const c of N) c.back = t; return N; };
module.exports = { DAY, AWAY, WEEK, AGAIN, WAIT, KEEP, MAX, FRONTS, WORDS, words, away, trim, left, last, why, make, home };
