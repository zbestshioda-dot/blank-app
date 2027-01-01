'use strict';
/* 🏗️ building the town together: the building goes up in front of you as the money comes in (the finished part in full colour, the rest a pale plan), what to give, who gave most,
   and what stands already with what you can do there. Rules: projGive / projUse in server/index.js. (part of game.js: the server puts this file back at its `//#part projview.js` line)
   Look = public/css/projview.css */
const PV = { amt: 10000 }, PV_IDS = ['memorial', 'bridge13', 'wheel', 'clock'], PV_USE = { memorial: 'วางพวงมาลัย', bridge13: 'เดินเล่น', wheel: 'ขึ้นชิงช้า 500 LC', clock: 'ตีระฆัง' }, PV_T = [[1e5, 'ผู้ร่วมสร้างเมือง'], [1e6, 'เสาหลักของเมือง'], [1e7, 'ผู้สร้างตำนานเมือง']];
const pvImg = n => `<img src="${projFile(n)}" alt="">`, pvLC = n => n >= 1e6 ? `${+(n / 1e6).toFixed(2)} ล้าน` : n.toLocaleString('en-US');
const pvPic = id => `<span class="pvP ${id}">${id === 'wheel' ? pvImg('wheel_stand') + pvImg('wheel_ring') : pvImg({ memorial: 'memorial_main', bridge13: 'bridge13_deck', clock: 'clock_tower' }[id])}</span>`;
function projPanel(p) {
  if (!p.asked) { p.asked = 1; send({ t: 'proj' }); send({ t: 'works' }); }
  const P = PROJ, top = `<div class="fk pvv">${fkName('สร้างเมืองด้วยกัน')}${fkTabBar([['goods', '', 'ส่งของ', { fn: 'qtab', set: { rt: 'goods' } }], ['lc', '', 'ลงขันเงิน', { fn: 'qtab', set: { rt: 'lc' } }]], p.rt || 'goods')}`; if ((p.rt || 'goods') === 'goods') return `${top}${worksHtml()}</div>`; if (!P) return `${top}<p class="psN">กำลังโหลด…</p></div>`;
  const c = P.cur, pct = c ? Math.min(100, c.got / c.goal * 100) : 100, cut = c?.id === 'bridge13' ? `inset(0 ${100 - pct}% 0 0)` : `inset(${100 - pct}% 0 0 0)`, sum = P.sum || 0, nx = PV_T.find(t => sum < t[0]);
  if (me.money < PV.amt) PV.amt = 10000;
  const now = c ? `<div class="pvS"><div class="pvG">${pvPic(c.id)}</div><div class="pvG on" style="clip-path:${cut}">${pvPic(c.id)}</div><b class="pvN">${pct.toFixed(pct < 1 ? 2 : 1)}%</b></div>
    <div class="pvH"><h3>${esc(c.name)}</h3><p>${esc(c.desc)}</p><span class="psP"><s style="width:${pct}%"></s></span><small><b>${pvLC(c.got)}</b> จาก ${pvLC(c.goal)} LC</small><em>${esc(PROJ_DOES[c.id] || '')}</em></div>
    <div class="pvA">${[1e4, 1e5, 1e6, 1e7].map(v => B(pvLC(v), { fn: 'pvAmt', v }, v === PV.amt ? 'on' : '', me.money < v)).join('')}</div>
    <div class="fkBt">${B(`ลงขัน ${PV.amt.toLocaleString('en-US')} LC`, { t: 'proj', op: 'give', amt: PV.amt }, 'primary', me.money < PV.amt)}</div>
    <div class="pvM"><small>คุณลงขันมาแล้วทุกงานรวม <b>${pvLC(sum)}</b> LC${nx ? ` อีก ${pvLC(nx[0] - sum)} ได้ฉายา` : ''}</small><div>${PV_T.map(([n, t]) => `<span class="${sum >= n ? 'ok' : ''}"><b>${t}</b><small>${pvLC(n)}</small></span>`).join('')}</div></div>` : '<p class="psN">เมืองสร้างครบทุกแห่งแล้ว ขอบคุณทุกคน</p>';
  const done = P.done.map(d => { const u = P.use?.find(x => x.id === d.id); return `<div class="pvD">${pvPic(d.id)}<div><b>${esc(d.name)}</b><small>ผู้สร้างหลัก <span data-raw>${d.top.map(esc).join(', ')}</span></small>${u ? `<div class="fkBt">${B(u.used ? 'วันนี้ทำแล้ว' : PV_USE[d.id], { t: 'proj', op: 'use', id: d.id }, u.used ? '' : 'primary', !!u.used)}</div>` : ''}</div></div>`; }).join('');
  return `${top}${now}${P.top.length ? `<h4>ผู้ให้มากที่สุดของงานนี้</h4><div class="pvT">${P.top.map(([n, v], i) => `<div class="r${i}"><i>${i + 1}</i><b data-raw>${esc(n)}</b><span>${fkCoin(v)}</span></div>`).join('')}</div><p class="pvY">สามคนแรกจะถูกสลักชื่อบนป้าย</p>` : c ? '<p class="psN">ยังไม่มีใครลงขัน เป็นคนแรกเลย!</p>' : ''}
    ${done ? `<h4>สร้างเสร็จแล้ว ${P.done.length} จาก ${P.total} แห่ง</h4>${done}` : ''}</div>`;
}
Object.assign(FN, { pvAmt(m) { PV.amt = m.v; FX.play('click'); refreshPanel(true); } });
