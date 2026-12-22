'use strict';
// 🎱 The gacha machine (user-set 22 Dec): what is inside, how often, the sure prize, ⭐ for doubles.
// Plain rules; index.js takes the 💎, hands the things over and saves. Chances are shown to players from TABLE: never change a prize anywhere else.
// 💎 only go in: nothing in here gives 💎 back, and the dear things (gold prizes, eggs, shards, tickets) cannot be sold or traded. Keep it so when adding prizes.
const COST = 30, COST10 = 270;     // 💎 for 1 / for 10
const SURE = 60;                   // no gold for 59 in a row → the 60th is gold
const STARS = 100, TOP = 150, DOUBLE = 50, DOUBLE2 = 15;    // ⭐ for a gold prize of your choice (the top prize is dearer) · ⭐ you get instead of a gold prize / an outfit of the second row you already have
// the big ones, in the order they are shown. Never the admins' own outfits, never anything that flies you about (user, 22 Dec). The first is the top prize (server/fly.js: angel wings, for show), the second the dearest outfit in the shop (its own effect: public/maskfx.js); the four space pets are sold nowhere; the rest are the dearest 💎 things in the shops
const BIG = ['w:angel', 'o:smilemask', 'p:spacecat', 'p:robodog', 'p:moonjelly', 'p:alienblob', 'o:kitsune', 'p:rainbowunicorn', 'p:phoenix', 'p:kirin', 'p:icedragon'];
const SECOND = ['o:bearkid', 'o:redcoat', 'o:sailor', 'o:mintkid'];   // the second row (user, 22 Dec): outfits the fashion shop also sells for 💎, 12 times as likely as a big one
// k: w:wings o:outfit p:pet v:vehicle i:item, m = LC, s = ⭐ · n how many · c capsule 0 grey 1 navy 2 purple 3 gold · w chances in 1,000 (they add up to 1,000) · st its price in ⭐ (gold only) · dup: you can have it only once, ⭐ instead of a second one
const PRIZES = [
  ...BIG.map((k, i) => ({ k, n: 1, c: 3, w: 1, st: i ? STARS : TOP, dup: DOUBLE })),
  ...SECOND.map(k => ({ k, n: 1, c: 2, w: 12, dup: DOUBLE2 })), { k: 'i:petegg3', n: 1, c: 2, w: 22 }, { k: 'm', n: 50000, c: 2, w: 15 }, { k: 's', n: 10, c: 2, w: 30 },
  { k: 'i:petegg2', n: 1, c: 1, w: 80 }, { k: 'm', n: 10000, c: 1, w: 70 }, { k: 'i:gticket', n: 1, c: 1, w: 50 }, { k: 'i:gshard', n: 2, c: 1, w: 50 }, { k: 's', n: 3, c: 1, w: 50 },
  { k: 'm', n: 3000, c: 0, w: 170 }, { k: 'i:drink', n: 2, c: 0, w: 134 }, { k: 'i:crystal', n: 5, c: 0, w: 100 }, { k: 's', n: 1, c: 0, w: 170 },
];
const GOLD = PRIZES.filter(p => p.c === 3), ONCE = PRIZES.filter(p => p.dup).map(p => p.k), G1 = GOLD.reduce((t, p) => t + p.w, 0) / 1000;
const TABLE = { cost: COST, cost10: COST10, sure: SURE, stars: STARS, avg: Math.round((1 - (1 - G1) ** SURE) / G1), prizes: PRIZES };   // avg = spins per gold prize, the sure one counted in
// saved on the player (a.gc): p spins since the last gold · n spins ever · s ⭐ · w one-time prizes (gold, outfits) that came from here · h the last 30 [time, prize, how many, ⭐ instead] · l the letter with the free ticket went out · o has opened the window once
const state = g => ({ p: 0, n: 0, s: 0, w: [], h: [], ...g });
const draw = r => PRIZES.find(p => (r -= p.w) < 0);
const note = (g, t, r) => { g.h.unshift([t, r.k, r.n, r.d || 0]); g.h.length = Math.min(g.h.length, 30); };
// n spins: own(k) = the player already has it, rnd(n) = a whole number 0…n-1 (crypto on the server). Changes g; returns the capsules in the order they fell.
function pull(g, n, own, rnd, t) {
  const out = [], now = new Set();
  for (let i = 0; i < n; i++) {
    g.n++; g.p++;
    const p = g.p >= SURE ? GOLD[rnd(GOLD.length)] : draw(rnd(1000)), r = { k: p.k, n: p.n, c: p.c };
    if (p.c === 3) g.p = 0;
    if (p.dup) { if (own(p.k) || now.has(p.k)) { r.d = p.dup; g.s += p.dup; } else { now.add(p.k); g.w.push(p.k); } }
    else if (p.k === 's') g.s += p.n;
    out.push(r); note(g, t, r);
  }
  return out;
}
// ⭐ → the gold prize you choose
function swap(g, k, own, t) {
  const p = GOLD.find(x => x.k === k); if (!p) return { err: 'ไม่มีของชิ้นนี้ในตู้' };
  if (own(k)) return { err: 'มีชิ้นนี้อยู่แล้ว' };
  if (g.s < p.st) return { err: `ดาวไม่พอ ต้องใช้ ⭐${p.st} (มี ⭐${g.s})` };
  g.s -= p.st; g.w.push(k); const r = { k, n: 1, c: 3 }; note(g, t, r); return r;
}
// 🎟️ the opening: one free ticket for every account, by letter, once (a.gc.l). Guests cannot spin; an account made later gets it from its second day on: the first one is full enough
const LETTER = '🎱 ตู้กาชาเปิดแล้ว!\n\nแถมตั๋วหมุนฟรีให้คุณ 1 ใบ กดปุ่มด้านล่าง รับตั๋วแล้วไปหมุนได้เลย\n\nรางวัลใหญ่สุดคือปีกนางฟ้า และยังมีชุดหน้ากากยิ้มกับสัตว์เลี้ยงอวกาศด้วย โอกาสได้ของแต่ละชิ้นดูได้ที่หน้าตู้';
const letterDue = (a, t) => !a.guest && !a.gc?.l && t - (a.created || 0) >= 864e5;
module.exports = { LETTER, letterDue, COST, COST10, SURE, STARS, TOP, DOUBLE, DOUBLE2, PRIZES, GOLD, ONCE, TABLE, state, pull, swap };
