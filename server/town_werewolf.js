'use strict';
// 🐺 werewolf night: the wolf, minions, skills: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), GN = require('./ghostnight');
module.exports = town => {
const {
  NIGHTS_OFF, areaId, evBusy, feed, hidden, markMe, money, moveCap, now, online, pick, rideOff, rnd, send, specCount, stat, sysMail, teleport, toast, znLead,
} = town;

// ------------------------------------------------------------------ 🐺 WEREWOLF NIGHT: on the full-moon night (Bangkok) at 21:00
// one random player in town turns into the werewolf (the host) and hunts the others. Whoever gets bitten turns into a minion wolf and
// hunts too. Wolves have skills: 👃 sniff (humans show red on their minimap + an arrow), ⚡ sprint, 📯 summon two AI minions.
// Humans see nobody on their minimap. The host must keep moving: standing still for 3 s passes the curse to a human.
// Humans alive at dawn get the full prize; if the wolves bite everyone, the pot is shared (the first host gets most).
const WW = { hour: 21, warn: 30e3, dur: 4 * 60e3, afk: 3000, grace: 4000, speed: 1.4, bite: .95, prize: { money: 1500, gems: 1 }, perHead: 800, perKill: 200,   // 4 nights a day now (was 3,000 + 💎3 · 1,500 · 400 on the full moon)
  min: 2,
  sk: { sniff: { dur: 10000, cd: 22000 }, sprint: { dur: 6000, cd: 14000, mul: 2.35 }, summon: { dur: 20000, cd: 40000, n: 2, speed: 3.1 }, hide: { dur: 10000, cd: 40000, human: 1 } } };   // hide: 🎭 a human passes for a nameless townsperson
let wwAnnounced = '', wwSeq = 0;
const wwOn = () => town.ww?.ph === 'on';
const wwWolf = a => wwOn() && town.ww.wolves.has(a.id);
const wwAlive = a => wwOn() && town.ww.alive.has(a.id);
const wwIn = a => !!(town.ww && (town.ww.ph === 'warn' ? town.ww.joined?.has(a.id) : (town.ww.alive?.has(a.id) || town.ww.wolves?.has(a.id))));
const evDim = a => town.ww?.ph === 'on' ? (town.ww.wolves.has(a.id) || town.ww.alive.has(a.id) ? 1 : 0) : town.zn?.ph === 'on' ? (town.zn.alive.has(a.id) ? 1 : 0) : town.cu && town.cu.ph !== 'warn' ? (town.cu.all.has(a.id) ? 1 : 0) : 0;   // 🕵️ culprit game: players only see each other
const sameDim = (a, o) => evDim(a) === evDim(o);
const wwSk = a => town.ww.sk.get(a.id) || town.ww.sk.set(a.id, {}).get(a.id);
const wwSpeed = a => wwWolf(a) ? WW.speed * ((town.ww.sk.get(a.id)?.sprintUntil || 0) > now() ? WW.sk.sprint.mul : 1) : 1;
const wwMinions = () => town.npcs.filter(n => n.wwm);
function wwState(a) {
  if (!town.ww) return { t: 'ww', ph: 'off' };
  const h = online.get(town.ww.wolf), on = town.ww.ph === 'on', s = on && (town.ww.wolves.has(a.id) || town.ww.alive.has(a.id)) ? wwSk(a) : null, t = now();
  return { t: 'ww', ph: town.ww.ph, end: town.ww.ph === 'warn' ? town.ww.t0 : town.ww.end, alive: town.ww.alive?.size || 0, joined: town.ww.joined?.has(a.id) ? 1 : 0, wolf: town.ww.wolf || 0, wname: h?.name || '', host: town.ww.host || 0,
    wolves: on ? [...town.ww.wolves] : [], humans: on && town.ww.wolves.has(a.id) ? [...town.ww.alive] : [], ids: on && !town.ww.wolves.has(a.id) && !town.ww.alive.has(a.id) ? [...town.ww.alive] : [], aliveIds: on ? [...town.ww.alive].slice(0, 120) : [], joinedIds: town.ww.ph === 'warn' ? [...town.ww.joined].slice(0, 120) : [],
    me: !on ? '' : town.ww.wolves.has(a.id) ? 'wolf' : town.ww.alive.has(a.id) ? 'alive' : 'out', boss: town.ww.wolf === a.id ? 1 : 0,
    sk: s ? { sniff: s.sniffUntil || 0, sniffCd: s.sniffCd || 0, sprint: s.sprintUntil || 0, sprintCd: s.sprintCd || 0, summonCd: s.summonCd || 0, hide: s.hideUntil || 0, hideCd: s.hideCd || 0 } : null,
    trails: on && town.ww.wolves.has(a.id) && (s?.sniffUntil || 0) > t ? [...town.ww.alive].filter(id => !((town.ww.sk.get(id)?.hideUntil || 0) > t)).map(id => (town.ww.trails?.get(id) || []).map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)])).filter(tr => tr.length > 0) : [],
    hid: on ? [...town.ww.alive].map(id => [id, town.ww.sk.get(id)?.hideUntil || 0]).filter(([, u]) => u > t) : [], ...(on ? (([w, wm]) => ({ watch: w, watchMe: wm }))(specCount(new Set([...town.ww.alive, ...town.ww.wolves]), a)) : {}) };   // who is in disguise right now (until when)
}
function wwSendAll() { for (const o of online.values()) send(o, wwState(o)); }
function wwStart(t, test) {
  if (town.zn) return;
  town.ww = { ph: 'warn', t0: t + (test ? 10e3 : WW.warn), joined: new Set(), alive: new Set(), wolves: new Set(), kills: new Map(), sk: new Map(), trails: new Map(), test, n: 0 };
  if (!test) { town.wwDone = GN.wolf(t).key; town.dirty = true; }
  feed('🌕🐺 คืนจันทร์เต็มดวง! ใครสักคนในเมืองกำลังจะกลายเป็นหมาป่า... ออกมาข้างนอกให้หมด');
  for (const o of online.values()) toast(o, `🌕 คืนจันทร์เต็มดวง! อีก ${Math.round((town.ww.t0 - t) / 1000)} วินาที จะมีคนกลายเป็นหมาป่า ทุกคนจะถูกพาออกมาในเมือง`, '🐺', false);
  wwSendAll();
}
// everyone taking part is brought out into town: from a building to its door, from other maps to the town spawn
function wwBringOut(a) {
  if (a.fun) rideOff(a);
  const r = D.roomAt(a.x, a.y);
  if (r?.outside && D.areaAt(r.outside.x, r.outside.y)?.id === 'town') return teleport(a, r.outside.x, r.outside.y);
  if (areaId(a) !== 'town') { const p = town.standNear('town', D.SPAWN.x + rnd(-2, 2), D.SPAWN.y + rnd(-1, 2)) || [D.SPAWN.x, D.SPAWN.y]; teleport(a, p[0], p[1]); }
}
function wwPickWolf(t, not) {   // a random human becomes the cursed host
  const c = [...town.ww.alive].map(id => online.get(id)).filter(o => o && o.id !== not && areaId(o) === 'town' && !o.down);
  if (!c.length) return false;
  const w = pick(c); town.ww.alive.delete(w.id); town.ww.wolves.add(w.id); town.ww.wolf = w.id; town.ww.since = t; town.ww.lastSeen = t; town.ww.wx = w.x; town.ww.wy = w.y;
  if (!town.ww.host) town.ww.host = w.id;
  if (!town.ww.kills.has(w.id)) town.ww.kills.set(w.id, 0);
  if (w.run) { w.run = false; } w.ride = ''; w.mvb = moveCap(w); markMe(w); town.sendRoster();   // 🐺 wolves go on foot
  send(w, { t: 'wwturn', boss: 1 });
  for (const o of online.values()) if (o !== w && wwIn(o)) toast(o, `🐺 ${w.name} กลายเป็นหมาป่าแล้ว! วิ่งหนีเร็ว!`, '🐺', false);
  wwSendAll(); return true;
}
function wwRelease(t, why) {   // the host is human again (back among the survivors), another human becomes the host
  const old = online.get(town.ww.wolf), id = town.ww.wolf; town.ww.wolf = 0;
  if (old) { town.ww.wolves.delete(id); town.ww.sk.delete(id); town.ww.alive.add(id); markMe(old); toast(old, why === 'afk' ? '😮‍💨 คุณยืนนิ่งเกิน 3 วินาที คำสาปหมาป่าหลุดไปหาคนอื่นแล้ว! ตอนนี้คุณเป็นคนธรรมดา วิ่งหนีด้วย!' : '🐺 คำสาปหมาป่าหลุดไปหาคนอื่นแล้ว', '🌕', false); }
  else town.ww.wolves.delete(id);
  if (!wwPickWolf(t, id) && old && online.has(id)) { town.ww.alive.delete(id); town.ww.wolves.add(id); town.ww.wolf = id; town.ww.since = t; town.ww.lastSeen = t; markMe(old); }
  town.sendRoster(); wwSendAll();
}
// a bite: the human turns into a minion wolf (the kill counts for whoever bit, or the wolf who summoned the AI minion)
function wwEat(byId, o) {
  const by = online.get(byId);
  town.ww.alive.delete(o.id); town.ww.wolves.add(o.id); town.ww.kills.set(byId, (town.ww.kills.get(byId) || 0) + 1); if (!town.ww.kills.has(o.id)) town.ww.kills.set(o.id, 0);
  if (o.run) o.run = false; o.ride = ''; o.mvb = moveCap(o); markMe(o); town.sendRoster();
  send(o, { t: 'wwdie', by: by?.name || 'หมาป่า' }); if (by) send(by, { t: 'mfx', kind: 'catch' });
  feed(`🐺 ${by?.name || 'หมาป่า'} กัด ${o.name} กลายเป็นหมาป่าลูกน้อง! เหลือมนุษย์ ${town.ww.alive.size} คน`);
  wwSendAll();
}
// 🐺 wolf skills (they replace the bag, run and action buttons while you are a wolf)
function wwSkill(a, m) {
  const t = now(), k = String(m.k || ''), S = WW.sk[k]; if (!S || a.down) return;
  if (S.human ? !wwAlive(a) : !wwWolf(a)) return;
  const s = wwSk(a);
  const cdKey = k + 'Cd'; if ((s[cdKey] || 0) > t) return toast(a, `สกิลยังไม่พร้อม รออีก ${Math.ceil((s[cdKey] - t) / 1000)} วิ`, '⏳', false);
  s[cdKey] = t + S.cd;
  if (k === 'sniff') { s.sniffUntil = t + S.dur; toast(a, '🩸 ตามทางเลือด! เห็นรอยเลือดตามเส้นทางของมนุษย์ทุกคน 10 วินาที', '🩸'); }
  else if (k === 'hide') { s.hideUntil = t + S.dur; town.ww.trails?.delete(a.id); toast(a, '🎭 ปลอมตัวเป็นชาวบ้าน 10 วินาที! หมาป่าจะเห็นคุณเป็นคนเดินถนนไม่มีชื่อ และลบรอยเลือดทั้งหมด', '🎭'); setTimeout(() => { if (wwOn()) wwSendAll(); }, S.dur + 50); wwSendAll(); return; }
  else if (k === 'sprint') { s.sprintUntil = t + S.dur; s.sprinting = 1; a.run = false; a.mvb = moveCap(a); markMe(a); toast(a, '⚡ วิ่งไวมาก! (6 วินาที)', '⚡'); }
  else if (k === 'summon') {
    for (let i = 0; i < S.n; i++) {
      const p = town.standNear('town', a.x + rnd(-1.5, 1.5), a.y + rnd(-1.5, 1.5)) || [a.x, a.y];
      const z = { id: -(9900 + (wwSeq++ % 90)), wwm: 1, owner: a.id, name: `สมุนของ${a.name}`, area: 'town', x: p[0], y: p[1], f: 2, path: [], wait: .4, speed: S.speed * rnd(.95, 1.05), zt: 0, g: 'm', look: {}, until: t + S.dur, lead: i ? .7 : 0,
        next: () => wwMinionGoal(z), stay: () => .15 };
      town.npcs.push(z);
    }
    town.npcRosterDirty = true; toast(a, '📯 เรียกสมุน 2 ตัวมาช่วยล่า (20 วิ)', '📯');
  }
  send(a, wwState(a));
}
function wwMinionGoal(z) {
  let best = null, bd = 1e9;
  for (const id of town.ww?.alive || []) { const o = online.get(id); if (o && areaId(o) === 'town' && !((town.ww.sk.get(id)?.hideUntil || 0) > now())) { const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < bd) { bd = d; best = o; } } }
  z.tgt = best; if (best) return znLead(z, best);
  const [x, y] = pick(town.walkableIn('town')); return [x + .5, y + .5];
}
function wwClearMinions() { const ms = wwMinions(); if (!ms.length) return; for (const z of ms) town.npcs.splice(town.npcs.indexOf(z), 1); town.npcRosterDirty = true; }
function wwEnd() {
  const was = town.ww; town.ww = null; wwClearMinions(); town.sendRoster();
  for (const id of was.wolves) { const o = online.get(id); if (o) markMe(o); }
  const alive = [...was.alive].map(id => online.get(id)).filter(Boolean), wolves = [...was.kills.entries()].map(([id, k]) => [online.get(id), k]).filter(([o]) => o);
  if (!was.n) { for (const o of online.values()) send(o, { t: 'ww', ph: 'off' }); return; }
  let txt;
  if (alive.length) {
    for (const a of alive) { sysMail(a, `🌅 คุณรอดจากคืนจันทร์เต็มดวง!\n\nหมาป่าตามล่าทั้งคืน แต่คุณวิ่งหนีจนฟ้าสาง ทางเมืองมอบรางวัลผู้รอดชีวิตให้เต็มจำนวน`, { ...WW.prize }); town.joy(a, 8); stat(a, 'wwsurvive'); }
    for (const [o, k] of wolves) if (k) sysMail(o, `🐺 คืนนี้คุณเป็นหมาป่าและกัดได้ ${k} คน แต่ยังมีมนุษย์รอดถึงเช้า\n\nได้ค่าล่า ${money(k * WW.perKill)}`, { money: k * WW.perKill });
    txt = `🌅 ฟ้าสาง หมาป่าแพ้! มนุษย์รอด ${alive.length} คน: ${alive.slice(0, 8).map(a => a.name).join(', ')}`;
  } else {
    const pot = WW.perHead * was.n, host = online.get(was.host), tk = wolves.reduce((s, [, k]) => s + k, 0), share = new Map();
    if (host) share.set(host, Math.round(pot * .5));
    const rest = host ? pot * .5 : pot;
    for (const [o, k] of wolves) share.set(o, (share.get(o) || 0) + Math.round(tk ? rest * k / tk : o === host ? rest : 0));
    for (const [o, v] of share) if (v > 0) { sysMail(o, `🐺 หมาป่าชนะ! ไม่มีมนุษย์รอดถึงเช้า\n\n${o === host ? 'คุณคือโฮสหมาป่าตัวแรก ได้การ์ดบริษัทมากที่สุด' : 'คุณช่วยล่าด้วย ได้การ์ดบริษัทตามจำนวนที่กัด'}: ${money(v)}`, { money: v }); town.joy(o, 8); }
    txt = `🐺 หมาป่าชนะ! กัดคนทั้งเมืองกลายเป็นหมาป่า · โฮส ${host?.name || '-'} ได้การ์ดบริษัทมากสุด`;
  }
  feed(txt);
  for (const o of online.values()) send(o, { t: 'ww', ph: 'end', won: alive.some(a => a.id === o.id) ? 1 : 0, wolfWon: alive.length ? 0 : 1, names: alive.map(a => a.name).slice(0, 20), host: online.get(was.host)?.name || '', msg: txt });
}
function wwTick() {
  const t = now(), wl = GN.wolf(t), hm = GN.hhmm(wl.at);   // 🐺 once in every 6 hours, 2-4 h after the zombie night (server/ghostnight.js)
  if (!NIGHTS_OFF && !town.ww && !town.zn && town.wwDone !== wl.key && town.dayKey() !== D.LK.day) {   // (no werewolf night on Loy Krathong night)
    const w = wl.at - t;
    if (w > 0 && w <= 30 * 60e3 && wwAnnounced !== wl.key) { wwAnnounced = wl.key; town.pushAll('🐺 คืนหมาป่ากำลังมา!', `${hm} น. จะมีคนกลายเป็นหมาป่า เข้าเกมมาวิ่งหนีให้รอด`, 'ww'); feed(`🌕 คืนหมาป่า! ${hm} น. จะมีคนกลายเป็นหมาป่า เตรียมตัวให้พร้อม`); for (const o of online.values()) toast(o, `🐺 ${hm} น. คืนหมาป่า! อยู่นอกอาคารแล้ววิ่งหนีให้รอด`, '🐺'); }
    if (w <= 0 && w > -30 * 60e3 && !evBusy('ww')) wwStart(t);
  }
  if (!town.ww) return;
  if (town.ww.ph === 'warn' && t >= town.ww.t0) {
    town.ww.ph = 'on'; town.ww.end = t + (town.ww.test ? 150e3 : WW.dur);
    for (const o of online.values()) if (o.login && !hidden(o) && !o.down && town.ww.joined?.has(o.id)) { wwBringOut(o); town.ww.alive.add(o.id); if (o.ride) { o.ride = ''; o.mvb = moveCap(o); markMe(o); } }   // 🐺 humans run on foot too
    town.ww.n = town.ww.alive.size;
    if (town.ww.n < WW.min && !town.ww.test || !wwPickWolf(t)) { feed('🌕 คืนนี้คนในเมืองน้อยเกินไป หมาป่าไม่ออกล่า...'); return wwEnd(); }
    return;
  }
  if (town.ww.ph !== 'on') return;
  const w = online.get(town.ww.wolf);
  if (!w || !w.ws || w.down) { if (town.ww.alive.size) wwRelease(t, 'gone'); }
  else {
    if (w.x !== town.ww.wx || w.y !== town.ww.wy) { town.ww.wx = w.x; town.ww.wy = w.y; town.ww.lastSeen = t; }
    if (town.ww.alive.size && t - town.ww.since > WW.grace && t - town.ww.lastSeen > WW.afk) { feed(`🐺 หมาป่า ${w.name} ยืนนิ่ง คำสาปหลุด!`); wwRelease(t, 'afk'); return; }
  }
  for (const id of [...town.ww.alive, ...town.ww.wolves]) { const o = online.get(id); if (!o) { town.ww.alive.delete(id); continue; } if (areaId(o) !== 'town' || D.roomAt(o.x, o.y)) wwBringOut(o); }
  for (const id of town.ww.wolves) { const s = town.ww.sk.get(id); if (s?.sprinting && s.sprintUntil <= t) { s.sprinting = 0; const o = online.get(id); if (o) markMe(o); } }
  // bites: player wolves and AI minions
  const hunters = [...[...town.ww.wolves].map(id => online.get(id)).filter(o => o && !o.down && areaId(o) === 'town').map(o => [o.id, o]), ...wwMinions().map(z => [z.owner, z])];
  for (const id of [...town.ww.alive]) { const o = online.get(id); if (!o || o.down) continue; const h = hunters.find(([, q]) => Math.hypot(o.x - q.x, o.y - q.y) < WW.bite); if (h) wwEat(h[0], o); }
  // AI minions: re-aim often, vanish when their time is up
  for (const z of wwMinions()) {
    if (t > z.until) { town.npcs.splice(town.npcs.indexOf(z), 1); town.npcRosterDirty = true; continue; }
    if (z.wait > 0) continue;
    if (t > z.zt) { z.zt = t + 600 + Math.random() * 300; z.path = []; }
    else if (z.tgt && Math.hypot(z.tgt.x - z.x, z.tgt.y - z.y) < 1.6) z.path = [[z.tgt.x, z.tgt.y]];
  }
  // 🩸 record recent footsteps of alive humans for the Blood Trail skill
  if (town.ww.trails) {
    for (const id of town.ww.alive) {
      const o = online.get(id); if (!o || areaId(o) !== 'town' || (town.ww.sk.get(id)?.hideUntil || 0) > t) continue;
      let tr = town.ww.trails.get(id); if (!tr) { tr = []; town.ww.trails.set(id, tr); }
      const last = tr[tr.length - 1];
      if (!last || Math.hypot(o.x - last[0], o.y - last[1]) >= .75) { tr.push([o.x, o.y, t]); }
      while (tr.length > 26 || (tr.length && t - tr[0][2] > 18000)) tr.shift();
    }
    for (const id of [...town.ww.trails.keys()]) if (!town.ww.alive.has(id)) town.ww.trails.delete(id);
  }
  if (t >= town.ww.end || !town.ww.alive.size) return wwEnd();
  if (t % 3000 < 250) wwSendAll();
  else if (t % 1000 < 250) { for (const id of town.ww.wolves) if ((town.ww.sk.get(id)?.sniffUntil || 0) > t) { const o = online.get(id); if (o) send(o, wwState(o)); } }
}
setInterval(() => { try { if (online.size || town.ww) wwTick(); } catch (e) { console.error('wwTick', e); } }, 250).unref?.();

return {
  sameDim, wwBringOut, wwEnd, wwIn, wwSendAll, wwSkill, wwSpeed, wwStart,
};
};
