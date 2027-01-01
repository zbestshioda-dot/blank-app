'use strict';
// 📖 the phone's fish book: every fish is in exactly one kind, a page is never longer than 30, nothing unknown is named (the real functions of the page, made-up player)
const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm'), D = require('../server/data'), RF = require('../server/rarefish');
const rd = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8'), merit = rd('merit.js');
const X = { G: { items: D.ITEMS, fishRarity: D.FISH_RARITY, fishSets: RF.SETS, fishCol: D.FISH_COL || [] }, me: { fishdex: {} }, panel: {}, FKPOP: {}, svJ: o => JSON.stringify(o).replace(/"/g, '&quot;'), esc: s => String(s), lbFishSrc: id => id, fcNow: () => true, fcKnown: id => !D.ITEMS[id].tip, fishFacts: () => [], fishGoals: () => '' };
X.BSF = { on: 0 }; vm.createContext(X); vm.runInContext(merit.match(/^const fbDone = .*$/m)[0] + rd('fishbook.js').replace("'use strict';", '') + ';this.K = fbKinds(fbAll()); this.A = fbAll(); this.H = fishBook;', X);
const ids = X.K.flatMap(k => k.L.map(f => f[0])); assert(ids.length > 200); assert.strictEqual(ids.length, X.A.length); assert.strictEqual(new Set(ids).size, ids.length);
const cells = h => (h.match(/class="fbF /g) || []).length; let shown = 0;
for (const k of X.K) for (let p = 0; p < Math.ceil(k.L.length / 30); p++) { X.panel = { fs: k.k, fp: p }; const h = X.H(), n = cells(h); assert(n > 0 && n <= 30); shown += n; for (const [, it] of k.L) assert(!h.includes('>' + it.name + '<'), 'never caught, never named: ' + it.name); }
assert.strictEqual(shown, ids.length, 'every fish can be reached');
X.me.fishdex = Object.fromEntries(X.K[0].L.map(f => [f[0], 2])); X.panel = { fs: X.K[0].k, ff: 1 }; assert(X.H().includes('ครบทุกชนิดแล้ว')); X.panel = {}; assert(X.H().includes(`${X.K[0].L.length}/${X.K[0].L.length}`));
assert(!X.H().includes('openShelf')); X.BSF.on = 1; assert(X.H().includes('openShelf'), 'taken from the shelf: a way back');
console.log('ok   fish book:', ids.length, 'fish in', X.K.length, 'kinds');
