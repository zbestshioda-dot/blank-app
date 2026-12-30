'use strict';
// 🧪 npm test: every server/*.test.js + tools/*.test.js (not the slow payment test: npm run test:pay), several at once (28 Dec: one by one took 4.5 min of every release).
// A test that fails while others run is tried once more alone at the end: only what fails alone too stops the release. JOBS=1 = one by one.
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), root = path.join(__dirname, '..'), JOBS = +process.env.JOBS || Math.min(4, require('os').cpus().length), MAX = 5 * 60e3;
const files = ['server', 'tools'].flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.test.js')).map(f => `${d}/${f}`)).filter(f => f !== 'server/pay.test.js'), t0 = Date.now(), sec = t => ((Date.now() - t) / 1000).toFixed(1);
const run = f => new Promise(res => {
  const t = Date.now(), p = spawn(process.execPath, [f], { cwd: root }); let out = '', late = false; const T = setTimeout(() => { late = true; p.kill('SIGKILL'); }, MAX);
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('error', e => out += e.message);
  p.on('close', code => { clearTimeout(T); const ok = code === 0 && !late; console.log(`== ${f} ${sec(t)}s${ok ? '' : late ? ' TOO SLOW' : ' FAILED'}\n${out.trimEnd()}`); res(ok); });
});
(async () => {
  if (files.length < 200) { console.log('FAIL only', files.length, 'tests found'); process.exit(1); }
  const q = [...files], again = []; let done = 0;
  await Promise.all(Array.from({ length: JOBS }, async () => { while (q.length) { const f = q.shift(); if (!await run(f)) again.push(f); done++; } }));
  const bad = []; for (const f of again) { console.log('-- once more, alone:', f); if (!await run(f)) bad.push(f); }
  console.log(`\n${done} of ${files.length} tests, ${JOBS} at once, ${sec(t0)}s${again.length ? ` · failed beside others: ${again.join(', ')}` : ''}`);
  if (bad.length || done !== files.length) { console.log('FAIL', bad.join(', ')); process.exit(1); } console.log('ok   all tests pass');
})();
