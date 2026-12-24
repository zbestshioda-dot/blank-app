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
const vm = require('node:vm');
const cards = []; let shapes;
let first = true;
const actions = { before: card => cards.push(card) };
const ctx = {
  G: { items: { bass: { name: 'Bass', base: 50, rar: 2 } }, ach: [{ id: 'fish', title: 'Angler', nt: true, g: 2 }] },
  window: { LT_LANG: 'en' }, $: sel => sel === '.nbFishPop .nbCatchNotes' && first ? actions : null,
  document: {
    createElement: () => ({ lines: [], classList: { toggle() {} }, set innerHTML(_) { this.lines.length = 0; }, setAttribute() {}, insertAdjacentHTML(_, h) { this.html = h; this.lines.push(h.replace(/<[^>]+>/g, ' ')); }, appendChild(el) { this.lines.push(el.textContent); this.lastChild = el; } }),
    body: { appendChild(card) { cards.push(card); } }
  },
  tr: String, esc: String, money: n => n + ' LC', itemIco: () => '', fishBig: () => '', rarTag: () => '',
  bindSpr() {}, setTimeout() {}, FX: { play() {} }, innerHeight: 800, stage: (card, ms, o) => { cards.push(card); shapes = o.shapes; }
};
vm.runInNewContext(card, ctx);
function render(lang, daily) {
  ctx.window.LT_LANG = lang;
  ctx.catchPop({ item: 'bass', kg: 1, daily });
  return cards.pop().lines.find(line => line.startsWith('🎣')) || '';
}
assert.equal(render('th', { p: 3, n: 5 }), '🎣 รายวัน 3/5');
assert.equal(render('en', { p: 5, n: 5, done: true, reward: 130 }), '🎣 Daily 5/5 ✅ +130 LC');
assert.equal(render('th'), '');
ctx.window.LT_LANG = 'en';
ctx.catchPop({
  item: 'bass', kg: 1.25, clubPrice: 23, first: true, daily: { p: 4, n: 4, done: true, reward: 250 },
  quests: [{ kind: 'done', type: 'fish', reward: 250 }, { kind: 'wall', reward: 500, gems: 20 }],
  achievements: ['fish'], bonuses: [{ icon: '+', msg: 'Level 2' }]
});
assert.equal(cards.length, 1);
assert.equal(cards[0].className, 'catchDetails');
const summary = cards[0].lines.join(' ');
assert.match(summary, /Club ~23 LC/);
assert.doesNotMatch(summary, /~50 LC/);
assert.equal(summary.match(/250 LC/g).length, 1);
assert.match(summary, /1.25 kg.*Daily 4\/4.*500 LC.*20.*Angler.*Claim.*Level 2/);
first = false;
ctx.catchPop({ item: 'bass', kg: 1.5, pb: true, note: ' · Town record' });
assert.equal(cards.length, 2);
assert.match(cards[1].className, /catchPop/);
assert.match(cards[1].lines.join(' '), /Personal best.*Town record/);
assert.doesNotMatch(cards[1].lines.join(' '), /Angler|250 LC/);
ctx.catchPop({ item: 'bass', kg: 1.5, clubPrice: 23, first: true, pb: true, daily: { p: 1, n: 4 }, note: ' · Town record' });
// no empty place for the tall card (popstage.js tries the lower shapes): new kind / record / daily with short words on one line (<i> long <s> short, style.css), nothing is lost
assert.match(cards[2].lines.join(' '), /1.50 kg.*23 LC.*Town record/);
assert.match(cards[2].html, /📖 <i>Added to fish collection<\/i><s>New!<\/s>.*🏅 Personal best!.*🎣 <i>Daily 1\/4<\/i><s>1\/4<\/s>/);
assert.deepEqual([...shapes], ['', 'low', 'flat']); ctx.innerHeight = 560; ctx.catchPop({ item: 'bass', kg: 1.5 }); assert.deepEqual([...shapes], ['low', 'flat']);
console.log('ok   first catch shares one card, no duplicate daily payout, later records stay separate');
