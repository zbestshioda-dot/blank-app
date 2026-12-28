'use strict';
// 🏡 home yards, gang HQ rooms. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ B, BUILDINGS, GATES, ROOMS, SPR, STATIONS, TREES, TREE_KINDS, grid, pathDown, rect, set }) => {
// ================================================================= home yards
// 28 Dec (user-set): the old 3 x 3 zones got two columns more on either side and a row behind the house: 28 zones, 7 x 4, the house in the middle column. The yards
// moved to the empty south of the map for it. What stands in a yard is saved from the corner of the OLD yard = (fx, fy) tiles inside the new one, so house, gate
// and every piece keep their place; a spot left of it or behind the house is below zero. Zone numbers: 0-8 as before, 9-14 right, 15-20 left, 21-27 behind.
// Every house stands in its own big private yard (Hay Day style): the door on the estate street leads into the yard,
// the house's own door in the yard leads inside. The middle column (house, lawn, gate) is open
// from the start and all others are unlocked one by one for a rising price. Owners plant vegetable fields and
// lay out their garden with the same placement tool as the furniture indoors (floor 9 = the yard).
const YARD = { fx: 20, fy: 8, w: 72, h: 34, zw: 10, zh: 8, cols: 7, rows: 4, n: 28, start: [1, 4, 7], price: [25000, 40000, 60000, 85000, 115000, 150000, 190000, 235000, 290000, 350000, 420000, 500000,
  525000, 550000, 575000, 600000, 625000, 650000, 675000, 700000, 725000, 750000, 775000, 800000, 825000] };
const zoneNo = (c, r) => !r ? 21 + c : c < 2 ? 17 - 3 * c + r : c > 4 ? 3 * c + r - 7 : c + 3 * r - 5;   // column 0-6, row 0-3 (0 = behind the house)
const zoneAt = z => { for (let r = 0; r < YARD.rows; r++) for (let c = 0; c < YARD.cols; c++) if (zoneNo(c, r) === z) return [c, r]; };
const yardAt = i => i < 30 ? [2 + (i % 3) * 73, 134 + Math.floor(i / 3) * 35] : [424 + (i % 2) * 73, 417 + Math.floor((i - 30) / 2) * 35];   // three abreast in the south-west, the last ones in the south-east
const YARDS = [];
for (const room of ROOMS.filter(r => r.rk === 'house' && !r.floor)) {
  const i = room.house, [x, y] = yardAt(i), ox = x + 1 + YARD.fx, oy = y + 1 + YARD.fy;
  const yard = { id: 'yard' + i, kind: 'map', yard: 1, house: i, name: `สวนบ้านเลขที่ ${i + 1}`, x, y, w: YARD.w, h: YARD.h, fx: YARD.fx, fy: YARD.fy };
  rect(x, y, YARD.w, YARD.h, '.');
  for (let k = 0; k < YARD.w; k++) { set(x + k, y, 'T'); set(x + k, y + YARD.h - 1, 'T'); }
  for (let k = 0; k < YARD.h; k++) { set(x, y + k, 'T'); set(x + YARD.w - 1, y + k, 'T'); }
  const hb = BUILDINGS.find(b => b.house === i), sp = SPR(hb.sprite), front = oy + 6;
  const b = B('yh' + i, hb.sprite, ox + 10 + Math.floor((10 - sp.w) / 2), front, { label: '', icon: '🏠', deco: true, area: yard.id, yhouse: i });
  rect(b.x, b.y, b.w, b.h, 'B');
  pathDown(b, y + YARD.h - 1);
  const cx = Math.floor(b.x + b.w / 2);
  rect(cx - 2, y + YARD.h - 1, 4, 1, 'c');                            // a gap in the hedge of trees for the gate
  const door = { x: b.x + b.w / 2, y: front + .6 };
  STATIONS.push({ id: 'ydoor' + i, type: 'door', to: room.id, label: 'เข้าบ้าน', icon: '🏠', x: door.x, y: door.y, r: 1.5, area: yard.id, house: i, bld: hb.id });
  room.outside = { x: door.x, y: front + 1.2 };                       // walking out of the house puts you in your yard
  yard.spawn = { x: cx, y: y + YARD.h - 3 };
  const street = STATIONS.find(t => t.id === 'door_' + hb.id);
  street.yspawn = yard.spawn;                                          // the estate-street door opens onto the yard
  GATES['yardout' + i] = { x: street.x, y: street.y + .6 };
  STATIONS.push({ id: 'ygate' + i, type: 'gate', to: 'yardout' + i, label: 'ออกไปถนนหมู่บ้าน', icon: '🏘️', x: cx, y: y + YARD.h - 1.7, r: 1.4, area: yard.id });
  for (let z = 0; z < YARD.n; z++) {
    if (YARD.start.includes(z)) continue; const [c, r] = zoneAt(z), zx = x + 1 + c * YARD.zw, zy = y + 1 + r * YARD.zh;   // you stand on the open side of the lock
    STATIONS.push({ id: `yzone${i}_${z}`, type: 'yzone', idx: i, z, label: 'ขยายพื้นที่สวน', icon: '🔓', x: !r ? zx + (c === 3 ? 1.5 : 5) : c < 3 ? zx + 10.9 : zx - .9, y: !r ? zy + 8.9 : zy + (r === 1 ? 7.2 : 4), r: 1.2, area: yard.id });
  }
  for (let ty = y; ty < y + YARD.h; ty++) for (let tx = x; tx < x + YARD.w; tx++) if (grid[ty][tx] === 'T') TREES.push([tx, ty, TREE_KINDS[(tx * 7 + ty * 13) % TREE_KINDS.length]]);
  YARDS.push(yard);
}
// which zone of a yard a spot (in tiles from the old corner, as pieces are saved) falls in
const yardZone = (x, y) => zoneNo(Math.max(0, Math.min(YARD.cols - 1, Math.floor((x + YARD.fx - 1) / YARD.zw))), Math.max(0, Math.min(YARD.rows - 1, Math.floor((y + YARD.fy - 1) / YARD.zh))));
const zoneNext = z => { const [c, r] = zoneAt(z); return z < 9 ? -1 : !r ? zoneNo(c, 1) : zoneNo(c < 3 ? c + 1 : c - 1, r); };   // a new zone opens after the one between it and the house (-1 = any time)
// 🏴 gang HQ insides (server/gdecor.js): one room + one garden per HQ slot, east of the home rooms (x 424+).
// Each slot is built at the Lv.10 size; the server walls off what the gang's house level hasn't opened yet
// (bottom-centred, so the door and the gates stay put). The gang's decor is stored on the gang (gang bank only).
const GHQ_N = 6, GHQ_ROOMS = [], GHQ_YARDS = [], GHQ_MAX = { room: [44, 26], yard: [50, 38] };
for (let k = 0; k < GHQ_N; k++) {
  const [YW, YH] = GHQ_MAX.yard, [RW, RH] = GHQ_MAX.room, x = 424 + (k % 3) * 51, y = 281 + Math.floor(k / 3) * 67;   // garden on top, room under it
  const yd = { id: 'gyard' + k, kind: 'map', gyard: 1, gs: k, name: 'สวนแก๊ง', x, y, w: YW, h: YH };
  rect(x, y, YW, YH, '.');
  for (let i = 0; i < YW; i++) { set(x + i, y, 'T'); set(x + i, y + YH - 1, 'T'); }
  for (let i = 0; i < YH; i++) { set(x, y + i, 'T'); set(x + YW - 1, y + i, 'T'); }
  for (let ty = y; ty < y + YH; ty++) for (let tx = x; tx < x + YW; tx++) if (grid[ty][tx] === 'T') TREES.push([tx, ty, TREE_KINDS[(tx * 7 + ty * 13) % TREE_KINDS.length]]);
  yd.spawn = { x: x + YW / 2, y: y + YH - 3 };
  const rx = x + 3, ry = y + YH + 1, mx = RW / 2;
  rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i'); rect(rx + mx - 1, ry + RH - 1, 2, 1, 'D');
  const room = { id: 'r_ghq' + k, kind: 'room', bld: 'ghq', rk: 'ghq', gs: k, label: 'ฐานแก๊ง', icon: '🏴', area: 'town', x: rx, y: ry, w: RW, h: RH,
    spawn: { x: rx + mx, y: ry + RH - 2.3 }, exit: { x: rx + mx, y: ry + RH - 0.5 }, outside: { x: 50, y: 36.6 }, doorPt: null, hours: null, furniture: [] };
  ROOMS.push(room); GHQ_ROOMS.push(room); GHQ_YARDS.push(yd);
  GATES['ghqg' + k] = yd.spawn; GATES['ghqr' + k] = { x: rx + mx + 10, y: ry + RH - 2.3 };   // inside the Lv.1 part (26 wide, centred)
  STATIONS.push({ id: 'exit_ghq' + k, type: 'exit', room: room.id, label: 'ออกนอกอาคาร', icon: '🚪', x: rx + mx, y: ry + RH - 0.55, r: 1.2 });
  STATIONS.push({ id: 'ghqg' + k, type: 'gate', to: 'ghqg' + k, label: 'ไปสวนแก๊ง', icon: '🌳', x: rx + mx + 10.5, y: ry + RH - 1.6, r: 1.2, area: room.id });
  STATIONS.push({ id: 'ghqr' + k, type: 'gate', to: 'ghqr' + k, label: 'กลับเข้าฐานแก๊ง', icon: '🏴', x: x + YW / 2, y: y + YH - 1.7, r: 1.4, area: yd.id });
}
// the room a house floor lives in, and where you arrive on it
const floorRoom = (house, fl) => ROOMS.find(r => r.rk === 'house' && r.house === house && (r.floor || 1) === fl);

return { GHQ_MAX, GHQ_ROOMS, GHQ_YARDS, YARD, YARDS, floorRoom, yardZone, zoneNext };
};
