'use strict';
// 👆 node tools/ui_press.js [--size 390x844] [--only bag,quests] [--max 26] [--out dir]
// Opens every window and taps every different button in it with real taps (scratch town, test account): page errors, dead buttons, covered buttons,
// "undefined / NaN" on screen, pop-ups piling up. Four browsers share the windows. Writes <out>/press.md. Hook: tools/ui_press_hook.js.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const OUT = path.resolve(String(arg('out', fs.mkdtempSync(path.join(os.tmpdir(), 'lt-press-'))))); fs.mkdirSync(OUT, { recursive: true });
const src = fs.readFileSync(path.join(__dirname, 'ui_score_hook.js'), 'utf8'), words = n => src.match(new RegExp(`const ${n} = '([^']+)'`))[1].split(' '), size = arg('size', '390x844'), only = arg('only')?.split(',');
const list = [{ kind: '@map' }, ...[...new Set(words('KINDS'))].filter(k => k !== 'phone').map(kind => ({ kind })), ...words('TABS').map(tab => ({ kind: 'phone', tab }))].filter(o => !only || only.includes(o.kind + (o.tab ? ':' + o.tab : '')));
const parts = [[], [], [], []]; list.forEach((o, i) => parts[i % 4].push(o));
const D = require('../server/data'), ids = Object.keys(D.ITEMS || {}).filter(k => D.ITEMS[k].kind !== 'gear').slice(0, 60);
const set = `career=police,money=5000000,gems=500,lv=30,virtue=1000,house=3,ob={"s":5;"done":1},inv={${ids.map((k, i) => `"${k}":${1 + i % 9}`).join(';')}},pets=[${Object.keys(D.PETS || {}).slice(0, 12).join('|')}],outfits=[${Object.keys(D.OUTFITS || {}).slice(0, 14).join('|')}]`;
Promise.all(parts.map((z, i) => z.length && new Promise(res => {
  const t = spawn(process.execPath, [path.join(__dirname, 'play.js'), '--uitest', '--port', String(+arg('port', 4510) + i), ...(Math.min(...size.split('x')) <= 500 ? ['--phone'] : []), '--size', size, '--set', set, '--hook', path.join(__dirname, 'ui_press_hook.js'), '--out', path.join(OUT, `end_${i}.png`)], { env: { ...process.env, PR_OUT: OUT, PR_N: String(i), PR_LIST: JSON.stringify(z), PR_MAX: String(arg('max', 26)) } });
  let l = ''; t.stdout.on('data', d => l += d); t.stderr.on('data', d => l += d); t.on('exit', () => { fs.writeFileSync(path.join(OUT, `log_${i}.txt`), l); res(); });
}))).then(() => {
  const rows = [0, 1, 2, 3].flatMap(i => { try { return JSON.parse(fs.readFileSync(path.join(OUT, `press_${i}.json`))); } catch { return []; } }), sum = k => rows.reduce((a, r) => a + r[k].length, 0), taps = rows.reduce((a, r) => a + r.tapped, 0);
  const md = [`# every button · ${size} · ${rows.length}/${list.length} windows · ${taps} taps · ${sum('err')} errors · ${sum('bad')} broken texts · ${sum('dead')} dead/covered · ${sum('stack')} pile-ups`, '', ...rows.filter(r => r.err.length + r.bad.length + r.dead.length + r.stack.length).map(r => `- **${r.k}** (${r.tapped} taps) ` + ['err', 'bad', 'dead', 'stack'].filter(k => r[k].length).map(k => `${k}: ${[...new Set(r[k])].slice(0, 6).join(' ; ')}`).join(' | '))];
  fs.writeFileSync(path.join(OUT, 'press.md'), md.join('\n')); console.log(md[0]); console.log(path.join(OUT, 'press.md')); process.exit(sum('err') + sum('bad') ? 1 : 0);
});
