'use strict';
/* 📸 the group picture of New Year's night (29 Dec, user ask): the flash in the first minute of the year, and the window with the picture: everybody who stood by the fountain, the townsfolk behind, you in the middle of the front row.
   Painted here from the faces the server kept (server/nyphoto.js), so it stays as it was. (part of game.js: the server puts this file back at its `//#part nyphoto.js` line) Look = public/css/nyphoto.css, design docs/design/newyear.md */
const NYP = { v: null, cv: null, t: 0 }, NYP_W = 1200, NYP_H = 1200, NYP_P = { x: 36, y: 36, w: 1128, h: 846 };
const nypY = y => y + (window.LT_LANG === 'en' ? 0 : 543);
function nypPanel(p) {
  if (!p.asked) { p.asked = 1; send({ t: 'nyp' }); } const v = NYP.v, box = h => `<h2>รูปหมู่ข้ามปี</h2><div class="fk ny">${fkName('รูปหมู่ข้ามปี')}${h}</div>`; if (!v) return box('<p class="fkNo">กำลังโหลด…</p>');
  if (!v.y) return box(`<p class="fkNo">ยังไม่มีรูป ใครยืนใกล้ลานน้ำพุตอนเที่ยงคืนวันที่ 31 ธ.ค. ได้อยู่ในรูปทุกคน</p>`);
  setTimeout(nypRun, 0); const me1 = v.L.some(x => x.me);
  return box(`${v.ys.length > 1 ? `<div class="fkChips">${v.ys.map(y => `<button class="${y === v.y ? 'on' : ''}" data-m="${svJ({ t: 'nyp', y })}">${nypY(y)}</button>`).join('')}</div>` : ''}<div class="nyP"></div><p class="fkTip">${me1 ? `คุณอยู่แถวหน้าตรงกลาง กับชาวเมืองอีก ${v.L.length - 1} คน` : `คืนนั้นมีชาวเมืองในรูป ${v.L.length} คน`}</p><div class="fkBt nyB">${B('แชร์รูป', { fn: 'nypShare' }, 'primary')}${B('บันทึกรูป', { fn: 'nypSave' })}</div>`);
}
// the picture is painted again until every outfit has come, then it stays
function nypRun() {
  const at = document.querySelector('.nyP'); if (!at) return; const c = NYP.cv ||= Object.assign(document.createElement('canvas'), { width: NYP_W, height: NYP_H }); if (c.parentNode !== at) at.replaceChildren(c);
  clearTimeout(NYP.t); if (!nypPaint(c)) NYP.t = setTimeout(nypRun, 400);
}
function nypPaint(c) {
  const v = NYP.v, g = c.getContext('2d'), { x: X, y: Y, w: W, h: H } = NYP_P, bg = NYP.bg ||= Object.assign(new Image(), { src: `assets/nb/ev_newyear.webp?v=${NB_ART_V}` }), sh = q => OUTFIT_SHEET[G.outfitDefs?.[q.of]?.base || q.of], ok = q => !sh(q.f) || chStill(() => svChar(sh(q.f), q.f.g)), dot = (x, y, s) => g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, NYP_W, NYP_H); g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
  if (nghOk(bg)) {   // the square of that night (the festival's banner), its ground carried on below for the people
    const k = 1.44, bw = W / k, bx = 700 - bw / 2, bh = bg.naturalHeight, D = 26; g.drawImage(bg, bx, 0, bw, bh, X, Y, W, bh * k);
    for (let i = 0, y = Y + bh * k; y < Y + H; i++, y += D * k) { g.save(); g.translate(0, y); if (i % 2) g.drawImage(bg, bx + i * 9, bh - D, bw, D, X, 0, W, D * k + 1); else { g.scale(1, -1); g.drawImage(bg, bx, bh - D, bw, D, X, -D * k - 1, W, D * k + 1); } g.restore(); }
    const q = g.createLinearGradient(0, Y + H * .55, 0, Y + H); q.addColorStop(0, 'rgba(20,12,30,0)'); q.addColorStop(1, 'rgba(20,12,30,.55)'); g.fillStyle = q; g.fillRect(X, Y + H * .55, W, H * .45);
  }
  const cell = 15, T = fwText(nypY(v.y)); for (const [col, s] of [['42,22,12', 17], [FW_COL.gold, 13], [FW_COL.white, 5]]) { g.fillStyle = `rgb(${col})`; for (const [a, b] of T) dot(X + W * .27 + a * cell, Y + H * .13 + b * cell, s); }   // the year in lights, in the empty half of the sky
  // rows from the back: the townsfolk, then the players, you last (= the middle of the front row)
  const all = [...v.F, ...v.L.filter(x => !x.me), ...v.L.filter(x => x.me)], n = all.length, rows = n <= 9 ? 1 : n <= 20 ? 2 : n <= 36 ? 3 : n <= 54 ? 4 : 5, per = Math.ceil(n / rows), step = Math.min(150, (W - 60) / (per + .5)), h = Math.min(270, step * 1.8), up = h * (rows > 4 ? .56 : .63); let full = !!(chImg && CH_ATLAS && nghOk(bg));
  g.imageSmoothingEnabled = false; if (chImg && CH_ATLAS) for (let r = 0, i = 0; r < rows; r++) {
    const m = Math.min(Math.ceil((n - i) / (rows - r)), n - i), R = all.slice(i, i + m); i += m; const y = Y + H - 26 - (rows - 1 - r) * up, mid = (m - 1) / 2, odd = (per - m) % 2, L = r === rows - 1 && R.at(-1)?.me ? [...R.slice(0, Math.floor(mid)), R.at(-1), ...R.slice(Math.floor(mid), -1)] : R;
    L.forEach((q, k) => { if (!ok(q)) { full = false; return; } const x = X + W / 2 + (k - mid) * step + (rows > 1 ? ((r + odd) % 2 ? step : -step) / 4 : 0); g.fillStyle = 'rgba(20,10,5,.35)'; g.beginPath(); g.ellipse(x, y - 3, h * .2, h * .05, 0, 0, 7); g.fill(); chStill(() => drawCharTo(g, { g: q.f.g, lk: q.f.lk || {}, of: q.f.of }, x, y, h / CH_REF, 'front', 0, false)); });
  }
  g.restore(); g.imageSmoothingEnabled = true; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#4a2a12';
  g.font = "700 46px Kodchasan,'Noto Sans Thai',sans-serif"; g.fillText(tr(`สวัสดีปีใหม่ ${nypY(v.y)} จากลานน้ำพุ`), NYP_W / 2, 950, 1100);
  // the names, up to four lines
  g.font = "400 27px Kodchasan,'Noto Sans Thai',sans-serif"; g.fillStyle = '#7a5230'; const names = [...v.L.filter(x => x.me), ...v.L.filter(x => !x.me)].map(x => x.n), lines = ['']; let left = names.length;
  for (const s of names) { const t = lines.at(-1) ? lines.at(-1) + '   ' + s : s; if (g.measureText(t).width < 1060 || !lines.at(-1)) lines[lines.length - 1] = t; else if (lines.length < 4) lines.push(s); else break; left--; }
  if (left) lines[lines.length - 1] += `   +${left}`; lines.forEach((s, i) => g.fillText(s, NYP_W / 2, 1000 + i * 38, 1120));
  g.font = "600 25px Kodchasan,'Noto Sans Thai',sans-serif"; g.fillStyle = '#b5702a'; g.fillText(`Lifetown ชีวิตนี้ปั้นได้  ${location.host}`, NYP_W / 2, 1168); return full;
}
// 0:01 on New Year's night: a flash, then a chip that opens the picture (nothing opens by itself)
function nypSnap(m) {
  NYP.v = null; FX.play('shutter'); if (m.me && !townMotion.matches) { const f = document.createElement('div'); f.className = 'nyF'; document.body.appendChild(f); setTimeout(() => f.remove(), 900); }
  const d = document.createElement('button'); d.className = 'shareChip'; d.innerHTML = `📸 รูปหมู่ข้ามปี<small>${m.me ? 'คุณอยู่ในรูปด้วย แตะดู' : 'แตะดู'}</small>`; d.onclick = () => { d.remove(); FN.nypOpen(); }; document.body.appendChild(d); popMoved(); setTimeout(() => d.remove(), 6e4);
}
const nypBlob = () => new Promise(r => NYP.cv.toBlob(r, 'image/png'));
Object.assign(FN, {
  nypOpen() { FX.play('click'); if (!window.__ref) send({ t: 'refcode' }); openPanel({ kind: 'nyphoto' }); },
  async nypSave() { const u = URL.createObjectURL(await nypBlob()); Object.assign(document.createElement('a'), { download: `lifetown-${NYP.v.y}.png`, href: u }).click(); setTimeout(() => URL.revokeObjectURL(u), 9e3); },
  async nypShare() {
    const f = new File([await nypBlob()], 'lifetown.png', { type: 'image/png' }), text = tr('รูปหมู่ข้ามปีของเมือง Lifetown มาอยู่ด้วยกันไหม'); if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f], text, url: shareLink() }).catch(() => { });
    FN.nypSave(); toast('บันทึกรูปแล้ว เอาไปโพสต์ได้เลย', '📸');
  },
});
