'use strict';
// node server/misplay.test.js — moods, warm and cold, company on the way, cargo: played on an open field
const assert = require('node:assert/strict'), M = require('./misplay'), T = (n, f) => { f(); console.log('ok  ', n); };
const field = (x, y) => x > 0 && y > 0 && x < 80 && y < 80, wall = (x, y) => field(x, y) && !(Math.floor(x) === 20 && y < 60);
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
T('all together a mission pays at most 24% more, 10% less', () => { const m = {}; for (let i = 0; i < 20; i++) M.add(m, .08); assert.ok(Math.abs(m.bonus - .24) < 1e-9); for (let i = 0; i < 40; i++) M.add(m, -.04); assert.ok(Math.abs(m.bonus + .1) < 1e-9); });
T('talk: who reads people well is told a secret, who guesses badly is left standing', () => {
  let left = 0; for (let i = 0; i < 300; i++) {
    const c = { q: 'x', who: { kid: i % 2 } }; M.talk(c, 2, R); for (let k = 0; k < 2; k++) { const by = M.EMO[c.md.e].by; assert.equal(M.feel(c, by.indexOf(Math.max(...by)), R), ''); } assert.equal(M.feel(c, 0, R), null); assert.ok(M.talkEnd({}, c, R).say);
    const w = { q: 'x', who: {} }; M.talk(w, 2, R); for (let k = 0; k < 2; k++) { const by = M.EMO[w.md.e].by; if (M.feel(w, by.indexOf(Math.min(...by)), R) === 'leave') { left++; break; } }
  } assert.ok(left > 100); for (const e in M.EMO) assert.equal(M.EMO[e].by.filter(v => v >= 28).length, 1, e);
  assert.equal(M.talk({ q: 'ฮือๆ หาแม่ไม่เจอ', who: {} }, 1, R).md.e, 'sad'); assert.equal(M.feel({}, 1), null);
});
T('path goes round walls, footprints stop short of the find, false finds lie apart', () => {
  const p = M.path(5, 5, 40, 5, wall, 400); assert.ok(p.length > 100); p.forEach(([x, y], i) => { assert.ok(wall(x, y)); if (i) assert.equal(Math.abs(x - p[i - 1][0]) + Math.abs(y - p[i - 1][1]), 1); }); assert.deepEqual(M.path(5, 5, 40, 5, wall, 20), []);
  const near = []; for (let x = 30; x < 50; x++) for (let y = 30; y < 50; y++) near.push([x, y]); const c = { x: 40.5, y: 40.5, icon: '🔑' }; M.hide(c, { x: 10, y: 40 }, near, field, R); assert.equal(c.fk.length, 2); assert.ok(c.ft.length > 5 && c.ft.every(([x, y]) => Math.hypot(x - c.x, y - c.y) > 2)); assert.ok(M.seek(c, { x: c.fk[0][0], y: c.fk[0][1] })); assert.equal(M.seek(c, { x: c.fk[0][0], y: c.fk[0][1] }), '');
});
const walkOn = (name, help) => { const c = { who: { name, kid: /น้อง/.test(name), old: /ยาย/.test(name) }, label: '', fx: 5, fy: 40, to: { x: 60, y: 40 } }, a = { x: 6, y: 40 }, got = [], ks = []; let t = 0; for (; t < 200000 && c.fx < 59; t += 50) { const r = M.walk(c, a, .05, t, (x, y) => [x, y + 5], R); if (c.ev && !ks.includes(c.ev.k)) ks.push(c.ev.k); if (r === 'good' || r === 'late') got.push(r); if (r) { if (help && c.ev) { if (c.ev.m === 'fetch') { a.x += Math.sign(c.fx - a.x) * .1; a.y += Math.sign(c.fy - a.y) * .15; } if (t % 200 === 0) M.care(c, a); } } else { a.x = Math.min(60, c.fx + 1.5); a.y = c.fy; c.fx += .125; } } return { got, ks, t }; };
T('on the way: every kind can be helped in time, and goes on by itself when nobody helps', () => {
  for (const [n, k] of [['น้องภู', 'balloon'], ['ไอ้ตี๋ (ผู้ต้องสงสัย)', 'flee'], ['ยายบุญ', 'rest'], ['ลุงชัย (เมา)', 'sway']]) { const a = walkOn(n, 1); assert.deepEqual([a.got, a.ks], [['good', 'good'], [k]], n); const b = walkOn(n, 0); assert.equal(b.got.length, 2, n); assert.ok(b.t < 100000, n); }
});
const haul = (kind, stop, v = 3) => { const c = { x: 60, y: 40 }, a = { x: 5, y: 40 }, ev = []; M.load(c, a, kind, field, R); assert.ok(c.cg, kind); for (let t = 0; a.x < 59 && t < 200000; t += 50) { if (!stop(c.cg, a, t)) a.x += v * .05; const e = M.carry(c, a, .05, t, field); if (e) ev.push(e); } const m = {}; return { ...M.handOver(m, c), v: c.cg.v, ev, pay: m.play || 0 }; };
T('cargo: care pays, carelessness costs a little', () => {
  let rest = 0; const good = haul('frag', g => rest ? (rest = g.w > 20 ? 1 : 0) : (rest = g.w > 85 ? 1 : 0)), bad = haul('frag', () => 0); assert.equal(good.s, 2); assert.equal(good.ev.length, 0); assert.ok(bad.ev.length >= 3 && bad.s < 2, JSON.stringify(bad));
  assert.equal(haul('hot', () => 0).s, 2); assert.equal(haul('hot', (g, a, t) => t < 45000).s, 0);
  let seen = 0, safe = 0; for (let i = 0; i < 40; i++) { seen += haul('sly', () => 0).ev.length; const look = (g, a) => { const e = g.eyes.find(e => Math.abs(a.x - e.x) < M.EYE.r + 1.5), y = e ? e.y - Math.sin(e.b) * 2.6 - Math.cos(e.b) * 0 : 40, w = e && Math.abs(Math.cos(e.b)) > .8 ? 40 + M.EYE.r + 3 : y; a.y += Math.max(-.15, Math.min(.15, w - a.y)); return Math.abs(w - a.y) > .3; }; safe += haul('sly', look).ev.length; } assert.ok(seen > 15, 'seen ' + seen); assert.ok(safe < seen * .3, `careful ${safe} of ${seen}`);
});
T('every parcel word finds its kind', () => { assert.equal(M.cargoOf('rider', 'ส่งเค้ก', ''), 'frag'); assert.equal(M.cargoOf('chef', 'ส่งซุปให้พยาบาล', ''), 'hot'); assert.equal(M.cargoOf('police', 'ส่งหมายเรียกนายสมหมาย', ''), 'sly'); const { M: MM } = require('./missions'), n = {}; for (const car in MM) for (const m of MM[car]) for (const s of m[3]) if (s[0] === 'deliver') { const k = M.cargoOf(car, s[3], m[0]) || '-'; n[k] = (n[k] || 0) + 1; } console.log('     ', JSON.stringify(n)); assert.ok(n.frag > 10 && n.hot > 10 && n.sly > 10); });
{ const m = {}; assert.equal(M.hired(null, 9e9, m), ''); assert.equal(M.hired({ t: 0, s: 1 }, 1000, m), ''); assert.ok(M.hired({ t: 0, s: 1 }, 4e5, m)); assert.equal(m.bonus, .1); assert.ok(M.hired({ t: 0, s: .2 }, 4e5, m)); assert.equal(m.bonus, .1); console.log('ok   who you hired pays back later'); }
