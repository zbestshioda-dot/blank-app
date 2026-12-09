'use strict';
// node tools/reach.test.js — 🚪 every screen still has a way in. Updates kept losing features by hiding the only button
// that led to them (🐠 fish tank inside the hidden fish book app, 🎆 fireworks app hidden with no other door).
// 1) a phone app hidden from the home screen (PH_OUT, not in the ☰ menu HAM) must be opened from somewhere else too
// 2) every phone tab (tab === 'x') must be opened by something (tab: 'x')
const fs = require('fs'), path = require('path');
const g = fs.readFileSync(path.join(__dirname, '../public/game.js'), 'utf8');
const all = g + fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const cnt = re => (all.match(re) || []).length;
const NO_DOOR_OK = new Set(['music']);   // display-only leftovers, nothing lost

T('hidden phone apps still have another way in', () => {
  const src = g.slice(g.indexOf('const PH_APPS = ['), g.indexOf('const PH_GROUPS'));
  const apps = [...src.matchAll(/\['([^']+)',\s*(?:'[^']*',\s*)?(\{[^{}]*(?:\{[^{}]*\}[^{}]*)?\})/g)].map(m => [m[1], m[2]]);
  const out = [...g.match(/const PH_OUT = new Set\(\[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  const ham = [...g.match(/const HAM = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  if (apps.length < 20) throw new Error('could not read the phone apps (' + apps.length + ')');
  const dead = [];
  for (const [n, a] of apps) {
    if (!out.includes(n) || ham.includes(n)) continue;
    const fn = a.match(/fn: '(\w+)'/)?.[1], kind = a.match(/kind: '(\w+)'/)?.[1], tab = a.match(/tab: '(\w+)'/)?.[1];
    const refs = fn === 'open' || fn === 'qtab' ? cnt(new RegExp(tab ? `tab: '${tab}'` : `kind: '${kind}'`, 'g')) : cnt(new RegExp(`fn: '${fn}'|"fn":"${fn}"|FN\\.${fn}\\(`, 'g'));
    if (refs < 2) dead.push(n);
  }
  if (dead.length) throw new Error('hidden with no other door (show the app again or add a button somewhere): ' + dead.join(', '));
});
T('every phone tab is opened by something', () => {
  const tabs = [...g.matchAll(/tab === '(\w+)'\) body =/g)].map(m => m[1]);
  if (tabs.length < 5) throw new Error('could not read the phone tabs');
  const dead = tabs.filter(t => !NO_DOOR_OK.has(t) && !cnt(new RegExp(`tab: '${t}'`, 'g')));
  if (dead.length) throw new Error('phone tabs nobody can open: ' + dead.join(', '));
});
