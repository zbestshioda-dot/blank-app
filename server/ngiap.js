'use strict';
// 🧟 game 4 (เมืองเงียบ, folder ngiap/): its one-room trial (step A, played alone in the page) served at /ngiap/, by link only, and the page tells how it went:
// numbers only, no name, no login, no address kept. Own small file `ngiap.json`, never with the players of Lifetown.
// Shown to admins in God → 📊 วัดผล → เมืองเงียบ (public/goddata.js). What counts as "passed" = ngiap/docs/GDD.md 21.1.
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'ngiap', 'public'), MAX = 4000, IP_MIN = 40, IP_NEW = 60;   // visitors kept · notes a minute / new visitors a day from one address
const KEYS = ['go', 'n', 'win', 'clean', 'radio', 'lure', 'mob', 'see', 'ctl', 'lost'];   // rounds begun / finished / survived / survived unbitten / reached the radio / with a sound to lure · why they think they died
const n = (v, max) => Math.min(max, Math.max(0, Math.round(+v) || 0)), day = t => Math.floor((t + 7 * 3600e3) / 864e5);

function clean(m) {
  if (!m || typeof m !== 'object' || typeof m.id !== 'string' || !/^[a-f0-9]{16}$/.test(m.id)) return null;
  const e = { sec: n(m.sec, 3e6), touch: m.touch ? 1 : 0 }; for (const k of KEYS) e[k] = n(m[k], 9999); for (const k of KEYS.slice(2)) e[k] = Math.min(e[k], e.n); return e;
}
function put(all, id, c, t) {
  const e = all[id] || (all[id] = { t0: t }); for (const k of [...KEYS, 'sec']) e[k] = Math.max(e[k] || 0, c[k]); e.touch = c.touch; e.t = t;
  const ids = Object.keys(all); if (ids.length > MAX) delete all[ids.reduce((a, b) => all[a].t < all[b].t ? a : b)];
}
const med = L => { if (!L.length) return null; const s = [...L].sort((a, b) => a - b); return s[s.length >> 1]; };
// the three questions of GDD 21.1; ok: 1 passed, 0 not, null = fewer than ten people have finished a round
function sum(all, t) {
  const V = Object.values(all), P = V.filter(e => e.n > 0), m = P.length, add = k => P.reduce((a, e) => a + e[k], 0);
  const rule = (name, hit, pc, max) => { const k = P.filter(hit).length, r = m ? k / m * 100 : 0; return { name, k, m, pc, max: max ? 1 : 0, ok: m < 10 ? null : (max ? r <= pc : r >= pc) ? 1 : 0 }; };
  return { seen: V.length, begun: V.filter(e => e.go > 0).length, played: m, today: V.filter(e => day(e.t) === day(t)).length, touch: P.filter(e => e.touch).length, rounds: add('n'), win: add('win'), clean: add('clean'), radio: add('radio'), med: med(P.map(e => e.n)), sec: add('n') ? Math.round(add('sec') / add('n')) : null,
    rules: [rule('เล่นเองครบ 3 รอบ', e => e.n >= 3, 70), rule('เคยใช้เสียงล่อ', e => e.lure > 0, 60), rule('บอกว่าตายเพราะคุมไม่ถนัด', e => e.ctl > 0, 20, 1)],
    why: [['โดนรุม', add('mob')], ['มองไม่ทัน', add('see')], ['คุมไม่ถนัด', add('ctl')], ['ไม่รู้ต้องทำอะไร', add('lost')]].filter(x => x[1]).sort((a, b) => b[1] - a[1]) };
}

// the live side: one file, read at the first need, written at most every 15 s
module.exports = ({ dir, now, ok, ipOf }) => {
  const file = path.join(dir, 'ngiap.json'), lim = new Map(); let all = null, timer = null, busy = false;
  const load = () => { if (all) return all; try { all = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch (e) { all = {}; if (e.code !== 'ENOENT') { console.error('[ngiap] file not read', e.message); try { fs.renameSync(file, file + '.bad'); } catch { /* kept where it is */ } } } return all; };
  const later = () => { if (!timer) { timer = setTimeout(flush, 15e3); timer.unref?.(); } };
  const flush = async () => { timer = null; if (busy) return later(); busy = true; try { await fs.promises.writeFile(file + '.tmp', JSON.stringify(all)); await fs.promises.rename(file + '.tmp', file); } catch (e) { console.error('[ngiap] not saved', e.message); later(); } finally { busy = false; } };
  const allow = (ip, fresh) => { const t = now(), m = Math.floor(t / 6e4), d = day(t); if (lim.size > 5000) lim.clear(); const e = lim.get(ip) || { m, c: 0, d, f: 0 }; if (e.m !== m) { e.m = m; e.c = 0; } if (e.d !== d) { e.d = d; e.f = 0; } lim.set(ip, e); return ++e.c <= IP_MIN && (!fresh || ++e.f <= IP_NEW); };
  return {
    sum: () => sum(load(), now()), flush,
    root: url => url.startsWith('/ngiap/') ? { dir: DIR, rel: url.slice(6) === '/' ? 'index.html' : url.slice(6) } : null,
    handle: (req, res, url) => {
      if (url === '/ngiap') { res.writeHead(301, { Location: '/ngiap/' }); res.end(); return true; }
      if (url !== '/ngiap/stat') return false;
      const end = c => { res.writeHead(c, { 'Cache-Control': 'no-store' }); res.end(); };
      if (req.method !== 'POST' || !ok(req.headers.origin || req.headers.referer)) { end(403); return true; }
      let body = ''; req.on('data', c => { body += c; if (body.length > 1024) req.destroy(); });
      req.on('end', () => { let m; try { m = JSON.parse(body); } catch { return end(400); } const c = clean(m); if (!c) return end(400); if (!allow(ipOf(req), !Object.hasOwn(load(), m.id))) return end(429); put(all, m.id, c, now()); later(); end(204); });
      return true;
    },
  };
};
Object.assign(module.exports, { clean, put, sum, MAX });
