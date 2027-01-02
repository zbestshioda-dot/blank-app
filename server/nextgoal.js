'use strict';
// 🪧 ป้าย 3 ทาง (22 Dec): after the five starter goals a newcomer always has one goal and picks the next one from three signs.
// Pure rules (no sockets): index.js tells what really happened, pays and sends; public/nextgoal.js draws. New players only: no a.nx = nothing shows.
// a.nx = { g goal picked ('' = none yet), p its progress, o [near, cash, new] ids on the signs, l goal done last, k goals done,
//   sh / dn times each goal was offered / done, d + n today's paid goals, ln picks per lane,
//   pop / x / idle = signs that came up by themselves / closed with ✕ / left to fold, up = up right now,
//   w goals still to come of the life picked at the start, wp LC of each (28 Dec) · q came in through ข้าม or was here before the update (signs never pop), off switched off in ⚙️, gf free piece given,
//   b lamps lit (0-4, they stay lit overnight), bd day of the last gift box, bx boxes not opened yet, bk the home piece in it, bp opened: [LC, piece, gems] }
const LANES = ['near', 'cash', 'new'];
const PAY = [50, 100, 75];                     // LC per lane: about 25 a minute (2, 4, 3 minutes), on top of what the thing itself pays
const PAID_A_DAY = 10;                         // later goals of the day still count, without the bonus
const POPS = 4, MAX_X = 2;                     // signs come up by themselves for the first 4 goals only; two ✕ = never again for this player
const TOWN = { pops: 50, share: .5 };          // closed with ✕ more than half the time, town-wide: they stop popping for everyone
const GIFTS = ['xocactus', 'cactus', 'xopot', 'rugr'];   // "decorate your home" comes with a free piece: the first one not owned yet
// 🎁 five goals light five lamps = a gift box, one a day at most. Pick 1 of 3: LC, the home piece shown (up to 1,500 LC in the shop), gems
const BOX = { need: 5, lc: 500, gem: 2 };
const DECO = ['xgnome', 'xcoatrack', 'xmagrack', 'xfan', 'xblanket', 'xbarstool', 'gtulips', 'xdlamp', 'xwclock', 'lplant', 'groses', 'xobowl', 'rugb', 'gmailbox', 'lfern', 'rmat', 'kshelf', 'gfbox', 'wmirror', 'xyoga', 'gplanter', 'xdishrack'];
const AGAIN = ['gtulips', 'groses', 'gfbox', 'gplanter'];   // owned them all: garden pieces you can have many of
const PIERS = ['pier_l1', 'pier_l2', 'pier_p', 'pier_s1', 'pier_s2'];

// ic: one of the game's pixel icons (assets/icons.json) or a picture · ev: what counts · m: minutes, about · n: how many · at: places (station ids, the nearest one is used) · can(a, c): doable right now · st: its stamp in the town book
const GOALS = {
  fish2: { ev: 'q.fish', m: 2, n: 2, at: PIERS, ic: '🐟', t: 'ตกปลาอีก 2 ตัว', h: 'ริมน้ำตรงไหนก็ได้', can: (a, c) => !c.done('fish2') && a.energy >= 15 },
  fish3: { ev: 'q.fish', m: 3, n: 3, at: PIERS, ic: '🐟', t: 'ตกปลา 3 ตัว', h: 'ลุ้นปลาแปลก ขายได้แพง', can: (a, c) => c.done('fish2') && a.energy >= 20 },
  sell: { ev: 'q.sell', m: 1, at: ['fishclub', 'fishclub2'], ic: '💰', t: 'เอาปลาไปขาย', h: 'สมาคมประมงรับซื้อทุกตัว', can: (a, c) => c.fish > 0 },
  eat: { ev: 'q.eat', m: 2, at: ['restaurant', 'bakery'], ic: '🍜', t: 'หาอะไรอร่อยๆ กิน', h: 'ร้านใกล้สุด อิ่มแล้วมีแรง', can: a => a.money >= 150 },
  chat: { ev: 'folktalk', m: 1, ic: '💬', t: 'ทักคนในเมือง', h: 'คุยสักคน ได้เพื่อนใหม่', can: (a, c) => !c.done('chat') },
  job: { ev: 'hired', m: 2, ic: 'hud/work', t: 'สมัครงานแรก', h: 'มีงานทำ ได้เงินทุกวัน', pin: 3, can: a => (a.career || 'none') === 'none' },
  work1: { ev: 'task', m: 3, ic: 'hud/work', t: 'ทำงานชิ้นแรก', h: 'รับค่าจ้างก้อนแรก', can: (a, c) => (a.career || 'none') !== 'none' && !c.done('work1') && a.energy >= 15 },
  work2: { ev: 'task', m: 5, n: 2, ic: 'hud/work', t: 'ทำงาน 2 ชิ้น', h: 'ยิ่งทำ เลเวลงานยิ่งขึ้น', can: (a, c) => (a.career || 'none') !== 'none' && c.done('work1') && a.energy >= 25 },
  favour: { ev: 'favour', m: 4, ic: '🤝', t: 'ช่วยชาวเมือง 1 คน', h: 'หาของที่เขาอยากได้ไปให้', can: (a, c) => c.favour },
  egg: { st: 'pet', ev: 'eggname', m: 1, ic: 'kit/i_egg', t: 'รับไข่สัตว์เลี้ยง', h: 'ตั้งชื่อ แล้วรอดูว่าฟักเป็นตัวอะไร', can: a => !!a.nb?.egg && !a.nb.egg.h && !a.nb.egg.n },
  home: { st: 'home', ev: 'home', m: 1, ic: '🏡', t: 'ไปดูบ้านของเรา', h: 'มีบ้านฟรีรออยู่ 1 หลัง', can: (a, c) => a.house >= 0 && !c.done('home') && !c.home },
  furn: { st: 'home', ev: 'hplace', m: 2, ic: '🪑', t: 'จัดบ้านชิ้นแรก', h: 'แถมของแต่งบ้านให้ 1 ชิ้น', can: (a, c) => a.house >= 0 && !c.done('furn') },
  story: { st: 'story', ev: 'story', m: 3, ic: 'hud/story', t: 'เรื่องลับของรถสาย 99', h: 'เนื้อเรื่องหลักของเมืองนี้', can: (a, c) => c.story },
  veg: { st: 'veg', ev: 'plant', m: 2, ic: '🌱', t: 'ปลูกผักหน้าบ้าน', h: 'มีเมล็ดให้ฟรี กลับมาเก็บไปขาย', can: (a, c) => c.veg && a.energy >= 10 },
  pray: { st: 'pray', ev: 'pray', m: 2, at: ['wat_pray'], ic: '🙏', t: 'ไหว้พระขอพร', h: 'ครั้งแรกของวันได้เงินกับแรง', can: a => a.money >= 40 },
  ride: { st: 'ride', ev: 'ride', m: 2, at: ['ride_ferris', 'ride_carousel'], ic: '🎡', t: 'เล่นเครื่องเล่นสวนสนุก', h: 'เล่นฟรี ขึ้นได้เลย', can: () => true },
  siamsi: { ev: 'siamsi', m: 2, at: ['wat_siamsi'], ic: '🎋', t: 'เสี่ยงเซียมซี', h: 'ดูดวงวันนี้ 10 LC', can: a => a.money >= 40 },
  claw: { st: 'claw', ev: 'claw', m: 2, at: ['clawst'], ic: '🧸', t: 'คีบตุ๊กตา', h: 'ลองมือ ครั้งละ 30 LC', can: a => a.money >= 100 },
  // 📔 from the town book (server/tour.js): 't.x' = its stamp was just earned
  cook: { st: 'cook', ev: 't.cook', m: 3, at: ['kitchen'], ic: '🍳', t: 'ทำกับข้าวจานแรก', h: 'ของในกระเป๋าทำได้แล้ว', can: (a, c) => c.cook },
  tarot: { st: 'tarot', ev: 't.tarot', m: 2, at: ['fortune'], ic: '🔮', t: 'ให้แม่หมอเปิดไพ่', h: 'ดูดวงวันนี้ 50 LC', can: a => a.money >= 150 },
  lotto: { st: 'lotto', ev: 't.lotto', m: 1, at: ['lotto'], ic: 'hud/money', t: 'ซื้อหวยใบแรก', h: 'ลุ้นรางวัลใหญ่ 3 ล้าน', can: a => a.money >= 400 },
  sing: { st: 'sing', ev: 't.sing', m: 2, at: ['bstage'], ic: '🎤', t: 'ร้องคาราโอเกะ', h: 'ขึ้นเวทีในบาร์ ร้องฟรี', can: () => true },
  gym: { st: 'gym', ev: 't.gym', m: 3, at: ['gym'], ic: '🏋️', t: 'ไปฟิตเนส', h: 'บัตรวันละ 150 LC แรงเกิน 100', can: a => a.money >= 500 },
};
// what each lane draws from, best first; near = the closest of everything that has a place and is not on the other two signs
const CASH = ['job', 'work1', 'favour', 'work2', 'sell'];
const NEW = ['egg', 'home', 'furn', 'story', 'veg', 'pray', 'ride', 'siamsi', 'claw', 'cook', 'tarot', 'sing', 'lotto', 'gym'];   // never tried comes before tried (c.had: it has its stamp in the town book)
const NEAR = ['fish2', 'sell', 'eat', 'chat', 'fish3', 'veg', 'pray', 'siamsi', 'ride', 'claw'];
const FIRSTS = [...NEW, 'chat', 'work1'];       // a first time only counts once, on a sign or not
const need = id => GOALS[id].n || 1;

const start = (a, c, quiet) => {
  if (a.nx) return false;
  a.nx = { g: '', p: 0, o: ['', '', ''], l: '', k: 0, sh: {}, dn: {}, d: '', n: 0, ln: [0, 0, 0], pop: 0, x: 0, idle: 0 };
  if (quiet) a.nx.q = 1;
  offer(a, c); return true;
};
// 🌱 the life picked at the very start (server/onboard.js WAYS): its goals one after the other, one sign only, before the three ways begin. a.nx.w = goals still to come, wp = LC of each
function way(a, c, ids, pay) {
  if (a.nx) return ''; start(a, c); const x = a.nx; x.sh = {}; x.w = [...ids]; x.wp = Math.round(pay / ids.length); return wayNext(a, c);   // save-ok: a record made just now, nothing to lose
}
function wayNext(a, c) {   // the next one that can be done now; '' = it is over: the three signs
  const x = a.nx; while (x.w?.length) { const id = x.w.shift(); if (doable(a, c, id)) { x.o = [id, '', '']; x.g = id; x.p = 0; return id; } }
  delete x.w; delete x.wp; offer(a, c); return '';
}
const free = (a, c) => { const x = a.nx; if (!x?.w) return false; delete x.w; delete x.wp; x.l = ''; offer(a, c); return true; };   // "something else": straight to the three signs
const doable = (a, c, id) => { try { return !!GOALS[id].can(a, { ...c, done: k => !!a.nx.dn[k] }); } catch { return false; } };
// three new signs, never more of what was just done. A goal offered or done before waits its turn, so the ones not picked come round again
// Not one whose shops are all shut now (c.shut), nor a stamp of the town book that is there already (it is stamped once, so it would never count)
function offer(a, c) {
  const x = a.nx, can = id => GOALS[id].ev !== GOALS[x.l]?.ev && doable(a, c, id) && !c.shut?.(id) && !(GOALS[id].ev.startsWith('t.') && c.had?.(id)), was = id => (x.dn[id] || 0) * 3 + Math.floor((x.sh[id] || 0) / (GOALS[id].pin || 1));
  const best = (list, used, extra = () => 0) => list.filter(id => !used.includes(id) && can(id)).map((id, i) => [was(id) + extra(id), i, id]).sort((p, q) => p[0] - q[0] || p[1] - q[1])[0]?.[2] || '';
  const cash = best(CASH, []), nu = best(NEW, [cash], id => c.had?.(id) ? 60 : 0);
  const far = id => { const d = c.dist?.(id); return d == null ? 90 : d; };
  const near = best(NEAR, [cash, nu], id => was(id) * 11 + far(id));   // one turn of waiting = 12 steps further away
  x.o = [near, cash, nu];
  for (const id of x.o) if (id) x.sh[id] = (x.sh[id] || 0) + 1;
  x.g = ''; x.p = 0; delete x.up;
}
// the player tapped sign i. A sign that can no longer be done (did it meanwhile) is swapped for a fresh set: returns ''
function pick(a, i, c) {
  const x = a.nx, id = x?.o?.[i]; if (!id) return ''; if (x.w && id === x.g) return id;
  delete x.up;
  if (id === x.g) return id;
  if (!doable(a, c, id)) { offer(a, c); return ''; }
  x.g = id; x.p = 0; x.ln[i]++; return id;
}
// something happened. No sign picked yet but this is one of the three = it was picked by doing it.
// c: a function, so the places are only measured when a goal is finished. Returns null, { id } (one step further) or { id, done, pay, k }
function ev(a, key, n, c, day) {
  const x = a.nx; if (!x) return null;
  if (!x.g && !x.off) { const id = x.o.find(q => q && GOALS[q].ev === key); if (id) { x.g = id; x.p = 0; delete x.up; } }
  const g = !x.off && GOALS[x.g];
  if (!g || g.ev !== key) { for (const id of FIRSTS) if (GOALS[id].ev === key && !x.dn[id]) x.dn[id] = 1; return null; }   // done on their own: no longer "new"
  x.p = Math.min(need(x.g), x.p + Math.max(1, Math.floor(n) || 1));
  if (x.p < need(x.g)) return { id: x.g };
  const id = x.g, lane = Math.max(0, x.o.indexOf(id));
  if (x.d !== day) { x.d = day; x.n = 0; }
  if (x.w) { const pay = x.wp; x.dn[id] = (x.dn[id] || 0) + 1; x.k++; x.l = id; const b = lamp(a, day) ? BOX.need : x.b, go = wayNext(a, c()); return { id, done: 1, pay, k: x.k, box: 0, b, go, fin: go ? 0 : 1 }; }
  const pay = x.n < PAID_A_DAY ? PAY[lane] : 0; x.n++;
  x.dn[id] = (x.dn[id] || 0) + 1; x.k++; x.l = id;
  const box = lamp(a, day); offer(a, c());
  return { id, done: 1, pay, k: x.k, box, b: box ? BOX.need : x.bd === day ? -1 : x.b };
}
// one more lamp. The fifth = a box (1); no lamps on the day of a box: the next one is for tomorrow
function lamp(a, day) {
  const x = a.nx; if (x.bd === day) return 0;
  x.b = (x.b || 0) + 1; if (x.b < BOX.need) return 0;
  x.b = 0; x.bd = day; x.bx = (x.bx || 0) + 1; if (!x.bk) x.bk = piece(a); return 1;
}
const base = k => String(k).split('#')[0];
// a piece not owned yet; the very first box shows one of the best five
function piece(a, rnd = Math.random) {
  const own = new Set([...(a.furniture || []), ...(a.keep || [])].map(base)), L = DECO.filter(k => !own.has(k)), from = !L.length ? AGAIN : a.nx.bp ? L : L.slice(0, 5);
  return from[Math.floor(rnd() * from.length)];
}
// the player took gift i (0 LC, 1 the piece, 2 gems). null = no box, or no such gift
function open(a, i) {
  const x = a.nx; if (!x?.bx || ![0, 1, 2].includes(i)) return null;
  const f = x.bk; x.bx--; x.bp = x.bp || [0, 0, 0]; x.bp[i]++; delete x.bk; if (x.bx) x.bk = piece({ ...a, keep: [...(a.keep || []), f] }); else delete x.bx;   // (two waiting: the next one shows another piece)
  return i === 0 ? { lc: BOX.lc } : i === 1 ? { furn: f } : { gem: BOX.gem };
}
const boxAuto = (a, townQuiet) => { const x = a.nx; return !!x?.bx && !x.bp && !x.off && !x.q && !townQuiet && x.x < MAX_X; };   // only the first one ever opens by itself, later ones wait in the bar
// may the signs come up by themselves now?
const auto = (a, townQuiet) => { const x = a.nx; return !!x && !x.off && !x.q && !townQuiet && x.pop < POPS && x.x < MAX_X; };
const shown = (a, townQuiet) => { if (!auto(a, townQuiet) || a.nx.up) return false; a.nx.pop++; a.nx.up = 1; return true; };
function closed(a, how) { const x = a.nx; if (!x?.up || how !== 'x' && how !== 'idle') return false; delete x.up; x[how]++; return true; }
const gift = a => { if (!a.nx || a.nx.gf) return ''; a.nx.gf = 1; return GIFTS.find(k => !(a.furniture || []).includes(k)) || ''; };   // once per player
const setOff = (a, on) => { const x = a.nx; if (!x) return false; if (on) x.off = 1; else delete x.off; delete x.up; return true; };

// what the phone gets (texts included: it draws them as they are). place: a station id → what the phone can walk to
function view(a, day, place = k => k) {
  const x = a.nx; if (!x) return null;
  const paid = x.d === day ? x.n : 0;
  const card = (id, i) => { const g = GOALS[id]; return g ? { id, i, t: g.t, h: g.h, ic: g.ic, n: need(id), m: g.m, r: x.w ? x.wp : paid < PAID_A_DAY ? PAY[i] : 0, at: (g.at || []).map(place), old: i === 2 && x.dn[id] ? 1 : 0 } : null; };
  return { g: x.g, p: x.p, k: x.k, off: x.off ? 1 : 0, q: x.q ? 1 : 0, w: x.w ? 1 : 0, o: x.o.map(card).filter(Boolean), b: x.bd === day ? -1 : x.b || 0, bn: BOX.need, bx: x.bx ? [BOX.lc, x.bk, BOX.gem] : 0 };   // b: -1 = today's box is out
}
// 📊 God page + the town-wide stop
function stats(list) {
  const L = list.filter(a => a.nx), sum = f => L.reduce((s, a) => s + (f(a.nx) || 0), 0), has = f => L.filter(a => f(a.nx)).length;
  const done = {}; for (const a of L) for (const [k, v] of Object.entries(a.nx.dn || {})) done[k] = (done[k] || 0) + v;
  return { n: L.length, pick: has(x => x.ln[0] + x.ln[1] + x.ln[2] > 0), one: has(x => x.k >= 1), four: has(x => x.k >= 4), off: has(x => x.off),
    pop: sum(x => x.pop), x: sum(x => x.x), idle: sum(x => x.idle), lanes: [0, 1, 2].map(i => sum(x => x.ln[i])), box: [0, 1, 2].map(i => sum(x => x.bp?.[i])), wait: sum(x => x.bx),
    top: Object.entries(done).filter(([k]) => GOALS[k]).sort((p, q) => q[1] - p[1]).slice(0, 6).map(([k, v]) => [GOALS[k].t, v]) };
}
const tooMany = s => s.pop >= TOWN.pops && s.x / s.pop > TOWN.share;
module.exports = { LANES, PAY, PAID_A_DAY, POPS, MAX_X, TOWN, GIFTS, BOX, DECO, AGAIN, GOALS, CASH, NEW, NEAR, need, start, way, free, offer, pick, ev, piece, open, boxAuto, auto, shown, closed, gift, setOff, view, stats, tooMany };
