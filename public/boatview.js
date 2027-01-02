'use strict';
/* ⛵ the hooded man's boat at the lighthouse pier (rules and words: server/boat.js, runs in server/town_boat.js): the window where it is mended, the boat as far as YOU mended it, and the crossing.
   (part of game.js: `//#part boatview.js`; looks = css/boatview.css, tiles and the big button from css/seaboat.css) */
let HBV = null, HBP = {};   // what the server says: { i, st, w, need, n, all, marks, say } · what is picked: { kind: how many }
const hbSt = () => HBV ? HBV.st : G.sea?.hb ? G.sea.hb.st : -1;   // -1 = not open for this player: the boat is whole and he says nothing, as ever
const hbHides = () => hbSt() < 0, hbPic = n => n > 2 ? 'd_ferry0' : 'd_boat' + n, hbSrc = n => seaSrc(hbPic(n)) || `assets/bld/${hbPic(n)}.webp?v=2`, HB_I = new Map();   // (snow on it in winter)
const HB_STEP = ['ตัวเรือ', 'หลังคา', 'ตะเกียง', 'ออกเรือ'];
const HB_K = { wood: 'เก็บผัก หรือทำภารกิจอาชีพ', cloth: 'ทำภารกิจอาชีพ', shell: 'ตกปลา', crystal: 'ตกปลา เก็บผัก หรือลงถ้ำสมบัติ', in_cu: 'ขุดแร่ในป่าพิษ แล้วถลุงที่โรงช่าง' };
// in town the boat is drawn as far as it is mended; false = draw it the ordinary way
function hbDraw(e, X, Y, bob) {
  const s = hbSt(); if (s < 0 || s > 2 || e.x > 300) return false; const u = hbSrc(s); let im = HB_I.get(u); if (!im) { HB_I.clear(); HB_I.set(u, im = Object.assign(new Image(), { src: u })); } if (!im.naturalWidth) return true;
  const w = im.naturalWidth / 120 * TS, h = im.naturalHeight / 120 * TS; ctx.drawImage(im, e.x * TS + X - w / 2, (e.y + bob) * TS + Y - h, w, h); return true;   // 624 px wide = 5.2 tiles, like d_ferry0
}
function hbSign(s, px, py) { const ok = hbSt() > 3; s.label = ok ? 'ออกเรือ' : 'ซ่อมเรือ'; s.icon = ok ? '🏮' : '🔨'; if (near?.id !== s.id) signWhat(s.label, !ok && HBV?.all ? `${HBV.n}/${HBV.all}` : '', px, py + TS * .9, 'rgba(24,92,104,.95)'); }   // (below the pier, over his boat)
const hbSum = () => Object.values(HBP).reduce((a, b) => a + b, 0), hbMax = k => Math.min(me.inv?.[k] || 0, HBV.need[k] - (HBV.i[k] || 0));
function hbPress() { send({ t: 'hboat', op: hbSt() > 3 ? 'sail' : 'view', ...(lsGet('lt_hoodMet') ? { met: 1 } : {}) }); }
function hboatPanel() {
  const V = HBV; if (!V?.need) return '<h2>เรือของชายฮู้ด</h2><div class="fk sb"><p class="wkN">กำลังโหลด...</p></div>';
  const sum = hbSum(), full = V.st > 3, tile = k => {
    const got = V.i[k] || 0, need = V.need[k], ok = got >= need, n = HBP[k] || 0, mx = hbMax(k), have = me.inv?.[k] || 0;
    return `<div class="sbI hbI${ok ? ' ok' : n ? ' on' : !mx ? ' no' : ''}"><button data-m="${svJ({ fn: 'hbTap', k })}" ${ok || !mx ? 'disabled' : ''}>${itemIco(k, 46, 46)}<b>${esc(G.items[k].name)}</b>${wkBar(got + n, need)}<small>${ok ? 'ครบแล้ว' : have ? `${ckKept(k) ? 'เก็บไว้ · ' : ''}ในกระเป๋ามี ${have}` : HB_K[k]}</small></button>${n ? `<p>${B('<s>−</s>', { fn: 'hbN', k, d: -1 })}<em>${n}</em>${B('<s>+</s>', { fn: 'hbN', k, d: 1 }, '', n >= mx)}</p>` : ''}</div>`;
  };
  const can = Object.keys(V.need).some(k => hbMax(k) > 0);
  return `<h2>เรือของชายฮู้ด</h2><div class="fk sb hb"><div class="sbH hbH"><img class="hbB" src="${hbSrc(V.st)}" alt=""><p>${esc(V.say)}</p></div>
    <div class="sbL hbL"><b>${full ? 'ซ่อมเสร็จแล้ว' : `ต่อไป ${HB_STEP[V.st]}`}</b><span class="fkBar"><s style="width:${V.n / V.all * 100}%"></s><b>${V.n}/${V.all}</b></span><ol>${HB_STEP.map((n, i) => `<li class="${i < V.st ? 'ok' : i === V.st ? 'on' : ''}"><i>${i < V.st ? '✓' : i + 1}</i>${n}</li>`).join('')}</ol></div>
    ${full ? `<div class="fkBt sbGo">${B('ออกเรือไปหมู่บ้านกลางน้ำ', { t: 'hboat', op: 'sail' }, 'primary')}</div>` : `<div class="fkHd"><b>ของที่ต้องใช้</b>${can ? B('เลือกให้', { fn: 'hbAll' }, 'sbAll') : ''}</div><div class="sbG hbG">${Object.keys(V.need).map(tile).join('')}</div><p class="wkN">ใส่แล้วไม่หาย ค่อยๆ ใส่ทีละนิดก็ได้ หรือซื้อต่อจากผู้เล่นที่ตลาด</p>${sum ? `<div class="fkBt sbGo">${B(`ใส่ลงเรือ ${sum} ชิ้น`, { fn: 'hbPut' }, 'primary')}</div>` : ''}`}</div>`;
}
Object.assign(FN, {
  hbTap(m) { if (HBP[m.k]) delete HBP[m.k]; else if (hbMax(m.k) > 0) HBP[m.k] = hbMax(m.k); FX.play('click'); refreshPanel(true); },
  hbN(m) { const n = Math.min(hbMax(m.k), (HBP[m.k] || 0) + m.d); if (n > 0) HBP[m.k] = n; else delete HBP[m.k]; refreshPanel(true); },
  hbAll() { HBP = {}; for (const k in HBV.need) if (!ckKept(k) && hbMax(k) > 0) HBP[k] = hbMax(k); if (!hbSum()) toast('เหลือแต่ของที่คุณเก็บไว้ แตะเลือกเองได้', '⛵', false); refreshPanel(true); },
  hbPut() { const L = Object.entries(HBP); if (L.length) send({ t: 'hboat', op: 'put', L }); },
});
function hbNew(m) {
  const { L, up, put, sail, quiet } = m; HBV = m; HBP = {}; const show = () => openPanel({ kind: 'hboat' }); if (quiet) return panel?.kind === 'hboat' && refreshPanel(true);
  if (put) { FX.play(up ? 'levelup' : 'quest'); toast(up > 3 ? 'ซ่อมเรือเสร็จแล้ว ออกเรือได้เลย' : up ? `ซ่อม${HB_STEP[up - 1]}เสร็จแล้ว` : `ใส่ลงเรือแล้ว ${put} ชิ้น`, '⛵'); }
  if (L) return msShow({ title: sail ? 'ออกเรือ' : 'เรือของชายฮู้ด', side: 1, lines: L.map(([w, x]) => w === 'me' ? { me: 1, x } : w ? { s: 'hood', nm: 'ชายฮู้ด', x } : { x }), then: () => sail ? send({ t: 'hboat', op: 'sail', go: 1 }) : show() });
  if (panel?.kind === 'hboat') refreshPanel(true); else show();
}
