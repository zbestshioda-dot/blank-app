'use strict';
const { request, expect } = require('@playwright/test');
const { fork } = require('node:child_process');
const { once } = require('node:events');
const { Script } = require('node:vm');

async function check() {
  const port = '18181';
  const server = fork(require.resolve('./start'), [], { env: { DEV_PORT: port }, silent: true });
  const done = once(server, 'exit');
  server.stderr.pipe(process.stderr);
  let api;
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Local game startup timeout')), 12000);
      server.stdout.on('data', chunk => {
        if (chunk.toString().includes('Lifetown running')) {
          clearTimeout(timer);
          resolve();
        }
      });
      done.then(() => { clearTimeout(timer); reject(Error('Server stopped')); });
    });
    api = await request.newContext({ baseURL: 'http://127.0.0.1:' + port });
    for (const [url, marker] of Object.entries({
      '/': 'dev.js', '/dev.js': 'townDev', '/game.js': 'townDev.stats.end()', '/fx.js': 'townDev.clip'
    })) {
      const response = await api.get(url);
      expect(response.status()).toBe(200);
      const src = await response.text();
      expect(src).toContain(marker);
      if (url.endsWith('.js')) new Script(src);
    }
    for (const name of ['levelup', 'legend', 'lose']) {
      const response = await api.get('/assets/sfx/' + name + '.mp3');
      expect(response.status()).toBe(200);
      expect((await response.body()).length).toBeGreaterThan(100);
    }
    console.log('OK: local game, bundled scripts, FPS hook and three SFX assets');
  } finally {
    server.kill();
    await api?.dispose();
    await done;
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
