'use strict';
/* 🐔 hens and pickling jars at home (29 Dec, user ask): the window = a morning in the back garden that is played by touching it (nests, corn bowl, hens, jars), below it what the jar takes, the shop of hens and the book of secret mixtures;
   and the hens that walk about beside the coop in the yard, seen by every visitor. Rules = server/hens.js, town_hens.js. Pictures: the owner's sheets, tools/cut_hens.py → bump HN_V.
   Nothing here tells from afar that eggs or a jar are ready (as with the crops, user-set 17 Dec): one goes and looks. Only the list "กลับมาแล้วเจออะไร" names five in the morning.
   (part of game.js: the server puts this file back at its `//#part henview.js` line) Look = public/css/henview.css, design docs/design/hens_jars.md */
const HN_V = 2, HNW = { w: 768, h: 576 }, HN_ROW = { w: 0, b: 1, s: 2 }, HNZ = { v: null, im: {}, cv: null, g: null, h: [], fx: [], raf: 0, eat: 0, last: 0, near: null, say: null, sent: {} };
const hnImg = k => HNZ.im[k] ||= Object.assign(new Image(), { src: `assets/${k}.webp?v=${HN_V}` }), hnOk = i => i.complete && i.naturalWidth, hnMine = () => { const m = P.get(myId), A = m && areaOf(m.x, m.y); return A?.yard && A.house === me?.house ? A : null; };
function henNew(m) { const was = HNZ.v; HNZ.v = m; HNZ.sent = {}; if (!was?.fed && m.fed && panel?.kind === 'hens') HNZ.eat = performance.now() + 7000; if (['hens', 'myhome'].includes(panel?.kind)) refreshPanel(true); }
function henOpened(m) { HNZ.fx.push({ k: 'glass', id: m.id, n: m.n, sec: m.sec, x: hnJarX(m.i), y: 196, t: performance.now() }); FX.play(m.sec ? 'legend' : 'prize'); if (panel?.kind === 'hens') { panel.won = m; panel.jar = null; } }
// ---- what may go into a jar, and what lies in it now
const hnFish = () => HNZ.fish ||= new Set([...G.any.any_fish.ids, ...G.any.any_sea.ids]), hnFits = id => { const it = G.items[id]; return it && (it.kind === 'crop' && !it.ranch || id === 'r_egg' || id === 'gold_egg' || hnFish().has(id)); };
const hnBag = () => Object.keys(me.inv || {}).filter(id => me.inv[id] > 0 && hnFits(id) && !ckKept(id)).sort((a, b) => hnFish().has(a) - hnFish().has(b) || G.items[a].base - G.items[b].base);
const hnVeg = () => Object.keys(me.inv || {}).filter(id => G.items[id]?.kind === 'crop' && !G.items[id].ranch && !ckKept(id)).reduce((n, id) => n + me.inv[id], 0);
const hnLow = p => (me.money || 0) < p, hnName = h => G.henB.names[h[1]] || '';
// ---- the window
function hensPanel() {
  if (!panel.hn) { panel.hn = 1; send({ t: 'hen' }); hnRun(); } const V = HNZ.v, B0 = G.henB, p = panel;
  if (!me.hown) return `<h2>ไก่กับโอ่งดอง</h2><div class="fk hn"><p class="wkN">ต้องมีบ้านของตัวเองก่อน รับบ้านกระท่อมฟรีได้ที่คุณจิ๋ม</p><div class="fkBt">${B('พาไปหาคุณจิ๋ม', { fn: 'guide', key: 'estate' }, 'primary')}</div></div>`;
  if (!V) return `<h2>ไก่กับโอ่งดอง</h2><div class="fk hn"><div class="hnS"></div></div>`;
  if (!V.lv) return `<h2>ไก่กับโอ่งดอง</h2><div class="fk hn"><div class="hnS"></div><div class="hnR"><div class="hnSt"><p><b>เลี้ยงไก่ในสวนของคุณ</b><small>เย็นให้อาหาร เช้ามาเก็บไข่ ผักกับปลาที่เหลือในกระเป๋าเอาลงโอ่งดองได้</small></p></div>
    <div class="fkBt">${B(`ตั้งเล้าไก่ ${money(B0.coops[1].price)}`, { t: 'hen', op: 'start' }, 'primary', hnLow(B0.coops[1].price))}</div><p class="wkN">แถมไก่ขาว 1 ตัวกับโอ่ง 1 ใบ มีไข่รอเก็บเลย</p></div></div>`;
  const cap = B0.coops[V.lv].n, up = B0.coops[V.lv + 1], jar = B0.jars[V.j.length], veg = hnVeg(), n = V.L.length, eggs = V.eggs ? V.eggs.reduce((s, e) => s + e[0] + e[1], 0) : 0, open = V.j.findIndex(j => j && j[1]), free = V.j.findIndex(j => !j);
  const [t, s, b] = eggs ? ['แตะรังเก็บไข่', `มีไข่รออยู่ ${eggs} ใบ`, ''] : !V.fed ? ['ไก่ยังไม่ได้กิน', veg >= n ? `ใช้ผักในกระเป๋า ${n} ชิ้น เอาที่ถูกสุดก่อน` : 'ผักในกระเป๋าไม่พอ ซื้ออาหารไก่ได้', veg >= n ? B('ให้อาหาร', { fn: 'hnFeed' }, 'primary') : B(`อาหารไก่ ${money(B0.feed * n)}`, { t: 'hen', op: 'feed', pay: 1 }, 'primary', hnLow(B0.feed * n))]
    : open >= 0 ? ['โอ่งพร้อมเปิดแล้ว', 'แตะโอ่งที่มีฟอง', ''] : free >= 0 && p.jar == null ? ['โอ่งยังว่าง', 'ใส่ของเหลืออะไรก็ได้ 3 ชิ้น', B('ใส่โอ่ง', { fn: 'hnJar', i: free }, 'primary')] : ['วันนี้ครบแล้ว', V.hp ? 'พรุ่งนี้ตีห้าลุงขันเก็บไข่เข้ากระเป๋าให้' : 'พรุ่งนี้ตีห้ามาเก็บไข่กับเปิดโอ่ง', ''];
  const won = p.won && `<div class="hnWon${p.won.sec ? ' sec' : ''}">${itemIco(p.won.id, 72, 72)}<div><small>${p.won.sec ? 'สูตรลับ!' : 'เปิดโอ่งได้'}</small><b>${esc(G.items[p.won.id].name)} x${p.won.n}</b><small>${G.items[p.won.id].buff ? buffTxt(p.won.id) : 'กินได้ ให้ชาวเมืองก็ได้'}</small></div><div class="fkBt">${B('เยี่ยม', { fn: 'hnOk' }, 'primary')}</div></div>`;
  return `<h2>ไก่กับโอ่งดอง</h2><div class="fk hn"><div class="hnS"></div><div class="hnR">${won || `<div class="hnSt"><p><b>${t}</b><small>${s}</small></p>${b ? `<div class="fkBt">${b}</div>` : ''}</div>`}${p.jar != null && !V.j[p.jar] ? hnPick(p) : ''}
    ${hhRow(V)}<div class="fkHd"><b>ไก่ของฉัน</b><small>${n}/${cap} ตัว</small></div><div class="hnH">${V.L.map(h => `<div>${hnPic(h[0])}<b>${esc(hnName(h))}</b><small>${h[2] >= B0.sure ? 'เก่งแล้ว ไข่ +1' : `อิ่มมาแล้ว ${h[2]}/${B0.sure} วัน`}</small></div>`).join('')}</div>
    ${n < cap ? `<div class="hnB">${Object.entries(B0.hens).map(([c, h]) => `<div>${hnPic(c)}<div><b>${h.name}</b><small>${c === 's' ? 'วันละ 1 ฟอง ลุ้นไข่ทองคำ' : `วันละ ${h.eggs} ฟอง`}</small></div><div class="fkBt">${B(money(h.price), { t: 'hen', op: 'buy', c }, 'primary', hnLow(h.price))}</div></div>`).join('')}</div>` : ''}
    <div class="hnB">${up ? `<div><img src="assets/bld/hc_${V.lv + 1}.webp?v=${AV}" alt=""><div><b>${up.name}</b><small>เลี้ยงได้ ${up.n} ตัว</small></div><div class="fkBt">${B(money(up.price), { t: 'hen', op: 'up' }, 'primary', hnLow(up.price))}</div></div>` : ''}${jar ? `<div><img src="assets/bld/hj_jar.webp?v=${AV}" alt=""><div><b>โอ่งใบที่ ${V.j.length + 1}</b><small>ดองได้พร้อมกันหลายอย่าง</small></div><div class="fkBt">${B(money(jar), { t: 'hen', op: 'jar' }, 'primary', hnLow(jar))}</div></div>` : ''}</div>
    <div class="fkHd"><b>สมุดสูตรลับ</b><small>${Object.keys(V.got).length}/${Object.keys(B0.sec).length} สูตร ครบได้ ${fkGem(B0.all)}</small></div><div class="hnK">${Object.entries(B0.sec).map(([id, h]) => `<div class="${V.got[id] ? 'ok' : ''}">${itemIco(id, 54, 54)}<div><b>${V.got[id] ? esc(G.items[id].name) : '???'}</b><small>${h}</small></div></div>`).join('')}</div>
    <p class="wkN">ใส่ของลงโอ่ง 3 ชิ้น สลับลำดับได้ เจอสูตรใหม่ได้ ${fkGem(B0.gem)} ย้ายเล้าและโอ่งในสวนได้ที่แต่งบ้าน</p></div></div>`;
}
const hnPic = c => `<i class="hnP" style="background-position:0 ${HN_ROW[c] * 50}%"></i>`;
function hnPick(p) {
  const L = p.in || [], bag = hnBag(), left = id => me.inv[id] - L.filter(x => x === id).length;
  return `<div class="fkHd"><b>เลือกของลงโอ่ง</b><small>${L.length}/3</small></div><div class="hnI">${[0, 1, 2].map(i => L[i] ? `<button data-m="${svJ({ fn: 'hnOut', i })}">${itemIco(L[i], 46, 46)}</button>` : '<span></span>').join('')}<div class="fkBt">${B('ปิดฝา', { fn: 'hnPut' }, 'primary', L.length < 3)}</div></div>
    ${bag.length ? `<div class="hnG">${bag.map(id => `<button data-m="${svJ({ fn: 'hnIn', id })}"${left(id) < 1 || L.length > 2 ? ' disabled' : ''}>${itemIco(id, 42, 42)}<b>${esc(G.items[id].name)}</b><small>${left(id)}</small></button>`).join('')}</div>` : '<p class="wkN">ยังไม่มีผัก ปลา หรือไข่ในกระเป๋า</p>'}`;
}
Object.assign(FN, {
  hnFeed() { send({ t: 'hen', op: 'feed', no: Object.keys(me.inv || {}).filter(ckKept) }); FX.play('puff'); },
  hnJar(m) { panel.jar = m.i; panel.in = []; panel.won = null; refreshPanel(true); }, hnOk() { panel.won = null; refreshPanel(true); },
  hnIn(m) { panel.in = [...(panel.in || []), m.id].slice(0, 3); FX.play('plop'); refreshPanel(true); }, hnOut(m) { panel.in.splice(m.i, 1); FX.play('pop'); refreshPanel(true); },
  hnPut() { if (panel.in?.length !== 3) return; send({ t: 'hen', op: 'put', i: panel.jar, in: panel.in }); HNZ.fx.push({ k: 'plop', x: hnJarX(panel.jar), y: 170, t: performance.now() }); FX.play('chop'); panel.jar = null; panel.in = []; },
});
const hnRow = () => me.hown ? fkRow(hnPic('w'), 'ไก่กับโอ่งดอง', !HNZ.v?.lv ? 'เย็นให้อาหาร เช้ามาเก็บไข่' : `ไก่ ${HNZ.v.L.length} ตัว โอ่ง ${HNZ.v.j.length} ใบ`, { fn: 'open', kind: 'hens' }) : '';
// ---- the scene: 768 x 576, one canvas kept alive over every redraw of the window
const hnJarX = i => 144 + i * 64, HN_NEST = [[474, 352], [578, 352], [682, 352], [526, 410], [630, 410], [734, 410]].map(([x, y]) => [x - 16, y]), HN_BOWL = [250, 392], HN_CW = [0, 176, 226, 250];
function hnRun() {
  if (HNZ.raf) return; HNZ.last = 0;
  const f = t => {
    const box = panel?.kind === 'hens' && document.querySelector('#panel .hnS'); if (!box) { if (panel?.kind !== 'hens') { HNZ.raf = 0; HNZ.h = []; HNZ.fx = []; return; } HNZ.raf = requestAnimationFrame(f); return; }
    if (!HNZ.cv) { HNZ.cv = Object.assign(document.createElement('canvas'), { width: HNW.w, height: HNW.h }); HNZ.g = HNZ.cv.getContext('2d'); HNZ.cv.addEventListener('click', hnTap); }
    if (HNZ.cv.parentNode !== box) { box.appendChild(HNZ.cv); HNZ.last = 0; }
    if (t - HNZ.last > 32) { hnDraw(t, Math.min(80, t - HNZ.last)); HNZ.last = t; } HNZ.raf = requestAnimationFrame(f);
  }; HNZ.raf = requestAnimationFrame(f);
}
function hnThing(c, r, x, y, s) { const i = hnImg('hent'); if (hnOk(i)) HNZ.g.drawImage(i, c * 168, r * 168, 168, 168, x - s / 2, y - s * .976, s, s); }   // y = its foot
function hnShade(x, y, w) { const g = HNZ.g; g.fillStyle = 'rgba(40,26,10,.24)'; g.beginPath(); g.ellipse(x, y - 2, w, w * .24, 0, 0, 7); g.fill(); }
// the hens of the window: each has a place to go to; just fed = all to the bowl; at night they sleep before the coop
function hnMove(V, t, dt) {
  const h = hourNow(), night = h >= 20 || h < 5, feast = HNZ.eat > t; if (HNZ.h.length !== V.L.length) HNZ.h = V.L.map((q, i) => HNZ.h[i] || { x: 180 + (i * 137) % 470, y: 460 + (i * 71) % 90, d: 1, w: 0 });
  HNZ.h.forEach((o, i) => {
    if (feast) { const a = Math.PI * (.05 + .9 * i / Math.max(1, V.L.length - 1 || 1)); o.tx = HN_BOWL[0] + Math.cos(a) * 108 * (V.L.length > 1 ? 1 : -1); o.ty = HN_BOWL[1] + 14 + Math.sin(a) * 40; }
    else if (night) { o.tx = 200 + i * 82; o.ty = 470 + (i % 2) * 50; } else if (!(o.w > t)) { o.tx = 90 + Math.random() * 590; o.ty = 452 + Math.random() * 105; o.w = t + 5000 + Math.random() * 7000; o.pk = Math.random() < .6; }
    const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy), v = (feast ? .16 : .055) * dt; o.go = d > 4; if (o.go) { o.x += dx / d * Math.min(v, d); o.y += dy / d * Math.min(v, d); if (Math.abs(dx) > 3) o.d = dx > 0 ? 1 : -1; } else if (feast) o.d = o.x < HN_BOWL[0] ? 1 : -1;
    o.f = o.go ? 1 + Math.floor(t / 150 + i) % 2 : night && !feast ? 4 : feast || o.pk && Math.sin(t / 210 + i * 2) > .1 ? 3 : 0;
  });
}
function hnDraw(t, dt) {
  const g = HNZ.g, V = HNZ.v, bg = hnImg('hen_bg'), hs = hnImg('hens'); g.clearRect(0, 0, 768, 576); if (hnOk(bg)) g.drawImage(bg, 0, 0, 768, 576);
  const lv = V?.lv || 1, cp = HNZ.im['c' + lv] ||= Object.assign(new Image(), { src: `assets/bld/hc_${lv}.webp?v=${AV}` });
  if (hnOk(cp)) { const w = HN_CW[lv], h = w * cp.naturalHeight / cp.naturalWidth; hnShade(622, 292, w * .42); g.globalAlpha = V?.lv ? 1 : .55; g.drawImage(cp, 622 - w / 2, 292 - h, w, h); g.globalAlpha = 1; }
  if (!V?.lv) return;
  V.j.forEach((j, i) => { hnThing(j ? j[1] ? 2 : 1 : 0, 1, hnJarX(i), 222 + (j?.[1] ? Math.sin(t / 90 + i) * .8 : 0), 90); if (panel.jar === i && !j) { g.strokeStyle = '#ffd35a'; g.lineWidth = 3; g.setLineDash([7, 5]); g.beginPath(); g.ellipse(hnJarX(i), 220, 34, 9, 0, 0, 7); g.stroke(); g.setLineDash([]); }
    if (j?.[1]) for (let q = 0; q < 4; q++) { const e = (t / 1500 + q / 4 + i * .3) % 1; g.globalAlpha = 1 - e; g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(hnJarX(i) + Math.sin(q * 9 + t / 400) * 15, 150 - e * 42, 2 + q % 3, 0, 7); g.fill(); g.globalAlpha = 1; } });
  if (V.eggs) V.eggs.forEach((e, i) => { const [x, y] = HN_NEST[i]; if (!e || HNZ.sent[i]) return hnThing(0, 0, x, y, 104); hnThing(e[1] ? 2 : e[0] ? 1 : 0, 0, x, y - (e[0] || e[1] ? Math.abs(Math.sin(t / 420 + i)) * 3 : 0), 104); if (e[0] + e[1]) hnTag(x + 32, y - 60, e[0] + e[1]); }); else V.L.forEach((_, i) => hnThing(0, 0, ...HN_NEST[i], 104));
  hnThing(V.fed ? 3 : 0, V.fed ? 0 : 3, ...HN_BOWL, 112); hnMove(V, t, dt);
  if (hnOk(hs)) for (const [o, i] of HNZ.h.map((o, i) => [o, i]).sort((a, b) => a[0].y - b[0].y)) {
    const k = 128 * (.78 + (o.y - 380) / 640), hop = o.hop > t ? Math.abs(Math.sin((o.hop - t) / 95)) * 16 : 0; hnShade(o.x, o.y, k * .3); g.save(); g.translate(o.x, o.y - hop); if (o.d < 0) g.scale(-1, 1); g.drawImage(hs, o.f * 144, HN_ROW[V.L[i][0]] * 168, 144, 168, -k * .5, -k * 1.14, k, k * 1.167); g.restore(); o.k = k;
  }
  if (!V.fed && !V.eggs) HNZ.h.forEach((o, i) => { if (Math.floor(t / 1700 + i * .7) % 3 === 0) hnBub(o.x, o.y - o.k * 1.2, 'หิว'); }); if (HNZ.say?.t > t && HNZ.h[HNZ.say.i]) { const o = HNZ.h[HNZ.say.i]; hnBub(o.x, o.y - o.k * 1.25, HNZ.say.s); }
  HNZ.fx = HNZ.fx.filter(q => hnFx(g, q, t - q.t));
}
function hnBub(x, y, s) { const g = HNZ.g; s = tr(s); g.font = '700 21px Kanit, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(s).width + 24; x = Math.max(w / 2 + 6, Math.min(762 - w / 2, x)); g.fillStyle = '#fffaf0'; g.strokeStyle = '#7a4c22'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - w / 2, y - 18, w, 34, 13); g.fill(); g.stroke(); g.fillStyle = '#47290f'; g.fillText(s, x, y + 1); }
function hnTag(x, y, n) { const g = HNZ.g; g.font = '800 20px Kanit, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c94a2a'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText(n, x, y + 1); }
function hnFx(g, q, u) {
  const L = q.k === 'glass' ? 2200 : 900, e = u / L; if (e >= 1) return false;
  if (q.k === 'egg') { g.globalAlpha = Math.min(1, 2 - e * 2); g.font = '800 30px Kanit, sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#4d2b13'; g.fillStyle = q.gold ? '#ffd44a' : '#fff'; g.strokeText('+' + q.n, q.x, q.y - e * 70); g.fillText('+' + q.n, q.x, q.y - e * 70); }
  if (q.k === 'heart') { const i = hnImg('hud/heart'); g.globalAlpha = 1 - e; if (hnOk(i)) g.drawImage(i, q.x - 15, q.y - 30 - e * 55, 30, 30); }
  if (q.k === 'plop') for (let i = 0; i < 9; i++) { const a = i * .7; g.globalAlpha = 1 - e; g.fillStyle = i % 2 ? '#cfe8f7' : '#fff6dc'; g.beginPath(); g.arc(q.x + Math.cos(a) * 46 * e, q.y - Math.abs(Math.sin(a)) * 60 * e + e * e * 50, 5 * (1 - e) + 1, 0, 7); g.fill(); }
  if (q.k === 'glass') { const up = Math.min(1, e * 4), y = q.y - up * 74; if (q.sec) { g.save(); g.translate(q.x + 30, y); g.rotate(u / 900); g.globalAlpha = .5 * (1 - e); g.fillStyle = '#ffe27a'; for (let i = 0; i < 10; i++) { g.rotate(.628); g.beginPath(); g.moveTo(0, 0); g.lineTo(-13, -110); g.lineTo(13, -110); g.fill(); } g.restore(); } const i = HNZ.im[q.id] ||= Object.assign(new Image(), { src: `assets/items2/${q.id}.webp` }); g.globalAlpha = Math.min(1, 4 - e * 4); if (hnOk(i)) g.drawImage(i, q.x - 15, y - 45, 90, 90); }
  g.globalAlpha = 1; return true;
}
function hnTap(ev) {
  const r = HNZ.cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 768, y = (ev.clientY - r.top) / r.height * 576, V = HNZ.v, t = performance.now(); if (!V?.lv || !panel) return;
  const j = V.j.findIndex((_, i) => Math.abs(x - hnJarX(i)) < 32 && y > 130 && y < 238);
  if (j >= 0) { const q = V.j[j]; FX.play('click'); if (!q) return FN.hnJar({ i: j }); if (!q[1]) return toast('ยังดองอยู่ พรุ่งนี้ตีห้ามาเปิด', '🏺'); return send({ t: 'hen', op: 'open', i: j }); }
  if (V.eggs) { const i = V.eggs.map((e, i) => [i, Math.hypot(x - HN_NEST[i][0], (y - HN_NEST[i][1] + 34) * 1.1)]).filter(([i, d]) => d < 60 && !HNZ.sent[i] && V.eggs[i][0] + V.eggs[i][1]).sort((a, b) => a[1] - b[1])[0]?.[0]; if (i != null) { const e = V.eggs[i]; HNZ.sent[i] = 1; HNZ.fx.push({ k: 'egg', x: HN_NEST[i][0], y: HN_NEST[i][1] - 60, n: e[0] + e[1], gold: e[1], t }); FX.play(e[1] ? 'legend' : 'pop'); return send({ t: 'hen', op: 'egg', i }); } }
  if (Math.hypot(x - HN_BOWL[0], y - HN_BOWL[1] + 38) < 64 && !V.fed) { if (V.eggs) return toast('เก็บไข่ก่อน แล้วค่อยให้อาหาร', '🥚'); return hnVeg() >= V.L.length ? FN.hnFeed() : toast('ผักในกระเป๋าไม่พอ ซื้ออาหารไก่ได้', '🌽'); }
  const i = HNZ.h.map((o, i) => [i, Math.hypot(x - o.x, y - o.y + (o.k || 90) * .55), o.k || 90]).filter(q => q[1] < q[2] * .55).sort((a, b) => a[1] - b[1])[0]?.[0]; if (i == null) return;
  const o = HNZ.h[i], h = V.L[i]; o.hop = t + 560; o.w = t + 2600; o.tx = o.x; o.ty = o.y; HNZ.say = { i, s: hnName(h), t: t + 2400 }; HNZ.fx.push({ k: 'heart', x: o.x, y: o.y - o.k, t }); FX.play('pet');
}
// ---- in the yard: the hens walk about in front of the coop, worked out from the clock, the same for everybody
const HNY = { near: [], key: '', L: [] };
function hnEnts(ents, vis) {
  const m = P.get(myId), A = m && areaOf(m.x, m.y), h = A?.yard && wd?.houses?.[A.house], q = h?.[18]; HNY.near = []; if (!q) return;
  const at = k => { const p = furnPos(h, k); return p?.[0] === 9 ? [yX(A) + p[1], yY(A) + p[2]] : null; }, c = at('hcoop' + q[0]), t = (Date.now() + clockOff) / 1000, hr = hourNow(), night = hr >= 20 || hr < 5;
  if (c) HNY.near.push({ x: c[0], y: c[1], r: 2.3, l: 'เล้าไก่', ic: '🐔', w: q[0] * .55 + .7, h: 2 + q[0] }); for (const k of h[2]) if (fbase(k) === 'hjar') { const p = at(k); if (p) HNY.near.push({ x: p[0], y: p[1], r: 1.5, l: 'โอ่งดอง', ic: '🏺', w: .5, h: 1.1 }); }
  if (!c || !vis(c[0], c[1], 7)) return; const im = hnImg('hens'); if (!hnOk(im)) return;
  const key = A.id + c + h[2].length, ok = (x, y) => yzOpen(A.house, yZone(x - yX(A), y - yY(A))) && !blockedAt(x, y); if (HNY.key !== key) { HNY.key = key; HNY.L = []; for (let i = 0; i < 60; i++) { const x = c[0] + (anRnd(i, 3) - .5) * 6.4, y = c[1] + .5 + anRnd(i, 5) * 2.6; if (ok(x, y)) HNY.L.push([x, y]); } }
  if (!HNY.L.length) return; const S = HNY.L, sp = (i, n) => S[Math.floor(anRnd(i * 7 + 1, n) * S.length)];
  [...q[1]].forEach((col, i) => {
    const T = 7 + i * .6, ts = t / T + i * .37, n = Math.floor(ts), u = night ? 1 : Math.min(1, (ts - n) / .5), a = sp(i, night ? 0 : n - 1), b = sp(i, night ? 0 : n), e = u * u * (3 - 2 * u), x = a[0] + (b[0] - a[0]) * e + i * .02, y = a[1] + (b[1] - a[1]) * e, go = u < 1 && Math.hypot(b[0] - a[0], b[1] - a[1]) > .2;
    if (vis(x, y, 2)) ents.push([y, 41, { draw(X, Y, tt) { const f = go ? 1 + Math.floor((tt || performance.now()) / 150 + i) % 2 : night ? 4 : Math.sin(t * 3 + i * 2) > .2 ? 3 : 0, w = TS * .92, H = w * 1.167, px = x * TS + X, py = y * TS + Y; ctx.fillStyle = 'rgba(20,14,40,.2)'; ctx.beginPath(); ctx.ellipse(px, py, w * .3, w * .09, 0, 0, 7); ctx.fill(); const sm = ctx.imageSmoothingEnabled; ctx.save(); ctx.imageSmoothingEnabled = true; ctx.translate(px, py); if (b[0] < a[0]) ctx.scale(-1, 1); ctx.drawImage(im, f * 144, HN_ROW[col] * 168, 144, 168, -w / 2, -H * .976, w, H); ctx.restore(); ctx.imageSmoothingEnabled = sm; } }]);
  });
}
const hnBtn = q => ({ id: 'hens', type: 'hens', icon: q.ic, label: q.l, x: q.x, y: q.y, r: q.r });
function hnNear(m, bd) { if (!HNY.near.length || !hnMine()) return null; let b = null, d0 = bd; for (const q of HNY.near) { const d = Math.hypot(q.x - m.x, q.y + .3 - m.y); if (d < q.r && d < d0) { d0 = d; b = q; } } return b && { d: d0, b: hnBtn(b) }; }
function hnTapY(wx, wy) {
  if (heldTool || !hnMine()) return false; const q = HNY.near.find(q => Math.abs(q.x - wx) < q.w && wy < q.y + .1 && wy > q.y - q.h), m = P.get(myId); if (!q || !m) return false; FX.play('click');
  if (Math.hypot(q.x - m.x, q.y - m.y) > q.r + 1) { autoNav = false; walkTo(q.x, q.y + .8); return true; } openPanel({ kind: 'hens' }); return true;
}
