'use strict';
// 🛵 food delivery, taxi, the doctor's car: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), DL = require('./delivery'), MKT = require('./market'), WPAY = require('./workpay');
module.exports = town => {
const {
  ROOM, ST, accounts, addItem, addXp, allJobs, areaId, buildingOpen, cd, clamp, credit, earn, ev, hasLic, hhmm, inJail, jobPay, lbNote, markMe, money, need, now,
  online, pay, pick, quest, rint, send, spend, standUp, stat, teleport, tier, toast, trackSale, wellbeing, workRow,
} = town;

// ------------------------------------------------------------------ food delivery
const orders = new Map();                          // id -> order
let nextOrder = 1;
const MENU = Object.keys(D.ITEMS).filter(k => D.ITEMS[k].menu);
const PICKUP = ST.restaurant;                      // the restaurant counter (inside)
const RESTO_OUT = D.ROOMS.find(r => r.bld === 'restaurant').outside;
// 🚕 taxi: call it on the phone (or dial its number), pick where to go; it drives up to you and drops you at the door
const TAXI = { phone: '888888', base: 35, perTile: 1.6, far: 40, wait: 3500 };
const TAXI_DEST = [
  ...D.STATIONS.filter(s => s.type === 'door' && s.area === 'town' && s.house === undefined && !s.renov).map(s => ({ id: s.id, label: s.label, icon: s.icon, x: s.x, y: s.y + .9 })),
  { id: 'park', label: 'สวนสนุก', icon: '🎡', ...D.GATES.park_in },
  { id: 'temple', label: 'วัด Lifetown', icon: '🛕', ...D.GATES.temple_in },
  { id: 'field', label: 'สนามฟุตบอล', icon: '⚽', ...D.GATES.field_in },
  { id: 'housing', label: 'หมู่บ้านจัดสรร', icon: '🏘️', ...D.GATES.housing_in },
  { id: 'square', label: 'จัตุรัสกลางเมือง', icon: '⛲', x: 50, y: 34.5 },
].filter(d => d.x !== undefined);
function taxiFee(a, d) {
  let area = areaId(a) || 'town'; if (area.startsWith('yard')) area = 'housing';
  const OUT = { field: { x: 5.5, y: 32 }, housing: { x: 50, y: 4 }, park: { x: 54, y: 57.4 }, temple: { x: 59.7, y: 72.3 } };
  const here = OUT[area] || { x: a.x, y: a.y }, there = OUT[d.id] || d;
  return Math.round(TAXI.base + Math.hypot(here.x - there.x, here.y - there.y) * TAXI.perTile + (area !== 'town' ? TAXI.far : 0) + (OUT[d.id] ? TAXI.far : 0));
}
function taxiCall(a, m) {
  if (a.down) return toast(a, 'คุณหมดสติอยู่ เรียกแท็กซี่ไม่ได้', '🚕', false);
  const ar = areaId(a);
  if (!ar || ROOM[ar]) return toast(a, 'ออกไปรอริมถนนข้างนอกก่อน แล้วค่อยเรียกแท็กซี่', '🚕', false);
  if (a.taxi) return toast(a, 'แท็กซี่กำลังมารับ รอแป๊บนึงนะ', '🚕', false);
  const d = TAXI_DEST.find(x => x.id === m.dest); if (!d) return;
  if (Math.hypot(a.x - d.x, a.y - d.y) < 3) return toast(a, 'คุณอยู่ตรงนั้นแล้ว', '🚕', false);
  const fee = taxiFee(a, d);
  if (!pay(a, fee)) return;
  a.taxi = d.id; standUp(a); if (a.ride) a.ride = ''; markMe(a);
  send(a, { t: 'taxi', phase: 'come', x: a.x, y: a.y, wait: TAXI.wait });
  toast(a, `🚕 เรียกแท็กซี่แล้ว ไป${d.label} ค่าโดยสาร ${money(fee)} · รถกำลังมารับ...`, '🚕');
  setTimeout(() => {
    if (a.taxi !== d.id) return; a.taxi = null;
    if (!a.ws || a.down || inJail(a) || a.hgI != null) { a.money += fee; a.sd = true; if (a.ws) { markMe(a); toast(a, 'เรียกแท็กซี่ไม่สำเร็จ คืนเงินแล้ว', '🚕', false); } return; }
    teleport(a, d.x, d.y);
    send(a, { t: 'taxi', phase: 'drop', x: d.x, y: d.y });
    toast(a, `🚕 ถึง${d.label}แล้ว ขอบคุณที่ใช้บริการแท็กซี่ Lifetown ครับ`, '🚕');
  }, TAXI.wait);
}
// 🚑 a doctor out in town calls the hospital car: it drives up, picks them up and brings them back to the hospital, free
function docAmb(a) {
  if (a.career !== 'doctor') return toast(a, 'เรียกรถโรงพยาบาลได้เฉพาะหมอ', '🚑', false);
  const here = D.areaAt(a.x, a.y);
  if (a.down || inJail(a) || a.hgI != null || a.taxi) return;
  if (!here || here.kind !== 'map') return toast(a, areaId(a) === 'r_hospital' ? 'คุณอยู่ในโรงพยาบาลแล้ว' : 'ออกไปรอข้างนอกก่อน แล้วค่อยเรียกรถโรงพยาบาล', '🚑', false);
  if (!cd(a, 'docamb', 20000)) return;
  a.taxi = 'amb'; standUp(a); if (a.ride) a.ride = ''; markMe(a);
  const ev = { t: 'amb', id: a.id, x: +a.x.toFixed(2), y: +a.y.toFixed(2), area: here.id }; for (const o of online.values()) if (areaId(o) === here.id) send(o, ev);
  toast(a, '🚑 เรียกรถโรงพยาบาลแล้ว รถกำลังมารับ...', '🚑');
  setTimeout(() => {
    if (a.taxi !== 'amb') return; a.taxi = null;
    if (!a.ws || a.down || inJail(a)) return;
    const R = D.AREAS.find(r => r.id === 'r_hospital'), n = town.standNear('r_hospital', R.x + R.w / 2, R.y + R.h - 2) || [R.x + R.w / 2, R.y + R.h - 2];
    teleport(a, n[0], n[1]); toast(a, '🏥 ถึงโรงพยาบาลแล้ว พร้อมรักษาคนไข้!', '🚑');
  }, 4500);
}
const deliveryFee = (x, y) => DL.fee(RESTO_OUT, D.RIDER, D.areaAt(x, y), x, y);   // 🛵 server/delivery.js
const ridersOnline = () => [...online.values()].filter(r => r.career === 'rider' && !r.down);
function orderView(o) {
  return { id: o.id, item: o.item, qty: o.qty || 1, src: o.src || 'food', state: o.state, fee: o.fee, tip: o.tip, cust: o.custName, npc: !!o.npc, rider: o.riderName || '', t: o.t,
    dest: o.npc ? { x: o.npc.x, y: o.npc.y } : null, area: o.npc ? o.npc.area : null };
}
function ordersChanged() { for (const a of online.values()) if (a.career === 'rider' || allJobs(a) || [...orders.values()].some(o => o.cust === a)) markMe(a); }
function placeOrder(a, m) {
  if (!cd(a, 'order', 10000)) return;
  const id = m.item, it = D.ITEMS[id];
  if (!it || !it.menu) return;
  if (!buildingOpen('restaurant')) return toast(a, `ร้านอาหารปิดแล้ว (เปิด ${D.HOURS.restaurant.map(hhmm).join('–')})`, '🔒', false);
  if ([...orders.values()].filter(o => o.cust === a).length >= 2) return toast(a, 'สั่งได้ทีละไม่เกิน 2 ออเดอร์', '🛵', false);
  const fee = Math.round(deliveryFee(a.x, a.y) * (ev('hungry') ? DL.BUSY : 1)), tip = clamp(Math.floor(+m.tip) || 0, 0, 500);
  const total = it.base + fee + tip;
  if (!pay(a, total)) return;
  const o = { id: nextOrder++, cust: a, custName: a.name, item: id, price: it.base, fee, tip, state: 'open', t: now(), rider: null };
  orders.set(o.id, o); markMe(a);
  const rs = ridersOnline();
  rs.forEach(r => toast(r, `🛵 ออเดอร์ใหม่! ${it.icon}${it.name} ส่งให้ ${a.name} ค่าส่ง ${money(fee)}${tip ? ` + ทิป ${money(tip)}` : ''} (เปิดแอพไรเดอร์ใน 📱)`, '🔔'));
  toast(a, rs.length ? `สั่ง ${it.icon}${it.name} แล้ว ${money(total)} รอไรเดอร์รับออเดอร์ (มีไรเดอร์ออนไลน์ ${rs.length} คน)` : `สั่ง ${it.icon}${it.name} แล้ว ${money(total)} — ตอนนี้ไม่มีไรเดอร์ ร้านจะส่งเองแต่ช้ากว่า`, '🛵');
  ordersChanged();
}
// order goods from the central market from the phone: bought from players' stalls now, a rider fetches them from the market
function placeMarketOrder(a, m) {
  const id = m.item, it = D.ITEMS[id]; if (!it) return;
  if ([...orders.values()].filter(o => o.cust === a).length >= 2) return toast(a, 'สั่งได้ทีละไม่เกิน 2 ออเดอร์', '🛵', false);
  let want = clamp(Math.floor(+m.qty) || 1, 1, 10);
  const offers = MKT.offers(accounts.values(), a, id);
  let n = 0, cost = 0; for (const [L] of offers) { const k = Math.min(L.qty, want - n); n += k; cost += k * L.price; if (n >= want) break; }
  if (!n) return toast(a, 'ตอนนี้ไม่มีผู้เล่นวางขายของชิ้นนี้', '🏪', false);
  const fee = Math.round(deliveryFee(a.x, a.y) * DL.MARKET), tip = clamp(Math.floor(+m.tip) || 0, 0, 500);
  if (!pay(a, cost + fee + tip)) return;
  let left = n; const soldBy = new Map();
  for (const [L, o] of offers) { while (left > 0 && L.qty > 0) { L.qty--; left--; credit(o, MKT.net(L.price), a); soldBy.set(o, (soldBy.get(o) || 0) + 1); } if (L.qty <= 0) o.listings = o.listings.filter(x => x !== L); if (!left) break; }
  for (const [o, k] of soldBy) { trackSale(id, k); lbNote(o, '💰', `${a.name} สั่ง ${it.icon}${it.name} ของคุณ ${k} ชิ้น`); stat(o, 'psold', k); if (o.ws) { quest(o, 'sell', k); toast(o, `${a.name} สั่ง ${it.icon}${it.name} ของคุณ ${k} ชิ้น (ไรเดอร์กำลังมารับ)`, '💰'); } }
  const o = { id: nextOrder++, cust: a, custName: a.name, item: id, qty: n, price: cost, fee, tip, state: 'open', t: now(), rider: null, src: 'market' };
  orders.set(o.id, o); markMe(a); town.wdAt = 0;
  const rs = ridersOnline();
  rs.forEach(r => toast(r, `🛵 ออเดอร์ใหม่จากตลาดกลาง! ${it.icon}${it.name} x${n} ส่งให้ ${a.name} ค่าส่ง ${money(fee)}${tip ? ` + ทิป ${money(tip)}` : ''}`, '🛵'));
  toast(a, `สั่ง ${it.icon}${it.name} x${n} แล้ว ${money(cost + fee + tip)} · ${rs.length ? `รอไรเดอร์ไปรับที่ตลาด (ออนไลน์ ${rs.length} คน)` : 'ยังไม่มีไรเดอร์ออนไลน์ ถ้าไม่มีใครรับใน 10 นาที ของจะส่งเข้ากระเป๋าให้เอง'}`, '🛵');
  ordersChanged();
}
function spawnNpcOrder() {
  const spots = [...D.STATIONS.filter(s => s.type === 'door' && s.house !== undefined && s.area === 'housing'), ...D.STATIONS.filter(s => s.type === 'seat' && (s.area === 'town' || s.area === 'housing'))];
  const s = pick(spots), id = pick(MENU);
  const fee = Math.round(deliveryFee(s.x, s.y) * (ev('hungry') ? DL.BUSY : 1));
  const o = { id: nextOrder++, cust: null, custName: pick(D.NPC_NAMES), item: id, price: 0, fee, tip: rint(0, 3) ? 0 : rint(10, D.RIDER.tipMax),
    state: 'open', t: now(), rider: null, npc: { x: s.x, y: s.y + (s.type === 'door' ? .4 : 0), area: s.area } };
  orders.set(o.id, o); ordersChanged();
}
// an NPC customer waits at the delivery spot (in front of their house / on a bench) while a rider has their order
function custNpcAdd(o) {
  if (!o.npc || town.npcs.some(n => n.custOf === o.id)) return;
  const sp = D.blocked(o.npc.x, o.npc.y) ? (town.standNear(o.npc.area, o.npc.x, o.npc.y) || [o.npc.x, o.npc.y]) : [o.npc.x, o.npc.y];
  o.npc.x = sp[0]; o.npc.y = sp[1];
  town.npcs.push({ id: -(2000 + o.id), custOf: o.id, name: `${o.custName} (รออาหาร)`, area: o.npc.area, x: sp[0], y: sp[1], f: 6, path: [], wait: 1e9, look: town.randLook(), g: Math.random() < .5 ? 'f' : 'm', speed: 1, next: () => null, stay: () => 1e9 });
  town.npcRosterDirty = true;
}
function custNpcDel(o) { const i = town.npcs.findIndex(n => n.custOf === o.id); if (i >= 0) { town.npcs.splice(i, 1); town.npcRosterDirty = true; } }
function cancelOrder(o, why) {
  orders.delete(o.id); custNpcDel(o);
  if (o.cust && o.src === 'market') { addItem(o.cust, o.item, o.qty || 1); o.cust.money += o.fee + o.tip; o.cust.sd = true; markMe(o.cust); toast(o.cust, `ส่งของจากตลาดไม่สำเร็จ (${why}) · ${D.ITEMS[o.item].name} x${o.qty || 1} ใส่กระเป๋าให้แล้ว คืนค่าส่ง`, '↩️', false); }
  else if (o.cust) { o.cust.money += o.price + o.fee + o.tip; o.cust.sd = true; markMe(o.cust); toast(o.cust, `ออเดอร์ ${D.ITEMS[o.item].name} ถูกยกเลิก (${why}) คืนเงินแล้ว`, '↩️', false); }
  if (o.rider) toast(o.rider, `ออเดอร์ของ ${o.custName} ถูกยกเลิก (${why})`, '↩️', false);
  ordersChanged();
}
function finishOrder(o, rider) {
  orders.delete(o.id); custNpcDel(o);
  if (o.cust) { addItem(o.cust, o.item, o.qty || 1); markMe(o.cust); o.cust.sd = true; }
  if (rider) {
    const t = now(), row = workRow(rider, 'rider', t), fee = WPAY.fast(o.fee * D.RIDER.mul, (t - Math.max(o.takenAt || 0, rider.rdT || 0)) / 1000); rider.rdT = t;   // the city tops up the customer's fee (22 ธ.ค.: x1.25 → x2.9)
    const got = earn(rider, (fee * (1 + WPAY.bonus(row)) * (1 + [0, .1, .2, .35][tier(rider, 'rider')]) * jobPay(rider) + o.tip) * wellbeing(rider));
    addXp(rider); stat(rider, 'delivered'); quest(rider, 'deliver');
    toast(rider, `ส่ง${o.src === 'market' ? 'ของ' : 'อาหาร'}ให้ ${o.custName} สำเร็จ! ได้ ${money(got)}${o.tip ? ` (รวมทิป ${money(o.tip)})` : ''}${WPAY.bonus(row) ? ' · ' + WPAY.words(row) : ''}`, '🛵');
    if (o.cust) toast(o.cust, `${rider.name} มาส่ง ${D.ITEMS[o.item].icon}${D.ITEMS[o.item].name} แล้ว! (อยู่ในกระเป๋า 🎒)`, '🛵');
  } else if (o.cust) toast(o.cust, `${o.src === 'market' ? 'ตลาดกลางส่งของให้เอง' : 'ร้านมาส่ง'} ${D.ITEMS[o.item].icon}${D.ITEMS[o.item].name}${o.qty > 1 ? ' x' + o.qty : ''} แล้ว (อยู่ในกระเป๋า 🎒)`, '🛵');
  ordersChanged();
}
function riderAct(a, m) {
  const o = orders.get(+m.id);
  if (m.t === 'order_cancel') { if (o && o.cust === a && o.state === 'open') { if (o.src === 'market') return toast(a, 'ออเดอร์ตลาดกลางยกเลิกเองไม่ได้ รอไรเดอร์ส่งหรือระบบส่งอัตโนมัติใน 10 นาที', '🛵', false); cancelOrder(o, 'ลูกค้ายกเลิก'); } return; }
  if (!need(a, 'rider')) return;
  if (!o) return toast(a, 'ออเดอร์นี้ไม่มีแล้ว', '🛵', false);
  if (m.t === 'order_take') {
    if (o.state !== 'open') return toast(a, 'มีไรเดอร์คนอื่นรับไปแล้ว', '🛵', false);
    if (o.cust === a) return toast(a, 'รับออเดอร์ของตัวเองไม่ได้', '🛵', false);
    if ([...orders.values()].filter(x => x.rider === a).length >= 3) return toast(a, 'รับได้ทีละไม่เกิน 3 ออเดอร์', '🛵', false);
    if (!hasLic(a, 'driving')) return send(a, { t: 'needlic', why: 'รับออเดอร์' });   // 🪪 a card with the way to the test
    if (!spend(a, 5)) return;                       // every job / quest costs energy
    o.state = 'taken'; o.rider = a; o.riderName = a.name; o.takenAt = now(); custNpcAdd(o);
    if (o.cust) toast(o.cust, `${a.name} รับออเดอร์แล้ว กำลังไปรับ${o.src === 'market' ? 'ของที่ตลาด' : 'อาหารที่ร้าน'}`, '🛵');
    toast(a, o.src === 'market' ? 'รับออเดอร์แล้ว! ไปรับของที่ตลาดกลางก่อน' : 'รับออเดอร์แล้ว! ไปรับอาหารที่เคาน์เตอร์ร้านอาหารก่อน', '🛵');
    return ordersChanged();
  }
  if (m.t === 'order_drop') { if (o.rider === a) { o.state = 'open'; o.rider = null; o.riderName = ''; custNpcDel(o); ordersChanged(); } return; }
  if (m.t === 'order_deliver') {
    if (o.rider !== a || o.state !== 'picked') return toast(a, o.src === 'market' ? 'ยังไม่ได้รับของจากตลาดกลาง' : 'ยังไม่ได้รับอาหารจากร้าน', '🛵', false);
    const tgt = o.cust ? o.cust : o.npc, ok = tgt && areaId(a) === (o.cust ? areaId(o.cust) : o.npc.area) && Math.hypot(a.x - tgt.x, a.y - tgt.y) < 2.5;
    if (o.cust && !o.cust.ws) return cancelOrder(o, 'ลูกค้าออฟไลน์');
    if (!ok) return toast(a, `ต้องไปให้ถึงตัวลูกค้าก่อน (${o.custName})`, '📍', false);
    return finishOrder(o, a);
  }
}

return {
  RESTO_OUT, TAXI, TAXI_DEST, cancelOrder, custNpcDel, docAmb, finishOrder, orderView, orders, ordersChanged, placeMarketOrder, placeOrder, riderAct, ridersOnline,
  spawnNpcOrder, taxiCall,
};
};
