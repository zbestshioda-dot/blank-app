// ผู้ติดเชื้อที่ไม่เหมือนตัวอื่น (GDD 6): เพิ่งติด แช่น้ำ ใส่ชุดป้องกัน · ไม่มี DOM
// ดูแบบจาก look (6 = เพิ่งติด 7 = ชุดป้องกัน ส่งให้เพื่อนอยู่แล้ว) กับ kd 2 = แช่น้ำ · sub 1 = จมอยู่ เห็นแค่ฟอง
(root => {
const N = typeof module !== 'undefined', FL = N ? require('./flood.js') : root.FLOOD, hyp = Math.hypot;
const FRESH = 1, SOAK = 2, GEAR = 3, DASH = 5, ROAR = .55, COOL = 25, FAST = 4.9, LUNGE = 1.9, LEAP = 4, DIP = .2, FAR = 60;
const kind = z => z.look === 6 ? FRESH : z.look === 7 ? GEAR : z.kd === SOAK ? SOAK : 0;
const h = (n, s) => { let v = Math.imul(n * 7919 ^ s * 6271, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
function turn(z, k) { if (k === FRESH) { z.look = 6; z.hp = Math.min(z.hp, 80); } else if (k === GEAR) { z.look = 7; z.spd = .86; } else { z.kd = SOAK; z.spd = .85; } return z; }
// ใครเป็นแบบไหน: เพิ่งติดอยู่ในบ้านหรือหน้าบ้านคน ไกลบ้านเราพอให้คนใหม่หัดก่อน · ชุดป้องกันอยู่โรงพยาบาล · เซฟเก่าเปลี่ยนครั้งเดียว เฉพาะตัวที่ไกลคน
function seed(g, s) {
  const m = g.m, H = m.builds.filter(b => b.loot === 'home' && b.id !== m.home), hs = m.builds[m.hosp]; g.kinds = 1;
  for (const z of g.z) { if (z.me || z.st !== 'idle' || g.ps.some(p => hyp(p.x - z.x, p.y - z.y) < 30)) continue; const r = h(z.id, s); if (m.ward.includes(g.inside(z.x, z.y)) || z.y > hs.y - 6 && z.y < m.town && z.x > hs.x - 4 && z.x < hs.x + hs.w + 4) { if (r < .3) turn(z, GEAR); } else if (r < .2 && hyp(z.x - m.start.x, z.y - m.start.y) > FAR && H.some(b => z.x > b.x - 6 && z.x < b.x + b.w + 6 && z.y > b.y - 6 && z.y < b.y + b.h + 6)) turn(z, FRESH); }
}
// ฟาดหรือยิงโดนแค่ไหน: หมวกกับชุดกันไว้ จนกว่าจะล้ม
const armor = (z, gun) => kind(z) === GEAR && !(z.down > 0) ? gun ? .5 : .3 : 1;
const speed = (z, v) => z.st !== 'chase' ? v : z.dash > 0 ? FAST : z.burst > 0 ? LEAP : v;
function step(g, z, dt, go) {
  const k = kind(z); if (!k || k === GEAR || z.st === 'dead') return go(); const p = g.p, still = !(z.stag > 0) && !(z.kt > 0) && !(z.down > 0);
  if (k === FRESH) {
    if (z.cool > 0) z.cool -= dt; if (z.st !== 'chase') { if (z.st !== 'grab') z.dash = z.roar = 0; return go(); }
    if (z.see && still && !(z.cool > 0)) { z.dash = DASH; z.cool = COOL; z.roar = ROAR; g.emit({ k: 'sprint', x: z.x, y: z.y }); }
    if (z.roar > 0) { z.roar -= dt; if (still) { z.a = Math.atan2(p.y - z.y, p.x - z.x); return; } } else if (z.dash > 0) z.dash -= dt; return go();
  }
  if (z.burst > 0) z.burst -= dt;
  if (!(z.st === 'idle' || z.st === 'inv') || !still || FL.deep(g, z.x, z.y) < DIP) { z.sub = 0; return go(); } z.sub = 1; z.see = z.aware = 0;
  if (g.on(p) && !(p.bike && g.motor(p)) && hyp(p.x - z.x, p.y - z.y) < LUNGE && FL.deep(g, p.x, p.y) && g.los(z.x, z.y, p.x, p.y)) { z.sub = 0; z.st = 'chase'; z.lx = p.x; z.ly = p.y; z.lost = 0; z.lure = 0; z.burst = .6; g.emit({ k: 'splash', x: z.x, y: z.y }); return; }
  if (z.st !== 'inv') return; if (z.lure > 0) z.lure -= dt; const x = z.x, y = z.y, far = hyp(z.tx - x, z.ty - y) > .8; if (far) g.go(z, z.tx, z.ty, 1.6 * z.spd, dt); z.stuck = far && hyp(x - z.x, y - z.y) > .1 * dt ? 0 : (z.stuck || 0) + dt; if (z.stuck > 3) { z.st = 'idle'; z.t = z.stuck = 0; }
}
const KINDS = { FRESH, SOAK, GEAR, DASH, ROAR, COOL, LUNGE, kind, turn, seed, armor, speed, step }; if (N) module.exports = KINDS; else root.KINDS = KINDS;
})(typeof window !== 'undefined' ? window : globalThis);
