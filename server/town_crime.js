'use strict';
// 🚔 arrest, jail; wandering ghosts: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const CRIME = require('./crime'), D = require('./data');
module.exports = town => {
const {
  accounts, addItem, addVirtue, addXp, allJobs, areaId, bailCost, blocks, cd, dayKey, earn, feed, godLock, inJail, jailRoom, markMe, money, now, online, pay, pick,
  quest, rideOff, send, stat, sus, sysMail, teleport, toast, wantedOf,
} = town;

// 🚔 pickpocketing was taken out on 30 Dec (user-set, 2 players a week); whoever is still wanted or in jail finishes here: police (or the NPC patrol) arrest; the jail; bail
function jailUp(a, stars, by) {
  const r = jailRoom(); if (!r || godLock(a)) return;
  stars = Math.max(1, Math.min(5, stars));
  if (a.pass) town.hopOff(a); if (a.fun) rideOff(a); a.ride = ''; a.cast = null;
  a.jail = { until: now() + stars * D.JAIL.perStar, s: stars, by: by || '' }; a.wanted = 0; a.wantedT = 0; a.npcWarn = 0;
  teleport(a, r.spawn.x, r.spawn.y); town.sendRoster();
  for (const [to, n, amt] of CRIME.refund(a)) {   // 👛 every stolen coin back to its owner
    const v = accounts.get(to) || [...accounts.values()].find(x => x.name === n); if (!v) continue;
    v.money = (v.money || 0) + amt; markMe(v);
    if (v.ws) toast(v, `👮 จับ ${a.name} ได้แล้ว! ได้เงินที่ถูกล้วงคืน ${money(amt)}`, '💰'); else sysMail(v, `👮 จับ ${a.name} เข้าคุกแล้ว · คืนเงินที่ถูกล้วงให้คุณ ${money(amt)}`);
  }
  toast(a, `🔒 ถูกจับเข้าคุก ${stars * D.JAIL.perStar / 60e3} นาที${by ? ` (โดย ${by})` : ''} · พับผ้าลดโทษ หรือจ่ายประกันตัว`, '🚔', false);
  feed(`🚔 ${a.name} ถูกจับเข้าคุก ${'⭐'.repeat(stars)}`);
}
function jailFree(a, why) {
  a.jail = null; if (a.crook) a.crook = 2; const r = jailRoom();
  if (r && areaId(a) === 'r_jail') teleport(a, r.outside.x, r.outside.y);
  town.sendRoster(); markMe(a); toast(a, why || '🔓 พ้นโทษแล้ว ออกจากคุก', '🔓');
}
const nearP = (a, o, d = 2.6) => areaId(a) === areaId(o) && Math.hypot(a.x - o.x, a.y - o.y) <= d;
function arrestAct(a, m) {
  const o = online.get(+m.id); if (!o || o === a) return;
  const cop = a.career === 'police' || allJobs(a);   // 🦹 anyone may catch a wanted crook; the police also get their job's pay
  if (inJail(a) || a.down || CRIME.crookOf(a)) return toast(a, 'โจรจับโจรไม่ได้นะ', '🦹', false);
  const s = wantedOf(o); if (!s || inJail(o)) return toast(a, 'คนนี้ไม่มีหมายจับ', '👮', false);
  if (!nearP(a, o)) return toast(a, 'อยู่ไกลเกินไป เดินเข้าไปใกล้ๆ ก่อน', '⚠️', false);
  if (godLock(o)) return toast(a, 'จับคนนี้ไม่ได้', '🚫', false);
  if (!cd(a, 'arrest', 3000)) return;
  const fine = CRIME.takeFine(o, s); jailUp(o, s, a.name);
  const day = dayKey(), key = String(o.login || o.name); if (a.arrPaid?.d !== day) a.arrPaid = { d: day, ids: [] };
  const same = (o.devs || []).some(d => (a.devs || []).includes(d));   // 🛡️ your own second account (same phone/browser): no reward
  if (same) { sus(a, 'arrestalt'); toast(a, `🚔 จับ ${o.name} เข้าคุกแล้ว (ไม่ได้รางวัล: บัญชีเครื่องเดียวกัน)`, '🚔'); }
  else if (a.arrPaid.ids.includes(key)) toast(a, `🚔 จับ ${o.name} เข้าคุกแล้ว (จับคนนี้ได้รางวัลวันละครั้ง)`, '🚔');
  else {
    a.arrPaid.ids.push(key); a.arrPaid.ids = a.arrPaid.ids.slice(-200);
    const r = cop ? D.JAIL.reward * s : 0; if (r) { earn(a, r); addXp(a, D.JAIL.xp * s, 'police'); quest(a, 'job_police'); } a.money += fine; addVirtue(a, 10);
    toast(a, `🚔 จับ ${o.name} สำเร็จ! ได้ค่าปรับ ${money(fine)}${r ? ` + ค่าจับกุม ${money(r)}` : ''} · ความดี +10`, '🚔');
  }
  markMe(a);
}
function bailAct(a, m) {
  const o = m.id ? online.get(+m.id) : a;
  if (!o || !inJail(o)) return toast(a, 'คนนี้ไม่ได้อยู่ในคุก', '🔓', false);
  if (o !== a && inJail(a)) return;
  if (!cd(a, 'bail', 2000)) return;
  const c = bailCost(o); if (!pay(a, c)) return;
  jailFree(o, o === a ? `🔓 ประกันตัวแล้ว (${money(c)})` : `🔓 ${a.name} จ่ายประกันตัวให้คุณ (${money(c)})`);
  if (o !== a) toast(a, `🔓 ประกันตัว ${o.name} แล้ว (${money(c)})`, '🔓');
  markMe(a);
}
// 👻 wandering ghosts (seen only by a brahmin or a shaman)
const seer = a => a.career === 'brahmin' || a.career === 'shaman';
const mapOfArea = id => D.AREAS.find(r => r.id === id)?.in || id;
let ghostsW = [], ghostQ = [], ghostVer = 1, ghostSeq = 0, ghostPts = null, ghostSec = 0;
function ghostMake() {
  ghostPts ||= ['town', 'temple'].flatMap(id => town.areaPts(id).filter((p, i) => i % 7 === 0).map(p => [p[0], p[1], id]));
  const [x, y, area] = pick(ghostPts), w = Math.floor(Math.random() * D.GHOST.wishes.length);
  ghostsW.push({ id: ++ghostSeq, x: +x.toFixed(2), y: +y.toFixed(2), area, w }); ghostVer++;
}
const ghostList = () => ghostsW.map(g => { const [item, name, ask] = D.GHOST.wishes[g.w]; return { id: g.id, x: g.x, y: g.y, area: g.area, item, name, ask }; });
function ghostGive(a, m) {
  if (!seer(a)) return;
  const g = ghostsW.find(q => q.id === +m.id); if (!g) return toast(a, 'ผีตนนี้ไปสู่สุคติแล้ว', '👻', false);
  if (mapOfArea(areaId(a)) !== g.area || Math.hypot(a.x - g.x, a.y - g.y) > 3) return toast(a, 'อยู่ไกลเกินไป เดินเข้าไปใกล้ๆ ก่อน', '⚠️', false);
  const [item, name] = D.GHOST.wishes[g.w];
  if (!(a.inv[item] > 0)) return toast(a, `ต้องมี ${D.ITEMS[item]?.name || item} ในกระเป๋า`, '👻', false);
  if (!cd(a, 'ghost', D.GHOST.cd)) return;
  addItem(a, item, -1); ghostsW = ghostsW.filter(q => q !== g); ghostQ.push(now() + D.GHOST.respawn); ghostVer++;
  const pay = Math.round(D.GHOST.pay * (a.career === 'shaman' ? D.GHOST.shamanMul : 1));
  earn(a, pay); addXp(a, 1); stat(a, 'ghost'); if (a.career === 'brahmin') addVirtue(a, 5);
  markMe(a); toast(a, `👻 ${name} ได้สิ่งที่ปรารถนาแล้ว ไปสู่สุคติ · ได้ ${money(pay)}${a.career === 'brahmin' ? ' · ความดี +5' : ''}`, '🕯️');
}
function ghostTick(t) {
  if (!ghostsW.length && !ghostQ.length) for (let i = 0; i < D.GHOST.n; i++) ghostMake();
  ghostQ = ghostQ.filter(at => at > t || (ghostMake(), false));
  for (const a of online.values()) {
    const v = seer(a) ? ghostVer : 0;
    if (a._gv !== v) { a._gv = v; send(a, { t: 'ghosts', list: v ? ghostList() : [] }); }
  }
  if (t - ghostSec < 1000) return; ghostSec = t;
  for (const a of online.values()) {   // 🧿 a shaman near a monk (or on the temple grounds) loses 1 virtue a second
    if (a.career !== 'shaman' || (a.virtue || 0) <= -1000) continue;
    const near = areaId(a) === 'temple' || [...online.values()].some(o => o.career === 'monk' && o !== a && areaId(o) === areaId(a) && Math.hypot(o.x - a.x, o.y - a.y) < 3);
    if (near) { addVirtue(a, -1); markMe(a); if (!a._mkw || t - a._mkw > 60e3) { a._mkw = t; toast(a, '🙏 ใกล้พระ... พลังมืดอ่อนลง ค่าความดี -1 ทุกวินาที', '🧿', false); } }
  }
}
function jailTick(t) {   // keep inmates in the cell, let them out on time; the NPC patrol picks up the wanted
  const r = jailRoom(); if (!r) return;
  const cops = [...online.values()].some(o => o.career === 'police' && !inJail(o));
  for (const a of online.values()) {
    if (a.jail) { if (!inJail(a)) jailFree(a); else if (areaId(a) !== 'r_jail') teleport(a, r.spawn.x, r.spawn.y); continue; }
    if (areaId(a) === 'r_jail') teleport(a, r.outside.x, r.outside.y);
    const w = wantedOf(a); if (!w || godLock(a)) continue;
    if (t - a.wantedT > (cops ? D.JAIL.npcMax : D.JAIL.npcAfter)) jailUp(a, w, 'สายตรวจ NPC');
  }
}

return {
  arrestAct, bailAct, ghostGive, ghostTick, jailFree, jailTick,
};
};
