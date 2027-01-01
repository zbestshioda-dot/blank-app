'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const HM = require('../server/homes');
const src = require('./server_src').src();
const cmds = fs.readFileSync(require.resolve('../server/cmd_home'), 'utf8');
const ui = fs.readFileSync(require.resolve('../public/couple'), 'utf8');
function block(s, first, last) {
  const i = s.indexOf(first), j = s.indexOf(last, i + 1);
  assert(i >= 0 && j > i);
  return s.slice(i, j);
}
const owner = { login: 'host', id: 7, name: 'Oak', area: 'yard0' };
const guest = { login: 'visitor', id: 9, created: 1, area: 'yard0' };
const accounts = new Map([['host', owner], ['visitor', guest]]);
const messages = [];
const ctx = {
  HU: { lvOf: () => 1 }, D: { HOME_LV: [] }, faceOf: () => null,
  HM, accounts, town: { people: () => [...accounts.values()] }, online: new Map(), houses: [owner], PLOT_AREAS: [new Set(['yard0'])],
  plotByArea: new Map([['yard0', 0]]), areaId: a => a.area, hidden: a => a.hidden,
  blocks: (a, b) => a.block === b.id, canVisit: () => true, lk: a => a.login,
  dirty: false, toast() {}, cd: () => true, now: () => 10 * 86400000,
  dayKey: () => '2026-12-15', weekKey: () => '2026-12-14',
  send: (a, m) => messages.push([a, m]), window: { LT_LANG: 'th' },
  B: text => text, tr: v => v, esc: v => v.replaceAll('<', '&lt;')
};
vm.runInNewContext([
  block(src, 'const SAVE_KEYS =', 'let nextListing'),
  block(src, 'const recOf =', '\n'), 'this.save = recOf;',
  'town = { ...town }; const C = {', block(cmds, 'homelike: (a, m)', 'homevisit: (a, m)'), '}; function handle(a, m) { return C[m.t](a, m); }',
  block(ui, 'function homeBookHtml(', '\n}\n') + '\n}'
].join('\n'), ctx);
function view(a) {
  ctx.handle(a, { t: 'homes' });
  const [to, data] = messages.pop();
  assert.equal(to, a);
  return data;
}
const like = { t: 'homelike', host: 7, note: 'cozy' };
assert.equal(view(guest).host.id, 7);
for (const m of [{ ...like, host: 8 }, { ...like, note: 'free text' }]) ctx.handle(guest, m);
for (const extra of [{ area: 'town' }, { block: 7 }, { hidden: true }, { guest: true }]) {
  ctx.handle({ ...guest, ...extra }, like);
}
owner.block = 9;
ctx.handle(guest, like);
assert.equal(view(guest).host, null);
delete owner.block;
assert.equal(owner.hl, undefined);
ctx.handle(guest, like);
ctx.handle(guest, like);
ctx.handle(guest, { t: 'homelike' });
assert.equal(owner.hl.n, 1);
assert.equal(view(guest).host, null);
assert.equal(view(guest).book.visits, undefined);
assert.equal(view(owner).book.visits[0].count, 1);
assert(!JSON.stringify(owner.homeBook).includes('visitor'));
ctx.handle({ ...guest, login: 'second' }, like);
assert.equal(owner.homeBook.visits[0].count, 2);
ctx.handle({ ...guest, login: 'third', created: ctx.now() - 1 }, { t: 'homelike' });
assert.equal(owner.hl.n, 2);
assert.equal(owner.homeBook.visits[0].label, 'heart');
for (let i = 1; i <= 8; i++) HM.remember(owner, '2026-12-15', 'neighbors', 'Town ' + i, 2);
HM.remember(owner, '2026-12-15', 'pets', '<pet>', 4);
const saved = JSON.parse(JSON.stringify(ctx.save(owner))).homeBook;
assert.equal(saved.neighbors.length, 6);
assert.equal(saved.neighbors[0].label, 'Town 8');
assert.equal(saved.pets.length, 1);
assert.equal(saved.visits.length, 2);
const text = ctx.homeBookHtml(view(owner));
assert.match(text, /บ้านอบอุ่นจัง ×2/);
assert.match(text, /&lt;pet> · Lv.4/);
ctx.window.LT_LANG = 'en';
assert.match(ctx.homeBookHtml(view(owner)), /So cozy! ×2/);
assert.match(ctx.homeBookHtml(view(guest)), /Collect hearts/);
console.log('ok   private memories, valid visits, daily heart limit, presets, saved categories and languages');

// Exercise actual level transitions, including a repeat visit with no new level.
Object.assign(ctx, { D: require('../server/data'), REL: {}, markMe() {}, feed() {}, joy() {},
  isAdmin: () => false, money: String, credit() {}, folksView: () => ({}), send() {}, BEF: require('../server/befriend'), BR: require('../server/breed') });
vm.runInNewContext([
  block(src, 'const folkOf =', 'const folkBday ='),
  block(src, 'function folkAdd(', 'function folkNear('),
  block(src, 'function petBondLv(', 'function petBuff('),
  'const P = {', block(cmds, 'petcare: (a, m)', '\n    },') + '\n    } }; function pat(a) { return P.petcare(a, { op: "pat" }); }'
].join('\n'), ctx);
const pet = Object.keys(ctx.D.PETS)[0];
const player = { pet, pets: [pet], petBond: { [pet]: { xp: 90, d: {} } } };
const npc = { id: 'test', name: 'Rain' };
ctx.folkAdd(player, npc, 2);
assert.equal(player.homeBook, undefined);
ctx.folkAdd(player, npc, 1);
ctx.folkAdd(player, npc, 1);
assert.equal(player.homeBook.neighbors.length, 1);
assert.equal(player.homeBook.neighbors[0].level, 1);
ctx.pat(player);
ctx.pat(player);
assert.equal(player.homeBook.pets.length, 1);
assert.equal(player.homeBook.pets[0].level, 2);
console.log('ok   friendship and pet levels create a memory only on level up');
