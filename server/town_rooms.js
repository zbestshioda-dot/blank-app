'use strict';
// 🚪 rooms and seats, opening hours, the garden cells: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), { done: boatDone } = require('./boat'), DIG = require('./dig'), FARM = require('./farm'), GDC = require('./gdecor'), GHQ = require('./ghq'), POOL = require('./pool'),
  SHABU = require('./shabu');
module.exports = town => {
const {
  ST, areaId, blocks, ev, furnOf, hhmm, hourNow, isAdmin, lvl, markMe, moveCap, now, online, rint, send, stat, tier, toast,
} = town;

// ------------------------------------------------------------------ positions, rooms, seats
const ROOM = Object.fromEntries(D.ROOMS.map(r => [r.id, r]));
const chairs = new Array(8).fill(null);        // office chairs -> account
const desks = new Array(8).fill(null);         // university desks -> account
const beds = new Array(6).fill(null);          // hospital beds -> account | npc patient
// 🏋️ gym: a.eB = extra energy ceiling (0..60) from the treadmill / bike; it fades back to 100 after GYM_GRACE without a workout
const gLv = a => (a.gang && town.gangs.get(a.gang)?.lvl) || 0;   // 🏠 gang house level → bigger bars (gdecor.js capUp)
const eCap = a => 100 + (a.eB || 0) + SHABU.capOf(a, Date.now()) + GDC.capUp(gLv(a)).e, hCap = a => 100 + GDC.capUp(gLv(a)).h;
const gymUsers = {};   // gym station idx -> account working out on it
function gymDecay(a, t) {
  if (!(a.eB > 0) || t - (a.gymT || 0) < D.GYM_GRACE) return;
  const from = Math.max((a.gymT || 0) + D.GYM_GRACE, a.eBd || 0), n = Math.floor((t - from) / D.GYM_FADE); if (n <= 0) return;
  a.eB = Math.max(0, a.eB - n); a.eBd = from + n * D.GYM_FADE; a.energy = Math.min(a.energy, eCap(a)); markMe(a);
  if (a.ws) toast(a, a.eB ? `ไม่ได้ออกกำลังนาน เพดานพลังงานลดเหลือ ${eCap(a)} (ไปฟิตเนสเพื่อรักษาไว้)` : 'เพดานพลังงานกลับเป็น 100 แล้ว ไปฟิตเนสเพื่อเพิ่มใหม่ได้', '📉');
}
function standUp(a) {
  if (a.chair >= 0) { if (chairs[a.chair] === a) chairs[a.chair] = null; a.chair = -1; }
  if (a.desk >= 0) { if (desks[a.desk] === a) desks[a.desk] = null; a.desk = -1; }
  if (a.gym) { if (gymUsers[a.gym.idx] === a) delete gymUsers[a.gym.idx]; a.gym = null; }
  if (a.bed >= 0) { if (beds[a.bed] === a) beds[a.bed] = null; a.bed = -1; a.docFee = null; town.wdAt = 0; }
  if (a.pose) { a.pose = null; a.seat = null; }
  const wasSwim = a.fun?.k === 'pool'; a.fun = null;
  if (wasSwim && D.POOL.x0 && nearPool(a.x, a.y)) { const s = D.STATIONS.find(x => x.id === 'ride_pool'); if (s) place(a, s.x, s.y, true); }   // out of the water onto the deck
  town.sendRoster();
}
function place(a, x, y, tp) {
  a.x = x; a.y = y; a.mvb = moveCap(a); a.moved = true; a.lastPosT = now();
  a.fixId = (a.fixId || 0) + 1;
  send(a, { t: 'fix', x, y, tp: tp ? 1 : 0, fx: a.fixId });
}
// off a park ride; out of the bumper car arena too (its wall is closed)
function rideOff(a) { const k = a.fun?.k; standUp(a); if (k === 'bumper' || k === 'pool') { const s = D.STATIONS.find(x => x.id === 'ride_' + k); if (s) place(a, s.x, s.y, true); } }
// the pool: swimmers stay inside the water; everyone else (on foot or in a vehicle) stays out of it
const inPoolWater = (x, y) => POOL.inWater(D.POOL, x, y), nearPool = (x, y) => POOL.near(D.POOL, x, y), poolDeep = (x, y) => POOL.deep(D.POOL, x, y);
const seaShut = (a, x, y) => { const A = D.areaAt(x, y); return A?.id === 'sea' && !isAdmin(a) && !(A.open && boatDone(a.boat)); };   // 🛖 the village on the water: not open yet (server/seaplan.js), or your own boat is not whole yet (boat.js): whoever jumps to a friend, a spouse… there stays where they are
function teleport(a, x, y) { if (seaShut(a, x, y)) return; a.cast = null; standUp(a); place(a, x, y, true); markMe(a); }
function buildingOpen(bid, h = hourNow()) { return D.isOpen(bid, h); }
// 🕐 after closing only newcomers (first day) still get in; everybody can always get out. Mission steps are done in front of the doors, so a mission never needs a shop at night
const deskShut = (a, car) => !D.isOpen(D.DESK_OF[car], hourNow()) && !nightPass(a) && !(isAdmin(a) && a.god?.doors) && !toast(a, `${D.CAREERS[car].name}เข้านอนแล้ว รับงานได้อีกที ${hhmm(D.HOURS[D.DESK_OF[car]][0])} น.`, '🌙', false);   // 💤 job givers sleep: no new mission, no new shift
const nightPass = a => now() - (a.created || 0) < 864e5, shopOf = s => s.type === 'staff' ? D.DESK_OF[s.career] : s.type;
function enterRoom(a, m) {
  if (a.down) return;
  const s = ST[m.st]; if (!s || s.type !== 'door') return;
  const room = ROOM[s.to]; if (!room) return;
  if (areaId(a) !== s.area || Math.hypot(a.x - s.x, a.y - s.y) > s.r + 1.2) return toast(a, 'เดินไปที่ประตูก่อน', '🚪', false);
  const master = isAdmin(a) && a.god?.doors;              // god mode: every door opens
  if (s.renov && !master) return toast(a, `${s.label} ปิดปรับปรุงชั่วคราว 🚧`, '🚧', false);
  const riderIn = s.bld === 'restaurant' && [...town.orders.values()].some(o => o.rider === a && o.state === 'taken');   // a rider with food to collect may slip in the back door
  if (s.house === undefined && !buildingOpen(s.bld) && !master && !riderIn && !nightPass(a)) {
    const o = D.HOURS[s.bld];
    return toast(a, `${s.label} ปิดแล้ว (เปิด ${hhmm(o[0])}–${hhmm(o[1])})`, '🔒', false);
  }
  if (s.house !== undefined) {
    const i = s.house, o = town.houses[i], tn = null;
    if (!o && !master) return toast(a, 'ที่ดินแปลงนี้ว่างอยู่ · อยากมีบ้าน ซื้อได้ที่คุณจิ๋ม สำนักงานอสังหาฯ 🏡', '🌱', false);
    if (o && o !== a && !master) { if (blocks(o, a)) return toast(a, 'เข้าบ้านนี้ไม่ได้', '🚫', false); if (!town.cd(a, 'door', 1200, true)) return; if (s.yspawn) return teleport(a, s.yspawn.x, s.yspawn.y); return teleport(a, room.spawn.x, room.spawn.y); }   // friends may come in
    if (o === a && tn && tn !== a && !master) return toast(a, `บ้านของคุณปล่อยให้ ${tn.name} เช่าอยู่ เข้าได้อีกครั้งเมื่อหมดสัญญาเช่า`, '🔑', false);
    if (o !== a && tn !== a && !master) return toast(a, o || tn ? `บ้านหลังนี้เป็นของ${tn ? 'ผู้เช่า' : ''} ${(tn || o).name} เข้าได้เฉพาะเจ้าของบ้านและผู้เช่า` : 'บ้านว่าง ห้ามเข้า — ซื้อหรือเช่าก่อนถึงจะเข้าได้', '🔒', false);
  }
  if (!town.cd(a, 'door', 1200, true)) return;
  if (s.yspawn) return teleport(a, s.yspawn.x, s.yspawn.y);   // the estate-street door opens onto the house's own yard
  teleport(a, room.spawn.x, room.spawn.y);
  if (room.bld === 'toolshop') town.nbEv(a, 'tool');   // 🌱 newbie step: everyone already has a starter tool of every career, so the step is 'come and see'
}
// vegetable fields in your own yard: anyone with a house can farm here
// soil crops need water: a dry crop grows at half speed until it is watered (watering can, a sprinkler in range, or rain)
const DRY = 2;
const WATER_VISITS = 10;
const waterLeft = (a, day) => Math.max(0, WATER_VISITS - (a.hwD === day ? a.hwN || 0 : 0));
const soilCell = (a, o) => { const p = a.fpos?.[o]; return p && p[0] === town.YARD_FL && D.FURNITURE[town.fbase(o)]?.tile ? `${Math.floor(p[1])},${Math.round(p[2]) - 1}` : null; };
function wetCells(a) {                     // every soil cell a placed sprinkler reaches
  const out = new Set();
  for (const o of furnOf(a)) {
    const r = D.FURNITURE[town.fbase(o)]?.sprk, p = a.fpos?.[o]; if (!r || !p || p[0] !== town.YARD_FL) continue;
    const cx = Math.floor(p[1]), cy = Math.round(p[2]) - 1;
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) out.add(`${cx + dx},${cy + dy}`);
  }
  return out;
}
function waterCrop(pl, t) { if (pl[2] !== 0) return false; if (pl[1] > t) pl[1] = t + (pl[1] - t) / DRY; pl[2] = 1; return true; }
function ySprinkle(a, all) {               // sprinklers (or rain: all) water every dry crop they reach
  if (!a.ycrops) return 0;
  const wet = all ? null : wetCells(a), t = now(); let n = 0;
  for (const [o, pl] of Object.entries(a.ycrops)) if (pl[2] === 0 && (all || wet.has(soilCell(a, o))) && waterCrop(pl, t)) n++;
  if (n) { a.sd = true; markMe(a); town.wdAt = 0; }
  return n;
}
// 👨‍🌾 the hired gardener sees to one crop (rules: server/farm.js)
const gardCrop = (a, pl, t) => { waterCrop(pl, t); FARM.gardTend(pl, t, D.ITEMS.wcan.farmLevels[(a.farmKit?.wcan || 0) - 1]?.reduction || 0); };
function gardHire(a) {
  const t = now(), beds = furnOf(a).filter(o => soilCell(a, o) && D.FURNITURE[town.fbase(o)].field);
  if (!beds.length) return toast(a, 'ต้องมีแปลงดินในสวนก่อน', '🌱', false);
  const to = FARM.gardMore(a, t); if (!to) return toast(a, `จ้างล่วงหน้าได้ไม่เกิน ${FARM.GARD.max} วัน`, '🌱', false);
  if (!town.pay(a, FARM.GARD.price)) return;
  a.gdn = to; let n = 0;
  for (const o of beds) { const pl = a.ycrops?.[o]; if (pl?.[2] === 0 && pl[1] > t) { gardCrop(a, pl, t); n++; } }
  a.sd = true; markMe(a); town.wdAt = 0;
  return toast(a, n ? `พี่เปื่อยมาแล้ว รดน้ำให้ ${n} ช่อง` : 'พี่เปื่อยมาแล้ว หว่านปุ๊บรดน้ำให้ปั๊บ', '🧟');
}
// 🧰 the tool swung in the garden (0 hoe, 1 watering can, 2 seed bag, 3 picking by hand): everyone in the same area sees it in the hand
function ftool(a, k) { const s = JSON.stringify({ t: 'ftool', id: a.id, k }), ar = areaId(a); for (const b of online.values()) if (b.ws?.readyState === 1 && areaId(b) === ar) b.ws.send(s); }
const soilStat = a => stat(a, 'plots', FARM.dugCount(furnOf(a)), true);   // 🏅 เจ้าของไร่: how many cells are dug at home
function yardFarm(a, m) {
  if (a.down) return;
  const i = a.house; if (i < 0 || town.houses[i] !== a) return toast(a, 'ต้องเป็นเจ้าของบ้านก่อน', '🏡', false);
  if (m.op === 'dig') {                       // ⛏️ turn the grass cell you stand on into soil
    if (!(a.inv?.hoe > 0)) return toast(a, 'ต้องมีจอบก่อน · ซื้อได้ที่ร้านต้นไม้ 🌳', '⛏️', false);
    const yard = D.YARDS[i]; if (areaId(a) !== yard.id) return;
    const { cx, cy } = DIG.frontCell(a.x - yard.x - yard.fx, a.y - yard.y - yard.fy, m.dir);   // the cell in front of you
    if (!DIG.inYard(cx, cy, D.YARD)) return toast(a, 'ขุดตรงนี้ไม่ได้', '⚠️', false);
    if (!town.yardOpen(a, D.yardZone(cx + .5, cy + .5))) return toast(a, 'พื้นที่นี้ยังไม่ได้ปลดล็อก', '🔒', false);
    if (D.TILES[yard.y + yard.fy + cy]?.[yard.x + yard.fx + cx] !== '.') return toast(a, 'ขุดได้เฉพาะบนพื้นหญ้า', '⛏️', false);   // not the path, the house or the hedge
    a.fpos = { ...(a.fpos || {}) };
    if (Object.entries(a.fpos).some(([o, p]) => p[0] === town.YARD_FL && (D.FURNITURE[town.fbase(o)]?.tile || D.FURNITURE[town.fbase(o)]?.sprk) && Math.floor(p[1]) === cx && Math.round(p[2]) - 1 === cy)) return toast(a, 'ช่องนี้เป็นดินแล้ว', '🟫', false);
    if (FARM.dugCount(furnOf(a)) >= FARM.digMax(a)) return toast(a, `ขุดได้สูงสุด ${FARM.digMax(a)} ช่อง${(a.yz || []).length < D.YARD.price.length ? ' ขยายสวนแล้วขุดได้เพิ่ม' : ''}`, '⛏️', false);
    if (!town.spend(a, D.ITEMS.hoe.farmLevels[a.farmKit?.hoe - 1]?.energy ?? FARM.DIG_EN)) return;
    const k = FARM.digKey(a.furniture || []); a.furniture = [...(a.furniture || []), k]; a.fpos[k] = [town.YARD_FL, cx + .5, cy + 1];
    ftool(a, 0); soilStat(a); markMe(a); town.wdAt = 0; return;
  }
  if (m.op === 'gard') return gardHire(a);
  if (m.op === 'pick') return town.pickHire(a);   // 🧺 ป้าสอย (town_picker.js)
  if (m.op === 'pickto') return town.pickTo(a);
  soilStat(a);
  const k = String(m.k || ''), f = D.FURNITURE[town.fbase(k)], pos = a.fpos?.[k], yard = D.YARDS[i];
  if (!f?.field || !furnOf(a).includes(k) || !pos || pos[0] !== town.YARD_FL) return;
  if (m.op === 'harvest' || m.op === 'ship') { if (areaId(a) !== yard.id) return; }   // 🧺 picked by a tap on the plant, from anywhere in the yard (user-set 30 Dec)
  else if (Math.hypot(a.x - (yard.x + yard.fx + pos[1]), a.y - (yard.y + yard.fy + pos[2] - .5)) > 2.2) return toast(a, 'เดินเข้าไปใกล้แปลงผักก่อน', '⚠️', false);
  a.ycrops = { ...(a.ycrops || {}) }; const pl = a.ycrops[k];
  if (f.tile) return soilFarm(a, k, m);
  if (m.op === 'plant') {
    const c = D.CROPS[m.crop]; if (!c) return;
    if (pl) return toast(a, 'แปลงนี้ปลูกอยู่แล้ว', '⚠️', false);
    const u = FARM.plantFrom(a, m.crop, FARM.FIELD_SEEDS); if (u.n < FARM.FIELD_SEEDS) return toast(a, `แปลงผักใหญ่ใช้${D.ITEMS[FARM.seedId(m.crop)].name} ${FARM.FIELD_SEEDS} เมล็ด · ซื้อได้ที่ร้านต้นไม้ 🌳`, '🌱', false);
    if (!town.spend(a, 5)) return;
    FARM.useFree(a, m.crop, u.free); town.addItem(a, FARM.seedId(m.crop), -u.bag);
    const g = FARM.growMul(ev('rain'), ev('drought'), tier(a, 'farmer'));
    a.ycrops[k] = [m.crop, now() + c.grow * 1000 * g]; markMe(a); town.wdAt = 0; town.nxEv(a, 'plant');
    ftool(a, 2); return;   // no pop-up after planting (user-set 17 Dec)
  }
  if (m.op === 'harvest') {
    if (!pl) return toast(a, 'แปลงว่าง', '⚠️', false);
    if (pl[1] > now()) return toast(a, 'พืชยังไม่โต', '🌱', false);
    if (!town.spend(a, 6)) return;
    const { n } = pickCell(a, k);
    town.addXp(a, 1, 'farmer'); markMe(a); town.quest(a, 'harvest'); stat(a, 'harvest'); town.wdAt = 0;
    if (pl[0] === 'durian') stat(a, 'durian');
    ftool(a, 3); return toast(a, `เก็บเกี่ยว ${D.ITEMS[pl[0]].icon}${D.ITEMS[pl[0]].name} ได้ ${n} หน่วย`, '🧺');
  }
}
// 🧺 one ripe plant out of its cell: into the bag, or (ship) sold by its stars. By hand (yardFarm, soilFarm) and by ป้าสอย (town_picker.js) alike
function pickCell(a, k, ship) {
  const pl = a.ycrops[k], id = pl[0], c = D.CROPS[id], p = a.fpos[k], yd = D.YARDS[a.house], grade = FARM.grade(pl); let paid = 0;
  const n = D.FURNITURE[town.fbase(k)].tile ? rint(1, 2) + FARM.yieldBonus(pl) + (Math.random() < .15 * tier(a, 'farmer') ? 1 : 0) : rint(c.min, c.max) + Math.min(5, Math.floor(lvl(a, 'farmer') / 3)) + tier(a, 'farmer');
  delete a.ycrops[k];   // save-ok (harvested)
  if (ship) {
    let total = 0;
    for (let j = 0; j < n; j++) { total += town.npcBuyPrice(a, id, FARM.CROP_RATE); const mk = town.market[id]; if (!a.ai) mk.mult = Math.max(.4, mk.mult * .985); }
    paid = town.earn(a, Math.round(total * FARM.gradeRate[grade]));
  } else town.addItem(a, id, n);
  return { id, n, grade, paid, at: [yd.x + yd.fx + p[1], yd.y + yd.fy + p[2] - 1, id, n] };
}
// soil tiles: each cell grows one plant and is sown, watered and picked one at a time
function soilFarm(a, k, m) {
  const current = a.ycrops[k];
  const installed = id => a.fpos?.[id]?.[0] === town.YARD_FL && furnOf(a).includes(id);
  if (m.op === 'fertilize') {
    const t = now();
    if (!current || current[1] <= t || current[4]) return;
    if (!town.pay(a, 5)) return;
    current[4] = 1;
    current[1] = t + (current[1] - t) * .85;
    current[5] = Math.random() < (installed('ycrow') ? .08 : .04) ? 1 : 0;
    markMe(a); town.wdAt = 0;
    return toast(a, current[5] ? 'ผักยักษ์! เก็บได้เพิ่ม 2 ชิ้น' : 'ใส่ปุ๋ยแล้ว ลดเวลาที่เหลือ 15%', '🌱');
  }

  if (m.op === 'fill') {                      // ⛏️ the hoe again on a soil cell: grass again. What grows there is lost, so the page asks first (ok)
    if (!(a.inv?.hoe > 0)) return toast(a, 'ต้องมีจอบก่อน · ซื้อได้ที่ร้านต้นไม้ 🌳', '⛏️', false);
    if (a.ycrops[k] && !m.ok) return toast(a, 'ช่องนี้มีผักปลูกอยู่', '🌱', false);
    if (!town.spend(a, D.ITEMS.hoe.farmLevels[a.farmKit?.hoe - 1]?.energy ?? FARM.DIG_EN)) return;
    const own = FARM.fillIn(a, k); ftool(a, 0); soilStat(a); markMe(a); town.wdAt = 0;
    return own && toast(a, 'เก็บแปลงดินที่ซื้อไว้เข้าคลังบ้านแล้ว วางใหม่ได้ที่ 🛋️ จัดบ้าน', '📦');
  }
  if (m.op === 'plant') {                     // 🌱 one seed into this cell
    const c = D.CROPS[m.crop]; if (!c) return;
    if (a.ycrops[k]) return toast(a, 'ช่องนี้มีผักปลูกอยู่', '🌱', false);
    const { free, bag, n } = FARM.plantFrom(a, m.crop, 1);   // 🎁 free seeds first, then seed packets from the bag
    if (!n) return toast(a, `ไม่มี${D.ITEMS[FARM.seedId(m.crop)].name} · ซื้อได้ที่ร้านต้นไม้ 🌳`, '🌱', false);
    if (!town.spend(a, FARM.SOW_EN)) return;
    FARM.useFree(a, m.crop, free); town.addItem(a, FARM.seedId(m.crop), -bag);
    const g = FARM.growMul(ev('rain'), ev('drought'), tier(a, 'farmer')), w = ev('rain') || wetCells(a).has(soilCell(a, k)) ? 1 : 0;
    const t = now(), inSeason = c.season === FARM.gardenSeason(D.dateAt(t).month);
    const duration = c.grow * 1000 * g * (w ? 1 : DRY) * (installed('ymill') ? .9 : 1);
    // [crop, ready, wet] remains compatible with existing saves.
    a.ycrops[k] = [m.crop, t + duration, w, inSeason || installed('yglass') ? 1 : 0, 0, 0, t];
    if (FARM.gardOn(a, t)) gardCrop(a, a.ycrops[k], t);
    markMe(a); town.wdAt = 0; ftool(a, 2); town.nxEv(a, 'plant');
    return;   // no pop-up after planting: the bed's sign shows 💧 for dry cells
  }
  if (m.op === 'water') {
    if (!(a.inv?.wcan > 0)) return toast(a, 'ต้องมีบัวรดน้ำก่อน · ซื้อได้ที่ร้านต้นไม้ 🌳', '🚿', false);
    const t = now(), pl = a.ycrops[k]; if (pl?.[2] !== 0 || pl[1] <= t) return toast(a, 'ช่องนี้ไม่ต้องรดน้ำ', '💧', false);
    if (!town.spend(a, FARM.WATER_EN)) return;
    waterCrop(pl, t);
    const can = D.ITEMS.wcan.farmLevels[a.farmKit?.wcan - 1];
    if (can) pl[1] = t + (pl[1] - t) * (100 - can.reduction) / 100;
    markMe(a); town.wdAt = 0; ftool(a, 1);
    if (a._wtold) return; a._wtold = 1;   // 🚿 cell after cell: the splash and the wet soil say it, the words only the first time
    return toast(a, 'รดน้ำแล้ว ผักช่องนี้โตเร็วขึ้นเท่าตัว 💧', '💧');
  }
  const ship = m.op === 'ship';
  if (ship || m.op === 'harvest') {
    if (ship && !installed('yship')) return toast(a, 'วางกล่องส่งขายในสวนก่อน', '📦', false);
    const pl = a.ycrops[k]; if (!pl || pl[1] > now()) return toast(a, 'ยังไม่มีอะไรสุก', '🌱', false);
    if (!town.spend(a, FARM.PICK_EN)) return;
    const { id, n, grade, paid, at } = pickCell(a, k, ship);
    send(a, { t: 'hvst', c: [at] });   // 🧺 "+n" floats over the cell
    if (ship) {
      town.quest(a, 'sell', n); stat(a, 'sold', n);
      toast(a, 'ส่งขาย ' + D.ITEMS[id].name + ' ' + ('⭐'.repeat(grade) || 'ธรรมดา') + ' × ' + n + ' ได้ ' + town.money(paid), '📦');
    }
    if (id === 'durian') stat(a, 'durian'); markMe(a); town.wdAt = 0; ftool(a, 3);
    if (!FARM.pickCounts(a, now())) return;
    town.addXp(a); town.quest(a, 'harvest'); stat(a, 'harvest');
    if (!ship && (a.stats?.harvest || 0) <= 5) toast(a, `เก็บเกี่ยว ${D.ITEMS[id].icon}${D.ITEMS[id].name} ${n} · ขายได้ที่ตลาดกลาง หรือเก็บไว้ให้ชาวเมืองที่ขอ`, '🧺');
  }
}
function exitRoom(a) {
  if (a.down) return;
  const room = D.roomAt(a.x, a.y);
  if (!room || Math.hypot(a.x - room.exit.x, a.y - room.exit.y) > 2.4) return;
  if (!town.cd(a, 'door', 1200, true)) return;
  if (room.rk === 'ghq') { const h = [...town.gangs.values()].find(g => g.hq?.sl === room.gs)?.hq; const e = h && GHQ.exitAt(h.tx, h.ty, D.blocked) || D.SPAWN; return teleport(a, e.x, e.y); }   // 🏴 out the front of the gang's HQ on the map
  teleport(a, room.outside.x, room.outside.y);
}

return {
  ROOM, WATER_VISITS, beds, buildingOpen, chairs, deskShut, desks, eCap, enterRoom, exitRoom, gymDecay, gymUsers, hCap, inPoolWater, nearPool, nightPass, pickCell, place,
  poolDeep, rideOff, shopOf, standUp, teleport, waterCrop, waterLeft, ySprinkle, yardFarm,
};
};
