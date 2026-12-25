'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:fs').readFileSync(require.resolve('../server/index.js'), 'utf8');
const NBM = require('../server/newbie');
const block = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
const ctx = {
  NBM, money: String, now: () => 1234, dayKey: () => 'today', areaId: a => a.area,
  S3: require('../server/season3'), FOLK_DEF: { local: { id: 'local', desk: true } },
  folkNear: a => a.near, dist: a => a.distance,
  folkOf: () => ({ talk: 'today' }), earn: (a, n) => a.money += n,
  nxEv: (a, k) => (a.signs = a.signs || []).push(k), tourHint() {}, tgRun() {}, toast() {}, send() {}, markMe() {}, feed() {}
};
vm.runInNewContext(block('const NB = [', 'function tgRun') +
  block('function nbCheckDone', 'let nbArrivals') +
  block('function folkTalkDesk', '// 💘'), ctx);
for (const desk of [false, true]) {
  const a = { nb: NBM.start(1), money: 0, area: 'town', distance: 8 };
  const talk = () => (desk ? ctx.folkTalkDesk : ctx.folkTalk)(a, { fid: 'local', area: 'town' });
  talk();
  assert.equal(a.money, 0);
  assert.equal(a.signs, undefined);   // 🪧 too far away: not a greeting
  a.near = true;
  a.distance = 1;
  talk();
  assert.equal(a.nb.p[3], 1);
  assert.deepEqual([...a.signs], ['folktalk']);   // 🪧 counts for the "say hello" sign, also after today's friendship bonus
  assert.equal(a.nb.ev.s3, 1234);
  talk();
  ctx.nbEv(a, 'chat');
  assert.equal(a.money, 100);
}
console.log('ok   nearby greetings count once across NPCs and chat');
