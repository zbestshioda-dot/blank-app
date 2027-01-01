'use strict';
// 🪧 Small things (lamps, bins, lone trees, pots): what a PLAYER bumps into is the foot seen in the picture, not the whole tile it stands on (owner, 2 Jan: players kept bumping into the scenery).
// The ground keeps its letters, so townspeople, paths, stands and rides plan as before (D.blocked). Players use D.blockedMe: such a tile is open to them, and the page
// (public/posts.js) stops them at the boxes below. The server does not check the boxes: walking through a lamp post wins nothing. Widths: tools/feet.py → feet.json. Test: server/posts.test.js
const FEET = require('./feet.json');
const DEEP = [.42, .06], WIDE = 1.35, EDGE = .08, LEAN = .28;      // the foot runs from .42 to .06 above its lower edge · wider than WIDE = keeps its whole tile · shoes may overlap this much · LEAN: how far a foot may stand out into the next tile, so the way there stays open
const WHOLE = /fence|wall|hedge|gate|arch|rock|^(v_|wt_|rf_|tx_|rt_|cz_|s_)/;   // fences and walls stay closed from end to end
const WEEK = { latecart: [[55, 35], [56, 35]] };   // 🎬 the story cart's place: closed only once the cart stands there
// how a thing of the picture s, its foot at x,y and scale sc, stops a player: [x0, x1, y0, y1], or null (the whole tile does)
function box(s, x, y, sc = 1) {
  const f = FEET[s]; if (!f || WHOLE.test(s)) return null;
  const a = f[0] / 100 * sc, b = f[1] / 100 * sc; if (b - a > WIDE) return null;
  const mid = (a + b) / 2, half = Math.max(.1, Math.min(.5, (b - a) / 2 - EDGE)), r = v => Math.round(v * 100) / 100;
  return [r(x + mid - half), r(x + mid + half), r(y - DEEP[0]), r(y - DEEP[1])];
}
// while the maps are laid out: one(q) = the thing q has just closed its own single tile; gone(x, y) = the tile was laid again, by something else
function book(W) {
  const tile = new Map(), key = (x, y) => y * W + x;
  return {
    one(q) { const k = key(Math.floor(q.x), Math.floor(q.y - .5)); (tile.get(k) || tile.set(k, new Set()).get(k)).add(q); },
    has: (x, y) => tile.has(key(x, y)), gone: (x, y) => tile.size && tile.delete(key(x, y)),
    // after everything: open = tiles players may step on, boxes = where they stop
    done({ PROPS, areaAt, solid, now = Date.now() }) {
      const here = new Set(PROPS), open = new Set(), boxes = [];
      for (const [k, L] of tile) {
        const x = k % W, y = Math.floor(k / W); if (!solid(x, y) || areaAt(x + .5, y + .5)?.kind !== 'map') continue;
        const left = [...L].filter(q => here.has(q) && Math.floor(q.x) === x && Math.floor(q.y - .5) === y && !(q.until <= now)), B = left.map(q => q.until ? null : box(q.s, q.x, q.y, q.sc));
        if (B.includes(null)) continue;
        for (const b of B) { b[0] = Math.max(b[0], x - LEAN); b[1] = Math.min(b[1], x + 1 + LEAN); }
        open.add(k); boxes.push(...B);
      }
      const week = []; for (const [id, L] of Object.entries(WEEK)) for (const [x, y] of L) if (solid(x, y)) { open.add(key(x, y)); week.push([key(x, y), id]); }
      return { open, boxes, week, at: (x, y) => open.has(key(x, y)), shut: (x, y) => open.delete(key(x, y)),   // shut: something bigger stands there now (a town project)
        view: () => ({ o: [...open], b: boxes.flat().map(v => Math.round(v * 100)), w: week }) };
    },
  };
}
module.exports = { book, box, WEEK };
