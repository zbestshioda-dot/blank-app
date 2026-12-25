'use strict';
/* 🎁 the year-end gift's select window (25 Dec, user ask: like the player select of an old arcade shooter): three steel bays, the shutters roll up, tap one = the lamp comes on, P1 stands over it and the
   character marches; the big button asks once more (only one can be had), then the other shutters fall and yours puts both arms up.
   (part of game.js: the server puts this file back at its `//#part pickgift.js` line, inside game.js's wrapper) Rules = server/yeargift.js, pictures = tools/cut_pickgift.py, look = the "🎁 Player select" block at the end of style.css */
const PG_V = 1, PG_ROW = ['mnew', 'ajdang', 'jhong'], PG_TX = { mnew: 'หนวดเข้ม สร้อยทองแน่น', ajdang: 'แว่นดำ กีตาร์คู่ใจ', jhong: 'ผมยาว แมสก์ฟ้า' };
let PG = null;   // { id: letter, el, at: picked bay, ask, wait, done, key }
const pgShut = () => { if (!PG) return; removeEventListener('keydown', PG.key, true); clearInterval(PG.iv); PG.el.remove(); PG = null; };
function pgBar() {
  const p = PG, id = p.L[p.at], n = id ? esc(G.outfitDefs[id].name) : '', b = p.el.querySelector('.pgBar');
  b.innerHTML = p.done ? `<span><b>ได้ ${n} แล้ว!</b><small>อยู่ในตู้เสื้อผ้าของคุณตลอดไป</small></span><button class="go" data-a="wear">ใส่เลย</button><button data-a="x">ไว้ทีหลัง</button>`
    : p.ask ? `<span><b>เอา ${n} แน่นะ?</b><small>เลือกแล้วเปลี่ยนไม่ได้</small></span><button class="go" data-a="yes"${p.wait ? ' disabled' : ''}>ยืนยัน</button><button data-a="no">ขอคิดก่อน</button>`
    : id ? `<span><b>${n}</b><small>${PG_TX[id] || ''}</small></span><button class="go" data-a="ask">เลือกตัวนี้</button>` : '<span><b>แตะตัวที่ชอบ</b><small>เลือกได้แค่ 1 ตัว</small></span>';
  p.el.querySelectorAll('.pgBay').forEach((e, i) => { e.classList.toggle('on', i === p.at); e.classList.toggle('off', !!p.done && i !== p.at); e.setAttribute('aria-pressed', i === p.at); });
  p.el.classList.toggle('done', !!p.done);
}
function pgPick(i) { const p = PG; if (!p || p.done || p.wait || i < 0 || i >= p.L.length) return; if (p.at === i && !p.ask) return pgDo('ask'); p.at = i; p.ask = 0; FX.play('snap'); if (p.L[i] === 'ajdang') FX.play('strum', ['gtr', 2]); pgBar(); }
function pgDo(a) {
  const p = PG; if (!p) return;
  if (a === 'x') { FX.play('close'); return pgShut(); }
  if (a === 'wear') { send({ t: 'look', outfit: p.L[p.at] }); pgShut(); return closePanel(); }
  if (a === 'yes') { if (p.wait) return; p.wait = 1; setTimeout(() => { if (PG === p && !p.done) { p.wait = 0; pgBar(); } }, 4000); send({ t: 'mailclaim', id: p.id, pick: p.L[p.at] }); }
  if (a === 'ask') p.ask = 1; if (a === 'no') p.ask = 0;
  FX.play('click'); pgBar();
}
function pgDone(id) { const p = PG; if (!p || p.done) return; const i = p.L.indexOf(id); if (i < 0) return; p.at = i; p.done = 1; if (panel?.pop) panel.pop = null; pgBar(); FX.play('bang'); setTimeout(() => FX.play('levelup'), 260); }
const pgLeft = end => { const s = Math.max(0, end - Date.now() - clockOff) / 1000, d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `เหลือ ${d} วัน ${h} ชม.` : h ? `เหลือ ${h} ชม. ${m} นาที` : `เหลือ ${m} นาที`; };
FN.pgOpen = m => {
  const x = mailList.find(x => x.id === m.id); if (!x || !mlPk(x) || mlLate(x) || PG) return;
  const L = x.gift.pick.filter(id => G.outfitDefs[id]), el = document.createElement('div'); el.id = 'pgSel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'เลือกตัวละคร');
  el.innerHTML = `<div class="pgBox"><div class="pgTop"><h2 data-raw>PLAYER SELECT</h2><small>${pgLeft(x.gift.end)}</small><button class="pgX" data-a="x" aria-label="ปิด"></button></div>
    <div class="pgBays">${L.map((id, i) => `<button class="pgBay b${i}" data-i="${i}" style="--i:${i}"><i class="pgLamp"></i><i class="pgP1" data-raw>P1</i><i class="pgMan" style="--r:${PG_ROW.indexOf(id)};background-image:url(assets/gift/pick.webp?v=${PG_V})"></i><i class="pgDoor"></i><b>${esc(G.outfitDefs[id].name)}</b></button>`).join('')}</div><div class="pgBar"></div></div>`;
  PG = { id: x.id, el, L, at: -1, iv: setInterval(() => { el.querySelector('.pgTop small').textContent = pgLeft(x.gift.end); }, 30e3) };
  PG.key = e => { const k = e.key; e.stopPropagation(); if (/^Arrow(Left|Right)$/.test(k)) { e.preventDefault(); pgPick(PG.at < 0 ? 0 : (PG.at + (k === 'ArrowLeft' ? L.length - 1 : 1)) % L.length); } else if (k === 'Escape') pgDo(PG.ask && !PG.done && !PG.wait ? 'no' : 'x'); else if (k === 'Enter' && !e.target.closest?.('#pgSel button') && PG.at >= 0) { e.preventDefault(); pgDo(PG.done ? 'wear' : PG.ask ? 'yes' : 'ask'); } };
  addEventListener('keydown', PG.key, true); document.body.append(el); pgBar();
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; b.dataset.i ? pgPick(+b.dataset.i) : pgDo(b.dataset.a); });
  FX.play('sweep'); const im = new Image(), up = () => setTimeout(() => el.classList.add('up'), 250); im.onload = im.onerror = up; im.src = `assets/gift/pick.webp?v=${PG_V}`;
};
