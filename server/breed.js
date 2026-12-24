'use strict';
// 🥚 pet breeding (24 Dec, user-set: both parents at the full bond level, and only at ลุงทุ่ง's ranch office in town).
// Two pets → one egg in ลุงทุ่ง's incubator → 8 real hours → a pet you do not have yet, or one of the secret mixes. The parents stay yours.
// Pure rules (no sockets): index.js checks where you stand, pays and sends; public/breedview.js draws. Design: docs/design/pet_breeding.md
// a.brd = { egg: { a, b parents, t ready at, w friend's name, h the secret mix inside, p paid }, rest: { pet: until }, try: { mix: misses }, n eggs hatched }
const LV = 10;                                // both parents: the top of the bond bar
const FEE = 3000, FEE_DEAR = 10000, DEAR = 100000;   // a parent worth 100,000 LC or more = the dear fee; with a friend each pays half
const HATCH = 8 * 3600e3, REST = 20 * 3600e3; // the egg / the parents' rest: one try a day
const HIT = .35, SURE = 4;                    // a secret pair: the mix comes this often, for sure on the 4th try
const MAX_RAR = 4;                            // an ordinary pair never gives panda, cubs, dragon, unicorn
const BORN_XP = 200;                          // the baby starts at bond level 3: its parents taught it
const NEAR = 5, W = { 1: 50, 2: 25, 3: 12, 4: 5 };

// the secret mixes: parents + the riddle in the book. One counts only once D.PETS holds it (= its picture is in the game)
const MIX = {
  catbun: ['tabby', 'rabbit', 'ตัวหนึ่งร้องเหมียว ตัวหนึ่งกระโดดเก่ง'],
  woolgi: ['corgi', 'lamb', 'ก้นกลม ห่มเมฆ'],
  bunturtle: ['turtle', 'lop', 'คู่แข่งในนิทาน'],
  capyduck: ['capybara', 'duck', 'เพื่อนริมน้ำ ใจเย็นทั้งคู่'],
  pengcat: ['penguin', 'whitecat', 'ชอบปลาเหมือนกัน'],
  pandafox: ['panda', 'fox', 'ขาวดำ เจอหางไฟ'],
  buffacorn: ['buffalo', 'unicorn', 'เขาสอง บวกเขาหนึ่ง'],
  roodragon: ['rooster', 'dragon', 'ขันทีเดียวไฟลุก'],
  // the next 16: asleep until their picture is cut and their line stands in D.PETS
  hedgeshib: ['shiba', 'hedgehog', 'ข้างหน้านุ่ม ข้างหลังแหลม'],
  quackfrog: ['frog', 'duck', 'สองเสียงจากบึงเดียวกัน'],
  chickcroc: ['croc', 'chick', 'ฟันแหลม แต่ขนฟู'],
  slothtle: ['sloth', 'turtle', 'ช้ากว่านี้ไม่มีแล้ว'],
  parrotpig: ['piglet', 'parrot', 'อู๊ดที่พูดตามได้'],
  ottersquir: ['otter', 'squirrel', 'นักสะสมจากน้ำ กับนักสะสมจากต้นไม้'],
  reddeer: ['fawn', 'redpanda', 'จุดขาวบนหลัง หางเป็นวง'],
  owlcat: ['mainecoon', 'snowowl', 'ตื่นตอนกลางคืนทั้งคู่'],
  sealphant: ['babyele', 'seal', 'งวงหนึ่ง ครีบสอง'],
  paintdal: ['dalmatian', 'chameleon', 'จุดที่เปลี่ยนสีได้'],
  tigerkaew: ['bangkaew', 'tigercub', 'หมาไทยเจอเจ้าป่า'],
  cloudlion: ['lioncub', 'samoyed', 'แผงคอขาวเหมือนปุยนุ่น'],
  dragoncat: ['blackcat', 'dragon', 'เงียบเหมือนเงา ร้อนเหมือนไฟ'],
  pomcorn: ['pom', 'unicorn', 'ฟูๆ ได้กลิ่นโรงหนัง'],
  liger: ['tigercub', 'lioncub', 'สองราชาในป่าเดียว'],
  tanukoala: ['tanuki', 'koala', 'นักแปลงร่าง กับนักงีบ'],
};
const plain = p => !!p && !p.gem && !p.adm && !p.until && !p.space && !p.bred;   // sold for LC: these can be parents and come out of an ordinary egg
const lvOf = (a, id) => Math.min(LV, Math.floor((a.petBond?.[id]?.xp || 0) / 100) + 1);
const mixOf = (x, y, P) => Object.keys(MIX).find(k => P[k] && (MIX[k][0] === x && MIX[k][1] === y || MIX[k][0] === y && MIX[k][1] === x)) || '';
const own = (a, id) => (a.pets || []).includes(id);
// why this pet cannot be a parent now ('' = it can)
function no(a, id, P, t) {
  if (!own(a, id) || !P[id]) return 'none';
  if (!plain(P[id])) return 'kind';
  if (lvOf(a, id) < LV) return 'lv';
  return (a.brd?.rest?.[id] || 0) > t ? 'rest' : '';
}
const fee = (x, y, P, two) => Math.round((Math.max(P[x]?.price || 0, P[y]?.price || 0) >= DEAR ? FEE_DEAR : FEE) / (two ? 2 : 1));
// what an ordinary egg of this pair can hold for this player
const pool = (a, x, y, P) => { const top = Math.min(MAX_RAR, Math.max(P[x].rar, P[y].rar) + 1); return Object.keys(P).filter(k => plain(P[k]) && P[k].rar <= top && !own(a, k)); };
// is there anything new in it at all (asked before paying)
const worth = (a, x, y, P) => { const m = mixOf(x, y, P); return !!(m && !own(a, m)) || pool(a, x, y, P).length > 0; };
// the egg goes into the incubator: x = this player's own pet(s) that need a rest are given in `mine`
function lay(a, x, y, P, t, rnd, o = {}) {
  const b = a.brd = a.brd || {}, m = mixOf(x, y, P); let h = '';
  if (m && !own(a, m)) { const n = (b.try?.[m] || 0) + 1; b.try = { ...(b.try || {}), [m]: n }; if (n >= SURE || rnd < HIT) h = m; }
  b.egg = { a: x, b: y, t: t + (o.fast ? 3000 : HATCH), p: o.paid || 0, ...(o.w ? { w: o.w } : {}), ...(h ? { h } : {}) };
  const rest = {}; for (const [k, u] of Object.entries(b.rest || {})) if (u > t) rest[k] = u;   // (old ones are dropped here)
  if (!o.fast) for (const k of o.mine || [x, y]) rest[k] = t + REST;
  b.rest = rest; return b.egg;
}
// opens the egg: { id, mix } the new pet · { back } nothing left to hatch = the money back · near: the pair does hold a secret, not this time · null = no egg / too early
function hatch(a, P, t, rnd) {
  const b = a.brd, e = b?.egg; if (!e || e.t > t) return null;
  const m = mixOf(e.a, e.b, P); let id = e.h && P[e.h] && !own(a, e.h) ? e.h : '';
  if (!id && P[e.a] && P[e.b]) {
    const L = pool(a, e.a, e.b, P); let r = rnd * L.reduce((s, k) => s + (W[P[k].rar] || 1), 0);
    id = L.find(k => (r -= W[P[k].rar] || 1) <= 0) || L[0] || '';
  }
  b.egg = null; if (!id) return { back: e.p || 0 };
  b.n = (b.n || 0) + 1; a.pets = [...(a.pets || []), id];
  a.petBond = { ...(a.petBond || {}), [id]: { xp: Math.max(BORN_XP, a.petBond?.[id]?.xp || 0), d: a.petBond?.[id]?.d || {} } };
  if (id === m) { b.try = { ...(b.try || {}) }; delete b.try[m]; return { id, mix: 1 }; }
  return { id, ...(m && !own(a, m) ? { near: 1 } : {}) };
}
// what the player's page may know: never what is inside the egg
const view = a => { const b = a.brd, e = b?.egg; return b ? { ...(e ? { egg: { a: e.a, b: e.b, t: e.t, w: e.w || '' } } : {}), rest: b.rest || {}, n: b.n || 0 } : 0; };
// for everyone: the numbers + the book of secrets (no parents in it, only the riddle)
const book = (P, first) => ({ lv: LV, fee: FEE, dear: FEE_DEAR, top: DEAR, hatch: HATCH, near: NEAR, mix: Object.keys(MIX).filter(k => P[k]).map(k => [k, MIX[k][2], first?.[k] || '']) });
module.exports = { LV, FEE, FEE_DEAR, HATCH, REST, SURE, HIT, NEAR, BORN_XP, MIX, plain, lvOf, mixOf, no, fee, pool, worth, lay, hatch, view, book };
