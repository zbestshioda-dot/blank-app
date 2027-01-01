'use strict';
/* 🃏 "แผนซ้อนแผน" (29 Dec, user ask): a story for one player, seven parts, one a day. Rules and words = the server (server/plot.js, plotstory.js, town_plot.js); the scenes play on the stage of storyscene.js (q.pl).
   Here: the card on "วันนี้", the window with the parts, what comes after a scene. (part of game.js at its `//#part plotview.js` line) Test tools/meetview.test.js, design docs/design/plot.md */
let PLV = null;
const plLock = () => !!PLV?.lock && Date.now() + clockOff < PLV.open, plOver = () => PLV && PLV.d >= PLV.all;
const plAt = () => PLV?.st && !plOver() && !newDay() ? PLV.at : null;   // the envelope in town
function plNew(m) { const was = JSON.stringify(PLV); PLV = m; wtNew(); if (was !== JSON.stringify(m) && (panel?.kind === 'plot' || panel?.kind === 'quests')) refreshPanel(true); }
// a scene is over (storyscene.js ssNext)
function plNext(q) {
  if (q.mt) { msClose(); return mtAfter(); } if (q.replay) { msClose(); return openPanel({ kind: 'plot' }); }
  if (q.adv) return ssGo({ t: 'plot', op: 'next' }); msClose();
  if (q.walk && PLV?.at) popup(`<b>แผนซ้อนแผน</b><br>${esc(PLV.go)}`, [['พาไปเลย', 'primary', () => wtWalk('plot')], ['เดี๋ยวไปเอง', '', () => { }]], 20000);
}
const plBt = (x = 'ดูตอนนี้') => PLV.st ? B('พาไปเลย', { fn: 'plWalk' }, 'primary') : B(x, { fn: 'plGo' }, 'primary');
function plCard() {
  if (!PLV || newDay() || obOn() || plOver()) return null; const n = PLV.d + 1, o = { k: 'plot', bg: 'assets/shift/bartender_bg.webp', tag: `แผนซ้อนแผน · ตอนที่ ${n}/${PLV.all}` }, all = B('สมุดแผน', { fn: 'open', kind: 'plot' }, 'flat');
  if (plLock()) return { ...o, done: 1, t: 'ตอนต่อไปเปิดพรุ่งนี้', p: esc(PLV.z), b: all };
  if (!PLV.d && !PLV.st) return { ...o, t: 'ซองที่ไม่มีชื่อ', p: 'มีซองอยู่ในกระเป๋าคุณ ไม่รู้ว่าใครใส่มาตอนไหน วันละตอน ตอนละ 3 นาที', b: plBt('เปิดซอง') + all };
  return { ...o, t: esc(PLV.ts[PLV.d] || `ตอนที่ ${n}`), p: esc(PLV.st ? PLV.go : PLV.z), b: plBt() + all };
}
const plRow = () => plOver() ? fkRow('<img class="tdG" src="assets/hud/mail.webp?v=d3" alt="">', 'แผนซ้อนแผน', `ฉากจบ ${PLV.e.length}/${PLV.ends} · ย้อนดูหรือเลือกทางใหม่ได้`, { fn: 'open', kind: 'plot' }) : '';
function plotPanel() {
  const v = PLV; if (!v) return `<h2>แผนซ้อนแผน</h2><div class="fk">${fkName('แผนซ้อนแผน')}<p class="gstN">กำลังโหลด...</p></div>`;
  const row = i => { const seen = i < v.d, now = i === v.d; return `<div class="plR${seen ? ' ok' : now ? ' now' : ''}"><i>${i + 1}</i><span><b>${v.ts[i] ? esc(v.ts[i]) : now ? 'ตอนต่อไป' : 'ยังไม่เปิด'}</b>${now ? `<small>${plLock() ? 'เปิดพรุ่งนี้' : esc(v.st ? v.go : 'พร้อมดูแล้ว')}</small>` : ''}</span>${seen || now && !plLock() ? `<div class="fkBt">${seen ? B('ย้อนดู', { fn: 'plRe', d: i }, 'flat') : plBt()}</div>` : ''}</div>`; };
  return `<h2>แผนซ้อนแผน</h2><div class="fk">${fkName('แผนซ้อนแผน')}<p class="gstN">เรื่องสั้น ${v.all} ตอน วันละตอน คุณเลือกเองว่าจะเชื่อใคร คำตอบของเมื่อวานเปลี่ยนเรื่องของวันนี้${v.pay ? ` จบตอนนี้ได้ ${fkCoin(v.pay.money)} ${fkGem(v.pay.gems)}` : ''}</p>
    <div class="plL">${Array.from({ length: v.all }, (_, i) => row(i)).join('')}</div>
    <div class="fkHd"><b>ฉากจบ ${v.e.length}/${v.ends}</b></div><div class="plX">${Array.from({ length: v.ends }, (_, i) => `<span class="${v.e[i] ? 'on' : ''}">${v.e[i] ? esc(v.en[v.e[i]]) : 'ยังไม่เจอ'}</span>`).join('')}</div>
    ${plOver() ? `<div class="fkBt plY">${B('เริ่มใหม่ เลือกทางอื่น', { fn: 'plAgain' }, 'primary')}</div><p class="gstN">เล่นรอบใหม่ดูต่อกันได้เลย ไม่ต้องรอข้ามวัน ฉากจบที่เจอแล้วยังอยู่ เงินได้เฉพาะรอบแรก</p>` : ''}</div>`;
}
Object.assign(FN, {
  plGo() { closePanel(); send({ t: 'plot', op: 'go' }); }, plWalk() { wtWalk('plot'); },
  plRe(m) { send({ t: 'plot', op: 'replay', d: m.d }); }, plAgain() { send({ t: 'plot', op: 'again' }); },
});
