'use strict';
// 📝 the newest update players see is written down for the other programs too (tools/done.js), and the notes can be read
const A = require('assert'), fs = require('fs'), path = require('path'), D = require('./done'), R = path.join(__dirname, '..'), S = fs.readFileSync(path.join(R, 'docs/CURRENT_STATUS.md'), 'utf8'), id = D.newsId();
A(id); A(S.split(D.HEAD)[1]?.split('\n\n')[0].includes(`(ข่าว ${id})`), `the update ${id} is not in docs/CURRENT_STATUS.md yet: node tools/done.js --by <program> "ทำอะไรไป" "ต่อไปทำอะไร"`);
for (const l of fs.readFileSync(path.join(R, '.fluctlight/handoffs.jsonl'), 'utf8').split('\n').filter(Boolean)) JSON.parse(l);
{ const L = D.lifeId(); A(fs.readFileSync(path.join(R, 'ngiap/STATUS.md'), 'utf8').split(D.HEAD)[1]?.split('\n\n')[0].includes(`(ข่าว ${L})`), `the Last life update ${L} is not in ngiap/STATUS.md yet: node tools/done.js --game lastlife --by <program> "ทำอะไรไป" "ต่อไปทำอะไร"`); A(!/v: '[^']*lastlife\d/.test(fs.readFileSync(path.join(R, 'public/news.js'), 'utf8')), 'Last life updates belong in ngiap/public/js/town/news.js, not in the news of Lifetown'); }
let t = `x\n\n${D.HEAD}- old\n\n## next\n`; A.equal(D.addLine(t, '- new'), `x\n\n${D.HEAD}- new\n- old\n\n## next\n`);
for (let i = 0; i < 60; i++) t = D.addLine(t, '- ' + i); A.equal(t.split('\n- ').length - 1, D.KEEP); A(t.endsWith('\n\n## next\n')); A.throws(() => D.addLine('nothing', '- x'));
console.log('ok   the newest update is written down for every program');
