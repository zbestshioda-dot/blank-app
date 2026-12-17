'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const port = Number(process.env.DEV_PORT || 8181);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Invalid DEV_PORT');
const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'lifetown-dev-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
for (const dir of ['public', 'server']) {
  fs.cpSync(path.join(root, dir), path.join(tmp, dir), { recursive: true });
}
// Instrument only the disposable copy. Fail loudly if the relevant code changes.
function patch(file, needle, replacement) {
  const filename = path.join(tmp, file);
  const src = fs.readFileSync(filename, 'utf8');
  if (src.split(needle).length !== 2) throw Error('Check dev hook in ' + file);
  fs.writeFileSync(filename, src.replace(needle, () => replacement));
}
patch('server/index.js', 'server.listen(PORT,', "server.listen(PORT, '127.0.0.1',");
patch('public/index.html', '<script src="fx.js">', '<script src="dev.js"></script><script src="fx.js">');
patch('public/mainloop.js', '  draw(t);', '  townDev.stats.begin(); draw(t); townDev.stats.end();');
patch('public/fx.js', 'function clip(name) {', 'function clip(name) { if (townDev.clip(name, st, CLIP[name])) return true;');
patch('public/fx.js', 'function setOpt(k, v) {', 'function setOpt(k, v) { townDev.adjust({...st, [k]: v});');
require('esbuild').buildSync({
  entryPoints: [path.join(__dirname, 'client.js')], bundle: true, minify: true,
  outfile: path.join(tmp, 'public/dev.js'),
  define: { DEV_DSN: JSON.stringify(process.env.DEV_SENTRY_DSN || '') }
});
const child = spawn(process.execPath, ['server/index.js'], {
  cwd: tmp, stdio: 'inherit',
  env: { NODE_PATH: path.join(root, 'node_modules'), PORT: String(port), DATA_DIR: path.join(tmp, 'data') }
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', code => { process.exitCode = code || 0; });
