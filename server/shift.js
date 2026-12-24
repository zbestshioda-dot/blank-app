'use strict';
// 🕒 a work shift (24 Dec): a minute and a half (user 24 Dec: three were too long) at your own workplace, the customers come to you. Design: docs/design/shift.md
// Rules only (plain functions): who comes and what is right, points, grade, pay, helpers bought once, records. server/index.js does the sending, toasts and saving.
const CAR = { police: 'police', chef: 'chef', mech: 'mechanic', doctor: 'doctor', cashier: 'cashier', bartender: 'bartender', teacher: 'teacher', detective: 'detective', rider: 'rider', rancher: 'rancher', photographer: 'photographer', merchant: 'merchant', undertaker: 'undertaker', courier: 'courier', office: 'office', beggar: 'beggar', thug: 'thug', templeboy: 'templeboy', monk: 'monk', brahmin: 'brahmin', shaman: 'shaman' }, KIND = Object.fromEntries(Object.entries(CAR).map(([k, c]) => [c, k]));
const PLACE = { brahmin: 'wat_pray', shaman: 'fortune' }, placeOf = car => PLACE[car] || 'staff_' + car;   // the two secret jobs have nobody at a desk: the temple hall, the fortune teller's tent
const MS = 90e3, RUSH = 15e3, RUSH_X = 1.5, CD = 8, ENERGY = 5;          // the last 15 seconds count one and a half
const PAY = { S: 600, A: 500, B: 425, C: 350 }, MUL = { doctor: 1.2, bartender: 1.1 };    // a full shift at Lv.1: never less a minute than the walking missions (shift.test.js tells)
const CUT = { S: 1.3, A: 1, B: .65, C: .3 }, PAR = { police: 320, chef: 320, mech: 215, doctor: 410, cashier: 150, bartender: 210, teacher: 675, detective: 140, rider: 105, rancher: 250, photographer: 160, merchant: 200, undertaker: 320, courier: 600, office: 600, beggar: 425, thug: 700, templeboy: 900, monk: 750, brahmin: 440, shaman: 360 };   // points for an A: between a first try and a usual player (tools/shift_bot.js, 24 Dec: slow 434 556 332 563, ok 850 723 521 1081)
const PACE = { police: 1100, chef: 1500, mech: 1500, doctor: 1100, cashier: 1300, bartender: 1500, teacher: 1000, detective: 2500, rider: 2600, rancher: 1700, photographer: 2000, merchant: 1500, undertaker: 1200, courier: 1600, office: 1500, beggar: 1500, thug: 1100, templeboy: 1450, monk: 965, brahmin: 1100, shaman: 1500 };        // nobody finishes customers faster than this, on average (24 Dec: a doctor with every helper healed 76 in a row at 2.2 s each, right at the old limit)
const PH = [[0, 18, 40, 65], [0, 14, 33, 55], [0, 10, 24, 42]];           // when each of the four steps begins (s): sooner with a higher job level
const tier = lv => lv >= 25 ? 2 : lv >= 10 ? 1 : 0;
// helpers: bought in order, once, for good. 1 = patient customers, 2 = a better tool, 3 = a hint
const UP = [5000, 20000, 60000];

const pick = (r, a) => a[Math.floor(r() * a.length)], rint = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const shuffle = (r, xs) => { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 👮 the checkpoint: what can be wrong grows with every step
const BAD = ['photo', 'date', 'bag', 'want'], ILLEGAL = ['crowbar', 'mask', 'picks', 'loot'], LEGAL = ['bread', 'coffee', 'water', 'tomato', 'carrot', 'corn', 'umbrella', 'strawberry'];
const NAMES = { m: ['สมชาย', 'วิทยา', 'ธนา', 'ก้อง', 'ประเสริฐ', 'อาทิตย์', 'ชัยวัฒน์', 'นที', 'ภูมิ', 'สุรชัย', 'เอกชัย', 'ปกรณ์'], f: ['สมหญิง', 'มาลี', 'กานดา', 'พิมพ์', 'วารี', 'อรทัย', 'ดวงใจ', 'รัตนา', 'ชมพู่', 'นภา', 'สุดา', 'จันทร์'] };
function police(r, ph, q, X) {
  const g = r() < .5 ? 'm' : 'f', bad = r() < .52 ? (ph && r() < .4 ? BAD[ph] : pick(r, BAD.slice(0, ph + 1))) : '', day = X.today[0] + X.today[1] * 30;
  const d = bad === 'date' ? day - rint(r, 1, ph > 1 ? 12 : X.today[0] - 1) : day + rint(r, ph > 1 ? 0 : 3, 60), o = { s: 'v' + q, g, n: pick(r, NAMES[g]), d: [(d - 1) % 30 + 1, Math.floor((d - 1) / 30)], a: bad || 'ok' };
  if (bad === 'want') { o.s = X.want.s; o.g = X.want.g; o.n = pick(r, NAMES[o.g]); }
  if (bad === 'photo') o.v = ph > 1 && r() < .6 ? 1 : 2;   // how different the face on the card is: 2 = hair and colour, 1 = only one of them
  if (ph > 1 || bad === 'bag') { o.b = shuffle(r, LEGAL).slice(0, 3); if (bad === 'bag') o.b[rint(r, 0, 2)] = pick(r, ILLEGAL); }
  return o;
}
// 👨‍🍳 the kitchen: four dishes tonight, each made in its own way; none is the beginning of another
const DISH = { pan: ['omelet', 'pork_rice', 'kaprao_moo'], pot: ['pumpkin_soup', 'tomyum', 'corn_soup', 'durian_sweet'], grill: ['grilled_fish', 'steak', 'beef_salad'], mortar: ['carrot_salad', 'melon_smoothie', 'berry_pudding'] };   // (only dishes with a picture of their own)
const LIKE = [['catfish', 'tilapia']];   // two fish that look the same on a button: never both in one evening (24 Dec bug: tom yum always became grilled fish)
const HEAT = { pan: 4, pot: 6, grill: 5, mortar: 3 };
function menu(r, R) {   // [{ id, in: [...], by, sec }], the two easiest first
  const need = id => Object.keys(R.find(x => x.id === id).in), clash = (a, b) => a.every(i => b.includes(i)) || b.every(i => a.includes(i)) || LIKE.some(([p, q]) => a.includes(p) && b.includes(q) || a.includes(q) && b.includes(p));
  for (let n = 0; ; n++) {
    const L = Object.keys(DISH).map(by => { const id = pick(r, DISH[by]); return { id, in: need(id), by, sec: HEAT[by] }; });
    if (n > 200 || new Set(L.flatMap(d => d.in)).size <= 8 && !L.some((a, i) => L.some((b, j) => i < j && clash(a.in, b.in)))) return L.sort((a, b) => a.in.length - b.in.length);
  }
}
const chef = (r, ph, q, X) => { const L = X.menu.slice(0, Math.min(4, ph + 2)).map(d => d.id).filter((d, i, a) => a.length < 3 || d !== X.last); return { s: 'g' + q, g: r() < .5 ? 'm' : 'f', a: X.last = pick(r, L) }; };   // (never the same order twice running)
// 🔧 the garage: what the driver says is a clue, not the answer
const PARTS = ['tyre', 'batt', 'oil', 'bulb', 'cool', 'brake', 'plug', 'belt', 'wiper'], CARS = ['sedan', 'pickup', 'mini', 'van', 'suv', 'taxi', 'kei', 'jag'];
function mech(r, ph, q) { const pool = PARTS.slice(0, [4, 6, 9, 9][ph]), L = shuffle(r, pool).slice(0, ph > 1 && r() < .35 ? 2 : 1); return { s: 'd' + q, g: r() < .5 ? 'm' : 'f', car: pick(r, CARS), y: rint(r, 0, 1), a: L.join('+') }; }
// 🩺 the clinic: the cure → what the patient says: clear words first, then vague ones (another illness starts the same way: examine first)
const ILL = { fever: ['cold', 'hot'], antiviral: ['flu', 'hot'], iv: ['dry', 'dizzy', 'belly'], sleep: ['tired', 'dizzy'], salt: ['tummy', 'belly'], bandage: ['cut'] };
function doctor(r, ph, q) { const a = pick(r, Object.keys(ILL)), sev = r() < [.12, .25, .35, .4][ph] ? 3 : r() < .45 ? 2 : 1; return { s: 'p' + q, g: r() < .5 ? 'm' : 'f', a, sev, w: ILL[a][1] && r() < [0, .45, .65, .75][ph] ? pick(r, ILL[a].slice(1)) : ILL[a][0] }; }

// 🧾 the till: goods to scan (fruit is weighed first), sometimes a coupon, then the right change
const GOODS = { water: 10, soda: 15, icecream: 15, snack: 20, coffee: 20, bread: 25, popcorn: 30, thaitea: 35, bento: 45 }, WEIGH = ['tomato', 'carrot', 'corn', 'strawberry', 'pumpkin', 'watermelon'], CASH = [500, 100, 20, 10, 5];
const coins = n => CASH.reduce((k, c) => { const q = Math.floor(n / c); n -= q * c; return k + q; }, 0);   // how many notes and coins the change takes
function cashier(r, ph, q) {
  for (;;) {
    const n = [rint(r, 1, 2), rint(r, 2, 3), 3, rint(r, 3, 4)][ph], w = ph ? Math.min(n - 1, r() < .75 ? rint(r, 1, ph > 1 ? 2 : 1) : 0) : 0, it = shuffle(r, [...shuffle(r, Object.keys(GOODS)).slice(0, n - w).map(id => [id, GOODS[id]]), ...shuffle(r, WEIGH).slice(0, w).map(id => [id, rint(r, 3, 12) * 5, 1])]);
    const sum = it.reduce((t, x) => t + x[1], 0), cp = ph > 1 && r() < .55 ? pick(r, [5, 10, 20]) : 0, t = sum - cp, note = t < 100 && (!ph || r() < .7) ? 100 : t < 200 && ph && r() < .4 ? 200 : 500, odd = ph > 1 && r() < .35 && t % 20 ? t % 20 : 0, back = note + odd - t;   // (odd = small coins on top, so that the change comes out round)
    if (t > 0 && back > 0 && coins(back) <= 6) return { s: 'c' + q, g: r() < .5 ? 'm' : 'f', it, cp, cash: note + odd, a: String(back) };
  }
}
// 🍸 the bar: a glass and a taste, never the name of a drink; sour things and milk do not go together
const GLASS = ['tall', 'stem', 'mug'], MIX = ['ice', 'lemon', 'soda', 'syrup', 'mint', 'milk', 'fruit', 'cocoa'], SOUR = ['lemon', 'soda', 'mint'], CREAM = ['milk', 'cocoa'];
function bartender(r, ph, q) {
  for (;;) {
    const L = shuffle(r, MIX), n = ph ? 3 : 2, a = L.slice(0, n); if (a.some(x => SOUR.includes(x)) && a.some(x => CREAM.includes(x)) || a.every(x => ['ice', 'mint', 'fruit'].includes(x))) continue;
    return { s: 'b' + q, g: r() < .5 ? 'm' : 'f', gl: pick(r, GLASS), mx: a, y: a.map(() => ph && r() < .5 ? 1 : 0), sh: ph > 1 && r() < .45 ? 1 : 0, not: ph > 2 && r() < .45 ? L[n] : '', a: a.slice().sort().join('+') };
  }
}
// 👩‍🏫 the classroom: hands up and homework want an answer; a nap or a toy only wants a tap, but nobody says so
const TOYS = ['comic', 'plane', 'game'], ASK = 16;   // ASK = how many questions the page has (CR_ASK in public/shiftteacher.js; the first answer is the right one)
function sum(r, ph) {
  const k = rint(r, 0, ph ? 2 : 1), a = k === 2 ? rint(r, 2, ph > 1 ? 12 : 9) : rint(r, 3, ph > 1 ? 60 : 15), b = k === 2 ? rint(r, 3, 9) : rint(r, 2, ph > 1 ? 30 : 9);
  return k === 2 ? [`${a} x ${b}`, a * b] : k ? [`${a + b} - ${b}`, a] : [`${a} + ${b}`, a + b];
}
const near = (r, v) => { for (;;) { const w = v + pick(r, [-10, -2, -1, 1, 2, 10]); if (w > 0) return w; } };
function teacher(r, ph, q, X) {
  const o = { s: 't' + q, g: 'm' }, z = r(), k = o.k = z < .36 ? 'hand' : z < .6 && ph ? 'home' : z < .8 ? 'nap' : 'toy';
  if (k === 'nap') return { ...o, a: 'wake' }; if (k === 'toy') return { ...o, o: pick(r, TOYS), a: 'take' }; o.sev = 3;
  if (k === 'home') { const n = ph > 1 ? 3 : 2, bad = r() < .5 ? rint(r, 0, n - 1) : -1; o.ln = Array.from({ length: n }, (_, i) => { const [t, v] = sum(r, ph); return [t, i === bad ? near(r, v) : v, i === bad ? 1 : 0]; }); return { ...o, a: bad < 0 ? 'ok' : 'no' }; }
  if (r() < .5) { X.ask = X.ask?.length ? X.ask : shuffle(r, Array.from({ length: ASK }, (_, i) => i)); return { ...o, q: X.ask.pop(), op: shuffle(r, [0, 1, 2]), a: '0' }; }
  const [t, v] = sum(r, ph), op = new Set([v]); while (op.size < 3) op.add(near(r, v)); return { ...o, m: t, op: shuffle(r, [...op]), a: String(v) };
}

// 🔍 the interview room: what lies on the table tells a time, a place, a name; one sentence does not agree with it. v = which of three (words: DT_E in public/shiftdetective.js)
const EVID = ['ebus', 'eshoe', 'eumb', 'erec', 'ekey', 'ewatch', 'eglove', 'ephone', 'ecup', 'ephoto', 'epill', 'emovie'];
function detective(r, ph, q) {   // say = the sentences [piece, what is said], ev = the table [piece, what it shows]; exactly one sentence is a lie
  const n = ph > 1 ? 4 : 3, m = n + [0, 1, 1, 2][ph], L = shuffle(r, EVID).slice(0, m), v = L.map(() => rint(r, 0, 2)), bad = rint(r, 0, n - 1);
  return { s: 's' + Math.floor(q / 3), g: 'm', sev: 3, say: L.slice(0, n).map((e, i) => [e, i === bad ? (v[i] + rint(r, 1, 2)) % 3 : v[i]]), ev: shuffle(r, L.map((e, i) => [e, v[i]])), a: L[bad] + '+' + bad };
}
// 🛵 the road: what to pick up and which house it goes to
const FOOD = ['fbag', 'fbox', 'fcup', 'fparc'], HOUSE = ['red', 'blue', 'green', 'gold'];
const rider = (r, ph, q, X) => ({ s: 'r' + q, g: 'm', f: pick(r, FOOD), a: X.last = pick(r, HOUSE.filter(h => h !== X.last)) });
// 🐄 the pasture: which animal goes into which pen (X.pens, left to right); a wolf wants to be chased away
const HERD = ['cow', 'sheep', 'chicken'];
const rancher = (r, ph, q) => { const k = ph && q % 100 % (ph > 1 ? 6 : 9) === 4 ? 'wolf' : pick(r, HERD); return { s: 'a' + q, g: 'm', k, a: k }; };

// 📷 the studio: how many stand there and what they came for; the thing they hold is the answer, the right moment is up to the page
const PROP = ['gradcap', 'bouquet', 'cake', 'phat'];
const photographer = (r, ph, q, X) => ({ s: 'h' + q, g: 'm', n: [rint(r, 2, 3), rint(r, 3, 4), rint(r, 3, 5), rint(r, 4, 5)][ph], w: rint(r, 0, 2), a: X.last = pick(r, PROP.filter(p => p !== X.last)) });
// 💰 the second-hand shop: a thing, its full price, the marks on it [kind, spot 0–3, side]; each mark takes something off, peeling gold = a fake
const OLD = { mwatch: 400, mvase: 300, mbowl: 260, mring: 500, mradio: 240, mlamp: 200, meleph: 280, mcam: 360 }, OFF = { crack: 60, rust: 40, tape: 20 };
function merchant(r, ph, q, X) {
  const k = X.last = pick(r, Object.keys(OLD).filter(t => t !== X.last)), full = OLD[k] + rint(r, -2, 4) * 10, fake = r() < [.2, .25, .3, .3][ph], n = Math.max(fake ? 0 : ph ? 1 : 0, rint(r, 0, [1, 2, 2, 3][ph]) - (fake ? 1 : 0)), two = ph > 1;
  const at = shuffle(r, two ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3]), m = [...Array.from({ length: n }, () => pick(r, Object.keys(OFF))), ...(fake ? ['peel'] : [])].map((t, i) => [t, at[i] % 4, at[i] >> 2]), v = full - m.reduce((t, x) => t + (OFF[x[0]] || 0), 0);
  const op = new Set([v]); if (v !== full) op.add(full); while (op.size < 3) { const o = v + pick(r, [-60, -40, -20, 20, 40, 60]); if (o > 0 && o <= full + 40) op.add(o); }   // (with a mark on it the full price is always one of the three: whoever did not look pays too much)
  return { s: 'm' + q, g: r() < .5 ? 'm' : 'f', k, full, m, two: two ? 1 : 0, op: [...op].sort((a, b) => a - b), w: rint(r, 0, 3), a: fake ? 'fake' : String(v) };
}
// ⚱️ the graveyard at night: a ghost and what it wants; the grumpy one only goes when the light stays on it. w = 1: it says it in its own words
const GIFT = ['incense', 'garland', 'reddrink', 'rice'], GHOST = ['gshy', 'ghungry', 'gchild'];
const undertaker = (r, ph, q) => { const mad = ph && q % 100 % (ph > 1 ? 5 : 7) === 3; return { s: 'u' + q, g: 'm', k: mad ? 'ggrump' : pick(r, GHOST), w: ph > 1 && r() < .6 ? 1 : 0, a: mad ? 'light' : pick(r, GIFT) }; };

// 📦 the van: parcels for the belt; the last nine of each step are the thanks for a van packed full (VAN on = page only takes them then)
const PARCEL = ['pbox', 'pwide', 'ptall', 'pgift', 'price', 'pcrate', 'pbowl', 'proll', 'pcool', 'pvase', 'pell'], VAN = 90;   // (from the 6th on: one kind more with every step)
const courier = (r, ph, q, X) => { if (q % 100 >= VAN) return { s: 'v' + q, g: 'm', k: 'van', sev: 3, a: 'van' }; const k = X.last = pick(r, PARCEL.slice(0, [6, 8, 10, 11][ph]).filter(p => p !== X.last)); return { s: 'k' + q, g: 'm', k, a: k }; };
// 💼 the office: a job = keys in a row (0–3); every third one is a rest in secret
const office = (r, ph, q) => q % 100 % 3 === 2 ? { s: 'o' + q, g: 'm', k: 'slack', sev: 3, a: 'slack' } : { s: 'o' + q, g: 'm', k: 'work', a: Array.from({ length: rint(r, [3, 3, 4, 5][ph], [3, 4, 5, 6][ph]) }, () => rint(r, 0, 3)).join('') };
// 🎸 the pavement: somebody walks by and has a tune in mind; w = 1: only in words
const TUNE = ['gtr', 'khaen', 'drums', 'flute'];
const beggar = (r, ph, q) => ({ s: 'w' + q, g: r() < .5 ? 'm' : 'f', w: ph > 1 && r() < .65 ? 1 : 0, a: pick(r, TUNE.slice(0, ph ? 4 : 3)) });

// 😎 the arm-wrestling table: what the rival is about to do (a = the answer to it), f = what he pretends first; from WIN on = a rival beaten
const TELL = ['palm', 'fist', 'push'], WIN = 90;
const thug = (r, ph, q, X) => { if (q % 100 >= WIN) return { s: 'w' + q, g: 'm', k: 'win', sev: 8, a: 'win' }; const a = X.last = pick(r, TELL.filter(t => t !== 'push' || X.last !== 'push')); return { s: 'a' + q, g: 'm', f: ph > 1 && a !== 'push' && r() < .4 ? (a === 'palm' ? 'fist' : 'palm') : '', a }; };
// 🧹 the temple yard: five leaves in the basket / an animal sent off (from 70) / the bell on time (from 85)
const templeboy = (r, ph, q) => { const n = q % 100, a = n >= 85 ? 'bell' : n >= 70 ? 'shoo' : 'leaf'; return { s: 'l' + q, g: 'm', k: a, sev: a === 'bell' ? 5 : a === 'shoo' ? 3 : 1, a }; };
// 🙏 the chanting: which one is struck, h = how many beats it is held, d = beats after the end of the one before
const BELL = ['bowl', 'ching'];
const monk = (r, ph, q) => { const h = ph && r() < [0, .2, .22, .22][ph] ? rint(r, 2, 3) : 0; return { s: 'n' + q, g: 'm', h, sev: h ? 4 : 1, d: ph > 1 ? (r() < [0, 0, .3, .4][ph] ? 1 : 2) : ph && r() < .3 ? 3 : 2, a: ph && r() < .35 ? 'ching' : 'bowl' }; };

// 🔱 the ceremony: a figure of light to trace on the stone (sev = how long it is); from CALM on = a naughty spirit whose blowing was sheltered. f = 1: the line fades, only the next bit is shown
const SHAPE = { moon: 1, leaf: 1, wave: 2, eight: 2, star: 3, shell: 3, lotus: 4 }, CALM = 70;
const brahmin = (r, ph, q, X) => { if (q % 100 >= CALM) return { s: 'g' + q, g: 'm', k: 'calm', sev: 3, a: 'calm' }; const k = X.last = pick(r, Object.keys(SHAPE).slice(0, [3, 5, 7, 7][ph]).slice(ph > 1 ? 1 : 0).filter(t => t !== X.last)); return { s: 'g' + q, g: 'm', k, sev: SHAPE[k], m: r() < .5 ? 1 : 0, f: ph > 1 && r() < .5 ? 1 : 0, a: k }; };
// 🧿 the brew: the ghost names a colour, what goes into the pot is the answer (r roselle, y turmeric, b butterfly pea, w coconut = paler)
const BREW = ['r', 'y', 'b', 'r+y', 'b+y', 'b+r', 'r+w', 'b+w', 'r+w+y', 'b+w+y', 'b+r+w'], SPOOK = ['ghgran', 'ghboy', 'ghuncle', 'ghcat'];
const shaman = (r, ph, q, X) => ({ s: 'z' + q, g: 'm', k: pick(r, SPOOK), a: X.last = pick(r, BREW.slice([0, 1, 3, 3][ph], [6, 6, 11, 11][ph]).filter(t => t !== X.last)) });

// everyone who may come; id = step * 100 + place. MANY for each of the four steps: nobody's hands may be so quick that the queue runs dry (24 Dec: 26 were too few, the x1.5 rush stood empty)
const MANY = k => ['teacher', 'courier', 'office', 'beggar', 'thug', 'templeboy', 'monk', 'brahmin'].includes(k) ? 99 : 60;   // (a last step is 48 s at most; PACE tells how quick anyone can be)
function plan(k, lv, up, RECIPES, r = Math.random) {
  const T = tier(lv), X = { at: PH[T], up };
  if (k === 'police') { X.today = [rint(r, 13, 24), rint(r, 2, 8)]; X.want = { s: 'wanted' + rint(r, 1, 999), g: r() < .5 ? 'm' : 'f' }; }
  if (k === 'chef') X.menu = menu(r, RECIPES);
  if (k === 'rancher') X.pens = shuffle(r, HERD);
  const make = { police, chef, mech, doctor, cashier, bartender, teacher, detective, rider, rancher, photographer, merchant, undertaker, courier, office, beggar, thug, templeboy, monk, brahmin, shaman }[k], L = {};
  for (let ph = 0; ph < 4; ph++) for (let i = 0; i < MANY(k); i++) L[ph * 100 + i] = make(r, ph, ph * 100 + i, X);
  delete X.ask; delete X.last; let v = rint(r, 1, 2) * 100 + rint(r, 1, 3); while (['nap', 'toy', 'wolf', 'ggrump', 'slack'].includes(L[v].k)) v++; L[v].vip = 1;   // ⭐ somebody the town knows: counts double
  X.pat = { police: [18, 16, 14, 12], chef: [34, 32, 29, 26], mech: [32, 30, 28, 25], doctor: [27, 23, 20, 17], cashier: [32, 30, 28, 24], bartender: [34, 32, 30, 27], teacher: [18, 17, 16, 14], detective: [46, 44, 44, 40], rider: [26, 24, 22, 20], rancher: [40, 36, 33, 30], photographer: [28, 26, 25, 23], merchant: [34, 32, 32, 29], undertaker: [34, 31, 28, 25], courier: [34, 32, 30, 27], office: [16, 16, 16, 15], beggar: [15, 14, 13, 12], thug: [26, 22, 19, 16], templeboy: [20, 20, 20, 20], monk: [20, 20, 20, 20], brahmin: [24, 22, 20, 18], shaman: [30, 28, 26, 23] }[k].map(s => Math.round(s * (1 - T * .08) * (up > 0 ? 1.25 : 1) * 10) / 10);   // seconds until someone walks off
  X.n = { police: [1, 1, 1, 1], chef: [2, 3, 3, 3], mech: [1, 2, 2, 2], doctor: [2, 3, 3, 3], cashier: [1, 1, 1, 1], bartender: [2, 3, 3, 3], teacher: [1, 2, 3, 3], detective: [1, 1, 1, 1], rider: [1, 1, 1, 1], rancher: [3, 4, 5, 6], photographer: [1, 1, 1, 1], merchant: [1, 1, 1, 1], undertaker: [2, 3, 3, 4], courier: [3, 3, 3, 3], office: [1, 1, 1, 1], beggar: [2, 3, 4, 5], thug: [1, 1, 1, 1], templeboy: [16, 19, 22, 26], monk: [1, 1, 1, 1], brahmin: [1, 1, 1, 1], shaman: [1, 2, 2, 2] }[k];   // how many at a time
  return { X, L };
}
const open = (k, lv, up, R, t, r) => ({ k, t0: t, ...plan(k, lv, up, R, r), score: 0, combo: 0, best: 0, n: 0, miss: 0, used: {}, dirty: {} });

const mult = (s, t) => (1 + .1 * Math.min(3, Math.floor(s.combo / 5))) * (t - s.t0 >= MS - RUSH ? RUSH_X : 1);
// one customer is done: a = the answer, p = how much patience was left (0–1). → points for the page, or null when it cannot be
function done(s, i, a, p, t) {
  const c = s.L[i], el = t - s.t0; if (!c || s.used[i] || el > MS + 2500 || el < s.X.at[Math.floor(i / 100)] * 1000 - 1500 || s.n + 1 > 2 + el / PACE[s.k]) return null;
  const right = a === c.a, half = s.k === 'police' && a === 'no' && c.a !== 'ok';   // sent back without saying why: half
  s.used[i] = 1; if (!right && !half) { s.combo = 0; s.miss++; return { i, pts: 0, score: s.score, combo: 0, a: c.a }; }
  if (right && !s.dirty[i]) s.combo++;
  const base = (c.vip ? 2 : 1) * (10 + (c.sev ? (c.sev - 1) * 2 : 0) + (String(c.a).includes('+') ? 7 : 0) + 5 * Math.max(0, Math.min(1, +p || 0))), pts = Math.round(base * (half || s.dirty[i] ? .5 : 1) * mult(s, t));
  s.n++; s.best = Math.max(s.best, s.combo); s.score += pts; return { i, pts, score: s.score, combo: s.combo, half: half ? 1 : 0 };
}
const slip = (s, i) => { if (i === -1) return void (s.combo = 0); if (!s.L[i] || s.used[i]) return; s.dirty[i] = 1; s.combo = 0; };                     // a wrong part, a wrong medicine: the row is gone, this one counts half (-1 = a pupil who was working was disturbed: only the row)
const lost = (s, i) => { if (!s.L[i] || s.used[i]) return; s.used[i] = 1; s.combo = 0; s.miss++; };             // walked off

const grade = (k, score) => ['S', 'A', 'B', 'C'].find(g => score >= PAR[k] * CUT[g]) || '';
function result(s, t) {   // the end: grade, pay before the job level, how much of a shift it was (EXP, daily jobs)
  const g = grade(s.k, s.score), part = Math.min(1, Math.max(0, t - s.t0) / MS), k = g ? 1 : Math.min(1, s.score / (PAR[s.k] * CUT.C));
  return { g, pay: Math.round((PAY[g] || PAY.C * k) * (MUL[s.k] || 1) * part), part: k * part };
}
// 🏆 the player's own records: { n, best, g, up, wk: { w, <kind>: points } }
function record(rec, s, g, wk) {
  const a = { n: {}, best: {}, g: {}, up: {}, wk: { w: wk }, hf: 1, ...(rec || {}) }, k = s.k, was = a.best[k] || 0, order = ['', 'C', 'B', 'A', 'S'];
  if (a.wk.w !== wk) a.wk = { w: wk };
  a.n = { ...a.n, [k]: (a.n[k] || 0) + 1 }; a.best = { ...a.best, [k]: Math.max(was, s.score) }; if (order.indexOf(g) > order.indexOf(a.g[k] || '')) a.g = { ...a.g, [k]: g };
  a.wk = { ...a.wk, [k]: Math.max(a.wk[k] || 0, s.score) }; return { rec: a, best: s.score > was, was };
}
// ⏱️ shifts were three minutes until 24 Dec: points of those days count half, once (hf), so a best score and the week's list can still be beaten; nothing else changes
const half = rec => { if (!rec || rec.hf) return rec; const h = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v / 2) : v])); return { ...rec, ...(rec.best ? { best: h(rec.best) } : {}), ...(rec.wk ? { wk: h(rec.wk) } : {}), hf: 1 }; };
const top = (L, k, wk, n = 5) => L.filter(a => a.shift?.wk?.w === wk && a.shift.wk[k] > 0).sort((x, y) => y.shift.wk[k] - x.shift.wk[k]).slice(0, n).map(a => [a.name, a.shift.wk[k], grade(k, a.shift.wk[k])]);
const upPrice = (rec, k, n) => n === (rec?.up?.[k] || 0) ? UP[n] || 0 : 0;   // n = the helper the player tapped: a second tap on the same one never buys the next
const rules = () => ({ car: CAR, at: PLACE, ms: MS, rush: RUSH, rx: RUSH_X, cd: CD, energy: ENERGY, pay: PAY, mul: MUL, cut: CUT, par: PAR, up: UP });   // what the page needs to know

module.exports = { PLACE, placeOf, SHAPE, CALM, BREW, SPOOK, CAR, KIND, MS, CD, ENERGY, PAY, MUL, PAR, CUT, UP, PACE, tier, menu, plan, open, done, slip, lost, grade, result, record, half, top, upPrice, rules, ILLEGAL, LEGAL, MANY, GOODS, WEIGH, CASH, GLASS, MIX, TOYS, ASK, EVID, FOOD, HOUSE, HERD, PROP, OLD, OFF, GIFT, GHOST, PARCEL, VAN, TUNE, TELL, WIN, BELL };
