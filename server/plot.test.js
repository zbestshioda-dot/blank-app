'use strict';
// node server/plot.test.js: 🃏 every way through the seven parts, one part a day, places and people that exist
const A = require('node:assert/strict'), P = require('./plot'), S = require('./storyscene'), D = require('./data');
const ST = Object.fromEntries(D.STATIONS.map(s => [s.id, s])), folk = new Set(require('./deskfolk').map(f => f.id)), FS = require('node:fs'), path = require('node:path');
// every line that can be said: a speaker that lives in town, a picture that is there
const all = v => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(all) : v && typeof v === 'object' ? Object.values(v).flatMap(all) : [];
for (const p of P.PARTS) for (const l of [p.a, p.b, p.end, ...[p.ca, p.cb].filter(Boolean).flatMap(c => [c.then || [], ...c.o.map(o => o.l)])].flatMap(L => L.flatMap(x => typeof x === 'string' ? [x] : x.l))) {
  const w = l.match(/^@(\w+):/)?.[1]; if (w) A(folk.has(w), w); if (l[0] === '~') A(FS.existsSync(path.join(__dirname, '../public/assets', l.includes('/') ? l.slice(1) + '.webp' : 'ms/' + l.slice(1) + '.webp')), l); if (l[0] !== '~') A(l.length < 125, l);
}
for (const p of P.PARTS) for (const k of all(p.at)) A(ST[k], 'no such place ' + k);
const ids = P.PARTS.flatMap(p => [p.ca, p.cb].filter(Boolean).flatMap(c => c.o.map(o => o.id))); A.equal(new Set(ids).size, ids.length); A.deepEqual(Object.keys(P.ENDS), P.PARTS[5].cb.o.map(o => o.id));
// walks through with a rule for the answers; gives what was read
function play(choose, s = P.fresh(), day = 100) {
  let out = [], pay = 0;
  while (!P.over(s)) {
    A.equal(P.locked(s, day), false); const d = s.d;
    for (let i = 0; i < 2; i++) { const q = P.scene(s, x => x); A(q.lines.length); A(q.lines.every(l => l.bg)); out.push(...q.lines); if (q.opts) A.equal(P.next(s, 'nonsense', day, x => x), null); const r = P.next(s, q.opts && choose(q.opts, s), day, x => x); A(r); out.push(...r.lines); if (!i) { const v = P.view(s, day); A(ST[v.at] && v.go, d + ' has no place'); } else { A.equal(r.done, d + 1); pay += r.pay?.money || 0; } }
    if (!P.over(s) && !s.n) { A.equal(P.locked(s, day), true, 'one part a day'); A.equal(P.view(s, day).ts[s.d], '', 'the next title stays a secret'); } day++;
  }
  return { s, text: out.map(l => l.x).join('\n'), pay, day };
}
const ends = new Set();
for (let n = 0; n < 60; n++) { let k = n; const r = play(o => { const x = o[k % o.length]; k = k * 7 + 3; return x.id; }); ends.add(P.view(r.s, 0).end); A.equal(r.pay, 6 * P.PAY.money + P.LAST.money); A(!/undefined/.test(r.text)); }
A.deepEqual([...ends].sort(), Object.keys(P.ENDS).sort());
const at = id => play(o => (o.find(x => x.id === id) || o[0]).id);
A.match(at('w_chai').text, /ไม่มีของครับเฮีย/); A.doesNotMatch(at('w_chai').text, /ถูกรื้อทั้งแถว/); A.match(at('w_ann').text, /ถูกรื้อทั้งแถว/); A.match(at('k_swap').text, /แกงเลียง/); A.doesNotMatch(at('k_swap').text, /สิบสองหม้อ/); A.match(at('j_det').text, /ผมเชื่อคุณ/);
// watching again, starting over: nothing is paid twice, the endings stay
const g = at('k_give').s; A.match(P.replay(g, 6, x => x).lines.map(l => l.x).join(), /สิบสองหม้อ/); A.equal(P.replay(g, 7, x => x), null); A(P.again(g)); const two = play(o => o.at(-1).id, g); A.equal(two.pay, 0); A.equal(Object.keys(two.s.e).length, 2);
const h = P.fresh(); A.equal(P.replay(h, 0, x => x), null); A.equal(P.again(h), null);
console.log('ok   แผนซ้อนแผน: every way through, three endings, one part a day');
