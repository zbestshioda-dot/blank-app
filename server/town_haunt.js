'use strict';
// 🏚️ the haunted house: parties, the hunt, escape: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), EER = require('./eerie'), TR = require('./tour');
module.exports = town => {
const {
  ROOM, areaId, blocks, byPhone, earn, feed, hidden, inJail, markMe, money, now, online, pick, place, rint, send, teleport, toast, znId, znIn,
} = town;

// ------------------------------------------------------------------ 🏚️ บ้านผีสิง: 1–3 players, 3 copies of the house (rules: server/haunt.js)
// Ghosts are npcs (n.hg = kind) moved by npcTick; this glue keeps the queue, starts runs, pays and sends the state.
const HG = require('./haunt'), HGC = HG.CFG;
const hgRuns = new Array(D.HAUNT.n).fill(null);
let hgQ = [], hgQT = 0, hgSolo = new Map(), hgScanT = 0, hgCallT = 0;
const hgRun = a => a && a.hgI != null ? hgRuns[a.hgI] : null;
const hgFrozen = a => !!hgRun(a)?.down[a.id];
const hgPos = (a, inst) => { const r = D.areaAt(a.x, a.y); return r?.rk === 'haunt' && r.hi === inst ? { id: a.id, room: r.hk, x: a.x - r.x, y: a.y - r.y } : { id: a.id, room: -1, x: 0, y: 0 }; };
const hgDayN = a => a.hgd?.d === town.dayKey() ? a.hgd.n : 0;
const hgNear = a => areaId(a) === 'temple' && Math.hypot(a.x - D.HAUNT.entry.x, a.y - D.HAUNT.entry.y) < 4;
const hgParties = new Map();   // code -> { code, lead, mem: [id...] }
const hgPartyOf = id => { for (const p of hgParties.values()) if (p.mem.includes(id)) return p; return null; };
function hgPartySync(p) { if (!p) return; for (const id of p.mem) { const o = online.get(id); if (o) send(o, hgLobby(o)); } }
function hgPartyLeave(a) {
  const p = hgPartyOf(a.id); if (!p) return;
  p.mem = p.mem.filter(x => x !== a.id);
  if (!p.mem.length) { hgParties.delete(p.code); return; }
  if (p.lead === a.id) p.lead = p.mem[0];
  hgPartySync(p);
}
function hgPartyOp(a, m) {
  if (m.op === 'pcreate') {
    if (!town.cd(a, 'hgp', 3000, true)) return;
    if (a.hgI != null || a.down || inJail(a)) return toast(a, 'ตอนนี้สร้างตี้ไม่ได้', '🏚️', false);
    hgPartyLeave(a);
    let code; do code = String(rint(1000, 9999)); while (hgParties.has(code));
    const p = { code, lead: a.id, mem: [a.id] }; hgParties.set(code, p);
    toast(a, `👻 สร้างตี้บ้านผีสิงแล้ว! รหัสห้อง: ${code}`, '🏚️');
    return send(a, hgLobby(a));
  }
  if (m.op === 'pjoin') {
    if (a.hgI != null || a.down || inJail(a)) return toast(a, 'ตอนนี้เข้าตี้ไม่ได้', '🏚️', false);
    if (!town.cd(a, 'hgj', 2500, true)) return;   // no guessing 4-digit codes at speed
    const code = String(m.code || '').replace(/\D/g, '').slice(0, 4), p = hgParties.get(code), ld = p && online.get(p.lead);
    if (!p || (ld && blocks(ld, a))) return toast(a, 'ไม่พบห้องตี้รหัสนี้', '🏚️', false);
    if (p.mem.includes(a.id)) return send(a, hgLobby(a));
    if (p.mem.length >= 3) return toast(a, 'ตี้เต็มแล้ว (สูงสุด 3 คน)', '🏚️', false);
    hgPartyLeave(a); p.mem.push(a.id);
    for (const id of p.mem) { const o = online.get(id); if (o && o !== a) toast(o, `👻 ${a.name} เข้าตี้บ้านผีสิงแล้ว (${p.mem.length}/3)`, '🏚️'); }
    toast(a, `👻 เข้าตี้ห้อง ${code} แล้ว (${p.mem.length}/3)`, '🏚️');
    return hgPartySync(p);
  }
  if (m.op === 'pleave') { hgPartyLeave(a); toast(a, 'ออกจากตี้บ้านผีสิงแล้ว', '🏚️'); return send(a, hgLobby(a)); }
  if (m.op === 'pinvite') {
    if (!town.cd(a, 'hgp', 3000, true)) return;
    const p = hgPartyOf(a.id); if (!p) return toast(a, 'สร้างตี้ก่อนแล้วค่อยชวนเพื่อน', '🏚️', false);
    if (p.mem.length >= 3) return toast(a, 'ตี้เต็มแล้ว (3/3)', '🏚️', false);
    const o = byPhone.get(String(m.phone || '')) || online.get(+m.id);
    if (!o || !o.ws || o === a || hidden(o) || blocks(o, a)) return toast(a, 'เพื่อนคนนี้ไม่ได้ออนไลน์อยู่', '🏚️', false);
    send(o, { t: 'hginv', code: p.code, from: a.name, n: p.mem.length });
    return toast(a, `📨 ส่งคำชวนเข้าตี้ (${p.code}) ให้ ${o.name} แล้ว`, '👻');
  }
  if (m.op === 'pstart') {
    const p = hgPartyOf(a.id); if (!p || p.lead !== a.id) return toast(a, 'เฉพาะหัวตี้เท่านั้นที่กดเริ่มได้', '🏚️', false);
    const ids = p.mem.filter(id => { const o = online.get(id); return o && o.ws && o.hgI == null && !o.down && !inJail(o); });
    if (ids.length < 2) return toast(a, 'ต้องมีสมาชิกในตี้ที่พร้อมอย่างน้อย 2 คน (ถ้าเล่นคนเดียวกดปุ่มเล่นคนเดียวได้เลย)', '🏚️', false);
    if (!hgStart(ids, now())) return toast(a, 'บ้านผีสิงเต็มทั้ง 3 หลัง รอสักครู่แล้วกดเริ่มใหม่', '🏚️', false);
    hgParties.delete(p.code); return;
  }
}
const hgLobby = a => { const _p = hgPartyOf(a.id); return ({ t: 'hglob', q: hgQ.map(id => online.get(id)?.name || '?'), inQ: hgQ.includes(a.id) ? 1 : 0, left: hgQT && hgQ.includes(a.id) ? Math.max(0, hgQT - now()) : 0, party: _p ? { code: _p.code, lead: _p.lead === a.id ? 1 : 0, mem: _p.mem.map(id => online.get(id)?.name || '?') } : null, sl: hgSolo.has(a.id) ? Math.max(0, hgSolo.get(a.id) - now()) : 0, fee: HGC.fee, win: HGC.win, perDay: HGC.perDay, n: hgDayN(a),
  free: hgRuns.filter(r => !r).length, wins: a.hgw || 0, best: a.hgBest || 0, soloWin: HGC.soloWin, mins: HGC.ms / 60e3 }); };
const hgLobbyAll = () => { for (const id of hgQ) { const o = online.get(id); if (o) send(o, hgLobby(o)); } };
function hgOut(a, lake) { a.hgI = null; a.hgLast = ''; const o = lake ? D.LAKE_EDGE : D.HAUNT.entry; teleport(a, o.x, o.y); send(a, { t: 'hg', on: 0 }); }
function hgStart(ids, t) {
  const inst = hgRuns.findIndex(r => !r); if (inst < 0) return false;
  const solo = ids.length < 2, go = [], paid = new Set();
  for (const id of ids) {
    const a = online.get(id); if (!a || a.hgI != null || a.down || inJail(a)) continue;   // (queued from anywhere: they are brought in)
    const fee = !solo && !a.guest && hgDayN(a) < HGC.perDay;   // 🕯️ once today's 3 paid rounds are done, team entry is free too (no prize either)
    if (fee && !town.pay(a, HGC.fee)) continue;
    if (fee) paid.add(a);
    go.push(a);
  }
  if (!solo && go.length < 2) { for (const a of go) { if (paid.has(a)) a.money += HGC.fee; toast(a, 'เพื่อนเข้าไม่ได้ คืนค่าธูปเทียนให้ · เล่นคนเดียวแทน', '🏚️', false); } }
  if (!go.length) return true;
  const run = hgRuns[inst] = HG.newRun(go.map(a => a.id), t); run.solo = solo || go.length < 2;
  const R = D.HAUNT.rooms[inst];
  run.names = Object.fromEntries(go.map(a => [a.id, a.name]));
  go.forEach((a, i) => { if (!a.guest && TR.mark(a, 'haunt')) markMe(a); a.hgI = inst; a.hgLast = ''; teleport(a, R[0].x + 5.5 + i * 1.5, R[0].y + 7); toast(a, run.solo ? '🏚️ เล่นคนเดียว: หากุญแจ 3 ดอก + ของทำพิธี 4 อย่าง แล้วไปห้องตั้งศพ' : `🏚️ เข้าบ้านผีสิงแล้ว! หากุญแจ 3 ดอก + ของทำพิธี 4 อย่าง แล้วทุกคนยืนบนเทียนในห้องตั้งศพพร้อมกัน`, '👻'); });
  if (HG.MODS[run.mod]) for (const a of go) toast(a, HG.MODS[run.mod], '🌙');
  run.ghosts.forEach((k, i) => {
    const G0 = HG.GHOSTS[k], r = R[3 + i % 2], sp = HG.SPOTS[r.hk][0];   // they start in the locked rooms and come looking after warpMs
    const z = { id: znId(), hg: k, hgI: inst, name: G0.name, area: r.id, x: r.x + sp[0], y: r.y + sp[1], f: 2, path: [], wait: 4, speed: G0.speed * (run.mod === 'fast' ? 1.15 : 1), zt: 0, g: 'm', look: {}, warpT: t + HGC.warpMs };
    z.next = () => hgGoal(z); z.stay = () => .2; town.npcs.push(z);
  });
  town.npcRosterDirty = true;
  return true;
}
function hgGoal(z) {
  const run = hgRuns[z.hgI]; if (!run) return null;
  let best = null, bd = 1e9;
  for (const id of run.ids) { const o = online.get(id); if (!o || run.down[id] || run.out.includes(id) || areaId(o) !== z.area) continue; const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < bd) { bd = d; best = o; } }
  z.tgt = best; if (best) return [best.x, best.y];
  const [x, y] = pick(town.walkableIn(z.area)); return [x + .5, y + .5];
}
function hgEnd(inst, res) {
  const run = hgRuns[inst]; if (!run) return; run.ph = 'over'; hgRuns[inst] = null;
  for (let i = town.npcs.length - 1; i >= 0; i--) if (town.npcs[i].hg && town.npcs[i].hgI === inst) town.npcs.splice(i, 1);
  town.npcRosterDirty = true;
  for (const id of run.ids) {
    const a = online.get(id); if (!a || run.out.includes(id)) continue;
    const got = a.guest ? 0 : HG.reward(run, false, hgDayN(a)); if (got) { a.ledCtx = '🏚️ บ้านผีสิง'; earn(a, got, true); a.ledCtx = null; }
    hgOut(a); send(a, { t: 'hgend', won: 0, got, why: Date.now() >= run.end ? 'time' : 'all' });
    toast(a, `💀 ${Date.now() >= run.end ? 'หมดเวลา' : 'ขวัญหนีกันหมดทีม'}… ผีไล่ออกมาจากบ้าน${got ? ` (ได้ค่าปลอบใจ ${money(got)})` : ''}`, '👻', false);
  }
  if (res === 'win' && run.out.length && !run.solo) feed(`🏚️ ${run.out.map(id => run.names?.[id]).filter(Boolean).join(', ')} ทำพิธีไล่ผีสำเร็จ หนีออกจากบ้านผีสิงได้!`);
}
function hgEscape(a, run) {
  const n = hgDayN(a), got = a.guest ? 0 : HG.reward(run, true, n);
  a.hgd = { d: town.dayKey(), n: n + 1 }; a.hgw = (a.hgw || 0) + 1;
  const sec = Math.round((now() - run.t0) / 1000), rec = !run.solo && (!a.hgBest || sec < a.hgBest); if (rec) a.hgBest = sec;   // ⏱️ personal best (team runs)
  if (got) { a.ledCtx = '🏚️ บ้านผีสิง'; earn(a, got, true); a.ledCtx = null; }
  town.joy(a, 8); a.sd = true; town.dirty = true; markMe(a);
  hgOut(a, EER.hauntLake(Math.random())); send(a, { t: 'hgend', won: 1, got, perfect: run.caught ? 0 : 1, cap: n >= HGC.perDay ? 1 : 0, solo: run.solo ? 1 : 0, sec, rec: rec ? 1 : 0 });
  if (rec && sec < 240) feed(`⏱️ ${a.name} หนีออกจากบ้านผีสิงได้ใน ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} นาที!`);
}
function hgLobbyAct(a, m) {
  if (m.a === 'view') return send(a, hgLobby(a));
  if (m.a === 'unq') { hgQ = hgQ.filter(id => id !== a.id); hgSolo.delete(a.id); if (hgQ.length < 2) hgQT = 0; hgLobbyAll(); return send(a, hgLobby(a)); }   // ❌ cancel before the countdown ends
  if (town.wwIn(a) || znIn(a)) return toast(a, 'คุณกำลังเข้าร่วมกิจกรรมคืนนี้อยู่ เข้าบ้านผีสิงไม่ได้', '🏚️', false);
  if (a.hgI != null || hgSolo.has(a.id) || !town.cd(a, 'hgq', 800, true)) return;
  if (m.a === 'solo') { hgQ = hgQ.filter(id => id !== a.id); hgSolo.set(a.id, now() + HG.WAIT.solo); return send(a, hgLobby(a)); }   // ⏳ a short countdown first (can cancel)
  if (m.a === 'queue') {
    if (!a.guest && hgDayN(a) < HGC.perDay && a.money < HGC.fee) return toast(a, `ต้องมีค่าธูปเทียน ${money(HGC.fee)}`, '💸', false);
    if (!hgQ.includes(a.id)) hgQ.push(a.id);
    hgQT = HG.qDue(hgQ.length, hgQT, now());
    if (hgQ.length < HGC.max && now() > hgCallT) {   // 📣 call the town (at most every 2 min)
      hgCallT = now() + 120e3; feed(`👻 ${a.name} รอเพื่อนเข้าบ้านผีสิงที่วัด (${hgQ.length}/${HGC.max})`);
      for (const o of online.values()) if (o !== a && o.hgI == null && !hgQ.includes(o.id)) send(o, { t: 'hgcall', name: a.name, n: hgQ.length });
    }
    for (const id of hgQ) { const o = online.get(id); if (o && o !== a) toast(o, `👻 ${a.name} เข้าคิวบ้านผีสิงแล้ว (${hgQ.length}/${HGC.max})`, '🏚️'); }
    hgLobbyAll();
  }
}
function hgOp(a, m) {
  if (/^p(create|join|leave|invite|start)$/.test(m.op || '')) return hgPartyOp(a, m);
  if (m.op === 'queue' || m.op === 'unq') return hgLobbyAct(a, { a: m.op });   // 👻 join (or leave) the queue from anywhere in town
  const run = hgRun(a); if (!run || !town.cd(a, 'hgop', 300, true)) return;
  const ps = run.ids.map(id => online.get(id)).filter(Boolean).map(o => hgPos(o, a.hgI)), me = ps.find(p => p.id === a.id);
  if (m.op === 'quit') { HG.leave(run, a.id); hgOut(a); return toast(a, '🏃 หนีออกจากบ้านผีสิงแล้ว (ยอมแพ้)', '🏚️', false); }
  if (m.op === 'pick') { const it = HG.pick(run, me); if (!it) return; const [nm0, ic] = HG.ITEMS[it.k], nm = it.k[0] === 'k' ? `${nm0} (เปิด${HG.keyRoom(run, +it.k[1])})` : nm0; for (const id of run.ids) { const o = online.get(id); if (o) toast(o, `${o === a ? 'คุณ' : a.name} เจอ${nm}!`, ic); } a.hgLast = ''; return; }
  if (m.op === 'revive') { const id = HG.revive(run, me, ps, now()); if (id == null) return; const o = online.get(id); if (o) { toast(o, `🧶 ${a.name} ผูกข้อมือเรียกขวัญให้แล้ว ลุกได้!`, '🙏'); place(o, o.x, o.y, true); } return toast(a, `🧶 ผูกข้อมือเรียกขวัญให้ ${o?.name || 'เพื่อน'} แล้ว`, '🙏'); }
  if (m.op === 'qchat') {
    if (!town.cd(a, 'hgqc', 1500, true)) return;
    const QC = { ghost: '👻 ผีมา! ระวัง!', help: '🆘 ช่วยด้วย! โดนไล่/โดนแช่แข็ง!', key: '🔑 เจอกุญแจแล้ว!', item: '🕯️ เจอของทำพิธีแล้ว!', rite: '🙏 มาห้องศพทำพิธีกัน!', run: '🚪 หนีออกประตูเลย!' };
    const text = QC[String(m.k || '')]; if (!text) return;
    const rm = D.HAUNT.rooms[a.hgI]?.[me?.room]?.name || 'บ้านผีสิง';
    for (const id of run.ids) { const o = online.get(id); if (o) send(o, { t: 'hgqc', id: a.id, name: a.name, room: rm, text }); }
    return;
  }
}
function hgAct(a, s) {
  const run = hgRun(a); if (!run) { hgOut(a); return; }
  if (run.down[a.id] || !town.cd(a, 'door', 600, true)) return;
  const p = hgPos(a, a.hgI);
  if (s.type === 'hexit') {
    if (run.ph !== 'escape') return toast(a, '🚪 ประตูปิดตาย… ต้องทำพิธีในห้องตั้งศพให้สำเร็จก่อน', '👻', false);
    if (HG.exit(run, p)) hgEscape(a, run); return;
  }
  const d = HG.door(run, s.i, p.room); if (!d) return;
  if (d.need != null) return toast(a, `🔒 ประตูล็อก ต้องใช้${HG.ITEMS['k' + d.need][0]}`, '🗝️', false);
  const r = D.HAUNT.rooms[a.hgI][d.room], [dx, dy] = d.y < 3 ? [0, 1.2] : d.y > 7 ? [0, -1.2] : d.x < 3 ? [1.2, 0] : [-1.2, 0];
  if (d.room !== HG.SHRINE && run.ph !== 'escape') for (const z of town.npcs) if (z.hg && z.hgI === a.hgI && z.area === areaId(a) && Math.hypot(z.x - a.x, z.y - a.y) < HGC.followR && !z.follow)
    z.follow = { k: d.room, x: r.x + d.x + dx * .6, y: r.y + d.y + dy * .6, at: now() + HGC.followMs };   // 👣 a ghost close behind comes through the same door a moment later
  teleport(a, r.x + d.x + dx, r.y + d.y + dy);
}
function hgTick() {
  const t = now();
  hgQ = hgQ.filter(id => { const o = online.get(id); return o && o.hgI == null && !inJail(o); });
  { const d = HG.qDue(hgQ.length, hgQT, t); if (d !== hgQT) { hgQT = d; hgLobbyAll(); } }
  if (hgQT && t >= hgQT) { const ids = hgQ.splice(0, HGC.max); hgQT = 0; if (!hgStart(ids, t)) { hgQ.unshift(...ids); hgQT = t + 3e3; } hgLobbyAll(); }
  for (const [id, at] of hgSolo) if (t >= at) { hgSolo.delete(id); const o = online.get(id); if (o && o.hgI == null && !hgStart([id], t)) toast(o, 'บ้านผีสิงเต็มทุกหลัง รอสักครู่นะ', '🏚️', false); }
  if (t > hgScanT) {   // someone in a house they are not playing (came back after a restart, a teleport...): put them outside
    hgScanT = t + 2000;
    for (const o of online.values()) { const r = D.areaAt(o.x, o.y); if (r?.rk === 'haunt' && (o.hgI !== r.hi || !hgRuns[r.hi]?.ids.includes(o.id))) { o.hgI = null; hgOut(o); } }
  }
  hgRuns.forEach((run, inst) => {
    if (!run) return;
    for (const id of [...run.ids]) { const o = online.get(id); if (!o || o.hgI !== inst || hgPos(o, inst).room < 0) { HG.leave(run, id); if (o && o.hgI === inst) o.hgI = null; } }
    const ps = run.ids.map(id => online.get(id)).filter(Boolean).map(o => hgPos(o, inst)), R = D.HAUNT.rooms[inst];
    const gs = town.npcs.filter(n => n.hg && n.hgI === inst), gp = gs.map(z => { const r = ROOM[z.area]; return { z, room: r.hk, x: z.x - r.x, y: z.y - r.y, r: HG.GHOSTS[z.hg].r }; });
    for (const g of gp) {
      const z = g.z;
      if (z.follow && t >= z.follow.at) {
        const f = z.follow; z.follow = null;
        if (!ps.some(p => p.room === g.room && !run.down[p.id])) {   // (still someone to chase here: stay)
          z.area = R[f.k].id; z.x = f.x; z.y = f.y; z.path = []; z.wait = .5; z.warpT = t + HGC.warpMs;
          for (const p of ps) if (p.room === f.k) { const o = online.get(p.id); if (o) toast(o, '👣 ผีตามเข้ามาทางประตู! วิ่ง!', '👻', false); }
          continue;
        }
      }
      if (z.wait > 0) continue;
      if (z.dashEnd && t > z.dashEnd) { z.speed = z.base; z.dashEnd = 0; }
      if (!z.dashEnd && t > (z.dashCd || 0)) {   // 💨 close enough: a sudden lunge (the target hears it coming)
        const tg = z.tgt; if (tg && areaId(tg) === z.area && !run.down[tg.id] && Math.hypot(tg.x - z.x, tg.y - z.y) < HGC.dash.r) {
          z.base = z.base || z.speed; z.speed = z.base * HGC.dash.mul; z.dashEnd = t + HGC.dash.ms; z.dashCd = t + HGC.dash.cd; z.path = []; z.zt = 0; send(tg, { t: 'hgdash' }); } }
      if (t > z.zt) { z.zt = t + 600; z.path = []; }
      if (t > z.warpT && !ps.some(p => p.room === g.room && !run.down[p.id])) {
        z.warpT = t + HGC.warpMs; const k = HG.warpRoom(run, ps);
        if (k >= 0 && k !== g.room) { const r = R[k], sp = pick(HG.SPOTS[k] || [[7, 3]]); z.area = r.id; z.x = r.x + sp[0]; z.y = r.y + sp[1]; z.path = []; z.wait = 1.2;
          for (const p of ps) if (p.room === k) { const o = online.get(p.id); if (o) toast(o, '🥶 รู้สึกเย็นวาบ… มีอะไรบางอย่างเข้ามาในห้อง', '👻', false); } }
      }
    }
    for (const id of HG.touch(run, gp, ps, t)) {
      const g = gp.find(q => q.room === ps.find(p => p.id === id)?.room); if (g) { g.z.wait = HGC.stunMs / 1000; g.z.path = []; }
      { const o = online.get(id); if (o) send(o, { t: 'hgscare' }); }
      if (run.solo) {   // practising alone: no friend to revive you, so the ghost throws you back to the hall and takes 45 s
        delete run.down[id]; run.end -= HGC.soloHit; (run.safe ||= {})[id] = t + HGC.safeMs * 2; const o = online.get(id); for (const q of gp) if (q === g || q.z.area === R[0].id) { const r = R[1 + Math.floor(Math.random() * 2)], sp = pick(HG.SPOTS[r.hk]); Object.assign(q.z, { area: r.id, x: r.x + sp[0], y: r.y + sp[1], path: [], wait: 3 }); }   // the hall you land in is empty
        if (o) { teleport(o, R[0].x + 7, R[0].y + 6.5); toast(o, `😱 ${g ? HG.GHOSTS[g.z.hg].name : 'ผี'}จับตัวคุณ! ถูกเหวี่ยงกลับโถงหน้าบ้าน (เวลา -${HGC.soloHit / 1000} วิ)`, '👻', false); }
        continue;
      }
      for (const o2 of run.ids.map(i => online.get(i)).filter(Boolean)) toast(o2, o2.id === id ? `😱 ${g ? HG.GHOSTS[g.z.hg].name : 'ผี'}จับตัวคุณ! ขวัญหนี… รอเพื่อนมาผูกข้อมือ` : `😱 ${online.get(id)?.name} ขวัญหนี! ไปผูกข้อมือเรียกขวัญให้เร็ว`, '👻', false);
    }
    for (const id of run.saved?.splice(0) || []) { const o = online.get(id); if (o) toast(o, '📜 ผ้ายันต์กันผีไว้ได้! (ใช้ไปแล้ว)', '🙏'); }
    const rt = HG.riteStep(run, ps, t);
    if (rt === 'done') {
      for (const g of gp) { const sp = pick(HG.SPOTS[0]); g.z.area = R[0].id; g.z.x = R[0].x + sp[0]; g.z.y = R[0].y + sp[1]; g.z.path = []; g.z.wait = 2; g.z.base = (g.z.base || g.z.speed) * HGC.escapeMul; g.z.speed = g.z.base; g.z.dashEnd = 0; }
      for (const id of run.ids) { const o = online.get(id); if (o) toast(o, '🔔 พิธีสำเร็จ! ประตูหน้าบ้านเปิดแล้ว… แต่ผีทั้งหมดรออยู่ที่โถง วิ่งออกไปให้ได้!', '🚪'); }
    }
    const end = HG.over(run, t); if (end) return hgEnd(inst, end);
    for (const id of run.ids) {
      const o = online.get(id); if (!o) continue;
      const v = { t: 'hg', on: 1, ...HG.view(run, hgPos(o, inst).room, t) }, sig = JSON.stringify({ ...v, left: 0 });
      if (sig !== o.hgLast || t - (o.hgSent || 0) > 5000) { o.hgLast = sig; o.hgSent = t; send(o, v); }
    }
  });
}
setInterval(() => { try { if (online.size) hgTick(); } catch (e) { console.error('hgTick', e); } }, 250).unref?.();

return {
  HGC, hgAct, hgFrozen, hgLobbyAct, hgOp, hgPartyLeave,
};
};
