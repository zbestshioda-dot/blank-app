'use strict';
// 🎬 the story of the week: what runs in town (a part, how it is joined: server/cmd.js `join`). Rules = townweek.js, the stories themselves = weekstories.js, design = docs/design/town_week.md.
// town.week = { cur: the story now, done: [{ id, at, star, n, top }] } (saved with the town) · a.wkS = a player's own part. Everything is counted here, the page only asks.
const D = require('./data'), W = require('./townweek'), LIST = require('./weekstories'), CAB = require('./cab'), SC = require('./storyscene'), ANYF = require('./anyfish')(D.ANY);
module.exports = town => {
const {
  ST, accounts, addItem, areaId, dayKey, dist, feed, hourNow, isAdmin, lk, markMe, now, online, pay, pick, send, stat, sysMail, toast,
} = town;
const worth = i => D.ITEMS[i].base || D.ITEMS[i].pr || 0, DISH = new Set(D.RECIPES.map(r => r.id)), FISH = [...D.ANY.any_fish.ids, ...D.ANY.any_sea.ids];
const PARTS = Object.keys(D.ITEMS).filter(k => D.ITEMS[k].kind === 'part' && D.ITEMS[k].pr <= 3), IDS = { fish: FISH, dish: [...DISH], wood: ['wood'], part: PARTS, ball: ['meatball'] }, ids = kind => IDS[kind];   // (parts: grey and yellow only, the rare ones stay)
const story = id => LIST.find(s => s.id === id), cur = () => town.week.cur, S = () => cur() && story(cur().id), on = () => !!cur()?.goal;
const wkBuilt = id => cur()?.id === id && cur().open ? cur() : town.week.done.find(d => d.id === id);
const PARTY = 40 * 6e4, partyOn = (t = now()) => !!cur()?.open && t < cur().open + PARTY;
const gather = t => { const c = cur(); if (!on()) return false; const T = W.times(c.from); return partyOn(t) || !c.open && t >= T.party - 10 * 6e4 && t < T.party + 6e4 && W.part(c) >= W.EASY; };
const guests = () => { const c = cur(), inv = Object.entries(c.inv).sort((a, b) => b[1] - a[1]).map(x => x[0]); return [...new Set([...inv, ...S().guests])].filter(f => town.npcs.some(n => n.fid === f)).slice(0, 8); };
let gst = null, gstAt = 0;
// a townsperson who is asked to the party: where they stand, round the front of what was built (st). null = nothing on
function wkGuest(fid) {
  const t = now(), h = cur()?.hp?.at(-1); if (h?.[0] === fid && !cur().open && t < h[1] + 12 * 6e4) { const s = ST[S().st]; return { x: s.x + 1.6, y: s.y + .9, st: s }; }   // 🧺 has just brought something: stands by it a while
  if (!gather(t)) { gst = null; return null; }
  if (!gst || t > gstAt) { gst = guests(); gstAt = t + 6e4; }
  const i = gst.indexOf(fid), s = ST[S().st]; if (i < 0) return null; const a = Math.PI * (.12 + .76 * i / Math.max(1, gst.length - 1));
  return { x: s.x + Math.cos(a) * 3, y: s.y + .4 + Math.sin(a) * 1.3, st: s };
}
const near = (a, s = S()) => { const p = s && ST[s.st]; return !!p && areaId(a) === p.area && dist(a, p) < 4; };
function weekView(a) {
  const c = cur(), t = now(), w = a.wkS, my = c ? W.mine(w, c) : null, s = S(), buy = w?.b?.[0] === dayKey() ? w.b[1] : 0, old = town.week.done.map(d => ({ id: d.id, open: d.at, star: d.star, n: d.n, top: d.top, ph: 'done', acts: (story(d.id)?.acts || []).map(x => x.t) }));   // old = what stands in town for good
  if (!c) return { t: 'week', ...(old.at(-1) || {}), old, buy };
  const T = W.times(c.from), day = dayKey(), v = [0, 0]; for (const x of Object.values(c.vote)) v[x ? 1 : 0]++;
  return { t: 'week', id: c.id, ph: !c.goal ? 'wait' : c.open ? 'open' : 'run', from: c.from, T, goal: c.goal, got: c.got, pct: Math.floor(W.part(c) * 100), day: Math.floor((t - c.from) / 864e5),
    me: my ? { r: my.r, i: my.i, n: my.n, g: my.g, fin: my.fin, bowl: my.bowl, pts: c.by[lk(a)]?.[0] || 0 } : null, room: c.goal ? Object.fromEntries(W.kinds(s).map(k => [k, W.room(s, my || {}, c, k, day)])) : null, old, buy,
    acts: c.goal ? W.acts(s, c, t).map(x => x.t) : [], seen: my?.ac || 0, ...(s.quiz && c.goal ? { who: { mine: c.who?.[lk(a)] ?? null, ...(c.open ? { n: W.guess(s, c), a: s.quiz.o.indexOf(s.quiz.a), got: my?.wr ? 1 : 0 } : {}) } } : {}),
    vote: { n: v, on: t >= T.vote && t < T.shut ? 1 : 0, mine: c.vote[lk(a)] ?? null }, open: c.open, star: c.star, party: partyOn(t) ? c.open + PARTY : 0, n: Object.keys(c.by).length, top: W.top(c), inv: Object.keys(c.inv).length,
    /* who of the townsfolk came with what was missing */ hp: (c.hp || []).map(h => [nm(h[0]), h[2], h[3], h[0]]) };
}
const show = a => { if (a.ws) send(a, weekView(a)); }, showAll = () => { for (const o of online.values()) show(o); };
let sent = '', dirty = 0;
const voted = (s, v) => s.vote.cab ? CAB.GAMES[s.vote.o[v][0]].name : D.ITEMS[s.vote.o[v][0]].name;
const nm = f => String(town.FOLK_DEF[f]?.name || '').replace(/\s*\(.*$/, '');
const save = a => { a.sd = true; town.dirty = true; town.noteAt = 0; markMe(a); };
function told(a, r) {   // a step is done: say what is next, or pay the part
  const s = S(), w = a.wkS; if (!r || r === 'more') return show(a);
  if (r === 'step') toast(a, `🎬 ${s.name} · เสร็จขั้นที่ ${w.i} แล้ว ต่อไป: ${s.roles[w.r].steps[w.i].t}`, '🎬');
  else {
    a.gems = (a.gems || 0) + s.gems; const k = s.gift, f = D.FURNITURE[k];
    if (![...(a.furniture || []), ...(a.keep || [])].some(x => String(x).split('#')[0] === k)) { if (a.hown) { a.furniture = [...(a.furniture || []), k]; town.wdAt = 0; } else a.keep = [...(a.keep || []), k]; }
    stat(a, 'weekRole'); town.joy(a, 15); toast(a, `🎬 ทำบท${s.roles[w.r].name}ครบแล้ว! ได้ 💎${s.gems} กับ${f.name} ชื่อคุณอยู่บนป้ายแล้ว`, '🎬');
    if (!isAdmin(a)) feed(`🎬 ${a.name} ทำบท${s.roles[w.r].name}ใน "${s.name}" ครบแล้ว`);
  }
  save(a); show(a);
}
// something happened in town: k = q (quest type x), eat / gift (item x), ask (townsperson x)
function wkEv(a, k, x, n = 1) {
  if (!on() || !a.wkS) return; const c = cur(), w = W.mine(a.wkS, c); if (!w || (k === 'eat' || k === 'gift') && !DISH.has(x)) return;
  const st = W.step(S(), w), r = W.did(S(), w, k, x, n); if (!r) return; if (k === 'ask') { const s = S(); if (st?.tell) toast(a, `${nm(x)}: "${s.tell[x] || s.tell['']}"`, '🕵️'); else { c.inv[x] = (c.inv[x] || 0) + 1; toast(a, `${nm(x)}: "ไปสิ! เจอกันที่${s.where}คืนวันเสาร์ทุ่มนึงนะ"`, '🏮'); } }
  a.sd = true; told(a, r);
}
function giveOp(a, m) {
  const s = S(), c = cur(), kind = String(m.k || ''); if (!on() || !W.kinds(s).includes(kind)) return; if (!near(a)) return toast(a, `ต้องมาส่งที่${s.where}`, '🏮', false);
  if (!W.mine(a.wkS, c)) return toast(a, 'เลือกบทของคุณก่อน', '🎬', false);
  const w = a.wkS, day = dayKey(), max = W.room(s, w, c, kind, day); if (!max) return toast(a, c.open || c.got[kind] >= c.goal[kind] ? 'ของชนิดนี้ครบแล้ว' : `วันนี้ส่งครบ ${W.CAP} ชิ้นแล้ว พรุ่งนี้มาใหม่นะ`, '🏮', false);
  const no = ANYF.no(m.no), L = ids(kind).filter(i => (a.inv[i] || 0) > 0 && !no.includes(i)).sort((x, y) => worth(x) - worth(y)), have = L.reduce((t, i) => t + a.inv[i], 0), n = Math.min(max, have, m.n > 0 ? Math.floor(m.n) : max);
  if (!(n > 0)) return toast(a, 'ยังไม่มีของชนิดนี้ในกระเป๋า', '🏮', false);
  let left = n; for (const i of L) { const q = Math.min(left, a.inv[i]); if (q > 0) { addItem(a, i, -q); left -= q; } if (!left) break; }   // the cheapest first
  const r = W.give(s, w, isAdmin(a) ? { ...c, got: { ...c.got }, by: {} } : c, kind, n, day, lk(a), a.name);   // an admin tries it out: nothing counts for the town
  send(a, { t: 'weekgive', k: kind, n }); save(a); told(a, r);
}
const price = (s, id, i) => Math.round(D.ITEMS[id].base * (i ? s.shop.x : s.shop.star));
const goods = (s, star) => { const o = s.vote.o.map(x => x[0]); return [o[star], ...s.shop.also, o[1 - star]]; };
function buyOp(a, m) {
  const b = wkBuilt('late'), s = story('late'); if (!b || !near(a, s)) return; if (!W.inHours(s, hourNow()) && !partyOn()) return toast(a, `รถเข็นเปิด ${s.shop.from}:00–0${s.shop.to}:00`, '🏮', false);
  const L = goods(s, b.star), i = L.indexOf(String(m.id)), day = dayKey(), w = a.wkS || (a.wkS = {}); if (i < 0) return; if (w.b?.[0] !== day) w.b = [day, 0];
  if (w.b[1] >= s.shop.max) return toast(a, `คืนนี้ป้าขายให้คนละ ${s.shop.max} อย่าง เหลือไว้ให้คนอื่นบ้างนะ`, '🏮', false); if (!pay(a, price(s, L[i], i))) return;
  w.b[1]++; addItem(a, L[i], 1); save(a); const it = D.ITEMS[L[i]]; toast(a, `ซื้อ${it.name}แล้ว อยู่ในกระเป๋า`, it.icon); show(a);
}
function weekOp(a, m) {
  const op = m.op, c = cur(), s = S();
  if (op === 'pick') { if (!on()) return; const w = W.pick(s, a.wkS, c, String(m.r)); if (!w) return toast(a, 'ทำขั้นแรกเสร็จแล้ว เปลี่ยนบทได้สัปดาห์หน้านะ', '🎬', false); if (a.wkS?.b) w.b = a.wkS.b; a.wkS = w; save(a); }
  else if (op === 'vote') { const T = c && W.times(c.from), v = m.v ? 1 : 0; if (!on() || now() < T.vote || now() >= T.shut) return toast(a, 'โหวตได้วันพุธถึงวันศุกร์', '🗳️', false); if (c.vote[lk(a)] !== undefined) return toast(a, 'โหวตไปแล้ว', '🗳️', false); c.vote[lk(a)] = v; town.dirty = true; toast(a, `โหวต${voted(s, v)}แล้ว`, '🗳️'); }
  else if (op === 'give') return giveOp(a, m);
  else if (op === 'buy') return buyOp(a, m);
  else if (op === 'act') {   // a scene of the story, seen as often as one likes
    const o = town.week.done.some(d => d.id === m.s) && story(m.s), L = o ? o.acts || [] : c?.goal ? W.acts(s, c, now()) : [], i = Math.floor(+m.i), x = L[i]; if (!x) return show(a);
    if (o) return send(a, { t: 'mscut', ss: 0, kick: o.name, ti: x.t, bg: x.bg, lines: SC.say(x.say, x.bg, nm), replay: 1, wk: o.st });
    const w = W.mine(a.wkS, c); if ((w?.ac || 0) <= i) { a.wkS = { ...(w || { id: c.id, i: 0, n: 0, ...(a.wkS?.b ? { b: a.wkS.b } : {}) }), ac: i + 1 }; save(a); }
    send(a, { t: 'mscut', ss: 0, kick: s.name, ti: x.t, bg: x.bg, lines: SC.say(x.say, x.bg, nm), replay: 1, wk: s.st }); return show(a);
  }
  else if (op === 'who') {   // the guess: may be changed until it is told
    const v = Math.floor(+m.v); if (!s?.quiz || !on() || c.open || !s.quiz.o[v]) return show(a); (c.who ||= {})[lk(a)] = v; town.dirty = true; toast(a, `ทายว่าเป็น${nm(s.quiz.o[v])}แล้ว รอเฉลยคืนวันเสาร์`, '🕵️'); wkEv(a, 'who');
  }
  else if (op === 'prize') {
    const w = W.mine(a.wkS, c); if (!s?.quiz || !c.open || c.who?.[lk(a)] !== s.quiz.o.indexOf(s.quiz.a) || w?.wr) return show(a);
    a.wkS = { ...(w || { id: c.id, i: 0, n: 0, ...(a.wkS?.b ? { b: a.wkS.b } : {}) }), wr: 1 }; a.gems = (a.gems || 0) + s.quiz.gems; save(a); toast(a, `ทายถูก! ได้ 💎${s.quiz.gems}`, '🕵️');
  }
  else if (op === 'bowl') {   // the first pot: everybody at the party, helpers until the story closes
    if (!c?.open || !near(a)) return toast(a, `ต้องมาที่${s ? s.where : 'ลานน้ำพุ'}ก่อน`, '🏮', false); const w = W.mine(a.wkS, c); if (w?.bowl) return toast(a, 'รับไปแล้ว ขอบคุณที่มานะ', '🥣', false); if (!partyOn() && !c.by[lk(a)]) return toast(a, 'หมดแล้ว แจกเฉพาะคืนงานกับคนที่มาช่วย', '🥣', false);
    a.wkS = { ...(w || { id: c.id, i: 0, n: 0, ...(a.wkS?.b ? { b: a.wkS.b } : {}) }), bowl: 1 }; const id = s.first.item || s.vote.o[c.star][0]; addItem(a, id, 1); town.joy(a, 10); save(a); toast(a, s.first.say.replace('{}', D.ITEMS[id].name), D.ITEMS[id].icon);
  }
  show(a);
}
// 🧺 a townsperson brings what is missing (W.help): the town reads who came and because of which player
const HK = { fish: ['ปลา', 'ตัว'], dish: ['อาหาร', 'จาน'], wood: ['ไม้', 'ท่อน'], part: ['ชิ้นส่วน', 'ชิ้น'], ball: ['ลูกชิ้น', 'ไม้'] };
function folkHelp(s, c, t) {
  const r = W.help(s, c, t); if (!r) return; const day = Math.floor((t + 7 * 36e5) / 864e5), A = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x) && x.folk?.[r.f] && (x.seen || []).some(d => d >= day - 6));
  const who = W.friend(c, A.map(x => [x.name, x.folk[r.f].p || 0])), a = who && A.find(x => x.name === who), things = Object.entries(r.n).map(([k, n]) => `${HK[k][0]} ${n} ${HK[k][1]}`).join(' ');
  W.helped(c, r.f, t, who, r.n); town.dirty = true;
  feed(who ? `🏮 ${nm(r.f)}เอา${things}มาช่วย "${s.name}" บอกว่ามาเพราะ ${who}` : `🏮 ${nm(r.f)}เอา${things}มาช่วย "${s.name}"`);
  if (a) sysMail(a, `${nm(r.f)}: เห็นเมืองกำลังทำ${s.thing} เลยเอา${things}ไปช่วย บอกทุกคนว่ามาเพราะคุณ งานเปิดคืนวันเสาร์ทุ่มนึง มาด้วยกันนะ`, null, nm(r.f), 'week');
  showAll();
}
// 🏮 the story makes way: the three who brought the most wear the title for 7 days
function heroes(c, t) {
  const L = W.heroes(c, l => { const o = accounts.get(l); return !!o && !isAdmin(o); }), s = story(c.id); if (!c.open || !L.length) return;
  L.forEach((l, i) => { const o = accounts.get(l); o.wkKing = [t + 7 * 864e5, i + 1]; o.sd = true; sysMail(o, `ขอบคุณที่ช่วยเมืองสร้าง "${s.name}" คุณช่วยมากเป็นอันดับ ${i + 1} ของเมือง ได้ฉายา คนปั้นเมืองอันดับ ${i + 1} ใช้ได้ 7 วัน`); if (o.ws) markMe(o); });
  feed(`🏮 คนปั้นเมืองของ "${s.name}": ${L.map(l => accounts.get(l).name).join(', ')}`); town.sendRoster();
}
const fireworks = () => { for (const o of online.values()) send(o, { t: 'fw', k: 'm', n: S()?.host || '' }); };
let fwAt = 0, sayAt = 0;
function weekTick(t = now()) {
  const wk = town.week; let c = wk.cur, over = 0;
  if (c && t >= W.ends(c)) { heroes(c, t); wk.done.push({ id: c.id, at: c.open || t, star: c.star, n: Object.keys(c.by).length, top: W.top(c) }); c = wk.cur = null; town.dirty = true; over = 1; }
  if (!c) { const s = LIST.find(x => !wk.done.some(d => d.id === x.id)); if (s) { c = wk.cur = W.fresh(s, W.startAt(t)); town.dirty = true; } if (s || over) showAll(); if (!s) return; }   // (told at once: from Thursday the next story waits for Monday, and nothing else would tell them)
  if (t < c.from) return; const s = story(c.id), T = W.times(c.from), say = (n, text) => { if (c.told >= n) return; c.told = n; town.dirty = true; if (text) feed(text); };
  if (!c.goal) { const day = Math.floor((t + 7 * 36e5) / 864e5), n = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x) && (x.seen || []).some(d => d >= day - 6)).length; c.goal = W.goal(s, n, c.from, t); town.paperAdd(`🎬 ${nm(s.who)}ขอแรงคนทั้งเมืองช่วยเปิด "${s.name}"`, ['npc:' + s.who]); say(1, `🎬 เรื่องของเมืองสัปดาห์นี้: ${s.name} เลือกบทของคุณได้ในหน้า "วันนี้"`); showAll(); }
  if (t >= T.vote && t < T.shut) say(2, `🗳️ โหวตได้แล้วถึงวันศุกร์: ${s.vote.t}`);
  if (t >= T.shut && c.told < 3) { c.star = W.winner(c); say(3, s.vote.cab ? `🗳️ ผลโหวตออกแล้ว เกมแรกของตู้คือ${voted(s, c.star)}` : `🗳️ ผลโหวตออกแล้ว จานเด่นของรถเข็นคือ${voted(s, c.star)}`); showAll(); }
  folkHelp(s, c, t);
  if (t >= T.party - 10 * 6e4 && t < T.party) say(4, `🏮 อีก 10 นาที งานเปิด "${s.name}" ที่${s.where} มาด้วยกันนะ`);
  if (W.opens(c, t)) {
    c.open = t; c.told = 9; town.dirty = true; const top = Object.entries(c.by).sort((x, y) => y[1][0] - x[1][0]).slice(0, 2).map(x => x[0]);
    feed(`🏮 "${s.name}" เปิดแล้ว! สร้างโดยคนในเมือง ${Object.keys(c.by).length} คน เจอกันที่${s.where}`); town.paperAdd(`🎬 "${s.name}" เปิดแล้ว ฝีมือคนในเมือง ${Object.keys(c.by).length} คน`, top.length ? top : ['npc:' + s.who]); fwAt = t + 10 * 6e4; fireworks(); showAll();
  } else if (t >= T.party && !c.open) say(5, `🏮 "${s.name}" ของยังไม่ครบ ช่วยกันส่งต่อได้ เปิดไม่เกินวันเสาร์หน้า`);
  if (partyOn(t)) {
    if (t >= fwAt) { fwAt = t + 10 * 6e4; fireworks(); }
    if (t >= sayAt) { sayAt = t + 11000; const L = (gst || []).map(f => town.npcs.find(n => n.fid === f)).filter(n => n && n.area === 'town' && !n.away && n.fid !== 'choei' && wkGuest(n.fid) && dist(n, wkGuest(n.fid)) < 3); if (L.length) { const n = pick(L), text = pick(s.say); for (const o of online.values()) if (areaId(o) === 'town' && dist(o, n) <= 14) send(o, { t: 'chat', id: n.id, name: n.name, text, ts: now(), npc: 1 }); } }
  }
  if (t >= dirty) { dirty = t + 4000; const k = JSON.stringify([c.got, Object.keys(c.vote).length, c.open, partyOn(t)]); if (k !== sent) { sent = k; showAll(); } }
}
setInterval(() => { try { weekTick(); } catch (e) { console.error('weekTick', e); } }, 2000).unref?.();
const wkTell = () => { const s = S(); return s ? { story: s.name, where: s.where, acts: (s.acts || []).map(x => x.d).filter(d => d !== 'open') } : {}; };   // for the letters and "what waits next" (back.js)

return {
  weekOp, weekView, wkTell, wkBuilt, wkEv, wkGuest,
};
};
