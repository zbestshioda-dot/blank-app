// ปืนและหน้าไม้ (GDD 7.2–7.3): ปืนคือปุ่มฉุกเฉิน แรงแต่ดังทั้งย่าน กระสุนมีจำกัดทั้งเมือง · ไม่มี DOM
// อาวุธยิง = WEAPON ที่มี gun: 1 · hp ของมันคือจำนวนนัดในลำกล้อง (max = เต็ม) จึงไม่มีวันพังและซ่อมไม่ได้
(root => {
const N = typeof module !== 'undefined', S = N ? require('../sim.js') : root.SIM, { DAY, I } = N ? require('./items.js') : root.ITEMS, SK = N ? require('./skills.js') : root.SKILL, LF = N ? require('./life.js') : root.LIFE, WD = N ? require('./wound.js') : root.WOUND, { WEAPON, adiff, hyp, cl } = S;
const is = k => !!(WEAPON[k] && WEAPON[k].gun), h = (n, s) => { let v = Math.imul(n * 7331 ^ s * 9973, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
// ของทั้งเมือง: ปืนพก 1 ลูกซอง 1 กระสุนพก 24 ลูกซอง 14 (นัดที่อยู่ในปืนตอนเจอนับรวมแล้ว) · [ของ จำนวน อาคาร ตู้]
const PUT = [['pistol', 5, 'home', 'c'], ['round', 8, 'home', 'c'], ['round', 6, 'home', 's'], ['round', 5, 'hall', 'c'], ['shotgun', 2, 'mill', 'xr'], ['shell', 4, 'mill', 'xr'], ['shell', 4, 'store', 'xr'], ['shell', 4, '', 'car']], FAR = 55;
// g.arms = { เลขตู้: [[ของ จำนวน]] } ใส่ตอนเปิดตู้ครั้งแรก · เซฟเก่า: เลือกเฉพาะตู้ที่ยังไม่มีใครเปิด
function place(g, s, put, far) { const m = g.m, at = {}; put.forEach(([k, n, loot, box], i) => { let L = m.boxes.filter(b => !b.items && box.includes(b.loot) && (loot ? b.b >= 0 && m.builds[b.b].loot === loot : b.b < 0) && (loot !== 'home' || hyp(b.x - m.start.x, b.y - m.start.y) > far)); if (!L.length) L = m.boxes.filter(b => !b.items && b.b >= 0 && b.b !== m.home && 'cx'.includes(b.loot)); if (!L.length) return; const b = L[Math.floor(h(i + 3, s) * L.length)]; (at[b.id] = at[b.id] || []).push([k, n]); }); return at; }
const seed = (g, s) => { g.arms = place(g, s, PUT, FAR); };
function stock(g, b, at = g.arms) { const L = at && at[b.id]; if (!L) return; delete at[b.id]; for (const [k, n] of L) { const e = g.mk(k, n); if (is(k)) e.hp = n; b.items.push(e); } }
// ยิงนัดนี้จะโดนไหม: ง้างเล็งนานแม่นขึ้น ไกล เดิน หรือมือสั่นแม่นน้อยลง
const aim = (p, W, d, q) => cl(.5 + .4 * q + SK.lv(p, 'gun') * .03 - .35 * d / W.far - (p.mv && p.mv !== 'still' ? .2 : 0) - (p.mind < 20 ? .15 : 0) - (p.arm ? .1 : 0) - (1 - WD.arms(p)) * .4, .08, .98);
const wide = W => W.hits > 1 ? .38 : .13;
// ใครอยู่ในแนวยิง ใกล้แนวเล็งก่อน (ลูกซองใกล้ตัวก่อน)
function line(g, assist = .14) { const p = g.p, W = WEAPON[g.weapon.k], L = []; for (const z of g.z) { if (z.st === 'dead') continue; const d = hyp(z.x - p.x, z.y - p.y); if (d > W.far) continue; const a = Math.abs(adiff(Math.atan2(z.y - p.y, z.x - p.x), p.a)); if (a > wide(W) + (W.hits > 1 ? 0 : assist * .5) + .25 / Math.max(d, .5)) continue; if (g.los(p.x, p.y, z.x, z.y)) L.push([W.hits > 1 ? d : d * .4 + a * d * 2, z, d]); } return L.sort((a, b) => a[0] - b[0]).slice(0, W.hits); }
const ammo = (g, p) => { const W = WEAPON[p.ws[p.w].k]; return W && W.gun ? g.has(p, W.am) : 0; };
// บรรจุได้ไหม
const can = (g, p) => { const w = p.ws[p.w], W = WEAPON[w.k]; return !!W.gun && w.hp < W.max && ammo(g, p) > 0; };
function load(g, p) { const w = p.ws[p.w], W = WEAPON[w.k]; if (!W.gun || w.hp >= W.max || p.grabs.length || g.tied(p) || p.drag) return 0; if (!ammo(g, p)) { g.emit({ k: 'empty' }); return g.no('ไม่มี' + I[W.am].n); } p.act = { k: 'load', t: 0, d: W.load, i: w.k }; return 1; }
function loaded(g, p, c) { const w = p.ws[p.w], W = WEAPON[w.k]; if (w.k !== c.i || !W.gun) return; const n = Math.min(W.max - w.hp, ammo(g, p), W.one ? 1 : 99); if (n <= 0) return; g.lose(p, W.am, n); w.hp += n; g.emit({ k: 'loaded', n: w.hp }); if (W.one && can(g, p)) p.act = { k: 'load', t: 0, d: W.load, i: w.k }; }
function fire(g, q) {
  const p = g.p, w = g.weapon, W = WEAPON[w.k]; if (p.cd > 0 || p.grabs.length || p.drag || g.tied(p)) return; if (w.hp <= 0) { if (!(p.act && p.act.k === 'load')) load(g, p); return; }
  const L = line(g, g.assist); w.hp--; p.act = null; p.cd = W.cd; p.rest = 1; let far = g.ray(p.x, p.y, p.a, W.far), hit = 0;
  if (L.length) p.a = W.hits > 1 ? p.a : Math.atan2(L[0][1].y - p.y, L[0][1].x - p.x);
  for (const [, z, d] of L) {
    if (W.hits < 2) { if (g.rnd() >= aim(p, W, d, q)) { p.a += (g.rnd() < .5 ? -1 : 1) * (.05 + .3 / Math.max(1, d)); far = g.ray(p.x, p.y, p.a, W.far); break; } far = d; }
    hit++; z.hp -= (W.hits > 1 ? W.dmg * (1 - d / W.far * .7) * (.7 + .3 * q) : W.dmg * (W.full ? 1 : .6 + .4 * q)) * g.armor(z, 1); z.hit = .2; z.stag = Math.max(z.stag, .7); g.emit({ k: 'hit', x: z.x, y: z.y, q: 1 }); g.move(z, Math.cos(p.a) * .35, Math.sin(p.a) * .35, .3);
    if (z.hp <= 0) g.kill(z, 'shot'); else { if (W.hits > 1) z.down = 2.4; if (z.st !== 'chase') { z.st = 'chase'; z.lx = p.x; z.ly = p.y; z.lost = 0; } }
  }
  g.emit({ k: 'fire', x: p.x, y: p.y, a: p.a, d: far, w: w.k, hit }); if (hit) SK.learn(g, p, 'gun', 1.5 * hit);
  // back = โอกาสที่ลูกยังดี เก็บคืนได้ (หน้าไม้ 7 ใน 10 ลูกดิน 1 ใน 4)
  if (W.back && g.rnd() < W.back && g.m.solid[Math.floor(p.y + Math.sin(p.a) * Math.max(.2, far - .4)) * g.m.W + Math.floor(p.x + Math.cos(p.a) * Math.max(.2, far - .4))] !== 5) { const x = p.x + Math.cos(p.a) * Math.max(.2, far - .4), y = p.y + Math.sin(p.a) * Math.max(.2, far - .4), o = g.piles.find(o => !o.bike && hyp(o.x - x, o.y - y) < 1.2); if (o) g.put(o.items, g.mk(W.am)); else g.pile(x, y, [g.mk(W.am)]); }
  // เสียงปืน: ย่านนี้แน่นขึ้นทีหลัง ฝูงรอบหน้ามาเร็วขึ้นนัดละ 1 ชั่วโมงและมากขึ้น
  g.noise(p.x, p.y, W.noise, 'gun'); if (W.noise > 40) { g.heat = Math.min(12, (g.heat || 0) + (W.hits > 1 ? 1.5 : 1)); if (!g.omen) g.horde = Math.max(g.ck + DAY * .75, Math.min(g.horde, g.horde - DAY / 24)); LF.feel(p, -.5); }
}
const GUN = { PUT, is, place, seed, stock, aim, wide, line, ammo, can, load, loaded, fire }; if (N) module.exports = GUN; else root.GUN = GUN;
})(typeof window !== 'undefined' ? window : globalThis);
