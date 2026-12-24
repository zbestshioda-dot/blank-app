'use strict';
const A = require('assert'), L = require('./folklife'), D = require('./data'), REL = require('./relations'), fs = require('fs');
const desk = require('./deskfolk'), all = [...D.FOLK.town, ...D.FOLK.housing, ...desk], ids = new Set(all.map(p => p.id)), ST = new Set(D.STATIONS.map(s => s.id));
const seen = new Set();
for (const [id, days] of Object.entries(L.DAYS)) {
  A(ids.has(id), id); A.equal(days.length, 2);
  A.notDeepEqual(days[0], days[1], id + ': two different days');
  for (const d of days) {
    A.equal(JSON.stringify(d[0]), '[0,"home"]'); A.equal(d[d.length - 1][1], 'home'); seen.add(JSON.stringify(d));
    d.forEach((s, i) => {
      if (i) A(s[0] > d[i - 1][0], id + ' hours go up');
      if (s[1] === 'work') { const door = D.STATIONS.find(x => x.id === s[2]); A(door, id + ' ' + s[2]); }
      if (s[1] === 'hang') A(s[2].every(x => ST.has(x)));
      if (s[1] === 'visit') { A(ids.has(s[2]), s[2]); A((REL[id] || []).some(r => r.w === s[2]), id + ' does not know ' + s[2]); A(L.TALK[id + '>' + s[2]], 'no talk ' + id + '>' + s[2]); }
    });
  }
}
A.equal(seen.size, 16, 'nobody lives the same day');
A.equal(L.way({ area: 'town' }, { area: 'town' }), 'near'); A.equal(L.way({ area: 'r_x', room: 1 }, { area: 'town' }), 'out');
A.equal(L.way({ area: 'town' }, { area: 'r_x', room: 1, outArea: 'town' }), 'in'); A.equal(L.way({ area: 'housing' }, { area: 'r_x', room: 1, outArea: 'town' }), 'gate'); A.equal(L.way({ area: 'town' }, { area: 'housing' }), 'gate');
// 🕐 opening hours: a bed, medicine, food and fuel are there at any hour; everything else goes home (user 25 Dec)
for (const k of ['hospital', 'police', 'cstore', 'gas', 'condo', 'casino']) for (let h = 0; h < 24; h++) A(D.isOpen(k, h), k + ' is always open');
for (const [k, o] of Object.entries(D.HOURS)) A(o[1] - o[0] >= 14, k + ' is open most of the day');
for (const k of ['market', 'kitchen', 'office', 'school', 'warehouse', 'restaurant', 'inn', 'garage', 'gym1', 'gym', 'sweets', ...Object.values(D.DESK_OF)]) A(!D.isOpen(k, 3), k + ' sleeps at three');
for (const s of D.STATIONS) if (s.type === 'door' && s.house === undefined) { const r = D.ROOMS.find(r => r.id === s.to); if (r && D.HOURS[s.bld] && D.HOURS[r.rk]) A.deepEqual(D.HOURS[s.bld], D.HOURS[r.rk], s.bld + ': door and room keep the same hours'); }
A(D.HOURS.office[1] >= D.SHIFT.ot, 'the office is open through overtime');
// 🚪 everyone who works indoors has a door to sleep behind, with nothing tall in front of it; job givers of the places that never close sleep at three too
for (const s of D.STATIONS) if (s.type === 'staff') { const r = D.roomAt(s.x, s.y); if (r) A(r.nd, s.career + ' has no bed door'); }
for (const r of D.ROOMS) if (r.nd) { A(D.roomAt(...r.nd) === r, r.id + ': its door is in the room'); A(r.furniture.some(f => f[0] === 'n_door' && f[1] === r.nd[0])); }
for (const c of ['police', 'doctor', 'cashier', 'beggar', 'monk']) A(!D.isOpen(D.DESK_OF[c], 3) && D.isOpen(D.DESK_OF[c], 12), c);
A(D.isOpen('monks', 5), 'the monks are up for the alms round');
console.log('ok folklife');
