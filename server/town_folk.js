'use strict';
// 💞 friendship, love and family with the townsfolk, their stories: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), HM = require('./homes'), NLOOK = require('./npclook'), S3 = require('./season3'), SF = require('./safety');
module.exports = town => {
const {
  ST, addItem, areaId, credit, dayKey, dist, eCap, enLog, feed, hhmm, hourNow, impersonates, inOwnHome, lk, markMe, money, nbEv, now, nxEv, online, paperAdd, pay,
  pick, quest, send, stat, tgRun, toast, tourHint, waterCrop,
} = town;

// 💞 friendship with the townsfolk: talk once a day (+1), a gift once a day (liked +3, loved +6, anything else +1, x2 on
// their birthday). Each new level pays a reward once; at higher levels they greet you by name and say more.
const FAM = require('./family');   // 💍 marriage with a townsperson + children (server/family.js)
const BEF = require('./befriend');   // the rules: what a present is worth, how near, how long they wait (server/befriend.js)
const FLIFE = require('./folklife');   // 🚶 the townsfolk's own days and visits
const QUIET = require('./quiet');   // 🤐 ตาเฉย: silent until you heard his first words
const KLUN = require('./klun.js');   // 🌊 the stranger from another town
const folkOf = (a, id) => (a.folk || (a.folk = {}))[id] || (a.folk[id] = { p: 0, lv: 0 });
const folkLv = p => BEF.level(D.FOLK_LV, p);
const folkBday = def => BEF.birthday(def, D.dateAt(now()));
function folkAdd(a, def, n, why) {
  const f = folkOf(a, def.id), before = folkLv(f.p); f.p += n; const lv = folkLv(f.p); a.sd = true; town.dirty = true;
  if (lv > (f.lv || 0)) {
    HM.remember(a, dayKey(), 'neighbors', def.name, lv);
    f.lv = lv; const r = D.FOLK_REWARD[lv] || 0;
    if (r) credit(a, r);
    toast(a, `💞 ${def.name} นับคุณเป็น "${D.FOLK_LVN[lv]}" แล้ว!${r ? ` ได้รับ ${money(r)}` : ''}`, '💞'); town.joy(a, 5);
    if (lv >= 3) feed(`💞 ${a.name} กลายเป็น${D.FOLK_LVN[lv]}ของ${def.name}`);
    const near = (REL[def.id] || []).filter(r => r.t !== 'rival' && r.t !== 'work' && town.FOLK_DEF[r.w]);   // 🔗 family and friends hear about you: +1 with each of them
    for (const r of near) folkOf(a, r.w).p += 1;
    if (near.length) toast(a, `🔗 ${def.name.replace(/\s*\(.*$/, '')}เล่าเรื่องคุณให้${near.map(r => town.FOLK_DEF[r.w].name.replace(/\s*\(.*$/, '')).join(', ')}ฟัง · 💞 +1`, '🔗');
  } else if (why) toast(a, `${why} · 💞 +${n} (${f.p}/${D.FOLK_LV[Math.min(D.FOLK_LV.length - 1, lv + 1)]})`, '💞');
  markMe(a); send(a, town.folksView(a)); return before !== lv;
}
// the walking townsperson (npc) or the counter a staff member / shopkeeper stands at; null when not close enough
function folkNear(a, def, npcId) {
  if (folkHidden(a, def) || S3.gone(a, def.id)) return null;
  if (FAM.married(a) && a.fam.id === def.id && inOwnHome(a)) return { id: null };   // 💍 your husband / wife is at home with you
  if (def.desk) return def.sts.map(id => ST[id]).find(p => p && areaId(a) === p.area && dist(a, p) <= 5) ? { id: null } : null;
  const n = town.npcs.find(x => (npcId != null ? x.id === npcId : true) && x.fid === def.id);
  return n && areaId(a) === n.area && dist(a, n) <= BEF.REACH ? n : null;
}
function folkTalkDesk(a, m) {
  const def = town.FOLK_DEF[String(m.fid || '')]; if (!def || !def.desk && !(FAM.married(a) && a.fam.id === def.id) || !folkNear(a, def)) return;
  nbEv(a, 'chat'); tgRun(a, 'folktalk'); nxEv(a, 'folktalk'); tourHint(a, 'folktalk');   // A validated greeting counts even after today's friendship bonus.
  town.wkEv(a, 'ask', def.id); const f = folkOf(a, def.id), d = dayKey(); if (f.talk === d) return; f.talk = d; folkAdd(a, def, 1, `คุยกับ${def.name}`); quest(a, 'folk'); town.meetAsk(a, def.id);
}
function folkTalk(a, n) {
  const def = town.FOLK_DEF[n.fid]; if (!def || S3.gone(a, def.id) || areaId(a) !== n.area || dist(a, n) > 3.5) return;
  nbEv(a, 'chat'); tgRun(a, 'folktalk'); nxEv(a, 'folktalk'); tourHint(a, 'folktalk');   // A validated greeting counts even after today's friendship bonus.
  town.wkEv(a, 'ask', def.id); const f = folkOf(a, def.id), d = dayKey();
  if (f.talk === d) return; f.talk = d; folkAdd(a, def, 1, `คุยกับ${def.name}`); quest(a, 'folk'); town.meetAsk(a, def.id);
}
// 💘 dating a townsperson: at "เหมือนครอบครัว" (lv 4+) you may confess; one partner at a time, not while married to a player;
// a date once a (Thai) day = happiness + friendship. Kids, monks and elders are never datable.
const NO_LOVE = new Set(['mprang', 'james', 'd_templeboy', 'd_monk']);
const loveOk = def => !NO_LOVE.has(def.id);   // 💘 every grown-up can be courted (kids and the monks never)
function folkLove(a, m) {
  const op = m.op, def = town.FOLK_DEF[String(m.fid || '')]; if (!def || S3.gone(a, def.id)) return;
  const nm = def.name.replace(/\s*\(.*$/, ''), f = folkOf(a, def.id);
  if (op === 'end') {
    if (a.npcLove?.id !== def.id) return;
    const F = a.fam, wedOff = F?.id === def.id && FAM.married(a), back = FAM.vowed(a) && F.id === def.id && !a.ring; if (F?.id === def.id) { FAM.part(a, now()); town.wdAt = 0; }
    a.sd = true; a.npcLove = null; town.joy(a, -10); markMe(a); send(a, town.folksView(a));   // save-ok (the player's own choice; children stay)
    send(a, { t: 'folklove', op: 'end', fid: def.id });
    return toast(a, wedOff ? `💔 หย่ากับ${nm}แล้ว${F.kids.length ? ' · ลูกอยู่กับคุณ' : ''} แต่งงานใหม่ได้หลังครบ 7 วัน` : `💔 เลิกกับ${nm}แล้ว · ${back ? 'ได้แหวนคืน' : 'ยังเป็นเพื่อนกันได้นะ'}`, '💔');
  }
  if (!folkNear(a, def)) return toast(a, `ต้องอยู่ใกล้${nm}ก่อน`, '💘', false);
  if (op === 'ask') {
    if (!loveOk(def)) return toast(a, `${nm}ไม่ใช่คนที่จะจีบได้นะ`, '💘', false);
    if (a.npcLove) return toast(a, 'คุณมีแฟนอยู่แล้ว ต้องเลิกก่อนถึงจะจีบคนใหม่ได้', '💘', false);
    if (a.spouse) return toast(a, 'คุณแต่งงานแล้ว จีบคนอื่นไม่ได้นะ', '💍', false);
    if (folkLv(f.p) < 4) return toast(a, `ต้องสนิทกับ${nm}ถึงขั้น "${D.FOLK_LVN[4]}" ก่อน`, '💘', false);
    a.npcLove = { id: def.id, since: now(), d: '' }; town.joy(a, 20); markMe(a);
    feed(`💘 ${a.name} กับ${nm} เป็นแฟนกันแล้ว!`); paperAdd(`💘 ${a.name} กับ${nm} คบกันแล้ว!`, [lk(a), 'npc:' + def.id]); send(a, town.folksView(a));
    return send(a, { t: 'folklove', op: 'ask', fid: def.id });
  }
  if (op === 'date') {
    if (a.npcLove?.id !== def.id) return;
    const d = dayKey(); if (a.npcLove.d === d) return toast(a, `วันนี้เดทกับ${nm}ไปแล้ว พรุ่งนี้ค่อยนัดใหม่นะ`, '💘', false);
    a.npcLove.d = d; FAM.dated(a); a.sd = true; town.joy(a, 12); folkAdd(a, def, 2, `ไปเดทกับ${nm}`); markMe(a); send(a, town.folksView(a));
    return send(a, { t: 'folklove', op: 'date', fid: def.id });
  }
}
// 💍 the family: ask, wed at the temple's arch, live together, children (rules in server/family.js)
const folkNm = def => def.name.replace(/\s*\(.*$/, '');
function famBody(id) {   // how they look at home: the same as in town
  const def = town.FOLK_DEF[id]; if (!def) return 0; const n = town.npcs.find(x => x.fid === id), of = n ? (n.c && D.CAREERS[n.c] ? n.c : '') : (def.sts || []).map(x => ST[x]?.career).find(Boolean) || '';
  return { id, n: folkNm(def), g: def.g, of, lk: n?.look ? NLOOK.vary(n.look, n.id + (n.name || ''), n.g, n.name) : NLOOK.vary({ ...def.look }, id + def.name, def.g, def.name) };
}
const famMe = a => { const id = a.fam?.id || a.npcLove?.id, F = FAM.view(a, id ? folkOf(a, id).p : 0, dayKey(), now()); if (F?.id && (town.FOLK_DEF[F.id]?.g || 'm') === (a.gender || 'm')) F.sm = 1; return F; };   // sm: two grooms / two brides → the ceremony picture without a couple in it
const famShown = h => FAM.shown(h, now(), famBody);
const famChanged = a => { a.sd = true; town.dirty = true; town.wdAt = 0; markMe(a); };
function famOp(a, m) {
  const op = m.op, F = a.fam, day = dayKey(), id = op === 'vow' ? String(m.fid || '') : F?.id, def = town.FOLK_DEF[id], nm = def && folkNm(def), out = x => send(a, { t: 'fam', op, fid: id, ...x });
  if (op === 'vow') {
    if (!def || !loveOk(def)) return; if (!folkNear(a, def)) return toast(a, `ต้องอยู่ใกล้${nm}ก่อน`, '💍', false);
    const err = FAM.vow(a, id, folkOf(a, id).p, now()); if (err) return toast(a, err, '💍', false);
    town.joy(a, 20); famChanged(a); feed(`💍 ${a.name} ขอ${nm}แต่งงานแล้ว! งานแต่งเร็วๆ นี้ที่วัด`); return out();
  }
  if (!inOwnHome(a) || !F) return toast(a, 'ต้องอยู่ที่บ้านของคุณก่อน', '🏡', false);
  if (op === 'born') {
    if (!FAM.basket(a, now())) return; const g = F.sx || 'f', n = String(m.n || '').replace(/\s+/g, ' ').trim().slice(0, 14);
    if (n.length < 1) return toast(a, 'ตั้งชื่อลูกก่อนนะ', '👶', false); if (impersonates(n)) return toast(a, SF.badName(n) ? 'ชื่อนี้มีคำไม่สุภาพ ลองชื่ออื่นนะ' : 'ใช้ชื่อนี้ไม่ได้ ลองชื่ออื่นนะ', '👶', false);
    if (!pay(a, FAM.P.baby)) return;
    const B = famBody(id)?.lk || {}, L = a.look || {}, k = FAM.born(a, n, NLOOK.vary({ hair: pick([L.hair, B.hair].filter(Boolean)) || 'black', skin: pick([L.skin, B.skin].filter(Boolean)) || 'warm' }, n + lk(a) + F.kids.length, g));   // hair and skin from one parent each
    town.joy(a, 30); famChanged(a); feed(g === 'f' ? `👶 ${a.name} กับ${nm} มีลูกสาวชื่อ ${n}` : `👶 ${a.name} กับ${nm} มีลูกชายชื่อ ${n}`); paperAdd(`👶 ${a.name} กับ${nm} มีลูกชื่อ ${n}`, [lk(a), 'npc:' + id]); return out({ n: k.n });
  }
  if (op === 'care' || op === 'wear') {
    const i = m.i | 0, k = F.kids[i]; if (!k) return;
    if (op === 'wear') { if (FAM.stage(k) < 2) return; k.of = k.of ? 0 : 1; return famChanged(a); }
    const w = String(m.k || ''); if (!FAM.CARE.includes(w) || k.c[w] === day) return; if (w === 'milk' && !pay(a, FAM.P.milk)) return;
    const up = FAM.care(k, w, day); town.joy(a, 5); famChanged(a); out({ i, k: w });
    return up === 2 && toast(a, FAM.stage(k) === 1 ? `👶 ${k.n}คลานได้แล้ว!` : `👶 ${k.n}เดินได้แล้ว!`, '👶');
  }
  if (!FAM.married(a) || !def) return;
  if (op === 'talk' || op === 'mem') { op === 'talk' ? FAM.talk(a, now()) : FAM.mem(a, String(m.k || ''), m.v | 0); town.dirty = true; return markMe(a); }
  if (op === 'hug') { if (!FAM.once(a, 'hug', day)) return; town.joy(a, 10); famChanged(a); folkAdd(a, def, 1, `กอด${nm}`); return out(); }
  if (op === 'help') {
    const k = String(m.k || ''); if (!FAM.HELP.includes(k) || F.help === day) return;
    let n = 0; if (k === 'garden') { for (const pl of Object.values(a.ycrops || {})) if (waterCrop(pl, now())) n++; if (!n) return toast(a, 'สวนไม่มีแปลงที่ต้องรดน้ำ', '🌱', false); }
    if (k === 'meal') { const e = Math.min(eCap(a), a.energy + FAM.P.en) - a.energy; if (e <= 0) return toast(a, 'พลังงานเต็มอยู่ เอาไว้หิวก่อนนะ', '🍳', false); enLog(a, e, 'คู่ทำกับข้าวให้'); a.energy += e; n = e; }
    if (k === 'lunch') addItem(a, 'fried_rice', 1);
    FAM.once(a, 'help', day); famChanged(a); return toast(a, { meal: `${nm}ทำกับข้าวให้ พลังงาน +${n}`, garden: `${nm}รดน้ำให้แล้ว ${n} ช่อง`, lunch: `${nm}ห่อข้าวผัดให้ 1 กล่อง` }[k], { meal: '🍳', garden: '🌱', lunch: '🍱' }[k]);
  }
}
function famWed(a) {   // 💒 the ceremony at the arch: the townsperson comes along
  const err = FAM.canWed(a), def = town.FOLK_DEF[a.fam?.id]; if (err || !def) return toast(a, err || 'ต้องขอแต่งงานก่อน', '💒', false);
  if (town.wed) return toast(a, 'ตอนนี้มีงานแต่งอีกคู่อยู่ ลองใหม่หลังจบนะ', '💒', false); if (!pay(a, FAM.P.wed)) return; const nm = folkNm(def);
  FAM.wed(a, now()); if (!(a.outfits || []).includes('wedding')) a.outfits = [...(a.outfits || []), 'wedding']; a.outfit = 'wedding'; town.joy(a, 40); famChanged(a);
  for (const o of online.values()) send(o, { t: 'fw', k: a.fam.ring === 'diamond' ? 'l' : 'm', n: `${a.name} 💞 ${nm}` });
  paperAdd(`💍 ${a.name} กับ${nm} แต่งงานกันแล้ว`, [lk(a), 'npc:' + def.id]); feed(`💞 ${a.name} กับ${nm} แต่งงานกันแล้ว! ${D.RINGS[a.fam.ring]?.icon || '💍'}`); town.sendRoster(); return send(a, { t: 'fam', op: 'wed', fid: def.id });
}
setInterval(() => { for (const a of online.values()) if (a.ws && a.fam && !a.fam.told && FAM.basket(a, now())) { a.fam.told = 1; famChanged(a); toast(a, '👶 นกกระสามาส่งแล้ว! กลับบ้านไปรับลูกได้เลย', '👶'); } }, 60e3).unref?.();
function folkGift(a, m) {
  const n0 = m.fid ? null : town.npcs.find(x => x.id === m.id), def = town.FOLK_DEF[m.fid || n0?.fid], id = String(m.item || ''), n = def && folkNear(a, def, n0?.id);
  if (!def) return;
  if (!n) return toast(a, `ยังไม่ได้ให้นะ ต้องยืนใกล้${def.name.replace(/\s*\(.*$/, '')}ก่อน · ของยังอยู่ในกระเป๋า`, '🎁', false);
  if (!(a.inv[id] > 0) || !D.ITEMS[id]) return toast(a, 'ไม่มีของชิ้นนี้ในกระเป๋า', '🎁', false);
  if (D.ITEMS[id].kind === 'gear') return toast(a, 'อุปกรณ์ให้เป็นของขวัญไม่ได้', '🎁', false);   // 🛠️ tools/rods stay yours (user ask 18 Dec)
  const f = folkOf(a, def.id), d = dayKey(); if (f.gift === d) return toast(a, `วันนี้ให้ของ${def.name}ไปแล้ว พรุ่งนี้ค่อยมาใหม่นะ`, '🎁', false);
  addItem(a, id, -1); f.gift = d; town.wkEv(a, 'gift', id); f.mg = [id, now()];   // 💭 the townsperson remembers your last gift
  const bd = folkBday(def), { love, like, pts } = BEF.gift(def, id, bd), it = D.ITEMS[id];
  if (love || like) f.known = [...new Set([...(f.known || []), id])];
  const say = love ? `ว้าว! ${it.name} ของโปรดเลย ขอบคุณมากๆ` : like ? `${it.name}! ชอบมากเลย ขอบคุณนะ` : `ขอบคุณนะ (${it.name})`;
  send(a, { t: 'folksay', id: n.id, text: (bd ? '🎂 จำวันเกิดได้ด้วย! ' : '') + say, mood: love ? 'love' : like ? 'like' : 'ok' });
  folkAdd(a, def, pts, `ให้${it.icon}${it.name}กับ${def.name}${bd ? ' (วันเกิด x2)' : ''}`);
}
const FOLKREQ = require('./folkreq');   // 📋 today's favour of each townsperson (rules: server/folkreq.js)
const folkReq = (a, def) => S3.gone(a, def.id) ? undefined : ({ ...FOLKREQ.make(def, dayKey() + def.id + lk(a), D.ITEMS), done: a.folk?.[def.id]?.req === dayKey() ? 1 : 0 });
function folkDo(a, m) {
  const n0 = m.fid ? null : town.npcs.find(x => x.id === m.id), def = town.FOLK_DEF[m.fid || n0?.fid], n = def && folkNear(a, def, n0?.id);
  if (!def || !n) return toast(a, 'ต้องยืนใกล้ๆ ถึงจะส่งของได้', '📋', false);
  const r = folkReq(a, def), it = D.ITEMS[r.item];
  if (r.done) return toast(a, `วันนี้ช่วย${def.name}ไปแล้ว พรุ่งนี้มีเรื่องใหม่`, '📋', false);
  if ((a.inv[r.item] || 0) < r.n) return toast(a, `ยังมี ${it.icon}${it.name} ไม่ครบ (${a.inv[r.item] || 0}/${r.n})`, '📋', false);
  addItem(a, r.item, -r.n); folkOf(a, def.id).req = dayKey(); credit(a, r.pay); quest(a, 'folk'); town.joy(a, 4); nxEv(a, 'favour');
  send(a, { t: 'folksay', id: n.id, text: `ได้ ${it.name} แล้ว! ขอบคุณมากเลยนะ นี่ค่าเหนื่อย ${money(r.pay)}`, mood: 'like' });
  folkAdd(a, def, 4, `ช่วย${def.name} สำเร็จ · ได้ ${money(r.pay)}`);
}
// 📖 townsfolk story arcs (server/stories.js): progress lives in a.folk[owner].s = { ch, st, day } (saved with the friendship)
const SY = require('./stories'), REL = require('./relations');
const storyOf = (a, o) => { const f = folkOf(a, o); return f.s || (f.s = { ch: 0, st: 0 }); };
// 'do' steps count from the moment the step became current (base kept per chapter:step)
function storyProg(a, s, st) {
  const k = s.ch + ':' + s.st, v = a.stats?.[st.stat] || 0;
  if (s.bk !== k) { s.bk = k; s.b = v; a.sd = true; }
  return Math.max(0, v - (s.b || 0));
}
const inHours = (h, r) => !r || (r[0] <= r[1] ? h >= r[0] && h < r[1] : h >= r[0] || h < r[1]);
const FSTORY = require('./folkstory');   // where a player stands in each story (rules)
const storyP = (a, o) => S3.gone(a, o) ? 1e3 : folkOf(a, o).p;   // 🕯️ nobody can grow closer to someone who has gone: their last chapters open one a day
const storyNow = (a, o) => FSTORY.now(SY[o], storyOf(a, o), storyP(a, o), dayKey());
// 🧓 someone who only turns up after another story (ลุงสมชาย wakes at the end of หมอแพร's)
const folkHidden = (a, def) => !!def?.after && storyNow(a, def.after).state !== 'done';
const storiesView = a => Object.keys(SY).filter(o => town.FOLK_DEF[o] && !folkHidden(a, town.FOLK_DEF[o])).map(o => { const s = storyOf(a, o); return FSTORY.view(o, SY[o], s, storyP(a, o), dayKey(), st => storyProg(a, s, st)); });
// 📜 read back: every chapter you finished (and the steps done in the current one), as plain lines
function storyLog(a, m) {
  const o = String(m.o || ''), S = SY[o]; if (!S || !town.FOLK_DEF[o]) return;
  const s = storyOf(a, o), nm = id => (town.FOLK_DEF[id]?.name || '').replace(/\s*\(.*$/, '');
  const chs = S.ch.slice(0, Math.min(S.ch.length, s.ch + 1)).map((c, i) => {
    const steps = i < s.ch ? c.steps : c.steps.slice(0, s.st);
    return { t: c.t, done: i < s.ch ? 1 : 0, lines: steps.flatMap(st => [st.k === 'go' ? `📍 ${st.label}` : st.npc ? `💬 ${nm(st.npc)}` : '', ...(st.q ? [`❓ ${st.q}`] : []), ...(st.lines || [])].filter(Boolean)) };
  }).filter(c => c.lines.length);
  send(a, { t: 'storylog', o, name: S.name, chs });
}
function storyAdv(a, m) {
  const o = String(m.o || ''), S = SY[o]; if (!S || !town.FOLK_DEF[o]) return;
  const r = storyNow(a, o); if (r.state !== 'on') return;
  const st = r.step, s = storyOf(a, o);
  if (st.npc) {
    const def = town.FOLK_DEF[st.npc];
    if (!def || !S3.gone(a, st.npc) && !folkNear(a, def)) return toast(a, `ต้องอยู่ใกล้${def?.name || 'คนนั้น'}ก่อน`, '📖', false);
  }
  if (st.k === 'give') {   // one item (item, n) or several (items: [[id, n], ...])
    const need = st.items || [[st.item, st.n]], miss = need.find(([id, n]) => (a.inv[id] || 0) < n);
    if (miss) { const it = D.ITEMS[miss[0]]; return toast(a, `ยังมี ${it.icon}${it.name} ไม่ครบ (${a.inv[miss[0]] || 0}/${miss[1]})`, '📖', false); }
    for (const [id, n] of need) addItem(a, id, -n);
  }
  if (st.k === 'pay' && !pay(a, st.cost)) return;   // a story that costs money (pay() says why not)
  if (st.k === 'do') {   // do something N times from when this step began (catch fish, cook, harvest...)
    const got = storyProg(a, s, st); if (got < st.n) return toast(a, `${st.label} ยังไม่ครบ (${got}/${st.n})`, '📖', false);
  }
  if (st.k === 'go') {
    let p = ST[st.at]; if (!p) return;
    const bd = p.room && D.BUILDINGS.find(b => b.st === st.at);
    if (bd && st.h) p = { x: bd.x + bd.w / 2, y: bd.y + bd.h + .45, r: 1.9, area: bd.area || 'town' };   // a time-window step ("front of the shop at 4am"): the street in front of the building, the shop itself is shut
    if (areaId(a) !== p.area || dist(a, p) > (p.r || 1) + 2.5) return toast(a, `ยังไม่ถึง${st.label} · กด 📍 นำทางได้`, '📖', false);
    if (!inHours(hourNow(), st.h)) return toast(a, `ต้องมาช่วง ${hhmm(st.h[0])}–${hhmm(st.h[1] % 24)} (เวลาในเกม) · อีก ~${Math.max(1, Math.round(D.minsTo(st.h[0])))} นาที`, '🕰️', false);
  }
  if (st.k === 'choice' && st.ok >= 0 && Math.floor(+m.c) !== st.ok) {   // ok -1: any answer moves the story on · hard: a wrong answer restarts the chapter
    if (st.hard) { s.st = 0; a.sd = true; send(a, town.folksView(a)); }
    send(a, { t: 'storysay', o, npc: st.npc, lines: [st.wrong || 'ลองคิดใหม่อีกทีนะ', ...(st.hard ? ['❌ ตอบผิด! ต้องเริ่มบทนี้ใหม่ตั้งแต่ต้น'] : [])] }); return;
  }
  s.st++; let end = null;
  if (s.st >= r.ch.steps.length) {
    credit(a, r.ch.pay); s.ch++; s.st = 0; s.day = dayKey(); town.joy(a, 8);
    end = { t: r.ch.t, pay: r.ch.pay, last: s.ch >= S.ch.length, next: S.ch[s.ch]?.need ?? null };
    folkAdd(a, town.FOLK_DEF[o], 3, `📖 จบบท "${r.ch.t}" · ได้ ${money(r.ch.pay)}`);
    if (end.last) {
      stat(a, 'story_' + o); stat(a, 'storyDone'); feed(`📖 ${a.name} ช่วย${town.FOLK_DEF[o].name}จนจบเรื่อง "${S.name}"!`);
      const all = Object.keys(SY).length - 1;   // ลุงสมชาย's bonus arc (added later) doesn't move the 50-story finish line
      if (a.stats.storyDone === all) { credit(a, 100000); feed(`🏆 ${a.name} จบเนื้อเรื่องครบทั้ง ${all} เรื่อง! รู้ความลับทั้งหมดของเมืองแล้ว`); toast(a, `🏆 จบครบทุกเรื่อง! ได้ 100,000 LC และฉายา "ผู้รู้ความลับของเมือง"`, '🏆'); }
    }
  }
  a.sd = true; town.dirty = true; markMe(a);
  send(a, { t: 'storysay', o, npc: st.npc || null, label: st.label || '', lines: st.lines || [], end, bg: st.bg });
  send(a, town.folksView(a));
}

return {
  famChanged, famMe, famOp, famShown, famWed, folkAdd, folkBday, folkDo, folkGift, folkHidden, folkLove, folkLv, folkNear, folkNm, folkOf, folkReq, folkTalk,
  folkTalkDesk, inHours, storiesView, storyAdv, storyLog, storyOf,
};
};
