'use strict';
// node tools/townpass.test.js — 🎟️ the outfit and the pet of a town pass month: given once, never sold, kept, and other months unchanged
const assert = require('assert'), D = require('../server/data');
let day = '2027-01-05'; const said = [];
const P = require('../server/town_pass')({ addItem: (a, id, n) => { a.inv[id] = (a.inv[id] || 0) + n; }, dayKey: () => day, earn: (a, n) => { a.money += n; }, markMe() {}, money: String, now: () => Date.parse(day + 'T12:00:00+07:00'), payOn: () => 1, send: (a, m) => { a.view = m; }, sendRoster() {}, toast: (a, t) => said.push(t) });
const mk = o => ({ gems: 0, money: 0, inv: {}, pets: ['shiba'], outfits: ['thai'], gender: 'm', tpassP: day.slice(0, 7), tpass: { s: day.slice(0, 7), p: 1200, f: [], g: [] }, ...o });
for (const [m, id] of Object.entries(D.PASS.outfit)) assert(D.OUTFITS[id] && !D.OUTFITS[id].price && !D.OUTFITS[id].gems, `${m}: ${id} is not for sale`);
for (const [m, id] of Object.entries(D.PASS.pet)) assert(D.PETS[id]?.adm && !D.PETS[id].price && !D.PETS[id].gem && !D.PETS[id].space, `${m}: ${id} comes from the pass only`);
const a = mk(); P.passOp(a, { op: 'claim', n: 20, tr: 'g' });
assert.deepStrictEqual([a.pets, a.pet, a.gems, a.inv.petegg], [['shiba', 'luckygoat'], 'luckygoat', 20, 2]);
P.passOp(a, { op: 'claim', n: 20, tr: 'g' }); assert.strictEqual(a.pets.length, 2); assert.strictEqual(a.gems, 20);   // never twice
P.passOp(a, { op: 'claim', n: 30, tr: 'g' }); assert.deepStrictEqual([a.outfits, a.outfit, a.gems], [['thai', 'passjan'], 'passjan', 120]);
assert.strictEqual(a.view.premR[19].pet, 'luckygoat'); assert.strictEqual(a.view.of, 'passjan');
const own = mk({ pets: ['luckygoat'] }); P.passOp(own, { op: 'claim', n: 20, tr: 'g' }); assert.deepStrictEqual([own.pets, own.gems], [['luckygoat'], 120]);
const free = mk({ tpassP: '' }); P.passOp(free, { op: 'claim', n: 'all', tr: 'a' }); assert(!free.pets.includes('luckygoat') && !free.outfits.includes('passjan'));
const all = mk(); P.passOp(all, { op: 'claim', n: 'all', tr: 'a' }); assert(all.pets.includes('luckygoat') && all.outfits.includes('passjan') && all.tpass.g.length === 30);
day = '2026-12-31'; const dec = mk(); P.passOp(dec, { op: 'claim', n: 'all', tr: 'a' }); assert(!dec.pets.includes('luckygoat') && dec.outfits.includes('passdec')); assert(!dec.view.premR[19].pet);
assert(!D.PASS.prem.some(r => r.pet), 'the shared list is never changed');
console.log('townpass ok');
