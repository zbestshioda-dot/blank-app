// node server/detective.test.js — detective case rules
const A = require('assert'), D = require('./detective');
const reach = (x, y) => { const out = []; for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) out.push([i, j]); return out; };
const mk = L => D.build({ L, stOf: () => ({ x: 30, y: 30, label: 'ตลาด' }), reachFrom: reach, blocked: () => false, now: () => 1000 });
for (let n = 0; n < 200; n++) {
  const c1 = mk(1); A.ok(!c1.hr && !c1.clues.some(q => q.k === 'herring'), 'Lv1: no red herring');
  const c = mk(2), h = c.clues.findIndex(q => q.k === 'herring'); A.ok(c.hr && h >= 0, 'Lv2: one red herring');
  const owner = c.sus.find(q => q.oops); A.ok(owner && !owner.liar, 'herring belongs to an innocent');
  A.ok(D.statement(owner).includes(owner.g === 'f' ? 'ฉัน' : 'ผม'), 'owner explains the lost item');
  A.ok(!D.ready(c), 'not ready before any work');
  const good = c.clues.findIndex(q => q.k !== 'herring');
  c.clues[good].found = true; c.sus[0].said = 'x'; A.ok(D.ready(c));
  A.ok(D.judge(c, c.ci, good).ok, 'right person + real clue');
  A.ok(!D.judge(c, (c.ci + 1) % c.sus.length, good).ok, 'wrong person');
  A.ok(D.judge(c, c.ci, h).bad, 'unfound clue is not evidence');
  { const R = D.solution(c, (c.ci + 1) % c.sus.length, h); A.ok(!R[0].ok && R[0].ans.includes(c.sus[c.ci].name) && !R[1].ok && !R[1].ans.includes(owner.name), 'answer card names the culprit and a real clue'); A.ok(D.solution(c, c.ci, good).every(r => r.ok), 'answer card: all right'); }
  c.clues[h].found = true; const j = D.judge(c, c.ci, h); A.ok(!j.ok && !j.bad && j.why, 'red herring as evidence fails');
  A.ok(D.pay(c, 1000, 1) === Math.round(D.pay(c1, 1000, 1) * 1.25 * (120 + 30 * c.sus.length) / (120 + 30 * c1.sus.length)), 'Lv2 pays +25%');
}
console.log('detective ok');
