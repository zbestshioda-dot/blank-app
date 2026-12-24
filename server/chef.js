'use strict';
// 👨‍🍳 chef career (17 Dec): cook's fee by how hard the dish is, the customer order board, ⭐ stars + chef of the week.
// Rules only (plain functions); index.js does the toasts, sends and saving.
const BASE = 72, PER_STEP = 36;                    // a 1-ingredient, 1-step dish keeps the old flat fee (72)
const steps = r => Object.keys(r.in).length + Object.values(r.ops || {}).reduce((s, o) => s + o.length, 0);
const margin = r => Math.max(BASE, PER_STEP * steps(r));

// what the market pays a chef: ingredients + the fee, never under the dish's market price (a player, 24 Dec: "cheaper than the sign"); the job level counts on the fee only
const worth = (r, cost, base) => Math.max(cost + margin(r), base);
const lvBonus = (fee, total, n, mul) => (mul - 1) * Math.min(total, fee * n);

// (food buffs live in server/buffs.js: each dish already gives one or two)

// 📋 three customer orders at a time; each wants one dish within 20 min and pays an extra cook's fee when served
const ORDERS = 3, ORDER_MS = 20 * 60e3;
function orders(a, recipes, t, rnd = Math.random) {
  const pool = recipes.filter(r => !r.catch);
  const keep = (a.kord || []).filter(o => o.until > t && pool.some(r => r.id === o.rid));
  for (let i = 0; keep.length < ORDERS && i < 30; i++) { const rid = pool[Math.floor(rnd() * pool.length)].id; if (!keep.some(o => o.rid === rid) || pool.length < ORDERS) keep.push({ rid, until: t + ORDER_MS }); }   // three different dishes
  a.kord = keep; return keep;
}
function fill(a, rid, t) { const i = (a.kord || []).findIndex(o => o.rid === rid && o.until > t); if (i < 0) return false; a.kord.splice(i, 1); return true; }

// ⭐ stars per served order: fast and nothing burnt = 3
const stars = (left, burnt) => left > .5 && !burnt ? 3 : left > .25 ? 2 : 1;
function addStars(a, s, wk) { if (!a.kst || a.kst.w !== wk) a.kst = { w: wk, s: 0 }; a.kst.s += s; }
const weekStars = (a, wk) => a.kst && a.kst.w === wk ? a.kst.s : 0;
const board = (accts, wk, n = 5) => accts.filter(a => weekStars(a, wk) > 0).sort((x, y) => y.kst.s - x.kst.s).slice(0, n).map(a => [a.name, a.kst.s]);
const PRIZE = [60, 30, 15];                         // 💎 gems for last week's top 3; #1 is chef of the week for 7 days
function weekly(accts, wk) {
  const due = accts.filter(a => a.kst && !a.kst.paid && a.kst.w < wk && a.kst.s > 0); due.forEach(a => { a.kst.paid = 1; });
  return due.sort((x, y) => y.kst.s - x.kst.s).slice(0, 3).map((a, i) => ({ a, s: a.kst.s, rank: i + 1 }));
}
module.exports = { BASE, steps, margin, worth, lvBonus, ORDERS, ORDER_MS, orders, fill, stars, addStars, weekStars, board, PRIZE, weekly };
