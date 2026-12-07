'use strict';
// 🐞 bug reports over HTTP for the dev tool (skill "แก้บัค"): GET /api/bugs lists the open reports, GET /api/bugs/img?t=&login= one screenshot,
// POST /api/bugs/done {t, login, text?} marks one fixed and mails the reporter. Needs header "Authorization: Bearer <BUG_TOKEN>";
// GET /api/bugs/stats = the God mode 📊 graphs data (adminStats); GET /api/bugs/player?login= one reporter's gear + money history; GET /api/bugs/holders?item= who holds one item; POST /api/bugs/give {login,item,qty,text} mails an item back.
// without a BUG_TOKEN (20+ chars) on the server the whole API answers 404.
const crypto = require('crypto');
const authed = (req, token) => {
  if (!token || token.length < 20) return false;
  const got = Buffer.from(String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')), want = Buffer.from(token);
  return got.length === want.length && crypto.timingSafeEqual(got, want);
};
const open = bugs => bugs.filter(b => !b.done && !b.rep).slice(-60).map(({ img, ...b }) => ({ ...b, img: img ? 1 : 0 }));
// what a player owns of gear right now + where it may have gone (bag, upgrades, market listings, last money lines)
const gearView = a => ({ gear: Object.fromEntries(Object.entries(a.inv || {}).filter(([k]) => /^gr_/.test(k))), gup: a.gup || [],
  listings: (a.listings || []).filter(L => /^gr_/.test(L.item)), ledger: a.ledger || [] });
// trace(all players, seller, item name, gear type/level or null, today's sold count): who was told "<seller> sold you <item>", who is upgrading that piece
function trace(all, seller, name, g, sold) {
  const notes = [], ups = [];
  for (const o of all) {
    for (const n of o.lbn || []) if (seller && n.text.includes(seller.name) && n.text.includes(name)) notes.push({ to: o.login, t: n.t, text: n.text });
    if (g) for (const u of o.gup || []) if (u.t === g.t && u.to === g.lv + 1) ups.push({ who: o.login, to: u.to, done: u.done });
  }
  return { soldToday: sold || 0, notes, ups };
}
const find = (bugs, t, login) => bugs.find(x => x.t === +t && (x.login || '') === (login || ''));
// handle(req, res, url, { token, bugs: () => list, done: (bug, text) => result string or null }) → true when the request was ours
function handle(req, res, url, o) {
  if (!url.startsWith('/api/bugs')) return false;
  const out = (code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(type === 'application/json' ? JSON.stringify(body) : body); };
  if (!authed(req, o.token)) { out(404, { err: 'not found' }); return true; }
  const q = new URL(req.url, 'http://x').searchParams, bugs = o.bugs();
  if (url === '/api/bugs' && req.method === 'GET') { out(200, open(bugs)); return true; }
  if (url === '/api/bugs/stats' && req.method === 'GET' && o.stats) { out(200, o.stats()); return true; }
  if (url === '/api/bugs/player' && req.method === 'GET' && o.player) {   // 🔎 one reporter's gear, upgrades, listings and money history (to check "my item vanished")
    const a = o.player(String(q.get('login') || '').toLowerCase()); if (!a) { out(404, { err: 'no such player' }); return true; }
    out(200, gearView(a)); return true;
  }
  if (url === '/api/bugs/trace' && req.method === 'GET' && o.trace) {   // 🔎 did a reporter sell one item? (notes to buyers, today's sales count, upgrades made from it)
    const id = String(q.get('item') || ''); if (!/^[a-z0-9_]{1,40}$/.test(id)) { out(400, { err: 'bad item' }); return true; }
    out(200, o.trace(String(q.get('login') || '').toLowerCase(), id)); return true;
  }
  if (url === '/api/bugs/holders' && req.method === 'GET' && o.holders) {   // 🔎 who has one item (to trace a piece that changed hands)
    const id = String(q.get('item') || ''); if (!/^[a-z0-9_]{1,40}$/.test(id)) { out(400, { err: 'bad item' }); return true; }
    out(200, o.holders(id)); return true;
  }   // 📊 God mode วัดผล numbers (totals only)
  if (url === '/api/bugs/img' && req.method === 'GET') {
    const mt = /^data:(image\/\w+);base64,(.*)$/.exec(find(bugs, q.get('t'), q.get('login'))?.img || '');
    if (!mt) out(404, { err: 'no image' }); else out(200, Buffer.from(mt[2], 'base64'), mt[1]);
    return true;
  }
  if (url === '/api/bugs/give' && req.method === 'POST' && o.give) {   // ↩️ give back an item a reporter lost to a bug: one letter with the item attached, max 5
    let body = ''; req.on('data', c => { body += c; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      let m = {}; try { m = JSON.parse(body); } catch { }
      const q = Math.floor(+m.qty) || 1, id = String(m.item || '');
      if (!/^[a-z0-9_]{1,40}$/.test(id) || q < 1 || q > 5) return out(400, { err: 'bad item/qty' });
      const r = o.give(String(m.login || '').toLowerCase(), id, q, String(m.text || '').slice(0, 500));
      out(r ? 200 : 404, r ? { ok: 1, to: r } : { err: 'no such player or item' });
    });
    return true;
  }
  if (url === '/api/bugs/done' && req.method === 'POST') {
    let body = ''; req.on('data', c => { body += c; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      let m = {}; try { m = JSON.parse(body); } catch { }
      const b = find(bugs, m.t, m.login); if (!b) return out(404, { err: 'no such report' });
      out(200, { ok: 1, mail: o.done(b, String(m.text || '')) || '' });
    });
    return true;
  }
  out(404, { err: 'not found' }); return true;
}
module.exports = { authed, open, find, gearView, trace, handle };
