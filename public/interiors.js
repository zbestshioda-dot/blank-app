'use strict';
// 🏠 areas, interiors (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ areas, interiors
let roomGrid = [], roomFurniture = [], roomWalls = [];   // roomWalls: footprints [x0, x1, y0, y1] of the walls and screens players put up in their homes
const FURN_SPRITE = { rugr: 'f_rug_round', rugb: 'f_rug_blue', cactus: 'f_cactus', plant2: 'f_plant2', lamp: 'f_floorlamp', table: 'f_table_chairs', rtable: 'f_round_table', shelf: 'f_bookshelf', desk: 'f_laptop_desk', wardrobe2: 'f_wardrobe', mirror: 'f_mirror', armchair: 'f_armchair', bunk: 'f_bunk', coffee: 'f_coffee', winer: 'f_wine_rack',
  bookcase: 'f_bookshelf_wide', gclock: 'f_clock', teddy: 'i_teddy', flamp: 'f_floorlamp', vase: 'f_vase', plant: 'f_plant', sofa: 'f_sofa_red', tv: 'f_tv', bed: 'f_bed_pink', aqua: 'f_aquarium', art: 'f_pictures', piano: 'f_guitar', jacuzzi: 'f_bath' };
// where each piece of bought furniture stands in the house (by kind, so a home always looks arranged)
const FURN_POS = { sbed: [3.4, 3.3], bookcase: [4.6, 1.6], gclock: [6.3, 1.5], teddy: [2.9, 6.8], flamp: [10.2, 6.6], vase: [4.9, 4.3], tv: [8, 2.9], sofa: [8, 6.7], plant: [11, 8.7], aqua: [9.6, 8.7], art: [9.2, 1.05], piano: [1.1, 5.9], bed: [2.2, 6.2], jacuzzi: [11.8, 5.5] };
function buildAreas() {
  AREA = Object.fromEntries(G.areas.map(a => [a.id, a]));
  roomGrid = new Array(G.map.w * G.map.h);
  for (const r of G.areas) if (r.kind === 'room') for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) roomGrid[y * G.map.w + x] = r;
  buildMini(); layoutFurniture();
}
// where a piece stands: [floor, x, y] in room tiles; [0] = put away; unplaced old pieces keep their default spot on floor 1
const fbase = k => String(k).split('#')[0];   // partition pieces are owned many times over: wdoor, wdoor#2 ...
const furnSpr = k => FURN_SPRITE[k] || G?.shop?.furniture?.[fbase(k)]?.spr;
function furnShort(k, cnt) {
  const f = G?.shop?.furniture?.[fbase(k)]; if (!f) return '';
  if (k === 'aqua') return '🐠 ใส่ปลา 4 ตัว · ⭐+3';
  if (k === 'xaquarium') return '🐠 ใส่ปลา 6 ตัว · ⭐+3';
  if (f.sprk === 1) return '💦 รดน้ำ 3×3 อัตโนมัติ';
  if (f.sprk === 2) return '💦 รดน้ำ 5×5 อัตโนมัติ';
  if (f.field && f.tile) return '🌱 ปลูกผัก · ต่อแปลงได้';
  if (f.field) return '🌱 ปลูกผักในสวนบ้าน';
  const parts = [];
  if (f.comfort) parts.push(`⭐+${f.comfort}`);
  if (f.cat === 'wall') parts.push(f.vwall ? '🧱 กั้นแนวตั้ง 3 ช่อง' : f.solid ? '🧱 กั้นทางเดิน' : '🚪 เดินผ่านได้');
  else if (f.cat === 'garden') parts.push(f.solid ? '🌳 ในสวน · กั้นทาง' : '🌳 ในสวน');
  else if (f.rot) parts.push('🔄 หมุนได้ 4 ทิศ');
  else if (f.glow) parts.push('✨ เรืองแสงกลางคืน');
  if (f.multi && cnt) parts.push(`มี ${cnt} ชิ้น`);
  return parts.length ? parts.join(' · ') : '🎀 ของแต่งบ้าน';
}

// (r5 = views since 2 Jan: 1 is still the mirrored front it was before, its side is 5, see server/furnrot.js)
// 🔄 turned furniture: [sprite, mirror]. Pieces with views (FURNITURE.rot = [front, side, back?]) turn 4 ways: front, side, back, other side
const furnView = (k, f) => { const F = G?.shop?.furniture?.[fbase(k)], R = F?.rot; f = +f || 0; if (!R) return [furnSpr(k), !!f]; if (F.r5 && f === 1) return [R[0], true]; return [R[f & 1 ? 1 : f === 2 && R[2] ? 2 : 0], f === 3 || f === 2 && !R[2]]; };
const dividerDepth = (f, sp) => f.span && sp === f.rot[1] ? f.span : 0;
// 🛏️ where the owner sleeps: the home's own bed, or else any other bed placed indoors (bought beds, 13 Dec; same rule as server bedPos)
const bedAt = h => { const f = h[7] || {}, ok = k => { const p = f[k]; return p?.[0] && p[0] !== 9 ? p : null; };
  if (!f.sbed) return furnPos(h, 'sbed'); if (ok('sbed')) return f.sbed;
  for (const k of h[2] || []) if (k !== 'sbed' && /^เตียง/.test(G.shop.furniture[fbase(k)]?.name || '') && ok(k)) return f[k];
  return null; };
const furnPos = (h, k) => { const p = h[7]?.[k]; if (p) return p[0] ? p : null; return FURN_POS[k] ? [1, FURN_POS[k][0], FURN_POS[k][1]] : null; };
