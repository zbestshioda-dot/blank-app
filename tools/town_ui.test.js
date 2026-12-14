'use strict';
// Exercise the actual client handlers with disposable state and no DOM or network.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const read = file => require('node:fs').readFileSync(require.resolve('../public/' + file + '.js'), 'utf8');
function part(file, start, end) {
  const src = read(file), a = src.indexOf(start), b = src.indexOf(end, a + 1);
  assert(a >= 0 && b > a, file);
  return src.slice(a, b);
}
new vm.Script(require('./client_src').src());
const window = { LT_EN: {} };
vm.runInNewContext(read('lang_en'), { window });
const tr = key => window.LT_EN[key] || key;
const endings = new Set();
for (const [weather, today, roll] of [['rain', false, 0], ['', true, 0], ['', false, 0], ['', false, .9]]) {
  for (const pick of [0, 1]) {
    let current, hour = 9;
    const state = { me: { date: { year: 2569, month: 1, day: 1 } }, hourNow: () => hour,
      wd: { ev: { id: weather } }, Math: { floor: Math.floor, random: () => roll },
      dialog: d => { current = d; }, tr };
    vm.runInNewContext(part('daily', 'const townNotes =', 'function talkToTown'), state);
    const visit = fid => state.townNote({ fid }, { today, lv: 3, rel: [
      { w: false, n: 'secret', d: 'hidden' }, { w: true, n: 'known', d: 'friend' }] });
    visit('a');
    assert.match(current.lines.join(' '), /morning.*known/);
    assert.doesNotMatch(JSON.stringify(current), /secret|[ก-๙]/);
    current.choices[pick].fn();
    const ending = current.lines[0];
    endings.add(ending);
    visit('a');
    assert.equal(current.lines[0], ending);
    visit('b');
    assert.equal(current.choices.length, 3);
    hour = 12; visit('a');
    assert.match(current.lines[0], /afternoon/);
    hour = 18; visit('a');
    assert.match(current.lines[0], /Tonight/);
  }
}
assert.equal(endings.size, 8);
const id = s => s;
const state = { tr, esc: id, B: id, money: id, itemRowRaw: (...parts) => parts.join(' '),
  me: { career: 'none', friends: [{ n: 'awake', on: true }, { n: 'away', on: true, afk: true }] },
  P: new Map([[2, { id: 2, name: 'away' }]]), myId: 1, call: null, STAFF: [],
  STN: () => null, licOk: () => false, licExp: () => false, caseBook: () => '',
  G: { fishing: { rod: 10 }, licenses: { a: { name: 'permit' } }, careers: {
    a: { name: 'lockedJob', need: ['a'] }, b: { name: 'openJob' }, c: { name: 'secretJob', secret: true } } },
  COOPV: { name: 'plant', unit: 'trees', got: 3, n: 20, min: 2, me: 3 } };
function panel(kind, options) {
  const code = part('gang', "case '" + kind + "': {", '\n    }');
  return vm.runInNewContext('(function(){' + code.slice(code.indexOf('{') + 1) + '})()', { ...state, p: options });
}
assert.match(panel('career', {}), /lockedJob/);
assert.doesNotMatch(panel('career', { licensedOnly: true }), /lockedJob|secretJob/);
assert.match(panel('career', { licensedOnly: true }), /openJob/);
const friends = panel('friends', { availableOnly: true });
assert.match(friends, /awake/);
assert.doesNotMatch(friends, /away/);
assert.match(friends, /0 trees/);
assert.match(panel('friends', {}), /away/);
const furniture = { chair: { name: 'chair' }, hedge: { name: 'hedge', cat: 'garden' } };
for (const yard of [false, true]) {
  const list = vm.runInNewContext(part('homedeco', 'const fits = b =>', '  const html =') + 'list',
    { yard, trayLocal: true, G: { shop: { furniture } }, groups: new Map(Object.entries(furniture)) });
  assert.equal(list.length, 1);
  assert.equal(list[0][0], yard ? 'hedge' : 'chair');
}
console.log('ok   eight town endings, time slots, visible relationships, jobs, friends, goal and home filters');
