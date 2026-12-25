'use strict';
// 💬 talking to people at a desk: pressing again within 90 s must never swallow the quest that waits there (bug 23 Dec: only the job form came up)
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '../public/dialogbox.js'), 'utf8');
const from = src.indexOf('const goalsOf ='), to = src.indexOf('// 💘 dating a townsperson', from); if (from < 0 || to < 0) throw new Error('talkTo has moved');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
function town({ career = 'doctor', story = [], n, klun = false }) {
  const out = [], env = { klunHere: () => klun, KLUN_OWNER: 'HIM', me: { career, name: 'A', money: 5 }, G: { rods: {} }, FX: { play() { } }, TALK: { town: [['hi']] }, NPC_FACE: {}, MIS_CAREERS: ['thug', 'doctor'], coachOn: () => 0, obOn: () => 0, send() { }, dialogClose() { }, resignAsk() { }, ownGo: () => [], sftGo: () => null, nbDay1: () => 0, misWait: () => 0, clockOff: 0, talkedAt: {},
    job: c => env.me.career === c, STN: id => ({ type: id === 'furnshop' ? 'furnshop' : 'staff' }), openPanel: p => out.push('panel ' + p.kind), dialog: d => out.push((d.lines[0] === 'HIM' ? '(him) ' : '') + 'talk: ' + d.choices.map(c => c.label + (/\bbig\b/.test(c.cls || '') ? '*' : '')).join(' | ')), staffFolk: () => ({ id: 'd_x' }), staffFolkChoices: () => story.map(s => ({ ...s })), performance: { now: () => 1e6 } };
  const f = new Function('E', `with (E) { ${src.slice(from, to)}; return talkTo; }`)(env); f(n, n.st); f(n, n.st); return out;
}
const thug = { id: 'staff_thug', name: 'T', career: 'thug', st: 'staff_thug', line: () => 'x' }, shop = { id: 'keep_f', name: 'S', career: '', keeper: 1, st: 'furnshop', line: () => 'x' }, quest = { label: 'QUEST', cls: 'good', hot: 1 };
let r = town({ n: thug, story: [quest] });
ok(r.length === 2 && r.every(x => x.startsWith('talk: QUEST*')), 'another job\'s desk: your quest is the big button, on the second press too');
ok(r[1].includes('สมัครงาน'), '  the application is still there, smaller');
r = town({ n: thug }); ok(r.length === 2 && r.every(x => x.startsWith('talk: ') && x.includes('สมัครงาน*') && x.includes('คุย')), 'nothing waiting: still a talk on the second press, never straight to the form');
r = town({ n: thug, career: 'none', story: [quest] }); ok(r[1].includes('สมัครงาน*') && r[1].includes('QUEST'), 'no job yet: the application is the big button, the quest beside it');
r = town({ n: { ...thug, career: 'bartender' }, story: [quest], klun: true }); ok(r.length === 2 && r.every(x => x.startsWith('(him) talk: QUEST*') && x.includes('สมัครงาน')), 'พี่คลื่น is in the bar: the owner says her line about him and your things can still be handed over (bug 25 Dec)');
r = town({ n: shop, story: [quest] }); ok(r[0].startsWith('talk: ') && r[1] === 'panel furnshop', 'a shop: the second press goes straight to the goods');
r = town({ n: shop, story: [{ ...quest, ready: true }] }); ok(r[1].startsWith('talk: '), 'a shop with something of yours to hand over: talk first');
ok(/fn: 'svTalk'/.test(fs.readFileSync(path.join(__dirname, '../public/shopview.js'), 'utf8')) && /fn: 'svTalk'/.test(fs.readFileSync(path.join(__dirname, '../public/panels.js'), 'utf8')), 'the person at the top of a window can be tapped to talk');
process.exit(bad ? 1 : 0);
