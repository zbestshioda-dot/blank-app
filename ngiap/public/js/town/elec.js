// ไฟฟ้าหลังไฟดับทั้งเมือง (GDD 12.3): เครื่องปั่นไฟ = แถวใน g.things ที่ k: 'gen' · ไม่มี DOM
// n น้ำมันกี่ลิตร · on เดินอยู่ · b ต่อเข้าอาคารไหน (-1 ยังไม่ต่อ) · fl เสีย · lq ฝีมือคนสตาร์ท (อยู่ที่เซิร์ฟเวอร์อย่างเดียว)
// อาคารไหนมีไฟถามที่ g.hot(b) ที่เดียว: ตู้เย็น วิทยุ หลอดไฟ และเครื่องเสียงตามสายใช้ร่วมกัน
(root => {
const N = typeof module !== 'undefined', WL = N ? require('./wall.js') : root.WALL, { DAY } = N ? require('./items.js') : root.ITEMS, SK = N ? require('./skills.js') : root.SKILL, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
const TANK = 10, PER = 5, LOUD = 40, REACH = 12, WIRE = 2; // ลิตร · ลิตรต่อวัน · ช่อง · สายยาวกี่ช่อง · สายไฟกี่เส้น
const AT = ['อู่ช่างหมึก', 'โกดังตลาด', 'ศาลาประชาคม', 'โรงสีข้าว'], CAR = ['car', 'pickup', 'tuk'], h = (n, s) => { let v = Math.imul(n * 9176 ^ s * 7919, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
// น้ำมันค้างในรถเสีย 2–7 ลิตร (คิดจากเลขโลก จะได้ไม่ขยับการสุ่มอย่างอื่น)
const cars = (m, s) => { m.cars = m.props.filter(o => CAR.includes(o.k)).map((o, i) => ({ x: o.x, y: o.y, w: o.w, h: o.h, k: 'car', left: 2 + Math.floor(h(i + 31, s) * 6) })); };
function spawn(g, s) { g.watts = 1; AT.forEach((name, i) => { const b = g.m.builds.find(b => b.n === name); if (!b) return; const L = []; for (let y = b.y + 1; y < b.y + b.h - 1; y++) for (let x = b.x + 1; x < b.x + b.w - 1; x++) if (g.free(x + .5, y + .5, .45) && !g.doorAt(x, y) && [[0, 1], [0, -1], [1, 0], [-1, 0]].every(([i, j]) => !g.doorAt(x + i, y + j))) L.push([x, y]); if (!L.length) return; const [x, y] = L[Math.floor(h(i + 3, s) * L.length)]; g.things.push({ id: g.tid++, k: 'gen', x: x + .5, y: y + .5, n: Math.floor(h(i + 7, s) * 4), on: 0, cd: 0, left: 0, b: -1, fl: i && h(i + 13, s) < .5 ? 1 : 0, lq: 0 }); }); }
// โรงพยาบาลทุกชั้นใช้ไฟจากเครื่องเดียวที่ชั้นล่าง
const live = (g, b) => { if (b < 0) return false; if (g.m.over && g.m.over[b] != null) b = g.m.over[b]; if (g.m.ward && g.m.ward.includes(b)) b = g.m.hosp; return g.things.some(t => t.k === 'gen' && t.on && WL.tip(g.m, t.b) === b); };
// อาคารที่ใกล้สุดที่สายไฟยาวถึง
function house(g, t) { let r = null, d = REACH; for (const b of g.m.builds) { const q = hyp(cl(t.x, b.x, b.x + b.w) - t.x, cl(t.y, b.y, b.y + b.h) - t.y) + (b.id === g.base ? -4 : 0); if (q < d) { d = q; r = b; } } return r && g.m.builds[g.root(r.id)]; }
const name = (g, b) => b.id === g.base ? 'ที่พัก' : b.n;
function need(g, p, t) { if (t.fl) return { a: 'genfix', n: 'ซ่อมเครื่องปั่นไฟ' }; if (t.on) return { a: 'genoff', n: 'ดับเครื่องปั่นไฟ' }; if (t.b < 0) { const b = house(g, t); return b ? { a: 'genwire', n: 'ต่อสายเข้า' + name(g, b) } : { n: 'เครื่องปั่นไฟ' }; } if (t.n <= 0) return { a: 'genfill', n: 'เติมน้ำมัน' }; return { a: 'genon', n: 'สตาร์ทเครื่องปั่นไฟ' }; }
const TIME = { genfix: 10, genwire: 6, genfill: 2.5, genon: 2, genoff: .5, siphon: 4 };
const lack = (g, p, a) => a === 'genfix' ? !g.has(p, 'wire') ? 'ต้องมีสายไฟ 1 เส้นกับเทป 1 ม้วน' : !g.has(p, 'tape') ? 'ต้องมีเทป 1 ม้วน' : '' : a === 'genwire' && g.has(p, 'wire') < WIRE ? 'ต้องมีสายไฟ 2 เส้น' : a === 'genfill' && !g.has(p, 'fuel') ? 'น้ำมันหมด ดูดจากรถเสียด้วยขวดเปล่า' : '';
function start(g, p, t, a) { a = a || need(g, p, t).a; if (!a) return g.no('ยกไปวางใกล้อาคารที่อยากให้มีไฟ'); const w = lack(g, p, a); if (w) return g.no(w); p.act = { k: a, t: 0, d: TIME[a], o: t, tick: 0 }; return 1; }
// ปุ่มรอง: เติมน้ำมัน หรือยกไป (หนัก 45 กก.)
const second = (g, p, t) => t.n <= TANK - 1 && t.n > 0 && !t.fl && g.has(p, 'fuel') ? { c: 'genfill', n: 'เติมน้ำมัน', o: t } : t.on ? null : { c: 'pick', n: 'ยกเครื่องปั่นไฟ', o: t };
const car = (g, p) => g.has(p, 'bottle') ? (g.m.cars || []).find(c => c.left > 0 && hyp(cl(p.x, c.x, c.x + c.w) - p.x, cl(p.y, c.y, c.y + c.h) - p.y) < 1.2) : null;
function done(g, p, c) {
  const t = c.o, say = (a, n = '') => g.emit({ k: 'gen', a, n }); if (c.k === 'siphon') { const n = Math.min(t.left, g.has(p, 'bottle'), 4); if (n <= 0) return; t.left -= n; g.lose(p, 'bottle', n); g.gain(p, g.mk('fuel', n)); return say('siphon', n); }
  if (!g.things.includes(t) || lack(g, p, c.k)) return; const lv = SK.lv(p, 'elec');
  if (c.k === 'genfix' && t.fl) { g.lose(p, 'wire'); g.lose(p, 'tape'); t.fl = 0; return say('fix'); }
  if (c.k === 'genwire' && t.b < 0) { const b = house(g, t); if (!b) return; g.lose(p, 'wire', WIRE); t.b = b.id; return say('wire', name(g, b)); }
  if (c.k === 'genfill') { const n = Math.min(g.has(p, 'fuel'), Math.floor(TANK - t.n + 1e-6)); if (n <= 0) return; g.lose(p, 'fuel', n); g.gain(p, g.mk('bottle', n)); t.n += n; return say('fill', Math.round(t.n)); }
  if (c.k === 'genon' && t.n > 0 && !t.fl && t.b >= 0) { t.on = 1; t.lq = lv; t.cd = 0; return say('on', name(g, g.m.builds[t.b])); } if (c.k === 'genoff') { t.on = 0; return say('off'); }
}
// ทุกก้าว: กินน้ำมัน ดัง 40 ช่อง ตั้งในห้องปูนเหลือ 24
function run(g, t, dt, ct) {
  if (!t.on) return; t.n -= ct * PER / DAY * (1 - (t.lq || 0) * .03); if (t.n <= 0) { t.n = 0; t.on = 0; g.emit({ k: 'far', s: 'genout', x: t.x, y: t.y }); return; }
  if (t.cd <= 0) { t.cd = 4; g.noise(t.x, t.y, loud(g, t), 'gen', 1); g.ev[g.ev.length - 1].mute = 1; }
}
const loud = (g, t) => { const b = g.inside(t.x, t.y); return Math.round((b >= 0 && !g.m.builds[b].wood ? 24 : LOUD) * (1 - (t.lq || 0) * .03)); };
// ตู้เย็น: ของข้างในมี fr = เย็นอยู่ตั้งแต่เมื่อไร · ไฟมาหรือดับ คิดอายุที่ผ่านมาแล้วเริ่มนับใหม่
function chill(g) { for (const b of g.m.boxes) if (b.loot === 'f' && b.items) { const c = g.hot(b.b, 3) ? 1 : 0; if (b.cold === c) continue; b.cold = c; for (const e of b.items) if (e.t != null) { if (c && e.fr == null) e.fr = g.ck; else if (!c) thaw(g, e); } } }
const thaw = (g, e) => { if (e.fr == null) return; e.t += (g.ck - e.fr) * .75; delete e.fr; };
const row = t => [t.b, t.fl], read = a => ({ b: a[0], fl: a[1] });
const ELEC = { TANK, PER, REACH, TIME, spawn, cars, live, house, need, start, second, car, done, run, loud, chill, thaw, row, read }; if (N) module.exports = ELEC; else root.ELEC = ELEC;
})(typeof window !== 'undefined' ? window : globalThis);
