'use strict';
// 🤝 using items, trading, requests, phone calls: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const BF = require('./buffs'), BR = require('./breed'), CTC = require('./contacts'), D = require('./data'), DOCFEE = require('./docfee'), EER = require('./eerie'),
  EG = require('./eggs'), GR = require('./gear'), MONK = require('./monk'), PLIKE = require('./plike'), SEAL = require('./seal'), UT = require('./undertaker'),
  VITALS = require('./vitals');
module.exports = town => {
const {
  DZ, addItem, addXp, allJobs, areaId, blocks, brdBoth, brdTwo, byPhone, cd, clamp, clean, credit, ctcSee, cure, dayKey, dist, eCap, eatFeed, enLog, fishLv,
  foodSound, funEgg, godNoCd, hCap, hourNow, infect, isAdmin, lbNote, lvl, markMe, money, nbEv, now, online, pay, pick, quest, reqs, send, spend, stat, tier, titleOf,
  titleRar, toast, tourHint, worth,
} = town;

// 🙏 monks eat only between dawn and noon
function monkFast(a, id) {
  if (a.career !== 'monk' || MONK.mayHave(id, D.ITEMS[id], hourNow())) return false;
  toast(a, 'หลังเพลแล้ว สามารถฉันได้เฉพาะน้ำปานะ 🙏 (น้ำดื่ม ชาเย็น น้ำลำไย น้ำอัดลม กาแฟ)', '🙏', false); return true;
}
const RANCH_FOOD = new Set(['r_milk', 'omelet', 'kaprao_moo', 'milk_pudding', 'steak', 'beef_salad', 'pork_rice']);
function useItem(a, id) {
  const it = D.ITEMS[id];
  if (a.down || !it || !it.eat || !a.inv[id]) return;
  if (monkFast(a, id)) return;
  if (!cd(a, 'use', 400)) return;
  if (it.dayMax) { const d = dayKey(), u = a.useDay?.d === d ? a.useDay : (a.useDay = { d }); if ((u[id] || 0) >= it.dayMax) return toast(a, `${it.name}ดื่มได้วันละ ${it.dayMax} ขวด พรุ่งนี้ค่อยดื่มใหม่`, it.icon, false); u[id] = (u[id] || 0) + 1; a.sd = true; }
  addItem(a, id, -1);
  const e = it.eat;
  if (e.hunger) { eatFeed(a, e.hunger, 'กิน ' + it.name); quest(a, 'eat'); }
  if (e.hunger && a.career === 'monk' && MONK.canEat(hourNow()) && a.hunger >= MONK.FULL && a.monkFull !== dayKey()) { a.monkFull = dayKey(); toast(a, '🍚 ฉันอิ่มก่อนเพลแล้ว · ช่วงบ่ายถึงค่ำจะหิวช้าลง 60%', '🙏'); }
  if (RANCH_FOOD.has(id)) quest(a, 'ranchfood');
  if (e.energy) { enLog(a, Math.min(eCap(a), a.energy + e.energy) - a.energy, 'กิน/ใช้ ' + it.name); a.energy = Math.min(eCap(a), a.energy + e.energy); }
  if (e.health) a.health = Math.min(hCap(a), a.health + e.health);
  if (e.happy) town.joy(a, e.happy);
  const healed = (it.cures || []).filter(d => cure(a, d));
  if (healed.length) toast(a, `หายจาก${healed.map(d => DZ[d].name).join(', ')}แล้ว`, '💊');
  if (id === 'snack') infect(a, 'poison', 0.04);
  if (id === 'c_lamp' && a.career === 'undertaker' && UT.isSpiritHour(hourNow())) {   // 🏮 night guide lantern: 2 more finds tonight
    const u = town.utState(a); if (u.night && !u.night.x) { const c = UT.makeNight(u.night.until, u.peace, UT.LAMP_EXTRA); u.night.x = UT.LAMP_EXTRA;
      const used = new Set([...u.night.f, ...u.night.s].map(q => Math.floor(q.x) + ',' + Math.floor(q.y)));
      u.night.f.push(...c.f.filter(q => !used.has(Math.floor(q.x) + ',' + Math.floor(q.y))).slice(0, UT.LAMP_EXTRA)); toast(a, '🏮 ตะเกียงส่องทาง: เจอของในลานสุสานเพิ่มแล้ว', '🏮'); } }
  if (it.kind === 'crop') infect(a, 'poison', 0.12);          // raw produce
  town.ate(a, id);
  const bs = BF.eat(a, id, now());
  markMe(a);
  const got = `${VITALS.eatTxt(e) ? ' · ' + VITALS.eatTxt(e) : ''}${bs.length ? ` · ได้บัพ ${bs.map(k => BF.BUFFS[k].icon + BF.BUFFS[k].name).join(' ')} 20 นาที` : ''}`;
  toast(a, e.hunger || e.energy ? `กิน ${it.icon}${it.name}${got}` : `ใช้ ${it.icon}${it.name}${got}`, it.icon, true, foodSound(id, it));
}

// ------------------------------------------------------------------ player-to-player
const playerById = id => online.get(id);
function nearPlayer(a, id, r) {
  const o = playerById(id);
  if (!o || o === a || areaId(o) !== areaId(a)) return null;
  return dist(a, o) <= r ? o : null;
}
function tradeState(a) {
  const tr = a.trade; if (!tr) return;
  const other = tr.a === a ? tr.b : tr.a;
  const mine = tr.a === a ? tr.oa : tr.ob, theirs = tr.a === a ? tr.ob : tr.oa;
  send(a, { t: 'trade', open: true, with: town.pubInfo(other), mine, theirs });
}
function tradeClose(tr, reason) { for (const p of [tr.a, tr.b]) if (p.trade === tr) { p.trade = null; send(p, { t: 'trade', open: false, reason }); } }
function tradeOffer(a, m) {
  const tr = a.trade; if (!tr) return;
  const o = { money: clamp(Math.floor(+m.money) || 0, 0, Math.floor(a.money)), items: {}, ok: false };
  let n = 0;
  for (const [k, q] of Object.entries(m.items || {})) { const qq = Math.min(Math.floor(+q) || 0, a.inv[k] || 0); if (Object.hasOwn(D.ITEMS, k) && !D.ITEMS[k].nosell && qq > 0 && n++ < 12) o.items[k] = qq; }
  if (tr.a === a) tr.oa = o; else tr.ob = o;
  tr.oa.ok = false; tr.ob.ok = false;
  tradeState(tr.a); tradeState(tr.b);
}
function tradeConfirm(a) {
  const tr = a.trade; if (!tr) return;
  (tr.a === a ? tr.oa : tr.ob).ok = true;
  if (!(tr.oa.ok && tr.ob.ok)) { tradeState(tr.a); tradeState(tr.b); return; }
  const valid = (p, o) => p.money >= o.money && Object.entries(o.items).every(([k, q]) => (p.inv[k] || 0) >= q);
  if (!valid(tr.a, tr.oa) || !valid(tr.b, tr.ob)) return tradeClose(tr, 'ของไม่ครบแล้ว ยกเลิกการแลกเปลี่ยน');
  if (EER.emptyTrade(tr.oa, tr.ob)) return tradeClose(tr, EER.TXT.emptyTrade);   // 🌙 nothing for nothing (no quest / stat either)
  const move = (from, to, o) => { from.money -= o.money; to.money += o.money; for (const [k, q] of Object.entries(o.items)) { addItem(from, k, -q); addItem(to, k, q); } };
  move(tr.a, tr.b, tr.oa); move(tr.b, tr.a, tr.ob);
  quest(tr.a, 'trade'); quest(tr.b, 'trade'); stat(tr.a, 'trades'); stat(tr.b, 'trades');
  tr.a.sd = tr.b.sd = true; town.dirty = true; town.noteAt = 0; markMe(tr.a); markMe(tr.b);
  tradeClose(tr, '✅ แลกเปลี่ยนสำเร็จ!');
}

const HOMEUP = require('./homeup');
function infoOf(a, o) {   // someone's public profile card, as seen by a
  const sh = town.showOf(o), ach = sh.ach.map(id => D.ACHIEVEMENTS.find(x => x.id === id)).filter(x => x && !x.nt).sort((x, y) => y.r - x.r).slice(0, 3);
  return { t: 'info', id: o.id, name: o.name, pic: o.pic || '', avp: o.avp || '', fr: town.frameOf(o), c: o.career, lv: lvl(o), title: titleOf(o), tr: titleRar(o), adm: isAdmin(o) ? 1 : 0,
        ach: ach.map(x => [x.title, x.r]), worth: Math.round(worth(o)), days: Math.max(1, Math.ceil((now() - (o.created || now())) / 86400e3)), seal: SEAL.view(o, isAdmin(o)), fishLv: fishLv(o), gear: Object.keys(GR.TYPES).map(t => [t, GR.best(o, t)]).filter(([t, lv]) => lv && (!GR.TYPES[t].career || t === o.career)),
        sh: { of: sh.of, pet: sh.pet, car: sh.car, bg: sh.bg, spic: o.spic || '', g: o.gender, lk: o.look || {} }, home: o.hown ? 1 : 0, hlv: o.hown ? HOMEUP.lvOf(o, D.HOME_LV) : 0, hslot: o.hown && o.house >= 0 ? 1 : 0, degree: (o.licenses || []).includes('degree') ? 1 : 0, phone: (a.contacts || []).some(c => c.n === o.name) ? o.phone : '', plk: o.plk || 0, plkT: PLIKE.likedToday(a, o, dayKey()) ? 1 : 0 };
}
function request(a, m, far = false) {   // far: a phone request from the lifebook feed (no need to stand close)
  if (a.down) return;
  const bn = town.botById(+m.to);
  if (bn) { if (dist(a, bn) > 6) return toast(a, 'เดินเข้าไปใกล้ผู้เล่นคนนั้นก่อน', '⚠️', false); town.botSay(bn, pick(['ขอโทษนะ ตอนนี้ไม่ว่าง 🙏', 'ไว้ทีหลังนะ กำลังทำงานอยู่', 'ยังไม่สะดวกอะ'])); return toast(a, `${bn.name} ปฏิเสธคำขอ (ไม่ว่าง)`, '🙅', false); }
  const o = far ? playerById(m.to) : nearPlayer(a, m.to, 6);
  if (!o) return toast(a, 'เดินเข้าไปใกล้ผู้เล่นคนนั้นก่อน', '⚠️', false);
  if (blocks(o, a)) return toast(a, `${o.name} ไม่รับคำขอจากคุณ`, '🚫', false);
  if (m.kind === 'trade') {
    if (a.trade || o.trade) return toast(a, 'ฝ่ายใดฝ่ายหนึ่งกำลังแลกเปลี่ยนอยู่', '⚠️', false);
  } else if (m.kind === 'heal') {
    if (a.career !== 'doctor' && !allJobs(a)) return toast(a, 'ต้องเป็นแพทย์เท่านั้น', '🚫', false);
    if (o.health >= 95) return toast(a, `${o.name} สุขภาพดีอยู่แล้ว`, 'ℹ️', false);
  } else if (m.kind === 'docfee') {   // 🩺 hospital bed: agree the price first
    if (a.career !== 'doctor' && !allJobs(a)) return toast(a, 'ต้องเป็นแพทย์เท่านั้น', '🚫', false);
    if (!(o.bed >= 0)) return toast(a, `${o.name} ไม่ได้นอนรอหมอที่เตียง`, 'ℹ️', false);
  } else if (m.kind === 'breed') {   // 🥚 my pet + the one walking behind them
    const q = brdBoth(a, o, String(m.x || ''), o.pet); if (q) return toast(a, q, '🥚', false);
  } else if (m.kind === 'hop') { return town.hopOn(o, a);   // 🛵 no asking: hop straight on
  } else if (m.kind === 'phone') {
    if ((a.contacts || []).some(c => c.p === o.phone)) return toast(a, `มีเบอร์ ${o.name} อยู่แล้ว`, '📇', false);
    const ask = (a.phoneAsk || {})[o.login];
    if (ask && ask.until > now() && !godNoCd(a)) return toast(a, `${o.name} ปฏิเสธไป 2 ครั้งแล้ว ขอเบอร์คนนี้ได้อีกใน ${Math.ceil((ask.until - now()) / 60000)} นาที`, '⏳', false);
  } else return;
  for (const r of reqs.values()) if (r.from === a && r.to === o && r.kind === m.kind) return toast(a, 'ส่งคำขอไปแล้ว รอสักครู่', '⏳', false);
  const pr = m.kind === 'breed' ? { x: String(m.x), y: o.pet } : null, fee = pr ? BR.fee(pr.x, pr.y, D.PETS, 1) : m.kind === 'heal' || m.kind === 'docfee' ? DOCFEE.fee(m.fee) : 0;
  const id = town.nextId++;
  reqs.set(id, { id, kind: m.kind, from: a, to: o, fee, ...pr, exp: now() + 20000 });
  send(o, { t: 'req', id, kind: m.kind, from: town.pubInfo(a), fee, ...pr });
  toast(a, `ส่งคำขอให้ ${o.name} แล้ว`, '📨');
}
function answerReq(a, m) {
  const r = reqs.get(m.id);
  if (!r || r.to !== a) return;
  reqs.delete(r.id);
  const f = r.from;
  if (r.kind === 'call') return answerCall(a, f, m.ok);
  if (r.kind === 'phone') return answerPhone(a, f, m.ok);
  if (r.kind === 'hop') return m.ok ? town.hopOn(a, f) : toast(f, `${a.name} ไม่ให้ซ้อน`, '🙅', false);   // (requests sent before the update)
  if (!m.ok) return toast(f, `${a.name} ปฏิเสธ`, '🙅', false);
  if (!online.has(f.id) || dist(a, f) > 7 || areaId(a) !== areaId(f)) return toast(a, 'อีกฝ่ายอยู่ไกลเกินไปแล้ว', '⚠️', false);
  if (r.kind === 'trade') {
    if (a.trade || f.trade) return toast(a, 'กำลังแลกเปลี่ยนอยู่', '⚠️', false);
    const tr = { a: f, b: a, oa: { money: 0, items: {}, ok: false }, ob: { money: 0, items: {}, ok: false } };
    f.trade = a.trade = tr; tradeState(f); tradeState(a);
  } else if (r.kind === 'breed') { return brdTwo(f, a, r);
  } else if (r.kind === 'docfee') {
    if (!(a.bed >= 0)) return toast(a, 'คุณลุกจากเตียงแล้ว', 'ℹ️', false);
    DOCFEE.agree(a, f.id, r.fee, now()); town.wdAt = 0;
    toast(a, `ตกลงค่ารักษากับหมอ${f.name} ${money(r.fee)} ต่อการรักษา 1 ครั้ง`, '🤝');
    toast(f, `${a.name} ตกลงค่ารักษา ${money(r.fee)} แล้ว เริ่มตรวจได้เลย`, '🤝');
  } else if (r.kind === 'heal') {
    if (a.health >= 95) return toast(a, 'สุขภาพดีอยู่แล้ว ไม่ต้องปฐมพยาบาล', 'ℹ️', false);
    if (!cd(f, 'docheal', 15000)) return toast(a, 'หมอกำลังพักมือ รอสักครู่', '⏳', false);
    if (!spend(f, 3)) return toast(a, 'หมอเหนื่อยเกินไปตอนนี้', '⏳', false);
    if (a.money < r.fee) return toast(a, 'เงินไม่พอจ่ายค่ารักษา', '💸', false);
    a.money -= r.fee; credit(f, r.fee, a);
    const heal = 25 + 4 * lvl(f, 'doctor') + 8 * tier(f, 'doctor');
    a.health = Math.min(hCap(a), a.health + heal); addXp(f, 1, 'doctor');
    markMe(a); markMe(f);
    toast(a, `${f.name} ปฐมพยาบาลให้ สุขภาพ +${heal} (จ่าย ${money(r.fee)})`, '💉');
    toast(f, `ปฐมพยาบาล ${a.name} สำเร็จ ได้ค่ารักษา ${money(r.fee)}`, '💉');
  }
}

// asking someone for their number: yes saves both numbers; two no's in a row = 10 minutes before you can ask them again
function answerPhone(a, f, ok) {
  f.phoneAsk = f.phoneAsk || {};
  if (!ok) {
    const prev = f.phoneAsk[a.login] || { n: 0, until: 0 }, n = prev.until > now() ? 1 : prev.n + 1;
    f.phoneAsk[a.login] = n >= 2 ? { n: 0, until: now() + 10 * 60000 } : { n, until: 0 }; markMe(f);
    return toast(f, n >= 2 ? `${a.name} ไม่ให้เบอร์อีกแล้ว — ขอคนนี้ได้อีกใน 10 นาที` : `${a.name} ไม่ให้เบอร์`, '🙅', false);
  }
  delete f.phoneAsk[a.login];
  const add = (x, y) => { CTC.put(x, y); markMe(x); tourHint(x, 'friend'); };
  const full = [f, a].filter(x => CTC.full(x, (x === f ? a : f).phone));
  if (full.length) { for (const x of [f, a]) toast(x, full.includes(x) ? `รายชื่อในมือถือคุณเต็มแล้ว (${CTC.MAX}) — ลบบางคนก่อนนะ` : `รายชื่อของอีกฝ่ายเต็มแล้ว แลกเบอร์ไม่สำเร็จ`, '📇', false); return; }
  add(f, a); add(a, f); nbEv(f, 'social'); nbEv(a, 'social'); lbNote(f, '📇', `แลกเบอร์กับ ${a.name} แล้ว · เป็นเพื่อนกันบน lifebook`); lbNote(a, '📇', `แลกเบอร์กับ ${f.name} แล้ว · เป็นเพื่อนกันบน lifebook`);
  toast(f, `${a.name} ให้เบอร์แล้ว 📇 ${a.phone} (บันทึกในรายชื่อให้แล้ว)`, '📱'); toast(a, `แลกเบอร์กับ ${f.name} แล้ว (บันทึกในรายชื่อให้แล้ว)`, '📱');
}

// ------------------------------------------------------------------ phone: contacts and calls
function phoneAct(a, m) {
  if (m.t === 'contact_add') {
    if (!cd(a, 'cadd', 2000, true)) return;
    { const eg = EG.checkPhone(m.phone, a.phone, hourNow()); if (eg) { if (eg.hint) return toast(a, eg.hint, '📞', false); funEgg(a, eg.id, { name: a.name, job: D.CAREERS[a.career]?.name || 'ว่างงาน', money: money(a.money) }, true); return; } }
    const num = String(m.phone || '').replace(/\D/g, '');
    const o = byPhone.get(num), r = CTC.add(a, num, o); if (r.err) return toast(a, ...r.err, false);
    markMe(a); tourHint(a, 'friend'); lbNote(o, '📇', `${a.name} บันทึกเบอร์ของคุณแล้ว`);
    return toast(a, ...r.ok);
  }
  if (m.t === 'contact_pin') return CTC.pin(a, String(m.phone)) ? markMe(a) : undefined;
  if (m.t === 'contact_del') { CTC.del(a, String(m.phone)); return markMe(a); }
  if (m.t === 'ctc') { if (cd(a, 'ctc', 1500, true)) send(a, { t: 'ctc', v: CTC.faces(a, ctcSee(a)) }); return; }
  if (m.t === 'call') {
    if (!cd(a, 'call', 10000)) return;
    if (a.down) return toast(a, 'คุณหมดสติอยู่ โทรไม่ได้', '📵', false);
    { const eg = EG.checkPhone(m.phone, a.phone, hourNow()); if (eg) { if (eg.hint) return toast(a, eg.hint, '📞', false); funEgg(a, eg.id, { name: a.name, job: D.CAREERS[a.career]?.name || 'ว่างงาน', money: money(a.money) }, true); return; } }
    const o = byPhone.get(String(m.phone));
    if (!o || !o.ws) return toast(a, 'เลขหมายที่ท่านเรียก ไม่สามารถติดต่อได้ในขณะนี้ (ออฟไลน์)', '📵', false);
    if (blocks(o, a)) return toast(a, 'เลขหมายที่ท่านเรียก ไม่สามารถติดต่อได้ในขณะนี้', '📵', false);
    if (a.call || o.call) return toast(a, 'สายไม่ว่าง', '📵', false);
    for (const r of reqs.values()) if (r.kind === 'call' && (r.from === a || r.to === o)) return toast(a, 'กำลังโทรอยู่...', '📞', false);
    const id = town.nextId++;
    reqs.set(id, { id, kind: 'call', from: a, to: o, exp: now() + 25000 });
    const known = (o.contacts || []).find(c => c.p === a.phone);
    send(o, { t: 'ring', id, name: a.name, phone: a.phone, known: !!known });
    return toast(a, `กำลังโทรหา ${o.name}...`, '📞');
  }
  if (m.t === 'call_msg') {
    const c = a.call; if (!c) return;
    const text = clean(m.text, 120); if (!text || !cd(a, 'chat', 600, true)) return;
    send(a, { t: 'call_msg', me: true, text }); send(c.peer, { t: 'call_msg', me: false, name: a.name, text });
    return;
  }
  if (m.t === 'call_end') return endCall(a, 'วางสายแล้ว');
}
const CALL_FEE = 5;                 // ฿ per started minute, paid by whoever dialled
function callBill(a) {
  const c = a.call; if (!c || !c.payer) return;
  if (now() - c.t < c.billed * 60000) return;
  if (a.money < CALL_FEE) return endCall(a, 'เงินไม่พอจ่ายค่าโทร');
  a.money -= CALL_FEE; c.billed++; markMe(a);
  send(a, { t: 'call_fee', mins: c.billed, paid: c.billed * CALL_FEE });
}
function answerCall(a, f, ok) {
  if (!ok) return toast(f, `${a.name} ไม่รับสาย`, '📵', false);
  if (!f.ws || f.call || a.call) return;
  f.call = { peer: a, payer: true, t: now(), billed: 0 }; a.call = { peer: f, t: now() };          // the caller pays per started minute
  send(f, { t: 'call', open: true, with: a.name, phone: a.phone, fee: CALL_FEE, payer: 1 }); send(a, { t: 'call', open: true, with: f.name, phone: f.phone, fee: CALL_FEE, payer: 0 });
  callBill(f);
  stat(f, 'calls'); town.joy(f, 8); town.joy(a, 8);
}
function endCall(a, why) {
  const c = a.call; if (!c) return;
  a.call = null; send(a, { t: 'call', open: false, why });
  if (c.peer.call?.peer === a) { c.peer.call = null; send(c.peer, { t: 'call', open: false, why: `${a.name} ${why}` }); }
}

function startTest(a, lic, s) {
  const L = D.LICENSES[lic];
  if (a.licenses.includes(lic)) return toast(a, `คุณมี${L.name}แล้ว`, 'ℹ️', false);
  if (L.need && !a.licenses.includes(L.need)) return toast(a, `ต้องจบ${D.LICENSES[L.need].name}ก่อนถึงจะสอบได้`, '🎓', false);
  if (!cd(a, 'dtest', 20000)) return;
  if (!pay(a, L.price)) { a.cd.dtest = 0; return; }
  const qs = [...(lic === 'driving' ? D.DRIVING_TEST : D.POLICE_TEST)].sort(() => Math.random() - .5).slice(0, 3);
  a.dtest = { lic, qs }; markMe(a);
  return send(a, { t: 'dtest', lic, st: s.id, title: L.name, qs: qs.map(q => ({ q: q.q, a: q.a })) });
}

return {
  answerReq, callBill, endCall, infoOf, monkFast, nearPlayer, phoneAct, playerById, request, startTest, tradeClose, tradeConfirm, tradeOffer, useItem,
};
};
