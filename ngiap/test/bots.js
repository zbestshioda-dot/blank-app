// บอตลองเล่นขั้น A: node ngiap/test/bots.js [รอบ] · rush = เดินดุ่มเปิดไฟ · care = ย่องและสู้ · lure = ใช้เสียงล่อ
const { Game, WEAPON } = require('../public/js/sim.js'), hyp = Math.hypot, DT = .05;
function play(kind, seed) {
  const g = new Game(seed), p = g.p, m = g.m, plan = [];
  const go = (x, y, use) => plan.push({ x, y, use }), B = i => m.boxes[i];
  go(25.4, 43, 'box'); go(25.4, 48.5, 'box'); go(23.5, 51.4, 'door'); go(23.5, 53.5);
  if (kind === 'lure') { go(51.6, 54.5); go(52.6, 47.4, 'ctrl'); go(53, 44, 'wait'); } else if (kind === 'care') { go(31.5, 53.5); go(31.5, 51.4); go(33.4, 49.5, 'box'); go(31.5, 53.5); }
  go(53.5, 40); if (kind === 'care') { go(53.5, 27); go(53.5, 13); go(47.5, 12.6, 'door'); go(47.5, 15.6); } else { go(51, 28.4); go(41.5, 28.4, 'door'); go(41.5, 25.8); go(37.5, 20.6, 'door'); go(38.4, 16.6); } go(44.6, 16.6, 'radio');
  if (kind === 'rush') { go(37.5, 20.6); go(41.5, 26); go(41.5, 28.4); } else { go(47.5, 15.6, 'door'); go(47.5, 12.6); go(53.5, 13); if (kind === 'lure') { go(53.5, 27); go(53.5, 39); } }
  go(51, 28.6); go(53.5, 40); go(52, 54.5); go(23.5, 53.5); go(23.5, 51); go(21.6, 50.4); go(21, 48.8, 'stairs');
  let k = 0, wait = 0, react = 0, thr = 0, hold = 0, last = 0, pt = 0, stuck = 0, lx = 0, ly = 0;
  for (let n = 0; n < 20 * 60 * 12 && !g.over; n++) {
    const i = { mx: 0, my: 0, run: 0, sneak: 0, aim: null, hold: false, assist: .2 }, s = plan[k], L = g.z.filter(z => z.st !== 'dead'), ch = L.filter(z => (z.st === 'chase' || z.st === 'grab') && hyp(z.x - p.x, z.y - p.y) < 5 && g.los(p.x, p.y, z.x, z.y)).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y)), c = ch[0];
    if (kind === 'rush') p.light = 1;
    const d = c ? hyp(c.x - p.x, c.y - p.y) : 99;
    if (p.grabs.length) { react += DT; if (react > .4) { g.push(); react = 0; } } else { react = 0;
      if (p.act) { } else if (c && d < 3 && kind !== 'rush' && ch.length <= 3) { i.aim = Math.atan2(c.y - p.y, c.x - p.x); if (p.sta < 12) { if (d < 1.2 && p.sta >= 6) g.push(); i.mx = -Math.cos(i.aim); i.my = -Math.sin(i.aim); } else { hold += DT; i.hold = !(d < WEAPON[g.weapon.k].reach - .1 && (p.charge > .97 || d < 1 && p.charge > .3)); if (d < 1.4) { i.mx = -Math.cos(i.aim) * .9; i.my = -Math.sin(i.aim) * .9; } } }
      else if (s) { const dd = hyp(s.x - p.x, s.y - p.y); if (kind === 'lure' && p.bottle && ch.length > 1 && thr < g.t) { thr = g.t + 6; p.a = Math.atan2(c.y - p.y, c.x - p.x) + 1.2; g.throwTo(9); }
        if (dd > .45) { const w = g.way(p, s.x, s.y) || [s.x, s.y], a = Math.atan2(w[1] - p.y, w[0] - p.x), q = L.some(z => hyp(z.x - p.x, z.y - p.y) < 8 && z.st !== 'chase'); i.mx = Math.cos(a); i.my = Math.sin(a); i.run = ch.length > 0; i.sneak = kind !== 'rush' && q && !ch.length;
          const X = Math.floor(w[0]), Y = Math.floor(w[1]); if (g.shut(X, Y) && hyp(X + .5 - p.x, Y + .5 - p.y) < 1.4) { const o = g.near(); if (o && o.k === 'door') g.use(); } }
        else if (s.use === 'wait') { wait += DT; if (wait > 14) k++; }
        else if (s.use) { const o = g.near(); if (s.use === 'door') { if (!g.doorAt(Math.floor(s.x), Math.round(s.y + (s.y > 50 ? .1 : -1.4))) || 1) { const dr = m.doors.find(D => hyp(D.x + .5 - p.x, D.y + .5 - p.y) < 1.6); if (dr && !dr.open && !dr.broken) { if (!g.near() || g.near().k !== 'door') k++; else g.use(); } else k++; } } else if (o && o.k === s.use) { if (s.use === 'ctrl' && g.spk.on > 0) k++; else g.use(); } else k++; }
        else k++; } }
    if (p.hp < 60 && p.aid && !c && !p.act) g.bandage();
    stuck = hyp(p.x - lx, p.y - ly) < .02 && !p.act ? stuck + DT : 0; lx = p.x; ly = p.y; if (stuck > 25) { g.over = (c || p.grabs.length ? 'pinned ' : 'stuck ') + k + ' ' + p.x.toFixed(1) + ',' + p.y.toFixed(1); }
    g.step(DT, i); g.ev.length = 0; if (!Number.isFinite(p.x + p.y + p.sta)) throw new Error('NaN');
  }
  return { over: g.over || 'time', t: g.t, k, ...g.st };
}
module.exports = { play };
if (require.main === module) { const N = +process.argv[2] || 60, KINDS = process.argv[3] ? [process.argv[3]] : ['rush', 'care', 'lure'], med = a => a.sort((x, y) => x - y)[a.length >> 1]; for (const kind of KINDS) { const r = []; const t0 = Date.now(); for (let s = 1; s <= N; s++) r.push(play(kind, s * 77)); const w = r.filter(x => x.over === 'win'); console.log(kind, 'ชนะ', w.length + '/' + N, 'ไม่โดนกัด', w.filter(x => !x.bites).length, 'นาทีกลาง', (med(w.map(x => x.t)) / 60 || 0).toFixed(1), 'ฆ่า', med(r.map(x => x.kills)), 'ถูกเห็น', med(r.map(x => x.seen)), 'ล่อได้', med(r.map(x => x.lured)), 'ตายที่ขั้น', JSON.stringify(r.filter(x => x.over === 'dead').reduce((a, x) => (a[x.k] = (a[x.k] || 0) + 1, a), {})), [...new Set(r.map(x => x.over).filter(x => !/win|dead/.test(x)))].slice(0, 5), (Date.now() - t0) + 'ms'); } }
