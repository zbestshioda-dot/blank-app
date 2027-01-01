'use strict';
// 🗺️ which area / room / tile a spot is in, what blocks, street life. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({
  ATLAS, BUILDINGS, FIELD, GHQ_YARDS, H, HOUSING, LK, PARK, PROPS, ROOMS, STATIONS, TEMPLE, TOWN, TOXIC, TREES, W, YARDS, get, grid, set,
}) => {
const AREAS = [TOWN, HOUSING, PARK, TEMPLE, FIELD, TOXIC, require('./seaplan').SEA, ...ROOMS, ...YARDS, ...GHQ_YARDS];
const areaAt = (x, y) => AREAS.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || null;
const roomAt = (x, y) => { const a = areaAt(x, y); return a && a.kind === 'room' ? a : null; };
const ZONES = [PARK, FIELD];   // parts of a map with their own rules (rides, the ball); areaAt still says 'town' there
const zoneAt = (x, y) => ZONES.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || areaAt(x, y);
for (const s of STATIONS) { if (!s.area) s.area = areaAt(s.x, s.y)?.id; const z = AREAS.find(r => r.id === s.area); if (z?.in) { s.zone = s.area; s.area = z.in; } }
const TILES = grid.map(r => r.join(''));
// change one map tile at runtime (town projects: a finished bridge becomes walkable, a building's base becomes solid)
const setTile = (x, y, c) => { if (!grid[y] || grid[y][x] === undefined || grid[y][x] === c) return false; grid[y][x] = c; TILES[y] = grid[y].join(''); return true; };
const SOLID = 'wBT# og';
const isSolidTile = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= H || SOLID.includes(grid[ty][tx]);
const RADIUS = 0.3;
function blocked(x, y, r = RADIUS) {
  return isSolidTile(Math.floor(x - r), Math.floor(y - r)) || isSolidTile(Math.floor(x + r), Math.floor(y - r)) ||
         isSolidTile(Math.floor(x - r), Math.floor(y + r)) || isSolidTile(Math.floor(x + r), Math.floor(y + r));
}
const SPAWN = { x: 50, y: 36.6 };
const NB_SPAWN = { x: 53.2, y: 30.6 };   // 🐣 newcomers start on the town square, between the fountain and พี่ฟ้า (user-set 22 Dec; before: the lake's edge)
const LAKE_EDGE = { x: 72.2, y: 52.6 };   // 🎣 the lake's edge (water just east): the way out of the haunted house, and `nbwater` in public/navmaps.js
// a seat whose spot is walled in on every side would trap whoever sits there (the joystick just rubber-bands): move it to the nearest spot with a free way out
{
  const clear = (x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.2)); for (let i = 1; i <= n; i++) if (blocked(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, i === n ? RADIUS - 0.04 : RADIUS - 0.12)) return false; return true; };
  const open = (x, y) => { let k = 0; for (let i = 0; i < 8; i++) if (clear(x, y, x + Math.cos(i * Math.PI / 4) * .15, y + Math.sin(i * Math.PI / 4) * .15)) k++; return k; };
  for (const st of STATIONS) {
    if (st.type !== 'seat' || open(st.x, st.y) > 0) continue;
    let best = null;
    for (let dx = -1.5; dx <= 1.5; dx += .1) for (let dy = -1.5; dy <= 1.5; dy += .1) {
      const x = st.x + dx, y = st.y + dy, d = Math.hypot(dx, dy);
      if ((!best || d < best.d) && !blocked(x, y) && open(x, y) === 8) best = { d, x: +x.toFixed(2), y: +y.toFixed(2) };
    }
    if (best) { st.x = best.x; st.y = best.y; }
  }
}

// ================================================================= street life, round 5 (new prop art): wheelie bins beside the shops,
// traffic cones round the buildings closed for renovation, bikes parked by the school, kegs at the bar door. Nothing is solid
// (no path is blocked) and each piece only goes on a free tile, so everything older stays exactly where it was.
{
  const free = (x, y) => '.c'.includes(get(Math.floor(x), Math.floor(y - .5)) || '#') && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.1) && !STATIONS.some(q => Math.hypot(q.x - x, q.y - y) < 1.6);
  const put = (sp, x, y) => { if (free(x, y)) { PROPS.push({ s: sp, x, y }); return true; } return false; };
  const town = BUILDINGS.filter(b => (!b.area || b.area === 'town') && b.house === undefined && !/^vh/.test(b.id) && b.x < TOWN.x + TOWN.w);
  let i = 0;
  for (const b of town) {
    if (b.renov) { for (const [dx, dy] of [[-.6, .6], [b.w + .6, .6], [-.6, -b.h / 2], [b.w + .6, -b.h / 2]]) put('i_cone', b.x + dx, b.y + b.h + dy); continue; }
    if (b.deco || b.w < 4) continue;
    const sx = (i++ % 2) ? b.x - .55 : b.x + b.w + .55, y = b.y + b.h - .3;   // bins tucked against a side wall, not in front of the door
    if (free(sx, y) && free(sx, y - .8)) { put('i_bin_yellow', sx, y - .8); PROPS.push({ s: 'i_bin_blue', x: sx, y }); }
  }
  const at = id => BUILDINGS.find(b => b.id === id);
  { const b = at('school'); if (b) for (let k = 0; k < 3; k++) put('i_bike', b.x + b.w + .9, b.y + b.h - .4 - k * .9); }
  { const b = at('bar'); if (b) { put('br_barrel2', b.x - .5, b.y + b.h + .1); put('br_barrel', b.x - .5, b.y + b.h - .7); } }
  { const b = at('inn'); if (b) put('i_plant', b.x + .5, b.y + b.h + .2); }
  { const b = at('flower'); if (b) { put('i_vase', b.x - .4, b.y + b.h + .1); put('i_watering', b.x + b.w + .5, b.y + b.h + .1); } }
}

// ================================================================= way-finding, round 6: the far corners show from afar - a lit walk
// down the avenue to the amusement park, lamps and flowers at the gym and the 2nd pet shop, lanterns by the bar. Nothing solid, free grass only.
{
  const free = (x, y) => get(Math.floor(x), Math.floor(y - .5)) === '.' && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.2) && !STATIONS.some(q => Math.hypot(q.x - x, q.y - y) < 1.5) && !TREES.some(t => Math.hypot(t[0] + .5 - x, t[1] + .5 - y) < 1.4);
  const put = (s, x, y) => free(x, y) && PROPS.push({ s, x, y });
  for (let y = 80; y <= 88; y += 3) { put('o_lantern', 47.5, y + .95); put('o_lantern', 52.5, y + .95); }
  for (let y = 81; y <= 87; y += 3) { put('o_flowerbed', 46.5, y + .9); put('o_flowerbed', 53.5, y + .9); }
  for (const id of ['gym1', 'pet2']) { const b = BUILDINGS.find(q => q.id === id); if (!b) continue; const y = b.y + b.h + .9;
    put('o_lampball', b.x - .6, y); put('o_lampball', b.x + b.w + .6, y); put('o_flowerbed', b.x + 1, y); put('o_flowerbed', b.x + b.w - 1, y); }
  { const b = BUILDINGS.find(q => q.id === 'bar'); if (b) for (const dx of [-1.6, b.w + 1]) put('o_lantern', b.x + dx, b.y + b.h - .1); }
  // round 7: the whole town dressed up (props only, nothing solid)
  const at = id => BUILDINGS.find(q => q.id === id);
  const put2 = (sp, x, y) => '.,'.includes(get(Math.floor(x), Math.floor(y - .5)) || '#') && get(Math.floor(x), Math.floor(y - 1.5)) !== '=' && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.1) && !STATIONS.some(q => Math.hypot(q.x - x, q.y - y) < 1.5) && PROPS.push({ s: sp, x, y });   // grass or pavement, still never on a path or a station
  for (const id of ['police', 'fire', 'school', 'bank', 'inn']) { const b = at(id); if (b) { put2('o_potpalm', b.x - .8, b.y + b.h + .9); put2('o_potpalm', b.x + b.w + .8, b.y + b.h + .9); } }   // the civic street
  const side = (id, sp, l) => { const b = at(id); if (b) for (const x of l ? [b.x + .6, b.x - .9, b.x + b.w - .6] : [b.x + b.w - .6, b.x + b.w + .9, b.x + .6]) if (put2(sp, x, b.y + b.h + .9)) break; };   // the pavement by the shop's corner, clear of its door
  side('flower', 'o_lplanter', 1); side('restaurant', 'o_woodtable', 1);
  side('furnshop', 'o_planter', 0); side('market', 'o_flowercart', 1); side('toolshop', 'o_lplanter', 0);
  // signs that say where things are, murals on short brick walls, lotus on the lake (krathong and lanterns in the festival weeks)
  if (ATLAS.sprites.o_signpost4) {
    for (const [x, y] of [[44.6, 41.9], [55.4, 41.9], [41.4, 38.9]]) if (put2('o_signpost4', x, y)) { Object.assign(PROPS[PROPS.length - 1], { sc: .6, txt: 'สวนสนุก ↓|ทะเลสาบ ↙|ยิม ↗|วัด ↑', ty: 1.55 }); break; }
    if (put2('o_signboard', 54.6, 88.9)) Object.assign(PROPS[PROPS.length - 1], { sc: .65, txt: 'สวนสนุก|↓', ty: 1.45 });
    { const b = at('gym1'); if (b && put2('o_signarrow', b.x - 1.8, b.y + b.h + 2.9)) Object.assign(PROPS[PROPS.length - 1], { sc: .8, txt: 'ฟิตเนส', ty: 1.0 }); }
    for (const [x, y, s] of [[69, 38, 'o_mural_sea'], [88, 101, 'o_mural_cat']]) {
      let ok = true; for (let i = 0; i < 5; i++) if (get(x + i, y) !== '.') ok = false;
      if (ok) { for (let i = 0; i < 5; i++) set(x + i, y, 'g'); PROPS.push({ s, x: x + 2.5, y: y + 1 }); }   // a solid short wall
    }
    const wet = (x, y) => get(Math.floor(x), Math.floor(y - .3)) === 'w';
    for (const [x, y, s] of [[12, 66, 'w_lotus'], [16.5, 72, 'w_lotus2'], [24, 74.5, 'w_lotus'], [36, 72, 'w_lotus2'], [40, 66.5, 'w_lotus'], [28.5, 70, 'w_lotus2'], [17, 65, 'w_lotus'], [77, 53, 'w_lotus'], [83, 55.5, 'w_lotus2']]) if (wet(x, y)) PROPS.push({ s, x, y });
    for (const [x, y, s] of [[22.5, 68, 'w_krathong'], [27, 66, 'w_krathong'], [31, 73, 'w_lantern'], [35, 67, 'w_krathong'], [19.5, 70.5, 'w_lantern'], [26, 71, 'w_lantern']]) if (wet(x, y)) PROPS.push({ s, x, y, until: LK.end });
  }
  for (const id of ['casino', 'bar']) { const b = at(id); if (b && ATLAS.sprites.ad_neon) PROPS.push({ s: 'ad_neon', x: b.x + 1.1, y: b.y + b.h + .05, z: 1.3, sc: .55, neon: 1 }); }   // neon signs on the night strip
}

return { AREAS, LAKE_EDGE, NB_SPAWN, RADIUS, SOLID, SPAWN, TILES, ZONES, areaAt, blocked, roomAt, setTile, zoneAt };
};
