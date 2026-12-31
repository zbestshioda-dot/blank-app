'use strict';
/* 🏍️🚌 the motorbike stand and the bus stop: the shelter you stand at, the ride home first, then every other stop as a small picture of the place cut from the town's own map; one tap and you are there.
   Rules: case 'transit' in server/index.js. (part of game.js: the server puts this file back at its `//#part transitview.js` line)
   Look = public/css/transitview.css. A new stop = one line in TV (its short name, what its picture shows in tiles) */
const TV = { win_square: ['จัตุรัสกลางเมือง', 50, 32], win_lake: ['ทะเลสาบ', 31, 69], bus_market: ['ตลาดกลาง', 57, 27], bus_temple: ['วัด', 60, 66], bus_housing: ['ทางเข้าหมู่บ้าน', 51, 9], bus_park: ['สวนสนุก', 23, 99], win_village: ['ในหมู่บ้าน', 191, 41] };
function tvPic(s) {   // a window of 17 x 9 tiles on the map picture
  const A = G.areas?.find?.(a => a.id === (s.area || 'town')) || { x: 0, y: 0, w: 110, h: 125 }, [, cx, cy] = TV[s.id] || [0, s.x, s.y], W = 17, H = 9, x = Math.max(0, Math.min(A.w - W, cx - A.x - W / 2)), y = Math.max(0, Math.min(A.h - H, cy - A.y - H / 2)), k = SEA.k;
  return `background-image:url(assets/maps/${A.id || 'town'}${k ? '_' + k : ''}.webp?v=103${k ? 's' + SEA_V : ''});background-size:${A.w / W * 100}% ${A.h / H * 100}%;background-position:${x / (A.w - W) * 100}% ${y / (A.h - H) * 100}%`;
}
function transitHtml(st) {
  const cur = STN(st), win = cur?.kind === 'win', free = nbActive(), fee = free ? 0 : (cur?.fee || 5), poor = me.money < fee, nm = s => TV[s.id]?.[0] || s.label.replace(/^[^·]*·\s*/, '');
  const go = to => svJ({ fn: 'transitGo', from: st, to, kind: cur?.kind }), L = (G.stations || []).filter(s => s.type === 'transit' && s.id !== st);
  return `<div class="fk tvv">${fkName(win ? 'วินมอเตอร์ไซค์' : 'รถเมล์สาย 99')}
    <div class="tvS ${SEA.k === 'w' ? 'snow ' : ''}${win ? 'win' : 'bus'}"><span class="tvH"><img src="${seaFile(win ? 'win_moto' : 'bus_stop')}" alt=""><b>${win ? 'วินมอไซค์' : 'ป้ายรถเมล์'}</b></span>${win ? '' : '<img class="tvB" src="assets/bld/v_bus_side.webp" alt="">'}<p><small>คุณอยู่ที่</small><b>${esc(cur ? nm(cur) : '')}</b></p><em>${fee ? `ทุกที่ ${fee} LC` : 'มือใหม่นั่งฟรี'}</em></div>
    ${poor ? `<p class="tvN">เงินไม่พอค่ารถ ต้องมี ${fee} LC</p>` : ''}
    ${me.guest ? '' : `<button class="tvG trHome" data-m="${go('home')}" ${!me.hown || poor ? 'disabled' : ''}><img src="assets/hud/home.webp?v=d2" alt=""><span><b>ส่งกลับบ้าน</b><small>${me.hown ? 'ถึงหน้าบ้านเลย' : 'ยังไม่มีบ้าน ซื้อหรือเช่าได้ในหมู่บ้าน'}</small></span></button>`}
    <h4>แตะที่ที่จะไป</h4><div class="tvL">${L.map(s => `<button data-m="${go(s.id)}" ${poor ? 'disabled' : ''}><i style="${tvPic(s)}"></i><b>${esc(nm(s))}</b></button>`).join('')}</div></div>`;
}
