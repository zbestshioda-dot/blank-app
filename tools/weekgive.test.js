'use strict';
// 🧺 node tools/weekgive.test.js: the list shown before "send" is what the server will take: cheapest first, kept things stay, never more than asked
const fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert'), rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = rd('public/weekview.js'), part = src.slice(src.indexOf('const wkSendWorth'), src.indexOf('function wkGood'));
const items = { a: { base: 500 }, b: { base: 260 }, c: { base: 340 }, k: { base: 10 }, p: { pr: 3 } };
const ctx = vm.createContext({ G: { items }, me: { inv: { a: 3, b: 2, c: 2, k: 9 } }, wkIds: () => ['a', 'b', 'c', 'k', 'p'], ckKept: i => i === 'k' });
vm.runInContext(part + ';this.pick = wkSendList', ctx);
const pick = n => JSON.stringify(ctx.pick('dish', n));
A.equal(pick(5), '[["b",2],["c",2],["a",1]]'); A.equal(pick(1), '[["b",1]]'); A.equal(pick(99), '[["b",2],["c",2],["a",3]]'); A.equal(pick(0), '[]');
const server = rd('server/town_week.js');   // the server's own order: change one, change both
A(server.includes('worth = i => D.ITEMS[i].base || D.ITEMS[i].pr || 0') && server.includes('.sort((x, y) => worth(x) - worth(y))'), 'server order changed: fix wkSendList too');
console.log('ok   send list: cheapest first, kept things stay');
