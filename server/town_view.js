'use strict';
// 👥 what a page is told: roster, me, world, market: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const BB = require('./board'), BF = require('./buffs'), BR = require('./breed'), CRIME = require('./crime'), CTC = require('./contacts'), D = require('./data'),
  FARM = require('./farm'), FLY = require('./fly'), FXP = require('./fxplace'), GDC = require('./gdecor'), GR = require('./gear'), HOLD = require('./hold'),
  HU = require('./homeup'), KLUN = require('./klun'), MIS = require('./missions'), MISOFF = require('./misoffer'), MONK = require('./monk'),
  NBM = require('./newbie'), NLOOK = require('./npclook'), NX = require('./nextgoal'), OB = require('./onboard'), PAY = require('./pay'),
  Passport = require('./passport'), Q = require('./quests'), QUIET = require('./quiet'), RANK = require('./rank'), RANKS = require('./ranks'),
  S3 = require('./season3'), SEAL = require('./seal'), SHD = require('./shadow'), SHOW = require('./show'), SK = require('./stocks'), STEPS = require('./steps'),
  STL = require('./stalls'), TGD = require('./tguide'), TM = require('./tomes'), UNI = require('./uni'), VIP = require('./vip'), VP = require('./vpaint'),
  WAUC = require('./wauc'), WHEEL = require('./wheel');
module.exports = town => {
const {
  AURAS, FISH_RATE, JOB_MAX, PET_LEASH, UMB, WATER_VISITS, accounts, allJobs, aqShown, aqSlots, areaId, bailCost, barView, bedSym, beds, boost, botPub, broadcast,
  byPhone, cardOn, chairs, choeiMute, coachSpd, comfort, condoUnits, ctcSee, dayKey, dayKeyAt, depressed, detView, dist, docView, drunkLv, drunkPub, dzProd, eCap,
  econView, famMe, famShown, festView, fishLv, folkArrive, furnOf, gangOf, gangView, gdirty, godInf, godLock, godSpeed, hCap, hallOf, hasUmb, hidden, holdsHome,
  hotItems, houses, inBar, inJail, isAdmin, isMod, isShut, jobCooldown, jobPay, jobTip, jobXp, kingsOf, lk, lvXp, lvl, marketPrice, mayorPerk, misDesk, misView,
  nightPass, now, npcBuyPrice, npcSellPrice, npcs, nxAt, online, orderView, orders, payOn, petBondLv, petBuff, phKing, pick, plotByArea, rkOk, rnd, rodOf, routeTo,
  sees, send, speedOf, spouseNear, stalls, stock, stockView, tenants, tier, titleOf, titleRar, tomeAt, tourSee, tradePrices, umbTick, utC, utView, wantedOf,
  waterLeft, workerOn, worth, wstockView, xpGain,
} = town;

function npcTick(dt, ps) {
  umbTick();
  for (const n of npcs) {
    if (n.worker) {
      const on = workerOn(n);
      if (on !== n.on) { n.on = on; town.npcRosterDirty = true; if (!on) { n.chase = null; n.pose = null; } }
      if (!on) continue;
      if (n.worker.job && !n.path.length) n.worker.job(n);
    }
    if (n.hold > now()) { if (n.hf) { n.hf = 0; ps.push([n.id, +n.x.toFixed(2), +n.y.toFixed(2), n.f]); } continue; }   // 💬 stands still (facing you) while someone talks to them
    if (n.sf && !n.path.length) { town.seaIdle(n, ps); continue; }   // 🐚 the four on the water (town_sea.js)
    if (n.wait > 0) { n.wait -= dt; if (n.say && Math.random() < dt / 20) n.say = null; continue; }
    if (!n.path.length) {
      if (n.pose) { n.pose = null; town.npcRosterDirty = true; }
      const goal = n.next(); n.path = goal ? routeTo(n, goal, n.area) || [] : [];
      if (!n.path.length && (n.folk || n.bot || n.kl)) { n.goingIn = null; n.gateTo = null; if (n.leaving) folkArrive(n); else if (n.bot) n.bot.to = null; }   // could not reach the door: give up (or just step outside)
      n.wait = n.path.length ? 0 : 2; if (!n.path.length) continue;
    }
    if ((n.zb || n.bot) && n.path.length > 1 && n.smooth !== n.path.length) {   // 🧟 cut the tile-by-tile zigzag into straight runs: a fast runner kept flipping left/right (looked like spinning)
      n.smooth = n.path.length; let k = 0;
      for (let j = Math.min(n.path.length - 1, 6); j > 0; j--) if (STEPS.pathClear(D, n.x, n.y, n.path[j][0], n.path[j][1])) { k = j; break; }
      if (k) { n.path.splice(0, k); n.smooth = n.path.length; }
    }
    const [tx, ty] = n.path[0], dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy), st = n.speed * dt;
    if (d <= st) {
      n.x = tx; n.y = ty; n.path.shift();
      if (!n.path.length && (n.folk || n.bot || n.kl) && folkArrive(n)) { if (n.kl) { if (n.inside) n.inside.left = Math.floor(rnd(5, 11)); else if (n.speed === KLUN.RUN) { n.runOut = [n.x, n.y - 1]; n.wait = 0; } } ps.push([n.id, +n.x.toFixed(2), +n.y.toFixed(2), n.f]); continue; }
      if (!n.path.length && !n.chase) { n.wait = n.stay(); const pose = n.worker?.pose?.(); if (pose) { n.pose = pose; n.f = 6; town.npcRosterDirty = true; } }
    } else { n.x += dx / d * st; n.y += dy / d * st; }
    if (d > 0.01) n.f = Math.round(((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4))) % 8;
    ps.push([n.id, +n.x.toFixed(2), +n.y.toFixed(2), n.f]);
  }
  if (town.npcRosterDirty) { town.npcRosterDirty = false; sendRoster(); }
  // now and then a villager near someone says something (bubble over their head)
  if (Math.random() < dt / 40) {
    const n = pick(npcs.filter(x => x.folk && !x.away)), near = n ? [...online.values()].filter(o => areaId(o) === n.area && dist(o, n) <= 14 && sees(o, n.fid)) : [];
    if (near.length) { const msg = { t: 'chat', id: n.id, name: n.name, text: pick(D.NPC_LINES), ts: now(), npc: 1 }, q = n.fid === 'choei'; near.forEach(o => send(o, q ? { ...msg, text: pick(choeiMute(o) ? QUIET.GEST : QUIET.SAY) } : msg)); }   // 🤐 ตาเฉย: gestures until you heard his first words
  }
}
const npcVisible = n => (!n.worker || n.on) && !n.away;
const npcInfo = n => (n.look && !n.zb && !n.hg && NLOOK.vary(n.look, n.id + (n.name || ''), n.g, n.name), npcInfo0(n));   // 🧑 every NPC its own hair / face / skin (server/npclook.js)
const npcInfo0 = n => n.bot ? botPub(n) : n.hg ? ({ id: n.id, npc: 1, hg: n.hg, name: n.name, c: 'none', lv: 1, dz: [], pose: null, x: n.x, y: n.y, f: n.f, title: '' }) : n.zb ? ({ id: n.id, npc: 1, zb: n.zb, name: n.name, c: 'none', lv: 1, dz: [], pose: null, x: n.x, y: n.y, f: n.f, title: '' }) : ({ id: n.id, npc: 1, ...(n.umb ? { um: 1, umb: UMB.price } : {}), ...(n.kl ? { kl: 1 } : {}), ...(n.sf ? { sf: n.sf, fc: n.fc || 0, ...(n.small ? { sm: n.small } : {}) } : {}), name: n.name, c: n.c || 'none', lv: 1, dz: [], pose: n.pose || null, g: n.g, lk: n.look, face: n.face, x: n.x, y: n.y, f: n.f, title: '',
  of: n.of || (n.c && D.CAREERS[n.c] ? n.c : ''), wk: n.worker ? 1 : 0, desc: n.worker?.desc || '', ...(n.fid ? { fid: n.fid } : {}) });
// what you are wearing: a reward outfit you picked, else your job's clothes (unless hidden)
function showOf(a) { return SHOW.view(a, outfitOf(a)); }   // what the profile shows off (nothing picked: what is in use now)
function outfitOf(a) {
  if (a.god?.cloak && isAdmin(a)) return 'admin';           // admin-only cloak + aura (god mode)
  if (CRIME.crookOf(a) && a.crook !== 2) return 'thief';   // 🦹 a crook wears the thief outfit until virtue is back to 0 (off once jail is served: crook = 2)
  if (a.outfit && (a.outfits || []).includes(a.outfit)) return a.outfit;
  if (!a.hideJob && (D.CAREERS[a.career]?.where || D.CAREERS[a.career]?.uniform)) return a.career;   // (uniform: a job with no workplace that still has its own clothes, e.g. 🔱 brahmin)
  return '';
}
function frameOf(a) { const f = D.FRAMES[a.frame]; return f && ((a.frames || []).includes(f.id) || f.locked && isAdmin(a)) ? f.id : -1; }
function pubInfo(a) {
  return { id: a.id, name: a.name, av: a.avatar, c: a.career, lv: lvl(a), dz: (a.dz || []).map(() => '🤒'),   // which disease it is: only the patient knows (a doctor reads the symptoms)
    pose: a.down ? a.down.kind : a.pose, red: CRIME.crookOf(a) ? 1 : 0, title: titleOf(a), tr: titleRar(a), mayo: mayorPerk(a) ? 1 : 0, fx: FXP.pub(a), pic: a.pic || 0, avp: a.avp || '', sad: depressed(a) ? 1 : 0, g: a.gender, lk: a.look, adm: isAdmin(a) ? 1 : 0, ap: isAdmin(a) && a.god?.plain ? 1 : 0, nn: isAdmin(a) && a.god?.noname ? 1 : 0, np: isShut(a) ? 1 : 0,
    of: outfitOf(a), og: a.outfit && outfitOf(a) === a.outfit && a.ofg && a.ofg !== a.gender ? a.ofg : '', utR: (q => q && q.stage === 'ready' && a.ut.night?.s[q.si] ? [utC().x + a.ut.night.s[q.si].x, utC().y + a.ut.night.s[q.si].y] : 0)(a.ut?.q), pp: Math.min(3, GR.level(a, 'ppe')), afk: a.afk ? 1 : 0, wd: wantedOf(a), bad: (a.virtue || 0) <= -500 ? 1 : 0, jl: inJail(a) ? 1 : 0, fn: a.fun ? `${a.fun.k}:${a.fun.slot}` : '', gk: a.pose === 'gym' && a.gym ? a.gym.k : '', fl: FLY.flying(a, isAdmin) ? 1 : 0, wg: FLY.winged(a, isAdmin) ? 1 : 0, veh: a.ride || '', vc: VP.hueOf(a), ps: a.pass || 0, pt: a.pet && (a.pets || []).includes(a.pet) ? a.pet : '', pn: a.pet ? a.pnames?.[a.pet] || '' : '', plv: a.pet && (a.pets || []).includes(a.pet) ? petBondLv(a, a.pet) : 0, pl: a.leash && a.leashOn ? 1 : 0, mc: cardOn(a) ? 1 : 0, vl: VIP.lvOf(a.paidThb), vg: VIP.glowOn(a, now()) ? 1 : 0, fc: castPub(a), farmKit: a.farmKit, ...HOLD.rosterHold(a), um: hasUmb(a) ? (a.umbc >= 0 && a.umbc < 6 ? 2 + a.umbc : 1) : 0, bl: a.balloon && (a.balloons || []).includes(a.balloon) ? a.balloon : '', au: a.aura && (a.auras || []).includes(a.aura) ? a.aura : '', dk: drunkPub(a), sg: town.barStage && town.barStage.id === a.id && town.barStage.until > now() ? town.barStage.until : 0, gg: (() => { const g = gangOf(a); return g ? [g.icon, g.name, g.color] : 0; })() };
}
// others see you fishing: 1 waiting, 2 a bite, 3 fighting a fish
const castPub = a => a.cast ? ({ wait: 1, bite: 2, fight: 3 })[a.cast.state] || 1 : 0;
// many things change the roster in one moment (a whole tick can call this dozens of times): send it at most ~4 times a second.
// (every fishing bite and title change resends the whole town to every phone: at 60 ms a busy evening was megabytes a second)
// Coalesce presence changes with the roster. Refresh only players who saved a changed number.
const changedPhones = new Set();
function presenceChanged(a) {
  if (a.phone) changedPhones.add(a.phone);
  sendRoster();
}
let rosterQ = null;
function sendRoster() { if (!rosterQ) rosterQ = setTimeout(sendRosterNow, 1000); }   // the whole online list to everyone: at most once a second (it was 4×/s in a busy town: big data + a hitch on phones)
function sendRosterNow() {
  rosterQ = null;
  const all = [...online.values()].flatMap(a => { try { return [{ ...pubInfo(a), x: a.x, y: a.y, f: a.f, _h: hidden(a) }]; } catch (e) { town.logErr('roster · ' + (a.login || a.name), e); return []; } }), npc = npcs.filter(npcVisible).map(npcInfo);
  const pub = JSON.stringify({ t: 'roster', players: all.filter(p => !p._h).concat(npc) });
  const ais = new Set([...online.values()].filter(a => a.ai).map(a => a.id)), red = p => ais.has(p.id) ? { ...p, ai: 1 } : p; let adm = '';   // 🔴 which are the town's own players: told to admins only
  for (const o of online.values()) {
    if (o.ws?.readyState !== 1) continue;
    if (changedPhones.size && o.contacts?.some(c => changedPhones.has(c.p))) o.meDirty = true;
    if (hidden(o)) o.ws.send(JSON.stringify({ t: 'roster', players: all.filter(p => !p._h || p.id === o.id).map(isAdmin(o) ? red : p => p).concat(npc) }));   // you still see yourself
    else if (ais.size && isAdmin(o)) o.ws.send(adm ||= JSON.stringify({ t: 'roster', players: all.filter(p => !p._h).map(red).concat(npc) }));
    else o.ws.send(pub);
  }
  changedPhones.clear();
}
// 💼 every job you have ever worked (XP > 0): level + rank title, best first (shown in the phone's job app)
const jobHist = a => Object.entries(a.xp || {}).filter(([c, x]) => D.CAREERS[c] && c !== 'none' && +x > 0).map(([c, x]) => { const L = lvXp(c, x); return { c, L, t: RANK.titleOf(c, RANK.held(L, a.rkOk?.[c] ?? RANK.rankOf(L))) }; }).sort((x, y) => y.L - x.L);
function jobView(a) {
  const c = a.career; if (!c || c === 'none') return null;
  if (c === 'office') { const x = a.xp.office || 0; return { L: lvl(a), cur: lvl(a) >= JOB_MAX ? 3 : +(x % 3).toFixed(4), need: 3, gain: Math.round(xpGain(lvl(a)) * 100), pay: 0 }; }
  const j = jobXp(a.xp[c] || 0); return { L: j.L, cur: +j.cur.toFixed(2), need: j.need, gain: Math.round(xpGain(j.L) * 100), pay: Math.round((jobPay(a) - 1) * 100), tool: Math.round(boost(a, c) * 100), pet: Math.round((petBuff(a).pay || 0) * 100), max: j.L >= JOB_MAX ? 1 : 0 };   // tool / pet: shown next to the level bonus (players thought upgrades did nothing)
}
// your own state: whole on login, then only the fields that changed (it was the whole thing every 2 s and on every action)
// the quiet 2 s refresh only compares the bars that drift by themselves (ME_DRIFT); every 5th one (and any markMe) compares
// everything (stringifying all ~150 fields of every player every 2 s was the biggest cost in the server loop)
const ME_DRIFT = ['spouseNear', 'energy', 'eCap', 'hunger', 'health', 'happy', 'awake', 'money', 'bank', 'loan', 'x', 'y', 'dk', 'wanted', 'wantedAt', 'jail', 'down', 'pose', 'date', 'month', 'gymT', 'bf', 'speed', 'speedBase', 'comfort', 'dz', 'craving', 'bills', 'utilOff', 'econ', 'worth', 'jobWait', 'cast'];
function meSend(a, full, drift) {
  const v = meView(a);
  if (full || !a.meSent) { a.meSent = {}; for (const k in v) a.meSent[k] = JSON.stringify(v[k]); return send(a, v); }
  const out = { t: 'me', d: 1 }; let n = 0;
  if (drift) { for (const k of ME_DRIFT) { const s = JSON.stringify(v[k]); if (s !== a.meSent[k]) { a.meSent[k] = s; out[k] = v[k] === undefined ? null : v[k]; n++; } } if (n) send(a, out); return; }
  for (const k in v) { if (k === 't') continue; const s = JSON.stringify(v[k]); if (s !== a.meSent[k]) { a.meSent[k] = s; out[k] = v[k] === undefined ? null : v[k]; n++; } }
  for (const k in a.meSent) if (!(k in v)) { delete a.meSent[k]; out[k] = null; n++; }
  if (n) send(a, out);
}
function meView(a) {
  const host = houses[plotByArea.get(areaId(a))];
  const dinedAt = host && a.hdL?.length && a.hdD === dayKey() && a.hdL.includes(lk(host)) ? host.house : -1;
  const isRider = a.career === 'rider' || allJobs(a);
  const myOrders = [...orders.values()].filter(o => o.cust === a).map(orderView);
  const jobs = isRider ? [...orders.values()].filter(o => o.state === 'open' || o.rider === a).map(o => ({ ...orderView(o), mine: o.rider === a, custId: o.cust?.id || 0, pay: Math.round(o.fee * D.RIDER.mul * (1 + [0, .1, .2, .35][tier(a, 'rider')]) * jobPay(a) + o.tip) })) : [];   // pay = what this rider really gets (the app used to show the customer's small fee)
  return {
    t: 'me', blk: (a.blk || []).map(x => accounts.get(x.l)?.name || x.n), condo: a.condo || null, gang: gangView(a), id: a.id, name: a.name, avatar: a.avatar, guest: a.guest ? 1 : 0, x: +a.x.toFixed(2), y: +a.y.toFixed(2), money: (a.money = Math.round(a.money)),   // keep money whole: a hidden .6 made "100 LC" unable to pay 100
    energy: a.energy, eCap: eCap(a), hCap: hCap(a), gymK: a.gym?.k || '', gymB: a.gymB, ranch: a.ranch || null, gymPass: a.gymPass > now() ? a.gymPass : 0, gymT: a.eB ? a.gymT || 0 : 0, hunger: a.hunger, health: a.health,
    career: a.career, licenses: a.licenses, lv: lvl(a), xp: a.xp, jx: jobView(a), jh: jobHist(a), inv: a.inv, phone: a.phone, contacts: (a.contacts || []).map(c => { const o = byPhone.get(c.p); return o && o.name !== c.n ? { ...c, n: o.name } : c; }),
    gup: a.gup || [], tools: a.tools, vipT: a.vipT || 0, gsw: a.gsw?.d === dayKey() ? a.gsw.n : 0, rnCard: a.rnCard || 0, fb: payOn() && !a.paidG && !a.guest ? PAY.FIRST_BONUS * 100 : 0, gems: a.gems || 0, s2: a.s2 || null, s3: a.s3 || null, gone: S3.goneList(a), petBond: a.petBond || {}, gemInf: godInf(a) ? 1 : 0, tid: a.tid || 0, ut: utView(a), monkD: a.career === 'monk' ? Math.floor(MONK.days(a, now(), D.DAY_MS) * 10) / 10 : 0, monkFull: a.monkFull === dayKey() ? 1 : 0, monInf: godInf(a) ? 1 : 0, vpaint: a.vpaint || {}, vehicles: a.vehicles || [], ride: a.ride || '', pass: a.pass || 0, gmail: a.gsub ? a.gmail || 'linked' : '', quick: a.quick ? 1 : 0, qid: a.quick ? a.login : undefined, hown: a.hown || null, bless: a.bless || 0, alms: a.alms ? { pts: a.alms.pts, got: a.alms.got } : null, almsDay: a.almsDay ?? -1, adLeft: town.ADS_GAME ? Math.max(0, town.ADS.daily - (a.adDay === new Date(now() + 7 * 3600e3).toISOString().slice(0, 10) ? a.adN || 0 : 0)) : 0, house: a.house, dinedAt, waterLeft: a.hwD ? waterLeft(a, dayKey()) : WATER_VISITS, furniture: a.furniture, hlv: a.hlv || 0, fpos: a.fpos || {}, yz: a.yz || [], wstock: a.career === 'merchant' ? wstockView(a) : null, stocks: a.stocks || {}, misO: misDesk(a) ? MISOFF.view(MIS.M[a.career], misDesk(a), MISOFF.first(a)) : null, docjob: a.docjob ? { dest: a.docjob.dest, pay: a.docjob.pay, lim: a.docjob.lim ? a.docjob.t + a.docjob.lim * 1000 : 0, co: a.docjob.co } : null, docO: a.career === 'office' && !a.docjob ? docView(a) : null, npcp: tradePrices(a), comfort: comfort(a), speed: speedOf(a), speedBase: BF.speed(a, now()) * dzProd(a, 'speed') * godSpeed(a) * coachSpd(a), bf: BF.view(a, now()), gpty: (g => { const v = GDC.partyPay(g, lk(a), now()); return v ? [v, g.party.until + GDC.PARTY.after] : 0; })(a.gang && gangOf(a)), rent: a.rent, houseSale: a.houseSale, houseRent: a.houseRent,
    bank: Math.floor(a.bank), loan: Math.ceil(a.loan), listings: a.listings || [], bids: a.bids || [], dz: a.dz || [], awake: Math.floor(a.awake || 0), bed: a.bed ?? -1, chair: a.chair, balloons: a.balloons || [], fortune: a.fortune?.d === dayKey() ? a.fortune : null, balloon: a.balloon || '',
    pose: a.pose, down: a.down, cast: a.cast ? { state: a.cast.state, x: a.cast.x, y: a.cast.y, fight: a.cast.state === 'fight' ? a.cast.fight : null } : null, enrolled: a.enrolled, classes: a.classes || 0,
    office: a.office ? { n: a.office.n || 0, strikes: a.office.strikes, day: a.office.day, late: a.office.late, hours: +(a.office.hours || 0).toFixed(2), closed: a.office.closed } : null,
    gender: a.gender, look: a.look, wardrobe: a.wardrobe, admin: isAdmin(a), mod: isMod(a) ? 1 : 0, god: isAdmin(a) ? (a.god || {}) : null,
    fam: famMe(a), brd: BR.view(a), mt: a.mtee && !a.mtee.end ? 't' : a.mtor?.of ? 'm' : '', seal: SEAL.mine(a, now(), isAdmin(a)), tour: tourSee(a), plk: a.plk || 0, gdn: a.gdn || 0, pk: a.pk || null, hpet: a.hpet || [], ypet: a.ypet || [], ofg: a.ofg || '', bb: BB.view(a, dayKey()), bbLeft: 864e5 - (now() + 7 * 3600e3) % 864e5, farmKit: a.farmKit || {}, gardenSeason: FARM.gardenSeason(D.dateAt(now()).month), fseed: FARM.freeLeft(a), alb: a.alb || {}, pph: a.pph || [], phKing: phKing(a) ? 1 : 0, run: !!a.run, hideSp: !!a.hideSp, married: !!a.spouse, spouseNear: spouseNear(a), rod: a.rod || 0, fishLv: fishLv(a), frec: a.fishRec || {}, fcol: a.fcol || [], rf: a.rf || null, lbc: a.lbc || {}, merit: a.merit || 0, aq: a.aq || [], aqSlots: aqSlots(a), pushN: (a.push || []).length, card: cardOn(a) ? { until: a.card.until, got: a.card.last === dayKey() ? 1 : 0 } : null, tp: !town.passOn() ? 0 : town.passTier(a) * (town.passPrem(a) ? 2 : 1) - town.passOf(a).f.length - (town.passPrem(a) ? town.passOf(a).g.length : 0), czNet: a.cz?.d === dayKey() ? a.cz.net : 0, dk: Math.round(drunkLv(a)), bar: inBar(a) ? barView() : null, tix: a.tix || 0, pyd: a.pyd || [], tg: TGD.view(a), ob: OB.view(a), nx: NX.view(a, dayKey(), nxAt), nb: a.nb ? NBM.view(a, dayKey(), dayKeyAt(a.nb.t0)) : null, lbn: a.lbn || [], lbnSeen: a.lbnSeen || 0, fishXp: a.xp?.fisher || 0, hideJob: !!a.hideJob, outfit: a.outfit || '', pets: a.pets || [], pet: a.pet || '', show: showOf(a), pnames: a.pnames || {}, leash: a.leash ? 1 : 0, leashOn: a.leashOn ? 1 : 0, leashPrice: PET_LEASH, frames: a.frames || [], frame: frameOf(a), rods: a.rods || [], rodEq: rodOf(a) ? (a.rods.includes(a.rodEq) ? a.rodEq : a.rods[0]) : '', outfits: a.outfits || [], fishdex: a.fishdex || {}, wearing: outfitOf(a),
    created: a.created || 0, licExp: a.licExp || {}, desk: a.desk ?? -1, tut: (a.tut || 0) > now() ? 1 : 0,
    mis: misView(a), misNext: a.misNext || 0,
    np: nightPass(a) ? 1 : 0, cop: [a.stats?.thieves || 0, a.stats?.dogs || 0], doc: a.stats?.treated || 0, aucS: a.aucS === dayKey() ? 1 : 0, stkP: SK.today(a, dayKey()), aucP: WAUC.todayProfit(a, dayKey()), aucCap: WAUC.DAY_CAP, auc: a.auc ? { stage: a.auc.stage, name: a.auc.name, icon: a.auc.icon, items: a.auc.items, cond: a.auc.cond, lo: a.auc.lo, hi: a.auc.hi, safe: WAUC.safe(a.auc.lo, a.auc.hi), until: a.auc.until, my: a.auc.my, bots: [...a.auc.bots.map(b => ({ name: b.name, style: b.style, sent: !!b.sent })), ...(hallOf(a.auc) ? [...town.aucHall.ppl].filter(n => n !== a.name).map(n => ({ name: n, style: '👤 ผู้เล่นจริง', sent: !!town.aucHall.bids[n], pl: 1 })) : [])], secret: a.auc.secret || 0, pend: a.auc.pend || 0, paid: a.auc.paid || 0, took: a.auc.took || 0, real: a.auc.stage === 'done' ? a.auc.real : null, result: a.auc.result || null, win: a.auc.win || null, net: a.auc.net ?? null } : null, aucNext: a.aucNext || 0,
    cook: a.cook ? { rid: a.cook.rid, hand: a.cook.hand, plated: a.cook.plated, until: a.cook.until, limit: a.cook.limit, comps: a.cook.comps.map(c => ({ ing: c.ing, ops: c.ops, k: c.k, at: c.at, t: c.t, prog: c.prog, ready: c.ready, burnt: c.burnt })) } : null,
    dogq: a.dogq ? { kind: a.dogq.kind || 'dog', stole: a.dogq.stole, dog: a.dogq.dog, name: a.dogq.name, owner: a.dogq.owner, x: a.dogq.x, y: a.dogq.y, t0: a.dogq.t0, until: a.dogq.until, hint: a.dogq.hint, hc: a.dogq.hc } : null, dogNext: a.dogNext || 0, thiefNext: a.thiefNext || 0, jgNext: a.jgNext || {}, shift: a.shift || null,
    icu: a.mis?.kind === 'icu' && a.mis.game || null, icuNext: a.icuNext || 0,
    friends: CTC.view(a, ctcSee(a)),
    happy: a.happy, umbc: a.umbc ?? -1, crook: CRIME.crookOf(a) ? 1 : 0, redeem: a.redeem ? 1 : 0, virtue: Math.max(-1000, Math.min(1000, Math.round(a.virtue || 0))), wanted: wantedOf(a), wantedAt: wantedOf(a) ? a.wantedT + ([...online.values()].some(o => o.career === 'police' && !inJail(o)) ? D.JAIL.npcMax : D.JAIL.npcAfter) : 0, wLock: godLock(a) ? 1 : 0, jail: inJail(a) ? { until: a.jail.until, s: a.jail.s, bail: bailCost(a) } : null, craving: a.craving, prayed: a.prayDay === dayKey() ? 1 : 0, bills: a.bills || [], utilOff: !!a.utilOff, home: holdsHome(a), date: D.dateAt(now()), month: D.monthIdx(now()),
    mailN: (a.mail || []).filter(x => !x.read).length, hasPic: a.pic ? 1 : 0, bio: a.bio || '', taxT: a.tax?.d === dayKey() ? { e: a.tax.e, paid: a.tax.paid } : null, fuelT: a.fuelDay?.d === dayKey() ? a.fuelDay.c : 0, econ: econView(),
    rank: a.career === 'none' ? null : (L => RANK.view(a.career, L, a.salD, dayKey(), rkOk(a, a.career, L)))(lvXp(a.career, a.xp[a.career] || 0)), arcEp: a.arcEp?.[a.career] || 0, fans: a.misFan?.[a.career] || 0, jobWait: jobCooldown(a), uniX: a.uniX || 0, uniOwed: UNI.owed(a, D.LICENSES), jobTip: a.career !== 'none' && !(a.stats?.jobDone) ? jobTip(a) : '', misAt: a.misNext || 0, misOn: a.misOn || 0, cases: a.cases || [], tome: (a.tome || []).map(n => { const T = TM.TOMES[n]; return { n, name: T.name, clue: T.clue, code: T.code }; }), tomeF: town.tomeFirst, tomeOpen: TM.open(now()), tomeAt: tomeAt(a), case: detView(a), sh: a.sh?.cur ? { ...SHD.view(a.sh.cur, a.sh.until), letter: SHD.letter(a.sh.cur) } : null, shNext: a.sh?.next || 0, shN: a.sh?.n || 0, detAt: a.detNext || 0, stats: a.stats || {}, ach: a.ach || [], luxT: a.luxT || [], title: a.title || '', kings: kingsOf(a), kpick: a.kpick || '', myOrders, jobs,
    earned: a.earned, worth: Math.round(worth(a)), eggsFound: [...new Set([...Object.keys(a.egg?.x || {}), ...Object.keys(a.eggs || {})])], ep: a.ep || { st: 0 }, quests: Q.view(a), wquests: Q.wview(a), login: town.loginView(a), passport: Passport.view(a, now()), keep: a.keep || [], box: a.box || {}, hfl: a.hfl || [], hwl: a.hwl || [], lifeGoal: a.lifeGoal || '', achGot: a.achGot || [], achReward: town.ACH_GEMS, auras: a.auras || [], aura: a.aura || '', auraDefs: AURAS, wgs: a.wgs || [], wgo: a.wgo || '', fxp: FXP.pub(a), ofx: outfitOf(a), gcn: (town.gachaOn || isAdmin(a)) && !a.guest && !a.gc?.o ? 1 : 0, gcf: (town.gachaOn || isAdmin(a)) && !a.guest && WHEEL.free(a.gc?.b, town.dayKey()) ? 1 : 0, stallTheme: a.stallTheme || 'classic', stallThemes: a.stallThemes || ['classic'], stallThemeDefs: STL.THEMES,
  };
}
// the world snapshot goes out whole only on login; after that everyone gets just the parts that changed
// (it used to be the whole thing, houses and furniture included, every second: lots of data and a hitch on phones)
// market prices drift a baht at a time every second: those go out every 15 s; new or sold listings and buy orders (best price / count) at once
const wdSent = {}; let wdBeat = 0, lbCache = null, lbAt = 0, lbcCache = {}, lbfCache = [], mkAt = 0;
function wdDelta(t) {
  const v = worldView(), out = { t: 'wd', d: 1, now: v.now }; let n = 0;
  for (const k in v) {
    if (k === 't' || k === 'now') continue;
    if (k === 'mk') { const L = JSON.stringify(Object.entries(v.mk).map(([i, x]) => x.n || x.bn ? [i, x.best, x.n, x.bp, x.bn] : 0).filter(Boolean)); if (t > mkAt || L !== wdSent.mkL) { mkAt = t + 15000; wdSent.mkL = L; const I = wdSent.mkI || (wdSent.mkI = {}), ch = {}; let c = 0; for (const i in v.mk) { const j = JSON.stringify(v.mk[i]); if (I[i] !== j) { I[i] = j; ch[i] = v.mk[i]; c++; } } if (c) { out.mkd = ch; n++; } } continue; }   // only the items whose prices changed (the whole table was ~55 KB to every player)
    const s = JSON.stringify(v[k]);
    if (s !== wdSent[k]) { wdSent[k] = s; out[k] = v[k]; n++; }   // 👥 `on` too: it was noted as sent but left out of the send, so the count on the screen stayed wrong
  }
  if (n || t > wdBeat) { wdBeat = t + 5000; broadcast(out); }
}
function worldView() {
  const t = now();
  const today = dayKey();
  if (town.plazaStatues?.day !== today || !(lbAt > t && lbCache)) {   // 🏆 ranks every 15 s (rules in server/ranks.js)
    lbAt = t + 15000;
    const held = {}; for (const r of Object.values(town.fishRecs)) if (r?.l) held[r.l] = (held[r.l] || 0) + 1;   // 🎣 town fish records each player holds
    const rows = town.people().filter(a => !isAdmin(a)).map(a => { const g = gangOf(a);
      return { name: a.name, av: a.avatar, c: a.career, w: Math.round(worth(a)), lv: a.career && D.CAREERS[a.career] ? lvl(a) : 0, x: a.xp?.[a.career] || 0, on: !!a.ws && !hidden(a), ti: titleOf(a), g: g ? { n: g.name, i: g.icon, col: g.color } : null, fr: held[lk(a)] || 0, fk: Math.max(0, ...Object.values(a.fishRec || {}).filter(v => v > 0)), a }; });
    const pick = r => rows.find(x => x.name === r.name)?.a, look = L => L.forEach((r, i) => { const a = i < 3 && pick(r); if (a) r.ch = { g: a.gender, lk: a.look, of: outfitOf(a) }; });   // 🧍 top 3 get their look for the podium
    lbCache = RANKS.rich(rows); lbfCache = RANKS.fish(rows); lbcCache = RANKS.careers(rows, c => !!D.CAREERS[c]); look(lbCache); look(lbfCache); for (const L of Object.values(lbcCache)) look(L.slice(0, 1));   // (the best of each job too: their card showed an empty scene when they were away)
    const daily = RANKS.statues(town.plazaStatues, today, lbCache);
    if (daily !== town.plazaStatues) { town.plazaStatues = daily; gdirty(); }
  }
  const lb = lbCache;
  return {
    t: 'wd', statues: town.plazaStatues, now: t, toff: D.TIME_OFF, dayMs: D.DAY_MS, ann: town.announceText, fest: festView(), on: [...online.values()].filter(o => !hidden(o) && !isAdmin(o)).length, mk: marketView(),   // on: everybody in town, the town's own players too (owner, 2 Jan), never admins; the God page counts people only (town_stats.js)
    stock: Object.fromEntries(Object.entries(stock).map(([k, v]) => [k, Math.floor(v)])),
    beds: beds.map(p => p ? [p.name, p.id, p.dz.length ? bedSym(p) : [], Math.floor(p.health), p.dz.length, p.npc ? 1 : 0, p.down ? 1 : 0, p.docFee ? [p.docFee.by, p.docFee.fee] : 0] : 0),
    houses: houses.map((h, i) => [h ? h.name : '', h ? comfort(h) : 0, h ? furnOf(h).filter(k => !h.fpos?.[k] || h.fpos[k][0]).slice(0, 800) : [], h ? h.houseSale || 0 : 0, h ? h.houseRent || 0 : 0, tenants[i] ? tenants[i].name : '', tenants[i] ? tenants[i].rent.until : 0, h ? h.fpos || {} : {}, h ? h.hlv || 0 : 0, h ? h.yz || [] : [], h ? h.ycrops || {} : {}, h?.hown ? HU.lvOf(h, D.HOME_LV) : -1, h?.hown ? h.hown.tier : 0, h ? h.id : 0, h ? h.hdeco || {} : {}, h ? aqShown(h) : [], h ? famShown(h) : 0, h?.gdn > now() ? h.gdn : 0, town.henOut(h), h?.pk?.t > now() ? h.pk.t : 0, h ? town.petsHome(h) : []]),
    chairs: chairs.map(c => c ? c.name : ''),
    condo: condoUnits.map(o => o ? [o.name, o.condo?.style || 'min', o.condo?.no || ''] : 0),
    ev: town.event ? { id: town.event.id, text: town.event.text, until: town.event.until } : null, lb, lbf: lbfCache, lbc: lbcCache, sk: stockView(), fo: town.fishOrders, hot: hotItems(), stalls: [...stalls.values()].filter(s => s.items.length > 0).map(s => ({ l: String(s.id), n: s.name, sign: s.sign, th: s.theme || 'classic', x: +s.x.toFixed(1), y: +s.y.toFixed(1), c: s.items.length })),
  };
}
function marketView() {
  const best = {};
  for (const o of accounts.values()) for (const L of o.listings || []) {
    const b = best[L.item] || (best[L.item] = { p: Infinity, n: 0 });
    b.p = Math.min(b.p, L.price); b.n += L.qty;
  }
  const bid = {}; for (const o of accounts.values()) for (const b of o.bids || []) { const x = bid[b.item] || (bid[b.item] = { p: 0, n: 0, t: 0 }); if (b.price > x.p) { x.p = b.price; x.t = 0; } if (b.price === x.p) x.t += b.qty; x.n += b.qty; }   // 📢 open buy orders
  const out = {};
  for (const k in D.ITEMS) out[k] = { npc: Math.round(npcBuyPrice({ career: '' }, k)), farm: Math.round(npcBuyPrice({ career: '' }, k, D.ITEMS[k].kind === 'fish' ? FISH_RATE : 0.5)), sell: npcSellPrice(k), ref: Math.round(marketPrice(k)), best: best[k] ? best[k].p : 0, n: best[k] ? best[k].n : 0, ...(bid[k] ? { bp: bid[k].p, bn: bid[k].n, bt: bid[k].t } : {}) };
  return out;
}

return {
  castPub, frameOf, meSend, npcTick, outfitOf, presenceChanged, pubInfo, sendRoster, showOf, wdDelta, worldView,
};
};
