'use strict';
// 🌱 newcomers: first days, starter goals, signs, inviting friends, the town book: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const CHEF = require('./chef'), CTC = require('./contacts'), D = require('./data'), ANYF = require('./anyfish')(D.ANY), FARM = require('./farm'), NBM = require('./newbie'), NX = require('./nextgoal'),
  OB = require('./onboard'), PUSH = require('./push'), Q = require('./quests'), TGD = require('./tguide'), TR = require('./tour');
module.exports = town => {
const {
  ST, accounts, areaId, credit, earn, feed, furnOf, givePet, inOwnHome, isAdmin, jobPay, ledSweep, lk, lvl, markMe, money, now, send, stat, sysMail, toast,
} = town;

// 🌱 v2 newcomers, once a day (login, and every minute while online so midnight counts): the egg hatches, the day-2 gift arrives
function nbDaily(a) {
  if (!NBM.isV2(a)) return;
  const day = town.dayKey();
  if (NBM.eggReady(a, day)) { a.nb.egg.h = day; a.sd = true; const id = givePet(a), n = a.nb.egg.n; if (id && n) { a.pnames = { ...(a.pnames || {}), [id]: n }; markMe(a); town.sendRoster(); } }
  if (NBM.giftDue(a, day, town.dayKeyAt(a.nb.t0))) { a.nb.g2 = day; NBM.mark(a, 'day2', now()); sysMail(a, '🎁 ยินดีต้อนรับกลับมาวันที่ 2!\n\nดีใจที่กลับมาเล่นนะ นี่ของขวัญจากเมือง: 🛴 สกู๊ตเตอร์ไฟฟ้าฟรี! เปิดรับได้เลย', NBM.GIFT2); }
}
// 🔔 the newcomer's egg hatched while they are away: the phone says so once
setInterval(() => { try { const t = now(), day = town.dayKey(); for (const o of accounts.values()) if (NBM.eggCall(o, day, t)) { const e = o.nb.egg; e.s = 1; o.sd = true; town.dirty = true; PUSH.send(o, '🐣 ไข่ของคุณฟักแล้ว!', `${e.n ? 'เจ้า' + e.n : 'ลูกสัตว์ตัวแรก'}ออกจากไข่แล้ว เข้ามาดูว่าเป็นตัวอะไร`, { tag: 'nbegg' }); } } catch (e) { console.error('nbEggTick', e.message); } }, 60e3).unref?.();
// ------------------------------------------------------------------ invite friends: a code to share; the new player gets an egg, the inviter an egg + 10 gems (in the mailbox)
const REF = { gems: 10, max: 20, newHours: 72, needMin: 30 };   // the inviter is paid once the friend has really played 30 minutes
function refCode(a) {
  if (a.rcode) return a.rcode;
  const C = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c;
  do { c = ''; for (let i = 0; i < 6; i++) c += C[Math.floor(Math.random() * C.length)]; } while ([...accounts.values()].some(o => o.rcode === c));
  a.rcode = c; a.sd = true; return c;
}
// what the invite page shows: the code, the numbers, and the friends who came with it (faces, minutes played so far)
function refSend(a) {
  const me0 = lk(a), L = a.refN ? [...accounts.values()].filter(o => o.refBy && !o.ban && (o.refBy === me0 || accounts.get(o.refBy) === a)).slice(-REF.max).map(o => ({ n: o.name, f: CTC.face(o, town.wears), m: o.refPend ? Math.min(REF.needMin, o.actMin || 0) : REF.needMin })) : [];
  send(a, { t: 'refcode', code: refCode(a), n: a.refN || 0, paid: a.refPaid || 0, max: REF.max, need: REF.needMin, by: a.refBy ? 1 : 0, canUse: !a.refBy && now() - (a.created || 0) < REF.newHours * 3600e3 ? 1 : 0, gems: REF.gems, L });
}
function refUse(a, code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (a.refBy) return toast(a, 'คุณใส่โค้ดเพื่อนไปแล้ว', '🎟️', false);
  if (now() - (a.created || 0) > REF.newHours * 3600e3) return toast(a, `ใส่โค้ดเพื่อนได้เฉพาะผู้เล่นใหม่ภายใน ${REF.newHours / 24} วันแรก`, '🎟️', false);
  const o = [...accounts.values()].find(x => x.rcode === code);
  if (!o) return toast(a, 'ไม่พบโค้ดนี้ ตรวจดูอีกครั้งนะ', '🎟️', false);
  if (o === a) return toast(a, 'ใส่โค้ดของตัวเองไม่ได้', '🎟️', false);
  if ((a.devs || []).some(d => (o.devs || []).includes(d))) return toast(a, 'ใช้โค้ดชวนเพื่อนจากเครื่องเดียวกันไม่ได้', '🎟️', false);
  a.refBy = lk(o); a.sd = true; o.refN = (o.refN || 0) + 1; o.sd = true;
  sysMail(a, `🎉 ยินดีต้อนรับ! คุณใส่โค้ดของ ${o.name} รับไข่สัตว์เลี้ยงปริศนา 1 ใบ แล้วเปิดในกระเป๋าเพื่อฟักเลย`, { eggs: 1 });
  a.refPend = 1;
  sysMail(o, `🎟️ ${a.name} ใช้โค้ดชวนเพื่อนของคุณแล้ว! เมื่อเพื่อนเล่นครบ ${REF.needMin} นาที คุณจะได้ไข่สัตว์เลี้ยงสุ่ม 1 ใบ และ 💎${REF.gems}`);
  markMe(a); toast(a, `ใช้โค้ดของ ${o.name} แล้ว! ไปรับไข่ที่จดหมาย ✉️`, '🎟️'); town.mtJoin(a, o);   // 🤝 the friend becomes their helper, if they can
}

// 🌱 a new player's first three (Thai) days: come back each day for a bigger gift
const N3 = [{ gems: 5, money: 500 }, { gems: 10, money: 1500 }, { gems: 20, money: 5000 }];
function n3View(a) {
  if (!a.created || isAdmin(a)) return null; const day = town.dayDiff(town.dayKey(), town.dayKeyAt(a.created)); if (day < 0 || day > 2) return null;
  return { t: 'n3', day, got: a.n3 || [], rw: N3 };
}
function n3Claim(a) {
  const v = n3View(a); if (!v || v.got.includes(v.day)) return; const r = N3[v.day];
  a.n3 = [...v.got, v.day]; a.gems = (a.gems || 0) + r.gems; earn(a, r.money, true); town.joy(a, 5); markMe(a);
  toast(a, `🌱 ของขวัญวันที่ ${v.day + 1}: 💎${r.gems} + ${money(r.money)}${v.day < 2 ? ` · พรุ่งนี้มารับ 💎${N3[v.day + 1].gems} + ${money(N3[v.day + 1].money)}` : ' · ครบ 3 วันแล้ว เก่งมาก!'}`, '🌱');
  send(a, n3View(a));
}

// 🌱 starter path: six small steps for the first ten minutes (first money, first thing bought, first hello), each paid at once;
// all six = a pet egg. Shown in place of today's quests until done. Players who started before this keep playing as they were.
const NB = [
  { id: 'rod', ev: 'rod', n: 1, text: 'รับเบ็ดคู่ใจ (อยู่ในมือแล้ว!)', go: 'staff_fishing', money: 100 },   // v2: done at signup
  { id: 'fish', ev: 'fish', n: 1, text: 'ตกปลาตัวแรก (ยืนริมน้ำ กดปุ่มใหญ่)', go: 'fishclub', money: 150 },
  { id: 'sell', ev: 'sell', n: 1, text: 'ขายปลาที่สมาคมประมง = เงินก้อนแรก!', go: 'fishclub', money: 500 },
  { id: 'chat', ev: 'chat', n: 1, text: 'คุยกับชาวเมืองหรือทักในแชท', money: 100 },
  { id: 'buy', ev: 'buy', n: 1, text: 'ซื้อของกิน/ของใช้ชิ้นแรก (ร้านสะดวกซื้อ)', go: 'cstore3', gems: 5 },
  { id: 'eggname', ev: 'eggname', n: 1, text: 'ตั้งชื่อไข่สัตว์เลี้ยง (ปลดล็อกหลังขายปลาครั้งแรก)', gems: 5 },
  { id: 'tool', ev: 'tool', n: 1, text: 'เลือกอาชีพ: แวะ 🛠️ ร้านอุปกรณ์ช่างเปี๊ยก ดูอุปกรณ์อาชีพ (มีครบทุกอาชีพในกระเป๋าแล้ว)', go: 'toolshop', money: 200 },
  { id: 'job', ev: 'job', n: 1, text: 'สมัครงานแรก ตามอุปกรณ์ที่ซื้อมา (กดแล้วพาเดินไปหาเจ้าหน้าที่)', go: 'staff_police', money: 300 },   // was 'pat the egg' (only 13% found it)
];
const NB_END = { gems: 10, item: 'petegg' };
// 🙈 user-set 19 Dec: the starter coach, the starter list (8 steps) and the 📘 town guide are taken off the screen.
// Steps still count quietly (the pet egg still comes after the first fish sale); no toasts, no cards, no guide chapters.
const GUIDES_OFF = true;
function nbEv(a, ev, n = 1) {
  const S = a.nb; if (!S || S.done) return;
  let changed = false;
  NB.forEach((st, i) => {
    if (st.ev !== ev || (S.p[i] || 0) >= st.n) return;
    S.p[i] = Math.min(st.n, (S.p[i] || 0) + n); changed = true;
    if (S.p[i] < st.n) return;
    NBM.mark(a, 's' + i, now());
    if (st.money) earn(a, st.money, true); if (st.gems) a.gems = (a.gems || 0) + st.gems;
    if (!GUIDES_OFF) { toast(a, `🌱 ภารกิจมือใหม่สำเร็จ: ${st.text} · ได้ ${st.money ? money(st.money) : `💎${st.gems}`}`, '🌱'); send(a, { t: 'nbstep', i }); }
  });
  if (NBM.eggDue(a)) { S.egg = { d: town.dayKey(), at: NBM.eggAt(now()) }; NBM.mark(a, 'egg', now()); send(a, { t: 'nbegg', at: S.egg.at }); }   // 🥚 hatches in 30 min – 2 h (checked even when nothing moved: old 2-of-3 fish players)
  if (changed) nbCheckDone(a);
}
// 📘 town guide: an action key ('' = state checks only) ticks the current chapter's steps; a finished chapter pays at once
function tgRun(a, key) {
  if (GUIDES_OFF) return;
  if (!a.tg && a.nb?.done && TGD.start(a, now())) toast(a, '📘 เปิด "คู่มือเมือง" แล้ว! ทำทีละบท ได้รางวัลทุกบท ดูที่การ์ดภารกิจ', '📘');
  if (!a.tg || a.tg.done) return;
  if (key !== 'gohome' && a.house >= 0) { const ar = areaId(a), rm = D.ROOMS.find(x => x.id === ar); if (ar === 'yard' + a.house || (rm?.rk === 'house' && rm.house === a.house)) tgRun(a, 'gohome'); }   // 🏠 standing in your own yard/house = "came home" (win/bus/walk all count)
  const r = TGD.step(a, key, lvl(a), now()); if (!r) return;
  for (const st of r.got) toast(a, `📘 คู่มือเมือง ✓ ${st.text.replace(/\s*\(.*\)$/, '')}`, '📘');
  if (r.fin) {
    const f = r.fin; if (f.money) earn(a, f.money, true); if (f.gems) a.gems = (a.gems || 0) + f.gems;
    toast(a, `🎉 จบบท ${f.icon} ${f.name} · ได้ ${money(f.money)}${f.gems ? ` + 💎${f.gems}` : ''}`, '🎉'); send(a, { t: 'tgfin', id: f.id });
  }
  if (r.all) { earn(a, TGD.END.money, true); a.gems = (a.gems || 0) + TGD.END.gems; toast(a, `🏆 เรียนจบคู่มือเมืองครบทุกบท! ได้ ${money(TGD.END.money)} + 💎${TGD.END.gems}`, '🏆'); feed(`📘 ${a.name} เรียนจบคู่มือเมืองครบทุกบทแล้ว!`); }
  markMe(a);
  if (r.fin && !r.all) tgRun(a, '');   // the next chapter's steps may already be done (has a pet, money in the bank…)
}
function nbCheckDone(a) {
  const S = a.nb; if (!S || S.done) return;
  if (NB.every((st, i) => (S.p[i] || 0) >= st.n) && NBM.isV2(a)) {
    S.done = now(); a.gems = (a.gems || 0) + NB_END.gems;
    if (!GUIDES_OFF) { toast(a, `🎉 ผ่านภารกิจมือใหม่ครบแล้ว! ได้ 💎${NB_END.gems} · 🥚 ไข่ใกล้ฟักแล้ว`, '🎉'); send(a, { t: 'nbdone' }); }
    if (!GUIDES_OFF) feed(`🌱 ${a.name} ผ่านภารกิจมือใหม่ครบแล้ว ยินดีต้อนรับสู่เมือง!`);
  } else if (NB.every((st, i) => (S.p[i] || 0) >= st.n)) {
    S.done = now(); a.gems = (a.gems || 0) + NB_END.gems; town.addItem(a, NB_END.item, 1);
    toast(a, `🎉 ผ่านภารกิจมือใหม่ครบแล้ว! ได้ 💎${NB_END.gems} + 🥚 ไข่สัตว์เลี้ยงปริศนา (เปิดในกระเป๋า)`, '🎉');
    feed(`🌱 ${a.name} ผ่านภารกิจมือใหม่ครบแล้ว ยินดีต้อนรับสู่เมือง!`);
  }
  a.sd = true; markMe(a);
}
// a newcomer arrives: the town is told, and the first few who say hello in town chat within 3 minutes get a small thank-you
function nbWelcomeChat(a) {
  const t = now(); town.nbArrivals = town.nbArrivals.filter(x => t - x.t < 180e3);
  if (!town.nbArrivals.length || a.nb && !a.nb.done || !town.cd(a, 'nbwelcome', 60e3, true)) return;
  const d = town.dayKey(); if (!a.nbw || a.nbw.d !== d) a.nbw = { d, n: 0 };
  if (a.nbw.n >= 3) return;
  const who = town.nbArrivals.find(x => x.id !== a.id && !x.by.has(a.id)); if (!who) return;
  who.by.add(a.id); a.nbw.n++; earn(a, 50, true); a.sd = true;
  toast(a, `🤝 ขอบคุณที่ทักทาย ${who.name} ชาวเมืองใหม่! +${money(50)}`, '🤝');
}
// 🎓 onboarding: a real action finished the current goal → pay it, tell the phone (rules: server/onboard.js)
function obEv(a, key) {
  const r = OB.ev(a, key, now()); if (!r) return;
  earn(a, r.money, true); if (r.gems) a.gems = (a.gems || 0) + r.gems;
  toast(a, r.fin ? `🎉 จบช่วงเริ่มต้นแล้ว! ได้ ${money(r.money)} + 💎${r.gems} · ปุ่มทั้งหมดเปิดแล้ว` : `✅ ${r.step.text} · ได้ ${money(r.money)}`, r.fin ? '🎉' : '✅');
  send(a, { t: 'ob', s: a.ob.s, fin: r.fin ? 1 : 0 }); markMe(a);
  if (r.fin) { nxStart(a); town.meetAsk(a, 'dam', 1); }
}
// 🪧 three signs after the starter goals (rules: server/nextgoal.js). Every nxEv call sits where the thing really worked, never on the tap alone
let nxQuiet = false, nxSeen = 0;   // too many ✕ across the town: the signs stop coming up by themselves (looked at once an hour)
const nxStop = () => { if (now() - nxSeen > 3600e3) { nxSeen = now(); nxQuiet = NX.tooMany(NX.stats(town.people().filter(x => !isAdmin(x)))); } return nxQuiet; };
const nxAt = k => { const s = ST[k]; return s?.type === 'fishspot' ? { x: s.x, y: s.y, label: s.label, area: s.area } : k; };   // the phone's own list has no fishing spots
const nxTown = (x, y) => { const r = D.areaAt(x, y); if (!r || r.id === 'town') return [x, y, 0]; const o = r.kind === 'room' && r.area === 'town' ? r.outside : r.id === 'temple' ? ST.gate_temple : r.id === 'housing' || r.yard || r.area === 'housing' ? ST.gate_housing : null; return o && [o.x, o.y, r.kind === 'room' && r.area === 'town' ? 4 : 18]; };   // where a spot is seen from the town streets (+ steps inside)
const nxDoor = Object.fromEntries(D.STATIONS.filter(s => s.type === 'door' && s.area === 'town' && s.bld).map(s => [s.to, s.bld]));   // room → the building that opens and closes
function nxCtx(a) {
  const me = nxTown(a.x, a.y), ar = areaId(a), far = (x, y) => { if (D.areaAt(x, y)?.id === ar) return Math.hypot(x - a.x, y - a.y); const p = nxTown(x, y); return me && p ? Math.hypot(p[0] - me[0], p[1] - me[1]) + me[2] + p[2] : null; };
  const near = L => { const d = L.filter(Boolean).map(s => far(s.x, s.y)).filter(v => v != null); return d.length ? Math.min(...d) : null; }, yard = D.YARDS[a.house], free = FARM.freeLeft(a), d = town.dayKey();
  return {
    fish: Object.entries(a.inv || {}).reduce((n, [id, q]) => n + (q > 0 && D.ITEMS[id]?.kind === 'fish' && !D.ITEMS[id].nosell ? q : 0), 0),
    had: id => TR.has(a, NX.GOALS[id].st), cook: D.RECIPES.some(R => ANYF.can(R, a.inv || {}, D.ITEMS)),   // 📔 has its stamp already · 🍳 the bag holds what a dish needs
    favour: D.FOLK.town.some(f => a.folk?.[f.id]?.req !== d), story: !town.msOf(a).end, home: inOwnHome(a),
    veg: a.house >= 0 && Math.max(free.carrot || 0, free.strawberry || 0) >= FARM.FIELD_SEEDS && (a.furniture || []).some(k => town.fbase(k) === 'gfield' && a.fpos?.[k]?.[0] === town.YARD_FL && !a.ycrops?.[k]),
    shut: id => { const L = (NX.GOALS[id].at || []).map(k => ST[k]).filter(Boolean); return L.length > 0 && L.every(s => { const d = nxDoor[s.area]; return !!d && !D.isOpen(d, town.hourNow()); }); },   // every shop of it is closed at this hour
    dist: id => near(id === 'chat' ? town.npcs.filter(n => town.FOLK_DEF[n.fid]) : id === 'veg' ? [yard] : (NX.GOALS[id].at || []).map(k => ST[k])),
  };
}
function nxStart(a, quiet) { if (NX.start(a, nxCtx(a), quiet)) { markMe(a); if (NX.auto(a, nxStop())) send(a, { t: 'next', pop: 1 }); } }
const nxGift = (a, id) => { const k = id === 'furn' && NX.gift(a), f = k && D.FURNITURE[k]; if (f) { a.furniture = [...(a.furniture || []), k]; town.wdAt = 0; toast(a, `ได้ ${f.icon}${f.name} ฟรี 1 ชิ้น อยู่ในคลังบ้านแล้ว`, '🎁'); } };
// 🌱 the life a newcomer picked: fish = the calm first steps (OB), the others = their goals one by one in the signs' bar
function wayPick(a, k) {
  k = OB.way(a, k, now()); if (!k) return; a.sd = true;
  if (k === 'pet' && a.nb && !a.nb.egg) { a.nb.egg = { d: town.dayKey(), at: NBM.eggAt(now()) }; NBM.mark(a, 'egg', now()); }   // 🥚 the same first egg everybody gets, just now instead of after the first fish sale
  if (OB.AT_HOME.includes(k)) { town.goHome(a); const y = k === 'veg' && inOwnHome(a) && D.YARDS[a.house]; if (y) town.teleport(a, y.x + y.fx + 16, y.y + y.fy + 11.6); }
  const go = OB.WAYS[k] ? NX.way(a, nxCtx(a), OB.WAYS[k], OB.WAY_PAY) : ''; nxGift(a, go);
  markMe(a); send(a, { t: 'way', k, go }); if (OB.WAYS[k] && !go) send(a, { t: 'next', pop: 1 });
}
function wayEnd(a) { earn(a, OB.END.money, true); a.gems = (a.gems || 0) + OB.END.gems; toast(a, `🎉 เริ่มชีวิตใหม่ได้แล้ว! ได้อีก ${money(OB.END.money)} + 💎${OB.END.gems}`, '🎉'); town.meetAsk(a, 'dam', 1); }   // 📅 the first life ends with something for tomorrow
function nxEv(a, key, n = 1) {
  town.meetEv(a, key); town.mtEv(a, key);   // 📅 an appointment (town_meet.js) · 🤝 the pair book of a newcomer and a helper (town_mentor.js): the helper has no signs
  if (!a.nx) return;
  const r = NX.ev(a, key, n, () => nxCtx(a), town.dayKey()); if (!r) return;
  markMe(a); if (!r.done) return;
  if (r.pay) { ledSweep(a); credit(a, r.pay); ledSweep(a, '🪧 ป้าย 3 ทาง'); }
  if (r.go) nxGift(a, r.go); if (r.fin) wayEnd(a);
  const quiet = nxStop(); send(a, { t: 'next', w: r.go || '', fin: r.fin || 0, done: NX.GOALS[r.id].t, pay: r.pay, pop: !r.box && !r.go && NX.auto(a, quiet) ? 1 : 0, b: r.b, box: !r.box ? 0 : NX.boxAuto(a, quiet) ? 2 : 1 });   // box 2: opens by itself
}
function furnGive(a, id) {   // a piece as a present: into the home, or into storage for the next one
  const f = D.FURNITURE[id], home = a.hown ? 'furniture' : 'keep'; if (!f) return; let k = id; for (let n = 2; furnOf(a).includes(k); n++) k = id + '#' + n;
  a[home] = [...(a[home] || []), k]; a.sd = true; town.wdAt = 0; toast(a, `ได้ ${f.icon}${f.name} ฟรี 1 ชิ้น อยู่ในคลังบ้านแล้ว`, '🎁');
}
function nxOpen(a, i) {   // 🎁 the box of five goals: one of the three gifts
  const r = NX.open(a, i); if (!r) return;
  if (r.lc) { ledSweep(a); credit(a, r.lc); ledSweep(a, '🎁 กล่องครบ 5 ทาง'); }
  if (r.gem) a.gems = (a.gems || 0) + r.gem;
  furnGive(a, r.furn);
  markMe(a);
}

// 📔 the town book (rules: server/tour.js). Every change of a player ends in meView: that is where a new stamp is noticed, whatever way it was earned
function tourSync(a) {
  const r = TR.sync(a, town.dayNum()), n = (!a.ob || a.ob.done) && TR.daily(a, town.dayNum()); if (!r.first && !r.got.length && !n) return; a.sd = true; town.dirty = true;   // (n: today's "ลองอันนี้", not before the first lessons are over)
  if (r.got.length && a.ws) setImmediate(() => { if (!a.ws) return; send(a, { t: 'tour', got: r.got }); for (const k of r.got) nxEv(a, 't.' + k); });
}
const tourSee = a => { if (a.guest) return null; tourSync(a); return TR.view(a); };
function tourHint(a, ev) {   // 💡 told once what just happened is over (its own stamp counts first). Newcomers: not while their first goals or the signs still lead them
  if (TR.HINTS[ev] && a.ws && !a.guest) setImmediate(() => { try {
    if (!a.ws) return; tourSync(a);
    const h = TR.hint(a, ev, town.dayKey(), (!a.ob || !!a.ob.done) && !(a.nx && NX.auto(a, nxStop()))); if (h) { a.sd = true; send(a, { t: 'tour', hint: h }); }
  } catch (e) { console.error('tourHint', e.message); } });
}
function tourMsg(a, m) {
  if (!town.cd(a, 'tour' + String(m.op).slice(0, 5), 150, true)) return;
  if (m.op !== 'claim') { if (TR.op(a, m)) { a.sd = true; markMe(a); } return; }
  const g = TR.claim(a, +m.i); if (!g) return;
  a.gems = (a.gems || 0) + g; a.sd = true; markMe(a); send(a, { t: 'tour', paid: g }); toast(a, `ได้เพชร ${g} เม็ด จากสมุดเที่ยวเมือง`, '💎');
}
function nxMsg(a, m) {
  if (!a.nx || !town.cd(a, 'nx' + String(m.op).slice(0, 5), 120, true)) return;
  if (m.op === 'pick') {
    const id = NX.pick(a, Math.trunc(+m.i), nxCtx(a)); markMe(a);
    nxGift(a, id);
    return send(a, { t: 'next', go: id });
  }
  if (m.op === 'free') { if (!NX.free(a, nxCtx(a))) return; markMe(a); return send(a, { t: 'next', pop: 1 }); }   // another way than the one picked at the start
  if (m.op === 'box') return nxOpen(a, Math.trunc(+m.i));
  if (m.op === 'shown') NX.shown(a, nxStop()); else if (m.op === 'x' || m.op === 'idle') NX.closed(a, m.op); else if (m.op === 'off') NX.setOff(a, m.on ? 0 : 1); else return;
  markMe(a);
}
function quest(a, type, n = 1, catchInfo = null) {
  ledSweep(a);
  if ((type === 'work' || type === 'deliver' || type === 'treat' || type.startsWith('job_') || type === 'sell' && a.career === 'merchant') && now() - (a._jd || 0) > 1500) { a._jd = now(); stat(a, 'jobDone'); tgRun(a, 'job'); nxEv(a, 'task'); }   // 📕 any career task (one per action, even if it fires two quest types)
  nbEv(a, type === 'eat' ? 'buy' : type, n); obEv(a, type); town.coopEv(a, type, n); town.wkEv(a, 'q', type, n); tgRun(a, 'q.' + type); nxEv(a, 'q.' + type, n);
  const evs = Q.progress(a, type, n); ledSweep(a, '📜 รางวัลเควสต์');
  for (const e of evs) {
    if (catchInfo) catchInfo.quests.push(e);
    else send(a, { t: 'quest', ...e });
    if (e.kind === 'all') feed(`📜 ${a.name} ทำเควสต์ประจำวันครบทั้ง 3 ข้อ! (ติดต่อกัน ${e.streak} วัน)`);
    if (e.kind === 'wall') { feed(`🗓️ ${a.name} ทำเควสต์รายสัปดาห์ครบทั้งหมด!`); stat(a, 'weekAll'); }
  }
  markMe(a);
}
// each merchant has their own allocation at the warehouse that refills over time, so merchants never empty the shelves on each other
function wstock(a, id) {
  const it = D.ITEMS[id], t = now(); a.wst = a.wst || {};
  const e = a.wst[id] || (a.wst[id] = [it.stock, t]);
  e[0] = Math.min(it.stock, e[0] + (t - e[1]) / 1000 / it.refill); e[1] = t;
  return e[0];
}
const wstockView = a => Object.fromEntries(Object.keys(D.ITEMS).filter(k => D.ITEMS[k].wholesale).map(k => [k, Math.floor(wstock(a, k))]));
// shops get tired of the same goods from the same seller: each merchant has their own price pressure per item (recovers ~0.4%/s)
function msat(a, id) {
  const t = now(); a.msat = a.msat || {}; const e = a.msat[id] || (a.msat[id] = [1, t]);
  e[0] = Math.min(1, e[0] + (t - e[1]) / 1000 * 0.004); e[1] = t; return e;
}
// what the market's buyers pay this player per unit for their own trade's goods (merchant goods, chef dishes): shown in the sell tab
function tradePrices(a) {
  const kind = { merchant: 'goods', chef: 'meal' }[a.career]; if (!kind) return null;
  const out = {}; for (const id in a.inv) if (a.inv[id] > 0 && D.ITEMS[id]?.kind === kind) { const p = town.npcBuyPrice(a, id, town.NPC_BUY) * msat(a, id)[0]; out[id] = Math.round(kind === 'meal' ? p + CHEF.lvBonus(town.chefM(id), p, 1, jobPay(a)) : p * jobPay(a)); }   // (the same sum as a real sale)
  return out;
}

return {
  GUIDES_OFF, NB, NB_END, REF, furnGive, msat, n3Claim, n3View, nbDaily, nbEv, nbWelcomeChat, nxAt, nxEv, nxMsg, nxStart, obEv, quest, refSend, refUse, tgRun, tourHint, wayPick,
  tourMsg, tourSee, tradePrices, wstock, wstockView,
};
};
