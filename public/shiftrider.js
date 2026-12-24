'use strict';
/* 🛵 the rider's shift: the road runs towards you. Change lanes, pick up the food, throw it at the right house.
   (part of game.js: `//#part shiftrider.js`; frame = shift.js; what goes where = server/shift.js)
   Depth: z = how far away, k = 1 / z = how big; the road in the picture meets the sky at y 149 and is 398 wide at the lower edge: y = 141 + 159k, half a road = 199k */
const RD_H = { red: ['h_gable_red', 'หลังคาแดง'], blue: ['h_gable_blue', 'หลังคาน้ำเงิน'], green: ['h_cottage2', 'หลังคาเขียว'], gold: ['h_cottage4', 'สีเหลืองหลังคาโค้ง'] }, RD_F = { fbag: 'ถุงข้าว', fbox: 'กล่องข้าว', fcup: 'น้ำเย็น', fparc: 'พัสดุ' };
const RD_CAR = ['w_sedan_b', 'w_pickup_b', 'w_taxi_b', 'w_tuktuk_b', 'w_songthaew_b'], RD_Z = 1.12, RD_NEAR = 1.18, RD_FAR = 3.5;
const sftBld = n => SFT.im['b:' + n] || (SFT.im['b:' + n] = Object.assign(new Image(), { src: `assets/bld/${n}.webp?v=${/^w_/.test(n) ? VEH_V : AV}` }));
const sftStand = (x, im, cx, by, w) => { if (im.naturalWidth) x.drawImage(im, cx - w / 2, by - w * im.naturalHeight / im.naturalWidth, w, w * im.naturalHeight / im.naturalWidth); };
SFTK.rider = {
  name: 'ซิ่งส่งด่วน', unit: 'ส่งแล้ว', say: 'หลบรถ เก็บอาหาร โยนส่งให้ตรงบ้าน', own: 1, slots: [200], h: 300, y1: 300, em: [23, 21], walk: 1, all: H => 300 - H,
  how: [['barrier', 'แตะซ้ายขวาเปลี่ยนเลน หลบรถกับหลุม'], ['fbag', 'ขับทับอาหารเพื่อเก็บ'], ['gate', 'ถึงบ้านที่สั่ง กดโยนให้ทัน']],
  up: [['fbox', 'กล่องเก็บความร้อน', 'ลูกค้ารอได้นานขึ้น 25%'], ['tyre', 'ยางหนึบ', 'วิ่งผ่านหลุมกับน้ำขังได้ ไม่สะดุด'], ['bell', 'แผนที่นำทาง', 'มีลูกศรชี้บ้านที่ต้องส่งตั้งแต่ไกล']],
  desk(g) {
    Object.assign(g, { lane: 1, rx: 0, v: 0, dist: 0, ob: [], hs: [], row: 6, hn: 3, sn: 0, side: 1, miss: 0, fly: [], hurt: -1e9, wet: -1e9 }); for (const n of ['w_delivery_b', ...RD_CAR, ...Object.values(RD_H).map(h => h[0])]) sftBld(n);
    for (let z = 2; z < 14; z += 1.6) g.hs.push(this.deco(g, z));
    g.dk.innerHTML = `<div class="rdO"></div><div class="rdB"><button data-go="-1" aria-label="เลนซ้าย"><svg viewBox="0 0 24 24"><path d="M15.5 4 7 12l8.5 8"/></svg></button><button class="rdT" data-throw="1">${sftPic('fbag', 4)}<b>โยน</b></button><button data-go="1" aria-label="เลนขวา"><svg viewBox="0 0 24 24"><path d="M8.5 4 17 12l-8.5 8"/></svg></button></div>`;
    g.dk.onpointerdown = e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.dataset.go) this.go(g, +b.dataset.go); else this.toss(g); }; this.card(g);
  },
  deco(g, z) { const s = g.sn++ % 2 ? 1 : -1, n = ['pole', 'banana', 'bush', 'banana', 'bush'][Math.random() * 5 | 0]; return { d: 1, n, s, z, x: s * (n === 'pole' ? 1.12 : 1.28 + Math.random() * .9), w: { pole: 62, banana: 120, bush: 80 }[n] }; },
  go(g, d) { if (g.over) return; const n = Math.max(0, Math.min(2, g.lane + d)); if (n !== g.lane) { g.lane = n; FX.play('click'); } },
  tap(g, x) { this.go(g, x < 200 + g.rx * 120 ? -1 : 1); }, arrow(g, d, on) { if (on && (d === 'l' || d === 'r') && sftNow() - (g.ak || 0) > 90) { g.ak = sftNow(); this.go(g, d === 'l' ? -1 : 1); } else if (on && d === 'u') this.toss(g); }, key(g, on) { if (on) this.toss(g); },
  phase(g, ph) { sftBig(g, ['', 'รถเริ่มเยอะ', 'เร่งความเร็ว', 'ชั่วโมงคนหิว'][ph]); },
  card(g) {
    const c = g.sel, e = g.dk.querySelector('.rdO'); if (!c) { g.dk.querySelector('.rdT').classList.add('off'); e.innerHTML = '<b class="rdW">รอออเดอร์</b><u><s></s></u>'; return; } const h = RD_H[c.a];
    e.innerHTML = `<span class="${c.got ? 'ok' : 'on'}">${sftPic(c.f, 3.2)}<b>${c.got ? 'เก็บแล้ว' : `เก็บ${RD_F[c.f]}`}</b></span><i>›</i><span class="${c.got ? 'on' : ''}"><img src="${sftBld(h[0]).src}" alt=""><b>${h[1]}</b></span>${c.vip ? '<em>แต้ม x2</em>' : ''}<u><s></s></u>`;
    const t = g.dk.querySelector('.rdT'); t.classList.toggle('off', !c.got); t.querySelector('.sftP').outerHTML = sftPic(c.f, 4);
  },
  at(z) { return 1 / z; },
  toss(g) {
    const c = g.sel, T = sftNow(); if (g.over || !g.on || T - (g.thr || 0) < 350) return; if (!c?.got) { FX.play('pop'); return sftPop(g, 200, 190, 'เก็บอาหารก่อน', '#fff3b0', 16); } g.thr = T;
    const h = g.hs.filter(h => h.h && !h.used && h.z > RD_NEAR && h.z < RD_FAR).sort((a, b) => (b.h === c.a) - (a.h === c.a) || a.z - b.z)[0]; if (!h) return sftPop(g, 200, 190, 'ยังไม่ถึงบ้าน', '#fff3b0', 16);
    h.used = 1; g.fly.push({ f: c.f, h, t: T, ok: h.h === c.a }); FX.play('whoosh'); c.x = Math.max(60, Math.min(340, 200 + h.s * 130)); c.py = 170;
    if (h.h === c.a) sftDone(g, c, h.h); else sftSlip(g, c, 'ผิดบ้าน');
  },
  left(g) { g.sel = null; g.at2 = sftNow() + 500; this.card(g); },
  tick(g, dt, t) {
    const T = sftNow(), ph = g.ph; let c = g.sel; if (!c && T > (g.at2 || 0)) { c = sftNext(g); if (c) { g.sel = c; g.miss = 0; this.card(g); } }
    if (c) { c.left -= dt; const u = g.dk.querySelector('.rdO s'); u.style.transform = `scaleX(${Math.max(0, c.left / c.pat)})`; u.classList.toggle('low', c.left < c.pat * .33); if (c.left <= 0) { c.x = 200; sftGone(g, c, 'ลูกค้าไม่รอแล้ว', 170); this.left(g); c = null; } }
    const top = [2.5, 2.9, 3.3, 3.7][ph], slow = T - g.hurt < 900 ? .3 : T - g.wet < 700 ? .6 : 1; g.v += (top * slow - g.v) * Math.min(1, dt * (slow < 1 ? 9 : 2)); const dz = g.v * dt; g.dist += dz; g.rx += ((g.lane - 1) - g.rx) * Math.min(1, dt * 11);
    for (const o of g.ob) o.z -= dz; for (const o of g.hs) o.z -= dz;
    for (const o of g.ob) if (!o.hit && o.z < RD_Z + .1 && o.z > RD_Z - .22 && Math.abs(o.l - 1 - g.rx) < .52) {
      o.hit = 1; if (o.food) { if (c && !c.got && o.n === c.f) { c.got = 1; FX.play('coin'); sftPop(g, 200 + g.rx * 118, 200, 'เก็บได้แล้ว', '#d8f5b0', 17); this.card(g); } continue; }
      if (o.n === 'puddle' || o.n === 'hole') { if (g.up > 1) continue; if (o.n === 'puddle') { g.wet = T; FX.play('splash'); continue; } }
      if (T - g.hurt < 1500) continue; g.hurt = T; g.shake = T; if (c) { c.x = 200; c.py = 0; sftSlip(g, c, 'ชน!'); } else { g.combo = 0; sftHud(g); send({ t: 'sh', op: 'slip', i: -1 }); FX.play('fail'); sftPop(g, 200, 130, 'ชน!', '#ffb3a6', 20); }
    }
    g.ob = g.ob.filter(o => o.z > .62 && !(o.food && o.hit)); g.hs = g.hs.filter(o => o.z > .5);
    g.row -= dz; if (g.row <= 0) {   // the next row: one lane at least stays open; the food lies in an open one
      g.row = [4.6, 4.2, 3.9, 3.7][ph] + Math.random() * .8; const L = [0, 1, 2].sort(() => Math.random() - .5), n = Math.random() < [.15, .35, .5, .6][ph] ? 2 : 1, big = ph ? .5 : .3;
      for (let i = 0; i < n; i++) g.ob.push(Math.random() < big ? { l: L[i], z: 11, n: RD_CAR[Math.random() * RD_CAR.length | 0], car: 1 } : { l: L[i], z: 11, n: ['hole', 'puddle', 'crate', 'barrier'][Math.random() * 4 | 0] });
      if (c && !c.got && !g.ob.some(o => o.food && o.n === c.f && o.z > 2)) g.ob.push({ l: L[2], z: 11, n: c.f, food: 1 });
    }
    g.hn -= dz; if (g.hn <= 0) { g.hn = 2.7; g.side = -g.side; const K = Object.keys(RD_H), want = c?.got && (g.miss > 1 || Math.random() < .5), k = want ? c.a : K.filter(k => k !== c?.a)[Math.random() * (c ? 3 : 4) | 0]; if (c?.got) g.miss = want ? 0 : g.miss + 1; g.hs.push({ h: k, s: g.side, z: 11, x: g.side * 1.5 }, this.deco(g, 12.3)); }
    const near = c?.got && g.hs.some(h => h.h === c.a && !h.used && h.z > RD_NEAR && h.z < RD_FAR); if (near !== g.near) { g.near = near; g.dk.querySelector('.rdT').classList.toggle('hint', !!near); }
    sftTip(!g.first || g.n > 2 || !c ? '' : !c.got ? `ขับไปทับ <b>${RD_F[c.f]}</b> เพื่อเก็บ` : near ? '<b>โยนเลย!</b>' : `มองหา <b>บ้าน${RD_H[c.a][1]}</b> ข้างทาง`);
  },
  back(g, x, bg) { x.drawImage(bg, 0, 0, 400, 300); if (g.vy < 0) x.drawImage(bg, 0, 0, bg.naturalWidth, 4, 0, g.vy, 400, -g.vy + .5); },
  draw(g, x) {
    const T = sftNow(), c = g.sel, sh = g.shake && T - g.shake < 350 ? Math.sin((T - g.shake) / 22) * 4 * (1 - (T - g.shake) / 350) : 0; x.save(); x.translate(sh, 0);
    x.fillStyle = '#f4ecd2'; for (const e of [-1 / 3, 1 / 3]) for (let i = 0; i < 12; i++) { const z = 1.6 * (i + 1 - (g.dist / 1.6) % 1), a = 1 / Math.max(.85, z), b = 1 / (z + .7); if (z + .7 < .9) continue; const w = .022; x.globalAlpha = Math.min(1, a * 3); x.beginPath(); x.moveTo(200 + (e - w) * 199 * a, 141 + 159 * a); x.lineTo(200 + (e + w) * 199 * a, 141 + 159 * a); x.lineTo(200 + (e + w) * 199 * b, 141 + 159 * b); x.lineTo(200 + (e - w) * 199 * b, 141 + 159 * b); x.fill(); } x.globalAlpha = 1;
    const all = [...g.hs, ...g.ob].sort((a, b) => b.z - a.z); let me0 = 0;
    for (const o of all) {
      if (!me0 && o.z < RD_Z) { me0 = 1; this.me(g, x, T); } const k = 1 / o.z, y = 141 + 159 * k; x.globalAlpha = Math.min(1, Math.max(0, (13 - o.z) / 1.6));
      if (o.h) { const X = 200 + o.x * 199 * k, im = sftBld(RD_H[o.h][0]); sftStand(x, im, X, y - 6 * k, 172 * k); sftDraw(x, 'gate', X - o.s * 38 * k, y + 4 * k, 76 * k); if (c?.got && o.h === c.a && !o.used && (g.up > 2 || g.first && g.n < 3 || o.z < RD_FAR) && o.z > RD_NEAR) { x.globalAlpha = 1; sftMark(x, Math.max(16, Math.min(384, X)), y - 178 * k); } }
      else if (o.d) sftDraw(x, o.n, 200 + o.x * 199 * k, y, o.w * k);
      else { const X = 200 + (o.l - 1) * 2 / 3 * 199 * k, b = o.food ? Math.abs(Math.sin(T / 200)) * 9 * k : 0; if (o.car) { x.fillStyle = '#0003'; x.beginPath(); x.ellipse(X, y, 52 * k, 9 * k, 0, 0, 7); x.fill(); sftStand(x, sftBld(o.n), X, y + 2 * k, 104 * k); } else { if (o.food) { x.fillStyle = '#ffe28a88'; x.beginPath(); x.ellipse(X, y, 38 * k, 11 * k, 0, 0, 7); x.fill(); } sftDraw(x, o.n, X, y + (/hole|puddle/.test(o.n) ? 14 * k : 0) - b, (o.food ? 58 : o.n === 'crate' ? 78 : 96) * k); } }
      x.globalAlpha = 1;
    }
    if (!me0) this.me(g, x, T);
    g.fly = g.fly.filter(f => T - f.t < 420); for (const f of g.fly) { const q = (T - f.t) / 420, k = 1 / Math.max(.8, f.h.z), a = 200 + g.rx * 118, X = a + (200 + f.h.x * 199 * k - a) * q, Y = 225 + (141 + 150 * k - 225) * q - Math.sin(q * Math.PI) * 60; x.save(); x.translate(X, Y); x.rotate(q * 7 * f.h.s); sftDraw(x, f.f, 0, 16, 34 - 14 * q); x.restore(); }
    x.restore();
  },
  me(g, x, T) {
    const X = 200 + g.rx * 118, d = (g.lane - 1) - g.rx, hurt = T - g.hurt < 1500 && Math.floor(T / 90) % 2, bob = Math.sin(T / 60) * .6 * Math.min(1, g.v); x.save(); x.globalAlpha = hurt ? .55 : 1; x.fillStyle = '#0003'; x.beginPath(); x.ellipse(X, 287, 21, 4, 0, 0, 7); x.fill(); x.translate(X, 288 + bob); x.rotate(d * .2);
    if (chImg) drawCharTo(x, { ...pplMe(), of: 'rider' }, 0, -25, 66 / CH_REF, 'back', 0, false, true); const im = sftBld('w_delivery_b'); sftStand(x, im, 0, 0, 38); if (g.sel?.got) sftDraw(x, g.sel.f, 0, -38, 21); x.restore();
  },
};
