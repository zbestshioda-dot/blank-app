'use strict';
/* 🗝️ treasure cave (the server decides everything, server/dungeon.js; this draws the run and sends the choices)
   25 Dec, user ask, more fun to play: you stand in the cave and see the three archways, what the room gave you is acted out (g.ev), a monster shows its next move, a blow is timed on the bar, a beaten boss lets you choose a relic.
   (part of game.js: the server puts this file back at its `//#part cave.js` line, inside game.js's wrapper) Look = the "🗝️ Treasure cave" block at the end of style.css */
let DGV = null, DGOLD = null, DGAT = -1e5, DGBUSY = 0;
const DG_W = 180, DG_H = 124, DG_ART = new Map();
// the three depths: wall, wall light, floor, glow
const DG_TONE = [['#5a4439', '#83675a', '#85695a', '#ffb45a'], ['#34486a', '#587aa6', '#587592', '#6fd6ff'], ['#4a2e5c', '#7a4f8c', '#6e4a72', '#ff7a4a']];
const DG_GLOW = { gold: '#ffd25a', mon: '#7fa05a', trap: '#b9d2dc', spring: '#4fc6f0', myst: '#8b6bd0', boss: '#ff5a2a' };
const dgBand = f => f > 10 ? 2 : f > 5 ? 1 : 0, dgStill = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// one room as a small pixel picture: hints = the archways in it ([] = a room to fight in, 'gate' = the way in from the park)
function dgScene(f, hints) {
  const key = f + '|' + hints; if (DG_ART.has(key)) return DG_ART.get(key); if (DG_ART.size > 24) DG_ART.clear();
  const c = document.createElement('canvas'); c.width = DG_W; c.height = DG_H; const g = c.getContext('2d'), T = DG_TONE[dgBand(f)]; let s = f * 7919 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const FY = 84; box(0, 0, DG_W, DG_H, T[0]);
  for (let y = 0; y < FY; y += 12) for (let x = -(y / 12 % 2) * 11 - r() * 5; x < DG_W;) { const w = 16 + r() * 12; g.globalAlpha = .16 + r() * .4; box(x + 1, y + 1, w - 2, 10, T[1]); g.globalAlpha = .28; box(x + 1, y + 1, w - 2, 1, '#fff2d0'); g.globalAlpha = .4; box(x + 1, y + 10, w - 2, 1, '#120a10'); g.globalAlpha = 1; x += w; }
  box(0, FY, DG_W, DG_H - FY, T[2]); for (let y = FY, h = 6, i = 0; y < DG_H; y += h, h += 3, i++) { g.globalAlpha = .35; box(0, y, DG_W, 1, '#140c10'); for (let x = (i % 2) * h * 1.6 - r() * 6; x < DG_W; x += h * 3.2) box(x, y, 1, h, '#140c10'); g.globalAlpha = .1; for (let k = 0; k < 9; k++) box(r() * DG_W, y + r() * h, 5 + r() * 9, 1, '#fff0d8'); } g.globalAlpha = 1;
  const sh = g.createLinearGradient(0, FY - 3, 0, FY + 9); sh.addColorStop(0, 'rgba(10,5,10,.75)'); sh.addColorStop(1, 'rgba(10,5,10,0)'); g.fillStyle = sh; g.fillRect(0, FY - 3, DG_W, 12);
  for (let x = 0; x < DG_W; x += 5 + r() * 9) { const h = 5 + r() * 15, w = 5 + r() * 6; for (let i = 0; i < h; i++) box(x + w / 2 - (w / 2) * (1 - i / h), i, Math.max(1, w * (1 - i / h)), 1, i % 5 ? '#170f16' : '#241922'); }   // stalactites
  const L = hints === 'gate' ? ['gold'] : hints ? hints.split(',') : [], X = i => DG_W * (L.length === 1 ? .5 : .2 + i * .3);
  L.forEach((h, i) => { const big = L.length === 1, w = big ? 50 : 36, H = big ? 64 : 50, x = Math.round(X(i) - w / 2), y = FY + 2 - H, G = DG_GLOW[h] || '#888', arch = (o, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - o, FY + 2); g.lineTo(x - o, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 + o, Math.PI, 0); g.lineTo(x + w + o, FY + 2); g.fill(); };
    arch(7, '#150d12'); arch(6, T[1]); g.save(); arch(6, 'rgba(255,240,210,.12)'); g.restore();
    for (let a = 0; a <= 8; a++) { const t = Math.PI + a / 8 * Math.PI; g.strokeStyle = '#1a1016'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + w / 2 + Math.cos(t) * (w / 2), y + w / 2 + Math.sin(t) * (w / 2)); g.lineTo(x + w / 2 + Math.cos(t) * (w / 2 + 6), y + w / 2 + Math.sin(t) * (w / 2 + 6)); g.stroke(); }
    for (let yy = y + w / 2 + 8; yy < FY; yy += 9) { box(x - 6, yy, 6, 1, '#1a1016'); box(x + w, yy, 6, 1, '#1a1016'); }
    arch(0, '#07050a'); g.save(); g.beginPath(); g.moveTo(x, FY + 2); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, FY + 2); g.clip();
    const q = g.createRadialGradient(x + w / 2, FY - 6, 1, x + w / 2, FY - 6, H * .85); q.addColorStop(0, G); q.addColorStop(.35, G + '88'); q.addColorStop(1, G + '00'); g.globalAlpha = h === 'myst' ? .3 : h === 'mon' ? .45 : h === 'trap' ? .4 : .95; g.fillStyle = q; g.fillRect(x, y, w, H + 4); g.globalAlpha = 1;
    if (h === 'gold') for (let k = 0; k < 26; k++) { const a = r(); box(x + 4 + r() * (w - 8), FY + 1 - (1 - Math.abs(a - .5) * 2) * 9 * r(), 2, 2, k % 3 ? '#ffd45a' : '#fff3b0'); }
    if (h === 'mon') for (const [ex, ey] of [[.34, .5], [.6, .62]]) { box(x + w * ex, y + H * ey, 2, 2, '#ffe06a'); box(x + w * ex + 5, y + H * ey, 2, 2, '#ffe06a'); }
    if (h === 'trap') for (let k = 0; k < 5; k++) { const sx = x + 4 + k * (w - 10) / 4; for (let j = 0; j < 8; j++) box(sx - j / 4, FY - 6 + j, 1 + j / 2, 1, j < 3 ? '#e8eef2' : '#8d9aa5'); }
    if (h === 'spring') { box(x + 5, FY - 4, w - 10, 5, '#2f90c4'); box(x + 9, FY - 4, w - 22, 1, '#d2f6ff'); for (let k = 0; k < 12; k++) box(x + w / 2 - 1, y + 16 + k * 3, 2, 2, k % 2 ? '#bff0ff' : '#6fd0f2'); }
    if (h === 'boss') for (let k = 0; k < 16; k++) { const fx = x + 3 + k * (w - 6) / 16, fh = 6 + r() * 16; box(fx, FY + 1 - fh, 3, fh, '#e8461e'); box(fx + 1, FY + 1 - fh * .6, 1, fh * .6, '#ffc04a'); }
    g.restore();
    const lp = g.createRadialGradient(x + w / 2, FY + 6, 1, x + w / 2, FY + 6, w); lp.addColorStop(0, G + '77'); lp.addColorStop(1, G + '00'); g.globalAlpha = h === 'myst' ? .15 : h === 'mon' ? .25 : .7; g.fillStyle = lp; g.fillRect(x - w, FY + 2, w * 3, 34); g.globalAlpha = 1;
    if (h === 'mon') for (let k = 0; k < 4; k++) { const px = x + w / 2 + (k % 2 ? 4 : -6), py = FY + 7 + k * 5; g.globalAlpha = .55; box(px, py, 4, 3, '#120a10'); box(px - 1, py - 2, 1, 1, '#120a10'); box(px + 1, py - 2, 1, 1, '#120a10'); box(px + 4, py - 2, 1, 1, '#120a10'); g.globalAlpha = 1; } });
  const lamps = L.length === 3 ? [.35, .65] : [.1, .9];
  for (const l of lamps) { const x = DG_W * l, B = dgBand(f); if (B === 1) for (const [dx, h] of [[-5, 13], [0, 20], [5, 10]]) { for (let k = 0; k < h; k++) box(x + dx - 2 + (k > h - 4 ? (k - h + 4) / 2 : 0), FY + 4 - k, k > h - 4 ? h - k : 4, 1, k % 6 === 0 ? '#e6fbff' : dx ? '#3a9ccb' : '#6fdcff'); }
    else { const h = g.createRadialGradient(x, 38, 1, x, 38, 34); h.addColorStop(0, T[3] + 'aa'); h.addColorStop(1, T[3] + '00'); g.fillStyle = h; g.fillRect(x - 34, 4, 68, 72); box(x - 1, 46, 3, 13, '#2a1a12'); box(x - 3, 44, 7, 3, '#7a4a26'); [[7, 0], [7, 2], [5, 5], [3, 8], [1, 11]].forEach(([w, y]) => box(x - (w >> 1), 42 - y, w, 3, y < 5 ? '#ff9a2e' : '#ffcf5a')); box(x - 1, 41, 2, 3, '#fff3c0'); } }
  if (dgBand(f) === 0) for (let k = 0; k < 26; k++) { g.globalAlpha = .7; box(r() * DG_W, r() < .5 ? FY - 2 - r() * 5 : 14 + r() * 20, 2 + r() * 4, 2, r() < .5 ? '#4f6a36' : '#6c8a42'); } g.globalAlpha = 1;
  if (dgBand(f) === 2) for (let k = 0; k < 7; k++) { let x = r() * DG_W, y = FY + 6 + r() * 26; for (let j = 0; j < 9; j++) { box(x, y, 3, 1, j % 3 ? '#ff6a34' : '#ffc15a'); x += 2 + r() * 2; y += r() * 3 - 1; } }
  const v = g.createRadialGradient(DG_W / 2, DG_H * .56, 52, DG_W / 2, DG_H * .56, 122); v.addColorStop(0, 'rgba(8,4,8,0)'); v.addColorStop(1, 'rgba(8,4,8,.62)'); g.fillStyle = v; g.fillRect(0, 0, DG_W, DG_H);
  DG_ART.set(key, c); return c;
}
function dgBind(root) {   // (called by pplBind, people.js)
  root.querySelectorAll('canvas[data-dg]').forEach(c => { const [f, h] = c.dataset.dg.split('|'); c.width = DG_W; c.height = DG_H; c.getContext('2d').drawImage(dgScene(+f, h), 0, 0); });
  root.querySelectorAll('canvas[data-dgme]').forEach(c => dgMe(c, 0));
}
function dgMe(c, step) {   // you, in what you wear now
  if (!c?.isConnected) return; const f = pplMe(), s = OUTFIT_SHEET[G.outfitDefs?.[f.of]?.base || f.of], ok = chImg && CH_ATLAS && (!s || chStill(() => svChar(s, f.g)));
  if (!ok) { if ((c._n = (c._n || 0) + 1) < 80) setTimeout(() => dgMe(c, step), 90); return; }
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; svShade(g, c.width / 2, c.height - 12, 44); chStill(() => drawCharTo(g, f, c.width / 2, c.height - 12, 2, c.dataset.dgme, step));
}
// ------------------------------------------------------------------ what comes in, what goes out
function dgIn(m) {
  const o = DGV?.g, n = m.g, E = n && (!o || n.n !== o.n) ? n.ev : []; DGBUSY = 0;
  if (E.length) { DGAT = performance.now(); DGOLD = o || null; const has = k => E.find(e => e.k === k), d = has('dmg'), h = has('hurt') || has('trap') || has('curse');
    if (d) FX.play(d.c || d.q === 2 ? 'levelup' : 'chop'); else if (has('gold') || has('coin')) FX.play('prize', has('shard') ? 5 : has('crystal') ? 3 : 1); else if (has('relic')) FX.play('levelup'); else if (has('spring') || has('heal') || has('pot')) FX.play('chime'); else if (!h) FX.play('pop');
    if (h) setTimeout(() => { FX.play('chop'); navigator.vibrate?.(40); }, d ? 420 : 60); if (has('win')) setTimeout(() => FX.play('prize', has('win').boss ? 5 : 1), 260); }
  if (o && !n && m.res) { FX.play(m.res.over === 'dead' ? 'fail' : 'chime'); DGAT = performance.now(); }
  DGV = m; if (panel?.kind === 'dg') refreshPanel(true);
}
const dgSend = (o, ms = 900) => { const t = performance.now(); if (t < DGBUSY) return; DGBUSY = t + ms; send({ t: 'act', st: panel?.st, ...o }); };
// the bar under the fight: the mark runs left and right, the middle is best (the same sum as the CSS animation, so what you see is what counts)
const dgBeat = f => Math.max(640, 1020 - f * 20), dgAim = P => { const x = performance.now() % (2 * P) / P, d = Math.abs((x < 1 ? x : 2 - x) - .5); return d < .09 ? 2 : d < .27 ? 1 : 0; };
Object.assign(FN, {
  dgDoor(m) { if (performance.now() < DGBUSY) return; DGBUSY = performance.now() + 1600; const c = document.querySelector('#panelBody .dgMe'), go = () => { DGBUSY = 0; if (panel?.kind === 'dg') dgSend({ a: 'door', i: m.i }); };
    if (!c || dgStill()) return go(); c.style.setProperty('--gx', (m.x - 50) / .29 + '%'); c.classList.add('go'); let k = 0; const t = setInterval(() => { dgMe(c, ++k); if (k > 4) { clearInterval(t); go(); } }, 95); },
  dgAct(m) { dgSend({ a: 'act', x: m.x, ...(m.x === 'atk' ? { q: dgStill() ? 1 : dgAim(dgBeat(DGV?.g?.f || 1)) } : {}) }); },
  dgLeave() { const b = DGV?.g?.bag; popup(`ออกจากถ้ำตอนนี้ ได้ของในกระเป๋าครบ<br><b>${money(b?.money || 0)}</b>`, [['ออกจากถ้ำ', 'primary', () => dgSend({ a: 'leave' })], ['ลุยต่อ', '', () => { }]]); },
});
// ------------------------------------------------------------------ the windows
const dgImg = (n, c = '') => `<img class="${c}" src="assets/bld/${n}.webp" alt="">`, dgCoin = n => `<span class="dgC"><i></i>${n}</span>`, dgSec = (t, s) => `<div class="fkHd"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></div>`;
const dgBag = b => `${fkCoin(b.money)}${b.coin ? dgCoin(b.coin) : ''}${b.crystal ? `<span class="fkCo">${dgImg('xd_crystal')}${b.crystal}</span>` : ''}${b.shard ? fkGem(b.shard) : ''}`;
const dgStage = (f, h, body, c = '') => `<div class="dgS b${dgBand(f)} ${c}" style="--el:${-Math.round(performance.now() - DGAT)}ms"><canvas class="dgBg" data-dg="${f}|${h}"></canvas><i class="dgLt"></i>${body}</div>`;
const dgYou = (v, c = '') => `<canvas class="dgMe ${c}" data-dgme="${v}" width="252" height="250"></canvas>`;
const dgHp = (v, mx, c) => `<span class="dgHp ${c} ${v < mx * .3 ? 'low' : ''}"><s style="width:${Math.max(0, Math.min(100, v / mx * 100)).toFixed(1)}%"></s><b>${Math.max(0, v)} / ${mx}</b></span>`;
function dgHtml(st) {
  const V = DGV; if (!V) { send({ t: 'act', st, a: 'view' }); return '<h2>ถ้ำสมบัติ</h2><div class="fk dg"><p class="fkNo">กำลังจุดคบเพลิง...</p></div>'; }
  return `<h2>ถ้ำสมบัติ</h2><div class="fk dg keepEmo">${V.g ? dgRun(V, V.g) : dgLobby(V, st)}</div>`;
}
function dgLobby(V, st) {
  const r = V.res, act = o => ({ t: 'act', st, ...o }), left = Math.max(0, V.left);
  return `${fkName('ถ้ำสมบัติ')}<div class="dgG">${dgStage(1, 'gate', `${dgImg('xd_chest', 'dgCh')}${dgYou('back')}<div class="dgTi"><b>${V.best ? `ลึกสุดของคุณ ชั้น ${V.best}` : 'ข้างล่างมีอะไรรออยู่'}</b><small>ทุก 5 ชั้นมีบอส ยิ่งลึกยิ่งได้เยอะ</small></div>`, 'gate')}<div>
    ${r ? `<div class="dgRes ${r.over}">${dgImg(r.over === 'dead' ? 'mon_ghost' : 'xd_chest')}<span><b>${r.over === 'dead' ? `ล้มลงที่ชั้น ${r.f + 1}` : `ออกมาได้ ผ่าน ${r.f} ชั้น`}</b><small>${r.over === 'dead' ? 'หน่วยกู้ภัยเก็บเงินกลับมาได้ 30%' : 'ได้ของในกระเป๋าครบทุกชิ้น'}</small><span class="dgBg2">${dgBag(r)}</span></span></div>` : ''}
    <div class="fkBt dgGo">${B(`${r ? 'ลงถ้ำอีกรอบ' : 'ลงถ้ำ'} ${money(V.ticket)}`, act({ a: 'enter' }), 'primary', V.left <= 0 && !V.torch)}</div>
    <p class="fkTip dgTip">วันนี้เหลือ <b>${left} จาก ${V.perDay}</b> รอบ${V.torch ? ` และคบเพลิงสำรอง ${V.torch} อัน` : ''}${V.pot || V.charm ? `<br>รอบหน้ามีติดตัว ${[V.pot && `ยา ${V.pot} ขวด`, V.charm && `เครื่องราง ${V.charm} ชิ้น`].filter(Boolean).join(' และ ')}` : ''}</p></div></div>
    ${dgSec('พ่อค้าเร่ในถ้ำ', 'จ่ายด้วยเหรียญโบราณ').replace('</div>', dgCoin(V.coin) + '</div>')}
    <div class="dgSh">${Object.entries(V.shop).map(([k, it]) => `<div><i>${it.icon}</i><span><b>${it.name}</b><small>${it.desc}</small></span><div class="fkBt">${B(dgCoin(it.coin), act({ a: 'buy', k }), '', V.coin < it.coin)}</div></div>`).join('')}</div>
    ${dgSec('ของแต่งบ้านจากถ้ำ', 'มีได้อย่างละชิ้น')}
    <div class="dgFu">${V.furn.map(f => `<div class="${f.has ? 'has' : ''}"><canvas data-spr="${f.spr}" width="96" height="84"></canvas><b>${esc(f.n)}</b><div class="fkBt">${f.has ? '<em>มีแล้ว</em>' : B(dgCoin(f.c), act({ a: 'furn', k: f.k }), '', V.coin < f.c)}</div></div>`).join('')}</div>
    ${dgSec('ลงลึกสุดสัปดาห์นี้', 'ที่ 1 ได้ฉายานักล่าสมบัติ 7 วัน')}
    <ol class="dgTop3">${[0, 1, 2, 3, 4].map(i => V.top[i]).filter(Boolean).map((x, i) => `<li><u>${i + 1}</u><b data-raw>${esc(x.n)}</b><span>ชั้น ${x.f}</span>${V.prize[i] ? fkGem(V.prize[i]) : ''}</li>`).join('') || '<p class="fkNo">ยังไม่มีใครลงถ้ำสัปดาห์นี้ เป็นคนแรกเลย</p>'}</ol>`;
}
// what the last room did, on the stage for a moment
function dgShow(V, E) {
  const e = k => E.find(x => x.k === k), card = (pic, t, s, c = '') => `<div class="dgEv ${c}">${pic}<b>${t}</b>${s ? `<small>${s}</small>` : ''}</div>`, w = e('win'), more = [e('shard') && 'เพชร 1 ชิ้นส่วน', e('crystal') && 'เศษคริสตัล 1 ชิ้น', e('pot') && w && 'ยาฟื้นพลัง 1 ขวด', e('relic') && (w || e('gold')) && V.relics[e('relic').r][0]].filter(Boolean).join(' และ ');
  if (w) return card(dgImg('mon_' + w.m, 'ko'), w.boss ? 'โค่นบอสแล้ว!' : 'ชนะแล้ว!', `ได้ ${money(w.v)}${more ? ` และ${more}` : ''}`, 'win');
  if (e('gold')) return card(dgImg('xd_chest'), 'ห้องสมบัติ!', `ได้ ${money(e('gold').v)}${more ? ` และ${more}` : ''}`, 'win');
  if (e('coin')) return card(dgImg('xd_chest'), 'เจอของเก่า!', `เหรียญโบราณ 1 เหรียญ และ ${money(e('coin').v)}`, 'win');
  if (e('relic')) { const R = V.relics[e('relic').r]; return card(`<i>${R[1]}</i>`, `ได้${R[0]}`, R[2], 'win'); }
  if (e('trap')) return card('<i>🪤</i>', 'กับดัก!', `เสียพลัง ${e('trap').v}`, 'bad');
  if (e('dodge')) return card('<i>🐾</i>', 'กระโดดพ้นกับดัก!', 'รองเท้าแมวช่วยไว้');
  if (e('curse')) return card(dgImg('mon_ghost'), 'โดนคำสาป!', `เสียพลัง ${e('curse').v}`, 'bad');
  if (e('spring')) return card('<i>⛲</i>', 'เจอน้ำพุ', `ฟื้นพลัง ${e('spring').v}`, 'win');
  if (e('pot')) return card('<i>🧪</i>', 'เจอยาฟื้นพลัง', 'เก็บใส่กระเป๋า 1 ขวด', 'win');
  if (e('flee')) return card('<i>🏃</i>', 'หนีพ้น!', 'ห้องนี้เปลี่ยนประตูใหม่หมด');
  return '';
}
function dgRun(V, g) {
  const fresh = performance.now() - DGAT < 1900, E = fresh ? g.ev : [], e = k => E.find(x => x.k === k), M = g.mon, boss5 = Math.ceil(g.f / 5) * 5, hint = d => String(V.hint?.[d] || d).replace(/^[^\u0E00-\u0E7F]+/, '');
  const hud = `<div class="dgHud"><b>ชั้น ${g.f}</b><span class="dgPip" role="img" aria-label="บอสอยู่ชั้น ${boss5}">${[4, 3, 2, 1, 0].map(k => `<i class="${boss5 - k < g.f ? 'ok' : boss5 - k === g.f ? 'on' : ''}${k ? '' : ' bs'}"></i>`).join('')}</span><span class="dgBg2">${dgBag(g.bag)}</span></div>`;
  const me = `<div class="dgMy"><span>${dgHp(g.hp, g.mhp, 'me')}</span><em>โจมตี ${g.atk}</em><em>ป้องกัน ${g.def}</em></div>${g.relics.length ? `<div class="dgRl">${g.relics.map(k => `<span><i>${V.relics[k][1]}</i>${V.relics[k][2]}</span>`).join('')}</div>` : ''}`;
  const A = (x, l, c = '', d = false) => B(l, { fn: 'dgAct', x }, c, d), pot = A('pot', `ดื่มยา ${g.pot} ขวด`, '', !g.pot || g.hp >= g.mhp), dmg = e('dmg'), hurt = e('hurt'), room = dgShow(V, E);
  if (M) {
    const nx = M.next, tag = nx === 'heavy' ? ['ง้างตีหนัก!', `ตั้งท่าป้องกันไว้ แรง ${M.heavy}`] : nx === 'rest' ? ['หอบอยู่', 'จังหวะนี้ตีได้ฟรี'] : ['กำลังจะโจมตี', `แรง ${M.atk}`], P = dgBeat(g.f);
    return `${fkName('ถ้ำสมบัติ')}<div class="dgG">${dgStage(g.f, '', `${hud}
      <div class="dgMn ${M.boss ? 'boss' : ''} ${nx} ${dmg ? 'hit' : e('spawn') ? 'in' : ''} ${hurt ? 'lunge' : ''}">${dgImg('mon_' + M.id)}</div>
      <div class="dgFx mn">${dmg ? `<b class="${dmg.c || dmg.q === 2 ? 'big' : dmg.q ? '' : 'weak'}">${dmg.v}</b><small>${dmg.c ? 'จุดอ่อนพอดี!' : dmg.q === 2 ? 'จังหวะทอง!' : dmg.gd ? 'สวนกลับ!' : dmg.q ? '' : 'เบาไป'}</small>` : e('rest') ? '<small>พักหอบ</small>' : ''}</div>
      ${dgYou('side', `${dmg ? 'hit' : ''} ${hurt ? 'hurt' : ''} ${g.guard ? 'guard' : ''}`)}
      <div class="dgFx my">${hurt ? `<b class="${hurt.h && !hurt.b ? 'big' : ''}">-${hurt.v}</b>${hurt.b ? '<small>กันไว้ได้</small>' : ''}` : e('miss') ? '<small>หลบได้!</small>' : ''}${e('heal') ? `<b class="heal">+${e('heal').v}</b>` : ''}${e('caught') ? '<small>หนีไม่พ้น!</small>' : ''}</div>`, `${M.boss ? 'bossR' : ''} ${hurt?.h && !hurt.b ? 'shake' : ''}`)}
      <div class="dgD"><div class="dgEn"><b>${esc(M.name)}${M.boss ? ' <u>บอส</u>' : ''}</b>${dgHp(M.hp, M.mhp, 'mn')}</div>
      <div class="dgNx ${nx}"><i></i><span><b>${tag[0]}</b><small>${tag[1]}</small></span></div>${me}
      ${dgStill() ? '' : `<div class="dgT" style="--p:${P}ms;--o:${-Math.round(performance.now() % (2 * P))}ms"><i></i><small>กดโจมตีตอนเข็มอยู่กลางแถบ</small></div>`}
      <div class="dgA">${A('atk', 'โจมตี', 'primary')}${A('def', 'ป้องกัน', nx === 'heavy' ? 'hot' : '')}${pot}${A('run', M.boss ? 'หนีบอสไม่ได้' : 'หนี', '', !!M.boss)}</div></div></div>`;
  }
  if (g.offer) return `${fkName('ถ้ำสมบัติ')}<div class="dgG">${dgStage(g.f, '', `${hud}${dgYou('front')}${room}`)}<div class="dgD"><div class="dgAsk"><b>เลือกของวิเศษ 1 ชิ้น</b><small>ใช้ได้จนจบรอบนี้</small></div><div class="dgOf">${g.offer.map(k => `<button data-m="${svJ({ fn: 'dgAct', x: 'take:' + k })}"><i>${V.relics[k][1]}</i><b>${V.relics[k][0]}</b><small>${V.relics[k][2]}</small></button>`).join('')}</div>${me}</div></div>`;
  const n = g.doors.length, X = i => n === 1 ? 50 : 20 + i * 30, bs = g.f % 5 === 0;
  return `${fkName('ถ้ำสมบัติ')}<div class="dgG">${dgStage(g.f, g.doors.join(','), `${hud}${g.doors.map((d, i) => `<button class="dgDr d_${d} ${n === 1 ? 'one' : ''}" style="left:${X(i)}%" data-m="${svJ({ fn: 'dgDoor', i, x: X(i) })}"><i></i><i></i><i></i><span>${hint(d)}</span></button>`).join('')}${dgYou('back')}${room}`)}
    <div class="dgD"><div class="dgAsk"><b>${bs ? 'ห้องบอสอยู่ข้างหน้า' : 'แตะช่องประตูที่จะเข้า'}</b><small>${bs ? 'ชนะแล้วได้เลือกของวิเศษ 1 ชิ้น' : g.relics.includes('lamp') ? 'ตะเกียงวิเศษส่องอยู่ สิ่งที่เห็นเป็นของจริง' : 'สิ่งที่เห็นเป็นจริง 7 ใน 10 ครั้ง'}</small></div>${me}
    <div class="dgA two">${pot}${B('ออกจากถ้ำพร้อมของ', { fn: 'dgLeave' }, 'gold')}</div><p class="fkTip dgTip">ถ้าล้มในถ้ำ จะเหลือเงินแค่ ${money(Math.floor(g.bag.money * .3))}</p></div></div>`;
}
