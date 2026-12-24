'use strict';
// In the square behind the north-east bench (seatbNE). Coordinates are the feet of the plinths; server/townplan.js keeps their tiles closed.
const PLAZA_BASES = [
  { rank: 0, x: 55.4, y: 27.94, height: 2.1, stone: .62, metal: ['#57300e','#a96214','#e59c20','#ffd44e','#fff294','#fffada'] },
  { rank: 1, x: 54.05, y: 28, height: 1.75, stone: .5, metal: ['#283348','#52627a','#8498ad','#bdcfdf','#e1edf7','#ffffff'] },
  { rank: 2, x: 56.75, y: 28, height: 1.6, stone: .5, metal: ['#3a1a10','#6a2f18','#9a4a24','#c06a32','#e39a5a','#ffd9a8'] }
];
const statueArt = new WeakMap();
// 🏛️ pedestal art (tools/cut_podium.py): marble + gold/silver/bronze trim, crown/wreath, sparkle. Loaded on first sight.
const PODI = new Image(); let PODM = null, podAsk = false;
const POD = [   // per rank: sheet piece, width in tiles, where the top face and the plaque sit (fraction of height)
  { ped: 'ped1', w: 1.42, top: .17, plq: .52, crown: 'crown1' },
  { ped: 'ped2', w: 1.22, top: .17, plq: .58, crown: 'crown2' },
  { ped: 'ped3', w: 1.15, top: .16, plq: .6, crown: 'wreath3' }];
function castMetal(person, metal, t) {
  if (!chImg) return null;
  const cached = statueArt.get(person);
  if (cached && t < cached.until) return cached.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = 160; canvas.height = 180;
  const g = canvas.getContext('2d');
  drawCharTo(g, person.ch, 80, 167, 1.25, 'front', 0);
  const pixels = g.getImageData(0, 0, 160, 180), data = pixels.data, W = 160;
  const A = i => i < 0 || i >= data.length ? 0 : data[i + 3];
  let top = 180, bottom = 0;
  const rowL = new Int16Array(180).fill(W), rowR = new Int16Array(180).fill(-1);   // silhouette width per row: round shading
  for (let i = 3; i < data.length; i += 4) if (data[i]) { const x = ((i - 3) / 4) % W, y = Math.floor(i / (W * 4)); if (x < rowL[y]) rowL[y] = x; if (x > rowR[y]) rowR[y] = x; }
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i+3]) continue;
    const x = (i / 4) % W, y = Math.floor(i / (W * 4));
    top = Math.min(top, y); bottom = Math.max(bottom, y);
    let light = data[i] * .3 + data[i+1] * .6 + data[i+2] * .1;
    const half = Math.max(4, (rowR[y] - rowL[y]) / 2), u = (x - (rowL[y] + rowR[y]) / 2 + half * .35) / (half * 1.35);
    light = (light - 150) * 1.1 + 150;   // carved contrast
    light = light * (.36 + .66 * Math.cos(Math.min(1.5, Math.abs(u)) )) - 45;   // a rounded, cast body lit from the left
    // cast light from the top-left: lit rim where the up/left neighbour is empty, shade where down/right is
    if (!A(i - 4) || !A(i - W * 4)) light += 70;
    if (!A(i + 4) || !A(i + W * 4)) light -= 60;
    const shine = Math.abs((x + y * .48) % 62 - 18) < 5 && light > 65;
    const tone = metal[Math.max(0, Math.min(5, Math.floor(light / 49) + (shine ? 1 : 0)))];
    const rgb = parseInt(tone.slice(1), 16);
    out[i] = rgb >> 16; out[i+1] = (rgb >> 8) & 255; out[i+2] = rgb & 255; out[i+3] = 255;
  }
  if (bottom <= top) return null;
  // dark cast outline one pixel round the figure
  for (let i = 0; i < data.length; i += 4) if (!data[i+3] && (A(i+4) || A(i-4) || A(i+W*4) || A(i-W*4))) {
    const rgb = parseInt(metal[0].slice(1), 16);
    out[i] = (rgb >> 16) * .6; out[i+1] = ((rgb >> 8) & 255) * .6; out[i+2] = (rgb & 255) * .6; out[i+3] = 255;
  }
  data.set(out);
  g.putImageData(pixels, 0, 0);
  const crop = document.createElement('canvas');
  top = Math.max(0, top - 1);
  crop.width = 160; crop.height = bottom - top + 2;
  crop.getContext('2d').drawImage(canvas, 0, -top);
  // Repaint after lazy outfit and face sheets arrive.
  statueArt.set(person, { canvas: crop, until: t + (cached ? 30000 : 1600) });
  return crop;
}
let gleamC = null;
function gleam(art, x, y, w, h, t, phase) {   // a bright band sweeping over the metal now and then
  const k = ((t / 4200 + phase) % 1) * 1.8 - .4;
  if (k < -.2 || k > 1.2) return;
  if (!gleamC) gleamC = document.createElement('canvas');
  gleamC.width = art.width; gleamC.height = art.height;
  const g = gleamC.getContext('2d');
  g.drawImage(art, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  const cx = k * (art.width + art.height), gr = g.createLinearGradient(cx - 26, 0, cx + 26, art.height * .5);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,250,225,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, art.width, art.height);
  ctx.drawImage(gleamC, x, y, w, h);
}
// the sign over the head: the rank and the whole name on a dark board with a gold / silver / bronze frame; bottom = its lower edge
function statueSign(name, rank, metal, bottom) {
  const f = Math.max(10, TS * .23), f2 = f * .82, max = TS * (rank ? 1.75 : 2.6), h = f + f2 + f * .85, top = bottom - h, F = 'Kodchasan,sans-serif';
  ctx.font = `800 ${f}px ${F}`; const nw = Math.min(max, ctx.measureText(name).width), w = Math.max(f2 * 7.4, nw + f * 1.1), x = -w / 2, r = f * .42;
  ctx.fillStyle = metal[0]; ctx.beginPath(); ctx.moveTo(-f * .4, bottom - 1); ctx.lineTo(f * .4, bottom - 1); ctx.lineTo(0, bottom + f * .42); ctx.fill(); if (!rank) { ctx.fillRect(-1.5, bottom, 3, TS * .46); }
  ctx.fillStyle = metal[0]; ctx.beginPath(); ctx.roundRect(x - 2.5, top - 2.5, w + 5, h + 5, r + 2.5); ctx.fill();
  ctx.fillStyle = metal[3]; ctx.beginPath(); ctx.roundRect(x - 1, top - 1, w + 2, h + 2, r + 1); ctx.fill();
  ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.roundRect(x + 1, top + 1, w - 2, h - 2, r); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = metal[4]; ctx.font = `700 ${f2}px ${F}`; ctx.fillText(`${window.LT_LANG === 'en' ? 'Richest no.' : 'เศรษฐีอันดับ'} ${rank + 1}`, 0, top + f2 * .5 + f * .32);
  ctx.fillStyle = '#fff6e0'; ctx.font = `800 ${f}px ${F}`; ctx.fillText(name, 0, bottom - f * .78, max);
}
function drawPlazaStatue(base, X, Y, t) {
  const { x,y,height,stone,rank,metal } = base, person = wd.statues.top[rank];
  if (!podAsk) { podAsk = true; fetch('assets/podium.json?v=1').then(r => r.json()).then(m => { PODM = m; PODI.src = 'assets/podium.webp?v=2'; }).catch(() => {}); }
  const art = castMetal(person, metal, t);
  ctx.save();
  ctx.translate(Math.round(x * TS + X), Math.round(y * TS + Y));
  const P = POD[rank], fancy = PODM && PODI.complete && PODI.naturalWidth;
  let foot, plaqueY, plaqueW;
  ctx.fillStyle = '#1d150f55'; ctx.beginPath(); ctx.ellipse(0, -TS*.04, TS*P.w*.56, TS*.16, 0, 0, Math.PI*2); ctx.fill();
  if (fancy) {
    const m = PODM[P.ped], pw = P.w * TS, ph = pw * m[3] / m[2];
    ctx.drawImage(PODI, m[0], m[1], m[2], m[3], -pw/2, -ph, pw, ph);
    foot = -ph * (1 - P.top); plaqueY = -ph * (1 - P.plq); plaqueW = pw * .5;
  } else {
    const slab = (width, offset, tall, color) => { ctx.fillStyle = color; ctx.fillRect(-width*TS/2, offset*TS, width*TS, tall*TS); };
    slab(.95, -stone, stone, '#382923'); slab(.87, -stone+.05, stone-.1, '#81614a');
    slab(1.02, -stone, .09, metal[2]); slab(.88, -stone+.12, stone-.25, '#352820');
    foot = -stone * TS; plaqueY = foot / 2; plaqueW = TS * .84;
  }
  // engraved name on the plaque: dark cut + light edge
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold ' + Math.max(9, Math.round(TS*(fancy ? .17 : .22))) + 'px sans-serif';
  const letters = Array.from(person.name), nm = letters.length > 8 ? letters.slice(0,7).join('') + '…' : person.name;
  ctx.fillStyle = '#00000088'; ctx.fillText(nm, 0, plaqueY + 1, plaqueW);
  ctx.fillStyle = metal[fancy ? 5 : 4]; ctx.fillText(nm, 0, plaqueY, plaqueW);
  if (art) {
    const h = height * TS, w = art.width * h / art.height;
    ctx.drawImage(art, -w/2, foot-h, w, h);
    if (!townMotion.matches && !ECO) gleam(art, -w/2, foot-h, w, h, t, rank * .33);
    if (fancy) {   // crown / laurel above the head, a sparkle on the gold one
      const c = PODM[P.crown], cw = TS * (rank ? .42 : .5), ch = cw * c[3] / c[2], bob = townMotion.matches ? 0 : Math.sin(t / 600 + rank) * TS * .03;
      ctx.drawImage(PODI, c[0], c[1], c[2], c[3], -cw/2, foot - h - ch * .9 + bob, cw, ch);
      if (!rank && !townMotion.matches && !ECO) {
        const sp = PODM[(t / 900 | 0) % 2 ? 'spark' : 'sparkw'], a = (Math.sin(t / 380) + 1) / 2, ss = TS * .22 * (.6 + a * .5);
        ctx.globalAlpha = a; ctx.drawImage(PODI, sp[0], sp[1], sp[2], sp[3], w * .3, foot - h * .75 - ss/2, ss, ss); ctx.globalAlpha = 1;
      }
    }
    statueSign(person.name, rank, metal, foot - h - TS * ((fancy ? .42 : .08) + (rank ? 0 : .5)));   // no. 1 hangs higher: long names pass over the two beside it
  }
  ctx.restore();
}
function tapPlazaStatue(x, y) {
  const b = PLAZA_BASES.find(s => Math.abs(x-s.x) <= POD[s.rank].w/2 && y <= s.y && y >= s.y-POD[s.rank].w-s.height-1.4);
  const person = b && wd?.statues?.top[b.rank];
  if (!person) return false;
  const en = window.LT_LANG === 'en';
  $('.statueInfo')?.remove();
  const info = popup(`<b>${['🥇','🥈','🥉'][b.rank]} ${en ? 'Wealth rank' : 'เศรษฐีอันดับ'} ${b.rank+1} · ${esc(person.name)}</b><br>${en ? 'Net worth' : 'ทรัพย์สินสุทธิ'} ${money(person.w)}<br><small>${wd.statues.day} · ${en ? 'Updates at midnight (Thailand)' : 'อัปเดตเที่ยงคืนเวลาไทย'}</small>`,
    [[en ? 'Close' : 'ปิด', 'primary', () => {}]]);
  info.classList.add('statueInfo');
  return true;
}
