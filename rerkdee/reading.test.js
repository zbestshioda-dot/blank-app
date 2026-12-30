// node reading.test.js: no sentence is missing, and every chart gets a whole reading that says nothing the chart does not. No packages.
const { read, T, FORCE, LUCK, SLOW } = require('./reading'), D = require('./data'), { stars, lagna } = require('./suriya'), assert = require('assert'), sg = x => Math.floor(x / 30) % 12;
assert.equal(T.length, D.TOPIC.length); let n = 0; const all = new Set(), one = s => { assert(typeof s === 'string' && s.length > 8 && s === s.trim() && !/[—–!]|\p{Extended_Pictographic}|undefined|  /u.test(s), s); assert(!all.has(s), 'twice: ' + s); all.add(s); n++; };
for (const t of T) { for (const [k, len] of [['rule', 12], ['plus', 10], ['minus', 10], ['pass', 3], ['over', 3]]) { assert.equal(t[k].length, len, k); t[k].forEach(one); } }
[...Object.values(FORCE), ...Object.values(LUCK)].forEach(one); assert.deepEqual(Object.keys(FORCE).sort(), Object.keys(D.RANK).sort()); for (const k in LUCK) assert(D.TAKSA.includes(k));
for (const s of all) assert(!/ตาย|เสียชีวิต|รวยแน่|แน่นอนว่า|รักษา(โรค|หาย)|เป็นโรค|มะเร็ง/.test(s), s);   // no doom, no promises, no diagnosis
const rows = SLOW.map((p, i) => ({ p, seg: [{ s: i, from: 0, to: 300 }, { s: (i + 5) % 12, from: 300, to: 303 }, { s: (i + 1) % 12, from: 303, to: 730 }] })), used = new Set();
for (let i = 0; i < 3000; i++) {
  const t = Date.UTC(1940, 0, 1) + i * 864e5 * 10.37, c = { up: sg(lagna(t, 13.75, 100.5)), at: stars(t).map(sg), day: D.birthDay(t) };
  D.TOPIC.forEach(([, h], k) => {
    const r = read(c, rows, k), s = (c.up + h) % 12, inn = c.at.map((x, p) => p).filter(p => c.at[p] === s), said = [...r.plus, ...r.minus].map(x => x.p);
    assert.equal(r.own, D.LORD[s]); assert.equal(r.oh, (c.at[r.own] - c.up + 12) % 12); assert(r.main && r.plus.length && r.minus.length);
    for (const p of [r.own, ...inn]) assert(said.includes(p), 'every planet of the matter is read'); if (new Set(said).size > 3) assert.equal(new Set(said).size, said.length, 'one side each'); for (const l of [r.plus, r.minus]) assert.equal(new Set(l.map(x => x.p)).size, l.length); if (new Set(said).size > 1) assert(r.plus.length > 1 && r.minus.length > 1);
    for (const x of [...r.plus, ...r.minus]) { assert(x.text && !/undefined|false/.test(x.why)); assert.equal(x.why.includes('อยู่ในภพ'), inn.includes(x.p)); for (const q of Object.keys(D.RANK)) assert.equal(x.why.split(' เป็น').slice(1).join().split(' และ').includes(q), D.rank(x.p, c.at[x.p]).includes(q), x.why); }
    for (const w of r.when) { const g = rows.find(o => o.p === w.p).seg; for (const [a, b] of w.spans) { const e = g.find(o => o.from === a && o.to === b); assert(b - a >= 7 && (e.s === s || e.s === c.at[r.own])); } }
    [r.main, ...r.plus.map(x => x.text), ...r.minus.map(x => x.text)].forEach(x => used.add(x)); assert.deepEqual(read(c, rows, k), r);
  });
}
console.log(`ok: ${n} sentences, ${used.size} met in 3000 charts`);
