'use strict';
// 📕 the main story, tomes, moments, the seal: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), FOLKREQ = require('./folkreq'), QUIET = require('./quiet'), REL = require('./relations'), SEAL = require('./seal'),
  SY = require('./stories');
module.exports = town => {
const {
  ST, accounts, addItem, areaId, cd, credit, dayKey, dayNum, dist, eggOf, ev, feed, folkAdd, folkBday, folkHidden, folkLv, folkNear, folkReq, gdirty, hhmm, hourNow,
  inHours, inOwnHome, isAdmin, markMe, money, now, nxEv, online, pick, send, stat, storiesView, storyOf, sysMail, toast,
} = town;

// 📕 main story (server/mainstory.js): a.ms = this run's progress (the only thing a new run resets) · a.endings = collected endings (kept forever)
const MS = require('./mainstory'), SC = require('./storyscene');   // SC = scenes: pictures + lines for the page
const S3 = require('./season3');   // 🎫 season 3 story rules
const S3_OPEN = true;   // everyone who finished season 2 (user-set 25 Dec); false = only admins
const TM = require('./tomes');
const TOME_SALT = process.env.TOME_SALT || require('crypto').randomBytes(8).toString('hex');   // 🎲 the tome spots cannot be worked out from the public code
const TOME_C = TM.TOMES.map((t, n) => { const s = ST['tome' + n]; return s ? TM.spotCands(s.bx, s.by, (x, y) => !D.blocked(x, y, .45), D.STATIONS.filter(o => o.area === s.area && o.type !== 'tome' && o.type !== 'fishspot')) : []; });
let tomeDay = '';
function tomeRoll() {   // a new hiding spot for every tome each game day (24 min), so a spot can't be learnt; online players get their next tome's spot
  for (const p of online.values()) { const w = tomeAt(p)?.join() || ''; if ((p._tw || '') !== w) { p._tw = w; markMe(p); } }   // 📕 shown only while it is awake
  const k = 'g' + D.dayAt(now()); if (k === tomeDay) return; tomeDay = k;
  TM.TOMES.forEach((t, n) => { const s = ST['tome' + n], c = TOME_C[n]; if (s && c.length) [s.x, s.y] = c[TM.pick(c.length, k, n, TOME_SALT)]; });
  for (const p of online.values()) markMe(p);
}
const tomeAt = a => { const n = (a.tome || []).length, s = ST['tome' + n], T = TM.TOMES[n]; return s && T && n < TM.open(now()) && T.ok(a, { h: hourNow(), rain: ev('rain'), dow: TM.thaiDow(now()) }) ? [n, s.x, s.y] : null; };   // only your next tome, only while its time has come (hidden till then)
tomeRoll(); setInterval(() => { try { tomeRoll(); } catch (e) { console.error('tomeRoll', e); } }, 15e3).unref?.();
// 📕 a mystery letter for players 3+ days old who never found a tome (once)
// 💌 small moments by mail (server/moments.js): ☁️ unsigned letters + townsfolk remembering the day you arrived
const MOM = require('./moments');
function momentsMail(a) {
  if (!a.created || !a.login || a.login === '__meta') return;
  const today = dayNum(), age = today - dayNum(a.created), i = MOM.cloudDue(a, age, today);
  if (i >= 0) { MOM.cloudSent(a, today); setTimeout(() => sysMail(a, MOM.CLOUD[i] + '\n\n— ☁️', MOM.CLOUD_GIFT[i], MOM.CLOUD_FROM), 12000); }
  const x = MOM.annivDue(a, age);
  if (x) {
    MOM.annivSent(a, x.d); const def = town.FOLK_DEF[MOM.closest(S3.alive(a), town.FOLK_DEF)], who = MOM.shortName(def?.name) || 'พี่ฟ้า';
    const items = x.d >= 30 && def?.love && D.ITEMS[def.love] ? { [def.love]: 1 } : null;
    setTimeout(() => sysMail(a, MOM.annivText(x, a.name, who), { money: x.money, ...(items ? { items } : {}) }, `💌 ${who}`), 15000);
  }
}
// ☔ rainy-day visits at home / 🌌 stars at night outdoors: a friend (เพื่อน+) drops by, once a week each
function momentsTick() {
  if (MOM.OFF) return;
  const today = dayNum(), rain = ev('rain'), fest = ev('festival'), h = hourNow(), night = h >= 20 || h < 4;
  for (const a of online.values()) {
    if (!a.ws || a.pose || a.call || !a.created) continue;
    const home = inOwnHome(a) && D.areaAt(a.x, a.y)?.rk === 'house', out = areaId(a) === 'town' && !D.roomAt(a.x, a.y);
    if (MOM.festDue(a, today, fest, out)) {   // 🎪 a festival surprise: help out, a little reward, closer with the one you helped
      const f = MOM.festPick(a, Math.random, id => !S3.gone(a, id)); MOM.festSent(a, today, f); const def = town.FOLK_DEF[f.who], it = f.item && D.ITEMS[f.item];
      credit(a, f.money); if (it) addItem(a, f.item, 1); if (def) folkAdd(a, def, 2, 'fest'); town.joy(a, 10); a.sd = true;
      send(a, { t: 'moment', title: f.title, lines: [...MOM.festLines(f, a.name), { x: `🎁 ได้ ${money(f.money)}${it ? ` + ${it.icon}${it.name}` : ''}${def ? ` · 💞 สนิทกับ${MOM.shortName(def.name)}มากขึ้น` : ''}`, sys: 1 }] });
      continue;
    }
    const kind = MOM.visitDue(a, today, rain, home) ? 'rain' : MOM.starDue(a, today, night, out) ? 'stars' : null; if (!kind) continue;
    const id = MOM.pickFriend(S3.alive(a), town.FOLK_DEF); if (!id) continue;
    const def = town.FOLK_DEF[id], who = MOM.shortName(def.name), m = a.moments;
    if (kind === 'rain') m.vD = today; else m.sD = today;
    folkAdd(a, def, 3, 'moment'); town.joy(a, 8); a.sd = true;
    send(a, { t: 'moment', title: kind === 'rain' ? '☔ แขกวันฝนตก' : '🌌 คืนที่ดาวเต็มฟ้า', lines: [...MOM.scene(kind, id, who, a.name), { x: `💞 สนิทกับ${who}มากขึ้น`, sys: 1 }] });
  }
}
setInterval(() => { try { momentsTick(); } catch (e) { console.error('momentsTick', e); } }, 60e3).unref?.();
// 🏅 a number for whoever has none, the seal on the third day (the page tells it once in one line, the stamping waits on the player page)
const sealWho = a => a.login && a.login !== '__meta' && !isAdmin(a) && !a.ai;
function sealTown() {   // at start: everyone who was here before the seal existed
  const L = town.people().filter(sealWho), was = new Map(L.map(a => [a, (a.seal?.no || 0) * 2 + (a.seal?.t ? 1 : 0)]));
  town.sealN = SEAL.number(L, town.sealN); for (const a of L) { SEAL.give(a, now()); if ((a.seal?.no || 0) * 2 + (a.seal?.t ? 1 : 0) !== was.get(a)) { a.sd = true; gdirty(); } }
}
function sealLogin(a) {
  if (!sealWho(a)) return;
  const n = SEAL.number([a], town.sealN); if (n !== town.sealN) { town.sealN = n; a.sd = true; gdirty(); }
  if (SEAL.give(a, now())) a.sd = town.dirty = true;
}
function tomeMail(a) {
  if (a.tomeMail || (a.tome || []).length || !a.created || now() - a.created < 3 * 864e5) return;
  a.tomeMail = 1; setTimeout(() => sysMail(a, '✉️ (ลายมือเอียงๆ หมึกสีแดง)\n"ดวงตาที่ไม่เคยหลับ รอคุณอยู่ที่ประตูหอสมุด\nมันลืมตาเฉพาะตอนที่ทั้งเมืองหลับ\nอย่าบอกใครว่าได้จดหมายนี้"', null, '❔ ไม่ทราบผู้ส่ง'), 8000);
}
// 📕 each week one more tome wakes: tell the whole town
setInterval(() => { try { const o = TM.open(now()); if (town.tomeAnn == null) { town.tomeAnn = o; town.bugsDirty = true; town.dirty = true; } else if (o > town.tomeAnn) { town.tomeAnn = o; town.bugsDirty = true; town.dirty = true; const msg = `📕 ตำราลับเล่มที่ ${o} ตื่นแล้ว... ใครจะเป็นคนแรกของเมือง?`; feed(msg); for (const p of online.values()) toast(p, msg, '📕'); } } catch (e) { console.error('tomeAnn', e); } }, 60e3).unref?.();   // 📕 first finder of each secret tome: { n: { n: name, t } } (kept in __meta)
const msOf = a => a.ms || (a.ms = MS.fresh(1));
const msSeen = a => Object.keys(a.endings || {}).length;
const msName = id => (town.FOLK_DEF[id]?.name || '').replace(/\s*\(.*$/, '');
function msProg(a, ms, st) {   // 'do' steps count from when the step became current
  const k = ms.ch + ':' + ms.st + ':' + st.stat, v = a.stats?.[st.stat] || 0;
  if (ms.bk !== k) { ms.bk = k; ms.bv = v; a.sd = true; }
  return Math.max(0, v - (ms.bv || 0));
}
function msView(a) {
  const ms = msOf(a), ch = MS.CH[ms.ch], st = !ms.end && ch ? ch.steps[ms.st] : null, seen = msSeen(a);
  return { t: 'ms', run: ms.run, ch: ms.ch, total: MS.CH.length, chs: MS.CH.map(c => c.t), si: ms.st, sn: ch?.steps.length || 0, end: ms.end || null, bg: MS.bgOf(ms.ch, Math.max(0, ms.st - 1)),
    step: st ? { k: st.k, bg: st.bg, npc: st.npc || null, at: st.at, label: st.label, h: st.h, item: st.item, n: st.n, q: st.q,
      prog: st.k === 'do' ? msProg(a, ms, st) : undefined, nav: st.at || (town.FOLK_DEF[st.npc]?.desk ? town.FOLK_DEF[st.npc].sts?.[0] : undefined), have: st.item ? a.inv[st.item] || 0 : undefined,
      opts: st.k === 'choice' ? MS.optsOf(st, ms, seen).map(({ i, o }) => ({ i, t: o.t.replace(/\{love\}/g, msName(ms.f.love)) })) : undefined } : null,
    pay: st ? Math.round(MS.PAY[ms.ch] * (ms.run === 1 ? 1 : MS.REPLAY_PAY)) : 0, clues: MS.clues(ms), love: ms.f.love || null, b: MS.CAST.map(id => [id, ms.b[id] || 0]),
    log: ms.log, endings: MS.END_ORDER.map(k => { const e = MS.ENDS[k], got = a.endings?.[k]; return { k, icon: e.icon, tag: e.tag, name: got ? e.name : null, hint: e.hint, run: got?.run || 0 }; }) };
}
function msAct(a, m) {
  a.endings = a.endings || {};
  const ms = msOf(a), seen = msSeen(a), L = (arr, bg) => SC.say(MS.lines(arr, ms, seen, msName), bg, msName), optT = o => o.t.replace(/\{love\}/g, msName(ms.f.love));
  if (m.a === 'view') return send(a, msView(a));
  if (m.a === 'replay') {
    if (!cd(a, 'msrep', 800, true)) return;
    const ci = Math.floor(+m.ch); const c0 = MS.CH[ci];
    if (!c0 || (!ms.end && ci >= ms.ch && !isAdmin(a))) return toast(a, 'ต้องผ่านบทนี้ก่อนถึงจะดูย้อนหลังได้นะ', '🔒', false);
    const all = [];
    c0.steps.forEach((st0, k) => {   // at a choice: the question, what you answered in this run (else the first way), what came of it
      const bg = MS.bgOf(ci, k), o = st0.k === 'choice' && (st0.opts.find(x => ms.log.some(([c, t]) => c === ci && t === optT(x))) || st0.opts[0]);
      all.push(...L(st0.lines, bg)); if (o) all.push({ s: st0.npc, nm: msName(st0.npc), x: st0.q, bg }, ...L(['>' + o.t, ...o.lines], o.bg || bg));
    });
    return send(a, { t: 'mscut', ss: 1, no: ci + 1, ti: c0.t, lines: all, bg: all[0].bg, replay: 1 });
  }
  if (m.a === 'new') {   // start over: only the story resets (money, home, job, items, friendships stay)
    if (!ms.end) return toast(a, 'ต้องจบเรื่องรอบนี้ก่อน ถึงจะเริ่มรอบใหม่ได้', '📕', false);
    a.ms = MS.fresh(ms.run + 1); a.sd = true; town.dirty = true;
    toast(a, `🔁 เริ่มเนื้อเรื่องรอบที่ ${a.ms.run} · เงิน บ้าน อาชีพ ไอเทม ยังอยู่ครบ`, '📕'); return send(a, msView(a));
  }
  if (m.a !== 'adv' || ms.end) return;
  const ch = MS.CH[ms.ch], st = ch?.steps[ms.st], _curCh = ms.ch, _curSt = ms.st; if (!st || !cd(a, 'ms', 600, true)) return;
  if (st.npc && st.k !== 'choice') {   // ❓ a decision can be made anywhere (the HUD opens it; the npc may have gone home for the night)
    const def = town.FOLK_DEF[st.npc]; if (!def || !S3.gone(a, st.npc) && !folkNear(a, def)) return toast(a, `ต้องอยู่ใกล้${def?.name || 'คนนั้น'}ก่อน · กด 📍 นำทางได้`, '📕', false); }
  if (st.k === 'go') {
    const p = ST[st.at]; if (!p) return;
    if (areaId(a) !== p.area || dist(a, p) > (p.r || 1) + 2.5) return toast(a, `ยังไม่ถึง${st.label} · กด 📍 นำทางได้`, '📕', false);
    if (!inHours(hourNow(), st.h)) return toast(a, `ต้องมาช่วง ${hhmm(st.h[0])}–${hhmm(st.h[1] % 24)} (เวลาในเกม) · อีก ~${Math.max(1, Math.round(D.minsTo(st.h[0])))} นาที`, '🕰️', false);
  }
  if (st.k === 'give') {
    const it = D.ITEMS[st.item]; if ((a.inv[st.item] || 0) < st.n) return toast(a, `ยังมี ${it.icon}${it.name} ไม่ครบ (${a.inv[st.item] || 0}/${st.n})`, '📕', false);
    addItem(a, st.item, -st.n);
  }
  if (st.k === 'do') { const got = msProg(a, ms, st); if (got < st.n) return toast(a, `${st.label} · ยังไม่ครบ (${got}/${st.n})`, '📕', false); }
  let out = st.lines, endK = null, bg = MS.bgOf(_curCh, _curSt);
  if (st.k === 'choice') {
    const pick = MS.optsOf(st, ms, seen).find(x => x.i === Math.floor(+m.c)); if (!pick) return;
    const o = pick.o, got = MS.apply(ms, o); out = o.lines; bg = o.bg || bg; ms.log.push([ms.ch, optT(o)]);
    if (ms.run === 1) for (const [id, n] of Object.entries(got)) if (n > 0 && town.FOLK_DEF[id]) folkAdd(a, town.FOLK_DEF[id], 1, `📕 เรื่องหลัก: ${msName(id)} ประทับใจในตัวคุณ`);
    if (o.end) endK = MS.endingOf(ms, o.end);
  }
  const lines = L(out, bg); let fin = null, end = null;
  ms.st++; nxEv(a, 'story');
  if (endK || ms.st >= ch.steps.length) {
    const pay = Math.round(MS.PAY[ms.ch] * (ms.run === 1 ? 1 : MS.REPLAY_PAY)); credit(a, pay); town.joy(a, 8);
    fin = SC.fin(ms.ch + 1, ch.t, { money: pay }, MS.CH[ms.ch + 1]?.t); ms.ch++; ms.st = 0;
  }
  if (endK) {
    const E = MS.ENDS[endK], isNew = !a.endings[endK]; ms.end = endK;
    if (isNew) {
      a.endings[endK] = { at: now(), run: ms.run }; const g = endK === 'secret' ? 100 : 30; a.gems = (a.gems || 0) + g;
      stat(a, 'end_' + endK); stat(a, 'msEnds', Object.keys(a.endings).length, true);
      if (!a.ai) feed(`📕 ${a.name} ได้ฉากจบ "${E.icon} ${E.name}" ของเรื่องหลัก`);
    }
    end = { k: endK, icon: E.icon, tag: E.tag, name: E.name, isNew, n: Object.keys(a.endings).length, total: MS.END_ORDER.length, lines: L(E.lines, 'end/' + endK), pay: fin.pay, gems: isNew ? endK === 'secret' ? 100 : 30 : 0 };
  }
  a.sd = true; town.dirty = true; markMe(a);
  send(a, { t: 'mscut', ss: 1, no: _curCh + 1, ti: ch.t, si: _curSt, sn: ch.steps.length, bg, lines, fin, end });
  send(a, msView(a));
}
function epScene(a) {   // 🌟 after the last bus, chapters 9 + 10: the stop at the sea → the code box → who looks after the town. Finished = watch both again
  const [c, d] = MS.EPILOGUE, st = a.ep?.st || 0, o = d.choices.find(x => x.id === a.ep?.done), S = x => SC.say(x, 'epilogue', msName), out = (e, lines, x) => send(a, { t: 'msplay', ss: 1, ep: 1, no: e.ch, ti: e.t, si: 0, sn: 1, bg: 'epilogue', lines, ...x });
  return o ? out(d, S([...c.lines, ...d.lines, '>' + o.t, o.endLine]), { replay: 1 }) : st ? out(d, S(d.lines), { epopts: d.choices.map(({ id, t }) => ({ id, t })) }) : out(c, S(c.lines), { lock: 1 });   // lock: the page opens the code box after it
}
const choeiMute = a => QUIET.mute(storyOf(a, 'choei'), a.ms, SY.choei.ch, MS.CH, a.npcLove?.id === 'choei');
function folksView(a) {
  return { t: 'folks', mylove: a.npcLove?.id || '', dated: a.npcLove?.d === dayKey() ? 1 : 0, stories: storiesView(a), list: Object.values(town.FOLK_DEF).filter(def => !folkHidden(a, def)).map(def => {
    const off = S3.gone(a, def.id), n = off ? null : town.npcs.find(x => x.fid === def.id), f = (a.folk || {})[def.id] || { p: 0, lv: 0 }, lv = folkLv(f.p), d = off ? 0 : dayKey();   // off: only the album remembers them
    const _st = n || off ? null : FOLKREQ.spot(def, ST);
    return { id: def.id, npc: n?.id, x: n ? n.x : _st?.x, y: n ? n.y : _st?.y, area: n ? n.area : _st?.area, name: def.name, face: def.face, p: f.p, lv, next: D.FOLK_LV[lv + 1] ?? null, about: def.about,
      bday: def.bday, today: !off && folkBday(def) ? 1 : 0, gone: off ? 1 : undefined, desk: def.desk ? 1 : 0, plan: n ? town.folkPlan(n) : null, doing: n ? town.folkDoing(n) : def.desk ? 'ประจำอยู่ที่ร้าน/ที่ทำงาน' : '', talked: off || f.talk === d ? 1 : 0, gave: off || f.gift === d ? 1 : 0, mg: !off && f.mg && f.gift !== d ? [f.mg[0], Math.floor((now() - f.mg[1]) / 864e5)] : null,
      rel: (REL[def.id] || []).filter(r => town.FOLK_DEF[r.w]).map(r => r.sec && lv < 3 ? { ic: '🔒' } : { ic: r.ic, w: r.w, n: town.FOLK_DEF[r.w].name.replace(/\s*\(.*$/, ''), d: r.d }),
      req: folkReq(a, def), mute: def.id === 'choei' && choeiMute(a) ? 1 : undefined, known: f.known || [], love: lv >= 3 ? def.love : (f.known || []).includes(def.love) ? def.love : '', likes: lv >= 2 ? def.likes : (f.known || []).filter(x => def.likes.includes(x)) };
  }) };
}
// the mayor walks around disguised as one of the AI townsfolk; whoever spots them (talks to them up close) wins today's prize
let mayorBot = null, mayorDayK = '';
const mayorPool = () => town.npcs.filter(n => n.area === 'town' && !n.away && n.bot);   // townsfolk walking around town
function mayorNow() { return null; }
function eggMayor(a, bn) {
  if (bn.id !== mayorNow() || bn.area !== areaId(a) || dist(a, bn) > 4) return;
  const e = eggOf(a), d = dayKey();
  if (e.md === d) return send(a, { t: 'egg', k: 'mayor', name: bn.name, again: 1 });
  e.md = d; a.gems = (a.gems || 0) + D.EGG.mayorGems; stat(a, 'mayorfound'); town.joy(a, 8); markMe(a);
  feed(`🕵️ ${a.name} จับได้ว่านายกฯ ปลอมตัวเป็น "${bn.name}" มาเดินเล่นในเมือง!`);
  send(a, { t: 'egg', k: 'mayor', name: bn.name, gems: D.EGG.mayorGems });
  const bs = mayorPool().filter(n => n.id !== bn.id); if (bs.length) mayorBot = pick(bs).id;   // the mayor slips away into someone else
}

return {
  S3_OPEN, choeiMute, eggMayor, epScene, folksView, momentsMail, msAct, msName, msOf, msProg, msView, sealLogin, sealTown, sealWho, tomeAt, tomeMail,
};
};
