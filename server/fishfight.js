'use strict';
// 🎣 fishing timing + fight numbers (moved out of index.js 20 Dec; made harder: a shorter bite, longer fights, heavier fish)
// r = the rod (zone = how forgiving it is), lv = fishing level, f1 = a newcomer's first fish (stays easy)
const win = (r, lv, f1) => Math.round((1300 + r.zone * 2500 + 30 * lv) * (f1 ? 3 : 1));   // ms to strike once the float goes under
const POW = [.1, .17, .34, .5, .66, .78], MIN = [.8, 1, 2, 3.4, 5, 7];
// rar = the fish's rarity (0 = junk), base = its price; easy = the newcomer's guaranteed fish
function fight(r, lv, rar, base, easy, seed) {
  const k = Math.min(rar, 5), pow = easy ? .1 : rar ? Math.min(.82, Math.max(.1, POW[k] + (base >= 1500 ? .04 : 0))) : .1;   // the rarer the fish, the harder it fights
  const min = Math.round((easy ? .5 : MIN[k]) * 1000);
  return { pow: +pow.toFixed(2), str: +(1 + (r.zone - .2) * 2.6 + .02 * lv).toFixed(2), land: Math.round(700 + r.zone * 1000), seed, min };
}
// why the fish got away (the client says which); 'cancel' = the player put the rod away (Esc)
const LOSE = { snap: '💥 สายขาด! ดึงตอนปลากำลังสู้แรงเกินไป', run: '🐟 ปลาลากสายออกไปไกลจนหลุด', slack: '〰️ สายหย่อนนานไป เบ็ดหลุดจากปากปลา', miss: '💦 ยกไม่ทันจังหวะ ปลาดิ้นหลุดไปแล้ว', cancel: '🎣 เก็บเบ็ดแล้ว' };
const loseMsg = why => (Object.hasOwn(LOSE, why) && LOSE[why]) || 'ปลาหลุดไปแล้ว';
module.exports = { win, fight, loseMsg };
