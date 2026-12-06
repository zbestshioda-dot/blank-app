'use strict';
// 📦 static files: ETag + gzip for text, built off the main thread (gzipSync level 9 on the 1.7 MB game.js froze the server
// for the first visitor after each deploy). At most 64 MB stays in RAM (every file once could hold ~110 MB of a 1 GB machine).
const crypto = require('crypto'), zlib = require('zlib');
const KEEP_MAX = 8 * 1024 * 1024, BUDGET = 64 * 1024 * 1024;   // bytes: one file / all kept files; the rest is read from disk each time
const isText = file => /\.(html|js|css|json|svg|webmanifest)$/.test(file);
const keep = (buf, used) => buf.length <= KEEP_MAX && used + buf.length <= BUDGET;
function entry(file, buf, cb) {   // cb({ buf, etag, gz })
  const f = { buf, etag: '"' + crypto.createHash('sha1').update(buf).digest('base64').slice(0, 16) + '"', gz: null };
  if (!isText(file)) return cb(f);
  zlib.gzip(buf, { level: 6 }, (e, gz) => { if (!e) f.gz = gz; cb(f); });
}
module.exports = { entry, keep, isText, KEEP_MAX, BUDGET };
