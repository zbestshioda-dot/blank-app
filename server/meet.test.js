'use strict';
// node server/meet.test.js: 📅 appointments: asked today, there from tomorrow and never too late, one thing together, everybody in turn
const A = require('node:assert/strict'), M = require('./meet'), D = require('./data'), fs = require('node:fs'), path = require('node:path');
const ST = Object.fromEntries(D.STATIONS.map(s => [s.id, s])), src = fs.readdirSync(__dirname).filter(f => /^(act|town)_.*\.js$/.test(f)).map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
for (const [f, m] of Object.entries(M.MEETS)) {
  A(Object.values(D.FOLK).flat().some(q => q.id === f), f); A(ST[m.at], m.at); A(D.ITEMS[m.it], m.it); A(fs.existsSync(path.join(__dirname, '../public/assets', m.bg.includes('/') ? m.bg + '.webp' : 'ms/' + m.bg + '.webp')), m.bg); A.equal(m.c.length, 3);
  A(m.ev.startsWith('q.') ? src.includes(`quest(a, '${m.ev.slice(2)}'`) : src.includes(`nxEv(a, '${m.ev}')`), 'nothing says ' + m.ev); for (const c of m.c) A(c.length >= 3 && typeof c.at(-1) === 'string' && c.every(x => String(x).length < 95));
}
const all = () => true; let s = M.take(undefined, 'dam', 10); A.equal(M.due(s, 10), false); A.equal(M.due(s, 11), true); A.equal(M.due(s, 40), true, 'never too late'); A.equal(M.take(s, 'joe', 10), null, 'one at a time'); A.equal(M.take({}, 'nobody', 1), null);
A.equal(M.ev(s, 'q.fish'), null, 'not met yet'); s.st = 1; A.equal(M.ev(s, 'q.eat'), null); const first = M.lines(s, x => x); A.equal(first[1].me, 1); const r = M.ev(s, 'q.fish'); A.equal(r.f, 'dam'); A.equal(r.gems, 0); A.equal(s.f, ''); A.equal(M.due(s, 99), false);
const met = []; let f = 'dam', gems = 0; for (let i = 0; i < 23; i++) { f = M.who(s, all, f); met.push(f); s = M.take(s, f, 11 + i); s.st = 1; const q = M.ev(s, M.MEETS[f].ev); gems += q.gems; }
A.deepEqual([...met.slice(0, 7), 'dam'].sort(), [...M.IDS].sort(), 'everybody once before anybody twice'); A.equal(gems, 8 * M.GEMS); A.equal(Object.values(s.n).every(n => n === 3), true);
A.equal(M.who(s, q => q !== 'dam' && q !== 'joe', 'may') === 'may', false); A(!['dam', 'joe'].includes(M.who({}, q => q !== 'dam' && q !== 'joe'))); A.equal(M.who({}, () => false), '');
A.notEqual(M.lines({ f: 'dam', n: { dam: 1 } }, x => x)[0].x, first[0].x, 'another talk the next time');
{   // the window that asks gets the whole person, never only their id (it said "undefined" for everybody, 31 Dec)
  const out = [], T = require('./town_meet')({ ST, FOLK_DEF: Object.fromEntries(Object.values(D.FOLK).flat().map(q => [q.id, q])), areaId: () => 'town', now: () => Date.UTC(2027, 0, 5), send: (a, m) => out.push(m), toast() { } }), a = { ws: 1 };
  T.meetAsk(a, 'dam', 1); const m = out.at(-1); A.equal(m.pop, 1); A.equal(m.nx.f, 'dam'); A(m.nx.n && m.nx.ask && m.nx.pl && m.nx.at.x); T.meetOp(a, { op: 'yes', f: 'dam' }); A.equal(out.at(-1).cur.f, 'dam'); A.equal(out.at(-1).nx, null);
}
console.log('ok   พรุ่งนี้มีนัด: places, words, turns, pay');
