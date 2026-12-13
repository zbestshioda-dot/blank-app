'use strict';
// 📐 node tools/fitscan.js [--out dir] — open every menu + phone tab on 6 screen sizes (scratch town, rich police test account)
// and list what does not fit: window off-screen, things spilling sideways, HUD buttons on top of the window, tiny text.
// Writes <out>/fit.md (read that). Hook: tools/fitscan_hook.js.
const { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const OUT = path.resolve(arg('out', fs.mkdtempSync(path.join(os.tmpdir(), 'lt-fit-')))); fs.mkdirSync(OUT, { recursive: true });
const SIZES = (arg('sizes', '320x568,360x640,412x915,915x412,768x1024,1280x720')).split(',');
const rows = {};
for (const s of SIZES) {
  let txt = '';
  try { txt = execFileSync(process.execPath, ['tools/play.js', '--size', s, '--set', 'career=police,money=500000,gems=500,lv=30', '--hook', 'tools/fitscan_hook.js', '--out', path.join(OUT, s + '.png')], { cwd: path.join(__dirname, '..'), encoding: 'utf8', timeout: 400000 }); }
  catch (e) { txt = String(e.stdout || '') + '\nERR ' + e.message.slice(0, 200); }
  for (const l of txt.split('\n')) if (l.startsWith('FIT ')) { const v = JSON.parse(l.slice(4)); (rows[v.k] = rows[v.k] || {})[s] = v; }
  console.log(s, 'done');
}
const md = ['# fit scan', '', '| menu | size | problem |', '|---|---|---|']; let n = 0;
for (const [k, by] of Object.entries(rows)) for (const [s, v] of Object.entries(by)) {
  if (!v.open) continue; const p = [];
  if (v.out.length) p.push('out:' + v.out.join('/') + ` (h ${v.h})`); if (v.side.length) p.push('side: ' + v.side.join(', ')); if (v.scrollX) p.push('scrollX');
  if (v.hud.length) p.push('hud on top: ' + v.hud.join(', ')); if (v.tiny.length) p.push('tiny: ' + v.tiny.join(', '));
  if (p.length) { md.push(`| ${k} | ${s} | ${p.join(' · ')} |`); n++; }
}
md.push('', `${n} problems · menus opened: ${Object.keys(rows).length}`, 'not opened: ' + Object.entries(rows).filter(([, by]) => !Object.values(by).some(v => v.open)).map(([k]) => k).join(' '));
fs.writeFileSync(path.join(OUT, 'fit.md'), md.join('\n')); console.log(path.join(OUT, 'fit.md'), n, 'problems');
