'use strict';
// ฤกษ์ดี (folder rerkdee/), the owner's fortune-telling website, not a game: its page is served at /rerkdee/ of this site.
// Everything is worked out in the visitor's browser: nothing is sent back, nothing is stored. Only the files of the page exist for the outside.
const path = require('path'), DIR = path.join(__dirname, '..', 'rerkdee');
const FILE = /^(index\.html|style\.css|leaf\.webp|share\.jpg|(astro|suriya|data|reading|shop|app)\.js|fonts\/[\w-]+\.woff2)$/;
module.exports = {
  // the folder a page address belongs to (null = not ours)
  root: url => url.startsWith('/rerkdee/') ? { dir: DIR, rel: url.slice(9) || 'index.html' } : null,
  handle: (req, res, url) => {
    if (url === '/rerkdee') { res.writeHead(301, { Location: '/rerkdee/' }); res.end(); return true; }
    const r = module.exports.root(url); if (!r || FILE.test(r.rel)) return false;
    res.writeHead(404); res.end('not found'); return true;
  },
};
