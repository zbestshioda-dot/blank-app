'use strict';
// 🎆 fireworks (part of game.js, see server/static.js): New Year's midnight, weddings, a treat for the whole town. Rockets rise, burst into flowers,
// rings, hearts, stars, gold willows and the year itself, and light up the ground. Drawn over the night (the old dotted rings lay under it and
// could hardly be seen); the town turns a little darker while they last, so they show by day too. The places are picked on your own screen.
const FW_AT = { x: 50, y: 33.6 };   // the fountain
const FW_COL = { gold: '255,196,84', red: '255,96,82', pink: '255,130,190', violet: '184,136,255', blue: '102,182,255', green: '116,236,152', white: '255,244,222' };
const FW_BITS = { 0: '0E11111111110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E', 4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C' };   // 5 x 7 dots a digit, a byte a row
let FWQ = [], FWB = [], fwDim = 0, fwT = 0, fwSec = 0, fwUpAt = 0, fwBoomAt = 0;   // waiting, in the air
const fwRnd = (a, b) => a + Math.random() * (b - a), fwPick = a => a[Math.floor(Math.random() * a.length)];
// the sparks of a shape: [x, y (1 = its full size), 1 when it has the second colour]
const FW_SHAPE = {
  peony: () => fwBall(64), double: () => [...fwBall(48), ...fwBall(26).map(([x, y]) => [x * .5, y * .5, 1])], willow: () => fwBall(40).map(([x, y], i) => [x * (.7 + i % 4 * .1), y * (.7 + i % 4 * .1) - .12]),
  ring: () => [...Array.from({ length: 34 }, (_, i) => { const a = i / 34 * 6.283; return [Math.cos(a), Math.sin(a) * .42]; }), ...fwBall(22).map(([x, y]) => [x * .42, y * .42, 1])],
  palm: () => Array.from({ length: 44 }, (_, i) => { const a = (i % 11) / 11 * 6.283 + .2, r = .62 + Math.floor(i / 11) * .13; return [Math.cos(a) * r, Math.sin(a) * r, i % 2]; }),
  heart: () => Array.from({ length: 44 }, (_, i) => { const a = i / 44 * 6.283; return [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17]; }),
  star: () => Array.from({ length: 50 }, (_, i) => { const u = i / 5 % 1, k = Math.floor(i / 5), c = j => { const a = j * Math.PI / 5 - Math.PI / 2, r = j % 2 ? .42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }, p = c(k), q = c(k + 1); return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; }),
};
const fwBall = n => Array.from({ length: n }, (_, i) => { const z = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - z * z), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a)]; });
const fwMemo = {}, fwShape = k => fwMemo[k] ||= FW_SHAPE[k]();
function fwText(s) {   // digits in dots, a cell apart, the middle at 0,0 (dots between neighbours too: a solid line of light)
  return fwMemo['t' + s] ||= [...String(s)].flatMap((ch, n, all) => {
    const b = FW_BITS[ch] || '', on = (c, r) => r >= 0 && r < 7 && c >= 0 && c < 5 && parseInt(b.substr(r * 2, 2), 16) >> (4 - c) & 1, x0 = n * 6 - (all.length * 6 - 2) / 2, o = [];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (on(c, r)) { o.push([x0 + c, r - 3]); if (on(c + 1, r)) o.push([x0 + c + .5, r - 3]); if (on(c, r + 1)) o.push([x0 + c, r - 2.5]); for (const d of [-1, 1]) if (on(c + d, r + 1) && !on(c + d, r) && !on(c, r + 1)) o.push([x0 + c + d / 2, r - 2.5]); }
    return o;
  });
}
const FW_MIX = [['peony', 'red', 'gold'], ['double', 'blue', 'white'], ['peony', 'violet', 'pink'], ['ring', 'green', 'gold'], ['double', 'gold', 'red'], ['palm', 'gold', 'white'], ['peony', 'green', 'white'], ['ring', 'pink', 'violet'], ['heart', 'pink', 'pink'], ['star', 'gold', 'gold'], ['double', 'pink', 'white'], ['willow', 'gold', 'gold']];
function fwShow(m) {
  const T = performance.now() + 250, low = FX_LOW || townMotion.matches, add = (ms, [kind, a, b], u, v, s = 1, txt) => FWQ.push({ at: T + ms, kind, c: [a, b], u, v, s, txt, all: m.k === 'ny' || m.sea });
  if (m.k === 'ny') {   // 🎇 the turn of the year: about 40 seconds
    const G = ['willow', 'gold', 'gold'], y = m.y - (window.LT_LANG === 'en' ? 543 : 0), year = ms => { add(ms, ['text', 'gold', 'gold'], .5, .3, 1, y); for (const u of [.14, .86]) add(ms + 150, G, u, .3, .9); };
    toast(`🎆 สวัสดีปีใหม่ ${y}!`, '🎆'); year(0);
    for (let i = 0; i < 17; i++) add(2600 + i * 430, FW_MIX[i % 8], i % 2 ? fwRnd(.58, .88) : fwRnd(.12, .42), fwRnd(.16, .42), fwRnd(.75, 1.05));
    [.2, .5, .8].forEach((u, i) => add(10400 + i * 260, ['heart', ['pink', 'red', 'pink'][i], 'pink'], u, i === 1 ? .24 : .34, .95));
    for (let i = 0; i < 18; i++) add(12800 + i * 410, fwPick(FW_MIX), fwRnd(.12, .88), fwRnd(.14, .44), fwRnd(.7, 1.1));
    [.2, .5, .8].forEach((u, i) => add(20800 + i * 260, ['star', i === 1 ? 'white' : 'gold', 'gold'], u, i === 1 ? .24 : .34, .95));
    for (let i = 0; i < 9; i++) add(22800 + i * 700, i % 3 ? fwPick(FW_MIX) : G, fwRnd(.15, .85), fwRnd(.16, .36), fwRnd(.9, 1.2));
    for (let i = 0; i < 26; i++) add(29600 + i * 170, FW_MIX[i % 12], fwRnd(.08, .92), fwRnd(.12, .5), fwRnd(.7, 1.1));
    year(35200);
  } else {
    const f = G.fireworks?.[m.k]; if (!f) return;
    if (!m.sea) toast(`🎆 ${m.n} จุดพลุ${f.name}ที่ลานน้ำพุ!`, '🎆');   // (sea = over the village on the water, a repair is done)
    const love = /💞/.test(m.n), H = [['heart', 'pink', 'pink'], ['heart', 'red', 'red'], ['double', 'pink', 'white'], ['peony', 'red', 'pink']];   // a wedding: hearts
    for (let i = 0; i < f.n; i++) add(i / f.n * f.dur * 1000 + fwRnd(0, 200), love && i % 3 ? H[i % 4] : fwPick(FW_MIX), fwRnd(.12, .88), fwRnd(.14, .44), fwRnd(.75, 1.1));
  }
  if (low) FWQ = FWQ.filter((q, i) => q.txt || i % 2);
}
// over the lights of the night, under the names
function drawFw(X, Y, dark, room) {
  const now = performance.now(), dt = Math.min(100, now - fwT), ny = wd?.fest?.ny; fwT = now;
  if (ny) {   // the last ten seconds of the year, one by one in the sky
    const s = Math.ceil((ny - Date.now() - clockOff) / 1000);
    if (s !== fwSec) { fwSec = s; if (s > 0 && s <= 10 && !room) { FWB.push({ kind: 'text', txt: s, big: 1, at: now - 60, up: 0, L: 1050, c: ['gold', 'gold'] }); FX.play('fwtick', s); } }
  }
  if (!FWQ.length && !FWB.length && fwDim < .01) return;
  const m = P.get(myId), show = !room && !hgIn(), near = show && m && drawArea?.id === 'town' && Math.hypot(m.rx - FW_AT.x, m.ry - FW_AT.y) < 18, size = clamp(Math.min(VW, VH) / TS * .27, 1.7, 4.2);
  FWQ = FWQ.filter(q => {
    if (now < q.at) return true; if (now - q.at > 1500 || !(q.all ? show : near)) return false;
    const x = (q.u * VW - X) / TS, y = (q.v * VH - Y) / TS, from = q.all && nyCrate(X, Y), low = clamp(VH * .4 / TS, 3, 8);
    FWB.push({ ...q, x, y, R: size * q.s, up: q.txt ? 700 : fwRnd(700, 950), L: q.txt ? 4600 : q.kind === 'willow' ? 2900 : q.kind === 'palm' ? 2300 : 1900, x0: from && Math.random() < .5 ? from[0] : x + fwRnd(-.9, .9), y0: from ? Math.max(from[1], y + 3) : y + low, rot: q.kind === 'heart' || q.kind === 'star' ? fwRnd(-.18, .18) : fwRnd(-.5, .5) });
    if (now - fwUpAt > 380) { fwUpAt = now; FX.play('fwup'); } return false;
  });
  fwDim += ((show && (FWB.length || FWQ[0]?.at < now + 900 && (FWQ[0].all || near)) ? 1 : 0) - fwDim) * Math.min(1, dt / 420);
  if (!show) { FWB = []; return; }
  ctx.save(); if (fwDim > .01) { ctx.fillStyle = `rgba(7,9,34,${(fwDim * Math.max(.3, .5 - dark * .45)).toFixed(3)})`; ctx.fillRect(0, 0, VW, VH); }
  ctx.lineCap = 'round'; const still = townMotion.matches;
  FWB = FWB.filter(b => {
    const e = now - b.at - b.up, px = b.big ? VW / 2 : b.x * TS + X, py = b.big ? VH * .3 : b.y * TS + Y, dot = Math.max(2, Math.round(TS / 13)); if (e > b.L) return false;
    if (e < 0) {   // the rocket: a bright head, a tail of sparks
      const at = u => { const q = 1 - (1 - u) ** 2; return [(b.x0 + (b.x - b.x0) * q + Math.sin(u * 9) * .05) * TS + X, (b.y0 + (b.y - b.y0) * q) * TS + Y]; }, u = clamp(1 + e / b.up, 0, 1);
      for (let i = 7; i >= 0; i--) { const v = u - i * .028; if (v < 0) continue; const [x, y] = at(v), s = Math.max(1, Math.round(dot * (1 - i * .1))); ctx.fillStyle = `rgba(${i ? FW_COL.gold : FW_COL.white},${(1 - i / 8).toFixed(2)})`; ctx.fillRect(Math.round(x + (i ? Math.sin(i * 5 + b.at) * dot * .4 : 0)), Math.round(y), s, s); }
      return true;
    }
    if (!b.lit) { b.lit = 1; if (!b.big && now - fwBoomAt > 150) { fwBoomAt = now; FX.play('fwboom', b.txt ? 1.2 : b.s); } }
    const k = e / b.L, txt = b.txt !== undefined, R = (b.R || size) * TS, c0 = FW_COL[b.c[0]], c1 = FW_COL[b.c[1]];
    if (!still) { const fl = 1 - e / 480, r = R * (txt ? 2.4 : 1.9); if (fl > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fl * fl * (b.big ? .3 : .62); ctx.drawImage(fwGlow(c0), px - r, py - r, r * 2, r * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } }   // the flash: everything under it lights up for a moment
    const hold = b.big ? .8 : txt ? .62 : .5, S = txt ? fwText(b.txt) : fwShape(b.kind), slow = b.kind === 'willow' || b.kind === 'palm', cell = b.big ? Math.min(TS * .62, VH * .05) : Math.min(TS * .46, VW * .84 / 24), cs = Math.cos(b.rot || 0), sn = Math.sin(b.rot || 0);
    const out = q => (1 - Math.exp(-(txt ? 13 : slow ? 3.6 : 5) * q)), fall = q => txt ? Math.max(0, q - hold) ** 2 * TS * 5 : q * q * R * (slow ? .95 : .34), pos = (d, q) => { const o = out(q); return txt ? [px + d[0] * cell * o, py + d[1] * cell * o + fall(q)] : [px + (d[0] * cs - d[1] * sn) * R * o, py + (d[0] * sn + d[1] * cs) * R * o + fall(q)]; };
    const A = k < hold ? 1 : 1 - (k - hold) / (1 - hold), tail = txt ? 0 : slow ? .16 : .07, blink = Math.floor(now / 70);
    for (const [g, c] of [[0, c0], [1, c1]]) {
      const L = S.filter((d, i) => (d[2] || 0) === g && (still || k < hold + .05 || (i * 7 + blink) % 3)); if (!L.length) continue;
      if (tail) { ctx.strokeStyle = `rgba(${c},${(A * (slow ? .6 : .42)).toFixed(2)})`; ctx.lineWidth = Math.max(1, dot * .6); ctx.beginPath(); for (const d of L) { const p = pos(d, Math.max(0, k - tail)), q = pos(d, k); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); } ctx.stroke(); }
      const P = L.map(d => pos(d, k)), z = txt ? Math.max(2, Math.round(cell * .46)) : dot, put = (col, a, s) => { ctx.fillStyle = `rgba(${col},${a.toFixed(2)})`; ctx.beginPath(); for (const p of P) ctx.rect(Math.round(p[0] - s / 2), Math.round(p[1] - s / 2), s, s); ctx.fill(); };
      if (txt) put('42,22,12', A, z + 4); else if (!FX_LOW) put(c, A * .3, z * 2 + 1);   // digits: the town's dark edge; sparks: a soft pixel of their own colour round them
      put(c, A, z); if (k < .16) put(FW_COL.white, (1 - k / .16) * .95, z);   // white-hot at first
      if (slow && k > .4) { ctx.fillStyle = `rgba(${FW_COL.white},${(A * .9).toFixed(2)})`; for (let i = blink % 5; i < P.length; i += 5) ctx.fillRect(Math.round(P[i][0] + Math.sin(i * 3 + blink) * TS * .2), Math.round(P[i][1] - TS * .15), dot - 1, dot - 1); }   // it crackles as it falls
    }
    return true;
  });
  ctx.restore();
}
function fwGlow(c) {
  return fwMemo['g' + c] ||= (() => { const k = document.createElement('canvas'); k.width = k.height = 96; const g = k.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48); [[0, .95], [.12, .6], [.4, .2], [1, 0]].forEach(([p, a]) => r.addColorStop(p, `rgba(${c},${a})`)); g.fillStyle = r; g.fillRect(0, 0, 96, 96); return k; })();
}
