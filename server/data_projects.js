'use strict';
// 🏗️ rings, build-the-town projects, the look of bare lawns. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ ATLAS, BUILDINGS, PROPS, RANCH, STATIONS, TOWN, TREES, areaAt, get, set }) => {
// 💍 wedding rings, bought at the wedding arch in the temple; the tier shows next to the couple's names
const RINGS = { silver: { name: 'แหวนเงิน', icon: '💍', price: 19999 }, gold: { name: 'แหวนทอง', icon: '💛', price: 49999 }, diamond: { name: 'แหวนเพชร', icon: '💎', gems: 199 } };
// 🏗️ build the town together: everyone donates to one project at a time; when it is full it is built and the next opens.
// The top donors' names go on its plaque. (art: tools/sheets/proj_<id>.png, prompts in docs/town_project_prompts.md)
const PROJECTS = [
  { id: 'memorial', name: 'อนุสรณ์รถเมล์สาย 99', icon: '🚌', goal: 5000000, desc: 'ป้ายรถเมล์หินอ่อนพร้อมรายชื่อผู้โดยสารทั้ง 12 คน ให้ทุกคนที่ยังรอ ได้มีที่ระลึกถึง' },
  { id: 'bridge13', name: 'สะพานซอย 13 ใหม่', icon: '🌉', goal: 20000000, desc: 'สร้างสะพานใหม่แทนสะพานที่รถเมล์ตกลงไป ให้ซอย 13 ไม่พาใครหลงอีกต่อไป' },
  { id: 'wheel', name: 'ชิงช้าสวรรค์ยักษ์', icon: '🎡', goal: 50000000, desc: 'ชิงช้าสวรรค์ที่สูงที่สุดในเมือง มองเห็นทะเลสาบและป้ายรถเมล์ได้ทั้งหมด' },
  { id: 'clock', name: 'หอนาฬิกากลางเมือง', icon: '🕰️', goal: 100000000, desc: 'หอนาฬิกาที่เดินตรงเวลา ไม่หยุดที่ 03:17 อีกแล้ว — สัญลักษณ์ว่าเมืองนี้เดินต่อไปได้' },
];
PROPS.push({ s: 'o_noticeboard', x: 52.5, y: 38.6 });   // the box stands by a notice board so it can be seen from afar (not solid)
// where each finished project stands: cx / by = bottom centre in tiles, w = width in tiles; solid = its base,
// walk = water that becomes a walkway (the bridge links the two fishing piers)
const PROJ_PLACE = {
  memorial: { cx: 44, by: 54.1, w: 4.2, solid: [[42, 53, 45, 53]] },   // on the lawn by the lake, behind the motorbike stand (user 24 Dec; the temple stands on its first place since the town plan of 22 Dec)
  bridge13: { cx: 31.19, by: 68.15, w: 10.82, walk: [[27, 66, 35, 67]] },
  wheel: { cx: 87.6, by: 122.6, w: 7, solid: [[85, 121, 90, 122]] },   // on the lawn by the sea
  clock: { cx: 44.6, by: 30.5, w: 3.6, solid: [[43, 29, 45, 29]], hide: [42.6, 28.5, 46.1, 30.6], fade: 1 },   // replaces the bench at the top of the fountain plaza (hide: props/seats in this box go away)
};
// 🏪 what the town builds with goods (server/works.js): cx / by / w like above, solid = its floor (closed from the first day, town_works.js). Drawn by public/worksview.js
const WORK_PLACE = { market: { cx: 8.5, by: 66, w: 5, solid: [[6, 64, 10, 65]] } };   // on the lawn by the lake, before the mayor's residence
STATIONS.push({ id: 'works_market', type: 'works', label: 'ศาลาตลาดริมน้ำ', icon: '🏪', x: 8.5, y: 66.4, r: 2.6, area: 'town' });
STATIONS.push({ id: 'proj_box', type: 'proj', label: 'กล่องระดมทุนสร้างเมือง', icon: '🏗️', x: 52.5, y: 38.5, r: 1.6, area: 'town' });
// ================================================================= real-town look, round 8: the bare lawns get groves of shade trees
// (only deep inside a lawn, 2 tiles clear of every path, prop, station and project site, so no walk is blocked), and the big
// buildings get a Thai spirit house (ศาลพระภูมิ) by their front corner, like every real office, bank and hospital has
{
  const lawn = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (!'.T'.includes(get(x + dx, y + dy) || '#')) return false; return get(x, y) === '.'; };
  const proj = (x, y) => Object.values(PROJ_PLACE).some(p => (p.solid || p.walk || []).some(([a, b, c, d]) => x >= a - 3 && x <= c + 3 && y >= b - 3 && y <= d + 3));
  const rch = (x, y) => x >= RANCH.x0 - 2 && x <= RANCH.x1 + 2 && y >= RANCH.y0 - 2 && y <= RANCH.y1 + 4;
  const KINDS = ['tree', 'tree2', 'tree3', 'tree_oak', 'tree4', 'tree_twin', 'bush2'];
  for (let y = 3; y < 88; y++) for (let x = 3; x < 92; x++) {
    const h = (x * 73 + y * 151) % 97;
    if (h < 40 || !lawn(x, y) || proj(x, y) || rch(x, y)) continue;   // ~60% of the spots that qualify: groves, not a grid
    if (TREES.some(t => Math.abs(t[0] - x) + Math.abs(t[1] - y) < 4) || PROPS.some(q => Math.hypot(q.x - x - .5, q.y - y - .5) < 2.4) || STATIONS.some(q => Math.hypot(q.x - x - .5, q.y - y - .5) < 3)) continue;
    set(x, y, 'T'); TREES.push([x, y, KINDS[h % KINDS.length]]);
  }
  // round 9: every town road gets its kerb - plain grass touching a road becomes pavement (then the corners where two pavements
  // meet), shrubs on those tiles go; lamps and posts beside a pavement stand on a paved pad (drawn as pavement), not on bare ground
  const isPave = c => c === ',' || c === 'o';
  const onTown = (x, y) => x < TOWN.x + TOWN.w && y < 130 && areaAt(x + .5, y + .5)?.id === 'town';
  const newPave = new Set();
  for (let y = 0; y < 130; y++) for (let x = 0; x < TOWN.x + TOWN.w; x++) if (get(x, y) === '.' && onTown(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => get(x + a, y + b) === '=')) newPave.add(y * 1000 + x);
  for (const k of newPave) set(k % 1000, Math.floor(k / 1000), ',');
  for (let y = 0; y < 130; y++) for (let x = 0; x < TOWN.x + TOWN.w; x++) if (get(x, y) === '.' && onTown(x, y) && (isPave(get(x - 1, y)) || isPave(get(x + 1, y))) && (isPave(get(x, y - 1)) || isPave(get(x, y + 1)))) {
    let road = false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (get(x + a, y + b) === '=') road = true;
    if (road) { set(x, y, ','); newPave.add(y * 1000 + x); }
  }
  for (let i = PROPS.length - 1; i >= 0; i--) { const q = PROPS[i]; if (/bush|hedge|flowerbed|flowerbox|tuft|o_grass/.test(q.s) && newPave.has(Math.floor(q.y - .5) * 1000 + Math.floor(q.x))) PROPS.splice(i, 1); }
  for (let y = 0; y < 130; y++) for (let x = 0; x < TOWN.x + TOWN.w; x++) if (get(x, y) === '.' && onTown(x, y)) {   // single grass holes inside a paved area
    const n = [get(x - 1, y), get(x + 1, y), get(x, y - 1), get(x, y + 1)].filter(c => ',ck'.includes(c || '#'));
    if (n.length >= 3) set(x, y, n.sort((a, b) => n.filter(c => c === b).length - n.filter(c => c === a).length)[0]);
  }
  for (let i = PROPS.length - 1; i >= 0; i--) { const q = PROPS[i]; if (/lamp|lantern/.test(q.s) && !q.until && q.x < TOWN.x + TOWN.w && PROPS.some((o, j) => j < i && /lamp|lantern/.test(o.s) && !o.until && Math.hypot(o.x - q.x, o.y - q.y) < 1.6)) { PROPS.splice(i, 1); const x = Math.floor(q.x), y = Math.floor(q.y - .5); if (get(x, y) === 'g' && !PROPS.some(o => Math.floor(o.x) === x && Math.floor(o.y - .5) === y)) set(x, y, '.'); } }   // two lamps side by side: keep one
  for (const q of PROPS) if (/lamp|trafficlight|postbox|signpost|sign_walk|hydrant/.test(q.s)) { const x = Math.floor(q.x), y = Math.floor(q.y - .5);
    const d = get(x, y) === 'g' && onTown(x, y) && [[0, -1], [0, 1], [1, 0], [-1, 0]].find(([a, b]) => get(x + a, y + b) === ',');
    if (d) { q.x += d[0]; q.y += d[1]; } }   // step onto the pavement next to it (a paved pad left a square hole in the lawn / snow)
  if (false && ATLAS.sprites.xt_spirit) for (const id of ['bank',   // 🚫 no spirit houses in town any more (user 17 Dec); the buyable garden one stays
 'hospital', 'condo', 'office', 'police', 'school', 'inn', 'gas', 'fire']) {
    const b = BUILDINGS.find(q => q.id === id); if (!b) continue;
    for (const [x, y] of [[b.x - .7, b.y + b.h + .2], [b.x + b.w + .7, b.y + b.h + .2], [b.x - .7, b.y + b.h - .8], [b.x + b.w + .7, b.y + b.h - .8], [b.x + .6, b.y + b.h + .9], [b.x + b.w - .6, b.y + b.h + .9]]) {
      if ('.,'.includes(get(Math.floor(x), Math.floor(y - .5)) || '#') && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.2) && !STATIONS.some(q => Math.hypot(q.x - x, q.y - y) < 1.6)) { PROPS.push({ s: 'xt_spirit', x, y, sc: .75 }); break; } }
  }
}
const AUC_LOTS = ['auc_arch', 'auc_piano', 'auc_bonsai', 'auc_tank', 'auc_rocker', 'auc_lamp'];   // 🏆 weekly auction order
// 🎆 fireworks over the fountain square, bought with baht (a money sink everyone in town sees). n bursts over dur seconds
// 👑 High-priced town-wide treats (purchased with Gems 💎; rewards every online non-guest player + town fireworks & banner)
const TREATS = {
  angpao:  { id: 'angpao',  name: 'ฝนอั่งเปาเศรษฐี',         icon: '🧧', gems: 150, money: 1500, full: 0, giveGems: 0, desc: 'แจกเงินสด 1,500 LC ให้ผู้เล่นออนไลน์ทุกคนทั้งเมือง + พลุฉลอง' },
  feast:   { id: 'feast',   name: 'งานเลี้ยงฟื้นพลังทั้งเมือง', icon: '🍽️', gems: 250, money: 2500, full: 1, giveGems: 0, desc: 'เติมพลัง/อิ่ม/ความสุขเต็ม 100% + แจก 2,500 LC ทุกคนทั้งเมือง' },
  gemrain: { id: 'gemrain', name: 'ฝนเพชรมหาเศรษฐี',          icon: '💎', gems: 500, money: 5000, full: 1, giveGems: 10, desc: 'แจก 💎10 เพชร + 5,000 LC + ฟื้นพลังเต็ม 100% ให้ทุกคนทั้งเมือง + พลุทอง!' },
};
const FIREWORKS = { s: { name: 'ดอกเล็ก', price: 500, n: 4, dur: 3 }, m: { name: 'ชุดใหญ่', price: 5000, n: 12, dur: 7 }, l: { name: 'มหาพลุ', price: 50000, n: 40, dur: 15 } };
const COOK = { chop: 2.5, fry: 3, boil: 5, grill: 4, window: { boil: 20, grill: 15 }, grillMax: 3 };   // made easier: quicker chop/fry, much longer before boil/grill burns

return { AUC_LOTS, COOK, FIREWORKS, PROJECTS, PROJ_PLACE, RINGS, TREATS, WORK_PLACE };
};
