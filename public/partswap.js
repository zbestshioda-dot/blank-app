'use strict';
/* 🔁 the workshop's third tab: parts of other jobs → parts of your own job, same colour, four for one + a fee. Tap a part to lay it on the table.
   Rules: swap() in server/gear.js. (part of game.js: the server puts this file back at its `//#part partswap.js` line) Look = public/css/craftview.css */
const PSW = { c: '', give: {} }, PSW_C = [['g', 'เทา'], ['y', 'เหลือง'], ['p', 'ม่วง'], ['r', 'แดง']];
const pswTo = () => Object.values(G.gear.types).some(T => T.career === me.career) ? me.career : 'fish';
const pswHave = c => Object.keys(me.inv || {}).filter(k => k.startsWith('pt_') && k.endsWith('_' + c) && me.inv[k] > 0 && G.items[k]?.fam !== pswTo());
const pswNm = f => G.gear.types[f]?.name || (f === 'mine' ? 'อุปกรณ์เหมือง' : 'อุปกรณ์ตกปลา');
// what lies on the table, never more than the bag still holds
function pswGive(c) { const o = {}; for (const k of pswHave(c)) { const n = Math.min(PSW.give[k] || 0, me.inv[k]); if (n > 0) o[k] = n; } return PSW.give = o; }
const pswSum = o => Object.values(o).reduce((s, n) => s + n, 0);
function swapHtml(st) {
  const S = G.gear.swap, cnt = c => pswHave(c).reduce((s, k) => s + me.inv[k], 0), c = PSW.c ||= (PSW_C.find(([k]) => cnt(k) >= S.n) || PSW_C[0])[0];
  const give = pswGive(c), sum = pswSum(give), got = Math.floor(sum / S.n), id = `pt_${pswTo()}_${c}`, cost = S.fee[c] * Math.max(1, got), L = pswHave(c).sort((a, b) => me.inv[b] - me.inv[a]);
  const on = Object.entries(give).flatMap(([k, n]) => Array(n).fill(k)), from = Math.max(0, Math.ceil(sum / S.n) - 1) * S.n, ok = sum > 0 && sum % S.n === 0;
  return `<div class="cvB cvzT"><b>${S.n} ชิ้นสีเดียวกัน แลกของอาชีพคุณได้ 1 ชิ้น</b><div class="cvzR"><span class="cvzI">${Array.from({ length: S.n }, (_, i) => { const k = on[from + i]; return k ? `<button data-m="${svJ({ fn: 'pswOut', id: k })}" aria-label="หยิบออก">${itemIco(k, 40, 40)}</button>` : '<i></i>'; }).join('')}</span><em>=</em><span class="cvzO${ok ? ' ok' : ''}">${itemIco(id, 52, 52)}<b>x${Math.max(1, got)}</b></span></div>
      <p>${esc(G.items[id].name)} · มีแล้ว ${me.inv?.[id] || 0}</p></div>
    <div class="fkChips cvC">${PSW_C.map(([k, t]) => B(`${t} ${cnt(k)}`, { fn: 'pswC', c: k }, k === c ? 'on' : '')).join('')}</div>
    <div class="fkBt cvzB">${sum ? B('เอาออกหมด', { fn: 'pswC', c }) : ''}${B(`หยิบให้ ${S.n} ชิ้น`, { fn: 'pswAuto' }, '', !pswSpare(c).length || sum >= S.max)}${B(ok ? `แลก ${got} ชิ้น ${cost.toLocaleString('en-US')} LC` : `ใส่อีก ${S.n - sum % S.n} ชิ้น`, { fn: 'pswGo', st }, 'primary', !ok || me.money < cost)}</div>
    <p class="cvY">${ok && me.money < cost ? `เงินไม่พอ ค่าแลก ${cost.toLocaleString('en-US')} LC` : `ค่าแลกชิ้นละ ${S.fee[c].toLocaleString('en-US')} LC`}</p>
    ${mkN(id) ? `<div class="fkBt cvzB">${B(`ซื้อจากผู้เล่น ชิ้นละ ${money(mkOf(id).best)}`, { fn: 'fkPop', k: 'mkBuy', id, n: 1 }, 'good')}</div>` : ''}
    ${L.length ? `<div class="cvzG">${L.map(k => `<button class="${give[k] ? 'on' : ''}" data-m="${svJ({ fn: 'pswIn', id: k })}"${give[k] >= me.inv[k] || sum >= S.max ? ' disabled' : ''}>${itemIco(k, 44, 44)}<b>${esc(pswNm(G.items[k].fam))}</b><small>${give[k] ? `ใส่ ${give[k]}/${me.inv[k]}` : `มี ${me.inv[k]}`}</small></button>`).join('')}</div>` : '<p class="psN">ไม่มีชิ้นส่วนสีนี้ของอาชีพอื่น ทำงานหรือตกปลาแล้วจะได้มา</p>'}`;
}
// pieces "หยิบให้" may take, one by one: other jobs' parts first (everybody can use mining and fishing parts), the biggest pile first; not what is locked or what your own next upgrade needs
function pswSpare(c) {
  const keep = mkKeep(), left = pswHave(c).filter(k => !LOCKS.has(k)).map(k => [k, me.inv[k] - (keep[k] || 0) - (PSW.give[k] || 0)]).filter(x => x[1] > 0), any = k => /^pt_(mine|fish)_/.test(k), out = [], want = G.gear.swap.n - pswSum(PSW.give) % G.gear.swap.n;
  while (out.length < want) { left.sort((a, b) => any(a[0]) - any(b[0]) || b[1] - a[1]); if (!left[0] || left[0][1] < 1) return []; out.push(left[0][0]); left[0][1]--; }
  return out;
}
const pswAdd = (k, n) => { PSW.give[k] = (PSW.give[k] || 0) + n; if (PSW.give[k] <= 0) delete PSW.give[k]; };
const pswDraw = () => { FX.play('click'); refreshPanel(true); };
Object.assign(FN, {
  pswC(m) { PSW.c = m.c; PSW.give = {}; pswDraw(); }, pswIn(m) { pswAdd(m.id, 1); pswDraw(); }, pswOut(m) { pswAdd(m.id, -1); pswDraw(); },
  pswAuto() { for (const k of pswSpare(PSW.c)) pswAdd(k, 1); pswDraw(); },
  pswGo(m) { if (send({ t: 'act', st: m.st, a: 'swap', give: PSW.give }) !== false) PSW.give = {}; pswDraw(); },
});
