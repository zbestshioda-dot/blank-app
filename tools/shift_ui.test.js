'use strict';
// 🕒 the page side of a work shift: node tools/shift_ui.test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), R = f => path.join(__dirname, '..', f), read = f => fs.readFileSync(R(f), 'utf8');
const S = require('../server/shift'), D = require('../server/data'), all = require('./client_src.js').src(), at = JSON.parse(read('public/assets/shift/shift.json')), srv = require('./server_src').src();
const file = { police: 'shiftpolice', chef: 'shiftchef', mech: 'shiftmech', doctor: 'shiftdoctor', cashier: 'shiftcashier', bartender: 'shiftbartender', teacher: 'shiftteacher', detective: 'shiftdetective', rider: 'shiftrider', rancher: 'shiftrancher', photographer: 'shiftphotographer', merchant: 'shiftmerchant', undertaker: 'shiftundertaker', courier: 'shiftcourier', office: 'shiftoffice', beggar: 'shiftbeggar', thug: 'shiftthug', templeboy: 'shifttempleboy', monk: 'shiftmonk', brahmin: 'shiftbrahmin', shaman: 'shiftshaman' }, src = Object.fromEntries(Object.entries(file).map(([k, f]) => [k, read(`public/${f}.js`)])), frame = read('public/shift.js');
// every picture that is asked for is there, and no sheet is too heavy for a phone
for (const f of ['ui', ...Object.keys(S.CAR), ...Object.keys(S.CAR).map(k => k + '_bg')]) { const p = R(`public/assets/shift/${f}.webp`); assert(fs.existsSync(p), f + ': python3 tools/cut_shift.py'); assert(fs.statSync(p).size < 160e3, f + ' is too heavy'); }
const used = [...(frame + Object.values(src).join('')).matchAll(/(?:sftPic|sftDraw)\((?:x, )?'(\w+)'/g)].map(m => m[1]); assert(used.length > 9); for (const n of [...used, ...Object.values(src).flatMap(t => [...t.matchAll(/^ {2}(?:how|up): \[(.*)\],$/gm)].flatMap(m => [...m[1].matchAll(/\['(\w+)', '/g)].map(q => q[1])))]) assert(at[n], n + ' is not on a sheet');
// the page knows every answer the server may ask for
const ev = (t, n) => new Function(t.match(new RegExp(`const ${n} = [\\s\\S]*?\\n?[\\]}];`))[0].replace(/, sp\w+ = .*$/m, ';') + `return ${n};`)();
const P = ev(src.mech, 'SM_P'), M = ev(src.doctor, 'SD_M'), X = ev(src.doctor, 'SD_X'), W = new Function(src.doctor.match(/const SD_W = \{[\s\S]*?\};/)[0] + 'return SD_W;')();
for (let i = 0; i < 25; i++) {
  for (const c of Object.values(S.plan('mech', 1, 0, D.RECIPES).L)) { for (const p of c.a.split('+')) assert(P[p]?.[2][c.y] && at[p], p); assert(fs.existsSync(R(`public/assets/bld/w_${c.car}_s.webp`)), c.car); }
  for (const c of Object.values(S.plan('doctor', 1, 0, D.RECIPES).L)) assert(M[c.a] && X[c.a]?.length === 2 && W[c.w], c.a + ' ' + c.w);
  const { X: Q } = S.plan('chef', 1, 0, D.RECIPES); for (const d of Q.menu) assert(at[d.by] && d.in.every(x => D.ITEMS[x]), d.id);
  for (const [id, c] of Object.entries(S.plan('mech', 1, 0, D.RECIPES).L)) if (id < 100) assert(['tyre', 'batt', 'oil', 'bulb'].includes(c.a), 'the first step only breaks what is on the bench');
}
// 🧾🍸👩‍🏫 the second set: every note, glass, ingredient, toy and question the server may send is known here
for (const c of S.CASH) assert(at[(src.cashier.match(new RegExp(`${c}: '(\\w+)'`)) || [])[1]], c); for (const id of [...Object.keys(S.GOODS), ...S.WEIGH]) assert(D.ITEMS[id], id);
{ const G = ev(src.bartender, 'BX_G'), B = ev(src.bartender, 'BX_M'), Q = new Function(src.teacher.match(/const CR_ASK = \[[\s\S]*?\]\];/)[0] + 'return CR_ASK;')();
  for (const g of S.GLASS) assert(G[g] && at[g], g); for (const m of S.MIX) assert(B[m]?.[1].length === 2 && at[m], m); for (const t of S.TOYS) assert(at[t], t); assert.strictEqual(Q.length, S.ASK); for (const q of Q) assert.strictEqual(new Set(q).size, 4, q[0]); }
// 🔍🛵🐄 the third set: every piece of evidence, food, house and animal is known here
{ const E = ev(src.detective, 'DT_E'); for (const e of S.EVID) assert(at[e] && E[e][1].length === 3 && E[e][2].length === 3, e); for (const f of S.FOOD) assert(at[f] && src.rider.includes(`${f}: '`), f);
  for (const h of S.HOUSE) { const p = src.rider.match(new RegExp(`${h}: \\['(\\w+)'`))[1]; assert(fs.existsSync(R(`public/assets/bld/${p}.webp`)), p); } for (const n of src.rider.match(/RD_CAR = \[(.*?)\]/)[1].match(/\w+/g)) assert(fs.existsSync(R(`public/assets/bld/${n}.webp`)), n);
  for (const a of S.HERD) assert(src.rancher.includes(`${a}: { v:`), a); }
// 📷💰⚱️ the fourth set: props with three lines, things with four places, the same money off as the server, ghosts and what they want
{ const W = ev(src.photographer, 'PH_W'), U = ev(src.undertaker, 'UT_G'), T = new Function(src.merchant.match(/const MC_T = \{[\s\S]*?\]\] \};/)[0] + 'return MC_T;')(), M = new Function(src.merchant.match(/const MC_M = .*/)[0] + 'return MC_M;')();
  for (const p of S.PROP) assert(at[p] && W[p][1].length === 3, p); for (const t in S.OLD) assert(at[t] && T[t][1].length === 4, t); for (const m in S.OFF) assert(at[m] && M[m][1] === S.OFF[m], m); assert(at.peel && at.pcat && at.pball && at.pup && at.pdown && at.coffin && at.bcat && at.candle0); for (const g of S.GIFT) assert(at[g] && U[g].length === 2, g); for (const g of [...S.GHOST, 'ggrump']) assert(at[g] && src.undertaker.includes(`${g}: `), g); }
// 📦💼🎸 the fifth set: every parcel has its size, four keys, four tunes; a full van of 25 can be packed
{ const Z = ev(src.courier, 'CO_S'); for (const p of S.PARCEL) assert(at[p] && Z[p], p); assert(at.pfrag); const B = new Function(src.beggar.match(/const BG_T = \{.*?\] \}/)[0] + ';return BG_T;')(); for (const t of S.TUNE) assert(at[t] && B[t].length === 2, t); assert(['doc', 'folder', 'chart', 'mug', 'mugx', 'tel', 'telx', 'cat', 'chips', 'mirror', 'zmask', 'hat0', 'hat1', 'hat2', 'hat3', 'pup0', 'pup1', 'brolly', 'gcoin'].every(n => at[n])); assert(src.courier.includes(`ph * 100 + ${S.VAN} + `)); }
// 😎🧹🙏 the sixth set
for (const t of S.TELL) assert(at[src.thug.match(new RegExp(`${t}: \\['(\\w+)'`))[1]], t); assert(src.thug.includes(`idx[g.ph] < ${S.WIN}`)); for (const b of S.BELL) assert(at[b] && src.monk.includes(`${b}: [`), b); assert(src.monk.includes('MK_B = 620'), 'server/shift.test.js counts with the same beat');
assert(['arm0', 'arm1', 'palm', 'fist', 'dizzy', 'pile0', 'pile1', 'pile2', 'leaf0', 'leaf1', 'bodhi', 'doga', 'dogb', 'hen', 'mcand0', 'mcand1', 'lotus0', 'lotus1'].every(n => at[n]));
// 🔱🧿 the two secret jobs: every figure can be drawn, every brew has a colour, a name and what goes in
for (const f of Object.keys(S.SHAPE)) assert(src.brahmin.includes(`    ${f}: `), f); assert(src.brahmin.includes(`idx[g.ph] < ${S.CALM}`) && src.brahmin.includes(`nq = ${S.CALM}`));
{ const C = ev(src.shaman, 'SM_CO'), I = ev(src.shaman, 'SM_IN'); for (const b of S.BREW) assert(C[b]?.length === 2 && b.split('+').every(i => at[I[i][0]]), b); assert.strictEqual(new Set(Object.values(C).map(c => c[1])).size, Object.keys(C).length); for (const s of S.SPOOK) assert(at[s], s); }
assert(['bhand', 'point', 'gust', 'conch', 'thread', 'hwater', 'baisri', 'spb', 'spo', 'spg', 'spw', 'cauld', 'ladle', 'puffg', 'vial'].every(n => at[n]));
for (const k of Object.keys(file)) assert(all.includes(`SFTK.${k} = {`), k + ' is not joined into game.js');
for (const k of Object.keys(file)) assert.equal(all.split(`SFTK.${k} = {`)[1].split('\nSFTK.')[0].split('\n};')[0].match(/(?:^|[ ,{])say(?=: '|\([a-z, ]*\) \{)/gm)?.length, 1, k + ': one say, the words on its card (a function of that name showed its code there, 28 Dec)');
assert(!/idx\[ph\] < \d/.test(frame), 'the queue ends when the server says so, not at a number of its own');
for (const i of S.ILLEGAL) assert(at[i] && src.police.includes(`'${i}'`), i);
for (const k of Object.keys(S.CAR)) { const n = src[k].match(/^ {2}up: \[(.*)\],$/m)[1].match(/\['/g).length; assert.strictEqual(n, S.UP.length, k + ' needs a name for every helper'); }
// wired: message both ways, the three ways in, a save field of its own, closed windows stop the shift, the work is still paid when the page goes away
for (const q of ["case 'sh': sftMsg(m)", 'sftGo(n.career)', '${sftBox(c)}', "return sftBox(car)", 'if (SFT.cur) sftStop()', "!$('#mg.sftW')"]) assert(all.includes(q), q);
for (const q of ['stallClose(a, true); shiftEnd(a); }', "LED_T = { sh: '", "SAVE_KEYS = ['shift'", 'wsh: {']) assert(srv.includes(q), q); assert(read('server/cmd_jobs.js').includes('sh: (a, m) => shiftAct(a, m)'));
assert(!/#mgBody/.test(frame), 'the shift has its own box');
console.log('ok shift ui');
