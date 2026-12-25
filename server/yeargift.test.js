'use strict';
// node server/yeargift.test.js
const assert = require('assert'), fs = require('fs'), Y = require('./yeargift'), D = require('./data');
const T = Y.END - 864e5, g = Y.gift();
assert.ok(Y.due({ login: 'a' }, T)); assert.ok(!Y.due({ login: 'a', yg: 1 }, T), 'one letter only'); assert.ok(!Y.due({ login: 'a' }, Y.END), 'not after the new year'); assert.ok(!Y.due({ login: '__meta' }, T)); assert.ok(!Y.due({}, T));
for (const k of Y.PICKS) { assert.deepStrictEqual(Y.claim(g, k, T), { outfit: k }); assert.ok(/ไม่มีขาย/.test(D.OUTFITS[k].how) && !D.OUTFITS[k].price && !D.OUTFITS[k].gems, k + ' is never sold'); for (const p of ['', 'f']) assert.ok(fs.existsSync(`${__dirname}/../public/assets/pchar/${p}${k}.webp`)); }
for (const bad of [undefined, null, 'admin', 'santa', ['mnew'], {}, '__proto__']) assert.ok(Y.claim(g, bad, T).why && !Y.claim(g, bad, T).outfit);
assert.ok(Y.claim(g, undefined, T).old, 'a page from before the letter had a window loads itself again'); for (const p of [null, 'admin', 'mnew']) assert.ok(!Y.claim(g, p, T).old);
assert.ok(Y.claim(g, 'mnew', Y.END).why, 'too late'); assert.ok(Y.claim(g, 'mnew', Y.END - 1).outfit);
// the glue: the flag is saved, a claim is checked before the letter counts as opened, and "take all" leaves it alone
const s = fs.readFileSync(__dirname + '/index.js', 'utf8'), m = s.slice(s.indexOf('function mailClaim'), s.indexOf('function santaGift'));
assert.ok(/const SAVE_KEYS = \[[^\]]*'yg'/.test(s)); assert.ok(m.indexOf('YGIFT.claim') > 0 && m.indexOf('YGIFT.claim') < m.indexOf('x.got = 1'));
assert.ok(/yg: a\.yg/.test(s), 'starting over does not send a second letter');
assert.ok(/mlAll\(\).*mlPk/.test(fs.readFileSync(__dirname + '/../public/mailview.js', 'utf8')));
assert.ok(/isAdmin\(a\)\) for .*o\.adm \|\| YGIFT\.PICKS\.includes\(id\)/.test(s), 'admins get all three at login (user, 25 Dec)');
{ const P = JSON.parse(fs.readFileSync(__dirname + '/../public/assets/pchar/index.json', 'utf8')), src = fs.readFileSync(__dirname + '/../tools/build_newchar.py', 'utf8'), F = [...src.match(/^FLAG = dict\(([\s\S]*?)\)/m)[1].matchAll(/(\w+)='[MO]'/g)].map(m => m[1]), H = src.match(/^HEAD = dict\(.*$/m)[0]; assert.ok(P.h === 120 && F.length > 25); for (const k of F) assert.ok(new RegExp('\\b' + k + '\\b').test(H), k + ': no hair over the head, so it needs a bigger one to be as tall as the others (HEAD in tools/build_newchar.py; user, 25 Dec)'); }
console.log('yeargift ok');
