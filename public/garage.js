'use strict';
/* 🚗 your cars: a tab of the bag (25 Dec, user-set: it used to hide behind a long press on the ride button). The chosen one stands in the garage, the others on the shelf below: ride it, or make it the usual one the ride button takes.
   🎨 paint only at the painter’s workshop: paintPanel, opened at its counter (the server checks that you stand there).
   (part of game.js: the server puts this file back at its `//#part garage.js` line) Look = public/css/small_windows.css */
const crMine = () => (me.vehicles || []).filter(k => G.shop.vehicles[k]).sort((a, b) => G.shop.vehicles[b].speed - G.shop.vehicles[a].speed);
const crPic = (k, w, h, hue) => `<canvas class="vfit" data-spr="w_${k}_s" data-hue="${hue ?? (me.vpaint?.[k] || 0)}" width="${w}" height="${h}"></canvas>`;
const crOne = (k, on, tag, m) => `<button class="gaK${on ? ' on' : ''}" data-m="${svJ(m)}" aria-pressed="${!!on}">${crPic(k, 100, 62)}<b>${esc(G.shop.vehicles[k].name)}</b>${tag ? `<em>${tag}</em>` : ''}</button>`;
function carBody(p) {
  const L = crMine(), fav = favCar(), k = L.includes(p.car) ? p.car : L.includes(me.ride) ? me.ride : fav || L[0];
  if (!k) return `<div class="gaS none"><i></i><span>จอดรถคันแรกตรงนี้</span></div><p class="fkNo">ยังไม่มีรถ จักรยานเริ่มที่ ${money(G.shop.vehicles.bicycle?.price || 4000)}</p><div class="fkBt ptB">${B('พาไปโชว์รูมรถ', { fn: 'guide', key: 'dealer' }, 'primary')}</div>`;
  const v = G.shop.vehicles[k], on = me.ride === k, top = Math.max(...Object.values(G.shop.vehicles).map(x => x.speed || 1));
  return `<div class="gaS">${crPic(k, 246, 134)}<div><b>${esc(v.name)}</b><span class="fkBar"><s style="width:${Math.max(8, (v.speed - 1) / (top - 1) * 100)}%"></s><b>เร็วกว่าเดิน ${Math.round((v.speed - 1) * 100)}%</b></span></div></div>
    <div class="fkBt ptB">${on ? B('ลงรถ', { fn: 'crRide', v: k, on: 0 }) : B('ขี่คันนี้', { fn: 'crRide', v: k, on: 1 }, 'primary')}${fav === k ? B('★ คันประจำ', { fn: 'favCar', v: k }, 'on') : B('☆ ตั้งเป็นคันประจำ', { fn: 'favCar', v: k })}</div>
    <p class="fkTip">ปุ่มขี่บนจอจะขึ้นคันประจำให้ทันที</p>
    <div class="fkHd"><b>รถของฉัน</b><small>${L.length} คัน</small></div><div class="gaG">${L.map(c => crOne(c, c === k, c === me.ride ? 'ขี่อยู่' : c === fav ? '★' : '', { fn: 'mtab', set: { car: c } })).join('')}</div>
    <div class="gaL">${fkRow('🎨', 'เปลี่ยนสีรถ', 'ที่อู่ช่างเปี๊ยก', { fn: 'guide', key: 'door_garage' })}${fkRow('🚗', 'ซื้อคันใหม่', 'ที่โชว์รูมรถ', { fn: 'guide', key: 'dealer' })}</div>`;
}
function paintPanel(p) {
  const L = crMine(), box = h => `<h2>อู่ช่างเปี๊ยก</h2><div class="fk bg pnt">${fkName('อู่ช่างเปี๊ยก')}${h}</div>`, k = L.includes(p.paint) ? p.paint : L.includes(me.ride) ? me.ride : L[0]; if (!k || !G.vpaint) return box(`<p class="fkNo">ยังไม่มีรถให้ทำสี</p><div class="fkBt ptB">${B('พาไปโชว์รูมรถ', { fn: 'guide', key: 'dealer' }, 'primary')}</div>`);
  const cur = me.vpaint?.[k] || 0, cols = G.vpaint.cols, h = G.vpaint.hues.includes(p.hue) || cols.some(q => q[0] === p.hue) ? p.hue : cur, c = G.vpaint.cost, nm = cols.find(q => q[0] === h)?.[1];
  return box(`<div class="gaS">${crPic(k, 246, 134, h)}<div><b>${esc(G.shop.vehicles[k].name)}</b><small>${nm ? `สี${nm} · ` : ''}${h === cur ? 'สีที่ใช้อยู่' : 'ลองดูก่อนได้ ยังไม่คิดเงิน'}</small></div></div>
    <div class="fkHd"><b>เลือกสี</b><small>คนอื่นเห็นสีใหม่ด้วย</small></div><div class="gaC">${cols.map(([q, n, x]) => `<button class="${q === h ? 'on' : ''}" style="--c:${x}" data-m="${svJ({ fn: 'mtab', set: { paint: k, hue: q } })}" aria-pressed="${q === h}" aria-label="สี${n}" title="สี${n}">${q === cur ? '<u></u>' : ''}</button>`).join('')}</div>
    <div class="fkBt ptB">${B(h === cur ? 'สีนี้อยู่แล้ว' : `ทำสีนี้ ${money(c)}`, { t: 'vpaint', v: k, h }, 'primary', h === cur || me.money < c)}</div>
    <div class="fkHd"><b>สีโรงงานและเฉดเดิม</b></div><div class="gaH">${G.vpaint.hues.map(q => `<button class="${q === h ? 'on' : ''}" data-m="${svJ({ fn: 'mtab', set: { paint: k, hue: q } })}" aria-pressed="${q === h}" aria-label="${q ? `สีที่ ${G.vpaint.hues.indexOf(q) + 1}` : 'สีเดิม'}">${crPic(k, 74, 46, q)}${q ? '' : '<small>สีเดิม</small>'}${q === cur ? '<u></u>' : ''}</button>`).join('')}</div>
    ${L.length > 1 ? `<div class="fkHd"><b>ทำสีคันไหน</b></div><div class="gaG">${L.map(c => crOne(c, c === k, '', { fn: 'mtab', set: { paint: c, hue: me.vpaint?.[c] || 0 } })).join('')}</div>` : ''}`);
}
Object.assign(FN, { crRide(m) { FX.play('click'); send({ t: 'ride', v: m.v, on: m.on }); if (m.on) closePanel(); } });
