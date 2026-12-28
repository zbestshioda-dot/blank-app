'use strict';
// 🎡 the amusement park. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ PARK, PROPS, STATIONS, TREES, TREE_KINDS, grid, prop, rect, set }) => {
// ================================================================= AMUSEMENT PARK: rides you sit on for a while; every second on a ride
// gives back energy, health and happiness. A ticket buys a few minutes; walking away gets you off.
// k: ride, cx/cy: centre of its footprint, w/h: footprint (solid), cap: riders at once, price: ticket, mins: ticket length,
// gain: per second while riding
const POOL = {};   // the park pool's water (filled in below): swimmers move freely inside it, nobody else (and no vehicle) can enter
const JOB_PAY_MUL = 1.2;   // 💰 every career's work pay x this (5 ธ.ค.: +20%)
const ENERGY_MUL = 0.6;   // every energy cost (jobs, quests, fishing...) x this (was 0.9, 1.3: players ran dry too fast)
const RIDES = {   // energy per second halved (8 Dec balance: 120+/min made beds, chef food and the gang HQ pointless)
  carousel: { name: 'ม้าหมุน', icon: '🎠', price: 0, mins: 3, cap: 6, gain: { energy: 1.0, health: 0.8, happy: .3 }, desc: 'นั่งม้าหมุนชิลๆ พลังงานคืนไว' },
  ferris:   { name: 'ชิงช้าสวรรค์', icon: '🎡', price: 0, mins: 4, cap: 8, gain: { energy: 0.9, health: 1.2, happy: .35 }, desc: 'ขึ้นไปชมวิวทั้งสวน ได้ทุกอย่างสมดุล' },
  coaster:  { name: 'รถไฟเหาะ', icon: '🎢', price: 0, mins: 2, cap: 6, gain: { energy: 0.6, health: 0.4, happy: .8 }, desc: 'หวาดเสียว! ความสุขพุ่งที่สุด' },
  pool:     { name: 'สระว่ายน้ำ', icon: '🏊', price: 0, mins: 4, cap: 10, gain: { energy: 1.2, health: 2.2, happy: .3 }, desc: 'ว่ายน้ำคลายร้อน ฟื้นเลือดดีที่สุด' },
  bumper:   { name: 'รถบั๊มพ์', icon: '🚗', price: 0, mins: 2, cap: 4, gain: { energy: 0.6, health: 0.4, happy: .6 }, desc: 'ขับชนกันสนุกๆ' },
  shooting: { name: 'เกมยิงเป้า', icon: '🎯', price: 0, mins: 2, cap: 3, gain: { energy: 0.5, health: 0.4, happy: .45 }, desc: 'ยิงเป้าเล่นเพลินๆ ราคาถูก' },
};
{
  const X = PARK.x, Y = PARK.y, P = PARK;
  rect(P.x, P.y, P.w, P.h, '.');
  for (let x = P.x; x < P.x + P.w; x++) { set(x, P.y, 'T'); set(x, P.y + P.h - 1, 'T'); }
  for (let y = P.y; y < P.y + P.h; y++) { set(P.x, y, 'T'); set(P.x + P.w - 1, y, 'T'); }
  // compact layout (40 x 28): rides on both sides of one promenade, a shopping street along the south with a minimart,
  // and two short walks joining them, so everything is a few steps apart
  rect(X + 1, Y + 10, 38, 3, 'k');                                   // the promenade (west gate to east)
  rect(X + 22, Y - 2, 4, 12, 'k');                                   // 🎡 north (top) entrance into the amusement park
  rect(X + 15, Y + 13, 2, 9, 'k'); rect(X + 27, Y + 13, 2, 9, 'k');   // walks down to the shopping street
  rect(X + 1, Y + 22, 38, 2, 'k');                                   // the shopping street
  const ride = (k, cx, cy, w, h, solid = true) => {
    const R = RIDES[k], x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
    if (solid) rect(x0, y0, w, h, 'o');
    const sy = y0 + h + .6;
    rect(Math.floor(cx) - 1, y0 + h, 2, Math.max(0, Y + 10 - (y0 + h)), 'k');   // a short path from the ride to the promenade (north side)
    STATIONS.push({ id: 'ride_' + k, type: 'ride', k, label: R.name, icon: R.icon, x: cx, y: sy, r: 1.8, area: 'park', cx, cy, w, h });
  };
  ride('carousel', X + 7, Y + 5, 8, 6);
  ride('ferris', X + 18, Y + 5, 8, 8);
  ride('coaster', X + 32, Y + 5, 12, 6);
  // south side: rides open toward the promenade, so their stations sit on their north edge
  const rideS = (k, cx, cy, w, h, solid = true) => {
    const R = RIDES[k], x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
    if (solid) rect(x0, y0, w, h, 'o');
    rect(Math.floor(cx) - 1, Y + 13, 2, Math.max(0, y0 - (Y + 13)), 'k');
    STATIONS.push({ id: 'ride_' + k, type: 'ride', k, label: R.name, icon: R.icon, x: cx, y: y0 - .4, r: 1.8, area: 'park', cx, cy, w, h, top: 1 });
  };
  // the pool: a tiled deck round the water; swimmers move about freely in the water (it is not walkable on foot)
  rect(X + 2, Y + 14, 13, 8, 'k'); rect(X + 3, Y + 15, 11, 6, 'w'); rect(X + 8, Y + 13, 2, 1, 'k');
  POOL.x0 = X + 3; POOL.y0 = Y + 15; POOL.x1 = X + 14; POOL.y1 = Y + 21;
  STATIONS.push({ id: 'ride_pool', type: 'ride', k: 'pool', label: RIDES.pool.name, icon: RIDES.pool.icon, x: X + 8.5, y: Y + 13.6, r: 2, area: 'park', cx: X + 8.5, cy: Y + 18, w: 11, h: 6, top: 1, swim: 1 });
  rideS('bumper', X + 22, Y + 17, 10, 6, false);
  { const x0 = X + 17, y0 = Y + 14; rect(x0, y0, 10, 6, 'k'); for (let i = 0; i < 10; i++) { set(x0 + i, y0, 'o'); set(x0 + i, y0 + 5, 'o'); } for (let j = 0; j < 6; j++) { set(x0, y0 + j, 'o'); set(x0 + 9, y0 + j, 'o'); } }   // the bumper car floor
  // (🎯 the shooting gallery was taken out)
  // the shopping street: a minimart, the snack & souvenir kiosk, food trucks and drinks
  const shop = (sp, cx, w, sc) => { PROPS.push({ s: sp, x: X + cx, y: Y + 26.8, sc }); rect(Math.round(X + cx - w / 2), Y + 24, w, 3, 'o'); };
  shop('b_cs1_f', 5, 6, 1);   // 🏪 full size, like the town's minimarts
  STATIONS.push({ id: 'pmart', type: 'cstore', label: 'มินิมาร์ทสวนสนุก', icon: '🏪', x: X + 5, y: Y + 23.4, r: 1.8, area: 'park' });
  shop('kiosk', 10.5, 2);
  STATIONS.push({ id: 'pshop', type: 'pshop', label: 'ร้านขนม & ของฝากสวนสนุก', icon: '🍿', x: X + 10.5, y: Y + 23.4, r: 1.8, area: 'park' });
  shop('foodtruck', 15, 3); shop('icecream', 20, 3, .8); shop('cartstall', 24.5, 2); shop('b_cafe2_f', 31, 4, .55);

  STATIONS.push({ id: 'balloon', type: 'balloon', label: 'ร้านลูกโป่ง', icon: '🎈', x: X + 27.5, y: Y + 23.4, r: 1.5, area: 'park' });   // 🎈 the balloon seller on the shopping street
  prop('signpost', X + 4.2, Y + 9.9);
  for (const [x, y] of [[X + 12, Y + 9.4], [X + 24, Y + 9.4], [X + 24, Y + 13.4], [X + 37, Y + 13.4], [X + 6, Y + 21.4]]) { prop('o_bench', x, y, false); STATIONS.push({ id: 'seat_p' + x + '_' + y, type: 'seat', label: 'ม้านั่งในสวนสนุก', icon: '🪑', x, y: y + .2, r: .7, area: 'park' }); }
  for (const [x, y] of [[X + 6, Y + 9.9], [X + 14.5, Y + 9.9], [X + 26, Y + 9.9], [X + 38, Y + 9.9], [X + 14.4, Y + 14.2], [X + 29.6, Y + 14.2], [X + 1.6, Y + 22.3], [X + 38, Y + 22.3]]) prop('o_lampball', x, y);
  for (let y = P.y; y < P.y + P.h - 1; y++) for (let x = P.x; x < P.x + P.w; x++) if (grid[y][x] === 'T') TREES.push([x, y, TREE_KINDS[(x * 7 + y * 13) % TREE_KINDS.length]]);
  // the way in from town: an arch at the south edge, where the main road leaves town (like the farm and the housing estate)
  for (let i = TREES.length - 1; i >= 0; i--) if (TREES[i][0] >= 50 && TREES[i][0] <= 58 && TREES[i][1] >= 52 && TREES[i][1] <= 61) { set(TREES[i][0], TREES[i][1], '.'); TREES.splice(i, 1); }   // clear the ground in front of the arch
  for (let i = PROPS.length - 1; i >= 0; i--) if (PROPS[i].s === 'o_topiary' && PROPS[i].x === 56.4 && PROPS[i].y === 54) { set(56, 53, '.'); PROPS.splice(i, 1); }
  rect(51, 55, 6, 2, 'c');                                                            // cobblestone from the avenue to the arch
  rect(49, 76, 2, 14, '='); for (let i = TREES.length - 1; i >= 0; i--) if (TREES[i][1] >= 88 && TREES[i][1] < 132 && TREES[i][0] >= 47 && TREES[i][0] <= 52) TREES.splice(i, 1);   // a gap in the tree line for the road
  for (let i = TREES.length - 1; i >= 0; i--) if (TREES[i][1] >= Y - 4 && TREES[i][1] <= Y + 1 && TREES[i][0] >= X + 21 && TREES[i][0] <= X + 26) { set(TREES[i][0], TREES[i][1], '.'); TREES.splice(i, 1); }   // clear trees for park top entrance
}

return { ENERGY_MUL, JOB_PAY_MUL, POOL, RIDES };
};
