'use strict';
// 🔨 warehouse auction (merchants): a lot comes up, the player and 3 rival bidders each hand in one sealed bid.
// The highest wins and pays it; the house buys the lot back at its true value. Rules only; index.js pays, toasts, sends.
const BOTS = [['เสี่ยเฮง', 'ใจถึง', .82, 1.08], ['เจ๊หมวย', 'เขี้ยว', .62, .92], ['ลุงชาญ', 'ระวังตัว', .55, .88], ['คุณหญิงมาลี', 'รวยแต่ไม่รู้ราคา', .6, 1.2], ['เฮียหมง', 'นักเก็ง', .7, 1.02], ['พี่บอย', 'มือใหม่', .45, 1.15]];   // [name, style, low, high × true value]
const LOTS = [['ลังสินค้าจากโกดังปิดกิจการ', '📦', 'goods'], ['ของสดล็อตใหญ่จากสหกรณ์', '🧺', 'crop'], ['ปลาจากเรือประมงเช้านี้', '🐟', 'fish'], ['อาหารเหลือจากงานเลี้ยง', '🍱', 'meal'], ['กล่องปริศนาของสะสม', '🎁', 'mix']];
const COND = [['ดีมาก', 1.15], ['ดี', 1], ['พอใช้', .85], ['มีตำหนิ', .65]];
const ERR = [.3, .22, .15, .09];   // the appraiser's range by merchant tier (better tier = tighter guess)
const r10 = v => Math.round(v / 10) * 10;
// a new lot. ITEMS = D.ITEMS, mult(id) = market price multiplier, tier = merchant tier 0..3, t = now
function lot(ITEMS, mult, tier, t, r = Math.random) {
  const pick = a => a[Math.floor(r() * a.length)], rint = (a, b) => a + Math.floor(r() * (b - a + 1)), rnd = (a, b) => a + r() * (b - a);
  const [name, icon, kind] = pick(LOTS), pool = Object.entries(ITEMS).filter(([, it]) => it.base >= 6 && (kind === 'mix' || it.kind === kind));
  const n = kind === 'mix' ? rint(2, 4) : rint(1, 3), items = {};
  for (let i = 0; i < n; i++) { const [id, it] = pick(pool); items[id] = (items[id] || 0) + Math.max(1, Math.round(rnd(1, 12) * Math.min(1, 300 / it.base))); }
  const [cond, cm] = pick(COND);
  const real = Math.max(50, r10(Object.entries(items).reduce((s, [id, q]) => s + ITEMS[id].base * q * mult(id), 0) * cm));
  const err = ERR[tier], c0 = real * rnd(1 - err * .6, 1 + err * .6);
  const bots = [...BOTS].sort(() => r() - .5).slice(0, 3).map(([bn, style, lo, hi]) => ({ name: bn, style, bid: r10(real * rnd(lo, hi)), at: t + rint(3000, 17000) }));
  return { stage: 'bid', name, icon, items, cond, real, lo: r10(c0 * (1 - err)), hi: r10(c0 * (1 + err)), t0: t, until: t + 20000, bots, my: 0 };
}
// close the bidding: highest bid wins (earlier bid on a tie; the player's counts as first). Sets c.stage/result/win, returns the winner
function close(c, me) {
  const all = [...c.bots.map(b => ({ name: b.name, bid: b.bid, at: b.at })), ...(c.my ? [{ name: me, bid: c.my, at: 0, me: 1 }] : [])].sort((x, y) => y.bid - x.bid || x.at - y.at);
  c.stage = 'done'; c.result = all.map(x => [x.name, x.bid, x.me ? 1 : 0]); c.win = all[0].name;
  return all[0];
}
// 💰 daily profit cap (user-set 17 Dec): huge lots could print money for rich players. a.aucD = { d, p } profit today.
const DAY_CAP = 30000;
const todayProfit = (a, day) => a.aucD && a.aucD.d === day ? a.aucD.p : 0;
// what the house pays back for a won lot: the true value, but today's profit never goes past DAY_CAP. Records the profit.
function payout(a, c, bid, day) {
  const p0 = todayProfit(a, day), net = c.real - bid, room = Math.max(0, DAY_CAP - p0);
  const got = net > room ? room : net;   // losses are never capped
  a.aucD = { d: day, p: p0 + Math.max(0, got) };
  return { pay: bid + got, net: got, capped: net > room };
}
module.exports = { BOTS, LOTS, COND, ERR, DAY_CAP, lot, close, todayProfit, payout };
