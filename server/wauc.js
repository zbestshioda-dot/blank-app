'use strict';
// 🔨 warehouse auction (merchants): a lot comes up, the player and 3 rival bidders each hand in one sealed bid.
// The highest wins and pays it; the house buys the lot back at its true value. Rules only; index.js pays, toasts, sends.
const BOTS = [['เสี่ยเฮง', 'ใจถึง', .82, 1.08], ['เจ๊หมวย', 'เขี้ยว', .62, .92], ['ลุงชาญ', 'ระวังตัว', .55, .88], ['คุณหญิงมาลี', 'รวยแต่ไม่รู้ราคา', .6, 1.2], ['เฮียหมง', 'นักเก็ง', .7, 1.02], ['พี่บอย', 'มือใหม่', .45, 1.15]];   // [name, style, low, high × true value]
const LOTS = [['ลังสินค้าจากโกดังปิดกิจการ', '📦', 'goods'], ['ของสดล็อตใหญ่จากสหกรณ์', '🧺', 'crop'], ['ปลาจากเรือประมงเช้านี้', '🐟', 'fish'], ['อาหารเหลือจากงานเลี้ยง', '🍱', 'meal'], ['กล่องปริศนาของสะสม', '🎁', 'mix']];
const COND = [['ดีมาก', 1.15], ['ดี', 1], ['พอใช้', .85], ['มีตำหนิ', .65]];
const ERR = [.3, .22, .15, .09];   // the appraiser's range by merchant tier (better tier = tighter guess)
const r10 = v => Math.round(v / 10) * 10;
const OFF = .6;   // how far off the middle of the appraiser's range may be (share of ERR)
// 🛡️ the highest bid that can never lose money, worked out from the range the player sees (selling back at the lowest possible true value)
const safe = (lo, hi) => { const mid = (lo + hi) / 2, err = (hi - lo) / Math.max(1, hi + lo); return Math.max(10, Math.floor((mid - 5) / (1 + OFF * err) / 10) * 10); };
// a new lot. ITEMS = D.ITEMS, mult(id) = market price multiplier, tier = merchant tier 0..3, t = now
// secret: 🎯 the day's secret lot (user-set 17 Dec): a bigger lot and an appraiser within ±5%
function lot(ITEMS, mult, tier, t, r = Math.random, secret = false) {
  const pick = a => a[Math.floor(r() * a.length)], rint = (a, b) => a + Math.floor(r() * (b - a + 1)), rnd = (a, b) => a + r() * (b - a);
  const [name, icon, kind] = pick(LOTS), pool = Object.entries(ITEMS).filter(([, it]) => it.base >= 6 && (kind === 'mix' || it.kind === kind));
  const n = (kind === 'mix' ? rint(2, 4) : rint(1, 3)) + (secret ? 2 : 0), items = {};
  for (let i = 0; i < n; i++) { const [id, it] = pick(pool); items[id] = (items[id] || 0) + Math.max(1, Math.round(rnd(1, 12) * Math.min(1, 300 / it.base))); }
  const [cond, cm] = pick(COND);
  const real = Math.max(50, r10(Object.entries(items).reduce((s, [id, q]) => s + ITEMS[id].base * q * mult(id), 0) * cm));
  const err = secret ? .05 : ERR[tier], c0 = real * rnd(1 - err * OFF, 1 + err * OFF);
  const bots = [...BOTS].sort(() => r() - .5).slice(0, 3).map(([bn, style, lo, hi]) => ({ name: bn, style, bid: r10(real * rnd(lo, hi)), at: t + rint(3000, 17000) }));
  return { stage: 'bid', name: secret ? '🎯 ล็อตลับ: ' + name : name, icon, secret: secret ? 1 : 0, items, cond, real, lo: r10(c0 * (1 - err)), hi: r10(c0 * (1 + err)), t0: t, until: t + 20000, bots, my: 0 };
}
// close the bidding: highest bid wins (earlier bid on a tie; players count before the bots).
// others = the other real players bidding on the same shared lot: [{ name, bid, at }]. Every copy of a shared lot reaches the same winner.
function close(c, me, others = []) {
  const K = new Map(), P = x => (K.set(x, -1e15 + (x.at || 0)), x);   // player bids: before any bot, earlier first
  const all = [...c.bots.map(b => ({ name: b.name, bid: b.bid, at: b.at })), ...others.filter(o => o.bid > 0 && o.name !== me).map(o => P({ name: o.name, bid: o.bid, at: o.at || 0 })), ...(c.my ? [P({ name: me, bid: c.my, at: c.myAt || 0, me: 1 })] : [])]
    .sort((x, y) => y.bid - x.bid || (K.has(x) ? K.get(x) : x.at) - (K.has(y) ? K.get(y) : y.at));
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
module.exports = { safe, BOTS, LOTS, COND, ERR, DAY_CAP, lot, close, todayProfit, payout };
