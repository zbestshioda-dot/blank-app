'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync(require.resolve('../public/panels.js'), 'utf8');
const ctx = { myId: 42, $: () => ({ parentElement: { scrollTop: 77 } }) };
vm.runInNewContext(src.slice(src.indexOf('const menuPositions'), src.indexOf('function openPanel(')), ctx);
for (const [tab, filter, page] of [['list', ':has(.folkReq.done)', 3], ['story', '.story-on', 1]]) {
  ctx.panel = { kind: 'folks', tab, _filter: filter, _page: page };
  ctx.rememberPosition();
}
const saved = tab => vm.runInNewContext('menuPositions.get(menuPositionKey({kind:"folks",tab}))', Object.assign(ctx,{tab}));
assert.equal(saved(undefined)._page, 3);
assert.equal(saved('list')._filter, ':has(.folkReq.done)');
assert.equal(saved('story')._page, 1);
assert.equal(saved('story')._filter, '.story-on');
console.log('ok   residents and side stories remember separate pages and filters');
