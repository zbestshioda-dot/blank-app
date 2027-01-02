'use strict';
// Authoritative multiplayer server: HTTP (static client) + WebSocket (game).
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { WebSocketServer } = require('ws');
const D = require('./data');
const ANYF = require('./anyfish')(D.ANY);   // 🐟 dishes that take any common fish
const { turnOf } = require('./furnrot');
const store = require('./store');
const Q = require('./quests');
const MISBOOST = require('./misboost');
const STEPS = require('./steps');   // 👣 may this step be taken?
const HOLD = require('./hold');   // ✋ hand / 🙌 head
const DIG = require('./dig');   // ⛏️ which yard cell the hoe hits
const BUGAPI = require('./bugapi');
const DOCFEE = require('./docfee'), MPERK = require('./mayorperk'), TTS = require('./tts'), ttsLim = { ip: new Map(), day: '', used: 0 };   // 🔊 NPC voice (ElevenLabs)
const TTS_POOL = {   // ElevenLabs ready-made voices, handed out in turn so each NPC sounds different (ELEVENLABS_VOICE_<group> / ELEVENLABS_VOICES override)
  m: ['pNInz6obpgDQGcFmaJgB', 'CwhRBWXzGAHq8TQ4Fs17', 'IKne3meq5aSn9XLyUdCD', 'N2lVS1w4EtoT3dr4eOWO', 'cjVigY5qzO86Huf0OWal', 'onwK4e9ZLuTAKqWW03F9', 'VR6AewLTigWG4xSOukaG', 'ErXwobaYiN019PkySvjV', 'yoZ06aMxZJJ28mfd3POQ', 'GBv7mTt0atIp3Br8iCZE'],
  f: ['21m00Tcm4TlvDq8ikWAM', 'cgSgspJ2msm6clMCkdW9', 'FGY2WhTYpPnrIDTdsKH5', 'XB0fDUnXU5powFXDhCwa', 'Xb7hH8MSUJpSbSDYk0k2', 'XrExE9yKIg1WjnnlVkGX', 'pFZP5JQG7iQjIQuC4Bku', '9BWtsMINqrJLrRacOk9x'],
  fo: ['XrExE9yKIg1WjnnlVkGX'], mo: ['pqHfZKP75CvOlQylNhV4', '2EiwWnXFnvU5JabPnv8n', 'D38z5RcWu1voky8WS1ja', 'JBFqnCBsd6RMkjVDRZzb'], my: ['TX3LPaxmHKxFdv7VOQHJ', 'bIHbv24MWmeRgasZH58o'],
};
const NGIAP = require('./ngiap')({ dir: process.env.DATA_DIR || path.join(__dirname, '..', 'data'), now: () => Date.now(), ok: u => okHost(u), ipOf: q => String(q.headers['fly-client-ip'] || q.headers['x-forwarded-for'] || q.socket.remoteAddress || '').split(',')[0].trim() });   // 🧟 game 4: Last life at /ngiap/ (the quarter town.html, played alone)
const INVITE = require('./invite');   // 🔗 links of friends: the preview picture and who sent it
const RERK = require('./rerkdee');   // ฤกษ์ดี, the fortune website at /rerkdee/
const BANGR = require('./bangrachan')({ dir: process.env.DATA_DIR || path.join(__dirname, '..', 'data'), now: () => Date.now(), ok: u => okHost(u), ipOf: q => String(q.headers['fly-client-ip'] || q.headers['x-forwarded-for'] || q.socket.remoteAddress || '').split(',')[0].trim(),
  report: { clean: (...x) => cleanText(...x), add: e => { bugs.push({ ...e, build: BUILD }); bugCap(); console.log('[bangrachan] bug report'); for (const o of online.values()) if (isAdmin(o)) toast(o, '🎬 มีคนแจ้งปัญหาในเกมบางระจัน', '🎬'); } } });   // 🎬 game 3, a trial at /bangrachan/
const LOGINHELP = require('./loginhelp'), lhLim = { ip: new Map(), all: [] };
const HOP = require('./hop');
const MONEY = require('./money');   // 💸 pay: whole-number check
const RIV = require('./rivals');
const FARM = require('./farm');
for (const id of Object.keys(D.ITEMS)) { const pr = FARM.shopPrice(id, D.CROPS); if (pr) D.ITEMS[id].shop = pr; }   // 🌳 nursery prices (the client shows them)
const BB = require('./board');   // 📋 daily request board   // 👻 leaderboard rivals
const ADMR = require('./adminroom');
const RANK = require('./rank');
// 🎖️ the highest rank passed by exam; players who had ranks before exams keep them (set once from the level they had)
function rkOk(a, c, L) { if (a.rkOk?.[c] == null) a.rkOk = { ...a.rkOk, [c]: RANK.rankOf(L) }; return a.rkOk[c]; }
const KEEPER = require('./keeper'), SHIFT = require('./shift');   // 🕒 work shifts
const VP = require('./vpaint');   // 🎨 car paint
const HU = require('./homeup');
const STUDY = require('./study');   // 🎓 a class = one short game
const UNI = require('./uni');   // 🎓 what classes and diplomas give
const WORTH = require('./worth');   // 💰 what a player owns (only what was paid for)
const CR = require('./craft');
const WA = require('./worthach');   // 💰 wealth titles keep counting
const MKT = require('./market');   // 🏪 offers between players, price list, the 8% fee
const BD = require('./bids');   // 📢 buy orders (ประกาศรับซื้อ)
const RF = require('./refund');
const VIP = require('./vip');   // 👑 VIP tiers from total paid, renewal reminder + bonus   // ↩️ admin refunds: outfit / pet / vehicle bought by mistake
const GACHA = require('./gacha');   // 🎱 gacha machine: prizes, chances, the sure one, ⭐
const FEST = require('./fest');   // 🎉 festivals: the calendar, New Year's midnight
const FXP = require('./fxplace');   // ✨ one effect in one place: the player's pick
const FLY = require('./fly');   // 🔥 admin flying
const POOL = require('./pool');   // 🏊 the park pool: who may be where
const FH = require('./freehome');   // 🏠 free homes + one refund for those who paid
const BF = require('./buffs'), CHEF = require('./chef'), PHOTO = require('./photo');   // 📸 viewfinder, album, hire, photographer of the week
//   // 👨‍🍳 cook's fee by steps, customer orders, ⭐ chef of the week   // 🍳 food buffs from the chef's dishes
for (const [id, ks] of Object.entries(BF.FOOD)) if (D.ITEMS[id]) D.ITEMS[id].buff = ks;   // shown on the item and searchable in the market
const GR = require('./gear');   // 🛠️ equipment, upgrades, smelting, parts
const CRIME = require('./crime');
const EG = require('./eggs');
const EER = require('./eerie');
const POSS = require('./possess'), possSt = POSS.make(); let possBook = [];   // 👻 an admin follows a player, look only (client: public/possess.js); possBook = who watched whom, saved in __meta
const YGIFT = require('./yeargift');   // 🎁 the year-end gift: pick one of three characters (window: public/pickgift.js)
const SEAL = require('./seal');   // 🏅 the first-generation seal on the player page (client: public/founder.js)
const BR = require('./breed');   // 🥚 pet breeding at ลุงทุ่ง's ranch office (client: public/breedview.js)
const TR = require('./tour');   // 📔 สมุดเที่ยวเมือง: 24 stamps, gems for a full row, one hint a day (client: public/tour.js)
const NX = require('./nextgoal');   // 🪧 three signs: a newcomer picks the next goal (client: public/nextgoal.js)
const OB = require('./onboard');   // 🎓 new-player onboarding: 5 goals, HUD opens step by step (client: public/onboard.js)
const COACH = require('./coach');   // 🧭 new starter coach: hospital wake-up, saved step (steps on the phone: public/coach.js)   // 🌙 eerie easter eggs (rules + texts)
const CTC = require('./contacts');   // 📇 phone contacts
const DL = require('./delivery');   // 🛵 delivery price
const LB = require('./lbook'), SHL = require('./sherlock'), SHD = require('./shadow');   // 📖 Life Book: collection counts + 💎 for completing one   // 🥚 13 hidden Easter eggs
const HM = require('./homes');
const NBM = require('./newbie');
const ACQ = require('./acquisition');
const Passport = require('./passport');
const TGD = require('./tguide');   // 📘 town guide (คู่มือเมือง): one chapter at a time after the starter path
const SK = require('./stocks');   // 📈 stock trade rules (fee, profit tax)   // 🌱 newcomer (v2) rules: event log, egg, day-2 gift, first fish
const AU = require('./auction');
const { docFlag } = require('./doc');
const MR = require('./marry');
const DG = require('./dungeon');   // 🗝️ the treasure cave   // 💞 closeness, proposals, marriage, divorce
const GD = require('./guard');   // 🤖 "are you a person?" checks against auto-play tools
const UITEST = process.env.LT_UITEST === '1' && !process.env.FLY_APP_NAME && process.env.NODE_ENV !== 'production';   // 🧪 tools/ui_sweep.js only: its scratch server skips the person check; never on the live site
const hcSend = (a, why) => { if (a.hgI != null || UITEST) return;   // 🏚️ not in the middle of the haunted house: the next action after it asks
  const q = GD.ask(a, why, now()); if (q) { send(a, { t: 'hc', ...q, sec: 90 }); toast(a, '🙋 ช่วยแตะปุ่มยืนยันว่าเป็นคนจริงก่อนนะ (ป้องกันโปรแกรมช่วยเล่น)', '🤖'); } };   // 🩺 doctor answer-timing flags (sus / bot)   // 🏆 weekly one-of-a-kind auction   // 🏡 house contest (hearts, weekly prizes)   // 🔨 crafting rules (drops, recipes, gem shards)
const PUSH = require('./push');
let vapidKeys = null;
const PAY = require('./pay'), BEAM = require('./beam'), PADDLE = require('./paddle');   // Beam: only checks old open orders now
const payOn = () => !MONEY.PAY_PAUSED && (PAY.ON || PADDLE.ON);   // 💎 paused: see server/money.js
const payPv = () => MONEY.PAY_PAUSED;   // 👀 paused = shop shows (preview) but nobody can pay

const PORT = process.env.PORT || 8080;
const PUBLIC = path.join(__dirname, '..', 'public');
const SPEED = 3.0;                          // tiles / second on foot
const TICK = 100;
// admins (lower-case login IDs). Admins play with normal stats; the god-mode menu can switch on
// "no cooldowns" / "locked full stats" and top up money. Extra admins via ADMINS=a,b
const ADMINS = new Set(['james2324', 'admin', ...String(process.env.ADMINS || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean)]);
const isShut = (o, by) => String(o?.login || '').toLowerCase() === 'james2324' && o !== by && !isAdmin(by);   // 🙈 this admin's page can't be opened by players (user-set 25 Dec); other admins can
const isAdmin = a => !!a && ADMINS.has(String(a.login ?? a.name ?? '').toLowerCase());   // guests have login '' -> never admin, whatever their name
const godInf = a => isAdmin(a) && a.god?.inf !== false;   // admins: unlimited money + gems unless switched off
const INF_MONEY = 1e9;
function godTop(a) { if (!godInf(a)) return; a.god = a.god || {}; if (a.god.real === undefined) { a.god.real = Math.min(a.money, INF_MONEY - 1); a.god.realG = a.gems || 0; } if (a.money < INF_MONEY) a.money = INF_MONEY; if ((a.gems || 0) < 1e6) a.gems = 1e6; }   // the real wallet is kept aside for when it is switched off
const godLock = a => isAdmin(a) && !!a.god?.lock;          // god mode: stats locked full, never sick / knocked out / jailed
const godNoCd = a => isAdmin(a) && !!a.god?.nocd;          // god mode: every cooldown skipped
const ADMIN_NAME = 'อนุทิน', ADMIN_TITLE = 'นายกเทศมนตรี';
// names nobody else may use (or imitate) for their character
const RESERVED = ['อนุทิน', 'นายกเทศ', 'แอดมิน', 'ผู้ดูแลระบบ', 'ทีมงาน', 'gamemaster', 'admin', 'moderator', 'official', 'gm', 'mod'];
// compare names loosely: no spaces/punctuation/zero-width/tone marks, look-alike digits folded into letters
const nameKey = n => String(n).normalize('NFKC').toLowerCase().replace(/[\s._\-\u200b-\u200d\u2060\ufeff]/g, '').replace(/[่้๊๋็์ํ]/g, '')
  .replace(/[0@]/g, 'o').replace(/[1!|l]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's');
const impersonates = n => SF.badName(n) || (n => { const k = nameKey(n); return ADMINS.has(String(n).trim().toLowerCase()) || RESERVED.some(r => { const rk = nameKey(r); return rk.length <= 3 ? k === rk : k.includes(rk); }); })(n);   // 🤬 rude names are refused too
const VERSION = 4;                          // save-format version (2 = new world, 3 = happiness/bills/ม.6, 4 = no thief/fisher jobs, no vehicles)
// a hash of the client files: when it changes (a new deploy) open games are told to refresh
const BUILD = crypto.createHash('sha1').update(['index.html', 'news.js', 'npclooks.js', ...['game.js', 'style.css'].flatMap(f => { try { return [f, ...require('./static').partNames(fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8'))]; } catch { return [f]; } }), 'fx.js', 'uifit.js', 'lang.js', 'lang_en.js', 'assets/atlas.json'].map(f => { try { return fs.readFileSync(path.join(__dirname, '..', 'public', f)); } catch { return ''; } }).join('|')).digest('hex').slice(0, 10);

// ------------------------------------------------------------------ state
const accounts = new Map();                 // lowercase name -> account
const byPhone = new Map();                  // phone number -> account
const online = new Map();                   // id -> account
const ST = Object.fromEntries(D.STATIONS.map(s => [s.id, s]));
const market = {};                          // item -> { mult, target }
const stock = {};                           // wholesale stock
for (const [k, it] of Object.entries(D.ITEMS)) {
  market[k] = { mult: 1, target: 1 };
  if (it.wholesale) stock[k] = it.stock;
}
let event = null;                           // { id, text, until }
let nextEventAt = Date.now() + (process.env.EVENT_NOW ? 2000 : 120_000);   // EVENT_NOW=1 starts an event right away (testing)
const chatLog = [], sysLog = [];             // world chat / town announcements, kept apart so a burst of announcements never pushes the chat out
let announceText = '🔥 อัปเดตใหญ่! 🏴 ภารกิจแก๊งประจำสัปดาห์ 3 ขั้นแจกเงิน+เพชร · 🌌 เนื้อเรื่องหลักซีซัน 2 «เงาใต้เมือง» (8 บทเต็ม บทที่ 11–18) · 👑 ไอเทมเลี้ยงคนทั้งเมือง (ฝนอั่งเปา/งานเลี้ยง/ฝนเพชร)';                      // the admin's notice in the red ticker at the top ('' = the default CBT notice); chat "all <text>"
const reqs = new Map();                     // pending requests (trade / heal / call)
let nextId = 1, dirty = false;

// ------------------------------------------------------------------ helpers
const CLOCK_SHIFT = process.env.FLY_APP_NAME ? 0 : +process.env.TEST_CLOCK_SHIFT || 0;   // 🧪 tests only: move the server's clock (ignored on fly)
const now = () => Date.now() + CLOCK_SHIFT;
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const ev = id => event && event.id === id;
// job levels: each level needs more experience than the last, and each action gives less the higher you are
// (office keeps its own ladder of 3 office-XP per level, filled at the same speed as other jobs)
const JX = require('./jobxp'), { JOB_MAX, jobXp, lvXp, xpGain } = JX;   // 📈 job level curve + XP per action (rules + tests in jobxp.js)
const lvl = (a, c = a.career) => lvXp(c, a.xp[c] || 0);

const jobPay = a => D.JOB_PAY_MUL * (1 + 0.06 * ((a.career === 'office' ? jobXp(a.xp.office || 0).L : lvl(a)) - 1));   // every level pays 6% more (office: on the normal job-level curve; its title ladder runs 1 level per 3 shifts and made pay run away)
const money = n => Math.round(n).toLocaleString('en-US') + ' LC';   // 🪙 LifeCoin
const cleanText = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const LOOKS = require('./looks.js');   // 💇 looks rules: barber vs fashion, free faces
const SF = require('./safety');
const RV = require('./review');   // 📝 admin reviews: players vote 1–4
const VT = require('./vote');   // 🗳️ mayor vote rules (1 vote per device, real players only)   // 🛡️ rude-word mask, block list, reports (rules + tests live there)
const PIN = require('./auth');   // 🔒 PIN hashing (scrypt) + growing lock-out after wrong PINs (rules + tests live there)
const clean = (s, n) => SF.mask(cleanText(s, n));
const blocks = (o, a) => SF.blocks(o, a, isAdmin);
// 🖼️ Separate image uploads onto /data/uploads/ so players.json & RAM stay lean
const UP_DIR = path.join(process.env.DATA_DIR || path.join(__dirname, '..', 'data'), 'uploads');
const UP_MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
function saveUpload(prefix, dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  if (dataUrl.startsWith('/u/')) return dataUrl;
  const mt = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!mt) return '';
  try {
    fs.mkdirSync(UP_DIR, { recursive: true });
    const ext = mt[1] === 'jpeg' ? 'jpg' : mt[1];
    const fn = `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(UP_DIR, fn), Buffer.from(mt[2], 'base64'));
    return '/u/' + fn;
  } catch (e) { console.error('saveUpload', e.message); return dataUrl; }
}
function delUpload(u) {
  if (!u || typeof u !== 'string' || !u.startsWith('/u/')) return;
  const fn = u.slice(3);
  if (!/^[a-z0-9_.-]+\.(jpg|jpeg|png|webp)$/i.test(fn)) return;
  try { fs.unlinkSync(path.join(UP_DIR, fn)); } catch {}
}
function serveUpload(res, fn) {
  if (!/^[a-z0-9_.-]+\.(jpg|jpeg|png|webp)$/i.test(fn)) { res.writeHead(404); return res.end(); }
  const ext = fn.split('.').pop().toLowerCase(), fp = path.join(UP_DIR, fn);
  fs.readFile(fp, (err, buf) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': UP_MIME[ext] || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    res.end(buf);
  });
}
// 🐾 Pet passive utility skills (rar 1..5 / gem / space)
function petBondLv(a, id) {
  const xp = a?.petBond?.[id || a?.pet]?.xp || 0;
  return Math.min(10, Math.floor(xp / 100) + 1);
}
function petBuff(a) {
  const p = a?.pet && D.PETS[a.pet];
  if (!p) return { run: 1, pay: 0, fish: 1, drop: 0, lv: 0 };
  const r = p.gem || p.space ? 5 : (p.rar || 1);
  const base = r >= 5 ? { pay: 0.10, fish: 1.15, drop: 0.20 }
    : r === 4 ? { pay: 0.08, fish: 1.10, drop: 0.15 }
    : r === 3 ? { pay: 0.06, fish: 1.08, drop: 0.12 }
    : r === 2 ? { pay: 0.04, fish: 1.06, drop: 0.06 }
    : { pay: 0.02, fish: 1.03, drop: 0.02 };
  const lv = petBondLv(a, a.pet), mul = 1 + (lv - 1) * 0.055; // Lv.1=1.0x -> Lv.10=~1.5x
  return {
    run: 1,
    pay: Math.min(0.20, +(base.pay * mul).toFixed(3)),
    fish: +(1 + (base.fish - 1) * mul).toFixed(3),
    drop: Math.min(0.40, +(base.drop * mul).toFixed(3)),
    lv
  };
}
// 🏮 players' stalls at the square → server/town_stalls.js
let gameReviews = [];   // ⭐ player game reviews inside LifeBook
const GREV_FILE = path.join(process.env.DATA_DIR || path.join(__dirname, '..', 'data'), 'greviews.json');
function saveGrevDisk() {
  try { fs.mkdirSync(path.dirname(GREV_FILE), { recursive: true }); fs.writeFileSync(GREV_FILE + '.tmp', JSON.stringify(gameReviews)); fs.renameSync(GREV_FILE + '.tmp', GREV_FILE); }
  catch (e) { console.error('grev save:', e.message); }
}
function loadGrevDisk() {
  try { if (fs.existsSync(GREV_FILE)) { const arr = JSON.parse(fs.readFileSync(GREV_FILE, 'utf8')); if (Array.isArray(arr) && arr.length > gameReviews.length) gameReviews = arr; } }
  catch (e) { console.error('grev load:', e.message); }
}
function grevView(a) {
  const l = lk(a), n = gameReviews.length;
  const avg = n ? +(gameReviews.reduce((s, r) => s + (r.stars || 5), 0) / n).toFixed(1) : 0;
  const list = [...gameReviews].sort((x, y) => (y.t || 0) - (x.t || 0)).slice(0, 60).map(r => ({
    id: r.id, name: r.name, f: faceOf(accounts.get(r.l)), c: r.c || 'none', stars: r.stars, text: r.text, t: r.t,
    likes: (r.likes || []).length, liked: (r.likes || []).includes(l) ? 1 : 0, mine: r.l === l ? 1 : 0
  }));
  const mine = gameReviews.find(r => r.l === l) || null;
  return { t: 'grev', list, avg, n, hist: [1, 2, 3, 4, 5].map(k => gameReviews.filter(r => (r.stars || 5) === k).length), mine: mine ? { stars: mine.stars, text: mine.text } : null };
}
let clockSw = 0;   // 🌙 when the 42-minute day began (D.setClockSwitch)
let mods = [];   // 🛡️ helper logins (ผู้ช่วยดูแล), set by the admin in god mode, kept in meta
const mayorMod = a => !!mayor?.mod && !mayor.modOff && isMayor(a);   // 🏛️ mayors elected from now on help as helpers for their term
const isMod = a => isAdmin(a) || SF.isMod(a, mods) || mayorMod(a);   // o blocked a
const recentChat = new Map();   // login -> the last few things they said (raw), attached to reports as evidence
const muted = a => SF.muteLeft(a, now()) ? toast(a, `🔇 แชทและจดหมายของคุณถูกปิดชั่วคราว (โดนผู้เล่นหลายคนรายงาน) อีก ${SF.muteLeft(a, now())} นาที`, '🔇', false) || true : false;
const hourNow = () => D.hourAt(now());
const hhmm = h => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
const areaId = a => D.areaAt(a.x, a.y)?.id;
const zoneId = a => D.zoneAt(a.x, a.y)?.id;   // 'park' / 'field' inside the town, else the same as areaId

function send(a, obj) { if (a.ws && a.ws.readyState === 1) a.ws.send(JSON.stringify(obj)); }
function broadcast(obj) { const s = JSON.stringify(obj); for (const a of online.values()) if (a.ws?.readyState === 1) a.ws.send(s); }
function toast(a, msg, icon = '✅', ok = true, sfx) { send(a, { t: 'toast', msg, icon, ok, sfx }); }
function foodSound(id, it) {
  if (['water', 'coffee', 'thaitea', 'soda', 'drink', 'r_milk'].includes(id)) return 'drink';
  if (it.eat.hunger > 0) return 'munch';
}
function feed(text) {
  const m = { t: 'chat', sys: true, text, ts: now() };
  sysLog.push(m); if (sysLog.length > 20) sysLog.shift();
  broadcast(m);
}
function markMe(a) { a.meDirty = true; a.sd = true; dirty = true; }
// 🚔 virtue, wanted stars, the jail
const addVirtue = (a, d) => { a.virtue = Math.max(-1000, Math.min(1000, Math.round((a.virtue || 0) + d))); if (CRIME.settle(a)) { markMe(a); sendRoster(); toast(a, '😇 ความดีกลับมาเป็นบวกแล้ว · ชุดโจรและชื่อแดงหายไป ชาวเมืองยอมรับคุณแล้ว', '😇'); } };
const wantedOf = a => a.wantedT ? Math.min(5, Math.max(0, Math.floor(+a.wanted) || 0)) : 0;   // old saves had a different "wanted": ignored
const inJail = a => !!a.jail && a.jail.until > now();
const jailRoom = () => D.ROOMS.find(r => r.id === 'r_jail');
const bailCost = a => Math.max(1, Math.ceil(Math.max(0, a.jail.until - now()) / D.JAIL.perStar)) * D.JAIL.bail;
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function wellbeing(a) {
  let m = 1;
  if (a.hunger < 15) m *= 0.7;
  if (a.health < 30) m *= 0.6;
  for (const d of a.dz || []) m *= D.DISEASES[d]?.income || 1;
  return m;
}

// 🏅 achievements, titles, the monthly card → server/town_titles.js
// 🩺 falling ill, exams, the hospital, knocked out → server/town_health.js
const VITALS = require('./vitals');   // 🍗😊 hunger + happiness off (server/vitals.js)
// 🚪 rooms and seats, opening hours, the garden cells → server/town_rooms.js
// 💰 the money history, earning, tax, fuel, town money flow → server/town_money.js
let econLog = {};
// 🏴 gangs: members, bank, goals, districts, the HQ on the map and inside → server/town_gangs.js
let gangSeq = 1, gangsGone = [];   // gangsGone: disbanded gangs kept 30 days (gdisband.js), saved in __meta
const DSR = require('./district');
let dst = DSR.fresh();   // saved in __meta
const GHQ = require('./ghq'), GDC = require('./gdecor');
let hqBack = [];    // ↩️ gangs whose house went when the districts were drawn anew on 23 Dec: they build again free of charge (once per town: dst.back)
let hqMoved = [];   // gangs whose HQ had to step aside at this boot: their members get a letter once the accounts are in
// ✉️ letters with gifts, festivals, pet eggs → server/town_mail.js
let festForce = null;   // admin preview: { id, until, ny }
let mailSeq = 0;
// 🎱 the gacha machine → server/town_gacha.js
let gachaOn = 0, godGoals = {};   // godGoals = the weekly goals of God → วัดผล
// 🌱 newcomers: first days, starter goals, signs, inviting friends, the town book → server/town_guide.js
// 🤝 the pair book of a newcomer and the friend who invited them → server/town_mentor.js
// 🏪 buy orders and unsold listings → server/town_market.js
// 📈 who plays when and what they use (admin numbers) → server/town_stats.js
let onLog = [], lagLog = {};   // lagLog: 🐌 server/lagstat.js
const NET = require('./netlimit'); let turned = {};   // 🚪 day → how many were turned away at the door (sums, no addresses)
let useLog = {};   // dayNum -> { key: [uses, [logins]] }
// 🏗️ building the town, weekly auction, co-op goal, named benches, bus 99 → server/town_square.js
let lotto = { cur: '', last: null };
let auc = null;
let proj = { i: 0, got: 0, by: {}, done: [] };
let coop = null;
// 📰 morning paper, night market → server/town_events.js
let paperLogs = {}, paperWho = {}, paperAds = [];
let nm = { d: '', left: {} };
let week = { cur: null, done: [] };
let sea = null;   // 🛖 how far the village on the water is mended (town_sea.js)
let neigh = { pin: null, pot: null };   // 🍱 the pintos on their way and tonight's pot (town_neigh.js), the postcards (town_card.js)
// 🎬 the story of the week → server/town_week.js
// 🕹️ the town's arcade machine → server/town_cab.js
// 📮 the time capsule by the fountain → server/town_capsule.js
// 🌼 townsfolk who drop by the garden → server/town_guests.js
// 🐔 hens and pickling jars at home → server/town_hens.js
// 🧺 ป้าสอย the hired picker, and the pets that live in the house → server/town_picker.js
// 📔 the life diary: big days written down by themselves → server/town_diary.js
// 🗓️ every contest of this week on one page → server/town_ranks.js
// 🍱 the neighbours' square: pinto, two true one made up, a neighbour's hens, the evening pot (20:30) → server/town_neigh.js
// 💌 postcards to friends who have been away, and the shabu link → server/town_card.js
// 📸 the group picture of New Year's night → server/town_nyphoto.js
// 👗 new outfits every Friday 18:00 → server/town_drop.js
// 📅 appointments with the townsfolk → server/town_meet.js
// 🃏 แผนซ้อนแผน, a part a day → server/town_plot.js
// 🧰 LifeWork: players hire each other (post, haggle, chat, locked pay) → server/town_lifework.js
// 🧑‍🤝‍🧑 players the town plays by itself (a.ai) → server/town_mates.js
let spon = {};   // slot index -> { n, login, until }
// 🏆 weddings of players, treasure cave, contests, rich list, lottery, home prizes → server/town_weekly.js
let wed = null, mates = {};   // mates: what the town's own players have learnt (town_mates.js)
let richWk = '', plazaStatues = null;
// ☠️ the toxic forest and its zombies → server/town_toxic.js
// 🐌 how smooth it runs for players, and the server's own stops → server/town_lag.js
// 🏚️ the haunted house: parties, the hunt, escape → server/town_haunt.js
// 🔔 notifications and push, idea board, leaderboard rivals → server/town_ideas.js
let xmasPush = {};   // 🎄 which Christmas notices went out (once each)
let ideas = [], ideaSeq = 1, reviews = [];
let ghosts = [];
// 🏛️ the elected mayor → server/town_mayor.js
let mayor = null;                // { l, n, pol, terms, at, ann, annD, salD }
let elect = { cy: '', c: {} };   // c: login -> { n, rep, v: { voter: 1 }, t, rd: { d, n } }
const tier = (a, c) => Math.min(3, GR.level(a, c));   // 🛠️ the tool's level (old 3-step effects; the tools are bag items since 2 Dec)
const BOOST = [0, .15, .3, .5];
const WPAY = require('./workpay');   // 💼 a job's own work: pay, back-to-back bonus
const MISOFF = require('./misoffer');   // 📋 three missions to choose from
const DOCR = require('./docrun');   // 📄 the office envelopes
const workRow = (a, car, t = now()) => a.wrow = WPAY.next(a.wrow, car, t);   // 🔥 (not saved: a row of rounds ends with the visit)
const boost = (a, c) => ((D.TOOLS[c]?.up || BOOST)[tier(a, c)] || 0) + GR.extra(GR.level(a, c));   // ⭐ +4 and up add more on top   // tool pay bonus (doctor/police have their own, lower top tier)
const houseOf = a => (a.house >= 0 ? a.house : -1);
const furnOf = a => [...(a.hown ? ['sbed'] : []), ...(a.furniture || []), ...(a.keep || [])];   // sbed: the bed every home comes with (movable, can be stored: no home sleep then)
const inOwnHome = a => { const r = D.areaAt(a.x, a.y); return !!r && r.house !== undefined && r.house === a.house && (r.rk === 'house' || r.yard); };
// 🏠 beds, comfort, aquarium, the village homes, condo, upgrades, bills → server/town_home.js
const godSpeed = a => isAdmin(a) && a.god?.speed > 1 ? Math.min(5, a.god.speed) : 1;
const hidden = a => isAdmin(a) && !!a.god?.invis;     // god mode: invisible to everyone else
const riding = a => a.ride && (a.vehicles || []).includes(a.ride) && !a.pose && !a.down && D.areaAt(a.x, a.y)?.kind !== 'room' ? D.VEHICLES[a.ride] : null;
const coachSpd = a => COACH.on(a) ? 1.5 : 1;   // 🧭 starter coach: walk 1.5x so the long trips feel short
const speedOf = a => BF.speed(a, now()) * dzProd(a, 'speed') * godSpeed(a) * coachSpd(a) * (riding(a)?.speed || 1) * (a.hgI != null ? HGC.slow : 1);   // (🏚️ slower in the dark haunted house)   // riding a vehicle outdoors
const runMul = a => a.run && a.energy > D.RUN.minEnergy ? D.RUN.mul : 1;
const moveCap = a => Math.max(2.5, SPEED * speedOf(a) * D.RUN.mul * 1.35 * 4);   // up to ~4 s of walking can arrive in one burst (mobile networks stall)
function accrue(a) {
  const t = now(), days = Math.min(D.BANK.offlineDays, (t - (a.bankT || t)) / D.DAY_MS); a.bankT = t;
  if (a.bank > 0 && days > 0) a.bank += Math.min(a.bank, D.BANK.cap) * (Math.pow(1 + D.BANK.rate, days) - 1);
  if (a.loan > 0 && days > 0) a.loan += a.loan * (Math.pow(1 + D.BANK.loanRate, days) - 1);
}
let nbArrivals = [];
// 🥚 pet breeding at ลุงทุ่ง's → server/town_breed.js
let sealN = 0;   // 🏅 the last town number given out (saved with the town: a deleted account never gives its number back)
let brdFirst = {};   // who found each secret mix first (login, saved with the town)
// 🛡️ cheat watch, devices, suspensions → server/town_guard.js
// 📈 energy, sleep, items, job EXP, licences, prices → server/town_levels.js
// ------------------------------------------------------------------ persistence
const PET_LEASH = 800;
const SAVE_KEYS = ['shift', 'ai', 'diary', 'apm', 'pl', 'mtee', 'mtor', 'farmKit', 'gdn', 'pk', 'hpet', 'ypet', 'hen', 'ng', 'stkP', 'yg', 'hireR', 'gymB', 'fam', 'rf', 'brd', 'tour', 'nx', 'fxp', 'gc', 'wgs', 'wgo', 'ut', 'freeD', 'monkAt', 'monkFull', 'tid', 'ob', 'gr', 'bk', 'cap', 'gv', 'hoe', 'fseed', 'ftk', 'bb', 'aucS', 'aucD', 'sbC', 'sbT', 'plk', 'plkd', 'kord', 'kst', 'cfKing', 'alb', 'albDone', 'phd', 'pph', 'phst', 'phKing', 'wkKing', 'avp', 'bio', 'cul', 'sh', 'tg', 'lastOn', 'paidM', 'freeRn', 'rnCard', 'alms', 'dogNext', 'thiefNext', 'icuNext', 'box', 'salD', 'rkOk', 'misFan', 'arcEp', 'gup', 'gfree', 'gall', 'down1129', 'admEggs', 'admRm', 'kpick', 'lastDid', 'ranch', 'gymPass', 'eB', 'eBd', 'gymT', 'n3', 'ghostGot', 'bus99', 'condo', 'nmBag', 'pushBack', 'npcLove', 'nanFix', 'nanGem', 'devs', 'ips', 'ban', 'susL', 'docLog', 'mis', 'case', 'misNext', 'detNext', 'cases', 'docjob', 'dogq', 'ev7', 'lk', 'paidG', 'vipT', 'tpass', 'tpassP', 'tpassN', 'stBuy', 'offT', 'offN', 'paidN', 'paidThb', 'vipGot', 'remind', 'ledger', 'ledBal', 'lastOff', 'hfl', 'hwl', 'hdeco', 'koDay', 'luxT', 'useDay', 'tax', 'fuelDay', 'fuelDue', 'lotto', 'lottoRes', 'jgDay', 'santa', 'rcode', 'refBy', 'refN', 'refPend', 'refPaid', 'actMin', 'pnames', 'leash', 'leashOn', 'gang', 'gpd', 'mpd', 'idd', 'v', 'login', 'name', 'salt', 'hash', 'avatar', 'money', 'energy', 'hunger', 'health', 'career', 'licenses', 'xp', 'inv', 'x', 'y', 'earned',
  'created', 'prayDay', 'prayDays', 'folk', 'ms', 'endings', 'playMin', 'projUse', 'gsw', 'festGot', 'quests', 'qStreak', 'lastLogin', 'loginStreak', 'loginDays', 'seal', 'wquests', 'keep', 'homeBook', 'passport', 'lifeGoal', 'achGot', 'tools', 'vehicles', 'ride', 'gems', 'house', 'furniture', 'hlv', 'fpos', 'yz', 'ycrops', 'yfree', 'wst', 'msat', 'stocks', 'bank', 'bankT', 'loan', 'dz', 'awake', 'listings',
  'phone', 'contacts', 'stats', 'ach', 'title', 'jobChanges', 'enrolled', 'classes', 'office', 'garden', 'rent', 'houseSale', 'houseRent', 'down', 'happy', 'bills', 'billMonth', 'usage', 'utilOff', 'wanted', 'crimes', 'craving', 'gender', 'look', 'wardrobe',
  'balloons', 'balloon', 'auras', 'aura', 'stallTheme', 'stallThemes', 'hwD', 'hwN', 'hdD', 'hdL', 'eggs', 'mlN', 'blk', 'pwa', 'apology1204', 'fortune', 'god', 'rod', 'rods', 'rodEq', 'fairGD', 'hqgd', 'fairGN', 'yfreeEver', 'hideJob', 'hideSp', 'outfit', 'ofg', 'outfits', 'licExp', 'uniX', 'uniOk', 'phoneAsk', 'school', 'pic', 'spic', 'umbc', 'crook', 'redeem', 'rbin', 'loot', 'mail', 'fishdex', 'fcol', 'merit', 'lbn', 'lbnSeen', 'aq', 'seen', 'push', 'pushDay', 'nb', 'nbw', 'cz', 'tix', 'pyd', 'pydSet', 'card', 'pets', 'pet', 'show', 'frames', 'frame', 'egg', 'tome', 'tomeC', 'tomeMail', 'moments', 'riderBike', 'policeCar', 'gsub', 'pinLock', 'pinBad', 'gmail', 'stok', 'hown', 'bless', 'almsDay', 'adDay', 'adN',
  // 💞 marriage, 🗝️ the treasure cave, 🏡 home likes, 🎣 fish records, weekly titles, work caps, 🍸 how drunk (these were never saved: lost on every restart)
  'lw', 'hfree', 'bf', 'bids', 'vpaint', 'lbc',   // 🧰 LifeWork: posts, rooms, locked pay · 📢 buy orders hold real money · 🏠 free-home refund done (must survive restarts or the refund repeats) · 🍳 food buffs
  'cook', 'ep', 's2', 's3', 'gwc', 'petBond', 'mlDay', 'hgd', 'hgw', 'hgBest', 'spouse', 'bond', 'divAt', 'ring', 'dg', 'dgc', 'dgBest', 'dgw', 'dgd', 'dgTorch', 'dgPot', 'dgCharm', 'dgKing', 'cpKing', 'homeKing', 'fcKing', 'richKing', 'hl', 'hlp', 'fishRec', 'wk', 'mgDay', 'mgPaid', 'jgNext', 'dk', 'virtue', 'jail', 'wantedT', 'arrPaid', 'vRel', 'wkS', 'almD', 'sea', 'boat'];
let shiftPaid = 0; const SHIFT_FIX = Date.parse('2026-12-24T09:59:00Z');   // ↩️ shift helpers bought twice: paid back once, saved in __meta
let nextListing = 1, botCap = 6;   // AI townsfolk still in town (counts down to 0, saved)
async function load() {
  const rows = await store.loadAll();
  const meta = rows.find(r => r && r.login === '__meta'); if (meta) { if (meta.mayor !== undefined) mayor = meta.mayor; if (meta.reviews) reviews = meta.reviews; if (Array.isArray(meta.gameReviews)) gameReviews = meta.gameReviews; loadGrevDisk(); if (meta.mods) mods = meta.mods; if (meta.ghosts) ghosts = meta.ghosts; if (meta.richWk) richWk = meta.richWk; if (meta.lotto) lotto = meta.lotto; if (meta.econLog) econLog = meta.econLog; if (meta.auc) auc = meta.auc; if (meta.coop) coop = meta.coop; if (meta.paperLogs) paperLogs = meta.paperLogs; if (meta.paperWho) paperWho = meta.paperWho; if (Array.isArray(meta.paperAds)) paperAds = meta.paperAds; if (meta.spon) spon = meta.spon; if (meta.nm) nm = meta.nm; if (Array.isArray(meta.week?.done)) week = meta.week; if (meta.neigh) neigh = meta.neigh; if (meta.sea) sea = meta.sea; if (meta.proj) { proj = meta.proj; for (const d of proj.done) projPlace(d.id); } /* a restart must not re-open today's rift / werewolf night */ if (meta.payOrders) payOrders = meta.payOrders; if (Array.isArray(meta.paidSlips)) paidSlips = meta.paidSlips; if (meta.ideas) { ideas = meta.ideas; ideaSeq = Math.max(+meta.ideaSeq || 0, 1 + Math.max(0, ...ideas.map(x => x.id))); } if (meta.elect) elect = meta.elect; if (Array.isArray(meta.gangsGone)) gangsGone = meta.gangsGone; for (const g of meta.gangs || []) { gangs.set(g.id, g); gangSeq = Math.max(gangSeq, (+String(g.id).slice(1) || 0) + 1); } if (meta.dst?.pts) dst = meta.dst; hqRefit(); if (!dst.back) { dst.back = 1; for (const g of gangs.values()) if (GHQ.lost(g, GDC.WH)) { g.hqf = 1; hqBack.push(g); } } for (const g of gangs.values()) if (g.hq) { hqTiles(g.hq, true); if (g.hq.sl == null) g.hq.sl = hqSlot(); GDC.migrate(g); GDC.ensureWh(g); ghqFit(g); } bugs = meta.bugs || []; if (meta.botCap != null) botCap = meta.botCap; if (meta.ann != null) announceText = meta.ann; if (meta.fishRecs) fishRecs = meta.fishRecs; if (meta.fc && meta.fc.end > now()) fc = meta.fc; if (meta.fcDay) fcDay = meta.fcDay; if (meta.tomeFirst) tomeFirst = meta.tomeFirst; if (meta.eggCounts) eggCounts = meta.eggCounts; if (meta.tomeAnn != null) tomeAnn = meta.tomeAnn; }
  vapidKeys = PUSH.init(meta?.vapid); if (!meta?.vapid && vapidKeys) gdirty();   // 🔔 push keys live with the town data (they must survive deploys)
  if (Array.isArray(meta?.possBook)) possBook = meta.possBook;
  if (Array.isArray(meta?.onLog)) onLog = meta.onLog; if (meta?.useLog) useLog = meta.useLog; if (meta?.lagLog) lagLog = meta.lagLog; if (meta?.turned) turned = meta.turned; if (meta?.rsUndo) rsUndo = meta.rsUndo;
  if (Array.isArray(meta?.plazaStatues?.top)) plazaStatues = meta.plazaStatues;
  if (meta?.xmasPush) xmasPush = meta.xmasPush; if (meta?.mates) mates = meta.mates; if (meta?.gachaOn) gachaOn = 1; if (meta?.godGoals) godGoals = meta.godGoals; if (meta?.shiftPaid) shiftPaid = 1; if (meta?.brdFirst) brdFirst = meta.brdFirst; sealN = +meta?.sealN || 0;
  clockSw = meta?.clockSw || D.clockSwitchAt(now()); D.setClockSwitch(clockSw); if (!meta?.clockSw) gdirty();   // 🌙 the 42-minute day starts at this dawn (kept forever)
  const gap = meta?.savedAt ? Math.max(0, now() - meta.savedAt) : 0;   // how long the server was down (deploy): police cases get that time back
  for (const r of rows) if (r && r.name) { const a = hydrate(r); if (a.dogq?.until) a.dogq.until += gap;
    for (const k of ['mis', 'case']) if (a[k]?.until) { a[k].until += gap; if (a[k].t0) a[k].t0 += gap; } if (a.sh?.cur) a.sh.until += gap;
    if (a.cook) { const _r = D.RECIPES.find(x => x.id === a.cook.rid); for (const [_k, _q] of Object.entries(ANYF.back(a.cook, _r))) addItem(a, _k, _q); a.cook = null; a.sd = true; dirty = true; }   // save-ok: the ingredients go back into the bag first (as before)
    if (a.fishRec && !a.ai && a.login && a.login !== '__meta') { for (const [_fid, _kg] of Object.entries(a.fishRec)) if (_kg > 0 && (!fishRecs[_fid] || _kg > fishRecs[_fid].kg)) { fishRecs[_fid] = { n: a.name, l: lk(a), kg: _kg, t: now() }; bugsDirty = true; dirty = true; } }
    accounts.set(a.login.toLowerCase(), a); }   // (a job mission / detective case in progress survives a deploy, its clock paused while the server was down)
  for (const a of accounts.values()) {
    for (const L of [...(a.listings || []), ...(a.bids || [])]) nextListing = Math.max(nextListing, L.id + 1);
    if (a.house >= 0 && !a.hown) {                     // the old fixed houses become the owner's own home (it now stands wherever there is room)
      const sp = D.BUILDINGS.find(b => b.house === a.house)?.sprite, st = Math.max(0, D.HOME_STYLES.findIndex(h => h[0] === sp));
      a.hown = { style: st, tier: Math.min(2, a.hlv || 0) }; a.sd = true;
    }
    a.house = -1;                                       // plots are handed out again while players are online
    if (a.rent) {                                       // renting is gone (anyone can own a home now): give back the days left
      const left = Math.max(0, Math.ceil((a.rent.until - now()) / D.DAY_MS)); if (left > 0) a.money += left * (D.HOUSE_RENT[a.rent.idx] || 0);
      a.rent = null; a.sd = true;
    }
    a.houseSale = 0; a.houseRent = 0;
    byPhone.set(a.phone, a);
  }
  if (!shiftPaid) {   // ↩️ once for the whole town (rule: refund.js shiftBack)
    shiftPaid = 1; gdirty(); let n = 0, sum = 0;
    for (const a of accounts.values()) { if (!a.shift?.up || a.shift.bk || !a.login || isAdmin(a)) continue; const back = RF.shiftBack(a, SHIFT.UP, LED_T.sh, SHIFT_FIX); a.shift = { ...a.shift, bk: 1 }; a.sd = true; if (!back) continue;
      a.money += back; ledAdd(a, back, '↩️ คืนค่าของช่วยงานกะ'); n++; sum += back; sysMail(a, `🙏 ขอโทษนะ ตอนซื้อของช่วยงานในกะ หน้าต่างยืนยันไปโผล่ข้างหลัง เลยโดนหักเงินเกิน\n\nเมืองคืนเงินให้ ${money(back)} แล้ว ส่วนของที่ได้ไปใช้ต่อได้เลย`); }
    console.log(`[shift refund] ${n} players, ${sum} LC`);
  }
  let _mig = 0;
  for (const a of accounts.values()) {
    if (a.shift && !a.shift.hf) { a.shift = SHIFT.half(a.shift); a.sd = true; }   // ⏱️ shifts are half as long now
    if (a.pic && a.pic.startsWith('data:image/')) { a.pic = saveUpload('av', a.pic); a.sd = true; _mig++; }
    if (a.spic && a.spic.startsWith('data:image/')) { a.spic = saveUpload('sp', a.spic); a.sd = true; _mig++; }
  }
  for (const it of ideas) if (it.img && it.img.startsWith('data:image/')) { it.img = saveUpload('fb', it.img); bugsDirty = true; _mig++; }
  if (_mig) { dirty = true; console.log(`[uploads] migrated ${_mig} base64 images to disk`); }
  for (const g of hqMoved) for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o) sysMail(o, `🏠 เมืองจัดผังใหม่ ฐานแก๊ง ${g.name} ขยับไปตั้งบนสนามหญ้าใกล้ที่เดิม (${distName(g.hq.did)}) ของในฐานอยู่ครบทุกชิ้น`); }
  for (const g of hqBack) for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o) sysMail(o, `🏠 เมืองเพิ่งจัดเขตย่านใหม่ แก๊ง ${g.name} ที่ฐานหายไป ตั้งฐานใหม่ได้ฟรี 1 ครั้ง · หัวหน้าแก๊งเปิดหน้าแก๊ง → 🗺️ ย่าน แล้วเลือกแปลงที่ว่างได้เลย (แก๊งต้องถืออย่างน้อย 1 ย่าน) · ของแต่งในฐานยังอยู่ครบทุกชิ้น`); }
  if (hqMoved.length || hqBack.length) { gdirty(); hqMoved = []; hqBack = []; }
  loaded = true; console.log(`loaded ${accounts.size} players`);
  for (const a of accounts.values()) santaGift(a);
  sealTown();
}
function newPhone() { let p; do p = String(rint(100000, 999999)); while (byPhone.has(p)); return p; }
function hydrate(r) {
  const a = Object.assign({
    avatar: 0, money: 1000, energy: 100, hunger: 100, health: 100, career: 'none', licenses: [], xp: {},
    inv: {}, x: D.SPAWN.x, y: D.SPAWN.y, earned: 0, created: now(), quests: null, qStreak: 0, lastLogin: '', loginStreak: 0, tools: {}, vehicles: [], house: -1, hlv: 0, fpos: {}, yz: [], ycrops: {},
    furniture: [], bank: 0, bankT: now(), loan: 0, dz: [], awake: 0, listings: [], contacts: [], stats: {}, ach: [], title: '', jobChanges: [],
    enrolled: false, classes: 0, office: null, garden: null, rent: null, houseSale: 0, houseRent: 0, down: null,
    gender: 'm', look: null, wardrobe: null, god: null, rod: 0, hideJob: false, outfit: '', outfits: [], pets: [], pet: '', frames: [], frame: -1, licExp: {}, phoneAsk: {}, school: null,
    happy: 80, bills: [], billMonth: null, usage: { sleep: 0 }, utilOff: false, craving: null, auras: [], aura: '', stallThemes: ['classic'], stallTheme: 'classic', dg: null,
  }, r, { ws: null, id: null, f: 0, bed: -1, chair: -1, pose: null, seat: null, immune: {}, cd: {}, cast: null, trade: null, call: null, lastPosT: now(), moved: false, meDirty: false, desk: -1, afk: false, emo: null, thiefUntil: 0 });
  if ((a.v || 1) < 2) {                            // migrate saves from the old single-map town
    if (!D.CAREERS[a.career]) a.career = 'none';
    a.licenses = (a.licenses || []).filter(l => D.LICENSES[l]);
    if (a.licenses.includes('medicine') || a.career === 'office') a.licenses = [...new Set([...a.licenses, 'degree'])];
    if (a.house >= 0) { a.money += 30000; a.house = -1; a.furniture = []; a.hlv = 0; a.fpos = {}; a.yz = []; a.ycrops = {}; }   // the old houses were demolished: refund
    a.x = D.SPAWN.x; a.y = D.SPAWN.y; a.v = 2;
  }
  if (a.hown && !a.yfree) starterYard(a);    // homes bought before yards existed get their two starter fields too
  if (!a.look || !a.look.pants) {                   // looks moved to the pixel character: refund the old hairstyles/hats, keep the shirt colour
    const OLD = { swept: 900, m: 600, pony: 1400, bun: 1400, braid: 1800, beanie: 900, straw: 700, beret: 1600, green: 1600, hood: 2500 };
    const W = a.wardrobe || {}; a.money += [...(W.hair || []), ...(W.hat || [])].reduce((t, k) => t + (OLD[k] || 0), 0) + Math.max(0, (W.shirt || []).length - 1) * 500;
    const sh = { blue: 'blue', green: 'green', yellow: 'yellow' }[a.look?.shirt] || D.SHIRTS[(a.avatar || 0) % 4];
    a.look = { hair: 'brown', shirt: sh, pants: 'gray' }; a.wardrobe = { hair: ['brown'], shirt: [sh], pants: ['gray'] };
  }
  if (a.v < 3) {                                   // ม.6 became a requirement for the degree
    if (a.licenses.includes('degree')) a.licenses = [...new Set([...a.licenses, 'hs'])];
    if (a.enrolled === true) a.enrolled = 'degree';
    a.v = 3;
  }
  if ((a.v || 3) < 4) {                           // thief and fisher stopped being jobs; vehicles were removed (refunded in full)
    if (a.career === 'thief' || a.career === 'fisher') { if (a.career === 'fisher') a.rod = 1; a.career = 'none'; }
    if ((a.xp?.fisher || 0) > 0) a.rod = Math.max(a.rod || 0, 1);
    a.money += (a.vehicles || []).reduce((t, v) => t + ({ skate: 2000, bike: 6500, scooter: 22000, car: 75000 }[v] || 0), 0); a.vehicles = [];
    if ((a.licenses || []).includes('driving')) a.licExp = { ...(a.licExp || {}), driving: now() + LICENSE_YEAR };
    a.v = 4;
  }
  if (a.career === 'rider' && !a.riderBike && !(a.vehicles || []).includes('delivery')) { a.vehicles = [...(a.vehicles || []), 'delivery']; a.riderBike = 1; }
  if (a.career === 'police' && !a.policeCar && !(a.vehicles || []).includes('police')) { a.vehicles = [...(a.vehicles || []), 'police']; a.policeCar = 1; }   // riders already on the job get the company bike too
  for (const k of ['money', 'earned']) if (typeof a[k] !== 'number' || !isFinite(a[k])) {   // 2026-11-27 doctor-pay bug left money NaN (saved as null): restore the last good balance
    const L = a.ledger || [], lb = L.length ? L[L.length - 1][3] : 0;
    a[k] = k === 'money' ? (isFinite(a.ledBal) && a.ledBal !== null ? a.ledBal : isFinite(lb) && lb !== null ? lb : 0) : 0; a.sd = true;
  }
  if (!a.nanFix && (a.ledger || []).some(e => typeof e[3] !== 'number' || !isFinite(e[3]))) {   // 🩹 2026-11-27 NaN money: the restore above fell back to 0 LC (the backup balance broke too).
    // Refund from the ledger: the last good balance before it broke + everything earned while it was broken (those lines have no balance).
    const L = a.ledger, i = L.findIndex(e => typeof e[3] !== 'number' || !isFinite(e[3]));
    let good = 0; for (let j = i - 1; j >= 0; j--) if (typeof L[j][3] === 'number' && isFinite(L[j][3])) { good = L[j][3]; break; }
    const lost = L.slice(i).filter(e => typeof e[3] !== 'number' || !isFinite(e[3])).reduce((t, e) => t + (+e[1] || 0), 0), back = Math.max(0, Math.round(good + lost));
    for (const e of L) if (typeof e[3] !== 'number' || !isFinite(e[3])) e[3] = 0;
    if (back > 0) { a.money += back; L.push([now(), back, '🩹 คืนเงินจากบั๊กเงินหาย', a.money]); a.ledBal = a.money; sysMail(a, `🩹 ขอโทษด้วยที่เงินหายจากบั๊ก เมืองคืนเงินให้ ${money(back)} แล้ว (ยอดก่อนเงินหาย + รายได้ที่หายไประหว่างนั้น)`); }
    a.nanFix = 1; a.sd = true; console.log('nan refund', a.login, back);
  }
  if (a.nanFix && !a.nanGem) {   // 💎 sorry gift for the NaN money bug (once)
    a.nanGem = 1; a.gems = (a.gems || 0) + 100; a.sd = true; console.log('nan gems', a.login);
    sysMail(a, '💎 ขอโทษที่ทำให้เงินหายนะ เมืองส่งเพชรชดเชยให้ 💎100');
  }
  { const sm = (a.mail || []).filter(x => x.gift && String(x.text).startsWith('🙏 ขอโทษที่เซิร์ฟเวอร์ล่มเมื่อ 29 พ.ย.'));   // the flag was not saved: every restart sent it again
    if (sm.length) { a.down1129 = 1; if (sm.length > 1) { const keep = sm.some(x => x.got) ? null : sm[0]; a.mail = a.mail.filter(x => !sm.includes(x) || x.got || x === keep); a.sd = true; } } }   // extra unclaimed copies go
  if (!a.down1129 && a.login && a.login !== '__meta' && !(r.created > Date.parse('2026-11-29T13:20:00Z')) && now() < Date.parse('2026-12-02T17:00:00Z')) {   // 🙏 sorry gift for the 29 Nov server outage (once, claim in ✉️)
    a.down1129 = 1; sysMail(a, '🙏 ขอโทษที่เซิร์ฟเวอร์ล่มเมื่อ 29 พ.ย. เมืองส่งของชดเชยให้ 💎50 + 2,000 LC กดรับได้เลย', { gems: 50, money: 2000 });
  }
  if (!a.login) a.login = a.name;                    // older saves: the name was the login ID
  // fixed character names for special accounts (login ID -> character name)
  const RENAME = isAdmin(a) && !a.god?.renamed && String(a.login).toLowerCase() === 'james2324' ? ADMIN_NAME : null;
  if (RENAME && a.name !== RENAME) { a.name = RENAME; a.sd = true; }
  if (!isAdmin(a) && impersonates(a.name)) { console.log(`[name] "${a.name}" (${a.login}) -> ชาวเมือง`); a.name = 'ชาวเมือง' + String(a.login).slice(0, 8); a.freeRn = 1; a.sd = true; }   // 🤬 rude names too (impersonates checks them)   // nobody else may look like the admin
  if (!a.phone || byPhone.has(a.phone) && byPhone.get(a.phone) !== a) a.phone = newPhone();
  byPhone.set(a.phone, a);
  if (a.rod && !(a.rods || []).length) {         // the old single rod + its three toolshop upgrades become rods in the bag
    const T = (a.tools || {}).fisher || 0, top = [0, 2, 3, 4][T];
    a.rods = D.ROD_ORDER.slice(0, top + 1); a.rodEq = D.ROD_ORDER[top];
  }
  if (a.dg && (typeof a.dg.f !== 'number' || !Array.isArray(a.dg.doors) || !a.dg.bag || a.dg.over)) a.dg = null;
  return a;
}
let saving = false;
const people = () => [...accounts.values()].filter(a => !a.ai);   // 👥 everybody who is a person: for numbers, ranks, prizes (the town's own players, a.ai, are never in them)
const recOf = a => Object.fromEntries(SAVE_KEYS.map(k => [k, a[k]]));
function metaRec() {
  return { login: '__meta', savedAt: now(), clockSw, gachaOn, shiftPaid, brdFirst, sealN, rsUndo, vapid: vapidKeys, onLog, useLog, lagLog, turned, xmasPush, bugs, mods, botCap, ann: announceText, gangs: [...gangs.values()], gangsGone, dst, mayor, elect, ghosts, richWk, plazaStatues, ideas, ideaSeq, reviews, godGoals, gameReviews, lotto, payOrders, paidSlips, fishRecs, fc, fcDay, tomeFirst, tomeAnn, eggCounts, auc, proj, coop, paperLogs, paperWho, paperAds, spon, nm, week, neigh, sea, econLog, possBook, mates };
}
let loaded = false;   // nothing is ever saved until the players were read in (a failed boot must never write an empty town)
async function save(force) {
  if (!loaded) return;
  if (force && saving) { for (let i = 0; i < 40 && saving; i++) await new Promise(r => setTimeout(r, 50)); }
  if ((!dirty && !force) || saving) return;
  saving = true; dirty = false;
  const rec = recOf, wroteBugs = bugsDirty; let off = [], ok = false; bugsDirty = false;
  try {
    const changed = [...accounts.values()].filter(a => a.ws || a.sd), meta = metaRec();
    for (const a of changed) try { fixMoney(a); } catch (e) { logErr('save · ' + (a.login || a.name), e); }
    off = changed.filter(a => !a.ws); off.forEach(a => { a.sd = false; });   // cleared BEFORE the write: a change made while it runs marks them again
    await store.save(changed.map(rec).concat((wroteBugs || force) ? [meta] : []), function* () { for (const a of [...accounts.values()]) yield rec(a); yield meta; }, false);   // lazy: the store encodes a few at a time
    ok = true;
  } catch (e) { off.forEach(a => { a.sd = true; }); dirty = true; if (wroteBugs) bugsDirty = true; saveAt = now() + SW.RETRY; console.error('save failed:', e.message); ALERT.note(errGroups, ['[save]', e], now()); saveErr = e.message; }
  saving = false; saveSay(SW.result(saveSt, ok, now()));
  return ok;
}
// 🚨 the town cannot write its save file (disk full, broken volume): admins hear it at once: on screen, on their phones, on Discord; /healthz/save says it to the watcher
const SW = require('./savewatch'), saveSt = SW.make(now()); let saveErr = '';
function adminAlarm(text) {
  console.error('[alarm] ' + text);
  for (const o of accounts.values()) if (isAdmin(o)) { if (o.ws) toast(o, text, '🚨', false); else if (o.push?.length) PUSH.send(o, '🚨 Lifetown', text, { tag: 'save' }); }
  if (DISCORD) fetch(DISCORD, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: '🚨 ' + text }) }).catch(() => {});
}
function saveSay(what) { if (what) adminAlarm(what === 'back' ? 'ระบบบันทึกกลับมาใช้ได้แล้ว ข้อมูลถูกบันทึกครบ' : `บันทึกข้อมูลผู้เล่นไม่ได้! อย่าเพิ่งรีสตาร์ตหรืออัปเดตเกม ของที่ได้หลังจากนี้จะหาย (${String(saveErr || 'การบันทึกค้าง').slice(0, 120)})`); }
function diskCheck() {
  try {
    const s = require('fs').statfsSync(store.DATA_DIR), free = s.bavail * s.bsize, r = SW.disk(saveSt, free, s.blocks * s.bsize, store.fileSize());
    if (r) adminAlarm(`ที่เก็บข้อมูลเกมใกล้เต็ม เหลือ ${Math.round(free / 1e6)} MB ถ้าเต็มจะบันทึกไม่ได้ ขยายพื้นที่ที่ fly.io ก่อน`);
  } catch (e) { console.warn('disk check:', e.message); }
}

// 🏦 company cards and the bank → server/town_bank.js
let stockI = 0;                                         // index of the last finished candle
// 🛵 food delivery, taxi, the doctor's car → server/town_delivery.js
let npcOrderAt = 0, ridersWas = 0, npcOrderLast = 0;
// 💼 office documents, classes → server/town_office.js
// 👔 applying, resigning, monkhood → server/town_jobs.js
// 🎣 what bites, fish weights, the daily contest → server/town_fishing.js
let fishOrders = [];
// 🥚 Life Book gems, secrets of the night → server/town_eggs.js
// 🎰 the casino tables → server/town_casino.js
// 🕹️ game centre, gang games, monks' day → server/town_arcade.js
// 💞 friendship, love and family with the townsfolk, their stories → server/town_folk.js
// 📕 the main story, tomes, moments, the seal → server/town_story.js
let tomeFirst = {}, tomeAnn = null, eggCounts = {};   // tomeAnn: how many tomes were awake at the last town announcement
// 🍸 the night bar: drinks, stage, brawls → server/town_bar.js
let barStage = null;
// 🚔 crimes, arrest, jail; wandering ghosts → server/town_crime.js
// 👑 the admin speaks in world chat (rainbow name), even when no admin is online
function admSay(text) {
  const ad = [...online.values()].find(o => isAdmin(o)), wm = { t: 'chat', w: 1, id: ad?.id || 0, name: ADMIN_NAME, c: ad?.career || 'none', text, ts: now(), adm: 1, ac: admCol(ad) };
  chatLog.push(wm); if (chatLog.length > 40) chatLog.shift(); broadcast(wm);
}
function act(a, m) {
  if (/^hbed\d+$/.test(m.st || '')) { const o = houses[ST[m.st]?.idx]; if (o) syncBed(o); }   // the bed may have been moved
  const s = m.st === 'water' ? waterSpot(a) : ST[m.st];
  if (!s && m.st === 'water') { if (a.cast) { a.cast = null; markMe(a); } return toast(a, 'ต้องยืนติดริมน้ำก่อนถึงจะตกปลาได้', '🎣', false); }
  if (!s) return;
  if (a.down) return toast(a, 'คุณหมดสติอยู่ ทำอะไรไม่ได้', '💤', false);
  const homeGate = s.type === 'gate' && s.area !== 'toxic' && /^town_from_/.test(s.to || '') && m.a === 'go';   // 🏙️ 'back to town' works from anywhere in that area (button under the phone)
  const phoneMkt = m.ph && s.type === 'market' && /^(list|bid|unbid|fill|unlist|buy|sell|pickup)$/.test(m.a || '') || m.ph && s.type === 'furnshop' && m.a === 'buy';   // 🛋️ furniture app too   // 📱 the market app works from anywhere
  const atHome = s.type === 'hbed' && D.areaAt(a.x, a.y)?.house === s.idx;   // 🛏️ anywhere in that house: the bed spot can lag behind a moved bed (was 'too far' while on the bed)
  const czIn = /^(slot|hilo|roul|bj)$/.test(s.type) && areaId(a) === s.area;   // 🎰 the tables are tabs of one window: any of them from anywhere in the casino (the cashier's buttons always ended in 'too far')
  if (!phoneMkt && !atHome && !czIn && (areaId(a) !== s.area || !homeGate && Math.hypot(a.x - s.x, a.y - s.y) > s.r + 0.9)) { sus(a, 'far'); return toast(a, 'อยู่ไกลเกินไป เดินเข้าไปใกล้ๆ ก่อน', '⚠️', false); }
  if (s.type === 'wpray' && m.a === 'brahmin') {   // 🔱 secret career: virtue 1000 unlocks the brahmin at the temple
    if ((a.virtue || 0) < 1000) return toast(a, 'ต้องมีค่าความดีถึง 1000 ก่อน', '🔱', false);
    return apply(a, 'brahmin');
  }
  if (s.type === 'hdoor' || s.type === 'hexit') return hgAct(a, s);
  if (s.type === 'apin') {   // 👽 knock on the old pinball 10 times: the admin's secret room
    const r = ADMR.knock(a.knock, Date.now()); a.knock = r.k;
    if (!r.open) return toast(a, r.n === 1 ? 'ตู้พินบอลเก่า มีกระดาษแปะว่า "เสีย ห้ามเคาะ!"' : `ก๊อก${'.'.repeat(r.n)}`, '🕹️', false);
    const R = D.ROOMS.find(x => x.id === D.ADMINROOM.id); teleport(a, R.spawn.x, R.spawn.y);
    if (!a.admRm && !isAdmin(a)) {   // 💎 first time in: the earlier you find it, the more diamonds
      const rank = eggCounts.admroom = (eggCounts.admroom || 0) + 1, g = ADMR.gemsFor(rank);
      a.admRm = 1; a.gems = (a.gems || 0) + g; a.sd = true; dirty = true; markMe(a);
      toast(a, `👽 คุณคือคนที่ ${rank} ที่หาห้องลับแอดมินเจอ! รับ 💎${g}`, '💎');
      admSay(`👽 ยินดีด้วย ${a.name} เข้าห้องลับแอดมินได้เป็นคนที่ ${rank}! รับ 💎${g}`);
    }
    return send(a, { t: 'adminroom', desk: D.ADMINROOM.desk });
  }
  if (s.type === 'haunt') return hgLobbyAct(a, m);
  if (s.type === 'jailwork' || inJail(a)) {   // 🔒 in jail: folding laundry is the only work (cuts the sentence)
    if (!inJail(a) || s.type !== 'jailwork') return toast(a, inJail(a) ? 'อยู่ในคุก ทำอย่างอื่นไม่ได้จนกว่าจะพ้นโทษ' : 'ไม่ได้ติดคุก', '🔒', false);
    if (!cd(a, 'jailwork', D.JAIL.work.cd)) return;
    a.jail.until -= D.JAIL.work.cut; addVirtue(a, D.JAIL.work.virtue); stat(a, 'jailwork'); sendRoster();
    if (!inJail(a)) return jailFree(a, '🔓 พับผ้าจนพ้นโทษแล้ว! ออกจากคุกได้');
    markMe(a); return toast(a, `👕 พับผ้าเสร็จ ลดโทษ ${D.JAIL.work.cut / 1000} วิ · ความดี +${D.JAIL.work.virtue}`, '👕');
  }
  const h = hourNow();
  if (!D.isOpen(shopOf(s), h) && (!D.roomAt(a.x, a.y) || s.type === 'staff') && !nightPass(a) && !(isAdmin(a) && a.god?.doors) && m.a !== 'pickup' && !(s.type === 'staff' && a.mis)) { const o = D.HOURS[shopOf(s)]; return toast(a, `${s.label} ปิดแล้ว (เปิด ${hhmm(o[0])}–${hhmm(o[1])})`, '🔒', false); }
  let key = (s.type === 'door' && s.house !== undefined ? 'house' : s.type) + '.' + m.a;
  if (key === 'xmasshow.buy') { if (m.pet !== 'reindeer' && m.v !== 'sleigh') return; key = m.pet ? 'petshop.buy' : 'dealer.buy'; }   // 🎄 bought right at the showcase (no longer sold in the shops)
  if (/^(slot|hilo|roul|bj)$/.test(s.type)) return czAct(a, s, m);
  if (s.type === 'bar' && m.a !== 'apply' || s.type === 'bstage') return barAct(a, s, m);
  if (/^(condo|celev|cbed)$/.test(s.type)) return condoAct(a, s, m);
  if (WORK.has(key) && a.hc && !isAdmin(a)) {   // 🤖 a person-check is waiting: hold work until it is tapped
    if (GD.blocked(a, now()) === 'late' && !a.hc.late) { a.hc.late = 1; sus(a, 'hcfail'); }
    send(a, { t: 'hc', tok: a.hc.tok, x: a.hc.x, y: a.hc.y, sec: Math.max(0, Math.ceil((a.hc.until - now()) / 1000)) });
    return toast(a, '🙋 แตะปุ่ม "ฉันเป็นคนจริง" บนจอก่อน แล้วทำต่อได้เลย', '🤖', false);
  }
  if (WORK.has(key)) {                     // 💤 count today's work minutes; say so when pay steps down
    const st = GD.workMin(a, now(), dayKey());
    if (st) toast(a, st === .5 ? '⏳ วันนี้ทำงานครบ 3 ชม. แล้ว ต่อจากนี้ได้รายได้ 50% จนถึงเที่ยงคืน · พักบ้างนะ 😊' : '⏳ วันนี้ทำงานเกิน 5 ชม. แล้ว รายได้เหลือ 20% (เริ่มใหม่เที่ยงคืน)', '💤');
  }
  if (WORK.has(key) && depressed(a)) return toast(a, 'คุณซึมเศร้า ไม่มีจิตใจจะทำอะไรเลย... ลองกินของที่อยากกิน นั่งเล่นที่จัตุรัส หรือโทรคุยกับเพื่อน', '😞', false);
  const wb = wellbeing(a);
  if (CRIME.refuses(a, m.a)) return toast(a, pick(['ไม่ขายให้หรอก ไปไกลๆ เลยนะโจร!', 'ร้านเราไม่ต้อนรับขโมยจ้ะ', 'เงินที่ไหนมาล่ะ ล้วงใครมาอีก? ไม่ขาย!']) + ' (ความดีต้องกลับมาเป็น 0 ก่อน · รับเควสที่สถานีตำรวจ)', '🦹', false);
  if (m.a === 'apply') { if (s.type !== 'staff' && D.CAREERS[m.career]?.where !== s.type || s.type === 'staff' && s.career !== m.career) return; return apply(a, m.career); }
  const f = ACTS.get(key);   // the rest: server/act_*.js, one file per subject
  return f && f(a, m, s, { key, wb });
}

// 🤝 using items, trading, requests, phone calls → server/town_people.js
// 🛵 passengers, games of a job → server/town_ride.js
// 🕒 a work shift → server/town_shift.js
// 😊 happiness, moods, birthdays, giving, looks → server/town_mood.js
// 🔨 rival riders and the auction hall → server/town_auction.js
let aucHall = null;   // { id, lot, until, ppl: Set(names), bids: { name: { bid, at } } }
// 🍳 the cooking battle → server/town_kitchen.js
// 📋 job missions, photographer, lost dogs, the thief → server/town_missions.js
// 🕐 closing time → server/town_hours.js
const POSNET = require('./posnet');
// 🔍 detective cases, Shadow letters, undertaker, the big co-op job → server/town_detective.js
const MONK = require('./monk');   // 🙏 monk rules
let fishRecs = {};   // 📜 the town's all-time records: { fishId: { n: name, l: login, kg, t } }
let fc = null, fcDay = '';
// 🚶 the townsfolk's day and walks, job workers, AI players, พี่คลื่น → server/town_npcs.js
let npcRosterDirty = false;
// 👥 what a page is told: roster, me, world, market → server/town_view.js
// 🔑 Google and PIN login, guests, login rewards → server/town_login.js
// 🏮 Loy Krathong → server/town_lk.js
function detach(a) {
  hgPartyLeave(a); stallClose(a, true);
  a.lastOn = now(); a.sd = true;   // 👥 'last online' for the gang list
  if (a.guest) { online.delete(a.id); a.ws = null; sendRoster(); return; }
  if (!a.id) return;
  if (a.trade) tradeClose(a.trade, `${a.name} ออกจากเกม`);
  if (a.call) endCall(a, 'ออฟไลน์');
  for (const [id, r] of reqs) if (r.from === a || r.to === a) reqs.delete(id);
  for (const o of [...orders.values()]) { if (o.cust === a && o.state === 'open') cancelOrder(o, 'ลูกค้าออฟไลน์'); else if (o.rider === a) { o.state = 'open'; o.rider = null; o.riderName = ''; } }
  standUp(a);
  if (possSt.by.has(a.login)) { POSS.stop(possSt, a.login, possBook, now()); gdirty(); } a.pn = '';
  online.delete(a.id); a.lastOff = now();
  a.ws = null; a.cast = null; delete a._eveningCatch; a.sd = true; a.afk = false; dirty = true;
  presenceChanged(a);
}

// movement: the client simulates, the server checks the step against the same tile map
function move(a, m) {
  const x = +m.x, y = +m.y;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  // moves sent before the client saw our last correction are stale: drop them quietly instead of correcting again
  if ((+m.fx || 0) < (a.fixId || 0)) return;
  if (a.down || hgFrozen(a)) return place(a, a.x, a.y);
  if (a.pass) return;                                       // a passenger goes where the driver goes
  const t = now(), dt = Math.min(4, (t - a.lastPosT) / 1000);
  a.lastPosT = t;
  // budget refills at the player's speed (+35% slack); it can bank ~4 s of walking, so a phone that stalls and then
  // sends a burst of moves is not pulled back to where it was
  a.mvb = Math.min(moveCap(a), (a.mvb ?? moveCap(a)) + SPEED * speedOf(a) * Math.max(runMul(a), a.runT > t - 1500 ? D.RUN.mul : 1) * 1.35 * dt);
  const d = Math.hypot(x - a.x, y - a.y);
  const swim = a.pose === 'fun' && a.fun?.k === 'pool';
  const air = !!(riding(a)?.fly || FLY.flying(a, isAdmin)), off = swim || air ? '' : STEPS.offSeat(D.WALK, a.x, a.y, x, y);   // 🪑 getting up from a seat on closed ground
  if (d > a.mvb + 0.05) { if (d > a.mvb + 1.5) sus(a, 'speed'); return place(a, a.x, a.y); }   // (small overshoots are phone lag: only clear jumps are counted)
  if (off === 'beside') { const n = standNear(areaId(a), a.x, a.y); if (n) { standUp(a); return place(a, n[0], n[1]); } }
  if ((swim ? !inPoolWater(x, y) : off !== 'out' && !(air ? STEPS.flyClear : STEPS.pathClear)(D.WALK, a.x, a.y, x, y) || !(FLY.flying(a, isAdmin)) && D.POOL.x0 && nearPool(x, y) && (!nearPool(a.x, a.y) || poolDeep(x, y) > poolDeep(a.x, a.y) + .05))) { if (!swim && d > (riding(a) ? 2.8 : 1.5)) sus(a, 'wall'); return place(a, a.x, a.y); }
  a.mvb -= d;
  if (d > 0.04 && (a.pose || a.chair >= 0 || a.bed >= 0 || a.desk >= 0) && a.fun?.k !== 'bumper' && !swim) standUp(a);   // (bumper cars are driven, swimmers swim: moving keeps you on)
  if (d > 0.04 && a.afk) { a.afk = false; presenceChanged(a); }
  if (a.run && !godLock(a) && !riding(a) && !D.roomAt(x, y)) {   // running burns energy outdoors (inside a building — the kitchen, a shop — it is free); too tired = back to walking
    const e0 = a.energy; if (!OB.on(a)) a.energy = Math.max(0, a.energy - d * D.RUN.energyPerTile * petBuff(a).run); enLog(a, a.energy - e0, 'วิ่ง'); a.runT = t;
    if (a.energy <= D.RUN.minEnergy) { a.run = false; markMe(a); toast(a, 'เหนื่อยเกินไป วิ่งไม่ไหวแล้ว พักหรือกินอะไรก่อน', '🥵', false); }
  }
  if (x !== a.x || y !== a.y) { fuel(a, Math.hypot(x - a.x, y - a.y)); a.x = x; a.y = y; a.moved = true; dirty = true; a.lastMoveT = t; if (a.nb && !a.nb.ev?.move && NBM.realMove(a, t)) NBM.mark(a, 'move', t); }
  a.f = clamp(Math.floor(+m.f) || 0, 0, 7);
  if (a.cast && Math.hypot(a.x - a.cast.x, a.y - a.cast.y) > 1.2) { a.cast = null; markMe(a); toast(a, 'เดินออกมา เก็บเบ็ดแล้ว', '🎣', false); }
}
// 🛟 one bad message must never take the whole town down (a throw here used to crash the process: everyone disconnected and lost what wasn't saved yet)
let errLog = 0;
function logErr(where, e, extra) { alertNote([`[${where}]`, e]); if (Date.now() - errLog < 2000) return; errLog = Date.now(); console.error(`[${where}] ${extra || ''}`, e?.stack || e); }
function onMessage(ws, raw) {
  const a = ws.acct; if (a && a.ws === ws) ledSweep(a, 'อื่นๆ');
  try { onMessage0(ws, raw); } catch (e) { ws.err = e; logErr('msg', e, String(raw).slice(0, 120)); }
  const b = ws.acct; if (b && b.ledCtx) { ledSweep(b); b.ledCtx = null; }
  if (b && b.meDirty && !b.meNow) { b.meNow = 1; setImmediate(() => { b.meNow = 0; if (b.meDirty && b.ws?.readyState === 1) { b.meDirty = false; b.meQ = 0; meSend(b); } }); }   // answer a tap right away, not on the next tick (equip/buy felt slow)
}
function onMessage0(ws, raw) {
  let m; try { m = JSON.parse(raw); } catch { return; }
  if (!m || typeof m !== 'object') return;
  for (const k in m) if (typeof m[k] === 'string' && m[k] in Object.prototype && k !== 'text') return;   // 'constructor', '__proto__'… as an id would pass lookups like D.ITEMS[m.item] (free items, NaN money)
  const a = ws.acct;
  if ((m.t === 'login' || m.t === 'guest') && m.z === 1) ws.z = 1;   // 📦 this page can unpack (bigsend.js)
  if (m.t === 'login') { if (!a) login(ws, m); return; }
  if (m.t === 'guest') { if (!a) guestLogin(ws); return; }
  if (!a || a.ws !== ws) return;
  if (a.guest) {
    if (m.t === 'p') return move(a, m);
    if (m.t === 'ping') return send(a, { t: 'pong', now: now() });
    if (m.t === 'act' && /^(door|exit|gate|haunt|hdoor|hexit|hpick|hrev)$/.test(ST[m.st]?.type || '')) return act(a, m);
    if (m.t === 'haunt') return hgOp(a, m);   // 🏚️ guests may play the haunted house too (free, no prize)
    if (['pn', 'look', 'info', 'homes', 'frecs', 'cal', 'afk'].includes(m.t)) return;
    return toast(a, '👀 โหมดชมเมืองเดินดูได้อย่างเดียว กด "สมัคร / เข้าเล่นจริง" ด้านล่างเพื่อเริ่มเล่น!', '🚪', false);
  }
  godTop(a); useMark(a, m);
  if (a.tg ? !a.tg.done : a.nb?.done) { const s = m.t === 'act' && ST[m.st], k = s ? s.type + '.' + m.a : typeof m.t === 'string' && !USE_SKIP.has(m.t) ? m.t + (typeof m.op === 'string' ? '.' + m.op : '') : '';
    if (k && m.t !== 'folktalk') setImmediate(() => { try { if (a.ws) tgRun(a, k); } catch (e) { console.error('tgRun', e.message); } }); }   // 📘 after the action ran: its result counts
  if (m.t === 'act' && !isAdmin(a)) { botBeat(a); if (GD.run(a, now())) { sus(a, 'marathon'); hcSend(a, 'run'); }
    else if (!a.hc && now() - (a.hcOk || 0) > 20 * 60e3 && now() - (a.hcWatchT || 0) > 20 * 60e3 && susSum(a).score >= 10) { a.hcWatchT = now(); hcSend(a, 'watch'); } }   // watched accounts are asked more often
  a.ledCtx = ledLabel(a, m); if (possSt.acts.size) POSS.note(possSt, a.login, m.t, m.t === 'act' || m.t === 'enter' ? a.ledCtx : LED_T[m.t], now());
  switch (m.t) {   // money that is real, logins, wiping and the busiest two stay here; every other command: server/cmd_*.js
    case 'p': return move(a, m);
    case 'act': return act(a, m);
    case 'pay': { if (!cd(a, 'pay', 800, true)) return; return payOp(a, m); }
    case 'god': return godAct(a, m);
    case 'reset': return resetChar(a, m);
    case 'glink': googleLink(a, m); return;
    case 'qpin': quickPin(a, m); return;
  }
  const run = CMDS.get(m.t); if (run) return run(a, m);
}

const EMOJIS = ['😊', '😂', '😜', '😍', '😘', '☺️', '😢', '😭', '😱', '😵', '😠', '😡', '😴', '🤩', '🤔', '💡', '😅', '😎', '👍', '🙏', '👋', '✌️', '🫰', '👏',   // painted emotes (game.js EMO_KEYS)
  '😀', '❤️', '🎉', '💤', '❓', '🔥'];   // old set: AI players / old pages still send these

// 🐞 bug reports, block and report, helpers → server/town_reports.js
let bugs = [], bugsDirty = false;
const bugCap = () => { if (bugs.length > 300) { const i = bugs.findIndex(b => !b.rep); bugs.splice(i < 0 ? 0 : i, bugs.length - 300); } bugsDirty = true; dirty = true; };   // a report from outside the town: at most 300 kept
// 👑 God mode orders → server/town_god.js
// ------------------------------------------------------------------ simulation
let lastTick = now(), wdAt = 0, saveAt = 0, slowAt = 0, marketAt = 0, lastHour = hourNow();
// ⚽ the football ground: one shared ball → server/town_football.js
// 🧯 one player's broken data (or one broken part) must never stop the town for everybody: each part and each player fails alone, and an admin hears who it was
const part = (k, f) => { try { f(); } catch (e) { logErr('tick ' + k, e); } };
const each = (k, f) => { for (const a of online.values()) try { f(a); } catch (e) { logErr(`tick ${k} · ${a.login || a.name}`, e); } };
function tick() {
  part('stock', stockTick); part('ride', passTick); part('jail', () => jailTick(now())); part('ghosts', () => ghostTick(now()));
  each('ledger', a => ledSweep(a, 'อื่นๆ'));
  { let ch = false; each('cast', a => { const v = castPub(a); if (v !== (a._fc || 0)) { a._fc = v; ch = true; } }); if (ch) sendRoster(); }
  const t = now(), dt = Math.min(1, (t - lastTick) / 1000); lastTick = t;
  const h = hourNow();

  // events
  part('events', () => {
  if (event && t > event.until) { event = null; feed('🌤️ เหตุการณ์พิเศษจบลงแล้ว'); wdAt = 0; }
  if (!event && t > nextEventAt) {
    const e = D.EVENTS[rint(0, D.EVENTS.length - 1)];
    event = { ...e, until: t + rnd(150, 240) * 1000 }; SK.jump(mkt, e.id, D.EVENTS.map(x => x.id));
    nextEventAt = event.until + rnd(150, 300) * 1000;
    feed(e.text); wdAt = 0;
  }
  // market recovery + wholesale refill
  for (const k in market) {
    const mk = market[k];
    mk.mult += (mk.target - mk.mult) * 0.0012 * dt * 10;
    const it = D.ITEMS[k];
    if (it.wholesale && stock[k] < it.stock) stock[k] = Math.min(it.stock, stock[k] + dt / it.refill);
  }
  if (t > marketAt) { marketAt = t + 45000; for (const k in market) market[k].target = clamp(market[k].target + rnd(-0.08, 0.08) + (1 - market[k].target) * 0.2, 0.8, 1.25); }
  });

  // closing time: buildings throw everybody out (houses and the hospital never close)
  const crossed = (x) => lastHour < x && h >= x || (lastHour > h && (x > lastHour || x <= h));
  part('hours', () => {
  hoursTick(h, crossed);
  if (crossed(D.SHIFT.end)) feed('🏢 17:00 หมดเวลางานปกติ พนักงานที่ยังส่งเอกสารต่อได้ค่าโอที x1.25 ถึง 21:00');
  if (crossed(D.SHIFT.start - 0.5)) for (const a of online.values()) if (a.career === 'office') toast(a, 'อีก 30 นาทีเข้างาน (08:00) ไปรับงานส่งเอกสารที่บริษัทให้ทัน', '⏰');
  });
  lastHour = h;

  const slow = t > slowAt; if (slow) slowAt = t + 1000;
  if (slow && possSt.by.size) each('possess', o => { if (possSt.by.has(o.login)) possSend(o); });
  if (slow) { part('plots', plotTick); part('big', () => bigTick(t)); }
  if (slow) each('picker', a => pickTick(a, t));   // 🧺
  if (slow) each('hens', a => henTick(a, t));   // 🐓
  if (slow) each('diary', a => diaryTick(a, t, 1000));   // 📔
  if (slow && ev('rain')) each('rain', a => ySprinkle(a, true));   // rain waters every garden
  const flu = ev('flu');
  each('player', a => {
    const indoors = !!D.roomAt(a.x, a.y);
    if (a.dogq) dogTick(a, t, dt);
    if (a.mis) misTick(a, t, dt);
    if (a.case && t > a.case.until) { a.case = null; a.detNext = t + DET.cd; markMe(a); toast(a, '⏰ หมดเวลา! คนร้ายหนีไปได้ คดีนี้ปิดไม่สำเร็จ', '🕵️', false); }
    if (a.cook) cookTick(a, t, dt);
    if (a.auc) aucTick(a, t);
    if (godLock(a)) {   // god mode: locked stats
      a.hunger = a.happy = 100; a.energy = eCap(a); a.health = hCap(a); a.awake = 0; a.lowFood = a.starve = a.wet = 0;   // full bars (the gang house raises the caps above 100)
      if ((a.dz || []).length) { a.dz = []; sendRoster(); }
      if (a.down) { a.down = null; sendRoster(); }
      a.craving = null; a.utilOff = false;
    }
    // ---- energy, hunger, health
    const frozen = a.decor && inOwnHome(a) ? [a.energy, a.hunger, a.health, a.happy] : (a.decor = 0, null);   // arranging the home: stats hold still
    // energy comes back properly in a bed or at the amusement park; everyone gets a slow trickle
    // sitting (bench, seat, the rest button) for 10s+ doubles the trickle, but only up to half a bar: a full bar still needs a bed or the park
    const sitting = a.pose === 'seat' || a.pose === 'rest';
    a.sitFor = sitting ? (a.sitFor || 0) + dt : 0;
    const restMul = a.pose === 'bed' ? 2 : sitting && a.sitFor >= 10 && a.energy < 50 ? 0.56 : 0.27;
    if (a.pose === 'fun' && a.fun) {          // on a park ride: energy, health and happiness come back every second
      const R = D.RIDES[a.fun.k];
      if (!R || zoneId(a) !== 'park') standUp(a);
      else if (t > a.fun.until) { rideOff(a); markMe(a); toast(a, `หมดเวลา${R.name}แล้ว กดเล่นใหม่ได้เลย (ฟรี) เพื่อเล่นต่อได้เลย`, R.icon); }
      else { enLog(a, Math.min(eCap(a), a.energy + R.gain.energy * dt) - a.energy, 'เครื่องเล่นสวนสนุก'); a.energy = Math.min(eCap(a), a.energy + R.gain.energy * dt); if (!a.down) a.health = Math.min(hCap(a), a.health + R.gain.health * dt); a.happy = Math.min(100, (a.happy ?? 80) + R.gain.happy * dt); }
    }
    if (a.pose === 'gym' && a.gym) {          // 🏋️ working out: each machine moves the bars its own way; the treadmill and bike raise the energy ceiling
      const M = D.GYM[a.gym.k], st = D.STATIONS.find(x => x.type === 'gym' && x.idx === a.gym.idx);
      if (!M || !st || Math.hypot(a.x - st.x, a.y - st.y) > 1) standUp(a);
      else {
        const e0 = a.energy; a.energy = Math.max(0, Math.min(eCap(a), a.energy + M.energy * dt)); enLog(a, a.energy - e0, 'ออกกำลังกาย');
        if (!a.down) a.health = Math.min(hCap(a), a.health + M.health * dt); a.happy = Math.min(100, (a.happy ?? 80) + M.happy * dt); a.gymT = t;
        if (M.cap && (a.gym.acc += dt) >= M.cap) {
          a.gym.acc -= M.cap;
          if ((a.eB || 0) < M.max) { a.eB = (a.eB || 0) + 1; toast(a, `เพดานพลังงานเพิ่มเป็น ${eCap(a)} แล้ว! (หยุดออกกำลัง 2 ชม. เพดานจะลดลง 1 ทุก 20 นาทีจนเหลือ 100)`, '💪'); }
          else if (!a.gym.full) { a.gym.full = 1; toast(a, `${M.name}เพิ่มเพดานได้สูงสุด ${100 + M.max} แล้ว${M.max < 60 ? ' ลองจักรยานดู ไปได้ถึง 160' : ''}`, M.icon); }
        }
        if (M.energy < 0 && a.energy < 3) { standUp(a); markMe(a); toast(a, 'หมดแรงแล้ว! พักหรือกินอะไรก่อนค่อยมาต่อ', '😮‍💨'); }
      }
    }
    gymDecay(a, t);
    if (a.sbT && a.sbT <= t) { a.sbT = 0; a.sbC = 0; a.energy = Math.min(a.energy, eCap(a)); markMe(a); }   // 🍲 shabu ceiling boost wore off  // save-ok: an expired 30-min boost
    if (a.money >= 0 && a.money < .5) funEgg(a, 'zero_cash');   // 🥚 0 LC by any route (bank deposit, gift, market…), not only pay(); funEgg skips if already found
    if (BF.tick(a, dt, t, eCap(a), hCap(a))) { markMe(a); toast(a, 'บัพหมดแล้ว', '✨', false); }
    if (a.health > hCap(a)) a.health = hCap(a);   // left the gang: back to the normal bar
    if (a.pose !== 'chair' && a.pose !== 'study' && a.pose !== 'gym') { const e0 = a.energy; a.energy = Math.min(eCap(a), a.energy + 0.15 * (depressed(a) ? 0.6 : 1) * restMul * (1 + 0.03 * comfort(a)) * dzProd(a, 'regen') * dt); enLog(a, a.energy - e0, a.pose === 'bed' || a.pose === 'hosp' ? 'นอนพัก' : 'ฟื้นเองตามเวลา'); }
    a.hunger = Math.max(0, a.hunger - 0.045 * MONK.hungerMul(a, hourNow(), dayKey()) * dzProd(a, 'hunger') * (flu ? 1.3 : 1) * (a.down ? 0.2 : 1) * dt);
    if (OB.on(a)) { a.hunger = Math.max(a.hunger, 80); const k = OB.atKey(a, id => D.STATIONS.find(s => s.id === id)); if (k) obEv(a, k); const nf = OB.noFood(a, Object.keys(a.inv || {}).some(i => a.inv[i] > 0 && D.ITEMS[i]?.eat?.hunger)); if (nf === 'pass') obEv(a, 'eat'); else if (nf) { addItem(a, OB.START_ITEM, 1); toast(a, 'ลุงจุกแบ่งขนมปังให้อีกชิ้น เปิดกระเป๋ากินได้เลย', '🥐'); } }   // 🎓 no hunger drain while learning; 'reach the place' goals
    if (a.nx && !a.nx.dn.home && inOwnHome(a)) nxEv(a, 'home');   // 🪧 came home (yard or house)
    if (a.mtor?.of) mtVisit(a);   // 🤝 a helper in the newcomer's home
    if (!a.down && !COACH.on(a)) {   // 🧭 no starving in the starter coach (it starts at 0 fullness on purpose)
      if (a.hunger < 15) { a.lowFood = (a.lowFood || 0) + dt; if (a.lowFood > 60) a.health -= 0.08 * dt; } else a.lowFood = 0;
      if (a.hunger <= 0) a.health -= 0.25 * dt;
      else if (a.hunger > 60 && a.health < 100 && !(a.dz || []).length) a.health = Math.min(hCap(a), a.health + 0.05 * dt);
      // sitting down to rest heals (slowly while sick, not at all while starving)
      for (const d of a.dz || []) a.health -= (DZ[d].drain || 0) * (flu && (d === 'flu' || d === 'cold') ? 2.5 : 1) * dt;
      a.health = Math.max(0, a.health);
    }
    // ---- sleepiness
    if (a.pose === 'rest' || a.pose === 'bed') { a.awake = Math.max(0, (a.awake || 0) - 4 * dt); if (a.awake === 0 && (a.dz || []).some(d => d === 'insomnia' || d === 'exhaust') && a.pose === 'rest') sleepWell(a); }
    else a.awake = (a.awake || 0) + dt;
    if (slow) moodTick(a, t, indoors);
    if (!a.down && EER.rainTick(a, dt, ev('rain') && !indoors && !hasUmb(a) && !a.guest)) infect(a, 'cold', 1, EER.TXT.rainSym);   // ☔ stood out in the rain too long
    if (slow && !a.guest && EER.freeDays(a, D.dayAt(t)) >= 7) funEgg(a, 'free_soul');   // 🎣 7 game days jobless
    if (frozen) { a.energy = Math.max(a.energy, frozen[0]); a.hunger = Math.max(a.hunger, frozen[1]); a.health = Math.max(a.health, frozen[2]); a.happy = Math.max(a.happy ?? 0, frozen[3] ?? 0); }
    if (slow && !a.down) {
      // ---- ways to get sick (often enough that doctors have work)
      if (a.awake > 40 * 60) infect(a, 'insomnia', 0.01);
      if (ev('rain') && !indoors && !hasUmb(a)) {
        a.wet = (a.wet || 0) + 1;
        if (a.wet === 30 && !(a.dz || []).includes('cold')) toast(a, 'ฝนตก ตัวเริ่มเปียกแล้ว! รีบหลบเข้าที่ร่มก่อนจะเป็นหวัด', '🌧️', false);
        if (a.wet > 40) infect(a, 'cold', 0.005);
      } else a.wet = Math.max(0, (a.wet || 0) - 2);
      if (flu) { infect(a, 'flu', indoors ? 0.001 : 0.002); infect(a, 'cold', 0.001); }
      if (!indoors) infect(a, 'cold', 0.0004);
      if (a.hunger <= 0) { a.starve = (a.starve || 0) + 1; if (a.starve > 60) infect(a, 'malnut'); } else a.starve = 0;
      if (a.hunger >= 80) cure(a, 'malnut');
      // contagion: standing next to someone with a cold or the flu
      if ((a.dz || []).some(d => d === 'cold' || d === 'flu')) for (const o of online.values()) if (o !== a && areaId(o) === areaId(a) && dist(o, a) < 2.5) {
        if (!(o.dz || []).length && cd(o, 'sickwarn', 60000, true)) toast(o, `${a.name || 'คนข้างๆ'} ป่วยอยู่ ถอยห่างหน่อยจะได้ไม่ติด`, '🤧', false);
        infect(o, a.dz.includes('flu') ? 'flu' : 'cold', 0.005);
      }
      // a light cold clears by itself after a good rest (sitting or lying down indoors for a minute)
      if ((a.dz || []).includes('cold') && indoors && (a.pose === 'seat' || a.pose === 'bed' || a.pose === 'rest')) { a.rest = (a.rest || 0) + 1; if (a.rest >= 60) { a.rest = 0; cure(a, 'cold'); toast(a, 'พักผ่อนเต็มที่ ไข้หวัดหายเองแล้ว', '😌'); } } else a.rest = 0;
      if (a.career === 'office') officeTick(a, t, h, 1); else if (a.docjob) { a.docjob = null; markMe(a); }   // save-ok: left the company with an envelope in hand: it goes back (its arrow stayed for good, user 25 Dec)
      if (a.desk >= 0) studyTick(a, h);
      if (a.call?.payer) callBill(a);
    }
    // ---- knocked out
    if (!a.down && a.health <= 0) knockOut(a);
    else if (a.down) {
      if (a.down.kind === 'veg') {
        if (t > (a.down.until || a.down.t + 6000)) revive(a, 15);
      } else if (a.down.kind === 'hosp') {
        if (t > (a.down.until || a.down.t + 60000)) {
          // the staff patch you up properly: illnesses treated, a decent amount of health back; free for new / broke players
          const fee = a.down.free ? 0 : Math.min(600, Math.round(a.money * 0.1)); a.money -= fee;
          a.dz = []; a.immune = a.immune || {}; for (const k of Object.keys(DZ)) a.immune[k] = now() + 30 * 60000;
          revive(a, 70); sendRoster(); toast(a, `🏥 ฟื้นแล้ว! เจ้าหน้าที่รักษาโรคให้หายหมด (กันป่วยซ้ำ 10 นาที) · ${fee ? `ค่ารักษา ${money(fee)}` : 'รักษาฟรี 💚'}`, '🏥');
        }
      }
    }
    if (a.cast) {
      if (a.cast.state === 'wait' && t >= a.cast.bite) { a.cast.state = 'bite'; if (NBM.firstFish(a)) NBM.mark(a, 'bite', t); a.cast.expire = t + a.cast.win + 300; send(a, { t: 'bite', win: a.cast.win }); markMe(a); }
      else if (a.cast.state === 'bite' && t > a.cast.expire && NBM.firstFish(a)) { a.cast.expire = t + a.cast.win; }   // 🌱 the first fish waits
      else if (a.cast.state === 'bite' && t > a.cast.expire) { a.cast = null; markMe(a); toast(a, 'ตวัดไม่ทัน ปลาฉกเหยื่อแล้วหนีไป', '💨', false); }
      else if (a.cast.state === 'fight' && t > a.cast.t0 + 150000) { a.cast = null; markMe(a); }
    }
    if (a.trade && (dist(a.trade.a, a.trade.b) > 8 || areaId(a.trade.a) !== areaId(a.trade.b))) tradeClose(a.trade, 'อยู่ไกลกันเกินไป ยกเลิกการแลกเปลี่ยน');
    VITALS.pin(a);   // 🍗😊 hunger + happiness stay full (switched off)
    if (godLock(a)) { a.hunger = a.happy = 100; a.energy = eCap(a); a.health = hCap(a); }
    if (a.meDirty) { a.meDirty = false; a.meQ = 0; meSend(a); } else if ((t + a.id * 137) % 2000 < TICK) meSend(a, false, (a.meQ = ((a.meQ || 0) + 1) % 5) !== 0);   // the 2 s refresh is spread over the 2 s instead of everyone at once
  });
  if (slow) part('slow', () => {
    // rentals expire
    tenants.forEach((a, i) => { if (a && a.rent && a.rent.until < t) { tenants[i] = null; a.rent = null; a.sd = true; if (a.ws) { toast(a, 'สัญญาเช่าบ้านหมดแล้ว ต่อสัญญาได้ที่หน้าบ้าน', '🔑', false); markMe(a); } wdAt = 0; } });
    // NPC patients
    for (let i = 0; i < beds.length; i++) { const b = beds[i]; if (b && b.npc && b.until < t) { beds[i] = null; wdAt = 0; } }
    // (NPC patients in the beds were switched off on 8 Dec: they looked like AI players lying there. spawnPatient() kept for later)
    // food delivery
    for (const o of [...orders.values()]) {
      if (o.state === 'open' && !o.npc && t - o.t > (o.src === 'market' ? (ridersOnline().length ? 600000 : 45000) : ridersOnline().length ? 90000 : 30000)) finishOrder(o, null);
      else if (o.state === 'open' && o.npc && t - o.t > 240000) { orders.delete(o.id); custNpcDel(o); ordersChanged(); }
      else if (o.state !== 'open' && o.takenAt && t - o.takenAt > 360000) { const r = o.rider; o.state = 'open'; o.rider = null; o.riderName = ''; o.takenAt = 0; if (r) toast(r, `ส่งออเดอร์ของ ${o.custName} ช้าเกินไป ออเดอร์ถูกส่งต่อให้คนอื่น`, '⌛', false); ordersChanged(); }
    }
    const rs = ridersOnline().length, first = rs > ridersWas && t - npcOrderLast > 20000 && ![...orders.values()].some(o => o.state === 'open'); ridersWas = rs;   // 🛵 a rider just came on duty and the list is empty: the first order comes at once (it used to take up to 55 s)
    if (t > npcOrderAt || first) {
      npcOrderAt = t + D.RIDER.npcEvery * 1000 / (ev('hungry') ? 1.5 : 1);
      if (rs && buildingOpen('restaurant') && [...orders.values()].filter(o => o.npc && o.state === 'open').length < 2 + rs) { npcOrderLast = t; spawnNpcOrder(); }
    }
    each('worth', a => { if (a.stats) { const w = Math.round(worth(a)); if (WA.shouldTrack(a, w, D.ACHIEVEMENTS)) stat(a, 'worth', w, true); } });
  });
  part('asks', () => { for (const [id, r] of reqs) if (t > r.exp) { reqs.delete(id); toast(r.from, r.kind === 'call' ? `${r.to.name} ไม่รับสาย` : `${r.to.name} ไม่ตอบรับ`, '⌛', false); } });
  // bank interest
  if (slow && t % 30000 < 1000) each('bank', a => { if (a.bank > 0 || a.loan > 0) { accrue(a); markMe(a); } });

  try { fbTick(t, dt); } catch (e) { console.error('fbTick', e); }
  // positions
  const ps = [];
  each('moves', a => { if (a.moved) { a.moved = false; ps.push([a.id, +a.x.toFixed(2), +a.y.toFixed(2), a.f]); } });
    part('mates', () => mateTick(t)); if (online.size) { part('bots', () => botTick(t)); part('townsfolk', () => npcTick(dt, ps)); }
  part('positions', () => {   // 📡 nearby moves every tick, far ones batched every 2 s (server/posnet.js)
    const hid = new Set([...online.values()].filter(hidden).map(a => a.id)), view = POSNET.frame(posSt, ps, t, hid), str = new Map();
    for (const o of online.values()) if (o.ws?.readyState === 1) { const p = view(isAdmin(o) ? { id: o.id, all: 1 } : o); if (!p.length) continue; let j = str.get(p); if (!j) str.set(p, j = JSON.stringify({ t: 'ps', p })); o.ws.send(j); }
  });

  if (t > wdAt) { wdAt = t + 1000; part('world', () => wdDelta(t)); }
}
// 💾 saving has a clock of its own: whatever goes wrong in the town, everybody's progress is still written down (rules + alarm: savewatch.js)
let noteAt = 0;
// 📓 between two saves: everybody in town (and whoever they just dealt with) noted at once every 5 s, so a sudden death costs seconds (journal.js)
async function noteTick(t) {
  if (!loaded || saving || closing || !dirty || t < noteAt) return;
  saving = true; noteAt = t + 5000;   // (the same turn as save(): the two never write at the same time)
  try { const L = [...accounts.values()].filter(a => a.ws || a.sd).map(recOf); if (bugsDirty) L.push(metaRec()); await store.note(L); }
  catch (e) { console.error('note failed:', e.message); ALERT.note(errGroups, ['[note]', e], now()); }
  saving = false;
}
function saveTick(t) {
  if (t > saveAt && saving) return;   // a note is being written: the save comes a second later
  if (t <= saveAt) return void noteTick(t);
  if (t > saveAt) { saveAt = t + 60000; save(); for (const o of [...online.values()]) if (o.guest && t - (o.lastPosT || o.loginAt || 0) > 10 * 60e3) try { o.ws?.close(); } catch {} }   // save every 60 s (was 15 s: whole town file rewritten 4×/min = disk load + hitches); paid orders save at once (saveAt = 0)
}

// 🎟️ town pass, starter offer → server/town_pass.js
// 💎 real-money top-up: orders, slips, cards, VIP letters → server/town_pay.js
let paidSlips = [];   // transRefs of paid orders that payPrune dropped (so an old slip is still known as used)
let payOrders = {};   // ref -> { ref, l, n, pack, gems, thb, m, t, st: new|paid|review|exp|void, why, bonus, slip, qr, tries, paidT, by }
// ------------------------------------------------------------------ http
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.webp': 'image/webp', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8' };
const STATIC = Object.assign(new Map(), { bytes: 0 }), STA = require('./static');
// 🔒 copy protection: only our own site may use the game server (the socket) and embed its files (no hotlinking from a copied site).
// Requests without an Origin/Referer (apps, link previews, health checks) are let through. More hosts: ALLOW_HOSTS=a.com,b.com
const OK_HOSTS = new Set(['newlifetownth.fly.dev', 'lifetown.asia', 'www.lifetown.asia', 'localhost', '127.0.0.1', ...String(process.env.ALLOW_HOSTS || '').split(',').map(h => h.trim().toLowerCase()).filter(Boolean)]);
const okHost = u => { if (!u) return true; try { return OK_HOSTS.has(new URL(u).hostname.toLowerCase()); } catch { return false; } };
const server = http.createServer((req, res) => {
  let url; try { url = decodeURIComponent((req.url || '/').split('?')[0]); } catch { res.writeHead(400); return res.end('bad url'); }
  if (require('./aibots').stop(req, res, url)) return;   // 🤖 AI readers get nothing
  if (/^\/(assets\/|game\.js|style\.css)/.test(url) && !okHost(req.headers.referer)) { res.writeHead(403); return res.end(); }
  if (url === '/healthz') { res.writeHead(200); return res.end('ok'); }   // fly asks this one: it stays 'ok' while players can play (a bad answer would shut the door on them)
  if (url === '/healthz/save') { const bad = SW.bad(saveSt); res.writeHead(bad ? 503 : 200); return res.end(bad ? 'saving fails' : 'ok'); }   // 💾 .github/workflows/watch.yml asks this
  if (url === '/paddle/hook' && req.method === 'POST') {   // 💳 Paddle webhook: only a nudge — cardVerify asks Paddle itself
    let body = '';
    req.on('data', c => { body += c; if (body.length > 65536) req.destroy(); });
    req.on('end', () => { let ref = ''; try { ref = PADDLE.hookRef(JSON.parse(body)); } catch { } if (ref && payOrders[ref]?.m === 'paddle') cardVerify(ref, 'hook'); res.writeHead(200); res.end('ok'); });
    return;
  }
  if (url === '/pricing' || url === '/pricing.html') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(PADDLE.pricingPage(PAY.PACKS, PAY.FIRST_BONUS)); }   // 💳 public price list
  if (url === '/pay') { res.writeHead(PADDLE.ON ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(PADDLE.ON ? PADDLE.payPage() : ''); }   // 💳 Paddle default payment link
  if (url === '/beam/hook' && req.method === 'POST') {   // 💳 Beam webhook: only a nudge — beamVerify asks Beam itself
    let body = '';
    req.on('data', c => { body += c; if (body.length > 65536) req.destroy(); });
    req.on('end', () => { let ref = ''; try { ref = BEAM.hookRef(JSON.parse(body)); } catch { } if (ref && payOrders[ref]?.m === 'beam') cardVerify(ref, 'hook'); res.writeHead(200); res.end('ok'); });
    return;
  }
  if (url === '/ads.txt') { res.writeHead(ADS_CLIENT ? 200 : 404, { 'Content-Type': 'text/plain' }); return res.end(ADS_CLIENT ? `google.com, ${ADS_CLIENT.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n` : ''); }   // AdSense checks this file
  if (url === '/gauth' && req.method === 'POST') {   // 🔑 Google sign-in (redirect mode) posts the credential here; hand it to the page in the fragment
    let body = '';
    req.on('data', c => { body += c; if (body.length > 16384) req.destroy(); });
    req.on('end', () => {
      const f = new URLSearchParams(body), cred = f.get('credential') || '', tok = f.get('g_csrf_token') || '';
      const ck = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('g_csrf_token='))?.slice(13) || '';
      const ok = tok && tok === ck && /^[\w.-]{20,4096}$/.test(cred);
      res.writeHead(303, { Location: ok ? '/#gcred=' + cred : '/#gerr=1', 'Cache-Control': 'no-store' }); res.end();
    });
    return;
  }
  if (url.startsWith('/u/')) return serveUpload(res, url.slice(3));
  if (url.startsWith('/fbav/')) {   // 📘 the poster's current profile photo
    const l = ideas.find(x => x.id === +url.slice(6))?.l, im = l && accounts.get(l)?.pic;
    if (im && im.startsWith('/u/')) return serveUpload(res, im.slice(3));
    const mt = im && /^data:(image\/\w+);base64,(.*)$/.exec(im);
    if (!mt) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': mt[1], 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' }); return res.end(Buffer.from(mt[2], 'base64'));
  }
  if (url.startsWith('/fbimg/')) {   // 📘 LifeBook photos
    const im = ideas.find(x => x.id === +url.slice(7))?.img;
    if (im && im.startsWith('/u/')) return serveUpload(res, im.slice(3));
    const mt = im && /^data:(image\/\w+);base64,(.*)$/.exec(im);
    if (!mt) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': mt[1], 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' }); return res.end(Buffer.from(mt[2], 'base64'));
  }
  if (BUGAPI.handle(req, res, url, { token: process.env.BUG_TOKEN, bugs: () => bugs, done: (b, t) => bugFixed(b, t)?.name, stats: adminStats, player: l => accounts.get(l) || [...accounts.values()].find(x => lk(x) === l),
    trace: (l, id) => { const a = accounts.get(l) || [...accounts.values()].find(x => lk(x) === l), m = /^gr_([a-z]+)_(\d+)$/.exec(id);
      return BUGAPI.trace([...accounts.values()], a, (D.ITEMS[id]?.name || id).replace(/\s*[⭐🌟🔥]$/u, ''), m && { t: m[1], lv: +m[2] }, daySold.d === dayKey() ? daySold.m[id] : 0); },
    give: (l, id, q, text) => { const a = accounts.get(l) || [...accounts.values()].find(x => lk(x) === l); if (!a || !D.ITEMS[id]) return null; console.log('[bugs] give', id, q);
      sysMail(a, text || `ทีมงานคืน ${D.ITEMS[id].icon}${D.ITEMS[id].name} x${q} ที่หายไปเพราะบัค ขออภัยด้วยนะ`, { items: { [id]: q } }, '🛠️ ทีมงาน Lifetown'); return a.name; },
    holders: id => [...accounts.values()].map(x => [lk(x), (x.inv?.[id] || 0) + (x.listings || []).filter(L => L.item === id).reduce((t, L) => t + L.qty, 0)]).filter(e => e[1] > 0) })) return;   // 🐞 dev tool: read / close bug reports (skill แก้บัค)
  if (TTS.handle(req, res, url, { apiKey: process.env.ELEVENLABS_API_KEY, voices: { ...TTS_POOL, ...Object.fromEntries(['m', 'f', 'mo', 'fo', 'my', 'fy'].map(k => [k, process.env['ELEVENLABS_VOICE_' + k.toUpperCase()]]).filter(e => e[1])), ...Object.fromEntries(String(process.env.ELEVENLABS_VOICES || '').split(',').map(x => x.split('=').map(y => y.trim())).filter(e => e[0] && e[1]).map(([k, v]) => ['c_' + k, v])) }, model: process.env.ELEVENLABS_MODEL || 'eleven_v3',
    dir: path.join(process.env.DATA_DIR || path.join(__dirname, '..', 'data'), 'tts'), cap: +process.env.TTS_DAILY || 20000, lim: ttsLim, now, fetch,
    ip: String(req.headers['fly-client-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim() })) return;   // 🔊 NPC voice
  if (url === '/api/loginhelp' && req.method === 'POST') {   // 🆘 can't get in / forgot PIN, sent from the login page (rules in loginhelp.js)
    let body = ''; req.on('data', c => { body += c; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      const out = (code, j) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(j)); };
      let m; try { m = JSON.parse(body); } catch { return out(400, { err: 'ส่งไม่สำเร็จ ลองใหม่อีกครั้ง' }); }
      const r = LOGINHELP.check(m, cleanText); if (r.err) return out(400, r);
      const ip = String(req.headers['fly-client-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
      if (!LOGINHELP.allow(lhLim, ip, now())) return out(429, { err: 'ส่งไปแล้วหลายครั้ง รอทีมงานติดต่อกลับก่อนนะ' });
      const acc = r.id ? accounts.get(r.id) : null;
      bugs.push(LOGINHELP.entry(r, cleanText(req.headers['user-agent'], 160), BUILD, now(), !!acc, LOGINHELP.seen(acc, r.dev, ip)));
      bugCap(); console.log('[loginhelp]', r.kind, r.id || '-');
      for (const o of online.values()) if (isAdmin(o)) toast(o, '🆘 มีคนขอความช่วยเหลือจากหน้าล็อกอิน', '🆘');
      out(200, { ok: 1 });
    });
    return;
  }
  if (url === '/api/gcfg') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ gid: GOOGLE_ID, tts: process.env.ELEVENLABS_API_KEY ? 1 : 0 })); }
  if (url === '/api/status') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ online: [...online.values()].filter(o => !isAdmin(o)).length })); }   // login screen: how many real players are in town
  if (url === '/api/invite') { const r = invPeek(INVITE.ask(req.url)); res.writeHead(r ? 200 : 404, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify(r || {})); }   // 🔗 who sent this link
  if (BANGR.handle(req, res, url) || NGIAP.handle(req, res, url) || RERK.handle(req, res, url)) return;
  const g3 = BANGR.root(url) || NGIAP.root(url) || RERK.root(url), base = g3 ? g3.dir : PUBLIC, file = path.normalize(path.join(base, g3 ? g3.rel : url === '/' ? 'index.html' : url));
  if (file !== base && !file.startsWith(base + path.sep)) { res.writeHead(403); return res.end(); }
  if (path.extname(file) === '.mp4') {            // video: streamed with Range support (Safari/iOS refuse to play video without it)
    return fs.stat(file, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
      const h = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=86400' };
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (!m) { res.writeHead(200, { ...h, 'Content-Length': st.size }); return fs.createReadStream(file).pipe(res); }
      let a = m[1] === '' ? Math.max(0, st.size - +m[2]) : +m[1], b = m[1] === '' || m[2] === '' ? st.size - 1 : Math.min(+m[2], st.size - 1);
      if (a > b || a >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Content-Length': b - a + 1 });
      fs.createReadStream(file, { start: a, end: b }).pipe(res);
    });
  }
  // Static files are read once and kept in memory with an ETag (a phone that already has the file gets a tiny "304 not changed"
  // instead of downloading it again), text is sent brotli/gzip, and files asked for with ?v= never change, so phones keep them for a year.
  // (Before this every visit downloaded the whole game again, ~11 MB.)
  const send1 = f => {
    const ext = path.extname(file), versioned = /[?&]v=/.test(req.url || ''), h = { 'Content-Type': MIME[ext] || 'application/octet-stream', ETag: f.etag, Vary: 'Accept-Encoding', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control': versioned ? 'public, max-age=31536000, immutable' : 'no-cache' };
    if (req.headers['if-none-match'] === f.etag) { res.writeHead(304, h); return res.end(); }
    const { body, enc } = STA.pick(f, req.headers['accept-encoding']);
    res.writeHead(200, { ...h, ...(enc ? { 'Content-Encoding': enc } : {}), 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  const inv = url === '/' ? INVITE.kind(req.url) : '', key = file + (inv && '?' + inv), hit = STATIC.get(key); if (hit) return send1(hit);   // 🔗 a link of a friend has its own preview picture (invite.js)
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    buf = STA.parts(file, buf, n => fs.readFileSync(path.join(path.dirname(file), n), 'utf8'), BUILD);   // 🧩 parts of game.js and style.css put back in place (server/static.js)
    if (ADS_HEAD && !g3 && ADS_PAGES.test(path.basename(file))) buf = Buffer.from(buf.toString('utf8').replace('</head>', ADS_HEAD + '</head>'));   // AdSense code in the page head (site check)
    if (inv) buf = Buffer.from(INVITE.page(buf.toString('utf8'), inv));
    STA.entry(file, buf, f => { if (!STATIC.has(key) && STA.keep(buf, STATIC.bytes)) { STATIC.set(key, f); STATIC.bytes += buf.length + 2 * (f.gz?.length || 0); } send1(f); });   // gzip off the main thread; big files not kept in RAM (server/static.js)
  });
});
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 131072, verifyClient: ({ origin, req }) => origin ? okHost(origin) : /^(::ffff:)?(127\.0\.0\.1|::1)$/.test(req?.socket?.remoteAddress || '') });
const wsPerIp = new Map();
wss.on('connection', (ws, req) => {
  ws.ip = String(req.headers['fly-client-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const _cn = (wsPerIp.get(ws.ip) || 0) + 1;
  if (_cn > NET.MAX.conn && !NET.local(ws.ip)) { NET.turned(turned, dayKey(), 'conn'); gdirty(); try { ws.close(1008, 'too many connections'); } catch {} return; }   // (not for this machine itself: the load-test bots)
  wsPerIp.set(ws.ip, _cn);
  ws.on('close', () => { const n = (wsPerIp.get(ws.ip) || 1) - 1; if (n <= 0) wsPerIp.delete(ws.ip); else wsPerIp.set(ws.ip, n); });
  let count = 0, winStart = now();
  ws.on('message', raw => {
    const t = now();
    if (t - winStart > 1000) { winStart = t; count = 0; }
    if (++count > 60) { if (count === 61 && ws.acct) sus(ws.acct, 'flood'); return; }
    if (closing) return;   // shutting down for an update: a change made now would miss the last save (the item vanished after the restart)
    const str = raw.toString();
    if (str.length > 4096 && !str.startsWith('{"t":"pic"') && !str.startsWith('{"t":"spic"') && !str.startsWith('{"t":"idea","op":"post"') && !str.startsWith('{"t":"bug"')) return;   // only messages that carry a photo may be large (profile, LifeBook post, bug report)
    onMessage(ws, str);
  });
  ws.on('close', () => { if (ws.acct && ws.acct.ws === ws) detach(ws.acct); });
  ws.on('error', () => {});
  // a phone that was swiped away often never closes the socket: no answer to the last ping → drop it (the player leaves the map)
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  const ka = setInterval(() => { if (ws.readyState !== 1) return; if (!ws.alive) return (ws.terminate || ws.close).call(ws); ws.alive = false; ws.ping(); }, 20000);
  ws.on('close', () => clearInterval(ka));
});

const SELF_URL = process.env.KEEPALIVE_URL || process.env.RENDER_EXTERNAL_URL;
if (SELF_URL) {
  setInterval(() => { fetch(SELF_URL.replace(/\/$/, '') + '/healthz').catch(() => {}); }, 9 * 60 * 1000);
  console.log('keep-alive ping enabled for', SELF_URL);
}

let closing = false;
async function shutdown() {
  if (closing) return; closing = true;
  setTimeout(() => process.exit(0), 25000).unref();   // fly waits kill_timeout (30 s, fly.toml) before it kills us: the last save must finish (5 s cut it mid-write = items picked up just before an update were lost)
  try { broadcast({ t: 'restart' }); } catch { }   // 🔧 tell players it's an update, not a crash: the game reconnects by itself
  for (const a of accounts.values()) try { stallClose(a, true); shiftEnd(a); } catch (e) { logErr('closing · ' + (a.login || a.name), e); }   // (a shift cut short by an update is still paid)
  for (const a of accounts.values()) if (a.cook) try { const r = D.RECIPES.find(x => x.id === a.cook.rid); for (const [k, q] of Object.entries(ANYF.back(a.cook, r))) addItem(a, k, q); a.cook = null; a.sd = true; } catch (e) { logErr('closing · ' + (a.login || a.name), e); }   // save-ok: the ingredients go back into the bag first (as before)
  for (let i = 0; loaded && i < 8 && !await save(true); i++) await new Promise(r => setTimeout(r, 1500));   // the last save failed or another one was still running: try again, never leave with it undone
  await store.close(); process.exit(0);
}
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
// 🛟 anything else that throws: log it and keep the town running (Fly logs show the line to fix)
process.on('uncaughtException', e => console.error('[uncaught]', e));
process.on('unhandledRejection', e => console.error('[unhandled promise]', e));
// 🚨 errors that repeat → online admins (toast) + Discord (fly secrets set DISCORD_WEBHOOK=...) + God mode 🐞 tab
const GHOME = require('./godhome'), ALERT = require('./alert'), errGroups = ALERT.make(), DISCORD = process.env.DISCORD_WEBHOOK || '';
function alertNote(args) {
  try {
    const r = ALERT.note(errGroups, args, Date.now()); if (!r) return;
    for (const o of online.values()) if (isAdmin(o)) toast(o, ALERT.text(r).split('\n')[0].slice(0, 160), '🚨', false);
    if (DISCORD) fetch(DISCORD, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: ALERT.text(r).slice(0, 1900) }) }).catch(() => {});
  } catch { }
}
{ const ce = console.error; console.error = (...x) => { ce(...x); alertNote(x); }; }

// 🛖 the village on the water: its repair and the four who live there → server/town_sea.js
// 🐚 friends on the water, their things at home → server/town_seabond.js
// 🕯️ the house nobody speaks of → server/town_seacase.js
// ⛵ the hooded man's boat, the way there → server/town_boat.js
// 🗄️ daily backup, restoring one player → server/town_backup.js
let rsUndo = {};
async function main() {
  await store.init();
  await load(); seaLoad();
  // 🐕 watchdog: if the game loop freezes for 30 s (endless loop, deadlock) a side thread kills the process so fly restarts it
  if (process.env.WATCHDOG !== '0') { const { Worker } = require('worker_threads'), hb = new Int32Array(new SharedArrayBuffer(4));
    setInterval(() => Atomics.store(hb, 0, Math.floor(Date.now() / 1000) % 2e9), 1000).unref?.();
    Atomics.store(hb, 0, Math.floor(Date.now() / 1000) % 2e9);
    new Worker(`const { workerData: hb } = require('worker_threads'); setInterval(() => { if (Math.floor(Date.now() / 1000) % 2e9 - Atomics.load(hb, 0) > 30) { require('fs').writeSync(2, '[watchdog] game loop frozen 30s, restarting\\n'); process.kill(process.pid, 'SIGKILL'); } }, 5000);`, { eval: true, workerData: hb }).unref(); }
  setTimeout(() => dailyBackup(true), 30e3); setTimeout(() => pinUpgradeAll(), +process.env.PIN_UPGRADE_MS || 90e3);   // 🔒 after the first backup
  setInterval(() => dailyBackup(false), 15 * 60e3).unref?.();   // 🗄️ (stood behind the // above since 13 Dec: no copy on days without a restart)
  let slowLog = 0;   // ⏱️ lag hunting: say in the Fly logs when one tick takes too long (at most once a minute)
  setInterval(() => { const t0 = Date.now(); try { tick(); } catch (e) { logErr('tick', e); } const ms = Date.now() - t0; if (ms > 60 && t0 > slowLog) { slowLog = t0 + 60e3; console.warn(`slow tick ${ms}ms · online ${online.size}`); } }, TICK);
  setInterval(() => { const t = now(); part('save', () => { saveTick(t); saveSay(SW.beat(saveSt, dirty || saving, t)); }); }, 1000);
  diskCheck(); setInterval(diskCheck, 10 * 60e3).unref?.();
  server.listen(PORT, () => console.log(`Lifetown running on http://localhost:${PORT}`));
}
// 🚧 the player database refused us (quota used up, down): show a maintenance page instead of a blank screen, nothing is
// loaded or saved, and retry with a clean restart every 3 minutes (a crash loop made fly give up on the machine)
function maintenance(e, until = 0) {
  const msg = until ? `<h2>ปิดปรับปรุงถึง ${new Date(until + 7 * 3600e3).toISOString().slice(11, 16)} น.</h2><p>กำลังย้ายบ้านให้ข้อมูลผู้เล่น ข้อมูลทุกคนยังอยู่ครบ<br>เปิดแล้วเข้าเล่นต่อได้เลย 🙏</p>` : '<h2>ปิดปรับปรุงชั่วคราว</h2><p>ฐานข้อมูลผู้เล่นมีปัญหา ข้อมูลทุกคนยังอยู่ครบ<br>กำลังแก้ไข ลองเข้าใหม่อีกสักครู่นะ 🙏</p>';
  const html = '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Lifetown ชีวิตนี้ปั้นได้</title><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#1d2a5e;color:#fff;font:18px sans-serif;text-align:center;padding:20px"><div><div style="font-size:64px">🚧</div>' + msg + '</div><script>setTimeout(()=>location.reload(),60000)</script>';
  require('http').createServer((q, r) => { r.writeHead(q.url === '/healthz' ? 200 : 503, { 'Content-Type': 'text/html; charset=utf-8', 'Retry-After': '60' }); r.end(q.url === '/healthz' ? 'maintenance' : html); })
    .listen(PORT, () => console.error(`[maintenance] database unavailable (${e.code || ''} ${e.message}); maintenance page on :${PORT}, retrying in 3 min`));
  setTimeout(() => process.exit(1), until ? Math.max(1e3, until - Date.now()) : 180e3);   // exit = fly starts it again, this time for real
}
// 📨 what the commands of server/cmd_*.js and the buildings of server/act_*.js may use from this file; a value replaced here (let) goes in as get / set
const TOWN = {
  ADMINS, ADMIN_NAME, ADMIN_TITLE, BANGR, BUILD, NGIAP, EMOJIS, INF_MONEY, JOB_MAX, PET_LEASH, SAVE_KEYS, SPEED, ST, VERSION, accounts, accrue, addVirtue, areaId, bailCost, blocks,
  boost, broadcast, byPhone, chatLog, clamp, clean, cleanText, coachSpd, delUpload, detach, dist, docFlag, errGroups, ev, feed, foodSound, furnOf, godInf, godLock,
  godNoCd, godSpeed, godTop, grevView, hcSend, hhmm, hidden, hourNow, hydrate, impersonates, inJail, inOwnHome, isAdmin, isMod, isShut, jailRoom, jobPay, jobXp,
  logErr, lvXp, lvl, markMe, market, mayorMod, metaRec, money, moveCap, onMessage, muted, nameKey, now, online, payOn, payPv, people, petBondLv, petBuff, pick, possSt, recOf,
  recentChat, reqs, riding, rint, rkOk, rnd, save, saveGrevDisk, saveUpload, send, speedOf, stock, sysLog, tier, toast, turnOf, wantedOf, wellbeing, workRow, xpGain,
  zoneId,
  get announceText() { return announceText; }, set announceText(v) { announceText = v; }, get auc() { return auc; }, set auc(v) { auc = v; },
  get aucHall() { return aucHall; }, set aucHall(v) { aucHall = v; }, get barStage() { return barStage; }, set barStage(v) { barStage = v; },
  get brdFirst() { return brdFirst; }, get bugs() { return bugs; }, set bugs(v) { bugs = v; },
  get bugsDirty() { return bugsDirty; }, set bugsDirty(v) { bugsDirty = v; }, get coop() { return coop; }, set coop(v) { coop = v; },
  get dirty() { return dirty; }, set dirty(v) { dirty = v; }, get dst() { return dst; },
  get econLog() { return econLog; }, get eggCounts() { return eggCounts; }, get elect() { return elect; }, set elect(v) { elect = v; },
  get event() { return event; }, set event(v) { event = v; }, get fc() { return fc; }, set fc(v) { fc = v; },
  get fcDay() { return fcDay; }, set fcDay(v) { fcDay = v; }, get festForce() { return festForce; }, set festForce(v) { festForce = v; },
  get fishOrders() { return fishOrders; }, set fishOrders(v) { fishOrders = v; }, get fishRecs() { return fishRecs; },
  get gachaOn() { return gachaOn; }, set gachaOn(v) { gachaOn = v; }, get gameReviews() { return gameReviews; }, set gameReviews(v) { gameReviews = v; },
  get gangSeq() { return gangSeq; }, set gangSeq(v) { gangSeq = v; }, get gangsGone() { return gangsGone; }, set gangsGone(v) { gangsGone = v; },
  get ghosts() { return ghosts; }, set ghosts(v) { ghosts = v; }, get godGoals() { return godGoals; }, get hqMoved() { return hqMoved; },
  get ideaSeq() { return ideaSeq; }, set ideaSeq(v) { ideaSeq = v; }, get ideas() { return ideas; }, set ideas(v) { ideas = v; }, get lotto() { return lotto; },
  get mailSeq() { return mailSeq; }, set mailSeq(v) { mailSeq = v; }, get mayor() { return mayor; }, set mayor(v) { mayor = v; }, get mods() { return mods; },
  get nbArrivals() { return nbArrivals; }, set nbArrivals(v) { nbArrivals = v; }, get nextEventAt() { return nextEventAt; }, set nextEventAt(v) { nextEventAt = v; },
  get nextId() { return nextId; }, set nextId(v) { nextId = v; }, get nextListing() { return nextListing; }, set nextListing(v) { nextListing = v; },
  get nm() { return nm; }, set nm(v) { nm = v; }, get week() { return week; }, set week(v) { week = v; }, get neigh() { return neigh; }, set neigh(v) { neigh = v; }, get sea() { return sea; }, set sea(v) { sea = v; }, get npcRosterDirty() { return npcRosterDirty; }, set npcRosterDirty(v) { npcRosterDirty = v; },
  get onLog() { return onLog; }, get lagLog() { return lagLog; }, get paidSlips() { return paidSlips; }, set paidSlips(v) { paidSlips = v; }, get paperAds() { return paperAds; },
  get paperLogs() { return paperLogs; }, get paperWho() { return paperWho; }, get payOrders() { return payOrders; },
  get plazaStatues() { return plazaStatues; }, set plazaStatues(v) { plazaStatues = v; }, get possBook() { return possBook; }, get proj() { return proj; },
  get reviews() { return reviews; }, set reviews(v) { reviews = v; }, get richWk() { return richWk; }, set richWk(v) { richWk = v; },
  get rsUndo() { return rsUndo; }, get saveAt() { return saveAt; }, set saveAt(v) { saveAt = v; }, get sealN() { return sealN; }, set sealN(v) { sealN = v; },
  get spon() { return spon; }, get stockI() { return stockI; }, set stockI(v) { stockI = v; }, get tomeAnn() { return tomeAnn; }, set tomeAnn(v) { tomeAnn = v; },
  get tomeFirst() { return tomeFirst; }, get useLog() { return useLog; }, get turned() { return turned; }, get noteAt() { return noteAt; }, set noteAt(v) { noteAt = v; }, get wdAt() { return wdAt; }, set wdAt(v) { wdAt = v; },
  get mates() { return mates; }, get wed() { return wed; }, set wed(v) { wed = v; },
  get xmasPush() { return xmasPush; },
};
// 🧱 the parts of the town, in this order: each takes what it needs from TOWN and adds what it gives. index.js itself uses the names on the left.
const { join } = require('./cmd');
const {
  daySold, stallClose,
} = join(TOWN, require('./town_stalls'));
const {
  admCol, stat,
} = join(TOWN, require('./town_titles'));
const {
  DZ, cure, dzProd, infect, knockOut, revive, sleepWell,
} = join(TOWN, require('./town_health'));
const {
  beds, buildingOpen, eCap, gymDecay, hCap, inPoolWater, nearPool, nightPass, place, poolDeep, rideOff, shopOf, standUp, teleport, ySprinkle,
} = join(TOWN, require('./town_rooms'));
const {
  LED_T, fixMoney, fuel, ledAdd, ledLabel, ledSweep,
} = join(TOWN, require('./town_money'));
const {
  distName, gangs, gdirty, ghqFit, hqRefit, hqSlot, hqTiles, lk,
} = join(TOWN, require('./town_gangs'));
const {
  santaGift, sysMail,
} = join(TOWN, require('./town_mail'));
join(TOWN, require('./town_gacha'));
const {
  nxEv, obEv, tgRun,
} = join(TOWN, require('./town_guide'));
const {
  mtVisit,
} = join(TOWN, require('./town_mentor'));
join(TOWN, require('./town_market'));
const {
  USE_SKIP, adminStats, useMark,
} = join(TOWN, require('./town_stats'));
const {
  projPlace,
} = join(TOWN, require('./town_square'));
join(TOWN, require('./town_lag'));
join(TOWN, require('./town_events'));
join(TOWN, require('./town_weekly'));
join(TOWN, require('./town_toxic'));
const {
  HGC, hgAct, hgFrozen, hgLobbyAct, hgOp, hgPartyLeave,
} = join(TOWN, require('./town_haunt'));
join(TOWN, require('./town_ideas'));
const {
  isMayor,
} = join(TOWN, require('./town_mayor'));
const {
  comfort, condoAct, faceOf, houses, plotTick, starterYard, syncBed, tenants,
} = join(TOWN, require('./town_home'));
join(TOWN, require('./town_breed'));
const {
  botBeat, sus, susSum,
} = join(TOWN, require('./town_guard'));
const {
  LICENSE_YEAR, addItem, cd, enLog, hasUmb, worth,
} = join(TOWN, require('./town_levels'));
const {
  mkt, stockTick,
} = join(TOWN, require('./town_bank'));
const {
  cancelOrder, custNpcDel, finishOrder, orders, ordersChanged, ridersOnline, spawnNpcOrder,
} = join(TOWN, require('./town_delivery'));
const {
  officeTick, studyTick,
} = join(TOWN, require('./town_office'));
const {
  apply,
} = join(TOWN, require('./town_jobs'));
join(TOWN, require('./town_fishing'));
const {
  dayKey, funEgg,
} = join(TOWN, require('./town_eggs'));
const {
  czAct,
} = join(TOWN, require('./town_casino'));
const {
  waterSpot,
} = join(TOWN, require('./town_arcade'));
join(TOWN, require('./town_folk'));
const {
  sealTown,
} = join(TOWN, require('./town_story'));
const {
  barAct,
} = join(TOWN, require('./town_bar'));
const {
  ghostTick, jailFree, jailTick,
} = join(TOWN, require('./town_crime'));
const {
  callBill, endCall, tradeClose,
} = join(TOWN, require('./town_people'));
const {
  passTick,
} = join(TOWN, require('./town_ride'));
const {
  shiftEnd,
} = join(TOWN, require('./town_shift'));
const {
  WORK, depressed, moodTick,
} = join(TOWN, require('./town_mood'));
const {
  aucTick,
} = join(TOWN, require('./town_auction'));
const {
  cookTick,
} = join(TOWN, require('./town_kitchen'));
const {   // before town_login: it needs wakeOut
  hoursTick,
} = join(TOWN, require('./town_hours'));
const {
  dogTick, misTick, posSt,
} = join(TOWN, require('./town_missions'));
const {
  DET, bigTick,
} = join(TOWN, require('./town_detective'));
const {
  botTick, standNear,
} = join(TOWN, require('./town_npcs'));
const {
  castPub, meSend, npcTick, presenceChanged, sendRoster, wdDelta,
} = join(TOWN, require('./town_view'));
const {
  ADS_CLIENT, ADS_HEAD, ADS_PAGES, GOOGLE_ID, googleLink, guestLogin, login, pinUpgradeAll, quickPin,
} = join(TOWN, require('./town_login'));
join(TOWN, require('./town_lk'));
const {
  bugFixed,
} = join(TOWN, require('./town_reports'));
const {
  godAct, possSend, resetChar,
} = join(TOWN, require('./town_god'));
const {
  fbTick,
} = join(TOWN, require('./town_football'));
join(TOWN, require('./town_pass'));
const {
  cardVerify, payOp,
} = join(TOWN, require('./town_pay'));
const {
  dailyBackup,
} = join(TOWN, require('./town_backup'));
join(TOWN, require('./town_week'));
join(TOWN, require('./town_cab'));
join(TOWN, require('./town_capsule'));
join(TOWN, require('./town_guests'));
const { henTick } = join(TOWN, require('./town_hens'));
const { pickTick } = join(TOWN, require('./town_picker'));
const { diaryTick } = join(TOWN, require('./town_diary'));
join(TOWN, require('./town_ranks'));
join(TOWN, require('./town_neigh'));
const { invPeek } = join(TOWN, require('./town_card'));
join(TOWN, require('./town_nyphoto'));
const { seaLoad } = join(TOWN, require('./town_sea'));
join(TOWN, require('./town_seabond'));
join(TOWN, require('./town_seacase'));
join(TOWN, require('./town_boat'));
join(TOWN, require('./town_drop'));
join(TOWN, require('./town_meet'));
join(TOWN, require('./town_plot'));
join(TOWN, require('./town_lifework'));
const { mateTick } = join(TOWN, require('./town_mates'));
const CMDS = require('./cmd')(TOWN), ACTS = require('./act')(TOWN);
const MAINT_UNTIL = Date.parse('2026-11-29T18:00:00+07:00');   // 🚧 planned: closed while the players move onto the volume
if (require.main === module && Date.now() < MAINT_UNTIL) maintenance({ message: 'planned maintenance' }, MAINT_UNTIL);
else if (require.main === module) main().catch(e => { console.error('fatal:', e); if (!accounts.size && (e.code || /ECONN|timeout|quota|terminated|no players|JSON/i.test(e.message))) maintenance(e); else process.exit(1); });
module.exports = { server };
