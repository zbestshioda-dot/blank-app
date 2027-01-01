'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(__dirname + '/../public/' + file, 'utf8');
const html = read('index.html');
const init = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m => m[1].includes("get('pick')"))[1];
const banners = [...html.matchAll(/data-game="(\w+)"[^>]*>\s*<img src="([^"]+)"/g)];
assert.equal(banners[1][1], 'lastlife');
assert.match(banners[1][2], /^assets\/login\/pick_lastlife\.webp\?v=\d+$/);
assert.equal(read(banners[1][2].split('?')[0]).slice(8, 12), 'WEBP');

function visit(path, saved = true, click) {
  const classes = new Set(), timers = [], events = [];
  const login = { classList: {
    add: c => classes.add(c), contains: c => classes.has(c),
    toggle: (c, on) => on ? classes.add(c) : classes.delete(c)
  }};
  const buttons = Object.fromEntries(banners.map(m => ['[data-game=' + m[1] + ']', {}]));
  const nodes = { login, lgPick: { querySelector: s => buttons[s] }, pickBtn: {} };
  const ctx = vm.createContext({ window: {},
    location: { search: path.slice(1).split('#')[0], hash: new URL(path, 'https://example.org').hash, href: '/' }, URLSearchParams,
    document: { getElementById: id => nodes[id] }, $: s => nodes[s.slice(1)],
    localStorage: { getItem() { if (saved === 'blocked') throw Error(); return saved; } },
    creds: saved === true && { name: 'test', tok: 'saved' },
    history: { replaceState() {} }, loginBusy() {}, wantLogin: false,
    connect: () => events.push(ctx.creds.google || 'saved'), lgErr: () => events.push('error'),
    setTimeout: fn => timers.push(fn), Event, dispatchEvent() {}, matchMedia: () => ({ matches: false })
  });
  for (const js of [init, read('gamepick.js'), read('promovideo.js')]) vm.runInContext(js, ctx);
  ctx.window.lgReady();
  if (click) buttons['[data-game=' + click + ']'].onclick();
  timers.forEach(fn => fn());
  return [classes.has('pick'), events, ctx.location.href];
}
assert.deepEqual(visit('/', false), [true, [], '/']);
assert.deepEqual(visit('/'), [false, ['saved'], '/']);
assert.deepEqual(visit('/?pick=1'), [true, [], '/']);
assert.deepEqual(visit('/?pick=1', 'blocked'), [true, [], '/']);
for (const key of ['ref', 'pot', 'card', 'paid', 'paycancel'])
  assert.deepEqual(visit('/?pick=1&' + key + '=abc123', false), [false, [], '/']);
assert.deepEqual(visit('/?pick=1#gcred=abc'), [false, ['abc'], '/']);
assert.deepEqual(visit('/?pick=1#gerr=failed'), [false, ['error'], '/']);
assert.deepEqual(visit('/?pick=1', true, 'lastlife'), [true, [], '/ngiap/town.html']);
assert.deepEqual(visit('/?pick=1', true, 'town'), [false, [], '/']);

// Follow the title screen link with a saved Lifetown account.
const title = fs.readFileSync(__dirname + '/../ngiap/public/town.html', 'utf8');
const home = title.match(/<a\b[^>]*id="home"[^>]*href="([^"]+)"/)[1];
assert.equal(home, '/?pick=1');
assert.deepEqual(visit(home, true), [true, [], '/']);
console.log('Game picker passed');
// The banners answer before the big game file is there, and a tap kept meanwhile is let go right after it.
const at = f => html.indexOf(`<script src="${f}"></script>`);
assert(at('gamepick.js') > 0 && at('gamepick.js') < at('fx.js') && at('fx.js') < at('game.js') && html.includes('<script src="game.js"></script>\n<script>window.lgReady?.()</script>'));
const vmTap = (() => { const on = new Set(['pick']), T = { textContent: 'เข้าเล่น' }, cl = { add() { }, remove() { } }, town = { classList: cl, querySelector: () => T }, any = {};
  const c = vm.createContext({ window: {}, Event, dispatchEvent() { }, matchMedia: () => ({ matches: false }), document: { documentElement: { lang: 'th' }, getElementById: id => id === 'login' ? { classList: { toggle: (k, v) => v ? on.add(k) : on.delete(k), contains: k => on.has(k) } } : id === 'lgPick' ? { querySelector: q => q.includes('town') ? town : any } : {} } });
  vm.runInContext(read('gamepick.js'), c); const go = () => town.onclick({ currentTarget: town }); go(); go(); const mid = [on.has('pick'), T.textContent]; c.window.lgReady(); return [...mid, on.has('pick'), T.textContent]; })();
assert.deepEqual(vmTap, [true, 'กำลังโหลด...', false, 'เข้าเล่น']);
