'use strict';
// node tools/careergames.test.js — the 22 mission games of seven jobs: every step finds its game, every puzzle can be solved
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const F = require('../server/misfun'), { M } = require('../server/missions'), src = ['careergames.js', 'careergames2.js'].map(f => fs.readFileSync(path.join(R, 'public', f), 'utf8').replace("'use strict';", '')).join('\n');
const X = new Function('performance', src + '\nreturn { CGM, cgPipe, cgFlow, cgTurn, cgHam, cgLatin, cgLOk, cgScale, cgCut, CG_W };')(performance);
const T = (n, f) => { try { f(); console.log('ok  ', n); } catch (e) { console.log('FAIL', n, '\n', e.message); process.exitCode = 1; } };
const used = new Set();
T('every work step of every job opens a game that exists', () => {
  const old = new Set([...fs.readFileSync(path.join(R, 'public/missions.js'), 'utf8').match(/const mk = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map(m => m[1]).concat('tap', 'cook'));
  for (const car of Object.keys(M).filter(c => c !== 'photographer')) for (const m of M[car]) for (const s of m[3]) if (s[0] === 'work') for (let i = 0; i < 9; i++) {
    const spec = F.miniSpec(car, () => i / 9, { icon: s[3] }), g = spec.pub.g; assert.ok(X.CGM[g] || old.has(g), `${car} ${m[0]} ${s[3]}: ${g}`);
    if (X.CGM[g]) { used.add(g); assert.equal(F.miniScore(spec, { in: .7 }, 9000), .7); assert.equal(F.miniScore(spec, { in: 7 }, 9000), 1); assert.equal(F.miniScore(spec, { in: 1 }, 900), null); }
  }
});
T('all 22 games are met on some mission', () => assert.deepEqual(Object.keys(X.CGM).filter(g => !used.has(g)), []));
T('no mission is only walking and talking: each has a game or a chase', () => { for (const car in M) for (const m of M[car]) assert.ok(m[3].some(s => s[0] === 'work' || s[0] === 'chase'), `${car} ${m[0]}`); });
T('pipes: the way through is there, never open at the start', () => { for (let i = 0; i < 400; i++) { const p = X.cgPipe(); assert.equal(X.cgFlow(p.sol.map((v, k) => v || p.m[k]), p.a).out, p.out); assert.ok(X.cgFlow(p.m, p.a).out < 0); p.sol.forEach((s, k) => { let m = p.m[k], ok = !s; for (let j = 0; j < 4; j++) { ok ||= m === s; m = X.cgTurn(m); } assert.ok(ok); }); } });
T('candles: one line through them all', () => { for (const [w, h] of [[3, 3], [5, 3]]) for (let i = 0; i < 60; i++) { const p = X.cgHam(w, h); assert.equal(new Set(p).size, w * h); for (let k = 1; k < p.length; k++) assert.equal(Math.abs(p[k] % w - p[k - 1] % w) + Math.abs(Math.floor(p[k] / w) - Math.floor(p[k - 1] / w)), 1); } });
T('pill box and scale can be solved', () => { for (let i = 0; i < 200; i++) { assert.ok(X.cgLOk(X.cgLatin().sol)); const s = X.cgScale(i % 3); assert.ok(Array.from({ length: 32 }, (_, m) => s.W.reduce((t, w, k) => t + (m >> k & 1 ? w : 0), 0)).includes(s.load)); } });
T('spelling: letters keep their marks, words fit, pictures exist', () => { const at = JSON.parse(fs.readFileSync(path.join(R, 'public/assets/shift/shift.json'))); for (const [n, w] of X.CG_W) { assert.ok(at[n], n); const c = X.cgCut(w); assert.equal(c.join(''), w); assert.ok(c.length < 9 && c.every(q => !/^[ัำ-ฺ็-๎]/.test(q)), w); } for (const n of new Set([...src.matchAll(/stFit\(x, '(\w+)'/g)].map(m => m[1]))) assert.ok(at[n], n); });
