'use strict';
// 🛖 The village on the water (docs/design/sea_village.md): decks over the open sea. South = where the boat lands, middle = the big deck with the
// fire, east = the boat market, west = the homes and the fish pens, north = the lantern tower and, behind it, the house that stays shut.
// CLOSED for now: only admins get in (sea() in town_rooms.js teleport; God mode → "หมู่บ้านกลางน้ำ"); no gate in town leads here yet.
// Its pictures come from Codex later (docs/design/sea_prompts.md): ART names the new picture and the one of the game that stands in until it is in the atlas.
const { kit } = require('./plankit');
const SEA = { id: 'sea', kind: 'map', name: 'หมู่บ้านกลางน้ำ', x: 368, y: 0, w: 48, h: 38, open: 0 };
const X = SEA.x, Y = SEA.y, AREA = [X, Y, X + SEA.w - 1, Y + SEA.h - 1];
const ART = { sv_home1: 's_raft', sv_home2: 's_raft', sv_home3: 's_raft', sv_shut: 's_raft', sv_boat1: 'd_longtail', sv_boat2: 'd_longtail', sv_boat3: 'd_longtail', sv_boat4: 'd_longtail', sv_tower: 'd_guard', sv_board: 'o_noticeboard' };
// every deck as [x0, y0, x1, y1] inside the map, main ways 3 wide, side ways 2
const DECKS = {
  pier: [[23, 27, 25, 35]], middle: [[16, 16, 32, 26]], tower: [[23, 10, 25, 15], [20, 6, 28, 9]],
  bridge: [[11, 20, 15, 22]], west: [[2, 20, 10, 22], [8, 23, 9, 29], [2, 30, 15, 31]], pens: [[4, 32, 4, 35], [9, 32, 9, 35], [14, 32, 14, 35], [5, 35, 13, 35]],
  market: [[33, 20, 41, 22], [42, 18, 45, 24]], shut: [[29, 7, 36, 8], [37, 6, 42, 8]],
};
// what the town mends, in order (part 1 of the plan): the deck that is missing until that step is done
const STAGES = [['bridge'], ['market'], ['west'], ['pens'], ['shut']];
// where things will happen (parts 1 to 4): a foot of free deck to stand on, [x, y] on the whole map
const at = (x, y) => [X + x, Y + y], SPOTS = { board: at(27.5, 25.2), boats: [at(35.6, 20.5), at(40, 20.5), at(35.6, 22.6), at(40, 22.6)], homes: [at(5, 20.6), at(5, 30.6), at(12.6, 30.6)], tower: at(24.5, 9.4), shut: at(39.5, 7), fish: at(44, 24.5) };

function apply(ctx) {
  const K = kit(ctx, AREA, () => 'p'), { P, lay, set } = K, { STATIONS, GATES, SPR } = ctx, art = k => { try { SPR(k); return k; } catch { return ART[k]; } };
  lay(...AREA, 'w');
  for (const L of Object.values(DECKS)) for (const [a, b, c, d] of L) lay(X + a, Y + b, X + c, Y + d, 'p');
  const put = (s, x, y, o) => P(ART[s] ? art(s) : s, X + x, Y + y, o), stop = (x0, y0, x1 = x0, y1 = y0) => lay(X + x0, Y + y0, X + x1, Y + y1, 'o');   // stop = closed deck under something that stands on it
  // the boat you came with · the way home
  put('d_ferry0', 29.6, 35.4, { w: 0 }); GATES.sea_in = { x: X + 24.5, y: Y + 32.5 }; GATES.town_from_sea = { x: 104.5, y: 61.4 };
  STATIONS.push({ id: 'gate_town_s', type: 'gate', to: 'town_from_sea', label: 'กลับเข้าเมือง', icon: '🏙️', x: X + 24.5, y: Y + 35.2, r: 1.5, area: 'sea' });
  // homes on their stilts, in the water behind a walk: the door opens onto the deck
  put('sv_home1', 5, 20.1, { w: 0 }); put('sv_home2', 5, 30.1, { w: 0 }); put('sv_home3', 12.8, 30.1, { w: 0 }); put('sv_shut', 39.5, 6.1, { w: 0 });
  // the market: two boats either side of the deck
  for (const [i, x, y] of [[1, 35.6, 20], [2, 40, 19.9], [3, 35.6, 26.1], [4, 40, 26.1]]) put('sv_boat' + i, x, y, { w: 0 });
  // the tower at the end of the way in: seen from the landing
  put('sv_tower', 24.5, 8.1, { w: 0, sc: 1.35 }); stop(23, 7, 25, 7);
  // the big deck: fire and seats west, the board of what the village lacks by the way in, nothing in the middle
  put('campfire', 19.9, 22.2, { w: 0 }); stop(19, 21, 20, 21);
  for (const [v, x, y, fx, face] of [['b', 19.9, 25.3, .55, 'up'], ['f', 19.9, 19.2, .55, 'down']]) {
    put('bn_wood_' + v, x, y, { w: 0 });
    for (const [i, dx] of [[0, -fx], [1, fx]]) STATIONS.push({ id: `seat_sea${v}${i}`, type: 'seat', label: 'ม้านั่งข้างกองไฟ', icon: '🪑', x: +(X + x + dx).toFixed(2), y: +(Y + y - (v === 'f' ? .25 : 1.25)).toFixed(2), r: .9, face, area: 'sea' });
  }
  put('sv_board', 28, 24.6, { w: 1 });
  // small things along the edges, out of the way
  for (const [s, x, y] of [['barrel', 32.5, 17], ['crate', 31.4, 17], ['hy_jar2', 16.5, 17], ['hy_jar', 17.6, 17], ['crate', 45.5, 19], ['barrel', 45.5, 20], ['hy_jar2', 2.5, 21], ['barrel', 28.5, 7], ['barrel', 2.5, 31]]) put(s, x, y, { w: 1 });
  put('d_nets', 16.9, 26.8, { w: 1 }); put('o_lamp', 22.5, 17, { w: 1 }); put('o_lamp', 26.5, 17, { w: 1 }); put('o_lamp', 22.5, 26.9, { w: 1 }); put('o_lamp', 26.5, 26.9, { w: 1 });
  // out at sea
  for (const [s, x, y] of [['s_rocks', 12.5, 6], ['s_rocks', 33.5, 32.5], ['s_buoy', 19.5, 36], ['s_buoy', 45.6, 30], ['d_rowboat', 18.6, 29], ['d_rowboat', 30.6, 12.5]]) put(s, x, y, { w: 0 });
  K.rows(ctx.UND);
}
module.exports = { apply, SEA, AREA, DECKS, STAGES, SPOTS, ART };
