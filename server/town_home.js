'use strict';
// 🏠 beds, comfort, aquarium, the village homes, condo, upgrades, bills: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const CTC = require('./contacts'), D = require('./data'), EER = require('./eerie'), HU = require('./homeup');
const PLUSH = require('./plush');
module.exports = town => {
const {
  ST, areaId, blocks, byPhone, eCap, feed, friendAct, furnOf, hCap, hidden, hourNow, inJail, inOwnHome, isAdmin, ledSweep, lk, markMe, money, now, online, paperAdd,
  pick, send, sleepWell, teleport, toast, wwIn, znIn,
} = town;

// 🛏️ every piece whose name starts with "เตียง" is a bed you can sleep in (bought beds too, 13 Dec)
const isBed = k => /^เตียง/.test(D.FURNITURE[fbase(k)]?.name || '');
const bedPos = a => { const ok = k => { const p = a.fpos?.[k]; return p?.[0] && p[0] !== YARD_FL ? p : null; };
  if (!a.fpos?.sbed) return null;                 // the home's own bed never moved: its default spot
  if (ok('sbed')) return ok('sbed');
  for (const k of furnOf(a)) if (k !== 'sbed' && isBed(k) && ok(k)) return ok(k);
  return undefined; };   // undefined: no bed placed at all
// the sleep spot follows the owner's bed when they move it
function syncBed(a) {
  const i = a.house; if (!(i >= 0)) return; const s = ST['hbed' + i]; if (!s) return;
  const room = D.ROOMS.find(r => r.id === s.room); if (!room) return;
  const p = bedPos(a), fl = p?.[0] || 1;   // the home's bed, or any other bed placed indoors (13 Dec); none placed: spot back to default
  const r = fl === 1 ? room : D.ROOMS.find(q => q.id === `${room.id}_f${fl}`); if (!r) return;   // the sleep spot follows the bed to any floor
  const x = p ? p[1] : 3.4, y = p ? p[2] : 3.3;
  s.x = r.x + (r.fx || 0) + x; s.y = r.y + (r.fy || 0) + y + .4; s.area = r.id;
}
const fbase = k => String(k).split('#')[0];   // partition pieces can be owned many times: wdoor, wdoor#2, wdoor#3 ...
const FURN_MULTI_MAX = 40;
const YARD_FL = 9;                                   // fpos floor number that means "out in the yard"
// every new home comes with two vegetable fields already laid out either side of the path
function starterYard(a) {
  a.yfree = 1; a.fpos = { ...(a.fpos || {}) };
  for (const [k, x] of [['gfield', 12.5], ['gfield#2', 19.5]]) if (!(a.furniture || []).includes(k)) { a.furniture = [...(a.furniture || []), k]; a.fpos[k] = [YARD_FL, x, 16]; }
}
const yardOpen = (a, z) => D.YARD.start.includes(z) || (a.yz || []).includes(z);   // bought furniture + login-reward pieces (kept even without a house)
const COMFORT_MAX = 30;   // a big catalogue: comfort stops adding up past this
// 🐠 home aquarium: fish put into your tanks swim there for visitors to see and add comfort on top of the furniture cap
const AQ = { slots: { aqua: 4, xaquarium: 6 }, max: 10, comfort: [0, 0, 1, 2, 3, 5, 7], cmax: 10 };
const aqSlots = a => a.hown ? Math.min(AQ.max, furnOf(a).reduce((t, k) => t + (AQ.slots[fbase(k)] || 0), 0)) : 0;
const aqShown = a => (a.aq || []).slice(0, aqSlots(a));
const aqComfort = a => Math.min(AQ.cmax, aqShown(a).reduce((t, id) => t + (AQ.comfort[D.ITEMS[id]?.rar || 1] || 0), 0));
const comfort = a => a.hown ? Math.min(COMFORT_MAX, PLUSH.nice(furnOf(a), D).reduce((s, k) => s + (D.FURNITURE[fbase(k)]?.comfort || 0), 0)) + aqComfort(a) : 0;
function aqAct(a, m) {
  if (!town.cd(a, 'aq', 400, true)) return;
  a.aq = a.aq || [];
  if (m.op === 'put') {
    const id = m.item, it = D.ITEMS[id], n = aqSlots(a);
    if (!n) return toast(a, 'ต้องมีบ้านและซื้อ 🐠 ตู้ปลา ที่ร้านเฟอร์นิเจอร์ก่อน', '🐠', false);
    if (it?.kind !== 'fish' || !(a.inv[id] > 0)) return toast(a, 'ไม่มีปลาตัวนี้ในกระเป๋า', '⚠️', false);
    if (a.aq.length >= n) return toast(a, `ตู้ปลาเต็มแล้ว (${n} ช่อง) ซื้อตู้เพิ่มได้สูงสุด ${AQ.max} ช่อง`, '🐠', false);
    town.addItem(a, id, -1); a.aq.push(id); a.sd = true; markMe(a); town.wdAt = 0;
    return toast(a, `ปล่อย ${it.icon}${it.name} ลงตู้ปลาที่บ้านแล้ว${AQ.comfort[it.rar || 1] ? ` · ความสบาย +${AQ.comfort[it.rar || 1]}` : ''}`, '🐠');
  }
  if (m.op === 'take') {
    const i = Math.floor(+m.i); if (!(i >= 0 && i < a.aq.length)) return;
    const [id] = a.aq.splice(i, 1); town.addItem(a, id, 1); a.sd = true; markMe(a); town.wdAt = 0;
    return toast(a, `เอา ${D.ITEMS[id]?.icon || '🐟'}${D.ITEMS[id]?.name || id} ออกจากตู้ใส่กระเป๋าแล้ว`, '🐠');
  }
}

// ------------------------------------------------------------------ world objects owned by players
const houses = D.HOUSE_PRICES.map(() => null);    // house idx -> owner account
const tenants = D.HOUSE_PRICES.map(() => null);   // (renting was removed; kept empty so old checks stay harmless)
// 🏘️ the village is made of the homes of the players who are online: each owner gets a free plot while around,
// and the plot is freed when they leave (once their guests have gone too)
const PLOT_AREAS = D.HOUSE_PRICES.map((_, i) => new Set([...D.ROOMS.filter(r => r.rk === 'house' && r.house === i).map(r => r.id), 'yard' + i]));
const plotByArea = new Map();
PLOT_AREAS.forEach((areas, i) => { for (const id of areas) plotByArea.set(id, i); });
const plotBusy = (i, but) => [...online.values()].some(o => o !== but && o.ws && PLOT_AREAS[i].has(areaId(o)));
const friendOf = (o, a) => !!o && CTC.has(o, a.phone);
const wears = o => isAdmin(o) ? o.outfit || '' : town.outfitOf(o), faceOf = o => CTC.face(o, wears);
const ctcSee = a => ({ find: p => byPhone.get(p), secret: isAdmin, away: o => hidden(o) || blocks(o, a), blocked: o => blocks(o, a), home: o => o.hown && o.house >= 0 && canVisit(a, o.house), doing: friendAct, wears });   // 📇 what a may see of a friend (server/contacts.js)
const canVisit = (a, i) => !!houses[i] || isAdmin(a) && a.god?.doors;   // 🏡 every home is open to visitors (house contest)
const inVillage = o => { const id = areaId(o); return id === 'housing' || PLOT_AREAS.some(S => S.has(id)); };
// force: the player is in the village or going home: when every plot is taken, borrow one from an owner who is offline
// (kept a few minutes after a disconnect) or away from the village the longest — their home comes back on another plot later
function plotGive(a, force) {
  if (!a.hown || a.house >= 0) return a.house;
  let free = houses.map((h, i) => i).filter(i => !houses[i] && !plotBusy(i));
  if (!free.length && force) {
    let cand = houses.map((o, i) => [o, i]).filter(([o, i]) => o && o !== a && !plotBusy(i) && !(o.ws && inVillage(o)))
      .sort(([p], [q]) => (q.bh ? 1 : 0) - (p.bh ? 1 : 0) || (p.ws ? 1 : 0) - (q.ws ? 1 : 0) || (p.homeT || 0) - (q.homeT || 0));   // 🤖 AI players' homes give way first
    if (!cand.length) cand = houses.map((o, i) => [o, i]).filter(([o, i]) => o && o !== a && !plotBusy(i))
      .sort(([p], [q]) => (p.homeT || 0) - (q.homeT || 0));
    if (cand.length) { const [o, i] = cand[0]; houses[i] = null; o.house = -1; if (o.ws) markMe(o); free = [i]; }
  }
  if (!free.length) return -1;
  const i = pick(free); houses[i] = a; a.house = i; a.fixYard = 1; markMe(a); town.wdAt = 0;
  return i;
}
function plotTick() {
  // a plot is kept 5 minutes after its owner disconnects (a phone dropping off the network no longer loses the house)
  houses.forEach((o, i) => { if (o && !o.bh && (!o.hown || !o.ws && now() - (o.lastOff || 0) > 5 * 60e3) && !plotBusy(i, o)) { houses[i] = null; o.house = -1; town.wdAt = 0; } });
  for (const a of online.values()) if (a.ws && a.house >= 0 && PLOT_AREAS[a.house].has(areaId(a))) a.homeT = now();   // last time at home
  for (const n of town.bots()) { const h = n.bot.home; if (h.house >= 0) continue; const free = houses.map((o, i) => i).filter(i => !houses[i] && !plotBusy(i)); if (free.length > 2) { const i = pick(free); houses[i] = h; h.house = i; town.wdAt = 0; } }   // 🤖 AI players live in the village too (2 plots kept free for people)
  for (const a of online.values()) if (a.ws && a.hown && a.house < 0 && plotGive(a, inVillage(a)) >= 0 && a.wakeHome) { a.wakeHome = 0; const y = D.YARDS[a.house]; if (y) teleport(a, y.spawn.x, y.spawn.y); }
}
// 🏢 Life Condo: rent a room by the week at the lobby counter (for players without a house, or anyone who wants a flat in town).
// The 12 room interiors are lent out like the house plots: the lift gives a renter one that nobody is in, styled their way,
// and it is freed again once they have left. a.condo = { until, style, no }
const CONDO = { week: 2000, maxDays: 28, sleep: 50, styles: { min: '🤍 มินิมอลไม้ขาว', pink: '🎀 พาสเทลชมพู', loft: '🖤 ลอฟต์อินดัสเทรียล', thai: '🪷 ไทยโมเดิร์น' } };
const CONDO_ROOMS = D.ROOMS.filter(r => r.rk === 'condounit'), condoUnits = CONDO_ROOMS.map(() => null);
const condoOk = a => !!a.condo && a.condo.until > now();
const condoIn = (i, but) => [...online.values()].some(o => o !== but && o.ws && areaId(o) === CONDO_ROOMS[i].id);
function condoUnit(a) {
  let i = condoUnits.indexOf(a); if (i >= 0) return i;
  i = condoUnits.findIndex((o, j) => !condoIn(j) && (!o || !o.ws || areaId(o) !== CONDO_ROOMS[j].id)); if (i < 0) return -1;
  condoUnits[i] = a; town.wdAt = 0; return i;
}
function condoAct(a, s, m) {
  const k = s.type + '.' + m.a;
  if (k === 'condo.rent') {
    const w = Math.max(1, Math.min(4, m.w | 0)), from = condoOk(a) ? a.condo.until : now(), until = from + w * 7 * 864e5;
    if (until - now() > CONDO.maxDays * 864e5 + 60e3) return toast(a, `เช่าล่วงหน้าได้สูงสุด ${CONDO.maxDays} วัน`, '🏢', false);
    if (!town.cd(a, 'condo', 1500) || !town.pay(a, CONDO.week * w)) return;
    const first = !a.condo;
    a.condo = { until, style: a.condo?.style || 'min', no: a.condo?.no || `${2 + Math.floor(Math.random() * 5)}${String(1 + Math.floor(Math.random() * 8)).padStart(2, '0')}` };
    ledSweep(a, '🏢 ค่าเช่าคอนโด'); markMe(a); town.wdAt = 0;
    if (first) paperAdd(`🏢 ${a.name} ย้ายเข้าคอนโด Life Condo ห้อง ${a.condo.no}`, [lk(a)]);
    return toast(a, `🏢 เช่าห้อง ${a.condo.no} แล้ว ${w} สัปดาห์ · ขึ้นลิฟต์ไปห้องได้เลย`, '🔑');
  }
  if (k === 'condo.style') {
    if (!a.condo || !CONDO.styles[m.s]) return;
    a.condo.style = m.s; markMe(a); town.wdAt = 0;
    return toast(a, `เปลี่ยนห้องเป็นสไตล์${CONDO.styles[m.s]}แล้ว`, '🛋️');
  }
  if (k === 'celev.up') {
    if (!condoOk(a)) return toast(a, a.condo ? 'สัญญาเช่าหมดแล้ว ต่อสัญญาที่เคาน์เตอร์นิติบุคคลก่อน' : 'ต้องเช่าห้องก่อน ที่เคาน์เตอร์นิติบุคคลข้างลิฟต์', '🔑', false);
    const i = condoUnit(a); if (i < 0) return toast(a, 'ลิฟต์คนแน่นมาก รอสักครู่แล้วลองใหม่นะ', '🛗', false);
    if (!town.cd(a, 'door', 1200, true)) return;
    const R = CONDO_ROOMS[i]; return teleport(a, R.spawn.x, R.spawn.y);
  }
  if (k === 'cbed.sleep') {
    if (condoUnits[s.idx] !== a || !condoOk(a)) return toast(a, 'นอนได้เฉพาะคนเช่าห้องนี้', '🔒', false);
    if (!town.sleepCd(a)) return;
    const e = CONDO.sleep;
    town.enLog(a, Math.min(eCap(a), a.energy + e) - a.energy, 'นอนที่คอนโด'); a.energy = Math.min(eCap(a), a.energy + e); a.health = Math.min(hCap(a), a.health + 5); sleepWell(a);
    a.usage = { sleep: (a.usage?.sleep || 0) + 1 }; town.joy(a, 6); markMe(a);
    if (EER.at317(hourNow())) { const b = EER.busStop(D.STATIONS); if (b) { teleport(a, b.x, b.y + 1); return toast(a, EER.TXT.sleepwalk, '🚏'); } }   // 🌙 went to bed at 03:17: wakes up at the bus stop
    return toast(a, `นอนหลับสบายในห้อง ${a.condo.no} พลังงาน +${e} 😊`, '😴');
  }
}
setInterval(() => { try {
  for (const p of online.values()) {   // back from a disconnect inside a room: keep it if it is still free, else down to the lobby
    const i = p.ws ? CONDO_ROOMS.findIndex(R => R.id === areaId(p)) : -1;
    if (i < 0 || condoUnits[i] === p) continue;
    if (!condoUnits[i] && condoOk(p) && condoUnits.indexOf(p) < 0) { condoUnits[i] = p; town.wdAt = 0; } else teleport(p, CONDO_ROOMS[i].outside.x, CONDO_ROOMS[i].outside.y);
  }
  condoUnits.forEach((o, i) => {
    const inside = o && o.ws && areaId(o) === CONDO_ROOMS[i].id;
    if (inside && !condoOk(o)) { toast(o, 'สัญญาเช่าคอนโดหมดแล้ว ต่อสัญญาได้ที่เคาน์เตอร์ในล็อบบี้', '🏢', false); teleport(o, CONDO_ROOMS[i].outside.x, CONDO_ROOMS[i].outside.y); }
    else if (o && !inside && !condoIn(i)) { condoUnits[i] = null; town.wdAt = 0; }
  });
} catch (e) { console.error('condo', e); } }, 10000).unref?.();
// 🏡 the one page where a home grows (server/homeup.js): at home, in the yard or at the estate office
const homeNear = a => inOwnHome(a) || (s => !!s && areaId(a) === s.area && Math.hypot(a.x - s.x, a.y - s.y) < 6)(D.STATIONS.find(s => s.type === 'estate'));
function homeUp(a, op, z, here = false) {
  if (!here && !homeNear(a)) return toast(a, 'ขยายบ้านได้ตอนอยู่ในบ้านหรือสวนของคุณ หรือที่สำนักงานอสังหาฯ', '🏡', false);
  const q = HU.quote(a, op, z, D); if (q.no) return toast(a, q.no, '🏡', false);
  if (!town.pay(a, q.price)) return;
  const g = HU.grow(a, op, z, D); markMe(a); town.wdAt = 0; town.joy(a, 15);
  feed(op === 'lv' ? `🏡 ${a.name} อัปเกรดบ้านเป็น "${g.name}" (ขั้น ${g.to}/${D.HOME_LV.length})` : op === 'floor' ? `🏗️ ${a.name} ต่อเติมบ้านเป็น ${g.to} ชั้นแล้ว!` : `🌳 ${a.name} ขยายสวนรอบบ้านเป็น ${g.to}/${D.YARD.n} ส่วน`);
  return send(a, { t: 'homeup', ...g });   // the "your home grew" card with before / after
}
function goHome(a, o = a) {
  if (a.down || inJail(a) || a.hgI != null || wwIn(a) || znIn(a)) return toast(a, wwIn(a) || znIn(a) ? 'คุณเข้าร่วมกิจกรรมอยู่ วาร์ปกลับบ้านไม่ได้จนกว่าจะจบ!' : 'ตอนนี้วาร์ปไปบ้านไม่ได้', '🔒', false);
  if (o !== a && o.ws && o.house < 0 && !blocks(o, a)) plotGive(o, true);   // 🏡 a friend at the door: the home gets its plot now
  if (o !== a && (blocks(o, a) || !canVisit(a, o.house))) return toast(a, `${o.name} ยังไม่ได้บันทึกเบอร์คุณเป็นเพื่อน เข้าบ้านไม่ได้`, '🔒', false);
  const i = o === a ? plotGive(a, true) : o.house;
  if (i < 0) return toast(a, o === a ? 'หมู่บ้านเต็มชั่วคราว รอสักครู่จะมีที่ว่าง' : `${o.name} ยังไม่มีบ้านตั้งในหมู่บ้านตอนนี้`, '🏘️', false);
  const y = D.YARDS[i]; if (!y) return;
  if (!town.cd(a, 'door', 1200, true)) return;
  teleport(a, y.spawn.x, y.spawn.y);
  if (o !== a && o.ws) toast(o, `🏡 ${a.name} มาเยี่ยมบ้านคุณ`, '🏡');
}

// ------------------------------------------------------------------ water & electricity (billed every in-game month)
function billUp(a) {
  if (a.bills?.length || a.utilOff) { a.bills = []; a.utilOff = false; markMe(a); }   // ค่าน้ำค่าไฟ removed: clear old bills / cut-offs
  return;
  const cur = D.monthIdx(now());
  if (a.billMonth == null) { a.billMonth = cur; return; }
  if (a.billMonth >= cur) return;
  // billMonth only moves while the player is online, so it is the last month they played: only that month is billed (and an
  // older unpaid bill turns late); the months they were away are skipped: no bill, no late fee, no cut-off
  const away = cur - a.billMonth > 1;   // back after missing a whole month: unpaid bills get this month to be paid, no cut-off on login
  let n = 0;
  while (a.billMonth < cur && n < 1) {
    a.billMonth++; n++;
    const home = town.holdsHome(a);
    // an unpaid bill from before last month: water and power get cut, plus a late fee
    if (!away) for (const b of a.bills || []) if (!b.late && a.billMonth > b.m + 1) {
      b.late = true; const fee = Math.round((b.water + b.elec) * D.UTIL.lateFee); b.elec += fee; a.utilOff = true;
      toast(a, `ค้างค่าน้ำค่าไฟเกินกำหนด! ถูกตัดน้ำตัดไฟ + ค่าปรับ ${money(fee)} (นอนที่บ้านไม่ได้)`, '🔌', false); town.joy(a, -10);
    }
    if (home < 0) continue;
    const sl = Math.min(20, a.usage?.sleep || 0), cf = houses[home] === a ? comfort(a) : 0;
    const bill = { m: a.billMonth - 1, home, water: D.UTIL.water + D.UTIL.waterPerSleep * sl, elec: D.UTIL.elec + D.UTIL.elecPerComfort * cf + D.UTIL.elecPerSleep * sl };
    a.bills = [...(a.bills || []), bill]; a.usage = { sleep: 0 };
    const dt = D.MONTHS[(bill.m) % 12];
    toast(a, `📬 บิลค่าน้ำ ${money(bill.water)} + ค่าไฟ ${money(bill.elec)} ประจำเดือน${dt} มาแล้ว จ่ายภายในสิ้นเดือนหน้า (ธนาคาร / แอพมือถือ)`, '🧾');
  }
  a.billMonth = cur; markMe(a);
}
function payBills(a) {
  const due = (a.bills || []).reduce((s, b) => s + b.water + b.elec, 0);
  if (!due) return toast(a, 'ไม่มีบิลค้างจ่าย', '🧾');
  if (!town.pay(a, due)) return;
  a.bills = []; const was = a.utilOff; a.utilOff = false; markMe(a);
  toast(a, `จ่ายค่าน้ำค่าไฟ ${money(due)} เรียบร้อย${was ? ' — ต่อน้ำต่อไฟให้แล้ว' : ''}`, '🧾');
}

return {
  FURN_MULTI_MAX, PLOT_AREAS, YARD_FL, aqAct, aqShown, aqSlots, bedPos, billUp, canVisit, comfort, condoAct, condoUnits, ctcSee, faceOf, fbase, friendOf, goHome,
  homeNear, homeUp, houses, isBed, payBills, plotByArea, plotGive, plotTick, starterYard, syncBed, tenants, wears, yardOpen,
};
};
