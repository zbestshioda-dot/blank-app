#!/usr/bin/env node
// 🧪 UI regression sweep: opens every menu at many screen sizes in a real browser and fails on
// menus off screen, sideways page scroll, clipped text, buttons under ~34px, render errors.
// Slow (~1 min per size), so not in `npm test`. Run: node tools/ui_sweep.js [--sizes 390x844,844x390] [--port 3966]
'use strict';
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const ALL = '320x568,360x640,360x800,375x667,390x844,393x852,412x915,430x932,568x320,640x360,800x360,844x390,915x412,932x430,1280x720,768x1024,1024x768,820x1180,1180x820,1366x768,1440x900,1920x1080,2560x1440';
const sizes = String(arg('sizes', ALL)).split(','), port = arg('port', '3966'), js = fs.readFileSync(path.join(__dirname, 'ui_sweep_page.js'), 'utf8');
let fails = 0;
for (const s of sizes) {
  const [w, h] = s.split('x').map(Number), phone = Math.min(w, h) <= 500;
  let log = '';
  try { log = execFileSync(process.execPath, [path.join(__dirname, 'play.js'), '--port', port, '--uitest', ...(phone ? ['--phone'] : []), '--size', s, '--set', 'money=999999999', '--js', js, '--after', 'JSON.stringify(window.__sweep)', '--out', path.join(require('os').tmpdir(), `ui_sweep_${s}.png`)], { encoding: 'utf8', timeout: 400000, cwd: path.join(__dirname, '..') }); }
  catch (e) { log = String(e.stdout || '') + String(e.message); }
  const line = log.split('\n').find(l => l.startsWith('after: '));
  if (!line) { console.log(`✖ ${s}: no result (NOT TESTED)`); fails++; continue; }
  const d = JSON.parse(JSON.parse(line.slice(7))), bad = d.out.filter(o => o.bad?.length || o.err);
  const perr = (log.split('page errors:')[1] || '').split('\n').filter(l => l.trim() && !/^(data dir|screenshot|none$)/.test(l.trim()));
  console.log(`${bad.length || perr.length ? '✖' : '✔'} ${s}: ${d.out.length} menus, ${bad.length} with problems${perr.length ? `, ${perr.length} page errors` : ''}`);
  for (const o of bad) console.log(`   ${o.k}: ${(o.bad || [o.err]).join(' · ')}`);
  for (const l of perr.slice(0, 5)) console.log('   page: ' + l.trim().slice(0, 140));
  if (bad.length || perr.length) fails++;
}
console.log(fails ? `\n${fails} size(s) failed` : '\nall sizes passed');
process.exit(fails ? 1 : 0);
