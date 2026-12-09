'use strict';
// 🏠 gang HQ on the town map: the boss picks one of 6 buildings (public/assets/gang_hq.webp) and puts it on free ground
// inside a district the gang holds. It costs the gang bank once, then an upkeep every night at 22:00; no money for the
// upkeep or the district lost = the HQ is taken down. Its 6x3 base turns solid; roads, water, buildings, piers and
// doors/NPC spots are off limits; grass, sand, paths, plazas and decorations (trees, benches...) may be built over.
const HQ = {
  styles: ['🐯 บ้านเสือแดง', '🛵 อู่ซิ่ง', '🐉 ท่ามังกร', '🎮 เกมเซ็นเตอร์', '👑 คลับราชา', '🪷 คาเฟ่ดอกบัว'],
  w: 6, h: 3, cost: 50000, upkeep: 3000,
  ok: '.cskogT',   // tiles a base may cover
};
// the solid base of an HQ (or one at tx, ty), as [x0, y0, x1, y1] inclusive tiles
const rect = (tx, ty) => [tx, ty, tx + HQ.w - 1, ty + HQ.h - 1];
const near = (a, b, gap) => a[0] - gap <= b[2] && b[0] - gap <= a[2] && a[1] - gap <= b[3] && b[1] - gap <= a[3];
// why a base can't go at tx, ty (null = it can). tiles: rows of map chars; spots: [{ x, y }] doors/NPCs;
// others: [[x0, y0, x1, y1]] other HQs; mine(x, y): is this point in a district my gang holds
function why(tiles, tx, ty, spots, others, mine) {
  const r = rect(tx, ty);
  for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) {
    if (!HQ.ok.includes(tiles[y]?.[x] ?? '#')) return 'ทับถนน น้ำ หรืออาคาร';
    if (!mine(x + .5, y + .5)) return 'ต้องอยู่ในย่านที่แก๊งยึดได้';
  }
  if (spots.some(s => s.x >= r[0] - 1 && s.x < r[2] + 2 && s.y >= r[1] - 1 && s.y < r[3] + 3)) return 'ทับประตูหรือจุดสำคัญ';
  if (others.some(o => near(r, o, 1))) return 'ชิดฐานแก๊งอื่นเกินไป';
  return null;
}
// where you step out of an HQ: in front of its door, or the nearest free spot there (a rock or tree on that spot wedged players in)
function exitAt(tx, ty, blocked) {
  const x0 = tx + HQ.w / 2, y0 = ty + HQ.h + 1, c = [];
  for (let dy = -.5; dy <= 4; dy += .5) for (let dx = -4; dx <= 4; dx += .5) c.push([x0 + dx, y0 + dy, Math.hypot(dx, dy)]);
  const f = c.sort((p, q) => p[2] - q[2]).find(([x, y]) => !blocked(x, y));
  return f ? { x: f[0], y: f[1] } : null;
}
module.exports = { HQ, rect, why, exitAt };
