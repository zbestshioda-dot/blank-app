'use strict';
// ⛏️ digging in your own yard: the cell in front of you (the way you face) turns from grass to soil.
// (moved out of index.js 20 Dec, when digging moved from "the cell you stand on" to "the cell in front")
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
// x, y = the player's spot inside the yard; dir = which way they face (old clients send none: the cell they stand on)
const frontCell = (x, y, dir) => { const d = (Object.hasOwn(DIRS, dir) && DIRS[dir]) || [0, 0]; return { cx: Math.floor(x) + d[0], cy: Math.floor(y) + d[1] }; };
// x, y = from the yard's old corner, (fx, fy) tiles inside it (server/data_yards.js): may be below zero
const onYard = (x, y, Y) => { x += Y.fx || 0; y += Y.fy || 0; return x >= .7 && x <= Y.w - .7 && y >= 1.5 && y <= Y.h - .8; };
// inside the diggable part of the yard (Y = { w, h }): not the hedge border
const inYard = (cx, cy, Y) => onYard(cx + .5, cy + 1, Y);
module.exports = { DIRS, frontCell, inYard, onYard };
