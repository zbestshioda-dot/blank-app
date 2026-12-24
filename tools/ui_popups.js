'use strict';
// 💬 node tools/ui_popups.js [--sizes 390x844,1280x720] [--only town,closing,news] [--shot] [--out dir]
// Raises notices, banners, catch cards, trade/call requests all at once (in town, with the arrow on, during the fishing contest, over a window, over a small sheet, over the map, while talking)
// and scores each case 0–100: −15 two pop-ups on top of each other / off screen · −12 one covers a button · −8 one covers your own character.
// ~1.7 s a case, 4 browsers at once: one size with everything = 2.5 min, so pick a part: --only guide,contest (situations) or --only stars,fish (what arrives). Writes <out>/popups.md. Exit 1 when anything overlaps. Hook: tools/ui_popups_hook.js.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const OUT = path.resolve(String(arg('out', fs.mkdtempSync(path.join(os.tmpdir(), 'lt-pop-'))))); fs.mkdirSync(OUT, { recursive: true });
const sizes = String(arg('sizes', '390x844,320x568,360x560,430x932,844x390,640x360,568x320,768x1024,1280x720,1920x1080')).split(',');
const touch = s => Math.min(...s.split('x').map(Number)) <= 500, jobs = [[], [], [], []];
sizes.filter(touch).forEach((s, i) => jobs[i % 2].push(s)); sizes.filter(s => !touch(s)).forEach((s, i) => jobs[2 + i % 2].push(s));
Promise.all(jobs.map((z, i) => z.length && new Promise(res => {
  const t = spawn(process.execPath, [path.join(__dirname, 'play.js'), '--uitest', '--port', String(+arg('port', 4310) + i), ...(touch(z[0]) ? ['--phone'] : []), '--size', z[0], '--set', 'career=police,money=50000,gems=500,lv=30,ob={"s":5;"done":1}', '--hook', path.join(__dirname, 'ui_popups_hook.js'), '--out', path.join(OUT, `end_${i}.png`)], { env: { ...process.env, UP_OUT: OUT, UP_SIZES: z.join(','), UP_N: String(i), ...(arg('shot') ? { UP_SHOT: '1' } : {}), UP_ONLY: String(arg('only', '')) } });
  let l = ''; t.stdout.on('data', d => l += d); t.stderr.on('data', d => l += d); t.on('exit', () => { const e = l.split('page errors:')[1] || l.slice(-300); if (!/^\s*none/.test(e)) console.log(z.join(','), 'page errors:', e.trim().slice(0, 900)); res(); });
}))).then(() => {
  const rows = [0, 1, 2, 3].flatMap(i => { try { return JSON.parse(fs.readFileSync(path.join(OUT, `pop_${i}.json`))); } catch { return []; } }), ok = rows.filter(r => r.score != null), avg = a => a.length ? Math.round(a.reduce((x, r) => x + r.score, 0) / a.length) : 0;
  const md = [`# pop-up score · average ${avg(ok)} · ${ok.length} cases · ${ok.filter(r => r.score < 100).length} with overlaps`, 'per situation: ' + [...new Set(ok.map(r => r.st))].map(k => k + ' ' + avg(ok.filter(r => r.st === k))).join(' · '), 'per size: ' + sizes.map(k => k + ' ' + avg(ok.filter(r => r.s === k))).join(' · '), '', '| size | where | what | score | problem |', '|---|---|---|---|---|',
    ...ok.filter(r => r.score < 100).sort((a, b) => a.score - b.score).map(r => `| ${r.s} | ${r.st} | ${r.ev} | ${r.score} | ${[r.over.length && 'overlap ' + r.over.join(', '), r.block.length && 'covers ' + r.block.join(', '), r.off.length && 'off ' + r.off.join(', '), r.face.length && 'on player ' + r.face.join(', ')].filter(Boolean).join(' · ')} |`), ...rows.filter(r => r.err).map(r => `ERR ${r.s} ${r.st} ${r.ev}: ${r.err}`)];
  fs.writeFileSync(path.join(OUT, 'popups.md'), md.join('\n')); console.log(md.slice(0, 3).join('\n')); console.log(path.join(OUT, 'popups.md')); process.exit(ok.some(r => r.score < 100) ? 1 : 0);
});
