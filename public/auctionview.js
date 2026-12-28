'use strict';
/* 🔨 the warehouse auction (user 28 Dec: make it pretty): the goods lie on the green cloth in front of เฮียชัย with the clock beside him; under them one bar from "can't lose" to "risky" with your bid on it,
   the rivals with their faces and envelopes, and three ready bids in the colours of the bar. When the lot is closed: who bid what as bars against the line of the true value.
   Rules: server/wauc.js + town_auction.js. (part of game.js: `//#part auctionview.js`) Look = public/css/auctionview.css */
const AW_WHO = { 'เสี่ยเฮง': ['m', 'chinese'], 'เจ๊หมวย': ['f', 'chinese_purple'], 'ลุงชาญ': ['m', 'lanna'], 'คุณหญิงมาลี': ['f', 'chakri'], 'เฮียหมง': ['m', 'gala'], 'พี่บอย': ['m', 'hoodie'] };
const awFace = n => ctcFace(JSON.stringify(n === 1 ? pplMe() : AW_WHO[n] ? { g: AW_WHO[n][0], lk: { hair: 'black' }, of: AW_WHO[n][1] } : pplIn(n) || {}), n === 1 ? me.name : n);
const awStage = (st, body, say) => `<div class="awS ${st}" style="--bg:url(${sftUrl('merchant_bg')})"><img src="${tcSrc('chai', 'h')}" alt="" draggable="false">${say ? `<p><b>เฮียชัย</b>${say}</p>` : ''}${body}</div>`;
const awGoods = c => { const L = Object.entries(c.items); return `<div class="awG n${Math.min(6, L.length)}">${L.map(([id, q]) => `<button data-m="${svJ({ fn: 'fkPop', k: 'awIt', id, q })}" aria-label="${esc(G.items[id].name)}">${itemIco(id, 56, 46)}${q > 1 ? `<b>${q}</b>` : ''}</button>`).join('')}</div>`; };
FKPOP.awIt = q => { const it = G.items[q.id]; return it ? `<div class="awI">${itemIco(q.id, 92, 78)}<b>${esc(it.name)} ×${q.q}</b><small>${rarTag(q.id)}</small></div>` : ''; };
function panWarehouse(k, st) {
  const c = me.auc, mine = job('merchant'), cap = me.aucCap || 30000, got = me.aucP || 0, act = (a, m) => ({ t: 'act', st, a, ...m });
  const J = G.jobGames.vend, cd = poSecs(me.jgNext?.vend), zz = deskSleeps('merchant'), vend = mine && J ? `<div class="awV"><span>${J.icon}</span><div><b>${esc(J.name)}</b><small>ขนน้ำขึ้นรถไปใส่ตู้ให้ตรงช่อง ได้ราว ${money(J.per * J.max)} ถ้าคะแนนเต็ม</small></div>${B(zz ? `เปิด ${hhmm(G.hours[G.deskOf.merchant][0])} น.` : cd > 0 ? `พัก ${cd} วิ` : `เล่น ${poE(J.energy)}`, { fn: 'jgGo', k: 'vend' }, 'primary', zz || cd > 0)}</div>` : '';
  const how = `<details class="awH"><summary>ประมูลยังไง</summary><ul><li>ทุกคนยื่นราคาในซองคนละครั้ง แก้ได้จนหมดเวลา</li><li>ใครให้สูงสุดได้ของ และจ่ายตามที่ยื่น</li><li>โรงประมูลรับซื้อคืนตาม<b>ราคาจริง</b>ทันที จ่ายถูกกว่านั้น = กำไร</li></ul></details>`;
  const purse = mine ? `<div class="awM"><span><small>เงินสด</small>${fkCoin(Math.floor(me.money))}</span><span><small>กำไรวันนี้ ${got.toLocaleString('en-US')} / ${cap.toLocaleString('en-US')}</small><i class="fkBar"><s style="width:${Math.min(100, got / cap * 100)}%"></s></i></span></div>` : '';
  const wrap = h => `<div class="fk aw">${fkName('โรงประมูล')}${h}</div>`, nextB = t => `<div class="fkBt awN">${B(`<span>${t} ⚡4</span>`, act('auction'), 'primary')}${me.aucS ? '' : B('ล็อตลับวันนี้<small>ของเยอะ ประเมินแม่น วันละครั้ง</small>', act('auction', { secret: 1 }), 'awX')}</div>`;
  const two = (l, r) => `<div class="awZ"><div>${l}</div><div>${r}</div></div>`;   // wide screens: the table on the left, everything to press on the right
  if (!mine) return wrap(two(awStage('', '', 'ที่นี่ให้ประมูลเฉพาะพ่อค้า สนใจสมัครกับเฮียได้เลย'), how));
  if (!c || c.stage === 'done' && !c.result) return wrap(two(awStage('', '', `ยังไม่มีของบนโต๊ะ เปิดล็อตใหม่ไหม<br><small>${hoursTxt('warehouse')}</small>`), `${nextB('เปิดล็อต')}${purse}${how}${vend}`));
  const title = `<div class="awT"><b>${esc(c.name).replace('🎯 ', '')}</b><span class="awQ q${['มีตำหนิ', 'พอใช้', 'ดี', 'ดีมาก'].indexOf(c.cond)}">สภาพ${c.cond}</span><small>${Object.entries(c.items).map(([id, q]) => `${esc(G.items[id].name)} ×${q}`).join(' · ')}</small></div>`;
  if (c.stage === 'bid') {
    const top = Math.round((c.lo + c.hi) / 20) * 10, mid = Math.round((c.safe + top) / 20) * 10, lo = Math.min(c.lo, c.safe) * .97, hi = c.hi * 1.03, at = v => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100));
    const bots = c.bots.map(b => `<span class="${b.sent ? 'in' : ''}">${awFace(b.name)}<b data-raw>${esc(b.name)}</b><small>${esc(b.pl ? 'ผู้เล่นจริง' : b.style)}</small><em>${b.sent ? '✉️' : '…'}</em></span>`).join('') + `<span class="me ${c.my ? 'in' : ''}">${awFace(1)}<b>คุณ</b><small>${c.my ? 'ยื่นแล้ว' : 'ยังไม่ยื่น'}</small><em>${c.my ? '✉️' : '…'}</em></span>`;
    const pick = [['ไม่ขาดทุน', c.safe, 'g'], ['ลุ้น', mid, 'y'], ['เสี่ยง', top, 'r']].map(([l, v, k]) => `<button class="${k}${c.my === v ? ' on' : ''}" data-m="${svJ(act('bid', { amt: v }))}" ${v > me.money ? 'disabled' : ''}><small>${l}</small><b>${v.toLocaleString('en-US')}</b></button>`).join('');
    return wrap(two(`${awStage('', `${awGoods(c)}<div class="awC"><b class="auccd" data-t="${c.until}"></b><small>วินาที</small></div>`)}${title}`, `
      <div class="awP"><div class="awR" style="--a:${at(c.safe).toFixed(1)}%;--b:${at(top).toFixed(1)}%">${c.my ? `<i style="left:${at(c.my).toFixed(1)}%"><b>คุณ</b></i>` : ''}</div><p><span>${money(c.lo)}</span><small>ผู้ประเมินว่าราคาจริงอยู่ในช่วงนี้</small><span>${money(c.hi)}</span></p></div>
      <div class="awK">${pick}</div>
      <div class="awB"><input id="aucAmt" type="number" min="10" step="10" inputmode="numeric" placeholder="ตั้งราคาเอง" aria-label="ราคาที่จะเสนอ" value="${c.my || ''}">${B(c.my ? 'แก้ราคา' : 'ยื่นซอง', { fn: 'aucBid', st }, 'primary')}</div>
      <div class="awW">${bots}</div>${purse}${how}${vend}`));
  }
  const R = c.result, won = R[0]?.[2], max = Math.max(c.real, ...R.map(r => r[1])) * 1.06, net = c.pend ? c.real - c.paid : c.net, w = v => (v / max * 100).toFixed(1);
  const out = c.took ? ['ok', 'รับของเข้ากระเป๋าแล้ว', 'ไปวางขายที่แผงลอยหน้าน้ำพุได้เลย'] : !won ? ['', `${esc(c.win)}ได้ไป`, c.my ? 'คุณไม่ได้เสียเงิน' : 'รอบหน้าลองยื่นดู'] : net === 0 ? ['ok', 'ชนะ! ได้ของเท่าราคาจริง', `จ่าย ${money(c.paid)} ไม่กำไรไม่ขาดทุน`] : net > 0 ? ['ok', `ชนะ! กำไร ${money(net)}`, `จ่าย ${money(c.paid)} ได้ของราคา ${money(c.real)}`] : ['bad', `ชนะ แต่แพงไป ${money(-net)}`, c.pend ? 'รับของไปตั้งราคาขายเองอาจได้คืน' : `จ่าย ${money(c.paid)} ได้ของราคา ${money(c.real)}`];
  const rows = R.map(([n, b, m], i) => `<div class="${i ? '' : 'win'}${m ? ' me' : ''}">${awFace(m ? 1 : n)}<div><span><b ${m ? '' : 'data-raw'}>${m ? 'คุณ' : esc(n)}</b>${i ? '' : '<u>ได้ของ</u>'}<em>${money(b)}</em></span><i><s class="${b <= c.real ? '' : 'over'}" style="width:${w(b)}%"></s></i></div></div>`).join('');
  return wrap(two(`${awStage('end', `${awGoods(c)}<div class="awD"><small>ราคาจริง</small><b>${money(c.real)}</b></div>`)}<div class="awO ${out[0]}"><b>${out[1]}</b><small>${out[2]}</small></div>`, `
    ${c.pend ? `<div class="awA">${B(`ขายคืนเลย<small>ได้ ${money(c.real)} ทันที</small>`, act('claim', { how: 'cash' }), 'primary')}${B('เก็บของไว้<small>ตั้งราคาขายเองที่แผง</small>', act('claim', { how: 'items' }))}</div>` : ''}
    <div class="awL" style="--v:${w(c.real)}">${rows}<p><i></i>เส้นนี้คือราคาจริง เลยเส้น = ขาดทุน</p></div>${nextB('ล็อตถัดไป')}${purse}${title}${how}${vend}`));
}
