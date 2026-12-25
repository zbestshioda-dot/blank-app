'use strict';
// node server/yeargift.test.js
const assert = require('assert'), fs = require('fs'), Y = require('./yeargift'), D = require('./data');
const T = Y.END - 864e5, g = Y.gift();
assert.ok(Y.due({ login: 'a' }, T)); assert.ok(!Y.due({ login: 'a', yg: 1 }, T), 'one letter only'); assert.ok(!Y.due({ login: 'a' }, Y.END), 'not after the new year'); assert.ok(!Y.due({ login: '__meta' }, T)); assert.ok(!Y.due({}, T));
for (const k of Y.PICKS) { assert.deepStrictEqual(Y.claim(g, k, T), { outfit: k }); assert.ok(/ไม่มีขาย/.test(D.OUTFITS[k].how) && !D.OUTFITS[k].price && !D.OUTFITS[k].gems, k + ' is never sold'); for (const p of ['', 'f']) assert.ok(fs.existsSync(`${__dirname}/../public/assets/pchar/${p}${k}.webp`)); }
for (const bad of [undefined, null, 'admin', 'santa', ['mnew'], {}, '__proto__']) assert.ok(Y.claim(g, bad, T).why && !Y.claim(g, bad, T).outfit);
assert.ok(Y.claim(g, 'mnew', Y.END).why, 'too late'); assert.ok(Y.claim(g, 'mnew', Y.END - 1).outfit);
// the glue: the flag is saved, a claim is checked before the letter counts as opened, and "take all" leaves it alone
const s = fs.readFileSync(__dirname + '/index.js', 'utf8'), m = s.slice(s.indexOf('function mailClaim'), s.indexOf('function santaGift'));
assert.ok(/const SAVE_KEYS = \[[^\]]*'yg'/.test(s)); assert.ok(m.indexOf('YGIFT.claim') > 0 && m.indexOf('YGIFT.claim') < m.indexOf('x.got = 1'));
assert.ok(/yg: a\.yg/.test(s), 'starting over does not send a second letter');
assert.ok(/mlAll\(\).*mlPk/.test(fs.readFileSync(__dirname + '/../public/mailview.js', 'utf8')));
assert.ok(/isAdmin\(a\)\) for .*o\.adm \|\| YGIFT\.PICKS\.includes\(id\)/.test(s), 'admins get all three at login (user, 25 Dec)');
{ const K = JSON.parse(/BIG_K = (\{[^}]*\})/.exec(fs.readFileSync(__dirname + '/../public/vehicles.js', 'utf8'))[1].replace(/(\w+):/g, '"$1":')); for (const k of Y.PICKS) assert.ok(K[k] >= 1.15, k + ' as tall as everyone else (user, 25 Dec)'); }
console.log('yeargift ok');
