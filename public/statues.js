'use strict';
// In the square behind the north-east bench (seatbNE). Coordinates are the feet of the plinths; server/townplan.js keeps their tiles closed.
const PLAZA_BASES = [
  { rank: 0, x: 54.85, y: 28, height: 2.1, stone: .62, metal: ['#57300e','#a96214','#e59c20','#ffd44e','#fff294','#fffada'] },
  { rank: 1, x: 52.75, y: 27.8, height: 1.75, stone: .5, metal: ['#283348','#52627a','#8498ad','#bdcfdf','#e1edf7','#ffffff'] },
  { rank: 2, x: 56.95, y: 27.8, height: 1.6, stone: .5, metal: ['#3a1a10','#6a2f18','#9a4a24','#c06a32','#e39a5a','#ffd9a8'] }
];
let statueArt = new Map(), statueAt = 0;   // by who stands there and what they wear: all three used to be cast again every 30 s in the same picture, a stop you could see on a phone (1 Jan)
// 🏛️ pedestal art (tools/cut_podium.py): marble + gold/silver/bronze trim, crown/wreath, sparkle. Loaded on first sight.
const PODI = new Image(); let PODM = null, podAsk = false;
const POD = [   // per rank: sheet piece, width in tiles, where the top face and the plaque sit (fraction of height)
  { ped: 'ped1', w: 1.42, top: .17, plq: .52, crown: 'crown1' },
  { ped: 'ped2', w: 1.22, top: .17, plq: .58, crown: 'crown2' },
  { ped: 'ped3', w: 1.15, top: .16, plq: .6, crown: 'wreath3' }];
function castMetal(person, metal, t) {
  if (!chImg) return null;
  const key = JSON.stringify(person.ch) + metal[0], cached = statueArt.get(key);
  if (cached && (t < cached.until || statueAt === t)) return cached.canvas;
  if (statueAt === t) return null; statueAt = t;   // one a picture
  if (!cached && statueArt.size > 8) statueArt.clear();
  const canvas = document.createElement('canvas');
  canvas.width = 160; canvas.height = 180;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  drawCharTo(g, person.ch, 80, 167, 1.25, 'front', 0);
  const pixels = g.getImageData(0, 0, 160, 180), data = pixels.data, W = 160;
  const A = i => i < 0 || i >= data.length ? 0 : data[i + 3];
  let top = 180, bottom = 0;
  const rowL = new Int16Array(180).fill(W), rowR = new Int16Array(180).fill(-1);   // silhouette width per row: round shading
  for (let i = 3; i < data.length; i += 4) if (data[i]) { const x = ((i - 3) / 4) % W, y = Math.floor(i / (W * 4)); if (x < rowL[y]) rowL[y] = x; if (x > rowR[y]) rowR[y] = x; }
  const out = new Uint8ClampedArray(data.length), tones = metal.map(c => parseInt(c.slice(1), 16));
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
    const rgb = tones[Math.max(0, Math.min(5, Math.floor(light / 49) + (shine ? 1 : 0)))];
    out[i] = rgb >> 16; out[i+1] = (rgb >> 8) & 255; out[i+2] = rgb & 255; out[i+3] = 255;
  }
  if (bottom <= top) return null;
  // dark cast outline one pixel round the figure
  for (let i = 0; i < data.length; i += 4) if (!data[i+3] && (A(i+4) || A(i-4) || A(i+W*4) || A(i-W*4))) {
    const rgb = tones[0];
    out[i] = (rgb >> 16) * .6; out[i+1] = ((rgb >> 8) & 255) * .6; out[i+2] = (rgb & 255) * .6; out[i+3] = 255;
  }
  data.set(out);
  g.putImageData(pixels, 0, 0);
  const crop = document.createElement('canvas');
  top = Math.max(0, top - 1);
  crop.width = 160; crop.height = bottom - top + 2;
  crop.getContext('2d').drawImage(canvas, 0, -top);
  // Repaint after lazy outfit and face sheets arrive.
  const n = (cached?.n || 0) + 1; statueArt.set(key, { canvas: crop, n, until: t + (n < 2 ? 1600 : n < 3 ? 8000 : 9e5) });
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
// 🏆 one sign for all three: a crowned board hung between two gold posts that stand in the gaps beside no. 1; painted once per size
let stSign = null, stSignK = '';
function statueGate(top) {   // top = the crown of no. 1 (px, from its foot)
  const T = TS, text = window.LT_LANG === 'en' ? 'Richest in town' : 'อันดับเศรษฐี', key = `${T}|${text}|${document.fonts?.status}|${!!PODM}`, W = T * 4.3, H = T * .84, M = T * .5;
  if (key !== stSignK) {
    stSignK = key; const c = stSign = document.createElement('canvas'), k = Math.max(1, DPR); c.width = (W + M * 2) * k; c.height = (H + M * 2) * k; const g = c.getContext('2d'); g.scale(k, k); g.translate(M + W / 2, M + H / 2);
    const gold = g.createLinearGradient(0, -H / 2, 0, H / 2); [[0, '#fff0a8'], [.45, '#e8ae34'], [.55, '#b8741a'], [1, '#ffd766']].forEach(q => gold.addColorStop(...q));
    const shape = e => { const w = W / 2 + e, h = H / 2 + e, n = H * .24; g.beginPath(); g.moveTo(-w + n, -h); g.quadraticCurveTo(0, -h - T * .16, w - n, -h); g.quadraticCurveTo(w - n, -h + n, w, -h + n); g.lineTo(w, h - n); g.quadraticCurveTo(w - n, h - n, w - n, h); g.lineTo(-w + n, h); g.quadraticCurveTo(-w + n, h - n, -w, h - n); g.lineTo(-w, -h + n); g.quadraticCurveTo(-w + n, -h + n, -w + n, -h); g.closePath(); };
    g.fillStyle = '#2b1608'; shape(T * .06); g.fill(); g.fillStyle = gold; shape(0); g.fill();
    const wood = g.createLinearGradient(0, -H / 2, 0, H / 2); wood.addColorStop(0, '#7c2f24'); wood.addColorStop(1, '#4a1713'); g.fillStyle = '#2b1608'; shape(-T * .075); g.fill(); g.fillStyle = wood; shape(-T * .105); g.fill();
    g.strokeStyle = 'rgba(255,215,120,.5)'; g.lineWidth = Math.max(1, T * .02); shape(-T * .16); g.stroke();
    for (const s of [-1, 1]) { g.save(); g.translate(s * W * .41, T * .01); g.rotate(Math.PI / 4); g.fillStyle = gold; g.fillRect(-T * .075, -T * .075, T * .15, T * .15); g.restore(); }
    g.font = `800 ${T * .44}px Kodchasan,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = T * .09; g.strokeStyle = '#2b1608'; g.strokeText(text, 0, T * .04, W * .72); const tg = g.createLinearGradient(0, -T * .2, 0, T * .24); tg.addColorStop(0, '#fff8d8'); tg.addColorStop(1, '#ffcf4d'); g.fillStyle = tg; g.fillText(text, 0, T * .04, W * .72);
  }
  const bot = top - T * .1, y = bot - H;
  for (const s of [-1, 1]) {
    const x = s * T * 1.02, w = T * .1, foot = -T * .16; ctx.fillStyle = '#2b1608'; ctx.fillRect(x - w / 2 - 1.5, bot - T * .1, w + 3, foot - bot + T * .1); const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, '#ffe486'); g.addColorStop(.5, '#d6942a'); g.addColorStop(1, '#8f5714'); ctx.fillStyle = g; ctx.fillRect(x - w / 2, bot - T * .1, w, foot - bot + T * .1);
    ctx.fillStyle = '#2b1608'; ctx.beginPath(); ctx.roundRect(x - T * .15, foot - T * .1, T * .3, T * .16, 2); ctx.fill(); ctx.fillStyle = '#c98a26'; ctx.fillRect(x - T * .12, foot - T * .07, T * .24, T * .08);
  }
  ctx.drawImage(stSign, -W / 2 - M, y - M, W + M * 2, H + M * 2);
  if (PODM && PODI.naturalWidth) { const c = PODM.crown1, w = T * .62, h = w * c[3] / c[2]; ctx.drawImage(PODI, c[0], c[1], c[2], c[3], -w / 2, y - h * .86, w, h); }
}
// the name plate on the foot of a plinth: the rank in a coin, the whole name beside it
function statuePlate(name, rank, metal, y) {
  const f = Math.max(9, TS * .22), F = 'Kodchasan,sans-serif', max = TS * 1.3; ctx.font = `800 ${f}px ${F}`;
  const nw = Math.min(max, ctx.measureText(name).width), h = f * 1.55, r = h * .56, w = nw + r * 2 + f * .7, x = -w / 2;
  ctx.fillStyle = metal[0]; ctx.beginPath(); ctx.roundRect(x - 1.5, y - h / 2 - 1.5, w + 3, h + 3, h * .3); ctx.fill(); ctx.fillStyle = metal[3]; ctx.beginPath(); ctx.roundRect(x, y - h / 2, w, h, h * .26); ctx.fill(); ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.roundRect(x + 1.5, y - h / 2 + 1.5, w - 3, h - 3, h * .2); ctx.fill();
  ctx.fillStyle = metal[0]; ctx.beginPath(); ctx.arc(x + r * .8, y, r + 1.5, 0, 7); ctx.fill(); ctx.fillStyle = metal[3]; ctx.beginPath(); ctx.arc(x + r * .8, y, r, 0, 7); ctx.fill(); ctx.fillStyle = metal[4]; ctx.beginPath(); ctx.arc(x + r * .8, y, r * .74, 0, 7); ctx.fill();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = metal[0]; ctx.font = `800 ${f * 1.05}px ${F}`; ctx.fillText(rank + 1, x + r * .8, y + f * .06);
  ctx.fillStyle = '#fff6e0'; ctx.font = `800 ${f}px ${F}`; ctx.fillText(name, x + r * 1.8 + (w - r * 1.8 - f * .3) / 2, y + f * .06, max);
}
function drawPlazaStatue(base, X, Y, t) {
  const { x,y,height,stone,rank,metal } = base, person = wd.statues.top[rank];
  if (!podAsk) { podAsk = true; fetch('assets/podium.json?v=1').then(r => r.json()).then(m => { PODM = m; PODI.src = 'assets/podium.webp?v=2'; }).catch(() => {}); }
  const art = castMetal(person, metal, t);
  ctx.save();
  ctx.translate(Math.round(x * TS + X), Math.round(y * TS + Y));
  const P = POD[rank], fancy = PODM && PODI.complete && PODI.naturalWidth;
  let foot, plaqueY;
  ctx.fillStyle = '#1d150f55'; ctx.beginPath(); ctx.ellipse(0, -TS*.04, TS*P.w*.56, TS*.16, 0, 0, Math.PI*2); ctx.fill();
  if (fancy) {
    const m = PODM[P.ped], pw = P.w * TS, ph = pw * m[3] / m[2];
    ctx.drawImage(PODI, m[0], m[1], m[2], m[3], -pw/2, -ph, pw, ph);
    foot = -ph * (1 - P.top); plaqueY = -ph * (1 - P.plq);
  } else {
    const slab = (width, offset, tall, color) => { ctx.fillStyle = color; ctx.fillRect(-width*TS/2, offset*TS, width*TS, tall*TS); };
    slab(.95, -stone, stone, '#382923'); slab(.87, -stone+.05, stone-.1, '#81614a');
    slab(1.02, -stone, .09, metal[2]); slab(.88, -stone+.12, stone-.25, '#352820');
    foot = -stone * TS; plaqueY = foot / 2;
  }
  if (!rank) statueGate(foot - height * TS - TS * .42);   // before the figure: its posts stand behind the plinths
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
  }
  statuePlate(person.name, rank, metal, plaqueY + TS * .2);
  ctx.restore();
}
function tapPlazaStatue(x, y) {
  const b = PLAZA_BASES.find(s => Math.abs(x-s.x) <= POD[s.rank].w/2 && y <= s.y && y >= s.y-POD[s.rank].w-s.height-.4);
  const person = b && wd?.statues?.top[b.rank];
  if (!person) return false;
  const en = window.LT_LANG === 'en';
  $('.statueInfo')?.remove();
  const info = popup(`<b>${['🥇','🥈','🥉'][b.rank]} ${en ? 'Wealth rank' : 'เศรษฐีอันดับ'} ${b.rank+1} · ${esc(person.name)}</b><br>${en ? 'Net worth' : 'ทรัพย์สินสุทธิ'} ${money(person.w)}<br><small>${wd.statues.day} · ${en ? 'Updates at midnight (Thailand)' : 'อัปเดตเที่ยงคืนเวลาไทย'}</small>`,
    [[en ? 'Close' : 'ปิด', 'primary', () => {}]]);
  info.classList.add('statueInfo');
  return true;
}
