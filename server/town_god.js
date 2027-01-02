'use strict';
// 👑 God mode orders: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const ALERT = require('./alert'), D = require('./data'), FEST = require('./fest'), FLY = require('./fly'), GHOME = require('./godhome'), GHQ = require('./ghq'),
  GR = require('./gear'), HU = require('./homeup'), MPERK = require('./mayorperk'), PAY = require('./pay'), PIN = require('./auth'), POSS = require('./possess'),
  Q = require('./quests'), RF = require('./refund'), SF = require('./safety');
module.exports = town => {
const {
  ADM_CHAT, DSC, FC, INF_MONEY, SAVE_KEYS, VERSION, accounts, adminStats, altsOf, broadcast, bugFixed, byPhone, cancelOrder, clamp, cleanText, comfort, cure, detach, distName, distOf, distView, docFlag, eCap, enSum, endCall, errGroups, ev, fbase, fcEnd, fcStart, feed, gangOf, gangs, gdirty, godInf, godTop,
  hCap, houses, hqDrop, hydrate, isAdmin, ledAdd, ledSweep, lvl, markMe, mayorMod, mayorPerk, money, moveCap, now, nyShow, online, orders, ordersChanged, place,
  playerById, possSt, revive, send, sendRoster, stallClose, standUp, susSum, sysMail, teleport, tenants, toast, tradeClose, worldView,
} = town;

// ------------------------------------------------------------------ god mode (admins only)
// 👻 what the admin who follows a player gets, once a second. The player is told nothing
const POSS_X = { career: c => D.CAREERS[c]?.name || 'ว่างงาน', lv: a => lvl(a), quests: a => Q.view(a).list.map(q => [q.text, q.p, q.n, q.done ? 1 : 0]), gear: a => Object.keys(GR.TYPES).map(t => [GR.TYPES[t].name, GR.best(a, t)]).filter(g => g[1]),
  home: a => ({ own: a.hown ? HU.lvOf(a, D.HOME_LV) : -1, plot: a.house, cf: a.hown ? comfort(a) : 0, f: Object.entries((a.furniture || []).reduce((o, k) => { const n = D.FURNITURE[fbase(k)]?.name || k; o[n] = (o[n] || 0) + 1; return o; }, {})).slice(0, 80), pets: (a.pets || []).map(p => D.PETS[p]?.name || p), cars: (a.vehicles || []).map(v => D.VEHICLES[v]?.name || v) }) };
function possSend(a, nx) { const w = possSt.by.get(a.login), x = w && accounts.get(w.l.toLowerCase()); if (!x) return; const L = POSS.queue(online.values(), a, w.l, isAdmin), i = L.indexOf(x); if (i >= 0) w.at = i; send(a, { t: 'poss', v: { ...POSS.view(possSt, a.login, x, a.possTab || 'act', now(), POSS_X), at: i + 1, of: L.length, nx } }); }
function godAct(a, m) {
  if (!isAdmin(a)) return;
  a.god = a.god || {};
  if (m.op === 'suslist') {                 // 🛡️ the players the cheat watch counted the most against in the last day
    const hits = [...accounts.values()].filter(x => x.login && (x.susL?.length || docFlag(x)?.sus || docFlag(x)?.bot)).map(x => [x, susSum(x).score]).filter(([, sc]) => sc >= 5).sort((p, q) => q[1] - p[1]).slice(0, 15).map(([x]) => x.login.toLowerCase());
    return godAct(a, { op: 'find', q: '', list: hits });
  }
  if (m.op === 'find') {                    // look a player up by login ID, display name or phone number
    const q = m.list ? '🚩 ผู้เล่นน่าสงสัย' : String(m.q || '').trim().toLowerCase(); if (!m.list && q.length < 2) return toast(a, 'พิมพ์อย่างน้อย 2 ตัวอักษร', '🔎', false);
    const hits = m.list ? m.list.map(l => accounts.get(l)).filter(Boolean) : [...accounts.values()].filter(x => x.login && (x.login.toLowerCase().includes(q) || (x.name || '').toLowerCase().includes(q) || String(x.phone || '') === q))
      .sort((x, y) => (x.login.toLowerCase() === q ? -1 : 0) - (y.login.toLowerCase() === q ? -1 : 0)).slice(0, 15);
    return send(a, { t: 'godfind', q, sus: m.list ? 1 : 0, list: hits.map(x => ({ cardTo: x.card?.until > now() ? x.card.until : 0, buys: RF.buys(x, D.OUTFITS, D.PETS, D.VEHICLES), login: x.login, g: x.gender, lk: x.look || {}, of: x.outfit || '', name: x.name, phone: x.phone, money: x.money, bank: x.bank || 0, gems: x.gems || 0, career: D.CAREERS[x.career]?.name || 'ว่างงาน',
      on: !!x.ws, mod: SF.isMod(x, town.mods) || mayorMod(x) ? 1 : 0, last: x.ws ? 0 : x.lastOff || 0, created: x.created || 0, days: x.loginDays || 0, lastDay: x.lastLogin || '', gmail: x.gmail ? 1 : 0, house: x.house >= 0 ? x.house + 1 : 0, doc: docFlag(x), en: enSum(x), sus: susSum(x), alts: altsOf(x), ban: x.ban && (!x.ban.until || x.ban.until > now()) ? x.ban : null })) });
  }
  if (m.op === 'home') return send(a, { t: 'godhome', no: town.turned[town.dayKey()] || null, ...GHOME.home({ people: town.people(), bugs: town.bugs, pay: Object.values(town.payOrders), errs: ALERT.list(errGroups).filter(e => now() - e.last < 864e5).length, sus: x => x.susL?.length ? susSum(x).score : 0, admin: isAdmin, now: now() }) });   // 👑 the first page (server/godhome.js)
  if (m.op === 'poss') {                    // 👻 follow a player (rules: possess.js)
    const x = m.id ? playerById(m.id) : accounts.get(String(m.login || '').toLowerCase()); if (!POSS.mayWatch(a, x, isAdmin)) return toast(a, 'สิงคนนี้ไม่ได้', '👻', false);
    if (!x.ws) return toast(a, `${x.name} ไม่ได้ออนไลน์อยู่`, '👻', false);
    POSS.start(possSt, a.login, a.name, x, town.possBook, now()); gdirty(); a.possTab = 'act'; return possSend(a);
  }
  if (m.op === 'possnext') {                // ⏭️ on to the next player online (d: -1 = back), the open tab stays
    const w = possSt.by.get(a.login), x = w && POSS.next(POSS.queue(online.values(), a, w.l, isAdmin), w.l, m.d === -1 ? -1 : 1, w.at); if (!w) return; if (!x) return toast(a, 'ตอนนี้ไม่มีผู้เล่นคนอื่นออนไลน์', '👻', false);
    POSS.start(possSt, a.login, a.name, x, town.possBook, now()); gdirty(); return possSend(a, 1);
  }
  if (m.op === 'posstab') { if (POSS.TABS.includes(m.tab)) a.possTab = m.tab; return possSend(a); }
  if (m.op === 'possoff') { if (POSS.stop(possSt, a.login, town.possBook, now())) gdirty(); return; }
  if (m.op === 'possbook') return send(a, { t: 'possbook', list: town.possBook.slice(-60).reverse() });
  if (m.op === 'ledger') {                  // a player's money history (support)
    const x = accounts.get(String(m.login || '').toLowerCase()); if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (x.ws) ledSweep(x);
    return send(a, { t: 'ledger', who: `${x.name} (${x.login})`, money: x.money, list: (x.ledger || []).slice(-150) });
  }
  if (m.op === 'payorders') return send(a, town.payAdminView());
  if (m.op === 'payok') {                   // credit an order by hand, after checking the money arrived in the bank app
    const o = town.payOrders[String(m.ref || '')]; if (!o) return toast(a, 'ไม่พบรายการนี้', '💎', false);
    if (o.st === 'paid') return toast(a, 'รายการนี้เติมเพชรไปแล้ว', '💎', false);
    town.payCredit(o, 'admin:' + a.login); send(a, town.payAdminView()); return toast(a, `ส่งของรายการ ${o.ref} ให้ ${o.l} แล้ว`, '💎');
  }
  if (m.op === 'payvoid') {                 // take back a test-mode / refunded order
    const o = town.payOrders[String(m.ref || '')]; if (!o) return toast(a, 'ไม่พบรายการนี้', '💎', false);
    if (o.st === 'void') return toast(a, 'รายการนี้ถูกยกเลิกไปแล้ว', '💎', false);
    const r = town.payRevoke(o, 'admin:' + a.login); send(a, town.payAdminView()); return toast(a, r, '↩️');
  }
  if (m.op === 'paycheck') { town.payVerify(String(m.ref || ''), 'admin').then(() => send(a, town.payAdminView())); return toast(a, 'กำลังตรวจสลิปอีกครั้ง…', '🔄'); }
  if (m.op === 'givemoney') {               // 💰 give (or take back) cash to one player (refunds for bugs), logged in their ledger + a mail
    const x = accounts.get(String(m.login || '').toLowerCase()), n = Math.round(+m.n || 0), why = String(m.why || '').slice(0, 80).trim();
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (!n || Math.abs(n) > 10000000) return toast(a, 'จำนวนเงินต้องไม่เป็น 0 และไม่เกิน 10,000,000', '💰', false);
    if (!isFinite(x.money)) x.money = 0;
    const had = x.money, d = Math.max(-had, n); x.money = had + d; ledAdd(x, d, n > 0 ? '👑 แอดมินคืนเงิน' : '👑 แอดมินปรับลดเงิน'); x.sd = true; town.dirty = true;
    sysMail(x, d > 0 ? `💰 แอดมินโอนเงินให้คุณ ${money(d)}${why ? `\n\n${why}` : ''}` : `💰 แอดมินปรับลดเงิน ${money(-d)}${why ? `\n\n${why}` : ''}`);
    if (x.ws) markMe(x);
    console.log('god money', a.login, x.login, d, why);
    return toast(a, `${x.login}: ${money(had)} → ${money(x.money)}`, '💰');
  }
  if (m.op === 'givebank') {                // 🏦 adjust player's bank balance (negative = deduct)
    const x = accounts.get(String(m.login || '').toLowerCase()), n = Math.round(+m.n || 0), why = String(m.why || '').slice(0, 80).trim();
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (!n || Math.abs(n) > 50000000) return toast(a, 'จำนวนเงินต้องไม่เป็น 0 และไม่เกิน 50,000,000', '🏦', false);
    if (!isFinite(x.bank)) x.bank = 0;
    const had = x.bank, d = Math.max(-had, n); x.bank = had + d; ledAdd(x, d, n > 0 ? '👑 แอดมินเพิ่มเงินธนาคาร' : '👑 แอดมินปรับลดเงินธนาคาร'); x.sd = true; town.dirty = true;
    sysMail(x, d > 0 ? `🏦 แอดมินเพิ่มเงินในธนาคารให้คุณ ${money(d)}${why ? `\n\n${why}` : ''}` : `🏦 แอดมินปรับลดเงินในธนาคาร ${money(-d)}${why ? `\n\n${why}` : ''}`);
    if (x.ws) markMe(x);
    console.log('god bank', a.login, x.login, d, why);
    return toast(a, `🏦 ${x.login}: ${money(had)} → ${money(x.bank)}`, '🏦');
  }
  if (m.op === 'resetxp') {                 // 🔄 reset a career's XP/level (e.g. office bug)
    const x = accounts.get(String(m.login || '').toLowerCase()), car = String(m.car || 'office');
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    x.xp = x.xp || {}; const oldLv = lvl(x, car); x.xp[car] = 0; x.sd = true; town.dirty = true;
    if (x.ws) { markMe(x); sendRoster(); }
    console.log('god resetxp', a.login, x.login, car, oldLv);
    return toast(a, `🔄 รีเซ็ต Lv.${car} ของ ${x.login} (${oldLv} → 1) แล้ว`, '🔄');
  }
  if (m.op === 'givegems') {                // give (or take back) diamonds to one player, with a mail telling them why
    const x = accounts.get(String(m.login || '').toLowerCase()), n = Math.round(+m.n || 0), why = String(m.why || '').slice(0, 80).trim();
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (!n || Math.abs(n) > 100000) return toast(a, 'จำนวนเพชรต้องไม่เป็น 0 และไม่เกิน 100,000', '💎', false);
    const had = x.gems || 0; x.gems = Math.max(0, had + n); x.sd = true; town.dirty = true;
    sysMail(x, n > 0 ? `💎 แอดมินส่งเพชรให้คุณ 💎${n.toLocaleString()}${why ? `\n\n${why}` : ''}` : `💎 แอดมินปรับลดเพชร 💎${Math.min(had, -n).toLocaleString()}${why ? `\n\n${why}` : ''}`);
    if (x.ws) markMe(x);
    console.log('god gems', a.login, x.login, n, why);
    return toast(a, `${x.login}: 💎${had.toLocaleString()} → 💎${x.gems.toLocaleString()}`, '💎');
  }
  if (m.op === 'refundoutfit') {            // support: a player bought an outfit / pet by mistake → take it back and return what it cost (rules: server/refund.js)
    const x = accounts.get(String(m.login || '').toLowerCase());
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    const r = RF.refund(x, String(m.id || ''), D.OUTFITS, D.PETS, D.VEHICLES); x.mvb = moveCap(x); if (typeof r === 'string') return toast(a, r, '↩️', false);
    if (r.price) { x.money += r.price; ledAdd(x, r.price, `คืนเงิน${r.name} (แอดมิน)`); }
    x.sd = true; town.dirty = true;
    sysMail(x, `↩️ แอดมินคืนเงิน${r.name}ให้แล้ว ${r.gems ? `💎${r.gems.toLocaleString()}` : money(r.price)}\n(เอาออกจากของคุณแล้ว)`);
    if (x.ws) { markMe(x); sendRoster(); }
    console.log('god refund', a.login, x.login, m.id);
    return toast(a, `คืน${r.name}ให้ ${x.login} แล้ว ${r.gems ? `💎${r.gems}` : money(r.price)}`, '↩️');
  }
  if (m.op === 'givecard') {                // support: hand a monthly card to a player (paid but no order went through, a gift, a make-good)
    const x = accounts.get(String(m.login || '').toLowerCase()), pk = PAY.PACKS.find(p => p.kind === 'card');
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false); if (!pk) return toast(a, 'ไม่มีแพ็กบัตรรายเดือน', '💳', false);
    const gems = m.gems ? pk.gems : 0;
    x.card = { until: Math.max(now(), x.card?.until || 0) + pk.days * 864e5, last: x.card?.last || '' }; x.gems = (x.gems || 0) + gems; x.sd = true; town.dirty = true;
    sysMail(x, `💳 แอดมินส่งบัตรรายเดือน ${pk.days} วันให้คุณ${gems ? ` + 💎${gems} ทันที` : ''}\nกดรับ 💎${pk.daily} ได้ทุกวันถึง ${new Date(x.card.until + 7 * 3600e3).toISOString().slice(0, 10)}`);
    if (x.ws) markMe(x);
    console.log('god card', a.login, x.login, gems);
    return toast(a, `ส่งบัตรรายเดือนให้ ${x.login} แล้ว ถึง ${new Date(x.card.until + 7 * 3600e3).toISOString().slice(0, 10)}`, '💳');
  }
  if (m.op === 'ban' || m.op === 'unban') {   // 🚫 suspend an account (days 0 = for good): they are kicked now and cannot log in until it ends
    const x = accounts.get(String(m.login || '').toLowerCase()); if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (m.op === 'unban') { x.ban = null; x.sd = true; town.dirty = true; toast(a, `ปลดแบน ${x.login} แล้ว`, '✅'); return godAct(a, { op: 'find', q: x.login }); }
    if (isAdmin(x)) return toast(a, 'แบนแอดมินไม่ได้', '🛡️', false);
    const days = Math.max(0, Math.min(3650, +m.days || 0)), why = cleanText(String(m.why || ''), 80);
    x.ban = { until: days ? now() + days * 86400e3 : 0, why, by: a.login, at: now() }; x.sd = true; town.dirty = true;
    if (x.ws) { send(x, { t: 'kicked', msg: `บัญชีนี้ถูกระงับ${days ? ` ${days} วัน` : 'ถาวร'}${why ? ' · เหตุผล: ' + why : ''}` }); try { x.ws.close(); } catch { } detach(x); }
    console.log(`[ban] ${a.login} banned ${x.login} for ${days || 'ever'} days: ${why}`);
    toast(a, `แบน ${x.login} ${days ? days + ' วัน' : 'ถาวร'} แล้ว`, '🚫'); return godAct(a, { op: 'find', q: x.login });
  }
  if (m.op === 'mod') {                     // 🛡️ make a player a helper (or take it back)
    const x = accounts.get(String(m.login || '').toLowerCase()); if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (mayorMod(x) && !SF.isMod(x, town.mods)) { town.mayor.modOff = 1; gdirty(); if (x.ws) markMe(x); return toast(a, `ถอดสิทธิ์ผู้ช่วยดูแลของนายก ${x.login} แล้ว (จนจบวาระ)`, '🛡️'); }
    const on = SF.toggleMod(town.mods, x.login); town.dirty = true; x.sd = true;
    if (on) x.title = 'mod'; else if (x.title === 'mod') x.title = '';   // 🛡️ the helper title comes and goes with the job (no announcement)
    if (x.ws) markMe(x); sendRoster();
    return toast(a, on ? `ตั้ง ${x.login} เป็น 🛡️ ผู้ช่วยดูแลแล้ว` : `ถอด ${x.login} จากผู้ช่วยดูแลแล้ว`, '🛡️');
  }
  if (m.op === 'setpin') {                  // give a player a new PIN (they asked support for help logging in)
    const x = accounts.get(String(m.login || '').toLowerCase()), pin = String(m.pin || '');
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (!/^\d{4,8}$/.test(pin)) return toast(a, 'PIN ใหม่ต้องเป็นตัวเลข 4–8 หลัก', '🔒', false);
    x.hash = PIN.hashPinSync(pin, x.salt); x.pinLock = null; x.stok = ''; x.sd = true; town.dirty = true;
    if (x.ws) { send(x, { t: 'kicked', msg: 'แอดมินรีเซ็ต PIN ให้แล้ว กรุณาเข้าสู่ระบบใหม่ด้วย PIN ใหม่' }); try { x.ws.close(); } catch {} detach(x); }
    return toast(a, `ตั้ง PIN ใหม่ให้ ${x.login} แล้ว แจ้งผู้เล่นให้เปลี่ยนเองอีกครั้งหลังเข้าเกม`, '🔑');
  }
  if (m.op === 'fishcomp') {                // 🏆 start a fishing contest now (15 min), or end the running one (prizes go out)
    if (town.fc) { town.fc.end = 0; fcEnd(); return toast(a, 'จบการแข่งตกปลาแล้ว ส่งรางวัลทางจดหมาย', '🏆'); }
    fcStart(+m.min > 0 ? Math.min(60, +m.min) : FC.min); return toast(a, 'เริ่มแข่งตกปลาแล้ว', '🎣');
  }
  if (m.op === 'rain') {                    // start / stop a rain spell (testing umbrellas and crops)
    if (ev('rain')) { town.event.until = 0; return toast(a, 'หยุดฝนแล้ว', '🌤️'); }
    const e = D.EVENTS.find(x => x.id === 'rain'); if (!e) return;
    town.event = { ...e, until: now() + 240e3 }; town.nextEventAt = town.event.until + 150e3; feed(e.text); town.wdAt = 0; return toast(a, 'ฝนตก 4 นาที', '🌧️');
  }
  if (m.op === 'fest') {                    // 🎉 preview a festival for 10 minutes (everyone sees it; gifts are marked as test gifts)
    const id = String(m.id || ''); if (!id || town.festForce?.id === id) { town.festForce = null; toast(a, 'ปิดเทศกาลทดสอบแล้ว', '🎉'); }
    else if (D.FESTS.some(f => f.id === id)) { town.festForce = { id, until: now() + 10 * 60e3 }; toast(a, `เปิดเทศกาลทดสอบ 10 นาที`, '🎉'); if (id === 'newyear') { town.festForce.ny = now() + 13e3; setTimeout(nyShow, 13e3, FEST.yearOf(now()) + 1, true); } }   // (a 13 s countdown, then the show)
    return send(a, worldView());
  }
  if (m.op === 'gangtest') {   // 🏴 admin test: my gang takes (or lets go of) the free district I stand in + 200k in the bank, party again today
    const g = gangOf(a); if (!g) return toast(a, 'ตั้งหรือเข้าแก๊งก่อน แล้วค่อยกดทดสอบ', '🏴', false);
    const did = distOf(a); if (!did) return toast(a, 'ยืนในย่านก่อน (ในเมืองหรือวัด)', '🗺️', false);
    const h = town.dst.hold[did];
    if (h && h !== g.id && gangs.has(h)) return toast(a, 'ย่านนี้มีแก๊งผู้เล่นยึดอยู่ ไปทดสอบย่านที่ว่าง', '🗺️', false);
    if (h === g.id) { delete town.dst.hold[did]; if (town.dst.pts[did]) delete town.dst.pts[did][g.id]; if (g.hq) { const h2 = GHQ.home(town.dst.hold, g.id, g.hq.did); if (h2) g.hq.did = h2; else hqDrop(g, 'แอดมินปล่อยย่าน'); } }
    else { town.dst.hold[did] = g.id; (town.dst.pts[did] = town.dst.pts[did] || {})[g.id] = Math.max(town.dst.pts[did][g.id] || 0, DSC.min); g.bank += 200000; delete g.party; }
    gdirty(); broadcast(distView()); for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) markMe(o); }
    return toast(a, h === g.id ? `ปล่อย${distName(did)}แล้ว` : `🏴 ทดสอบ: แก๊งยึด${distName(did)} · คลัง +200,000 · จัดปาร์ตี้ได้อีก`, '🏴');
  }
  if (m.op === 'nocd') { a.god.nocd = !a.god.nocd; if (a.god.nocd) a.cd = {}; toast(a, a.god.nocd ? 'God mode: ไม่มีคูลดาวน์' : 'ปิด: ไม่มีคูลดาวน์', '⚡'); }
  else if (m.op === 'lock') { a.god.lock = !a.god.lock; toast(a, a.god.lock ? 'God mode: ล็อกสเตตัสเต็ม (ไม่ป่วย/ไม่หมดสติ)' : 'ปิด: ล็อกสเตตัส', '🛡️'); }
  else if (m.op === 'fill') {
    a.hunger = a.happy = 100; a.energy = eCap(a); a.health = hCap(a); a.awake = 0; a.lowFood = a.starve = a.wet = 0;
    for (const d of [...(a.dz || [])]) cure(a, d);
    if (a.down) revive(a, 100);
    toast(a, 'สเตตัสเต็มแล้ว', '💯');
  } else if (m.op === 'cloak') { a.god.cloak = !a.god.cloak; markMe(a); sendRoster(); toast(a, a.god.cloak ? 'สวมชุดคลุมแอดมิน + ออร่า' : 'ถอดชุดคลุมแอดมิน', '🌑'); }
  else if (m.op === 'money') { a.money = 999999; toast(a, 'เงิน 999,999 LC', '💰'); }
  else if (m.op === 'inf') {
    a.god.inf = a.god.inf === false;
    if (a.god.inf) { a.god.real = Math.min(a.money, INF_MONEY - 1); a.god.realG = a.gems || 0; godTop(a); }
    else { a.money = a.god.real ?? 0; a.gems = a.god.realG ?? 0; }
    toast(a, a.god.inf ? 'เปิดเงิน/เพชรไม่จำกัด' : 'ปิดเงินไม่จำกัด กลับไปใช้เงินจริง', '💰');
  }
  else if (m.op === 'submoney') { if (godInf(a)) return toast(a, 'ปิดเงินไม่จำกัดก่อน จึงลดเงินได้', '💰', false); const v = Math.floor(+m.v); if (!Number.isSafeInteger(v) || v <= 0) return toast(a, 'ใส่จำนวนเงินให้ถูกต้อง', '💰', false); a.money = Math.max(0, a.money - v); toast(a, `ลดเงิน ${money(v)} แล้ว`, '💰'); }
  else if (m.op === 'setmoney') { if (godInf(a)) return toast(a, 'ปิดเงินไม่จำกัดก่อน', '💰', false); const v = Math.floor(+m.v); if (!Number.isSafeInteger(v) || v < 0) return toast(a, 'ใส่จำนวนเงินให้ถูกต้อง', '💰', false); a.money = v; toast(a, `ตั้งเงินเป็น ${money(v)} แล้ว`, '💰'); }
  else if (m.op === 'addmoney') { const v = Math.floor(+m.v); if (!Number.isSafeInteger(v) || v <= 0 || a.money + v > Number.MAX_SAFE_INTEGER) return toast(a, 'ใส่จำนวนเงินให้ถูกต้อง', '💰', false); a.money += v; toast(a, `เพิ่มเงิน ${money(v)} แล้ว`, '💰'); }
  else if (m.op === 'alljobs') { a.god.alljobs = a.god.alljobs === false; ordersChanged(); toast(a, a.god.alljobs === false ? 'ปิดแล้ว: ทำได้เฉพาะงานของอาชีพตัวเอง' : 'เปิดแล้ว: ทำงานได้ทุกอาชีพ', '💼'); }
  else if (m.op === 'mayortry') { a.god.mayorTry = !a.god.mayorTry; MPERK.syncLimo(a, mayorPerk(a), D.VEHICLES); markMe(a); sendRoster(); toast(a, a.god.mayorTry ? '🏛️ ลองชุดนายกเมือง: วงทอง เปลวไฟทอง และลิมูซีนนายก (ดูที่ปุ่มขี่รถ)' : 'ปิดชุดนายกเมืองแล้ว', '🏛️'); }
  else if (m.op === 'notitle') { a.god.notitle = !a.god.notitle; sendRoster(); toast(a, a.god.notitle ? 'ซ่อนฉายานายกเทศมนตรีแล้ว (ใช้ฉายาของตัวเองแทน)' : 'แสดงฉายานายกเทศมนตรีแล้ว', '🏅'); }
  else if (m.op === 'rename') {
    const nm = String(m.name || '').replace(/[\u0000-\u001f<>]/g, '').trim();
    if (nm.length < 2 || nm.length > 16) return toast(a, 'ชื่อต้องยาว 2–16 ตัวอักษร', '✏️', false);
    if ([...accounts.values()].some(o => o !== a && String(o.name).toLowerCase() === nm.toLowerCase())) return toast(a, 'ชื่อนี้มีคนใช้แล้ว', '✏️', false);
    a.name = nm; a.god.renamed = true; a.sd = true; sendRoster(); toast(a, `เปลี่ยนชื่อเป็น "${nm}" แล้ว`, '✏️');
  }
  else if (m.op === 'gender') {   // 🚻 admins only: swap their own character's sex (an outfit made for the other sex comes off)
    a.gender = a.gender === 'f' ? 'm' : 'f'; const O = D.OUTFITS[a.outfit]; if (O?.g && O.g !== a.gender) a.outfit = '';   // save-ok: only takes off an outfit the new sex can't wear (still owned)
    a.sd = true; markMe(a); sendRoster(); toast(a, `เปลี่ยนเป็น${a.gender === 'f' ? 'ผู้หญิง' : 'ผู้ชาย'}แล้ว`, '🚻');
  }
  else if (m.op === 'speed') { a.god.speed = clamp(+m.v || 1, 1, 5); a.mvb = moveCap(a); }
  else if (m.op === 'warp') { a.god.warp = !a.god.warp; toast(a, a.god.warp ? 'วาร์ป: เปิดแผนที่แล้วแตะจุดที่ต้องการ' : 'ปิดวาร์ป', '✨'); }
  else if (m.op === 'warpto') {
    const x = +m.x, y = +m.y; if (!a.god.warp || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const ar = D.areaAt(x, y); if (!ar || D.blocked(x, y)) return toast(a, 'วาร์ปไปตรงนั้นไม่ได้ (ติดสิ่งกีดขวาง)', '✨', false);
    if (a.down) return; teleport(a, x, y); sendRoster(); return;
  }
  else if (m.op === 'sea') { if (!a.down) { const g = D.GATES.sea_in; teleport(a, g.x, g.y); sendRoster(); } return; }   // 🛖 the village on the water, before it opens
  else if (m.op === 'boatstep') { const s = town.boatStep(a); toast(a, `เรือของชายฮู้ด: ซ่อมแล้ว ${s} จาก 4 ขั้น`, '⛵'); return; }   // ⛵ see the boat at any stage
  else if (m.op === 'seastep') { if (D.AREAS.find(x => x.id === 'sea').open) return toast(a, 'เปิดให้ผู้เล่นแล้ว เลื่อนขั้นเองไม่ได้', '🔨', false); const v = m.v === undefined ? (town.sea.step + 1) % 6 : +m.v, s = town.seaStep(v); toast(a, `หมู่บ้านกลางน้ำ: ซ่อมเสร็จ ${s} จาก 5 ขั้น`, '🔨'); return; }
  else if (m.op === 'fly') { FLY.toggle(a); markMe(a); sendRoster(); }
  else if (m.op === 'wings') toast(a, FLY.wear(a) ? 'สวมปีกแล้ว เดินบนพื้นก็มีปีก' : 'เก็บปีกแล้ว (ตอนบินยังมีปีก)', '🕊️');
  else if (m.op === 'doors') { a.god.doors = !a.god.doors; toast(a, a.god.doors ? 'God mode: เข้าได้ทุกอาคาร แม้ปิดแล้ว' : 'ปิด: เข้าได้ทุกอาคาร', '🚪'); }
  else if (m.op === 'noname') { a.god.noname = !a.god.noname; sendRoster(); toast(a, a.god.noname ? 'ซ่อนชื่อและฉายาบนหัวคุณแล้ว ทุกคนไม่เห็น' : 'แสดงชื่อและฉายาบนหัวแล้ว', '🏷️'); }   // only this admin's own: everyone else keeps theirs
  else if (m.op === 'chatcol') { if (!ADM_CHAT.includes(m.id)) return; a.god.cc = m.id; toast(a, 'เปลี่ยนสีชื่อในแชทโลกแล้ว', '🌐'); }
  else if (m.op === 'plain') { a.god.plain = !a.god.plain; toast(a, a.god.plain ? 'ป้ายชื่อบนหัวเป็นแบบธรรมดาแล้ว (ไม่มีสีแอดมิน)' : 'ป้ายชื่อแอดมินบนหัวกลับมาแล้ว', '👑'); }
  else if (m.op === 'invis') { a.god.invis = !a.god.invis; toast(a, a.god.invis ? 'God mode: ล่องหน คนอื่นมองไม่เห็นคุณ' : 'ปิดล่องหน คนอื่นเห็นคุณแล้ว', '👻'); }
  else if (m.op === 'bugs') return send(a, { t: 'bugs', list: town.bugs.slice(-60).reverse(), errs: ALERT.list(errGroups) });
  else if (m.op === 'stats') return send(a, { t: 'astats', s: { ...adminStats(), goals: town.godGoals, br: town.BANGR.sum(), ng: town.NGIAP.sum() } });
  else if (m.op === 'goal') { if (!GHOME.goal(town.godGoals, m.k, m.v)) return; gdirty(); toast(a, +m.v ? 'บันทึกเป้าหมายแล้ว' : 'กลับไปใช้เป้าแนะนำแล้ว', '🎯'); return send(a, { t: 'astats', s: { ...adminStats(), goals: town.godGoals, br: town.BANGR.sum(), ng: town.NGIAP.sum() } }); }
  else if (m.op === 'bugreply') {   // tell the player who reported a bug that it is fixed (a letter in their mailbox)
    const b = town.bugs.find(x => x.t === +m.bt && (x.login || '') === (m.login || '')); if (!b) return toast(a, 'ไม่พบรายงานนี้แล้ว', '🐞', false);
    const o = bugFixed(b, m.text); if (!o) return toast(a, `ไม่พบผู้เล่น ${b.by}`, '🐞', false);
    toast(a, `ส่งจดหมายแจ้ง ${o.name} แล้ว`, '✅'); return send(a, { t: 'bugs', list: town.bugs.slice(-60).reverse() });
  }
  else if (m.op === 'bugclear') { town.bugs = m.done ? town.bugs.filter(b => !b.done) : []; town.bugsDirty = true; town.dirty = true; return send(a, { t: 'bugs', list: town.bugs.slice(-60).reverse() }); }
  markMe(a); sendRoster();
}

// ------------------------------------------------------------------ start over: wipe the character's progress (keeps ID, PIN, name, phone number, looks)
function resetChar(a, m) {
  if ((a.loan || 0) > 0) return toast(a, 'ต้องชำระหนี้ธนาคารให้หมดก่อนรีเซ็ตตัวละคร', '🏦', false);
  if (a._pinBusy) return; a._pinBusy = true;
  PIN.checkPin(m.pin, a).then(ok => { a._pinBusy = false; if (!ok) return toast(a, 'PIN ไม่ถูกต้อง ยังไม่ได้รีเซ็ต', '🔒', false); if (a.ws) resetCharNow(a, m); })
    .catch(() => { a._pinBusy = false; });
}
function resetCharNow(a, m) {
  stallClose(a, true);
  if (a.trade) tradeClose(a.trade, `${a.name} รีเซ็ตตัวละคร`);
  if (a.call) endCall(a, 'วางสาย');
  standUp(a);
  for (const o of [...orders.values()]) { if (o.cust === a) cancelOrder(o, 'ลูกค้ารีเซ็ตตัวละคร'); else if (o.rider === a) { o.state = 'open'; o.rider = null; o.riderName = ''; } }
  if (a.house >= 0 && houses[a.house] === a) houses[a.house] = null;
  a.hown = null;
  if (a.rent && tenants[a.rent.idx] === a) tenants[a.rent.idx] = null;
  const keep = { v: VERSION, login: a.login, name: a.name, salt: a.salt, hash: a.hash, phone: a.phone, gender: a.gender, avatar: a.avatar, contacts: a.contacts, god: a.god, pic: a.pic, avp: a.avp, spic: a.spic, mail: a.mail,
    gsub: a.gsub, gmail: a.gmail, quick: a.quick, stok: a.stok, devs: a.devs, paidN: a.paidN, paidThb: a.paidThb, paidG: a.paidG, stBuy: a.stBuy, rnCard: a.rnCard || 0, pwa: a.pwa, refBy: a.refBy, mtee: a.mtee, mtor: a.mtor, santa: a.santa, yg: a.yg, card: a.card, vipT: a.vipT, tpassP: a.tpassP, tpassN: a.tpassN, loan: a.loan, yfreeEver: a.yfreeEver, apology1204: a.apology1204, auras: a.auras, aura: a.aura, stallThemes: a.stallThemes, stallTheme: a.stallTheme, gc: a.gc, wgs: a.wgs, wgo: a.wgo,
    look: { hair: 'brown', shirt: a.look?.shirt && D.SHIRTS.includes(a.look.shirt) ? a.look.shirt : 'white', pants: 'gray' } };
  keep.wardrobe = { hair: ['brown'], shirt: [keep.look.shirt], pants: ['gray'] };
  byPhone.delete(a.phone);
  const fresh = hydrate(keep);
  for (const k of SAVE_KEYS) a[k] = fresh[k];
  byPhone.set(a.phone, a);
  a.cd = {}; a.office = null; a.doc = null;
  Q.ensure(a);
  place(a, D.SPAWN.x, D.SPAWN.y, true); markMe(a); sendRoster(); town.wdAt = 0; town.dirty = true; a.sd = true;
  send(a, { t: 'reset' });
  toast(a, 'รีเซ็ตตัวละครแล้ว เริ่มต้นชีวิตใหม่ในเมือง! 🌱', '🌱');
}

return {
  godAct, possSend, resetChar,
};
};
