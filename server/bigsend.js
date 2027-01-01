'use strict';
// 📦 one big message, packed (2 Jan: the first message of a login is 1.6 MB, a phone waited up to 5 s for it; packed 0.25 MB).
// Only for a page that says it can unpack (`z: 1` in its login, public/network.js). Packed beside the game's own work; whatever is sent to the same player meanwhile waits in line, so the order never changes.
const zlib = require('zlib');
module.exports = function bigSend(ws, obj) {
  if (!ws || ws.readyState !== 1) return; const s = JSON.stringify(obj); if (!ws.z || Object.hasOwn(ws, 'send')) return ws.send(s);
  const line = []; ws.send = (...a) => { line.push(a); };
  zlib.gzip(s, { level: 3 }, (e, b) => { delete ws.send; ws.send(e ? s : b); for (const a of line) ws.send(...a); });
};
