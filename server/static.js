'use strict';
// 📦 static files: ETag + gzip for text, built off the main thread (gzipSync level 9 on the 1.7 MB game.js froze the server
// for the first visitor after each deploy). At most 64 MB stays in RAM (every file once could hold ~110 MB of a 1 GB machine).
const crypto = require('crypto'), zlib = require('zlib');
const KEEP_MAX = 8 * 1024 * 1024, BUDGET = 64 * 1024 * 1024;   // bytes: one file / all kept files; the rest is read from disk each time
const isText = file => /\.(html|js|css|json|svg|webmanifest)$/.test(file);
const keep = (buf, used) => buf.length <= KEEP_MAX && used + buf.length <= BUDGET;
// Brotli (q11, ~25% smaller than gzip: game.js 540 → 404 KB) takes ~2 s, so it is made in the background after gzip and used once ready.
// One file at a time: four at once took every thread, and for the first visitors after a deploy each picture waited seconds behind them.
const BR = { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } };
let brLast = Promise.resolve();
function entry(file, buf, cb) {   // cb({ buf, etag, gz, br })
  const f = { buf, etag: '"' + crypto.createHash('sha1').update(buf).digest('base64').slice(0, 16) + '"', gz: null, br: null };
  if (!isText(file)) return cb(f);
  zlib.gzip(buf, { level: 6 }, (e, gz) => { if (!e) f.gz = gz; cb(f); if (buf.length > 1024) brLast = brLast.then(() => new Promise(done => zlib.brotliCompress(buf, BR, (e2, br) => { if (!e2) f.br = br; done(); }))); });
}
// which bytes to send for this Accept-Encoding: { body, enc } (enc null = plain)
function pick(f, ae = '') {
  if (f.br && /\bbr\b/.test(ae)) return { body: f.br, enc: 'br' };
  if (f.gz && /\bgzip\b/.test(ae)) return { body: f.gz, enc: 'gzip' };
  return { body: f.buf, enc: null };
}
// 🧩 the page code is split into parts (public/ground.js, …) but must run inside game.js's one wrapper (it keeps its names
// private): a line `//#part ground.js` in game.js is replaced by that file when game.js is served. read(name) gives the text.
const PART = /^\/\/#part ([\w.-]+\.js)[ \t]*$/gm;
// 🎨 the same for the look: style.css is a list of `/*#part css/shift.css*/` lines, the order counts
const CSS = /^\/\*#part (css\/[\w-]+\.css)\*\/\n/gm;
function parts(file, buf, read, build = '') {   // build: written into game.js as '@BUILD@', so a page knows how old it is itself
  if (/(^|[\\/])style\.css$/.test(file)) return Buffer.from(buf.toString('utf8').replace(CSS, (_, n) => read(n)));
  if (!/(^|[\\/])game\.js$/.test(file)) return buf;
  let s = buf.toString('utf8'); if (build) s = s.replace(/(['"`])@BUILD@\1/, `'${build}'`);   // (on the live site the parts are joined and minified before the server starts: join_parts.js leaves the mark in)
  if (!s.includes('//#part ')) return Buffer.from(s);
  return Buffer.from(s.replace(PART, (_, n) => read(n).replace(/^'use strict';\n/, '')));
}
const partNames = src => [...src.matchAll(PART), ...src.matchAll(CSS)].map(m => m[1]);
module.exports = { entry, pick, keep, isText, parts, partNames, KEEP_MAX, BUDGET };
