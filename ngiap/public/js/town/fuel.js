// ปั๊มน้ำมัน (GDD 14.1): ถังใต้ดินมีจำกัด หัวจ่ายเดินได้เมื่ออาคารมีไฟหรือมีปั๊มมือหมุน ลานซ่อมรถ ห้องน้ำ มินิมาร์ต · ไม่มี DOM · วิธีวางอยู่ใน site.js
// เปิดหัวจ่ายที่เคาน์เตอร์แล้วลำโพงเล่นเพลงเอง ดังทั้งถนน ถอดปลั๊กได้ในห้องเก็บของ · ปั๊มมือช้าแต่เงียบและไม่ใช้ไฟ
(root => {
const N = typeof module !== 'undefined', ST = N ? require('./site.js') : root.SITE, MT = () => N ? require('./motor.js') : root.MOTOR, BK = () => N ? require('./bike.js') : root.BIKE, hyp = Math.hypot;
const RECT = [120, 179, 171, 205], NAME = 'ปั๊มบางเงียบ', AT = [136, 180];
const T = {
  station: ['####W####W###W###W##', '#ff.hh.hh#xx...cc..#', '#........#......x..#', '#.hh.hh..d.........#', '#........#..xx..cc.#', '#.hh.hh..###########', '#..................#', '#ooo........tt..tt.#', '#...........tt..tt.#', '##WWW#D###WWW##WWW##'],
  bay: ['##W####W##', '#rr....cc#', '#........#', '#x......x#', '#...rr...#', '##D####D##'],
  wc: ['##W##W##W#', '#k.#k.#k.#', '#..#..#..#', '##D##D##D#'],
};
// ของกินน้อย (ของกินทั้งเมืองมีเพดาน) ของใช้กับอะไหล่เยอะ
const LOOT = {
  'station.f': { n: [1, 2], of: [['water', 4], ['coffee', 2], ['bottle', 1.5]] }, 'station.h': { n: [0, 2], of: [['tape', 2], ['batt', 2.5, 1, 2], ['lighter', 2], ['bottle', 2, 1, 2], ['aid', 1], ['cloth', 1.5]] }, 'station.o': { n: [1, 2], of: [['lighter', 2], ['batt', 2], ['tape', 1.5], ['clock', .6]] },
  'station.x': { n: [1, 2], of: [['bottle', 3, 2, 3], ['oil', 1.5], ['rope', 1.5], ['bucket', 1]] }, 'station.c': { n: [1, 2], of: [['tape', 2], ['bulb', 2], ['wire', 1.5], ['broom', 1], ['cloth', 1.5]] },
  'wc.k': { n: [0, 1], of: [['cloth', 2], ['bottle', 2], ['aid', .6]] }, 'bay.r': { n: [1, 2], of: [['tape', 2], ['tube', 1.5], ['wire', 1.5], ['nail', 2, 3, 6], ['tyre', .6]] }, 'bay.c': { n: [1, 2], of: [['hammer', 1], ['tape', 2], ['cloth', 1.5], ['rope', 1.5]] }, 'bay.x': { n: [1, 2], of: [['bottle', 3, 1, 3], ['oil', 1.5], ['tin', 2, 1, 2]] },
};
const STORY = { station: { n: 'ปั๊มน้ำมัน', p: ['กระดาษแปะข้างเครื่องคิดเงิน: "สวิตช์หัวจ่ายอยู่ใต้เคาน์เตอร์ เปิดแล้วเพลงดังเองทั้งถนน รำคาญก็ไปถอดปลั๊กลำโพงในห้องเก็บของ"', 'อีกแผ่นเขียนทีหลัง: "ไฟดับก็ยังเติมได้ ปั๊มมือหมุนอยู่ในตู้ห้องเก็บของ ใต้ดินเหลือไม่มาก ใช้เท่าที่จำเป็น เผื่อคนข้างหลังด้วย"'] } };
// เติมครั้งละกี่ลิตร กี่วินาที ดังกี่ช่อง · e หัวจ่ายไฟฟ้า h มือหมุน · SONG เพลงทุกกี่วินาที FAR ไกลกี่ช่อง
const RATE = { e: { l: 5, d: 1.8, r: 12 }, h: { l: 2, d: 3, r: 4 } }, SONG = 16, FAR = 26, GAP = 3, BAY = .5;

const build = (K, prev) => ({ gs: ST.grab(K, RECT, prev, n => {
  const { so, fl, prop, box, put, L } = K, late = k => L[k].slice(n[k]), cut = L.props.filter((p, i) => i < n.props && ['tree', 'palm'].includes(p.k) && p.x >= 121 && p.x <= 171 && p.y >= 179 && p.y <= 204); for (const p of cut) so(p.x, p.y, p.x, p.y, 0);
  fl(121, 193, 170, 203, 'road'); for (const x of [134, 156]) fl(x, 204, x + 6, 205, 'road'); fl(120, 195, 120, 201, 'road'); fl(123, 187, 134, 192, 'slab'); fl(135, 190, 149, 192, 'walk'); fl(152, 190, 157, 192, 'walk'); fl(149, 192, 152, 192, 'walk'); fl(158, 185, 170, 187, 'walk'); fl(156, 188, 158, 192, 'walk'); fl(139, 194, 156, 201, 'slab');
  const b = put('station', AT[0], AT[1], { n: NAME, loot: 'station', fl: 'tileW', col: 1, sign: 'มินิมาร์ต', story: 'station' }), g = put('bay', 123, 181, { n: 'อู่ในปั๊ม', loot: 'bay', fl: 'tileC', col: 1, sign: 'เปลี่ยนยาง' }), w = put('wc', 160, 181, { n: 'ห้องน้ำปั๊ม', loot: 'wc', fl: 'tileG', col: 1, sign: 'ห้องน้ำ' }); for (const q of [b, g, w]) q.cop = 1;
  for (const p of late('props')) so(p.x, p.y, p.x + p.w - 1, p.y + p.h - 1, p.v); for (const t of late('taps')) t.gas = 8; for (const q of late('boxes')) if (q.b === w.id) q.name = 'อ่างล้างมือ';
  for (const x of [141, 150]) prop('fuelis', x, 197, 5, 1, 3); prop('totem', 123, 203, 2, 1, 3); prop('lift', 125, 188, 6, 3, 0); prop('airp', 133, 188, 1, 1, 3); prop('loud', b.x + 18, b.y + 3, 1, 1, 0); prop('psw', b.x + 1, b.y + 6, 2, 1, 0); prop('tanker', 160, 189, 9, 3, 3, { box: box('รถบรรทุกน้ำมัน', 160, 189, 9, 3, 'car').id });
  for (const [x, y, c] of [[151, 199, '#a39a80'], [125, 197, '#6b7f8c']]) prop('sedan', x, y, 4, 2, 3, { c, box: box('ท้ายรถ', x, y, 4, 2, 'car').id }); prop('bin', 157, 190, 1, 1, 3, { box: box('ถังขยะ', 157, 190, 1, 1, 'bin').id }); prop('pots', 144, 190, 2, 1, 3);
  for (const [x, y] of [[133, 192], [159, 193], [169, 199]]) { prop('pole', x, y, 1, 1, 3); L.lamps.push({ x: x + .5, y: y + .5, r: 7, st: 1 }); }
  return { b, cut, can: { x: 138, y: 193, w: 20, h: 9 }, all: [b, g, w].map(q => ({ x: q.x, y: q.y, w: q.w, h: q.h })), pumps: [142, 145, 151, 154].map(x => ({ x, y: 197.5 })), sw: { x: b.x + 2.5, y: b.y + 6.6 }, spk: { x: b.x + 18.7, y: b.y + 3.4 }, lift: { x: 125, y: 188, w: 6, h: 3 }, song: { x: 148, y: 192 }, lights: [{ x: 143.5, y: 197.5, r: 7.5 }, { x: 152.5, y: 197.5, r: 7.5 }] };
}) });
const land = g => ST.land(g, g.m.gs, { x: g.m.gs.x + 6.5, y: g.m.gs.y + 6.5, s: 'station' });

// ---------- ของกับคนข้างใน ----------
// l ลิตรที่เหลือใต้ดิน · on หัวจ่ายเปิดอยู่ · sp ลำโพงเสียบอยู่ · k นับถึงเพลงรอบหน้า
const fresh = () => ({ l: 60, on: 0, sp: 1, k: 0 }), h = (n, s) => { let v = Math.imul(n * 7919 ^ s * 4993, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
// ครั้งเดียวต่อเมือง · old = เมืองที่เริ่มก่อนมีปั๊ม
function seed(g, s, old) {
  const m = g.m, c = m.gs, B = m.boxes.filter(b => b.x >= RECT[0] && b.x <= RECT[2] && b.y >= RECT[1] && b.y <= RECT[3]), put = (b, L) => { g.arms[b.id] = (g.arms[b.id] || []).concat(L); }; if (old) ST.clearOut(g, c); g.gs = { ...fresh(), l: 50 + Math.round(h(1, s) * 30) };
  put(B.filter(b => b.b === c.id && b.loot === 'c').pop(), [['hpump', 1]]); put(B.find(b => b.b === c.id + 1 && b.loot === 'r'), [['tyre', 1]]); put(B.find(b => b.b === c.id + 1 && b.loot === 'c'), [['cell', 1]]);
  const add = (x, y) => { x += .5; y += .5; return g.free(x, y, .3) && !(old && g.ps.some(p => hyp(p.x - x, p.y - y) < 10)) ? g.addZ(x, y) : null; };
  for (const [x, y] of [[141, 182], [151, 186], [149, 182], [128, 183], [161 + 3 * Math.floor(h(2, s) * 3), 183], [140, 195], [147, 199], [155, 196], [130, 196], [163, 195], [167, 201], [137, 202], [159, 187]]) add(x, y);
}

// ---------- เติมน้ำมัน ----------
const lit = g => g.gs.on && g.hot(g.m.gs.id), way = (g, p) => lit(g) ? 'e' : g.has(p, 'hpump') ? 'h' : '', at = (g, p) => Math.abs(p.x - 148) > 9 || Math.abs(p.y - 197.5) > 3 ? null : g.m.gs.pumps.reduce((b, o) => hyp(o.x - p.x, o.y - p.y) < (b ? hyp(b.x - p.x, b.y - p.y) : 1.7) ? o : b, null);
// รถที่จอดใกล้หัวจ่ายและยังไม่เต็ม
const car = (g, o) => g.piles.find(q => (q.bike === 2 || q.bike === 3) && BK().gap(q, o.x, o.y) < GAP && MT().KIND[q.bike].tank - q.gas > .5);
function near(g, p, add) {
  const c = g.m.gs, s = g.gs; if (Math.abs(p.x - c.sw.x) < 3 && Math.abs(p.y - c.sw.y) < 3) add('fuel', c.sw.x, c.sw.y, s.on ? 'ปิดหัวจ่าย' : 'เปิดหัวจ่าย', 1.7, { a: 'sw' }, -.5); if (Math.abs(p.x - c.spk.x) < 3 && Math.abs(p.y - c.spk.y) < 3) add('fuel', c.spk.x, c.spk.y, s.sp ? 'ถอดปลั๊กลำโพง' : 'เสียบปลั๊กลำโพง', 1.6, { a: 'sp' }, -.1);
  const o = at(g, p); if (!o) return; const v = s.l > 0 && way(g, p) ? car(g, o) : null; add('fuel', o.x, o.y, s.l <= 0 ? 'ถังใต้ดินหมดแล้ว' : !way(g, p) ? 'หัวจ่ายไม่เดิน' : v ? 'เติมน้ำมัน' + MT().KIND[v.bike].n : 'เติมน้ำมันใส่ขวด', 1.7, { a: v ? 'car' : 'bot' }, v ? -.6 : .4);
}
// ปุ่มรอง: มีทั้งรถทั้งขวด
const second = (g, p) => { const o = at(g, p); return o && g.gs.l > 0 && way(g, p) && g.has(p, 'bottle') && car(g, o) ? { c: 'fuelb', n: 'เติมน้ำมันใส่ขวด', o: { a: 'bot' } } : null; };
const go = (p, a, w) => { p.act = { k: 'fuel', t: 0, d: RATE[w].d, o: { a }, tick: 0 }; return 1; };
function press(g, p, o) {
  if (o.a === 'sw' && !g.gs.on && !g.hot(g.m.gs.id)) return g.no('ไม่มีไฟ หัวจ่ายไม่เดิน'); if (o.a === 'sw' || o.a === 'sp') { p.act = { k: 'fuel', t: 0, d: 1, o: { a: o.a }, tick: 0 }; return 1; }
  if (g.gs.l <= 0) return g.no('น้ำมันใต้ดินหมดแล้ว'); const w = way(g, p); if (!w) return g.no(g.hot(g.m.gs.id) ? 'ต้องเปิดสวิตช์หัวจ่ายในมินิมาร์ตก่อน' : 'ไฟดับ ต้องมีปั๊มมือหมุน'); if (o.a === 'bot' && !g.has(p, 'bottle')) return g.no('ไม่มีขวดเปล่า จอดรถใกล้หัวจ่ายก็เติมได้'); return go(p, o.a, w);
}
function done(g, p, c) {
  const s = g.gs, a = c.o.a, say = (a, n = 0) => g.emit({ k: 'fuel1', a, n }); if (a === 'sw') { if (!s.on && !g.hot(g.m.gs.id)) return; s.on = s.on ? 0 : 1; s.k = 1; return say(s.on ? 'on' : 'off'); } if (a === 'sp') { s.sp = s.sp ? 0 : 1; return say(s.sp ? 'plug' : 'mute'); }
  const o = at(g, p), w = way(g, p), v = o && car(g, o); if (!o || !w || s.l <= 0) return; const R = RATE[w], top = v ? MT().KIND[v.bike].tank : 0; let n = Math.min(R.l, s.l);
  if (a === 'car') { if (!v) return; n = Math.min(n, top - v.gas); v.gas = Math.min(top, v.gas + n); } else { n = Math.floor(Math.min(n, g.has(p, 'bottle'))); if (n <= 0) return; g.lose(p, 'bottle', n); g.gain(p, g.mk('fuel', n)); }
  s.l = Math.max(0, Math.round((s.l - n) * 100) / 100); if (s.l < 1) s.l = 0; g.noise(o.x, o.y, R.r, 'p'); g.emit({ k: 'pumpgo', x: o.x, y: o.y, w }); if (s.l <= 0) return say('dry'); if (a === 'car' ? top - v.gas > .5 : g.has(p, 'bottle') > 0) go(p, a, w); else say(a, Math.round(a === 'car' ? v.gas : g.has(p, 'fuel')));
}
function run(g, dt) { const s = g.gs; if (!s.on || !s.sp || !g.hot(g.m.gs.id) || (s.k -= dt) > 0) return; s.k = SONG; const { x, y } = g.m.gs.song; g.noise(x, y, FAR, 'bottle', 1); g.ev[g.ev.length - 1].mute = 1; g.emit({ k: 'jingle', x, y }); }
const lights = g => lit(g) ? g.m.gs.lights : [];
// ซ่อมบนลานยกเร็วขึ้นเท่าตัว
const bay = (g, q) => { const l = g.m.gs.lift; return q.x > l.x - .5 && q.x < l.x + l.w + .5 && q.y > l.y - .5 && q.y < l.y + l.h + .5 ? BAY : 1; };
const row = g => [Math.ceil(g.gs.l), g.gs.on, g.gs.sp], take = (g, r) => { if (r) Object.assign(g.gs, { l: r[0], on: r[1], sp: r[2] }); };
const FUEL = { T, LOOT, STORY, RECT, RATE, SONG, FAR, build, land, fresh, seed, near, second, press, done, run, lights, bay, row, take }; if (N) module.exports = FUEL; else root.FUEL = FUEL;
})(typeof window !== 'undefined' ? window : globalThis);
