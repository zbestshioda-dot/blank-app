'use strict';
// 🏗️ building the town, weekly auction, co-op goal, named benches, bus 99: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const AU = require('./auction'), D = require('./data'), GR = require('./gear');
module.exports = town => {
const {
  ST, accounts, areaId, dist, distView, eCap, eqSweep, feed, godInf, hCap, hqView, isAdmin, ledSweep, lk, markMe, money, n3View, now, online, pick, send, stat,
  sysMail, toast, weekKey,
} = town;

// 🛠️ upgrades that are done come back to the bag; anyone already in a career on 2 Dec gets its starter tool free (once)
function gearTick() {
  for (const a of online.values()) {
    if (!a.inv) continue;
    if (!a.gfree) { a.gfree = 1; a.sd = true;
      for (const [c, t] of Object.entries(a.tools || {})) if (t > 0 && GR.TYPES[c]) town.addItem(a, GR.id(c, Math.min(3, t)), 1);   // the old shop tiers become bag items
      a.tools = {};
      if (GR.TYPES[a.career] && !GR.hasTool(a, a.career)) { town.addItem(a, GR.id(a.career, 1), 1); toast(a, `🎁 อัปเดตใหม่: ทุกอาชีพต้องมีอุปกรณ์ · รับ ${GR.TYPES[a.career].icon}${GR.TYPES[a.career].name} +1 ฟรี อัปเกรดได้ที่ 🔨 โรงช่างคราฟ`, '🛠️'); markMe(a); } }
    if (!a.gall) { a.gall = 1; a.sd = true; const n = GR.giveAll(a); if (n) { markMe(a); toast(a, `🎁 ของขวัญ: รับอุปกรณ์เริ่มต้น +1 ครบทุกอาชีพ (${n} ชิ้น) อยู่ในกระเป๋า เปลี่ยนอาชีพได้ทันที!`, '🛠️'); } }
    const finished = GR.claim(a);
    for (const u of finished) {
      a.sd = true; markMe(a);
      const name = u.farmMats ? D.ITEMS[u.t].farmLevels[u.to - 1].name : GR.TYPES[u.t].icon + GR.TYPES[u.t].name + ' +' + u.to;
      toast(a, '🛠️ ' + name + ' อัปเกรดเสร็จแล้ว! อยู่ในกระเป๋า', '🎉'); eqSweep(a);
    }
    if (finished.some(u => u.farmMats)) town.sendRoster();
  }
}
setInterval(() => { try { gearTick(); } catch (e) { console.error('gearTick', e); } }, 30e3).unref?.();
// ------------------------------------------------------------------ government lottery (phone app 🎫): draws on day 1 of every game month at 16:00 game time
// (= every 2 real hours). A money sink: tickets cost 100 LC, about 45% comes back as prizes. Prizes go out by mail (claim the gift).
const LO = require('./lotto'), LOTTO = LO.LOTTO;   // 🎫 rules: server/lotto.js
// 🏆 weekly auction (state saved in __meta): a new week sells the lot to the top bid and opens the next one
// 🏗️ build the town together (D.PROJECTS): one open project, the baht given by each login, the ones already built
// 🤝 town co-op goal: one goal a (Thai) day the whole town works toward together, no money needed;
// everyone who chipped in COOP_MIN+ gets a small gift once it is reached (paid on their next action if they were offline)
const CO = require('./coop'), COOP = CO.GOALS, COOP_MIN = CO.MIN, COOP_GEMS = CO.GEMS;   // 🤝 rules: server/coop.js
const RANKS = require('./ranks');   // 🏆 rich / level / career lists
const NLOOK = require('./npclook');
let coopSent = 0;
function coopNow() {
  const d = town.dayKey();
  if (town.coop && town.coop.d !== d && !town.coop.done) town.paperAdd(`🤝 เป้าหมายเมือง "${COOP[town.coop.i]?.name}" ไปได้ ${town.coop.got}/${COOP[town.coop.i]?.n} ไม่ทันครบ วันนี้ลุยกันใหม่!`, [], town.coop.d);
  if (!town.coop || town.coop.d !== d) { town.coop = CO.fresh(d); town.dirty = true; }
  return town.coop;
}
const coopView = a => { const c = coopNow(), g = COOP[c.i]; return { t: 'coop', ...g, got: Math.min(c.got, g.n), me: a ? c.by[lk(a)] || 0 : 0, min: COOP_MIN, gems: COOP_GEMS, done: c.done ? 1 : 0 }; };
function coopPay(a) {
  const c = coopNow(), k = lk(a); if (!CO.owed(c, k)) return;
  c.paid[k] = 1; a.gems = (a.gems || 0) + COOP_GEMS; markMe(a); toast(a, `🤝 ทั้งเมืองทำ "${COOP[c.i].name}" สำเร็จ! คุณช่วยไป ${c.by[k]} ${COOP[c.i].unit} · ได้ 💎${COOP_GEMS}`, '🤝');
}
function coopEv(a, type, n = 1) {
  if (isAdmin(a)) return; const c = coopNow(), g = COOP[c.i]; coopPay(a);
  const k = lk(a), before = c.got, hit = CO.add(c, k, type, n, now()); if (c.got === before) return; town.dirty = true;
  if (hit) { town.paperAdd(`🤝 ทั้งเมืองช่วยกัน${g.name}ครบ ${g.n.toLocaleString()} ${g.unit}`, topOf(c.by)); feed(`🤝 ทั้งเมืองช่วยกัน "${g.name}" ครบ ${g.n.toLocaleString()} ${g.unit} แล้ว! คนที่ช่วย ${COOP_MIN}+ ได้ 💎${COOP_GEMS}`); for (const o of online.values()) coopPay(o); }
}
// ---------------------------------------------------------------- 🌱 first three days · 📰 morning paper · 🏮 night market · 🪑 named benches · 🚌 bus 99
const bkHour = () => new Date(now() + 7 * 3600e3).getUTCHours();
const dayDiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);

// 🪑 put your name on one of the town's benches for 30 days (only a few exist): status that drains money out of town
const SPON = { price: 250000, days: 30, slots: D.STATIONS.filter(st => st.area === 'town' && st.label === 'ม้านั่ง').reduce((L, st) => {   // the town's benches (two seats each = one slot)
  const b = L.find(q => Math.abs(q.y - st.y) < .3 && Math.abs(q.x - st.x) < 1.4); if (b) b.x = (b.x + st.x) / 2; else L.push({ x: st.x, y: st.y }); return L; }, []).slice(0, 12) };   // only 12: scarce on purpose
const sponList = () => SPON.slots.map((s, i) => { const o = town.spon[i] && town.spon[i].until > now() ? town.spon[i] : null; return { ...s, i, n: o?.n || '', until: o?.until || 0 }; });
const sponView = a => ({ t: 'spon', price: SPON.price, days: SPON.days, list: sponList(), mine: a ? sponList().find(s => town.spon[s.i]?.login === lk(a) && s.until)?.i ?? -1 : -1 });
function sponOp(a, m) {
  if (m.op !== 'buy') return send(a, sponView(a));
  const i = +m.i, s = SPON.slots[i]; if (!s) return; const cur = town.spon[i] && town.spon[i].until > now() ? town.spon[i] : null;
  if (cur && cur.login !== lk(a)) return toast(a, `ม้านั่งตัวนี้เป็นของ ${cur.n} อยู่`, '🪑', false);
  if (!cur && sponList().some(x => x.until && town.spon[x.i].login === lk(a))) return toast(a, 'มีม้านั่งชื่อคุณอยู่แล้ว 1 ตัว (ต่ออายุตัวเดิมได้)', '🪑', false);
  if (godInf(a)) return toast(a, 'แอดมินซื้อป้ายชื่อไม่ได้', '🪑', false);
  if (!town.pay(a, SPON.price)) return;
  town.spon[i] = { n: a.name, login: lk(a), until: Math.max(now(), cur?.until || 0) + SPON.days * 864e5 }; town.dirty = true; ledSweep(a, '🪑 ป้ายชื่อม้านั่ง'); markMe(a);
  toast(a, `🪑 ม้านั่งนี้มีชื่อ "${a.name}" แล้ว อีก ${SPON.days} วัน`, '🪑'); if (!cur) { feed(`🪑 ${a.name} จองม้านั่งในเมืองเป็นชื่อตัวเองแล้ว!`); town.paperAdd(`🪑 ม้านั่งตัวใหม่ในเมืองติดป้ายชื่อ "${a.name}"`, [lk(a)]); }
  for (const o of online.values()) send(o, sponView(o));
}
// 🚌 bus 99 comes back: every evening at a random time (20:00–22:55 Thai time), but each player may ride once a week (key = the week) it waits at the memorial for 10 minutes; the town hears about it 10 minutes before
const BUS99 = { x: 73, y: 76.9, mins: 10, warn: 10, gems: 10, seats: 12, fullGems: 100 };   // each ride: talk to one passenger you haven't met → their ticket (a.bus99 = seat numbers)
function ghostWin(t = now()) {
  const bk = t + 7 * 3600e3, day = Math.floor(bk / 864e5), mon = day - ((day + 3) % 7);   // Monday (Thai) of this week
  let h = day * 2654435761 >>> 0; h = (h ^ (h >>> 13)) >>> 0; const mm = 20 * 60 + (h >>> 3) % 175;
  const start = day * 864e5 + mm * 60e3 - 7 * 3600e3; return { start, end: start + BUS99.mins * 60e3, key: String(mon), day: String(day) };
}
const ghostOn = () => { const w = ghostWin(); return now() >= w.start && now() < w.end ? w : null; };
const ghostView = a => { const w = ghostOn(); return { t: 'ghost', on: w ? 1 : 0, x: BUS99.x, y: BUS99.y, until: w ? w.end : 0, mine: a?.bus99 || [] }; };
function ghostBoard(a) {
  const w = ghostOn(); if (!w) return toast(a, 'รถเมล์ไปแล้ว... หรือว่ามันไม่เคยมาจริงๆ?', '🚌', false);
  if (areaId(a) !== 'town' || dist(a, BUS99) > 4) return toast(a, '🚌 ต้องไปยืนที่ป้ายหน้าวัดก่อน', '🚌', false);
  if (a.ghostGot === w.key) return toast(a, 'สัปดาห์นี้คุณขึ้นรถสาย 99 ไปแล้ว รอสัปดาห์หน้านะ (เริ่มนับใหม่ทุกวันจันทร์)', '🚌', false);
  a.ghostGot = w.key; a.gems = (a.gems || 0) + BUS99.gems; town.addItem(a, 'amulet', 1); town.joy(a, 10);
  const got = a.bus99 = Array.isArray(a.bus99) ? a.bus99 : [], miss = [...Array(BUS99.seats).keys()].filter(i => !got.includes(i));
  const seat = miss.length ? pick(miss) : Math.floor(Math.random() * BUS99.seats), isNew = miss.length > 0;
  if (isNew) { got.push(seat); stat(a, 'bus99', got.length, true); }
  const full = isNew && got.length === BUS99.seats;
  if (full) { a.gems += BUS99.fullGems; if (!(a.outfits || []).includes('bus99')) { a.outfits = [...(a.outfits || []), 'bus99']; a.outfit = 'bus99'; town.sendRoster(); } feed(`🎫 ${a.name} สะสมตั๋วรถเมล์สาย 99 ครบทั้ง 12 ใบ! ผู้โดยสารทุกคนจำชื่อเขาได้แล้ว`); }
  markMe(a);
  send(a, { t: 'ghostride', gems: BUS99.gems, seat, isNew: isNew ? 1 : 0, full: full ? BUS99.fullGems : 0, mine: got }); town.paperAdd(`🚌 ${a.name} ขึ้นรถเมล์สาย 99 ในคืนที่มันกลับมา`, [lk(a)]);
}
let ghostWas = false, ghostWarned = '';
setInterval(() => { try { const w = ghostWin(), t = now(); if (t >= w.start - BUS99.warn * 60e3 && t < w.start && ghostWarned !== w.day) { ghostWarned = w.day; feed(`🚌 ได้ยินเสียงรถเมล์สาย 99 แว่วมาไกลๆ... อีก ${BUS99.warn} นาทีมันจะจอดหน้าวัด`); for (const p of online.values()) toast(p, `🚌 รถเมล์สาย 99 จะมาที่ป้ายหน้าวัดในอีก ${BUS99.warn} นาที!`, '🚌'); }
  const o = !!ghostOn(); if (o !== ghostWas) { ghostWas = o; if (o) feed(`🚌👻 มีคนเห็นรถเมล์สาย 99 จอดอยู่หน้าวัด!! อยู่แค่ ${BUS99.mins} นาที รีบไป!`); for (const p of online.values()) send(p, ghostView(p)); } } catch (e) { console.error('ghost', e); } }, 10000).unref?.();
function xtraSend(a) { const n = n3View(a); if (n) send(a, n); send(a, town.paperView()); if (town.rift?.on) send(a, town.riftView()); send(a, distView()); send(a, hqView()); send(a, town.nmView(a)); send(a, town.weekView(a)); town.cabSend(a); send(a, town.capView(a)); town.ngbLiteSend(a); town.meetSend(a); town.plotSend(a); send(a, sponView(a)); send(a, ghostView(a)); }
setInterval(() => { try { const c = coopNow(), v = c.got + ':' + c.done; if (v === coopSent) return; coopSent = v; for (const o of online.values()) send(o, coopView(o)); } catch (e) { console.error('coop', e); } }, 4000).unref?.();
const topOf = by => Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 2).map(x => x[0]);   // the two who gave the most: they are in the paper's picture
const projTop = (by, n = 10) => Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, n).map(([l, v]) => [accounts.get(l)?.name || l, v]);
function projView(a) {
  const P = D.PROJECTS[town.proj.i];
  return { t: 'proj', cur: P ? { id: P.id, name: P.name, icon: P.icon, desc: P.desc, goal: P.goal, got: town.proj.got } : null, n: town.proj.i, total: D.PROJECTS.length,
    use: town.proj.done.filter(d => PROJ_USE[d.id]).map(d => ({ id: d.id, label: PROJ_USE[d.id].label, used: !PROJ_USE[d.id].many && a.projUse?.d === town.dayKey() && a.projUse.used.includes(d.id) ? 1 : 0 })),
    top: projTop(town.proj.by), sum: a.stats?.built || 0, done: town.proj.done.map(d => ({ id: d.id, name: D.PROJECTS.find(x => x.id === d.id)?.name || d.id, icon: D.PROJECTS.find(x => x.id === d.id)?.icon || '🏗️', t: d.t, top: d.top })) };
}
const projBuilt = id => town.proj.done.some(d => d.id === id);
// put a finished project on the map: its base turns solid, the bridge's water turns into a walkway; returns the changed tiles
function projPlace(id) {
  const P = D.PROJ_PLACE[id], ch = []; if (!P) return ch;
  for (const [x0, y0, x1, y1] of P.solid || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!'wBT#'.includes(D.TILES[y][x]) && D.setTile(x, y, 'o')) ch.push([x, y, 'o']);
  if (P.hide) { const [x0, y0, x1, y1] = P.hide; for (let i = D.STATIONS.length - 1; i >= 0; i--) { const t = D.STATIONS[i]; if (t.area === 'town' && t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1) { delete ST[t.id]; D.STATIONS.splice(i, 1); } } }   // the bench it replaces: no more sitting there
  for (const [x0, y0, x1, y1] of P.walk || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (D.TILES[y][x] === 'w' && D.setTile(x, y, 'p')) ch.push([x, y, 'p']);
  return ch;
}
// what each finished building does (once a day each, except the paid Ferris wheel)
const PROJ_USE = {
  memorial: { label: '💐 วางพวงมาลัยที่อนุสรณ์', need: 'malai' },
  bridge13: { label: '🌉 เดินเล่นบนสะพานใหม่' },
  wheel: { label: '🎡 ขึ้นชิงช้าสวรรค์ (500 LC)', cost: 500, many: 1 },
  clock: { label: '🔔 ตีระฆังหอนาฬิกา' },
};
function projUse(a, m) {
  const id = String(m.id || ''), U = PROJ_USE[id]; if (!U || !projBuilt(id)) return;
  const box = ST.proj_box; if (!box || areaId(a) !== box.area || dist(a, box) > 3.5) return toast(a, 'ต้องมาที่ลานหน้าน้ำพุก่อน', '🏗️', false);
  const d = town.dayKey(), u = a.projUse?.d === d ? a.projUse : (a.projUse = { d, used: [] });
  if (!U.many && u.used.includes(id)) return toast(a, 'วันนี้ทำไปแล้ว พรุ่งนี้มาใหม่นะ', '🏗️', false);
  if (U.need && !(a.inv[U.need] > 0)) return toast(a, `ต้องมี ${D.ITEMS[U.need].icon}${D.ITEMS[U.need].name} 1 พวง (ซื้อได้แถววัด/ตลาด)`, '💐', false);
  if (U.cost && !town.pay(a, U.cost)) return;
  if (U.need) town.addItem(a, U.need, -1);
  if (!U.many) u.used.push(id); a.sd = true;
  if (id === 'memorial') {   // remember the passengers: a blessing, and the ones who came on that bus feel it
    a.bless = Math.max(a.bless || 0, now()) + 30 * 60000; town.joy(a, 10);
    for (const f of ['joe', 'choei', 'd_guide', 'd_fortune']) if (town.FOLK_DEF[f]) town.folkOf(a, f).p += 1;
    toast(a, '💐 วางพวงมาลัยที่อนุสรณ์แล้ว · ได้รับพร 30 นาที (รายได้ +5%) · ความสุข +10 · ผู้โดยสารสาย 99 ทุกคนสนิทกับคุณขึ้น +1', '🚌');
  } else if (id === 'bridge13') {
    const e = 25; town.enLog(a, Math.min(eCap(a), a.energy + e) - a.energy, 'เดินเล่นบนสะพาน'); a.energy = Math.min(eCap(a), a.energy + e); town.joy(a, 8);
    toast(a, '🌉 เดินเล่นบนสะพานใหม่ ลมเย็นสบาย · พลังงาน +25 · ความสุข +8 (และทั้งเมืองตกปลาหายากได้ง่ายขึ้นตลอดไป)', '🌉');
  } else if (id === 'wheel') {
    town.joy(a, 30); a.health = Math.min(hCap(a), a.health + 10); stat(a, 'rides');
    const mates = [...online.values()].filter(o => o !== a && areaId(o) === areaId(a) && dist(o, a) < 4).length;
    toast(a, `🎡 ขึ้นชิงช้าสวรรค์ เห็นทั้งเมืองจากด้านบน! ความสุข +30 · สุขภาพ +10${mates ? ` · ขึ้นกับเพื่อน ${mates} คน สนุกกว่าเดิม` : ''}`, '🎡');
    if (mates) town.joy(a, 10);
  } else if (id === 'clock') {
    a.gems = (a.gems || 0) + 2; town.joy(a, 5);
    for (const o of online.values()) if (o !== a) town.joy(o, 2);
    feed(`🔔 ${a.name} ตีระฆังหอนาฬิกา ตง~ ทั้งเมืองได้ยิน`);
    toast(a, '🔔 ตง~~ ตีระฆังหอนาฬิกา · ได้ 💎2 · คนในเมืองทุกคนได้ยินและอารมณ์ดีขึ้น', '🕰️');
  }
  markMe(a); send(a, projView(a));
}
function projGive(a, m) {
  const P = D.PROJECTS[town.proj.i]; if (!P) return toast(a, 'เมืองสร้างครบทุกโปรเจกต์แล้ว ขอบคุณทุกคน!', '🏗️', false);
  const box = ST.proj_box; if (!box || areaId(a) !== box.area || dist(a, box) > 3.5) return toast(a, 'ต้องมาลงขันที่กล่องระดมทุนหน้าน้ำพุ', '🏗️', false);
  if (godInf(a)) return toast(a, 'แอดมินเงินไม่จำกัด ร่วมลงขันไม่ได้ (ไม่งั้นสร้างเสร็จทันที)', '🏗️', false);
  if (!town.cd(a, 'proj', 1000, true)) return;
  const amt = Number.isFinite(+m.amt) ? Math.floor(+m.amt) : 0; if (amt < 1000 || amt > 1e12) return toast(a, 'ลงขันขั้นต่ำ 1,000 LC', '🏗️', false);
  if (!town.pay(a, amt)) return;
  const before = town.proj.got / P.goal; town.proj.got += amt; town.proj.by[lk(a)] = (town.proj.by[lk(a)] || 0) + amt; town.dirty = true;
  stat(a, 'built', amt); town.joy(a, Math.min(15, 3 + Math.floor(amt / 100000)));
  toast(a, `🏗️ ลงขัน ${money(amt)} ให้ "${P.name}" แล้ว · รวมของคุณ ${money(town.proj.by[lk(a)])}`, '🏗️');
  if (amt >= 1000000) feed(`🏗️ ${a.name} ลงขัน ${money(amt)} สร้าง${P.name}!`);
  const after = town.proj.got / P.goal;
  for (const q of [.25, .5, .75]) if (before < q && after >= q && after < 1) feed(`🏗️ ${P.icon} ${P.name} สร้างไปแล้ว ${q * 100}%! มาช่วยกันลงขันที่หน้าน้ำพุ`);
  if (town.proj.got >= P.goal) {   // built! the plaque keeps the top three; the extra money goes to the next project
    const top = projTop(town.proj.by, 3).map(x => x[0]);
    town.paperAdd(`🏗️ ทั้งเมืองช่วยกันสร้าง${P.name}เสร็จแล้ว!`, topOf(town.proj.by)); town.proj.done.push({ id: P.id, t: now(), top }); town.proj.got -= P.goal; town.proj.by = {}; town.proj.i++;
    feed(`🎉 ${P.icon} ${P.name} สร้างเสร็จแล้ว! ขอบคุณทุกคน · ผู้ให้มากที่สุด: ${top.join(', ')}`);
    const tiles = projPlace(P.id);   // it appears in town right away, for everyone
    for (const o of online.values()) { toast(o, `🎉 ${P.icon} ${P.name} สร้างเสร็จแล้ว! ทั้งเมืองช่วยกันสำเร็จ`, '🎉'); town.joy(o, 10); if (tiles.length) send(o, { t: 'tiles', set: tiles }); if (o !== a) send(o, projView(o)); }
  }
  send(a, projView(a));
}
const aucEnds = () => Date.parse(weekKey() + 'T00:00:00+07:00') + 7 * 864e5;
const aucView = a => { const f = town.auc?.lot && D.FURNITURE[town.auc.lot]; return { t: 'auc', lot: town.auc?.lot || null, name: f?.name || '', spr: f?.spr || '', comfort: f?.comfort || 0, bid: town.auc?.bid || 0, by: town.auc?.name || null, min: town.auc ? AU.next(town.auc) : AU.MIN, mine: !!town.auc?.by && town.auc.by === lk(a), ends: aucEnds() }; };
function wkAucTick() {
  const r = AU.roll(town.auc, weekKey(), D.AUC_LOTS); if (r.state === town.auc) return;
  town.auc = r.state; town.dirty = true;
  const e = r.ended, o = e && accounts.get(e.login), f = e && D.FURNITURE[e.lot]; if (!o || !f) return;
  if (o.hown) o.furniture = [...(o.furniture || []), e.lot]; else o.keep = [...(o.keep || []), e.lot];
  o.sd = true; if (o.ws) markMe(o);
  sysMail(o, `🏆 ยินดีด้วย! คุณชนะการประมูล ${f.name} ด้วยราคา ${money(e.bid)} ของชิ้นนี้มีชิ้นเดียวในเมือง${o.hown ? ' ส่งไปที่บ้านแล้ว' : ' เก็บไว้ให้ก่อน มีบ้านเมื่อไหร่วางได้เลย'}`);
  feed(`🏆 ${e.name} ชนะการประมูล ${f.name} ด้วยราคา ${money(e.bid)}!`);
}
setInterval(() => { try { wkAucTick(); } catch (e) { console.error('wkAucTick', e); } }, 60e3).unref?.();

return {
  LOTTO, aucEnds, aucView, bkHour, coopEv, coopView, dayDiff, ghostBoard, projBuilt, projGive, projPlace, projUse, projView, sponOp, wkAucTick, xtraSend,
};
};
