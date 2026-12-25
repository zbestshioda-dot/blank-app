'use strict';
// 📐 HUD layout regression (15 Dec): boots the game in a real browser (tools/play.js), walks the screen sizes below and fails if
// a HUD control leaves the screen, two controls overlap, the page scrolls sideways, or a control is under 40 px
// (low but wide lines are skipped; a small button whose finger area is widened in CSS counts as big). Not in npm test (4 browsers at once, ~1 min).
//   node tools/uifit_check.js [--out dir]   → prints one line per problem, exit 1 if any
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const i = process.argv.indexOf('--out'), OUT = i > 0 ? process.argv[i + 1] : fs.mkdtempSync(path.join(os.tmpdir(), 'uifit-'));
const P = ['320x568', '360x640', '360x800', '375x667', '375x812', '390x844', '393x852', '412x915', '430x932', '480x960', '600x960', '768x1024', '820x1180', '1024x1366'];
const PH = [...P, ...P.map(s => s.split('x').reverse().join('x')), '350x700', '700x350', '960x540', '1024x600'], LEFT = process.argv.includes('--lefty');   // --lefty: the left-handed layout
const runs = [...[0, 1, 2].map(k => ['phone' + k, PH.filter((s, i) => i % 3 === k), ['--phone']]), ['desk', ['1280x720', '1366x768', '1440x900', '1920x1080'], ['--size', '1280x720']]];
const KNOWN = { '568x320': /mailFab × #stick/ };   // the smallest phone of all, sideways: no room left under the card
const SKIP = /cbOpen|qline|stFold|cardToggle|qRow|mailFab|msLine|chatBo|cbResize|cbFold|cbIn|cbForm/;
let bad = 0;
const one = ([name, sizes, args], k) => new Promise(done => {
  const dir = path.join(OUT, name); fs.mkdirSync(dir, { recursive: true }); let out = '', err = '';
  const p = spawn(process.execPath, [path.join(__dirname, 'play.js'), ...args, '--init', "try { localStorage.setItem('lt_joyfix', '1'); } catch { }" /* the stick that stays put: the fuller layout of the two */, '--port', String(4190 + k), '--hook', path.join(__dirname, 'uifit_hook.js'), '--out', path.join(dir, '_.png')],
    { env: { ...process.env, RS_OUT: dir, RS_SIZES: sizes.join(','), ...(LEFT ? { RS_EVAL: 'uiLefty(true)' } : {}) } });
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; }); const t = setTimeout(() => p.kill(), 9 * 60e3);
  p.on('close', () => {
    clearTimeout(t); const errs = out.match(/page errors: (.*)/); if (errs && errs[1] !== 'none') { bad++; console.log(name, 'page errors:', errs[1]); }
    let m; try { m = JSON.parse(fs.readFileSync(path.join(dir, 'measure.json'), 'utf8')); } catch { bad++; console.log(name, 'no result', err.slice(-400)); return done(); }
    for (const [s, o] of Object.entries(m)) {
      const small = o.small.map(x => x.split(' ')[0]).filter(x => !SKIP.test(x)), over = o.over.filter(x => !/cbResize|<coach/.test(x) && !KNOWN[s]?.test(x))   // the starter coach tip floats over the HUD on purpose (a modal hint);
      if (o.hscroll || o.off.length || over.length || small.length) { bad++; console.log(s, JSON.stringify({ sideways: o.hscroll, off: o.off, over, small })); }
    }
    done();
  });
});
Promise.all(runs.map(one)).then(() => { console.log(bad ? `${bad} problem(s) · screenshots in ${OUT}` : `ok · ${OUT}`); process.exit(bad ? 1 : 0); });
