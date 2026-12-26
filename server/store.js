'use strict';
// Player storage. Uses Postgres when DATABASE_URL is set (survives redeploys),
// otherwise falls back to a local JSON file.
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'players.json');
// One-time restore: if the save file doesn't exist yet (a fresh volume), start from seed/players.json
// when it was deployed alongside the code. Kept out of git (.gitignore) because it holds every player's PIN.
const SEED = path.join(__dirname, '..', 'seed', 'players.json');
const URL = process.env.DATABASE_URL;
let pool = null;

// STORAGE=file: keep every player on the volume (DATA_DIR) even when DATABASE_URL is still set. The first boot without a save
// file copies every record out of Postgres once (read only), writes it to the volume, then never talks to Postgres again.
// If that copy fails or comes back empty the server refuses to start: it never opens with an empty town.
const FILE_MODE = process.env.STORAGE === 'file';
async function importFromPg() {
  const { Pool } = require('pg');
  const p = new Pool({ connectionString: URL, ssl: /localhost|127\.0\.0\.1/.test(URL) ? false : { rejectUnauthorized: false }, max: 1 });
  try {
    const rows = (await p.query('SELECT data FROM players')).rows.map(x => x.data);
    if (!rows.some(r => r && r.name)) throw new Error('Postgres returned no players: not starting with an empty town');
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const txt = JSON.stringify(rows);
    fs.writeFileSync(path.join(DATA_DIR, 'players.pg-import.json'), txt);   // the untouched copy, kept beside the live file
    fs.writeFileSync(FILE + '.tmp', txt); fs.renameSync(FILE + '.tmp', FILE);
    console.log(`storage: imported ${rows.length} records from Postgres into ${FILE}`);
  } finally { await p.end().catch(() => {}); }
}
async function init() {
  if (FILE_MODE && URL && !fs.existsSync(FILE)) await importFromPg();
  if (FILE_MODE && !fs.existsSync(FILE) && !fs.existsSync(SEED)) throw new Error(`no players file at ${FILE}: not starting with an empty town (restore a backup onto the volume first)`);
  if (!URL || FILE_MODE) { console.log('storage: local file (' + FILE + ')' + (URL ? ' — STORAGE=file, Postgres no longer used' : FILE_MODE ? ' — on the volume' : ' — set DATABASE_URL for permanent storage')); return; }
  const { Pool } = require('pg');
  const local = /localhost|127\.0\.0\.1/.test(URL);
  pool = new Pool({ connectionString: URL, ssl: local ? false : { rejectUnauthorized: false }, max: 3 });
  pool.on('error', e => console.error('db pool error', e.message));
  await pool.query(`CREATE TABLE IF NOT EXISTS players (
    name_lc text PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`);
  console.log('storage: Postgres');
}

async function loadAll() {
  if (pool) { const r = await pool.query('SELECT data FROM players'); return r.rows.map(x => x.data); }
  if (!fs.existsSync(FILE) && fs.existsSync(SEED)) {
    try { const rows = JSON.parse(fs.readFileSync(SEED, 'utf8')); console.log('storage: restored ' + rows.length + ' records from ' + SEED); return rows; }
    catch (e) { console.error('seed unreadable:', e.message); }
  }
  if (!fs.existsSync(FILE)) return [];
  const rows = JSON.parse(fs.readFileSync(FILE, 'utf8')), n = JR.replay(rows); if (n) console.log(`storage: ${n} records from the notes since the last save`); return rows;   // a broken file throws: never open (and then save) an empty town over it
}

// records: array of plain objects with .name. In file mode `all` (every player) is written instead.
async function save(records, all, full) {
  if (pool) {
    if (!records.length) return;
    const names = records.map(r => (r.login || r.name).toLowerCase());   // the login ID is the key
    const datas = records.map(r => JSON.stringify(r));
    await pool.query(
      `INSERT INTO players (name_lc, data, updated_at)
       SELECT n, d::jsonb, now() FROM unnest($1::text[], $2::text[]) AS t(n, d)
       ON CONFLICT (name_lc) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`, [names, datas]);
    return;
  }
  // file mode: keep each player's JSON text cached and only re-encode the ones that changed, then write without blocking
  // the game (encoding every player at once froze the server for a moment every save = lag for everyone).
  // Everything is re-encoded from scratch every few minutes in case something changed an offline player quietly.
  // The full re-encode and the write both go in small pieces with a pause between them (one big block of 1,400+ players
  // stalled every game loop for a moment = everyone felt a hitch every 5 minutes / every save).
  // 🧯 a record that can't be turned into text keeps its last saved copy: the other players are still written
  const enc = r => { try { return JSON.stringify(r); } catch (e) { console.error('[save] one record skipped · ' + key(r), e); return cache.get(key(r)); } }, put = (m, r) => { const s = enc(r); if (s) m.set(key(r), s); };
  const t = Date.now(), key = r => String(r.login || r.name).toLowerCase(), yieldNow = () => new Promise(r => setImmediate(r));
  if (full || !cache.size || t - fullAt > 5 * 60e3) {
    const fresh = new Map(); let n = 0;
    for (const r of (typeof all === 'function' ? all() : all)) { put(fresh, r); if (++n % 100 === 0) await yieldNow(); }
    cache.clear(); for (const [k, v] of fresh) cache.set(k, v); fullAt = t;
  } else for (const r of records) put(cache, r);
  await fs.promises.mkdir(DATA_DIR, { recursive: true });
  const fh = await fs.promises.open(FILE + '.tmp', 'w'), vals = [...cache.values()];
  try {
    for (let i = 0; i < vals.length; i += 200) await fh.write((i ? ',' : '[') + vals.slice(i, i + 200).join(','));
    await fh.write(vals.length ? ']' : '[]'); await fh.sync?.();
  } finally { await fh.close(); }
  await fs.promises.rename(FILE + '.tmp', FILE);
  await JR.fresh(cache).catch(e => console.error('[journal] ' + e.message));   // (players.json is whole: that is what counts)
}
const cache = new Map(), JR = require('./journal')(path.join(DATA_DIR, 'players.journal'), FILE); let fullAt = 0;
// 📓 between two saves: the players in town, in one short line (journal.js); → how many were written. Nothing here marks anybody as saved.
async function note(records) {
  if (pool || !fs.existsSync(FILE)) return 0;
  return JR.note(records, r => { try { return JSON.stringify(r); } catch { return ''; } });
}

// 🗄️ daily backups: one gzipped copy of every record per Thai day, the newest BK_KEEP kept (Postgres table `backups`, or DATA_DIR/backups/)
const BK_KEEP = 7, BK_DIR = path.join(DATA_DIR, 'backups'), bkFile = day => path.join(BK_DIR, `players-${day}.json.gz`);
const okDay = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d));
let bkTable = false;
async function bkInit() { if (pool && !bkTable) { await pool.query('CREATE TABLE IF NOT EXISTS backups (day text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), n int NOT NULL, data bytea NOT NULL)'); bkTable = true; } }
async function hasBackup(day) {
  if (pool) { await bkInit(); return (await pool.query('SELECT 1 FROM backups WHERE day = $1', [day])).rowCount > 0; }
  return fs.existsSync(bkFile(day));
}
async function backup(day, rows) {   // first copy of the day wins (a later call the same day does nothing)
  if (!okDay(day)) throw new Error('bad day ' + day);
  const buf = await new Promise((res, rej) => zlib.gzip(JSON.stringify(rows), (e, b) => e ? rej(e) : res(b)));
  if (pool) {
    await bkInit();
    await pool.query('INSERT INTO backups (day, n, data) VALUES ($1, $2, $3) ON CONFLICT (day) DO NOTHING', [day, rows.length, buf]);
    await pool.query(`DELETE FROM backups WHERE day NOT IN (SELECT day FROM backups ORDER BY day DESC LIMIT ${BK_KEEP})`);
  } else {
    await fs.promises.mkdir(BK_DIR, { recursive: true });
    if (!fs.existsSync(bkFile(day))) { await fs.promises.writeFile(bkFile(day) + '.tmp', buf); await fs.promises.rename(bkFile(day) + '.tmp', bkFile(day)); }
    const old = (await fs.promises.readdir(BK_DIR)).filter(f => /^players-\d{4}-\d{2}-\d{2}\.json\.gz$/.test(f)).sort().reverse().slice(BK_KEEP);
    for (const f of old) await fs.promises.unlink(path.join(BK_DIR, f)).catch(() => {});
  }
  return buf.length;
}
async function listBackups() {   // newest first: [{ day, n, mb }]
  if (pool) { await bkInit(); return (await pool.query('SELECT day, n, length(data) AS b FROM backups ORDER BY day DESC')).rows.map(r => ({ day: r.day, n: r.n, mb: +(r.b / 1e6).toFixed(1) })); }
  if (!fs.existsSync(BK_DIR)) return [];
  return (await fs.promises.readdir(BK_DIR)).filter(f => /^players-.*\.json\.gz$/.test(f)).sort().reverse()
    .map(f => ({ day: f.slice(8, 18), n: null, mb: +(fs.statSync(path.join(BK_DIR, f)).size / 1e6).toFixed(1) }));
}
async function readBackup(day) {   // every record of that day's copy, or null
  if (!okDay(day)) return null;
  let buf;
  if (pool) { await bkInit(); const r = await pool.query('SELECT data FROM backups WHERE day = $1', [day]); buf = r.rows[0]?.data; }
  else if (fs.existsSync(bkFile(day))) buf = await fs.promises.readFile(bkFile(day));
  if (!buf) return null;
  return JSON.parse(await new Promise((res, rej) => zlib.gunzip(buf, (e, b) => e ? rej(e) : res(b.toString('utf8')))));
}

async function close() { if (pool) await pool.end().catch(() => {}); }
const fileSize = () => { try { return pool ? 0 : fs.statSync(FILE).size; } catch { return 0; } };
module.exports = { DATA_DIR, fileSize, init, loadAll, save, note, close, backup, hasBackup, listBackups, readBackup };
