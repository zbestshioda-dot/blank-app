'use strict';
// 🎣 fishing timing + fight numbers. The fight is a green bar (20 Dec): hold = the green box rises, let go = it falls; keep
// the fish inside it and the catch meter fills, let it slip out and the meter drains (empty = the fish gets away).
// r = the rod (zone = bite window, bar = green box size), lv = fishing level, f1 = a newcomer's first fish (stays easy)
const win = (r, lv, f1) => Math.round((1300 + r.zone * 2500 + 30 * lv) * (f1 ? 3 : 1));   // ms to strike once the float goes under
const POW = [.1, .17, .34, .5, .66, .78, .95];   // how wild the fish swims, by rarity (0 junk … 5 legend, 6 หิมพานต์)
const HARD = { fill: 1.3, drain: 2.4, reel: .3 };   // ★6 (23 Dec, "very, very hard"): the meter runs out fast, the reel helps a third as much. Simulated wins: gold rod about 1 in 10, dragon rod 1 in 6, dragon rod with a middling reel 1 in 2, with the best reel 4 in 5; never on a cheap rod
const FILL = .22, DRAIN = .12, START = .35;   // catch meter per second inside / outside the box; where it starts
// rar = rarity, base = its price, easy = the newcomer's guaranteed fish, reel = the upgraded reel's bonus (0 … .9):
// the reel fills the meter faster and slows the drain
function fight(r, lv, rar, base, easy, seed, reel = 0) {
  const k = Math.min(rar, 6), H = k === 6 && !easy ? HARD : null, pow = easy ? .1 : H ? POW[6] : rar ? Math.min(.82, Math.max(.1, POW[k] + (base >= 1500 ? .04 : 0))) : .1;
  if (H) reel *= H.reel;
  const bar = Math.min(.7, (r.bar || .25) + (easy ? .15 : 0) + .002 * Math.min(50, lv));
  const fill = FILL * (1 + reel) * (H ? H.fill : 1), drain = DRAIN * (1 + pow * .5) * (1 - reel) * (H ? H.drain : 1);
  const min = easy ? 300 : Math.round((1 - START) / fill * 1000 * .75);   // the server refuses a catch faster than 3/4 of a perfect play
  return { pow: +pow.toFixed(2), bar: +bar.toFixed(3), fill: +fill.toFixed(3), drain: +drain.toFixed(3), start: START, seed, min };
}
// why the fish got away (the client says which); 'cancel' = the player put the rod away (Esc)
const LOSE = { run: '🐟 ปลาหลุดกรอบเขียวนานไป หนีไปแล้ว', snap: '💥 สายขาด!', slack: '〰️ เบ็ดหลุดจากปากปลา', miss: '💦 ปลาดิ้นหลุดไปแล้ว', cancel: '🎣 เก็บเบ็ดแล้ว' };
const loseMsg = why => (Object.hasOwn(LOSE, why) && LOSE[why]) || 'ปลาหลุดไปแล้ว';
module.exports = { win, fight, loseMsg };
