'use strict';
/* 📦 the courier's shift: parcels come along the belt; pick one, turn it, drop it into the van. Nothing may stand on a fragile one. A van packed full pays extra.
   (part of game.js: `//#part shiftcourier.js`; frame = shift.js; which parcels come = server/shift.js) */
const CO_S = { pbox: [1, 1], pwide: [2, 1, 1], ptall: [1, 2, 1], pgift: [1, 1], price: [2, 1, 1], pcrate: [2, 2], pbowl: [1, 1, 0, 1], proll: [3, 1, 1], pcool: [2, 1], pvase: [1, 2, 0, 1], pell: [2, 2, 3] };   // how many cells wide and high, may it turn (3 = all four ways), fragile
const CO_N = 5, CO_Z = 34.8, CO_X = 113, CO_Y = 47;   // the hold of the picture: 5 x 5 cells
const coCells = (k, r) => { let L = k === 'pell' ? [[0, 0], [0, 1], [1, 1]] : Array.from({ length: CO_S[k][0] * CO_S[k][1] }, (_, i) => [i % CO_S[k][0], Math.floor(i / CO_S[k][0])]), h = CO_S[k][1]; for (; r > 0; r--) { L = L.map(([x, y]) => [h - 1 - y, x]); h = Math.max(...L.map(c => c[1])) + 1; } return L; };
const coTurns = k => (CO_S[k][2] || 0) + 1;
SFTK.courier = {
  name: 'จัดของขึ้นรถ', unit: 'พัสดุที่ขึ้นรถ', say: 'วางพัสดุให้เต็มคัน ระวังของแตก', own: 1, slots: [200], h: 205, y1: 262, em: [23, 18.5], walk: 1,
  how: [['pwide', 'เลือกพัสดุ แล้วแตะช่องท้ายรถเพื่อวาง'], ['pvase', 'ของแตกง่าย ห้ามเอาอะไรวางทับ'], ['pcrate', 'วางให้เต็มคันได้แต้มพิเศษ วางต่อไม่ได้แล้วค่อยปิดท้ายรถ']],
  up: [['proll', 'สายพานช้าลง', 'พัสดุรอได้นานขึ้น 25%'], ['pcrate', 'สายพานยาวขึ้น', 'เลือกได้ทีละ 4 ชิ้น'], ['pfrag', 'หัวหน้าคลังช่วยเล็ง', 'บอกช่องที่วางได้แน่นที่สุด']],
  desk(g) {
    Object.assign(g, { ps: [], mp: [], belt: [], se: null, rot: 0, hx: 2, bn: g.up > 1 ? 4 : 3, nx: 0, away: 0, vans: [0, 0, 0, 0], vn: 0 });
    g.dk.innerHTML = `<div class="coB" style="--n:${g.bn}"></div><div class="coT"><button data-r="1"><svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.5-5.4M17 2.5v4.6h-4.6"/></svg><b>หมุน</b></button><button data-v="1"><b>ปิดท้ายรถ</b><small></small></button></div>`;
    g.dk.onpointerdown = e => { const p = e.target.closest('[data-i]'), r = e.target.closest('[data-r]'), v = e.target.closest('[data-v]'); if (!p && !r && !v || g.over || !g.on) return; e.preventDefault(); if (p) { this.sel(g, g.belt.find(c => c.i === +p.dataset.i)); FX.play('click'); } else if (r) this.turn(g); else this.go(g); };
    const at = e => { g.hx = (sftXY(g, e)[0] - CO_X) / CO_Z; }; let dn = null; g.c.addEventListener('pointerdown', e => { e.preventDefault(); dn = e.pointerId; try { g.c.setPointerCapture(dn); } catch { } at(e); }); g.c.addEventListener('pointermove', e => { if (dn === e.pointerId || e.pointerType === 'mouse') at(e); }); g.c.addEventListener('pointerup', e => { if (dn !== e.pointerId) return; dn = null; at(e); this.drop(g); }); g.c.addEventListener('pointercancel', () => { dn = null; });
  },
  arrow(g, d, on) { if (!on) return; if (d === 'l' || d === 'r') { const p = this.place(g); g.hx = (p ? p.x : 2) + (p ? p.w / 2 : .5) + (d === 'l' ? -1 : 1); } else if (d === 'u') this.turn(g); else this.go(g); }, key(g, d) { if (d) this.drop(g); }, left() { },
  phase(g, ph) { sftBig(g, ['', 'มีของแตกง่าย ห้ามวางทับ', 'พัสดุหลายทรงขึ้น', 'รอบส่งสุดท้าย'][ph]); },
  sel(g, c) { if (!c) return; g.se = c; g.rot = 0; this.mark(g); }, turn(g) { const c = g.se; if (!c || coTurns(c.k) < 2) return; g.rot = (g.rot + 1) % (coTurns(c.k) === 4 ? 4 : 2); FX.play('fwup'); },
  mark(g) { g.dk.querySelectorAll('[data-i]').forEach(b => b.classList.toggle('on', +b.dataset.i === g.se?.i)); g.dk.querySelector('[data-r]').disabled = !g.se || coTurns(g.se.k) < 2; },
  fall(g, k, r, x) {   // where it comes to rest in this column: { x, y, w, cells, holes, on = fragile ones under it } or null
    const L = coCells(k, r), w = Math.max(...L.map(c => c[0])) + 1, h = Math.max(...L.map(c => c[1])) + 1; x = Math.max(0, Math.min(CO_N - w, x)); const free = y => L.every(([a, b]) => y + b < CO_N && (y + b < 0 || !g.mp[(y + b) * CO_N + x + a])); let y = -h; while (free(y + 1)) y++; if (y < 0) return null;
    let holes = 0; const on = new Set(); for (const [a, b] of L) if (!L.some(c => c[0] === a && c[1] === b + 1)) for (let q = y + b + 1; q < CO_N; q++) { const o = g.mp[q * CO_N + x + a]; if (o) { if (q === y + b + 1 && CO_S[o.k][3]) on.add(o); break; } holes++; } return { x, y, w, h, L, holes, on: [...on], k, r };
  },
  place(g) { const c = g.se; if (!c) return null; const w = Math.max(...coCells(c.k, g.rot).map(q => q[0])) + 1; return this.fall(g, c.k, g.rot, Math.round(g.hx - w / 2)); },
  best(g, L = g.belt) { let B = null; for (const c of L) for (let r = 0; r < (coTurns(c.k) === 4 ? 4 : coTurns(c.k)); r++) for (let x = 0; x < CO_N; x++) { const p = this.fall(g, c.k, r, x); if (!p || p.x !== x) continue; p.c = c; p.v = p.holes * 3 + p.on.length * 20 - p.y * 1.2 - p.L.length * .4 + (CO_S[c.k][3] ? (CO_N - 1 - p.y) * -2 + 4 : 0); if (!B || p.v < B.v) B = p; } return B; },
  drop(g) {
    const c = g.se, p = this.place(g); if (!c || g.away || g.over || !g.on) return; if (!p) { FX.play('pop'); return sftPop(g, CO_X + g.hx * CO_Z, 70, 'วางตรงนี้ไม่ได้', '#ffe7b0', 17); }
    const o = { k: c.k, r: p.r, x: p.x, y: p.y, w: p.w, h: p.h, t: sftNow(), vip: c.vip }; g.ps.push(o); for (const [a, b] of p.L) g.mp[(p.y + b) * CO_N + p.x + a] = o; g.belt = g.belt.filter(b => b !== c); g.se = null; g.used = 1; c.x = CO_X + (p.x + p.w / 2) * CO_Z; c.py = CO_Y + p.y * CO_Z + 10; FX.play('plop');
    if (p.on.length) { for (const b of p.on) b.bad = 1; sftSlip(g, c, 'ทับของแตกง่าย!'); } else if (p.holes) { c.left *= .3; } sftDone(g, c, c.k); this.list(g); this.sel(g, g.belt[0]);
    const n = g.mp.filter(Boolean).length; if (n === CO_N * CO_N) this.go(g, 1);
  },
  full: g => g.mp.filter(Boolean).length / (CO_N * CO_N),
  go(g, auto) {   // shut the doors, the van leaves, the next one backs in
    if (g.away || g.over || !g.ps.length) return; const f = this.full(g), T = sftNow(), ph = g.ph; g.away = T + (auto ? 250 : 0); g.vn++; FX.play('door'); setTimeout(() => FX.play('rev'), 420);
    if (f >= .8) { const c = sftNext(g, ph, ph * 100 + 90 + g.vans[ph]++); if (c) { c.left = c.pat * (f - .8) * 5; c.x = 200; c.py = 150; sftDone(g, c, 'van'); } sftBig(g, f === 1 ? 'เต็มคันพอดี!' : 'แน่นเกือบเต็มคัน', 'แต้มพิเศษ'); if (f === 1) FX.play('medal'); } else if (this.best(g) && f < .6) { send({ t: 'sh', op: 'slip', i: -1 }); g.combo = 0; sftHud(g); sftPop(g, 200, 120, 'รถยังว่างอยู่เลย', '#ffb3a6', 19); }
  },
  list(g) {
    g.dk.querySelector('.coB').innerHTML = g.belt.map((c, i) => { const [w, h, , f] = CO_S[c.k]; return `<button data-i="${c.i}" data-key="${i + 1}" class="${c.vip ? 'vip' : ''}"><i class="coP" style="width:${w * 1.75}em;height:${h * 1.75}em">${this.css(c.k, w * 1.75, h * 1.75)}</i>${f ? sftPic('pfrag', 1.5, 'coF') : ''}<u><s></s></u></button>`; }).join(''); this.mark(g);
  },
  css(k, w, h) { const [s, x, y, a, b] = SFT.at[k], p = w / a, q = h / b, H = sftImg(s).naturalHeight || 708; return `<i style="width:${w}em;height:${h}em;background:url(${sftUrl(s)}) ${-x * p}em ${-y * q}em/${944 * p}em ${H * q}em no-repeat"></i>`; },   // (stretched to its cells, like in the van)
  tick(g, dt, t) {
    const T = sftNow(); if (g.away && T > g.away + 1500) { g.away = 0; g.ps = []; g.mp = []; }
    if (T > g.nx && g.belt.length < g.bn && G.wsh.ms - t > 2500) { const c = sftNext(g); if (c) { g.belt.push(c); g.nx = T + 380; this.list(g); if (!g.se) this.sel(g, c); } }
    for (const c of g.belt.slice()) { c.left -= dt; const u = g.dk.querySelector(`[data-i="${c.i}"] s`); if (u) { u.style.transform = `scaleX(${Math.max(0, c.left / c.pat)})`; u.classList.toggle('low', c.left < c.pat * .33); } if (c.left <= 0) { c.x = 200; sftGone(g, c, 'พัสดุตกสายพาน', 100); g.belt = g.belt.filter(b => b !== c); if (g.se === c) g.se = null; this.list(g); if (!g.se) this.sel(g, g.belt[0]); } }
    const B = !g.away && g.belt.length ? this.best(g) : null, b = g.dk.querySelector('[data-v]'); g.stuck = !g.away && g.belt.length >= g.bn && !B; b.classList.toggle('todo', !!g.stuck); b.disabled = !g.ps.length || !!g.away; const f = `เต็ม ${Math.round(this.full(g) * 100)}%`; if (b._f !== f) { b._f = f; b.lastChild.textContent = f; }
    sftTip(!g.first || g.n > 14 ? '' : g.stuck ? 'วางไม่ได้แล้ว กด <b>ปิดท้ายรถ</b>' : !g.used ? '<b>แตะช่องท้ายรถ</b>เพื่อวางพัสดุ' : g.se && coTurns(g.se.k) > 1 && g.n < 9 ? 'ชิ้นนี้กด <b>หมุน</b> ได้' : '');
  },
  one(x, o, T) {
    const [w, h] = CO_S[o.k], q = o.t ? Math.min(1, (T - o.t) / 150) : 1, dy = (1 - q * q) * -(o.y + o.h) * CO_Z, a = SFT.at[o.k], cx = CO_X + (o.x + o.w / 2) * CO_Z, cy = CO_Y + (o.y + o.h / 2) * CO_Z + dy; x.save(); x.translate(cx, cy); x.rotate(o.r * Math.PI / 2); x.drawImage(sftImg(a[0]), a[1], a[2], a[3], a[4], -w * CO_Z / 2 + .5, -h * CO_Z / 2 + .5, w * CO_Z - 1, h * CO_Z - 1); x.restore();
    if (CO_S[o.k][3]) sftDraw(x, 'pfrag', cx + o.w * CO_Z / 2 - 8, cy + o.h * CO_Z / 2 - 2, 13); if (o.vip) sftDraw(x, 'star', cx, cy + 8, 17); if (o.bad) { x.strokeStyle = '#d8402c'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 9, cy - 9); x.lineTo(cx + 9, cy + 9); x.moveTo(cx + 9, cy - 9); x.lineTo(cx - 9, cy + 9); x.stroke(); }
  },
  draw(g, x) {
    const T = sftNow(), S = CO_N * CO_Z; x.save(); x.beginPath(); x.rect(CO_X - 2, CO_Y - 2, S + 4, S + 4); x.clip();
    x.strokeStyle = '#ffffff1c'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i <= CO_N; i++) { x.moveTo(CO_X + i * CO_Z, CO_Y); x.lineTo(CO_X + i * CO_Z, CO_Y + S); x.moveTo(CO_X, CO_Y + i * CO_Z); x.lineTo(CO_X + S, CO_Y + i * CO_Z); } x.stroke(); for (const o of g.ps) this.one(x, o, T);
    if (g.se && !g.away && g.on) {
      const p = this.place(g), box = (p, col, fill) => { for (const [a, b] of p.L) { const u = CO_X + (p.x + a) * CO_Z, v = CO_Y + (p.y + b) * CO_Z; if (fill) { x.fillStyle = fill; x.fillRect(u, v, CO_Z, CO_Z); } x.strokeStyle = col; x.lineWidth = 2.5; x.strokeRect(u + 1.5, v + 1.5, CO_Z - 3, CO_Z - 3); } };
      if (g.up > 2) { const b = this.best(g, [g.se]); if (b && !b.on.length) { x.setLineDash([5, 4]); box(b, '#ffd23e'); x.setLineDash([]); } } if (p) { x.globalAlpha = .62; this.one(x, { ...p, t: 0 }, T); x.globalAlpha = 1; box(p, p.on.length ? '#ff6b4a' : '#ffffffd0', p.on.length ? '#ff4a2a40' : ''); }
    }
    if (g.away) { const q = T - g.away, k = q < 0 ? 0 : q < 380 ? q / 380 : q < 1150 ? 1 : Math.max(0, 1 - (q - 1150) / 350), w = S / 2 * k + 2 * k; for (const s of [0, 1]) { const a = s ? CO_X + S + 2 - w : CO_X - 2; x.fillStyle = '#ecdcb8'; x.fillRect(a, CO_Y - 2, w, S + 4); x.strokeStyle = '#3a2412'; x.lineWidth = 3; x.strokeRect(a, CO_Y - 2, w, S + 4); if (w > 40) { x.strokeStyle = '#b9a37c'; x.lineWidth = 2; x.strokeRect(a + 12, CO_Y + 12, w - 24, S * .4); x.strokeRect(a + 12, CO_Y + S * .52, w - 24, S * .4); } } }
    x.restore(); if (g.away && T - g.away > 380 && T - g.away < 1150) wgTxt(x, window.tr ? tr('ออกรถ!') : 'ออกรถ!', 200, 134, 26, '#fff3b0');
  },
};
