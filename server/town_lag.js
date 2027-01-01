'use strict';
// 🐌 the smoothness numbers: what runs in town. Rules = server/lagstat.js. (how it is joined: server/cmd.js `join`)
const LAG = require('./lagstat'), D = require('./data');
module.exports = town => {
const {
  areaId, dayNum, gdirty, isAdmin, online,
} = town;

const OUT = { town: 'ในเมือง', housing: 'หมู่บ้าน', park: 'สวนสาธารณะ', temple: 'วัด', field: 'สนามบอล', toxic: 'เขตสารพิษ' };
// where it was, never whose: every home is "ในบ้าน", every yard "สวนบ้าน"; the big town in blocks of 32 tiles
const place = a => { const k = areaId(a) || '?'; return k === 'town' || k === 'housing' ? `${k}:${Math.floor(a.x / 32) * 32},${Math.floor(a.y / 32) * 32}` : k.replace(/^r_house\d+(_f\d+)?$/, 'house').replace(/^yard\d+$/, 'yard').replace(/^r_condo.*$/, 'condo'); };
const name = p => { const [k, at] = p.split(':'); return at ? `${OUT[k]} แถว ${at}` : { house: 'ในบ้าน', yard: 'สวนบ้าน', condo: 'ห้องคอนโด' }[k] || OUT[k] || D.AREAS.find(x => x.id === k)?.label || k; };
const lagAdd = (a, m) => { if (!a.login || isAdmin(a) || !town.cd(a, 'lag', 120e3, true)) return; LAG.add(town.lagLog, dayNum(), m, place(a)); LAG.bumps(town.lagLog, dayNum(), m.b, (x, y) => { const A = D.areaAt(x + .5, y + .5); return A?.kind === 'map' && !/yard/.test(A.id); }); gdirty(); };
// 🧱 a tile people bump into: the nearest stand or building, and what closes it there
const spot = k => {
  const [x, y] = k.split(',').map(Number), A = D.areaAt(x + .5, y + .5), d = s => Math.hypot(s.x - x - .5, s.y - y - .5), s = D.STATIONS.filter(s => s.area === A?.id && s.label && s.x > 0 && s.type !== 'tome').sort((a, b) => d(a) - d(b))[0];
  const c = D.TILES[y]?.[x], what = c === 'w' ? 'น้ำ' : c === 'B' ? 'ผนังตึก' : D.PROPS.some(p => Math.abs(p.x - x - .5) < 1 && Math.abs(p.y - y - 1) < 1) ? 'ของตั้งพื้น' : c === 'T' || c === 'g' ? 'ต้นไม้ พุ่มไม้' : 'สิ่งกีดขวาง';
  return `${OUT[A?.id] || ''} ${x},${y} · ${what}${s && d(s) < 12 ? ' ใกล้' + s.label : ''}`.trim();
};
const lagView = () => LAG.view(town.lagLog, dayNum(), name, spot);
// the server's own stops, looked at once a minute (moved out of index.js 2 Jan)
try {
  const h = require('perf_hooks').monitorEventLoopDelay({ resolution: 20 }); h.enable();
  setInterval(() => { const p = h.percentile(99) / 1e6, mx = h.max / 1e6; if (mx > 250) console.warn(`event loop stall: p99 ${p.toFixed(0)}ms max ${mx.toFixed(0)}ms · online ${online.size}`); h.reset(); LAG.server(town.lagLog, dayNum(), mx); }, 60e3).unref?.();
} catch { }

return {
  lagAdd, lagView,
};
};
