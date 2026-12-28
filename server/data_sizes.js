'use strict';
// 📏 sizes next to a person (a player is 1.76 tiles tall). A part of server/data.js: runs last, when every map is laid out (user 28 Dec).
// Only the picture grows or shrinks, from its foot: the closed ground under it stays, so no path changes.
// MAP  = things standing on the maps, times the `sc` the plan gave them · ROOM = furniture of the shops' rooms (homes keep the size people arranged)
const MAP = {
  bn_wood_f: .78, bn_wood_b: .78, bn_wood_l: .85, bn_wood_r: .85, bn_stone_f: .78, bn_stone_b: .78, bn_stone_l: .85, bn_stone_r: .85,   // a bench's back reached over people's heads
  signpost: 1.6, o_noticeboard: 1.2, postbox: 1.25, o_phonebooth: 1.25, o_bin: .85,
  d_lighthouse: 1.5, rb_barn: 1.25, d_windpump: 1.3,
  d_swan: 1.5, d_rowboat: 1.35, d_longtail: 1.88, d_springer: 1.52, w_lotus: .65, w_lotus2: .7, w_turtle: .7, w_krathong: .65, w_lantern: .8,
  d_volley: 1.25, d_surf: 1.5, i_ball: .6, d_shells: .75, d_coconut: .8, d_sandcastle: .8, tx_skull: .55,
};
const ROOM = {
  w_sedan_s: 1.35, w_suv_s: 1.25, w_sports_s: 1.3, w_sport_s: 1.15, w_cruiser_s: 1.15,
  x_wbench: 1.7, x_yoga: 1.35, gr_lift: 1.8, cz_slot1: 1.2, cz_slot2: 1.2, cz_slot3: 1.2, x_ladder2: 1.3, x_flamp: .65, c_mop: .8,
  hy_lantern: .75, fence_iron: 1.25,   // (the bars of the cell: one row, no gaps)
  f_extinguisher: .6, x_ext: .6, f_firstaid: .7, i_lantern: .75, w_lantern: .75,   // (these hang on the wall)
};
module.exports = ({ PROPS, STATIONS }) => {
  for (const p of PROPS) if (MAP[p.s]) p.sc = +((p.sc || 1) * MAP[p.s]).toFixed(3);
  // two people on each bench, on the smaller seat now. A bench seen from the side is two tiles long: the far one used to sit in the air above it
  for (const p of PROPS) {
    const v = /^bn_\w+_([fblr])$/.exec(p.s)?.[1]; if (!v) continue;
    const side = v === 'l' || v === 'r', L = STATIONS.filter(s => s.type === 'seat' && s.face === { f: 'down', b: 'up', l: 'left', r: 'right' }[v] && Math.abs(s.x - p.x) < .8 && s.y < p.y && s.y > p.y - 2.6);
    L.sort((a, b) => side ? b.y - a.y : a.x - b.x).slice(0, 2).forEach((s, i) => {
      if (side) s.y = +(p.y - (i ? 1.15 : .45)).toFixed(2); else { s.x = +(p.x + (i ? .43 : -.43)).toFixed(2); s.y = +(p.y - (v === 'f' ? .25 : .95)).toFixed(2); }
    });
  }
  return { ROOM_SIZE: ROOM };
};
