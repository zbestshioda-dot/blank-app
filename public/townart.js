'use strict';
// 🏘️ small living things of the town (part of game.js, see server/static.js): the market stalls players open, the boats at the piers, the street clock
const TALL = {}, tallOf = s => TALL[s] || (atlas ? TALL[s] = Math.max(4, Math.ceil((atlas.sprites[s]?.[3] || 0) / atlas.tile) + 1) : 4);   // a thing is drawn while its foot is still this many tiles below the screen: as many as it is tall
// 🏮 a stall: assets/stalls_map.webp (tools/cut_town4.py), one frame a theme, 3 tiles wide. The seller stands behind the counter, its name is on the board
const BOB = new Set(['s_sail', 's_boat', 's_buoy', 'd_swan', 'd_rowboat', 'd_longtail', 'w_turtle']);   // afloat: they rise and fall a little
let STALL_IMG = null; const STALL_TH = ['classic', 'gold', 'sakura', 'neon'];
function drawStall(st, X, Y) {
  if (!STALL_IMG) { STALL_IMG = new Image(); STALL_IMG.src = seaFile('stalls_map'); }
  const im = STALL_IMG; if (!im.naturalWidth) return;
  const fw = im.naturalWidth / 4, w = TS * 3, h = w * im.naturalHeight / fw, x = st.x * TS + X, y = (st.y + .5) * TS + Y;
  ctx.drawImage(im, Math.max(0, STALL_TH.indexOf(st.th)) * fw, 0, fw, im.naturalHeight, Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h));
  const t = `${st.sign} (${st.c})`, max = TS * 1.86, f = k => ctx.font = `700 ${Math.round(TS * k)}px Kodchasan,sans-serif`; ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2f1a0c';
  f(.27); f(Math.max(.17, Math.min(.27, .27 * max / ctx.measureText(t).width))); ctx.fillText(t, x, y - TS * 2.55, max); ctx.restore();
}
// ⛵ a boat tied up at a pier rocks a little, with a ripple round its hull
const BOATS = { d_swan: 1, d_rowboat: 1, d_longtail: 1, d_ferry0: 1 };
// 🔮 the ritual ground in the toxic forest is asleep; between midnight and four its fires, runes and candles glow by themselves, the altar never does (its lit pictures rt_altar1–5 wait for the day it opens)
const RITE_GLOW = { rt_fire0: t => 'rt_fire' + (1 + Math.floor(t / 260) % 2), rt_rune0: () => 'rt_rune1', rt_candle0: () => 'rt_candle1', rt_stand0: () => 'rt_stand1' };
const riteSpr = (n, t) => { const f = RITE_GLOW[n], h = hourNow(); return f && h < 4 ? f(t) : n; };
function drawBoat(e, X, Y, t) {
  const s = atlas?.sprites[e.s]; if (!s) return;
  // The front-facing hulls use transparent padding to keep the original moorings.
  const hull = e.s === 'd_longtail' ? .25 : e.s === 'd_ferry0' ? .47 : e.s === 'd_swan' ? .69 : 1;
  const k0 = e.sc || 1, w = s[2] / atlas.tile * TS * k0 * hull, b = ECO || FX_LOW || townMotion.matches ? 0 : Math.sin(t / 900 + e.x);
  ctx.lineWidth = Math.max(1, TS / 28);
  for (const [k, a] of [[.47, .5], [.56, .22]]) { ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.ellipse(e.x * TS + X, (e.y - .22) * TS + Y, w * k + b, TS * (k - .13) * k0, 0, .15, Math.PI - .15); ctx.stroke(); }
  if (e.s === 'd_ferry0' && hbDraw(e, X, Y, b * .03)) return;   // ⛵ mine, as far as it is mended (boatview.js)
  spr(e.s === 'd_ferry0' && b ? 'd_ferry' + [0, 1, 0, 2][Math.floor(t / 420) % 4] : e.s, e.x, e.y + b * .03, X, Y, k0);
}
// 🕰️ the street clock on the square shows the town's own time
function clockHands(e, X, Y) {
  const x = e.x * TS + X, y = (e.y - 2.07) * TS + Y, r = .32 * TS, h = hourNow();
  ctx.save(); ctx.strokeStyle = '#2a1d14'; ctx.lineCap = 'round';
  // Cover the illustration's static hands but retain the brass rim.
  ctx.fillStyle = '#fff1cd'; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
  ctx.fillStyle = '#5c3926';
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * .88, y + Math.sin(a) * r * .88, r * (i % 3 ? .035 : .065), 0, 2 * Math.PI); ctx.fill();
  }
  for (const [a, l, w] of [[h / 12, .5, .06], [h % 1, .78, .04]]) { ctx.lineWidth = Math.max(1.5, w * TS); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a * Math.PI * 2) * r * l, y - Math.cos(a * Math.PI * 2) * r * l); ctx.stroke(); }
  ctx.restore();
}
// Decorative only. Anchor at the bottom of the visible art, not its padded cell.
const TOWN_DETAILS = [
  [0, 58.1, 117.04, 2.7], [0, 75.3, 117.04, 2.7],
  [1, 60.1, 120.4, .88], [1, 69.25, 118.65, .72],
  [2, 45.5, 27, 1.2],
  [2, 23.05, 64.75, 1.12], [2, 32.75, 64.85, 1.22],
  [3, 100.55, 56.75, .88], [3, 99.2, 65.1, .8],
  [4, 101.9, 60.65, 1.14],
  [5, 23.8, 68.9, 1.45], [5, 31.7, 69.1, 1.25], [5, 32.55, 68.6, .78]
];
const detailSheet = new Image();
detailSheet.src = 'assets/props/town_details.webp?v=1';
function townDetails(ents, vis) {
  if (!detailSheet.naturalWidth) return;
  for (const [i, x, y, size] of TOWN_DETAILS) {
    if (!vis(x, y, 3)) continue;
    ents.push([y, 41, { draw(X, Y) {
      const w = TS * size, h = i === 5 ? w * .67 : w;
      const bottom = [.79, .91, .87, .95, .99, .90][i];
      ctx.drawImage(detailSheet, i % 3 * 192, Math.floor(i / 3) * 192, 192, 192,
        Math.round(x * TS + X - w / 2), Math.round(y * TS + Y - h * bottom), w, h);
    } }]);
  }
}
