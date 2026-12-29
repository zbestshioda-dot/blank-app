'use strict';
/* 👗 the outfits that go on sale by themselves every Friday 18:00 (29 Dec, user ask): the tab "ชุดใหม่" of the fashion shop with the date of the next round, a row on "วันนี้", a small card at the moment itself, and a line in the update list.
   Which outfit comes when = server/outfitdrop.js: every outfit carries its time (`on`), G.drop = the rounds [{ at, nm, n }]. Nothing opens by itself here.
   (part of game.js: the server puts this file back at its `//#part dropview.js` line) Look = the end of public/css/shopview.css, test tools/dropview.test.js */
let dropWas = -1;
const dropT = () => Date.now() + clockOff, dropDay = t => Math.floor((t + 7 * 36e5) / 864e5), dropLast = () => (G?.drop || []).filter(r => r.at <= dropT()).length - 1;
const dropIds = r => r ? Object.keys(G.outfitDefs).filter(id => G.outfitDefs[id].on === r.at).sort((a, b) => G.outfitDefs[b].price - G.outfitDefs[a].price) : [];   // the dearest first
const dropWhen = t => { const d = new Date(t + 7 * 36e5); return `ศุกร์ ${d.getUTCDate()} ${CAL_M[d.getUTCMonth()]}`; };
const dropNew = () => { const r = G?.drop?.[dropLast()]; return r && dropT() - r.at < 7 * 864e5 ? r : null; };   // the round of this week
// what is out by the town's clock (both ways: a phone with a wrong clock is put right as soon as the server's time is here)
function dropSync() { const t = dropT(); for (const o of Object.values(G.outfitDefs)) if (o.on) o.nosale = o.on <= t ? 0 : 1; }
// the update list: one entry a round, at its own date
function dropNews() {
  G.drop.forEach((r, i) => {
    const day = new Date(r.at + 7 * 36e5).toISOString().slice(0, 10), v = 'drop-' + day, at = NEWS.findIndex(n => n.v === v); if (i > dropLast()) { if (at >= 0) NEWS.splice(at, 1); return; }
    const txt = `👗 ${dropDay(r.at) === dropDay(dropT()) ? 'วันนี้' : ''}ร้านแฟชั่นขายชุดใหม่ ${r.n} ชุด ธีม${r.nm} ตัวเด่น ${dropIds(r).slice(0, 2).map(id => G.outfitDefs[id].name).join(' กับ ')}`;
    if (at >= 0) { NEWS[at].items = [txt]; return; }
    const k = NEWS.findIndex(n => n.v.replace('drop-', '').slice(0, 10) <= day); NEWS.splice(k < 0 ? NEWS.length : k, 0, { v, d: dropWhen(r.at).replace('ศุกร์ ', ''), go: ['s:fashion'], items: [txt] });
  });
}
const dropCv = id => `<canvas class="drC" data-of="${id}" width="72" height="96"></canvas>`;
function dropCard(r) {   // the moment itself, for who is in town: a small card that goes away
  const L = dropIds(r), t = Date.now(); if (nbQuiet() || !L.length) return; const d = document.createElement('div'); d.className = 'gcNews drN';
  d.innerHTML = `<span class="gcPic">${dropCv(L[0])}</span><span class="tx"><b>วันนี้ขายชุดใหม่ ${r.n} ชุด</b><small>ร้านแฟชั่น ธีม${esc(r.nm)}</small></span><button type="button">ไปดู</button>`;
  d.querySelector('button').onclick = () => { stgEnd(); FX.play('click'); FN.dropGo(); };
  stage(d, 9000, { low: true, shapes: ['', 'slim', 'thin'], show: el => { if (Date.now() - t > 3e5) return stgEnd(); bindPanel(el); FX.play('chime'); } });
}
function dropInit() { if (!G?.drop) return; dropWas = dropLast(); dropSync(); dropNews(); }
setInterval(() => { const was = dropWas, i = dropLast(), r = G?.drop?.[i]; if (!G?.drop || !me || i === was) return; dropInit(); if (i > was && dropT() - r.at < 6e4) dropCard(r); if (panel?.kind === 'fashion' || panel?.kind === 'quests') refreshPanel(); }, 4000);
// the shop: what is new and when the next ones come
function dropBox() {
  const r = dropNew(), n = G.drop?.[dropLast() + 1]; if (!r && !n) return '';
  const nx = n ? `<span class="drD">${dropWhen(n.at)} 18:00 น.</span> · <span>ธีม${esc(n.nm)} ${n.n} ชุด</span>` : '';
  return `<div class="svRow drB">${dropIds(r || n).slice(0, 3).map(dropCv).join('')}<span><b>${r ? `ชุดใหม่ ธีม${esc(r.nm)}` : 'ชุดใหม่กำลังมา'}</b>${nx ? `${r ? '<span>รอบหน้า</span> ' : ''}${nx}` : ''}</span></div>`;
}
// "วันนี้": on the day itself (before and after 18:00) and the day after
function dropRow() {
  const r = G?.drop?.find(x => { const d = dropDay(dropT()) - dropDay(x.at); return d === 0 || d === 1; }); if (!r) return ''; const out = r.at <= dropT();
  return fkRow(dropCv(dropIds(r)[0]), out ? `ชุดใหม่ ${r.n} ชุดเข้าร้านแล้ว` : `วันนี้ 18:00 น. ขายชุดใหม่ ${r.n} ชุด`, `ร้านแฟชั่น ธีม${esc(r.nm)}`, { fn: 'dropGo' });
}
FN.dropGo = () => { if (panel) closePanel(); setGuide('fashion', false, true); };
