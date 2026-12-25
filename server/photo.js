'use strict';
// 📸 photographer career (17 Dec): the viewfinder mini-game, the town photo album, hire-a-photographer between players,
// and ⭐ photographer of the week. Rules only (plain functions); index.js does the toasts, sends and saving.

// the album: 16 photos in 3 sections. place = a MIS.PLACES key to stand near (free shots); when = the clock / weather it needs
const ALBUM = [
  { id: 'p_square', cat: 'place', name: 'จัตุรัสน้ำพุ', place: 'square', subj: 'couple' },
  { id: 'p_lake', cat: 'place', name: 'ทะเลสาบ', place: 'fishclub', subj: 'duck' },
  { id: 'p_temple', cat: 'place', name: 'ประตูวัด', place: 'temple', subj: 'family' },
  { id: 'p_market', cat: 'place', name: 'ตลาดกลาง', place: 'market', subj: 'dog' },
  { id: 'p_ferris', cat: 'place', name: 'ชิงช้าสวรรค์', place: 'park', subj: 'couple' },
  { id: 'p_school', cat: 'place', name: 'โรงเรียน', place: 'school', subj: 'grad' },
  { id: 'p_flower', cat: 'place', name: 'ร้านดอกไม้', place: 'flower', subj: 'cat' },
  { id: 'p_farm', cat: 'place', name: 'ฟาร์ม', place: 'farm', subj: 'rabbit' },
  { id: 't_dawn', cat: 'time', name: 'พระอาทิตย์ขึ้น', when: h => h >= 5 && h < 7, subj: 'duck' },
  { id: 't_dusk', cat: 'time', name: 'พระอาทิตย์ตก', when: h => h >= 17 && h < 19, subj: 'couple' },
  { id: 't_night', cat: 'time', name: 'เมืองยามค่ำคืน', when: h => h >= 20 || h < 4, subj: 'cat' },
  { id: 't_rain', cat: 'time', name: 'วันฝนพรำ', when: (h, rain) => rain, subj: 'dog' },
  { id: 'a_duck', cat: 'animal', name: 'เป็ดน้อย', chase: 'duck', subj: 'duck' },
  { id: 'a_rabbit', cat: 'animal', name: 'กระต่ายขาว', chase: 'rabbit', subj: 'rabbit' },
  { id: 'a_hamster', cat: 'animal', name: 'แฮมสเตอร์', chase: 'hamster', subj: 'hamster' },
  { id: 'a_cat', cat: 'animal', name: 'แมวเหมียว', place: 'pet', subj: 'cat' },
];
const CHASE = { duck: 'a_duck', chick: 'a_duck', rabbit: 'a_rabbit', lop: 'a_rabbit', hamster: 'a_hamster', tabby: 'a_cat', blackcat: 'a_cat', whitecat: 'a_cat', siamese: 'a_cat' };   // a caught runaway -> its album photo
const CATS = { place: '🏙️ สถานที่', time: '🌅 ช่วงเวลา', animal: '🐾 สัตว์' };
const BY = Object.fromEntries(ALBUM.map(x => [x.id, x]));
const SECTION_GEMS = 30, NEAR = 5, SHOT_E = 4, SHOT_PAY = 120;

// which photos can be taken where you stand (places: within NEAR of the spot; time photos: at any spot, when the hour / rain fits)
function shotsHere(pos, at, h, rain) {   // at(placeKey) -> {x,y} | null
  const near = ALBUM.filter(x => x.place && (p => p && Math.hypot(pos.x - p.x, pos.y - p.y) <= NEAR)(at(x.place)));
  if (!near.length) return [];
  return [...near, ...ALBUM.filter(x => x.when && x.when(h, rain))];
}
const daily = (a, day) => (a.phd && a.phd.d === day ? a.phd : (a.phd = { d: day, ids: [] }));
const shotToday = (a, id, day) => daily(a, day).ids.includes(id);

// the viewfinder (24 Dec): the one you photograph wanders about, stops, and now and then strikes a pose; you move the frame after it and press.
// K = where it is when: [[ms, x], …], a walk that ends where it began (round and round); C = its poses [[from, to], …] on the same clock.
// Calling it (twice at most) makes it stop and pose: its own clock stands still for CALL ms. The page works out the same thing (public/photogame.js)
const HINT = 'เลื่อนกรอบตามตัวแบบ รอตอนโพสท่าแล้วกดถ่าย';
const PACE = { duck: .26, rabbit: .42, hamster: .36, cat: .34, dog: .42, couple: .2, family: .18, grad: .22 }, CALL = 1300, CALLS = 2, POSE = 750, HIT = .22, DULL = .72;
function spec(subj, bg, r = Math.random) {
  const v = PACE[subj] || .25, x0 = .25 + r() * .5, K = [[0, x0]], C = []; let t = 0, x = x0;
  const stay = () => { const w = 1000 + r() * 700; C.push([Math.round(t + 250), Math.round(t + 250 + POSE)]); t += w; K.push([Math.round(t), x]); };
  for (let i = 0; i < 7; i++) { let to = i === 6 ? x0 : .12 + r() * .76; if (i < 6 && Math.abs(to - x) < .22) to = x > .5 ? x - .3 : x + .3; t += Math.max(250, Math.abs(to - x) / v * 1000); x = +to.toFixed(3); K.push([Math.round(t), x]); stay(); }
  return { g: 'photo', n: 3, K, C, call: CALL, calls: CALLS, subj, bg };
}
const lures = (s, L, ms = 1e9) => { const o = []; for (const v of (Array.isArray(L) ? L : []).slice(0, s.calls).map(Number)) if (Number.isFinite(v) && v >= 0 && v <= ms && (!o.length || v >= o[o.length - 1] + s.call)) o.push(v); return o; };
const clock = (s, ms, L = []) => { const T = s.K[s.K.length - 1][0]; return (ms - L.reduce((n, l) => n + Math.max(0, Math.min(s.call, ms - l)), 0)) % T; };
function xAt(s, ms, L = []) { const t = clock(s, ms, L), i = Math.max(1, s.K.findIndex(k => k[0] >= t)), [a, p] = s.K[i - 1], [b, q] = s.K[i]; return b > a ? p + (q - p) * (t - a) / (b - a) : q; }
const posing = (s, ms, L = []) => L.some(l => ms >= l + 150 && ms <= l + s.call) || (t => s.C.some(c => t >= c[0] && t <= c[1]))(clock(s, ms, L));
const shot = (s, ms, aim, L = []) => Math.min(1, Math.max(0, 1.15 - Math.abs(xAt(s, ms, L) - aim) / HIT)) * (posing(s, ms, L) ? 1 : DULL);
function judge(s, taps, ms, call) {   // taps = [ms since the viewfinder opened, where the frame was], one per shot; -> 0..1
  const t = (Array.isArray(taps) ? taps : []).slice(0, s.n).map(v => Array.isArray(v) ? v.slice(0, 2).map(Number) : [NaN]).filter(v => v.length === 2 && v.every(Number.isFinite) && v[0] >= 0 && v[0] <= ms + 500 && v[1] >= 0 && v[1] <= 1);
  if (t.length < s.n || ms < s.n * 400) return 0; const L = lures(s, call, ms + 500);
  return t.reduce((sum, v, i) => sum + shot(s, v[0], v[1] + (s.want?.[i] || 0), L), 0) / s.n;
}
// 🗒️ a customer's wish for each picture of a mission: the one in it stands in the middle, on the left or on the right
const SIDE = .05, want = r => { const L = [0, -SIDE, SIDE]; for (let i = 2; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
const stars = acc => acc >= .85 ? 3 : acc >= .6 ? 2 : acc >= .3 ? 1 : 0;

// album: keeps the best stars per photo; -> { fresh, section } (section = the category just completed)
function addPhoto(a, id, st) {
  if (!BY[id] || st < 1) return { fresh: false };
  a.alb = a.alb || {}; const fresh = !a.alb[id]; a.alb[id] = Math.max(a.alb[id] || 0, st);
  const cat = BY[id].cat, done = fresh && ALBUM.filter(x => x.cat === cat).every(x => a.alb[x.id]);
  if (done) { a.albDone = a.albDone || []; if (!a.albDone.includes(cat)) { a.albDone.push(cat); return { fresh, section: cat }; } }
  return { fresh };
}
const count = a => Object.keys(a.alb || {}).filter(k => BY[k]).length;
const nearestPlace = (pos, at) => { let best = null, bd = 1e9; for (const x of ALBUM) { const p = x.place && at(x.place); if (!p) continue; const d = Math.hypot(pos.x - p.x, pos.y - p.y); if (d < bd) { bd = d; best = x; } } return bd <= NEAR ? best : null; };

// 🤝 hire a photographer: the fee waits with the server until the photo is taken (refunded on a miss or a timeout)
const FEE_MIN = 100, FEE_MAX = 5000, HIRE_MS = 120e3, HIRE_NEAR = 6;
const feeOk = f => Number.isInteger(f) && f >= FEE_MIN && f <= FEE_MAX;
function portrait(a, by, st, t) { a.pph = [{ by, s: st, t }, ...(a.pph || [])].slice(0, 12); }

// ⭐ photographer of the week (same shape as the chef's)
function addStars(a, s, wk) { if (!a.phst || a.phst.w !== wk) a.phst = { w: wk, s: 0 }; a.phst.s += s; }
const weekStars = (a, wk) => a.phst && a.phst.w === wk ? a.phst.s : 0;
const board = (accts, wk, n = 5, face) => accts.filter(a => weekStars(a, wk) > 0).sort((x, y) => y.phst.s - x.phst.s).slice(0, n).map(a => face ? [a.name, a.phst.s, face(a)] : [a.name, a.phst.s]);
const PRIZE = [60, 30, 15];
function weekly(accts, wk) {
  const due = accts.filter(a => a.phst && !a.phst.paid && a.phst.w < wk && a.phst.s > 0); due.forEach(a => { a.phst.paid = 1; });
  return due.sort((x, y) => y.phst.s - x.phst.s).slice(0, 3).map((a, i) => ({ a, s: a.phst.s, rank: i + 1 }));
}
// what the client needs to draw the album
const pub = (at = () => null) => ({ album: ALBUM.map(({ id, cat, name, place, chase, subj }) => ({ id, cat, name, place, chase, subj, xy: place ? at(place) : null })), near: NEAR, cats: CATS, gems: SECTION_GEMS, fee: [FEE_MIN, FEE_MAX] });
module.exports = { HINT, CHASE, ALBUM, CATS, BY, SECTION_GEMS, NEAR, SHOT_E, SHOT_PAY, shotsHere, daily, shotToday, spec, xAt, posing, lures, shot, want, judge, stars, addPhoto, count, nearestPlace,
  FEE_MIN, FEE_MAX, HIRE_MS, HIRE_NEAR, feeOk, portrait, addStars, weekStars, board, PRIZE, weekly, pub };
