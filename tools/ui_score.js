'use strict';
// 📊 node tools/ui_score.js [--sizes 390x844,1280x720] [--only bag,@map] [--shot] [--out dir]
// Opens every window (+ phone tabs + big map) in a real browser at many screen sizes and scores each 0–100:
// fits the screen 30 · nothing on top + ✕ works 25 · little scrolling 25 · buttons big + apart 12 · text readable 8.
// Four browsers at once (~2–3 min for all sizes; one size ~1 min). Writes <out>/score.md + score.json. Hook: tools/ui_score_hook.js.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const OUT = path.resolve(String(arg('out', fs.mkdtempSync(path.join(os.tmpdir(), 'lt-score-'))))); fs.mkdirSync(OUT, { recursive: true });
const sizes = String(arg('sizes', '390x844,320x568,430x932,844x390,640x360,768x1024,1280x720,1920x1080')).split(',');
const touch = s => Math.min(...s.split('x').map(Number)) <= 500, jobs = [[], [], [], []];
sizes.filter(touch).forEach((s, i) => jobs[i % 3].push(s)); sizes.filter(s => !touch(s)).forEach(s => jobs[3].push(s));
const D = require('../server/data'), ids = Object.keys(D.ITEMS || {}).filter(k => D.ITEMS[k].kind !== 'gear').slice(0, 60);
const inv = '{' + ids.map((k, i) => `"${k}":${1 + i % 9}`).join(';') + '}';   // a mid-game player: full bag, house, pets (long lists show up)
const pets = '[' + Object.keys(D.PETS || {}).slice(0, 12).join('|') + ']', outfits = '[' + Object.keys(D.OUTFITS || {}).slice(0, 14).join('|') + ']';
const SET = `career=police,money=5000000,gems=500,lv=30,virtue=1000,house=3,ob={"s":5;"done":1},inv=${inv},pets=${pets},outfits=${outfits}`;
Promise.all(jobs.map((z, i) => z.length && new Promise(res => {
  const ph = touch(z[0]), t = spawn(process.execPath, [path.join(__dirname, 'play.js'), '--uitest', '--port', String(+arg('port', 4210) + i), ...(ph ? ['--phone'] : []), '--size', z[0], '--set', SET, '--hook', path.join(__dirname, 'ui_score_hook.js'), '--out', path.join(OUT, `end_${i}.png`)],
    { env: { ...process.env, US_OUT: OUT, US_SIZES: z.join(','), US_N: String(i), ...(arg('only') ? { US_ONLY: arg('only') } : {}), ...(arg('shot') ? { US_SHOT: '1' } : {}) } });
  let l = ''; t.stdout.on('data', d => l += d); t.stderr.on('data', d => l += d); t.on('exit', () => { const e = l.split('page errors:')[1] || l.slice(-300); if (!/^\s*none/.test(e)) console.log(z.join(','), 'page errors:', e.trim().slice(0, 900)); res(); });
}))).then(() => {
  const rows = [0, 1, 2, 3].flatMap(i => { try { return JSON.parse(fs.readFileSync(path.join(OUT, `rows_${i}.json`))); } catch { return []; } }), by = {};
  for (const r of rows) (by[r.k] = by[r.k] || {})[r.s] = r;
  const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null, why = r => [r.off?.length && 'ล้นจอ ' + r.off.join('/'), r.side && 'side ' + r.sideN, r.clip && 'clip "' + r.clipN + '"', r.open && !r.x && '✕ blocked ' + (r.xBy || ''), r.cover?.length && 'on top ' + r.cover.join(','), r.screens > 1.6 && 'scroll ' + r.screens + (r.nav ? '' : ' no-nav'), r.small?.length && 'small ' + r.small.slice(0, 3).join(', '), r.over && 'touching ' + r.overN, r.tiny && 'tiny ' + r.tinyN + '×' + r.tiny].filter(Boolean).join(' · ');
  const used = sizes.filter(s => rows.some(r => r.s === s)), L = Object.entries(by).map(([k, v]) => ({ k, v, a: avg(Object.values(v).map(r => r.score).filter(n => n != null)) })), op = L.filter(x => x.a != null).sort((a, b) => a.a - b.a);
  const md = [`# window score · average ${avg(op.map(x => x.a))} · ${op.length} windows · ${op.filter(x => x.a < 80).length} under 80`, '', '| window | avg | ' + used.join(' | ') + ' | worst |', '|---|---|' + used.map(() => '---').join('|') + '|---|',
    ...op.map(x => { const w = Object.values(x.v).filter(r => r.score != null).sort((a, b) => a.score - b.score)[0]; return `| ${x.k} | ${x.a} | ${used.map(s => x.v[s]?.score ?? '–').join(' | ')} | ${w.s}: ${why(w)} |`; }), '', 'per size: ' + used.map(s => s + ' ' + avg(rows.filter(r => r.s === s && r.score != null).map(r => r.score))).join(' · '), 'not opened: ' + L.filter(x => x.a == null).map(x => x.k).join(' ')];
  fs.writeFileSync(path.join(OUT, 'score.md'), md.join('\n')); fs.writeFileSync(path.join(OUT, 'score.json'), JSON.stringify(rows));
  console.log(md[0]); console.log(md[md.length - 2]); console.log(path.join(OUT, 'score.md'));
});
