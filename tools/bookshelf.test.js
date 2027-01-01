'use strict';
// 📚 node tools/bookshelf.test.js: the shelf of books (public/bookshelf.js): four books that count like the books themselves, a ribbon when something waits, the note shows the set nearest to full, the way back only in a book taken from the shelf
const fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert'), rd = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const fish = Array.from({ length: 10 }, (_, i) => ['f' + i, {}]), went = [], sent = [], got = new Set(), stamps = new Set();
const X = vm.createContext({ me: { fishdex: {}, fcol: [], career: 'chef', tour: { r: [], s: {} } }, FN: {}, esc: s => s, svJ: JSON.stringify, send: m => sent.push(m.t), openPanel: p => went.push(p), refreshPanel() { },
  G: { fishCol: [{ id: 'g1', n: 5 }], tour: { rows: [['กิน', ['a', 'b', 'c', 'd']], ['เที่ยว', ['e', 'f', 'g', 'h']]] }, ach: [{ id: 'm1', n: 100 }, { id: 'm2', n: 100, secret: 1 }, { id: 'm3', n: 100, c: 'police' }, { id: 'm4', n: 1 }] },
  C: [['fish', '', 'ปลา', 0, 10], ['pet', '', 'สัตว์เลี้ยง', 0, 20], ['toy', '', 'ตุ๊กตา', 0, 7]], lbI: n => `<${n}>`, lbFishSrc: id => id, fkName: t => `[${t}]`, fkTop: (b, m, t) => `<back ${m.fn}>${t}`, fbAll: () => fish, fbKinds: L => [{ k: 'r1', n: 'ทั่วไป', L: L.slice(0, 6) }, { k: 'r2', n: 'หายาก', L: L.slice(6) }],
  fbDone: (g, all, dex) => Object.keys(dex).length >= g.n, tbKeys: () => 'abcdefgh'.split(''), tbHas: k => stamps.has(k), tbOwed: () => [], achTodo: () => X.todo, todo: [], mdSt: a => got.has(a.id) ? 'got' : 'lock', mdVal: a => X.val[a.id] || 0, val: {}, mdName: a => a.id, mdDisc: () => '', console });
vm.runInContext('const lbCats = () => C, lbDue = c => c[3] >= c[4];' + rd('bookshelf.js') + ';this.T = { BSF, bsBooks, bsNear, shelfPanel, bsBack }', X); const { BSF, bsBooks, bsNear, shelfPanel, bsBack } = X.T;
const B = k => bsBooks().find(b => b.k === k);
A.equal(bsBooks().length, 4); A.equal(bsNear().length, 0); A(!shelfPanel({}).includes('bsN"'), 'nothing begun: no note'); A.deepEqual(sent, ['eggbook', 'ms']); shelfPanel({ asked: 1 }); A.equal(sent.length, 2, 'asked once');
X.C[1][3] = 10; X.me.fishdex = { f0: 1, f1: 1, f2: 1, f3: 1 }; stamps.add('a').add('b').add('c'); X.val = { m1: 70, m2: 99, m3: 99 };
let L = bsNear(); A.deepEqual([...L].map(x => x.nm), ['กิน', 'm1', 'ทั่วไป', 'สัตว์เลี้ยง'], 'nearest first; no secret medal, none of another job, the fish of the Life Book not twice'); A.equal(L[0].left, 1); let h = shelfPanel({ asked: 1 }); A(h.includes('อีกนิดเดียว') && h.includes('ขาดอีก 1') && !h.includes('bsR'));
A.equal(B('fish').n + '/' + B('fish').of, '4/10'); A.equal(B('life').n + '/' + B('life').of, '10/37'); stamps.add('d'); A(!bsNear().some(x => x.nm === 'กิน'), 'a full row is no longer near');
X.me.fishdex.f4 = 1; A.equal(B('fish').due, 1); X.me.fcol.push('g1'); A.equal(B('fish').due, 0); X.todo = ['m1']; A(shelfPanel({ asked: 1 }).includes('bsR'));
// every book opens its own window, and knows the way back
X.FN.openLBook = set => went.push({ kind: 'lbook', ...set }); A.equal(bsBack('x'), '');
for (const [m, k] of [[{ k: 'life', set: { go: 'pet' } }, 'lbook'], [{ k: 'tour' }, 'tour'], [{ k: 'fish' }, 'phone'], [{ k: 'medal' }, 'achv']]) { X.FN.bsOpen(m); A.equal(went.at(-1).kind, k); A(bsBack('x').includes('openShelf')); } A.equal(went[0].go, 'pet'); A.equal(went[2].tab, 'fish');
X.FN.openShelf(); shelfPanel({ asked: 1 }); A.equal(BSF.on, 0); delete X.me.tour; A.equal(bsBooks().length, 3, 'a guest has no town book');
A(/BSF\.on = 0/.test(rd('panels.js')), 'closing the window forgets the shelf'); console.log('ok   bookshelf: counts, ribbon, nearest set, the way back');
