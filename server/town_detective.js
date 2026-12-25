'use strict';
// 🔍 detective cases, Shadow letters, undertaker, the big co-op job: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), MIS = require('./missions'), MISFUN = require('./misfun'), SHD = require('./shadow'), SHL = require('./sherlock');
module.exports = town => {
const {
  FX0, G_CAR_NAME, ST, addItem, addVirtue, addXp, areaId, boost, broadcast, cd, dayKey, dist, earn, feed, hourNow, isAdmin, jobPay, joy, lvl, markMe, money, now,
  online, quest, reachFrom, send, spend, stat, toast,
} = town;

// ---- 🕵️ detective: "who did it?" — a generated case in town. Suspects (townsfolk standing around town) differ in gender,
// shirt, hair and trouser colours you can see on them; clue spots each reveal one trait of the culprit; the culprit lies
// about where they were, and the CCTV clue shows that place was empty. Name the culprit on the case board.
const DETR = require('./detective'), DET = DETR.DET;
const UT = require('./undertaker');   // ⚱️ cemetery rules   // 🕵️ case rules
function detView(a) {
  const c = a.case; if (!c) return null;
  return { title: c.title, icon: c.icon, t0: c.t0, until: c.until, scene: c.scene,
    sus: c.sus.map(q => ({ name: q.name, g: q.g, lk: q.lk, x: q.x, y: q.y, desc: q.desc, said: q.said || '', sign: q.sign || '' })),
    clues: c.clues.map(q => ({ x: q.x, y: q.y, icon: q.icon, found: !!q.found, text: q.found ? q.text : '' })), hr: c.hr || 0, lv: c.lv || 1 };
}
function detBuild(a) {
  return DETR.build({ L: lvl(a), stOf: at => ST[at] || ST.square, reachFrom, blocked: (x, y, r) => D.blocked(x, y, r), now });
}
// ---- 🔐 Shadow Letters (rules: server/shadow.js): a per-player case: decode the place, see raw evidence there, conclude who / why / how
function shadowAct(a, m) {
  const t = now(), S = a.sh || (a.sh = { wrongs: 0, goat: '', n: 0, next: 0 }), god = isAdmin(a) && a.god?.nocd;
  if (m.op === 'start') {
    if (S.cur) return toast(a, 'จดหมายฉบับเดิมยังไขไม่จบ', '🔐', false);
    const st = ST.staff_detective; if (!st || areaId(a) !== st.area || Math.hypot(a.x - st.x, a.y - st.y) > 4) return toast(a, 'รับจดหมายได้ที่ผู้กองเดชในหอสมุดเมือง', '🕵️', false);
    if (S.next > t && !god) return toast(a, `เงายังเงียบอยู่... จดหมายฉบับต่อไปมาในอีก ${Math.ceil((S.next - t) / 60e3)} นาที`, '🌑', false);
    if (a.down || !spend(a, SHD.EN)) return;
    S.cur = SHD.makeCase(S.wrongs, S.goat); S.until = t + SHD.LIMIT; markMe(a);
    return toast(a, '📬 จดหมายจากเงามาถึงแล้ว! ถอดรหัสให้ได้ว่ามันจะไปที่ไหน (10 นาที)', '🔐');
  }
  const c = S.cur; if (!c) return;
  const close = (msg, ic, ok) => { S.cur = null; S.next = t + SHD.CD; markMe(a); return toast(a, msg, ic, ok); };
  if (m.op === 'quit') return close('ทิ้งจดหมายของเงาแล้ว', 'ℹ️', false);
  if (t > S.until) { S.wrongs++; S.goat = ''; return close('⏰ ช้าไป! เงาลงมือเสร็จแล้วหายตัวไป', '🌑', false); }
  if (m.op === 'guess') {
    if (c.decoded) return; if (c.lockUntil > t) return toast(a, 'สมองตื้อ... รอสักครู่ค่อยเดาใหม่', '🧠', false);
    if (!SHD.guess(c, m.name)) { c.lockUntil = t + SHD.LOCK; markMe(a); return toast(a, '❌ ไม่ใช่ที่นั่น · ลองดูรูปคำอีกที (รอ 30 วินาที)', '🔐', false); }
    c.decoded = true; markMe(a); return toast(a, `💡 ถอดได้แล้ว! "${c.place}" · รีบไปที่นั่นก่อนเงาจะหนี`, '🔐');
  }
  if (m.op === 'look') {
    const s = ST[c.st]; if (!c.decoded || c.seen || !s) return;
    if (areaId(a) !== s.area || Math.hypot(a.x - s.x, a.y - s.y) > 4) return toast(a, areaId(a) === s.area ? `ยังไม่ถึงที่เกิดเหตุ อีก ${Math.round(Math.hypot(a.x - s.x, a.y - s.y))} เมตร` : `ที่เกิดเหตุอยู่ที่${c.place}ในเมือง`, '🏃', false);
    c.seen = true; FX0(a, 'pick'); markMe(a); return toast(a, '🔎 ถึงที่เกิดเหตุ! จดหลักฐานลงสมุดแล้ว · สรุปคดีได้เลย', '🔎');
  }
  if (m.op === 'solve') {
    if (!c.seen) return; const ans = { who: +m.who, why: +m.why, how: +m.how, pins: m.pins };
    if (!SHD.filed(ans) || !c.sus[ans.who]) return toast(a, 'ทุกช่องต้องเลือกคำตอบและปักหลักฐานอย่างน้อย 1 ชิ้น', '🧠', false);
    const j = SHD.judge(c, ans), pay = Math.round(j.pay * SHD.payMul(S.wrongs, a.career === 'detective'));
    S.n++; if (j.all) S.wrongs = 0, S.goat = ''; else S.wrongs++, S.goat = j.goat;
    if (pay) earn(a, pay); if (a.career === 'detective') addXp(a, 1 + j.n); joy(a, j.all ? 10 : 2);
    if (j.all) feed(`🔐 ${a.name} ไขจดหมายของเงาได้ทั้งหมด! (${c.place})`);
    S.cur = null; S.next = t + SHD.CD; markMe(a);
    return send(a, { t: 'caseend', icon: '🔐', title: `จดหมายจากเงา · ${c.loot}หายจาก${c.place}`, ok: j.all, pay, rows: SHD.solution(c, ans), note: j.all ? '' : `${j.goat ? `${j.goat}ถูกจับแทนคนร้ายตัวจริง · ` : ''}เงาจำได้ จดหมายฉบับหน้าจะยากขึ้น แต่ค่าจ้างสูงขึ้น` });   // the answers, with the evidence that showed them
  }
}
// ---- ⚱️ undertaker cemetery (rules: server/undertaker.js). Positions in a.ut are tile offsets from the cemetery corner.
const utC = () => { const s = ST.cemetery; return s ? { x: s.x - 8, y: s.y - 24.5 } : { x: 0, y: 0 }; };
function untilHour(h) { const t0 = now(); let t = t0; for (let i = 0; i < 400 && Math.floor(D.hourAt(t)) !== h; i++) t += 10e3; return t === t0 ? t0 + D.DAY_MS : t; }   // next game time the clock reads hour h
function utState(a) {
  const u = a.ut || (a.ut = UT.fresh()), t = now(), night = UT.isSpiritHour(hourNow());
  UT.dayDecay(u, dayKey());
  if (!night && (!u.day || u.day.until < t)) u.day = UT.makeDay(untilHour(18));
  if (night && (!u.night || u.night.until < t)) { u.night = UT.makeNight(untilHour(5), u.peace); u.q = null; }   // a new night: new spirits (yesterday's request fades)
  if (!night) u.lamp = 0;
  return u;
}
function utView(a) {
  if (a.career !== 'undertaker') return null;
  const u = utState(a), c = utC(), night = UT.isSpiritHour(hourNow()), q = u.q;
  return { peace: u.peace, lamp: u.lamp, n: u.n, c: [c.x, c.y], night: night ? 1 : 0,
    ch: !night && u.day ? u.day.ch.map(h => ({ k: h.k, x: h.x, y: h.y, done: h.done })) : [],
    f: night && u.lamp && u.night ? u.night.f.map(q => ({ id: q.id, x: q.x, y: q.y, got: q.got })) : [],
    s: night && u.lamp && u.night ? u.night.s.map(q => ({ x: q.x, y: q.y, name: q.name, rare: q.rare, gone: q.gone })) : [],
    q: q ? { k: q.k, item: q.item || '', st: q.st || '', ask: q.ask, stage: q.stage, si: q.si, name: q.name, monk: q.monkN || '', ...(q.k === 'find' ? { x: q.x, y: q.y, thing: q.thing, icon: q.icon } : {}) } : null };
}
const utNear = (a, x, y, r) => { const c = utC(); return areaId(a) === 'temple' && Math.hypot(a.x - (c.x + x), a.y - (c.y + y)) <= r; };
function utAct(a, m) {
  if (!cd(a, 'ut', 350, true)) return;
  if (m.op === 'join') {   // 🙏 a monk joins an undertaker's send-off rite
    if (a.career !== 'monk') return toast(a, 'ร่วมพิธีส่งวิญญาณได้เฉพาะพระ', '🙏', false);
    const o = [...online.values()].find(x => x.id === m.id), q = o?.ut?.q, sp = q && o.ut.night?.s[q.si];
    if (!sp || q.stage !== 'ready' || !utNear(a, sp.x, sp.y, UT.COOP_R)) return toast(a, 'เดินเข้าไปใกล้จุดทำพิธีก่อน (ไม่เกิน 4 ช่อง)', '🙏', false);
    q.monk = a.id; q.monkN = a.name; markMe(o); town.sendRoster();
    toast(o, `🙏 ${a.name} มาร่วมพิธีส่งวิญญาณ · รางวัล ×${UT.COOP}`, '🙏'); return toast(a, `🙏 ร่วมพิธีกับ${o.name}แล้ว · รอจุดโคมส่งวิญญาณ`, '🙏');
  }
  if (a.career !== 'undertaker') return toast(a, 'ต้องเป็นสัปเหร่อก่อน', '⚱️', false);
  const u = utState(a), t = now(), night = UT.isSpiritHour(hourNow()), q = u.q;
  if (m.op === 'view') return markMe(a);
  if (m.op === 'chore') {
    const h = u.day?.ch[+m.i]; if (night || !h || h.done) return; if (!utNear(a, h.x, h.y, 2.2)) return;
    if (a.down || !spend(a, 2)) return;
    const C = UT.CHORES.find(x => x.k === h.k); h.done = 1; UT.addPeace(u, UT.CHORE.peace); earn(a, Math.round(UT.CHORE.pay * jobPay(a))); addXp(a, UT.CHORE.xp); FX0(a, 'pick'); markMe(a);
    return toast(a, `${C.icon} ${C.done} · ความสงบ +${UT.CHORE.peace}`, '⚱️');
  }
  if (m.op === 'lamp') {
    if (!night) return toast(a, 'ตะเกียงวิญญาณใช้ได้ตอนกลางคืน 18:00–05:00', '🏮', false);
    u.lamp = u.lamp ? 0 : 1; markMe(a); return toast(a, u.lamp ? '🏮 จุดตะเกียงวิญญาณแล้ว · มองเห็นของกลางคืนและดวงวิญญาณในลานสุสาน' : 'ดับตะเกียงแล้ว', '🏮');
  }
  if (!night || !u.lamp || !u.night) return;
  if (m.op === 'forage') {
    const f = u.night.f[+m.i]; if (!f || f.got || !utNear(a, f.x, f.y, 2.2)) return;
    f.got = 1; addItem(a, f.id, 1); FX0(a, 'pick'); markMe(a); return toast(a, `✨ เก็บ${D.ITEMS[f.id].name}`, D.ITEMS[f.id].icon);
  }
  if (m.op === 'talk') {
    const i = +m.i, sp = u.night.s[i]; if (!sp || sp.gone || !utNear(a, sp.x, sp.y, 2.4)) return;
    if (q && q.si !== i) return send(a, { t: 'utsay', name: sp.name, say: 'ดูเหมือนคุณกำลังช่วยดวงวิญญาณดวงอื่นอยู่นะ... ไว้ค่อยมาคุยกันใหม่' });
    if (!q) { u.q = { ...UT.request(sp, [...u.night.f.filter(f => !f.got), ...u.night.s]), si: i, name: sp.name }; markMe(a); return send(a, { t: 'utsay', name: sp.name, say: u.q.ask }); }
    if (q.stage === 'go' && q.k === 'bring') {
      if (!(a.inv[q.item] > 0)) return send(a, { t: 'utsay', name: sp.name, say: `${q.ask} (ยังไม่มี${D.ITEMS[q.item].name}ในกระเป๋า)` });
      addItem(a, q.item, -1); q.stage = 'ready'; markMe(a); town.sendRoster();
    }
    if (q.stage === 'ready') { a.utRise = t; return send(a, { t: 'utrite', name: sp.name, rare: sp.rare, mem: UT.memOf(q), bye: q.bye, ms: UT.RISE_MS, n: UT.STARS, gs: i }); }
    return send(a, { t: 'utsay', name: sp.name, say: q.ask });
  }
  if (m.op === 'tell') {
    const st = q && q.k === 'tell' && q.stage === 'go' && ST[q.st]; if (!st || areaId(a) !== st.area || dist(a, st) > 4) return;
    q.stage = 'ready'; markMe(a); town.sendRoster(); return toast(a, `${q.say} · กลับไปบอก${q.name}ที่ลานสุสาน`, '💌');
  }
  if (m.op === 'find') {   // the lost thing: close enough with the lantern on
    if (!q || q.k !== 'find' || q.stage !== 'go' || !utNear(a, q.x, q.y, UT.FIND_R + .7)) return;
    q.stage = 'ready'; FX0(a, 'pick'); markMe(a); town.sendRoster(); return toast(a, `${q.icon} เจอ${q.thing}แล้ว · เอากลับไปให้${q.name}`, q.icon);
  }
  if (m.op === 'rise') {
    const sp = q && q.stage === 'ready' && u.night.s[q.si]; if (!sp || !utNear(a, sp.x, sp.y, 3)) return;
    if (!a.utRise || t - a.utRise < UT.RISE_MS * .9) return; a.utRise = 0; const light = UT.rise(m.stars, m.mem);
    const mk = q.monk && [...online.values()].find(x => x.id === q.monk), coop = !!(mk && mk.career === 'monk' && utNear(mk, sp.x, sp.y, UT.COOP_R));
    const R = UT.reward(lvl(a), sp.rare, coop, light), pay = Math.round(R.money * jobPay(a));
    sp.gone = 1; u.q = null; u.n++; UT.addPeace(u, R.peace); earn(a, pay); addXp(a, R.xp); if (R.drop) addItem(a, R.drop, 1);
    stat(a, 'missions'); joy(a, 6); markMe(a); town.sendRoster();
    if (coop) { const M = UT.monkReward(UT.COOP); earn(mk, M.money); addVirtue(mk, M.virtue); markMe(mk); toast(mk, `🙏 ร่วมส่งวิญญาณ${sp.name}สำเร็จ · ปัจจัยบำรุงวัด ${money(M.money)} · ความดี +${M.virtue}`, '🙏'); }
    send(a, { t: 'utbye', name: sp.name, x: utC().x + sp.x, y: utC().y + sp.y, say: q.bye, rare: sp.rare });
    if (sp.rare) feed(`🏮 ${a.name} ส่งดวงวิญญาณหายาก${sp.name}ขึ้นฟ้าได้สำเร็จ`);
    return toast(a, `🏮 ส่ง${sp.name}ขึ้นฟ้าแล้ว · ${money(pay)} · EXP +${R.xp}${light >= .1 ? ` · แสงนำทาง +${Math.round(light * 30)}%` : ''}${coop ? ' (พระร่วมพิธี ×1.5)' : ''}${R.drop ? ` · ได้${D.ITEMS[R.drop].name}!` : ''}`, '🏮');
  }
}
function utCraft(a, id) {   // 🧿 night charms (any time, from the notebook)
  if (a.career !== 'undertaker') return; const c = UT.CHARMS[id]; if (!c) return;
  if (!UT.canCraft(a.inv, id)) return toast(a, 'วัตถุดิบยังไม่พอ', '🧿', false);
  for (const [k, n] of Object.entries(c.need)) addItem(a, k, -n); addItem(a, id, 1); markMe(a);
  return toast(a, `🧿 ทำ${D.ITEMS[id].name}สำเร็จ`, D.ITEMS[id].icon);
}
function detAct(a, m) {
  const t = now();
  if (m.op === 'start') {
    if (a.career !== 'detective') return toast(a, 'ต้องเป็นนักสืบเอกชนก่อน ถึงจะรับคดีได้', '🕵️', false);
    if (a.case) return toast(a, 'คุณมีคดีที่ยังไม่ปิดอยู่ ดูได้ที่กระดานสืบสวน', '🗂️', false);
    if (a.mis) return toast(a, 'ทำภารกิจที่ค้างอยู่ให้เสร็จก่อน', '📋', false);
    const st = ST.staff_detective; if (!st || areaId(a) !== st.area || Math.hypot(a.x - st.x, a.y - st.y) > 4) return toast(a, 'รับคดีได้ที่ผู้กองเดชในหอสมุดเมือง', '🕵️', false);
    if ((a.detNext || 0) > t && !(isAdmin(a) && a.god?.nocd)) return toast(a, `ผู้กองยังไม่มีคดีใหม่ รออีก ${Math.ceil((a.detNext - t) / 1000)} วินาที`, '⏳', false);
    if (a.down || !spend(a, 8)) return;
    a.case = detBuild(a); markMe(a);
    return toast(a, `${a.case.icon} คดีใหม่: ${a.case.title}! ผู้ต้องสงสัย ${a.case.sus.length} คนอยู่ในเมือง · เก็บเบาะแส ${a.case.clues.length} จุด สอบปากคำ แล้วชี้ตัวคนร้ายที่กระดานสืบสวน (7 นาที)`, '🕵️');
  }
  const c = a.case; if (!c) return;
  if (t > c.until) { a.case = null; a.detNext = t + DET.cd; markMe(a); return toast(a, '⏰ หมดเวลา! คนร้ายหนีไปได้ คดีนี้ปิดไม่สำเร็จ', '🕵️', false); }
  if (m.op === 'quit') { a.case = null; a.detNext = t + DET.cd; markMe(a); return toast(a, 'ส่งคดีคืนผู้กองแล้ว', 'ℹ️', false); }
  if (m.op === 'ask') {
    const q = c.sus[+m.i]; if (!q || areaId(a) !== 'town' || Math.hypot(a.x - q.x, a.y - q.y) > 2.4) return;
    q.said = q.said || DETR.statement(q);
    markMe(a); return send(a, { t: 'detsay', i: +m.i, name: q.name, g: q.g, lk: q.lk, say: q.said });
  }
  if (m.op === 'look') {   // 🔍 Sherlock look (rules: server/sherlock.js, SHL)
    const i = +m.i, q = c.sus[i]; if (!q || areaId(a) !== 'town' || Math.hypot(a.x - q.x, a.y - q.y) > 2.4) return;
    if (!q.sign) { if (!spend(a, 1)) return; q.sign = SHL.signFor(c.sus, i, c.ci); }
    markMe(a); return send(a, { t: 'detlook', i, name: q.name, sign: q.sign });
  }
  if (m.op === 'clue') {
    const q = c.clues[+m.i]; if (!q || q.found || areaId(a) !== 'town' || Math.hypot(a.x - q.x, a.y - q.y) > 2.8) return;
    q.found = true; FX0(a, 'pick'); markMe(a); return toast(a, `🔎 เจอเบาะแส! ${q.text}`, '🔎');
  }
  if (m.op === 'accuse') {
    const i = +m.i, e = +m.e; if (!c.sus[i]) return;
    if (!DETR.ready(c)) return toast(a, 'ต้องเจอเบาะแสอย่างน้อย 1 ชิ้น และสอบปากคำอย่างน้อย 1 คนก่อน', '🗂️', false);
    const J = DETR.judge(c, i, e); if (J.bad) return toast(a, 'เลือกเบาะแสที่เจอแล้ว 1 ชิ้นเป็นหลักฐาน', '🗂️', false);
    a.case = null; a.detNext = t + DET.cd;
    const N = c.sus.length, eye = SHL.eyeBonus(c.clues), mul = jobPay(a) * (1 + boost(a, 'detective'));
    if (!J.ok) {   // wrong: mood −10, 20% for the legwork, and the answer
      const cp = Math.round(DETR.pay(c, t, mul) * DETR.CONSOLE); if (cp) earn(a, cp); joy(a, -10); markMe(a);
      return send(a, { t: 'caseend', icon: c.icon, title: c.title, ok: false, pay: cp, rows: DETR.solution(c, i, e), note: 'ได้ค่าเหนื่อย 20% ของค่าจ้าง' });
    }
    const pay = Math.round(DETR.pay(c, t, mul) * (eye ? 1 + SHL.BONUS : 1));
    a.cases = [...(a.cases || []), { t: c.title, i: c.icon, d: t, c: [...c.clues.filter(q => q.found && q.k !== 'herring').map(q => q.text.replace(/\s*\(.*\)$/, '')), `คนร้าย: ${c.sus[c.ci].name}`].slice(0, 5) }].slice(-40);
    quest(a, 'job_detective'); stat(a, 'missions'); earn(a, pay); addXp(a, 2); joy(a, 8); markMe(a);
    feed(`🕵️ นักสืบ${a.name} ปิดคดี "${c.title}" จับ${c.sus[c.ci].name}ได้สำเร็จ`);
    return send(a, { t: 'caseend', icon: c.icon, title: c.title, ok: true, pay, rows: DETR.solution(c, i, e), note: `ใช้เวลา ${Math.round((t - c.t0) / 1000)} วิ${eye ? ' · 🎩 ตาเชอร์ล็อก +20%' : ''}` });
  }
}
// ---- 👥 the town's big co-op job (rules: server/misfun.js): one at a time, anyone helps on the spot, 2+ people needed
let BIGJ = null, bigNextAt = Date.now() + 3 * 60000, bigSentAt = 0;
const bigView = () => BIGJ && { title: BIGJ.title, icon: BIGJ.icon, story: BIGJ.story, x: BIGJ.x, y: BIGJ.y, prog: BIGJ.prog, max: BIGJ.max, until: BIGJ.until, n: Object.keys(BIGJ.who).length, cars: BIGJ.cars };
function bigTick(t) {
  if (!BIGJ) {
    if (MISFUN.BJ_OFF || t < bigNextAt || online.size < 2) return;   // switched off: server/misfun.js BJ_OFF
    const b = MISFUN.bjNew(t), st = ST[MIS.PLACES[b.place]]; if (!st) { bigNextAt = t + MISFUN.BJ_GAP; return; }
    const n = town.standNear('town', st.x, st.y + (st.type === 'gate' ? 4.5 : 3)) || [st.x, st.y + 3]; b.x = n[0]; b.y = n[1]; BIGJ = b;   // a bit off the door so it still opens (gates like the temple are wider: further off)
    feed(`👥 งานใหญ่! ${b.icon} ${b.title} · ต้องการคนช่วย 2 คนขึ้นไป (${b.cars.map(G_CAR_NAME).join(' ')} ได้แต้มคูณ 2)`);
  } else if (MISFUN.bjDone(BIGJ) || t > BIGJ.until || (!Object.keys(BIGJ.who).length && t > BIGJ.t0 + 5 * 60e3)) {   // nobody came in 5 min → gone
    const b = BIGJ, ok = MISFUN.bjDone(b), ids = Object.keys(b.who); BIGJ = null; bigNextAt = t + MISFUN.BJ_GAP; bigSentAt = t; broadcast({ t: 'bigj', bj: null });   // tell everyone now (the early return below would skip it until the next job)
    if (ok) {
      const names = [];   // who's keys are text, player ids are numbers: online.get(+id) (a === lookup never matched, nobody got paid)
      for (const id of ids) { const a = online.get(+id), pay = MISFUN.bjPay(b.who[id], ids.length); if (!a || !pay) continue; names.push(a.name); earn(a, pay); addXp(a, 2, a.career); joy(a, 10); markMe(a); toast(a, `👥 ${b.icon} งานใหญ่ "${b.title}" สำเร็จ! ได้ ${money(pay)}`, '🏆'); }
      feed(`🏆 ${b.icon} "${b.title}" สำเร็จ! ขอบคุณ ${names.slice(0, 6).join(', ')}${names.length > 6 ? ` และอีก ${names.length - 6} คน` : ''}`);
    } else feed(`😢 ${b.icon} งานใหญ่ "${b.title}" ไม่สำเร็จ คนช่วยไม่พอ`);
  }
  if (t - bigSentAt > (BIGJ ? 1000 : 10000)) { bigSentAt = t; broadcast({ t: 'bigj', bj: bigView() }); }
}
function bigHelp(a) {
  if (!BIGJ || a.down || areaId(a) !== 'town' || Math.hypot(a.x - BIGJ.x, a.y - BIGJ.y) > MISFUN.BJ_R || !cd(a, 'bigj', 220, true)) return;
  MISFUN.bjTap(BIGJ, a.id, a.career);
  if (BIGJ.who[a.id] === MISFUN.BJ_SHARE || BIGJ.who[a.id] === MISFUN.BJ_SHARE + 1) toast(a, '👥 ได้การ์ดบริษัทแล้ว! ช่วยต่อยิ่งได้เยอะ', '👥');
}

return {
  DET, bigHelp, bigTick, detAct, detView, shadowAct, utAct, utC, utCraft, utState, utView,
};
};
