// 🗺️ dump what the big map / minimap pictures need (tiles, dirt paths, trees, props, buildings) for tools/render_maps.py
const D = require('../server/data.js');
const keep = ['town', 'housing', 'temple', 'toxic'];
const T2 = D.TILES.slice(); { const L = D.DECOR.look; for (let i = 0; i < L.length; i += 3) { const r = T2[L[i + 1]]; T2[L[i + 1]] = r.slice(0, L[i]) + L[i + 2] + r.slice(L[i] + 1); } }
const out = { W: D.W, H: D.H, tiles: T2, und: D.UND, dirt: D.DIRT, areas: D.AREAS.filter(a => keep.includes(a.id)).map(a => ({ id: a.id, x: a.x, y: a.y, w: a.w, h: a.h })),
  trees: D.TREES, props: D.PROPS.concat(D.DECOR.props).map(p => ({ s: p.s, x: p.x, y: p.y, sc: p.sc || 1, z: p.z || 0 })), bld: D.BUILDINGS.filter(b => b.sprite).map(b => ({ s: b.sprite, x: b.x, y: b.y, w: b.w, h: b.h, sc: b.sc || 1 })) };
out.rides = D.STATIONS.filter(s => s.type === 'ride').map(s => ({ k: s.k, cx: s.cx, cy: s.cy, w: s.w, h: s.h }));
out.wat = D.STATIONS.filter(s => s.type === 'wat').map(s => ({ k: s.k, cx: s.cx, cy: s.cy, h: s.h }));
out.facade = (D.STATIONS.find(s => s.id === 'gate_temple') || {}).facade || null;
out.arch = D.PARK_ARCH; out.pitch = D.FOOTBALL.pitch; out.fb = D.FOOTBALL.deco;
process.stdout.write(JSON.stringify(out));
