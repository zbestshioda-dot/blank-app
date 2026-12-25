'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), S = require('./study'), D = require('./data'), L = D.LICENSES;
// every course has its own game for every class, all of them different
for (const [id, l] of Object.entries(L)) if (l.classes) assert.equal(S.GAMES[id].length, l.classes, id);
const all = Object.values(S.GAMES).flat(); assert.equal(new Set(all).size, 13);
assert.equal(S.game('hs', 0), 'rocket'); assert.equal(S.game('degree', 5), 'slides'); assert.equal(S.game('nope', 0), '');
{ // the class that is running
  const a = { enrolled: 'hs', classes: 1 }, r = S.open('hs', 1, 1000); assert.equal(r.g, 'citymap');
  assert.equal(S.wrong(null, a, 5000), 'none'); assert.equal(S.wrong(r, a, 5000), ''); assert.equal(S.wrong(r, { ...a, classes: 2 }, 5000), 'old'); assert.equal(S.wrong(r, { enrolled: 'degree', classes: 1 }, 5000), 'old'); assert.equal(S.wrong(r, a, 1000 + S.LONG + 1), 'late'); }
{ // a bad game still gives the whole class
  const r = S.open('hs', 0, 0), base = 10; assert.deepEqual(S.result(r, 0, 60e3, base), { stars: 1, base, parts: [], xp: 10 });
  assert.equal(S.result(r, 1, 60e3, base).xp, 13); assert.equal(S.result(r, 99, 60e3, base).xp, 13); assert.equal(S.result(r, 'x', 60e3, base).xp, 10); assert.equal(S.result(r, 1, 100, base).xp, 10);   // (ended the moment it began: no extra)
  const f = S.result(r, .5, 60e3, base, { friends: 1, others: 1, teach: 1, half: .8 }); assert.equal(f.stars, 2); assert.deepEqual(f.parts.map(p => p[0]), ['star', 'mate', 'teach', 'half']); assert.equal(f.xp, 21);
  assert.equal(S.mateUp(9, 9), .3); assert.equal(S.mateUp(0, 0), 0); }
for (const id of Object.keys(S.GAMES)) for (let i = 0; i < 40; i++) { const [q, k] = S.ask(D.QUIZ, id); assert.equal(q.o.length, 4); assert.equal(D.QUIZ.find(z => z.q === q.q).o[0], q.o[k.ans]); }
// the page has every game, each with its lesson, and the server's part no longer pays for sitting still
const read = f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8'), src = ['classgames.js', 'classgames2.js', 'classgames3.js'].map(read).join('\n'), room = read('classroom.js');
for (const g of all) { assert.ok(src.includes(`CGS.${g} = `), g + ' is drawn'); assert.ok(new RegExp(`\\n  ${g}: \\[`).test(room), g + ' has a lesson'); }
console.log('study.js ok');
