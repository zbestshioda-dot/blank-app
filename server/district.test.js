'use strict';
const assert = require('assert'), S = require('./district'), { DS } = S;
const ok = (c, m) => { assert.ok(c, m); console.log('ok  ', m); };
const D = require('./data'), P = require('./townplan'), T = D.AREAS.find(a => a.id === 'town'), nm = id => DS.list.find(d => d.id === id)?.n;
// 🗺️ the borders fit the town as it is laid out today (they were still those of the old town until 23 Dec: the car showroom was "the lake")
let gap = 0, two = 0;
for (let y = T.y; y < T.y + T.h; y++) for (let x = T.x; x < T.x + T.w; x++) { const n = DS.list.filter(d => Array.isArray(d.at.town) && d.at.town.some(r => x + .5 > r[0] && x + .5 < r[2] && y + .5 > r[1] && y + .5 < r[3])).length; if (!n) gap++; if (n > 1) two++; }
ok(!gap && !two, 'every tile of the town is in exactly one district');
const town = D.BUILDINGS.filter(b => b.x >= T.x && b.x < T.x + T.w && b.y >= T.y && b.y < T.y + T.h);
const cut = town.filter(b => new Set([[b.x, b.y], [b.x + b.w - .01, b.y], [b.x, b.y + b.h - .01], [b.x + b.w - .01, b.y + b.h - .01], [b.x + b.w / 2, b.y + b.h + .6]].map(p => S.at('town', ...p))).size > 1);
ok(town.length > 25 && !cut.length, `no building is cut by a border (${town.length} buildings) ${cut.map(b => b.id)}`);
const IN = { bank: 'bank school hospital police fire office inn', square: 'barber fashion furnshop', market: 'market restaurant kitchen', temple: 'fishstall2 pet1 fortune gym1', lake: 'fishstall mayorhome warehouse rider', fun: 'dealer casino bar gas garage condo arcade playland clawbooth photobooth' };
for (const [id, l] of Object.entries(IN)) { const bad = l.split(' ').filter(k => { const b = town.find(b => b.id === k); return !b || S.at('town', b.x + b.w / 2, b.y + b.h + .6) !== id; }); ok(!bad.length, `ย่าน${nm(id)}: ${l} ${bad.length ? 'WRONG ' + bad : ''}`); }
ok(S.at('town', 49.9, 84) === 'fun' && S.at('town', 30, 66) === 'lake' && S.at('town', 104, 20) === 'lake' && S.at('town', 104, 110) === 'lake' && S.at('town', 60, 72) === 'temple', 'the avenue by the showroom = fun park, the lake and all of the beach = waterside, the temple front = temple');
ok(S.at('temple', 200, 60) === 'temple' && S.at('housing', 120, 10) === null && S.at('forest', 1, 1) === null, 'the temple map is one district; the villages are none');
// 🏠 gang HQs already standing keep the district they were built in (else a border drawn anew would cost the gang its house)
ok(S.oldAt('town', 54, 70) === 'lake' && S.at('town', 54, 70) === 'temple' && S.oldAt('temple', 200, 60) === 'temple' && S.oldAt('housing', 1, 1) === null, 'an older HQ is read with the borders of its day');
for (const [x, y] of P.GHQ_LOTS.slice(1, 2)) ok(S.oldAt('town', x + 3, y + 1.5) === S.at('town', x + 3, y + 1.5), `the players' HQ at ${x}, ${y} is in the same district as before`);
{ const src = require('fs').readFileSync(__dirname + '/index.js', 'utf8');   // the glue: judged, moved and paid by the district written on the HQ
  ok(/GHQ\.home\(dst\.hold, g\.id, g\.hq\.did\)/.test(src) && /h\.did \?\?= DSR\.oldAt\(/.test(src) && /GHQ\.home\(dst\.hold, g\.id, DSR\.at\(/.test(src), 'index.js keeps the district on the HQ itself, and moves it to another one the gang holds'); }
ok(S.nightKey(Date.parse('2026-12-08T22:00:00+07:00')) === '2026-12-08' && S.nightKey(Date.parse('2026-12-08T21:59:00+07:00')) === '2026-12-07', 'the night turns at 22:00 Thai time');
const pp = {}; ok(S.take(pp, 'd1', 150) === 150 && S.take(pp, 'd1', 100) === 50 && S.take(pp, 'd1', 5) === 0 && S.take(pp, 'd2', 5) === 5, `max ${DS.cap} a day each`);
const st = S.fresh(), alive = g => g !== 'dead';
S.add(st, 'market', 'a', 100); S.add(st, 'market', 'b', 80); S.add(st, 'bank', 'a', 90); S.add(st, 'lake', 'a', 70); S.add(st, 'lake', 'b', 60); S.add(st, 'fun', 'c', 10); S.add(st, 'square', 'dead', 500);
const ch = S.judge(st, alive);
ok(st.hold.market === 'a' && st.hold.bank === 'a' && st.hold.lake === 'b', 'most influence wins; max 2 districts a gang (lake goes to the next gang)');
ok(!st.hold.fun && !st.hold.square && ch.length === 3, `under ${DS.min} or a gone gang holds nothing`);
ok(st.pts.market.a === 50 && st.pts.fun.c === 5, 'influence halves each night');
st.pts = {}; S.judge(st, alive); ok(st.hold.market === 'a' && st.hold.lake === 'b', 'nobody strong enough: holders stay');
