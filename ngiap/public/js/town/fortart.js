// วาดรั้วสังกะสี นาฬิกาปลุก ไซดักปลา เตาถ่าน และแผ่นเหล็กบนประตู (view.js เรียก) · กติกาอยู่ใน fort.js
(() => {
const TAU = Math.PI * 2;
// มุม: แผ่นที่วางแนวนอนแต่มีเพื่อนบนหรือล่าง ต่อแขนออกไปหากัน จะได้ไม่เห็นเป็นช่องว่าง
function turn(c, t, g, a, b) { const X = Math.floor(t.x), Y = Math.floor(t.y), at = (x, y) => FORT.at(g, x, y) || g.block(x, y); if (!at(X - 1, Y) && !at(X + 1, Y)) return; for (const j of [-1, 1]) if (FORT.at(g, X, Y + j)) { const y = j < 0 ? t.y - .5 : t.y + .2; c.fillStyle = a; c.fillRect(t.x - .25, y, .5, .3); c.fillStyle = b; c.fillRect(t.x - .21, y, .42, .3); } }
// ผนังไม้: คานบนล่างกับไม้ตั้งเรียงกัน ต่อกับผนังหรือชิ้นข้างๆ เองได้ · bad มากแล้วไม้แตกเป็นช่อง
// ผนังเหล็ก: แผ่นลอนซ้อนสองชั้น คาดท่อ
function steel(c, t, g) {
  turn(c, t, g, '#33403c', '#7f8c88'); const X = Math.floor(t.x), Y = Math.floor(t.y), at = (x, y) => FORT.at(g, x, y) || g.block(x, y) || g.doorAt(x, y), v = !(at(X - 1, Y) || at(X + 1, Y)) && (at(X, Y - 1) || at(X, Y + 1)), bad = 1 - t.hp / t.max, R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
  c.save(); c.translate(t.x, t.y); if (v) c.rotate(Math.PI / 2); R('rgba(0,0,0,.38)', -.5, 0, 1.06, .42); R('#26302e', -.51, -.28, 1.02, .55); for (let i = 0; i < 7; i++) { const x = -.49 + i * .141; R('#84918d', x, -.25, .1, .49); R('#aebbb6', x + .015, -.25, .028, .49); R('#5f6d69', x + .1, -.25, .041, .49); }
  for (const y of [-.17, .1]) { R('#33403c', -.51, y - .02, 1.02, .1); R('#a9b3b0', -.51, y - .02, 1.02, .035); for (const x of [-.42, 0, .42]) { c.fillStyle = '#dfe4e0'; c.beginPath(); c.arc(x, y + .03, .025, 0, TAU); c.fill(); } }
  c.fillStyle = `rgba(142,74,40,${.18 + bad * .5})`; for (const [x, y, r] of [[-.3, .02, .06], [.22, -.02, .07], [.36, .19, .06]]) { c.beginPath(); c.ellipse(x, y, r * (1 + bad), r * .6, 0, 0, TAU); c.fill(); } if (bad > .5) { c.strokeStyle = '#1b2222'; c.lineWidth = .035; c.beginPath(); c.moveTo(-.16, -.24); c.lineTo(-.07, -.05); c.lineTo(-.15, .12); c.stroke(); } c.restore();
}
function wood(c, t, g) {
  turn(c, t, g, '#4a3220', '#987246');
  const X = Math.floor(t.x), Y = Math.floor(t.y), at = (x, y) => FORT.at(g, x, y) || g.block(x, y) || g.doorAt(x, y), v = !(at(X - 1, Y) || at(X + 1, Y)) && (at(X, Y - 1) || at(X, Y + 1)), bad = 1 - t.hp / t.max, R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
  c.save(); c.translate(t.x, t.y); if (v) c.rotate(Math.PI / 2); R('rgba(0,0,0,.36)', -.5, 0, 1.06, .4); R('#4a3220', -.5, -.27, 1, .52);
  for (let i = 0; i < 5; i++) { const x = -.49 + i * .2, k = (X * 3 + Y + i) % 3; if (bad > .4 && i === (X + Y) % 5) continue; R(['#a57e50', '#987246', '#b08a5a'][k], x, -.23 + (bad > .2 && i % 2 ? .03 : 0), .175, .44); R('rgba(74,50,32,.45)', x + .05 + k * .03, -.2, .02, .36); }
  R('#7a5638', -.5, -.07, 1, .1); R('#c39a66', -.5, -.07, 1, .035); for (const x of [-.4, -.2, 0, .2, .4]) { c.fillStyle = '#dfe4e0'; c.beginPath(); c.arc(x, -.01, .022, 0, TAU); c.fill(); }
  if (bad > .6) { c.strokeStyle = '#2a1d14'; c.lineWidth = .035; c.beginPath(); c.moveTo(-.3, -.2); c.lineTo(-.22, .02); c.lineTo(-.3, .18); c.stroke(); } c.restore();
}
// ของแต่งบ้าน
function deco(R, O, c, t, x, y, now, g) {
  if (t.k === 'stool') { R('rgba(0,0,0,.33)', x - .24, y - .18, .54, .5); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) R('#5d4129', x + i * .2 - .05, y + j * .18 - .05, .1, .12); R('#7a5638', x - .27, y - .24, .54, .46); for (let i = 0; i < 3; i++) R(i % 2 ? '#a57e50' : '#b98d5a', x - .25, y - .22 + i * .14, .5, .125); }
  if (t.k === 'rug') { R('rgba(0,0,0,.22)', x - .7, y - .42, 1.44, .92); R('#8a3f35', x - .72, y - .46, 1.44, .92); R('#d9c49a', x - .64, y - .38, 1.28, .76); R('#3f6468', x - .56, y - .3, 1.12, .6); R('#d9c49a', x - .48, y - .22, .96, .44); for (let i = -1; i < 2; i++) { c.save(); c.translate(x + i * .3, y); c.rotate(Math.PI / 4); R('#8a3f35', -.09, -.09, .18, .18); R('#e0b04e', -.04, -.04, .08, .08); c.restore(); } for (let i = 0; i < 9; i++) for (const s of [-1, 1]) R('#c9b48a', x + s * .74 - .03, y - .42 + i * .1, .06, .03); }
  if (t.k === 'vase') { O('rgba(0,0,0,.33)', x + .06, y + .1, .27, .2); O('#7d8781', x, y + .02, .21); O('#b9c2be', x, y, .18); O('#4a3220', x, y, .145); const w = Math.sin(now * 1.3 + x) * .05; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + w; O(i % 2 ? '#4f8a45' : '#6aa653', x + Math.cos(a) * .17, y - .05 + Math.sin(a) * .15, .115, .075); } O('#83bb62', x - .02, y - .06, .09); O('#f0c04e', x + .08, y - .12, .04); O('#f0c04e', x - .1, y + .01, .035); }
  if (t.k === 'pic') { const [i, j] = PLACE.side(g, Math.floor(x), Math.floor(y)) || [0, -1]; c.save(); c.translate(x + i * .4, y + j * .4); c.rotate(i ? i * Math.PI / 2 : j > 0 ? Math.PI : 0); R('rgba(0,0,0,.35)', -.3, -.08, .64, .34); R('#5d4129', -.33, -.12, .66, .32); R('#e0b04e', -.3, -.1, .6, .28); R('#a9cdd0', -.25, -.07, .5, .22); O('#f0d27a', .12, -.01, .045); c.fillStyle = '#5f8f5a'; c.beginPath(); c.moveTo(-.25, .15); c.lineTo(-.08, -.01); c.lineTo(.04, .09); c.lineTo(.13, .03); c.lineTo(.25, .15); c.fill(); c.restore(); }
  if (t.k === 'cracker') { const f = t.n >= FORT.FUSE, n = 7; O('rgba(0,0,0,.3)', x + .04, y + .08, .3, .12); const left = f ? Math.max(1, Math.ceil(n * (1 - (t.n - FORT.FUSE) / FORT.POP))) : n; for (let i = 0; i < left; i++) { R('#8e2a20', x - .3 + i * .085, y - .1 + i % 2 * .07, .065, .15); R('#d8452f', x - .3 + i * .085, y - .1 + i % 2 * .07, .035, .15); } c.strokeStyle = '#d9c49a'; c.lineWidth = .025; c.beginPath(); c.moveTo(x - .28, y); c.lineTo(x + .3, y + .02); c.stroke(); const s = now * 23 | 0; for (let i = 0; i < (f ? 9 : 3); i++) { const a = ART.hash(s, i, 7) * TAU, r = ART.hash(s, i, 8) * (f ? .55 : .14), q = f ? 0 : .3 - .3 * t.n / FORT.FUSE; O(i % 2 ? '#fff0b0' : '#ffb04a', x + q + Math.cos(a) * r, y + Math.sin(a) * r, f ? .06 : .03); } if (f) O('rgba(230,225,210,.3)', x, y - .1, .5 + (now * 3 % 1) * .3); }
}
// เงาก่อนวาง: เขียว = วางได้ แดง = ไม่ได้ · ของจริงวาดจางๆ ข้างใน
function ghost(c, g, k, s, now) {
  const x = s.x + .5, y = s.y + .5, bad = !!s.no, R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); }, O = (k, x, y, r, r2 = r) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, r, r2, 0, 0, TAU); c.fill(); }, q = .06 + Math.sin(now * 5) * .015; R(bad ? 'rgba(224,82,56,.3)' : 'rgba(120,214,130,.3)', s.x, s.y, 1, 1);
  if (!bad && (DRAWN.includes(k))) { c.save(); c.globalAlpha = .65; thing(R, O, c, { k, x, y, n: 0, on: 0, hp: 1, max: 1 }, x, y, now, g); if (k === 'roof') sheet(c, x, y, .7); c.restore(); } if (k === 'roof') { c.strokeStyle = bad ? '#ff6a4a' : '#8ff09a'; c.lineWidth = .05; c.setLineDash([.2, .14]); c.strokeRect(x - 1.5, y - 1.5, 3, 3); c.setLineDash([]); }
  c.strokeStyle = bad ? '#ff6a4a' : '#8ff09a'; c.lineWidth = q; c.lineCap = 'round'; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = s.x + i, Y = s.y + j, a = i ? -.28 : .28, b = j ? -.28 : .28; c.beginPath(); c.moveTo(X + a, Y); c.lineTo(X, Y); c.lineTo(X, Y + b); c.stroke(); } if (bad) { c.beginPath(); c.moveTo(x - .18, y - .18); c.lineTo(x + .18, y + .18); c.moveTo(x + .18, y - .18); c.lineTo(x - .18, y + .18); c.stroke(); } c.lineCap = 'butt';
}
const DRAWN = ['fence', 'wood', 'steel', 'gate', 'floor', 'roof', 'jar', 'clock', 'ftrap', 'brazier', 'stool', 'rug', 'vase', 'pic', ...Object.keys(WORKART.T)];
// แผ่นลอนมองจากข้างบน: สันสว่างสลับร่องมืด · bad 0–1 ยิ่งบุบยิ่งเป็นสนิมและเบี้ยว
function fence(c, t, g) {
  turn(c, t, g, '#4c5653', '#9aa8a4');
  const X = Math.floor(t.x), Y = Math.floor(t.y), at = (x, y) => FORT.at(g, x, y) || g.block(x, y), v = !(at(X - 1, Y) || at(X + 1, Y)) && (at(X, Y - 1) || at(X, Y + 1)), bad = 1 - t.hp / t.max, R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
  c.save(); c.translate(t.x, t.y); if (v) c.rotate(Math.PI / 2); R('rgba(0,0,0,.36)', -.5, -.04, 1.06, .42); c.rotate(bad * .07 * (X + Y & 1 ? 1 : -1));
  R('#4c5653', -.52, -.24, 1.04, .46); for (let i = 0; i < 8; i++) { const x = -.5 + i * .125; R('#9aa8a4', x, -.22, .07, .42); R('#c3cfca', x + .015, -.22, .025, .42); R('#6f7d79', x + .07, -.22, .055, .42); }
  R('#7a5638', -.52, -.05, 1.04, .1); R('#a57e50', -.52, -.05, 1.04, .05); for (const x of [-.38, 0, .38]) { c.fillStyle = '#dfe4e0'; c.beginPath(); c.arc(x, 0, .025, 0, TAU); c.fill(); }
  c.fillStyle = `rgba(142,74,40,${.3 + bad * .5})`; for (const [x, y, r] of [[-.34, .13, .07], [.2, -.15, .06], [.4, .1, .08], [-.08, .16, .05]]) { c.beginPath(); c.ellipse(x, y, r * (1 + bad), r * .6, 0, 0, TAU); c.fill(); }
  if (bad > .35) { c.strokeStyle = '#26302e'; c.lineWidth = .035; c.beginPath(); c.moveTo(-.2, -.2); c.lineTo(-.1, -.06); c.lineTo(-.17, .08); if (bad > .65) { c.moveTo(.3, .19); c.lineTo(.22, .04); c.lineTo(.31, -.1); } c.stroke(); } c.restore();
}
function thing(R, O, c, t, x, y, now, g) {
  if (t.k === 'steel') return steel(c, t, g); if (WORKART.T[t.k]) return WORKART.T[t.k](WORKART.kit(c), x, y, t, now, g);
  if (t.k === 'fence') return fence(c, t, g); if (t.k === 'gate') return gate(c, t, g); if (t.k === 'floor') return floor(R, c, x, y); if (t.k === 'roof') return posts(R, x, y); if (t.k === 'jar') return jar(R, O, t, x, y, now); if (t.k === 'wood') return wood(c, t, g); if (['stool', 'rug', 'vase', 'pic', 'cracker'].includes(t.k)) return deco(R, O, c, t, x, y, now, g);
  if (t.k === 'clock') { const r = t.on && t.n >= FORT.WAIT, s = r ? Math.sin(now * 60) * .035 : 0; O('rgba(0,0,0,.35)', x + .05, y + .08, .22, .16); O('#8a3428', x - .11 + s, y - .16, .08); O('#8a3428', x + .11 + s, y - .16, .08); O('#b8402e', x + s, y, .19); O('#f0ead8', x + s, y, .14); c.strokeStyle = '#26302e'; c.lineWidth = .025; const a = (t.on ? t.n / FORT.WAIT : 0) * TAU - Math.PI / 2; c.beginPath(); c.moveTo(x + s, y - .07); c.lineTo(x + s, y); c.lineTo(x + s + Math.cos(a) * .11, y + Math.sin(a) * .11); c.stroke(); if (r) { const f = now * 2 % 1; c.strokeStyle = `rgba(255,230,170,${.6 * (1 - f)})`; c.beginPath(); c.arc(x, y, .25 + f * .7, 0, TAU); c.stroke(); } }
  if (t.k === 'ftrap') {
    const b = Math.sin(now * 1.4 + x) * .03; c.save(); c.translate(x, y + b); O('rgba(10,24,26,.4)', .06, .1, .5, .22); c.fillStyle = '#7a5a34'; c.beginPath(); c.moveTo(-.46, -.17); c.quadraticCurveTo(.1, -.27, .46, -.05); c.lineTo(.46, .05); c.quadraticCurveTo(.1, .27, -.46, .17); c.fill();
    c.strokeStyle = '#c9a56a'; c.lineWidth = .025; for (const q of [-.14, -.07, 0, .07, .14]) { c.beginPath(); c.moveTo(-.46, q); c.quadraticCurveTo(.1, q * 1.5, .46, q * .3); c.stroke(); } c.lineWidth = .035; for (const [q, h] of [[-.44, .17], [-.18, .21], [.08, .2], [.3, .13]]) { c.beginPath(); c.moveTo(q, -h); c.lineTo(q, h); c.stroke(); }
    if (t.n >= 1) { O('#8fa9b3', -.05 + Math.sin(now * 5) * .03, .02, .14, .055); O('#dfe8ea', 0, 0, .06, .02); } c.restore(); O('#d8dcd6', x + .5, y - .1 + b, .05);
  }
  if (t.k === 'brazier') { O('rgba(0,0,0,.35)', x + .06, y + .1, .34, .26); O('#5d3a2a', x, y, .31); O('#a5663f', x, y - .02, .28); O('#2a1d18', x, y - .02, .2); if (t.n >= 1) { for (let i = 0; i < 5; i++) O(i % 2 ? '#e0602a' : '#ffb04a', x + Math.cos(i * 1.3) * .1, y - .02 + Math.sin(i * 1.3) * .09, .05 + Math.sin(now * 6 + i * 2) * .012); O('rgba(255,150,70,.2)', x, y, .42 + Math.sin(now * 5) * .02); } else for (let i = 0; i < 4; i++) O('#6d6a66', x + Math.cos(i * 1.6) * .09, y - .02 + Math.sin(i * 1.6) * .08, .045); for (const a of [.5, 2.6, 4.7]) O('#c98a5a', x + Math.cos(a) * .25, y + Math.sin(a) * .23 - .02, .045); }
}
// ประตูไม้: เสาสองข้าง บานปิดขวางช่อง เปิดแล้วบานพับไปข้างเสา · ทิศเดียวกับรั้วข้างๆ
function gate(c, t, g) {
  const X = Math.floor(t.x), Y = Math.floor(t.y), T = g.things || [], at = (x, y) => FORT.at(g, x, y) || g.block(x, y) || T.some(o => o !== t && o.k === 'gate' && Math.floor(o.x) === x && Math.floor(o.y) === y), v = !(at(X - 1, Y) || at(X + 1, Y)) && (at(X, Y - 1) || at(X, Y + 1)), bad = 1 - (t.hp || 1) / (t.max || 1), R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
  c.save(); c.translate(t.x, t.y); if (v) c.rotate(Math.PI / 2); c.save(); if (t.on) { c.translate(-.4, 0); c.rotate(1.35); c.translate(.4, 0); }
  R('rgba(0,0,0,.34)', -.4, .02, .84, .3); R('#4a3220', -.42, -.15, .84, .3); for (let i = 0; i < 5; i++) if (!(bad > .45 && i === 3)) R(i % 2 ? '#b98d5a' : '#a57e50', -.405 + i * .163, -.13, .15, .25); R('#6b4a2e', -.42, -.1, .84, .05); R('#6b4a2e', -.42, .05, .84, .05); R('#dfe4e0', .24, -.03, .09, .06); c.restore();
  for (const x of [-.5, .38]) { R('rgba(0,0,0,.3)', x + .03, -.14, .14, .4); R('#4a3220', x, -.22, .12, .42); R('#8a6440', x + .015, -.205, .09, .34); } c.restore();
}
// พื้นยก: ไม้กระดานบนตอม่อ เห็นขอบล่างเป็นเงา
function floor(R, c, x, y) { R('rgba(0,0,0,.34)', x - .47, y - .4, 1.02, 1.04); R('#4a3220', x - .5, y - .5, 1, 1.05); for (let i = 0; i < 4; i++) { const k = (Math.floor(x) * 3 + Math.floor(y) * 5 + i) % 3; R(['#a57e50', '#987246', '#b08a5a'][k], x - .49, y - .49 + i * .248, .98, .225); R('rgba(74,50,32,.35)', x - .3 + k * .2, y - .4 + i * .248, .3, .02); for (const q of [-.43, .4]) R('#dfe4e0', x + q, y - .4 + i * .248, .035, .035); } R('#6b4a2e', x - .5, y + .5, 1, .05); }
// หลังคา: เสา 4 มุมวาดที่พื้น แผ่นสังกะสีวาดทับคนทีหลัง (top) · เข้าไปยืนข้างใต้แล้วจางลง
function posts(R, x, y) { for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { R('rgba(0,0,0,.3)', x + i * 1.36 - .04, y + j * 1.36 - .02, .18, .2); R('#4a3220', x + i * 1.36 - .08, y + j * 1.36 - .08, .16, .16); R('#8a6440', x + i * 1.36 - .055, y + j * 1.36 - .055, .11, .11); } }
function top(c, g, x0, y0, w, h) {
  BUILD.sync(g); for (const t of g.tops || []) {
    if (t.x < x0 - 2 || t.x > x0 + w + 2 || t.y < y0 - 2 || t.y > y0 + h + 2) continue; const inn = Math.abs(t.x - g.p.x) < 1.7 && Math.abs(t.y - g.p.y) < 1.7; t.fa = (t.fa ?? 1) + ((inn ? .16 : 1) - (t.fa ?? 1)) * .15; sheet(c, t.x, t.y, t.fa);
  }
}
function sheet(c, x, y, a) { const R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); }; c.save(); c.globalAlpha *= a; R('rgba(0,0,0,.28)', x - 1.42, y - 1.36, 3.02, 3.02); R('#4c5653', x - 1.5, y - 1.5, 3, 3); for (let i = 0; i < 15; i++) { const X = x - 1.49 + i * .2; R(i % 5 === 4 ? '#8b9995' : '#9aa8a4', X, y - 1.48, .13, 2.94); R('#c3cfca', X + .03, y - 1.48, .035, 2.94); } R('rgba(142,74,40,.32)', x - .9, y + .5, .8, .34); R('rgba(142,74,40,.26)', x + .4, y - 1.2, .5, .5); for (const j of [-1.05, 0, 1.05]) { R('rgba(38,48,46,.3)', x - 1.5, y + j + .05, 3, .04); R('#7a5638', x - 1.5, y + j - .05, 3, .1); } c.restore(); }
// ถังดอง: ฝาผ้ามัดเชือก · ได้ที่แล้วมีป้ายสีส้ม
function jar(R, O, t, x, y, now) { O('rgba(0,0,0,.35)', x + .05, y + .1, .31, .25); O('#2d4a5e', x, y, .3); O('#4a7394', x, y - .03, .27); if (!t.m) return O('#1c2a30', x, y - .03, .21); O('#8d7c5a', x, y - .04, .26); O('#d9c49a', x, y - .06, .23); O('#eaddba', x - .05, y - .1, .1, .07); R('#8a5a34', x - .24, y + .04, .48, .035); if (t.n >= 1) { O('#4a3220', x + .15, y - .16, .09); O('#ff9d2e', x + .15, y - .16, .065 + Math.sin(now * 3) * .008); } }
// แผ่นเหล็กบนบานประตู วาดในกรอบช่องประตู (0–1)
function plate(R, O) { R('#3f4947', .03, .3, .94, .4); for (let i = 0; i < 6; i++) { R('#93a19d', .06 + i * .15, .32, .085, .36); R('#bcc8c3', .075 + i * .15, .32, .025, .36); } R('#59605a', .03, .46, .94, .07); for (const x of [.1, .5, .9]) O('#e4e9e5', x, .495, .03); }
// ของที่ตอกติดประตูหน้าต่าง: แผ่นเหล็ก ไม้ค้ำ ไม้กระดาน · วาดทับบาน
function nailed(c, d) {
  const R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); }, O = (k, x, y, r) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }; if (d.pl && !d.open) plate(R, O);
  if (d.br && !d.open) { c.save(); c.translate(.5, .52); c.rotate(-.5); R('#4a3220', -.5, -.07, 1, .15); R('#b98d5a', -.48, -.07, .96, .1); c.restore(); }
  for (let i = 0; i < d.bd; i++) { c.save(); c.translate(.5, .3 + i * .15); c.rotate([.08, -.1, .05, -.06][i]); R('#4a3220', -.56, -.08, 1.12, .17); R('#a57e50', -.54, -.08, 1.08, .13); O('#d8dcd6', -.44, -.02, .03); O('#d8dcd6', .44, -.02, .03); c.restore(); }
}
window.FORTA = { thing, ghost, nailed, top };
})();
