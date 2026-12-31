// 👥 the online count: every change reaches the pages (1 Jan: a change alone was marked as sent and never sent)
const fs = require('fs'), vm = require('vm'), assert = require('assert'), s = fs.readFileSync(__dirname + '/town_view.js', 'utf8');
const cut = s.slice(s.indexOf('const wdSent = {}'), s.indexOf('function worldView()')), got = [], box = { on: 3, got, JSON, Object };
vm.runInNewContext(`${cut}; const worldView = () => ({ t: 'wd', now: 0, on, mk: {}, ann: '' }), broadcast = m => got.push(m); go = wdDelta;`, box);
box.go(1); box.on = 5; box.go(1001); box.on = 4; box.go(2001); box.go(3001);
assert.deepStrictEqual(got.map(m => m.on), [3, 5, 4]);   // no change = nothing sent
console.log('ok   the online count is sent whenever it changes');
