'use strict';
// the model part of tools/sharp_buildings.py: every picture of <dir>/in goes 2x into <dir>/out (runs in the browser that is here already; the packages live in <dir>)
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const U = path.resolve(process.argv[2] || '.'), names = (process.argv[3] ? process.argv.slice(3) : Object.keys(JSON.parse(fs.readFileSync(U + '/jobs.json')))).filter(n => !fs.existsSync(`${U}/out/${n}.png`)), T = { js: 'text/javascript', wasm: 'application/wasm', json: 'application/json', png: 'image/png' };
const s = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(U, u); if (u === '/') return r.writeHead(200, { 'content-type': 'text/html', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }), r.end('<body></body>');
  try { const b = fs.readFileSync(f); r.writeHead(200, { 'content-type': T[u.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(), p = await b.newPage(), nm = 'node_modules/'; await p.goto(`http://localhost:${s.address().port}/`);
  for (const u of ['@tensorflow/tfjs/dist/tf.min.js', '@tensorflow/tfjs-backend-wasm/dist/tf-backend-wasm.min.js', '@upscalerjs/esrgan-medium/dist/umd/models/esrgan-medium/src/x2/index.min.js', 'upscaler/dist/browser/umd/upscaler.min.js']) await p.addScriptTag({ url: '/' + nm + u });
  await p.evaluate(async () => { tf.wasm.setWasmPaths('/node_modules/@tensorflow/tfjs-backend-wasm/dist/'); await tf.setBackend('wasm'); await tf.ready(); window.up = new Upscaler({ model: { ...ESRGANMedium2x, path: '/node_modules/@upscalerjs/esrgan-medium/models/x2/model.json' } }); });
  for (const n of names) { const d = await p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); return up.upscale(i, { patchSize: 96, padding: 8, output: 'base64' }); }, `/in/${encodeURIComponent(n)}.png`); fs.writeFileSync(`${U}/out/${n}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(n); }
  await b.close(); s.close();
});
