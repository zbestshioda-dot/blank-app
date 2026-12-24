'use strict';
/* 🐠 the home tank in the phone: a living picture of it. Tap the water = food (the fish come), tap a fish = who it is + take it out, fish from the bag below go in with one tap.
   Food is only for looks (nothing is sent); the fish that really live in it = me.aq (server: aqAct). (part of game.js: the server puts this file back at its `//#part aquarium.js` line)
   Look = the "🐠 Fish tank" block at the end of style.css */
const AQC = [0, 0, 1, 2, 3, 5, 7], AQT = { f: new Map(), food: [], bub: [], sel: -1, bg: new Map(), t: 0 }, AQ_DEMO = ['angelfish', 'goldfish', 'clownfish'];
const aqAdd = id => AQC[G.items[id]?.rar || 1] || 0, aqImg = id => { const im = new Image(); im.src = lbFishSrc(id); return im; };
const aqSrc = id => G.items[id]?.spr ? `<img src="${lbFishSrc(id)}" alt="" loading="lazy">` : `<i>${G.items[id]?.icon || '🐟'}</i>`;
function aqBox() {
  const n = me.aqSlots || 0, aq = me.aq || [], F = G.shop.furniture;
  if (!n) { const demo = AQ_DEMO.filter(id => G.items[id]?.spr);
    return `${aqTank(demo, 1)}<div class="aqNo"><b>ที่บ้านยังไม่มีตู้ปลา</b><small>${me.hown ? 'ซื้อตู้ไปวางในบ้าน แล้วเอาปลาที่ตกได้มาเลี้ยง' : 'มีบ้านก่อน แล้วซื้อตู้ไปวางในบ้านได้เลย'}</small></div>
      <div class="aqBuy">${[['aqua', 4], ['xaquarium', 6]].filter(([k]) => F[k]).map(([k, c]) => `<span><canvas data-spr="${furnSpr(k)}" width="120" height="96"></canvas><b>${c} ตัว</b><small>${money(F[k].price)}</small></span>`).join('')}</div>${B('ไปร้านเฟอร์นิเจอร์', { fn: 'guide', key: 'furnshop' }, 'good')}`; }
  const inn = aq.slice(0, n), sum = Math.min(10, inn.reduce((t, id) => t + aqAdd(id), 0)), s = AQT.sel < aq.length ? aq[AQT.sel] : null, full = aq.length >= n;
  const bag = Object.entries(me.inv).filter(([id, q]) => q > 0 && G.items[id]?.kind === 'fish').sort((a, b) => aqAdd(b[0]) - aqAdd(a[0]) || G.items[b[0]].base - G.items[a[0]].base);
  return `${aqTank(inn)}${s ? `<div class="aqSel">${aqSrc(s)}<span><b>${esc(G.items[s].name)}</b><small>${G.fishRarity?.[G.items[s].rar || 1] || ''}${aqAdd(s) ? ` · สบาย +${aqAdd(s)}` : ''}</small></span>${B('เอาออก', { fn: 'aqTake', i: AQT.sel })}</div>` : `<p class="aqTip">${aq.length ? 'แตะน้ำเพื่อให้อาหาร แตะปลาเพื่อดูชื่อ' : 'แตะปลาข้างล่างเพื่อปล่อยลงตู้'}</p>`}
    <div class="aqBar"><b>บ้านสบายขึ้น</b><span><s style="width:${sum * 10}%"></s></span><b>+${sum}/10</b></div>
    ${aq.length > n ? `<p class="aqTip">มีปลาเกินช่อง ${aq.length - n} ตัว แตะเพื่อเก็บเข้ากระเป๋า</p><div class="aqG">${aq.slice(n).map((id, i) => aqCard(id, '', { fn: 'aqTake', i: n + i })).join('')}</div>` : ''}
    <h4>ปลาในกระเป๋า</h4>${bag.length ? `${full ? '<p class="aqTip">ตู้เต็มแล้ว เอาตัวเก่าออกก่อน</p>' : ''}<div class="aqG">${bag.map(([id, q]) => aqCard(id, q, { fn: 'aqPut', item: id }, full)).join('')}</div>` : `<div class="aqNo"><small>ยังไม่มีปลา ไปตกมาสักตัวก่อน</small>${B('ไปตกปลา', { fn: 'guide', key: 'pier_l2' }, 'good')}</div>`}`;
}
const aqCard = (id, q, m, off) => `<button class="aqK r${G.items[id].rar || 1}" data-m="${svJ(m)}" ${off ? 'disabled' : ''}>${aqSrc(id)}<b>${esc(G.items[id].name)}</b>${aqAdd(id) ? `<em>+${aqAdd(id)}</em>` : ''}${q > 1 ? `<u>x${q}</u>` : ''}</button>`;
const aqTank = (L, demo) => `<div class="aqT"><canvas data-aqt="${esc(JSON.stringify(L))}"${demo ? ' data-demo="1"' : ''} role="img" aria-label="ตู้ปลา"></canvas>${demo ? '<em>ตัวอย่าง</em>' : `<em>${L.length}/${me.aqSlots} ตัว</em>`}</div>`;
Object.assign(FN, {
  aqPut(m) { send({ t: 'aq', op: 'put', item: m.item }); AQT.drop = 1; FX.play('splash'); },
  aqTake(m) { AQT.sel = -1; AQT.f.clear(); send({ t: 'aq', op: 'take', i: m.i }); },
});
// ------------------------------------------------------------------ the picture behind the glass: painted once, small, shown enlarged
function aqBg(night) {
  if (AQT.bg.has(night)) return AQT.bg.get(night);
  const W = 160, H = 104, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; let sd = 77; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, R = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0)); };
  const w = night ? ['#1c3f78', '#1b3668', '#182c56', '#142247'] : ['#7fd9ee', '#5cc3e4', '#3fa7d3', '#2d88bd']; for (let i = 0; i < 26; i++) R(0, i * 4, W, 4, w[Math.min(3, i / 26 * 4 + (i % 2) * .4 | 0)]);
  g.globalAlpha = night ? .1 : .2; for (const x of [18, 58, 104, 136]) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 13, 0); g.lineTo(x - 9, 84); g.lineTo(x - 32, 84); g.fill(); } g.globalAlpha = 1;
  const hill = (y, a, f, p, k) => { for (let x = 0; x < W; x++) { const v = y - a * Math.sin(x * f + p); R(x, v, 1, H - v, k); } };
  hill(80, 7, .05, 1, night ? '#1f3a68' : '#4a9cc0');   // far rocks
  const stone = (x, y, a, b, k) => { for (let j = -b; j <= b; j++) { const q = Math.sqrt(1 - j * j / b / b) * a; R(x - q, y + j, q * 2, 1, j < -b * .3 ? k[0] : j < b * .3 ? k[1] : k[2]); } };
  const S = night ? ['#5c6c93', '#465378', '#333d5e'] : ['#b9bfc4', '#929aa3', '#6c747f']; stone(26, 86, 15, 11, S); stone(42, 91, 9, 6, S); stone(133, 89, 13, 8, S);
  R(17, 82, 7, 6, night ? '#1b2748' : '#4c5561'); // a little cave in the big stone
  hill(91, 2, .09, 0, night ? '#7a7596' : '#f0dca6'); hill(95, 2, .13, 2, night ? '#66628a' : '#e2c785'); for (let i = 0; i < 50; i++) R(r() * W, 93 + r() * 11, 2, 1, i % 3 ? (night ? '#585480' : '#cfae6a') : (night ? '#938eb2' : '#fff3cd'));
  const coral = (x, y, k, d) => { for (const [dx, h] of [[0, 15], [-5, 9], [5, 11], [-9, 5], [9, 6]]) { R(x + dx, y - h, 3, h, k); R(x + dx + 2, y - h, 1, h, d); } R(x - 9, y - 4, 20, 3, k); };
  coral(116, 94, night ? '#9a4f8c' : '#ff8b9a', night ? '#7a3a74' : '#e0607a'); coral(62, 97, night ? '#a8663e' : '#ffb25a', night ? '#824a2e' : '#e08a35');
  AQT.bg.set(night, c); return c;
}
const AQ_WEED = [[.05, 34, 0], [.09, 46, 1], [.36, 28, 1], [.4, 38, 0], [.77, 30, 1], [.88, 50, 0], [.93, 40, 1], [.97, 30, 0]];
function aqBind(root) {
  const c = root.querySelector('canvas[data-aqt]'); if (!c) return;
  const L = JSON.parse(c.dataset.aqt), demo = !!c.dataset.demo, live = L, F = AQT.f; if (AQT.demo !== demo) { F.clear(); AQT.demo = demo; }
  for (const k of [...F.keys()]) if (k >= live.length || F.get(k).id !== live[k]) F.delete(k);
  live.forEach((id, i) => { if (F.has(i)) return; const big = (G.items[id]?.rar || 1) >= 4; F.set(i, { id, im: G.items[id]?.spr ? aqImg(id) : null, x: .2 + (i * .37 % .65), y: AQT.drop ? -.05 : .2 + (i * .29 % .5), tx: Math.random(), ty: .4, d: 1, s: (big ? .27 : .21) - Math.max(0, live.length - 5) * .012, ph: i * 1.7, nx: 0, eat: 0 }); });
  AQT.drop = 0; let last = 0;
  c.onclick = e => { const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    let hit = -1, bd = 1; if (!demo) for (const [i, f] of F) { const q = Math.hypot(f.x - x, (f.y - y) * b.height / b.width) / (f.s * Math.min(1, b.height * 1.45 / b.width)); if (q < .5 && q < bd) { bd = q; hit = i; } }
    if (hit >= 0) { AQT.sel = AQT.sel === hit ? -1 : hit; FX.play('click'); return refreshPanel(true); }
    FX.play('plop'); for (let i = 0; i < 5; i++) if (AQT.food.length < 24) AQT.food.push({ x: Math.max(.04, Math.min(.96, x + (Math.random() - .5) * .12)), y: .02 + Math.random() * .05, v: .05 + Math.random() * .04, t: 0 }); };
  const draw = now => {
    if (!c.isConnected || AQT.cv !== c) return; requestAnimationFrame(draw); if (now - last < 30) return; const dt = Math.min(.06, (now - last) / 1000 || .03); last = now;
    const R = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * R), h = Math.round(c.clientHeight * R); if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d'), H = hourNow(), night = H < 6 || H >= 19, bg = aqBg(night), k = Math.max(w / 160, h / 104); g.imageSmoothingEnabled = false; g.drawImage(bg, (w - 160 * k) / 2, h - 104 * k, 160 * k, 104 * k);
    const px = Math.max(2, Math.round(w / 160));
    for (const [x, q, a] of AQ_WEED) { const n = q * h / 104 / px * .8 | 0, base = h * .93; for (let j = 0; j < n; j++) { const o = Math.sin(now / 900 + j * .22 + x * 20) * j / n * px * 3.2; g.fillStyle = night ? (a ? '#2b6a63' : '#235650') : a ? '#4fb06a' : '#3a9159'; const z = Math.sin(j * .55 + x * 9) > .2 ? 1 : 0; g.fillRect(Math.round((x * w + o - z * px) / px) * px, base - j * px, px * (2 + z * 2), px + 1); } }
    for (const p of AQT.food) { p.t += dt; if (p.y < .87) { p.y += p.v * dt * 1.4; p.x += Math.sin(now / 300 + p.v * 99) * .0004; } g.fillStyle = '#b5632a'; g.fillRect(p.x * w, p.y * h, px * 1.6, px * 1.6); }
    AQT.food = AQT.food.filter(p => p.t < 14 && !p.eat);
    for (const f of [...F.values()].sort((a, b) => a.s - b.s)) {
      let near = null, bd = 9; for (const p of AQT.food) { const q = Math.hypot(p.x - f.x, p.y - f.y); if (q < bd) { bd = q; near = p; } }
      if (near) { f.tx = near.x; f.ty = near.y; if (bd < f.s * .42) { near.eat = 1; f.eat = now; AQT.bub.push({ x: near.x, y: near.y, r: 2, h: 1 }); } } else if (now > f.nx || Math.abs(f.tx - f.x) < .02) { f.nx = now + 3000 + Math.random() * 5000; f.tx = .12 + Math.random() * .76; f.ty = .16 + Math.random() * .56; }
      const sp = near ? .34 : .085, dx = f.tx - f.x, dy = f.ty - f.y, D = Math.hypot(dx, dy) || 1; f.x += dx / D * Math.min(D, sp * dt); f.y += dy / D * Math.min(D, sp * dt * .8); if (Math.abs(dx) > .015) f.d += ((dx > 0 ? 1 : -1) - f.d) * Math.min(1, dt * 9);
      const im = f.im, S = f.s * Math.min(w, h * 1.45) * (now - f.eat < 260 ? 1.1 : 1), X = f.x * w, Y = f.y * h + Math.sin(now / 640 + f.ph) * h * .012, on = F.get(AQT.sel) === f && !demo;
      g.save(); g.translate(X, Y); if (on) { g.strokeStyle = '#ffe27a'; g.lineWidth = px * 1.2; g.setLineDash([px * 3, px * 2]); g.lineDashOffset = -now / 60; g.beginPath(); g.ellipse(0, 0, S * .58, S * .46, 0, 0, 7); g.stroke(); }
      g.scale(Math.abs(f.d) < .12 ? .12 : f.d, 1); g.rotate(Math.sin(now / 230 + f.ph) * .035); if (im?.naturalWidth) { const q = S / Math.max(im.naturalWidth, im.naturalHeight); g.drawImage(im, -im.naturalWidth * q / 2, -im.naturalHeight * q / 2, im.naturalWidth * q, im.naturalHeight * q); } g.restore();
      if (Math.random() < .004 && AQT.bub.length < 30) AQT.bub.push({ x: f.x, y: f.y - .03, r: 1 + Math.random() * 1.4 });
    }
    if (Math.random() < .05 && AQT.bub.length < 30) AQT.bub.push({ x: .73 + Math.random() * .02, y: .88, r: 1 + Math.random() * 2 });
    for (const b of AQT.bub) { b.y -= dt * (b.h ? .12 : .16 + b.r * .03); b.x += Math.sin(now / 260 + b.r * 9) * .0006; if (b.h) { const z = px * 1.3; g.fillStyle = '#ff6f8d'; const x = b.x * w, y = b.y * h; g.fillRect(x - z * 2, y - z, z * 2, z * 2); g.fillRect(x + z * .5, y - z, z * 2, z * 2); g.fillRect(x - z * 1.5, y, z * 3.5, z * 2); g.fillRect(x - z * .4, y + z * 2, z * 1.4, z); b.t = (b.t || 0) + dt; } else { g.fillStyle = '#ffffffb0'; g.fillRect(b.x * w, b.y * h, b.r * px, b.r * px); g.fillStyle = '#ffffff'; g.fillRect(b.x * w, b.y * h, px, px); } }
    AQT.bub = AQT.bub.filter(b => b.y > .04 && !(b.t > .9));
    if (night) { const q = g.createRadialGradient(w / 2, 0, 0, w / 2, 0, h); q.addColorStop(0, '#9fd8ff3d'); q.addColorStop(1, '#9fd8ff00'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    g.fillStyle = '#ffffff5c'; for (let x = 0; x < w; x += px * 4) g.fillRect(x, h * .035 + Math.round(Math.sin(now / 500 + x / 40) * 1.2) * px, px * 4, px);
  };
  AQT.cv = c; requestAnimationFrame(draw);
}
