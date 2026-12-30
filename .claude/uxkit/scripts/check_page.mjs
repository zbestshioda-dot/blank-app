#!/usr/bin/env node
// Lifetown: one command for one page. Takes the place of the kit's accuracy_report.mjs, which only tested the kit itself.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const file = process.argv[2], G = fileURLToPath(new URL('gate.mjs', import.meta.url));
if (!file) { console.log('Usage: node check_page.mjs <page.html>'); process.exit(2); }
const jobs = [['measure_render.mjs', file], ['measure_render.mjs', '--dark', file], ['verify_states.mjs', file], ['axe_audit.mjs', file],
  ['verify_responsive.mjs', file], ['verify_overflow.mjs', file], ['verify_target_size.mjs', file], ['verify_keyboard.mjs', file]];
let ok = 0;
const run = a => new Promise(done => {
  let out = ''; const p = spawn(process.execPath, [G, ...a], { env: { ...process.env, DS_REQUIRE_BROWSER: '1' } });
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
  p.on('close', c => { if (!c) ok++; console.log(`${c ? 'FAIL' : 'ok  '} ${a.join(' ')}`); if (c) console.log(out.trim().split('\n').slice(-12).join('\n')); done(); });
});
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await run(jobs.shift()); }));
console.log(`${ok}/8`); process.exit(ok === 8 ? 0 : 1);
