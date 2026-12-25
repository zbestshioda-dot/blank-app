'use strict';
// 🩺 falling ill, exams, the hospital, knocked out: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const BF = require('./buffs'), D = require('./data');
module.exports = town => {
const {
  ST, areaId, docFlag, feed, godLock, hcSend, markMe, now, online, pick, rint, send, toast,
} = town;

// ------------------------------------------------------------------ diseases
const DZ = D.DISEASES;
// 🩺 doctors: an exam (EXAM_MS) before choosing a treatment; symptoms are shown shuffled with one unrelated symptom mixed in,
// so a diagnosis is read, not recognised; every answer's reaction time is logged for the admins (docFlag)
const EXAM_MS = 2500;
const DZR = require('./disease'), ALL_SYM = DZR.allSym(DZ);   // 🤒 rules in server/disease.js
function bedSym(p) { p.symV = DZR.bedSym(p.symV, p.dz[0], DZ, ALL_SYM); return p.symV.s; }
function docLog(a, ms, ok) {   // keep the last 40 answers: [ms after the exam finished, right?]
  a.docLog = DZR.logAdd(a.docLog, ms, ok); a.sd = true;
  if (docFlag(a)?.bot && now() - (a.hcOk || 0) > 3600e3) hcSend(a, 'doc');
}
const dzProd = (a, key) => DZR.prod(a.dz, DZ, key);
const newbie = a => DZR.newbie(a, now());
function infect(a, id, chance = 1, sym = '') {
  if (godLock(a)) return false;
  if (Math.random() > chance || !DZR.canCatch(a, id, DZ, now()) || BF.blocks(a, id, now())) return false;   // (new players, immunity, 3 at most: disease.js) 🧣 a warm chef dish keeps colds away
  a.dz = [...(a.dz || []), id];
  const d = DZ[id];
  toast(a, `คุณป่วยเป็น${d.name}! อาการ: ${sym || d.sym.slice(0, 2).join(', ')} · ${d.self}`, d.icon, false);
  markMe(a); town.sendRoster(); return true;
}
function cure(a, id) {
  const c = DZR.cured(a, id, now()); if (!c) return false;
  a.dz = c.dz; a.immune = c.immune;   // 20 minutes of immunity after recovering
  markMe(a); town.sendRoster(); return true;
}
function sleepWell(a) { a.awake = 0; cure(a, 'insomnia'); cure(a, 'exhaust'); send(a, { t: 'sleepfx' }); }   // 🌙 the screen goes dark like real sleep // save-ok (awake=0 was already here)

// ------------------------------------------------------------------ NPC patients (so doctors always have work)
let npcPatientAt = now() + 30000, npcSeq = 1;
function spawnPatient() {
  const free = town.beds.map((b, i) => b ? -1 : i).filter(i => i >= 0);
  if (free.length < 2) return;
  const d = pick(Object.keys(DZ).filter(k => k !== 'insomnia'));
  town.beds[pick(free)] = { npc: true, id: 'npc' + npcSeq++, name: pick(D.NPC_NAMES), dz: [d], health: rint(35, 70), until: now() + 300000 };
  town.wdAt = 0;
  for (const a of online.values()) if (a.career === 'doctor') toast(a, `🛏️ มีคนไข้ใหม่มารอที่โรงพยาบาล`, '🩺');
}

// ------------------------------------------------------------------ knocked out
function knockOut(a) {
  if (godLock(a)) { a.health = town.hCap(a); return; }
  a.cast = null; town.standUp(a);
  if (a.trade) town.tradeClose(a.trade, `${a.name} หมดสติ`);
  if (a.hunger <= 5) {               // starving: collapse right where you are
    a.down = { kind: 'veg', t: now(), until: now() + 6000 };
    toast(a, 'คุณหิวจนหมดแรง ล้มลงนอนเป็นผัก... รอสักพักร่างกายจะฟื้นขึ้นมาเอง', '🥬', false);
    feed(`🥬 ${a.name} หิวจนล้มลงข้างทาง`);
  } else {                           // otherwise an ambulance takes you to hospital
    // people nearby see an ambulance come for you (you are already at the hospital on your own screen)
    const here = D.areaAt(a.x, a.y);
    if (here && here.kind === 'map') { const ev = { t: 'amb', id: a.id, x: +a.x.toFixed(2), y: +a.y.toFixed(2), area: here.id }; for (const o of online.values()) if (o !== a && areaId(o) === here.id) send(o, ev); }
    const docsOn = [...online.values()].some(o => o.career === 'doctor' && o !== a && !o.down);
    // the first knock-out of the day waits the normal time; from the second one it is 10s, then +5s each time, up to 30s
    const kd = town.dayKey(); a.koDay = a.koDay?.d === kd ? a.koDay : { d: kd, n: 0 }; a.koDay.n++; a.sd = true;
    const wait = a.koDay.n <= 1 ? (docsOn ? 60000 : 25000) : Math.min(30000, 10000 + (a.koDay.n - 2) * 5000);
    a.down = { kind: 'hosp', t: now(), until: now() + wait, free: newbie(a) || a.money < 500 };
    let i = town.beds.findIndex(b => !b);
    if (i < 0) i = town.beds.findIndex(b => b && b.npc);
    if (i >= 0) { town.beds[i] = a; a.bed = i; const s = ST['bed' + i]; town.place(a, s.x, s.y, true); }
    else { const r = town.ROOM.r_hospital; town.place(a, r.x + 5, r.y + 6, true); }
    const docs = [...online.values()].filter(o => o.career === 'doctor' && o !== a && !o.down);
    if (a.koDay.n > 1) toast(a, `คุณหมดสติ! รถพยาบาลพามาส่งโรงพยาบาล เจ้าหน้าที่จะช่วยให้ฟื้นใน ${Math.round(wait / 1000)} วินาที`, '🚑', false); else
    toast(a, `คุณหมดสติ! รถพยาบาลพามาส่งเตียงโรงพยาบาล${docs.length ? ` รอหมอช่วย (หมอออนไลน์ ${docs.length} คน) ถ้าไม่มีใครช่วย เจ้าหน้าที่จะช่วยใน 2 นาที` : ' ไม่มีหมอออนไลน์ เจ้าหน้าที่จะช่วยให้ฟื้นใน 1 นาที (ค่ารักษาแพง)'}`, '🚑', false);
    town.joy(a, -15);
    feed(`🚑 ${a.name} หมดสติถูกส่งโรงพยาบาล`);
    for (const d of docs) toast(d, `🚑 ${a.name} หมดสติอยู่ที่โรงพยาบาล รีบไปช่วยด่วน!`, '🚨');
    town.wdAt = 0;
  }
  markMe(a); town.sendRoster();
}
function revive(a, hp, by) {
  a.down = null; a.health = Math.max(a.health, hp);
  if (a.hunger < 15) a.hunger = 15;
  markMe(a); town.sendRoster();
  toast(a, by ? `${by} ช่วยให้คุณฟื้นแล้ว` : 'คุณฟื้นขึ้นมาแล้ว รีบหาอะไรกินและดูแลสุขภาพด้วย', '💓');
}

return {
  DZ, EXAM_MS, bedSym, cure, docLog, dzProd, infect, knockOut, revive, sleepWell,
};
};
