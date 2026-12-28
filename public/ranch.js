'use strict';
// 🐄 the ranch animals
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part ranch.js` line, inside game.js's wrapper)
// 🐄 the ranch: chickens, pigs and cows wander their yards. Positions come from the clock alone, so everyone sees the same herd.
const rbarnLbl = s => { const W = G.ranch?.work?.[s.k], r = me.ranch?.[s.k], left = r ? Math.ceil((r - Date.now() - clockOff) / 1000) : 0; return !W || me.career !== 'rancher' ? s.label : !r ? `${s.icon} ให้อาหาร` : left > 0 ? `⏳ อีก ${left} วิ` : `${s.icon} ${W.got}`; };
const ranchOpen = () => { const R = G.ranch; return !!R && G.map.tiles[R.y1]?.[R.gate[0]] !== 'o'; };
const AN_PAL = { W: '#f6f5ef', G: '#d5d3c8', r: '#d8383a', o: '#f29a1f', k: '#262222', y: '#e3a12b', P: '#f4a9b8', D: '#d98197', n: '#e57e98', B: '#2e2a2a', h: '#eadfc4', b: '#8a5a3a' };
const AN_ART = {   // side view facing right: body rows, then two sets of leg rows (walk frames)
  chicken: { h: .62, rows: ['....rr....', '...WWWW...', '...WWkWoo.', 'W..WWWW...', 'WW.WWWW...', 'WWWWWWW...', '.GWWWWG...', '..GGGG....'], legs: [['...y.y....', '..yy.yy...'], ['....yy....', '...yy.y...']] },
  pig: { h: .78, rows: ['.........DD...', 'D.PPPPPPPPPP..', '.PPPPPPPPPPkP.', 'PPPPPPPPPPPPnn', 'PPPPPPPPPPPPnn', '.PPPPPPPPPPPP.', '..DPPPPPPPPD..'], legs: [['..DD.DD.DD.DD.', '..DD.DD.DD.DD.'], ['.DD..DD..DD.DD', '.DD...DD.DD..D']] },
  cow: { h: 1.25, rows: ['............h.h.', '...........BBBB.', 'BWWWWWWWWWWBkBBn', 'BBBWWWWBBWWWBBnn', 'WBBBWWWBBBWWWW..', 'WWBWWWWWBWWWWW..', 'WWWWWWWWWWWWWW..', '.WWWWWWWWWWWWW..'], legs: [['.WW.WW...WW.WW..', '.kk.kk...kk.kk..'], ['WW..WW..WW..WW..', 'kk...kk.kk...kk.']] },
};
const anCache = new Map();
function anImg(k, f) {   // the pixel art as a little canvas (1 px per cell), cached
  const key = k + f; let c = anCache.get(key); if (c) return c;
  const A = AN_ART[k], rows = [...A.rows, ...A.legs[f]], w = rows[0].length, h = rows.length;
  c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (AN_PAL[ch]) { g.fillStyle = AN_PAL[ch]; g.fillRect(x, y, 1, 1); } }));
  anCache.set(key, c); return c;
}
const anRnd = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function ranchAnimals(now) {
  const out = [], R = G.ranch; let id = 0;
  for (const p of R.pens) for (let i = 0; i < p.n; i++, id++) {
    const P = p.k === 'cow' ? 13 : p.k === 'pig' ? 9 : 5, walk = p.k === 'chicken' ? .35 : .5, ts = now / 1000 / P + anRnd(id, 7), n = Math.floor(ts), f = ts - n;
    const pt = j => [p.x0 + anRnd(id, j * 2) * (p.x1 - p.x0), p.y0 + anRnd(id, j * 2 + 1) * (p.y1 - p.y0)];
    const a = pt(n - 1), b = pt(n), u = Math.min(1, f / walk), e = u * u * (3 - 2 * u);
    out.push({ k: p.k, id, x: a[0] + (b[0] - a[0]) * e, y: a[1] + (b[1] - a[1]) * e, left: b[0] < a[0], moving: u < 1, peck: p.k === 'chicken' && u >= 1 && Math.sin(now / 160 + id) > .6 });
  }
  return out;
}
const AN_N = { chicken: 5, pig: 5, cow: 4 }, AN_IDLE = { chicken: 'an_chicken_peck', pig: 'an_pig_sleep', cow: 'an_cow_eat' };
function drawAnimal(q, X, Y) {
  const sp = atlas?.sprites?.['an_' + q.k + '0'];
  if (sp && atlasImg) {   // the painted frames (tools/add_ranch.py): walk cycle while moving; peck / doze / graze while still
    const t = performance.now(), idle = !q.moving && (q.k === 'chicken' ? q.peck : Math.sin(t / 2600 + q.id * 1.7) > .2);
    const name = q.moving ? `an_${q.k}${Math.floor(t / 150 + q.id) % AN_N[q.k]}` : idle ? AN_IDLE[q.k] : `an_${q.k}0`, s = atlas.sprites[name] || sp;
    const k = q.k === 'chicken' ? .75 : 1, w = s[2] / atlas.tile * TS * k, h = s[3] / atlas.tile * TS * k, x = q.x * TS + X, y = q.y * TS + Y; if (x < -90 || y < -90 || x > VW + 90 || y > VH + 90) return;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x, y, w * .38, TS * .09, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (q.left) ctx.scale(-1, 1); aDraw(atlas.sprites[name] ? name : 'an_' + q.k + '0', s, -w / 2, -h, w, h); ctx.restore(); return;
  }
  const A = AN_ART[q.k], c = anImg(q.k, q.moving && Math.floor(performance.now() / 170 + q.id) % 2 ? 1 : 0), px = TS * A.h / c.height, w = c.width * px, h = c.height * px;
  const x = q.x * TS + X, y = q.y * TS + Y; if (x < -60 || y < -60 || x > VW + 60 || y > VH + 60) return;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y, w * .4, TS * .08, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(x), Math.round(y + (q.peck ? px : 0) - (q.moving && q.k !== 'cow' ? Math.abs(Math.sin(performance.now() / 110 + q.id)) * px : 0)));
  if (q.left) ctx.scale(-1, 1); ctx.drawImage(c, -w / 2, -h, w, h); ctx.restore();
}
