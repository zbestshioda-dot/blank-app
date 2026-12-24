'use strict';
// 🎄 New Year in town (part of game.js, see server/static.js): from 20 December to 5 January, every year by the calendar (or while the admin tries the festival out),
// the square gets a welcome arch, a lit tree with presents, a countdown board, a photo frame and the firework crate, every street lamp a wreath. Drawn only:
// nothing stands in anyone's way, the middle of the square stays open. Art: tools/cut_newyear.py
const NY_AT = [['arch', 50, 23.6], ['tree', 60.3, 26.9], ['gifts', 58.8, 27.1], ['board', 40.2, 27.4], ['frame', 40.6, 36.7], ['balloons', 39, 36.1], ['crate', 58.95, 24.7]];   // [piece, x, its foot]
let NYJ = null, NYIMG = null, nyAsked = false, nyWas = [0, 0], nySign = null;
function nyYear() {   // the year being welcomed (2027) while the town is dressed up, else 0; looked up every few seconds (the arch's words are painted again then too, in case their font came late)
  const n = Date.now() + clockOff; if (Math.abs(n - nyWas[0]) < 4000) return nyWas[1];
  const d = new Date(n + 7 * 3600e3), m = d.getUTCMonth(), day = d.getUTCDate(), y = d.getUTCFullYear(); nySign = null;
  nyWas = [n, m === 0 && day <= 5 ? y : m === 11 && day >= 20 || wd?.fest?.id === 'newyear' ? y + 1 : 0]; return nyWas[1];
}
const nyOn = () => {
  if (drawArea?.id !== 'town' || !nyYear()) return false;
  if (!nyAsked) { nyAsked = true; fetch('assets/newyear.json?v=1').then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { NYJ = j; NYIMG = im; }; im.src = 'assets/newyear.webp?v=2'; }).catch(() => { nyAsked = false; }); }
  return !!NYJ;
};
const nyCrate = (X, Y) => { const [, x, y] = NY_AT[6]; return nyOn() && x * TS + X > 0 && x * TS + X < VW && y * TS + Y < VH && y * TS + Y > VH * .5 ? [x, y - 1.2] : null; };   // rockets start from it when it is in view
function nyPic(n, x, y, X, Y) {
  const q = NYJ.s[n], k = TS / NYJ.tile, w = q[2] * k, h = q[3] * k, l = Math.round(x * TS + X - w / 2), top = Math.round(y * TS + Y - h);
  ctx.drawImage(NYIMG, q[0], q[1], q[2], q[3], l, top, Math.round(w), Math.round(h)); return [l, top, k];
}
function nyEnts(ents, vis) {
  if (!nyOn()) return;
  for (const [n, x, y] of NY_AT) if (vis(x, y, 6)) ents.push([y, 41, { draw(X, Y) {
    const w = NYJ.s[n][2] / NYJ.tile, m = P.get(myId), behind = n === 'arch' && m && Math.abs(m.rx - x) < 2.2 && m.ry < y && m.ry > y - 4.4;   // walking behind its board: it lets you through
    if (n === 'arch') for (const s of [-1, 1]) softShadow((x + s * 1.66) * TS + X, y * TS + Y - TS * .08, TS * .5, TS * .16, .3); else softShadow(x * TS + X, y * TS + Y - TS * .12, w * TS * .5, TS * .22, .3);
    ctx.save(); if (behind) ctx.globalAlpha = .55; const [l, t, k] = nyPic(n, x, y, X, Y); if (n === 'arch') nyWelcome(l, t, k); else if (n === 'board') nyClock(l, t, k); ctx.restore();
  } }]);
  lightProps(); for (const p of LP.lamp) if (p.s === 'o_lamp' && vis(p.x, p.y, 3)) ents.push([p.y + .01, 41, { draw(X, Y) { nyPic('wreath', p.x, p.y - 1.42, X, Y); } }]);
}
// the arch's words, bent along its board; painted once, then copied
function nyWelcome(l, t, k) {
  const s = window.LT_LANG === 'en' ? 'Happy New Year ' + nyYear() : 'สวัสดีปีใหม่ ' + (nyYear() + 543), key = s + k + DPR;
  if (nySign?.key !== key) {
    const c = document.createElement('canvas'), q = NYJ.s.arch, g = c.getContext('2d'), z = k * DPR, font = f => g.font = `700 ${f}px 'Kodchasan','Noto Sans Thai',sans-serif`; c.width = Math.ceil(q[2] * z); c.height = Math.ceil(80 * z); c.key = key; g.scale(z, z); font(20); font(Math.min(21, 20 * 129 / g.measureText(s).width));
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#9d2a20'; const R = 155, L = s.match(/[^\u0E31\u0E34-\u0E3A\u0E47-\u0E4E][\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]*/g), W = L.map(x => g.measureText(x).width); let at = -W.reduce((a, b) => a + b) / 2;   // a letter with its vowel and tone marks turns as one
    L.forEach((x, i) => { const a = (at + W[i] / 2) / R; at += W[i]; g.save(); g.translate(q[2] / 2 + Math.sin(a) * R, 33 + R - Math.cos(a) * R); g.rotate(a); g.fillText(x, 0, 0); g.restore(); }); nySign = c;
  }
  ctx.drawImage(nySign, l, t, nySign.width / DPR, nySign.height / DPR);
}
// the board: days left, the last day by the second, then the new year itself
function nyClock(l, t, k) {
  const y = nyYear(), left = (wd?.fest?.ny || Date.parse(`${y}-01-01T00:00:00+07:00`)) - Date.now() - clockOff, s = Math.ceil(left / 1000), two = n => String(n).padStart(2, '0'), en = window.LT_LANG === 'en';
  const [small, big] = left <= 0 ? ['สวัสดีปีใหม่', en ? y : y + 543] : left > 864e5 ? ['นับถอยหลังปีใหม่', en ? `${Math.ceil(left / 864e5)} days left` : `อีก ${Math.ceil(left / 864e5)} วัน`] : ['นับถอยหลังปีใหม่', `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`];
  const x = l + 64 * k, put = (v, f, dy, c) => { const font = z => ctx.font = `700 ${(z * k).toFixed(1)}px 'Kodchasan','Noto Sans Thai',sans-serif`; font(f); const w = ctx.measureText(v).width / k; if (w > 96) font(f * 96 / w); ctx.fillStyle = c; ctx.fillText(v, x, t + dy * k); };
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; put(small, 11.5, 46, '#e9d9b4'); put(String(big), 25, 70, '#ffc95e');
}
// after dark: the painted bulbs twinkle, the star, the board and the arch glow (called with the town's lamps, traffic.js)
function nyLights(X, Y, dark, tn, still) {
  if (!nyOn()) return; const on = (x, y, r) => x * TS + X > -r * TS && x * TS + X < VW + r * TS && y * TS + Y > -r * TS && y * TS + Y < VH + r * TS;
  const soft = (rgb, r, x, y, a) => glowAt(glowImg(rgb, TS * r), x * TS + X, y * TS + Y, dark * a), warm = glowImg('255,214,130', TS * .3);
  for (const [n, x, y] of NY_AT) {
    if (!on(x, y - 2, 5)) continue;
    if (n === 'tree') { soft('255,190,110', 2.6, x, y - 2.2, .5); soft('255,226,140', 1, x, y - 4.2, .9); } else if (n === 'arch') soft('255,206,140', 2.2, x, y - 3.8, .5); else if (n === 'board') soft('255,190,90', 1.6, x, y - 1.5, .4);
    (NYJ.b[n] || []).forEach(([u, v], i) => glowAt(warm, (x + u) * TS + X, (y + v) * TS + Y, dark * (still ? 1.2 : .75 + Math.sin(tn / 330 + i * 2.3) * .75)));
  }
}
