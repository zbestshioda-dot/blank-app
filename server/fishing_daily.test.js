'use strict';
const assert = require('node:assert/strict');
const Q = require('./quests');
const player = () => ({ money: 0, earned: 0, career: 'office' });
let a = player();
const { fishing, resetAt } = Q.view(a);
assert.ok(fishing.n >= 4 && fishing.n <= 8);
assert.equal(new Date(resetAt).toISOString().slice(11), '17:00:00.000Z');
assert.equal(Q.reroll(a, 0), null);
assert.equal(a.quests.list.length, 3);
assert.ok(a.quests.list.every(x => x.type !== 'fish'));
Q.progress(a, 'fish', fishing.n - 1);
assert.equal(a.money, 0);
a = JSON.parse(JSON.stringify(a));
assert.equal(Q.progress(a, 'fish')[0].reward, fishing.reward);
assert.equal(a.money, fishing.reward);
assert.equal(a.earned, fishing.reward);
assert.equal(Q.view(a).bonus, false);
assert.equal(Q.progress(a, 'fish').length, 0);
assert.equal(a.money, fishing.reward);

const b = player();
for (const x of Q.view(b).list) Q.progress(b, x.type, x.n);
assert.equal(b.qStreak, 1);
assert.equal(Q.view(b).fishing.p, 0);
b.quests.day = Q.dayKey(Date.now() - 86400000);
assert.equal(Q.view(b).streak, 1);
assert.equal(b.quests.bonus, false);

const c = player();
Q.ensure(c);
delete c.quests.fishing;
c.quests.list[2] = { type: 'fish', n: 5, p: 2, reward: 130, done: false };
assert.equal(Q.view(c).fishing, null);
Q.progress(c, 'fish');
assert.equal(c.quests.list[2].p, 3);
assert.equal(Q.reroll(c, 2), null);
assert.equal(Q.view(c).fishing, null);
c.quests.day = Q.dayKey(Date.now() - 86400000);
assert.equal(Q.view(c).fishing.p, 0);
console.log('Daily fishing, rewards, streak, rollover and legacy saves passed');

// Exercise the actual catch card with a minimal DOM and no timers.
const source = require('node:fs').readFileSync(__dirname + '/../public/daily.js', 'utf8');
const card = source.match(/function catchPop\([\s\S]*?\n}/)[0];
function render(lang, daily) {
  let line = '';
  const document = {
    querySelector: () => null, body: { appendChild() {} },
    createElement: () => ({ appendChild(el) { line = el.textContent; } }),
  };
  require('node:vm').runInNewContext(card + '\ncatchPop("fish", false, 1, false, daily)', {
    daily, document, window: { LT_LANG: lang }, G: { items: { fish: { spr: 'fish' } } },
    esc() {}, rarTag() {}, money() {}, bindSpr() {}, setTimeout() {},
  });
  return line;
}
assert.equal(render('th', { p: 3, n: 5 }), '🎣 รายวัน 3/5');
assert.equal(render('en', { p: 5, n: 5, done: true, reward: 130 }), '🎣 Daily 5/5 ✅ +130 LC');
assert.equal(render('th'), '');
console.log('Catch card progress, payout and absent daily passed');
