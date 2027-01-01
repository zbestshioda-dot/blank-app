'use strict';
// 🧰 what the map plans (townplan.js, villageplan.js, templeplan.js) build with. `rows` gives the ground as it lies under everything that
// stands on it (posts, trees, buildings), one string a row: the client draws that under solid squares (groundCh in public/groundbake.js).
// It used to guess from the neighbours, which bit notches out of every edge.
const SOLID_CH = 'ogBT', inR = (r, x, y) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
const each = (x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f(x, y); };

function kit({ get, set: put, SPR, STATIONS, PROPS, TREES, POSTBOOK }, area, under = () => '.') {
  const [X0, Y0, X1, Y1] = area;
  const und = Array.from({ length: Y1 - Y0 + 1 }, (_, j) => Array.from({ length: X1 - X0 + 1 }, (_, i) => { const c = get(X0 + i, Y0 + j); return SOLID_CH.includes(c) ? under(X0 + i) : c; }));
  const set = (x, y, c) => { if (!SOLID_CH.includes(c) && und[y - Y0]?.[x - X0] !== undefined) und[y - Y0][x - X0] = c; put(x, y, c); };
  const st = id => STATIONS.find(s => s.id === id), go = (id, x, y, more) => { const s = st(id); if (s) Object.assign(s, { x, y }, more); };
  const lay = (x0, y0, x1, y1, c) => each(x0, y0, x1, y1, (x, y) => set(x, y, c));
  // a pond: its upper corners stepped back a square (the bank rounds them), the lower ones square (bankDraw in public/ground.js rounds them)
  const pool = (x0, y0, x1, y1, r) => each(x0, y0, x1, y1, (x, y) => { const dx = Math.max(x0 + r - x - .5, x + .5 - (x1 + 1 - r), 0), dy = Math.max(y0 + r - y - .5, 0); if (dx * dx + dy * dy <= r * r) set(x, y, 'w'); });
  // a decoration, its foot at x,y. w = how many tiles it blocks (0: walk through). Solid grass is 'g', solid paving 'o' (the ground around it is drawn under both)
  const P = (s, x, y, o = {}) => {
    const { w = /^(tree|palm|bush|o_lamp|o_lantern|o_bin|trafficlight|o_noticeboard|o_phonebooth|postbox)/.test(s) ? 1 : Math.round(SPR(s).w * (o.sc || 1)), ...m } = o;
    const q = { s, x, y, ...m }; PROPS.push(q);
    for (let i = 0, x0 = Math.round(x - w / 2), yy = Math.floor(y - .5); i < w; i++) { const xx = w === 1 ? Math.floor(x) : x0 + i, c = get(xx, yy); if (c === '.') set(xx, yy, 'g'); else if (',kcsp'.includes(c)) set(xx, yy, 'o'); else if (!POSTBOOK?.has(xx, yy)) continue; if (w === 1) POSTBOOK?.one(q); else POSTBOOK?.gone(xx, yy); }   // (one tile = players bump into its foot only: posts.js)
  };
  const row = (s, xs, y, sc) => { for (const x of xs) P(s, x, y, sc ? { sc } : {}); }, col = (s, x, ys, sc) => { for (const y of ys) P(s, x, y, sc ? { sc } : {}); };
  const fence = (s, x0, x1, y) => { const w = SPR(s).w, n = Math.ceil((x1 - x0) / w - .01); for (let i = 0; i < n; i++) P(s, +(x0 + w / 2 + (n > 1 ? i * (x1 - x0 - w) / (n - 1) : 0)).toFixed(2), y); };
  // everything that stood there gone, bare lawn
  const clear = () => {
    for (let i = PROPS.length - 1; i >= 0; i--) if (inR(area, Math.floor(PROPS[i].x), Math.floor(PROPS[i].y - .5)) && !PROPS[i].until) PROPS.splice(i, 1);
    for (let i = TREES.length - 1; i >= 0; i--) if (inR(area, TREES[i][0], TREES[i][1])) TREES.splice(i, 1);
    lay(...area, '.');
  };
  // these rows laid into the ones of the maps planned before
  const rows = (base = []) => { und.forEach((r, j) => { const s = (base[Y0 + j] || '').padEnd(X0); base[Y0 + j] = s.slice(0, X0) + r.join('') + s.slice(X1 + 1); }); for (let j = 0; j < base.length; j++) base[j] ??= ''; return base; };
  return { und, set, st, go, lay, pool, P, row, col, fence, clear, rows };
}
module.exports = { kit, each, inR, SOLID_CH };
