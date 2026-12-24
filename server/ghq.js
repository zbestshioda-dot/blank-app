'use strict';
// 🏠 gang HQ on the town map: the boss picks one of 6 buildings (public/assets/gang_hq.webp) and puts it on one of the town's
// lots (GHQ_LOTS in townplan.js, any of them while the gang holds a district) or on free ground inside a district the gang
// holds. It costs the gang bank once, then an upkeep every night at 22:00; no money for the upkeep or the gang's last
// district lost = the HQ is taken down. Its 6x3 base turns solid; roads, water, buildings, piers and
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
// 🗺️ the town map can change under an HQ (server/townplan.js): one that no longer stands on free ground moves to the nearest free
// lawn of its own district, it is never taken down. tiles = the bare map (no HQ put down yet); others = the other HQs' rects;
// here(x, y): is this point in its district. Returns the new [tx, ty], or null when it stays where it is.
function refit(tiles, h, spots, others, here) {
  const r = rect(h.tx, h.ty); let ok = !others.some(o => near(r, o, 0)) && !spots.some(s => s.x >= r[0] && s.x < r[2] + 1 && s.y >= r[1] && s.y < r[3] + 2);
  for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) ok = ok && HQ.ok.includes(tiles[y]?.[x] ?? '#');
  if (ok) return null;
  const c = [];
  for (let y = 0; y < tiles.length - HQ.h; y++) for (let x = 0; x <= tiles[y].length - HQ.w; x++) if (here(x + HQ.w / 2, y + HQ.h / 2)) c.push([x, y, Math.hypot(x - h.tx, y - h.ty)]);
  c.sort((a, b) => a[2] - b[2]);
  const lawn = ([x, y]) => { for (let j = 0; j <= HQ.h; j++) for (let i = 0; i < HQ.w; i++) if (tiles[y + j]?.[x + i] !== '.') return false; return true; }, free = ([x, y]) => !why(tiles, x, y, spots, others, here);
  const f = c.find(p => lawn(p) && free(p)) || c.find(free);
  return f ? [f[0], f[1]] : null;
}
// 🗺️ the district an HQ counts for: its own while the gang still holds that one, else another one the gang holds; null = the gang
// holds none any more, the house comes down (until 23 Dec it came down with its own district, though the gang had just won another)
const home = (hold, gid, did) => hold[did] === gid ? did : Object.keys(hold).find(d => hold[d] === gid) || null;
// ↩️ a gang that had a house (wh = the warehouse every house brings) and has none now: it may build again free of charge, once
const lost = (g, wh) => !g.hq && !g.hqf && !!g.gd?.includes(wh);
module.exports = { HQ, rect, why, exitAt, refit, home, lost };
