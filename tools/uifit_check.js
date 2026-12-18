'use strict';
// 📐 HUD layout regression (15 Dec): boots the game in a real browser (tools/play.js), walks the screen sizes below and fails if
// a HUD control leaves the screen, two controls overlap, the page scrolls sideways, or a control is under 40 px
// (known small-but-padded ones are skipped: their finger area is widened in CSS). Not in npm test (browser, ~3 min).
//   node tools/uifit_check.js [--out dir]   → prints one line per problem, exit 1 if any
const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const i = process.argv.indexOf('--out'), OUT = i > 0 ? process.argv[i + 1] : fs.mkdtempSync(path.join(os.tmpdir(), 'uifit-'));
const P = ['320x568', '360x640', '360x800', '375x667', '375x812', '390x844', '393x852', '412x915', '430x932', '480x960', '600x960', '768x1024', '820x1180', '1024x1366'];
const runs = [['phone', [...P, ...P.map(s => s.split('x').reverse().join('x')), '350x700', '700x350'], ['--phone']], ['desk', ['1280x720', '1366x768', '1440x900', '1920x1080'], ['--size', '1280x720']]];
const SKIP = /stFold|cardToggle|qRow|mailFab|msLine|chatBo|cbResize|cbFold|cbIn|cbForm/;
let bad = 0;
for (const [name, sizes, args] of runs) {
  const dir = path.join(OUT, name); fs.mkdirSync(dir, { recursive: true });
  const r = spawnSync(process.execPath, [path.join(__dirname, 'play.js'), ...args, '--port', String(4190 + bad % 5 + (name === 'desk' ? 5 : 0)), '--hook', path.join(__dirname, 'uifit_hook.js'), '--out', path.join(dir, '_.png')],
    { env: { ...process.env, RS_OUT: dir, RS_SIZES: sizes.join(',') }, encoding: 'utf8', timeout: 9 * 60e3 });
  const errs = (r.stdout || '').match(/page errors: (.*)/); if (errs && errs[1] !== 'none') { bad++; console.log(name, 'page errors:', errs[1]); }
  let m; try { m = JSON.parse(fs.readFileSync(path.join(dir, 'measure.json'), 'utf8')); } catch { bad++; console.log(name, 'no result', (r.stderr || '').slice(-400)); continue; }
  for (const [s, o] of Object.entries(m)) {
    const small = o.small.map(x => x.split(' ')[0]).filter(x => !SKIP.test(x)), over = o.over.filter(x => !/cbResize|<coach/.test(x))   // the starter coach tip floats over the HUD on purpose (a modal hint);
    if (o.hscroll || o.off.length || over.length || small.length) { bad++; console.log(s, JSON.stringify({ sideways: o.hscroll, off: o.off, over, small })); }
  }
}
console.log(bad ? `${bad} problem(s) · screenshots in ${OUT}` : `ok · ${OUT}`); process.exit(bad ? 1 : 0);
