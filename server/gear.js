'use strict';
// 🛠️ equipment: career tools, the pickaxe, PPE suit and fishing reel. Every piece is an inventory item `gr_<type>_<lv>` (so the
// market, mail and bag all work unchanged). Upgrades are sent to the workshop and come back after 2/6/12/24 real hours.
// +1..+3 plain (money only) · +4..+6 ⭐yellow · +7..+9 ⭐purple · +10..+12 ⭐red (need smelted ore + parts + money).
// Ore chips from the toxic forest must be smelted first (money, may fail). Parts drop from career work (own career's parts the rarest).
// Pure (no sockets/DB) so gear.test.js can run it.
const MAX = 12;
const TOOLS = {   // career id -> its tool (starter price)
  office: ['แล็ปท็อปทำงาน', '💻'], merchant: ['ตาชั่งพ่อค้า', '⚖️'], doctor: ['หูฟังแพทย์', '🩺'], police: ['วิทยุตำรวจ', '📻'],
  beggar: ['ขันขอทาน', '🥣'], monk: ['บาตรพระ', '🏺'], cashier: ['เครื่องสแกนบาร์โค้ด', '🧾'], templeboy: ['ไม้กวาดวัด', '🧹'],
  undertaker: ['ชุดพิธีศพ', '⚱️'], mechanic: ['กล่องเครื่องมือช่าง', '🧰'], thug: ['สร้อยนักเลง', '📿'], photographer: ['กล้องถ่ายรูป', '📷'],
  detective: ['แว่นขยายนักสืบ', '🔍'], courier: ['รถเข็นพัสดุ', '🛒'], chef: ['มีดเชฟ', '🔪'], bartender: ['เชคเกอร์', '🍸'],
  teacher: ['ชอล์กและไม้ชี้', '🖍️'], rancher: ['ถังนม', '🪣'], rider: ['กล่องส่งอาหาร', '📦'], brahmin: ['สายสิญจน์', '🧶'], shaman: ['หม้อยาคาถา', '🧿'],
};
const TYPES = { pick: { name: 'อีเต้อ', icon: '⛏️', price: 500, fam: 'mine', img: 1 }, ppe: { name: 'ชุด PPE', icon: '🦺', price: 800, fam: 'mine', img: 1 },
  reel: { name: 'รอกเบ็ด', icon: '🎣', price: 300, fam: 'fish', img: 1 } };
for (const [c, [name, icon]] of Object.entries(TOOLS)) TYPES[c] = { name, icon, price: 300, fam: c, career: c, img: 1 };   // every career has art in public/assets/tools/ · the starter: cheap, so a newcomer can start working
const FAMS = [...new Set(Object.values(TYPES).map(t => t.fam))];
// 🧩 each family's part picture: cell in public/assets/parts.webp (tools/build_parts.py)
const PART_ART = { chef: 0, mechanic: 1, detective: 2, bartender: 3, photographer: 4, doctor: 5, fish: 6, courier: 7, teacher: 8, police: 13, mine: 14, merchant: 15, thug: 16,
  office: 18, beggar: 19, cashier: 20, rider: 21, monk: 22, templeboy: 23, undertaker: 24, brahmin: 25, rancher: 26, shaman: 27 };   // 9 workshop, 10 farming, 11 fashion, 12 fortune, 17 temple: spare
const COLORS = { g: ['เทา', '⚪'], y: ['เหลือง', '🟡'], p: ['ม่วง', '🟣'], r: ['แดง', '🔴'] };
const PART_R = { g: 1, y: 3, p: 4, r: 5 };   // part rarity → frame color / tag on the client
const COLOR_P = [['g', .7], ['y', .2], ['p', .08], ['r', .02]];
const ORES = { cu: ['ทองแดง', '🟤', 50, .15], ag: ['เงิน', '⚪', 120, .25], au: ['ทอง', '🟡', 300, .35], di: ['เพชร', '💎', 800, .5] };   // name, icon, smelt cost, fail chance
const SMELT_N = 3;   // ore chips per smelt
const star = lv => lv >= 10 ? 'r' : lv >= 7 ? 'p' : lv >= 4 ? 'y' : '';
const STAR = { y: '⭐', p: '🌟', r: '🔥' };
const id = (t, lv) => `gr_${t}_${lv}`;
const parse = k => { const m = /^gr_([a-z]+)_(\d+)$/.exec(k || ''); return m && TYPES[m[1]] ? { t: m[1], lv: +m[2] } : null; };
const hours = to => to <= 3 ? 2 : to <= 6 ? 6 : to <= 9 ? 12 : 24;
const WORTH = [0, 0, 15000, 50000, 80000, 120000, 170000, 250000, 350000, 500000, 700000, 1000000, 1500000];   // what a level costs = what a piece counts for in the market / your wealth
const COST = WORTH;   // (+4 to +11 were cheaper 22–24 Dec; the old prices are back, user-set 24 Dec. A cancelled upgrade gives back what was really paid: gup.paid)
const money = to => COST[to] || 0;
// what going up to level `to` costs on top of the money (the family's parts + smelted ore)
function mats(t, to) {
  const f = TYPES[t].fam, P = c => `pt_${f}_${c}`;
  if (to <= 3) return {};
  if (to <= 6) return { in_cu: to - 2, [P('g')]: to - 2 };
  if (to <= 9) return { in_cu: 2, in_ag: to - 5, [P('y')]: to - 5 };
  return { in_ag: 2, in_au: to - 8, in_di: to - 9 || 1, [P('p')]: to - 8, [P('r')]: 1 };
}
// work pay / mining power / fishing luck bonus per level
const bonus = lv => lv <= 0 ? 0 : [0, 0, .04, .08, .14, .2, .26, .34, .42, .5, .62, .74, .9][Math.min(MAX, lv)];   // PPE, pickaxe, reel
// a career tool from +4 on: extra pay on top of its +3 bonus, and the work on the spot goes faster (⭐ 20%, 🌟 40%, 🔥 60%)
const extra = lv => [0, 0, 0, 0, .1, .2, .3, .38, .46, .54, .63, .72, .82][Math.max(0, Math.min(MAX, lv | 0))];
const speed = lv => lv >= 10 ? 1.6 : lv >= 7 ? 1.4 : lv >= 4 ? 1.2 : 1;

// Garden tools stay usable at their current level while the shared shop queue runs.
const farmLevels = {
  hoe: [
    { name: 'จอบเหล็ก', art: 'iron', energy: 3 },
    { name: 'จอบทอง', art: 'goldhoe', energy: 2 },
    { name: 'จอบเพชร', art: 'gemhoe', energy: 1 },
  ],
  wcan: [
    { name: 'บัวทองแดง', art: 'copper', reduction: 20 },
    { name: 'บัวทอง', art: 'goldcan', reduction: 30 },
    { name: 'บัวเพชร', art: 'gemcan', reduction: 40 },
  ],
};
const farmRecipes = [
  { price: 1000, need: { in_cu: 2 } },
  { price: 2000, need: { in_ag: 2, in_au: 1 } },
  { price: 4000, need: { in_au: 2, in_di: 1 } },
];
for (const steps of Object.values(farmLevels)) steps.forEach((step, i) => Object.assign(step, farmRecipes[i], { hours: hours(i + 2) }));
// add the generated items to the game's ITEMS table
function addItems(ITEMS, SHOP = {}, CAREERS = {}) {   // SHOP: the tool shop's own names/icons (and art in public/assets/tools/)
  for (const [k, levels] of Object.entries(farmLevels)) if (ITEMS[k]) ITEMS[k].farmLevels = levels;
  for (const [c, d] of Object.entries(SHOP)) if (TYPES[c]) Object.assign(TYPES[c], { name: d.name, icon: d.icon, img: 1 });
  for (const [t, T] of Object.entries(TYPES)) for (let lv = 1; lv <= MAX; lv++) {
    let worth = T.price; for (let k = 2; k <= lv; k++) worth += WORTH[k];
    const s = star(lv);
    ITEMS[id(t, lv)] = { name: `${T.name} +${lv}${s ? ' ' + STAR[s] : ''}`, icon: T.icon, kind: 'gear', gt: t, glv: lv, base: Math.round(worth * .6), ...(T.career && lv === 1 ? { nosell: 1 } : {}), ...(T.img ? { img: `tools/${t}${Math.min(3, lv)}` } : {}) };
  }
  for (const f of FAMS) for (const [c, [cn, ci]] of Object.entries(COLORS)) {
    const fn = TYPES[f]?.name || (f === 'mine' ? 'อุปกรณ์เหมือง' : 'อุปกรณ์ตกปลา');
    const ti = TYPES[f]?.icon || (f === 'mine' ? '⛏️' : '🎣'), job = CAREERS[f]?.name;   // 🏷️ the tool's icon sits on the part's picture, so you can tell whose it is
    ITEMS[`pt_${f}_${c}`] = { name: `ชิ้นส่วน${fn} (${cn})`, icon: ci, spr: 'pt_' + c, kind: 'part', tic: ti, ...(PART_ART[f] !== undefined ? { pa: PART_ART[f] } : {}), pr: PART_R[c], fam: f, desc: `ใช้อัปเกรด ${ti}${fn}${job ? ` ของอาชีพ${job}` : ''} (ที่ 🛠️ ร้านอุปกรณ์${f === 'mine' ? ' / 🔨 โรงช่างคราฟ' : ''})`, base: [40, 150, 500, 1500]['gypr'.indexOf(c)] };
  }
  for (const [o, [n, ic, cost]] of Object.entries(ORES)) {
    ITEMS['or_' + o] = { name: `เศษแร่${n}`, icon: ic, spr: 'or_' + o, kind: 'mat', base: Math.round(cost / 3) };
    ITEMS['in_' + o] = { name: `แร่${n}ถลุงแล้ว`, icon: ic, spr: 'in_' + o, kind: 'mat', base: Math.round((SMELT_N * Math.round(cost / 3) + cost / (1 - ORES[o][3])) * 1.2) };   // 20% over what it costs to make (cost*2 made gold/diamond smelting a loss)
  }
}
const inv = (a, k) => a.inv?.[k] || 0;
const add = (a, k, n) => { a.inv[k] = (a.inv[k] || 0) + n; if (a.inv[k] <= 0) delete a.inv[k]; };
// the best level of a type in the bag (0 = none)
function best(a, t) { let b = 0; for (const k in a.inv || {}) { const p = parse(k); if (p && p.t === t && p.lv > b) b = p.lv; } return b; }
// 🔧 the level you WORK with: while a piece is away being upgraded the shop lends you one of the level it had (you used to work with 0% for 2–24 hours)
const level = (a, t) => Math.max(best(a, t), ...(a.gup || []).filter(u => u.t === t).map(u => u.to - 1));
const hasTool = (a, c) => !TYPES[c] || best(a, c) > 0 || (a.gup || []).some(u => u.t === c);   // a piece away being upgraded still counts (you can still apply/work)

function buy(a, t) {
  const T = TYPES[t]; if (!T) return { ok: false, msg: 'ไม่มีอุปกรณ์นี้' };
  if ((a.money || 0) < T.price) return { ok: false, msg: `เงินไม่พอ ต้องใช้ ${T.price} LC` };
  a.money -= T.price; add(a, id(t, 1), 1);
  return { ok: true, msg: `ได้ ${T.icon}${T.name} +1 แล้ว`, cost: T.price };
}
// send one piece to the workshop: everything is paid now, it comes back a level higher after the wait
function send(a, k, t0 = Date.now()) {
  const farm = /^farm_(hoe|wcan)_([1-3])$/.exec(k);
  const p = farm ? { t: farm[1], lv: +farm[2] - 1 } : parse(k);
  if (!p || inv(a, farm ? p.t : k) < 1) return { ok: false, msg: 'ไม่มีอุปกรณ์ชิ้นนี้' };
  if (farm && (p.lv !== (a.farmKit?.[p.t] || 0) || a.gup?.some(u => u.t === p.t))) return { ok: false, msg: 'ขั้นไม่ตรงหรือกำลังอัปเกรดอยู่' };
  if (p.lv >= MAX) return { ok: false, msg: 'อัปเกรดเต็มแล้ว' };
  if ((a.gup || []).length >= 3) return { ok: false, msg: 'ส่งอัปเกรดพร้อมกันได้ไม่เกิน 3 ชิ้น' };
  const to = p.lv + 1, step = farm && farmLevels[p.t][p.lv];
  const cost = step ? step.price : money(to), need = step ? step.need : mats(p.t, to);
  const miss = Object.entries(need).filter(([m, q]) => inv(a, m) < q);
  if ((a.money || 0) < cost || miss.length) return { ok: false, msg: 'ของไม่พอ', cost, need };
  a.money -= cost; if (!step) add(a, k, -1); for (const [m, q] of Object.entries(need)) add(a, m, -q);
  const wait = step ? step.hours : hours(to);
  const job = { t: p.t, to, done: t0 + wait * 36e5, paid: cost };
  if (step) job.farmMats = { ...need };
  a.gup = [...(a.gup || []), job];
  const name = step ? step.name : TYPES[p.t].name + ' +' + to;
  return { ok: true, msg: `ส่งอัปเกรดเป็น ${name} แล้ว รอ ${wait} ชม.`, cost };
}
// changed your mind (wrong tap): the piece, money and materials all come back
function cancel(a, i, t0 = Date.now()) {
  const u = (a.gup || [])[i]; if (!u || u.done <= t0) return { ok: false, msg: 'ไม่มีงานอัปเกรดนี้' };
  a.gup = a.gup.filter((_, j) => j !== i);
  const back = u.paid ?? WORTH[u.to];   // sent before the 22 Dec price cut: the old price comes back
  a.money = (a.money || 0) + back;
  if (!u.farmMats) add(a, id(u.t, u.to - 1), 1);
  for (const [m, q] of Object.entries(u.farmMats || mats(u.t, u.to))) add(a, m, q);
  return { ok: true, msg: `ยกเลิกอัปเกรด ${u.farmMats ? farmLevels[u.t][u.to - 1].name : TYPES[u.t].name} แล้ว คืนของและเงินครบ`, cost: back };
}
function claim(a, t0 = Date.now()) {
  const done = (a.gup || []).filter(u => u.done <= t0); if (!done.length) return [];
  a.gup = a.gup.filter(u => u.done > t0);
  for (const u of done) {
    if (u.farmMats) a.farmKit = { ...a.farmKit, [u.t]: u.to };
    else add(a, id(u.t, u.to), 1);
  }
  return done;
}
function smelt(a, o, rnd = Math.random) {
  const O = ORES[o]; if (!O) return { ok: false, msg: 'ไม่มีแร่นี้' };
  if (inv(a, 'or_' + o) < SMELT_N) return { ok: false, msg: `ต้องมีเศษแร่${O[0]} ${SMELT_N} ชิ้น` };
  if ((a.money || 0) < O[2]) return { ok: false, msg: `เงินไม่พอ ค่าถลุง ${O[2]} LC` };
  a.money -= O[2]; add(a, 'or_' + o, -SMELT_N);
  if (rnd() < O[3]) return { ok: true, fail: true, msg: `🔥 ถลุงแร่${O[0]}ล้มเหลว! เศษแร่ไหม้หมด`, cost: O[2] };
  add(a, 'in_' + o, 1); return { ok: true, msg: `ได้ ${O[1]}แร่${O[0]}ถลุงแล้ว x1`, cost: O[2] };
}
const color = r => { let x = r; for (const [c, p] of COLOR_P) if ((x -= p) < 0) return c; return 'g'; };
// a career's work dropped a part? 10% of the time your own career's, the rest any other career's (so most still come from the market;
// own was weight 1 vs 3 each for 18 others = 1.8%: a +4 needed ~1,600 rounds of your own work)
const OWN_SHARE = .1;
function workDrop(a, c, n = 1, rnd = Math.random) {
  if (rnd() >= Math.min(.5, .1 * n)) return null;
  const fams = Object.keys(TOOLS).filter(f => f !== 'brahmin' && f !== 'shaman'), others = fams.filter(f => f !== c).length;
  const w = fams.map(f => f === c ? others * OWN_SHARE / (1 - OWN_SHARE) : 1);
  let x = rnd() * w.reduce((s, v) => s + v, 0), f = fams[0];
  for (let i = 0; i < fams.length; i++) if ((x -= w[i]) < 0) { f = fams[i]; break; }
  const k = `pt_${f}_${color(rnd())}`; add(a, k, 1); return k;
}
// fishing: jobless anglers get any career's part, everyone else reel parts
function fishDrop(a, rnd = Math.random) {
  if (rnd() >= .12) return null;
  const fams = Object.keys(TOOLS), f = !a.career || a.career === 'none' ? fams[Math.floor(rnd() * fams.length) % fams.length] : 'fish';
  const k = `pt_${f}_${color(rnd())}`; add(a, k, 1); return k;
}
// 🔁 parts of other jobs → parts of your own job, same colour, SWAP_N for one + a fee twice the part's price (dearer than buying from a player on purpose).
// give = { part id: how many }, 4–40 pieces in fours
const SWAP_N = 4, SWAP_MAX = 40, SWAP_FEE = { g: 80, y: 300, p: 1000, r: 3000 };
const swapTo = a => TOOLS[a.career] ? a.career : 'fish';   // no job: reel parts
function swap(a, give) {
  const L = give && typeof give === 'object' ? Object.entries(give) : [], t = swapTo(a), no = msg => ({ ok: false, msg });
  let c = '', sum = 0;
  for (const [k, n] of L) {
    const m = /^pt_([a-z]+)_([gypr])$/.exec(k);
    if (!m || !FAMS.includes(m[1]) || !Number.isInteger(n) || n < 1) return no('เลือกชิ้นส่วนใหม่อีกครั้ง');
    if (m[1] === t) return no('ชิ้นนี้เป็นของอาชีพคุณอยู่แล้ว');
    if (c && c !== m[2]) return no('ต้องเป็นชิ้นส่วนสีเดียวกัน');
    if (inv(a, k) < n) return no('ชิ้นส่วนในกระเป๋าไม่พอ');
    c = m[2]; sum += n;
  }
  if (!sum || sum % SWAP_N || sum > SWAP_MAX) return no(`ใส่ชิ้นส่วนให้ครบทีละ ${SWAP_N} ชิ้น`);
  const n = sum / SWAP_N, cost = n * SWAP_FEE[c];
  if ((a.money || 0) < cost) return no(`เงินไม่พอ ค่าแลก ${cost} LC`);
  a.money -= cost; for (const [k, q] of L) add(a, k, -q);
  const id = `pt_${t}_${c}`; add(a, id, n);
  return { ok: true, id, n, cost };
}
const view = a => ({ gup: a.gup || [] });
// 🎁 the starter tool of every career (+1) the player does not have yet; returns how many were given
function giveAll(a) { let n = 0; for (const [t, T] of Object.entries(TYPES)) if (T.career && !hasTool(a, t)) { add(a, id(t, 1), 1); n++; } return n; }
module.exports = { extra, speed, level, MAX, TYPES, TOOLS, FAMS, COLORS, ORES, SMELT_N, STAR, star, id, parse, hours, money, mats, bonus, addItems, best, hasTool, giveAll, buy, send, cancel, claim, smelt, SWAP_N, SWAP_MAX, SWAP_FEE, swapTo, swap, workDrop, fishDrop, color, view };
