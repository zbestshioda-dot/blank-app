'use strict';
// 🏡 บ้านของฉัน: one page for every way a home grows (level, floors, yard) + the "your home grew" card with before / after
// (part of game.js: the server puts this file back at its `//#part myhome.js` line, inside game.js's wrapper)
const mhSize = lv => { const R = hRect(lv); return `${R.x1 - R.x0}×${R.y1 - R.y0}`; };
const mhPic = (lv, cls = '') => `<canvas class="${cls}" data-spr="${G.homeLv[lv - 1]?.spr || ''}" width="150" height="120"></canvas>`;
const mhYard = (mark, pick) => { const open = [...G.yard.start, ...(me.yz || [])];   // the yard seen from above (7 x 4), the house in the middle, the row behind it on top
  return `<div class="mhYard">${Array.from({ length: G.yard.n }, (_, i) => yzNo(i % G.yard.cols, Math.floor(i / G.yard.cols))).map(z => `<button data-m="${esc(JSON.stringify({ fn: 'mhZone', z }))}" class="${open.includes(z) ? 'open' : 'lock'}${z === mark ? ' new' : ''}${z === pick ? ' on' : ''}${yzCan(open, z) ? '' : ' far'}"${open.includes(z) || mark !== undefined || !yzCan(open, z) ? ' disabled' : ''}>${z === 1 ? '🏠' : open.includes(z) ? '🌿' : '🔒'}</button>`).join('')}</div>`; };
const mhBuy = (label, price, msg) => { const low = me.money < price; return `${B(`${label} ${money(price)}`, msg, 'good big', low)}${low ? `<small class="mhLow">ขาดอีก ${money(price - Math.floor(me.money))}</small>` : ''}`; };
// the three ways to grow, cheapest thing to understand first: a better house, one more floor, more yard
function mhGrow(p) {
  const LV = G.homeLv || [], lv = Math.max(1, Math.min(LV.length, me.hown?.lv || 1)), nx = LV[lv], fl = 1 + (me.hlv || 0), n = (me.yz || []).length, zp = G.yard.price[n], open = [...G.yard.start, ...(me.yz || [])], left = Array.from({ length: G.yard.n }, (_, z) => z).filter(z => !open.includes(z) && yzCan(open, z)), pick = left.includes(p.z) ? p.z : left[0];
  return `<div class="mhCard"><b>🏠 ตัวบ้าน · ขั้น ${lv}/${LV.length}</b>${nx ? `<div class="mhBA"><figure>${mhPic(lv)}<figcaption>ตอนนี้<br>${esc(LV[lv - 1].name)}</figcaption></figure><i>➜</i><figure>${mhPic(lv + 1)}<figcaption>ขั้นต่อไป<br>${esc(nx.name)}</figcaption></figure></div>
      <small>${mhSize(lv) === mhSize(lv + 1) ? 'บ้านสวยขึ้น' : `ห้องทุกชั้นกว้างขึ้น ${mhSize(lv)} → <strong>${mhSize(lv + 1)}</strong> ช่อง`}</small>${mhBuy('⬆️ อัปเกรดบ้าน', nx.price, { t: 'homeup', op: 'lv' })}` : `<div class="mhBA"><figure>${mhPic(lv)}<figcaption>${esc(LV[lv - 1]?.name || '')}</figcaption></figure></div><small>👑 อัปเกรดสูงสุดแล้ว</small>`}</div>
    <div class="mhCard"><b>🏗️ จำนวนชั้น · ${fl}/${G.shop.floors}</b>${fl < G.shop.floors ? `<small>ได้ห้องว่างใหม่ขนาดเท่าชั้นล่าง ขึ้นไปทางบันไดในบ้าน</small>${mhBuy(`🏗️ สร้างชั้น ${fl + 1}`, G.shop.floorPrice[fl + 1], { t: 'homeup', op: 'floor' })}` : '<small>✅ ครบทุกชั้นแล้ว</small>'}</div>
    <div class="mhCard"><b>🌳 สวนรอบบ้าน · ${3 + n}/${G.yard.n} ส่วน</b>${left.length ? `<small>แตะช่อง 🔒 ที่อยากเปิด (ช่องละ ${G.yard.zw}×${G.yard.zh} ไว้ปลูกผักและจัดสวน) · แปลงซ้ายสุด ขวาสุด และหลังบ้าน ขุดดินปลูกผักได้เพิ่มแปลงละ 5 ช่อง</small>${mhYard(undefined, pick)}${mhBuy('🔓 เปิดช่องนี้', zp, { t: 'homeup', op: 'zone', z: pick })}` : `${mhYard()}<small>✅ เปิดครบทุกส่วนแล้ว</small>`}</div>`;
}
function myHomeHtml(p) {
  if (!me.hown) return `<h2>🏡 บ้านของฉัน</h2><div class="sub">ยังไม่มีบ้าน รับบ้านกระท่อมฟรีได้ที่คุณจิ๋ม สำนักงานอสังหาฯ</div>${B('📍 พาไปหาคุณจิ๋ม', { fn: 'guide', key: 'estate' }, 'primary big')}`;
  return inMyHome() ? `<h2>จัดบ้าน</h2><div class="fk hd">${hdTabs('grow')}<div class="hdW">${mhGrow(p)}</div></div>` : `<h2>🏡 บ้านของฉัน</h2><div class="fk">${hnRow()}${gstRow()}</div>${mhGrow(p)}`;
}
// 🎉 it grew: before → after with confetti, and what is new
function mhPartyHtml(d) {
  const bits = Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:hsl(${(i * 47) % 360},85%,60%);animation-delay:${(i % 9) * .11}s"></i>`).join('');
  const body = d.op === 'lv' ? `<div class="mhBA big"><figure class="was">${mhPic(d.from)}<figcaption>เดิม</figcaption></figure><i>➜</i><figure class="now">${mhPic(d.to)}<figcaption>ใหม่!</figcaption></figure></div>` : d.op === 'zone' ? mhYard(d.z) : `<div class="mhFloors">${Array.from({ length: d.to }, (_, i) => `<span class="${i === 0 ? 'new' : ''}">ชั้น ${d.to - i}</span>`).join('')}</div>`;
  const gain = d.op === 'lv' ? (mhSize(d.from) === mhSize(d.to) ? '' : `ห้องทุกชั้นกว้างขึ้น ${mhSize(d.from)} → ${mhSize(d.to)} ช่อง`) : d.op === 'zone' ? 'ที่ว่างใหม่พร้อมปลูกผักและจัดสวนแล้ว' : 'ขึ้นบันไดในบ้านไปจัดห้องใหม่ได้เลย';
  return `<div class="mhParty"><div class="mhBits">${bits}</div><h2>🎉 ${d.op === 'lv' ? 'บ้านหลังใหม่ของคุณ!' : d.op === 'zone' ? 'สวนกว้างขึ้นแล้ว!' : 'ต่อเติมเสร็จแล้ว!'}</h2><div class="mhName">${esc(d.name)}${d.op === 'lv' ? ` · ขั้น ${d.to}/${G.homeLv.length}` : ''}</div>${body}<div class="sub">${gain}</div>
    <div class="grid2">${B('🏡 ไปดูหน้าบ้าน', { fn: 'mhGo' }, 'primary')}${B('👌 เยี่ยม', { fn: 'mhOk' }, 'good')}</div></div>`;
}
function homeGrew(d) {
  FX.play('levelup'); try { navigator.vibrate?.([60, 40, 90]); } catch {}
  const m = P.get(myId); if (m) for (let i = 0; i < 5; i++) setTimeout(() => FX.burst(m.x + (Math.random() - .5) * 3, m.y - .8 - Math.random(), `hsl(${i * 72},95%,65%)`, 18), i * 160);
  openPanel({ kind: 'mhparty', d });
}
Object.assign(FN, {
  mhZone: d => { if (panel) { panel.z = d.z; refreshPanel(true); } },
  mhOk: () => openPanel({ kind: 'myhome' }),
  mhGo: () => { closePanel(); send({ t: 'homeup', op: 'go' }); },
});
