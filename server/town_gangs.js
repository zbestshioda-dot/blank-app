'use strict';
// 🏴 gangs: members, bank, goals, districts, the HQ on the map and inside: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const BF = require('./buffs'), D = require('./data'), DSR = require('./district'), GDC = require('./gdecor'), GHQ = require('./ghq'), PUSH = require('./push'),
  SF = require('./safety'), crypto = require('crypto');
module.exports = town => {
const {
  accounts, areaId, blocks, broadcast, clean, cleanText, credit, eCap, feed, godInf, hCap, impersonates, isAdmin, logErr, markMe, money, muted, nameKey, now, online,
  place, send, sleepWell, standUp, stat, teleport, toast,
} = town;

// ------------------------------------------------------------------ gangs / clubs
// A gang is a team: members' income earns gang points, a daily team mission pays everyone, the bank
// funds a bigger gang house (more members, a bonus on income, a quick energy refill).
const gangs = new Map();   // id -> gang; saved inside the __meta record
const GDB = require('./gdisband');
function gangDisband(g) {   // 💥 the 24 h are up: the gang goes, members get their share
  const a = accounts.get(g.boss) || { login: g.boss }, r = gangGone(g, a);
  for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (!o) continue; o.gang = ''; o.sd = true; if (o.ws && ghqStray(o)) teleport(o, D.SPAWN.x, D.SPAWN.y); const v = r[l] ? ` · ได้เงินที่ลงไว้คืน ${money(r[l])}` : '';
    if (o.ws) { toast(o, `แก๊ง ${g.name} ถูกยุบแล้ว${v}`, '🏴'); markMe(o); } else town.sysMail(o, `🏴 แก๊ง ${g.name} ถูกหัวหน้ายุบแล้ว${v} · ตั้งแก๊งใหม่หรือขอเข้าแก๊งอื่นได้ที่เมนูแก๊ง`); }
}
setInterval(() => { try { const t = now(); for (const g of [...gangs.values()]) if (GDB.due(g, t)) gangDisband(g); } catch (e) { logErr('gdisband', e); } }, 60e3).unref?.();
function gangGone(g, a) {   // 💥 disband: half the bank back to members by what each donated, keep a copy, take the HQ down → { login: LC }
  const r = GDB.refund(g); town.gangsGone = GDB.archive(town.gangsGone, g, now(), lk(a)); hqDrop(g); gangs.delete(g.id); gdirty();
  for (const [l, v] of Object.entries(r)) { const o = accounts.get(l); if (o) { o.money += v; o.sd = true; } }
  return r;
}
const GANG = {
  rename: 300,   // 💎 to rename a gang (boss only)
  create: 20000, dayCap: 300, perPt: 40, msnPer: 150, msnPay: 800, msnBank: 500, restMs: 30 * 60e3,
  icons: ['🐉', '🦅', '🌸', '⚡', '🔥', '🐯', '🐺', '🦈', '🌙', '👑'],
  colors: ['#e0584a', '#e8913a', '#e8c83a', '#5cb85c', '#3aa6c9', '#5b6fd8', '#a65bd8', '#e86fa6'],
  lv: [{ n: 'กระท่อม', cap: 10, inc: 0, rest: 30, cost: 0, pts: 0 }, { n: 'บ้านแก๊ง', cap: 15, inc: .02, rest: 50, cost: 30000, pts: 1000 },
    { n: 'คลับเฮาส์', cap: 20, inc: .03, rest: 70, cost: 150000, pts: 6000 }, { n: 'คฤหาสน์', cap: 30, inc: .05, rest: 100, cost: 600000, pts: 25000 },
    { n: 'ป้อมปราการ', cap: 35, inc: .06, rest: 110, cost: 1200000, pts: 50000 }, { n: 'วังแก๊ง', cap: 40, inc: .07, rest: 120, cost: 2000000, pts: 90000 },
    { n: 'ตึกระฟ้า', cap: 45, inc: .08, rest: 130, cost: 3500000, pts: 150000 }, { n: 'อาณาจักร', cap: 50, inc: .085, rest: 140, cost: 5500000, pts: 240000 },
    { n: 'จักรวรรดิ', cap: 55, inc: .09, rest: 145, cost: 8000000, pts: 350000 }, { n: 'ตำนานแห่งเมือง', cap: 60, inc: .1, rest: 150, cost: 12000000, pts: 500000 }],
};
const gdirty = () => { town.bugsDirty = true; town.dirty = true; };
const weekKey = () => { const d = new Date(now() + 7 * 3600e3), day = (d.getUTCDay() + 6) % 7; return new Date(d.getTime() - day * 86400e3).toISOString().slice(0, 10); };
const lk = a => String(a.login).toLowerCase();
function gangOf(a) {
  if (!a.gang) return null;
  const g = gangs.get(a.gang);
  if (!g || !g.mem[lk(a)]) { a.gang = ''; a.sd = true; return null; }   // the gang is gone or I was removed
  return g;
}
const GANG_W_TIERS = [
  { goal: 1500,  money: 2500,  gems: 5,  bank: 5000,  name: 'ขั้นทองแดง' },
  { goal: 4500,  money: 6000,  gems: 15, bank: 15000, name: 'ขั้นเงิน' },
  { goal: 10000, money: 15000, gems: 35, bank: 30000, name: 'ขั้นทอง' },
];
const GANG_W_MIN = 50;   // minimum weekly points contributed to claim weekly tier rewards
function gangRoll(g) {                       // new week: weekly points restart; new day: a fresh team mission
  const w = weekKey();
  if (g.week !== w) { g.week = w; g.wpts = 0; g.wmsn = { w, claimed: {}, banked: [] }; for (const m of Object.values(g.mem)) { m.p = 0; delete m.dn; } gdirty(); }
  if (!g.wmsn || g.wmsn.w !== w) { g.wmsn = { w, claimed: {}, banked: [] }; gdirty(); }
  const d = town.dayKey(); if (!g.msn || g.msn.d !== d) { g.msn = { d, prog: 0, done: 0 }; gdirty(); }
}
const gangGoal = g => GANG.msnPer * Math.max(2, Object.keys(g.mem).length);
function gangAdd(g, login, n, gang) {   // gang = points for the gang only (donations): not the member's own weekly share
  gangRoll(g); g.pts += n; g.wpts += n; const m = g.mem[login]; if (m && !gang) m.p = (m.p || 0) + n;
  g.msn.prog += n;
  if (!g.msn.done && g.msn.prog >= gangGoal(g)) {
    g.msn.done = 1; g.bank += GANG.msnBank;
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (!o) continue; credit(o, GANG.msnPay); if (o.ws) toast(o, `🏴 ภารกิจแก๊งวันนี้สำเร็จ! ได้ ${GANG.msnPay} LC`, '🎉'); }
  }
  g.wmsn.banked = g.wmsn.banked || [];
  GANG_W_TIERS.forEach((tr, ti) => {
    if (g.wpts >= tr.goal && !g.wmsn.banked.includes(ti)) {
      g.wmsn.banked.push(ti); g.bank += tr.bank;
      for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) toast(o, `🏆 ภารกิจแก๊งประจำสัปดาห์ (${tr.name}) สำเร็จ! เข้าหน้าแก๊งกดรับ ${money(tr.money)} + 💎${tr.gems}`, '🏴'); }
      if (ti === GANG_W_TIERS.length - 1) feed(`🏆🏴 แก๊ง ${g.icon} ${g.name} พิชิตภารกิจแก๊งประจำสัปดาห์ครบทั้ง 3 ขั้นแล้ว!`);
    }
  });
  gdirty();
}
function gangPts(a, amount) {
  const g = gangOf(a); if (!g || amount <= 0) return;
  const d = town.dayKey(); if (!a.gpd || a.gpd.d !== d) a.gpd = { d, p: 0 };
  const n = Math.min(Math.max(1, Math.round(amount / GANG.perPt)), GANG.dayCap - a.gpd.p); if (n <= 0) return;
  a.gpd.p += n; gangAdd(g, lk(a), n);
}
function gangView(a) {
  const g = gangOf(a); if (!g) return null; gangRoll(g);
  const L = GANG.lv[g.lvl - 1], N = GANG.lv[g.lvl], my = g.mem[lk(a)], role = my.r;
  const rk = { boss: 0, vice: 1, mem: 2 };
  const mem = Object.entries(g.mem).map(([l, v]) => { const o = accounts.get(l); const on = o?.ws && !isAdmin(o) ? 1 : 0, sd = Math.max(0, ...(o?.seen || [])); return { l, n: o?.name || l, r: v.r, p: v.p || 0, dn: v.dn || 0, on, ago: on ? 0 : o?.lastOn ? now() - o.lastOn : null, agd: !on && !o?.lastOn && sd ? Math.max(0, town.dayNum() - sd) : null /* old saves only know the day */ }; }).sort((x, y) => rk[x.r] - rk[y.r] || y.p - x.p);
  const rank = 1 + [...gangs.values()].filter(o => o.wpts > g.wpts).length;
  return { dis: g.dis || 0, note: g.note || '', party: { why: GDC.partyWhy(g, role, town.dayKey()), cost: GDC.PARTY.cost, until: g.party?.day === town.dayKey() ? g.party.until : 0, n: g.party?.who?.length || 0, pay: GDC.partyPay(g, lk(a), now()) }, gd: g.gd || [], gp: g.gp || {}, gst: g.gst || [], gfl: g.gfl || [], gwl: g.gwl || [], stMul: GST.MUL, lux: GDC.lux(g), luxMax: GDC.LUX_MAX, hq: g.hq ? { s: g.hq.s, tx: g.hq.tx, ty: g.hq.ty, sl: g.hq.sl } : null, fit: [GDC.fit(g.lvl, false), GDC.fit(g.lvl, true)], hqc: { cost: g.hqf ? 0 : HQC.cost, upkeep: HQC.upkeep, styles: HQC.styles, w: HQC.w, h: HQC.h, ok: HQC.ok, ...(g.hq ? {} : { lots: HQLOTS }) }, dist: distGang(a, g), my: lk(a), id: g.id, name: g.name, icon: g.icon, color: g.color, role, lvl: g.lvl, ln: L.n, cap: L.cap, pts: g.pts, wpts: g.wpts, bank: g.bank, inc: L.inc, rest: L.rest, restLeft: Math.max(0, Math.ceil(((a.cd?.gangrest || 0) - now()) / 1000)),
    next: N ? { n: N.n, cost: N.cost, pts: N.pts, cap: N.cap, inc: N.inc, rest: N.rest } : null, mem, req: role === 'mem' ? [] : g.req, rank, msn: { goal: gangGoal(g), prog: g.msn.prog, done: g.msn.done, pay: GANG.msnPay }, wmsn: { min: GANG_W_MIN, tiers: GANG_W_TIERS.map((tr, i) => ({ i, ...tr, done: g.wpts >= tr.goal ? 1 : 0, claimed: (g.wmsn?.claimed?.[i] || []).includes(lk(a)) ? 1 : 0 })) }, mine: my.p || 0 };
}
function gangList(a) {
  const list = [...gangs.values()].map(g => { gangRoll(g); return { id: g.id, name: g.name, icon: g.icon, color: g.color, n: Object.keys(g.mem).length, cap: GANG.lv[g.lvl - 1].cap, wpts: g.wpts, pts: g.pts, lvl: g.lvl, ln: GANG.lv[g.lvl - 1].n, boss: accounts.get(g.boss)?.name || '', asked: g.req.some(r => r.l === lk(a)) ? 1 : 0 }; })
    .sort((x, y) => y.wpts - x.wpts || y.pts - x.pts).slice(0, 40).map((g, i) => ({ ...g, rank: i + 1 }));
  const g = gangOf(a), fc = {};   // faces of my gang (and of who is knocking): only here, never in the state sent every few seconds
  if (g) for (const l of [...Object.keys(g.mem), ...(g.mem[lk(a)]?.r === 'mem' ? [] : g.req.map(r => r.l))]) { const o = accounts.get(l), f = o && town.faceOf(o); if (f) fc[l] = f; }
  send(a, { t: 'gangs', list, fc, create: GANG.create, icons: GANG.icons, colors: GANG.colors });
}
function gangOp(a, m) {
  const op = m.op, me = lk(a);
  if (op === 'list') return gangList(a);
  if (op === 'wclaim') {
    const g = gangOf(a); if (!g) return;
    gangRoll(g);
    const ti = Math.floor(+m.i), tr = GANG_W_TIERS[ti]; if (!tr) return;
    if (g.wpts < tr.goal) return toast(a, `แต้มสัปดาห์ยังไม่ถึง ${tr.goal.toLocaleString()} แต้ม`, '🏴', false);
    const myp = g.mem[me]?.p || 0;
    if (myp < GANG_W_MIN) return toast(a, `ต้องมีส่วนร่วมอย่างน้อย ${GANG_W_MIN} แต้มในสัปดาห์นี้ก่อน (ตอนนี้ ${myp})`, '🏴', false);
    const w = weekKey();
    if (!a.gwc || a.gwc.w !== w) a.gwc = { w, t: [] };
    const cl = g.wmsn.claimed[ti] || (g.wmsn.claimed[ti] = []);
    if (cl.includes(me) || a.gwc.t.includes(ti)) return toast(a, 'คุณรับรางวัลขั้นนี้ไปแล้วในสัปดาห์นี้', '✅', false);
    cl.push(me); a.gwc.t.push(ti); credit(a, tr.money); a.gems = (a.gems || 0) + tr.gems; town.joy(a, 8);
    a.sd = true; gdirty(); markMe(a);
    return toast(a, `🏆 รับรางวัลภารกิจแก๊งประจำสัปดาห์ (${tr.name}): ${money(tr.money)} + 💎${tr.gems}!`, '🎉');
  }
  if (op === 'create') {
    if (a.gang && gangOf(a)) return toast(a, 'คุณอยู่ในแก๊งอยู่แล้ว ต้องออกก่อน', '🏴', false);
    const name = cleanText(m.name, 14).replace(/\s+/g, ' ');
    if (name.length < 2) return toast(a, 'ตั้งชื่อแก๊งอย่างน้อย 2 ตัวอักษร', '🏴', false);
    if (SF.badName(name) || impersonates(name) || [...gangs.values()].some(g => nameKey(g.name) === nameKey(name))) return toast(a, 'ชื่อนี้ใช้ไม่ได้หรือมีคนใช้แล้ว', '🏴', false);
    if (a.money < GANG.create) return toast(a, `ตั้งแก๊งใช้เงิน ${GANG.create.toLocaleString()} LC`, '💸', false);
    const icon = GANG.icons.includes(m.icon) ? m.icon : GANG.icons[0], color = GANG.colors.includes(m.color) ? m.color : GANG.colors[0];
    a.money -= GANG.create; const id = 'g' + town.gangSeq++;
    gangs.set(id, { id, name, icon, color, boss: me, mem: { [me]: { r: 'boss', p: 0 } }, req: [], pts: 0, wpts: 0, bank: 0, lvl: 1, week: weekKey(), t: now(), msn: null });
    a.gang = id; a.sd = true; gdirty(); markMe(a);
    return toast(a, `ตั้งแก๊ง ${icon} ${name} แล้ว! ชวนเพื่อนมาเข้าร่วมได้เลย`, '🏴');
  }
  if (op === 'req') {
    if (gangOf(a)) return toast(a, 'คุณอยู่ในแก๊งอยู่แล้ว', '🏴', false);
    const g = gangs.get(m.id); if (!g) return toast(a, 'ไม่พบแก๊งนี้', '🏴', false);
    if (Object.keys(g.mem).length >= GANG.lv[g.lvl - 1].cap) return toast(a, 'แก๊งนี้เต็มแล้ว', '🏴', false);
    if (g.req.some(r => r.l === me)) return toast(a, 'ขอเข้าไปแล้ว รอหัวหน้าตอบรับ', '⏳', false);
    if (g.req.length >= 20) return toast(a, 'มีคนขอเข้าเยอะอยู่ ลองใหม่ภายหลัง', '🏴', false);
    g.req.push({ l: me, n: a.name, t: now() }); gdirty();
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws && g.mem[l].r !== 'mem') { toast(o, `${a.name} ขอเข้าแก๊ง`, '🏴'); markMe(o); } }
    gangList(a); return toast(a, `ส่งคำขอเข้า ${g.name} แล้ว`, '📨');
  }
  const g = gangOf(a); if (!g) return toast(a, 'คุณยังไม่มีแก๊ง', '🏴', false);
  const role = g.mem[me].r, staff = role !== 'mem', tl = String(m.l || '').toLowerCase(), tm = g.mem[tl], to = accounts.get(tl);
  if (op === 'hq' || op === 'hqdrop') return hqOp(a, g, m);
  if (/^gd|^hqin$/.test(op)) return gdOp(a, g, role, m);
  if (op === 'rename') {                   // the boss renames the gang for 💎300
    if (role !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊งเปลี่ยนชื่อได้', '🏴', false);
    const name = String(m.name || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
    if (name.length < 2) return toast(a, 'ตั้งชื่อแก๊งอย่างน้อย 2 ตัวอักษร', '🏴', false);
    if (name === g.name) return toast(a, 'ชื่อนี้คือชื่อเดิมของแก๊ง', '🏴', false);
    if (SF.badName(name) || impersonates(name) || [...gangs.values()].some(o => o !== g && nameKey(o.name) === nameKey(name))) return toast(a, 'ชื่อนี้ใช้ไม่ได้หรือมีคนใช้แล้ว', '🏴', false);
    const cost = GANG.rename; if (!godInf(a) && (a.gems || 0) < cost) return toast(a, `เพชรไม่พอ เปลี่ยนชื่อแก๊งใช้ 💎${cost} (มี 💎${a.gems || 0})`, '💎', false);
    if (!godInf(a)) a.gems -= cost;
    const old = g.name; g.name = name; gdirty(); markMe(a);
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { toast(o, `แก๊ง ${old} เปลี่ยนชื่อเป็น ${g.icon} ${name}`, '🏴'); markMe(o); } }
    feed(`🏴 แก๊ง ${old} เปลี่ยนชื่อเป็น ${g.icon} ${name}`);
    return gangList(a);
  }
  if (op === 'accept' || op === 'deny') {
    if (!staff) return toast(a, 'เฉพาะหัวหน้า/รองหัวหน้า', '🏴', false);
    const i = g.req.findIndex(r => r.l === tl); if (i < 0) return;
    g.req.splice(i, 1);
    if (op === 'accept') {
      if (!to || to.gang && gangOf(to)) { gdirty(); markMe(a); return toast(a, 'คนนี้เข้าแก๊งอื่นไปแล้ว', '🏴', false); }
      if (Object.keys(g.mem).length >= GANG.lv[g.lvl - 1].cap) { g.req.unshift({ l: tl, n: to.name, t: now() }); return toast(a, 'แก๊งเต็มแล้ว อัปเกรดบ้านแก๊งเพื่อรับเพิ่ม', '🏴', false); }
      g.mem[tl] = { r: 'mem', p: 0 }; to.gang = g.id; to.sd = true;
      if (to.ws) { toast(to, `ยินดีด้วย! คุณเข้าแก๊ง ${g.icon} ${g.name} แล้ว`, '🏴'); markMe(to); }
      toast(a, `รับ ${to.name} เข้าแก๊งแล้ว`, '✅');
    }
    gdirty(); return markMe(a);
  }
  if (op === 'leave') {
    if (role === 'boss' && Object.keys(g.mem).length > 1) return toast(a, 'หัวหน้าต้องส่งต่อตำแหน่งให้คนอื่นก่อนออก', '🏴', false);
    if (role === 'boss') { const bk = gangGone(g, a)[me] || 0; toast(a, `ยุบแก๊งแล้ว คืนเงินคลัง 50% (${bk.toLocaleString()} LC)`, '🏴'); }
    else { delete g.mem[me]; toast(a, `ออกจากแก๊ง ${g.name} แล้ว`, '🏴'); }
    a.gang = ''; a.sd = true; gdirty(); if (ghqStray(a)) teleport(a, D.SPAWN.x, D.SPAWN.y); return markMe(a);
  }
  if (op === 'donate') {
    if (!town.cd(a, 'gdon', 2000)) return;
    const amt = Number.isFinite(+m.amt) ? Math.floor(+m.amt) : 0;
    if (amt < 100 || amt > 1e9) return toast(a, 'บริจาคขั้นต่ำ 100 LC', '🏴', false);
    if (a.money < amt) return toast(a, 'เงินสดไม่พอ', '💸', false);
    a.money -= amt; g.bank += amt; gangAdd(g, me, Math.floor(amt / 50), true); g.mem[me].dn = (g.mem[me].dn || 0) + amt; a.sd = true; gdirty(); markMe(a);
    return toast(a, `บริจาค ${amt.toLocaleString()} LC เข้าคลังแก๊ง · แก๊ง +${Math.floor(amt / 50).toLocaleString()} แต้ม (ไม่นับเป็นแต้มส่วนตัว)`, '💰');
  }
  if (op === 'rest') {
    const L = GANG.lv[g.lvl - 1];
    if (!town.cd(a, 'gangrest', GANG.restMs)) return;
    const lx = inMyHq(a) ? GDC.lux(g) : 0, e = L.rest + lx;   // ✨ resting inside a well-decorated HQ gives more
    town.enLog(a, Math.min(eCap(a), a.energy + e) - a.energy, 'พักที่บ้านแก๊ง'); a.energy = Math.min(eCap(a), a.energy + e); markMe(a);
    return toast(a, `พักที่${L.n}แก๊ง พลังงาน +${e}${lx ? ` (ความหรูฐาน +${lx})` : ''}`, '🛋️');
  }
  if (op === 'upgrade') {
    if (role !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊ง', '🏴', false);
    const N = GANG.lv[g.lvl]; if (!N) return toast(a, 'บ้านแก๊งอัปเกรดสูงสุดแล้ว', '🏴', false);
    if (g.bank < N.cost) return toast(a, `เงินคลังไม่พอ ต้องใช้ ${N.cost.toLocaleString()} LC`, '💸', false);
    if (g.pts < N.pts) return toast(a, `แต้มแก๊งไม่พอ ต้องมี ${N.pts.toLocaleString()} แต้ม`, '🏴', false);
    g.bank -= N.cost; g.lvl++; gdirty(); hqSend();   // the HQ sign shows the new level
    { const ch = ghqFit(g); if (ch.length) broadcast({ t: 'tiles', set: ch }); }
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { toast(o, `บ้านแก๊งอัปเป็น ${N.n}! 🎉`, '🏠'); markMe(o); } }
    return;
  }
  if (op === 'disband' || op === 'disundo') {   // 💥 asks for a disband in 24 h / takes it back (boss only)
    if (role !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊ง', '🏴', false);
    if (op === 'disband' && g.dis) return toast(a, 'กดยุบไว้แล้ว รอครบ 24 ชม. (กดยกเลิกได้)', '🏴', false);
    if (op === 'disundo' && !g.dis) return;
    if (op === 'disband') g.dis = now() + GDB.WAIT; else delete g.dis; gdirty();
    const msg = op === 'disband' ? `⏳ หัวหน้ากดยุบแก๊ง ${g.name} · จะยุบจริงใน 24 ชม. ถ้าไม่เห็นด้วยคุยกับหัวหน้าได้ (หัวหน้ากดยกเลิกได้)` : `↩️ หัวหน้ายกเลิกการยุบแก๊ง ${g.name} แล้ว`;
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (!o) continue; if (o.ws) { toast(o, msg, '🏴'); markMe(o); } else town.sysMail(o, '🏴 ' + msg); }
    return;
  }
  if (!tm || !to) return;
  if (op === 'kick') {
    if (!staff || tm.r === 'boss' || (tm.r === 'vice' && role !== 'boss')) return toast(a, 'ไม่มีสิทธิ์ไล่คนนี้ออก', '🏴', false);
    delete g.mem[tl]; to.gang = ''; to.sd = true; gdirty(); if (to.ws && ghqStray(to)) teleport(to, D.SPAWN.x, D.SPAWN.y);
    if (to.ws) { toast(to, `คุณถูกให้ออกจากแก๊ง ${g.name}`, '🏴', false); markMe(to); } else town.sysMail(to, `🏴 คุณถูกให้ออกจากแก๊ง ${g.name} · ขอเข้าแก๊งอื่นหรือตั้งแก๊งใหม่ได้ที่เมนูแก๊ง`);
    return markMe(a);
  }
  if (op === 'vice') {
    if (role !== 'boss' || tm.r === 'boss') return;
    tm.r = tm.r === 'vice' ? 'mem' : 'vice'; gdirty(); if (to.ws) markMe(to); return markMe(a);
  }
  if (op === 'boss') {
    if (role !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊ง', '🏴', false);
    if (tl === me) return;   // handing the gang to yourself would leave it with no boss
    tm.r = 'boss'; g.mem[me].r = 'vice'; g.boss = tl; gdirty();
    if (to.ws) { toast(to, `คุณเป็นหัวหน้าแก๊ง ${g.name} แล้ว`, '👑'); markMe(to); } return markMe(a);
  }
}
// 🗺️ gang districts (rules in server/district.js): influence from members' pay + time in a district, holders judged at 22:00
const DSC = DSR.DS;
function distOf(a) {
  const r = D.roomAt(a.x, a.y), gs = r ? (r.rk === 'ghq' ? r.gs : null) : D.GHQ_YARDS.find(y => y.id === areaId(a))?.gs;
  if (gs != null) { const h = [...gangs.values()].find(g => g.hq?.sl === gs)?.hq; return h ? h.did : null; }   // 🏴 inside the HQ / its garden: the district the HQ belongs to
  return r ? (r.outside ? DSR.at(r.area, r.outside.x, r.outside.y) : null) : DSR.at(areaId(a), a.x, a.y); }
const gInfo = id => { const g = gangs.get(id); return g ? { icon: g.icon, name: g.name, color: g.color } : null; };
const distName = id => 'ย่าน' + (DSC.list.find(d => d.id === id)?.n || '');
function distPts(a, n) {
  if (now() < DSC.start || !a.gang || a.guest || isAdmin(a)) return;
  const g = gangOf(a), did = g && distOf(a); if (!did) return;
  const day = town.dayKey(); a.dpp = a.dpp || {}; if (a.dpp.d !== day) a.dpp.s = [];
  const k = DSR.take(a.dpp, day, n); if (!k) return;
  DSR.add(town.dst, did, g.id, k); a.sd = true; gdirty();
  if (!a.dpp.s.includes(did)) { a.dpp.s.push(did); if (a.ws) toast(a, `🗺️ ได้แต้มอิทธิพล${distName(did)}ให้แก๊ง`, '🗺️'); }
}
const distView = () => ({ t: 'dist', list: DSC.list.map(d => ({ id: d.id, n: d.n, at: d.at, g: gInfo(town.dst.hold[d.id]) })) });
function distGang(a, g) {   // the 🗺️ tab in the gang panel: each district's holder, top 3, my gang's influence
  return { start: DSC.start, min: DSC.min, cap: DSC.cap, left: Math.max(0, DSC.cap - (a.dpp?.d === town.dayKey() ? a.dpp.n : 0)), list: DSC.list.map(d => { const p = town.dst.pts[d.id] || {};
    return { n: d.n, g: gInfo(town.dst.hold[d.id]), mine: p[g.id] || 0, top: Object.entries(p).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([id, n]) => ({ ...gInfo(id), p: n })).filter(x => x.name) }; }) };
}
function distTick() {
  const t = now(); if (t < DSC.start) return;
  for (const o of online.values()) if (!o.afk) distPts(o, 1);   // 1 a minute just for being there
  if (t < DSC.start + 864e5 - 3600e3) return;
  const k = DSR.nightKey(t), day = town.dayKey();
  if (town.bkHour() === DSC.hour - 1 && town.dst.warned !== day) {   // an hour before: everyone hears about it
    town.dst.warned = day; gdirty();
    feed('🗺️ อีก 1 ชม. (22:00) ตัดสินเจ้าถิ่นแต่ละย่าน! สมาชิกแก๊งไปทำงานหรือเดินในย่านเพื่อเก็บแต้มอิทธิพล');
    for (const o of online.values()) toast(o, '🗺️ 22:00 คืนนี้ตัดสินเจ้าถิ่นย่าน! แก๊งไหนมีแต้มอิทธิพลมากสุดได้ยึดย่าน', '🗺️');
    for (const o of accounts.values()) if (o.gang && o.push?.length && !o.ws) PUSH.send(o, '🗺️ คืนนี้ 22:00 ตัดสินเจ้าถิ่นย่าน!', 'เข้าเกมมาช่วยแก๊งเก็บแต้มอิทธิพลก่อนตัดสิน', { tag: 'dist' });
  }
  if (t < DSC.start + 864e5 || town.dst.last === k) return;
  town.dst.last = k; const ch = DSR.judge(town.dst, id => gangs.has(id)); gdirty(); hqNight();
  for (const c of ch) {
    const to = gInfo(c.to), from = gInfo(c.from), msg = to ? `🗺️ แก๊ง ${to.icon} ${to.name} ยึด${distName(c.did)}ได้แล้ว!` : `🗺️ ${distName(c.did)}ไม่มีเจ้าถิ่นแล้ว`;
    feed(msg); town.paperAdd(msg, to ? [gangs.get(c.to).boss] : []);
    for (const [id, txt] of [[c.to, `🎉 แก๊งเราได้เป็นเจ้าถิ่น${distName(c.did)}! ทำงานในย่านนี้ได้เงิน +5%`], [c.from, `😢 แก๊งเราเสีย${distName(c.did)}${to ? ' ให้แก๊ง ' + to.name : ''}`]]) {
      const g = id && gangs.get(id); if (g) for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) toast(o, txt, '🗺️', true); }
    }
  }
  if (!ch.length) feed('🗺️ ตัดสินเจ้าถิ่นแล้ว ทุกย่านยังเป็นของเจ้าเดิม');
  const v = distView(); for (const o of online.values()) send(o, v);
}
setInterval(() => { try { distTick(); } catch (e) { console.error('distTick', e); } }, 60e3).unref?.();
// 🏠 gang HQs on the map (rules in server/ghq.js): placed in a held district, solid 6x3 base, upkeep each night
const HQC = GHQ.HQ, GST = require('./gstyle');
const HQLOTS = require('./townplan').GHQ_LOTS;
const hqArea = h => D.areaAt(h.tx + HQC.w / 2, h.ty + HQC.h / 2)?.id;
const hqMine = g => (x, y) => { const did = DSR.at(D.areaAt(x, y)?.id, x, y); return !!did && town.dst.hold[did] === g.id; };
const hqView = () => ({ t: 'hqs', list: [...gangs.values()].filter(g => g.hq).map(g => ({ id: g.id, s: g.hq.s, tx: g.hq.tx, ty: g.hq.ty, area: hqArea(g.hq), name: g.name, icon: g.icon, color: g.color, lv: g.lvl, ln: GANG.lv[g.lvl - 1]?.n, sl: g.hq.sl, st: g.gst || null, gd: Object.entries(g.gp || {}).map(([k, p]) => [k, ...p, GDC.DEC[GDC.base(k)]?.kind || '', GDC.USE[GDC.base(k)] || '']) })) });
const hqSlot = () => { const used = new Set([...gangs.values()].map(g => g.hq?.sl)); for (let k = 0; k < D.GHQ_ROOMS.length; k++) if (!used.has(k)) return k; return -1; };
// 🏴 inside the HQ: go in from the map, buy decor with the gang bank (boss/vice), put it down where you stand, put away, sell back
const ghqStray = a => { const ar = D.areaAt(a.x, a.y); return ar?.gs != null && gangOf(a)?.hq?.sl !== ar.gs; };   // standing in an HQ room/garden that isn't my gang's
const inMyHq = a => D.areaAt(a.x, a.y)?.gs != null && !ghqStray(a);
const hqSend = () => { const v = hqView(); for (const o of online.values()) send(o, v); };
function gdOp(a, g, role, m) {
  const op = m.op;
  if (op === 'gdcat') return send(a, { t: 'gdcat', list: GDC.LIST, max: GDC.MAX });
  if (op === 'hqin') {
    if (a.down) return;
    if (town.wwIn(a) || town.znIn(a)) return toast(a, '🌙 คืนนี้คุณร่วมกิจกรรมอยู่ ประตูทุกบานปิดตาย เข้าฐานไม่ได้', '🚪', false);
    if (g.hq?.sl == null || !D.GHQ_ROOMS[g.hq.sl]) return toast(a, 'แก๊งยังไม่มีฐาน', '🏴', false);
    if (Math.hypot(a.x - (g.hq.tx + HQC.w / 2), a.y - (g.hq.ty + HQC.h)) > 3.5) return toast(a, 'เดินไปที่ประตูฐานก่อน', '🚪', false);
    if (!town.cd(a, 'door', 1200, true)) return;
    const r = D.GHQ_ROOMS[g.hq.sl]; if (g.note) toast(a, `📌 ประกาศแก๊ง: ${g.note}`, '📌'); return teleport(a, r.spawn.x, r.spawn.y);
  }
  if (op === 'gduse') {   // 🪑 any member: sit / drink / eat / have fun with a placed piece (rules in gdecor.js)
    if (a.down || !town.cd(a, 'gduse', 800, true)) return;
    const ar = D.areaAt(a.x, a.y), u = GDC.useOf(g, String(m.k || ''), ar?.gs != null ? { gs: ar.gs, out: !!ar.gyard, x: a.x - ar.x, y: a.y - ar.y } : null);
    if (u.err != null) return u.err ? toast(a, u.err, '🏴', false) : undefined;
    if (u.u === 'sit' || u.u === 'sleep') {
      const id = 'gd' + g.id + ':' + m.k;
      for (const o of online.values()) if (o !== a && o.seat === id) return toast(a, u.u === 'sleep' ? 'เตียงนี้มีคนนอนแล้ว' : 'ที่นั่งนี้มีคนนั่งแล้ว', '🪑', false);
      if (u.u === 'sleep') {   // 🛏️ gang bed: lie down (energy x2 while lying) + a nap like at home, sharing its 2-min wait
        standUp(a); a.pose = 'bed'; a.seat = id; place(a, ar.x + u.x, ar.y + u.y); town.sendRoster();
        if (!town.sleepCd(a, true)) return toast(a, `นอนพักบน${u.n} (เดินเพื่อลุก) · ทุกเตียงใช้เวลาพักร่วมกัน นอนได้อีกใน ${Math.ceil(((a.cd.homesleep || 0) - now()) / 1000)} วินาที`, '😴');
        const e = Math.min(eCap(a), a.energy + GDC.UC.sleep.energy) - a.energy; town.enLog(a, e, 'นอนที่ฐานแก๊ง'); a.energy += e;
        a.health = Math.min(hCap(a), a.health + 3); sleepWell(a); town.joy(a, 3); markMe(a);
        return toast(a, `นอนหลับบน${u.n} พลังงาน +${Math.round(e)}${gdPop(a, g, u.u)} (เดินเพื่อลุก)`, '😴');
      }
      standUp(a); a.pose = 'seat'; a.seat = id; place(a, ar.x + u.x, ar.y + u.y + .15); town.sendRoster(); if (town.cd(a, 'sitjoy', 10 * 60e3, true)) town.joy(a, 3);
      return toast(a, `นั่ง${u.n}${gdPop(a, g, u.u)} (เดินเพื่อลุก)`, '🛋️');
    }
    if (u.u === 'game') {   // 🕹️ free mini-game: the end comes back through 'fair' op 'end' (hqGameEnd)
      const gk = GDC.GAME[GDC.base(m.k)], G0 = D.ARCADE.games[gk] || D.FAIR.games[gk]; if (!G0 || !town.cd(a, 'fairg', 1500)) return;
      a.fairG = { k: gk, t: now(), id: crypto.randomBytes(6).toString('hex'), hq: g.id }; gangRoll(g);
      const b = g.hqb?.w === g.week && g.hqb[gk], ps = gdPop(a, g, u.u); toast(a, `🕹️ ${G0.name}${ps}`, '🕹️');
      return send(a, { t: 'fairgo', k: gk, id: a.fairG.id, name: G0.name + (b ? ` · สถิติแก๊ง ${b[1]} (${b[0]})` : ''), icon: G0.icon || '🎯' });
    }
    if (!GDC.UC[u.u] && u.u !== 'fun') return;   // plan / board / mail: the client opens those itself
    if (u.u === 'fun') { if (!town.cd(a, 'gdfun', 10 * 60e3)) return; town.joy(a, 4); return toast(a, `${u.n} กับเพื่อนแก๊ง · ความสุขเพิ่ม${gdPop(a, g, u.u)}`, '🎉'); }
    const C = GDC.UC[u.u]; if (!town.cd(a, 'gdeat', 3 * 60e3)) return;
    if (!town.pay(a, C.p)) { a.cd.gdeat = 0; return; }
    g.bank += C.p; gdirty();
    if (C.energy) { const e = Math.min(eCap(a), a.energy + C.energy) - a.energy; town.enLog(a, e, 'ฐานแก๊ง'); a.energy += e; }
    if (C.hunger) town.eatFeed(a, C.hunger, 'ฐานแก๊ง');
    return toast(a, `${u.n} · จ่าย ${money(C.p)} เข้าคลังแก๊ง${gdPop(a, g, u.u)}`, u.u === 'food' ? '🍖' : '🥤');
  }
  if (op === 'gdparty') {   // 🎉 BBQ party (rules in gdecor.js)
    const err = GDC.partyWhy(g, role, town.dayKey()); if (err) return toast(a, err, '🎉', false);
    g.bank -= GDC.PARTY.cost; g.party = { day: town.dayKey(), until: now() + GDC.PARTY.ms, who: [] }; gdirty();
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { toast(o, `🎉 ${a.name} จัดปาร์ตี้หมูกระทะที่ฐานแก๊ง! เข้าฐานภายใน 30 นาที รับเงินงานเพิ่ม (ยิ่งคนมาเยอะยิ่งได้มาก)`, '🎉', true); markMe(o); } }
    return;
  }
  if (op === 'gdnote') {   // 📌 the boss/vice pins a note on the gang board
    if (role === 'mem') return toast(a, 'เฉพาะหัวหน้า/รองหัวหน้าแก๊ง', '📌', false);
    if (muted(a) || !town.cd(a, 'gdnote', 5000)) return;
    g.note = clean(m.text, 120); gdirty();
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { if (g.note && o !== a) toast(o, `📌 ประกาศแก๊ง: ${g.note}`, '📌'); markMe(o); } }
    return toast(a, g.note ? 'ติดประกาศแล้ว' : 'ลบประกาศแล้ว', '📌');
  }
  if (op === 'gdmail') {   // 📮 the gang mailbox: one letter to every member (in the HQ, once per 30 min)
    const text = clean(m.text, 300); if (!text || muted(a) || !inMyHq(a)) return;
    if (!town.cd(a, 'gdmail', 30 * 60e3)) return;
    let n = 0;
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (!o || o === a || blocks(o, a)) continue;
      town.mailTrim(o.mail = [{ id: now() + '' + (town.mailSeq = (town.mailSeq + 1) % 1000), from: a.name, text: '[🏴 ' + g.name + '] ' + text, t: now(), read: 0 }, ...(o.mail || [])]);
      markMe(o); n++; if (o.ws) { send(o, { t: 'mail', list: o.mail }); toast(o, `📬 จดหมายแก๊งจาก ${a.name}`, '📬'); } }
    if (!n) { a.cd.gdmail = 0; return toast(a, 'แก๊งยังไม่มีสมาชิกคนอื่นให้ส่ง', '📮', false); }
    town.dirty = true; stat(a, 'mails'); return toast(a, `ส่งจดหมายถึงสมาชิก ${n} คนแล้ว`, '📮');
  }
  if (!town.cd(a, 'gdop', 300, true)) return;   // a drag or a 🔄 sends the whole HQ list to everyone: not faster than this
  if (op === 'gdstyle') {   // 🎨 HQ floor / wallpaper (rules in gstyle.js)
    const r = GST.style(g, m, role, { floors: D.HOME_FLOORS, walls: D.HOME_WALLS }); if (r.err) return toast(a, r.err, '🎨', false);
    gdirty(); for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) markMe(o); } hqSend();
    return toast(a, r.paid ? `ซื้อลาย${r.name} ${money(r.paid)} จากคลังแก๊ง` : `เปลี่ยนเป็นลาย${r.name}แล้ว`, '🎨');
  }
  const ar = D.areaAt(a.x, a.y), r = GDC.apply(g, role, m, ar?.gs != null ? { gs: ar.gs, out: !!ar.gyard, x: a.x - ar.x, y: a.y - ar.y } : null);
  if (r.err != null) return r.err ? toast(a, r.err, '🏴', false) : undefined;
  if (r.ok) toast(a, r.ok, op === 'gdsell' ? '♻️' : '🛋️');
  gdirty(); for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) markMe(o); }   // every member's storage bar stays right
  if (op !== 'gdbuy') hqSend();
}
function gdPop(a, g, u) {   // 🎢 using an HQ piece: energy + health pop (once a minute, harder in a richer HQ) + a 30-min buff by kind
  let s = '';
  if (town.cd(a, 'gdpop', GDC.POP.cd, true)) {
    const p = GDC.pop(GDC.lux(g)), e = Math.min(eCap(a), a.energy + p.e) - a.energy, h = Math.min(hCap(a), a.health + p.h) - a.health;
    if (e > 0) { town.enLog(a, e, 'ของใช้ฐานแก๊ง'); a.energy += e; } if (h > 0) a.health += h;
    if (e > 0 || h > 0) s += ` · ⚡+${Math.round(e)} ❤️+${Math.round(h)}`;
  }
  const k = BF.gang(a, u, now()); if (k) s += ` · บัพ ${BF.BUFFS[k].icon}${BF.BUFFS[k].name} 30 นาที`;
  markMe(a); return s;
}
function ghqFit(g) {   // 🏠 room + garden grow with the gang level (rows from gdecor.js); returns the changed tiles
  const sl = g.hq?.sl, set = []; if (sl == null) return set;
  for (const [A, out] of [[D.GHQ_ROOMS[sl], false], [D.GHQ_YARDS[sl], true]]) if (A) GDC.tiles(g.lvl, out).forEach((row, j) => [...row].forEach((c, i) => { if (D.setTile(A.x + i, A.y + j, c)) set.push([A.x + i, A.y + j, c]); }));
  return set;
}
function hqTiles(h, put) {   // turn the base solid (put) or give back what was there; returns the changed tiles
  const [x0, y0, x1, y1] = GHQ.rect(h.tx, h.ty), ch = []; let i = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++, i++) { const c = put ? 'o' : h.orig[i]; if (D.setTile(x, y, c)) ch.push([x, y, c]); }
  return ch;
}
function hqRefit() {   // 🗺️ at boot, before any base is put down (rules in ghq.js)
  const L = [...gangs.values()].filter(g => g.hq);
  for (const g of L) {
    const h = g.hq, ar = hqArea(h); h.did ??= DSR.oldAt(ar, h.tx + HQC.w / 2, h.ty + HQC.h / 2);   // (its district is written on it since 23 Dec)
    const to = GHQ.refit(D.TILES, h, D.STATIONS.filter(t => t.area === ar), L.filter(o => o !== g).map(o => GHQ.rect(o.hq.tx, o.hq.ty)), (x, y) => D.areaAt(x, y)?.id === ar && DSR.at(ar, x, y) === h.did);
    if (to) { [h.tx, h.ty] = to; town.hqMoved.push(g); }
    const [x0, y0, x1, y1] = GHQ.rect(h.tx, h.ty); h.orig = ''; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) h.orig += D.TILES[y][x];
  }
}
function hqDrop(g, why) {
  if (!g?.hq) return; const set = hqTiles(g.hq, false), sl = g.hq.sl, fx = g.hq.tx + HQC.w / 2, fy = g.hq.ty + HQC.h + 1; g.hq = null; gdirty();
  for (const o of online.values()) if (D.areaAt(o.x, o.y)?.gs === sl) teleport(o, fx, fy);   // nobody stays inside: the slot goes to the next gang
  if (set.length) broadcast({ t: 'tiles', set }); hqSend();
  if (why) for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { toast(o, `🏚️ ฐานแก๊งถูกรื้อ: ${why}`, '🏠', true); markMe(o); } else if (o && g.mem[l].r !== 'mem') town.sysMail(o, `🏚️ ฐานแก๊ง ${g.name} ถูกรื้อ: ${why} · ของแต่งในฐานยังอยู่ครบในคลังแก๊ง ยึดย่านได้เมื่อไหร่ตั้งฐานใหม่ได้`); }
}
function hqNight() {   // after the nightly judging: lost district or no upkeep = taken down
  for (const g of gangs.values()) {
    if (!g.hq) continue;
    const did = GHQ.home(town.dst.hold, g.id, g.hq.did); if (!did) { hqDrop(g, 'แก๊งไม่มีย่านเหลือแล้ว'); continue; } g.hq.did = did;
    if (g.bank < HQC.upkeep) { hqDrop(g, `เงินคลังไม่พอจ่ายค่าส่วนกลาง ${money(HQC.upkeep)}`); continue; }
    g.bank -= HQC.upkeep; gdirty();
  }
}
function hqOp(a, g, m) {
  if (m.op === 'hqdrop') { if (g.mem[lk(a)].r !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊ง', '🏠', false); hqDrop(g, `${a.name} รื้อฐานเอง`); return; }
  if (g.mem[lk(a)].r !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊งตั้งฐานได้', '🏠', false);
  if (g.hq) return toast(a, 'แก๊งมีฐานแล้ว รื้อฐานเดิมก่อนถึงจะย้ายได้', '🏠', false);
  const L = HQLOTS[m.lot], s = Math.floor(+m.s), tx = L ? L[0] : Math.floor(+m.tx), ty = L ? L[1] : Math.floor(+m.ty);   // m.lot = one of the town's lots, picked from the gang window; else the ground the boss stands on
  if (!HQC.styles[s] || !Number.isFinite(tx) || !Number.isFinite(ty)) return;
  if (!L && Math.hypot(a.x - (tx + HQC.w / 2), a.y - (ty + HQC.h)) > 6) return toast(a, 'ต้องยืนอยู่ตรงจุดที่จะตั้งฐาน', '🏠', false);
  const ar = D.areaAt(tx + HQC.w / 2, ty + HQC.h / 2)?.id;
  const others = [...gangs.values()].filter(o => o.hq).map(o => GHQ.rect(o.hq.tx, o.hq.ty));
  const did = GHQ.home(town.dst.hold, g.id, DSR.at(ar, tx + HQC.w / 2, ty + HQC.h / 2)); if (!did) return toast(a, 'แก๊งต้องยึดย่านได้ก่อน ถึงจะตั้งฐานได้', '🗺️', false);
  const err = GHQ.why(D.TILES, tx, ty, D.STATIONS.filter(t => t.area === ar), others, L ? () => true : hqMine(g)); if (err) return toast(a, `ตั้งฐานตรงนี้ไม่ได้: ${err}`, '🚫', false);
  const cost = g.hqf ? 0 : HQC.cost; if (g.bank < cost) return toast(a, `เงินคลังไม่พอ ตั้งฐานใช้ ${money(cost)}`, '💸', false);
  const [x0, y0, x1, y1] = GHQ.rect(tx, ty); let orig = ''; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) orig += D.TILES[y][x];
  const sl = hqSlot(); if (sl < 0) return toast(a, 'ฐานแก๊งในเมืองเต็มแล้ว', '🏠', false);
  g.bank -= cost; delete g.hqf; g.hq = { s, tx, ty, orig, t: now(), sl, did }; gdirty();
  GDC.ensureWh(g); const set = [...hqTiles(g.hq, true), ...ghqFit(g)]; if (set.length) broadcast({ t: 'tiles', set }); hqSend();
  { const e = GHQ.exitAt(tx, ty, D.blocked); if (e) for (const o of online.values()) if (o.x >= x0 - .3 && o.x < x1 + 1.3 && o.y >= y0 - .3 && o.y < y1 + 1.3) teleport(o, e.x, e.y); }   // whoever stood on that lawn steps out in front of the new house
  feed(L ? `🏠 แก๊ง ${g.icon} ${g.name} ตั้งฐาน ${HQC.styles[s]} แล้ว! อยู่${L[2]}` : `🏠 แก๊ง ${g.icon} ${g.name} ตั้งฐาน ${HQC.styles[s]} ที่${distName(did)}!`);
  for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { toast(o, `🏠 แก๊งตั้งฐาน ${HQC.styles[s]} แล้ว!`, '🎉', true); markMe(o); } }
}

return {
  DSC, GANG, distName, distOf, distPts, distView, gangOf, gangOp, gangPts, gangRoll, gangView, gangs, gdirty, ghqFit, ghqStray, hqDrop, hqRefit, hqSlot, hqTiles,
  hqView, inMyHq, lk, weekKey,
};
};
