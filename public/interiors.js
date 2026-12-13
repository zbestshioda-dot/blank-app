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
const FURN_CAT_TH = { basic: 'พื้นฐาน', live: 'ห้องนั่งเล่น', bed: 'ห้องนอน', kitchen: 'ห้องครัว', bath: 'ห้องน้ำ', deco: 'ของตกแต่ง', fun: 'บันเทิง', wall: 'ผนังกั้นห้อง', garden: 'สวนหน้าบ้าน', starter: 'ประจำบ้าน' };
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
function furnDetailBox(k, st, own) {
  const f = k && G?.shop?.furniture?.[fbase(k)]; if (!f) return '';
  const cnt = (me.furniture || []).filter(x => fbase(x) === k).length, has = !f.multi && cnt > 0;
  const cat = FURN_CAT_TH[f.cat || 'basic'] || 'ของตกแต่ง';
  const where = f.cat === 'garden' ? '🌳 วางได้ในสวนหน้าบ้าน' : '🏠 วางได้ในห้องภายในบ้าน';
  const traits = [];
  if (k === 'aqua') traits.push('🐠 ใส่ปลาที่ตกได้สูงสุด 4 ตัว ว่ายโชว์ในบ้านและเพิ่มความสบายทะลุเพดานได้อีกสูงสุด +10');
  else if (k === 'xaquarium') traits.push('🐠 ใส่ปลาที่ตกได้สูงสุด 6 ตัว ว่ายโชว์ในบ้านและเพิ่มความสบายทะลุเพดานได้อีกสูงสุด +10');
  if (f.sprk === 1) traits.push('💦 รดน้ำแปลงผักรอบตัวอัตโนมัติ 3×3 ช่องทุกเช้า');
  if (f.sprk === 2) traits.push('💦 รดน้ำแปลงผักรอบตัวอัตโนมัติ 5×5 ช่องทุกเช้า');
  if (f.field && f.tile) traits.push('🌱 แปลงดิน 1 ช่อง วางต่อกันเป็นแปลงใหญ่ได้ (สูงสุด 200 ช่อง)');
  else if (f.field) traits.push('🌱 วางในสวนเพื่อปลูกผักและเก็บเกี่ยวผลผลิตได้');
  if (f.rot) traits.push('🔄 หมุนหันทิศทางได้ 4 ทิศตอนจัดบ้าน');
  if (f.glow) traits.push('✨ มีแสงเรืองรองสวยงามในตอนกลางคืน');
  if (f.vwall) traits.push('🧱 ผนังแนวตั้งยาว 3 ช่อง สำหรับแบ่งห้องซ้าย–ขวา (เดินชนได้)');
  else if (f.cat === 'wall') traits.push(f.solid ? '🧱 กั้นทางเดินได้ เหมาะสำหรับแบ่งห้อง' : '🚪 เดินทะลุผ่านได้ ไม่ขวางทางเดิน');
  else if (f.cat === 'garden' && !f.field && !f.sprk) traits.push(f.solid ? '🚧 กั้นทางเดิน (เดินชนได้)' : '🚶 เดินผ่านได้ ไม่ขวางทาง');
  traits.push(f.multi ? `📦 ซื้อซ้ำได้หลายชิ้น${cnt ? ` (มีแล้ว ${cnt} ชิ้น)` : ''}` : has ? '✅ คุณมีชิ้นนี้แล้ว (จัดวางได้ในโหมด 🛋️ จัดบ้าน)' : '📦 ซื้อครั้งเดียว เก็บไว้จัดวางในบ้านได้ตลอด');
  const comfTxt = f.comfort ? `⭐ ความสบาย <b>+${f.comfort}</b> (นอนที่บ้านฟื้นแรงเพิ่ม +${f.comfort * 2}, ความสุข +${f.comfort})` : '🎀 ของตกแต่ง (ไม่เพิ่มค่าความสบาย)';
  const buyBtn = has ? '<span class="tag">มีแล้ว ✓</span>' : f.gem
    ? B(`ซื้อ 💎${f.gem}`, { t: 'act', st, a: 'buy', item: k }, own ? 'primary' : '', !own || (me.gems || 0) < f.gem && !me.gemInf)
    : B(`ซื้อ ${money(f.price)}`, { t: 'act', st, a: 'buy', item: k }, own ? 'good' : '', !own || me.money < f.price);
  return `<div class="finfo-box"><div class="finfo-top"><canvas data-spr="${furnSpr(k)}" data-tryfurn="${k}" width="96" height="80"></canvas><div class="finfo-meta"><b>${f.icon} ${esc(f.name)}</b><span class="finfo-cat">${cat} · ${where}</span><div class="finfo-comf">${comfTxt}</div></div>${B('✕', { fn: 'qtab', set: { fpick: '' } }, 'finfo-x')}</div><ul class="finfo-list">${traits.map(t => `<li>${t}</li>`).join('')}</ul><div class="finfo-act">${buyBtn}</div></div>`;
}

// 🔄 turned furniture: [sprite, mirror]. Pieces with views (FURNITURE.rot = [front, side, back?]) turn 4 ways: front, side, back, other side
const furnView = (k, f) => { const R = G?.shop?.furniture?.[fbase(k)]?.rot; f = +f || 0; if (!R) return [furnSpr(k), !!f]; return [R[f & 1 ? 1 : f === 2 && R[2] ? 2 : 0], f === 3 || f === 2 && !R[2]]; };
// 🛏️ where the owner sleeps: the home's own bed, or else any other bed placed indoors (bought beds, 13 Dec; same rule as server bedPos)
const bedAt = h => { const f = h[7] || {}, ok = k => { const p = f[k]; return p?.[0] && p[0] !== 9 ? p : null; };
  if (!f.sbed) return furnPos(h, 'sbed'); if (ok('sbed')) return f.sbed;
  for (const k of h[2] || []) if (k !== 'sbed' && /^เตียง/.test(G.shop.furniture[fbase(k)]?.name || '') && ok(k)) return f[k];
  return null; };
const furnPos = (h, k) => { const p = h[7]?.[k]; if (p) return p[0] ? p : null; return FURN_POS[k] ? [1, FURN_POS[k][0], FURN_POS[k][1]] : null; };
