'use strict';
// Authoritative multiplayer server: HTTP (static client) + WebSocket (game).
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { WebSocketServer } = require('ws');
const D = require('./data');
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
const BOTS = require('./bots');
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
// 🏮 Player square stalls (live player-to-player stalls at town square, 3% fee; returned safely on disconnect/shutdown)
const STL = require('./stalls');   // looks, fee, what others see, the check before a sale
const stalls = new Map();
// Stall objects also go into public listings. Keep the seller's receipts separate.
const stallBooks = new WeakMap();
function recordStallSale(st, item, qty, gross, net) {
  let book = stallBooks.get(st);
  if (!book) {
    book = { units: 0, gross: 0, net: 0, recent: [] };
    stallBooks.set(st, book);
  }
  book.units += qty;
  book.gross += gross;
  book.net += net;
  book.recent.unshift({ item, qty, gross, net });
  if (book.recent.length > 5) book.recent.pop();
}
let stallSeq = 1;
function stallClose(a, silent) {
  const l = lk(a), st = stalls.get(l); if (!st) return;
  stalls.delete(l);
  for (const x of st.items) addItem(a, x.item, x.qty);
  a.sd = true;
  if (!silent && a.ws) { markMe(a); toast(a, '🏮 ปิดแผงลอยและคืนของที่เหลือเข้ากระเป๋าแล้ว', '🏮'); }
}
const AURA = require('./aura'), { AURAS, AURA_FX } = AURA;
const PLIKE = require('./plike');   // ❤️ profile hearts
const SHOW = require('./show');   // 🌅 the show scene on the player page
const SHABU = require('./shabu'), shabuPots = new Map();   // 🍲 shabu pot at home (house idx -> pot; not saved: 10 minutes)   // ✨ walking auras: list + rules in server/aura.js
const daySold = { d: '', m: {} };
function trackSale(id, q) {
  if (!id || !(q > 0) || !D.ITEMS[id]) return;
  const d = dayKey(); if (daySold.d !== d) { daySold.d = d; daySold.m = {}; }
  daySold.m[id] = (daySold.m[id] || 0) + q;
}
function hotItems() {
  const d = dayKey(); if (daySold.d !== d) return [];
  return Object.entries(daySold.m).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, q]) => ({ id, q }));
}
function friendAct(o) {
  if (o.cast) return '🎣 กำลังตกปลา';
  if (stalls.has(lk(o))) return '🏮 เปิดแผงลอย';
  if (o.dg) return '⚔️ ลุยดันเจี้ยน';
  if (o.hgI != null) return '👻 บ้านผีสิง';
  return D.areaAt(o.x, o.y)?.name || D.areaAt(o.x, o.y)?.label || '';
}
function stallView(a) {
  const mine = stalls.get(lk(a)) || null, list = [...stalls.values()].filter(s => s.items.length > 0 || s === mine).map(s => { const o = accounts.get(s.l); return STL.pub(s, o && faceOf(o)); });
  return { t: 'stalls', list, mine: mine && STL.pub(mine), sales: stallBooks.get(mine) || null, atSq: areaId(a) === 'town' && !!ST.square && dist(a, ST.square) <= STL.NEAR ? 1 : 0 };
}
function stallOp(a, m) {
  const l = lk(a);
  if (m.op === 'list') return send(a, stallView(a));
  if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะใช้งานแผงลอยได้นะ', '🏮', false);
  if (m.op === 'open') {
    if (areaId(a) !== 'town' || !ST.square || dist(a, ST.square) > STL.NEAR) return toast(a, 'ต้องยืนแถวลานน้ำพุ/จัตุรัสกลางเมืองถึงจะตั้งแผงลอยได้', '🏮', false);
    const sign = cleanText(m.sign, 24) || `แผงของ ${a.name}`;
    if (SF.badName(sign)) return toast(a, 'ชื่อป้ายแผงมีคำไม่สุภาพ', '🏮', false);
    const cur = stalls.get(l);
    if (cur) { cur.sign = sign; cur.x = a.x; cur.y = a.y; cur.theme = a.stallTheme || 'classic'; }
    else stalls.set(l, { l, id: a.id, name: a.name, sign, theme: a.stallTheme || 'classic', x: a.x, y: a.y, items: [] });
    toast(a, `🏮 ตั้งแผงลอย "${sign}" แล้ว! เพิ่มของวางขายได้สูงสุด 3 รายการ (ค่าธรรมเนียมแค่ 3%)`, '🏮');
    return send(a, stallView(a));
  }
  if (m.op === 'close') { stallClose(a); return send(a, stallView(a)); }
  if (m.op === 'add') {
    if (!cd(a, 'stalla', 400, true)) return;
    const st = stalls.get(l); if (!st) return toast(a, 'กดเปิดแผงลอยก่อนนะ', '🏮', false);
    if (st.items.length >= STL.MAX) return toast(a, 'วางขายบนแผงลอยได้พร้อมกันสูงสุด 3 รายการ', '🏮', false);
    const id = String(m.item || ''), it = D.ITEMS[id];
    const qty = Number.isFinite(+m.qty) ? Math.floor(+m.qty) : 0, price = Number.isFinite(+m.price) ? Math.floor(+m.price) : 0;
    if (!it || it.egg || it.nosell || !(qty > 0) || !(price > 0)) return toast(a, 'เลือกของ ใส่จำนวน และราคาให้ถูกต้อง', '⚠️', false);
    if ((a.inv[id] || 0) < qty) return toast(a, 'มีของไม่พอในกระเป๋า', '⚠️', false);
    if (price > it.base * 5) return toast(a, `ตั้งราคาได้ไม่เกิน ${money(it.base * 5)}/ชิ้น`, '⚠️', false);
    addItem(a, id, -qty); st.items.push({ id: stallSeq++, item: id, qty, price }); a.sd = true; markMe(a);
    toast(a, `🏮 วางขาย ${it.icon}${it.name} x${qty} ชิ้นละ ${money(price)} บนแผงแล้ว`, '🏮');
    return send(a, stallView(a));
  }
  if (m.op === 'rem') {
    const st = stalls.get(l); if (!st) return;
    const x = st.items.find(q => q.id === +m.id); if (!x) return;
    st.items = st.items.filter(q => q !== x); addItem(a, x.item, x.qty); a.sd = true; markMe(a);
    toast(a, `เก็บ ${D.ITEMS[x.item]?.name || ''} คืนกระเป๋าแล้ว`, '📦');
    return send(a, stallView(a));
  }
  if (m.op === 'buy') {
    if (!cd(a, 'stallb', 400, true)) return;
    const st = STL.find(stalls, m.owner), x = STL.pick(st, l, m), q = m.qty;
    if (!x) {
      toast(a, 'รายการหรือจำนวนไม่ตรง กรุณาเลือกใหม่', '🏮', false);
      return send(a, stallView(a));
    }
    const cost = q * x.price; if (!pay(a, cost)) return;
    x.qty -= q; if (x.qty <= 0) st.items = st.items.filter(k => k !== x);
    addItem(a, x.item, q); trackSale(x.item, q); a.sd = true; markMe(a);
    const o = accounts.get(st.l);
    if (o) {
      const net = STL.net(cost);
      credit(o, net, a);
      recordStallSale(st, x.item, q, cost, net);
      stat(o, 'psold', q);
      if (o.ws) { markMe(o); toast(o, `🏮 ${a.name} ซื้อ ${D.ITEMS[x.item]?.icon || ''}${D.ITEMS[x.item]?.name || ''} x${q} จากแผงของคุณ ได้ ${money(net)}!`, '💰'); send(o, stallView(o)); }
    }
    toast(a, `🛍️ ซื้อ ${D.ITEMS[x.item]?.icon || ''}${D.ITEMS[x.item]?.name || ''} x${q} จากแผง "${st.sign}" แล้ว (${money(cost)})`, '🏮');
    return send(a, stallView(a));
  }
}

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

// ------------------------------------------------------------------ achievements
function stat(a, key, n = 1, absolute = false, catchInfo = null) {
  if (!absolute && n > 0) { Passport.record(a, key, now(), online, areaId, markMe, toast); tourHint(a, key); }
  a.stats = a.stats || {};
  const _msSt = a.ms && !a.ms.end ? MS.CH[a.ms.ch]?.steps?.[a.ms.st] : null;
  if (_msSt?.k === 'do' && _msSt.stat === key) msProg(a, a.ms, _msSt);
  a.stats[key] = absolute ? Math.max(a.stats[key] || 0, n) : (a.stats[key] || 0) + n;
  if (a.ws && _msSt?.k === 'do' && _msSt.stat === key) send(a, msView(a));
  if (!absolute) try { repFrom(a, key, n); } catch {}
  if (!absolute && D.MAT_DROPS[key] && a.inv) { const got = CR.drop(a, key, D); if (petBuff(a).drop > 0 && Math.random() < petBuff(a).drop) { const b = CR.drop(a, key, D); if (b.length) { got.push(...b); toast(a, '🐾 สัตว์เลี้ยงช่วยหาวัตถุดิบเพิ่ม!', '🐾'); } } if (got.length) toast(a, 'ได้วัตถุดิบคราฟ ' + got.map(k => D.ITEMS[k].icon + D.ITEMS[k].name).join(' ') + ' · ไปคราฟที่โรงช่าง 🔨', '🧰'); }
  for (const ac of D.ACHIEVEMENTS) {
    if (ac.stat !== key || (a.ach || []).includes(ac.id) || a.stats[key] < ac.n) continue;
    a.ach = [...(a.ach || []), ac.id];
    if (catchInfo) catchInfo.achievements.push(ac.id);
    else {
      const hint = ac.nt ? `รับ 💎${ac.g} ได้ที่หน้าความสำเร็จ` : 'ตั้งเป็นฉายาบนหัวได้ที่เมนู 🏅';
      toast(a, `ปลดล็อกความสำเร็จ "${ac.title}" — ${ac.desc} (${hint})`, '🏅');
      send(a, { t: 'ach', id: ac.id });
    }
    if (ac.nt) { joy(a, 5); continue; }
    if (!a.title) a.title = ac.id;
    joy(a, 10);
    feed(`🏅 ${a.name} ได้รับฉายา "${ac.title}"`);
    sendRoster();
  }
  if (!absolute && STORY_STATS.has(key) && a.folk && cd(a, 'stp', 2500, true)) send(a, folksView(a));   // 📖 a story step counting this (fish, prayers...) shows its new count
  markMe(a);
}
const STORY_STATS = new Set(['fish', 'rides', 'pray', 'harvest', 'calls', 'mails', 'trades', 'cravings', 'drinks', 'merit', 'arcade']);
// catch up achievements whose stat was already past the goal (added later, or a goal lowered): stat() only checks when the number goes up
// equipment counts (absolute): job-tool upgrade levels, maxed tools, vehicles, rods
function eqSweep(a) {
  const tl = Object.keys(GR.TYPES).filter(t => GR.TYPES[t].career).map(t => GR.best(a, t));   // 🛠️ career tools are bag items now
  for (const [k, v] of [['toolup', tl.reduce((s, x) => s + (+x || 0), 0)], ['tooltop', tl.filter(x => x >= 3).length], ['garage', (a.vehicles || []).length], ['rods', (a.rods || []).length]])
    if (v > (a.stats?.[k] || 0)) stat(a, k, v, true);
}
function achSweep(a) {
  try { eqSweep(a); for (const c of Object.keys(a.xp || {})) if (D.CAREERS[c] && c !== 'office' && lvl(a, c) > (a.stats?.['lv_' + c] || 0)) stat(a, 'lv_' + c, lvl(a, c), true); } catch {}
  if (!a.stats) return;
  const st = a.stats, ks = new Set(D.ACHIEVEMENTS.filter(ac => !(a.ach || []).includes(ac.id) && (st[ac.stat] || 0) >= ac.n).map(ac => ac.stat));
  for (const k of ks) stat(a, k, st[k], true);
}
// admins: every job unlocked unless they switch it off; the mayor title can be switched off too (then their own title shows)
const allJobs = a => isAdmin(a) && a.god?.alljobs !== false;
const ADM_CHAT = ['rain', 'gold', 'fire', 'ice', 'pink', 'jade'], admCol = a => ADM_CHAT.includes(a?.god?.cc) ? a.god.cc : 'rain';   // 🌐 the colour of an admin's name in the world chat (God → หน้าตา)
const adminTitle = a => isAdmin(a) && !a.god?.notitle;
const vipOn = a => (a.vipT || 0) > now();
// 💳 monthly card: 💎100 when bought, then 💎20 for each day it is claimed (days not claimed are lost); buying again adds 30 days
const MCARD = () => PAY.PACKS.find(p => p.kind === 'card');
const cardOn = a => (a.card?.until || 0) > now();
function cardClaim(a) {
  const C = MCARD(); if (!C || !cardOn(a)) return toast(a, 'ยังไม่มีบัตรรายเดือน (ซื้อได้ที่ 💎 เติมเงิน)', '💳', false);
  const d = dayKey(); if (a.card.last === d) return toast(a, 'วันนี้รับเพชรบัตรรายเดือนแล้ว พรุ่งนี้มาใหม่นะ', '💳', false);
  a.card.last = d; a.gems = (a.gems || 0) + C.daily; a.sd = true; markMe(a);
  return toast(a, `💳 รับเพชรบัตรรายเดือนวันนี้ +💎${C.daily} · เหลืออีก ${Math.ceil((a.card.until - now()) / 864e5)} วัน`, '💎');
}
const MOD_TITLE = { id: 'mod', title: '🛡️ ผู้ดูแลหมู่บ้าน', r: 6 };   // only while the player is a helper
const titleDef = id => D.ACHIEVEMENTS.find(x => x.id === id) || D.LUX_TITLES.find(x => x.id === id) || (id === 'vip' ? D.PAY_TITLE : id === 'mod' ? MOD_TITLE : id === 'tid' ? MONK.TID : null);
const myTitle = a => a.title === 'vip' && !vipOn(a) || a.title === 'mod' && !SF.isMod(a, mods) ? null : titleDef(a.title);   // the supporter title disappears when it runs out
const fcKing = a => (a.fcKing || 0) > now();
const cpKing = a => (a.cpKing || 0) > now();
const dgKing = a => (a.dgKing || 0) > now();
const richKing = a => (a.richKing || 0) > now();   // 💰 last week's #1 on the rich list   // 🗝️ last week's deepest cave diver   // 👑 last week's top couple
const homeKing = a => (a.homeKing || 0) > now();
const cfKing = a => (a.cfKing || 0) > now();
const phKing = a => (a.phKing || 0) > now();   // 📸 last week's most photo stars   // 👨‍🍳 last week's most stars in the kitchen   // 🏡 last week's most-liked home wears the title for 7 days   // 🎣 yesterday's fishing contest winner wears the title for a day
// 🏆 contest titles (weekly / daily winners): the player picks which one shows (a.kpick), 'none' = their own title instead
const KINGS = [['fc', fcKing, '🎣 ราชาตกปลา'], ['home', homeKing, '🏡 บ้านสวยที่สุดในเมือง'], ['cp', cpKing, '👑 คู่รักแห่งเมือง'], ['dg', dgKing, '🗝️ นักล่าสมบัติ'], ['rich', richKing, '💰 เศรษฐีอันดับ 1 ของเมือง'], ['cf', cfKing, '👨‍🍳 เชฟประจำสัปดาห์'], ['ph', phKing, '📸 ช่างภาพประจำสัปดาห์']];
const kingsOf = a => KINGS.filter(([, on]) => on(a)).map(([k, , t]) => [k, t]);
const kingTitle = a => { const ks = kingsOf(a); if (!ks.length || a.kpick === 'none') return ''; return (ks.find(([k]) => k === a.kpick) || ks[0])[1]; };
const titleBase = a => adminTitle(a) ? ADMIN_TITLE : isMayor(a) ? '🏛️ นายกเมือง' : kingTitle(a) || myTitle(a)?.title || '';
const titleOf = a => { const t = titleBase(a), s = !a.hideSp && a.spouse; return s ? (t ? t + '\n' : '') + `${D.RINGS[s.ring]?.icon || '💞'} ${MR.tier(s.lp || 0).name}ของ ${s.name}` : t; }   // 💞 married: the ring and the partner's name on a line of their own (\n: the page draws two short lines, not one long one)
const titleRar = a => adminTitle(a) ? 6 : isMayor(a) ? 5 : kingTitle(a) ? 5 : Math.max(myTitle(a)?.r || 0, a.spouse && !a.hideSp ? Math.max(a.spouse.ring === 'diamond' ? 5 : a.spouse.ring === 'gold' ? 4 : 3, [0, 4, 5][MR.tier(a.spouse.lp || 0).i]) : 0);

// ------------------------------------------------------------------ diseases
const DZ = D.DISEASES;
// 🩺 doctors: an exam (EXAM_MS) before choosing a treatment; symptoms are shown shuffled with one unrelated symptom mixed in,
// so a diagnosis is read, not recognised; every answer's reaction time is logged for the admins (docFlag)
const EXAM_MS = 2500;
const VITALS = require('./vitals');   // 🍗😊 hunger + happiness off (server/vitals.js)
const DZR = require('./disease'), ALL_SYM = DZR.allSym(DZ);   // 🤒 rules in server/disease.js
function bedSym(p) { p.symV = DZR.bedSym(p.symV, p.dz[0], DZ, ALL_SYM); return p.symV.s; }
function docLog(a, ms, ok) {   // keep the last 40 answers: [ms after the exam finished, right?]
  a.docLog = DZR.logAdd(a.docLog, ms, ok); a.sd = true;
  if (docFlag(a)?.bot && now() - (a.hcOk || 0) > 3600e3) hcSend(a, 'doc');
}
const dzProd = (a, key) => DZR.prod(a.dz, DZ, key);
const newbie = a => DZR.newbie(a, now());
function infect(a, id, chance = 1, sym = '') {
  if (godLock(a)) return false;
  if (Math.random() > chance || !DZR.canCatch(a, id, DZ, now()) || BF.blocks(a, id, now())) return false;   // (new players, immunity, 3 at most: disease.js) 🧣 a warm chef dish keeps colds away
  a.dz = [...(a.dz || []), id];
  const d = DZ[id];
  toast(a, `คุณป่วยเป็น${d.name}! อาการ: ${sym || d.sym.slice(0, 2).join(', ')} · ${d.self}`, d.icon, false);
  markMe(a); sendRoster(); return true;
}
function cure(a, id) {
  const c = DZR.cured(a, id, now()); if (!c) return false;
  a.dz = c.dz; a.immune = c.immune;   // 20 minutes of immunity after recovering
  markMe(a); sendRoster(); return true;
}
function sleepWell(a) { a.awake = 0; cure(a, 'insomnia'); cure(a, 'exhaust'); send(a, { t: 'sleepfx' }); }   // 🌙 the screen goes dark like real sleep // save-ok (awake=0 was already here)

// ------------------------------------------------------------------ positions, rooms, seats
const ROOM = Object.fromEntries(D.ROOMS.map(r => [r.id, r]));
const chairs = new Array(8).fill(null);        // office chairs -> account
const desks = new Array(8).fill(null);         // university desks -> account
const beds = new Array(6).fill(null);          // hospital beds -> account | npc patient
// 🏋️ gym: a.eB = extra energy ceiling (0..60) from the treadmill / bike; it fades back to 100 after GYM_GRACE without a workout
const gLv = a => (a.gang && gangs.get(a.gang)?.lvl) || 0;   // 🏠 gang house level → bigger bars (gdecor.js capUp)
const eCap = a => 100 + (a.eB || 0) + SHABU.capOf(a, Date.now()) + GDC.capUp(gLv(a)).e, hCap = a => 100 + GDC.capUp(gLv(a)).h;
const gymUsers = {};   // gym station idx -> account working out on it
function gymDecay(a, t) {
  if (!(a.eB > 0) || t - (a.gymT || 0) < D.GYM_GRACE) return;
  const from = Math.max((a.gymT || 0) + D.GYM_GRACE, a.eBd || 0), n = Math.floor((t - from) / D.GYM_FADE); if (n <= 0) return;
  a.eB = Math.max(0, a.eB - n); a.eBd = from + n * D.GYM_FADE; a.energy = Math.min(a.energy, eCap(a)); markMe(a);
  if (a.ws) toast(a, a.eB ? `ไม่ได้ออกกำลังนาน เพดานพลังงานลดเหลือ ${eCap(a)} (ไปฟิตเนสเพื่อรักษาไว้)` : 'เพดานพลังงานกลับเป็น 100 แล้ว ไปฟิตเนสเพื่อเพิ่มใหม่ได้', '📉');
}
function standUp(a) {
  if (a.chair >= 0) { if (chairs[a.chair] === a) chairs[a.chair] = null; a.chair = -1; }
  if (a.desk >= 0) { if (desks[a.desk] === a) desks[a.desk] = null; a.desk = -1; }
  if (a.gym) { if (gymUsers[a.gym.idx] === a) delete gymUsers[a.gym.idx]; a.gym = null; }
  if (a.bed >= 0) { if (beds[a.bed] === a) beds[a.bed] = null; a.bed = -1; a.docFee = null; wdAt = 0; }
  if (a.pose) { a.pose = null; a.seat = null; }
  const wasSwim = a.fun?.k === 'pool'; a.fun = null;
  if (wasSwim && D.POOL.x0 && nearPool(a.x, a.y)) { const s = D.STATIONS.find(x => x.id === 'ride_pool'); if (s) place(a, s.x, s.y, true); }   // out of the water onto the deck
  sendRoster();
}
function place(a, x, y, tp) {
  a.x = x; a.y = y; a.mvb = moveCap(a); a.moved = true; a.lastPosT = now();
  a.fixId = (a.fixId || 0) + 1;
  send(a, { t: 'fix', x, y, tp: tp ? 1 : 0, fx: a.fixId });
}
// off a park ride; out of the bumper car arena too (its wall is closed)
function rideOff(a) { const k = a.fun?.k; standUp(a); if (k === 'bumper' || k === 'pool') { const s = D.STATIONS.find(x => x.id === 'ride_' + k); if (s) place(a, s.x, s.y, true); } }
// the pool: swimmers stay inside the water; everyone else (on foot or in a vehicle) stays out of it
const inPoolWater = (x, y) => POOL.inWater(D.POOL, x, y), nearPool = (x, y) => POOL.near(D.POOL, x, y), poolDeep = (x, y) => POOL.deep(D.POOL, x, y);
function teleport(a, x, y) { a.cast = null; standUp(a); place(a, x, y, true); markMe(a); }
function buildingOpen(bid, h = hourNow()) { return D.isOpen(bid, h); }
// 🕐 after closing only newcomers (first day) still get in; everybody can always get out. Mission steps are done in front of the doors, so a mission never needs a shop at night
const deskShut = (a, car) => !D.isOpen(D.DESK_OF[car], hourNow()) && !nightPass(a) && !(isAdmin(a) && a.god?.doors) && !toast(a, `${D.CAREERS[car].name}เข้านอนแล้ว รับงานได้อีกที ${hhmm(D.HOURS[D.DESK_OF[car]][0])} น.`, '🌙', false);   // 💤 job givers sleep: no new mission, no new shift
const nightPass = a => now() - (a.created || 0) < 864e5, shopOf = s => s.type === 'staff' ? D.DESK_OF[s.career] : s.type;
function enterRoom(a, m) {
  if (a.down) return;
  const s = ST[m.st]; if (!s || s.type !== 'door') return;
  const room = ROOM[s.to]; if (!room) return;
  if (areaId(a) !== s.area || Math.hypot(a.x - s.x, a.y - s.y) > s.r + 1.2) return toast(a, 'เดินไปที่ประตูก่อน', '🚪', false);
  const master = isAdmin(a) && a.god?.doors;              // god mode: every door opens
  if (s.renov && !master) return toast(a, `${s.label} ปิดปรับปรุงชั่วคราว 🚧`, '🚧', false);
  if (wwIn(a)) return toast(a, '🌕 คืนหมาป่า: ประตูทุกบานปิดตายสำหรับผู้เข้าร่วม! อยู่ข้างนอกแล้ววิ่งหนีให้รอด', '🐺', false);
  if (znIn(a)) return toast(a, '🧟 คืนปล่อยผี: ประตูทุกบานปิดตายสำหรับผู้เข้าร่วม! อยู่นอกอาคารแล้วหนีให้รอด', '🧟', false);
  const riderIn = s.bld === 'restaurant' && [...orders.values()].some(o => o.rider === a && o.state === 'taken');   // a rider with food to collect may slip in the back door
  if (s.house === undefined && !buildingOpen(s.bld) && !master && !riderIn && !nightPass(a)) {
    const o = D.HOURS[s.bld];
    return toast(a, `${s.label} ปิดแล้ว (เปิด ${hhmm(o[0])}–${hhmm(o[1])})`, '🔒', false);
  }
  if (s.house !== undefined) {
    const i = s.house, o = houses[i], tn = null;
    if (!o && !master) return toast(a, 'ที่ดินแปลงนี้ว่างอยู่ · อยากมีบ้าน ซื้อได้ที่คุณจิ๋ม สำนักงานอสังหาฯ 🏡', '🌱', false);
    if (o && o !== a && !master) { if (blocks(o, a)) return toast(a, 'เข้าบ้านนี้ไม่ได้', '🚫', false); if (!cd(a, 'door', 1200, true)) return; if (s.yspawn) return teleport(a, s.yspawn.x, s.yspawn.y); return teleport(a, room.spawn.x, room.spawn.y); }   // friends may come in
    if (o === a && tn && tn !== a && !master) return toast(a, `บ้านของคุณปล่อยให้ ${tn.name} เช่าอยู่ เข้าได้อีกครั้งเมื่อหมดสัญญาเช่า`, '🔑', false);
    if (o !== a && tn !== a && !master) return toast(a, o || tn ? `บ้านหลังนี้เป็นของ${tn ? 'ผู้เช่า' : ''} ${(tn || o).name} เข้าได้เฉพาะเจ้าของบ้านและผู้เช่า` : 'บ้านว่าง ห้ามเข้า — ซื้อหรือเช่าก่อนถึงจะเข้าได้', '🔒', false);
  }
  if (!cd(a, 'door', 1200, true)) return;
  if (s.yspawn) return teleport(a, s.yspawn.x, s.yspawn.y);   // the estate-street door opens onto the house's own yard
  teleport(a, room.spawn.x, room.spawn.y);
  if (room.bld === 'toolshop') nbEv(a, 'tool');   // 🌱 newbie step: everyone already has a starter tool of every career, so the step is 'come and see'
}
// vegetable fields in your own yard: anyone with a house can farm here
// soil crops need water: a dry crop grows at half speed until it is watered (watering can, a sprinkler in range, or rain)
const DRY = 2;
const WATER_VISITS = 10;
const waterLeft = (a, day) => Math.max(0, WATER_VISITS - (a.hwD === day ? a.hwN || 0 : 0));
const soilCell = (a, o) => { const p = a.fpos?.[o]; return p && p[0] === YARD_FL && D.FURNITURE[fbase(o)]?.tile ? `${Math.floor(p[1])},${Math.round(p[2]) - 1}` : null; };
function wetCells(a) {                     // every soil cell a placed sprinkler reaches
  const out = new Set();
  for (const o of furnOf(a)) {
    const r = D.FURNITURE[fbase(o)]?.sprk, p = a.fpos?.[o]; if (!r || !p || p[0] !== YARD_FL) continue;
    const cx = Math.floor(p[1]), cy = Math.round(p[2]) - 1;
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) out.add(`${cx + dx},${cy + dy}`);
  }
  return out;
}
function waterCrop(pl, t) { if (pl[2] !== 0) return false; if (pl[1] > t) pl[1] = t + (pl[1] - t) / DRY; pl[2] = 1; return true; }
function ySprinkle(a, all) {               // sprinklers (or rain: all) water every dry crop they reach
  if (!a.ycrops) return 0;
  const wet = all ? null : wetCells(a), t = now(); let n = 0;
  for (const [o, pl] of Object.entries(a.ycrops)) if (pl[2] === 0 && (all || wet.has(soilCell(a, o))) && waterCrop(pl, t)) n++;
  if (n) { a.sd = true; markMe(a); wdAt = 0; }
  return n;
}
// 🧰 the tool swung in the garden (0 hoe, 1 watering can, 2 seed bag, 3 picking by hand): everyone in the same area sees it in the hand
function ftool(a, k) { const s = JSON.stringify({ t: 'ftool', id: a.id, k }), ar = areaId(a); for (const b of online.values()) if (b.ws?.readyState === 1 && areaId(b) === ar) b.ws.send(s); }
const soilStat = a => stat(a, 'plots', FARM.dugCount(furnOf(a)), true);   // 🏅 เจ้าของไร่: how many cells are dug at home
function yardFarm(a, m) {
  if (a.down) return;
  const i = a.house; if (i < 0 || houses[i] !== a) return toast(a, 'ต้องเป็นเจ้าของบ้านก่อน', '🏡', false);
  if (m.op === 'dig') {                       // ⛏️ turn the grass cell you stand on into soil
    if (!(a.inv?.hoe > 0)) return toast(a, 'ต้องมีจอบก่อน · ซื้อได้ที่ร้านต้นไม้ 🌳', '⛏️', false);
    const yard = D.YARDS[i]; if (areaId(a) !== yard.id) return;
    const { cx, cy } = DIG.frontCell(a.x - yard.x, a.y - yard.y, m.dir);   // the cell in front of you
    if (!DIG.inYard(cx, cy, D.YARD)) return toast(a, 'ขุดตรงนี้ไม่ได้', '⚠️', false);
    if (!yardOpen(a, D.yardZone(cx + .5, cy + .5))) return toast(a, 'พื้นที่นี้ยังไม่ได้ปลดล็อก', '🔒', false);
    if (D.TILES[yard.y + cy]?.[yard.x + cx] !== '.') return toast(a, 'ขุดได้เฉพาะบนพื้นหญ้า', '⛏️', false);   // not the path, the house or the hedge
    a.fpos = { ...(a.fpos || {}) };
    if (Object.entries(a.fpos).some(([o, p]) => p[0] === YARD_FL && (D.FURNITURE[fbase(o)]?.tile || D.FURNITURE[fbase(o)]?.sprk) && Math.floor(p[1]) === cx && Math.round(p[2]) - 1 === cy)) return toast(a, 'ช่องนี้เป็นดินแล้ว', '🟫', false);
    if (FARM.dugCount(furnOf(a)) >= FARM.DIG_MAX) return toast(a, `ขุดได้สูงสุด ${FARM.DIG_MAX} ช่อง`, '⛏️', false);
    if (!spend(a, FARM.DIG_EN)) return;
    const k = FARM.digKey(a.furniture || []); a.furniture = [...(a.furniture || []), k]; a.fpos[k] = [YARD_FL, cx + .5, cy + 1];
    ftool(a, 0); soilStat(a); markMe(a); wdAt = 0; return;
  }
  soilStat(a);
  const k = String(m.k || ''), f = D.FURNITURE[fbase(k)], pos = a.fpos?.[k], yard = D.YARDS[i];
  if (!f?.field || !furnOf(a).includes(k) || !pos || pos[0] !== YARD_FL) return;
  if (Math.hypot(a.x - (yard.x + pos[1]), a.y - (yard.y + pos[2] - .5)) > 2.2) return toast(a, 'เดินเข้าไปใกล้แปลงผักก่อน', '⚠️', false);
  a.ycrops = { ...(a.ycrops || {}) }; const pl = a.ycrops[k];
  if (f.tile) return soilFarm(a, k, m);
  if (m.op === 'plant') {
    const c = D.CROPS[m.crop]; if (!c) return;
    if (pl) return toast(a, 'แปลงนี้ปลูกอยู่แล้ว', '⚠️', false);
    const u = FARM.plantFrom(a, m.crop, FARM.FIELD_SEEDS); if (u.n < FARM.FIELD_SEEDS) return toast(a, `แปลงผักใหญ่ใช้${D.ITEMS[FARM.seedId(m.crop)].name} ${FARM.FIELD_SEEDS} เมล็ด · ซื้อได้ที่ร้านต้นไม้ 🌳`, '🌱', false);
    if (!spend(a, 5)) return;
    FARM.useFree(a, m.crop, u.free); addItem(a, FARM.seedId(m.crop), -u.bag);
    const g = FARM.growMul(ev('rain'), ev('drought'), tier(a, 'farmer'));
    a.ycrops[k] = [m.crop, now() + c.grow * 1000 * g]; markMe(a); wdAt = 0; nxEv(a, 'plant');
    ftool(a, 2); return;   // no pop-up after planting (user-set 17 Dec)
  }
  if (m.op === 'harvest') {
    if (!pl) return toast(a, 'แปลงว่าง', '⚠️', false);
    if (pl[1] > now()) return toast(a, 'พืชยังไม่โต', '🌱', false);
    if (!spend(a, 6)) return;
    const c = D.CROPS[pl[0]], n = rint(c.min, c.max) + Math.min(5, Math.floor(lvl(a, 'farmer') / 3)) + tier(a, 'farmer');
    addItem(a, pl[0], n); delete a.ycrops[k]; addXp(a, 1, 'farmer'); markMe(a); quest(a, 'harvest'); stat(a, 'harvest'); wdAt = 0;
    if (pl[0] === 'durian') stat(a, 'durian');
    ftool(a, 3); return toast(a, `เก็บเกี่ยว ${D.ITEMS[pl[0]].icon}${D.ITEMS[pl[0]].name} ได้ ${n} หน่วย`, '🧺');
  }
}
// soil tiles: each cell grows one plant and is sown, watered and picked one at a time
function soilFarm(a, k, m) {
  if (m.op === 'fill') {                      // ⛏️ the hoe again on a soil cell: grass again. What grows there is lost, so the page asks first (ok)
    if (!(a.inv?.hoe > 0)) return toast(a, 'ต้องมีจอบก่อน · ซื้อได้ที่ร้านต้นไม้ 🌳', '⛏️', false);
    if (a.ycrops[k] && !m.ok) return toast(a, 'ช่องนี้มีผักปลูกอยู่', '🌱', false);
    if (!spend(a, FARM.DIG_EN)) return;
    const own = FARM.fillIn(a, k); ftool(a, 0); soilStat(a); markMe(a); wdAt = 0;
    return own && toast(a, 'เก็บแปลงดินที่ซื้อไว้เข้าคลังบ้านแล้ว วางใหม่ได้ที่ 🛋️ จัดบ้าน', '📦');
  }
  if (m.op === 'plant') {                     // 🌱 one seed into this cell
    const c = D.CROPS[m.crop]; if (!c) return;
    if (a.ycrops[k]) return toast(a, 'ช่องนี้มีผักปลูกอยู่', '🌱', false);
    const { free, bag, n } = FARM.plantFrom(a, m.crop, 1);   // 🎁 free seeds first, then seed packets from the bag
    if (!n) return toast(a, `ไม่มี${D.ITEMS[FARM.seedId(m.crop)].name} · ซื้อได้ที่ร้านต้นไม้ 🌳`, '🌱', false);
    if (!spend(a, FARM.SOW_EN)) return;
    FARM.useFree(a, m.crop, free); addItem(a, FARM.seedId(m.crop), -bag);
    const g = FARM.growMul(ev('rain'), ev('drought'), tier(a, 'farmer')), w = ev('rain') || wetCells(a).has(soilCell(a, k)) ? 1 : 0;
    a.ycrops[k] = [m.crop, now() + c.grow * 1000 * g * (w ? 1 : DRY), w];
    markMe(a); wdAt = 0; ftool(a, 2); nxEv(a, 'plant');
    return;   // no pop-up after planting: the bed's sign shows 💧 for dry cells
  }
  if (m.op === 'water') {
    if (!(a.inv?.wcan > 0)) return toast(a, 'ต้องมีบัวรดน้ำก่อน · ซื้อได้ที่ร้านต้นไม้ 🌳', '🚿', false);
    const t = now(), pl = a.ycrops[k]; if (pl?.[2] !== 0 || pl[1] <= t) return toast(a, 'ช่องนี้ไม่ต้องรดน้ำ', '💧', false);
    if (!spend(a, FARM.WATER_EN)) return;
    waterCrop(pl, t); markMe(a); wdAt = 0; ftool(a, 1);
    if (a._wtold) return; a._wtold = 1;   // 🚿 cell after cell: the splash and the wet soil say it, the words only the first time
    return toast(a, 'รดน้ำแล้ว ผักช่องนี้โตเร็วขึ้นเท่าตัว 💧', '💧');
  }
  if (m.op === 'harvest') {
    const pl = a.ycrops[k]; if (!pl || pl[1] > now()) return toast(a, 'ยังไม่มีอะไรสุก', '🌱', false);
    if (!spend(a, FARM.PICK_EN)) return;
    const id = pl[0], n = rint(1, 2) + (Math.random() < .15 * tier(a, 'farmer') ? 1 : 0), p = a.fpos[k], yd = D.YARDS[a.house]; delete a.ycrops[k];   // save-ok (harvested)
    send(a, { t: 'hvst', c: [[yd.x + p[1], yd.y + p[2] - 1, id, n]] });   // 🧺 "+n" floats over the cell
    addItem(a, id, n); if (id === 'durian') stat(a, 'durian'); markMe(a); wdAt = 0; ftool(a, 3);
    if (!FARM.pickCounts(a, now())) return;
    addXp(a); quest(a, 'harvest'); stat(a, 'harvest');
    if ((a.stats?.harvest || 0) <= 5) toast(a, `เก็บเกี่ยว ${D.ITEMS[id].icon}${D.ITEMS[id].name} ${n} · ขายได้ที่ตลาดกลาง หรือเก็บไว้ให้ชาวเมืองที่ขอ`, '🧺');
  }
}
function exitRoom(a) {
  if (a.down) return;
  const room = D.roomAt(a.x, a.y);
  if (!room || Math.hypot(a.x - room.exit.x, a.y - room.exit.y) > 2.4) return;
  if (!cd(a, 'door', 1200, true)) return;
  if (room.rk === 'ghq') { const h = [...gangs.values()].find(g => g.hq?.sl === room.gs)?.hq; const e = h && GHQ.exitAt(h.tx, h.ty, D.blocked) || D.SPAWN; return teleport(a, e.x, e.y); }   // 🏴 out the front of the gang's HQ on the map
  teleport(a, room.outside.x, room.outside.y);
}

// ------------------------------------------------------------------ money
// ---- money history: every change of a player's cash is written to a.ledger [time, amount, what, balance after], newest last.
// Explicit entries come from ledAdd; anything else is caught by ledSweep (after each message, and every tick) and named after
// what the player was doing (a.ledCtx) so nothing goes missing.
const LG = require('./ledger');   // 💰 money history merge rule
const LED_T = { sh: 'เข้ากะ', brd: 'ผสมพันธุ์สัตว์', fam: '👶 ลูก', vpaint: '🎨 ทำสีรถ', god: '👑 แอดมิน', chat: 'แชท', trade_confirm: 'แลกของกับผู้เล่น', stock: 'ซื้อขายการ์ดบริษัท', bankop: 'ธนาคาร', lotto: 'ลอตเตอรี่', luxbuy: 'ซื้อฉายาเศรษฐี', frame: 'กรอบรูป', wear: 'ชุด',
  use: 'ใช้ของ', ride: 'ซื้อ/ใช้ยานพาหนะ', p: 'เดินทาง', taxi: 'แท็กซี่', order: 'สั่งอาหาร', morder: 'สั่งของจากตลาด', donate: 'บริจาค', alms_give: 'ใส่บาตร', beg: 'ขอทาน',
  gang: 'แก๊ง', hplace: 'แต่งบ้าน', hstyle: 'แต่งบ้าน', decor: 'แต่งบ้าน', yfarm: 'สวนผัก', homeup: 'แต่งบ้าน', mailclaim: 'รับของจากจดหมาย', achclaim: 'รางวัลความสำเร็จ', mission: 'ภารกิจ',
  minigame: 'มินิเกม', jg: 'มินิเกม', paybills: 'ค่าน้ำค่าไฟ', rod: 'เบ็ดตกปลา', quest_reroll: 'เควสต์', quizans: 'ควิซในห้องเรียน', mayor: 'เลือกตั้งนายก', rest: 'พักผ่อน',
  work: 'ทำงาน', collect: 'เก็บเงิน', look: 'ชุด/หน้าตา', reset: 'รีเซ็ตตัวละคร', escort: 'คุ้มกัน', chase: 'ไล่จับ', refcode: 'ชวนเพื่อน', adreward: 'ดูโฆษณา', visit: 'เยี่ยมบ้าน',
  npctalk: 'คุยกับชาวเมือง', go: 'เดินทาง', rename: 'บัตรเปลี่ยนชื่อ', gift: 'ของขวัญ', run: 'วิ่ง', title: 'ฉายา', req_ans: 'คำขอจากผู้เล่น', enter: 'เข้าอาคาร', exit: 'ออกจากอาคาร',
  fair: 'เกมงานวัด', gemswap: '💎 แลกเพชรเป็นเงิน', umbbuy: 'ร้านลุงร่ม', fcbait: 'เหยื่อแข่งตกปลา', aucbid: 'ประมูลประจำสัปดาห์', transit: 'ค่ารถ', aura: 'ออร่าเดิน', stalltheme: 'แต่งแผงลอย', memlock: 'เนื้อเรื่อง', epilogue: 'เนื้อเรื่อง',
  s2: 'เนื้อเรื่อง', s3: 'เนื้อเรื่อง', treat: 'เลี้ยงทั้งเมือง', petcare: 'ดูแลสัตว์เลี้ยง', paperad: 'ประกาศในหนังสือพิมพ์', shabu: 'หม้อชาบู', bb: 'กระดานคำขอ' };
const LED_A = { buy: 'ซื้อ', sell: 'ขาย', cook: 'รับออเดอร์อาหาร', serve: 'เสิร์ฟอาหาร', heal: 'รักษา', treat: 'รักษา', start: 'เริ่มงาน', go: 'เดินทาง', rent: 'เช่า', pay: 'จ่าย' };
function ledLabel(a, m) {
  if (m.t === 'act') { const s0 = m.st === 'water' ? { icon: '🎣', label: 'ตกปลา' } : ST[m.st]; if (s0) return `${s0.icon || ''} ${s0.label || s0.type}${LED_A[m.a] ? ' · ' + LED_A[m.a] : ''}`.trim(); }
  return LED_T[m.t] || m.t;
}
// 💰 town money flow per real day (admin 📊): every ledger line, summed by label; job pay summed by career.
// Trades between players show on both sides and cancel out in the net; the real change in money is `sup` (cash + bank) day to day.
let econLog = {};
const ECO = require('./ecostat'), ecoDay = () => ECO.day(econLog, dayKey());   // rules: server/ecostat.js
const ecoSup = () => { let n = 0; for (const x of accounts.values()) if (x.login && x.login !== '__meta' && !isAdmin(x)) n += (+x.money || 0) + (+x.bank || 0); ecoDay().sup = Math.round(n); };   // the last one of a day stands for that day
function ecoNote(a, d, what) {
  if (!a?.login || a.login === '__meta' || isAdmin(a)) return;
  ECO.note(ecoDay(), d, what);
}
function ledPush(a, d, what, bal) {
  if (!d) return;
  ecoNote(a, d, what);
  LG.push(a.ledger || (a.ledger = []), now(), d, what, bal);
  a.sd = true;
}
// 🩹 money must always be a real number: if anything turns it into NaN, put back the last good balance (and log where it happened)
function fixMoney(a) {
  if (typeof a.money === 'number' && isFinite(a.money)) return;
  const L = a.ledger || [], lb = L.length ? L[L.length - 1][3] : null;
  a.money = typeof a.ledBal === 'number' && isFinite(a.ledBal) ? a.ledBal : typeof lb === 'number' && isFinite(lb) ? lb : 0;
  if (!isFinite(a.earned)) a.earned = 0;
  a.sd = true; dirty = true; console.error('money was NaN, restored', a.login, a.money, new Error().stack.split('\n').slice(2, 5).join(' | '));
}
function ledSweep(a, what) {
  fixMoney(a);
  if (a.ledBal == null || !isFinite(a.ledBal)) { a.ledBal = a.money; return; }
  const d = Math.round(a.money - a.ledBal); if (d) ledPush(a, d, what || a.ledCtx || 'อื่นๆ', a.money); a.ledBal = a.money;
}
function ledAdd(a, d, what) {   // call right after changing a.money by d
  if (!isFinite(a.money)) return;
  if (a.ledBal == null) a.ledBal = a.money - d;
  const res = Math.round(a.money - d - a.ledBal); if (res) ledPush(a, res, a.ledCtx || 'อื่นๆ', a.money - d);
  ledPush(a, Math.round(d), what, a.money); a.ledBal = a.money;
}
function earn(a, amount, nocap, notax) {   // notax: rewards (pass) are not income
  fixMoney(a); if (!isFinite(amount)) amount = 0;   // a bad pay formula must never turn a player's money into NaN
  const capMul = amount > 0 && !nocap ? GD.payMul(a, dayKey()) : 1;
  if (capMul !== 1) amount *= capMul;   // 💤 daily soft cap: less pay after 3 / 5 hours of work today
  if (amount > 0 && (a.bless || 0) > now()) amount *= D.TEMPLEQ.blessMul;   // 🙏 blessed at the temple: a little extra on everything you earn
  if (amount > 0 && mayor?.pol === 'tax') amount *= 1 + MAYOR.tax;   // the mayor's low-tax policy
  if (amount > 0 && !notax && petBuff(a).pay > 0) amount *= 1 + petBuff(a).pay;   // 🐾 companion pet work-pay bonus
  if (amount > 0 && !nocap && spouseNear(a)) amount *= 1.1;   // 💞 working near your spouse pays 10% more
  if (amount > 0 && a.gang) { const g0 = gangOf(a), x = !nocap && !notax; if (g0) amount *= 1 + MONEY.gangBonus([GANG.lv[g0.lvl - 1].inc, x && dst.hold[distOf(a)] === g0.id ? DSC.pay : 0, x ? GDC.partyPay(g0, lk(a), now()) : 0, x ? BF.pay(a, now()) : 0]); }   // house level + our turf (district.js) + BBQ party + HQ buff, capped at +25%
  ledSweep(a);
  amount = Math.round(amount); const tx = amount > 0 && !notax ? taxOf(a, amount) : 0; amount -= tx; a.money += amount; a.earned += amount; markMe(a);
  ledPush(a, amount + tx, a.ledCtx || 'รายได้', a.money + tx); if (amount + tx > 0 && !isAdmin(a)) ECO.pay(ecoDay(), a.career || 'none', lvl(a), amount + tx); ledPush(a, -tx, '🧾 ภาษีรายได้', a.money); a.ledBal = a.money;
  let rp = 0;
  if (amount > 0) {
    quest(a, 'earn', amount); gangPts(a, amount); distPts(a, Math.max(1, Math.round(amount / DSC.perLC)));
    if (a.loan > 0) { rp = Math.min(a.loan, Math.ceil(amount * D.BANK.repayShare)); a.money -= rp; a.loan -= rp; ledAdd(a, -rp, '🏦 ผ่อนเงินกู้อัตโนมัติ'); }   // loans auto-repay from income
  }
  a.lastDed = { tax: tx, loan: rp, net: amount - rp, gross: amount + tx, cap: capMul };
  if (tx + rp > 0) {   // say where the missing money went (batched so small earnings don't spam)
    const p = a.dedPend || (a.dedPend = { tax: 0, loan: 0 }); p.tax += tx; p.loan += rp;
    if (cd(a, 'dedT', 8000, true)) { toast(a, `หัก${p.tax ? `ภาษี ${money(p.tax)}` : ''}${p.tax && p.loan ? ' · ' : ''}${p.loan ? `ผ่อนเงินกู้อัตโนมัติ ${money(p.loan)}` : ''}`, '🧾', false); a.dedPend = null; }
  }
  return amount;
}
// ---- the economy: fuel prices move day by day like a real pump board (a slow wave plus a little noise, never more than ±15%),
// and in a slow economy the government halves income tax. Taxes never go above the normal rates.
const ECON = require('./econ');   // ⛽ rules: server/econ.js
const econ = (dk = dayKey()) => ECON.econ(dk);
const nextDayKey = () => ECON.nextDay(dayKey());
const FUEL_BAHT = ECON.FUEL_BAHT;
const econView = () => ECON.view(dayKey());
let econDay = '';
setInterval(() => {
  const dk = dayKey(); if (dk === econDay) return; const first = !econDay; econDay = dk; if (first) return;
  const v = econView(), d = v.next - v.litre;
  feed(`⛽ ราคาน้ำมันวันนี้ ${v.litre.toFixed(2)} LC/ลิตร${v.mood === 'slow' ? ' · 📉 เศรษฐกิจซบเซา' : v.mood === 'boom' ? ' · 📈 เศรษฐกิจคึกคัก' : ''}`);
}, 60000);
// fuel: your own vehicles cost a little per tile driven (faster = thirstier); company vehicles (delivery bike, patrol car) are free
function fuel(a, d) {
  return;   // ⛽ driving is free now (no fuel bill)
  const v = riding(a); if (!v || a.ride === 'delivery' || a.ride === 'police' || !(d > 0) || d > 20 || godInf(a)) return;
  a.fuelDue = (a.fuelDue || 0) + d * 0.008 * v.speed * v.speed * econ().fuel;   // a bit cheaper than before, times today's pump price
  if (a.fuelDue < 5) return;
  const c = Math.floor(a.fuelDue);
  if (a.money < c) { a.fuelDue = 0; a.ride = ''; a.mvb = moveCap(a); markMe(a); sendRoster(); return toast(a, 'เงินไม่พอเติมน้ำมัน ⛽ ต้องลงเดินก่อน', '⛽', false); }
  a.money -= c; ledAdd(a, -c, '⛽ ค่าน้ำมัน'); a.fuelDue -= c; a.fuelDay = a.fuelDay?.d === dayKey() ? a.fuelDay : { d: dayKey(), c: 0 }; a.fuelDay.c += c; markMe(a);
}
// income tax by the real (Bangkok) day: the first 20,000 LC is free, then 10%, and 20% above 60,000 LC
const TAX = [[30000, 0], [100000, .05], [Infinity, .1]];   // lowered: 30k LC free, then 5%, 10% above 100k LC
function taxOf(a, amount) {
  return 0;   // 6 ธ.ค.: income tax removed from the game (user's call)
  if (!(amount > 0) || isAdmin(a)) return 0;
  const d = dayKey(), T = a.tax?.d === d ? a.tax : (a.tax = { d, e: 0, paid: 0 });
  let rest = amount, e = T.e, due = 0, lo = 0; const tm = econ().taxMul;
  for (const [hi, r] of TAX) { if (e < hi && rest > 0) { const part = Math.min(rest, hi - e); due += part * r * tm; rest -= part; e += part; } lo = hi; }
  const first = T.paid === 0 && due > 0;
  T.e += amount; due = Math.round(due); T.paid += due;
  if (first && a.ws) toast(a, `💸 วันนี้รายได้เกิน ${money(TAX[0][0])} แล้ว เริ่มเสียภาษี ${tm < 1 ? '2.5% (ลดครึ่งหนึ่ง เศรษฐกิจซบเซา)' : '5%'} · รีเซ็ตทุกเที่ยงคืน`, '🧾');
  return due;
}
function credit(o, amount, from) {    // pay someone who may be offline; from = the player whose money it is
  fixMoney(o); amount = Math.round(amount) || 0; if (from && !isAdmin(o) && !isAdmin(from)) ecoDay().p2p = (ecoDay().p2p || 0) + amount; o.money += amount; o.earned += amount; o.sd = true; dirty = true;
  if (o.ws) { quest(o, 'earn', amount); markMe(o); }
}

// 🏴 gangs: members, bank, goals, districts, the HQ on the map and inside → server/town_gangs.js
let gangSeq = 1, gangsGone = [];   // gangsGone: disbanded gangs kept 30 days (gdisband.js), saved in __meta
const GDB = require('./gdisband');
const DSR = require('./district');
let dst = DSR.fresh();   // saved in __meta
const GHQ = require('./ghq'), GDC = require('./gdecor');
let hqBack = [];    // ↩️ gangs whose house went when the districts were drawn anew on 23 Dec: they build again free of charge (once per town: dst.back)
let hqMoved = [];   // gangs whose HQ had to step aside at this boot: their members get a letter once the accounts are in
// ------------------------------------------------------------------ system letters (with gifts you claim in the mailbox)
// ------------------------------------------------------------------ 🎉 festivals (server/data.js FESTS): which one is on now, its gifts, the New Year fireworks
const BKK = FEST.BKK;
let festForce = null;   // admin preview: { id, until, ny }
const festNow = (t = now()) => FEST.current(D.FESTS, t, festForce), festView = () => FEST.view(festNow(), now());
function festGive(a) {
  const F = festNow(); if (!F || !a.login || F.test && !isAdmin(a)) return;   // a test preview only gives the admin the gifts
  const got = a.festGot || (a.festGot = {}), key = F.f.id + ':' + new Date(F.start + BKK).getUTCFullYear() + (F.test ? 't' : '');
  if (F.f.gift && !got[key]) { got[key] = 1; const g = F.f.id === 'newyear' ? { ...F.f.gift, money: new Date(F.start + BKK).getUTCFullYear() + 1 } : F.f.gift; sysMail(a, F.f.mail || `${F.f.icon} สุขสันต์เทศกาล${F.f.name}!`, g); }   // New Year: ฿ = the new year (2027, 2028 …)
  if (F.f.daily === 'angpao') {
    const dk = key + ':' + dayKey(); if (got[dk]) return; got[dk] = 1;
    const tot = D.ANGPAO.reduce((n, x) => n + x[1], 0); let r = Math.random() * tot, amt = D.ANGPAO[0][0]; for (const [v, w] of D.ANGPAO) { if ((r -= w) < 0) { amt = v; break; } }
    const gem = Math.random() < .08 ? 8 : 0;
    sysMail(a, `🧧 อั่งเปาวันนี้มาแล้ว! ซินเจียยู่อี่ ซินนี้ฮวดไช้\n\nเปิดซองดูสิว่าได้เท่าไหร่ (พรุ่งนี้มารับซองใหม่ได้อีกจนจบเทศกาล)`, gem ? { money: amt, gems: gem } : { money: amt });
  }
  for (const k of Object.keys(got)) if (!k.startsWith(F.f.id + ':') && Object.keys(got).length > 40) delete got[k];   // keep the record small
  a.sd = true;
}
let nyShown = 0;
const nyShow = (y, test) => { if (!test) feed(`🎆 สวัสดีปีใหม่ ${y + 543}! พลุทั้งเมืองที่ลานน้ำพุ`); for (const o of online.values()) send(o, { t: 'fw', k: 'ny', y: y + 543 }); };   // 🎆 midnight: public/fireworks.js plays the whole show
function festTick() {
  const S = FEST.show(now(), 16e3); if (S && nyShown !== S.mid) { nyShown = S.mid; setTimeout(nyShow, S.wait, S.year); }
  for (const o of online.values()) festGive(o);
}
setInterval(() => { try { festTick(); riftTick(); } catch (e) { console.error('festTick', e); } }, 15e3).unref?.();
let mailSeq = 0;
const mailTrim = L => { for (let i = L.length - 1; L.length > 50 && i >= 0; i--) if (!(L[i].gift && !L[i].got)) L.splice(i, 1); return L; };   // the newest 50, but an unclaimed gift is never pushed out
function sysMail(o, text, gift, from = '🏙️ เมือง Lifetown', go) {   // go: the letter's button also opens that window (public/gang.js 'mail')
  mailTrim(o.mail = [{ id: now() + '' + (mailSeq = (mailSeq + 1) % 1000), from, text, t: now(), read: 0, ...(gift ? { gift, got: 0 } : {}), ...(go ? { go } : {}) }, ...(o.mail || [])]);
  o.sd = true; dirty = true;
  if (o.ws) { markMe(o); send(o, { t: 'mail', list: o.mail }); toast(o, 'มีจดหมายใหม่ เปิดอ่านที่ ✉️', '📬'); }
}
function mailClaim(a, id, pick) {
  const x = (a.mail || []).find(y => y.id === id); if (!x || !x.gift || x.got) return;
  if (x.gift.pick) { const r = YGIFT.claim(x.gift, pick, now()); if (r.old) return send(a, { t: 'kicked', msg: r.why }); if (!r.outfit) return toast(a, r.why, '🎁', false); x.gift = { outfit: r.outfit }; send(a, { t: 'picked', id, outfit: r.outfit }); }   // 🎁 the year-end gift: one of three
  x.got = 1; x.read = 1; const g = x.gift;
  if (g.eggs) addItem(a, 'petegg', g.eggs);
  if (g.gems) a.gems = (a.gems || 0) + g.gems;
  if (g.money) credit(a, g.money);
  if (g.vehicle && D.VEHICLES[g.vehicle] && !(a.vehicles || []).includes(g.vehicle)) a.vehicles = [...(a.vehicles || []), g.vehicle];
  if (g.items) for (const [k, q] of Object.entries(g.items)) if (D.ITEMS[k] && q > 0) addItem(a, k, q);
  if (g.outfit && D.OUTFITS[g.outfit] && !(a.outfits || []).includes(g.outfit)) { a.outfits = [...(a.outfits || []), g.outfit]; sendRoster(); }
  a.sd = true; markMe(a); send(a, { t: 'mail', list: a.mail });
  toast(a, `รับของขวัญแล้ว:${g.vehicle && D.VEHICLES[g.vehicle] ? ` ${D.VEHICLES[g.vehicle].icon}${D.VEHICLES[g.vehicle].name}` : ''}${g.eggs ? ` 🥚 ไข่สัตว์เลี้ยง x${g.eggs}` : ''}${g.gems ? ` 💎${g.gems}` : ''}${g.money ? ` ${money(g.money)}` : ''}${g.items ? Object.entries(g.items).map(([k, q]) => ` ${D.ITEMS[k]?.icon || ''}${D.ITEMS[k]?.name || k} x${q}`).join('') : ''}${g.outfit ? ` 🎽 ${a.gender === 'f' && D.OUTFITS[g.outfit]?.nf || D.OUTFITS[g.outfit]?.name} (เก็บเข้าตู้เสื้อผ้าแล้ว · ใส่ได้ที่ ⚙️ ตั้งค่า → ชุด)` : ''}${g.eggs ? ' · เปิดไข่ได้ในกระเป๋า 🎒' : ''}`, '🎁');
}
// New Year 2570 gift: everyone who joined by 31 Dec 2569 (Bangkok) gets the Santa outfit by mail, once
const SANTA_END = Date.parse('2027-01-01T00:00:00+07:00');
function santaGift(a) {
  if (a.santa || (a.created || 0) >= SANTA_END || !a.login || a.login === '__meta') return;
  a.santa = 1;
  sysMail(a, `🎄 ถึง ${a.name} ชาวเมืองที่รัก\n\nขอบคุณจากใจที่เลือกมาใช้ชีวิตอยู่ในเมืองเล็กๆ แห่งนี้ ทุกก้าวที่คุณเดิน ทุกงานที่คุณทำ ทุกคำทักทายที่คุณมอบให้เพื่อนบ้าน คือสิ่งที่ทำให้เมืองนี้มีชีวิต\n\nปีนี้เมืองของเราเติบโตขึ้นได้ก็เพราะมีคุณอยู่ด้วย เราจึงขอมอบ ชุดซานต้า ชุดพิเศษที่มีเฉพาะชาวเมืองรุ่นแรกเท่านั้น เป็นของขวัญแทนคำขอบคุณ\n\nขอให้ปีใหม่นี้ของคุณเต็มไปด้วยรอยยิ้ม ความสุข และเรื่องดีๆ ทั้งในเมืองนี้และในชีวิตจริง แล้วมาสร้างความทรงจำด้วยกันต่อนะ ❤️\n\nสวัสดีปีใหม่ 2570 🎁\nด้วยรัก จากทีมงาน Lifetown ชีวิตนี้ปั้นได้`, { outfit: 'santa' });
}
function yearGift(a) { if (YGIFT.due(a, now())) { a.yg = 1; sysMail(a, YGIFT.text(a.name), YGIFT.gift()); } }
function apologyGift(a) {
  if (a.apology1204 || a.guest || !a.login || a.login === '__meta') return;
  if ((a.created || 0) >= Date.parse('2026-12-05T00:00:00+07:00')) { a.apology1204 = 1; return; }   // joined after the bad update: nothing to apologise for
  a.apology1204 = 1;
  a.gems = (a.gems || 0) + 50;
  a.sd = true; dirty = true;
  sysMail(a, `🙏 ขออภัยชาวเมือง ${a.name} จากใจจริง\n\nจากการอัพเดทระบบล่าสุดที่เกิดความผิดพลาด ทำให้ข้อมูลบางส่วนและร้านค้ามีปัญหาชั่วคราว ตอนนี้ทีมงานได้ตรวจสอบและแก้ไขระบบบันทึกข้อมูลทั้งหมดให้เสถียรเรียบร้อยแล้วครับ\n\nทางเมืองขอมอบ 💎 50 เพชร (เข้าบัญชีให้เรียบร้อยแล้ว · รับได้ครั้งเดียวต่อบัญชี) เพื่อเป็นการขอโทษและขอบคุณทุกคนที่อดทนรอและอยู่กับ Lifetown เสมอมานะครับ ❤️\n\n— ทีมงาน Lifetown ชีวิตนี้ปั้นได้`);
  setTimeout(() => { if (a.ws) { markMe(a); toast(a, '💎 ขออภัยในความไม่สะดวกจากการอัพเดท! มอบชดเชย 💎50 เพชรเข้าบัญชีให้แล้วครับ', '🙏'); } }, 1800);
}
// a mystery egg: hatches into a pet you do not have yet (rarer ones less often)
// tiers: 1 any normal pet · 2 rarity 3+ · 3 rarity 4+ · 4 the space pets; nothing left to hatch = diamonds back (more for the dearer eggs)
const EGG_POOL = { 1: p => !p.gem && !p.adm && !p.bred, 2: p => !p.gem && !p.adm && !p.bred && p.rar >= 3, 3: p => !p.adm && !p.bred && p.rar >= 4, 4: p => p.space }, EGG_BACK = { 1: 30, 2: 60, 3: 80, 4: 150 };
function hatchEgg(a, id = 'petegg') {
  const tier = D.ITEMS[id]?.egg; if (!tier || !(a.inv[id] > 0)) return;
  addItem(a, id, -1);
  return givePet(a, EGG_POOL[tier], EGG_BACK[tier], tier);
}
// a random pet the player does not have yet (rarer ones less often): added, called out and celebrated; all owned = 💎30
function givePet(a, ok = EGG_POOL[1], back = 30, egg = 1) {
  const pool = Object.entries(D.PETS).filter(([k, p]) => ok(p) && !(a.pets || []).includes(k));   // 💎 aura pets and 👽 admin pets are never in normal eggs
  if (!pool.length) { a.gems = (a.gems || 0) + back; markMe(a); toast(a, `คุณมีสัตว์เลี้ยงในไข่ใบนี้ครบแล้ว! ไข่กลายเป็น 💎${back}`, '💎'); return null; }
  const W = { 1: 50, 2: 25, 3: 12, 4: 5, 5: 1.5 }, tot = pool.reduce((t, [, p]) => t + (W[p.rar] || 1), 0);
  let r = Math.random() * tot, id = pool[0][0];
  for (const [k, p] of pool) { r -= W[p.rar] || 1; if (r <= 0) { id = k; break; } }
  const P = D.PETS[id]; a.pets = [...(a.pets || []), id]; a.pet = id; markMe(a); sendRoster(); joy(a, 8 + P.rar * 3);
  send(a, { t: 'hatch', id, rar: P.rar, egg });
  if (P.rar >= 4) feed(`🥚 ${a.name} ฟักไข่ได้ ${P.icon}${P.name} สุดหายาก!`);
  toast(a, `🐣 ไข่ฟักแล้ว! ได้ ${P.icon}${P.name} มาเลี้ยง เดินตามคุณอยู่`, '🐣');
  return id;
}
// 🎱 the gacha machine (rules: server/gacha.js). Admins only until one of them opens it for everyone from its own window (gachaOn, saved with the town)
let gachaOn = 0, godGoals = {};   // godGoals = the weekly goals of God → วัดผล
const GC_F = { o: 'outfits', p: 'pets', v: 'vehicles', w: 'wgs' }, GC_D = { o: D.OUTFITS, p: D.PETS, v: D.VEHICLES, w: FLY.WINGS };
const gcHas = a => isAdmin(a) ? k => a.gc.w.includes(k) : k => (a[GC_F[k[0]]] || []).includes(k.slice(2));   // admins are given every outfit, pet… at login: for them only what the machine gave counts
const gachaSend = (a, x) => send(a, { t: 'gacha', on: gachaOn, g: a.gc, own: GACHA.ONCE.filter(gcHas(a)), ...x });
// the opening: everybody's letter with a free ticket. Who is on gets it at once, the others when they come in (4 s after login, then looked at every minute)
function gcLetter(a) {
  if (!gachaOn || !a.login || !GACHA.letterDue(a, now())) return;
  a.gc = { ...GACHA.state(a.gc), l: 1 }; sysMail(a, GACHA.LETTER, { items: { gticket: 1 } }, undefined, 'gacha');
}
function gachaOp(a, m) {
  if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะหมุนตู้กาชาได้', '🎱', false);
  if (!gachaOn && !isAdmin(a)) return toast(a, 'ตู้กาชายังไม่เปิด', '🎱', false);
  const g = a.gc = GACHA.state(a.gc), has = gcHas(a); let res;
  if (m.op === 'look') { if (!g.o) { g.o = 1; markMe(a); } return gachaSend(a, { tb: GACHA.TABLE }); }
  if (m.op === 'on') {
    if (!isAdmin(a)) return; gachaOn = m.v ? 1 : 0; gdirty(); for (const o of online.values()) { send(o, { t: 'gacha', on: gachaOn }); markMe(o); gcLetter(o); }
    return toast(a, gachaOn ? 'เปิดตู้กาชาให้ผู้เล่นทุกคนแล้ว · ส่งจดหมายพร้อมตั๋วฟรีให้ทุกคน' : 'ปิดตู้กาชาแล้ว เห็นเฉพาะแอดมิน', '🎱');
  }
  if (!cd(a, 'gacha', 700, true)) return;
  if (m.op === 'pull') {
    const n = m.n === 10 ? 10 : 1, cost = n === 10 ? GACHA.COST10 : GACHA.COST;
    if ((a.inv.gticket || 0) >= n) addItem(a, 'gticket', -n);
    else if (!godInf(a)) { if ((a.gems || 0) < cost) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${cost} (มี 💎${a.gems || 0})`, '💎', false); a.gems -= cost; }
    res = GACHA.pull(g, n, has, x => crypto.randomInt(x), now());
  } else if (m.op === 'swap') { const r = GACHA.swap(g, String(m.k || ''), has, now()); if (r.err) return toast(a, r.err, '⭐', false); res = [r]; }
  else return;
  for (const r of res) {
    const [k, id] = r.k.split(':'), f = GC_F[k]; if (r.d || k === 's') continue;   // ⭐ are already counted
    if (k === 'm') { a.money += r.n; ledAdd(a, r.n, '🎱 ตู้กาชา'); } else if (k === 'i') addItem(a, id, r.n);
    else { if (!(a[f] || []).includes(id)) a[f] = [...(a[f] || []), id]; if (r.c === 3 && gachaOn && !isAdmin(a)) setTimeout(() => { broadcast({ t: 'gwin', id: a.id, n: a.name, k: r.k }); feed(k === 'w' ? `🏆 ${a.name} ได้รางวัลใหญ่สุดของตู้กาชา: ${GC_D[k][id].name}!` : `🎱 ${a.name} ได้${GC_D[k][id].name}จากตู้กาชา!`); }, res.length > 1 ? 8000 : 4000); }   // (the town hears it once the capsules are open: not before the winner)
  }
  markMe(a); gachaSend(a, { res });
}
// 🌱 v2 newcomers, once a day (login, and every minute while online so midnight counts): the egg hatches, the day-2 gift arrives
function nbDaily(a) {
  if (!NBM.isV2(a)) return;
  const day = dayKey();
  if (NBM.eggReady(a, day)) { a.nb.egg.h = day; a.sd = true; const id = givePet(a), n = a.nb.egg.n; if (id && n) { a.pnames = { ...(a.pnames || {}), [id]: n }; markMe(a); sendRoster(); } }
  if (NBM.giftDue(a, day, dayKeyAt(a.nb.t0))) { a.nb.g2 = day; NBM.mark(a, 'day2', now()); sysMail(a, '🎁 ยินดีต้อนรับกลับมาวันที่ 2!\n\nดีใจที่กลับมาเล่นนะ นี่ของขวัญจากเมือง: 🛴 สกู๊ตเตอร์ไฟฟ้าฟรี! เปิดรับได้เลย', NBM.GIFT2); }
}
// ------------------------------------------------------------------ invite friends: a code to share; the new player gets an egg, the inviter an egg + 10 gems (in the mailbox)
const REF = { gems: 10, max: 20, newHours: 72, needMin: 30 };   // the inviter is paid once the friend has really played 30 minutes
function refCode(a) {
  if (a.rcode) return a.rcode;
  const C = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c;
  do { c = ''; for (let i = 0; i < 6; i++) c += C[Math.floor(Math.random() * C.length)]; } while ([...accounts.values()].some(o => o.rcode === c));
  a.rcode = c; a.sd = true; return c;
}
// what the invite page shows: the code, the numbers, and the friends who came with it (faces, minutes played so far)
function refSend(a) {
  const me0 = lk(a), L = a.refN ? [...accounts.values()].filter(o => o.refBy && !o.ban && (o.refBy === me0 || accounts.get(o.refBy) === a)).slice(-REF.max).map(o => ({ n: o.name, f: CTC.face(o, wears), m: o.refPend ? Math.min(REF.needMin, o.actMin || 0) : REF.needMin })) : [];
  send(a, { t: 'refcode', code: refCode(a), n: a.refN || 0, paid: a.refPaid || 0, max: REF.max, need: REF.needMin, by: a.refBy ? 1 : 0, canUse: !a.refBy && now() - (a.created || 0) < REF.newHours * 3600e3 ? 1 : 0, gems: REF.gems, L });
}
function refUse(a, code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (a.refBy) return toast(a, 'คุณใส่โค้ดเพื่อนไปแล้ว', '🎟️', false);
  if (now() - (a.created || 0) > REF.newHours * 3600e3) return toast(a, `ใส่โค้ดเพื่อนได้เฉพาะผู้เล่นใหม่ภายใน ${REF.newHours / 24} วันแรก`, '🎟️', false);
  const o = [...accounts.values()].find(x => x.rcode === code);
  if (!o) return toast(a, 'ไม่พบโค้ดนี้ ตรวจดูอีกครั้งนะ', '🎟️', false);
  if (o === a) return toast(a, 'ใส่โค้ดของตัวเองไม่ได้', '🎟️', false);
  if ((a.devs || []).some(d => (o.devs || []).includes(d))) return toast(a, 'ใช้โค้ดชวนเพื่อนจากเครื่องเดียวกันไม่ได้', '🎟️', false);
  a.refBy = lk(o); a.sd = true; o.refN = (o.refN || 0) + 1; o.sd = true;
  sysMail(a, `🎉 ยินดีต้อนรับ! คุณใส่โค้ดของ ${o.name} รับไข่สัตว์เลี้ยงปริศนา 1 ใบ แล้วเปิดในกระเป๋าเพื่อฟักเลย`, { eggs: 1 });
  a.refPend = 1;
  sysMail(o, `🎟️ ${a.name} ใช้โค้ดชวนเพื่อนของคุณแล้ว! เมื่อเพื่อนเล่นครบ ${REF.needMin} นาที คุณจะได้ไข่สัตว์เลี้ยงสุ่ม 1 ใบ และ 💎${REF.gems}`);
  markMe(a); toast(a, `ใช้โค้ดของ ${o.name} แล้ว! ไปรับไข่ที่จดหมาย ✉️`, '🎟️');
}
// 📢 buy orders (server/bids.js): every open order for an item, and the seller's side of a sale into them
const bidOffers = id => { const out = []; for (const o of accounts.values()) for (const b of o.bids || []) if (b.item === id && b.qty > 0) out.push([b, o]); return out; };
const bidBest = (a, id) => bidOffers(id).reduce((m, [b, o]) => o === a ? m : Math.max(m, b.price), 0);
function bidSell(a, id, q, min) {   // -> the fill (or null when nobody bought); takes the items from a, pays a, tells the buyers
  const it = D.ITEMS[id], r = BD.fill(bidOffers(id), a, Math.min(q, a.inv[id] || 0), min); if (!r.n) return null;
  addItem(a, id, -r.n); const got = earn(a, r.pay); stat(a, 'psold', r.n); quest(a, 'sell', r.n); markMe(a); wdAt = 0;
  for (const [o, n] of r.by) { o.sd = true; dirty = true; lbNote(o, '📢', `${a.name} ขาย ${it.icon}${it.name} ${n} ชิ้นตามที่คุณประกาศรับซื้อ`); if (o.ws) { toast(o, `📢 ได้ ${it.icon}${it.name} x${n} จาก ${a.name} ตามที่ประกาศรับซื้อ`, '📦'); markMe(o); } }
  toast(a, `📢 ขาย ${it.icon}${it.name} x${r.n} ให้คนที่ประกาศรับซื้อ ได้ ${money(got)}`, '💰');
  return r;
}
// ------------------------------------------------------------------ market: unsold listings go back to the seller's bag after 7 days
const LIST_AUTO = 7 * 864e5;   // (was: the town bought them at 40% after 3 days — new money from nowhere; now only players buy)
function listingsTick() {
  const t = now();
  for (const o of accounts.values()) {
    { const back = BD.expire(o, t); if (back) { o.sd = true; dirty = true; wdAt = 0; if (o.ws) { toast(o, `📢 ประกาศรับซื้อครบ 3 วัน คืนเงินที่กันไว้ ${money(back)}`, '💰'); markMe(o); } else sysMail(o, `📢 ประกาศรับซื้อของคุณครบ 3 วันแล้ว คืนเงินที่กันไว้ ${money(back)} เข้ากระเป๋าแล้ว`); } }
    const L0 = o.listings || []; if (!L0.length) continue;
    const back = L0.filter(L => (L.t || (L.t = t)) && t - L.t >= LIST_AUTO); if (!back.length) continue;
    o.listings = L0.filter(L => !back.includes(L)); for (const L of back) addItem(o, L.item, L.qty); o.sd = true; dirty = true; wdAt = 0;
    const n = back.reduce((s, L) => s + L.qty, 0), what = back.map(L => `${D.ITEMS[L.item]?.icon || ''}${D.ITEMS[L.item]?.name || L.item} x${L.qty}`).join(', ');
    if (o.ws) { toast(o, `🏪 ของที่วางขายครบ 7 วันยังไม่มีคนซื้อ เก็บกลับเข้ากระเป๋าแล้ว ${n} ชิ้น`, '📦'); markMe(o); }
    else sysMail(o, `🏪 ของที่คุณวางขายไว้ครบ 7 วันแล้วยังไม่มีคนซื้อ เก็บกลับเข้ากระเป๋าให้แล้ว: ${what}`);
  }
}
// 📊 which Thai calendar days each player was in town (for the admin stats: active players, retention); last 120 days kept
const dayNum = (t = now()) => Math.floor((t + 7 * 3600e3) / 864e5);
function markSeen(a) {
  if (!a?.login || a.login === '__meta') return;
  const d = dayNum(), L = a.seen || (a.seen = []);
  if (L[L.length - 1] !== d) { L.push(d); if (L.length > 120) L.shift(); a.sd = true; }
}
// 📈 how many real players are online, sampled every 5 minutes, last 14 days (kept with the town data)
let onLog = [];
function onSample() {
  const n = [...online.values()].filter(o => o.login && !hidden(o) && !isAdmin(o)).length, t = now();
  onLog.push([Math.round(t / 1000), n]); const cut = t / 1000 - 14 * 86400; while (onLog.length && onLog[0][0] < cut) onLog.shift(); gdirty();
}
setInterval(() => { try { onSample(); } catch (e) { console.error('onSample', e); } }, 5 * 60e3).unref?.();
function onlineStats() {
  const t7 = now() / 1000 - 7 * 86400, H = Array.from({ length: 24 }, () => ({ s: 0, c: 0, max: 0 })), days = {};
  let top = null;
  for (const [ts, n] of onLog) {
    const bk = new Date(ts * 1000 + 7 * 3600e3), h = bk.getUTCHours(), dk = bk.toISOString().slice(0, 10);
    if (!days[dk] || n > days[dk][0]) days[dk] = [n, h, bk.getUTCMinutes()];
    if (ts < t7) continue;
    H[h].s += n; H[h].c++; H[h].max = Math.max(H[h].max, n);
    if (!top || n > top[0]) top = [n, ts];
  }
  return { avg: H.map(x => x.c ? +(x.s / x.c).toFixed(1) : null), max: H.map(x => x.c ? x.max : null), top, days: Object.entries(days).slice(-14), since: onLog[0]?.[0] || 0 };
}
// 🧭 what players really do each day: every action counted (uses + how many different players), last 14 days, saved with the town.
// a.lastDid = the last thing someone did, so the stats can show what quitters were doing just before they stopped coming.
let useLog = {};   // dayNum -> { key: [uses, [logins]] }
const USE_SKIP = new Set(['pn', 'act', 'p', 'ping', 'look', 'info', 'sealsee', 'fbinfo', 'mailread', 'mailget', 'ledger', 'achsync', 'lbnseen', 'afk', 'hc', 'pushsub', 'storylog', 'stockhist', 'refcode', 'lkv', 'homes', 'show', 'frecs', 'god', 'nbev', 'run', 'cal', 'glink', 'login', 'xtra', 'ev7', 'nb.pwa', 'unstick', 'exit', 'enter', 'pic']);
const stKey = st => { if (st.type === 'exit') return null; const sl = String(st.label || st.type).replace(/\s*#?\d+$/, ''); return st.type === 'door' ? '🚪 เข้า' + sl : `${st.icon || '📍'} ${sl}`; };
function useMark(a, m) {
  if (!a.login || isAdmin(a) || typeof m.t !== 'string') return;
  const st = (m.t === 'act' || m.t === 'enter') && ST[m.st];
  const k = st ? stKey(st) : m.t === 'act' || USE_SKIP.has(m.t) ? null : m.t.slice(0, 20); if (!k) return;
  const d = dayNum(), L = useLog[d] || (useLog[d] = {}), e = L[k] || (L[k] = [0, []]), l = lk(a);
  if (!L.__t) { L.__t = 1; for (const x of Object.keys(useLog)) if (+x < d - 13) delete useLog[x]; }   // a new day: drop the oldest
  e[0]++; if (!e[1].includes(l)) e[1].push(l);
  if (a.lastDid !== k) { a.lastDid = k; a.sd = true; }
}
const USE_N = { gacha: '🎱 ตู้กาชา', chat: '💬 แชท', mail: '✉️ จดหมาย', trade_offer: '🤝 แลกของ', req: '🙋 ขอ/ชวนผู้เล่น', ride: '🛵 ขี่รถ', gang: '🏴 แก๊ง', folks: '🏘️ ชาวเมือง', folktalk: '🏘️ คุยชาวเมือง', folkdo: '🏘️ ทำกิจกรรมชาวเมือง', folkgift: '🎁 ให้ของชาวเมือง', folklove: '💘 จีบชาวเมือง', pay: '💎 เติมเงิน', mission: '📜 ภารกิจ', story: '📖 เนื้อเรื่อง', mayor: '🏛️ นายกเมือง', lotto: '🎟️ หวย', idea: '📘 โพสต์ไลฟ์บุ๊ก', hplace: '🛋️ จัดบ้าน', decor: '🛋️ แต่งบ้าน', yfarm: '🌱 สวนหลังบ้าน', minigame: '🎮 มินิเกม', fair: '🎡 งานวัด', pet: '🐶 สัตว์เลี้ยง', order: '🍱 สั่งอาหาร', taxi: '🚕 เรียกแท็กซี่', call: '📞 โทร', crime: '😈 ล้วง/ทำร้าย', auc: '🔨 ประมูล', donate: '🙏 บริจาค', block: '🔇 บล็อก', report: '🚩 รายงาน', homevisit: '🏡 ไปบ้านเพื่อน', coop: '🤝 เควสต์ร่วม', rb: '🏍️ แข่งรถ', quizans: '❓ ตอบควิซ', resign: '👋 ลาออก', ms: '🎬 ฉากเรื่องราว' };
const USE_NAME = k => USE_N[k] || k;
// every system that could show up, so the ones nobody touched are listed too (houses' own doors are left out: too many)
const USE_ALL = () => [...new Set([...Object.keys(USE_N), ...D.STATIONS.filter(x => x.house === undefined).map(stKey).filter(Boolean)])];
function useStats(W) {
  const today = dayNum(), days = Object.keys(useLog).map(Number).filter(d => d >= today - 6), tot = {};
  for (const d of days) for (const [k, e] of Object.entries(useLog[d])) { if (k === '__t') continue; const t = tot[k] || (tot[k] = [0, new Set()]); t[0] += e[0]; for (const l of e[1]) t[1].add(l); }
  const use = Object.entries(tot).map(([k, [n, u]]) => [USE_NAME(k), u.size, n]).sort((x, y) => y[1] - x[1] || y[2] - x[2]);
  // quitters: played some time in the last 30 days, then nothing for 3+ days
  const Q = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x) && !x.ws && (x.seen || []).some(d => d >= today - 29) && Math.max(...(x.seen || [0])) <= today - 3), last = {};
  for (const x of Q) { const k = USE_NAME(x.lastDid || '?'); last[k] = (last[k] || 0) + 1; }
  const bucket = (f, cuts) => cuts.map(([lo, hi, name]) => [name, Q.filter(x => { const v = f(x); return v >= lo && v <= hi; }).length]);
  const seenK = new Set(Object.keys(tot)), zero = USE_ALL().filter(k => !seenK.has(k)).map(USE_NAME).sort();
  return { days: days.length, use: use.slice(0, 60), zero, quitN: Q.length, quitLast: Object.entries(last).sort((x, y) => y[1] - x[1]).slice(0, 12),
    quitDays: bucket(x => (x.seen || []).length || 1, [[1, 1, 'เล่นวันเดียว'], [2, 3, '2–3 วัน'], [4, 7, '4–7 วัน'], [8, 1e9, '8 วันขึ้นไป']]),
    quitMin: bucket(x => x.playMin || 0, [[0, 9, 'ไม่ถึง 10 นาที'], [10, 29, '10–29 นาที'], [30, 119, '30 นาที–2 ชม.'], [120, 599, '2–10 ชม.'], [600, 1e9, '10 ชม. ขึ้นไป']]),
    quitLv: bucket(x => lvl(x), [[1, 2, 'Lv.1–2'], [3, 5, 'Lv.3–5'], [6, 10, 'Lv.6–10'], [11, 1e9, 'Lv.11+']]) };
}
function adminStats() {
  const today = dayNum(), N = 30, d0 = today - N + 1, idx = d => d - d0;
  const S = { d0, today, newN: Array(N).fill(0), active: Array(N).fill(0), d1: Array(N).fill(null), d7: Array(N).fill(null), thb: Array(N).fill(0), payers: Array(N).fill(0) };
  const r1 = Array(N).fill(0), r7 = Array(N).fill(0);
  let total = 0;
  for (const a of accounts.values()) {
    if (!a.login || a.login === '__meta' || isAdmin(a)) continue;
    total++;
    const cd = dayNum(a.created || 0), seen = new Set(a.seen?.length ? a.seen : [cd]);
    if (!a.seen?.length && a.lastLogin) seen.add(dayNum(Date.parse(a.lastLogin + 'T12:00:00+07:00')));   // players from before tracking: their first and last day only
    for (const d of seen) if (d >= d0 && d <= today) S.active[idx(d)]++;
    if (cd < d0 || cd > today) continue;
    S.newN[idx(cd)]++;
    if (seen.has(cd + 1)) r1[idx(cd)]++;
    if (seen.has(cd + 7)) r7[idx(cd)]++;
  }
  S.retention = {};
  for (const [delay, returns] of [[1, r1], [7, r7]]) {
    const { daily, ...summary } = NBM.retention(S.newN, returns, delay);
    S['d' + delay] = daily;
    S.retention['d' + delay] = summary;
  }
  const payDays = Array.from({ length: N }, () => new Set());
  for (const o of Object.values(payOrders)) if (o.st === 'paid' && o.paidT) { const d = dayNum(o.paidT); if (d >= d0 && d <= today) { S.thb[idx(d)] += o.thb || 0; payDays[idx(d)].add(o.l); } }
  S.payers = payDays.map(x => x.size);
  // 🌱 where newcomers stop: players who joined in the last 30 days, how many finished each starter step; and who never came back
  { const C = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x) && dayNum(x.created || 0) >= d0 && dayNum(x.created || 0) <= today - 1);
    { const Z = [...accounts.values()].filter(sealWho); S.seal = { n: Z.filter(x => x.seal?.t).length, gold: Z.filter(x => x.seal?.t && x.seal.no <= SEAL.GOLD).length, near: Z.filter(x => SEAL.left(x, now())).length }; }
    S.once = C.filter(x => (x.seen?.length || 1) <= 1).length; S.allN = C.length; const Cn = C.filter(x => x.nb); S.nbN = Cn.length; S.nbStep = NB.map((st, i) => Cn.filter(x => (x.nb.p?.[i] || 0) >= st.n).length); S.nbDone = Cn.filter(x => x.nb.done).length; S.nbName = NB.map(st => st.text); }   // only players who got the starter path (added 22/11)
  // 🧭 which systems players actually use: everyone who played in the last 7 days
  { const W = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x) && (x.seen || []).some(d => d >= today - 6));
    const has = f => W.filter(x => { try { return !!f(x); } catch { return false; } }).length;
    S.wN = W.length;
    S.feat = [['มีงานทำ', x => x.career && x.career !== 'none'], ['มีบ้าน', x => x.hown], ['ตกปลาได้', x => Object.keys(x.fishdex || {}).length], ['ปลูกผักในสวน', x => Object.keys(x.ycrops || {}).length],
      ['มีสัตว์เลี้ยง', x => (x.pets || []).length], ['อยู่แก๊ง', x => x.gang], ['แต่งงาน', x => x.spouse], ['สนิทชาวเมือง', x => Object.values(x.folk || {}).some(f => f.p > 0)],
      ['ไปทำบุญวัด', x => x.prayDays], ['มีเพื่อนในโทรศัพท์', x => (x.contacts || []).length], ['เคยเติมเงิน', x => x.paidN]].map(([n, f]) => [n, has(f)]);
    const pm = W.map(x => x.playMin || 0).filter(Boolean).sort((p, q) => p - q); S.playMed = pm.length ? pm[pm.length >> 1] : 0; S.playN = pm.length;
    const dd = W.map(x => (x.seen || []).length).sort((p, q) => p - q); S.daysMed = dd.length ? dd[dd.length >> 1] : 0; }
  const players = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x));
  S.acquisition = ACQ.report(players, payOrders, dayNum, today);
  S.clipStats = ACQ.report(players, payOrders, dayNum, today, true);
  S.firstTen = NBM.firstTen(players, now());
  S.tour = TR.stats(players);   // 📔
  S.next = NX.stats(players);   // 🪧
  S.ftue = NBM.funnel(players, dayNum);   // 🧭 v2 newcomers step by step
  { ecoSup(); const nC = {}, of = [0, 0, 0]; for (const x of players) if ((x.seen || []).some(d => d >= today - 6)) { nC[x.career || 'none'] = (nC[x.career || 'none'] || 0) + 1; if (x.career === 'office') { of[0]++; of[1] += lvl(x); of[2] += jobXp(x.xp?.office || 0).L; } }
    S.eco = ECO.view(econLog, nC, c => D.CAREERS[c]?.name || c, of[0] ? of.map((v, i) => i ? +(v / of[0]).toFixed(1) : v) : null); }
  S.on = onlineStats(); S.use = useStats(); S.total = total; S.online = [...online.values()].filter(o => !hidden(o) && !isAdmin(o)).length;
  return S;
}
// every minute: count real play (moved in the last 2 minutes) and pay the inviter once the friend reaches REF.needMin
function refTick() {
  const t = now(); if (Math.floor(t / 60e3) % 10 === 0) ecoSup();   // (every 10 minutes)
  for (const a of online.values()) {
    markSeen(a); nbDaily(a); gcLetter(a);
    if (t - (a.lastMoveT || 0) < 120e3) { a.playMin = (a.playMin || 0) + 1; a.sd = true; passPt(a); if (a.playMin === 40) offerStarter(a, 'play'); if (a.career && a.career !== 'none' && !isAdmin(a)) ECO.minute(ecoDay(), a.career, lvl(a)); }   // ⏱️ active minutes per career (admin: LC per minute)   // 📊 minutes of real play (for the admin stats) · 🎟️ pass points
    if (!a.refPend || t - (a.lastMoveT || 0) > 120e3) continue;
    a.actMin = (a.actMin || 0) + 1; a.sd = true;
    if (a.actMin < REF.needMin) continue;
    a.refPend = 0;
    const o = accounts.get(a.refBy) || [...accounts.values()].find(x => lk(x) === a.refBy); if (!o) continue;
    o.refPaid = (o.refPaid || 0) + 1; o.sd = true; dirty = true;
    if (o.refPaid <= REF.max) sysMail(o, `🎉 ${a.name} เล่นครบ ${REF.needMin} นาทีแล้ว! รับไข่สัตว์เลี้ยงสุ่ม 1 ใบ และ 💎${REF.gems}`, { eggs: 1, gems: REF.gems });
  }
}
setInterval(() => { try { refTick(); } catch (e) { console.error('refTick', e); } }, 60e3).unref?.();
setInterval(() => { try { listingsTick(); } catch (e) { console.error('listingsTick', e); } }, 60e3).unref?.();
// 🛠️ upgrades that are done come back to the bag; anyone already in a career on 2 Dec gets its starter tool free (once)
function gearTick() {
  for (const a of online.values()) {
    if (!a.inv) continue;
    if (!a.gfree) { a.gfree = 1; a.sd = true;
      for (const [c, t] of Object.entries(a.tools || {})) if (t > 0 && GR.TYPES[c]) addItem(a, GR.id(c, Math.min(3, t)), 1);   // the old shop tiers become bag items
      a.tools = {};
      if (GR.TYPES[a.career] && !GR.hasTool(a, a.career)) { addItem(a, GR.id(a.career, 1), 1); toast(a, `🎁 อัปเดตใหม่: ทุกอาชีพต้องมีอุปกรณ์ · รับ ${GR.TYPES[a.career].icon}${GR.TYPES[a.career].name} +1 ฟรี อัปเกรดได้ที่ 🔨 โรงช่างคราฟ`, '🛠️'); markMe(a); } }
    if (!a.gall) { a.gall = 1; a.sd = true; const n = GR.giveAll(a); if (n) { markMe(a); toast(a, `🎁 ของขวัญ: รับอุปกรณ์เริ่มต้น +1 ครบทุกอาชีพ (${n} ชิ้น) อยู่ในกระเป๋า เปลี่ยนอาชีพได้ทันที!`, '🛠️'); } }
    for (const u of GR.claim(a)) { a.sd = true; markMe(a); toast(a, `🛠️ ${GR.TYPES[u.t].icon}${GR.TYPES[u.t].name} อัปเกรดเป็น +${u.to} เสร็จแล้ว! อยู่ในกระเป๋า`, '🎉'); eqSweep(a); }
  }
}
setInterval(() => { try { gearTick(); } catch (e) { console.error('gearTick', e); } }, 30e3).unref?.();
// ------------------------------------------------------------------ government lottery (phone app 🎫): draws on day 1 of every game month at 16:00 game time
// (= every 2 real hours). A money sink: tickets cost 100 LC, about 45% comes back as prizes. Prizes go out by mail (claim the gift).
const LO = require('./lotto'), LOTTO = LO.LOTTO;   // 🎫 rules: server/lotto.js
let lotto = { cur: '', last: null };
// 🏆 weekly auction (state saved in __meta): a new week sells the lot to the top bid and opens the next one
let auc = null;
// 🏗️ build the town together (D.PROJECTS): one open project, the baht given by each login, the ones already built
let proj = { i: 0, got: 0, by: {}, done: [] };
// 🤝 town co-op goal: one goal a (Thai) day the whole town works toward together, no money needed;
// everyone who chipped in COOP_MIN+ gets a small gift once it is reached (paid on their next action if they were offline)
const CO = require('./coop'), COOP = CO.GOALS, COOP_MIN = CO.MIN, COOP_GEMS = CO.GEMS;   // 🤝 rules: server/coop.js
const RANKS = require('./ranks');   // 🏆 rich / level / career lists
const NLOOK = require('./npclook');
let coop = null, coopSent = 0;
function coopNow() {
  const d = dayKey();
  if (coop && coop.d !== d && !coop.done) paperAdd(`🤝 เป้าหมายเมือง "${COOP[coop.i]?.name}" ไปได้ ${coop.got}/${COOP[coop.i]?.n} ไม่ทันครบ วันนี้ลุยกันใหม่!`, [], coop.d);
  if (!coop || coop.d !== d) { coop = CO.fresh(d); dirty = true; }
  return coop;
}
const coopView = a => { const c = coopNow(), g = COOP[c.i]; return { t: 'coop', ...g, got: Math.min(c.got, g.n), me: a ? c.by[lk(a)] || 0 : 0, min: COOP_MIN, gems: COOP_GEMS, done: c.done ? 1 : 0 }; };
function coopPay(a) {
  const c = coopNow(), k = lk(a); if (!CO.owed(c, k)) return;
  c.paid[k] = 1; a.gems = (a.gems || 0) + COOP_GEMS; markMe(a); toast(a, `🤝 ทั้งเมืองทำ "${COOP[c.i].name}" สำเร็จ! คุณช่วยไป ${c.by[k]} ${COOP[c.i].unit} · ได้ 💎${COOP_GEMS}`, '🤝');
}
function coopEv(a, type, n = 1) {
  if (isAdmin(a)) return; const c = coopNow(), g = COOP[c.i]; coopPay(a);
  const k = lk(a), before = c.got, hit = CO.add(c, k, type, n, now()); if (c.got === before) return; dirty = true;
  if (hit) { paperAdd(`🤝 ทั้งเมืองช่วยกัน${g.name}ครบ ${g.n.toLocaleString()} ${g.unit}`, topOf(c.by)); feed(`🤝 ทั้งเมืองช่วยกัน "${g.name}" ครบ ${g.n.toLocaleString()} ${g.unit} แล้ว! คนที่ช่วย ${COOP_MIN}+ ได้ 💎${COOP_GEMS}`); for (const o of online.values()) coopPay(o); }
}
// ---------------------------------------------------------------- 🌱 first three days · 📰 morning paper · 🏮 night market · 🪑 named benches · 🚌 bus 99
const bkHour = () => new Date(now() + 7 * 3600e3).getUTCHours();
const dayDiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
// 🌱 a new player's first three (Thai) days: come back each day for a bigger gift
const N3 = [{ gems: 5, money: 500 }, { gems: 10, money: 1500 }, { gems: 20, money: 5000 }];
function n3View(a) {
  if (!a.created || isAdmin(a)) return null; const day = dayDiff(dayKey(), dayKeyAt(a.created)); if (day < 0 || day > 2) return null;
  return { t: 'n3', day, got: a.n3 || [], rw: N3 };
}
function n3Claim(a) {
  const v = n3View(a); if (!v || v.got.includes(v.day)) return; const r = N3[v.day];
  a.n3 = [...v.got, v.day]; a.gems = (a.gems || 0) + r.gems; earn(a, r.money, true); joy(a, 5); markMe(a);
  toast(a, `🌱 ของขวัญวันที่ ${v.day + 1}: 💎${r.gems} + ${money(r.money)}${v.day < 2 ? ` · พรุ่งนี้มารับ 💎${N3[v.day + 1].gems} + ${money(N3[v.day + 1].money)}` : ' · ครบ 3 วันแล้ว เก่งมาก!'}`, '🌱');
  send(a, n3View(a));
}
// 📰 the morning paper: yesterday's headlines (logged as they happen) + who is richest + today's birthdays
const PAPER = require('./paper');   // rules: server/paper.js
let paperLogs = {}, paperWho = {}, paperAds = [];
const paperAdd = (text, by, d) => { PAPER.add(paperLogs, paperWho, dayKey(), text, { d, by }); dirty = true; };   // by = the people of the story: they stand in its picture
let paperRich = { d: '', top: [] };
// 🌑 Server-Wide Co-op Event: «เงา 03:17 บุกน้ำพุกลางเมือง» (Auto Wed/Sat 21:00 TH + Admin trigger)
let rift = null, riftLastKey = '';
function riftView() {
  if (!rift || !rift.on) return { t: 'rift', on: 0 };
  const top = Object.values(rift.hits).sort((x, y) => y.dmg - x.dmg).slice(0, 5).map(x => [x.name, x.dmg]);
  return { t: 'rift', on: 1, hp: Math.max(0, rift.hp), maxHp: rift.maxHp, endAt: rift.endAt, n: Object.keys(rift.hits).length, top };
}
function riftBcast() { const v = riftView(); for (const o of online.values()) send(o, v); }
function riftStart(byName) {
  if (rift && rift.on) return false;
  const pop = Math.max(1, [...online.values()].filter(o => !o.guest).length);
  const maxHp = Math.min(6000, Math.max(500, pop * 220));
  rift = { on: 1, hp: maxHp, maxHp, endAt: now() + 10 * 60000, hits: {} };
  feed(`🌑⚡ รอยแยก 03:17 เปิดขึ้นเหนือน้ำพุกลางเมือง! ชาวเมืองทุกคนรีบมารวมพลังส่งแสงปิดรอยแยกภายใน 10 นาที! (${byName ? 'เปิดโดย ' + byName : 'อีเวนต์ประจำสัปดาห์'})`);
  const v = riftView();
  for (const o of online.values()) {
    send(o, v);
    toast(o, '🌑 รอยแยก 03:17 บุกน้ำพุกลางเมือง! แตะปุ่มด้านบนเพื่อช่วยกันปิดรอยแยก!', '🌑', true);
  }
  return true;
}
function riftFinish(won) {
  if (!rift || !rift.on) return;
  const hits = Object.values(rift.hits).sort((x, y) => y.dmg - x.dmg);
  rift.on = 0;
  if (won) {
    const top3 = new Set(hits.slice(0, 3).map(h => h.l));
    let rewarded = 0;
    for (const h of hits) {
      if (h.n < 2) continue;
      const o = accounts.get(h.l); if (!o || o.guest) continue;
      rewarded++;
      const isMvp = top3.has(h.l);
      const pay = 3500 + (isMvp ? 5000 : 0), gm = 10 + (isMvp ? 15 : 0);
      credit(o, pay); o.gems = (o.gems || 0) + gm; joy(o, 15);
      if (o.s2 && typeof o.s2 === 'object') o.s2.shards = (o.s2.shards || 0) + 1;
      o.sd = true; markMe(o);
      if (o.ws) toast(o, `🌅 ปิดรอยแยก 03:17 สำเร็จ! ${isMvp ? '🏆 MVP! ' : ''}รับ ${money(pay)} + 💎${gm}${o.s2 ? ' + 🧩1' : ''}`, '🌅', true);
    }
    const mvpNames = hits.slice(0, 3).map(h => h.name).join(', ') || '-';
    const msg = `🌅 ชาวเมือง ${rewarded} คนร่วมแรงปิดรอยแยก 03:17 สำเร็จ! MVP: ${mvpNames}`;
    feed(msg); paperAdd(msg, hits.slice(0, 2).map(h => h.l)); dirty = true;
  } else {
    feed('🌑 หมดเวลา! รอยแยก 03:17 ค่อยๆ จางหายไปเอง... รอบหน้ามารวมพลังกันใหม่นะชาวเมือง!');
  }
  riftBcast();
}
// 📅 big town events never overlap: one waits (up to its 30-min window) while another runs or the 20:00 fishing cup is about to start
function evBusy(me) {
  const th = new Date(now() + 7 * 3600e3), mins = th.getUTCHours() * 60 + th.getUTCMinutes(), cup = FC.hour * 60;
  return !!(fc || rift?.on && me !== 'rift' || zn && me !== 'zn' || ww && me !== 'ww' || cu && me !== 'cu' || me !== 'rift' && mins >= cup - 8 && mins < cup);
}
function riftTick() {
  if (rift && rift.on && now() >= rift.endAt) return riftFinish(false);
  if (!rift || !rift.on) {
    const dt = new Date(now() + 7 * 3600000), dow = dt.getUTCDay(), h = dt.getUTCHours(), m = dt.getUTCMinutes();
    const key = dayKey() + '_21';
    if ((dow === 3 || dow === 6) && h === 21 && m < 30 && riftLastKey !== key && !evBusy('rift')) {
      riftLastKey = key; dirty = true;
      riftStart('');
    }
  }
}
const paperSeen = l => { if (l.startsWith('npc:')) { const f = FOLK_DEF[l.slice(4)]; return f ? { n: f.name.replace(/\s*\(.*$/, ''), g: f.g, lk: NLOOK.vary({ ...f.look }, f.id + f.name, f.g, f.name), of: npcs.find(x => x.fid === f.id)?.of || '' } : null; } const o = accounts.get(l); return o && !o.ban ? { n: o.name, g: o.gender, lk: o.look, of: outfitOf(o) } : null; };
function paperView() {
  const d = dayKey();
  if (paperRich.d !== d) paperRich = { d, top: [...accounts.values()].filter(o => !isAdmin(o) && !o.ban).map(o => [o.name, Math.round((o.money || 0) + (o.bank || 0)), lk(o)]).sort((p, q) => q[1] - p[1]).slice(0, 3) };
  return PAPER.view({ logs: paperLogs, who: paperWho, ads: paperAds, today: d, rich: paperRich.top, seen: paperSeen, bday: Object.values(FOLK_DEF).filter(folkBday).map(def => def.name.replace(/\s*\(.*$/, '')) });
}
// 🏮 night market at the square, 12:00–13:00 and 21:00–22:00 Thai time (stock refills each round): a few things in limited stock for the whole town + a lucky bag
const NM = { wins: [[12, 13], [21, 22]], near: 9, bag: 3000, bagMax: 3,
  items: [{ id: 'petegg', price: 25000, n: 3 }, { id: 'gshard', price: 8000, n: 8 }, { id: 'crystal', price: 600, n: 20 }, { id: 'amulet', price: 999, n: 15 }] };
let nm = { d: '', left: {} };
const nmWin = () => { const h = bkHour(); return NM.wins.findIndex(([f, t]) => h >= f && h < t); };
const nmOpen = () => nmWin() >= 0;
const nmNext = () => { const h = bkHour(); return NM.wins.find(([f, t]) => h < t) || NM.wins[0]; };
function nmNow() { const d = dayKey() + ':' + nmWin(); if (nm.d !== d) { nm = { d, left: Object.fromEntries(NM.items.map(x => [x.id, x.n])) }; dirty = true; } return nm; }
const nmView = a => ({ t: 'nm', open: nmOpen() ? 1 : 0, from: nmNext()[0], to: nmNext()[1], hrs: NM.wins.map(([f, t]) => `${f}:00–${t}:00`).join(' และ '), items: NM.items.map(x => ({ ...x, left: nmNow().left[x.id] || 0 })), bag: NM.bag, bagLeft: Math.max(0, NM.bagMax - (a.nmBag?.d === dayKey() ? a.nmBag.n : 0)) });
function nmOp(a, m) {
  if (m.op === 'view' || !nmOpen()) return send(a, nmView(a));
  const sq = ST.square; if (!sq || areaId(a) !== sq.area || dist(a, sq) > NM.near) return toast(a, '🏮 ต้องมาที่ตลาดนัดหน้าศาลาประชาคมก่อน', '🏮', false);
  const n = nmNow();
  if (m.op === 'buy') {
    const it = NM.items.find(x => x.id === m.id); if (!it) return;
    if (!(n.left[it.id] > 0)) return toast(a, 'หมดแล้ว! พรุ่งนี้มาไวๆ นะ', '🏮', false);
    if (!pay(a, it.price)) return;
    n.left[it.id]--; addItem(a, it.id, 1); markMe(a); dirty = true; ledSweep(a, '🏮 ตลาดนัดกลางคืน');
    const I = D.ITEMS[it.id]; toast(a, `🏮 ได้ ${I.icon}${I.name} แล้ว`, '🏮');
    if (it.id === 'petegg') { feed(`🏮 ${a.name} คว้า${I.icon}${I.name}ที่ตลาดนัดได้! เหลืออีก ${n.left[it.id]} ใบ`); paperAdd(`🏮 ${a.name} ได้${I.name}จากตลาดนัดกลางคืน`, [lk(a)]); }
  } else if (m.op === 'bag') {
    const b = a.nmBag?.d === dayKey() ? a.nmBag : (a.nmBag = { d: dayKey(), n: 0 }); if (b.n >= NM.bagMax) return toast(a, `ถุงสุ่มซื้อได้คืนละ ${NM.bagMax} ถุง`, '🎁', false);
    if (!pay(a, NM.bag)) return; b.n++;
    const r = Math.random(), got = r < .03 ? ['petegg', 1] : r < .15 ? ['gshard', 1] : r < .45 ? ['crystal', 4] : [pick(['amulet', 'umbrella', 'choco', 'malai']), 3];
    addItem(a, got[0], got[1]); markMe(a); ledSweep(a, '🏮 ถุงสุ่มตลาดนัด'); const I = D.ITEMS[got[0]];
    toast(a, `🎁 ถุงสุ่มได้ ${I.icon}${I.name} x${got[1]}!`, '🎁'); if (got[0] === 'petegg') feed(`🎁 ${a.name} เปิดถุงสุ่มตลาดนัดได้${I.icon}${I.name}!! โชคดีสุดๆ`);
  }
  send(a, nmView(a));
}
let nmWas = false;
setInterval(() => { try { const o = nmOpen(); if (o && !nmWas) { nmNow(); feed(`🏮 ตลาดนัดเปิดแล้วที่หน้าศาลาประชาคม! ของมีจำกัด ถึง ${nmNext()[1]}:00 น.`); for (const p of online.values()) send(p, nmView(p)); } else if (!o && nmWas) for (const p of online.values()) send(p, nmView(p)); nmWas = o; } catch (e) { console.error('nm', e); } }, 20000).unref?.();
// 🪑 put your name on one of the town's benches for 30 days (only a few exist): status that drains money out of town
const SPON = { price: 250000, days: 30, slots: D.STATIONS.filter(st => st.area === 'town' && st.label === 'ม้านั่ง').reduce((L, st) => {   // the town's benches (two seats each = one slot)
  const b = L.find(q => Math.abs(q.y - st.y) < .3 && Math.abs(q.x - st.x) < 1.4); if (b) b.x = (b.x + st.x) / 2; else L.push({ x: st.x, y: st.y }); return L; }, []).slice(0, 12) };   // only 12: scarce on purpose
let spon = {};   // slot index -> { n, login, until }
const sponList = () => SPON.slots.map((s, i) => { const o = spon[i] && spon[i].until > now() ? spon[i] : null; return { ...s, i, n: o?.n || '', until: o?.until || 0 }; });
const sponView = a => ({ t: 'spon', price: SPON.price, days: SPON.days, list: sponList(), mine: a ? sponList().find(s => spon[s.i]?.login === lk(a) && s.until)?.i ?? -1 : -1 });
function sponOp(a, m) {
  if (m.op !== 'buy') return send(a, sponView(a));
  const i = +m.i, s = SPON.slots[i]; if (!s) return; const cur = spon[i] && spon[i].until > now() ? spon[i] : null;
  if (cur && cur.login !== lk(a)) return toast(a, `ม้านั่งตัวนี้เป็นของ ${cur.n} อยู่`, '🪑', false);
  if (!cur && sponList().some(x => x.until && spon[x.i].login === lk(a))) return toast(a, 'มีม้านั่งชื่อคุณอยู่แล้ว 1 ตัว (ต่ออายุตัวเดิมได้)', '🪑', false);
  if (godInf(a)) return toast(a, 'แอดมินซื้อป้ายชื่อไม่ได้', '🪑', false);
  if (!pay(a, SPON.price)) return;
  spon[i] = { n: a.name, login: lk(a), until: Math.max(now(), cur?.until || 0) + SPON.days * 864e5 }; dirty = true; ledSweep(a, '🪑 ป้ายชื่อม้านั่ง'); markMe(a);
  toast(a, `🪑 ม้านั่งนี้มีชื่อ "${a.name}" แล้ว อีก ${SPON.days} วัน`, '🪑'); if (!cur) { feed(`🪑 ${a.name} จองม้านั่งในเมืองเป็นชื่อตัวเองแล้ว!`); paperAdd(`🪑 ม้านั่งตัวใหม่ในเมืองติดป้ายชื่อ "${a.name}"`, [lk(a)]); }
  for (const o of online.values()) send(o, sponView(o));
}
// 🚌 bus 99 comes back: every evening at a random time (20:00–22:55 Thai time), but each player may ride once a week (key = the week) it waits at the memorial for 10 minutes; the town hears about it 10 minutes before
const BUS99 = { x: 73, y: 76.9, mins: 10, warn: 10, gems: 10, seats: 12, fullGems: 100 };   // each ride: talk to one passenger you haven't met → their ticket (a.bus99 = seat numbers)
function ghostWin(t = now()) {
  const bk = t + 7 * 3600e3, day = Math.floor(bk / 864e5), mon = day - ((day + 3) % 7);   // Monday (Thai) of this week
  let h = day * 2654435761 >>> 0; h = (h ^ (h >>> 13)) >>> 0; const mm = 20 * 60 + (h >>> 3) % 175;
  const start = day * 864e5 + mm * 60e3 - 7 * 3600e3; return { start, end: start + BUS99.mins * 60e3, key: String(mon), day: String(day) };
}
const ghostOn = () => { const w = ghostWin(); return now() >= w.start && now() < w.end ? w : null; };
const ghostView = a => { const w = ghostOn(); return { t: 'ghost', on: w ? 1 : 0, x: BUS99.x, y: BUS99.y, until: w ? w.end : 0, mine: a?.bus99 || [] }; };
function ghostBoard(a) {
  const w = ghostOn(); if (!w) return toast(a, 'รถเมล์ไปแล้ว... หรือว่ามันไม่เคยมาจริงๆ?', '🚌', false);
  if (areaId(a) !== 'town' || dist(a, BUS99) > 4) return toast(a, '🚌 ต้องไปยืนที่ป้ายหน้าวัดก่อน', '🚌', false);
  if (a.ghostGot === w.key) return toast(a, 'สัปดาห์นี้คุณขึ้นรถสาย 99 ไปแล้ว รอสัปดาห์หน้านะ (เริ่มนับใหม่ทุกวันจันทร์)', '🚌', false);
  a.ghostGot = w.key; a.gems = (a.gems || 0) + BUS99.gems; addItem(a, 'amulet', 1); joy(a, 10);
  const got = a.bus99 = Array.isArray(a.bus99) ? a.bus99 : [], miss = [...Array(BUS99.seats).keys()].filter(i => !got.includes(i));
  const seat = miss.length ? pick(miss) : Math.floor(Math.random() * BUS99.seats), isNew = miss.length > 0;
  if (isNew) { got.push(seat); stat(a, 'bus99', got.length, true); }
  const full = isNew && got.length === BUS99.seats;
  if (full) { a.gems += BUS99.fullGems; if (!(a.outfits || []).includes('bus99')) { a.outfits = [...(a.outfits || []), 'bus99']; a.outfit = 'bus99'; sendRoster(); } feed(`🎫 ${a.name} สะสมตั๋วรถเมล์สาย 99 ครบทั้ง 12 ใบ! ผู้โดยสารทุกคนจำชื่อเขาได้แล้ว`); }
  markMe(a);
  send(a, { t: 'ghostride', gems: BUS99.gems, seat, isNew: isNew ? 1 : 0, full: full ? BUS99.fullGems : 0, mine: got }); paperAdd(`🚌 ${a.name} ขึ้นรถเมล์สาย 99 ในคืนที่มันกลับมา`, [lk(a)]);
}
let ghostWas = false, ghostWarned = '';
setInterval(() => { try { const w = ghostWin(), t = now(); if (t >= w.start - BUS99.warn * 60e3 && t < w.start && ghostWarned !== w.day) { ghostWarned = w.day; feed(`🚌 ได้ยินเสียงรถเมล์สาย 99 แว่วมาไกลๆ... อีก ${BUS99.warn} นาทีมันจะจอดหน้าวัด`); for (const p of online.values()) toast(p, `🚌 รถเมล์สาย 99 จะมาที่ป้ายหน้าวัดในอีก ${BUS99.warn} นาที!`, '🚌'); }
  const o = !!ghostOn(); if (o !== ghostWas) { ghostWas = o; if (o) feed(`🚌👻 มีคนเห็นรถเมล์สาย 99 จอดอยู่หน้าวัด!! อยู่แค่ ${BUS99.mins} นาที รีบไป!`); for (const p of online.values()) send(p, ghostView(p)); } } catch (e) { console.error('ghost', e); } }, 10000).unref?.();
function xtraSend(a) { const n = n3View(a); if (n) send(a, n); send(a, paperView()); if (rift?.on) send(a, riftView()); send(a, distView()); send(a, hqView()); send(a, nmView(a)); send(a, sponView(a)); send(a, ghostView(a)); }
setInterval(() => { try { const c = coopNow(), v = c.got + ':' + c.done; if (v === coopSent) return; coopSent = v; for (const o of online.values()) send(o, coopView(o)); } catch (e) { console.error('coop', e); } }, 4000).unref?.();
const topOf = by => Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 2).map(x => x[0]);   // the two who gave the most: they are in the paper's picture
const projTop = (by, n = 10) => Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, n).map(([l, v]) => [accounts.get(l)?.name || l, v]);
function projView(a) {
  const P = D.PROJECTS[proj.i];
  return { t: 'proj', cur: P ? { id: P.id, name: P.name, icon: P.icon, desc: P.desc, goal: P.goal, got: proj.got } : null, n: proj.i, total: D.PROJECTS.length,
    use: proj.done.filter(d => PROJ_USE[d.id]).map(d => ({ id: d.id, label: PROJ_USE[d.id].label, used: !PROJ_USE[d.id].many && a.projUse?.d === dayKey() && a.projUse.used.includes(d.id) ? 1 : 0 })),
    top: projTop(proj.by), sum: a.stats?.built || 0, done: proj.done.map(d => ({ id: d.id, name: D.PROJECTS.find(x => x.id === d.id)?.name || d.id, icon: D.PROJECTS.find(x => x.id === d.id)?.icon || '🏗️', t: d.t, top: d.top })) };
}
const projBuilt = id => proj.done.some(d => d.id === id);
// put a finished project on the map: its base turns solid, the bridge's water turns into a walkway; returns the changed tiles
function projPlace(id) {
  const P = D.PROJ_PLACE[id], ch = []; if (!P) return ch;
  for (const [x0, y0, x1, y1] of P.solid || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!'wBT#'.includes(D.TILES[y][x]) && D.setTile(x, y, 'o')) ch.push([x, y, 'o']);
  if (P.hide) { const [x0, y0, x1, y1] = P.hide; for (let i = D.STATIONS.length - 1; i >= 0; i--) { const t = D.STATIONS[i]; if (t.area === 'town' && t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1) { delete ST[t.id]; D.STATIONS.splice(i, 1); } } }   // the bench it replaces: no more sitting there
  for (const [x0, y0, x1, y1] of P.walk || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (D.TILES[y][x] === 'w' && D.setTile(x, y, 'p')) ch.push([x, y, 'p']);
  return ch;
}
// what each finished building does (once a day each, except the paid Ferris wheel)
const PROJ_USE = {
  memorial: { label: '💐 วางพวงมาลัยที่อนุสรณ์', need: 'malai' },
  bridge13: { label: '🌉 เดินเล่นบนสะพานใหม่' },
  wheel: { label: '🎡 ขึ้นชิงช้าสวรรค์ (500 LC)', cost: 500, many: 1 },
  clock: { label: '🔔 ตีระฆังหอนาฬิกา' },
};
function projUse(a, m) {
  const id = String(m.id || ''), U = PROJ_USE[id]; if (!U || !projBuilt(id)) return;
  const box = ST.proj_box; if (!box || areaId(a) !== box.area || dist(a, box) > 3.5) return toast(a, 'ต้องมาที่ลานหน้าน้ำพุก่อน', '🏗️', false);
  const d = dayKey(), u = a.projUse?.d === d ? a.projUse : (a.projUse = { d, used: [] });
  if (!U.many && u.used.includes(id)) return toast(a, 'วันนี้ทำไปแล้ว พรุ่งนี้มาใหม่นะ', '🏗️', false);
  if (U.need && !(a.inv[U.need] > 0)) return toast(a, `ต้องมี ${D.ITEMS[U.need].icon}${D.ITEMS[U.need].name} 1 พวง (ซื้อได้แถววัด/ตลาด)`, '💐', false);
  if (U.cost && !pay(a, U.cost)) return;
  if (U.need) addItem(a, U.need, -1);
  if (!U.many) u.used.push(id); a.sd = true;
  if (id === 'memorial') {   // remember the passengers: a blessing, and the ones who came on that bus feel it
    a.bless = Math.max(a.bless || 0, now()) + 30 * 60000; joy(a, 10);
    for (const f of ['joe', 'choei', 'd_guide', 'd_fortune']) if (FOLK_DEF[f]) folkOf(a, f).p += 1;
    toast(a, '💐 วางพวงมาลัยที่อนุสรณ์แล้ว · ได้รับพร 30 นาที (รายได้ +5%) · ความสุข +10 · ผู้โดยสารสาย 99 ทุกคนสนิทกับคุณขึ้น +1', '🚌');
  } else if (id === 'bridge13') {
    const e = 25; enLog(a, Math.min(eCap(a), a.energy + e) - a.energy, 'เดินเล่นบนสะพาน'); a.energy = Math.min(eCap(a), a.energy + e); joy(a, 8);
    toast(a, '🌉 เดินเล่นบนสะพานใหม่ ลมเย็นสบาย · พลังงาน +25 · ความสุข +8 (และทั้งเมืองตกปลาหายากได้ง่ายขึ้นตลอดไป)', '🌉');
  } else if (id === 'wheel') {
    joy(a, 30); a.health = Math.min(hCap(a), a.health + 10); stat(a, 'rides');
    const mates = [...online.values()].filter(o => o !== a && areaId(o) === areaId(a) && dist(o, a) < 4).length;
    toast(a, `🎡 ขึ้นชิงช้าสวรรค์ เห็นทั้งเมืองจากด้านบน! ความสุข +30 · สุขภาพ +10${mates ? ` · ขึ้นกับเพื่อน ${mates} คน สนุกกว่าเดิม` : ''}`, '🎡');
    if (mates) joy(a, 10);
  } else if (id === 'clock') {
    a.gems = (a.gems || 0) + 2; joy(a, 5);
    for (const o of online.values()) if (o !== a) joy(o, 2);
    feed(`🔔 ${a.name} ตีระฆังหอนาฬิกา ตง~ ทั้งเมืองได้ยิน`);
    toast(a, '🔔 ตง~~ ตีระฆังหอนาฬิกา · ได้ 💎2 · คนในเมืองทุกคนได้ยินและอารมณ์ดีขึ้น', '🕰️');
  }
  markMe(a); send(a, projView(a));
}
function projGive(a, m) {
  const P = D.PROJECTS[proj.i]; if (!P) return toast(a, 'เมืองสร้างครบทุกโปรเจกต์แล้ว ขอบคุณทุกคน!', '🏗️', false);
  const box = ST.proj_box; if (!box || areaId(a) !== box.area || dist(a, box) > 3.5) return toast(a, 'ต้องมาลงขันที่กล่องระดมทุนหน้าน้ำพุ', '🏗️', false);
  if (godInf(a)) return toast(a, 'แอดมินเงินไม่จำกัด ร่วมลงขันไม่ได้ (ไม่งั้นสร้างเสร็จทันที)', '🏗️', false);
  if (!cd(a, 'proj', 1000, true)) return;
  const amt = Number.isFinite(+m.amt) ? Math.floor(+m.amt) : 0; if (amt < 1000 || amt > 1e12) return toast(a, 'ลงขันขั้นต่ำ 1,000 LC', '🏗️', false);
  if (!pay(a, amt)) return;
  const before = proj.got / P.goal; proj.got += amt; proj.by[lk(a)] = (proj.by[lk(a)] || 0) + amt; dirty = true;
  stat(a, 'built', amt); joy(a, Math.min(15, 3 + Math.floor(amt / 100000)));
  toast(a, `🏗️ ลงขัน ${money(amt)} ให้ "${P.name}" แล้ว · รวมของคุณ ${money(proj.by[lk(a)])}`, '🏗️');
  if (amt >= 1000000) feed(`🏗️ ${a.name} ลงขัน ${money(amt)} สร้าง${P.name}!`);
  const after = proj.got / P.goal;
  for (const q of [.25, .5, .75]) if (before < q && after >= q && after < 1) feed(`🏗️ ${P.icon} ${P.name} สร้างไปแล้ว ${q * 100}%! มาช่วยกันลงขันที่หน้าน้ำพุ`);
  if (proj.got >= P.goal) {   // built! the plaque keeps the top three; the extra money goes to the next project
    const top = projTop(proj.by, 3).map(x => x[0]);
    paperAdd(`🏗️ ทั้งเมืองช่วยกันสร้าง${P.name}เสร็จแล้ว!`, topOf(proj.by)); proj.done.push({ id: P.id, t: now(), top }); proj.got -= P.goal; proj.by = {}; proj.i++;
    feed(`🎉 ${P.icon} ${P.name} สร้างเสร็จแล้ว! ขอบคุณทุกคน · ผู้ให้มากที่สุด: ${top.join(', ')}`);
    const tiles = projPlace(P.id);   // it appears in town right away, for everyone
    for (const o of online.values()) { toast(o, `🎉 ${P.icon} ${P.name} สร้างเสร็จแล้ว! ทั้งเมืองช่วยกันสำเร็จ`, '🎉'); joy(o, 10); if (tiles.length) send(o, { t: 'tiles', set: tiles }); if (o !== a) send(o, projView(o)); }
  }
  send(a, projView(a));
}
const aucEnds = () => Date.parse(weekKey() + 'T00:00:00+07:00') + 7 * 864e5;
const aucView = a => { const f = auc?.lot && D.FURNITURE[auc.lot]; return { t: 'auc', lot: auc?.lot || null, name: f?.name || '', spr: f?.spr || '', comfort: f?.comfort || 0, bid: auc?.bid || 0, by: auc?.name || null, min: auc ? AU.next(auc) : AU.MIN, mine: !!auc?.by && auc.by === lk(a), ends: aucEnds() }; };
function wkAucTick() {
  const r = AU.roll(auc, weekKey(), D.AUC_LOTS); if (r.state === auc) return;
  auc = r.state; dirty = true;
  const e = r.ended, o = e && accounts.get(e.login), f = e && D.FURNITURE[e.lot]; if (!o || !f) return;
  if (o.hown) o.furniture = [...(o.furniture || []), e.lot]; else o.keep = [...(o.keep || []), e.lot];
  o.sd = true; if (o.ws) markMe(o);
  sysMail(o, `🏆 ยินดีด้วย! คุณชนะการประมูล ${f.name} ด้วยราคา ${money(e.bid)} ของชิ้นนี้มีชิ้นเดียวในเมือง${o.hown ? ' ส่งไปที่บ้านแล้ว' : ' เก็บไว้ให้ก่อน มีบ้านเมื่อไหร่วางได้เลย'}`);
  feed(`🏆 ${e.name} ชนะการประมูล ${f.name} ด้วยราคา ${money(e.bid)}!`);
}
setInterval(() => { try { wkAucTick(); } catch (e) { console.error('wkAucTick', e); } }, 60e3).unref?.();
// 💞 closeness and weddings. Closeness grows for two friends (each has the other's number) who are near each other online.
// One wedding at a time: the proposer's ring is used when the other says yes; both must reach the arch in the temple in 15 min.
let wed = null;
const WED = { come: 15 * 60e3, rite: 60e3, ask: 120e3 };
const wedView = a => ({ t: 'wedinfo', rings: D.RINGS, ring: a.ring || null, need: MR.BOND_NEED, day: MR.BOND_DAY,
  spouse: a.spouse ? { name: a.spouse.name, ring: a.spouse.ring, since: a.spouse.since, lp: a.spouse.lp || 0, f: faceOf(accounts.get(a.spouse.login)), id: accounts.get(a.spouse.login)?.ws ? accounts.get(a.spouse.login).id : 0, book: MR.familyBook(a, accounts.get(a.spouse.login), dayKey()), on: !!accounts.get(a.spouse.login)?.ws, tier: MR.tier(a.spouse.lp || 0), wn: a.spouse.wl?.w === weekKey() ? a.spouse.wl.n : 0, today: a.spouse.ld === dayKey() ? a.spouse.ln : 0, near: spouseNear(a) } : null,
  top: coupleTop(), loveDay: MR.LOVE_DAY, tiers: MR.TIERS, end: aucEnds(),
  list: (a.contacts || []).map(c => byPhone.get(c.p)).filter(b => b && b !== a && friendOf(b, a)).map(b => [b, MR.bond(a, b)]).sort((x, y) => y[1] - x[1]).slice(0, 20).map(([b, v]) => ({ id: b.ws ? b.id : 0, n: b.name, v, mut: 1, sp: b.spouse ? 1 : 0, f: faceOf(b) })),
  wed: wed ? { an: wed.an, bn: wed.bn, fa: faceOf(accounts.get(wed.a)), fb: faceOf(accounts.get(wed.b)), began: wed.began, until: wed.until, me: wed.a === lk(a) || wed.b === lk(a) ? 1 : 0 } : null });
// 🗝️ treasure cave: the run lives on the account (a.dg) so a reconnect picks it up again
const DGC = D.DUNGEON;
const dgLeft = a => DGC.perDay - (a.dgd?.d === dayKey() ? a.dgd.n : 0);
let dgTopC = { t: 0, v: [] };   // the rankings scan every account: recount at most every 30 s
function dgTop(wk = weekKey()) { if (now() - dgTopC.t < 30e3) return dgTopC.v; dgTopC = { t: now(), v: dgTopRaw(wk) }; return dgTopC.v; }
function dgTopRaw(wk) { return [...accounts.values()].filter(a => a.dgw?.w === wk && a.dgw.f > 0).sort((x, y) => y.dgw.f - x.dgw.f).slice(0, 5).map(a => ({ n: a.name, f: a.dgw.f })); }
const dgView = a => ({ t: 'dg', g: a.dg ? DG.view(a.dg) : null, res: a.dgRes || null, left: dgLeft(a), torch: a.dgTorch || 0, coin: a.dgc || 0, pot: a.dgPot || 0, charm: a.dgCharm || 0,
  best: a.dgBest || 0, top: dgTop(), furn: Object.entries(D.FURNITURE).filter(([, f]) => f.dgc).map(([k, f]) => ({ k, n: f.name, spr: f.spr, c: f.dgc, has: furnOf(a).includes(k) })), ticket: DGC.ticket, perDay: DGC.perDay, shop: DGC.shop, relics: DG.RELICS, hint: DG.HINT, prize: DGC.prize });
function dgFinish(a) {
  const g = a.dg, p = DG.payout(g), fl = g.f - 1;   // the deepest floor cleared, the same whether you left or died
  if (p.money) { a.ledCtx = '🗝️ ถ้ำสมบัติ'; earn(a, p.money, true); a.ledCtx = null; }
  if (p.shard) addItem(a, 'gshard', p.shard); if (p.crystal) addItem(a, 'crystal', p.crystal); if (p.coin) a.dgc = (a.dgc || 0) + p.coin;
  a.dgBest = Math.max(a.dgBest || 0, fl); const wk = weekKey();
  if (a.dgw?.w !== wk) { dgTick(); a.dgw = { w: wk, f: 0 }; } a.dgw.f = Math.max(a.dgw.f, fl);   // pay last week first: a run ending in its first minute must not wipe a prize
  a.dgRes = { over: g.over, f: fl, ...p }; a.dg = null; a.sd = true; dirty = true; joy(a, 6); stat(a, 'dungeon'); markMe(a);
  if (fl >= 10) feed(`🗝️ ${a.name} ลงถ้ำสมบัติลึกถึงชั้น ${fl}!${g.over === 'out' ? ` ขนสมบัติออกมาได้ ${money(p.money)}` : ''}`);
}
function dgTick() {                            // 🗝️ a finished week: the 3 deepest divers get gems, #1 the title for 7 days
  const wins = DG.weekly([...accounts.values()].filter(a => a.dgw), weekKey()); if (!wins.length) return; dirty = true;
  for (const x of wins) {
    x.a.sd = true; sysMail(x.a, `🗝️ ยินดีด้วย! คุณลงถ้ำสมบัติลึกเป็นอันดับ ${x.rank} ของสัปดาห์ (ชั้น ${x.f})${x.rank === 1 ? '\nได้ฉายา 🗝️ นักล่าสมบัติ 7 วัน' : ''}`, { gems: DGC.prize[x.rank - 1] });
    if (x.rank === 1) { x.a.dgKing = now() + 7 * 864e5; if (x.a.ws) markMe(x.a); feed(`🗝️ นักล่าสมบัติประจำสัปดาห์: ${x.a.name} (ชั้น ${x.f})!`); sendRoster(); }
  }
}
setInterval(() => { try { dgTick(); } catch (e) { console.error('dgTick', e); } }, 60e3).unref?.();
function cfTick() {                            // 👨‍🍳 a finished week: the 3 chefs with the most ⭐ get gems, #1 the title for 7 days
  const wins = CHEF.weekly([...accounts.values()].filter(a => a.kst && !isAdmin(a)), weekKey()); if (!wins.length) return; dirty = true;
  for (const x of wins) {
    x.a.sd = true; sysMail(x.a, `👨‍🍳 ยินดีด้วย! คุณได้ดาวในครัวมากเป็นอันดับ ${x.rank} ของสัปดาห์ (${x.s} ⭐)${x.rank === 1 ? '\nได้ฉายา 👨‍🍳 เชฟประจำสัปดาห์ 7 วัน' : ''}`, { gems: CHEF.PRIZE[x.rank - 1] });
    if (x.rank === 1) { x.a.cfKing = now() + 7 * 864e5; if (x.a.ws) markMe(x.a); feed(`👨‍🍳 เชฟประจำสัปดาห์: ${x.a.name} (${x.s} ⭐)!`); sendRoster(); }
  }
}
setInterval(() => { try { cfTick(); } catch (e) { console.error('cfTick', e); } }, 60e3).unref?.();
function phTick() {                            // 📸 a finished week: the 3 photographers with the most ⭐ get gems, #1 the title for 7 days
  const wins = PHOTO.weekly([...accounts.values()].filter(a => a.phst && !isAdmin(a)), weekKey()); if (!wins.length) return; dirty = true;
  for (const x of wins) {
    x.a.sd = true; sysMail(x.a, `📸 ยินดีด้วย! คุณได้ดาวถ่ายรูปมากเป็นอันดับ ${x.rank} ของสัปดาห์ (${x.s} ⭐)${x.rank === 1 ? '\nได้ฉายา 📸 ช่างภาพประจำสัปดาห์ 7 วัน' : ''}`, { gems: PHOTO.PRIZE[x.rank - 1] });
    if (x.rank === 1) { x.a.phKing = now() + 7 * 864e5; if (x.a.ws) markMe(x.a); feed(`📸 ช่างภาพประจำสัปดาห์: ${x.a.name} (${x.s} ⭐)!`); sendRoster(); }
  }
}
setInterval(() => { try { phTick(); } catch (e) { console.error('phTick', e); } }, 60e3).unref?.();
// 💰 the rich list pays out every week (Monday 00:00): the top 10 on the board get gems by mail, #1 also the title for 7 days.
// The board is the one players see (AI rivals keep their places but get nothing). richWk = the week already paid (saved in __meta).
const RICH = { gems: [100, 60, 40, 15, 15, 15, 15, 15, 15, 15] };
let richWk = '', plazaStatues = null;
const richBoard = () => [...accounts.values()].filter(a => !isAdmin(a)).map(a => ({ a, w: worth(a) })).sort((x, y) => y.w - x.w).slice(0, RICH.gems.length);
function richTick() {
  const wk = weekKey(); if (!richWk) { richWk = wk; gdirty(); return; } if (richWk === wk) return;
  richWk = wk; gdirty(); dirty = true;
  richBoard().forEach(({ a, w }, i) => {
    if (!a) return;
    a.sd = true; sysMail(a, `💰 ยินดีด้วย! สัปดาห์ที่แล้วคุณติดอันดับเศรษฐีที่ ${i + 1} ของเมือง (ทรัพย์สิน ${money(Math.round(w))})${i === 0 ? '\nได้ฉายา 💰 เศรษฐีอันดับ 1 ของเมือง 7 วัน' : ''}\nขอบคุณที่ปั้นเมืองไปด้วยกันนะ 🙏`, { gems: RICH.gems[i] });
    if (i === 0) { a.richKing = now() + 7 * 864e5; if (a.ws) markMe(a); feed(`💰 เศรษฐีอันดับ 1 ประจำสัปดาห์: ${a.name}!`); sendRoster(); }
  });
}
setInterval(() => { try { richTick(); } catch (e) { console.error('richTick', e); } }, 60e3).unref?.();
function spouseNear(a) { const o = a.spouse && accounts.get(a.spouse.login); return !!(o?.ws && a.ws && o.spouse?.login === lk(a) && areaId(o) === areaId(a) && Math.hypot(o.x - a.x, o.y - a.y) <= 6); }
let cpTopC = { t: 0, v: [] };
function coupleTop(wk = weekKey()) { if (now() - cpTopC.t < 30e3) return cpTopC.v; cpTopC = { t: now(), v: coupleTopRaw(wk) }; return cpTopC.v; }
function coupleTopRaw(wk) {          // this week's couples by love gained, each pair once
  const seen = new Set(), out = [];
  for (const a of accounts.values()) { const s = a.spouse; if (!s || s.wl?.w !== wk || !s.wl.n) continue; const k = [lk(a), s.login].sort().join('|'); if (seen.has(k)) continue; seen.add(k); out.push({ an: a.name, bn: s.name, n: s.wl.n, ring: s.ring, fa: faceOf(a), fb: faceOf(accounts.get(s.login)) }); }
  return out.sort((x, y) => y.n - x.n).slice(0, 5);
}
function coupleTick() {                       // 👑 a finished week: the top 3 couples get gems, #1 the title for 7 days
  const wins = MR.coupleAwards([...accounts.values()].filter(a => a.spouse), weekKey(), l => accounts.get(l)); if (!wins.length) { return; }
  const G = [30, 20, 10]; dirty = true;
  for (const x of wins) for (const o of [x.a, x.b]) {
    o.sd = true; sysMail(o, `💞 ยินดีด้วย! คุณกับ${o === x.a ? x.b.name : x.a.name}ได้อันดับ ${x.rank} คู่รักประจำสัปดาห์ (${x.n} 💗)${x.rank === 1 ? '\nได้ฉายา 👑 คู่รักแห่งเมือง 7 วัน' : ''}`, { gems: G[x.rank - 1] });
    if (x.rank === 1) { o.cpKing = now() + 7 * 864e5; if (o.ws) markMe(o); }
  }
  const w1 = wins.find(x => x.rank === 1); if (w1) { feed(`👑 คู่รักแห่งเมืองสัปดาห์นี้: ${w1.a.name} 💞 ${w1.b.name} (${w1.n} 💗)!`); sendRoster(); }
}
setInterval(() => { try { coupleTick(); } catch (e) { console.error('coupleTick', e); } }, 60e3).unref?.();
const festLove = () => festNow()?.f.love || 1;   // 💘 Valentine's: friendship and love grow twice as fast (daily caps stay)
function loveTick() {                         // 💗 married and near each other: +1 love every 2 minutes, 30 a day
  const day = dayKey(), wk = weekKey(), seen = new Set();
  for (const a of online.values()) {
    if (!a.spouse || !spouseNear(a)) continue; const b = accounts.get(a.spouse.login), k = [lk(a), lk(b)].sort().join('|');
    if (seen.has(k)) continue; seen.add(k);
    const t0 = MR.tier(a.spouse.lp || 0).i; for (let i = festLove(); i > 0; i--) MR.loveAdd(a, b, day, wk); a.sd = b.sd = true; dirty = true;
    const t1 = MR.tier(a.spouse.lp).i;
    if (t1 > t0) { for (const o of [a, b]) { markMe(o); toast(o, `💗 ความรักขึ้นขั้น! ตอนนี้เป็น ${MR.tier(o.spouse.lp).name}แล้ว`, '💗'); } feed(`💗 ${a.name} กับ ${b.name} เป็น${MR.tier(a.spouse.lp).name}แล้ว!`); sendRoster(); }
  }
}
function bondTick() {
  try { loveTick(); } catch (e) { console.error('loveTick', e); }
  const day = dayKey(), seen = new Set();
  for (const a of online.values()) {
    if (!a.ws || !a.phone || !a.contacts?.length) continue;
    for (const c of a.contacts) {
      const b = byPhone.get(c.p); if (!b || b === a || !b.ws || !friendOf(b, a)) continue;
      const k = [lk(a), lk(b)].sort().join('|'); if (seen.has(k)) continue; seen.add(k);
      if (areaId(a) !== areaId(b) || Math.hypot(a.x - b.x, a.y - b.y) > 5) continue;
      const before = MR.bond(a, b); let v = 0; for (let i = festLove(); i > 0; i--) v = MR.bondAdd(a, b, day); a.sd = b.sd = true; dirty = true;
      if (before < MR.BOND_NEED && v >= MR.BOND_NEED) for (const [x, y] of [[a, b], [b, a]]) toast(x, `💞 คุณกับ${y.name}เป็นเพื่อนสนิทกันแล้ว! ขอแต่งงานได้ที่ซุ้มแต่งงานในวัด`, '💞');
    }
  }
}
setInterval(() => { try { bondTick(); } catch (e) { console.error('bondTick', e); } }, 120e3).unref?.();
function wedTick() {
  if (!wed) return; const t = now(), A = accounts.get(wed.a), B = accounts.get(wed.b);
  if (!A || !B) { wed = null; return; }
  if (!wed.began) {
    if (t > wed.until) { if (!A.ring) A.ring = wed.ring; A.sd = true; dirty = true; if (A.ws) markMe(A); feed(`💒 งานแต่งของ ${wed.an} กับ ${wed.bn} ยกเลิก (มาไม่ทันเวลา) แหวนคืนเจ้าของแล้ว`); wed = null; return; }
    const S = ST.wedding, at = o => o.ws && areaId(o) === 'temple' && Math.hypot(o.x - S.x, o.y - S.y) <= 3.2;
    if (at(A) && at(B)) { wed.began = t; feed(`💒 พิธีแต่งงานของ ${wed.an} กับ ${wed.bn} เริ่มแล้วที่วัด! ไปกด 🎉 อวยพรที่ซุ้มแต่งงาน รับขนมแต่งงาน`); }
    return;
  }
  if (t - wed.began < WED.rite) return;
  MR.marry(A, B, wed.ring, t); A.sd = B.sd = true; dirty = true;
  for (const o of [A, B]) if (o.ws) { markMe(o); toast(o, `💞 ยินดีด้วย! คุณกับ${o === A ? wed.bn : wed.an}แต่งงานกันแล้ว`, '💒'); }
  for (const o of online.values()) send(o, { t: 'fw', k: wed.ring === 'diamond' ? 'l' : 'm', n: `${wed.an} 💞 ${wed.bn}` });
  paperAdd(`💍 ${wed.an} กับ ${wed.bn} แต่งงานกันแล้ว`, [wed.a, wed.b]); feed(`💞 ${wed.an} กับ ${wed.bn} แต่งงานกันแล้ว! ${D.RINGS[wed.ring]?.icon || '💍'}`); sendRoster(); wed = null;
}
setInterval(() => { try { wedTick(); } catch (e) { console.error('wedTick', e); } }, 2000).unref?.();
const lottoNext = (t = now()) => LO.next(t, D);   // the next draw: [key 'Y-MM-DD' (game date, Buddhist year), real time]
const lottoNum = () => LO.num();
function lottoView(a) {
  const [key, at] = lottoNext(), my = a.lotto?.key === key ? a.lotto.nums : [];
  send(a, { t: 'lotto', key, at, price: LOTTO.price, max: LOTTO.max, prize: { first: LOTTO.first, l3: LOTTO.l3, l2: LOTTO.l2 }, my, last: lotto.last, myLast: a.lottoRes || null });
}
function lottoOp(a, m) {
  if (m.op === 'view') return lottoView(a);
  const [key] = lottoNext();
  if (a.lotto?.key !== key) { lottoTick(); a.lotto = { key, nums: [] }; }   // draw (and pay) the old tickets before a new draw's list replaces them
  const L = a.lotto;
  if (m.op === 'buy') {
    let nums = [];
    if (m.num != null) { const n = LO.ticket(m.num); if (!n) return toast(a, 'ใส่เลข 6 หลัก', '🎫', false); nums = [n]; }
    else { const q = clamp(Math.floor(+m.qty) || 1, 1, 50); for (let i = 0; i < q; i++) nums.push(lottoNum()); }
    if (L.nums.length + nums.length > LOTTO.max) return toast(a, `ซื้อได้งวดละไม่เกิน ${LOTTO.max} ใบ`, '🎫', false);
    if (!pay(a, nums.length * LOTTO.price)) return;
    L.nums.push(...nums); a.sd = true; stat(a, 'lotto', nums.length);
    toast(a, `ซื้อลอตเตอรี่ ${nums.length} ใบ (${money(nums.length * LOTTO.price)}) ลุ้นงวด ${thDate(key)}`, '🎫');
    return lottoView(a);
  }
}
const thDate = k => LO.thDate(k, !!D.MONTHS);
function lottoTick() {
  const [key] = lottoNext();
  if (!lotto.cur) { lotto.cur = key; gdirty(); return; }
  if (lotto.cur === key) return;
  // the current draw time has passed: draw it
  const k = lotto.cur, r = LO.draw(), { first, l3, l2 } = r;
  let winners = 0, firstBy = [];
  for (const a of accounts.values()) {
    if (a.lotto?.key !== k) continue;
    const { won, hits, first: f1 } = LO.check(a.lotto.nums, r); if (f1) firstBy.push(a.name);
    a.lottoRes = { key: k, n: a.lotto.nums.length, won }; a.lotto = null; a.sd = true;
    if (won) { winners++; sysMail(a, `🎫 ยินดีด้วย! ลอตเตอรี่งวด ${thDate(k)} ถูกรางวัล\n${hits.slice(0, 8).join('\n')}${hits.length > 8 ? `\n...อีก ${hits.length - 8} รางวัล` : ''}\nรวม ${money(won)} กดรับเงินได้เลย`, { money: won }); }
    else if (a.ws) toast(a, `ลอตเตอรี่งวด ${thDate(k)} ออกแล้ว: รางวัลที่ 1 ${first} · ไม่ถูกรางวัล เสียดายจัง`, '🎫', false);
  }
  lotto.last = { key: k, first, l3, l2, winners, firstBy };
  lotto.cur = key; gdirty();
  feed(`🎫 ผลลอตเตอรี่งวด ${thDate(k)} · รางวัลที่ 1: ${first} · 3 ตัวท้าย: ${l3.join(', ')} · 2 ตัวท้าย: ${l2}${firstBy.length ? ` · 🎉 ${firstBy.join(', ')} ถูกรางวัลที่ 1!` : ''}`);
}
setInterval(() => { try { lottoTick(); } catch (e) { console.error('lottoTick', e); } }, 60e3).unref?.();
// 🏡 house contest prizes: any finished week not paid yet (restart-safe: each week is marked paid on the accounts)
function homeTick() {
  const wk = weekKey(), due = [...accounts.values()].filter(a => [a.hl, a.hlp].some(e => e && e.w < wk && e.n > 0 && !e.paid)); if (!due.length) return;
  const wins = HM.awards(due, wk); for (const a of due) a.sd = true; dirty = true;
  for (const x of wins) {
    sysMail(x.a, `🏡 ยินดีด้วย! บ้านของคุณได้อันดับ ${x.rank} ประกวดบ้านสวยประจำสัปดาห์ (${x.n} ❤️) รับ ${money(x.prize.money)} + 💎 ชิ้นส่วนเพชร x${x.prize.gshard}${x.rank === 1 ? ' + ฉายา 🏡 บ้านสวยที่สุดในเมือง 7 วัน' : ''}`, { money: x.prize.money, items: { gshard: x.prize.gshard } });
    if (x.rank === 1) { x.a.homeKing = now() + 7 * 864e5; feed(`🏡 บ้านสวยที่สุดในเมืองสัปดาห์นี้: ${x.a.name} (${x.n} ❤️)!`); if (x.a.ws) markMe(x.a); sendRoster(); }
  }
}
setInterval(() => { try { homeTick(); } catch (e) { console.error('homeTick', e); } }, 60e3).unref?.();
setTimeout(() => { try { lottoTick(); } catch (e) { console.error('lottoTick', e); } }, 5000);
// 🧟 zombie night and the toxic forest's monsters → server/town_zombie.js
let zn = null, znDone = '';
// 🏚️ the haunted house: parties, the hunt, escape → server/town_haunt.js
// 🐺 werewolf night: the wolf, minions, skills → server/town_werewolf.js
let ww = null, wwDone = '';
// 🕵️ ใครคือคนร้าย: rounds, clues, vote → server/town_culprit.js
let cu = null;
// 🔔 lifebook notifications: kept on the account (players who are away see them next time), newest first
// 🔔 push to everyone who turned notifications on and is not in the game right now
function pushAll(title, body, tag) { for (const o of accounts.values()) if (o.push?.length && !o.ws) PUSH.send(o, title, body, { tag }); }
// once a day at 19:00 (Bangkok): players on a login streak who have not come in today get a nudge
let pushNudgeDay = '';
let xmasPush = {};   // 🎄 which Christmas notices went out (once each)
function pushTick() {
  const bk = new Date(now() + 7 * 3600e3), today = Q.dayKey(); if (bk.getUTCHours() !== 19 || pushNudgeDay === today) return;
  pushNudgeDay = today;
  if (now() < D.XMAS_END) {
    if (!xmasPush.a) { xmasPush.a = 1; gdirty(); pushAll('🎄 ของรุ่นจำกัดคริสต์มาสมาแล้ว!', '🦌 เรนเดียร์จมูกแดง + 🛷 รถเลื่อนซานต้า ขายถึง 31 ธ.ค. เท่านั้น ใส่คู่กับชุดซานต้าเท่สุด', 'xmas'); }
    else if (!xmasPush.b && D.XMAS_END - now() < 3 * 864e5) { xmasPush.b = 1; gdirty(); pushAll('⏰ เหลืออีก 3 วัน! ของคริสต์มาสรุ่นจำกัด', 'เรนเดียร์กับรถเลื่อนซานต้าจะเลิกขายหลัง 31 ธ.ค. แล้วจะไม่กลับมาอีก', 'xmas'); }
  }
  const y = new Date(now() + 7 * 3600e3 - 864e5).toISOString().slice(0, 10);
  for (const o of accounts.values()) if (o.push?.length && !o.ws && o.lastLogin && o.lastLogin < today && o.pushBack !== o.lastLogin) {   // 💌 away 1-5 days: their sweetheart (or closest townsperson) misses them, once per absence
    const gap = Math.round((Date.parse(today) - Date.parse(o.lastLogin)) / 864e5); if (gap < 1 || gap > 5 || (gap === 1 && (o.loginStreak || 0) >= 2 && !o.npcLove)) continue;
    const lv = o.npcLove && FOLK_DEF[o.npcLove.id], best = lv ? null : Object.entries(S3.alive(o) || {}).filter(([id, f]) => FOLK_DEF[id] && f.p >= 3).sort((x, y2) => y2[1].p - x[1].p)[0], def = lv || (best && FOLK_DEF[best[0]]); if (!def) continue;
    const nm = def.name.replace(/\s*\(.*$/, ''); o.pushBack = o.lastLogin; o.sd = true; dirty = true;
    PUSH.send(o, lv ? `💌 ${nm}: คิดถึงนะ...` : `💬 ${nm}: ช่วงนี้ไม่เห็นหน้าเลย`, lv ? 'วันนี้ว่างไหม มาเดทกันหน่อยสิ 💕' : gap > 1 ? `หายไป ${gap} วันแล้ว คนในเมืองถามถึงอยู่นะ` : 'วันนี้แวะมาคุยกันหน่อยไหม', { tag: 'miss' });
  }
  for (const o of accounts.values()) if (o.push?.length && !o.ws && o.lastLogin === y && (o.loginStreak || 0) >= 2 && !o.npcLove)
    PUSH.send(o, `🔥 ต่อสตรีควันที่ ${o.loginStreak + 1} กันเถอะ!`, 'เข้าเมืองวันนี้รับโบนัสเข้าเกม ก่อนสตรีคหาย', { tag: 'streak' });
  for (const o of accounts.values()) for (const r of VIP.remind(o, now())) {   // ⏰ card / supporter title ends within 3 days
    const nm = r.k === 'card' ? '💳 บัตรรายเดือน' : '💖 ฉายาผู้สนับสนุน', d = Math.max(1, Math.ceil((r.until - now()) / 864e5));
    o.sd = true; dirty = true; sysMail(o, `⏰ ${nm} จะหมดในอีก ${d} วัน\n\nต่ออายุตอนนี้ (ก่อนหมด) รับโบนัส 💎${VIP.RENEW_GEMS} ทันที · วันที่เหลือไม่หาย ต่อจากของเดิม\nกดที่ 💎 เติมเพชร`);
    if (o.push?.length && !o.ws) PUSH.send(o, `⏰ ${nm} เหลือ ${d} วัน`, `ต่ออายุก่อนหมด รับโบนัส 💎${VIP.RENEW_GEMS}`, { tag: 'renew' });
  }
  for (const o of accounts.values()) if (o.push?.length && !o.ws && cardOn(o) && o.card.last !== today)
    PUSH.send(o, '💳 อย่าลืมรับเพชรวันนี้!', `บัตรรายเดือน: เข้าเกมกดรับ 💎${MCARD()?.daily || 20} วันละครั้ง วันไหนไม่รับจะหายไปนะ`, { tag: 'card' });
}
setInterval(() => { try { pushTick(); } catch (e) { console.error('pushTick', e); } }, 60e3).unref?.();
function lbNote(o, icon, text) {
  if (!o || !o.login) return;
  if (!o.ws) PUSH.send(o, '📘 lifebook', `${icon} ${String(text).slice(0, 120)}`);   // away: the phone tells them
  o.lbn = [{ t: now(), ic: icon, text: String(text).slice(0, 160) }, ...(o.lbn || [])].slice(0, 40);
  o.sd = true; dirty = true; if (o.ws) markMe(o);
}
// the people who saved this player's number (their friends list on lifebook)
const friendsOf = a => a.phone ? [...accounts.values()].filter(o => o !== a && (o.contacts || []).some(c => c.p === a.phone)) : [];
// ------------------------------------------------------------------ idea board (phone app): players post game ideas, like and comment
let ideas = [], ideaSeq = 1, reviews = [];
const IDEA_CATS = ['job', 'build', 'event', 'item', 'game', 'other'];
function ideaView(a, sort) {
  const me = lk(a), gi = sort === 'gidea', vote = x => Object.keys(x.lk).length - Object.keys(x.dl || {}).length;
  const L = ideas.filter(x => !gi || x.k === 'idea').sort(gi ? (x, y) => (x.st === 'done') - (y.st === 'done') || vote(y) - vote(x) || y.t - x.t : sort === 'top' ? (x, y) => Object.keys(y.lk).length - Object.keys(x.lk).length || y.t - x.t : (x, y) => y.t - x.t).slice(0, 60);
  const who = [], ix = new Map(), face = l => { const o = l && accounts.get(l); if (!o) return -1; if (!ix.has(l)) { ix.set(l, who.length); who.push(faceOf(o)); } return ix.get(l); };   // each person's face once: posts and comments point at it (no login leaves the server)
  send(a, { t: 'ideas', sort, list: L.map(i => ({ id: i.id, n: i.n, f: face(i.l), text: i.text, t: i.t, img: i.img ? 1 : 0, av: (accounts.get(i.l)?.pic || '').length, dislikes: Object.keys(i.dl || {}).length, disliked: i.dl?.[me] ? 1 : 0, likes: Object.keys(i.lk).length, liked: i.lk[me] ? 1 : 0, mine: i.l === me || isAdmin(a) ? 1 : 0, k: i.k || '', st: i.st || '', cat: i.cat || '', cm: i.cm.slice(-30).map(c => ({ n: c.n, text: c.text, t: c.t, a: c.a, f: face(c.l) })) })), who, admin: isAdmin(a) ? 1 : 0 });
}
function ideaOp(a, m) {
  const me = lk(a), i = ideas.find(x => x.id === +m.id);
  if (m.op === 'post') {
    const img = String(m.img || ''), text = cleanText(m.text, 300);
    if (img && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 70000)) return toast(a, 'รูปใหญ่เกินไปหรือไม่ใช่ไฟล์รูป', '📸', false);
    if (!img && text.length < 5) return toast(a, 'เขียนอย่างน้อย 5 ตัวอักษร หรือแนบรูป', '📘', false);
    const gi = m.k === 'idea', cat = gi && IDEA_CATS.includes(m.cat) ? m.cat : '';
    if (gi && text.length < 10) return toast(a, 'เล่าไอเดียอีกนิด (อย่างน้อย 10 ตัวอักษร)', '💡', false);
    const d = dayKey(); if (!a.idd || a.idd.d !== d) a.idd = { d, n: 0 };
    if (a.idd.n >= 5 && !isAdmin(a)) return toast(a, 'วันนี้โพสต์ครบ 5 โพสต์แล้ว พรุ่งนี้มาใหม่นะ', '📘', false);
    const imgUrl = img ? saveUpload('fb', img) : '';
    a.idd.n++; a.sd = true; ideas.push({ id: ideaSeq++, l: me, n: a.name, text, t: now(), lk: {}, dl: {}, cm: [], ...(imgUrl ? { img: imgUrl } : {}), ...(gi ? { k: 'idea', cat } : {}) }); if (ideas.length > 300) { const old = ideas.shift(); if (old?.img) delUpload(old.img); }
    { let k = 0; for (let j = ideas.length - 1; j >= 0; j--) if (ideas[j].img && ++k > 40) { delUpload(ideas[j].img); delete ideas[j].img; } } if (ideas.length > 500) ideas = ideas.slice(-500);   // only the newest 40 photos are kept (they live in the saved town data)
    toast(a, gi ? 'ส่งไอเดียแล้ว ขอบคุณมาก! ให้เพื่อนๆ ช่วยโหวตได้เลย 💡' : 'โพสต์ลงฟีดแล้ว 📘', gi ? '💡' : '📘');
    for (const o of friendsOf(a)) lbNote(o, '📝', `${a.name} โพสต์ใหม่: ${text || '📸 รูปภาพ'}`);
    for (const o of online.values()) if (isAdmin(o) && o !== a) toast(o, `💡 ไอเดียใหม่จาก ${a.name}`, '💡');
  } else if (!i) return ideaView(a, m.sort);
  else if (m.op === 'like') { if (!cd(a, 'idealike', 1000, true)) return; if (i.lk[me]) delete i.lk[me]; else { i.lk[me] = 1; if (i.dl) delete i.dl[me]; i._nl ||= {}; if (i.l !== me && !i._nl[me]) { i._nl[me] = 1; lbNote(accounts.get(i.l), '👍', `${a.name} ถูกใจโพสต์ของคุณ: ${i.text.slice(0, 40)}`); } } }
  else if (m.op === 'unlike') { if (!cd(a, 'idealike', 1000, true)) return; i.dl ||= {}; if (i.dl[me]) delete i.dl[me]; else { i.dl[me] = 1; delete i.lk[me]; } }
  else if (m.op === 'cm') {
    const text = cleanText(m.text, 150); if (text.length < 1) return;
    if (!cd(a, 'ideacm', 5000)) return;
    i.cm.push({ n: a.name, l: me, text, t: now(), a: isAdmin(a) ? 1 : 0 }); if (i.cm.length > 60) i.cm.shift();
    const o = accounts.get(i.l); if (o?.ws && o !== a) toast(o, `💬 ${a.name} คอมเมนต์ไอเดียของคุณ`, '💡');
    if (o && o !== a) lbNote(o, '💬', `${a.name} คอมเมนต์โพสต์ของคุณ: ${text}`);
  } else if (m.op === 'st') {          // 👑 the developer marks a game idea: planned / done / back to new
    if (!isAdmin(a) || !['', 'plan', 'done'].includes(m.st)) return;
    i.st = m.st; const o = accounts.get(i.l);
    if (o && m.st) lbNote(o, m.st === 'done' ? '✅' : '📋', m.st === 'done' ? `ไอเดียของคุณได้ใส่ในเกมแล้ว! "${i.text.slice(0, 40)}"` : `ผู้พัฒนาวางแผนจะทำไอเดียของคุณ: "${i.text.slice(0, 40)}"`);
    if (m.st === 'done') feed(`💡 ไอเดียของ ${i.n} ได้ใส่ในเกมแล้ว!`);
  } else if (m.op === 'del') { if (i.l !== me && !isAdmin(a)) return; ideas = ideas.filter(x => x !== i); if (i.img) delUpload(i.img); }
  gdirty(); ideaView(a, m.sort);
}
// ------------------------------------------------------------------ leaderboard rivals (rules: server/rivals.js)
let ghosts = [];
function ghostLook() {   // keep the saved money, always show the current names/titles (old saves had other names)
  ghosts.forEach((g, i) => { const G = RIV.GHOST[i]; if (!G) return; g.n = accounts.has(G[0].toLowerCase()) ? G[0] + '_' : G[0]; g.c = G[1]; g.ti = G[4]; });
}
const ghostTi = g => D.ACHIEVEMENTS.find(x => x.id === g.ti)?.title || '';
function phantomTick() {
  const R = [...accounts.values()].filter(a => !isAdmin(a)).map(a => worth(a)).sort((x, y) => y - x);
  if (ghosts.length !== RIV.GHOST.length) ghosts = RIV.roster(ghosts, R);
  ghostLook(); const t = now();
  for (const g of ghosts) RIV.step(g, R, t);
  gdirty();
}
setInterval(() => { try { phantomTick(); } catch (e) { console.error('phantomTick', e); } }, 5 * 60e3).unref?.();
setTimeout(() => { try { phantomTick(); } catch { } }, 4000);
// ------------------------------------------------------------------ city mayor (elected)
// Every 4 weeks the town votes. Candidates pay to run and can campaign (reputation); one vote per player per cycle.
// The winner serves the next cycle: a title, a daily salary, one city policy and a daily announcement. Two terms in a row at most.
const MY = require('./mayor'), { MAYOR, REP_DAY } = MY;   // rules: server/mayor.js
let mayor = null;                // { l, n, pol, terms, at, ann, annD, salD }
let elect = { cy: '', c: {} };   // c: login -> { n, rep, v: { voter: 1 }, t, rd: { d, n } }
function repFrom(a, key, n) {
  const c = a?.login && elect.c[lk(a)], g = MY.repGain(c, key, n, dayKey()); if (!g) return;
  gdirty(); toast(a, `ชื่อเสียง +${g} จาก${MY.REP_SRC[key][1]} (รวม ${c.rep})${c.ad.n >= REP_DAY ? ' · วันนี้ได้ครบแล้ว' : ''}`, '🌟');
}
const cycleKey = () => String(Math.floor(Date.parse(weekKey()) / 604800e3 / MAYOR.weeks));
const isMayor = a => !!mayor && mayor.l === lk(a);
const mayorPerk = a => isMayor(a) || isAdmin(a) && !!a.god?.mayorTry;   // 🏛️ the mayor's looks + limousine (admins can try them from God mode)
const voteCount = () => VT.count(elect.c, l => accounts.get(l), now());
function mayorRoll() {
  const cy = cycleKey(); if (elect.cy === cy) return;
  if (elect.cy) {                                   // the last election just ended
    const old = mayor, win = MY.pickWinner(elect.c, voteCount(), old);
    if (win) {
      const o = accounts.get(win.l); if (o) { FXP.fresh(o); o.sd = true; }
      mayor = { l: win.l, n: o?.name || win.n, pol: '', terms: old && old.l === win.l ? (old.terms || 1) + 1 : 1, at: now(), ann: '', annD: '', salD: '', mod: 1, ml: [] };
      for (const l of [old?.l, win.l]) { const x = l && accounts.get(l); if (x) MPERK.syncLimo(x, mayorPerk(x), D.VEHICLES); if (x?.ws) markMe(x); }   // helper rights and the 🏛️ limousine move with the seat
      feed(`🏛️ ผลเลือกตั้ง: ${mayor.n} ได้เป็นนายกเมืองคนใหม่ ด้วย ${win.vt} คะแนนเสียง!`);
      if (o?.ws) toast(o, `คุณได้เป็นนายกเมือง! เปิดแอป 🏛️ เลือกนโยบายและรับเงินเดือนได้เลย · ได้สิทธิ์ 🛡️ ผู้ช่วยดูแลตลอดวาระ (เตะ/ปิดเสียงมั่วเกิน ${SF.MAYOR_MOD_MAX} ครั้ง/ชม. สิทธิ์ถูกถอดทันที)`, '🏛️');
    } else if (old) { mayor = null; feed('🏛️ สิ้นสุดวาระนายกเมือง ไม่มีผู้ชนะการเลือกตั้งรอบนี้ ตำแหน่งว่างลง'); const x = accounts.get(old.l); if (x) MPERK.syncLimo(x, mayorPerk(x), D.VEHICLES); if (x?.ws) markMe(x); }
    sendRoster();
  }
  elect = { cy, c: {} }; gdirty();
}
setInterval(() => { try { mayorRoll(); } catch (e) { console.error('mayorRoll', e); } }, 60e3).unref?.();
function mayorView(a) {
  mayorRoll(); const me = lk(a), d = dayKey(), tw = Math.floor(Date.parse(weekKey()) / 604800e3), dow = (new Date(now() + 7 * 3600e3).getUTCDay() + 6) % 7;
  const vc = voteCount(), cands = MY.posters(elect.c, vc, l => faceOf(accounts.get(l)));
  const mc = elect.c[me];
  return { t: 'mayor', my: me, cur: mayor ? { l: mayor.l, n: mayor.n, pol: mayor.pol, terms: mayor.terms, ann: mayor.ann, f: faceOf(accounts.get(mayor.l)) } : null, isMe: isMayor(a) ? 1 : 0, left: (MAYOR.weeks - (tw % MAYOR.weeks)) * 7 - dow, cands,
    voted: Object.entries(elect.c).find(([, c]) => c.v[me])?.[0] || '', run: mc ? { rep: mc.rep, left: Math.max(0, MAYOR.campDay - (mc.rd?.d === d ? mc.rd.n : 0)), act: mc.ad?.d === d ? mc.ad.n : 0, actMax: REP_DAY } : null,
    claimed: a.mpd === d ? 1 : 0, salDone: mayor?.salD === d ? 1 : 0, annDone: mayor?.annD === d ? 1 : 0, lv: lvl(a), K: { ...MAYOR, pol: undefined }, pol: MAYOR.pol };
}
function mayorOp(a, m) {
  mayorRoll(); const op = m.op, me = lk(a), d = dayKey();
  if (op === 'view') return send(a, mayorView(a));
  if (op === 'run') {
    const rb = MY.runBlock(me, lvl(a), a.money, elect.c, mayor); if (rb) return toast(a, rb, a.money < MAYOR.fee && lvl(a) >= MAYOR.minLv ? '💸' : '🏛️', false);
    a.money -= MAYOR.fee; elect.c[me] = { n: a.name, rep: 0, v: {}, t: now(), rd: null }; gdirty(); markMe(a);
    feed(`🗳️ ${a.name} ลงสมัครรับเลือกตั้งนายกเมือง!`); toast(a, 'ลงสมัครแล้ว! หาเสียงเพื่อเพิ่มชื่อเสียงได้ทุกวัน', '🗳️');
  } else if (op === 'camp') {
    const c = elect.c[me]; if (!c) return toast(a, 'ต้องลงสมัครก่อน', '🏛️', false);
    if (!c.rd || c.rd.d !== d) c.rd = { d, n: 0 };
    if (c.rd.n >= MAYOR.campDay) return toast(a, `วันนี้หาเสียงครบ ${MAYOR.campDay} ครั้งแล้ว`, '📣', false);
    if (a.money < MAYOR.camp) return toast(a, `หาเสียงใช้เงิน ${MAYOR.camp.toLocaleString()} LC`, '💸', false);
    a.money -= MAYOR.camp; c.rd.n++; c.rep++; gdirty(); markMe(a); toast(a, `หาเสียงสำเร็จ ชื่อเสียง +1 (รวม ${c.rep})`, '📣');
  } else if (op === 'vote') {
    const l = String(m.l || '').toLowerCase(), c = elect.c[l];
    if (lvl(a) < MAYOR.voteLv) return toast(a, `ต้องเลเวล ${MAYOR.voteLv} ขึ้นไปจึงโหวตได้`, '🗳️', false);
    if (!c) return toast(a, 'ไม่พบผู้สมัครคนนี้', '🗳️', false);
    if (l === me) return toast(a, 'โหวตให้ตัวเองไม่ได้', '🗳️', false);
    if (Object.values(elect.c).some(x => x.v[me])) return toast(a, 'คุณโหวตไปแล้วในรอบนี้', '🗳️', false);
    const vb = VT.voteBlock(elect.c, l, a, x => accounts.get(x), now()); if (vb) return toast(a, vb, '🗳️', false);
    c.v[me] = now(); gdirty(); toast(a, `โหวตให้ ${c.n} แล้ว`, '🗳️');
  } else if (op === 'claim') {
    if (mayor?.pol !== 'care') return toast(a, 'ตอนนี้ไม่มีนโยบายเบี้ยเมือง', '🎁', false);
    if (a.mpd === d) return toast(a, 'วันนี้รับเบี้ยเมืองไปแล้ว', '🎁', false);
    a.mpd = d; a.sd = true; credit(a, MAYOR.care); toast(a, `รับเบี้ยเมือง ${MAYOR.care} LC`, '🎁');
  } else if (isMayor(a)) {
    if (op === 'pol') {
      if (!MAYOR.pol[m.k]) return; mayor.pol = m.k; gdirty();
      feed(`🏛️ นายกเมือง ${mayor.n} ประกาศนโยบาย ${MAYOR.pol[m.k].n}: ${MAYOR.pol[m.k].d}`);
    } else if (op === 'ann') {
      if (mayor.annD === d) return toast(a, 'วันนี้ประกาศไปแล้ว พรุ่งนี้ประกาศใหม่ได้', '📢', false);
      const t = cleanText(m.text, 70); if (t.length < 3) return toast(a, 'พิมพ์ประกาศอย่างน้อย 3 ตัวอักษร', '📢', false);
      mayor.annD = d; mayor.ann = t; gdirty(); feed(`🏛️ นายกเมือง ${mayor.n}: ${t}`);
    } else if (op === 'sal') {
      if (mayor.salD === d) return toast(a, 'วันนี้รับเงินเดือนไปแล้ว', '💰', false);
      mayor.salD = d; gdirty(); credit(a, MAYOR.salary); toast(a, `รับเงินเดือนนายกเมือง ${MAYOR.salary.toLocaleString()} LC`, '🏛️');
    }
  }
  send(a, mayorView(a));
}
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
// 🛏️ every piece whose name starts with "เตียง" is a bed you can sleep in (bought beds too, 13 Dec)
const isBed = k => /^เตียง/.test(D.FURNITURE[fbase(k)]?.name || '');
const bedPos = a => { const ok = k => { const p = a.fpos?.[k]; return p?.[0] && p[0] !== YARD_FL ? p : null; };
  if (!a.fpos?.sbed) return null;                 // the home's own bed never moved: its default spot
  if (ok('sbed')) return ok('sbed');
  for (const k of furnOf(a)) if (k !== 'sbed' && isBed(k) && ok(k)) return ok(k);
  return undefined; };   // undefined: no bed placed at all
// the sleep spot follows the owner's bed when they move it
function syncBed(a) {
  const i = a.house; if (!(i >= 0)) return; const s = ST['hbed' + i]; if (!s) return;
  const room = D.ROOMS.find(r => r.id === s.room); if (!room) return;
  const p = bedPos(a), fl = p?.[0] || 1;   // the home's bed, or any other bed placed indoors (13 Dec); none placed: spot back to default
  const r = fl === 1 ? room : D.ROOMS.find(q => q.id === `${room.id}_f${fl}`); if (!r) return;   // the sleep spot follows the bed to any floor
  const x = p ? p[1] : 3.4, y = p ? p[2] : 3.3;
  s.x = r.x + (r.fx || 0) + x; s.y = r.y + (r.fy || 0) + y + .4; s.area = r.id;
}
const fbase = k => String(k).split('#')[0];   // partition pieces can be owned many times: wdoor, wdoor#2, wdoor#3 ...
const FURN_MULTI_MAX = 40;
const YARD_FL = 9;                                   // fpos floor number that means "out in the yard"
// every new home comes with two vegetable fields already laid out either side of the path
function starterYard(a) {
  a.yfree = 1; a.fpos = { ...(a.fpos || {}) };
  for (const [k, x] of [['gfield', 12.5], ['gfield#2', 19.5]]) if (!(a.furniture || []).includes(k)) { a.furniture = [...(a.furniture || []), k]; a.fpos[k] = [YARD_FL, x, 16]; }
}
const yardOpen = (a, z) => D.YARD.start.includes(z) || (a.yz || []).includes(z);   // bought furniture + login-reward pieces (kept even without a house)
const COMFORT_MAX = 30;   // a big catalogue: comfort stops adding up past this
// 🐠 home aquarium: fish put into your tanks swim there for visitors to see and add comfort on top of the furniture cap
const AQ = { slots: { aqua: 4, xaquarium: 6 }, max: 10, comfort: [0, 0, 1, 2, 3, 5, 7], cmax: 10 };
const aqSlots = a => a.hown ? Math.min(AQ.max, furnOf(a).reduce((t, k) => t + (AQ.slots[fbase(k)] || 0), 0)) : 0;
const aqShown = a => (a.aq || []).slice(0, aqSlots(a));
const aqComfort = a => Math.min(AQ.cmax, aqShown(a).reduce((t, id) => t + (AQ.comfort[D.ITEMS[id]?.rar || 1] || 0), 0));
const comfort = a => a.hown ? Math.min(COMFORT_MAX, furnOf(a).reduce((s, k) => s + (D.FURNITURE[fbase(k)]?.comfort || 0), 0)) + aqComfort(a) : 0;
function aqAct(a, m) {
  if (!cd(a, 'aq', 400, true)) return;
  a.aq = a.aq || [];
  if (m.op === 'put') {
    const id = m.item, it = D.ITEMS[id], n = aqSlots(a);
    if (!n) return toast(a, 'ต้องมีบ้านและซื้อ 🐠 ตู้ปลา ที่ร้านเฟอร์นิเจอร์ก่อน', '🐠', false);
    if (it?.kind !== 'fish' || !(a.inv[id] > 0)) return toast(a, 'ไม่มีปลาตัวนี้ในกระเป๋า', '⚠️', false);
    if (a.aq.length >= n) return toast(a, `ตู้ปลาเต็มแล้ว (${n} ช่อง) ซื้อตู้เพิ่มได้สูงสุด ${AQ.max} ช่อง`, '🐠', false);
    addItem(a, id, -1); a.aq.push(id); a.sd = true; markMe(a); wdAt = 0;
    return toast(a, `ปล่อย ${it.icon}${it.name} ลงตู้ปลาที่บ้านแล้ว${AQ.comfort[it.rar || 1] ? ` · ความสบาย +${AQ.comfort[it.rar || 1]}` : ''}`, '🐠');
  }
  if (m.op === 'take') {
    const i = Math.floor(+m.i); if (!(i >= 0 && i < a.aq.length)) return;
    const [id] = a.aq.splice(i, 1); addItem(a, id, 1); a.sd = true; markMe(a); wdAt = 0;
    return toast(a, `เอา ${D.ITEMS[id]?.icon || '🐟'}${D.ITEMS[id]?.name || id} ออกจากตู้ใส่กระเป๋าแล้ว`, '🐠');
  }
}
const godSpeed = a => isAdmin(a) && a.god?.speed > 1 ? Math.min(5, a.god.speed) : 1;
const hidden = a => isAdmin(a) && !!a.god?.invis;     // god mode: invisible to everyone else
const riding = a => a.ride && (a.vehicles || []).includes(a.ride) && !a.pose && !a.down && D.areaAt(a.x, a.y)?.kind !== 'room' ? D.VEHICLES[a.ride] : null;
const coachSpd = a => COACH.on(a) ? 1.5 : 1;   // 🧭 starter coach: walk 1.5x so the long trips feel short
const speedOf = a => BF.speed(a, now()) * dzProd(a, 'speed') * godSpeed(a) * coachSpd(a) * (riding(a)?.speed || 1) * wwSpeed(a) * (a.hgI != null ? HGC.slow : 1);   // (🏚️ slower in the dark haunted house)   // (🐺 werewolves are faster)   // riding a vehicle outdoors
const runMul = a => a.run && a.energy > D.RUN.minEnergy ? D.RUN.mul : 1;
const moveCap = a => Math.max(2.5, SPEED * speedOf(a) * D.RUN.mul * 1.35 * 4);   // up to ~4 s of walking can arrive in one burst (mobile networks stall)
function accrue(a) {
  const t = now(), days = Math.min(D.BANK.offlineDays, (t - (a.bankT || t)) / D.DAY_MS); a.bankT = t;
  if (a.bank > 0 && days > 0) a.bank += Math.min(a.bank, D.BANK.cap) * (Math.pow(1 + D.BANK.rate, days) - 1);
  if (a.loan > 0 && days > 0) a.loan += a.loan * (Math.pow(1 + D.BANK.loanRate, days) - 1);
}
// 🌱 starter path: six small steps for the first ten minutes (first money, first thing bought, first hello), each paid at once;
// all six = a pet egg. Shown in place of today's quests until done. Players who started before this keep playing as they were.
const NB = [
  { id: 'rod', ev: 'rod', n: 1, text: 'รับเบ็ดคู่ใจ (อยู่ในมือแล้ว!)', go: 'staff_fishing', money: 100 },   // v2: done at signup
  { id: 'fish', ev: 'fish', n: 1, text: 'ตกปลาตัวแรก (ยืนริมน้ำ กดปุ่มใหญ่)', go: 'fishclub', money: 150 },
  { id: 'sell', ev: 'sell', n: 1, text: 'ขายปลาที่สมาคมประมง = เงินก้อนแรก!', go: 'fishclub', money: 500 },
  { id: 'chat', ev: 'chat', n: 1, text: 'คุยกับชาวเมืองหรือทักในแชท', money: 100 },
  { id: 'buy', ev: 'buy', n: 1, text: 'ซื้อของกิน/ของใช้ชิ้นแรก (ร้านสะดวกซื้อ)', go: 'cstore3', gems: 5 },
  { id: 'eggname', ev: 'eggname', n: 1, text: 'ตั้งชื่อไข่สัตว์เลี้ยง (ปลดล็อกหลังขายปลาครั้งแรก)', gems: 5 },
  { id: 'tool', ev: 'tool', n: 1, text: 'เลือกอาชีพ: แวะ 🛠️ ร้านอุปกรณ์ช่างเปี๊ยก ดูอุปกรณ์อาชีพ (มีครบทุกอาชีพในกระเป๋าแล้ว)', go: 'toolshop', money: 200 },
  { id: 'job', ev: 'job', n: 1, text: 'สมัครงานแรก ตามอุปกรณ์ที่ซื้อมา (กดแล้วพาเดินไปหาเจ้าหน้าที่)', go: 'staff_police', money: 300 },   // was 'pat the egg' (only 13% found it)
];
const NB_END = { gems: 10, item: 'petegg' };
// 🙈 user-set 19 Dec: the starter coach, the starter list (8 steps) and the 📘 town guide are taken off the screen.
// Steps still count quietly (the pet egg still comes after the first fish sale); no toasts, no cards, no guide chapters.
const GUIDES_OFF = true;
function nbEv(a, ev, n = 1) {
  const S = a.nb; if (!S || S.done) return;
  let changed = false;
  NB.forEach((st, i) => {
    if (st.ev !== ev || (S.p[i] || 0) >= st.n) return;
    S.p[i] = Math.min(st.n, (S.p[i] || 0) + n); changed = true;
    if (S.p[i] < st.n) return;
    NBM.mark(a, 's' + i, now());
    if (st.money) earn(a, st.money, true); if (st.gems) a.gems = (a.gems || 0) + st.gems;
    if (!GUIDES_OFF) { toast(a, `🌱 ภารกิจมือใหม่สำเร็จ: ${st.text} · ได้ ${st.money ? money(st.money) : `💎${st.gems}`}`, '🌱'); send(a, { t: 'nbstep', i }); }
  });
  if (NBM.eggDue(a)) { S.egg = { d: dayKey(), at: NBM.eggAt(now()) }; NBM.mark(a, 'egg', now()); send(a, { t: 'nbegg', at: S.egg.at }); }   // 🥚 hatches in 30 min – 2 h (checked even when nothing moved: old 2-of-3 fish players)
  if (changed) nbCheckDone(a);
}
// 📘 town guide: an action key ('' = state checks only) ticks the current chapter's steps; a finished chapter pays at once
function tgRun(a, key) {
  if (GUIDES_OFF) return;
  if (!a.tg && a.nb?.done && TGD.start(a, now())) toast(a, '📘 เปิด "คู่มือเมือง" แล้ว! ทำทีละบท ได้รางวัลทุกบท ดูที่การ์ดภารกิจ', '📘');
  if (!a.tg || a.tg.done) return;
  if (key !== 'gohome' && a.house >= 0) { const ar = areaId(a), rm = D.ROOMS.find(x => x.id === ar); if (ar === 'yard' + a.house || (rm?.rk === 'house' && rm.house === a.house)) tgRun(a, 'gohome'); }   // 🏠 standing in your own yard/house = "came home" (win/bus/walk all count)
  const r = TGD.step(a, key, lvl(a), now()); if (!r) return;
  for (const st of r.got) toast(a, `📘 คู่มือเมือง ✓ ${st.text.replace(/\s*\(.*\)$/, '')}`, '📘');
  if (r.fin) {
    const f = r.fin; if (f.money) earn(a, f.money, true); if (f.gems) a.gems = (a.gems || 0) + f.gems;
    toast(a, `🎉 จบบท ${f.icon} ${f.name} · ได้ ${money(f.money)}${f.gems ? ` + 💎${f.gems}` : ''}`, '🎉'); send(a, { t: 'tgfin', id: f.id });
  }
  if (r.all) { earn(a, TGD.END.money, true); a.gems = (a.gems || 0) + TGD.END.gems; toast(a, `🏆 เรียนจบคู่มือเมืองครบทุกบท! ได้ ${money(TGD.END.money)} + 💎${TGD.END.gems}`, '🏆'); feed(`📘 ${a.name} เรียนจบคู่มือเมืองครบทุกบทแล้ว!`); }
  markMe(a);
  if (r.fin && !r.all) tgRun(a, '');   // the next chapter's steps may already be done (has a pet, money in the bank…)
}
function nbCheckDone(a) {
  const S = a.nb; if (!S || S.done) return;
  if (NB.every((st, i) => (S.p[i] || 0) >= st.n) && NBM.isV2(a)) {
    S.done = now(); a.gems = (a.gems || 0) + NB_END.gems;
    if (!GUIDES_OFF) { toast(a, `🎉 ผ่านภารกิจมือใหม่ครบแล้ว! ได้ 💎${NB_END.gems} · 🥚 ไข่ใกล้ฟักแล้ว`, '🎉'); send(a, { t: 'nbdone' }); }
    if (!GUIDES_OFF) feed(`🌱 ${a.name} ผ่านภารกิจมือใหม่ครบแล้ว ยินดีต้อนรับสู่เมือง!`);
  } else if (NB.every((st, i) => (S.p[i] || 0) >= st.n)) {
    S.done = now(); a.gems = (a.gems || 0) + NB_END.gems; addItem(a, NB_END.item, 1);
    toast(a, `🎉 ผ่านภารกิจมือใหม่ครบแล้ว! ได้ 💎${NB_END.gems} + 🥚 ไข่สัตว์เลี้ยงปริศนา (เปิดในกระเป๋า)`, '🎉');
    feed(`🌱 ${a.name} ผ่านภารกิจมือใหม่ครบแล้ว ยินดีต้อนรับสู่เมือง!`);
  }
  a.sd = true; markMe(a);
}
// a newcomer arrives: the town is told, and the first few who say hello in town chat within 3 minutes get a small thank-you
let nbArrivals = [];
function nbWelcomeChat(a) {
  const t = now(); nbArrivals = nbArrivals.filter(x => t - x.t < 180e3);
  if (!nbArrivals.length || a.nb && !a.nb.done || !cd(a, 'nbwelcome', 60e3, true)) return;
  const d = dayKey(); if (!a.nbw || a.nbw.d !== d) a.nbw = { d, n: 0 };
  if (a.nbw.n >= 3) return;
  const who = nbArrivals.find(x => x.id !== a.id && !x.by.has(a.id)); if (!who) return;
  who.by.add(a.id); a.nbw.n++; earn(a, 50, true); a.sd = true;
  toast(a, `🤝 ขอบคุณที่ทักทาย ${who.name} ชาวเมืองใหม่! +${money(50)}`, '🤝');
}
// 🎓 onboarding: a real action finished the current goal → pay it, tell the phone (rules: server/onboard.js)
function obEv(a, key) {
  const r = OB.ev(a, key, now()); if (!r) return;
  earn(a, r.money, true); if (r.gems) a.gems = (a.gems || 0) + r.gems;
  toast(a, r.fin ? `🎉 จบช่วงเริ่มต้นแล้ว! ได้ ${money(r.money)} + 💎${r.gems} · ปุ่มทั้งหมดเปิดแล้ว` : `✅ ${r.step.text} · ได้ ${money(r.money)}`, r.fin ? '🎉' : '✅');
  send(a, { t: 'ob', s: a.ob.s, fin: r.fin ? 1 : 0 }); markMe(a);
  if (r.fin) nxStart(a);
}
// 🪧 three signs after the starter goals (rules: server/nextgoal.js). Every nxEv call sits where the thing really worked, never on the tap alone
let nxQuiet = false, nxSeen = 0;   // too many ✕ across the town: the signs stop coming up by themselves (looked at once an hour)
const nxStop = () => { if (now() - nxSeen > 3600e3) { nxSeen = now(); nxQuiet = NX.tooMany(NX.stats([...accounts.values()].filter(x => !isAdmin(x)))); } return nxQuiet; };
const nxAt = k => { const s = ST[k]; return s?.type === 'fishspot' ? { x: s.x, y: s.y, label: s.label, area: s.area } : k; };   // the phone's own list has no fishing spots
const nxTown = (x, y) => { const r = D.areaAt(x, y); if (!r || r.id === 'town') return [x, y, 0]; const o = r.kind === 'room' && r.area === 'town' ? r.outside : r.id === 'temple' ? ST.gate_temple : r.id === 'housing' || r.yard || r.area === 'housing' ? ST.gate_housing : null; return o && [o.x, o.y, r.kind === 'room' && r.area === 'town' ? 4 : 18]; };   // where a spot is seen from the town streets (+ steps inside)
function nxCtx(a) {
  const me = nxTown(a.x, a.y), ar = areaId(a), far = (x, y) => { if (D.areaAt(x, y)?.id === ar) return Math.hypot(x - a.x, y - a.y); const p = nxTown(x, y); return me && p ? Math.hypot(p[0] - me[0], p[1] - me[1]) + me[2] + p[2] : null; };
  const near = L => { const d = L.filter(Boolean).map(s => far(s.x, s.y)).filter(v => v != null); return d.length ? Math.min(...d) : null; }, yard = D.YARDS[a.house], free = FARM.freeLeft(a), d = dayKey();
  return {
    fish: Object.entries(a.inv || {}).reduce((n, [id, q]) => n + (q > 0 && D.ITEMS[id]?.kind === 'fish' && !D.ITEMS[id].nosell ? q : 0), 0),
    had: id => TR.has(a, NX.GOALS[id].st), cook: D.RECIPES.some(R => Object.entries(R.in).every(([k, n]) => (a.inv?.[k] || 0) >= n)),   // 📔 has its stamp already · 🍳 the bag holds what a dish needs
    favour: D.FOLK.town.some(f => a.folk?.[f.id]?.req !== d), story: !msOf(a).end, home: inOwnHome(a),
    veg: a.house >= 0 && Math.max(free.carrot || 0, free.strawberry || 0) >= FARM.FIELD_SEEDS && (a.furniture || []).some(k => fbase(k) === 'gfield' && a.fpos?.[k]?.[0] === YARD_FL && !a.ycrops?.[k]),
    dist: id => near(id === 'chat' ? npcs.filter(n => FOLK_DEF[n.fid]) : id === 'veg' ? [yard] : (NX.GOALS[id].at || []).map(k => ST[k])),
  };
}
function nxStart(a, quiet) { if (NX.start(a, nxCtx(a), quiet)) { markMe(a); if (NX.auto(a, nxStop())) send(a, { t: 'next', pop: 1 }); } }
function nxEv(a, key, n = 1) {
  if (!a.nx) return;
  const r = NX.ev(a, key, n, () => nxCtx(a), dayKey()); if (!r) return;
  markMe(a); if (!r.done) return;
  if (r.pay) { ledSweep(a); credit(a, r.pay); ledSweep(a, '🪧 ป้าย 3 ทาง'); }
  const quiet = nxStop(); send(a, { t: 'next', done: NX.GOALS[r.id].t, pay: r.pay, pop: !r.box && NX.auto(a, quiet) ? 1 : 0, b: r.b, box: !r.box ? 0 : NX.boxAuto(a, quiet) ? 2 : 1 });   // box 2: opens by itself
}
function nxOpen(a, i) {   // 🎁 the box of five goals: one of the three gifts
  const r = NX.open(a, i); if (!r) return; const f = D.FURNITURE[r.furn], home = a.hown ? 'furniture' : 'keep';
  if (r.lc) { ledSweep(a); credit(a, r.lc); ledSweep(a, '🎁 กล่องครบ 5 ทาง'); }
  if (r.gem) a.gems = (a.gems || 0) + r.gem;
  if (f) { let k = r.furn; for (let n = 2; furnOf(a).includes(k); n++) k = r.furn + '#' + n; a[home] = [...(a[home] || []), k]; wdAt = 0; toast(a, `ได้ ${f.icon}${f.name} ฟรี 1 ชิ้น อยู่ในคลังบ้านแล้ว`, '🎁'); }
  markMe(a);
}
// 🥚 pet breeding at ลุงทุ่ง's → server/town_breed.js
let sealN = 0;   // 🏅 the last town number given out (saved with the town: a deleted account never gives its number back)
let brdFirst = {};   // who found each secret mix first (login, saved with the town)
// 📔 the town book (rules: server/tour.js). Every change of a player ends in meView: that is where a new stamp is noticed, whatever way it was earned
function tourSync(a) {
  const r = TR.sync(a, dayNum()); if (!r.first && !r.got.length) return; a.sd = true; dirty = true;
  if (r.got.length && a.ws) setImmediate(() => { if (!a.ws) return; send(a, { t: 'tour', got: r.got }); for (const k of r.got) nxEv(a, 't.' + k); });
}
const tourSee = a => { if (a.guest) return null; tourSync(a); return TR.view(a); };
function tourHint(a, ev) {   // 💡 told once what just happened is over (its own stamp counts first). Newcomers: not while their first goals or the signs still lead them
  if (TR.HINTS[ev] && a.ws && !a.guest) setImmediate(() => { try {
    if (!a.ws) return; tourSync(a);
    const h = TR.hint(a, ev, dayKey(), (!a.ob || !!a.ob.done) && !(a.nx && NX.auto(a, nxStop()))); if (h) { a.sd = true; send(a, { t: 'tour', hint: h }); }
  } catch (e) { console.error('tourHint', e.message); } });
}
function tourMsg(a, m) {
  if (!cd(a, 'tour' + String(m.op).slice(0, 5), 150, true)) return;
  if (m.op !== 'claim') { if (TR.op(a, m)) { a.sd = true; markMe(a); } return; }
  const g = TR.claim(a, +m.i); if (!g) return;
  a.gems = (a.gems || 0) + g; a.sd = true; markMe(a); send(a, { t: 'tour', paid: g }); toast(a, `ได้เพชร ${g} เม็ด จากสมุดเที่ยวเมือง`, '💎');
}
function nxMsg(a, m) {
  if (!a.nx || !cd(a, 'nx' + String(m.op).slice(0, 5), 120, true)) return;
  if (m.op === 'pick') {
    const id = NX.pick(a, Math.trunc(+m.i), nxCtx(a)); markMe(a);
    const k = id === 'furn' && NX.gift(a), f = k && D.FURNITURE[k];
    if (f) { a.furniture = [...(a.furniture || []), k]; wdAt = 0; toast(a, `ได้ ${f.icon}${f.name} ฟรี 1 ชิ้น อยู่ในคลังบ้านแล้ว`, '🎁'); }
    return send(a, { t: 'next', go: id });
  }
  if (m.op === 'box') return nxOpen(a, Math.trunc(+m.i));
  if (m.op === 'shown') NX.shown(a, nxStop()); else if (m.op === 'x' || m.op === 'idle') NX.closed(a, m.op); else if (m.op === 'off') NX.setOff(a, m.on ? 0 : 1); else return;
  markMe(a);
}
function quest(a, type, n = 1, catchInfo = null) {
  ledSweep(a);
  if ((type === 'work' || type === 'deliver' || type === 'treat' || type.startsWith('job_') || type === 'sell' && a.career === 'merchant') && now() - (a._jd || 0) > 1500) { a._jd = now(); stat(a, 'jobDone'); tgRun(a, 'job'); nxEv(a, 'task'); }   // 📕 any career task (one per action, even if it fires two quest types)
  nbEv(a, type === 'eat' ? 'buy' : type, n); obEv(a, type); coopEv(a, type, n); tgRun(a, 'q.' + type); nxEv(a, 'q.' + type, n);
  const evs = Q.progress(a, type, n); ledSweep(a, '📜 รางวัลเควสต์');
  for (const e of evs) {
    if (catchInfo) catchInfo.quests.push(e);
    else send(a, { t: 'quest', ...e });
    if (e.kind === 'all') feed(`📜 ${a.name} ทำเควสต์ประจำวันครบทั้ง 3 ข้อ! (ติดต่อกัน ${e.streak} วัน)`);
    if (e.kind === 'wall') { feed(`🗓️ ${a.name} ทำเควสต์รายสัปดาห์ครบทั้งหมด!`); stat(a, 'weekAll'); }
  }
  markMe(a);
}
// each merchant has their own allocation at the warehouse that refills over time, so merchants never empty the shelves on each other
function wstock(a, id) {
  const it = D.ITEMS[id], t = now(); a.wst = a.wst || {};
  const e = a.wst[id] || (a.wst[id] = [it.stock, t]);
  e[0] = Math.min(it.stock, e[0] + (t - e[1]) / 1000 / it.refill); e[1] = t;
  return e[0];
}
const wstockView = a => Object.fromEntries(Object.keys(D.ITEMS).filter(k => D.ITEMS[k].wholesale).map(k => [k, Math.floor(wstock(a, k))]));
// shops get tired of the same goods from the same seller: each merchant has their own price pressure per item (recovers ~0.4%/s)
function msat(a, id) {
  const t = now(); a.msat = a.msat || {}; const e = a.msat[id] || (a.msat[id] = [1, t]);
  e[0] = Math.min(1, e[0] + (t - e[1]) / 1000 * 0.004); e[1] = t; return e;
}
// what the market's buyers pay this player per unit for their own trade's goods (merchant goods, chef dishes): shown in the sell tab
function tradePrices(a) {
  const kind = { merchant: 'goods', chef: 'meal' }[a.career]; if (!kind) return null;
  const out = {}; for (const id in a.inv) if (a.inv[id] > 0 && D.ITEMS[id]?.kind === kind) { const p = npcBuyPrice(a, id, NPC_BUY) * msat(a, id)[0]; out[id] = Math.round(kind === 'meal' ? p + CHEF.lvBonus(chefM(id), p, 1, jobPay(a)) : p * jobPay(a)); }   // (the same sum as a real sale)
  return out;
}
// ⚡ energy history for the admins (last hour, in memory): what used it and where it came back from
// 🛡️ silent cheat watch: suspicious events are only counted (nobody is told, nothing is announced); admins review them in God
// mode (player card + "ผู้เล่นน่าสงสัย" list). Speed / wall / distance cheats are already refused by the server; this keeps the evidence.
const SUS_W = { bandev: 10, speed: 1, wall: 2, far: 1, flood: 3, bot: 6, doc: 10, docbot: 20, hcfail: 8, hcfast: 4, marathon: 1, untrusted: 5 };
const SUS_NM = { bandev: 'เล่นจากเครื่องของบัญชีที่ถูกแบน', hcfail: 'ไม่แตะยืนยันตัวตนใน 90 วิ', hcfast: 'แตะยืนยันเร็วเกินคน', marathon: 'เล่นต่อเนื่องเกิน 2 ชม.', untrusted: 'คลิกที่มาจากสคริปต์', docbot: 'หมอตอบจังหวะเท่ากันทุกเคส (เหมือนบอท)', speed: 'เดินเร็วเกิน', wall: 'ทะลุกำแพง', far: 'กดจากระยะไกล', flood: 'ส่งคำสั่งรัว', bot: 'จังหวะกดเหมือนบอท', doc: 'หมอตอบเร็ว/ถูกผิดปกติ' };
// 🔗 which devices / networks an account plays from (last 8 of each): same device = very likely the same person; same network
// is only a hint (phone carriers share addresses). A device with a banned account cannot make new accounts.
const banOn = x => !!(x?.ban && (!x.ban.until || x.ban.until > now()));
function seenOn(a, ws) {
  const add = (k, v) => { if (!v) return; const L = (a[k] || []).filter(x => x !== v); L.push(v); a[k] = L.slice(-8); };
  add('devs', ws.dev); add('ips', ws.ip); a.sd = true;
  if (ws.dev && !isAdmin(a) && [...accounts.values()].some(o => o !== a && banOn(o) && (o.devs || []).includes(ws.dev))) sus(a, 'bandev');
}
const devBanned = dev => !!dev && [...accounts.values()].some(o => banOn(o) && (o.devs || []).includes(dev));
function altsOf(a) {
  const out = [];
  for (const o of accounts.values()) {
    if (o === a || !o.login) continue;
    const dev = (o.devs || []).some(d => (a.devs || []).includes(d)), ip = !dev && (o.ips || []).some(i => (a.ips || []).includes(i));
    if (dev || ip) out.push({ login: o.login, name: o.name, how: dev ? 'เครื่องเดียวกัน' : 'เน็ตเดียวกัน', ban: banOn(o) ? 1 : 0 });
  }
  return out.sort((p, q) => (p.how === q.how ? 0 : p.how === 'เครื่องเดียวกัน' ? -1 : 1)).slice(0, 10);
}
// 🚫 automatic 24 h suspension when the evidence is strong (scripted clicks, robot rhythm, ignored person-checks); admins are told
// only signals a person cannot produce by accident; a missed person-check (phone locked, gone for lunch) is left to the admins
const AUTO_BAN = { untrusted: 5, bot: 3 };
function autoBan(a, kind) {
  if (isAdmin(a) || banOn(a) || !AUTO_BAN[kind]) return;
  const n = (a.susL || []).filter(([t, k]) => k === kind && now() - t < 86400e3).reduce((s0, r) => s0 + r[2], 0);
  if (n < AUTO_BAN[kind]) return;
  const why = `ระบบตรวจพบ: ${SUS_NM[kind] || kind} ${n} ครั้งใน 24 ชม.`;
  a.ban = { until: now() + 86400e3, why, by: 'ระบบอัตโนมัติ', at: now() }; a.sd = true; dirty = true;
  if (a.ws) { send(a, { t: 'kicked', msg: `บัญชีถูกระงับ 24 ชั่วโมง · ${why}` }); try { a.ws.close(); } catch { } detach(a); }
  console.log(`[autoban] ${a.login}: ${why}`);
  for (const o of online.values()) if (isAdmin(o)) toast(o, `🚫 ระงับอัตโนมัติ 24 ชม.: ${a.name} (${a.login}) · ${why}`, '🛡️', false);
}
function sus(a, kind) {
  const t = now(), L = a.susL || (a.susL = []), last = L[L.length - 1];
  if (last && last[1] === kind && t - last[0] < 60000) last[2]++; else L.push([t, kind, 1]);   // one row a minute per kind
  while (L.length && t - L[0][0] > 7 * 86400e3) L.shift(); if (L.length > 400) L.shift(); a.sd = true;
  autoBan(a, kind);
}
function susSum(a) {   // the last 24 h: counts per kind and a weighted score (a few speed/far/wall hits are normal lag)
  const by = {}; for (const [t, k, n] of a.susL || []) if (now() - t < 86400e3) by[k] = (by[k] || 0) + n;
  const df = docFlag(a); if (df?.sus) by.doc = 1; if (df?.bot) by.docbot = 1;
  const score = Object.entries(by).reduce((s0, [k, n]) => s0 + (SUS_W[k] || 1) * (k === 'speed' || k === 'far' || k === 'wall' ? Math.max(0, n - 20) : n), 0);
  return { score, rows: Object.entries(by).map(([k, n]) => [SUS_NM[k] || k, n]) };
}
// robot timing: a person never taps at exactly the same rhythm; 15 actions in a row with almost no jitter is a script
function botBeat(a) {
  const t = now(), T = a.beat || (a.beat = []); T.push(t); if (T.length > 16) T.shift();
  if (T.length < 16 || t - T[0] > 120000) return;
  const g = T.slice(1).map((x, i) => x - T[i]), mean = g.reduce((p, q) => p + q, 0) / g.length, sd = Math.sqrt(g.reduce((p, q) => p + (q - mean) ** 2, 0) / g.length);
  if (mean > 300 && sd < 25) { sus(a, 'bot'); a.beat = []; hcSend(a, 'bot'); }
}
// 🍗 eat: fills hunger, or (hunger off, server/vitals.js) gives energy instead; returns the energy gained
function eatFeed(a, hunger, why) {
  if (!hunger) return 0;
  if (!VITALS.OFF.hunger) { a.hunger = Math.min(100, (a.hunger || 0) + hunger); return 0; }
  const g = Math.max(0, Math.min(eCap(a), (a.energy || 0) + VITALS.foodEnergy({ hunger })) - (a.energy || 0));
  if (g > 0) { enLog(a, g, why); a.energy += g; }
  return g;
}
function enLog(a, d, why) {
  if (!d) return; const t = now(), L = a.enLog || (a.enLog = []);
  const last = L[L.length - 1]; if (last && last[2] === why && t - last[0] < 60000) { last[1] += d; last[3]++; return; }   // one row a minute per reason
  L.push([t, d, why, 1]); while (L.length && t - L[0][0] > 3600e3) L.shift(); if (L.length > 300) L.shift();
}
function enSum(a) {
  const L = (a.enLog || []).filter(r => now() - r[0] < 3600e3), by = {};
  for (const [, d, why, n] of L) { const k = d < 0 ? '-' + why : why; const o = by[k] || (by[k] = [k, 0, 0]); o[1] += d; o[2] += n; }
  return { now: Math.round(a.energy), rows: Object.values(by).map(([k, d, n]) => [k, Math.round(d * 10) / 10, n]).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])).slice(0, 8) };
}
function spend(a, e) {
  if (OB.on(a)) return true;   // 🎓 no energy cost while learning
  e = Math.ceil(e * D.ENERGY_MUL * BF.spend(a, now()));   // 💪 a chef dish makes work lighter   // work and quests tire you more: the amusement park is where you get it back
  if (a.energy < e) { toast(a, `พลังงานไม่พอ (ต้องใช้ ${e}) ไปเล่นสวนสนุก 🎡 หรือนอนพักที่เตียงในบ้าน 🛏️`, '😴', false); return false; }
  a.energy -= e; enLog(a, -e, 'ใช้ทำงาน/ภารกิจ');
  a.hunger = Math.max(0, a.hunger - e * 0.12);
  if (a.energy < 20) infect(a, 'exhaust', 0.1);
  return true;
}
function pay(a, amount) {
  const card = MONEY.takeCard(a, amount);   // 💳 short on cash: the rest is paid from the bank account
  if (card < 0) { toast(a, `เงินไม่พอ (ต้องใช้ ${money(amount)} · เงินสด+ในบัญชีไม่ถึง)`, '💸', false); return false; }
  if (card > 0) toast(a, `💳 ตัดบัตร ${money(card)} จากบัญชีธนาคาร`, '💳');
  if (amount > 0 && a.money === 0) funEgg(a, 'zero_cash');
  return true;
}
// 🛏️ every bed (home, condo, gang base) shares one 2-minute sleep wait; say clearly how long is left (user-set 10 Dec)
function sleepCd(a, quiet) { const t = now(), left = (a.cd.homesleep || 0) - t; if (left > 0 && !godNoCd(a)) { if (!quiet) toast(a, `😴 เพิ่งนอนไป ทุกเตียงใช้เวลาพักร่วมกัน · นอนได้อีกใน ${Math.ceil(left / 1000)} วินาที`, '⏳', false); return false; } return cd(a, 'homesleep', 120000, true); }
function cd(a, key, ms, quiet) {
  const t = now();
  if (godNoCd(a)) { a.cd[key] = 0; return true; }
  if ((a.cd[key] || 0) > t) { if (!quiet) toast(a, `รออีก ${Math.ceil((a.cd[key] - t) / 1000)} วินาที`, '⏳', false); return false; }
  a.cd[key] = t + ms; return true;
}
const hasUmb = a => (a.inv?.umbrella || 0) > 0;   // ☂️ an umbrella in the bag keeps you dry in the rain
function addItem(a, id, n) { a.inv[id] = (a.inv[id] || 0) + n; if (a.inv[id] <= 0) delete a.inv[id]; }
function need(a, career) {
  if (allJobs(a)) return true;                       // admins can do every job's work (switchable)
  if (a.career !== career) {
    const c = D.CAREERS[career], w = c.where && ST[c.where];
    toast(a, `ต้องเป็น${c.name}ก่อน — ไปสมัครงานที่ ${w ? w.label : '-'}`, '🚫', false); return false;
  }
  return true;
}
// 🎊 promotions = office titles reached (Lv.2 … CEO); counted from the level, so a jump of several levels or work past CEO still counts
const promoSync = a => { if (a.xp?.office) stat(a, 'promo', Math.min(lvl(a, 'office'), D.OFFICE_TITLES.length) - 1, true); };
function workPart(a, c, n = 1) { if (a.inv) { const pk = GR.workDrop(a, c, n); if (pk) toast(a, `ได้ ${D.ITEMS[pk].icon}${D.ITEMS[pk].name} · ใช้อัปเกรดอุปกรณ์ หรือขายที่ตลาดกลาง`, '🔩'); } }
function addXp(a, n = 1, c = a.career, raw) {   // raw: office shift (a whole office-XP)   // c: the job whose work this was (admins can do any job's work, so it may not be their own career)
  if (!c || c === 'none' || !D.CAREERS[c]) return;
  const before = lvl(a, c), g = JX.gain(c, before, n, raw) * BF.xp(a, now());   // 📚 gang HQ buff
  if (!(c === 'office' && raw)) workPart(a, c, n);   // the office's end-of-day XP already dropped its parts per delivery
  a.xp[c] = +((a.xp[c] || 0) + g).toFixed(3); markMe(a);
  if (c === 'office') promoSync(a);
  if (c !== 'office' && lvl(a, c) > (a.stats?.['lv_' + c] || 0)) stat(a, 'lv_' + c, lvl(a, c), true);
  if (c !== a.career) { if (lvl(a, c) > before) toast(a, `🎉 เลเวลอาชีพ${D.CAREERS[c].name}อัปเป็น Lv.${lvl(a, c)}!`, '🎉'); return; }
  if (c === 'office' && lvl(a) > before && lvl(a) <= D.OFFICE_TITLES.length) {   // 🎊 promotion, whatever gave the XP (shift, mission, typing game)
    const ti = D.OFFICE_TITLES[lvl(a) - 1]; feed(`🎊 ${a.name} ได้เลื่อนตำแหน่งเป็น${ti}`); toast(a, `🎊 ได้เลื่อนตำแหน่งเป็น${ti}! เงินเดือนขึ้น`, '🎊');
  }
  if (lvl(a) > before) offerStarter(a, 'lv');
  { const L = lvXp(c, a.xp[c] || 0), d = dayKey(), bL = lvXp(c, (a.xp[c] || 0) - g), ok = rkOk(a, c, bL), due = RANK.salaryDue(c, L, a.salD, d, ok);   // 💰 base salary: first work of the day
    if (due) { a.salD = d; credit(a, due); toast(a, `💰 เงินเดือนฐาน (${RANK.titleOf(c, RANK.held(L, ok))}) +${due.toLocaleString()} LC`, '💰'); }
    const rb = RANK.rankOf(bL), ra = RANK.rankOf(L);
    if (ra > rb && ra > ok) toast(a, `🎖️ เลเวลถึงแล้ว! ไปสอบเลื่อนขั้นเป็น${RANK.titleOf(c, ok + 1)}ที่ NPC อาชีพ`, '🎖️');   // the exam decides the promotion
  }
  if (c !== 'office' && lvl(a) > before) { toast(a, `🎉 เลเวลอาชีพ${D.CAREERS[c].name}อัปเป็น Lv.${lvl(a)}! ได้เงินจากงานเพิ่มเป็น +${Math.round((jobPay(a) - 1) * 100)}%`, '⭐'); if (lvl(a) % 5 === 0) feed(`⭐ ${a.name} เลเวล${D.CAREERS[c].name}ถึง Lv.${lvl(a)}`); }
}
const LICENSE_YEAR = 12 * D.MONTH_DAYS * D.DAY_MS;
const hasLic = (a, id) => (a.licenses || []).includes(id);   // 🪪 good for life (renewals ended)
// fishing is open to everyone; its own level comes from catches (stored as xp.fisher)
const rodOf0 = a => D.RODS[(a.rods || []).includes(a.rodEq) ? a.rodEq : (a.rods || [])[0]] || null;
const rodOf = rodOf0;   // the rod in hand (🎣 the upgraded reel helps the fight instead: FISHF.fight)
const fishLv = a => Math.min(D.FISHING.maxLv, 1 + Math.floor((a.xp?.fisher || 0) / D.FISHING.xpPerLv));

const NPC_BUY = 0.3;                         // NPC shops buy at a fraction of what players pay each other
const NPC_SELL = 2.5;
const FISH_RATE = 0.45;
// chefs: a dish sells to the restaurants for what its ingredients cost at the kitchen counter + a cook's fee
// (12 energy a dish, ~0.75 dishes a minute on natural energy => ~55 LC/min at Lv.1, on par with police; cheaper ingredients bought from players are extra profit)
const CHEF_MARGIN = 72;   // the old flat fee; dishes now pay by steps: chefM(id) (server/chef.js)
const R_BY = Object.fromEntries(D.RECIPES.map(r => [r.id, r])), chefM = id => R_BY[id] ? CHEF.margin(R_BY[id]) : CHEF_MARGIN;
const CHEF_COST = Object.fromEntries(D.RECIPES.map(r => [r.id, Object.entries(r.in).reduce((s, [k, q]) => s + Math.ceil(D.ITEMS[k].base * 1.3) * q, 0)]));                       // the fish club pays this share of the market price (fishing sits just above begging on the pay ladder)                         // ...and sell at a big markup
function marketPrice(id) {
  const it = D.ITEMS[id];
  let p = it.base * market[id].mult;
  if (ev('festival') && (it.kind === 'meal' || it.kind === 'goods')) p *= 1.2;
  if (ev('drought') && it.kind === 'crop') p *= 1.3;
  return p;
}
function npcBuyPrice(a, id, rate = FARM.npcRate(D.ITEMS[id], NPC_BUY)) {
  const it = D.ITEMS[id];
  let b = 1;
  if (a.career === 'merchant' && it.kind === 'goods') rate = 0.74 + Math.min(0.08, 0.01 * (lvl(a, 'merchant') - 1));   // shops restock from merchants
  else if (a.career === 'merchant') b += 0.05;
  if (a.career === 'chef' && it.kind === 'meal' && CHEF_COST[id]) return CHEF.worth(R_BY[id], CHEF_COST[id], it.base) * marketPrice(id) / it.base;   // restaurants pay chefs the ingredients (kitchen price) plus a fixed cook's fee, so every recipe pays about the same
  if (a.career === 'farmer' && it.kind === 'crop' && !it.ranch) b += 0.08;
  if (a.career === 'rancher' && it.ranch) b += 0.08;
  if (it.kind === 'fish') b += 0.01 * Math.min(8, fishLv(a) - 1);
  if (a.career === 'shaman' && it.kind === 'fish') b += 0.2;   // 🧿 nobody dares haggle with a shaman       // experienced anglers know the buyers
  return marketPrice(id) * rate * b;
}
const npcSellPrice = id => Math.ceil(D.ITEMS[id].base * NPC_SELL);
const worth = a => WORTH.worth(a, D, { stocks: stockValue(a), held: BD.held(a) });   // server/worth.js

// ------------------------------------------------------------------ persistence
const PET_LEASH = 800;
const SAVE_KEYS = ['shift', 'stkP', 'yg', 'hireR', 'gymB', 'fam', 'rf', 'brd', 'tour', 'nx', 'fxp', 'gc', 'wgs', 'wgo', 'ut', 'freeD', 'monkAt', 'monkFull', 'tid', 'ob', 'hoe', 'fseed', 'ftk', 'bb', 'aucS', 'aucD', 'sbC', 'sbT', 'plk', 'plkd', 'kord', 'kst', 'cfKing', 'alb', 'albDone', 'phd', 'pph', 'phst', 'phKing', 'avp', 'cul', 'sh', 'tg', 'lastOn', 'paidM', 'freeRn', 'rnCard', 'alms', 'dogNext', 'thiefNext', 'icuNext', 'box', 'salD', 'rkOk', 'misFan', 'arcEp', 'gup', 'gfree', 'gall', 'down1129', 'admEggs', 'admRm', 'kpick', 'lastDid', 'ranch', 'gymPass', 'eB', 'eBd', 'gymT', 'n3', 'ghostGot', 'bus99', 'condo', 'nmBag', 'pushBack', 'npcLove', 'nanFix', 'nanGem', 'devs', 'ips', 'ban', 'susL', 'docLog', 'mis', 'case', 'misNext', 'detNext', 'cases', 'docjob', 'dogq', 'ev7', 'lk', 'paidG', 'vipT', 'tpass', 'tpassP', 'tpassN', 'stBuy', 'offT', 'offN', 'paidN', 'paidThb', 'vipGot', 'remind', 'ledger', 'ledBal', 'lastOff', 'hfl', 'hwl', 'hdeco', 'koDay', 'luxT', 'useDay', 'tax', 'fuelDay', 'fuelDue', 'lotto', 'lottoRes', 'jgDay', 'santa', 'rcode', 'refBy', 'refN', 'refPend', 'refPaid', 'actMin', 'pnames', 'leash', 'leashOn', 'gang', 'gpd', 'mpd', 'idd', 'v', 'login', 'name', 'salt', 'hash', 'avatar', 'money', 'energy', 'hunger', 'health', 'career', 'licenses', 'xp', 'inv', 'x', 'y', 'earned',
  'created', 'prayDay', 'prayDays', 'folk', 'ms', 'endings', 'playMin', 'projUse', 'gsw', 'festGot', 'quests', 'qStreak', 'lastLogin', 'loginStreak', 'loginDays', 'seal', 'wquests', 'keep', 'homeBook', 'passport', 'lifeGoal', 'achGot', 'tools', 'vehicles', 'ride', 'gems', 'house', 'furniture', 'hlv', 'fpos', 'yz', 'ycrops', 'yfree', 'wst', 'msat', 'stocks', 'bank', 'bankT', 'loan', 'dz', 'awake', 'listings',
  'phone', 'contacts', 'stats', 'ach', 'title', 'jobChanges', 'enrolled', 'classes', 'office', 'garden', 'rent', 'houseSale', 'houseRent', 'down', 'happy', 'bills', 'billMonth', 'usage', 'utilOff', 'wanted', 'crimes', 'craving', 'gender', 'look', 'wardrobe',
  'balloons', 'balloon', 'auras', 'aura', 'stallTheme', 'stallThemes', 'hwD', 'hwN', 'hdD', 'hdL', 'eggs', 'mlN', 'blk', 'pwa', 'apology1204', 'fortune', 'god', 'rod', 'rods', 'rodEq', 'fairGD', 'hqgd', 'fairGN', 'yfreeEver', 'hideJob', 'hideSp', 'outfit', 'ofg', 'outfits', 'licExp', 'uniX', 'uniOk', 'phoneAsk', 'school', 'pic', 'spic', 'umbc', 'crook', 'redeem', 'rbin', 'loot', 'mail', 'fishdex', 'fcol', 'merit', 'lbn', 'lbnSeen', 'aq', 'seen', 'push', 'pushDay', 'nb', 'nbw', 'cz', 'tix', 'pyd', 'pydSet', 'card', 'pets', 'pet', 'show', 'frames', 'frame', 'egg', 'tome', 'tomeC', 'tomeMail', 'moments', 'riderBike', 'policeCar', 'gsub', 'pinLock', 'pinBad', 'gmail', 'stok', 'hown', 'bless', 'almsDay', 'adDay', 'adN',
  // 💞 marriage, 🗝️ the treasure cave, 🏡 home likes, 🎣 fish records, weekly titles, work caps, 🍸 how drunk (these were never saved: lost on every restart)
  'hfree', 'bf', 'bids', 'vpaint', 'lbc',   // 📢 buy orders hold real money · 🏠 free-home refund done (must survive restarts or the refund repeats) · 🍳 food buffs
  'cook', 'ep', 's2', 's3', 'gwc', 'petBond', 'mlDay', 'hgd', 'hgw', 'hgBest', 'spouse', 'bond', 'divAt', 'ring', 'dg', 'dgc', 'dgBest', 'dgw', 'dgd', 'dgTorch', 'dgPot', 'dgCharm', 'dgKing', 'cpKing', 'homeKing', 'fcKing', 'richKing', 'hl', 'hlp', 'fishRec', 'wk', 'mgDay', 'mgPaid', 'jgNext', 'dk', 'virtue', 'jail', 'wantedT', 'arrPaid', 'vRel'];
let shiftPaid = 0; const SHIFT_FIX = Date.parse('2026-12-24T09:59:00Z');   // ↩️ shift helpers bought twice: paid back once, saved in __meta
let nextListing = 1, botCap = 6;   // AI townsfolk still in town (counts down to 0, saved)
async function load() {
  const rows = await store.loadAll();
  const meta = rows.find(r => r && r.login === '__meta'); if (meta) { if (meta.mayor !== undefined) mayor = meta.mayor; if (meta.reviews) reviews = meta.reviews; if (Array.isArray(meta.gameReviews)) gameReviews = meta.gameReviews; loadGrevDisk(); if (meta.mods) mods = meta.mods; if (meta.ghosts) ghosts = meta.ghosts; if (meta.richWk) richWk = meta.richWk; if (meta.lotto) lotto = meta.lotto; if (meta.econLog) econLog = meta.econLog; if (meta.auc) auc = meta.auc; if (meta.coop) coop = meta.coop; if (meta.paperLogs) paperLogs = meta.paperLogs; if (meta.paperWho) paperWho = meta.paperWho; if (Array.isArray(meta.paperAds)) paperAds = meta.paperAds; if (meta.spon) spon = meta.spon; if (meta.nm) nm = meta.nm; if (meta.proj) { proj = meta.proj; for (const d of proj.done) projPlace(d.id); } if (meta.znDone) znDone = meta.znDone; if (meta.riftLastKey) riftLastKey = meta.riftLastKey; if (meta.wwDone) wwDone = meta.wwDone; /* a restart must not re-open today's rift / werewolf night */ if (meta.payOrders) payOrders = meta.payOrders; if (Array.isArray(meta.paidSlips)) paidSlips = meta.paidSlips; if (meta.ideas) { ideas = meta.ideas; ideaSeq = Math.max(+meta.ideaSeq || 0, 1 + Math.max(0, ...ideas.map(x => x.id))); } if (meta.elect) elect = meta.elect; if (Array.isArray(meta.gangsGone)) gangsGone = meta.gangsGone; for (const g of meta.gangs || []) { gangs.set(g.id, g); gangSeq = Math.max(gangSeq, (+String(g.id).slice(1) || 0) + 1); } if (meta.dst?.pts) dst = meta.dst; hqRefit(); if (!dst.back) { dst.back = 1; for (const g of gangs.values()) if (GHQ.lost(g, GDC.WH)) { g.hqf = 1; hqBack.push(g); } } for (const g of gangs.values()) if (g.hq) { hqTiles(g.hq, true); if (g.hq.sl == null) g.hq.sl = hqSlot(); GDC.migrate(g); GDC.ensureWh(g); ghqFit(g); } bugs = meta.bugs || []; if (meta.botCap != null) botCap = meta.botCap; if (meta.ann != null) announceText = meta.ann; if (meta.fishRecs) fishRecs = meta.fishRecs; if (meta.fc && meta.fc.end > now()) fc = meta.fc; if (meta.fcDay) fcDay = meta.fcDay; if (meta.tomeFirst) tomeFirst = meta.tomeFirst; if (meta.eggCounts) eggCounts = meta.eggCounts; if (meta.tomeAnn != null) tomeAnn = meta.tomeAnn; }
  vapidKeys = PUSH.init(meta?.vapid); if (!meta?.vapid && vapidKeys) gdirty();   // 🔔 push keys live with the town data (they must survive deploys)
  if (Array.isArray(meta?.possBook)) possBook = meta.possBook;
  if (Array.isArray(meta?.onLog)) onLog = meta.onLog; if (meta?.useLog) useLog = meta.useLog; if (meta?.rsUndo) rsUndo = meta.rsUndo;
  if (Array.isArray(meta?.plazaStatues?.top)) plazaStatues = meta.plazaStatues;
  if (meta?.xmasPush) xmasPush = meta.xmasPush; if (meta?.gachaOn) gachaOn = 1; if (meta?.godGoals) godGoals = meta.godGoals; if (meta?.shiftPaid) shiftPaid = 1; if (meta?.brdFirst) brdFirst = meta.brdFirst; sealN = +meta?.sealN || 0;
  clockSw = meta?.clockSw || D.clockSwitchAt(now()); D.setClockSwitch(clockSw); if (!meta?.clockSw) gdirty();   // 🌙 the 42-minute day starts at this dawn (kept forever)
  const gap = meta?.savedAt ? Math.max(0, now() - meta.savedAt) : 0;   // how long the server was down (deploy): police cases get that time back
  for (const r of rows) if (r && r.name) { const a = hydrate(r); if (a.dogq?.until) a.dogq.until += gap;
    for (const k of ['mis', 'case']) if (a[k]?.until) { a[k].until += gap; if (a[k].t0) a[k].t0 += gap; } if (a.sh?.cur) a.sh.until += gap;
    if (a.cook) { const _r = D.RECIPES.find(x => x.id === a.cook.rid); if (_r) for (const [_k, _q] of Object.entries(_r.in)) addItem(a, _k, _q * (a.cook.n || 1)); a.cook = null; a.sd = true; dirty = true; }
    if (a.fishRec && a.login && a.login !== '__meta') { for (const [_fid, _kg] of Object.entries(a.fishRec)) if (_kg > 0 && (!fishRecs[_fid] || _kg > fishRecs[_fid].kg)) { fishRecs[_fid] = { n: a.name, l: lk(a), kg: _kg, t: now() }; bugsDirty = true; dirty = true; } }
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
const recOf = a => Object.fromEntries(SAVE_KEYS.map(k => [k, a[k]]));
function metaRec() {
  return { login: '__meta', savedAt: now(), clockSw, gachaOn, shiftPaid, brdFirst, sealN, rsUndo, vapid: vapidKeys, onLog, useLog, xmasPush, bugs, mods, botCap, ann: announceText, gangs: [...gangs.values()], gangsGone, dst, mayor, elect, ghosts, richWk, plazaStatues, ideas, ideaSeq, reviews, godGoals, gameReviews, lotto, znDone, riftLastKey, wwDone, payOrders, paidSlips, fishRecs, fc, fcDay, tomeFirst, tomeAnn, eggCounts, auc, proj, coop, paperLogs, paperWho, paperAds, spon, nm, econLog, possBook };
}
let loaded = false;   // nothing is ever saved until the players were read in (a failed boot must never write an empty town)
async function save(force) {
  if (!loaded) return;
  if (force && saving) { for (let i = 0; i < 40 && saving; i++) await new Promise(r => setTimeout(r, 50)); }
  if ((!dirty && !force) || saving) return;
  saving = true; dirty = false;
  const rec = recOf;
  const changed = [...accounts.values()].filter(a => a.ws || a.sd); changed.forEach(fixMoney);
  const meta = metaRec(), wroteBugs = bugsDirty; bugsDirty = false;
  const off = changed.filter(a => !a.ws); off.forEach(a => { a.sd = false; });   // cleared BEFORE the write: a change made while it runs marks them again
  try {
    await store.save(changed.map(rec).concat((wroteBugs || force) ? [meta] : []), function* () { for (const a of [...accounts.values()]) yield rec(a); yield meta; }, false);   // lazy: the store encodes a few at a time
  } catch (e) { off.forEach(a => { a.sd = true; }); dirty = true; if (wroteBugs) bugsDirty = true; console.error('save failed:', e.message); }
  saving = false;
}

// ------------------------------------------------------------------ stock market
const mkt = D.STOCKS.map(s => ({ ...s, lp: Math.log(s.base), hist: [] }));
let stockI = 0;                                         // index of the last finished candle
const STOCK_V2 = Math.floor((Date.parse('2026-11-23T00:00:00+07:00') - D.STOCK.epoch) / D.STOCK.candleMs);   // candles from here on use the calmer model
const STOCK_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data'), STOCK_CAP = 150000, STOCK_V3 = Math.floor((Date.parse('2026-12-02T00:00:00+07:00') - D.STOCK.epoch) / D.STOCK.candleMs), STOCK_SALT = SK.salt(STOCK_DIR);   // v3: secret noise from 2 Dec   // most a player may have in one stock (at today's price): the market is a side bet, not a money press
// prices go on from the file on the data volume (v4, server/stocks.js); no file yet = the old prices are played up to now once, so v4 starts where they stood
{ const n = Math.floor((Date.now() - D.STOCK.epoch) / D.STOCK.candleMs), i0 = SK.load(STOCK_DIR, mkt);
  if (i0 < 0) for (let i = 1; i <= n; i++) SK.candle(mkt, i, null, STOCK_V2, STOCK_V3, STOCK_SALT, D.STOCK.keep); else for (let i = i0; i < n; i++) SK.candle4(mkt, D.STOCK.keep);
  stockI = Math.max(n, i0); SK.keepState(STOCK_DIR, mkt, stockI); }
const stockPrice = id => { const s = mkt.find(x => x.id === id); return s ? s.hist[s.hist.length - 1][3] : 0; };
function stockTick() {
  const n = Math.floor((Date.now() - D.STOCK.epoch) / D.STOCK.candleMs);
  if (stockI >= n) return; while (stockI < n) { stockI++; SK.candle4(mkt, D.STOCK.keep); wdAt = 0; } SK.keepState(STOCK_DIR, mkt, stockI);
}
const stockView = () => ({ i: stockI, ms: D.STOCK.candleMs, l: mkt.map(s => { const h = s.hist, c = h[h.length - 1][3], p = h[Math.max(0, h.length - 49)][3]; return [s.id, c, +((c / p - 1) * 100).toFixed(2), h.slice(-24).map(x => x[3])]; }) });
const stockValue = a => Object.entries(a.stocks || {}).reduce((t, [id, [q]]) => t + q * stockPrice(id), 0);
function bankOp(a, m) {   // deposit / withdraw / borrow / repay: at the bank counter or from the phone
  accrue(a);
  let amt = Number.isFinite(+m.amt) ? Math.floor(+m.amt) : 0;
  if (amt <= 0) return toast(a, 'ใส่จำนวนเงินก่อน', '⚠️', false);
  if (m.a === 'deposit') { amt = Math.min(amt, Math.floor(a.money)); if (amt <= 0) return toast(a, 'ไม่มีเงินสดให้ฝาก', '💸', false); a.money -= amt; a.bank += amt; toast(a, `ฝากเงิน ${money(amt)}`, '🏦');
    { const fk = COACH.bankGift(a); if (fk && D.FURNITURE[fk]) { if (a.hown) a.furniture = [...(a.furniture || []), fk]; else a.keep = [...(a.keep || []), fk]; a.sd = true; toast(a, `🎁 ธนาคารมอบของขวัญเปิดบัญชี: ${D.FURNITURE[fk].icon || '🪴'} ${D.FURNITURE[fk].name} (อยู่ในคลังบ้าน)`, '🏦'); } } }   // 🧭 coach: first deposit = 1 furniture
  if (m.a === 'withdraw') { amt = Math.min(amt, Math.floor(a.bank)); if (amt <= 0) return toast(a, 'ไม่มีเงินในบัญชี', '💸', false); a.bank -= amt; a.money += amt; toast(a, `ถอนเงิน ${money(amt)}`, '🏦'); }
  if (m.a === 'borrow') {
    const room = Math.floor((D.BANK.loanMax - a.loan) / (1 + D.BANK.loanFee)); amt = Math.min(amt, room);
    if (amt <= 0) return toast(a, `กู้ได้สูงสุด ${money(D.BANK.loanMax)} (รวมค่าธรรมเนียมและดอกเบี้ย) ใช้คืนก่อนนะ`, '🏦', false);
    a.money += amt; a.loan += Math.ceil(amt * (1 + D.BANK.loanFee)); toast(a, `กู้เงิน ${money(amt)} (ยอดหนี้ ${money(amt * (1 + D.BANK.loanFee))} · ดอกเบี้ย ${D.BANK.loanRate * 100}% ต่อวันเกม ใช้คืนเร็วเสียน้อย)`, '🏦');
  }
  if (m.a === 'repay') { amt = Math.min(amt, Math.floor(a.money), Math.ceil(a.loan)); if (amt <= 0) return toast(a, a.loan > 0 ? 'เงินสดไม่พอ' : 'คุณไม่มีหนี้', 'ℹ️', false); a.money -= amt; a.loan -= amt; toast(a, `ชำระหนี้ ${money(amt)}${a.loan <= 0 ? ' — ปลดหนี้แล้ว! 🎉' : ''}`, '🏦'); }
  a.loan = Math.max(0, a.loan); return markMe(a);
}
function stockTrade(a, m) {
  const s = mkt.find(x => x.id === m.id); if (!s) return;
  const p = stockPrice(s.id), q = Math.floor(+m.qty);
  if (!(q > 0) || q > 100000) return toast(a, 'ใส่จำนวนการ์ดบริษัทให้ถูกต้อง', '📈', false);
  a.stocks = { ...(a.stocks || {}) }; const cur = a.stocks[s.id] || [0, 0];
  if (m.op === 'buy') {
    const { gross, fee, total } = SK.buyCost(p, q, D.STOCK);
    if ((cur[0] + q) * p > STOCK_CAP) return toast(a, `ถือการ์ดบริษัทตัวเดียวได้ไม่เกิน ${money(STOCK_CAP)} (ซื้อ ${s.id} เพิ่มได้อีก ${Math.max(0, Math.floor(STOCK_CAP / p) - cur[0]).toLocaleString()} การ์ดบริษัท)`, '📈', false);
    if (!pay(a, total)) return;
    a.stocks[s.id] = [cur[0] + q, +((cur[0] * cur[1] + gross) / (cur[0] + q)).toFixed(4)]; stat(a, 'trades');
    toast(a, `ซื้อ ${s.icon}${s.id} ${q.toLocaleString()} การ์ดบริษัท @${p.toFixed(2)} รวม ${money(total)} (ค่าธรรมเนียม ${money(fee)})`, '📈');
  } else {
    if (cur[0] < q) return toast(a, `มี ${s.id} แค่ ${cur[0].toLocaleString()} การ์ดบริษัท`, '📉', false);
    const { get, pl, tax, gain } = SK.sellPay(p, q, cur, D.STOCK, SK.today(a, dayKey())); SK.note(a, dayKey(), gain);
    a.money += get + tax; if (tax) { a.money -= tax; ledAdd(a, -tax, '🧾 ภาษีกำไรการ์ดบริษัท'); } if (cur[0] - q > 0) a.stocks[s.id] = [cur[0] - q, cur[1]]; else delete a.stocks[s.id]; stat(a, 'trades'); // save-ok (text rename only)
    if (pl >= 5000) feed(`📈 ${a.name} ขายการ์ดบริษัท ${s.id} กำไร ${money(pl)}!`);
    toast(a, `ขาย ${s.icon}${s.id} ${q.toLocaleString()} การ์ดบริษัท @${p.toFixed(2)} ได้ ${money(get)} · ${pl >= 0 ? 'กำไร' : 'ขาดทุน'} ${money(Math.abs(pl))}${tax ? ` (หักภาษีกำไรแล้ว ${money(tax)})` : ''}`, pl >= 0 ? '💹' : '📉');
  }
  markMe(a); dirty = true;
}

// ------------------------------------------------------------------ world objects owned by players
const houses = D.HOUSE_PRICES.map(() => null);    // house idx -> owner account
const tenants = D.HOUSE_PRICES.map(() => null);   // (renting was removed; kept empty so old checks stay harmless)
// 🏘️ the village is made of the homes of the players who are online: each owner gets a free plot while around,
// and the plot is freed when they leave (once their guests have gone too)
const PLOT_AREAS = D.HOUSE_PRICES.map((_, i) => new Set([...D.ROOMS.filter(r => r.rk === 'house' && r.house === i).map(r => r.id), 'yard' + i]));
const plotByArea = new Map();
PLOT_AREAS.forEach((areas, i) => { for (const id of areas) plotByArea.set(id, i); });
const plotBusy = (i, but) => [...online.values()].some(o => o !== but && o.ws && PLOT_AREAS[i].has(areaId(o)));
const friendOf = (o, a) => !!o && CTC.has(o, a.phone);
const wears = o => isAdmin(o) ? o.outfit || '' : outfitOf(o), faceOf = o => CTC.face(o, wears);
const ctcSee = a => ({ find: p => byPhone.get(p), secret: isAdmin, away: o => hidden(o) || blocks(o, a), blocked: o => blocks(o, a), home: o => o.hown && o.house >= 0 && canVisit(a, o.house), doing: friendAct, wears });   // 📇 what a may see of a friend (server/contacts.js)
const canVisit = (a, i) => !!houses[i] || isAdmin(a) && a.god?.doors;   // 🏡 every home is open to visitors (house contest)
const inVillage = o => { const id = areaId(o); return id === 'housing' || PLOT_AREAS.some(S => S.has(id)); };
// force: the player is in the village or going home: when every plot is taken, borrow one from an owner who is offline
// (kept a few minutes after a disconnect) or away from the village the longest — their home comes back on another plot later
function plotGive(a, force) {
  if (!a.hown || a.house >= 0) return a.house;
  let free = houses.map((h, i) => i).filter(i => !houses[i] && !plotBusy(i));
  if (!free.length && force) {
    let cand = houses.map((o, i) => [o, i]).filter(([o, i]) => o && o !== a && !plotBusy(i) && !(o.ws && inVillage(o)))
      .sort(([p], [q]) => (q.bh ? 1 : 0) - (p.bh ? 1 : 0) || (p.ws ? 1 : 0) - (q.ws ? 1 : 0) || (p.homeT || 0) - (q.homeT || 0));   // 🤖 AI players' homes give way first
    if (!cand.length) cand = houses.map((o, i) => [o, i]).filter(([o, i]) => o && o !== a && !plotBusy(i))
      .sort(([p], [q]) => (p.homeT || 0) - (q.homeT || 0));
    if (cand.length) { const [o, i] = cand[0]; houses[i] = null; o.house = -1; if (o.ws) markMe(o); free = [i]; }
  }
  if (!free.length) return -1;
  const i = pick(free); houses[i] = a; a.house = i; a.fixYard = 1; markMe(a); wdAt = 0;
  return i;
}
function plotTick() {
  // a plot is kept 5 minutes after its owner disconnects (a phone dropping off the network no longer loses the house)
  houses.forEach((o, i) => { if (o && !o.bh && (!o.hown || !o.ws && now() - (o.lastOff || 0) > 5 * 60e3) && !plotBusy(i, o)) { houses[i] = null; o.house = -1; wdAt = 0; } });
  for (const a of online.values()) if (a.ws && a.house >= 0 && PLOT_AREAS[a.house].has(areaId(a))) a.homeT = now();   // last time at home
  for (const n of bots()) { const h = n.bot.home; if (h.house >= 0) continue; const free = houses.map((o, i) => i).filter(i => !houses[i] && !plotBusy(i)); if (free.length > 2) { const i = pick(free); houses[i] = h; h.house = i; wdAt = 0; } }   // 🤖 AI players live in the village too (2 plots kept free for people)
  for (const a of online.values()) if (a.ws && a.hown && a.house < 0 && plotGive(a, inVillage(a)) >= 0 && a.wakeHome) { a.wakeHome = 0; const y = D.YARDS[a.house]; if (y) teleport(a, y.spawn.x, y.spawn.y); }
}
// 🏢 Life Condo: rent a room by the week at the lobby counter (for players without a house, or anyone who wants a flat in town).
// The 12 room interiors are lent out like the house plots: the lift gives a renter one that nobody is in, styled their way,
// and it is freed again once they have left. a.condo = { until, style, no }
const CONDO = { week: 2000, maxDays: 28, sleep: 50, styles: { min: '🤍 มินิมอลไม้ขาว', pink: '🎀 พาสเทลชมพู', loft: '🖤 ลอฟต์อินดัสเทรียล', thai: '🪷 ไทยโมเดิร์น' } };
const CONDO_ROOMS = D.ROOMS.filter(r => r.rk === 'condounit'), condoUnits = CONDO_ROOMS.map(() => null);
const condoOk = a => !!a.condo && a.condo.until > now();
const condoIn = (i, but) => [...online.values()].some(o => o !== but && o.ws && areaId(o) === CONDO_ROOMS[i].id);
function condoUnit(a) {
  let i = condoUnits.indexOf(a); if (i >= 0) return i;
  i = condoUnits.findIndex((o, j) => !condoIn(j) && (!o || !o.ws || areaId(o) !== CONDO_ROOMS[j].id)); if (i < 0) return -1;
  condoUnits[i] = a; wdAt = 0; return i;
}
function condoAct(a, s, m) {
  const k = s.type + '.' + m.a;
  if (k === 'condo.rent') {
    const w = Math.max(1, Math.min(4, m.w | 0)), from = condoOk(a) ? a.condo.until : now(), until = from + w * 7 * 864e5;
    if (until - now() > CONDO.maxDays * 864e5 + 60e3) return toast(a, `เช่าล่วงหน้าได้สูงสุด ${CONDO.maxDays} วัน`, '🏢', false);
    if (!cd(a, 'condo', 1500) || !pay(a, CONDO.week * w)) return;
    const first = !a.condo;
    a.condo = { until, style: a.condo?.style || 'min', no: a.condo?.no || `${2 + Math.floor(Math.random() * 5)}${String(1 + Math.floor(Math.random() * 8)).padStart(2, '0')}` };
    ledSweep(a, '🏢 ค่าเช่าคอนโด'); markMe(a); wdAt = 0;
    if (first) paperAdd(`🏢 ${a.name} ย้ายเข้าคอนโด Life Condo ห้อง ${a.condo.no}`, [lk(a)]);
    return toast(a, `🏢 เช่าห้อง ${a.condo.no} แล้ว ${w} สัปดาห์ · ขึ้นลิฟต์ไปห้องได้เลย`, '🔑');
  }
  if (k === 'condo.style') {
    if (!a.condo || !CONDO.styles[m.s]) return;
    a.condo.style = m.s; markMe(a); wdAt = 0;
    return toast(a, `เปลี่ยนห้องเป็นสไตล์${CONDO.styles[m.s]}แล้ว`, '🛋️');
  }
  if (k === 'celev.up') {
    if (!condoOk(a)) return toast(a, a.condo ? 'สัญญาเช่าหมดแล้ว ต่อสัญญาที่เคาน์เตอร์นิติบุคคลก่อน' : 'ต้องเช่าห้องก่อน ที่เคาน์เตอร์นิติบุคคลข้างลิฟต์', '🔑', false);
    const i = condoUnit(a); if (i < 0) return toast(a, 'ลิฟต์คนแน่นมาก รอสักครู่แล้วลองใหม่นะ', '🛗', false);
    if (!cd(a, 'door', 1200, true)) return;
    const R = CONDO_ROOMS[i]; return teleport(a, R.spawn.x, R.spawn.y);
  }
  if (k === 'cbed.sleep') {
    if (condoUnits[s.idx] !== a || !condoOk(a)) return toast(a, 'นอนได้เฉพาะคนเช่าห้องนี้', '🔒', false);
    if (!sleepCd(a)) return;
    const e = CONDO.sleep;
    enLog(a, Math.min(eCap(a), a.energy + e) - a.energy, 'นอนที่คอนโด'); a.energy = Math.min(eCap(a), a.energy + e); a.health = Math.min(hCap(a), a.health + 5); sleepWell(a);
    a.usage = { sleep: (a.usage?.sleep || 0) + 1 }; joy(a, 6); markMe(a);
    if (EER.at317(hourNow())) { const b = EER.busStop(D.STATIONS); if (b) { teleport(a, b.x, b.y + 1); return toast(a, EER.TXT.sleepwalk, '🚏'); } }   // 🌙 went to bed at 03:17: wakes up at the bus stop
    return toast(a, `นอนหลับสบายในห้อง ${a.condo.no} พลังงาน +${e} 😊`, '😴');
  }
}
setInterval(() => { try {
  for (const p of online.values()) {   // back from a disconnect inside a room: keep it if it is still free, else down to the lobby
    const i = p.ws ? CONDO_ROOMS.findIndex(R => R.id === areaId(p)) : -1;
    if (i < 0 || condoUnits[i] === p) continue;
    if (!condoUnits[i] && condoOk(p) && condoUnits.indexOf(p) < 0) { condoUnits[i] = p; wdAt = 0; } else teleport(p, CONDO_ROOMS[i].outside.x, CONDO_ROOMS[i].outside.y);
  }
  condoUnits.forEach((o, i) => {
    const inside = o && o.ws && areaId(o) === CONDO_ROOMS[i].id;
    if (inside && !condoOk(o)) { toast(o, 'สัญญาเช่าคอนโดหมดแล้ว ต่อสัญญาได้ที่เคาน์เตอร์ในล็อบบี้', '🏢', false); teleport(o, CONDO_ROOMS[i].outside.x, CONDO_ROOMS[i].outside.y); }
    else if (o && !inside && !condoIn(i)) { condoUnits[i] = null; wdAt = 0; }
  });
} catch (e) { console.error('condo', e); } }, 10000).unref?.();
// 🏡 the one page where a home grows (server/homeup.js): at home, in the yard or at the estate office
const homeNear = a => inOwnHome(a) || (s => !!s && areaId(a) === s.area && Math.hypot(a.x - s.x, a.y - s.y) < 6)(D.STATIONS.find(s => s.type === 'estate'));
function homeUp(a, op, z, here = false) {
  if (!here && !homeNear(a)) return toast(a, 'ขยายบ้านได้ตอนอยู่ในบ้านหรือสวนของคุณ หรือที่สำนักงานอสังหาฯ', '🏡', false);
  const q = HU.quote(a, op, z, D); if (q.no) return toast(a, q.no, '🏡', false);
  if (!pay(a, q.price)) return;
  const g = HU.grow(a, op, z, D); markMe(a); wdAt = 0; joy(a, 15);
  feed(op === 'lv' ? `🏡 ${a.name} อัปเกรดบ้านเป็น "${g.name}" (ขั้น ${g.to}/${D.HOME_LV.length})` : op === 'floor' ? `🏗️ ${a.name} ต่อเติมบ้านเป็น ${g.to} ชั้นแล้ว!` : `🌳 ${a.name} ขยายสวนรอบบ้านเป็น ${g.to}/9 ส่วน`);
  return send(a, { t: 'homeup', ...g });   // the "your home grew" card with before / after
}
function goHome(a, o = a) {
  if (a.down || inJail(a) || a.hgI != null || wwIn(a) || znIn(a)) return toast(a, wwIn(a) || znIn(a) ? 'คุณเข้าร่วมกิจกรรมอยู่ วาร์ปกลับบ้านไม่ได้จนกว่าจะจบ!' : 'ตอนนี้วาร์ปไปบ้านไม่ได้', '🔒', false);
  if (o !== a && (blocks(o, a) || !canVisit(a, o.house))) return toast(a, `${o.name} ยังไม่ได้บันทึกเบอร์คุณเป็นเพื่อน เข้าบ้านไม่ได้`, '🔒', false);
  const i = o === a ? plotGive(a, true) : o.house;
  if (i < 0) return toast(a, o === a ? 'หมู่บ้านเต็มชั่วคราว รอสักครู่จะมีที่ว่าง' : `${o.name} ยังไม่มีบ้านตั้งในหมู่บ้านตอนนี้`, '🏘️', false);
  const y = D.YARDS[i]; if (!y) return;
  if (!cd(a, 'door', 1200, true)) return;
  teleport(a, y.spawn.x, y.spawn.y);
  if (o !== a && o.ws) toast(o, `🏡 ${a.name} มาเยี่ยมบ้านคุณ`, '🏡');
}

// 🛵 food delivery, taxi, the doctor's car → server/town_delivery.js
let npcOrderAt = 0, ridersWas = 0, npcOrderLast = 0;
// ------------------------------------------------------------------ NPC patients (so doctors always have work)
let npcPatientAt = now() + 30000, npcSeq = 1;
function spawnPatient() {
  const free = beds.map((b, i) => b ? -1 : i).filter(i => i >= 0);
  if (free.length < 2) return;
  const d = pick(Object.keys(DZ).filter(k => k !== 'insomnia'));
  beds[pick(free)] = { npc: true, id: 'npc' + npcSeq++, name: pick(D.NPC_NAMES), dz: [d], health: rint(35, 70), until: now() + 300000 };
  wdAt = 0;
  for (const a of online.values()) if (a.career === 'doctor') toast(a, `🛏️ มีคนไข้ใหม่มารอที่โรงพยาบาล`, '🩺');
}

// ------------------------------------------------------------------ knocked out
function knockOut(a) {
  if (godLock(a)) { a.health = hCap(a); return; }
  a.cast = null; standUp(a);
  if (a.trade) tradeClose(a.trade, `${a.name} หมดสติ`);
  if (a.hunger <= 5) {               // starving: collapse right where you are
    a.down = { kind: 'veg', t: now(), until: now() + 6000 };
    toast(a, 'คุณหิวจนหมดแรง ล้มลงนอนเป็นผัก... รอสักพักร่างกายจะฟื้นขึ้นมาเอง', '🥬', false);
    feed(`🥬 ${a.name} หิวจนล้มลงข้างทาง`);
  } else {                           // otherwise an ambulance takes you to hospital
    // people nearby see an ambulance come for you (you are already at the hospital on your own screen)
    const here = D.areaAt(a.x, a.y);
    if (here && here.kind === 'map') { const ev = { t: 'amb', id: a.id, x: +a.x.toFixed(2), y: +a.y.toFixed(2), area: here.id }; for (const o of online.values()) if (o !== a && areaId(o) === here.id) send(o, ev); }
    const docsOn = [...online.values()].some(o => o.career === 'doctor' && o !== a && !o.down);
    // the first knock-out of the day waits the normal time; from the second one it is 10s, then +5s each time, up to 30s
    const kd = dayKey(); a.koDay = a.koDay?.d === kd ? a.koDay : { d: kd, n: 0 }; a.koDay.n++; a.sd = true;
    const wait = a.koDay.n <= 1 ? (docsOn ? 60000 : 25000) : Math.min(30000, 10000 + (a.koDay.n - 2) * 5000);
    a.down = { kind: 'hosp', t: now(), until: now() + wait, free: newbie(a) || a.money < 500 };
    let i = beds.findIndex(b => !b);
    if (i < 0) i = beds.findIndex(b => b && b.npc);
    if (i >= 0) { beds[i] = a; a.bed = i; const s = ST['bed' + i]; place(a, s.x, s.y, true); }
    else { const r = ROOM.r_hospital; place(a, r.x + 5, r.y + 6, true); }
    const docs = [...online.values()].filter(o => o.career === 'doctor' && o !== a && !o.down);
    if (a.koDay.n > 1) toast(a, `คุณหมดสติ! รถพยาบาลพามาส่งโรงพยาบาล เจ้าหน้าที่จะช่วยให้ฟื้นใน ${Math.round(wait / 1000)} วินาที`, '🚑', false); else
    toast(a, `คุณหมดสติ! รถพยาบาลพามาส่งเตียงโรงพยาบาล${docs.length ? ` รอหมอช่วย (หมอออนไลน์ ${docs.length} คน) ถ้าไม่มีใครช่วย เจ้าหน้าที่จะช่วยใน 2 นาที` : ' ไม่มีหมอออนไลน์ เจ้าหน้าที่จะช่วยให้ฟื้นใน 1 นาที (ค่ารักษาแพง)'}`, '🚑', false);
    joy(a, -15);
    feed(`🚑 ${a.name} หมดสติถูกส่งโรงพยาบาล`);
    for (const d of docs) toast(d, `🚑 ${a.name} หมดสติอยู่ที่โรงพยาบาล รีบไปช่วยด่วน!`, '🚨');
    wdAt = 0;
  }
  markMe(a); sendRoster();
}
function revive(a, hp, by) {
  a.down = null; a.health = Math.max(a.health, hp);
  if (a.hunger < 15) a.hunger = 15;
  markMe(a); sendRoster();
  toast(a, by ? `${by} ช่วยให้คุณฟื้นแล้ว` : 'คุณฟื้นขึ้นมาแล้ว รีบหาอะไรกินและดูแลสุขภาพด้วย', '💓');
}

// ------------------------------------------------------------------ office work: run documents around town (shift 08:00–17:00, overtime to 21:00)
// Pick up an envelope at the office's front desk, carry it to the building it is addressed to, come back for the next one.
// A market has no building ID. Only a matching building or arrival at the station counts.
function deliveryReached(a, s) {
  return !!s.bld && D.roomAt(a.x, a.y)?.bld === s.bld ||
    areaId(a) === s.area && Math.hypot(a.x - s.x, a.y - s.y) < 2.2;
}
const DOC_DESTS = D.STATIONS.filter(s => s.type === 'door' && s.house === undefined && s.area === 'town' && !s.renov && s.bld !== 'office' && D.ROOMS.some(r => r.bld === s.bld))
  .concat(D.STATIONS.filter(s => s.type === 'market'));
const OFFICE_DOOR = ST.door_office || D.STATIONS.find(s => s.id === 'door_office');
function officeDay(a, day) { return a.office || (a.office = { strikes: 0, day: -1, late: false, pend: 0, hours: 0, n: 0, closed: -1, absent: -1 }); }
const docWage = a => D.OFFICE_WAGE[Math.min(lvl(a, 'office'), D.OFFICE_WAGE.length) - 1] / D.OFFICE_WAGE[0];
const docPay = (a, d) => WPAY.docFee(d, docWage(a) * D.OFFICE_WAGE[0], D.OFFICE_WAGE[0]);
const docDesk = a => a.docO || (a.docO = DOCR.offers(DOC_DESTS, OFFICE_DOOR, a.lastDoc));   // 📄 the three envelopes on the desk (server/docrun.js; not saved: new ones after a restart)
const docView = a => docDesk(a).map(o => ({ k: o.k, dest: o.dest, pay: docPay(a, o.d), lim: o.k === 'rush' ? DOCR.limit(o.d) : 0 }));
function docPickup(a, m = {}) {
  const h = hourNow(), t = now(), day = D.dayAt(t), o = officeDay(a, day);
  if (h >= D.SHIFT.ot || h < D.SHIFT.start - 1) return toast(a, `ตอนนี้ไม่ใช่เวลางาน (${hhmm(D.SHIFT.start)}–${hhmm(D.SHIFT.end)} · โอทีถึง ${hhmm(D.SHIFT.ot)})`, '🕗', false);
  if (h >= D.SHIFT.end && o.day !== day) return toast(a, 'โอทีทำได้เฉพาะคนที่เข้างานวันนี้แล้ว', '🕗', false);
  if (o.closed === day) return toast(a, 'วันนี้เลิกงานแล้ว พรุ่งนี้ค่อยมาใหม่', '🏢', false);
  if (a.docjob) return toast(a, `ยังมีเอกสารต้องไปส่งที่ ${ST[a.docjob.dest]?.label || ''}`, '📄', false);
  if (h < D.SHIFT.start) return toast(a, `รอเข้างาน ${hhmm(D.SHIFT.start)} ก่อนนะ`, '🕗', false);
  if (depressed(a)) return toast(a, 'ไม่มีจิตใจจะทำงาน... (ความสุขต่ำมาก)', '😞', false);
  if (!spend(a, 2)) return;
  if (o.day !== day) {                                 // first envelope of the day = clocking in
    o.day = day; o.late = false; o.pend = 0; o.hours = 0; o.n = 0; o.strikes = 0; stat(a, 'ontime');   // no clock-in time: start whenever you like during work hours
  }
  const offer = m.dest && docDesk(a).find(x => x.dest === m.dest), dest = offer ? ST[offer.dest] : pick(DOC_DESTS.filter(s => s.id !== a.lastDoc));
  const d = Math.hypot(dest.x - OFFICE_DOOR.x, dest.y - OFFICE_DOOR.y);
  a.docjob = { dest: dest.id, pay: docPay(a, d), wm: docWage(a), day, t, ...(offer?.k === 'rush' ? { lim: DOCR.limit(d) } : {}) };   // (5 ธ.ค. x0.4, 22 ธ.ค. x3: 34 LC a trip next to 400 a mission · rules: server/workpay.js)
  a.docO = null;
  a.lastDoc = dest.id; markMe(a);
  return toast(a, `📄 รับเอกสารแล้ว ส่งที่ ${dest.label} · ${a.docjob.lim ? `ถึงใน ${a.docjob.lim} วินาที ได้เพิ่ม ${DOCR.RUSH * 100}% · ` : ''}ค่าส่ง ~${money(a.docjob.pay)}${h >= D.SHIFT.end ? ` (โอที x${D.SHIFT.otMul})` : ''}`, '📄');
}
function officeTick(a, t, h, dt) {
  const day = D.dayAt(t), o = officeDay(a, day), j = a.docjob;
  if (j) {
    const s = ST[j.dest];
    if (j.day !== day || h >= D.SHIFT.ot || !s) { a.docjob = null; markMe(a); toast(a, 'หมดเวลางาน เอกสารที่ยังไม่ได้ส่งถูกเก็บคืนบริษัท', '📄', false); }
    else if (deliveryReached(a, s)) {
      const ot = h >= D.SHIFT.end;
      const row = workRow(a, 'office', t), fee = WPAY.fast(j.pay, (t - (j.t || 0)) / 1000, j.wm || 1);
      const quick = DOCR.rush(j, (t - (j.t || 0)) / 1000), plus = 1 + quick + (j.stars || 0);
      const got = earn(a, D.JOB_PAY_MUL * fee * plus * (1 + WPAY.bonus(row)) * (ot ? D.SHIFT.otMul : 1) * (o.late ? 0.7 : 1) * wellbeing(a) * (1 + [0, .1, .2, .3][tier(a, 'office')]));
      a.docjob = null; o.n = (o.n || 0) + 1; o.hours += 1; quest(a, 'work'); stat(a, 'docs'); joy(a, 1);
      workPart(a, 'office');   // 🔩 a delivery can drop a part like any other job's work (parts only came with the day's XP at 21:00 before)
      if (o.n === 4 && o.sh !== day) { o.sh = day; stat(a, 'shifts'); toast(a, '✅ ส่งครบ 4 งาน นับเป็น 1 วันทำงานแล้ว', '🏢'); }   // count the day now: waiting for 21:00 missed players who logged off
      markMe(a); FX0(a, 'doc');
      toast(a, `ส่งเอกสารที่ ${s.label} เรียบร้อย ได้ ${money(got)}${quick ? ' · ทันเวลา +' + quick * 100 + '%' : j.lim ? ' · ไม่ทันด่วน' : ''}${ot ? ' (โอที)' : ''}${WPAY.bonus(row) ? ' · ' + WPAY.words(row) : ''} · กลับไปรับงานต่อที่บริษัท (วันนี้ ${o.n} งาน)`, '✅');
    } else if (areaId(a) === 'town') starWalk(a, j, j, s);
  }
  if (o.day === day && h >= D.SHIFT.ot && o.closed !== day) {
    o.closed = day;
    const before = lvl(a, 'office');
    if ((o.n || 0) >= 4) { addXp(a, 1, 'office', true); if (o.sh !== day) { o.sh = day; stat(a, 'shifts'); } }
    let msg = `เลิกงานแล้ว! วันนี้ส่งเอกสาร ${o.n || 0} งาน`;
    if (lvl(a, 'office') > before && lvl(a, 'office') <= D.OFFICE_TITLES.length) {
      msg += ` 🎊 เลื่อนเป็น${D.OFFICE_TITLES[lvl(a, 'office') - 1]}`;   // stat + feed already done in addXp
    }
    toast(a, msg, '🏢');
  }
  // (no lateness or absence penalties for document runners)
}
// doctors: paid for every game hour spent inside the hospital during the shift (patients' fees come on top)
function doctorTick(a, t, h, dt) {
  const inside = D.roomAt(a.x, a.y)?.id === 'r_hospital', day = D.dayAt(t);
  const o = a.doc && a.doc.day === day ? a.doc : (a.doc = { day, hours: 0, pend: 0, on: false });
  const onDuty = inside && !a.down && h >= D.DOCTOR.start && h < D.DOCTOR.end;
  if (onDuty && depressed(a)) { if (o.on) { o.on = false; toast(a, 'ซึมเศร้า ทำงานไม่ได้... (ความสุขต่ำมาก)', '😞', false); } return; }
  if (onDuty !== o.on) {
    o.on = onDuty;
    if (onDuty) toast(a, `เข้าเวรแล้ว 🩺 อยู่ในโรงพยาบาลจนถึง ${hhmm(D.DOCTOR.end)} ได้เงินเดือนทุกชั่วโมง (+ค่ารักษาคนไข้)`, '🩺');
    else if (inside && h >= D.DOCTOR.end) toast(a, `หมดเวรแล้ว วันนี้ทำงาน ${o.hours.toFixed(1)} ชม.`, '🏥');
    else if (!inside && h >= D.DOCTOR.start && h < D.DOCTOR.end) toast(a, 'ออกจากโรงพยาบาล = หยุดนับเวลางาน (กลับเข้าไปเพื่อรับเงินเดือนต่อ)', '🩺', false);
    markMe(a);
  }
  if (!onDuty || a.afk) return;   // away from the screen: no salary
  const l = Math.min(lvl(a, 'doctor'), D.DOCTOR.wage.length), gh = dt * D.gameRate(h);
  o.pend += D.DOCTOR.wage[l - 1] * gh * wellbeing(a) * (1 + boost(a, 'doctor'));
  o.hours += gh;
  if (o.pend >= D.DOCTOR.wage[l - 1]) { earn(a, o.pend); o.pend = 0; if (o.hours >= 4 && !o.xp) { o.xp = 1; addXp(a); } }
}
// 🎓 EXP from studying: to the job right away, or kept for the first job. Returns the words for the notice
function uniXp(a, n) {
  const r = UNI.give(a, n), b = a.xp[a.career] || 0; a.sd = true;
  if (r.xp) { addXp(a, r.xp); return `EXP อาชีพ +${+(a.xp[a.career] - b).toFixed(1)}`; }
  return `เก็บ EXP +${n} ไว้ให้ สมัครงานเมื่อไหร่ได้ทันที (รวม ${r.kept})`;
}
// 🎓 at a desk: a class is a short game on the page (rules: study.js). Nothing moves by sitting there; the tick only sends people home
function studyTick(a, h) {
  if (a.cls && now() - a.cls.t0 < STUDY.LONG) return;   // (a class that has begun is always finished)
  if (!a.enrolled || !D.LICENSES[a.enrolled]) return standUp(a);
  if (!D.isOpen('school', h)) { standUp(a); return toast(a, 'มหาวิทยาลัยปิดแล้ว พรุ่งนี้มาเรียนต่อ', '🎓', false); }
}
const deskMates = a => desks.filter(b => b && b !== a && b.ws && !hidden(b));
function studyAct(a, m) {
  const t = now(), id = a.enrolled, L = id && D.LICENSES[id];
  if (m.op === 'go') {
    if (!L || a.desk < 0 || a.down) return;
    if (!buildingOpen('school')) return toast(a, 'มหาวิทยาลัยปิดแล้ว พรุ่งนี้มาเรียนต่อ', '🎓', false);
    if (depressed(a)) return toast(a, 'ไม่มีจิตใจจะเรียน... (ความสุขต่ำมาก)', '😞', false);
    if (!cd(a, 'study', 800, true) || !spend(a, STUDY.ENERGY)) return;
    a.clsQ = null; a.cls = STUDY.open(id, a.classes || 0, t); markMe(a);
    return send(a, { t: 'study', op: 'go', g: a.cls.g });
  }
  if (m.op === 'quit') { a.cls = null; return; }
  if (m.op === 'ans') {   // the question at the end of the class
    const q = a.clsQ; if (!q) return; a.clsQ = null; const ok = +m.i === q.ans; if (ok) { stat(a, 'quizOk', 1); uniXp(a, q.xp); } markMe(a);
    return send(a, { t: 'study', op: 'ans', ok: ok ? 1 : 0, i: +m.i, ans: q.ans, xp: ok ? q.xp : 0 });
  }
  if (m.op === 'call') {   // 📣 "come and study with me": a friend who is online
    const o = byPhone.get(String(m.p || '')); if (!o || !friendOf(o, a) && !(a.contacts || []).some(c => c.p === o.phone)) return;
    if (!o.ws || isAdmin(o) || hidden(o) || blocks(o, a)) return toast(a, 'เพื่อนคนนี้ไม่ได้ออนไลน์อยู่', '📇', false);
    if (o.desk >= 0) return toast(a, `${o.name} นั่งเรียนอยู่แล้ว`, 'ℹ️', false);
    if (!cd(a, 'studycall:' + o.id, 60000, true)) return toast(a, `ชวน ${o.name} ไปแล้ว รอสักครู่`, '⏳', false);
    send(o, { t: 'study', op: 'call', n: a.name, face: faceOf(a) }); return toast(a, `ชวน ${o.name} มาเรียนด้วยกันแล้ว`, '📣');
  }
  if (m.op !== 'end') return;
  const run = a.cls, bad = STUDY.wrong(run, a, t); a.cls = null; if (bad || !L) return;
  const mates = deskMates(a), fr = mates.filter(b => friendOf(b, a) || friendOf(a, b)).length, half = a.school?.id === id ? a.school.p || 0 : 0;
  const r = STUDY.result(run, m.in, t, UNI.classXp(id, D.LICENSES), { friends: fr, others: mates.length - fr, teach: (a.tut || 0) > t, half });
  a.tut = 0; a.school = null; a.classes = (a.classes || 0) + 1; quest(a, 'study');   // save-ok: half a class from the old days is paid out above
  const done = a.classes >= L.classes, n = a.classes, [q, keep] = STUDY.ask(D.QUIZ, id); uniXp(a, r.xp + (done ? UNI.gradXp(id, D.LICENSES) : 0)); if (keep) a.clsQ = { ...keep, xp: STUDY.askXp(r.base) };
  if (done) {
    a.enrolled = false; a.licenses = [...a.licenses, id]; joy(a, 15); UNI.paid(a, id);   // save-ok
    if (id === 'degree') stat(a, 'degree', 1, true);
    feed(`🎓 ${a.name} เรียนจบ${L.name}แล้ว!`);
  }
  markMe(a); send(a, { t: 'study', op: 'end', id, n, g: run.g, ...r, grad: done ? UNI.gradXp(id, D.LICENSES) : 0, kept: a.career === 'none' ? a.uniX || 0 : 0, mates: mates.length, q });
}
function fireCheck(a) {
  const o = a.office;
  if (o.strikes < 3 || Math.random() > 0.25 + 0.15 * (o.strikes - 3)) return false;
  standUp(a);
  a.career = 'none'; a.xp.office = 0; a.office = null; joy(a, -20); markMe(a); sendRoster();
  toast(a, 'คุณถูกเลิกจ้างเพราะมาสาย/ขาดงานบ่อย! ต้องไปสมัครงานใหม่ และเงินเดือนจะเริ่มนับใหม่', '📦', false);
  feed(`📦 ${a.name} ถูกบริษัทเลิกจ้าง`);
  return true;
}

// ------------------------------------------------------------------ careers
function jobCooldown(a) {
  if (godNoCd(a)) return 0;
  const t = now(), recent = (a.jobChanges || []).filter(x => t - x < 86400e3);
  if (!recent.length) return 0;
  const mins = D.JOB_COOLDOWN_MIN[Math.min(recent.length, D.JOB_COOLDOWN_MIN.length - 1)];
  return Math.max(0, Math.max(...recent) + mins * 60000 - t);
}
// riders get a company delivery bike for free; it goes back to the rider hub when they change job
function riderBikeGive(a) {
  if ((a.vehicles || []).includes('delivery')) return;
  a.vehicles = [...(a.vehicles || []), 'delivery']; a.riderBike = 1;
  toast(a, '🛵 ศูนย์ไรเดอร์ให้ยืม "มอไซค์ส่งอาหาร" ฟรี 1 คัน! กดปุ่ม 🛵 เพื่อขี่ · ถ้าเปลี่ยนอาชีพ บริษัทจะยึดรถคืน', '🛵');
}
function riderBikeTake(a) {
  if (!a.riderBike) return;
  a.riderBike = 0; a.vehicles = (a.vehicles || []).filter(x => x !== 'delivery'); if (a.ride === 'delivery') a.ride = '';
  toast(a, '🛵 ศูนย์ไรเดอร์ยึดรถมอไซค์ส่งอาหารคืนแล้ว (เพราะเปลี่ยนอาชีพ)', '🛵', false);
}
function policeCarGive(a) {
  if ((a.vehicles || []).includes('police')) return;
  a.vehicles = [...(a.vehicles || []), 'police']; a.policeCar = 1;
  toast(a, '🚓 สถานีตำรวจให้ยืม "รถสายตรวจ" ฟรี 1 คัน! กดปุ่มรถเพื่อขับ · ถ้าเปลี่ยนอาชีพ สถานีจะยึดรถคืน', '🚓');
}
function policeCarTake(a) {
  if (!a.policeCar) return;
  a.policeCar = 0; a.vehicles = (a.vehicles || []).filter(x => x !== 'police'); if (a.ride === 'police') a.ride = '';
  toast(a, '🚓 สถานีตำรวจยึดรถสายตรวจคืนแล้ว (เพราะเปลี่ยนอาชีพ)', '🚓', false);
}
const JOB_TIPS = {
    office: 'เข้างาน 08:00 (สายได้ไม่เกิน 08:15) นั่งที่โต๊ะทำงานว่างตัวไหนก็ได้ ได้ค่าแรงตามชั่วโมงที่นั่ง เลิก 17:00',
    merchant: 'ประมูลสินค้าที่โรงประมูล เดาราคาแข่งกับคู่แข่ง ซื้อได้ต่ำกว่ามูลค่าจริง = กำไร',
    doctor: 'คุยกับหมอแพรที่โรงพยาบาล กด เข้ากะ ตรวจคนไข้ 90 วินาที · หรือไปที่ ICU ในโรงพยาบาล รับเคสฉุกเฉิน (กู้ชีพ ผ่าตัด ห้ามเลือด ฯลฯ ลงมือทำในห้องจริง) ได้ค่ารักษาทุกเคส + เดินไปที่เตียงคนไข้ วินิจฉัยจากอาการแล้วรักษา',
    monk: 'ตื่นเช้ามาออกบิณฑบาต (กดที่หน้าโบสถ์ช่วง 05:00–10:00) แล้วฉันเช้าก่อนเที่ยงนะ',
    bartender: 'ไปที่บาร์ชิลล์ราตรี (เปิดตลอดวัน) กดที่เคาน์เตอร์บาร์ แล้วเล่น "ผสมเครื่องดื่มตามออเดอร์" · ลูกค้าที่สั่งเครื่องดื่มตอนคุณอยู่ในบาร์จะทิปให้',
    cashier: 'ไปที่ร้านสะดวกซื้อสาขาไหนก็ได้ เปิดหน้าร้านแล้วกด "เข้ากะแคชเชียร์" คิดเงินทอนให้ลูกค้าให้ถูก · รับภารกิจกับพี่แนนในร้านสาขาถนนเหนือ',
    chef: 'คุยกับเชฟหมีที่ครัวใหญ่ กด เข้ากะ ทำอาหารให้ลูกค้า 90 วินาที · หรือซื้อวัตถุดิบที่ตู้กับข้าว แล้วทำอาหารตามสูตร ขายจานที่ทำได้ที่ตลาด (เชฟได้ราคาดีกว่า) · คุยกับเชฟหมีเพื่อรับภารกิจเชฟ',
    rider: 'เปิดแอพไรเดอร์ในมือถือ 📱 รับออเดอร์ ไปรับอาหารที่ร้านอาหาร แล้วไปส่งลูกค้า',
    police: 'คุยกับผู้กองเอกที่สถานีตำรวจ กด เข้ากะ เฝ้าด่านตรวจ 90 วินาที · หรือรับเคสหมาหาย เคสตามจับโจร เล่นจับผิดภาพหาโจร และซ้อมยิงเป้า · ได้รถสายตรวจขับฟรี',
    templeboy: 'คุยกับพี่ตุ๋ยหน้าประตูวัด รับภารกิจช่วยงานวัด หรือเล่นเกม 🧹 กวาดลานวัด ได้เงินทันที', undertaker: 'คุยกับลุงสัปหน้าประตูวัดเพื่อรับงานพิธี', mechanic: 'คุยกับช่างเปี๊ยกหน้าโชว์รูมรถ กด เข้ากะ ซ่อมรถให้ลูกค้า 90 วินาที · หรือรับงานซ่อมรถทั่วเมือง หรือเล่นเกม 🛠️ ซ่อมรถด่วน ได้เงินทันที',
    teacher: 'ไปที่มหาวิทยาลัย ยืนข้างโต๊ะคนที่กำลังนั่งเรียนแล้วกด "สอน" ได้ค่าสอนทันที · ไม่มีใครเรียนอยู่ก็เล่นเกม 📝 ตรวจการบ้าน ได้เงินทันที · รับภารกิจได้จากแอพงานในมือถือ',
    detective: 'คุยกับผู้กองเดชในหอสมุดเมือง รับคดีค้นหาของหายและไขปริศนา', thug: 'คุยกับเสี่ยเสือในตลาด รับงานนักเลง (ใจดีๆ นะ) หรือเล่นเกม 💪 งัดข้อ ได้เงินทันที', photographer: 'คุยกับพี่โฟกัสที่จัตุรัส รับงานถ่ายภาพ', courier: 'คุยกับพี่ด่วนหน้าคลังสินค้า รับพัสดุไปส่ง หรือเล่นเกม 📦 เรียงกล่อง ได้เงินทันที',
    beggar: 'กดปุ่ม 🥣 เพื่อนั่งขอทานตรงไหนก็ได้ ที่คนพลุกพล่านได้เงินบ่อยกว่า',
    brahmin: 'ตอนนี้คุณมองเห็นผีเร่ร่อนแล้ว 👻 เดินไปคุยแล้วเอาของที่ผีอยากได้ไปให้ ได้เงิน · ตกปลาได้ปลาหายากง่ายขึ้น',
    shaman: 'ตอนนี้คุณมองเห็นผีเร่ร่อนแล้ว 👻 ทำตามที่ผีขอได้เงินมากกว่าพราหมณ์ · ขายปลาแพงขึ้น · ระวังอย่าเข้าใกล้พระ ความดีจะลด',
};
const jobTip = a => a.career === 'rider' && !hasLic(a, 'driving') ? 'เริ่มจากสอบใบขับขี่ที่โชว์รูมรถ (3 ข้อ ใช้ได้ตลอดชีพ) แล้วเปิดแอพไรเดอร์ในมือถือ 📱 รับออเดอร์' : JOB_TIPS[a.career] || '';
function apply(a, career) {
  const c = D.CAREERS[career]; if (!c || career === 'none') return;
  if (a.career === career) return toast(a, `คุณเป็น${c.name}อยู่แล้ว`, 'ℹ️', false);
  for (const l of c.need || []) if (!hasLic(a, l)) return toast(a, `ต้องมี${D.LICENSES[l].name}ก่อน`, '🎓', false);
  if (!GR.hasTool(a, career)) { const T = GR.TYPES[career]; return toast(a, `ต้องมี ${T.icon}${T.name} ก่อนถึงจะทำงาน${c.name}ได้ · ซื้อที่ 🛠️ ร้านอุปกรณ์ (${money(T.price)}) เปิดดูใน "อุปกรณ์อาชีพอื่น"`, '🛠️', false); }
  const wait = jobCooldown(a);
  if (wait > 0) return toast(a, `เพิ่งเปลี่ยนงานไป ต้องรออีก ${Math.ceil(wait / 60000)} นาทีถึงจะสมัครงานใหม่ได้`, '⏳', false);
  if (a.career === 'office') a.office = null;   // quitting keeps the office level (being fired still resets it)
  if (a.career !== 'none' || (a.jobChanges || []).length) a.jobChanges = [...(a.jobChanges || []).filter(x => now() - x < 86400e3), now()];
  else a.jobChanges = [now() - 86400e3 + 1000];             // the very first job does not count against you
  if (a.career === 'rider' && career !== 'rider') riderBikeTake(a);
  if (a.career === 'police' && career !== 'police') policeCarTake(a);
  monkLeave(a, career); if (career === 'monk') a.monkAt = now();
  standUp(a); a.career = career; a.cast = null; nbEv(a, 'tool'); nbEv(a, 'job'); NBM.mark(a, 'job', now()); nxEv(a, 'hired');
  if (career === 'rider') riderBikeGive(a);
  if (career === 'police') policeCarGive(a);
  markMe(a); sendRoster();
  feed(`💼 ${a.name} ได้งานเป็น${c.name}`);
  toast(a, `ยินดีด้วย! ได้งานเป็น ${c.icon} ${c.name} · ${jobTip(a)}`, c.icon);
  { const n = UNI.take(a); if (n) { addXp(a, n); toast(a, `🎓 EXP ที่เรียนเก็บไว้ +${n} เข้าอาชีพ${c.name}แล้ว`, '🎓'); } }
}
// 🙏 ลาสิกขา: 3 game days in robes → the permanent <ทิด> title + จิตใจสงบ (hunger drops 10% slower)
function monkLeave(a, to) {
  if (a.career !== 'monk' || to === 'monk') return;
  const d = MONK.days(a, now(), D.DAY_MS); a.monkAt = 0; a.monkFull = '';   // save-ok: only the robe counter resets
  if (a.tid) return toast(a, 'ลาสิกขาแล้ว 🙏 ขออนุโมทนาบุญ', '🙏');
  if (d < MONK.MIN_DAYS) return toast(a, `ลาสิกขาแล้ว · บวชไป ${d.toFixed(1)} วัน (ต้องครบ ${MONK.MIN_DAYS} วันในเกมถึงได้ฉายา "ทิด")`, '🙏', false);
  a.tid = 1; feed(`🙏 ${a.name} ลาสิกขาแล้ว ได้ฉายา "ทิด"`);
  toast(a, '🙏 ลาสิกขาครบ 3 วัน! ได้ฉายาถาวร "ทิด" + สกิล 🧘 จิตใจสงบ (หิวช้าลง 10%) · ตั้งฉายาได้ที่โปรไฟล์', '🙏');
}
function resign(a) {
  if (a.career === 'none') return;
  const c = D.CAREERS[a.career];
  if (a.career === 'office') a.office = null;   // quitting keeps the office level (being fired still resets it)
  if (a.career === 'rider') riderBikeTake(a);
  if (a.career === 'police') policeCarTake(a);
  monkLeave(a, 'none');
  standUp(a); a.career = 'none'; a.cast = null; markMe(a); sendRoster();
  for (const o of orders.values()) if (o.rider === a) { o.state = 'open'; o.rider = null; o.riderName = ''; }
  toast(a, `ลาออกจากงาน${c.name}แล้ว`, '📦');
}

// 🎣 what bites, fish weights, the daily contest → server/town_fishing.js
// ------------------------------------------------------------------ station actions
// 📋 fish orders at the fishing club: a few open contracts for the whole town (first to deliver wins) paying about 4-5x the club's
// buying price, so anglers buy from each other on the market to fill them
const FO = { n: 4, life: 4 * 3600e3 };
let fishOrders = [], foSeq = 1;
const FO_POOL = [...new Set(Object.values(D.FISH).flat().map(x => x[0]))].filter(id => id && D.ITEMS[id]?.kind === 'fish' && (D.ITEMS[id].rar || 1) <= 3);
function foMake(t) {
  const id = pick(FO_POOL), it = D.ITEMS[id], r = it.rar || 1, qty = r === 1 ? rint(5, 10) : r === 2 ? rint(2, 4) : rint(1, 2);
  return { id: foSeq++, item: id, qty, pay: Math.max(50, Math.round(it.base * qty * rnd(1.8, 2.3) / 10) * 10), gems: r >= 3 ? 2 : 0, until: t + Math.round(FO.life * rnd(.6, 1.2)) };
}
function foTick() { const t = now(); fishOrders = fishOrders.filter(o => o.until > t); while (fishOrders.length < FO.n) fishOrders.push(foMake(t)); }
foTick(); setInterval(() => { try { foTick(); } catch (e) { console.error('foTick', e); } }, 60e3).unref?.();
// 📖 fish book goals: claim gems once each
function fishColDone(a, g) {   // (the 54 of 23 Dec have goals of their own: g.set. The old goals never got harder)
  const dex = a.fishdex || {}, all = Object.keys(D.ITEMS).filter(k => D.ITEMS[k].kind === 'fish' && D.ITEMS[k].rar);
  if (g.n) return all.filter(k => dex[k]).length >= g.n;
  const set = all.filter(k => g.set ? D.ITEMS[k].set === g.set : g.temple ? D.ITEMS[k].temple : D.ITEMS[k].rar === g.rar && !D.ITEMS[k].set);
  return set.length > 0 && set.every(k => dex[k]);
}
function fishCol(a, m) {
  const g = D.FISH_COL.find(x => x.id === m.id); if (!g) return;
  a.fcol = a.fcol || []; if (a.fcol.includes(g.id)) return toast(a, 'รับรางวัลนี้ไปแล้ว', '📖', false);
  if (!fishColDone(a, g)) return toast(a, `ยังไม่ครบ: ${g.name}`, '📖', false);
  a.fcol.push(g.id); a.gems = (a.gems || 0) + g.gems; a.sd = true; dirty = true; markMe(a);
  if (g.gems >= 40) feed(`📖 ${a.name} สะสม${g.name}! รับ 💎${g.gems}`);
  return toast(a, `📖 ${g.name} · ได้ 💎${g.gems}!`, '💎');
}
// 📖 Life Book: 💎 once for each completed collection (server/lbook.js)
const lbData = () => ({ items: D.ITEMS, pets: D.PETS, prizes: D.ARCADE.prizes, outfits: D.OUTFITS, eggBook: EG.BOOK, endOrder: MS.END_ORDER });
function lbClaim(a, m) {
  const r = LB.claim(a, String(m.k || ''), lbData(), now()); if (r.err) return toast(a, r.err, '📖', false);
  a.gems = (a.gems || 0) + r.gems; a.sd = true; dirty = true; markMe(a);
  if (r.gems >= 100) feed(`📖 ${a.name} สะสมสมุดชีวิตครบหมวด! รับ 💎${r.gems}`);
  return toast(a, r.again ? `🆕 สะสมของใหม่ครบ · ได้ 💎${r.gems}!` : `🏅 ปั๊มตราลงสมุดแล้ว · ได้ 💎${r.gems}!`, '💎');
}
// 🎰 the casino tables → server/town_casino.js
// ------------------------------------------------------------------ 🕹️ game centre (tickets, plush toys)
const ARC = require('./arcade');   // 🕹️ rules: server/arcade.js
function plushGot(a, id) {
  addItem(a, id, 1); a.pyd = a.pyd || [];
  if (a.pyd.includes(id)) return;
  a.pyd.push(id);
  if (ARC.setDone(a.pyd, D.ARCADE.prizes) && !a.pydSet) {
    a.pydSet = 1; a.gems = (a.gems || 0) + D.ARCADE.setGems;
    feed(`🧸 ${a.name} สะสมตุ๊กตาเกมเซ็นเตอร์ครบทั้ง 9 ตัว!`); toast(a, `🧸 สะสมตุ๊กตาครบชุด! รับ 💎${D.ARCADE.setGems}`, '💎');
  }
}
// 🕹️ a mini-game played on a gang HQ piece: gang points (5 plays a day) + the gang's weekly record per game
// 🎉 in the HQ during the gang party: join the guest list (once) and feel happier
function partyIn(a, g) {
  const p = g?.party; if (!p || now() > p.until) return false;
  const l = lk(a); if (p.who.includes(l)) return true;
  p.who.push(l); gdirty(); markMe(a);
  toast(a, `🎉 ร่วมปาร์ตี้แก๊งแล้ว! เงินจากงาน +${Math.round(GDC.partyPay(g, l, now()) * 100)}% จนถึง 1 ชม. หลังปาร์ตี้จบ`, '🎉', true);
  return true;
}
function hqGameEnd(a, f, m) {
  const G0 = D.ARCADE.games[f.k] || D.FAIR.games[f.k], g = gangs.get(f.hq); if (!G0) return;
  const { sc, rec, ok } = GDC.gameScore(G0, (now() - f.t) / 1000, m.score); joy(a, 4); quest(a, 'play'); markMe(a);
  let got = '';
  if (ok && g && gangOf(a) === g) {
    const d = dayKey(); if (a.hqgd?.d !== d) a.hqgd = { d, n: 0 };
    if (a.hqgd.n < GDC.GP.day) { a.hqgd.n++; const p = GDC.gamePts(G0, sc); gangPts(a, p * GDC.GP.per); got = ` · แก๊ง +${p} แต้ม`; }
    gangRoll(g); if (g.hqb?.w !== g.week) g.hqb = { w: g.week };
    const b = g.hqb[f.k];
    if (rec > 0 && (!b || rec > b[1])) { g.hqb[f.k] = [a.name, rec]; gdirty(); got += ' · 🏆 สถิติแก๊งใหม่!';
      if (b) for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws && o !== a) toast(o, `🏆 ${a.name} ทำสถิติแก๊ง${G0.name}ใหม่ ${rec} คะแนน!`, '🏆'); } }
  }
  return toast(a, `${G0.icon || '🎯'} ${G0.name}: ${rec} คะแนน${got}`, '🕹️', !!got);
}
function arcEnd(a, g, m) {
  const secs = (now() - g.t) / 1000; if (secs > 3) quest(a, 'play');
  if (g.k === 'claw') {                 // m.score = index of the toy under the claw (-1: missed), m.x = where the claw dropped (0..1)
    const i = g.grab ?? Math.floor(+m.score), t = g.toys[i], x = g.gx ?? +m.x;
    const ok = ARC.clawOk(t, g.hold[i], x, D.ARCADE.claw.aim, secs);
    joy(a, 3); stat(a, 'claw'); markMe(a);
    if (!ok) return toast(a, t && Math.abs(x - t.x) <= D.ARCADE.claw.aim ? 'โอ๊ย! ตุ๊กตาหลุดก้ามคีบ ลองอีกทีนะ' : 'คีบพลาด ลองเล็งใหม่นะ', '🧸', false);
    plushGot(a, t.id); markMe(a);
    if (t.id === 'py_gold') feed(`🏅 ${a.name} คีบได้ตุ๊กตาหมีทองคำจากตู้คีบ!!`);
    return toast(a, `🎉 คีบได้${D.ITEMS[t.id].name}!`, '🧸');
  }
  const G0 = D.ARCADE.games[g.k]; if (!G0) return;
  const { sc, tix } = ARC.arcScore(G0, secs, m.score);
  a.tix = (a.tix || 0) + tix; joy(a, 4); stat(a, 'arcade'); markMe(a);
  return toast(a, `${G0.icon} ${G0.name}: ${sc} คะแนน · ได้ตั๋ว 🎟️${tix} (มีทั้งหมด ${a.tix})`, '🎟️', tix > 0);
}
// fishing from any water's edge: a spot made on the fly where the player stands
function waterSpot(a) {
  const pool = D.waterPool(a.x, a.y); if (!pool) return null;
  return { id: 'water', type: 'pier', pool, label: 'ตกปลา', icon: '🎣', x: a.x, y: a.y, r: 3, area: areaId(a) };
}
// the abbot's rounds: every 2-5 minutes he walks to the lotus pond; whoever is still fishing there 10 s after his warning is sent out to the temple gate
let monkT = now() + 120e3;
function monkTick() {
  const t = now(); if (t < monkT) return;
  monkT = t + 120e3 + Math.random() * 180e3;
  if (![...online.values()].some(o => o.cast?.pool === 'temple')) return;
  toArea('temple', { t: 'toast', msg: '🙏 หลวงพ่อเดินมาตรวจสระบัว! "ใครแอบตกปลาในวัด อาตมาจะไล่ออกนะโยม" · รีบเก็บเบ็ดภายใน 10 วิ!', icon: '🧘', ok: false });
  setTimeout(() => {
    const g = D.GATES.town_from_temple;
    for (const o of online.values()) if (o.cast?.pool === 'temple' && areaId(o) === 'temple') {
      teleport(o, g.x, g.y); toast(o, 'โดนหลวงพ่อไล่ออกไปหน้าวัด! "ปลาในวัดเขาปล่อยทำบุญนะโยม"', '🧘', false);
    }
  }, 10e3);
}
setInterval(() => { try { monkTick(); } catch (e) { console.error('monkTick', e); } }, 5e3).unref?.();
// ------------------------------------------------------------------ easter eggs
const dayKey = () => new Date(now() + 7 * 3600e3).toISOString().slice(0, 10);   // Thai calendar day
const dayKeyAt = t => new Date(t + 7 * 3600e3).toISOString().slice(0, 10);
const eggOf = a => { a.egg = a.egg || {}; a.egg.s = a.egg.s || []; return a.egg; };
const ritualLog = new Map();   // 🕯️ 3-player fountain ritual at 03:00-04:00
let sig0337 = { day: '', until: 0 };
function funEgg(a, id, vars = {}, repeat = false) {
  const r = EG.trigger(a, id, vars, repeat, eggCounts); if (!r) return false;
  if (r.gems) a.gems = (a.gems || 0) + r.gems;
  if (r.cash) { a.money += r.cash; a.earned += r.cash; }
  if (r.joy) joy(a, r.joy);
  if (r.virtue) { addVirtue(a, r.virtue); sendRoster(); }
  if (r.rank) bugsDirty = true;
  a.sd = true; dirty = true; markMe(a);
  send(a, { t: 'egg', ...r });
  return true;
}
// 📡 03:37 phantom broadcast + 🪞 rare mirror glitch after midnight
setInterval(() => { try {
  const h = hourNow(), g = D.dateAt(now()), dk = `${g.year}-${g.month}-${g.day}`;
  if (h >= 3.60 && h < 3.68 && sig0337.day !== dk && online.size > 0) {
    sig0337.day = dk;
    if (Math.random() < 0.25) {
      sig0337.until = now() + 30000;
      feed('📡 [สัญญาณแทรก 03:37] ที่นั่ง 13 ยังว่าง... พิมพ์ "ฉันอยู่ตรงนี้" ในแชทโลกคนแรกภายใน 30 วินาที!');
    }
  }
} catch (e) { console.error('sig0337', e); } }, 15000).unref?.();
setInterval(() => { try {
  const h = hourNow(); if (h >= 5) return;
  for (const a of online.values()) {
    const ar = areaId(a);
    if ((ar === 'temple' || ar === 'toxic') && !EG.storeOf(a).mirror_self && Math.random() < 0.02) {
      send(a, { t: 'chat', id: a.id, name: a.name, av: a.avatar, c: a.career, text: `อย่าหันหลังกลับมานะ ${a.name}...`, ts: now() });
      funEgg(a, 'mirror_self', { name: a.name });
    }
  }
} catch (e) { console.error('mirrorEgg', e); } }, 60000).unref?.();
// the legendary fish: the east corner of the lake, around midnight in game, once a day per player
function legendRoll(a, c) {
  const L = D.EGG.legend, h = c.ch ?? hourNow();   // the hour you cast at
  if (c.pool !== 'lake' || Math.hypot(c.x - L.x, c.y - L.y) > L.r || !(h >= 23.75 || h < 1.25)) return null;
  if (eggOf(a).ld === dayKey() || Math.random() >= L.odds) return null;
  return 'mayorkoi';
}
// 💞 friendship, love and family with the townsfolk, their stories → server/town_folk.js
const QUIET = require('./quiet');   // 🤐 ตาเฉย: silent until you heard his first words
const KLUN = require('./klun.js');   // 🌊 the stranger from another town
const FOLKREQ = require('./folkreq');   // 📋 today's favour of each townsperson (rules: server/folkreq.js)
const SY = require('./stories'), REL = require('./relations');
// 📕 main story (server/mainstory.js): a.ms = this run's progress (the only thing a new run resets) · a.endings = collected endings (kept forever)
const MS = require('./mainstory'), SC = require('./storyscene');   // SC = scenes: pictures + lines for the page
const S3 = require('./season3');   // 🎫 season 3 story rules
const S3_OPEN = true;   // everyone who finished season 2 (user-set 25 Dec); false = only admins
const TM = require('./tomes');
const TOME_SALT = process.env.TOME_SALT || require('crypto').randomBytes(8).toString('hex');   // 🎲 the tome spots cannot be worked out from the public code
const TOME_C = TM.TOMES.map((t, n) => { const s = ST['tome' + n]; return s ? TM.spotCands(s.bx, s.by, (x, y) => !D.blocked(x, y, .45), D.STATIONS.filter(o => o.area === s.area && o.type !== 'tome' && o.type !== 'fishspot')) : []; });
let tomeDay = '';
function tomeRoll() {   // a new hiding spot for every tome each game day (24 min), so a spot can't be learnt; online players get their next tome's spot
  for (const p of online.values()) { const w = tomeAt(p)?.join() || ''; if ((p._tw || '') !== w) { p._tw = w; markMe(p); } }   // 📕 shown only while it is awake
  const k = 'g' + D.dayAt(now()); if (k === tomeDay) return; tomeDay = k;
  TM.TOMES.forEach((t, n) => { const s = ST['tome' + n], c = TOME_C[n]; if (s && c.length) [s.x, s.y] = c[TM.pick(c.length, k, n, TOME_SALT)]; });
  for (const p of online.values()) markMe(p);
}
const tomeAt = a => { const n = (a.tome || []).length, s = ST['tome' + n], T = TM.TOMES[n]; return s && T && n < TM.open(now()) && T.ok(a, { h: hourNow(), rain: ev('rain'), dow: TM.thaiDow(now()) }) ? [n, s.x, s.y] : null; };   // only your next tome, only while its time has come (hidden till then)
tomeRoll(); setInterval(() => { try { tomeRoll(); } catch (e) { console.error('tomeRoll', e); } }, 15e3).unref?.();
let tomeFirst = {}, tomeAnn = null, eggCounts = {};   // tomeAnn: how many tomes were awake at the last town announcement
// 📕 a mystery letter for players 3+ days old who never found a tome (once)
// 💌 small moments by mail (server/moments.js): ☁️ unsigned letters + townsfolk remembering the day you arrived
const MOM = require('./moments');
function momentsMail(a) {
  if (!a.created || !a.login || a.login === '__meta') return;
  const today = dayNum(), age = today - dayNum(a.created), i = MOM.cloudDue(a, age, today);
  if (i >= 0) { MOM.cloudSent(a, today); setTimeout(() => sysMail(a, MOM.CLOUD[i] + '\n\n— ☁️', MOM.CLOUD_GIFT[i], MOM.CLOUD_FROM), 12000); }
  const x = MOM.annivDue(a, age);
  if (x) {
    MOM.annivSent(a, x.d); const def = FOLK_DEF[MOM.closest(S3.alive(a), FOLK_DEF)], who = MOM.shortName(def?.name) || 'พี่ฟ้า';
    const items = x.d >= 30 && def?.love && D.ITEMS[def.love] ? { [def.love]: 1 } : null;
    setTimeout(() => sysMail(a, MOM.annivText(x, a.name, who), { money: x.money, ...(items ? { items } : {}) }, `💌 ${who}`), 15000);
  }
}
// ☔ rainy-day visits at home / 🌌 stars at night outdoors: a friend (เพื่อน+) drops by, once a week each
function momentsTick() {
  if (MOM.OFF) return;
  const today = dayNum(), rain = ev('rain'), fest = ev('festival'), h = hourNow(), night = h >= 20 || h < 4;
  for (const a of online.values()) {
    if (!a.ws || a.pose || a.call || !a.created) continue;
    const home = inOwnHome(a) && D.areaAt(a.x, a.y)?.rk === 'house', out = areaId(a) === 'town' && !D.roomAt(a.x, a.y);
    if (MOM.festDue(a, today, fest, out)) {   // 🎪 a festival surprise: help out, a little reward, closer with the one you helped
      const f = MOM.festPick(a); MOM.festSent(a, today, f); const def = FOLK_DEF[f.who], it = f.item && D.ITEMS[f.item];
      credit(a, f.money); if (it) addItem(a, f.item, 1); if (def) folkAdd(a, def, 2, 'fest'); joy(a, 10); a.sd = true;
      send(a, { t: 'moment', title: f.title, lines: [...MOM.festLines(f, a.name), { x: `🎁 ได้ ${money(f.money)}${it ? ` + ${it.icon}${it.name}` : ''}${def ? ` · 💞 สนิทกับ${MOM.shortName(def.name)}มากขึ้น` : ''}`, sys: 1 }] });
      continue;
    }
    const kind = MOM.visitDue(a, today, rain, home) ? 'rain' : MOM.starDue(a, today, night, out) ? 'stars' : null; if (!kind) continue;
    const id = MOM.pickFriend(S3.alive(a), FOLK_DEF); if (!id) continue;
    const def = FOLK_DEF[id], who = MOM.shortName(def.name), m = a.moments;
    if (kind === 'rain') m.vD = today; else m.sD = today;
    folkAdd(a, def, 3, 'moment'); joy(a, 8); a.sd = true;
    send(a, { t: 'moment', title: kind === 'rain' ? '☔ แขกวันฝนตก' : '🌌 คืนที่ดาวเต็มฟ้า', lines: [...MOM.scene(kind, id, who, a.name), { x: `💞 สนิทกับ${who}มากขึ้น`, sys: 1 }] });
  }
}
setInterval(() => { try { momentsTick(); } catch (e) { console.error('momentsTick', e); } }, 60e3).unref?.();
// 🏅 a number for whoever has none, the seal on the third day (the page tells it once in one line, the stamping waits on the player page)
const sealWho = a => a.login && a.login !== '__meta' && !isAdmin(a);
function sealTown() {   // at start: everyone who was here before the seal existed
  const L = [...accounts.values()].filter(sealWho), was = new Map(L.map(a => [a, (a.seal?.no || 0) * 2 + (a.seal?.t ? 1 : 0)]));
  sealN = SEAL.number(L, sealN); for (const a of L) { SEAL.give(a, now()); if ((a.seal?.no || 0) * 2 + (a.seal?.t ? 1 : 0) !== was.get(a)) { a.sd = true; gdirty(); } }
}
function sealLogin(a) {
  if (!sealWho(a)) return;
  const n = SEAL.number([a], sealN); if (n !== sealN) { sealN = n; a.sd = true; gdirty(); }
  if (SEAL.give(a, now())) a.sd = dirty = true;
}
function tomeMail(a) {
  if (a.tomeMail || (a.tome || []).length || !a.created || now() - a.created < 3 * 864e5) return;
  a.tomeMail = 1; setTimeout(() => sysMail(a, '✉️ (ลายมือเอียงๆ หมึกสีแดง)\n"ดวงตาที่ไม่เคยหลับ รอคุณอยู่ที่ประตูหอสมุด\nมันลืมตาเฉพาะตอนที่ทั้งเมืองหลับ\nอย่าบอกใครว่าได้จดหมายนี้"', null, '❔ ไม่ทราบผู้ส่ง'), 8000);
}
// 📕 each week one more tome wakes: tell the whole town
setInterval(() => { try { const o = TM.open(now()); if (tomeAnn == null) { tomeAnn = o; bugsDirty = true; dirty = true; } else if (o > tomeAnn) { tomeAnn = o; bugsDirty = true; dirty = true; const msg = `📕 ตำราลับเล่มที่ ${o} ตื่นแล้ว... ใครจะเป็นคนแรกของเมือง?`; feed(msg); for (const p of online.values()) toast(p, msg, '📕'); } } catch (e) { console.error('tomeAnn', e); } }, 60e3).unref?.();   // 📕 first finder of each secret tome: { n: { n: name, t } } (kept in __meta)
const msOf = a => a.ms || (a.ms = MS.fresh(1));
const msSeen = a => Object.keys(a.endings || {}).length;
const msName = id => (FOLK_DEF[id]?.name || '').replace(/\s*\(.*$/, '');
function msProg(a, ms, st) {   // 'do' steps count from when the step became current
  const k = ms.ch + ':' + ms.st + ':' + st.stat, v = a.stats?.[st.stat] || 0;
  if (ms.bk !== k) { ms.bk = k; ms.bv = v; a.sd = true; }
  return Math.max(0, v - (ms.bv || 0));
}
function msView(a) {
  const ms = msOf(a), ch = MS.CH[ms.ch], st = !ms.end && ch ? ch.steps[ms.st] : null, seen = msSeen(a);
  return { t: 'ms', run: ms.run, ch: ms.ch, total: MS.CH.length, chs: MS.CH.map(c => c.t), si: ms.st, sn: ch?.steps.length || 0, end: ms.end || null, bg: MS.bgOf(ms.ch, Math.max(0, ms.st - 1)),
    step: st ? { k: st.k, bg: st.bg, npc: st.npc || null, at: st.at, label: st.label, h: st.h, item: st.item, n: st.n, q: st.q,
      prog: st.k === 'do' ? msProg(a, ms, st) : undefined, nav: st.at || (FOLK_DEF[st.npc]?.desk ? FOLK_DEF[st.npc].sts?.[0] : undefined), have: st.item ? a.inv[st.item] || 0 : undefined,
      opts: st.k === 'choice' ? MS.optsOf(st, ms, seen).map(({ i, o }) => ({ i, t: o.t.replace(/\{love\}/g, msName(ms.f.love)) })) : undefined } : null,
    pay: st ? Math.round(MS.PAY[ms.ch] * (ms.run === 1 ? 1 : MS.REPLAY_PAY)) : 0, clues: MS.clues(ms), love: ms.f.love || null, b: MS.CAST.map(id => [id, ms.b[id] || 0]),
    log: ms.log, endings: MS.END_ORDER.map(k => { const e = MS.ENDS[k], got = a.endings?.[k]; return { k, icon: e.icon, tag: e.tag, name: got ? e.name : null, hint: e.hint, run: got?.run || 0 }; }) };
}
function msAct(a, m) {
  a.endings = a.endings || {};
  const ms = msOf(a), seen = msSeen(a), L = (arr, bg) => SC.say(MS.lines(arr, ms, seen, msName), bg, msName), optT = o => o.t.replace(/\{love\}/g, msName(ms.f.love));
  if (m.a === 'view') return send(a, msView(a));
  if (m.a === 'replay') {
    if (!cd(a, 'msrep', 800, true)) return;
    const ci = Math.floor(+m.ch); const c0 = MS.CH[ci];
    if (!c0 || (!ms.end && ci >= ms.ch && !isAdmin(a))) return toast(a, 'ต้องผ่านบทนี้ก่อนถึงจะดูย้อนหลังได้นะ', '🔒', false);
    const all = [];
    c0.steps.forEach((st0, k) => {   // at a choice: the question, what you answered in this run (else the first way), what came of it
      const bg = MS.bgOf(ci, k), o = st0.k === 'choice' && (st0.opts.find(x => ms.log.some(([c, t]) => c === ci && t === optT(x))) || st0.opts[0]);
      all.push(...L(st0.lines, bg)); if (o) all.push({ s: st0.npc, nm: msName(st0.npc), x: st0.q, bg }, ...L(['>' + o.t, ...o.lines], o.bg || bg));
    });
    return send(a, { t: 'mscut', ss: 1, no: ci + 1, ti: c0.t, lines: all, bg: all[0].bg, replay: 1 });
  }
  if (m.a === 'new') {   // start over: only the story resets (money, home, job, items, friendships stay)
    if (!ms.end) return toast(a, 'ต้องจบเรื่องรอบนี้ก่อน ถึงจะเริ่มรอบใหม่ได้', '📕', false);
    a.ms = MS.fresh(ms.run + 1); a.sd = true; dirty = true;
    toast(a, `🔁 เริ่มเนื้อเรื่องรอบที่ ${a.ms.run} · เงิน บ้าน อาชีพ ไอเทม ยังอยู่ครบ`, '📕'); return send(a, msView(a));
  }
  if (m.a !== 'adv' || ms.end) return;
  const ch = MS.CH[ms.ch], st = ch?.steps[ms.st], _curCh = ms.ch, _curSt = ms.st; if (!st || !cd(a, 'ms', 600, true)) return;
  if (st.npc && st.k !== 'choice') {   // ❓ a decision can be made anywhere (the HUD opens it; the npc may have gone home for the night)
    const def = FOLK_DEF[st.npc]; if (!def || !S3.gone(a, st.npc) && !folkNear(a, def)) return toast(a, `ต้องอยู่ใกล้${def?.name || 'คนนั้น'}ก่อน · กด 📍 นำทางได้`, '📕', false); }
  if (st.k === 'go') {
    const p = ST[st.at]; if (!p) return;
    if (areaId(a) !== p.area || dist(a, p) > (p.r || 1) + 2.5) return toast(a, `ยังไม่ถึง${st.label} · กด 📍 นำทางได้`, '📕', false);
    if (!inHours(hourNow(), st.h)) return toast(a, `ต้องมาช่วง ${hhmm(st.h[0])}–${hhmm(st.h[1] % 24)} (เวลาในเกม) · อีก ~${Math.max(1, Math.round(D.minsTo(st.h[0])))} นาที`, '🕰️', false);
  }
  if (st.k === 'give') {
    const it = D.ITEMS[st.item]; if ((a.inv[st.item] || 0) < st.n) return toast(a, `ยังมี ${it.icon}${it.name} ไม่ครบ (${a.inv[st.item] || 0}/${st.n})`, '📕', false);
    addItem(a, st.item, -st.n);
  }
  if (st.k === 'do') { const got = msProg(a, ms, st); if (got < st.n) return toast(a, `${st.label} · ยังไม่ครบ (${got}/${st.n})`, '📕', false); }
  let out = st.lines, endK = null, bg = MS.bgOf(_curCh, _curSt);
  if (st.k === 'choice') {
    const pick = MS.optsOf(st, ms, seen).find(x => x.i === Math.floor(+m.c)); if (!pick) return;
    const o = pick.o, got = MS.apply(ms, o); out = o.lines; bg = o.bg || bg; ms.log.push([ms.ch, optT(o)]);
    if (ms.run === 1) for (const [id, n] of Object.entries(got)) if (n > 0 && FOLK_DEF[id]) folkAdd(a, FOLK_DEF[id], 1, `📕 เรื่องหลัก: ${msName(id)} ประทับใจในตัวคุณ`);
    if (o.end) endK = MS.endingOf(ms, o.end);
  }
  const lines = L(out, bg); let fin = null, end = null;
  ms.st++; nxEv(a, 'story');
  if (endK || ms.st >= ch.steps.length) {
    const pay = Math.round(MS.PAY[ms.ch] * (ms.run === 1 ? 1 : MS.REPLAY_PAY)); credit(a, pay); joy(a, 8);
    fin = SC.fin(ms.ch + 1, ch.t, { money: pay }, MS.CH[ms.ch + 1]?.t); ms.ch++; ms.st = 0;
  }
  if (endK) {
    const E = MS.ENDS[endK], isNew = !a.endings[endK]; ms.end = endK;
    if (isNew) {
      a.endings[endK] = { at: now(), run: ms.run }; const g = endK === 'secret' ? 100 : 30; a.gems = (a.gems || 0) + g;
      stat(a, 'end_' + endK); stat(a, 'msEnds', Object.keys(a.endings).length, true);
      feed(`📕 ${a.name} ได้ฉากจบ "${E.icon} ${E.name}" ของเรื่องหลัก`);
    }
    end = { k: endK, icon: E.icon, tag: E.tag, name: E.name, isNew, n: Object.keys(a.endings).length, total: MS.END_ORDER.length, lines: L(E.lines, 'end/' + endK), pay: fin.pay, gems: isNew ? endK === 'secret' ? 100 : 30 : 0 };
  }
  a.sd = true; dirty = true; markMe(a);
  send(a, { t: 'mscut', ss: 1, no: _curCh + 1, ti: ch.t, si: _curSt, sn: ch.steps.length, bg, lines, fin, end });
  send(a, msView(a));
}
function epScene(a) {   // 🌟 after the last bus, chapters 9 + 10: the stop at the sea → the code box → who looks after the town. Finished = watch both again
  const [c, d] = MS.EPILOGUE, st = a.ep?.st || 0, o = d.choices.find(x => x.id === a.ep?.done), S = x => SC.say(x, 'epilogue', msName), out = (e, lines, x) => send(a, { t: 'msplay', ss: 1, ep: 1, no: e.ch, ti: e.t, si: 0, sn: 1, bg: 'epilogue', lines, ...x });
  return o ? out(d, S([...c.lines, ...d.lines, '>' + o.t, o.endLine]), { replay: 1 }) : st ? out(d, S(d.lines), { epopts: d.choices.map(({ id, t }) => ({ id, t })) }) : out(c, S(c.lines), { lock: 1 });   // lock: the page opens the code box after it
}
const choeiMute = a => QUIET.mute(storyOf(a, 'choei'), a.ms, SY.choei.ch, MS.CH, a.npcLove?.id === 'choei');
function folksView(a) {
  return { t: 'folks', mylove: a.npcLove?.id || '', dated: a.npcLove?.d === dayKey() ? 1 : 0, stories: storiesView(a), list: Object.values(FOLK_DEF).filter(def => !folkHidden(a, def)).map(def => {
    const off = S3.gone(a, def.id), n = off ? null : npcs.find(x => x.fid === def.id), f = (a.folk || {})[def.id] || { p: 0, lv: 0 }, lv = folkLv(f.p), d = off ? 0 : dayKey();   // off: only the album remembers them
    const _st = n || off ? null : FOLKREQ.spot(def, ST);
    return { id: def.id, npc: n?.id, x: n ? n.x : _st?.x, y: n ? n.y : _st?.y, area: n ? n.area : _st?.area, name: def.name, face: def.face, p: f.p, lv, next: D.FOLK_LV[lv + 1] ?? null, about: def.about,
      bday: def.bday, today: !off && folkBday(def) ? 1 : 0, gone: off ? 1 : undefined, desk: def.desk ? 1 : 0, plan: n ? folkPlan(n) : null, doing: n ? folkDoing(n) : def.desk ? 'ประจำอยู่ที่ร้าน/ที่ทำงาน' : '', talked: off || f.talk === d ? 1 : 0, gave: off || f.gift === d ? 1 : 0, mg: !off && f.mg && f.gift !== d ? [f.mg[0], Math.floor((now() - f.mg[1]) / 864e5)] : null,
      rel: (REL[def.id] || []).filter(r => FOLK_DEF[r.w]).map(r => r.sec && lv < 3 ? { ic: '🔒' } : { ic: r.ic, w: r.w, n: FOLK_DEF[r.w].name.replace(/\s*\(.*$/, ''), d: r.d }),
      req: folkReq(a, def), mute: def.id === 'choei' && choeiMute(a) ? 1 : undefined, known: f.known || [], love: lv >= 3 ? def.love : (f.known || []).includes(def.love) ? def.love : '', likes: lv >= 2 ? def.likes : (f.known || []).filter(x => def.likes.includes(x)) };
  }) };
}
// the mayor walks around disguised as one of the AI townsfolk; whoever spots them (talks to them up close) wins today's prize
let mayorBot = null, mayorDayK = '';
const mayorPool = () => npcs.filter(n => n.area === 'town' && !n.away && n.bot);   // townsfolk walking around town
function mayorNow() { return null; }
function eggMayor(a, bn) {
  if (bn.id !== mayorNow() || bn.area !== areaId(a) || dist(a, bn) > 4) return;
  const e = eggOf(a), d = dayKey();
  if (e.md === d) return send(a, { t: 'egg', k: 'mayor', name: bn.name, again: 1 });
  e.md = d; a.gems = (a.gems || 0) + D.EGG.mayorGems; stat(a, 'mayorfound'); joy(a, 8); markMe(a);
  feed(`🕵️ ${a.name} จับได้ว่านายกฯ ปลอมตัวเป็น "${bn.name}" มาเดินเล่นในเมือง!`);
  send(a, { t: 'egg', k: 'mayor', name: bn.name, gems: D.EGG.mayorGems });
  const bs = mayorPool().filter(n => n.id !== bn.id); if (bs.length) mayorBot = pick(bs).id;   // the mayor slips away into someone else
}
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
  if (!phoneMkt && !atHome && (areaId(a) !== s.area || !homeGate && Math.hypot(a.x - s.x, a.y - s.y) > s.r + 0.9)) { sus(a, 'far'); return toast(a, 'อยู่ไกลเกินไป เดินเข้าไปใกล้ๆ ก่อน', '⚠️', false); }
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

// 🙏 monks eat only between dawn and noon
function monkFast(a, id) {
  if (a.career !== 'monk' || MONK.mayHave(id, D.ITEMS[id], hourNow())) return false;
  toast(a, 'หลังเพลแล้ว สามารถฉันได้เฉพาะน้ำปานะ 🙏 (น้ำดื่ม ชาเย็น น้ำลำไย น้ำอัดลม กาแฟ)', '🙏', false); return true;
}
const RANCH_FOOD = new Set(['r_milk', 'omelet', 'kaprao_moo', 'milk_pudding', 'steak', 'beef_salad', 'pork_rice']);
function useItem(a, id) {
  const it = D.ITEMS[id];
  if (a.down || !it || !it.eat || !a.inv[id]) return;
  if (monkFast(a, id)) return;
  if (!cd(a, 'use', 400)) return;
  if (it.dayMax) { const d = dayKey(), u = a.useDay?.d === d ? a.useDay : (a.useDay = { d }); if ((u[id] || 0) >= it.dayMax) return toast(a, `${it.name}ดื่มได้วันละ ${it.dayMax} ขวด พรุ่งนี้ค่อยดื่มใหม่`, it.icon, false); u[id] = (u[id] || 0) + 1; a.sd = true; }
  addItem(a, id, -1);
  const e = it.eat;
  if (e.hunger) { eatFeed(a, e.hunger, 'กิน ' + it.name); quest(a, 'eat'); }
  if (e.hunger && a.career === 'monk' && MONK.canEat(hourNow()) && a.hunger >= MONK.FULL && a.monkFull !== dayKey()) { a.monkFull = dayKey(); toast(a, '🍚 ฉันอิ่มก่อนเพลแล้ว · ช่วงบ่ายถึงค่ำจะหิวช้าลง 60%', '🙏'); }
  if (RANCH_FOOD.has(id)) quest(a, 'ranchfood');
  if (e.energy) { enLog(a, Math.min(eCap(a), a.energy + e.energy) - a.energy, 'กิน/ใช้ ' + it.name); a.energy = Math.min(eCap(a), a.energy + e.energy); }
  if (e.health) a.health = Math.min(hCap(a), a.health + e.health);
  if (e.happy) joy(a, e.happy);
  const healed = (it.cures || []).filter(d => cure(a, d));
  if (healed.length) toast(a, `หายจาก${healed.map(d => DZ[d].name).join(', ')}แล้ว`, '💊');
  if (id === 'snack') infect(a, 'poison', 0.04);
  if (id === 'c_lamp' && a.career === 'undertaker' && UT.isSpiritHour(hourNow())) {   // 🏮 night guide lantern: 2 more finds tonight
    const u = utState(a); if (u.night && !u.night.x) { const c = UT.makeNight(u.night.until, u.peace, UT.LAMP_EXTRA); u.night.x = UT.LAMP_EXTRA;
      const used = new Set([...u.night.f, ...u.night.s].map(q => Math.floor(q.x) + ',' + Math.floor(q.y)));
      u.night.f.push(...c.f.filter(q => !used.has(Math.floor(q.x) + ',' + Math.floor(q.y))).slice(0, UT.LAMP_EXTRA)); toast(a, '🏮 ตะเกียงส่องทาง: เจอของในลานสุสานเพิ่มแล้ว', '🏮'); } }
  if (it.kind === 'crop') infect(a, 'poison', 0.12);          // raw produce
  ate(a, id);
  const bs = BF.eat(a, id, now());
  markMe(a);
  toast(a, `ใช้ ${it.icon}${it.name}${VITALS.eatTxt(e) ? ' · ' + VITALS.eatTxt(e) : ''}${bs.length ? ` · ได้บัพ ${bs.map(k => BF.BUFFS[k].icon + BF.BUFFS[k].name).join(' ')} 20 นาที` : ''}`, it.icon, true, foodSound(id, it));
}

// ------------------------------------------------------------------ player-to-player
const playerById = id => online.get(id);
function nearPlayer(a, id, r) {
  const o = playerById(id);
  if (!o || o === a || areaId(o) !== areaId(a)) return null;
  return dist(a, o) <= r ? o : null;
}
function tradeState(a) {
  const tr = a.trade; if (!tr) return;
  const other = tr.a === a ? tr.b : tr.a;
  const mine = tr.a === a ? tr.oa : tr.ob, theirs = tr.a === a ? tr.ob : tr.oa;
  send(a, { t: 'trade', open: true, with: pubInfo(other), mine, theirs });
}
function tradeClose(tr, reason) { for (const p of [tr.a, tr.b]) if (p.trade === tr) { p.trade = null; send(p, { t: 'trade', open: false, reason }); } }
function tradeOffer(a, m) {
  const tr = a.trade; if (!tr) return;
  const o = { money: clamp(Math.floor(+m.money) || 0, 0, Math.floor(a.money)), items: {}, ok: false };
  let n = 0;
  for (const [k, q] of Object.entries(m.items || {})) { const qq = Math.min(Math.floor(+q) || 0, a.inv[k] || 0); if (Object.hasOwn(D.ITEMS, k) && !D.ITEMS[k].nosell && qq > 0 && n++ < 12) o.items[k] = qq; }
  if (tr.a === a) tr.oa = o; else tr.ob = o;
  tr.oa.ok = false; tr.ob.ok = false;
  tradeState(tr.a); tradeState(tr.b);
}
function tradeConfirm(a) {
  const tr = a.trade; if (!tr) return;
  (tr.a === a ? tr.oa : tr.ob).ok = true;
  if (!(tr.oa.ok && tr.ob.ok)) { tradeState(tr.a); tradeState(tr.b); return; }
  const valid = (p, o) => p.money >= o.money && Object.entries(o.items).every(([k, q]) => (p.inv[k] || 0) >= q);
  if (!valid(tr.a, tr.oa) || !valid(tr.b, tr.ob)) return tradeClose(tr, 'ของไม่ครบแล้ว ยกเลิกการแลกเปลี่ยน');
  if (EER.emptyTrade(tr.oa, tr.ob)) return tradeClose(tr, EER.TXT.emptyTrade);   // 🌙 nothing for nothing (no quest / stat either)
  const move = (from, to, o) => { from.money -= o.money; to.money += o.money; for (const [k, q] of Object.entries(o.items)) { addItem(from, k, -q); addItem(to, k, q); } };
  move(tr.a, tr.b, tr.oa); move(tr.b, tr.a, tr.ob);
  quest(tr.a, 'trade'); quest(tr.b, 'trade'); stat(tr.a, 'trades'); stat(tr.b, 'trades');
  tr.a.sd = tr.b.sd = true; dirty = true; markMe(tr.a); markMe(tr.b);
  tradeClose(tr, '✅ แลกเปลี่ยนสำเร็จ!');
}
// 🛵 passengers: ride pillion on a friend's bike, or in their car. The passenger just follows the driver around.
const seatsOf = k => HOP.seatsOf(D.VEHICLES, k);   // rules: server/hop.js
const passengersOf = d => [...online.values()].filter(p => p.pass === d.id);
// driver d, rider f: f hops on if a seat is free (no asking)
function hopOn(d, f) {
  const why = HOP.hopWhy({ seats: riding(d) ? seatsOf(d.ride) : 0, taken: passengersOf(d).length, far: dist(d, f), busy: !!(f.pass || f.down || inJail(f) || f.hgI != null), driverBusy: !!(inJail(d) || d.hgI != null) });
  if (why) return toast(f, { noseat: `${d.name} ไม่ได้ขี่มอไซค์หรือขับรถที่มีที่นั่งให้ซ้อนอยู่`, busy: 'ตอนนี้ขึ้นรถไม่ได้', gone: 'ขึ้นรถไม่ได้แล้ว (รถออกไปแล้ว)', full: 'รถคันนั้นเต็มแล้ว', far: `เดินเข้าไปใกล้ ${d.name} ก่อน` }[why], '🛵', false);
  standUp(f); f.ride = ''; f.cast = null; f.pass = d.id; f.passOut = { x: f.x, y: f.y }; place(f, d.x, d.y, true); markMe(f); markMe(d); sendRoster();
  const moto = D.VEHICLES[d.ride].kind === 'moto';
  toast(f, `${moto ? '🛵 ซ้อนท้าย' : '🚗 ขึ้นรถ'} ${d.name} แล้ว! กดปุ่ม "ลงรถ" เพื่อลง`, moto ? '🛵' : '🚗');
  toast(d, `${f.name} ${moto ? 'ซ้อนท้าย' : 'ขึ้นรถ'}คุณแล้ว · ไม่อยากให้ซ้อน กดปุ่ม 😌 พัก เพื่อเหวี่ยงลง`, moto ? '🛵' : '🚗');
}
// driver d flings every passenger off (rest button while riding with passengers)
function flingOff(d) {
  passengersOf(d).forEach((p, i) => {
    p.pass = null; const to = HOP.flingTo(d.x, d.y, i), ok = D.areaAt(to.x, to.y)?.kind !== 'room' && !D.blocked(to.x, to.y + .5);
    const o = ok ? to : p.passOut || { x: d.x, y: d.y + .9 }; place(p, o.x, o.y, true); markMe(p);
    toast(p, `🤸 ${d.name} เหวี่ยงคุณลงจากรถ!`, '🤸', false);
  });
  markMe(d); sendRoster(); toast(d, '🤸 เหวี่ยงคนซ้อนลงแล้ว', '🤸');
}
function hopOff(p, why) {
  const d = online.get(p.pass); p.pass = null;
  const out = d && D.areaAt(d.x, d.y)?.kind !== 'room' && !D.blocked(d.x, d.y + .9) ? { x: d.x, y: d.y + .9 } : p.passOut || { x: p.x, y: p.y };
  place(p, out.x, out.y, true); markMe(p); sendRoster();
  if (why) toast(p, why, '🚶', false);
}
function passTick() {           // passengers sit where their driver is; off when the driver stops riding or leaves
  for (const p of online.values()) {
    if (!p.pass) continue;
    const d = online.get(p.pass);
    if (!d || !d.ws || !riding(d) || d.down || p.down) { hopOff(p, d ? `${d.name} ลงจากรถแล้ว` : 'คนขับออกจากเกมแล้ว'); continue; }
    if (p.x !== d.x || p.y !== d.y) { p.x = d.x; p.y = d.y; p.f = d.f; p.moved = true; dirty = true; p.lastMoveT = now(); p.passOut = { x: d.x, y: d.y }; }
  }
}
// job mini-games: start (energy, cooldown) -> play on the client -> end (score checked against time, then paid)
function jobGame(a, m) {
  const k = String(m.k || ''), J = D.JOBGAMES[k]; if (!J) return;
  if (m.op === 'start') {
    if (a.down) return;
    if (J.career && a.career !== J.career && !allJobs(a)) return toast(a, `เกมนี้สำหรับ${D.CAREERS[J.career].name}`, '🚫', false);
    const nx = (a.jgNext || {})[k] || 0; if (nx > now() && !godNoCd(a)) return toast(a, `พักก่อน อีก ${Math.ceil((nx - now()) / 1000)} วินาทีค่อยเล่นรอบใหม่`, '⏳', false);
    if (a.jg && now() - a.jg.t0 < 120000) return send(a, { t: 'jg', k: a.jg.k, seed: a.jg.seed });   // still playing
    if (J.career && deskShut(a, J.career)) return;
    if (depressed(a)) return toast(a, 'ไม่มีจิตใจจะทำงาน... (ความสุขต่ำมาก)', '😞', false);
    if (!spend(a, J.energy)) return;
    a.jg = { k, t0: now(), seed: rint(1, 1e9) }; markMe(a);
    return send(a, { t: 'jg', k, seed: a.jg.seed });
  }
  if (m.op === 'end') {
    const g = a.jg; if (!g || g.k !== k) return;
    a.jg = null; a.jgNext = { ...(a.jgNext || {}), [k]: now() + J.cd * 1000 };
    const secs = (now() - g.t0) / 1000;
    const score = WPAY.score(J, m.score, secs), row = J.career && score >= J.max * .3 ? workRow(a, J.career) : null;   // 🔥 a real round (not opened and closed) keeps the back-to-back bonus going
    if (!isAdmin(a) && J.max >= 10 && score >= J.max) { a._jgMax = (a._jgMax || 0) + 1; if (a._jgMax >= 5) { sus(a, 'jg_max'); a._jgMax = 0; } } else a._jgMax = 0;
    let pay = WPAY.gamePay(J, score, J.career ? jobPay(a) * (1 + boost(a, J.career) || 1) : 1, row);
    if (J.dayCap) {   // the side gig anyone can play: capped per real day so it never beats a real job
      const d = new Date(now() + 7 * 3600e3).toISOString().slice(0, 10), u = a.jgDay?.d === d ? a.jgDay : (a.jgDay = { d, paid: 0 });
      pay = Math.max(0, Math.min(pay, J.dayCap - (u.paid || 0))); u.paid = (u.paid || 0) + pay; a.sd = true;
      if (!pay && score > 0) toast(a, `วันนี้ได้เงินจาก${J.name}ครบ ${money(J.dayCap)} แล้ว พรุ่งนี้มาใหม่ (ไปทำอาชีพหลักได้เงินมากกว่า)`, J.icon, false);
    }
    if (score > 0) quest(a, 'play');
    let net = 0;
    if (pay > 0) { net = earn(a, pay); addXp(a, score >= J.max * .5 ? 1 : .5); joy(a, score >= J.max * .7 ? 4 : 1); if (J.career) { quest(a, 'work'); if (J.career !== 'office') quest(a, 'job_' + J.career); } }
    markMe(a);
    return send(a, { t: 'jgr', k, score, pay: net, row: WPAY.words(row), more: !!J.career });   // the end card shows the real pay (it guessed "about X+")
  }
}
// 🕒 a work shift (rules: server/shift.js): start beside the job's own person, one message per customer, the pay at the end
const shiftAt = (a, car) => { const s = ST[SHIFT.placeOf(car)]; return !!s && areaId(a) === s.area && (s.area !== 'town' || Math.hypot(a.x - s.x, a.y - s.y) < 12); };
function shiftAct(a, m) {
  const k = String(m.k || ''), car = Object.hasOwn(SHIFT.CAR, k) ? SHIFT.CAR[k] : '', s = a.shf, t = now();
  if (m.op === 'do' && s) { const r = SHIFT.done(s, +m.i, String(m.a || ''), +m.p, t); return r && send(a, { t: 'sh', op: 'pt', ...r }); }
  if (m.op === 'slip' && s) return SHIFT.slip(s, +m.i);
  if (m.op === 'lost' && s) return SHIFT.lost(s, +m.i);
  if (m.op === 'end') return shiftEnd(a);
  if (!car) return;
  if (m.op === 'info') return send(a, { t: 'sh', op: 'info', k, top: SHIFT.top([...accounts.values()].filter(o => !isAdmin(o)), k, weekKey()) });
  if (a.career !== car && !allJobs(a)) return toast(a, `กะนี้สำหรับ${D.CAREERS[car].name}`, '🚫', false);
  if (m.op === 'up') {   // a helper: bought in order, once
    const c = SHIFT.upPrice(a.shift, k, m.n); if (!c || !pay(a, c)) return send(a, { t: 'sh', op: 'upno', k, n: a.shift?.up?.[k] || 0 });
    a.shift = { ...(a.shift || {}), up: { ...(a.shift?.up || {}), [k]: (a.shift?.up?.[k] || 0) + 1 } }; a.sd = true; markMe(a);
    return send(a, { t: 'sh', op: 'up', k, n: a.shift.up[k] });
  }
  if (m.op !== 'start' || a.down) return;
  if (!shiftAt(a, car)) return toast(a, SHIFT.PLACE[car] ? `เข้ากะได้ที่${ST[SHIFT.PLACE[car]].label}` : 'เข้ากะได้ที่ที่ทำงานของคุณ เดินไปหาเจ้าหน้าที่ประจำอาชีพก่อนนะ', '📍', false);
  if (deskShut(a, car)) return;
  if (s) shiftEnd(a);
  const nx = (a.jgNext || {})['sh_' + k] || 0; if (nx > t && !godNoCd(a)) return toast(a, `พักก่อน อีก ${Math.ceil((nx - t) / 1000)} วินาทีค่อยเข้ากะใหม่`, '⏳', false);
  if (depressed(a)) return toast(a, 'ไม่มีจิตใจจะทำงาน... (ความสุขต่ำมาก)', '😞', false);
  if (!spend(a, SHIFT.ENERGY)) return;
  const n = a.shf = SHIFT.open(k, jobXp(a.xp[car] || 0).L, a.shift?.up?.[k] || 0, D.RECIPES, t + 2500); n.car = car; markMe(a);   // (3, 2, 1 on the page first)
  setTimeout(() => { if (a.shf === n) shiftEnd(a); }, SHIFT.MS + 8500);   // the page fell asleep or the line dropped: the work done so far is still paid (a player who comes back in time goes on)
  send(a, { t: 'sh', op: 'go', k, X: n.X, L: n.L, first: a.shift?.n?.[k] ? 0 : 1 });
}
function shiftEnd(a) {
  const s = a.shf; if (!s) return; a.shf = null;
  const t = now(), r = SHIFT.result(s, t), k = s.k, car = s.car;
  a.jgNext = { ...(a.jgNext || {}), ['sh_' + k]: t + SHIFT.CD * 1000 };
  const { rec, best, was } = SHIFT.record(a.shift, s, r.g, weekKey()), firstS = r.g === 'S' && a.shift?.g?.[k] !== 'S'; if (s.score > 0) a.shift = rec; a.sd = true;
  let net = 0; const xp0 = a.xp?.[car] || 0;
  if (r.pay > 0) {
    net = earn(a, Math.round(r.pay * jobPay(a) / D.JOB_PAY_MUL * (1 + boost(a, car) || 1))); addXp(a, JX.misXp(car) * r.part, car); joy(a, r.g ? 6 : 1); quest(a, 'play');
    if (r.g && r.part > .6) { quest(a, 'work'); quest(a, 'job_' + car); stat(a, 'jobmis'); stat(a, 'missions'); }   // a shift takes as long as one mission
  }
  if (!isAdmin(a)) ECO.shift(ecoDay(), car, r.g, net, Math.max(0, t - s.t0) / 60000);   // 📊
  if (firstS && !isAdmin(a)) feed(`🏅 ${a.name} เข้ากะ${D.CAREERS[car].name}ได้เกรด S ครั้งแรก!`);
  markMe(a); send(a, { t: 'sh', op: 'end', k, g: r.g, score: s.score, best: best ? 1 : 0, was, n: s.n, miss: s.miss, row: s.best, pay: net, xp: Math.round(((a.xp?.[car] || 0) - xp0) * 10) / 10, next: a.jgNext['sh_' + k] });
}
function infoOf(a, o) {   // someone's public profile card, as seen by a
  const sh = showOf(o), ach = sh.ach.map(id => D.ACHIEVEMENTS.find(x => x.id === id)).filter(x => x && !x.nt).sort((x, y) => y.r - x.r).slice(0, 3);
  return { t: 'info', id: o.id, name: o.name, pic: o.pic || '', avp: o.avp || '', fr: frameOf(o), c: o.career, lv: lvl(o), title: titleOf(o), tr: titleRar(o), adm: isAdmin(o) ? 1 : 0,
        ach: ach.map(x => [x.title, x.r]), worth: Math.round(worth(o)), days: Math.max(1, Math.ceil((now() - (o.created || now())) / 86400e3)), seal: SEAL.view(o, isAdmin(o)), fishLv: fishLv(o), gear: Object.keys(GR.TYPES).map(t => [t, GR.best(o, t)]).filter(([t, lv]) => lv && (!GR.TYPES[t].career || t === o.career)),
        sh: { of: sh.of, pet: sh.pet, car: sh.car, bg: sh.bg, spic: o.spic || '', g: o.gender, lk: o.look || {} }, home: o.hown ? 1 : 0, hslot: o.hown && o.house >= 0 ? 1 : 0, degree: (o.licenses || []).includes('degree') ? 1 : 0, phone: (a.contacts || []).some(c => c.n === o.name) ? o.phone : '', plk: o.plk || 0, plkT: PLIKE.likedToday(a, o, dayKey()) ? 1 : 0 };
}
function request(a, m, far = false) {   // far: a phone request from the lifebook feed (no need to stand close)
  if (a.down) return;
  const bn = botById(+m.to);
  if (bn) { if (dist(a, bn) > 6) return toast(a, 'เดินเข้าไปใกล้ผู้เล่นคนนั้นก่อน', '⚠️', false); botSay(bn, pick(['ขอโทษนะ ตอนนี้ไม่ว่าง 🙏', 'ไว้ทีหลังนะ กำลังทำงานอยู่', 'ยังไม่สะดวกอะ'])); return toast(a, `${bn.name} ปฏิเสธคำขอ (ไม่ว่าง)`, '🙅', false); }
  const o = far ? playerById(m.to) : nearPlayer(a, m.to, 6);
  if (!o) return toast(a, 'เดินเข้าไปใกล้ผู้เล่นคนนั้นก่อน', '⚠️', false);
  if (blocks(o, a)) return toast(a, `${o.name} ไม่รับคำขอจากคุณ`, '🚫', false);
  if (m.kind === 'trade') {
    if (a.trade || o.trade) return toast(a, 'ฝ่ายใดฝ่ายหนึ่งกำลังแลกเปลี่ยนอยู่', '⚠️', false);
  } else if (m.kind === 'heal') {
    if (a.career !== 'doctor' && !allJobs(a)) return toast(a, 'ต้องเป็นแพทย์เท่านั้น', '🚫', false);
    if (o.health >= 95) return toast(a, `${o.name} สุขภาพดีอยู่แล้ว`, 'ℹ️', false);
  } else if (m.kind === 'docfee') {   // 🩺 hospital bed: agree the price first
    if (a.career !== 'doctor' && !allJobs(a)) return toast(a, 'ต้องเป็นแพทย์เท่านั้น', '🚫', false);
    if (!(o.bed >= 0)) return toast(a, `${o.name} ไม่ได้นอนรอหมอที่เตียง`, 'ℹ️', false);
  } else if (m.kind === 'breed') {   // 🥚 my pet + the one walking behind them
    const q = brdBoth(a, o, String(m.x || ''), o.pet); if (q) return toast(a, q, '🥚', false);
  } else if (m.kind === 'hop') { return hopOn(o, a);   // 🛵 no asking: hop straight on
  } else if (m.kind === 'phone') {
    if ((a.contacts || []).some(c => c.p === o.phone)) return toast(a, `มีเบอร์ ${o.name} อยู่แล้ว`, '📇', false);
    const ask = (a.phoneAsk || {})[o.login];
    if (ask && ask.until > now() && !godNoCd(a)) return toast(a, `${o.name} ปฏิเสธไป 2 ครั้งแล้ว ขอเบอร์คนนี้ได้อีกใน ${Math.ceil((ask.until - now()) / 60000)} นาที`, '⏳', false);
  } else return;
  for (const r of reqs.values()) if (r.from === a && r.to === o && r.kind === m.kind) return toast(a, 'ส่งคำขอไปแล้ว รอสักครู่', '⏳', false);
  const pr = m.kind === 'breed' ? { x: String(m.x), y: o.pet } : null, fee = pr ? BR.fee(pr.x, pr.y, D.PETS, 1) : m.kind === 'heal' || m.kind === 'docfee' ? DOCFEE.fee(m.fee) : 0;
  const id = nextId++;
  reqs.set(id, { id, kind: m.kind, from: a, to: o, fee, ...pr, exp: now() + 20000 });
  send(o, { t: 'req', id, kind: m.kind, from: pubInfo(a), fee, ...pr });
  toast(a, `ส่งคำขอให้ ${o.name} แล้ว`, '📨');
}
function answerReq(a, m) {
  const r = reqs.get(m.id);
  if (!r || r.to !== a) return;
  reqs.delete(r.id);
  const f = r.from;
  if (r.kind === 'call') return answerCall(a, f, m.ok);
  if (r.kind === 'phone') return answerPhone(a, f, m.ok);
  if (r.kind === 'hop') return m.ok ? hopOn(a, f) : toast(f, `${a.name} ไม่ให้ซ้อน`, '🙅', false);   // (requests sent before the update)
  if (!m.ok) return toast(f, `${a.name} ปฏิเสธ`, '🙅', false);
  if (!online.has(f.id) || dist(a, f) > 7 || areaId(a) !== areaId(f)) return toast(a, 'อีกฝ่ายอยู่ไกลเกินไปแล้ว', '⚠️', false);
  if (r.kind === 'trade') {
    if (a.trade || f.trade) return toast(a, 'กำลังแลกเปลี่ยนอยู่', '⚠️', false);
    const tr = { a: f, b: a, oa: { money: 0, items: {}, ok: false }, ob: { money: 0, items: {}, ok: false } };
    f.trade = a.trade = tr; tradeState(f); tradeState(a);
  } else if (r.kind === 'breed') { return brdTwo(f, a, r);
  } else if (r.kind === 'docfee') {
    if (!(a.bed >= 0)) return toast(a, 'คุณลุกจากเตียงแล้ว', 'ℹ️', false);
    DOCFEE.agree(a, f.id, r.fee, now()); wdAt = 0;
    toast(a, `ตกลงค่ารักษากับหมอ${f.name} ${money(r.fee)} ต่อการรักษา 1 ครั้ง`, '🤝');
    toast(f, `${a.name} ตกลงค่ารักษา ${money(r.fee)} แล้ว เริ่มตรวจได้เลย`, '🤝');
  } else if (r.kind === 'heal') {
    if (a.health >= 95) return toast(a, 'สุขภาพดีอยู่แล้ว ไม่ต้องปฐมพยาบาล', 'ℹ️', false);
    if (!cd(f, 'docheal', 15000)) return toast(a, 'หมอกำลังพักมือ รอสักครู่', '⏳', false);
    if (!spend(f, 3)) return toast(a, 'หมอเหนื่อยเกินไปตอนนี้', '⏳', false);
    if (a.money < r.fee) return toast(a, 'เงินไม่พอจ่ายค่ารักษา', '💸', false);
    a.money -= r.fee; credit(f, r.fee, a);
    const heal = 25 + 4 * lvl(f, 'doctor') + 8 * tier(f, 'doctor');
    a.health = Math.min(hCap(a), a.health + heal); addXp(f, 1, 'doctor');
    markMe(a); markMe(f);
    toast(a, `${f.name} ปฐมพยาบาลให้ สุขภาพ +${heal} (จ่าย ${money(r.fee)})`, '💉');
    toast(f, `ปฐมพยาบาล ${a.name} สำเร็จ ได้ค่ารักษา ${money(r.fee)}`, '💉');
  }
}

// asking someone for their number: yes saves both numbers; two no's in a row = 10 minutes before you can ask them again
function answerPhone(a, f, ok) {
  f.phoneAsk = f.phoneAsk || {};
  if (!ok) {
    const prev = f.phoneAsk[a.login] || { n: 0, until: 0 }, n = prev.until > now() ? 1 : prev.n + 1;
    f.phoneAsk[a.login] = n >= 2 ? { n: 0, until: now() + 10 * 60000 } : { n, until: 0 }; markMe(f);
    return toast(f, n >= 2 ? `${a.name} ไม่ให้เบอร์อีกแล้ว — ขอคนนี้ได้อีกใน 10 นาที` : `${a.name} ไม่ให้เบอร์`, '🙅', false);
  }
  delete f.phoneAsk[a.login];
  const add = (x, y) => { CTC.put(x, y); markMe(x); tourHint(x, 'friend'); };
  const full = [f, a].filter(x => CTC.full(x, (x === f ? a : f).phone));
  if (full.length) { for (const x of [f, a]) toast(x, full.includes(x) ? `รายชื่อในมือถือคุณเต็มแล้ว (${CTC.MAX}) — ลบบางคนก่อนนะ` : `รายชื่อของอีกฝ่ายเต็มแล้ว แลกเบอร์ไม่สำเร็จ`, '📇', false); return; }
  add(f, a); add(a, f); nbEv(f, 'social'); nbEv(a, 'social'); lbNote(f, '📇', `แลกเบอร์กับ ${a.name} แล้ว · เป็นเพื่อนกันบน lifebook`); lbNote(a, '📇', `แลกเบอร์กับ ${f.name} แล้ว · เป็นเพื่อนกันบน lifebook`);
  toast(f, `${a.name} ให้เบอร์แล้ว 📇 ${a.phone} (บันทึกในรายชื่อให้แล้ว)`, '📱'); toast(a, `แลกเบอร์กับ ${f.name} แล้ว (บันทึกในรายชื่อให้แล้ว)`, '📱');
}

// ------------------------------------------------------------------ phone: contacts and calls
function phoneAct(a, m) {
  if (m.t === 'contact_add') {
    if (!cd(a, 'cadd', 2000, true)) return;
    { const eg = EG.checkPhone(m.phone, a.phone, hourNow()); if (eg) { if (eg.hint) return toast(a, eg.hint, '📞', false); funEgg(a, eg.id, { name: a.name, job: D.CAREERS[a.career]?.name || 'ว่างงาน', money: money(a.money) }, true); return; } }
    const num = String(m.phone || '').replace(/\D/g, '');
    const o = byPhone.get(num), r = CTC.add(a, num, o); if (r.err) return toast(a, ...r.err, false);
    markMe(a); tourHint(a, 'friend'); lbNote(o, '📇', `${a.name} บันทึกเบอร์ของคุณแล้ว`);
    return toast(a, ...r.ok);
  }
  if (m.t === 'contact_pin') return CTC.pin(a, String(m.phone)) ? markMe(a) : undefined;
  if (m.t === 'contact_del') { CTC.del(a, String(m.phone)); return markMe(a); }
  if (m.t === 'ctc') { if (cd(a, 'ctc', 1500, true)) send(a, { t: 'ctc', v: CTC.faces(a, ctcSee(a)) }); return; }
  if (m.t === 'call') {
    if (!cd(a, 'call', 10000)) return;
    if (a.down) return toast(a, 'คุณหมดสติอยู่ โทรไม่ได้', '📵', false);
    { const eg = EG.checkPhone(m.phone, a.phone, hourNow()); if (eg) { if (eg.hint) return toast(a, eg.hint, '📞', false); funEgg(a, eg.id, { name: a.name, job: D.CAREERS[a.career]?.name || 'ว่างงาน', money: money(a.money) }, true); return; } }
    const o = byPhone.get(String(m.phone));
    if (!o || !o.ws) return toast(a, 'เลขหมายที่ท่านเรียก ไม่สามารถติดต่อได้ในขณะนี้ (ออฟไลน์)', '📵', false);
    if (blocks(o, a)) return toast(a, 'เลขหมายที่ท่านเรียก ไม่สามารถติดต่อได้ในขณะนี้', '📵', false);
    if (a.call || o.call) return toast(a, 'สายไม่ว่าง', '📵', false);
    for (const r of reqs.values()) if (r.kind === 'call' && (r.from === a || r.to === o)) return toast(a, 'กำลังโทรอยู่...', '📞', false);
    const id = nextId++;
    reqs.set(id, { id, kind: 'call', from: a, to: o, exp: now() + 25000 });
    const known = (o.contacts || []).find(c => c.p === a.phone);
    send(o, { t: 'ring', id, name: a.name, phone: a.phone, known: !!known });
    return toast(a, `กำลังโทรหา ${o.name}...`, '📞');
  }
  if (m.t === 'call_msg') {
    const c = a.call; if (!c) return;
    const text = clean(m.text, 120); if (!text || !cd(a, 'chat', 600, true)) return;
    send(a, { t: 'call_msg', me: true, text }); send(c.peer, { t: 'call_msg', me: false, name: a.name, text });
    return;
  }
  if (m.t === 'call_end') return endCall(a, 'วางสายแล้ว');
}
const CALL_FEE = 5;                 // ฿ per started minute, paid by whoever dialled
function callBill(a) {
  const c = a.call; if (!c || !c.payer) return;
  if (now() - c.t < c.billed * 60000) return;
  if (a.money < CALL_FEE) return endCall(a, 'เงินไม่พอจ่ายค่าโทร');
  a.money -= CALL_FEE; c.billed++; markMe(a);
  send(a, { t: 'call_fee', mins: c.billed, paid: c.billed * CALL_FEE });
}
function answerCall(a, f, ok) {
  if (!ok) return toast(f, `${a.name} ไม่รับสาย`, '📵', false);
  if (!f.ws || f.call || a.call) return;
  f.call = { peer: a, payer: true, t: now(), billed: 0 }; a.call = { peer: f, t: now() };          // the caller pays per started minute
  send(f, { t: 'call', open: true, with: a.name, phone: a.phone, fee: CALL_FEE, payer: 1 }); send(a, { t: 'call', open: true, with: f.name, phone: f.phone, fee: CALL_FEE, payer: 0 });
  callBill(f);
  stat(f, 'calls'); joy(f, 8); joy(a, 8);
}
function endCall(a, why) {
  const c = a.call; if (!c) return;
  a.call = null; send(a, { t: 'call', open: false, why });
  if (c.peer.call?.peer === a) { c.peer.call = null; send(c.peer, { t: 'call', open: false, why: `${a.name} ${why}` }); }
}

function startTest(a, lic, s) {
  const L = D.LICENSES[lic];
  if (a.licenses.includes(lic)) return toast(a, `คุณมี${L.name}แล้ว`, 'ℹ️', false);
  if (L.need && !a.licenses.includes(L.need)) return toast(a, `ต้องจบ${D.LICENSES[L.need].name}ก่อนถึงจะสอบได้`, '🎓', false);
  if (!cd(a, 'dtest', 20000)) return;
  if (!pay(a, L.price)) { a.cd.dtest = 0; return; }
  const qs = [...(lic === 'driving' ? D.DRIVING_TEST : D.POLICE_TEST)].sort(() => Math.random() - .5).slice(0, 3);
  a.dtest = { lic, qs }; markMe(a);
  return send(a, { t: 'dtest', lic, st: s.id, title: L.name, qs: qs.map(q => ({ q: q.q, a: q.a })) });
}

// ------------------------------------------------------------------ happiness
const depressed = a => (a.happy ?? 80) < D.HAPPY.low;
function joy(a, n) {
  if (godLock(a)) { a.happy = 100; return; }
  const was = depressed(a);
  a.happy = clamp((a.happy ?? 80) + n, 0, 100); markMe(a);
  if (!was && depressed(a)) { toast(a, 'คุณรู้สึกซึมเศร้า ไม่มีจิตใจจะทำอะไร... ทำงานไม่ได้จนกว่าจะมีความสุขขึ้น', '😞', false); sendRoster(); }
  if (was && !depressed(a)) { toast(a, 'รู้สึกดีขึ้นแล้ว! กลับมามีแรงใจทำงาน', '😊'); sendRoster(); }
}
// things you can be craving: everything edible
const CRAVE = Object.keys(D.ITEMS).filter(k => D.ITEMS[k].eat && D.ITEMS[k].kind !== 'goods' || k === 'snack');
function ate(a, id) {
  joy(a, D.ITEMS[id].kind === 'meal' ? 3 : 1);
  if (a.craving && a.craving.item === id) {
    joy(a, D.HAPPY.crave); stat(a, 'cravings');
    toast(a, `ได้กิน${D.ITEMS[id].name}ที่อยากกินแล้ว! มีความสุขมาก 😋 (+${D.HAPPY.crave})`, '😋');
    a.craving = null; a.craveNext = now() + rnd(5, 10) * 60000;
  }
}
const WORK = new Set(['rbarn.use', 'icu.start', 'chair.sit', 'warehouse.buy', 'warehouse.auction', 'kitchen.cook', 'pier.cast', 'bed.treat', 'bed.revive', 'restaurant.pickup', 'sdesk.sit']);
function holdsHome(a) {
  if (a.house >= 0 && !tenants[a.house]) return a.house;
  if (a.rent && a.rent.until > now()) return a.rent.idx;
  return -1;
}
// 🔨 rival riders and the auction hall → server/town_auction.js
const WAUC = require('./wauc');
let aucHall = null;   // { id, lot, until, ppl: Set(names), bids: { name: { bid, at } } }
// ---- the cooking battle: carry each ingredient around the kitchen (pantry -> board / pan / pot / grill -> plate -> serve)
const KITCHEN = require('./kitchen');
function cookUse(a, s) {
  const c = a.cook; if (!c) return toast(a, 'ยังไม่มีออเดอร์ · รับออเดอร์ที่เคาน์เตอร์ครัว (ปรุงอาหาร)', '🍳', false);
  const r = KITCHEN.use(c, s.type.slice(1), { t: now(), item: id => D.ITEMS[id], has: id => (a.inv[id] || 0) >= 1, grillMax: D.COOK.grillMax });
  if (r.fail) a.cook = null;
  if (r.use) addItem(a, r.use, -1);
  if (r.mark) markMe(a);
  if (r.fx) send(a, { t: 'kfx', kind: r.fx });
  if (r.say) toast(a, r.say, r.icon, r.ok);
}
function cookTick(a, t, dt) {
  const c = a.cook;
  if (t > c.until) { a.cook = null; markMe(a); send(a, { t: 'kfx', kind: 'fail' }); return toast(a, `⏰ หมดเวลา! ลูกค้ารอ${D.ITEMS[c.rid].name}ไม่ไหว ออเดอร์ล้มเหลว`, '😢', false); }
  const room = D.roomAt(a.x, a.y); if (room?.rk !== 'kitchen') return;
  const near = at => { const st = ST[at === 'board' ? 'k_board' : 'k_pan']; return Math.hypot(a.x - st.x, a.y - st.y) < 1.5; };
  const { changed, live, ev } = KITCHEN.tick(c, t, dt, near, D.COOK);
  for (const e of ev) { send(a, { t: 'kfx', kind: e.fx }); if (e.fx === 'burnt') toast(a, `🔥 ${D.ITEMS[e.ing].name}${e.at === 'grill' ? 'ไหม้' : 'เละ'}แล้ว! รีบเอาไปทิ้งแล้วทำใหม่`, '💀', false); }
  if (changed) markMe(a);
  if (live && t > c.ckAt) { c.ckAt = t + 200; send(a, { t: 'ck', prog: c.comps.map(cp => +cp.prog.toFixed(2)) }); }
}
// 📋 job missions, photographer, lost dogs, the thief → server/town_missions.js
const MIS = require('./missions');
const POSNET = require('./posnet');
// 🔍 detective cases, Shadow letters, undertaker, the big co-op job → server/town_detective.js
const MONK = require('./monk');   // 🙏 monk rules
const UT = require('./undertaker');   // ⚱️ cemetery rules   // 🕵️ case rules
let fishRecs = {};   // 📜 the town's all-time records: { fishId: { n: name, l: login, kg, t } }
let fc = null, fcDay = '';
// 🎂 a townsperson's birthday: tell the town once when the (game) day starts
let bdayKey = '', seaK = '';
setInterval(() => { try {
  const g = D.dateAt(now()), k = `${g.year}-${g.month}-${g.day}`; if (k === bdayKey) return; const first = !bdayKey; bdayKey = k;
  const q = seaKey(), turn = seaK && q !== seaK; seaK = q; if (first) return;
  if (turn) { const S = RAR.SEASONS[RAR.seasonOf(g.month)]; feed(`${S[1]} เข้า${S[0]}แล้ว! ปลาประจำฤดูชุดใหม่กับปลาหิมพานต์มาถึงแล้ว อยู่ 2 วัน`); }   // 🎣 a new season's fish
  for (const def of Object.values(FOLK_DEF)) if (folkBday(def)) feed(`🎂 วันนี้วันเกิด${def.name}! ให้ของขวัญวันนี้ได้ความสนิท x2`);
} catch (e) { console.error('bday', e); } }, 5000).unref?.();
function himmaCaught(a, id, first, info, fishStat) {   // 🔱 one of the six: told to the town, on the front page, and its statue the first time
  const it = D.ITEMS[id], n = RAR.HIMMA.filter(k => a.fishdex[k]).length, r = RAR.mem(a); r.m[id] = seaKey(); RAR.found(a, id); a.sd = true; send(a, { t: 'egg', k: 'legend', him: 1 });
  fishStat('himma', n, true);
  if (first) {
    const k = RAR.STATUE(id); if (D.FURNITURE[k] && !(a.furniture || []).includes(k) && !(a.keep || []).includes(k)) { if (a.hown) a.furniture = [...(a.furniture || []), k]; else a.keep = [...(a.keep || []), k]; info.bonuses.push({ msg: `ได้${D.FURNITURE[k].name} เอาไปวางที่บ้านได้`, icon: '🏛️' }); }
  }
  const msg = fishRecs[id] ? `🔱 ${a.name} ตก${it.name}จากป่าหิมพานต์ได้!` : `🔱 ${a.name} ตก${it.name}จากป่าหิมพานต์ได้ เป็นคนแรกของเมือง!`; feed(msg); paperAdd(msg, [lk(a)]);
}
function giveCatch(a, id) {
  if (id && EER.fishVoice(hourNow(), Math.random())) { markMe(a); return toast(a, EER.TXT.fishVoice, '🎣', false); }   // 🌙
  if (id && a.nb && !a.nb.ev?.fish1) NBM.mark(a, 'fish1', now());
  if (NBM.firstFish(a) && id) { a.nb.f1 = 1; send(a, { t: 'nbfish', id }); }   // 🎉 the phone celebrates the first fish
  // Keep rewards local to this catch. Nothing is stored on the account.
  const info = { achievements: [], quests: [], bonuses: [] };
  const bonus = (msg, icon) => id ? info.bonuses.push({ msg, icon }) : toast(a, msg, icon);
  const fishStat = (key, n, absolute) => stat(a, key, n, absolute, info);
  const before = fishLv(a);
  a.xp.fisher = (a.xp.fisher || 0) + 1;
  if (fishLv(a) > before) {
    bonus(`เลเวลตกปลาเพิ่มเป็น Lv.${fishLv(a)}!${fishLv(a) >= D.FISHING.maxLv ? '' : ` (เลเวลสูงสุด ${D.FISHING.maxLv} ได้ชุดนักตกปลา)`}`, '🎣');
    if (fishLv(a) >= D.FISHING.maxLv && !(a.outfits || []).includes('fisher')) {
      a.outfits = [...(a.outfits || []), 'fisher']; joy(a, 15);
      bonus('ตกปลาถึงเลเวลสูงสุด! ได้รับรางวัล 🎽 ชุดนักตกปลา ใส่ได้ที่ ⚙️ ตั้งค่า → ชุด', '🏆');
      feed(`🎣 ${a.name} เป็นนักตกปลาระดับสูงสุด ได้รับชุดนักตกปลา!`);
    }
  }
  infect(a, 'injury', 0.02);
  if (ev('rain') && !hasUmb(a)) infect(a, 'cold', 0.03, EER.TXT.rainSym);
  if (!id) { a._fishBad = (a._fishBad || 0) + 1; if (a._fishBad >= 5) { a._fishBad = 0; funEgg(a, 'fish_unlucky'); } markMe(a); return toast(a, 'ได้ขยะ 🥫 ... ไม่มีราคา', '🥫', false); }
  addItem(a, id, 1); markMe(a);
  Q.ensure(a);
  const dailyFish = a.quests.fishing;
  const showDaily = dailyFish && !dailyFish.done;
  quest(a, 'fish', 1, info); fishStat('fish');
  { const pk = GR.fishDrop(a); if (pk) bonus(`ได้ ${D.ITEMS[pk].icon}${D.ITEMS[pk].name} จากการตกปลา`, '🔩'); }
  if (id === 'shark') fishStat('shark'); if (id === 'chest') fishStat('chest'); if (id === 'goldenfish') fishStat('goldenfish');
  const it = D.ITEMS[id], rar = it.rar || 1, rn = D.FISH_RARITY[rar] || '';
  if (rar === 1 && (it.base || 0) <= 40) { a._fishBad = (a._fishBad || 0) + 1; if (a._fishBad >= 5) { a._fishBad = 0; funEgg(a, 'fish_unlucky'); } } else a._fishBad = 0;
  { const h = hourNow(), atLake = a.cast?.pool === 'lake' || (areaId(a) === 'town' && ST.lk_float && dist(a, ST.lk_float) < 18); if (atLake && (h >= 19 || h < 4) && !EG.storeOf(a).lake_watch && Math.random() < 0.12) funEgg(a, 'lake_watch'); }
  if (rar >= 4) fishStat('epicfish');
  a.fishdex = a.fishdex || {}; const first = !a.fishdex[id]; a.fishdex[id] = (a.fishdex[id] || 0) + 1;
  fishStat('fishdex', Object.keys(a.fishdex).filter(k => D.ITEMS[k]?.rar).length, true);
  if (it.rar === 6) himmaCaught(a, id, first, info, fishStat);
  else if (it.legend) { eggOf(a).ld = dayKey(); fishStat('legendfish'); feed(`🎉 ${a.name} พบปลาในตำนาน! ${it.icon} ${it.name}`); send(a, { t: 'egg', k: 'legend' }); }
  else if (rar >= 4 || it.base >= 1000) feed(`${it.icon} ${a.name} ตกได้ ${it.name} [${rn}]!!`);
  if (rar >= 4 || it.legend) for (const o of friendsOf(a)) lbNote(o, '🎣', `${a.name} เพื่อนของคุณตกได้ ${it.icon}${it.name} [${rn}]!`);

  let kg = fishKg(id); const bait = fc && now() < fc.end && (a.inv.fcbait || 0) > 0;
  if (bait) { addItem(a, 'fcbait', -1); kg = Math.round(kg * (1.2 + Math.random() * .3) * 100) / 100; }   // 🪱 contest bait: 20–50% heavier
  const rec = (a.fishRec || {})[id] || 0, pb = kg > rec;   // ⚖️ every fish has a weight; the heaviest of each kind is your record
  if (pb) { a.fishRec = { ...(a.fishRec || {}), [id]: kg }; a.sd = true; }
  const fcNote = fcCatch(a, id, kg) + (bait ? ` · 🪱 เหลือเหยื่อ ${a.inv.fcbait || 0}` : '');
  const tr = townRec(a, id, kg);
  send(a, { t: 'catch', item: id, first, kg, clubPrice: D.ITEMS[id].nosell ? null : Math.round(npcBuyPrice(a, id, FISH_RATE)), pb: pb && rec > 0 ? 1 : 0,
    ...info, note: tr + fcNote, daily: showDaily ? a.quests.fishing : undefined });
}
function moodTick(a, t, indoors) {
  // happiness drifts down; good things push it up, hardship pushes it down
  let d = -D.HAPPY.decay;
  if (a.hunger < 20) d -= 0.02;
  d -= 0.01 * (a.dz || []).length;
  if (a.down) d -= 0.02;
  if (a.utilOff) d -= 0.01;
  if (a.pose === 'seat') d += 0.09;
  if (a.pose === 'rest') d += 0.01;
  if (a.afk) d = Math.max(d, 0);                  // away from the screen: nothing drifts down
  if (a.call) d += 0.04;
  if (holdsHome(a) >= 0 && D.roomAt(a.x, a.y)?.house === holdsHome(a)) d += 0.03 + 0.005 * comfort(a);
  else if (inMyHq(a)) { const g = gangOf(a); d += 0.03 + 0.005 * GDC.lux(g) + (partyIn(a, g) ? .05 : 0); }   // 🏴 hanging out in your gang's HQ cheers you up like home
  joy(a, d);
  // cravings: "I really want to eat X" (admins have no needs)
  if (!a.down && !godLock(a) && !VITALS.OFF.happy) {   // (cravings only feed happiness: off with it)
    if (!a.craving && t > (a.craveNext || 0)) {
      if (!a.craveNext) a.craveNext = t + rnd(1, 3) * 60000;
      else { const id = pick(CRAVE); a.craving = { item: id, until: t + 6 * 60000 }; send(a, { t: 'crave', item: id }); toast(a, `อยากกิน${D.ITEMS[id].icon}${D.ITEMS[id].name}จัง! กินภายใน 6 นาทีจะมีความสุขเพิ่มมาก`, '🤤'); markMe(a); }
    } else if (a.craving && t > a.craving.until) {
      toast(a, `ไม่ได้กิน${D.ITEMS[a.craving.item].name}ที่อยากกิน... เศร้าจัง`, '😔', false); joy(a, -5);
      a.craving = null; a.craveNext = t + rnd(5, 10) * 60000;
    }
  }
  // monthly water & electricity bills
  billUp(a);
  // begging: passers-by drop coins now and then
  const begNow = a.pose === 'beg' && a.begAt && t >= a.begAt;
  if (a.pose === 'beg' && (a.career === 'beggar' || allJobs(a)) && (begNow || Math.random() < 0.025 * (1 + boost(a, 'beggar')) * begSpot(a))) {
    if (begNow) a.begT = t; a.begAt = 0;
    const ar = areaId(a), who = npcs.filter(n => n.area === ar && !n.custOf && Math.hypot(n.x - a.x, n.y - a.y) < 9).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]; if (who) send(a, { t: 'tfx', kind: 'coin', x: who.x, y: who.y });   // 🪙 thrown by whoever is walking past
    const c = Math.round(rint(4, 14) * jobPay(a)); earn(a, c); if (Math.random() < .5) addXp(a, .5); stat(a, 'alms'); toast(a, `${String(who?.name || pick(D.NPC_NAMES)).replace(/\s*\(.*$/, '')} หยอดเงินให้ ${money(c)}`, '🪙');
  }
  if (a.alms) almsTick(a, t);
}

// how good a place is for begging: busy streets near shops > quiet corners > indoors; night is slow
function begSpot(a) {
  const area = areaId(a); if (area !== 'town' && area !== 'housing') return 0.3;
  let m = area === 'town' ? 0.7 : 0.45;
  if (D.STATIONS.some(s => s.type === 'door' && s.house === undefined && s.area === area && Math.hypot(s.x - a.x, s.y - a.y) < 6)) m = 1;
  const h = hourNow(); if (h >= 22 || h < 6) m *= 0.4;
  return m;
}

// ------------------------------------------------------------------ water & electricity (billed every in-game month)
function billUp(a) {
  if (a.bills?.length || a.utilOff) { a.bills = []; a.utilOff = false; markMe(a); }   // ค่าน้ำค่าไฟ removed: clear old bills / cut-offs
  return;
  const cur = D.monthIdx(now());
  if (a.billMonth == null) { a.billMonth = cur; return; }
  if (a.billMonth >= cur) return;
  // billMonth only moves while the player is online, so it is the last month they played: only that month is billed (and an
  // older unpaid bill turns late); the months they were away are skipped: no bill, no late fee, no cut-off
  const away = cur - a.billMonth > 1;   // back after missing a whole month: unpaid bills get this month to be paid, no cut-off on login
  let n = 0;
  while (a.billMonth < cur && n < 1) {
    a.billMonth++; n++;
    const home = holdsHome(a);
    // an unpaid bill from before last month: water and power get cut, plus a late fee
    if (!away) for (const b of a.bills || []) if (!b.late && a.billMonth > b.m + 1) {
      b.late = true; const fee = Math.round((b.water + b.elec) * D.UTIL.lateFee); b.elec += fee; a.utilOff = true;
      toast(a, `ค้างค่าน้ำค่าไฟเกินกำหนด! ถูกตัดน้ำตัดไฟ + ค่าปรับ ${money(fee)} (นอนที่บ้านไม่ได้)`, '🔌', false); joy(a, -10);
    }
    if (home < 0) continue;
    const sl = Math.min(20, a.usage?.sleep || 0), cf = houses[home] === a ? comfort(a) : 0;
    const bill = { m: a.billMonth - 1, home, water: D.UTIL.water + D.UTIL.waterPerSleep * sl, elec: D.UTIL.elec + D.UTIL.elecPerComfort * cf + D.UTIL.elecPerSleep * sl };
    a.bills = [...(a.bills || []), bill]; a.usage = { sleep: 0 };
    const dt = D.MONTHS[(bill.m) % 12];
    toast(a, `📬 บิลค่าน้ำ ${money(bill.water)} + ค่าไฟ ${money(bill.elec)} ประจำเดือน${dt} มาแล้ว จ่ายภายในสิ้นเดือนหน้า (ธนาคาร / แอพมือถือ)`, '🧾');
  }
  a.billMonth = cur; markMe(a);
}
function payBills(a) {
  const due = (a.bills || []).reduce((s, b) => s + b.water + b.elec, 0);
  if (!due) return toast(a, 'ไม่มีบิลค้างจ่าย', '🧾');
  if (!pay(a, due)) return;
  a.bills = []; const was = a.utilOff; a.utilOff = false; markMe(a);
  toast(a, `จ่ายค่าน้ำค่าไฟ ${money(due)} เรียบร้อย${was ? ' — ต่อน้ำต่อไฟให้แล้ว' : ''}`, '🧾');
}

// ------------------------------------------------------------------ beggars, thieves and police
function donate(a, m) {
  if (a.down || !cd(a, 'donate', 5000)) return;
  const bn = botById(+m.to);
  if (bn && bn.c === 'beggar' && dist(a, bn) <= 5) { const amt = clamp(Math.floor(+m.amt) || 0, 1, 100000); if (a.money < amt) return toast(a, 'เงินไม่พอ', '💸', false); a.money -= amt; if (a.money === 0) funEgg(a, 'zero_cash'); markMe(a); joy(a, 4); botSay(bn, pick(['ขอบคุณมากครับ 🙏', 'ขอให้รวยๆ นะ', 'บุญรักษานะครับ'])); return toast(a, `บริจาคให้ ${bn.name} ${money(amt)} อิ่มบุญ 😇`, '🥣'); }
  const o = nearPlayer(a, m.to, 5);
  if (!o) return toast(a, 'เดินเข้าไปใกล้ก่อน', '⚠️', false);
  if (o.career !== 'beggar') return toast(a, `${o.name} ไม่ได้เป็นขอทาน`, '⚠️', false);
  const amt = clamp(Math.floor(+m.amt) || 0, 1, 100000);
  if (!pay(a, amt)) return;
  credit(o, amt, a); stat(o, 'alms'); stat(a, 'donated'); joy(o, 4);
  const j = Math.min(D.HAPPY.donateMax, 4 + Math.floor(amt / 15)); joy(a, j);
  toast(a, `บริจาค ${money(amt)} ให้ ${o.name} อิ่มบุญ มีความสุข +${j}`, '🙏'); toast(o, `${a.name} บริจาคให้คุณ ${money(amt)}`, '🙏');
  if (amt >= 5000) feed(`🙏 ${a.name} ใจบุญ บริจาคให้ขอทาน ${money(amt)}`);
}
// ------------------------------------------------------------------ looks
function wear(a, m) {
  const cat = m.cat; if (!D.LOOKS[cat]) return;
  if (cat === 'skin') { if (!D.LOOKS.skin[m.id]) return; a.look = { ...a.look, skin: m.id }; markMe(a); sendRoster(); return toast(a, `เปลี่ยนเป็น${D.LOOKS.skin[m.id].name}แล้ว`, '🎨'); }   // skin tones are free
  if (m.id && !(a.wardrobe[cat] || []).includes(m.id) && !LOOKS.freeLook(cat, m.id)) return toast(a, 'ยังไม่มีชิ้นนี้ ซื้อที่ร้านแฟชั่น (ผมที่ร้านทำผม) ก่อน', '💇', false);
  if (!m.id) return;
  a.look = { ...a.look, [cat]: m.id || '' }; markMe(a); sendRoster();
}

// 🚶 the townsfolk's day and walks, job workers, AI players, พี่คลื่น → server/town_npcs.js
let npcRosterDirty = false;
// ☂️ the umbrella man: when it starts raining he strolls in from the north road to the fountain and sells umbrellas;
// when the rain stops he walks back out and leaves
const UMB = { price: 250, from: [50, 21.5], at: [47.7, 37.3] };   // stands by the south-west lamp of the square, on the way to the 24h store
function umbNpc() { return npcs.find(n => n.umb); }
function umbTick() {
  let n = umbNpc();
  if (ev('rain') && !n) {
    n = { id: -950, umb: 1, name: 'ลุงชัย (ขายร่ม)', area: 'town', x: UMB.from[0], y: UMB.from[1], f: 6, path: [], wait: 0, g: 'm', speed: .75,
      look: { hair: 'silver', shirt: 'blue', pants: 'brown' } };
    n.next = () => ev('rain') ? (Math.hypot(n.x - UMB.at[0], n.y - UMB.at[1]) < .3 ? null : UMB.at) : (Math.hypot(n.x - UMB.from[0], n.y - UMB.from[1]) < .3 ? null : UMB.from);
    n.stay = () => 3;
    npcs.push(n); npcRosterDirty = true;
    feed('☂️ ลุงชัยถือร่มเดินมาขายที่จัตุรัสแล้ว! ฝนตกแบบนี้ซื้อร่มไว้สักคันไหม');
  } else if (n && !ev('rain') && !n.path.length && Math.hypot(n.x - UMB.from[0], n.y - UMB.from[1]) < .4) { npcs.splice(npcs.indexOf(n), 1); npcRosterDirty = true; }
}
function npcTick(dt, ps) {
  umbTick();
  for (const n of npcs) {
    if (n.worker) {
      const on = workerOn(n);
      if (on !== n.on) { n.on = on; npcRosterDirty = true; if (!on) { n.chase = null; n.pose = null; } }
      if (!on) continue;
      if (n.worker.job && !n.path.length) n.worker.job(n);
    }
    if (n.hold > now()) { if (n.hf) { n.hf = 0; ps.push([n.id, +n.x.toFixed(2), +n.y.toFixed(2), n.f]); } continue; }   // 💬 stands still (facing you) while someone talks to them
    if (n.wait > 0) { n.wait -= dt; if (n.say && Math.random() < dt / 20) n.say = null; continue; }
    if (!n.path.length) {
      if (n.pose) { n.pose = null; npcRosterDirty = true; }
      const goal = n.next(); n.path = goal ? routeTo(n, goal, n.area) || [] : [];
      if (!n.path.length && (n.folk || n.bot || n.kl)) { n.goingIn = null; n.gateTo = null; if (n.leaving) folkArrive(n); else if (n.bot && goal) n.bot.plan.shift(); }   // could not reach the door: give up (or just step outside)
      n.wait = n.path.length ? 0 : 2; if (!n.path.length) continue;
    }
    if (n.zb && n.path.length > 1 && n.smooth !== n.path.length) {   // 🧟 cut the tile-by-tile zigzag into straight runs: a fast runner kept flipping left/right (looked like spinning)
      n.smooth = n.path.length; let k = 0;
      for (let j = Math.min(n.path.length - 1, 6); j > 0; j--) if (STEPS.pathClear(D, n.x, n.y, n.path[j][0], n.path[j][1])) { k = j; break; }
      if (k) { n.path.splice(0, k); n.smooth = n.path.length; }
    }
    const [tx, ty] = n.path[0], dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy), st = n.speed * dt;
    if (d <= st) {
      n.x = tx; n.y = ty; n.path.shift();
      if (!n.path.length && (n.folk || n.bot || n.kl) && folkArrive(n)) { if (n.kl) { if (n.inside) n.inside.left = Math.floor(rnd(5, 11)); else if (n.speed === KLUN.RUN) { n.runOut = [n.x, n.y - 1]; n.wait = 0; } } ps.push([n.id, +n.x.toFixed(2), +n.y.toFixed(2), n.f]); continue; }
      if (!n.path.length && !n.chase) { n.wait = n.stay(); const pose = n.worker?.pose?.(); if (pose) { n.pose = pose; n.f = 6; npcRosterDirty = true; } }
    } else { n.x += dx / d * st; n.y += dy / d * st; }
    if (d > 0.01) n.f = Math.round(((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4))) % 8;
    ps.push([n.id, +n.x.toFixed(2), +n.y.toFixed(2), n.f]);
  }
  if (npcRosterDirty) { npcRosterDirty = false; sendRoster(); }
  // now and then a villager near someone says something (bubble over their head)
  if (Math.random() < dt / 40) {
    const n = pick(npcs.filter(x => x.folk && !x.away)), near = n ? [...online.values()].filter(o => areaId(o) === n.area && dist(o, n) <= 14 && sees(o, n.fid)) : [];
    if (near.length) { const msg = { t: 'chat', id: n.id, name: n.name, text: pick(D.NPC_LINES), ts: now(), npc: 1 }, q = n.fid === 'choei'; near.forEach(o => send(o, q ? { ...msg, text: pick(choeiMute(o) ? QUIET.GEST : QUIET.SAY) } : msg)); }   // 🤐 ตาเฉย: gestures until you heard his first words
  }
}
const npcVisible = n => (!n.worker || n.on) && !n.away;
const npcInfo = n => (n.look && !n.zb && !n.hg && !n.wwm && NLOOK.vary(n.look, n.id + (n.name || ''), n.g, n.name), npcInfo0(n));   // 🧑 every NPC its own hair / face / skin (server/npclook.js)
const npcInfo0 = n => n.bot ? botPub(n) : n.wwm ? ({ id: n.id, npc: 1, wwm: 1, name: n.name, c: 'none', lv: 1, dz: [], pose: null, x: n.x, y: n.y, f: n.f, title: '' }) : n.hg ? ({ id: n.id, npc: 1, hg: n.hg, name: n.name, c: 'none', lv: 1, dz: [], pose: null, x: n.x, y: n.y, f: n.f, title: '' }) : n.zb ? ({ id: n.id, npc: 1, zb: n.zb, name: n.name, c: 'none', lv: 1, dz: [], pose: null, x: n.x, y: n.y, f: n.f, title: '' }) : ({ id: n.id, npc: 1, ...(n.umb ? { um: 1, umb: UMB.price } : {}), ...(n.kl ? { kl: 1 } : {}), name: n.name, c: n.c || 'none', lv: 1, dz: [], pose: n.pose || null, g: n.g, lk: n.look, face: n.face, x: n.x, y: n.y, f: n.f, title: '',
  of: n.of || (n.c && D.CAREERS[n.c] ? n.c : ''), wk: n.worker ? 1 : 0, desc: n.worker?.desc || '', ...(n.fid ? { fid: n.fid } : {}) });
// what you are wearing: a reward outfit you picked, else your job's clothes (unless hidden)
function showOf(a) { return SHOW.view(a, outfitOf(a)); }   // what the profile shows off (nothing picked: what is in use now)
function outfitOf(a) {
  if (a.god?.cloak && isAdmin(a)) return 'admin';           // admin-only cloak + aura (god mode)
  if (CRIME.crookOf(a) && a.crook !== 2) return 'thief';   // 🦹 a crook wears the thief outfit until virtue is back to 0 (off once jail is served: crook = 2)
  if (a.outfit && (a.outfits || []).includes(a.outfit)) return a.outfit;
  if (!a.hideJob && (D.CAREERS[a.career]?.where || D.CAREERS[a.career]?.uniform)) return a.career;   // (uniform: a job with no workplace that still has its own clothes, e.g. 🔱 brahmin)
  return '';
}
function frameOf(a) { const f = D.FRAMES[a.frame]; return f && ((a.frames || []).includes(f.id) || f.locked && isAdmin(a)) ? f.id : -1; }
function pubInfo(a) {
  return { id: a.id, name: a.name, av: a.avatar, c: a.career, lv: lvl(a), dz: (a.dz || []).map(() => '🤒'),   // which disease it is: only the patient knows (a doctor reads the symptoms)
    pose: a.down ? a.down.kind : a.pose, red: CRIME.crookOf(a) ? 1 : 0, title: titleOf(a), tr: titleRar(a), mayo: mayorPerk(a) ? 1 : 0, fx: FXP.pub(a), pic: a.pic ? 1 : 0, sad: depressed(a) ? 1 : 0, g: a.gender, lk: a.look, adm: isAdmin(a) ? 1 : 0, ap: isAdmin(a) && a.god?.plain ? 1 : 0, nn: isAdmin(a) && a.god?.noname ? 1 : 0, np: isShut(a) ? 1 : 0,
    of: outfitOf(a), og: a.outfit && outfitOf(a) === a.outfit && a.ofg && a.ofg !== a.gender ? a.ofg : '', utR: (q => q && q.stage === 'ready' && a.ut.night?.s[q.si] ? [utC().x + a.ut.night.s[q.si].x, utC().y + a.ut.night.s[q.si].y] : 0)(a.ut?.q), pp: Math.min(3, GR.level(a, 'ppe')), afk: a.afk ? 1 : 0, wd: wantedOf(a), bad: (a.virtue || 0) <= -500 ? 1 : 0, jl: inJail(a) ? 1 : 0, fn: a.fun ? `${a.fun.k}:${a.fun.slot}` : '', gk: a.pose === 'gym' && a.gym ? a.gym.k : '', fl: FLY.flying(a, isAdmin) ? 1 : 0, wg: FLY.winged(a, isAdmin) ? 1 : 0, veh: a.ride || '', vc: VP.hueOf(a), ps: a.pass || 0, pt: a.pet && (a.pets || []).includes(a.pet) ? a.pet : '', pn: a.pet ? a.pnames?.[a.pet] || '' : '', plv: a.pet && (a.pets || []).includes(a.pet) ? petBondLv(a, a.pet) : 0, pl: a.leash && a.leashOn ? 1 : 0, mc: cardOn(a) ? 1 : 0, vl: VIP.lvOf(a.paidThb), vg: VIP.glowOn(a, now()) ? 1 : 0, fc: castPub(a), ...HOLD.rosterHold(a), um: hasUmb(a) ? (a.umbc >= 0 && a.umbc < 6 ? 2 + a.umbc : 1) : 0, bl: a.balloon && (a.balloons || []).includes(a.balloon) ? a.balloon : '', au: a.aura && (a.auras || []).includes(a.aura) ? a.aura : '', dk: drunkPub(a), sg: barStage && barStage.id === a.id && barStage.until > now() ? barStage.until : 0, gg: (() => { const g = gangOf(a); return g ? [g.icon, g.name, g.color] : 0; })() };
}
// others see you fishing: 1 waiting, 2 a bite, 3 fighting a fish
const castPub = a => a.cast ? ({ wait: 1, bite: 2, fight: 3 })[a.cast.state] || 1 : 0;
// many things change the roster in one moment (a whole tick can call this dozens of times): send it at most ~4 times a second.
// (every fishing bite and title change resends the whole town to every phone: at 60 ms a busy evening was megabytes a second)
// Coalesce presence changes with the roster. Refresh only players who saved a changed number.
const changedPhones = new Set();
function presenceChanged(a) {
  if (a.phone) changedPhones.add(a.phone);
  sendRoster();
}
let rosterQ = null;
function sendRoster() { if (!rosterQ) rosterQ = setTimeout(sendRosterNow, 1000); }   // the whole online list to everyone: at most once a second (it was 4×/s in a busy town: big data + a hitch on phones)
function sendRosterNow() {
  rosterQ = null;
  const all = [...online.values()].map(a => ({ ...pubInfo(a), x: a.x, y: a.y, f: a.f, _h: hidden(a) })), npc = npcs.filter(npcVisible).map(npcInfo);
  const pub = JSON.stringify({ t: 'roster', players: all.filter(p => !p._h).concat(npc) });
  for (const o of online.values()) {
    if (o.ws?.readyState !== 1) continue;
    if (changedPhones.size && o.contacts?.some(c => changedPhones.has(c.p))) o.meDirty = true;
    if (hidden(o)) o.ws.send(JSON.stringify({ t: 'roster', players: all.filter(p => !p._h || p.id === o.id).concat(npc) }));   // you still see yourself
    else o.ws.send(pub);
  }
  changedPhones.clear();
}
// 💼 every job you have ever worked (XP > 0): level + rank title, best first (shown in the phone's job app)
const jobHist = a => Object.entries(a.xp || {}).filter(([c, x]) => D.CAREERS[c] && c !== 'none' && +x > 0).map(([c, x]) => { const L = lvXp(c, x); return { c, L, t: RANK.titleOf(c, RANK.held(L, a.rkOk?.[c] ?? RANK.rankOf(L))) }; }).sort((x, y) => y.L - x.L);
function jobView(a) {
  const c = a.career; if (!c || c === 'none') return null;
  if (c === 'office') { const x = a.xp.office || 0; return { L: lvl(a), cur: lvl(a) >= JOB_MAX ? 3 : +(x % 3).toFixed(4), need: 3, gain: Math.round(xpGain(lvl(a)) * 100), pay: 0 }; }
  const j = jobXp(a.xp[c] || 0); return { L: j.L, cur: +j.cur.toFixed(2), need: j.need, gain: Math.round(xpGain(j.L) * 100), pay: Math.round((jobPay(a) - 1) * 100), tool: Math.round(boost(a, c) * 100), pet: Math.round((petBuff(a).pay || 0) * 100), max: j.L >= JOB_MAX ? 1 : 0 };   // tool / pet: shown next to the level bonus (players thought upgrades did nothing)
}
// your own state: whole on login, then only the fields that changed (it was the whole thing every 2 s and on every action)
// the quiet 2 s refresh only compares the bars that drift by themselves (ME_DRIFT); every 5th one (and any markMe) compares
// everything (stringifying all ~150 fields of every player every 2 s was the biggest cost in the server loop)
const ME_DRIFT = ['spouseNear', 'energy', 'eCap', 'hunger', 'health', 'happy', 'awake', 'money', 'bank', 'loan', 'x', 'y', 'dk', 'wanted', 'wantedAt', 'jail', 'down', 'pose', 'date', 'month', 'gymT', 'bf', 'speed', 'speedBase', 'comfort', 'dz', 'craving', 'bills', 'utilOff', 'econ', 'worth', 'jobWait', 'cast'];
function meSend(a, full, drift) {
  const v = meView(a);
  if (full || !a.meSent) { a.meSent = {}; for (const k in v) a.meSent[k] = JSON.stringify(v[k]); return send(a, v); }
  const out = { t: 'me', d: 1 }; let n = 0;
  if (drift) { for (const k of ME_DRIFT) { const s = JSON.stringify(v[k]); if (s !== a.meSent[k]) { a.meSent[k] = s; out[k] = v[k] === undefined ? null : v[k]; n++; } } if (n) send(a, out); return; }
  for (const k in v) { if (k === 't') continue; const s = JSON.stringify(v[k]); if (s !== a.meSent[k]) { a.meSent[k] = s; out[k] = v[k] === undefined ? null : v[k]; n++; } }
  for (const k in a.meSent) if (!(k in v)) { delete a.meSent[k]; out[k] = null; n++; }
  if (n) send(a, out);
}
function meView(a) {
  const host = houses[plotByArea.get(areaId(a))];
  const dinedAt = host && a.hdL?.length && a.hdD === dayKey() && a.hdL.includes(lk(host)) ? host.house : -1;
  const isRider = a.career === 'rider' || allJobs(a);
  const myOrders = [...orders.values()].filter(o => o.cust === a).map(orderView);
  const jobs = isRider ? [...orders.values()].filter(o => o.state === 'open' || o.rider === a).map(o => ({ ...orderView(o), mine: o.rider === a, custId: o.cust?.id || 0, pay: Math.round(o.fee * D.RIDER.mul * (1 + [0, .1, .2, .35][tier(a, 'rider')]) * jobPay(a) + o.tip) })) : [];   // pay = what this rider really gets (the app used to show the customer's small fee)
  return {
    t: 'me', blk: (a.blk || []).map(x => accounts.get(x.l)?.name || x.n), condo: a.condo || null, gang: gangView(a), id: a.id, name: a.name, avatar: a.avatar, guest: a.guest ? 1 : 0, x: +a.x.toFixed(2), y: +a.y.toFixed(2), money: (a.money = Math.round(a.money)),   // keep money whole: a hidden .6 made "100 LC" unable to pay 100
    energy: a.energy, eCap: eCap(a), hCap: hCap(a), gymK: a.gym?.k || '', gymB: a.gymB, ranch: a.ranch || null, gymPass: a.gymPass > now() ? a.gymPass : 0, gymT: a.eB ? a.gymT || 0 : 0, hunger: a.hunger, health: a.health,
    career: a.career, licenses: a.licenses, lv: lvl(a), xp: a.xp, jx: jobView(a), jh: jobHist(a), inv: a.inv, phone: a.phone, contacts: (a.contacts || []).map(c => { const o = byPhone.get(c.p); return o && o.name !== c.n ? { ...c, n: o.name } : c; }),
    gup: a.gup || [], tools: a.tools, vipT: a.vipT || 0, gsw: a.gsw?.d === dayKey() ? a.gsw.n : 0, rnCard: a.rnCard || 0, fb: payOn() && !a.paidG && !a.guest ? PAY.FIRST_BONUS * 100 : 0, gems: a.gems || 0, s2: a.s2 || null, s3: a.s3 || null, gone: S3.goneList(a), petBond: a.petBond || {}, gemInf: godInf(a) ? 1 : 0, tid: a.tid || 0, ut: utView(a), monkD: a.career === 'monk' ? Math.floor(MONK.days(a, now(), D.DAY_MS) * 10) / 10 : 0, monkFull: a.monkFull === dayKey() ? 1 : 0, monInf: godInf(a) ? 1 : 0, vpaint: a.vpaint || {}, vehicles: a.vehicles || [], ride: a.ride || '', pass: a.pass || 0, gmail: a.gsub ? a.gmail || 'linked' : '', quick: a.quick ? 1 : 0, qid: a.quick ? a.login : undefined, hown: a.hown || null, bless: a.bless || 0, alms: a.alms ? { pts: a.alms.pts, got: a.alms.got } : null, almsDay: a.almsDay ?? -1, adLeft: ADS_GAME ? Math.max(0, ADS.daily - (a.adDay === new Date(now() + 7 * 3600e3).toISOString().slice(0, 10) ? a.adN || 0 : 0)) : 0, house: a.house, dinedAt, waterLeft: a.hwD ? waterLeft(a, dayKey()) : WATER_VISITS, furniture: a.furniture, hlv: a.hlv || 0, fpos: a.fpos || {}, yz: a.yz || [], wstock: a.career === 'merchant' ? wstockView(a) : null, stocks: a.stocks || {}, misO: misDesk(a) ? MISOFF.view(MIS.M[a.career], misDesk(a)) : null, docjob: a.docjob ? { dest: a.docjob.dest, pay: a.docjob.pay, lim: a.docjob.lim ? a.docjob.t + a.docjob.lim * 1000 : 0, co: a.docjob.co } : null, docO: a.career === 'office' && !a.docjob ? docView(a) : null, npcp: tradePrices(a), comfort: comfort(a), speed: speedOf(a), speedBase: BF.speed(a, now()) * dzProd(a, 'speed') * godSpeed(a) * coachSpd(a) * wwSpeed(a), bf: BF.view(a, now()), gpty: (g => { const v = GDC.partyPay(g, lk(a), now()); return v ? [v, g.party.until + GDC.PARTY.after] : 0; })(a.gang && gangOf(a)), rent: a.rent, houseSale: a.houseSale, houseRent: a.houseRent,
    bank: Math.floor(a.bank), loan: Math.ceil(a.loan), listings: a.listings || [], bids: a.bids || [], dz: a.dz || [], awake: Math.floor(a.awake || 0), bed: a.bed ?? -1, chair: a.chair, balloons: a.balloons || [], fortune: a.fortune?.d === dayKey() ? a.fortune : null, balloon: a.balloon || '',
    pose: a.pose, down: a.down, cast: a.cast ? { state: a.cast.state, x: a.cast.x, y: a.cast.y, fight: a.cast.state === 'fight' ? a.cast.fight : null } : null, enrolled: a.enrolled, classes: a.classes || 0,
    office: a.office ? { n: a.office.n || 0, strikes: a.office.strikes, day: a.office.day, late: a.office.late, hours: +(a.office.hours || 0).toFixed(2), closed: a.office.closed } : null,
    gender: a.gender, look: a.look, wardrobe: a.wardrobe, admin: isAdmin(a), mod: isMod(a) ? 1 : 0, god: isAdmin(a) ? (a.god || {}) : null,
    fam: famMe(a), brd: BR.view(a), seal: SEAL.mine(a, now(), isAdmin(a)), tour: tourSee(a), plk: a.plk || 0, ofg: a.ofg || '', bb: BB.view(a, dayKey()), bbLeft: 864e5 - (now() + 7 * 3600e3) % 864e5, fseed: FARM.freeLeft(a), alb: a.alb || {}, pph: a.pph || [], phKing: phKing(a) ? 1 : 0, run: !!a.run, hideSp: !!a.hideSp, married: !!a.spouse, spouseNear: spouseNear(a), rod: a.rod || 0, fishLv: fishLv(a), frec: a.fishRec || {}, fcol: a.fcol || [], rf: a.rf || null, lbc: a.lbc || {}, merit: a.merit || 0, aq: a.aq || [], aqSlots: aqSlots(a), pushN: (a.push || []).length, card: cardOn(a) ? { until: a.card.until, got: a.card.last === dayKey() ? 1 : 0 } : null, tp: !passOn() ? 0 : passTier(a) * (passPrem(a) ? 2 : 1) - passOf(a).f.length - (passPrem(a) ? passOf(a).g.length : 0), czNet: a.cz?.d === dayKey() ? a.cz.net : 0, dk: Math.round(drunkLv(a)), bar: inBar(a) ? barView() : null, tix: a.tix || 0, pyd: a.pyd || [], tg: TGD.view(a), ob: OB.view(a), nx: NX.view(a, dayKey(), nxAt), nb: a.nb ? NBM.view(a, dayKey(), dayKeyAt(a.nb.t0)) : null, lbn: a.lbn || [], lbnSeen: a.lbnSeen || 0, fishXp: a.xp?.fisher || 0, hideJob: !!a.hideJob, outfit: a.outfit || '', pets: a.pets || [], pet: a.pet || '', show: showOf(a), pnames: a.pnames || {}, leash: a.leash ? 1 : 0, leashOn: a.leashOn ? 1 : 0, leashPrice: PET_LEASH, frames: a.frames || [], frame: frameOf(a), rods: a.rods || [], rodEq: rodOf(a) ? (a.rods.includes(a.rodEq) ? a.rodEq : a.rods[0]) : '', outfits: a.outfits || [], fishdex: a.fishdex || {}, wearing: outfitOf(a),
    created: a.created || 0, licExp: a.licExp || {}, desk: a.desk ?? -1, tut: (a.tut || 0) > now() ? 1 : 0,
    mis: misView(a), misNext: a.misNext || 0, rival: a.rival ? { x: a.rival.x, y: a.rival.y, name: a.rival.name, until: a.rival.until, lv: a.rival.lv } : null, rb: a.rb ? 1 : 0,
    np: nightPass(a) ? 1 : 0, cop: [a.stats?.thieves || 0, a.stats?.dogs || 0], doc: a.stats?.treated || 0, aucS: a.aucS === dayKey() ? 1 : 0, stkP: SK.today(a, dayKey()), aucP: WAUC.todayProfit(a, dayKey()), aucCap: WAUC.DAY_CAP, auc: a.auc ? { stage: a.auc.stage, name: a.auc.name, icon: a.auc.icon, items: a.auc.items, cond: a.auc.cond, lo: a.auc.lo, hi: a.auc.hi, safe: WAUC.safe(a.auc.lo, a.auc.hi), until: a.auc.until, my: a.auc.my, bots: [...a.auc.bots.map(b => ({ name: b.name, style: b.style, sent: !!b.sent })), ...(hallOf(a.auc) ? [...aucHall.ppl].filter(n => n !== a.name).map(n => ({ name: n, style: '👤 ผู้เล่นจริง', sent: !!aucHall.bids[n], pl: 1 })) : [])], secret: a.auc.secret || 0, pend: a.auc.pend || 0, paid: a.auc.paid || 0, took: a.auc.took || 0, real: a.auc.stage === 'done' ? a.auc.real : null, result: a.auc.result || null, win: a.auc.win || null, net: a.auc.net ?? null } : null, aucNext: a.aucNext || 0,
    cook: a.cook ? { rid: a.cook.rid, hand: a.cook.hand, plated: a.cook.plated, until: a.cook.until, limit: a.cook.limit, comps: a.cook.comps.map(c => ({ ing: c.ing, ops: c.ops, k: c.k, at: c.at, t: c.t, prog: c.prog, ready: c.ready, burnt: c.burnt })) } : null,
    dogq: a.dogq ? { kind: a.dogq.kind || 'dog', stole: a.dogq.stole, dog: a.dogq.dog, name: a.dogq.name, owner: a.dogq.owner, x: a.dogq.x, y: a.dogq.y, t0: a.dogq.t0, until: a.dogq.until, hint: a.dogq.hint, hc: a.dogq.hc } : null, dogNext: a.dogNext || 0, thiefNext: a.thiefNext || 0, jgNext: a.jgNext || {}, shift: a.shift || null,
    icu: a.mis?.kind === 'icu' && a.mis.game || null, icuNext: a.icuNext || 0,
    friends: CTC.view(a, ctcSee(a)),
    happy: a.happy, umbc: a.umbc ?? -1, crook: CRIME.crookOf(a) ? 1 : 0, redeem: a.redeem ? 1 : 0, virtue: Math.max(-1000, Math.min(1000, Math.round(a.virtue || 0))), wanted: wantedOf(a), wantedAt: wantedOf(a) ? a.wantedT + ([...online.values()].some(o => o.career === 'police' && !inJail(o)) ? D.JAIL.npcMax : D.JAIL.npcAfter) : 0, wLock: godLock(a) ? 1 : 0, jail: inJail(a) ? { until: a.jail.until, s: a.jail.s, bail: bailCost(a) } : null, craving: a.craving, prayed: a.prayDay === dayKey() ? 1 : 0, bills: a.bills || [], utilOff: !!a.utilOff, home: holdsHome(a), date: D.dateAt(now()), month: D.monthIdx(now()),
    mailN: (a.mail || []).filter(x => !x.read).length, hasPic: a.pic ? 1 : 0, taxT: a.tax?.d === dayKey() ? { e: a.tax.e, paid: a.tax.paid } : null, fuelT: a.fuelDay?.d === dayKey() ? a.fuelDay.c : 0, econ: econView(),
    rank: a.career === 'none' ? null : (L => RANK.view(a.career, L, a.salD, dayKey(), rkOk(a, a.career, L)))(lvXp(a.career, a.xp[a.career] || 0)), arcEp: a.arcEp?.[a.career] || 0, fans: a.misFan?.[a.career] || 0, jobWait: jobCooldown(a), uniX: a.uniX || 0, uniOwed: UNI.owed(a, D.LICENSES), jobTip: a.career !== 'none' && !(a.stats?.jobDone) ? jobTip(a) : '', misAt: a.misNext || 0, cases: a.cases || [], tome: (a.tome || []).map(n => { const T = TM.TOMES[n]; return { n, name: T.name, clue: T.clue, code: T.code }; }), tomeF: tomeFirst, tomeOpen: TM.open(now()), tomeAt: tomeAt(a), case: detView(a), sh: a.sh?.cur ? { ...SHD.view(a.sh.cur, a.sh.until), letter: SHD.letter(a.sh.cur) } : null, shNext: a.sh?.next || 0, shN: a.sh?.n || 0, detAt: a.detNext || 0, stats: a.stats || {}, ach: a.ach || [], luxT: a.luxT || [], title: a.title || '', kings: kingsOf(a), kpick: a.kpick || '', myOrders, jobs,
    earned: a.earned, worth: Math.round(worth(a)), eggsFound: [...new Set([...Object.keys(a.egg?.x || {}), ...Object.keys(a.eggs || {})])], ep: a.ep || { st: 0 }, quests: Q.view(a), wquests: Q.wview(a), login: loginView(a), passport: Passport.view(a, now()), keep: a.keep || [], box: a.box || {}, hfl: a.hfl || [], hwl: a.hwl || [], lifeGoal: a.lifeGoal || '', achGot: a.achGot || [], achReward: ACH_GEMS, auras: a.auras || [], aura: a.aura || '', auraDefs: AURAS, wgs: a.wgs || [], wgo: a.wgo || '', fxp: FXP.pub(a), ofx: outfitOf(a), gcn: (gachaOn || isAdmin(a)) && !a.guest && !a.gc?.o ? 1 : 0, stallTheme: a.stallTheme || 'classic', stallThemes: a.stallThemes || ['classic'], stallThemeDefs: STL.THEMES,
  };
}
// the world snapshot goes out whole only on login; after that everyone gets just the parts that changed
// (it used to be the whole thing, houses and furniture included, every second: lots of data and a hitch on phones)
// market prices drift a baht at a time every second: those go out every 15 s; new or sold listings (best price / count) at once
const wdSent = {}; let wdBeat = 0, lbCache = null, lbAt = 0, lbcCache = {}, lbfCache = [], mkAt = 0;
function wdDelta(t) {
  const v = worldView(), out = { t: 'wd', d: 1, now: v.now }; let n = 0;
  for (const k in v) {
    if (k === 't' || k === 'now') continue;
    if (k === 'mk') { const L = JSON.stringify(Object.entries(v.mk).map(([i, x]) => x.n ? [i, x.best, x.n] : 0).filter(Boolean)); if (t > mkAt || L !== wdSent.mkL) { mkAt = t + 15000; wdSent.mkL = L; const I = wdSent.mkI || (wdSent.mkI = {}), ch = {}; let c = 0; for (const i in v.mk) { const j = JSON.stringify(v.mk[i]); if (I[i] !== j) { I[i] = j; ch[i] = v.mk[i]; c++; } } if (c) { out.mkd = ch; n++; } } continue; }   // only the items whose prices changed (the whole table was ~55 KB to every player)
    const s = JSON.stringify(v[k]);
    if (s !== wdSent[k]) { wdSent[k] = s; out[k] = v[k]; if (k !== 'on') n++; }
  }
  if (n || t > wdBeat) { wdBeat = t + 5000; broadcast(out); }
}
function worldView() {
  const t = now();
  const today = dayKey();
  if (plazaStatues?.day !== today || !(lbAt > t && lbCache)) {   // 🏆 ranks every 15 s (rules in server/ranks.js)
    lbAt = t + 15000;
    const held = {}; for (const r of Object.values(fishRecs)) if (r?.l) held[r.l] = (held[r.l] || 0) + 1;   // 🎣 town fish records each player holds
    const rows = [...accounts.values()].filter(a => !isAdmin(a)).map(a => { const g = gangOf(a);
      return { name: a.name, av: a.avatar, c: a.career, w: Math.round(worth(a)), lv: a.career && D.CAREERS[a.career] ? lvl(a) : 0, x: a.xp?.[a.career] || 0, on: !!a.ws && !hidden(a), ti: titleOf(a), g: g ? { n: g.name, i: g.icon, col: g.color } : null, fr: held[lk(a)] || 0, fk: Math.max(0, ...Object.values(a.fishRec || {}).filter(v => v > 0)), a }; });
    const pick = r => rows.find(x => x.name === r.name)?.a, look = L => L.forEach((r, i) => { const a = i < 3 && pick(r); if (a) r.ch = { g: a.gender, lk: a.look, of: outfitOf(a) }; });   // 🧍 top 3 get their look for the podium
    lbCache = RANKS.rich(rows); lbfCache = RANKS.fish(rows); lbcCache = RANKS.careers(rows, c => !!D.CAREERS[c]); look(lbCache); look(lbfCache);
    const daily = RANKS.statues(plazaStatues, today, lbCache);
    if (daily !== plazaStatues) { plazaStatues = daily; gdirty(); }
  }
  const lb = lbCache;
  return {
    t: 'wd', statues: plazaStatues, now: t, toff: D.TIME_OFF, dayMs: D.DAY_MS, ann: announceText, fest: festView(), on: [...online.values()].filter(o => !hidden(o) && !isAdmin(o)).length, mk: marketView(),   // on: real people only (AI players and admins never count · user-set 12 Dec)
    stock: Object.fromEntries(Object.entries(stock).map(([k, v]) => [k, Math.floor(v)])),
    beds: beds.map(p => p ? [p.name, p.id, p.dz.length ? bedSym(p) : [], Math.floor(p.health), p.dz.length, p.npc ? 1 : 0, p.down ? 1 : 0, p.docFee ? [p.docFee.by, p.docFee.fee] : 0] : 0),
    houses: houses.map((h, i) => [h ? h.name : '', h ? comfort(h) : 0, h ? furnOf(h).filter(k => !h.fpos?.[k] || h.fpos[k][0]).slice(0, 600) : [], h ? h.houseSale || 0 : 0, h ? h.houseRent || 0 : 0, tenants[i] ? tenants[i].name : '', tenants[i] ? tenants[i].rent.until : 0, h ? h.fpos || {} : {}, h ? h.hlv || 0 : 0, h ? h.yz || [] : [], h ? h.ycrops || {} : {}, h?.hown ? HU.lvOf(h, D.HOME_LV) : -1, h?.hown ? h.hown.tier : 0, h ? h.id : 0, h ? h.hdeco || {} : {}, h ? aqShown(h) : [], h ? famShown(h) : 0]),
    chairs: chairs.map(c => c ? c.name : ''),
    condo: condoUnits.map(o => o ? [o.name, o.condo?.style || 'min', o.condo?.no || ''] : 0),
    ev: event ? { id: event.id, text: event.text, until: event.until } : null, lb, lbf: lbfCache, lbc: lbcCache, sk: stockView(), fo: fishOrders, hot: hotItems(), stalls: [...stalls.values()].filter(s => s.items.length > 0).map(s => ({ l: String(s.id), n: s.name, sign: s.sign, th: s.theme || 'classic', x: +s.x.toFixed(1), y: +s.y.toFixed(1), c: s.items.length })),
  };
}
function marketView() {
  const best = {};
  for (const o of accounts.values()) for (const L of o.listings || []) {
    const b = best[L.item] || (best[L.item] = { p: Infinity, n: 0 });
    b.p = Math.min(b.p, L.price); b.n += L.qty;
  }
  const bid = {}; for (const o of accounts.values()) for (const b of o.bids || []) { const x = bid[b.item] || (bid[b.item] = { p: 0, n: 0 }); x.p = Math.max(x.p, b.price); x.n += b.qty; }   // 📢 open buy orders
  const out = {};
  for (const k in D.ITEMS) out[k] = { npc: Math.round(npcBuyPrice({ career: '' }, k)), farm: Math.round(npcBuyPrice({ career: '' }, k, D.ITEMS[k].kind === 'fish' ? FISH_RATE : 0.5)), sell: npcSellPrice(k), ref: Math.round(marketPrice(k)), best: best[k] ? best[k].p : 0, n: best[k] ? best[k].n : 0, ...(bid[k] ? { bp: bid[k].p, bn: bid[k].n } : {}) };
  return out;
}

// ------------------------------------------------------------------ connection
const byName = n => { n = String(n || '').toLowerCase(); for (const a of accounts.values()) if (a.name.toLowerCase() === n) return a; return null; };
// 🔑 Google sign-in: the browser gets an ID token from Google; we ask Google whether it is genuine and meant for us
const GOOGLE_ID = process.env.GOOGLE_CLIENT_ID || '';
// 💰 Google AdSense (H5 Games Ads). Off until the owner sets the Fly secret ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX; ADSENSE_TEST=1 shows Google's test ads only.
const ADS_CLIENT = /^ca-pub-\d{10,20}$/.test(process.env.ADSENSE_CLIENT || '') ? process.env.ADSENSE_CLIENT : '', ADS_TEST = process.env.ADSENSE_TEST === '1';
// two switches: ADSENSE_CLIENT alone = the AdSense code on the page + ads.txt, so Google can check and approve the site;
// ADSENSE_GAME=1 as well = the ads inside the game (rewarded app on the phone, full-screen between places), once H5 Games Ads is approved
const ADS_GAME = !!ADS_CLIENT && process.env.ADSENSE_GAME === '1';
const ADS_HEAD = ADS_CLIENT ? `<meta name="google-adsense-account" content="${ADS_CLIENT}"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADS_CLIENT}" crossorigin="anonymous"${ADS_GAME ? ' data-ad-frequency-hint="360s"' : ''}${ADS_TEST ? ' data-adbreak-test="on"' : ''}></script>` : '';
const ADS_PAGES = /^(index|guide|jobs|fish|people|seasons|story)\.html$/;   // pages with something to read; never on terms / privacy / refund
const ADS = { daily: 5, gems: 2, energy: 20, gap: 40000 };   // a rewarded ad: 💎2 + energy, at most 5 a day, 40 s apart
async function googleCheck(cred) {
  if (!GOOGLE_ID || typeof cred !== 'string' || cred.length > 4096) return null;
  try {
    const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(cred));
    if (!r.ok) return null;
    const j = await r.json();
    if (j.aud !== GOOGLE_ID || !['accounts.google.com', 'https://accounts.google.com'].includes(j.iss) || String(j.email_verified) !== 'true' || +j.exp * 1000 < Date.now()) return null;
    return { sub: String(j.sub), email: String(j.email || '') };
  } catch { return null; }
}
const gLoginId = email => {   // a free login ID from the e-mail name (A-Z 0-9 _ . -, 2-16 long)
  const base = String(email).split('@')[0].replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 12).padEnd(2, '0');
  for (let i = 0; ; i++) { const id = i ? base + i : base; if (!accounts.has(id.toLowerCase())) return id; }
};
const byGsub = sub => { for (const a of accounts.values()) if (a.gsub === sub) return a; return null; };
async function googleLogin(ws, m) {
  const g = await googleCheck(m.google);
  if (!g) return fail(ws, 'เข้าสู่ระบบด้วย Google ไม่สำเร็จ ลองใหม่อีกครั้ง');
  const a = byGsub(g.sub);
  if (!a) {   // 🆕 a new player signing up with Google: make a character, linked to this Google account (an unused random PIN)
    const id = gLoginId(g.email);
    if (!m.create) return ws.send(JSON.stringify({ t: 'newchar', name: id }));
    return login(ws, { ...m, google: undefined, tok: undefined, name: id, pin: String(crypto.randomInt(1e7, 1e8)) }, null, g);
  }
  if (!a.stok) a.stok = crypto.randomBytes(16).toString('hex');
  return login(ws, { name: a.login, dev: m.dev }, a);
}
async function googleLink(a, m) {
  if (m.off) { a.gsub = ''; a.gmail = ''; a.stok = ''; markMe(a); dirty = true; return toast(a, 'ยกเลิกการผูกบัญชี Google แล้ว', '🔑'); }
  const g = await googleCheck(m.google);
  if (!g) return toast(a, 'ผูกบัญชี Google ไม่สำเร็จ ลองใหม่อีกครั้ง', '🔑', false);
  const o = byGsub(g.sub); if (o && o !== a) return toast(a, 'บัญชี Google นี้ผูกกับตัวละครอื่นไปแล้ว', '🔑', false);
  a.gsub = g.sub; a.gmail = g.email; a.quick = 0; a.sd = true; dirty = true; markMe(a);
  toast(a, `ผูกบัญชี Google (${g.email}) แล้ว! ครั้งหน้ากด "เข้าสู่ระบบด้วย Google" ได้เลย ไม่ต้องจำ PIN`, '🔑');
}
// 🎮 play now, no sign-up: a real saved character with a made-up ID and an unknown PIN; this device keeps the session key,
// and the player binds it later (⚙️: set their own PIN, or Google) so it works on another phone
const quickId = () => { for (;;) { const id = 'lt' + crypto.randomInt(1e6, 1e7); if (!accounts.has(id)) return id; } };
function quickPin(a, m) {
  const pin = String(m.pin ?? '');
  if (!/^\d{4,8}$/.test(pin)) return toast(a, 'PIN ต้องเป็นตัวเลข 4-8 หลัก', '🔑', false);
  if (!a.quick || !cd(a, 'qpin', 3000, true)) return;   // only the made-up PIN of a play-now character (others change it with the old PIN / support)
  a.salt = crypto.randomBytes(8).toString('hex'); a.hash = PIN.hashPinSync(pin, a.salt); a.quick = 0; a.pinLock = null; a.sd = true; dirty = true; markMe(a);   // save-ok: new PIN, old lock-out cleared
  toast(a, `ผูกบัญชีแล้ว! เข้าเครื่องอื่นได้ด้วย ID "${a.login}" + PIN ที่ตั้งไว้`, '🔑');
}
function login(ws, m, pre, gNew) {
  if (m.google && !pre) { googleLogin(ws, m); return; }
  if (m.quick && !pre) {
    if (!m.create) return ws.send(JSON.stringify({ t: 'newchar', name: '', quick: 1 }));
    return login(ws, { ...m, quick: undefined, tok: undefined, mode: 'register', name: quickId(), pin: String(crypto.randomInt(1e7, 1e8)), qk: 1 });
  }
  if (!pre && m.tok && typeof m.tok === 'string') {          // the session key left on this device
    const t0 = accounts.get(cleanText(m.name, 16).toLowerCase());
    const b1 = t0?.stok ? Buffer.from(String(t0.stok)) : null, b2 = Buffer.from(m.tok);
    if (b1 && b1.length === b2.length && crypto.timingSafeEqual(b1, b2)) pre = t0;
    else { loginFail('i:' + ws.ip, 15, 10 * 60000); return fail(ws, 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง'); }
  }
  // m.name is the login ID; the character's display name (a.name) is chosen once at creation
  ws.dev = String(m.dev || ws.dev || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);   // this phone/browser's random id (kept in its localStorage)
  const name = pre ? pre.login : cleanText(m.name, 16);
  if (!accounts.has(name.toLowerCase())) {     // new IDs: English letters and digits only (older Thai IDs still log in)
    if (/[^\x20-\x7e]/.test(name)) return fail(ws, 'ID ใช้ได้เฉพาะภาษาอังกฤษและตัวเลขเท่านั้น (A-Z, 0-9, _ - .)');
    if (!/^[A-Za-z0-9_.-]{2,16}$/.test(name)) return fail(ws, 'ID ต้องยาว 2-16 ตัว ใช้ได้เฉพาะภาษาอังกฤษ ตัวเลข และ _ - . (ห้ามเว้นวรรค)');
  }
  const pin = String(m.pin ?? '');
  if (!pre && !/^\d{4,8}$/.test(pin)) return fail(ws, 'PIN ต้องเป็นตัวเลข 4-8 หลัก');
  const lname = name.toLowerCase(), t = now();
  const ipLock = loginFails.get('i:' + ws.ip);
  if (!pre && ipLock && ipLock.until > t) return fail(ws, `ลองเข้าสู่ระบบผิดบ่อยเกินไป ลองใหม่ในอีก ${Math.ceil((ipLock.until - t) / 60000)} นาที`);
  let a = pre || accounts.get(lname), isNew = false;
  if (a) {
    if (!pre && m.mode === 'register') return fail(ws, 'ID นี้มีคนใช้แล้ว', 'taken');
    if (!pre) return pinLogin(ws, m, a, pin);   // checked off the main thread (scrypt), then back here with pre = a
    if (a.kickTo > now()) return fail(ws, `ถูกเตะออกจากเกมโดยทีมงาน เข้าใหม่ได้ใน ${Math.ceil((a.kickTo - now()) / 60000)} นาที`);
    if (a.ban && (!a.ban.until || a.ban.until > now())) return fail(ws, `บัญชีนี้ถูกระงับ${a.ban.until ? ' ถึง ' + new Date(a.ban.until).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' }) : 'ถาวร'}${a.ban.why ? ' · เหตุผล: ' + a.ban.why : ''} · ติดต่อแอดมินหากคิดว่าผิดพลาด`);
    if (a.pinLock) { a.pinLock = null; a.sd = true; }   // the owner got in (PIN or Google): the lock-out starts over
    if (a.ws) { send(a, { t: 'kicked', msg: 'มีการเข้าสู่ระบบจากที่อื่น' }); a.ws.close(); detach(a); }
  } else {
    if (m.mode === 'login' && !m.create) return fail(ws, 'ไม่พบ ID นี้', 'noid');
    // a brand-new ID: the client first shows the one-time character creator, then logs in again with create:1
    if (devBanned(ws.dev)) return fail(ws, 'เครื่องนี้มีบัญชีที่ถูกระงับอยู่ สมัครบัญชีใหม่ไม่ได้ · ติดต่อแอดมินหากคิดว่าผิดพลาด');
    const _localIp = /^(::ffff:)?(127\.0\.0\.1|::1)$/.test(ws.ip || '');
    if (ADMINS.has(lname) && !_localIp) return fail(ws, 'ID นี้สงวนไว้ ลองใช้ ID อื่น');   // an admin ID can never be signed up by someone else (local tests may)
    if (!gNew && !ws.dev && !_localIp) return fail(ws, 'ไม่สามารถยืนยันอุปกรณ์ได้ กรุณารีเฟรชหน้าแล้วลองใหม่');
    let _admDev = false;
    if (ws.dev && !gNew) { let _dc = 0; for (const _x of accounts.values()) if (_x.login && _x.login !== '__meta' && (_x.devs || []).includes(ws.dev)) { _dc++; if (isAdmin(_x)) _admDev = true; } if (!_admDev && _dc >= 2) return fail(ws, 'เครื่องนี้สมัครครบสูงสุด 2 บัญชีแล้ว (ป้องกันปั๊มไอดีรอง)'); }
    if (!_admDev && !_localIp && ws.ip) { const _rk = dayKey(), _re = regPerIp.get(ws.ip); if (_re && _re.d === _rk && _re.n >= 4) return fail(ws, 'เครือข่ายนี้สมัครบัญชีใหม่ครบโควตาวันนี้แล้ว ลองใหม่พรุ่งนี้'); }
    if (!m.create) return ws.send(JSON.stringify({ t: 'newchar', name }));
    const cname = String(m.cname ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
    if (!/^[\p{L}\p{M}\p{N}_. -]{2,16}$/u.test(cname)) return send({ ws }, { t: 'loginfail', msg: 'ชื่อตัวละครต้องยาว 2-16 ตัว (ไทย/อังกฤษ/ตัวเลข)', create: 1 });
    if (byName(cname)) return send({ ws }, { t: 'loginfail', msg: `ชื่อตัวละคร "${cname}" มีคนใช้แล้ว`, create: 1 });
    if (SF.badName(cname)) return send({ ws }, { t: 'loginfail', msg: 'ชื่อนี้มีคำไม่สุภาพ ลองชื่ออื่นนะ', create: 1 });
    if (impersonates(cname)) return send({ ws }, { t: 'loginfail', msg: 'ห้ามตั้งชื่อเลียนแบบแอดมินหรือทีมงาน ลองชื่ออื่นนะ', create: 1 });
    const salt = crypto.randomBytes(8).toString('hex');
    const sh = D.SHIRTS.includes(m.shirt) ? m.shirt : 'white';
    a = hydrate({ v: VERSION, created: now(), login: name, name: cname, salt, hash: PIN.hashPinSync(pin, salt), avatar: D.SHIRTS.indexOf(sh), gender: m.gender === 'f' ? 'f' : 'm',
      look: { hair: 'brown', shirt: sh, pants: 'gray', face: LOOKS.startFace(m.face), skin: D.LOOKS.skin[m.skin] ? String(m.skin) : 'warm', ...(LOOKS.startHs(m.hs) ? { hs: m.hs } : {}) }, wardrobe: { hair: ['brown'], shirt: [sh], pants: ['gray'] } });
    if (m.qk) a.quick = 1;   // 🎮 play-now character: reminded to bind it
    if (gNew) { a.gsub = gNew.sub; a.gmail = gNew.email; a.stok = crypto.randomBytes(16).toString('hex'); }
    if (ws.ip) { const _rk = dayKey(), _re = regPerIp.get(ws.ip); regPerIp.set(ws.ip, _re && _re.d === _rk ? { d: _rk, n: _re.n + 1 } : { d: _rk, n: 1 }); }
    accounts.set(lname, a); isNew = true; a.nb = NBM.start(now()); a.nb.trackFish = 2;
    a.nb.source = ACQ.source(m.source);
    a.nb.clip = ACQ.clip(a.nb.source, m.clip);
    a.rods = ['bamboo']; a.rodEq = 'bamboo'; a.rod = 1; a.nb.p[0] = 1; NBM.mark(a, 's0', now());   // 🎣 rod in hand from the start (they start at D.NB_SPAWN, below)
  }
  Q.ensure(a); santaGift(a); yearGift(a); apologyGift(a); achSweep(a); if (a.career && a.career !== 'none') { nbEv(a, 'tool'); nbEv(a, 'job'); }   // 🌱 already has a job: the 'first job' step counts
  if (a.career && a.career !== 'none' && !D.CAREERS[a.career]) {   // a career that has been closed
    const was = a.career; a.career = 'none'; a.cook = null;
    const msg = was === 'farmer' ? 'อาชีพเกษตรกรปิดแล้ว คุณกลับมาว่างงาน เลือกอาชีพใหม่ได้เลย · ตอนนี้ทุกคนปลูกผักในสวนบ้านได้ (ร้านเฟอร์นิเจอร์ › สวน › แปลงดิน) 🌱'
      : 'อาชีพเชฟปิดแล้ว คุณกลับมาว่างงาน เลือกอาชีพใหม่ได้เลย · ที่ครัวใหญ่มีเกมหั่นผักผลไม้ให้ทุกคนเล่นหาเงินแทน 🔪';
    setTimeout(() => a.ws === ws && toast(a, msg, was === 'farmer' ? '🌱' : '🍳'), 4000);
  }
  if (a.garden) {     // 🌾 a lot on the old farm map (gone): all the money back
    const back = RF.gardenBack(a.garden); a.garden = null; a.money += back; a.sd = true;   // save-ok: paid back in full
    setTimeout(() => a.ws === ws && toast(a, `ไร่ชานเมืองปิดแล้ว คืนค่าสวนของคุณเต็มจำนวน ${money(back)} 💰`, '🌾'), 6000);
  }
  const daily = dailyLogin(a); sealLogin(a); ev7Mark(a); pinWarn(a, ws); tomeMail(a); momentsMail(a);
  const _offMin = a.lastOff ? Math.floor((now() - a.lastOff) / 60000) : 0;
  const _offEarn = (a.led || []).reduce((s, r) => s + (r[1] > 0 ? r[1] : 0), 0);
  const _ripe = Object.values(a.ycrops || {}).filter(c => Array.isArray(c) && c[1] > 0 && now() >= c[1]).length;
  const _unread = (a.mail || []).filter(m => !m.read).length;
  ledSweep(a, '📬 ตอนออฟไลน์ (เช่น ของในตลาดขายได้)'); a.ws = ws; ws.acct = a; a.id = nextId++; a.lastPosT = now(); a.moved = true; a.loginAt = now();
  if (!D.areaAt(a.x, a.y) || D.blocked(a.x, a.y)) { a.x = D.SPAWN.x; a.y = D.SPAWN.y; }
  { const ar = D.areaAt(a.x, a.y); if (ar?.yard || ar?.rk === 'house') { const g = D.GATES.housing_in; a.x = g.x; a.y = g.y; a.wakeHome = 1; } }
  if (ghqStray(a)) { a.x = D.SPAWN.x; a.y = D.SPAWN.y; }   // 🏴 woke up in an HQ that is no longer my gang's   // homes move between plots: wake up on the village street
  if (isNew) { a.x = D.NB_SPAWN.x; a.y = D.NB_SPAWN.y; if (!GUIDES_OFF) COACH.begin(a, D.STATIONS); }
  if (GUIDES_OFF && a.nb?.cs > 0) { a.nb.cs = -1; a.sd = true; }
  if (a.career === 'monk' && !a.monkAt) a.monkAt = now();   // 🙏 monks from before the ทิด update count from today
  if (!a.ftk) a.ftk = 1;   // (the free hoe + can gift ended 20 Dec: the nursery sells them; whoever got them keeps them)
  if (a.hoe === 1) { a.hoe = 0; credit(a, FARM.HOE_PRICE); toast(a, `จอบแจกฟรีแล้ว คืนเงิน ${money(FARM.HOE_PRICE)} ที่จ่ายไป`, '⛏️'); }   // save-ok: paid for the hoe in the 19 Dec build: refund
  if (isNew) { a.ob = OB.fresh(); addItem(a, OB.START_ITEM, 1); a.gfree = a.gall = 1; GR.giveAll(a); }   // (+ a starter tool of every career, in the bag from the start: no 23 "you got…" lines in the first minute)
    // 🎓 onboarding starts with a bread in the bag (goal 2: eat it)   // 🧭 coach removed (19 Dec): anyone mid-way just carries on playing
  if (a.ob?.done && !a.nx && a.career === 'none' && lvl(a) <= 2 && now() - a.ob.done < 7 * 864e5) nxStart(a, 1);   // 🪧 joined in the last week, still with no job: the bar only, nothing pops
  { const back = FH.refund(a); if (back) { sysMail(a, `🏠 ตอนนี้บ้านแจกฟรีทุกคนแล้ว! คืนเงินค่าบ้านที่คุณเคยซื้อ ${money(back)} ให้แล้ว · ชั้น สวน และเฟอร์นิเจอร์ที่ต่อเติมไว้ยังอยู่ครบ`); setTimeout(() => a.ws === ws && toast(a, `🏠 คืนเงินค่าบ้าน ${money(back)} แล้ว (บ้านแจกฟรีทุกคน)`, '💰'), 7000); }
    if (FH.give(a, Math.floor(Math.random() * D.HOME_STYLES.length)) && !a.yfreeEver) { a.yfreeEver = 1; starterYard(a); } a.sd = true; }   // no home yet: a free small home (a bed inside, 2 veg plots)
  if (isAdmin(a)) for (const [id, o] of Object.entries(D.OUTFITS)) if ((o.adm || YGIFT.PICKS.includes(id)) && !(a.outfits || []).includes(id)) a.outfits = [...(a.outfits || []), id];
  MPERK.syncLimo(a, mayorPerk(a), D.VEHICLES);   // 🏛️ the mayor's limousine: only while in office
  if (isAdmin(a)) {   // 👽 admin-only pets and vehicles, and one of each new egg once (to try the hatching before eggs go on sale)
    for (const [id, p] of Object.entries(D.PETS)) if (p.adm && !(a.pets || []).includes(id)) a.pets = [...(a.pets || []), id];
    for (const [id, v] of Object.entries(D.VEHICLES)) if (v.adm && !(a.vehicles || []).includes(id)) a.vehicles = [...(a.vehicles || []), id];
    if (!a.admEggs) { a.admEggs = 1; for (const id of ['petegg2', 'petegg3', 'petegg4']) addItem(a, id, 1); }
  }   // 👽 admin-only outfits (try-outs before they go on sale)
  if (a.down && a.down.kind === 'hosp') { a.down = null; a.health = Math.max(a.health, 25); a.x = ROOM.r_hospital.spawn.x; a.y = ROOM.r_hospital.spawn.y; }
  a.afk = false; a.fixId = 0; a.mvb = moveCap(a);
  if (a.freeRn === 1) { a.freeRn = 2; a.sd = true; setTimeout(() => a.ws === ws && send(a, { t: 'nameReset' }), 3000); }   // 🤬 rude name was swapped on load: tell them once, the rename stays free
  online.set(a.id, a); seenOn(a, ws);
  dirty = true;
  if (isNew) { nbArrivals.push({ id: a.id, name: a.name, t: now(), by: new Set() }); feed(`🎉 ${a.name} เพิ่งย้ายมาเมืองนี้ครั้งแรก! ทักทายในแชทโลกหน่อย 👋`); }
  setTimeout(() => a.ws === ws && billUp(a), 1500);
  setTimeout(() => { const p = a.ws === ws && RV.pending(reviews, lk(a)); if (p) send(a, { t: 'review', op: 'ask', p: RV.view(p, lk(a)) }); }, 9000);   // 📝 an open review you have not voted on
  send(a, {
    t: 'init', id: a.id, dfee: DL.info(RESTO_OUT, D.RIDER), tour: TR.book(), breed: brdBook(), gacha: gachaOn, parkArch: D.PARK_ARCH, relog: (a.stok || (a.stok = crypto.randomBytes(16).toString('hex'), a.sd = true, dirty = true, a.stok)) ? { name: a.login, tok: a.stok } : null, gid: GOOGLE_ID,
    map: { w: D.W, h: D.H, tiles: D.TILES, und: D.UND, buildings: D.BUILDINGS, dirt: D.DIRT }, projPlace: D.PROJ_PLACE, stations: D.STATIONS.filter(s => s.type !== 'fishspot').map(s => s.type === 'tome' ? { ...s, x: -99, y: -99, bx: 0, by: 0 } : s), /* 📕 tome spots come one at a time in me.tomeAt */ areas: D.AREAS, looks: D.LOOKS, shirts: D.SHIRTS, solid: D.SOLID,
    items: D.ITEMS, buffs: BF.BUFFS, cats: D.CATEGORIES, crops: D.CROPS, recipes: D.RECIPES, vpaint: { cost: VP.COST, hues: VP.HUES }, crafts: D.CRAFTS, shardGems: D.SHARD_GEMS, gear: { types: GR.TYPES, ores: GR.ORES, smeltN: GR.SMELT_N, cost: Array.from({ length: GR.MAX + 1 }, (_, i) => i >= 2 ? GR.money(i) : 0), hours: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.hours(i)), bonus: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.bonus(i)), extra: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.extra(i)), mats: Object.fromEntries(Object.keys(GR.TYPES).map(t => [t, Array.from({ length: GR.MAX + 1 }, (_, i) => GR.mats(t, i))])) }, fireworks: D.FIREWORKS, cook: D.COOK, photo: PHOTO.pub(phAt), careers: D.CAREERS, ghost: D.GHOST, licenses: D.LICENSES,
    titles: D.OFFICE_TITLES, wages: D.OFFICE_WAGE, speed: SPEED, clock: D.CLOCK, run: D.RUN, build: BUILD, fishing: D.FISHING, rides: D.RIDES, gym: D.GYM, study: STUDY.GAMES, ranch: D.RANCH, gymPass: D.GYM_PASS, football: D.FOOTBALL, lk: D.LK, fair: D.FAIR, pool: D.POOL, pshop: D.PSHOP, sweets: D.SWEETS, tarot: D.TAROT, fortuneCfg: D.FORTUNE, energyMul: D.ENERGY_MUL, pay: payOn() || payPv() || isAdmin(a) ? { on: payOn() ? 1 : 0, pv: payPv() ? 1 : 0, sb: PAY.SANDBOX ? 1 : 0, vip: PAY.PACKS.find(x => x.id === 'vip').thb, angel: PAY.PACKS.find(x => x.id === 'angel').thb } : null, ads: ADS_GAME ? { client: ADS_CLIENT, test: ADS_TEST ? 1 : 0, daily: ADS.daily, gems: ADS.gems, energy: ADS.energy } : null, tshop: D.TSHOP, templeq: { pray: D.TEMPLEQ.pray }, homeTiers: D.HOME_TIERS, homeStyles: D.HOME_STYLES, homeLv: D.HOME_LV, jobGames: D.JOBGAMES, wsh: { ...SHIFT.rules(), pm: D.JOB_PAY_MUL }, balloons: D.BALLOONS, taxi: { phone: TAXI.phone, base: TAXI.base, perTile: TAXI.perTile, far: TAXI.far, dest: TAXI_DEST }, outfitDefs: D.OUTFITS, doctor: D.DOCTOR, icu: D.ICU, adminName: ADMIN_NAME, adminTitle: ADMIN_TITLE, radius: D.RADIUS, chat: [...sysLog.slice(-10), ...chatLog.filter(m => !(m.id < 0)).slice(-30), ...(gangOf(a)?.chat || []).slice(-15)].sort((x, y) => (x.ts || 0) - (y.ts || 0)), isNew, dayMs: D.DAY_MS, hours: D.HOURS, deskOf: D.DESK_OF, shift: D.SHIFT, months: D.MONTHS, monthDays: D.MONTH_DAYS,
    auraFx: AURA_FX, foodE: VITALS.foodEnergy({ hunger: 1 }) ? VITALS.FOOD_E : 0, eggBook: EG.BOOK, props: D.PROPS, trees: D.TREES, yard: D.YARD, cstore: D.CSTORE, stocks: D.STOCKS.map(({ id, name, icon, desc }) => ({ id, name, icon, desc })), stockFee: [D.STOCK.fee, D.STOCK.feeMin], stockTax: SK.STEPS, diseases: D.DISEASES, treatments: D.TREATMENTS, ach: D.ACHIEVEMENTS, lux: D.LUX_TITLES, payTitle: D.PAY_TITLE, eggBook: EG.BOOK, epilogue: MS.EPILOGUE, folkLv: D.FOLK_LV, folkPay: D.FOLK_REWARD, s2: MS.S2, s3: { open: S3_OPEN, ch: S3.CH, q: S3.Q, sample: S3.SAMPLE, care: S3.CARE, letter: Object.fromEntries(Object.entries(S3.LETTER).map(([k, v]) => [k, v.t])), ld: S3.LETTER_DAYS }, treats: D.TREATS, fish: D.FISH, fishRarity: D.FISH_RARITY, fishSets: RAR.SETS, fishSea: RAR.SEASONS, fishAt: Object.fromEntries(Object.entries(RAR.AT).map(([k, v]) => [k, v.name])), fishCol: D.FISH_COL, casino: D.CASINO, arcade: D.ARCADE, bar: D.BAR, rich: RICH.gems, xmasEnd: D.XMAS_END, vapid: PUSH.publicKey(), nbSteps: NB.map(({ id, text, n, go, money, gems }) => ({ id, text, n, go, money, gems })), nbEnd: NB_END, tguide: TGD.pub(), pets: D.PETS, frameDefs: D.FRAMES, rods: D.RODS, rodOrder: D.ROD_ORDER,
    shop: { vehicles: D.VEHICLES, tools: D.TOOLS, toolPrices: D.TOOL_PRICES, housePrices: D.HOUSE_PRICES, houseRent: D.HOUSE_RENT, furniture: D.FURNITURE, plantIndoor: D.PLANT_INDOOR, hfloors: D.HOME_FLOORS, hwalls: D.HOME_WALLS, floorPrice: D.FLOOR_PRICE, floors: D.HOUSE_FLOORS, bank: D.BANK },
  });
  meSend(a, true); send(a, worldView()); send(a, msView(a));
  send(a, { t: 'mypic', pic: a.pic || '', avp: a.avp || '' }); if (a.spic) send(a, { t: 'myspic', pic: a.spic }); send(a, projView(a)); send(a, { t: 'mail', list: a.mail || [] }); send(a, ev7View(a)); send(a, lkView(a)); send(a, fcView(a)); send(a, folksView(a)); { const t = now(); send(a, { t: 'lkfl', list: lkFloats.filter(f => t - f.k < 300e3).map(f => ({ ...f, age: t - f.k })) }); }
  if (daily) send(a, { t: 'daily', ...daily });
  if (!isNew && (_offEarn > 0 || (_offMin >= 30 && _unread > 0))) setTimeout(() => a.ws === ws && send(a, { t: 'recap', offMin: _offMin, earned: _offEarn, ripe: _ripe, unread: _unread }), 2600);
  setTimeout(() => { if (a.ws === ws) { nbDaily(a); gcLetter(a); } }, 4000);
  setTimeout(() => a.ws === ws && promoSync(a), 4500);   // older saves: promotions missed by the old count   // 🥚 the egg hatches / the day-2 gift arrives once the phone is connected (so the hatch card shows)
  if (!a.rod && a.career === 'none' && !NBM.isV2(a)) setTimeout(() => a.ws === ws && toast(a, `💡 ยังไม่มีเงิน? ซื้อเบ็ด ${money(D.FISHING.rod)} กับน้าเล็กที่สมาคมประมง แล้วตกปลาขาย — วิธีหาเงินที่ง่ายที่สุดสำหรับมือใหม่!`, '🎣'), 6000);
  presenceChanged(a);
  if (!isAdmin(a)) feed(`👋 ${a.name} เข้าเมือง`);   // (admins come in without a word: user, 25 Dec)
}
function guestLogin(ws) {
  let gTot = 0, gIp = 0;
  for (const o of online.values()) if (o.guest) { gTot++; if (o.ws?.ip === ws.ip) gIp++; }
  if (gTot >= 50 || gIp >= 2) return fail(ws, 'ขณะนี้ผู้เยี่ยมชมเต็มชั่วคราว กรุณาลองใหม่หรือสมัครเข้าเล่นจริง');
  const a = hydrate({ v: VERSION, created: now(), login: '', name: 'ผู้เยี่ยมชม#' + rint(100, 999), avatar: 2, gender: 'm',
    look: { hair: 'brown', shirt: 'sky', pants: 'gray' }, wardrobe: { hair: ['brown'], shirt: ['sky'], pants: ['gray'] } });
  a.guest = 1; a.x = D.SPAWN.x; a.y = D.SPAWN.y; a.afk = false; a.fixId = 0; a.mvb = moveCap(a);
  a.ws = ws; ws.acct = a; a.id = nextId++; a.lastPosT = now(); a.moved = true; a.loginAt = now();
  online.set(a.id, a);
  send(a, {
    t: 'init', id: a.id, dfee: DL.info(RESTO_OUT, D.RIDER), parkArch: D.PARK_ARCH, relog: null, gid: GOOGLE_ID,
    map: { w: D.W, h: D.H, tiles: D.TILES, und: D.UND, buildings: D.BUILDINGS }, projPlace: D.PROJ_PLACE, stations: D.STATIONS.filter(s => s.type !== 'fishspot').map(s => s.type === 'tome' ? { ...s, x: -99, y: -99, bx: 0, by: 0 } : s), /* 📕 tome spots come one at a time in me.tomeAt */ areas: D.AREAS, looks: D.LOOKS, shirts: D.SHIRTS, solid: D.SOLID,
    items: D.ITEMS, buffs: BF.BUFFS, cats: D.CATEGORIES, crops: D.CROPS, recipes: D.RECIPES, vpaint: { cost: VP.COST, hues: VP.HUES }, crafts: D.CRAFTS, shardGems: D.SHARD_GEMS, gear: { types: GR.TYPES, ores: GR.ORES, smeltN: GR.SMELT_N, cost: Array.from({ length: GR.MAX + 1 }, (_, i) => i >= 2 ? GR.money(i) : 0), hours: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.hours(i)), bonus: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.bonus(i)), extra: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.extra(i)), mats: Object.fromEntries(Object.keys(GR.TYPES).map(t => [t, Array.from({ length: GR.MAX + 1 }, (_, i) => GR.mats(t, i))])) }, fireworks: D.FIREWORKS, cook: D.COOK, photo: PHOTO.pub(phAt), careers: D.CAREERS, ghost: D.GHOST, licenses: D.LICENSES,
    titles: D.OFFICE_TITLES, wages: D.OFFICE_WAGE, speed: SPEED, clock: D.CLOCK, run: D.RUN, build: BUILD, fishing: D.FISHING, rides: D.RIDES, gym: D.GYM, study: STUDY.GAMES, ranch: D.RANCH, gymPass: D.GYM_PASS, football: D.FOOTBALL, lk: D.LK, fair: D.FAIR, pool: D.POOL, pshop: D.PSHOP, sweets: D.SWEETS, tarot: D.TAROT, fortuneCfg: D.FORTUNE, energyMul: D.ENERGY_MUL, pay: null, ads: ADS_GAME ? { client: ADS_CLIENT, test: ADS_TEST ? 1 : 0, daily: ADS.daily, gems: ADS.gems, energy: ADS.energy } : null, tshop: D.TSHOP, templeq: { pray: D.TEMPLEQ.pray }, homeTiers: D.HOME_TIERS, homeStyles: D.HOME_STYLES, homeLv: D.HOME_LV, jobGames: D.JOBGAMES, wsh: { ...SHIFT.rules(), pm: D.JOB_PAY_MUL }, balloons: D.BALLOONS, taxi: { phone: TAXI.phone, base: TAXI.base, perTile: TAXI.perTile, far: TAXI.far, dest: TAXI_DEST }, outfitDefs: D.OUTFITS, doctor: D.DOCTOR, icu: D.ICU, adminName: ADMIN_NAME, adminTitle: ADMIN_TITLE, radius: D.RADIUS, chat: [...sysLog.slice(-10), ...chatLog.filter(m => !(m.id < 0)).slice(-30), ...(gangOf(a)?.chat || []).slice(-15)].sort((x, y) => (x.ts || 0) - (y.ts || 0)), isNew: 0, dayMs: D.DAY_MS, hours: D.HOURS, deskOf: D.DESK_OF, shift: D.SHIFT, months: D.MONTHS, monthDays: D.MONTH_DAYS,
    auraFx: AURA_FX, foodE: VITALS.foodEnergy({ hunger: 1 }) ? VITALS.FOOD_E : 0, eggBook: EG.BOOK, props: D.PROPS, trees: D.TREES, yard: D.YARD, cstore: D.CSTORE, stocks: D.STOCKS.map(({ id, name, icon, desc }) => ({ id, name, icon, desc })), stockFee: [D.STOCK.fee, D.STOCK.feeMin], stockTax: SK.STEPS, diseases: D.DISEASES, treatments: D.TREATMENTS, ach: D.ACHIEVEMENTS, lux: D.LUX_TITLES, payTitle: D.PAY_TITLE, eggBook: EG.BOOK, epilogue: MS.EPILOGUE, folkLv: D.FOLK_LV, folkPay: D.FOLK_REWARD, s2: MS.S2, s3: { open: S3_OPEN, ch: S3.CH, q: S3.Q, sample: S3.SAMPLE, care: S3.CARE, letter: Object.fromEntries(Object.entries(S3.LETTER).map(([k, v]) => [k, v.t])), ld: S3.LETTER_DAYS }, treats: D.TREATS, fish: D.FISH, fishRarity: D.FISH_RARITY, fishSets: RAR.SETS, fishSea: RAR.SEASONS, fishAt: Object.fromEntries(Object.entries(RAR.AT).map(([k, v]) => [k, v.name])), fishCol: D.FISH_COL, casino: D.CASINO, arcade: D.ARCADE, bar: D.BAR, rich: RICH.gems, xmasEnd: D.XMAS_END, vapid: PUSH.publicKey(), nbSteps: NB.map(({ id, text, n, go, money, gems }) => ({ id, text, n, go, money, gems })), nbEnd: NB_END, tguide: TGD.pub(), pets: D.PETS, frameDefs: D.FRAMES, rods: D.RODS, rodOrder: D.ROD_ORDER,
    shop: { vehicles: D.VEHICLES, tools: D.TOOLS, toolPrices: D.TOOL_PRICES, housePrices: D.HOUSE_PRICES, houseRent: D.HOUSE_RENT, furniture: D.FURNITURE, plantIndoor: D.PLANT_INDOOR, hfloors: D.HOME_FLOORS, hwalls: D.HOME_WALLS, floorPrice: D.FLOOR_PRICE, floors: D.HOUSE_FLOORS, bank: D.BANK },
  });
  meSend(a, true); send(a, worldView()); send(a, msView(a)); sendRoster();
  toast(a, '👀 ยินดีต้อนรับสู่โหมดเดินชมเมือง! เดินสำรวจได้เลย กด "สมัคร / เข้าเล่นจริง" เพื่อเริ่มเล่น', '🏙️');
}
// 🔒 a PIN login: refused while locked; wrong PIN = a longer lock each time + the owner is told; right PIN = log in
function pinLogin(ws, m, a, pin) {
  const left = PIN.lockLeft(a.pinLock, now()), g = a.gsub ? ' · หรือกด "เข้าสู่ระบบด้วย Google"' : '';
  if (left) return fail(ws, `ใส่ PIN ผิดหลายครั้ง บัญชีนี้ล็อกไว้ ลองใหม่ในอีก ${PIN.waitText(left)}${g}`, 'pin');
  if (a._pinBusy) return fail(ws, 'กำลังตรวจสอบ PIN อยู่ ลองใหม่อีกครั้ง');
  a._pinBusy = true;
  PIN.checkPin(pin, a).then(ok => {
    a._pinBusy = false;
    if (!ok) {
      const t = now(); a.pinLock = PIN.addFail(a.pinLock, t); a.sd = true; dirty = true;
      loginFail('i:' + ws.ip, 15, 10 * 60000);
      if (a.ws) toast(a, `⚠️ มีคนพยายามเข้าบัญชีคุณด้วย PIN ผิด${a.gsub ? '' : ' · แนะนำผูก Google ที่ ⚙️ ตั้งค่า'}`, '🛡️', false);
      else {
        a.pinBad = { n: (a.pinBad?.n || 0) + 1, t };
        if (a.pinBad.n === 1 || a.pinBad.n % 10 === 0) PUSH.send(a, '🛡️ มีคนพยายามเข้าบัญชีคุณ', `ใส่ PIN ผิด ${a.pinBad.n} ครั้ง · ถ้าไม่ใช่คุณ เข้าเกมแล้วผูกบัญชี Google`, { tag: 'pinbad' });
      }
      const wait = PIN.lockLeft(a.pinLock, t);
      return fail(ws, `PIN ไม่ถูกต้อง${wait ? ` · ลองใหม่ได้ในอีก ${PIN.waitText(wait)}${g}` : ''}`, 'pin');
    }
    if (PIN.needsUpgrade(a.hash)) { const h0 = a.hash; PIN.hashPin(pin, a.salt).then(h => { if (a.hash === h0) { a.hash = h; a.sd = true; dirty = true; } }).catch(() => { }); }
    if (ws.readyState === 1) login(ws, m, a);
  }).catch(e => { a._pinBusy = false; console.error('pin check', e); fail(ws, 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง'); });
}
// on login: tell the owner about wrong PINs while they were away; nudge players who paid to link Google
function pinWarn(a, ws) {
  if (a.pinBad?.n) { const b = a.pinBad; a.pinBad = null; a.sd = true; setTimeout(() => a.ws === ws && toast(a, PIN.warnText(b, !!a.gsub), '🛡️', false), 5000); }
  else if (a.quick && now() - (a.created || 0) > 30 * 60e3 && dayKey() !== a.qNudge) {   // 🎮 play-now character: once a day, ask them to bind it
    a.qNudge = dayKey(); a.sd = true;
    setTimeout(() => a.ws === ws && toast(a, '⚠️ ยังไม่ได้ผูกบัญชี! ถ้าล้างเบราว์เซอร์หรือเปลี่ยนเครื่อง ตัวละครจะหาย · ไปที่ ⚙️ ตั้งค่า ตั้ง PIN หรือผูก Google', '🔑', false), 60e3);
  }
  else if (a.paidN && !a.gsub && GOOGLE_ID && dayKey() !== a.gNudge) {
    a.gNudge = dayKey();
    setTimeout(() => a.ws === ws && toast(a, '🔑 บัญชีคุณมีเพชร/พาสที่ซื้อด้วยเงินจริง ผูกบัญชี Google ที่ ⚙️ ตั้งค่า กันคนเดา PIN และเข้าเกมได้แม้ลืม PIN', '🛡️'), 6000);
  }
}
// old fast sha256 hashes → wrapped in scrypt, one at a time in the background (a leaked database no longer gives PINs away)
async function pinUpgradeAll() {
  let n = 0;
  for (const a of [...accounts.values()]) {
    if (!PIN.isOld(a.hash)) continue;
    const h0 = a.hash; try { const w = await PIN.wrapOld(h0, a.salt); if (a.hash === h0) { a.hash = w; a.sd = true; dirty = true; n++; } } catch (e) { console.error('pin upgrade', a.login, e.message); }
  }
  if (n) console.log(`[pin] upgraded ${n} old PIN hashes to scrypt`);
}
function fail(ws, msg, why) { try { if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'loginfail', msg, why })); } catch { } }   // why: noid / taken / pin = the login page adds one button that puts it right (public/loginform.js)

const loginFails = new Map(), regPerIp = new Map();
function loginFail(key, max, ms) {
  const t = now(), r = loginFails.get(key);
  const e = r && r.reset > t ? r : { n: 0, reset: t + ms, until: 0 };
  if (++e.n >= max) { e.until = t + ms; e.n = 0; }
  loginFails.set(key, e);
}
setInterval(() => { const t = now(), dk = dayKey(); for (const [k, v] of loginFails) if (v.reset < t && v.until < t) loginFails.delete(k); for (const [k, v] of regPerIp) if (v.d !== dk) regPerIp.delete(k); if (recentChat.size > 500) { const ks = [...recentChat.keys()].slice(0, recentChat.size - 300); for (const k of ks) recentChat.delete(k); } }, 60000).unref();

// daily login bonus: grows each consecutive day, capped at day 7 (kept small to fight inflation)
const LOGIN_BONUS = [50, 80, 100, 120, 150, 200, 300];
// daily bonus grows for 7 days in a row, then keeps rising slowly (+10 LC a day up to 500 LC);
// every 30 days you have logged in (in total, a missed day does not reset it) there is a big reward:
// cash plus a piece of gift furniture you can only get this way (cash instead once you own them all)
const loginReward = s => s <= 7 ? LOGIN_BONUS[s - 1] : Math.min(500, 300 + 10 * (s - 7));
const BIG_EVERY = 30, BIG_ITEMS = ['bookcase', 'gclock', 'teddy', 'flamp', 'vase'];
function bigReward(a, n) {        // the n-th big reward (1, 2, ...)
  const item = BIG_ITEMS.find(k => !(a.keep || []).includes(k)) || null;
  return { cash: 3000 + 1000 * Math.min(n - 1, 5) + (item ? 0 : 5000), item };
}
function loginView(a) {
  const days = a.loginDays || 0, s = a.loginStreak || 0, next = BIG_EVERY - (days % BIG_EVERY);
  const nb = bigReward(a, Math.floor(days / BIG_EVERY) + 1);
  return { streak: s, days, today: a.lastLogin === Q.dayKey() ? loginReward(Math.max(1, s)) : 0, tomorrow: loginReward(s + 1), toBig: next === BIG_EVERY && a.lastLogin === Q.dayKey() && days ? BIG_EVERY : next,
    big: { cash: nb.cash, item: nb.item }, table: LOGIN_BONUS, every: BIG_EVERY, keep: a.keep || [] };
}
// ------------------------------------------------------------------ 🎁 the 7-day login event (D.EV7): every new day logged in while it runs counts
// (they need not be in a row); each counted day unlocks one reward, collected from the event panel; day 7 is a free outfit.
const ev7On = (t = now()) => t >= D.EV7.start && t <= D.EV7.end;
function ev7Of(a) { if (!a.ev7 || a.ev7.id !== D.EV7.id) a.ev7 = { id: D.EV7.id, days: [], got: 0 }; return a.ev7; }
function ev7Mark(a) {
  if (!ev7On()) return; const e = ev7Of(a), d = dayKey();
  if (e.days.length < 7 && !e.days.includes(d)) { e.days.push(d); a.sd = true; dirty = true; }
}
function ev7View(a) {
  const e = ev7Of(a);
  return { t: 'ev7', on: ev7On() ? 1 : 0, id: D.EV7.id, title: D.EV7.title, start: D.EV7.start, end: D.EV7.end, days: D.EV7.days, n: e.days.length, got: e.got, today: e.days.includes(dayKey()) ? 1 : 0 };
}
function ev7Claim(a) {
  const e = ev7Of(a); if (!ev7On() && now() > D.EV7.end) return toast(a, 'กิจกรรมนี้หมดเวลาแล้ว', '⌛', false);
  if (e.got >= e.days.length) return toast(a, e.got >= 7 ? 'รับรางวัลครบทั้ง 7 วันแล้ว 🎉' : 'รับรางวัลของวันนี้ไปแล้ว พรุ่งนี้เข้ามาใหม่นะ', '🎁', false);
  const got = [];
  while (e.got < e.days.length) {
    const r = D.EV7.days[e.got]; e.got++;
    if (r.money) { a.money += r.money; a.earned = (a.earned || 0) + r.money; got.push(money(r.money)); }
    if (r.gems) { a.gems = (a.gems || 0) + r.gems; got.push('💎' + r.gems); }
    if (r.egg) { addItem(a, 'petegg', r.egg); got.push('🥚 ไข่สัตว์เลี้ยงปริศนา'); }
    if (r.outfit && D.OUTFITS[r.outfit]) {
      const O = D.OUTFITS[r.outfit], nm = a.gender === 'f' && O.nf ? O.nf : O.name;
      if ((a.outfits || []).includes(r.outfit)) { a.gems = (a.gems || 0) + 100; got.push(`💎100 (มี${nm}อยู่แล้ว)`); }
      else { a.outfits = [...(a.outfits || []), r.outfit]; a.outfit = r.outfit; got.push(`🎽 ${nm} (ใส่ให้แล้ว)`); sendRoster(); feed(`🎁 ${a.name} ล็อกอินครบ 7 วัน ได้${nm}!`); }
    }
  }
  a.sd = true; dirty = true; markMe(a); send(a, ev7View(a));
  toast(a, 'รับรางวัลกิจกรรมแล้ว: ' + got.join(' · '), '🎁');
}
// 🏮 Loy Krathong → server/town_lk.js
function dailyLogin(a) {
  const today = Q.dayKey(), yesterday = Q.dayKey(now() - 86400e3);
  markSeen(a); vipGive(a, false);
  if (a.loginDays == null) a.loginDays = a.loginStreak || 0;     // older saves: start the total from the streak
  if (a.lastLogin === today) return null;
  a.loginStreak = a.lastLogin === yesterday ? (a.loginStreak || 0) + 1 : 1;
  a.lastLogin = today; a.loginDays = (a.loginDays || 0) + 1;
  const reward = loginReward(a.loginStreak), gems = a.loginStreak % 7 === 0 ? 10 : 2;
  a.money += reward; a.earned += reward; a.gems = (a.gems || 0) + gems; dirty = true;
  let big = null;
  if (a.loginDays % BIG_EVERY === 0) {
    big = bigReward(a, a.loginDays / BIG_EVERY); a.gems += 50; big.gems = 50;
    a.money += big.cash; a.earned += big.cash;
    if (big.item) a.keep = [...(a.keep || []), big.item];
    if (!isAdmin(a)) setTimeout(() => feed(`🎉 ${a.name} เข้าเกมครบ ${a.loginDays} วัน ได้รางวัลใหญ่${big.item ? ` ${D.FURNITURE[big.item].icon}${D.FURNITURE[big.item].name}` : ''}!`), 2000);
  }
  setTimeout(() => a.ws && stat(a, 'loginDays', a.loginDays, true), 2500);
  return { streak: a.loginStreak, reward, gems, table: LOGIN_BONUS, days: a.loginDays, big, login: loginView(a) };
}
// achievements: each one has a cash reward by rarity, collected from the achievements page
const GEM_RATE = 500, GEM_DAY = 100;   // 💎 → ฿ exchange
const ACH_GEMS = [0, 5, 7, 10, 12, 15, 15, 20];   // achievements pay 💎 diamonds by rarity (no cash)
const LIFE_GOALS = new Set(['fish', 'harvest', 'cooked', 'treated', 'delivered', 'storyDone', 'garage', 'worth']);
function selectLifeGoal(a, id) {
  if (id !== '' && !LIFE_GOALS.has(id)) return;
  if ((a.lifeGoal || '') === id) return;
  a.lifeGoal = id;
  markMe(a);
}
function achClaim(a, id) {
  const got = a.achGot || [], todo = (a.ach || []).filter(x => !got.includes(x) && (id === 'all' || x === id));
  if (!todo.length) return toast(a, 'ไม่มีรางวัลให้รับ', '🏅', false);
  let gem = 0;
  for (const x of todo) { const ac = D.ACHIEVEMENTS.find(y => y.id === x); if (ac) gem += ac.g || ACH_GEMS[ac.r || 1]; }
  a.achGot = [...got, ...todo]; a.gems = (a.gems || 0) + gem; markMe(a); dirty = true;
  toast(a, `รับรางวัลความสำเร็จ ${todo.length} รายการ ได้ 💎${gem}`, '💎');
}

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
  if (zn?.alive?.delete(a.id)) zn.dead.add(a.id);   // logging off mid-wave does not count as surviving
  zn?.joined?.delete(a.id); ww?.joined?.delete(a.id); if (ww?.alive?.delete(a.id)) wwSendAll(); if (ww?.wolves?.has(a.id) && ww.wolf !== a.id) { ww.wolves.delete(a.id); wwSendAll(); }
  if (possSt.by.has(a.login)) { POSS.stop(possSt, a.login, possBook, now()); gdirty(); } a.pn = '';
  online.delete(a.id); a.lastOff = now(); if (a.specOn) { a.specOn = 0; specChanged(); }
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
  const air = !!(riding(a)?.fly || FLY.flying(a, isAdmin)), off = swim || air ? '' : STEPS.offSeat(D, a.x, a.y, x, y);   // 🪑 getting up from a seat on closed ground
  if (d > a.mvb + 0.05) { if (d > a.mvb + 1.5) sus(a, 'speed'); return place(a, a.x, a.y); }   // (small overshoots are phone lag: only clear jumps are counted)
  if (off === 'beside') { const n = standNear(areaId(a), a.x, a.y); if (n) { standUp(a); return place(a, n[0], n[1]); } }
  if ((swim ? !inPoolWater(x, y) : off !== 'out' && !(air ? STEPS.flyClear : STEPS.pathClear)(D, a.x, a.y, x, y) || !(FLY.flying(a, isAdmin)) && D.POOL.x0 && nearPool(x, y) && (!nearPool(a.x, a.y) || poolDeep(x, y) > poolDeep(a.x, a.y) + .05))) { if (!swim && d > (riding(a) ? 2.8 : 1.5)) sus(a, 'wall'); return place(a, a.x, a.y); }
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
  try { onMessage0(ws, raw); } catch (e) { logErr('msg', e, String(raw).slice(0, 120)); }
  const b = ws.acct; if (b && b.ledCtx) { ledSweep(b); b.ledCtx = null; }
  if (b && b.meDirty && !b.meNow) { b.meNow = 1; setImmediate(() => { b.meNow = 0; if (b.meDirty && b.ws?.readyState === 1) { b.meDirty = false; b.meQ = 0; meSend(b); } }); }   // answer a tap right away, not on the next tick (equip/buy felt slow)
}
function onMessage0(ws, raw) {
  let m; try { m = JSON.parse(raw); } catch { return; }
  if (!m || typeof m !== 'object') return;
  for (const k in m) if (typeof m[k] === 'string' && m[k] in Object.prototype && k !== 'text') return;   // 'constructor', '__proto__'… as an id would pass lookups like D.ITEMS[m.item] (free items, NaN money)
  const a = ws.acct;
  if (m.t === 'login') { if (!a) login(ws, m); return; }
  if (m.t === 'guest') { if (!a) guestLogin(ws); return; }
  if (!a || a.ws !== ws) return;
  if (a.guest) {
    if (m.t === 'p') return move(a, m);
    if (m.t === 'ping') return send(a, { t: 'pong', now: now() });
    if (m.t === 'act' && /^(door|exit|gate|haunt|hdoor|hexit|hpick|hrev)$/.test(ST[m.st]?.type || '')) return act(a, m);
    if (m.t === 'haunt') return hgOp(a, m);   // 🏚️ guests may play the haunted house too (free, no prize)
    if (['pn', 'look', 'info', 'homes', 'frecs', 'cal', 'spec', 'afk'].includes(m.t)) return;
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

// ------------------------------------------------------------------ bug reports (kept with the saves; admins read them in god mode)
let bugs = [], bugsDirty = false;
function bugFixed(b, txt) {   // 🛠️ a report is fixed: mark it done and mail the player who sent it (returns them, or null)
  b.done = 1; bugsDirty = true; dirty = true;
  const o = accounts.get(String(b.login || '').toLowerCase()) || [...accounts.values()].find(x => x.login === b.login || x.name === b.by); if (!o) return null;
  const text = cleanText(txt, 500) || `🛠️ บัคที่คุณแจ้งมา "${b.text.slice(0, 80)}${b.text.length > 80 ? '…' : ''}" ทีมงานแก้ไขเรียบร้อยแล้วครับ ขอบคุณมากที่ช่วยแจ้งนะครับ 🙏`;
  mailTrim(o.mail = [{ id: now() + '' + (mailSeq = (mailSeq + 1) % 1000), from: '🛠️ ทีมงาน Lifetown', text, t: now(), read: 0 }, ...(o.mail || [])]);
  markMe(o); send(o, { t: 'mail', list: o.mail }); if (o.ws) toast(o, '📬 จดหมายใหม่จากทีมงาน: บัคที่คุณแจ้งแก้แล้ว', '📬');
  return o;
}
function bugReport(a, m) {
  const text = cleanText(m.text, 600); if (text.length < 5) return toast(a, 'เขียนรายละเอียดอีกนิด (อย่างน้อย 5 ตัวอักษร)', '🐞', false);
  if (!cd(a, 'bug', 60000)) return;
  const area = D.areaAt(a.x, a.y);
  const img = String(m.img || '');
  if (img && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 70000)) return toast(a, 'รูปใหญ่เกินไปหรือไม่ใช่ไฟล์รูป', '📸', false);
  bugs.push({ t: now(), by: a.name, login: a.login, text, where: `${area?.name || area?.label || '?'} (${a.x.toFixed(1)}, ${a.y.toFixed(1)})`, ua: cleanText(m.ua, 160), st: cleanText(m.st, 300), build: BUILD, ...(img ? { img } : {}) });
  { let k = 0; for (let j = bugs.length - 1; j >= 0; j--) if (bugs[j].img && ++k > 20) delete bugs[j].img; }   // only the newest 20 screenshots are kept (they live in the saved meta)
  if (bugs.length > 300) { const i = bugs.findIndex(b => !b.rep); bugs.splice(i < 0 ? 0 : i, bugs.length - 300); }
  bugsDirty = true; dirty = true;
  console.log(`[bug] ${a.name}: ${text}`);
  for (const o of online.values()) if (isAdmin(o) && o !== a) toast(o, `🐞 แจ้งบัคใหม่จาก ${a.name}`, '🐞');
  toast(a, 'ส่งรายงานบัคแล้ว ขอบคุณมากที่ช่วยกันทำให้เกมดีขึ้น 🙏', '🐞');
}

// ------------------------------------------------------------------ 🔇 block · 🚩 report (players protect themselves without waiting for an admin)
function blockOp(a, m) {
  if (!cd(a, 'block', 800, true)) return;
  a.blk = a.blk || [];
  if (m.op === 'off') { const x = a.blk[+m.i]; if (!x) return; a.blk.splice(+m.i, 1); markMe(a); return toast(a, `เลิกบล็อก ${accounts.get(x.l)?.name || x.n} แล้ว`, '🔓'); }
  const o = playerById(+m.id); if (!o || o === a) return;
  if (isAdmin(o)) return toast(a, 'บล็อกแอดมินไม่ได้ ถ้ามีปัญหากด 🚩 รายงาน', '🚫', false);
  if (!SF.toggleBlock(a, o)) toast(a, `เลิกบล็อก ${o.name} แล้ว`, '🔓');
  else {
    if (a.trade && (a.trade.a === o || a.trade.b === o)) tradeClose(a.trade, 'ยกเลิกการแลกเปลี่ยน');
    toast(a, `🔇 บล็อก ${o.name} แล้ว · ไม่เห็นแชท ไม่ได้รับจดหมาย สาย หรือคำขอจากเขา และเขาล้วงกระเป๋า/ทำร้ายคุณไม่ได้ (เลิกบล็อกได้ที่ ⚙️ ตั้งค่า)`, '🔇');
  }
  markMe(a);
}
function reportPlayer(a, m) {
  const o = playerById(+m.id); if (!o || o === a) return;
  const why = cleanText(m.why, 200); if (why.length < 2) return toast(a, 'บอกเหตุผลสั้นๆ ด้วยนะ', '🚩', false);
  if (o.reps?.some(r => r.l === lk(a) && now() - r.t < 3600e3)) return toast(a, `รายงาน ${o.name} ไปแล้ว แอดมินจะตรวจสอบให้`, '🚩', false);
  if (!cd(a, 'report', 30000)) return;
  const _repOld = !a.created || now() - a.created >= 864e5, _repDupDev = (o.reps || []).some(r => { const p = accounts.get(r.l); return p && ((p.devs || []).some(d => (a.devs || []).includes(d)) || (p.ips || []).slice(-3).some(i => (a.ips || []).slice(-3).includes(i))); });   // same phone or same network = one reporter
  const R = _repOld && !_repDupDev ? SF.report(o, a, now(), isAdmin(o)) : { ok: true, muted: false };
  const said = (recentChat.get(lk(o)) || []).map(c => `"${c}"`).join(' · ') || '-', area = D.areaAt(o.x, o.y);
  bugs.push({ t: now(), by: a.name, login: a.login, rep: o.login, text: `🚩 รายงานผู้เล่น ${o.name} (ไอดี ${o.login}) · เหตุผล: ${why} · แชทล่าสุดของเขา: ${said}`, where: `${area?.name || area?.label || '?'} (${o.x.toFixed(1)}, ${o.y.toFixed(1)})`, build: BUILD });
  if (bugs.length > 300) { const i = bugs.findIndex(b => !b.rep); bugs.splice(i < 0 ? 0 : i, bugs.length - 300); }
  bugsDirty = true; dirty = true; markMe(o);
  console.log(`[report] ${a.name} -> ${o.name}: ${why}`);
  for (const x of online.values()) if (isMod(x) && x !== a) toast(x, `🚩 ${a.name} รายงาน ${o.name}: ${why}`, '🚩');
  if (R.muted) {   // 3 different people within an hour: chat and mail off for 30 minutes, no admin needed
    toast(o, '🔇 มีผู้เล่นหลายคนรายงานคุณ แชทและจดหมายถูกปิด 30 นาที', '🔇', false);
  }
  toast(a, `ส่งรายงาน ${o.name} ให้แอดมินแล้ว ขอบคุณที่ช่วยดูแลเมือง · ไม่อยากเจอเขาอีกกด 🔇 บล็อก`, '🚩');
}

// ------------------------------------------------------------------ 🛡️ helpers (ผู้ช่วยดูแล): read player reports, mute, kick. No money, saves or god mode.
const modReps = () => bugs.filter(b => b.rep).slice(-60).reverse().map(({ img, ua, st, build, ...b }) => b);
function modAct(a, m) {
  if (!isMod(a) || !cd(a, 'mod', 500, true)) return;
  if (m.op === 'reps') return send(a, { t: 'modreps', list: modReps() });
  if (m.op === 'done') { const b = bugs.find(x => x.rep && x.t === +m.bt && x.login === m.login); if (b) { b.done = 1; b.by2 = a.login; bugsDirty = true; dirty = true; } return send(a, { t: 'modreps', list: modReps() }); }
  const x = m.id != null ? playerById(+m.id) : accounts.get(String(m.login || '').toLowerCase()), bad = SF.modTarget(x, a, isMod);
  if (bad) return toast(a, bad, '🛡️', false);
  if ((m.op === 'kick' || m.op === 'mute' && +m.min > 0) && mayorMod(a) && !isAdmin(a) && !SF.isMod(a, mods) && SF.modSpam(mayor.ml = mayor.ml || [], now())) {
    mayor.modOff = 1; gdirty(); markMe(a); console.log(`[mod] mayor ${a.login} lost helper rights: too many kicks/mutes`);
    return toast(a, `เตะ/ปิดเสียงเกิน ${SF.MAYOR_MOD_MAX} ครั้งใน 1 ชั่วโมง สิทธิ์ผู้ช่วยดูแลของนายกถูกถอดแล้วจนจบวาระ`, '🛡️', false);
  }
  if (m.op === 'mute') {
    const min = SF.modMute(x, now(), m.min); x.sd = true; dirty = true;
    if (x.ws) toast(x, min ? `🔇 ทีมงานปิดแชทและจดหมายของคุณ ${min} นาที` : '🔊 ทีมงานเปิดแชทให้คุณแล้ว', '🔇', false);
    console.log(`[mod] ${a.login} mute ${x.login} ${min}m`);
    return toast(a, min ? `ปิดเสียง ${x.name} ${min} นาทีแล้ว` : `เปิดเสียง ${x.name} แล้ว`, '🔇');
  }
  if (m.op === 'kick') {   // out now + 10 minutes before they can log back in
    const why = cleanText(String(m.why || ''), 80);
    x.kickTo = now() + 10 * 60e3; x.sd = true; dirty = true;
    if (x.ws) { send(x, { t: 'kicked', msg: `ถูกทีมงานเตะออกจากเกม 10 นาที${why ? ' · เหตุผล: ' + why : ''}` }); try { x.ws.close(); } catch { } detach(x); }
    console.log(`[mod] ${a.login} kick ${x.login}: ${why}`);
    return toast(a, `เตะ ${x.name} ออก 10 นาทีแล้ว`, '👢');
  }
}

// 👑 God mode orders → server/town_god.js
// ------------------------------------------------------------------ start over: wipe the character's progress (keeps ID, PIN, name, phone number, looks)
function resetChar(a, m) {
  if ((a.loan || 0) > 0) return toast(a, 'ต้องชำระหนี้ธนาคารให้หมดก่อนรีเซ็ตตัวละคร', '🏦', false);
  if (a._pinBusy) return; a._pinBusy = true;
  PIN.checkPin(m.pin, a).then(ok => { a._pinBusy = false; if (!ok) return toast(a, 'PIN ไม่ถูกต้อง ยังไม่ได้รีเซ็ต', '🔒', false); if (a.ws) resetCharNow(a, m); })
    .catch(() => { a._pinBusy = false; });
}
function resetCharNow(a, m) {
  stallClose(a, true);
  if (a.trade) tradeClose(a.trade, `${a.name} รีเซ็ตตัวละคร`);
  if (a.call) endCall(a, 'วางสาย');
  standUp(a);
  for (const o of [...orders.values()]) { if (o.cust === a) cancelOrder(o, 'ลูกค้ารีเซ็ตตัวละคร'); else if (o.rider === a) { o.state = 'open'; o.rider = null; o.riderName = ''; } }
  if (a.house >= 0 && houses[a.house] === a) houses[a.house] = null;
  a.hown = null;
  if (a.rent && tenants[a.rent.idx] === a) tenants[a.rent.idx] = null;
  const keep = { v: VERSION, login: a.login, name: a.name, salt: a.salt, hash: a.hash, phone: a.phone, gender: a.gender, avatar: a.avatar, contacts: a.contacts, god: a.god, pic: a.pic, avp: a.avp, spic: a.spic, mail: a.mail,
    gsub: a.gsub, gmail: a.gmail, quick: a.quick, stok: a.stok, devs: a.devs, paidN: a.paidN, paidThb: a.paidThb, paidG: a.paidG, stBuy: a.stBuy, rnCard: a.rnCard || 0, pwa: a.pwa, refBy: a.refBy, santa: a.santa, yg: a.yg, card: a.card, vipT: a.vipT, tpassP: a.tpassP, tpassN: a.tpassN, loan: a.loan, yfreeEver: a.yfreeEver, apology1204: a.apology1204, auras: a.auras, aura: a.aura, stallThemes: a.stallThemes, stallTheme: a.stallTheme, gc: a.gc, wgs: a.wgs, wgo: a.wgo,
    look: { hair: 'brown', shirt: a.look?.shirt && D.SHIRTS.includes(a.look.shirt) ? a.look.shirt : 'white', pants: 'gray' } };
  keep.wardrobe = { hair: ['brown'], shirt: [keep.look.shirt], pants: ['gray'] };
  byPhone.delete(a.phone);
  const fresh = hydrate(keep);
  for (const k of SAVE_KEYS) a[k] = fresh[k];
  byPhone.set(a.phone, a);
  a.cd = {}; a.office = null; a.doc = null;
  Q.ensure(a);
  place(a, D.SPAWN.x, D.SPAWN.y, true); markMe(a); sendRoster(); wdAt = 0; dirty = true; a.sd = true;
  send(a, { t: 'reset' });
  toast(a, 'รีเซ็ตตัวละครแล้ว เริ่มต้นชีวิตใหม่ในเมือง! 🌱', '🌱');
}

// ------------------------------------------------------------------ simulation
let lastTick = now(), wdAt = 0, saveAt = 0, slowAt = 0, marketAt = 0, lastHour = hourNow();
// ⚽ the football ground: one shared ball → server/town_football.js
function tick() {
  stockTick(); passTick(); jailTick(now()); ghostTick(now());
  for (const a of online.values()) ledSweep(a, 'อื่นๆ');
  { let ch = false; for (const a of online.values()) { const v = castPub(a); if (v !== (a._fc || 0)) { a._fc = v; ch = true; } } if (ch) sendRoster(); }
  const t = now(), dt = Math.min(1, (t - lastTick) / 1000); lastTick = t;
  const h = hourNow();

  // events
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

  // closing time: buildings throw everybody out (houses and the hospital never close)
  const crossed = (x) => lastHour < x && h >= x || (lastHour > h && (x > lastHour || x <= h));
  for (const [kind, [open, close]] of Object.entries(D.HOURS)) if (close < 24 && crossed(close)) {
    for (const room of D.ROOMS.filter(r => r.rk === kind)) for (const a of online.values()) if (D.roomAt(a.x, a.y) === room && !nightPass(a) && !a.shf && !a.cook && !(isAdmin(a) && a.god?.doors)) { teleport(a, room.outside.x, room.outside.y); toast(a, `${room.label}ปิดทำการแล้ว (${hhmm(close)}) เปิดอีกครั้ง ${hhmm(open)}`, '🔒'); }
  }
  if (crossed(D.SHIFT.end)) feed('🏢 17:00 หมดเวลางานปกติ พนักงานที่ยังส่งเอกสารต่อได้ค่าโอที x1.25 ถึง 21:00');
  if (crossed(D.SHIFT.start - 0.5)) for (const a of online.values()) if (a.career === 'office') toast(a, 'อีก 30 นาทีเข้างาน (08:00) ไปรับงานส่งเอกสารที่บริษัทให้ทัน', '⏰');
  lastHour = h;

  const slow = t > slowAt; if (slow) slowAt = t + 1000;
  if (slow && possSt.by.size) for (const o of online.values()) if (possSt.by.has(o.login)) possSend(o);
  if (slow) { plotTick(); try { bigTick(t); } catch (e) { console.error('bigTick', e); } }
  if (slow && ev('rain')) for (const a of online.values()) ySprinkle(a, true);   // rain waters every garden
  const flu = ev('flu');
  for (const a of online.values()) {
    const indoors = !!D.roomAt(a.x, a.y);
    if (a.dogq) dogTick(a, t, dt);
    if (a.mis) misTick(a, t, dt);
    if (a.case && t > a.case.until) { a.case = null; a.detNext = t + DET.cd; markMe(a); toast(a, '⏰ หมดเวลา! คนร้ายหนีไปได้ คดีนี้ปิดไม่สำเร็จ', '🕵️', false); }
    if (a.cook) cookTick(a, t, dt);
    if (a.auc) aucTick(a, t);
    if (a.career === 'rider' || a.rival) rivalTick(a, t);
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
    if (OB.on(a)) { a.hunger = Math.max(a.hunger, 80); const k = OB.atKey(a, id => D.STATIONS.find(s => s.id === id)); if (k) obEv(a, k); }   // 🎓 no hunger drain while learning; 'reach the place' goals
    if (a.nx && !a.nx.dn.home && inOwnHome(a)) nxEv(a, 'home');   // 🪧 came home (yard or house)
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
  }
  if (slow) {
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
    for (const a of online.values()) if (a.stats) { const w = Math.round(worth(a)); if (WA.shouldTrack(a, w, D.ACHIEVEMENTS)) stat(a, 'worth', w, true); }
  }
  for (const [id, r] of reqs) if (t > r.exp) { reqs.delete(id); toast(r.from, r.kind === 'call' ? `${r.to.name} ไม่รับสาย` : `${r.to.name} ไม่ตอบรับ`, '⌛', false); }
  // bank interest
  if (slow && t % 30000 < 1000) for (const a of online.values()) if (a.bank > 0 || a.loan > 0) { accrue(a); markMe(a); }

  try { fbTick(t, dt); } catch (e) { console.error('fbTick', e); }
  // positions
  const ps = [];
  for (const a of online.values()) if (a.moved) { a.moved = false; ps.push([a.id, +a.x.toFixed(2), +a.y.toFixed(2), a.f]); }
    if (online.size) { botTick(t); npcTick(dt, ps); }
  {   // 📡 nearby moves every tick, far ones batched every 2 s (server/posnet.js)
    const hid = new Set([...online.values()].filter(hidden).map(a => a.id)), view = POSNET.frame(posSt, ps, t, hid), str = new Map();
    for (const o of online.values()) if (o.ws?.readyState === 1) { const sp = o.specOn && online.get(o.specOn), p = view(isAdmin(o) ? { id: o.id, all: 1 } : sp ? { id: o.id, x: sp.x, y: sp.y } : o); if (!p.length) continue; let j = str.get(p); if (!j) str.set(p, j = JSON.stringify({ t: 'ps', p })); o.ws.send(j); }
  }

  if (t > wdAt) { wdAt = t + 1000; wdDelta(t); }
  if (t > saveAt) { saveAt = t + 60000; save(); for (const o of [...online.values()]) if (o.guest && t - (o.lastPosT || o.loginAt || 0) > 10 * 60e3) try { o.ws?.close(); } catch {} }   // save every 60 s (was 15 s: whole town file rewritten 4×/min = disk load + hitches); paid orders save at once (saveAt = 0)
}

// ------------------------------------------------------------------ 🎟️ Town Pass (monthly season; free + premium track) and 🎁 the one-time starter pack offer
const passSeason = () => dayKey().slice(0, 7);
const passOn = () => now() >= D.PASS.from;   // 🎟️ the first season starts on 1 Dec
const passEnd = () => { const [y, m] = passSeason().split('-').map(Number); return Date.UTC(y, m, 1) - 7 * 3600e3; };
function passOf(a) { const s = passSeason(); if (a.tpass?.s !== s) a.tpass = { s, p: 0, f: [], g: [] }; return a.tpass; }
const passTier = a => Math.min(D.PASS.tiers, Math.floor(passOf(a).p / D.PASS.pts));
const passPrem = a => a.tpassP === passSeason() || a.tpassN === passSeason();
// 🎟️ bought in the last 3 days of a month: next month's premium comes with it (59 baht must never buy only a few hours)
const passNext = () => { const [y, m] = passSeason().split('-').map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; };
const passLate = () => passEnd() - now() < 3 * 864e5;
const passCanBuy = a => !passPrem(a) || passLate() && a.tpassN !== passNext();
const passView = a => { const P = passOf(a); return { t: 'tpass', s: P.s, p: P.p, f: P.f, g: P.g, prem: passPrem(a) ? 1 : 0, end: passEnd(), pts: D.PASS.pts, free: D.PASS.free, premR: D.PASS.prem, of: D.PASS.outfit[P.s] || '', ofG: D.PASS.ofGems, thb: D.PASS.thb, pay: payOn() ? 1 : 0, from: passOn() ? 0 : D.PASS.from }; };
function passPt(a) {
  if (!passOn()) return;
  const before = passTier(a); passOf(a).p++;
  const n = passTier(a); if (n <= before) return;
  toast(a, `🎟️ พาสเมืองขึ้นขั้น ${n}! กดรับรางวัลที่ปุ่ม 🎟️${passPrem(a) ? '' : ' (มีพาสพรีเมียมได้เพิ่มอีกช่อง)'}`, '🎟️');
  markMe(a);
}
function passGive(a, r) {
  const got = [];
  if (r.money) { earn(a, r.money, true, true); got.push(money(r.money)); }
  if (r.gems) { a.gems = (a.gems || 0) + r.gems; got.push(`💎${r.gems}`); }
  if (r.eggs) { addItem(a, 'petegg', r.eggs); got.push(`🥚 ไข่สัตว์เลี้ยง x${r.eggs}`); }
  if (r.outfit) {
    const of = D.PASS.outfit[passOf(a).s];
    if (of && D.OUTFITS[of] && !(a.outfits || []).includes(of)) { a.outfits = [...(a.outfits || []), of]; a.outfit = of; sendRoster(); got.push(`🎽 ${a.gender === 'f' && D.OUTFITS[of].nf || D.OUTFITS[of].name} (ใส่ให้แล้ว)`); }
    else { a.gems = (a.gems || 0) + D.PASS.ofGems; got.push(`💎${D.PASS.ofGems}`); }
  }
  return got.join(' ');
}
function passOp(a, m) {
  if (m.op === 'claim' && passOn()) {
    const P = passOf(a), n = Math.floor(+m.n), all = m.n === 'all', both = all && m.tr === 'a', tr = m.tr === 'g' ? 'g' : 'f';
    if (tr === 'g' && !passPrem(a)) return toast(a, 'ช่องนี้สำหรับพาสพรีเมียม ซื้อได้ที่ 💎 เติมเงิน', '🎟️', false);
    const list = all ? Array.from({ length: passTier(a) }, (_, i) => i + 1) : [n];
    const got = [];
    for (const tr1 of both ? passPrem(a) ? ['f', 'g'] : ['f'] : [tr]) for (const t of list) {   // 'a' = both rows at once
      if (!(t >= 1 && t <= passTier(a)) || P[tr1].includes(t)) continue;
      P[tr1].push(t); got.push(passGive(a, (tr1 === 'g' ? D.PASS.prem : D.PASS.free)[t - 1]));
    }
    if (!got.length) return toast(a, 'ยังไม่มีรางวัลให้รับในช่องนี้', '🎟️', false);
    a.sd = true; markMe(a); toast(a, got.length > 4 ? `รับรางวัลพาสเมืองแล้ว ${got.length} ชิ้น` : `🎟️ รับรางวัลพาสแล้ว: ${got.join(' · ')}`, '🎁');
  }
  send(a, passView(a));
}
function offerStarter(a, why) {
  if (!payOn() || a.stBuy || !a.ws || now() - (a.offT || 0) < 20 * 3600e3 || (a.offN || 0) >= 6) return;
  const pk = PAY.PACKS.find(p => p.kind === 'starter'); if (!pk) return;
  a.offT = now(); a.offN = (a.offN || 0) + 1; a.sd = true;
  setTimeout(() => { if (a.ws && !a.stBuy) send(a, { t: 'offer', why, pk }); }, 2500);   // after the level-up toast
}

// ------------------------------------------------------------------ 💎 real-money top-up (PromptPay QR + slip check by Slip2Go, see pay.js)
let paidSlips = [];   // transRefs of paid orders that payPrune dropped (so an old slip is still known as used)
let payOrders = {};   // ref -> { ref, l, n, pack, gems, thb, m, t, st: new|paid|review|exp|void, why, bonus, slip, qr, tries, paidT, by }
const PAY_OPEN = 6;   // at most this many unpaid orders per player in 15 minutes
const PAY_TTL = 24 * 3600e3;
function payMine(a) { const l = lk(a); return Object.values(payOrders).filter(o => o.l === l && o.st !== 'exp').sort((x, y) => y.t - x.t).slice(0, 10).map(o => ({ ref: o.ref, pack: o.pack, gems: o.gems, bonus: o.bonus || 0, thb: o.thb, m: o.m, t: o.t, st: o.st, why: o.st === 'review' ? o.why || '' : '', ...(o.st === 'new' && o.m === 'slip' ? { qr: PAY.promptPayQR(o.thb) } : {}), ...(o.st === 'new' && o.m !== 'slip' && o.url ? { url: o.url } : {}) })); }
const payMethods = () => MONEY.payMethodsOf(PAY.ON, PADDLE.ON);
function payView(a) {
  return { t: 'pay', on: payOn() ? 1 : 0, pv: payPv() ? 1 : 0, sb: PADDLE.ON && PADDLE.SANDBOX ? 1 : 0, packs: PAY.PACKS, first: a.paidG ? 0 : 1, bonus: PAY.FIRST_BONUS, methods: payMethods(), banks: {}, my: payMine(a), gems: a.gems || 0,
    vipT: a.vipT || 0, stBuy: a.stBuy ? 1 : 0, tpOn: passOn() ? 1 : 0, prem: passCanBuy(a) ? 0 : 1, pLate: passLate() ? 1 : 0, hasAngel: (a.outfits || []).includes('angel') ? 1 : 0, paid: a.paidThb || 0, vip: VIP.TIERS, vm: { ...VIP.monthOf(a, now()), need: VIP.MONTH.map(x => x && x.thb), gems: VIP.MONTH.map(x => x && x.gems) }, rnD: VIP.RENEW_DAYS, rnG: VIP.RENEW_GEMS, to: PAY.NAME, pp: PAY.ppShow() };
}
function payOp(a, m) {
  if (m.op === 'view') return send(a, payView(a));
  if (m.op === 'check' || m.op === 'slip') {
    const o = payOrders[String(m.ref || '')]; if (!o || o.l !== lk(a)) return send(a, payView(a));
    if (o.st === 'paid') { send(a, payView(a)); return toast(a, 'รายการนี้สำเร็จแล้ว ของเข้าบัญชีเรียบร้อย ดูรายละเอียดในจดหมาย ✉️', '💎'); }
    if (m.op === 'check') { if (o.m !== 'slip' && o.st === 'new') return cardVerify(o.ref, 'player').then(() => send(a, payView(a))); return send(a, payView(a)); }
    if (o.m !== 'slip') return;
    const qr = String(m.qr || '').trim();
    if (!/^[\x20-\x7e]{20,400}$/.test(qr)) return toast(a, 'อ่าน QR บนสลิปไม่ได้ ลองใช้รูปสลิปเต็มๆ ที่บันทึกจากแอปธนาคาร', '📷', false);
    if (o.st !== 'new' && o.st !== 'review') return toast(a, 'รายการนี้ปิดไปแล้ว กดชำระใหม่อีกครั้ง', '⏳', false);
    if ((o.tries || 0) >= 8) return toast(a, 'ส่งสลิปหลายครั้งเกินไป แจ้งแอดมินพร้อมเลขรายการ #' + o.ref, '⚠️', false);
    o.tries = (o.tries || 0) + 1; o.qr = qr; gdirty();
    toast(a, 'กำลังตรวจสลิป…', '🔎');
    return payVerify(o.ref, 'player').then(() => {
      send(a, payView(a)); const x = payOrders[o.ref];
      if (x?.st !== 'paid') toast(a, (x?.why || 'ตรวจสลิปไม่ผ่าน') + (x?.st === 'review' ? ' · แอดมินจะตรวจให้' : ''), '⚠️', false);
    });
  }
  if (m.op !== 'buy') return;
  const how = m.m === 'paddle' ? 'paddle' : 'slip';
  if (!payMethods()[how]) return toast(a, payOn() ? 'ช่องทางนี้ยังไม่เปิด เลือกช่องทางอื่น' : 'ระบบเติมเงินยังไม่เปิดให้บริการ', '💎', false);
  const pk = PAY.PACKS.find(p => p.id === m.pack);
  if (!pk) return toast(a, 'เลือกแพ็กก่อน', '💎', false);
  const g = m.to ? byPhone.get(String(m.to)) : null;   // 🎁 gift to a friend in my contacts
  if (m.to && (!g || g === a || !(a.contacts || []).some(c => c.p === g.phone))) return toast(a, 'ส่งของขวัญได้เฉพาะเพื่อนในรายชื่อโทรศัพท์', '🎁', false);
  if (pk.kind === 'starter' && (g || a.stBuy)) return toast(a, g ? 'แพ็กมือใหม่ซื้อให้เพื่อนไม่ได้' : 'คุณซื้อแพ็กมือใหม่ไปแล้ว (ซื้อได้ครั้งเดียว)', '🎁', false);
  if (pk.kind === 'pass' && !passOn()) return toast(a, 'พาสเมืองเริ่ม 1 ธ.ค. นี้ รอซื้อวันนั้นนะ', '🎟️', false);
  if (!g && pk.kind === 'pass' && !passCanBuy(a)) return toast(a, passLate() ? 'คุณมีพาสเมืองเดือนนี้และเดือนหน้าแล้ว' : 'คุณมีพาสเมืองเดือนนี้แล้ว', '🎟️', false);
  if (!g && pk.kind === 'outfit' && (a.outfits || []).includes(pk.of)) return toast(a, 'คุณมีชุดนี้แล้ว', '👗', false);
  const l = lk(a), t = now(), to = g ? lk(g) : undefined;
  const same = Object.values(payOrders).find(o => o.l === l && o.st === 'new' && o.pack === pk.id && o.to === to && o.m === how && t - o.t < 30 * 60e3 && (how === 'slip' || o.url));
  if (same) { send(a, payView(a)); return send(a, how !== 'slip' ? { t: 'payredir', url: same.url } : { t: 'payqr', ref: same.ref }); }   // reuse the open order of the same pack
  if (Object.values(payOrders).filter(o => o.l === l && o.st === 'new' && t - o.t < 15 * 60e3).length >= PAY_OPEN) return toast(a, 'มีรายการที่ยังไม่จ่ายหลายรายการแล้ว รอสักครู่ค่อยลองใหม่', '⏳', false);
  let ref; do ref = PAY.newRef(); while (payOrders[ref]);
  payOrders[ref] = { ref, l, n: a.name, pack: pk.id, gems: pk.gems, thb: pk.thb, m: how, t, st: 'new', ...(g ? { to, tn: g.name } : {}) };
  payPrune(); gdirty();
  if (how === 'slip') { send(a, payView(a)); return send(a, { t: 'payqr', ref }); }
  const o = payOrders[ref];   // 💳 Paddle: make a transaction, send the player to /pay (Paddle overlay); back to /?paid=<ref>
  PADDLE.createTxn(ref, pk.thb, (pk.name || `💎${pk.gems}`) + ' · Lifetown', PAY.BASE ? PAY.BASE + '/pay?ref=' + ref : '').then(r => {
    if (!r.ok) { o.st = 'void'; o.why = r.why; gdirty(); console.log('paddle txn fail', ref, r.why); send(a, payView(a)); return toast(a, 'เปิดหน้าชำระเงินไม่สำเร็จ ลองใหม่ หรือใช้ช่องทางอื่น', '💳', false); }
    o.bid = r.id; o.url = r.url; gdirty(); send(a, payView(a)); send(a, { t: 'payredir', url: r.url });
  });
}
// 💳 ask Paddle (or Beam, old orders) whether this order was paid (return link, webhook, poll, admin) -> credit once
async function cardVerify(ref, src) {
  const o = payOrders[ref]; if (!o || o.m !== 'beam' && o.m !== 'paddle' || o.st !== 'new' && o.st !== 'review' || o.busy || !o.bid) return;
  o.busy = 1;
  try {
    const r = await (o.m === 'paddle' ? PADDLE.checkTxn(o) : BEAM.checkLink(o));
    if (payOrders[ref] !== o || o.st === 'paid' || o.st === 'void') return;
    if (r.st === 'paid') { o.slip = o.m + ':' + o.bid; return payCredit(o, o.m); }
    if (r.st === 'dead' && o.st === 'new') { o.st = 'exp'; gdirty(); return; }
    if (r.st === 'bad' && o.st === 'new') { o.st = 'review'; o.why = r.why; gdirty(); console.log(o.m + ' review', ref, src, r.why); return; }
    if (r.why && src !== 'poll') console.log(o.m + ' check', ref, src, r.why);
  } finally { delete o.busy; }
}
let beamTick = 0;
setInterval(() => {   // 💳 webhooks can be lost: look at open card orders every minute for 2 h, then every 10 min until they expire
  if (!BEAM.ON && !PADDLE.ON) return; beamTick++; const t = now();
  const open = Object.values(payOrders).filter(o => (o.m === 'beam' ? BEAM.ON : o.m === 'paddle' && PADDLE.ON) && o.st === 'new' && o.bid && (t - o.t < 2 * 3600e3 || beamTick % 10 === 0)).slice(0, 30);
  (async () => { for (const o of open) await cardVerify(o.ref, 'poll'); })().catch(e => console.error('beamPoll', e));
}, 60e3).unref?.();
const slipBusy = new Set();
async function payVerify(ref, src) {
  if (payOrders[ref]?.m === 'beam' || payOrders[ref]?.m === 'paddle') return cardVerify(ref, src);
  const o = payOrders[ref]; if (!o || o.st === 'paid' || o.st === 'void' || o.busy || o.m !== 'slip' || !o.qr) return;
  if (slipBusy.has(o.qr)) return;
  o.busy = 1; slipBusy.add(o.qr);
  try {
    const r = await PAY.checkSlip(o.qr);
    if (payOrders[ref] !== o || o.st === 'paid') return;
    if (!r.ok) { o.why = r.why; if (!r.retry && !r.bad) o.st = 'review'; o.code = r.code; gdirty(); console.log('pay slip', ref, src, r.code, r.why, r.raw ? JSON.stringify(r.raw).slice(0, 400) : ''); return; }
    const used = Object.values(payOrders).find(x => x !== o && x.slip === r.transRef && x.st !== 'void') || paidSlips.includes(r.transRef);
    o.code = r.code;
    if (used) { o.why = 'สลิปนี้เคยใช้กับรายการอื่นแล้ว'; gdirty(); return; }
    if (r.dup && Object.values(payOrders).some(x => x.st === 'paid' && x.slip === r.transRef)) { o.why = 'สลิปนี้เคยใช้เติมไปแล้ว'; gdirty(); return; }
    if (r.dup) console.log('pay slip dup but unused here, continuing', ref, r.transRef);   // Slip2Go remembered our own earlier check
    if (r.amount + 0.001 < o.thb) { o.why = `ยอดในสลิป ฿${r.amount} ไม่ถึงราคา ฿${o.thb}`; o.st = 'review'; o.slip = r.transRef; gdirty(); return; }
    if (!r.when || r.when < o.t - 10 * 60e3) { o.why = r.when ? 'สลิปนี้โอนก่อนกดสั่งซื้อ' : 'อ่านเวลาในสลิปไม่ได้'; o.st = 'review'; o.slip = r.transRef; o.paidAmt = r.amount; gdirty(); console.log('pay slip time', ref, r.when); return; }   // real money: an admin checks it (was a dead end for the player)
    o.slip = r.transRef; o.paidAmt = r.amount;
    if (r.recvOk !== true) { o.st = 'review'; o.why = r.recvOk === false ? 'ชื่อผู้รับเงินในสลิปไม่ตรงกับบัญชีของเกม' : 'รอแอดมินตรวจชื่อผู้รับในสลิป (ยังไม่ได้ตั้ง SLIP_RECEIVER)'; gdirty(); console.log('pay slip review', ref, o.why, JSON.stringify(r.raw?.data?.receiver || {}).slice(0, 300)); return; }
    payCredit(o, 'slip');
  } finally { delete o.busy; slipBusy.delete(o.qr); }
}
function payCredit(o, by) {
  const x = accounts.get(o.to || o.l), b = accounts.get(o.l) || x; if (!x) { o.st = 'review'; o.why = 'ไม่พบบัญชีผู้เล่น'; gdirty(); return; }
  const pk = PAY.PACKS.find(p => p.id === o.pack) || {};
  let got;
  const rb = !o.to && (pk.kind === 'card' || pk.kind === 'title') ? VIP.renewBonus(pk.kind === 'card' ? x.card?.until || 0 : x.vipT || 0, now()) : 0;   // 🔁 renewed in the last 3 days
  if (pk.kind === 'card') {                  // 💳 monthly card: 30 more days (stacks) + 💎100 now; the daily 💎20 is claimed in game
    x.card = { until: Math.max(now(), x.card?.until || 0) + pk.days * 864e5, last: x.card?.last || '' }; x.gems = (x.gems || 0) + pk.gems; o.bonus = 0; o.gave = { gems: pk.gems, card: pk.days * 864e5 };
    got = `บัตรรายเดือน 30 วัน + 💎${pk.gems} ทันที · กดรับ 💎${pk.daily} ทุกวันได้ถึง ${new Date(x.card.until + 7 * 3600e3).toISOString().slice(0, 10)}`;
  } else if (pk.kind === 'pass') {           // 🎟️ this month's premium track (already had it → diamonds instead)
    o.bonus = 0;
    if (!passCanBuy(x)) { x.gems = (x.gems || 0) + D.PASS.refund; o.gave = { gems: D.PASS.refund }; got = `💎${D.PASS.refund} (มีพาสเมืองอยู่แล้ว)`; }
    else {
      const late = passLate(), had = passPrem(x); o.gave = {};
      if (!had) { x.tpassP = passSeason(); o.gave.pass = x.tpassP; }
      if (late) { x.tpassN = passNext(); o.gave.next = x.tpassN; }
      got = had ? `พาสเมืองพรีเมียมเดือนหน้า (${x.tpassN})` : `พาสเมืองพรีเมียมเดือนนี้${late ? ` + เดือนหน้า (${x.tpassN}) ฟรี เพราะซื้อช่วง 3 วันสุดท้ายของเดือน` : ''} (รับรางวัลย้อนหลังได้ทุกขั้นที่ปุ่ม 🎟️)`;
    }
  } else if (pk.kind === 'rename') {         // ✏️ rename card: one free rename, kept until used
    o.bonus = 0; x.rnCard = (x.rnCard || 0) + 1; o.gave = { rn: 1 }; got = 'บัตรเปลี่ยนชื่อ 1 ใบ (กด ✏️ แก้ไขชื่อ ในโปรไฟล์ ใช้ได้ฟรี)';
  } else if (pk.kind === 'starter') {        // 🎁 one-time starter pack
    o.bonus = 0; x.stBuy = 1; x.gems = (x.gems || 0) + pk.gems; addItem(x, 'petegg', pk.eggs); o.gave = { gems: pk.gems, eggs: pk.eggs, st: 1 };
    got = `💎${pk.gems} + 🥚 ไข่สัตว์เลี้ยง x${pk.eggs} (เปิดไข่ได้ในกระเป๋า 🎒)`;
  } else if (pk.kind === 'title') {                 // supporter title: +30 days (stacks), switched on right away
    const T = D.PAY_TITLE; x.vipT = Math.max(now(), x.vipT || 0) + T.days * 86400e3; x.title = T.id; o.bonus = 0; o.gave = { vip: T.days * 86400e3 };
    got = `ฉายาพิเศษ «${T.title}» ใช้ได้ถึง ${new Date(x.vipT + 7 * 3600e3).toISOString().slice(0, 10)} (ใส่ให้แล้ว เปลี่ยนได้ที่ 🏅 ฉายา)`;
  } else if (pk.kind === 'outfit') {         // angel / fairy outfit by gender; if they already had it, refund as diamonds
    const OF = D.OUTFITS[pk.of], nm = x.gender === 'f' && OF.nf ? OF.nf : OF.name; o.bonus = 0;
    if ((x.outfits || []).includes(pk.of)) { x.gems = (x.gems || 0) + 300; o.gave = { gems: 300 }; got = `คุณมี${nm}อยู่แล้ว จึงเปลี่ยนเป็น 💎300 ให้แทน`; }
    else { x.outfits = [...(x.outfits || []), pk.of]; x.outfit = pk.of; o.gave = { of: pk.of }; got = `${nm} (ใส่ให้แล้ว ถอด/ใส่ได้ที่ ⚙️ ตั้งค่า)`; }
  } else {
    o.bonus = o.to || x.paidG ? 0 : Math.round(o.gems * PAY.FIRST_BONUS); if (!o.to) x.paidG = 1;
    x.gems = (x.gems || 0) + o.gems + o.bonus; o.gave = { gems: o.gems + o.bonus, fb: o.bonus ? 1 : 0 }; got = `💎${o.gems}${o.bonus ? ` + โบนัสเติมครั้งแรก 💎${o.bonus}` : ''}`;
  }
  if (rb) { x.gems = (x.gems || 0) + rb; o.gave.gems = (o.gave.gems || 0) + rb; got += ` + โบนัสต่ออายุ 💎${rb}`; }
  b.paidN = (b.paidN || 0) + 1; b.paidThb = (b.paidThb || 0) + o.thb; VIP.addMonth(b, o.thb, now());
  o.st = 'paid'; o.paidT = now(); o.by = by; delete o.why; x.sd = b.sd = true; dirty = true; saveAt = 0; gdirty();
  console.log('pay credited', o.ref, o.l, o.to || '', o.pack, o.thb, by);
  if (o.to) {
    sysMail(x, `🎁 คุณได้รับของขวัญจาก ${b.name}!\n\nได้รับ ${got}\n\nอย่าลืมขอบคุณเพื่อนนะ 💖`);
    sysMail(b, `🎁 ส่งของขวัญสำเร็จ!\n\n${o.tn || x.name} ได้รับ ${got.replace(/ \(ใส่ให้แล้ว.*\)$/, '')}\nยอดชำระ ฿${o.thb} · รายการ ${o.ref}\n\nขอบคุณที่สนับสนุนเมืองของเรานะ 💖`);
  } else sysMail(x, `💖 ชำระเงินสำเร็จ!\n\nได้รับ ${got}\nยอดชำระ ฿${o.thb} · รายการ ${o.ref}\n\nขอบคุณที่สนับสนุนเมืองของเรานะ 💖${x.gsub ? '' : '\n\n🔑 แนะนำ: ผูกบัญชี Google ที่ ⚙️ ตั้งค่า กันคนเดา PIN และเข้าเกมได้แม้ลืม PIN'}`);
  vipGive(b, true);
  { const mg = VIP.monthGrant(b, now()); if (mg) { const lv = VIP.lvOf(b.paidThb); sysMail(b, `✨ บัตร VIP ${lv} ของคุณเรืองแสงเดือนนี้แล้ว!\n\nเติมเดือนนี้ครบ ฿${VIP.MONTH[lv].thb} ได้รับ 💎${mg}\nบัตรบนป้ายชื่อและในแชทจะวิบวับถึงสิ้นเดือน`); if (b.ws) toast(b, `✨ บัตร VIP เรืองแสงเดือนนี้! +💎${mg}`, '💳'); } }
  for (const y of new Set([x, b])) if (y.ws) { markMe(y); sendRoster(); send(y, payView(y)); }
}
// 👑 reached a new VIP tier: 💎 by mail + tell the town (loud only on a real payment, not the login catch-up)
function vipGive(a, loud) {
  const got = VIP.grant(a); if (!got.length) return; a.sd = true; dirty = true;
  const lv = got[got.length - 1].lv, g = got.reduce((s, t) => s + t.gems, 0), nx = VIP.next(a.paidThb);
  sysMail(a, `👑 ยินดีด้วย! คุณขึ้นเป็น VIP ${lv}\n\nได้รับ 💎${g} แล้ว · มีป้าย 👑${lv} ข้างชื่อให้ทุกคนเห็น${nx ? `\nเติมสะสมอีก ฿${nx.thb - (a.paidThb || 0)} ขึ้น VIP ${nx.lv} รับ 💎${nx.gems}` : '\nคุณคือ VIP สูงสุดของเมือง 🏆'}`);
  if (loud) { feed(`👑 ${a.name} ขึ้นเป็น VIP ${lv} ของเมือง Lifetown! ขอบคุณที่สนับสนุนเมือง 💖`); if (a.ws) toast(a, `👑 ขึ้น VIP ${lv}! ได้ 💎${g}`, '👑'); }
}
// ↩️ take back what an order gave (a test payment, a refund or a chargeback) and mark it void; unpaid orders are just cancelled
function payRevoke(o, by) {
  if (o.st !== 'paid') { o.st = 'void'; o.by = by; o.why = 'ยกเลิกโดยแอดมิน'; gdirty(); return 'ยกเลิกรายการแล้ว'; }
  const x = accounts.get(o.to || o.l), b = accounts.get(o.l) || x, pk = PAY.PACKS.find(p => p.id === o.pack) || {};
  const gave = o.gave || (pk.kind === 'title' ? { vip: D.PAY_TITLE.days * 86400e3 } : pk.kind === 'outfit' ? { of: pk.of } : { gems: (o.gems || 0) + (o.bonus || 0), fb: o.bonus ? 1 : 0 });
  let what = '';
  if (x) {
    if (gave.card && x.card) { x.card.until = Math.max(0, x.card.until - gave.card); what = 'บัตรรายเดือน 30 วัน + '; }
    if (gave.vip) { x.vipT = Math.max(0, (x.vipT || 0) - gave.vip); if (x.vipT <= now()) { x.vipT = 0; if (x.title === D.PAY_TITLE.id) x.title = ''; } what = 'ฉายาผู้สนับสนุน 30 วัน'; }
    if (gave.pass && x.tpassP === gave.pass) { x.tpassP = ''; what = 'พาสเมืองพรีเมียม'; }
    if (gave.next && x.tpassN === gave.next) { x.tpassN = ''; what = (what ? what + ' + ' : '') + 'พาสเดือนหน้า'; }
    if (gave.rn) { x.rnCard = Math.max(0, (x.rnCard || 0) - gave.rn); what = 'บัตรเปลี่ยนชื่อ + '; }
    if (gave.st) { x.stBuy = 0; if (gave.eggs) addItem(x, 'petegg', -Math.min(gave.eggs, x.inv?.petegg || 0)); what = 'แพ็กมือใหม่ + '; }
    if (gave.of) { x.outfits = (x.outfits || []).filter(i => i !== gave.of); if (x.outfit === gave.of) x.outfit = ''; what = 'ชุดเทวดา/นางฟ้า'; }
    if (gave.gems) { const had = x.gems || 0; x.gems = Math.max(0, had - gave.gems); if (gave.fb) x.paidG = 0; what = `💎${gave.gems}` + (had < gave.gems ? ` (มีเหลือ 💎${had} จึงหักได้เท่านั้น)` : ''); }
    if (b) { b.paidN = Math.max(0, (b.paidN || 0) - 1); b.paidThb = Math.max(0, (b.paidThb || 0) - o.thb); if (b.paidM && b.paidM.k === VIP.monthKey(o.paidT || 0)) VIP.addMonth(b, -o.thb, o.paidT); const dg = VIP.drop(b); if (dg) what += ` + รางวัล VIP 💎${dg}`; b.sd = true; } x.sd = true; dirty = true;
    sysMail(x, `ℹ️ รายการเติมเงิน ${o.ref} ถูกยกเลิก\n\nรายการนี้ไม่ได้มีการชำระเงินจริง (เช่น จ่ายในโหมดทดสอบ) ระบบจึงดึง ${what} คืน\nถ้าคิดว่าผิดพลาด แจ้งแอดมินพร้อมเลขรายการได้เลย`);
    if (x.ws) { markMe(x); sendRoster(); send(x, payView(x)); }
  }
  o.st = 'void'; o.voidT = now(); o.by = by; o.why = 'ดึงของคืนแล้ว: ' + (what || '-'); gdirty();
  console.log('pay revoked', o.ref, o.l, o.pack, by);
  return `ดึงคืนแล้ว: ${what || '-'}`;
}
function payPrune() {
  const t = now(), all = Object.values(payOrders);
  for (const o of all) if (o.st === 'new' && t - o.t > PAY_TTL) o.st = 'exp';
  if (all.length > 3000) for (const o of all.sort((x, y) => x.t - y.t).slice(0, all.length - 3000)) if (o.st !== 'review') { if (o.st === 'paid' && o.slip) paidSlips.push(o.slip); delete payOrders[o.ref]; }
  if (paidSlips.length > 50000) paidSlips = paidSlips.slice(-50000);
}
function payAdminView() {
  const all = Object.values(payOrders).sort((x, y) => y.t - x.t), paid = all.filter(o => o.st === 'paid'), d = dayKey();
  const sum = l => l.reduce((s, o) => s + o.thb, 0), today = paid.filter(o => new Date(o.paidT + 7 * 3600e3).toISOString().slice(0, 10) === d);
  return { t: 'payadmin', on: payOn() ? 1 : 0, beam: PADDLE.ON ? (PADDLE.SANDBOX ? 2 : 1) : 0, sb: 0, sk: PAY.SK ? 1 : 0, pp: PAY.ppShow(), to: PAY.NAME, recv: PAY.RECV ? 1 : 0, total: sum(paid), n: paid.length, today: sum(today), todayN: today.length,
    ...(() => { const N = 30, d0 = dayNum() - N + 1, days = Array(N).fill(0); let month = 0; for (const o of paid) { const i = dayNum(o.paidT || o.t) - d0; if (i >= 0 && i < N) days[i] += o.thb; if (new Date((o.paidT || o.t) + 7 * 3600e3).toISOString().slice(0, 7) === d.slice(0, 7)) month += o.thb; } return { d0, days, month }; })(),
    review: all.filter(o => o.st === 'review').length, list: all.filter((o, i) => o.st !== 'exp' && (o.st === 'review' || i < 300)).map(({ busy, ...o }) => o) };
}
// ------------------------------------------------------------------ http
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.webp': 'image/webp', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8' };
const STATIC = Object.assign(new Map(), { bytes: 0 }), STA = require('./static');
// 🔒 copy protection: only our own site may use the game server (the socket) and embed its files (no hotlinking from a copied site).
// Requests without an Origin/Referer (apps, link previews, health checks) are let through. More hosts: ALLOW_HOSTS=a.com,b.com
const OK_HOSTS = new Set(['newlifetownth.fly.dev', 'lifetown.asia', 'www.lifetown.asia', 'localhost', '127.0.0.1', ...String(process.env.ALLOW_HOSTS || '').split(',').map(h => h.trim().toLowerCase()).filter(Boolean)]);
const okHost = u => { if (!u) return true; try { return OK_HOSTS.has(new URL(u).hostname.toLowerCase()); } catch { return false; } };
const server = http.createServer((req, res) => {
  let url; try { url = decodeURIComponent((req.url || '/').split('?')[0]); } catch { res.writeHead(400); return res.end('bad url'); }
  if (/^\/(assets\/|game\.js|style\.css)/.test(url) && !okHost(req.headers.referer)) { res.writeHead(403); return res.end(); }
  if (url === '/healthz') { res.writeHead(200); return res.end('ok'); }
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
      if (bugs.length > 300) { const i = bugs.findIndex(b => !b.rep); bugs.splice(i < 0 ? 0 : i, bugs.length - 300); }
      bugsDirty = true; dirty = true; console.log('[loginhelp]', r.kind, r.id || '-');
      for (const o of online.values()) if (isAdmin(o)) toast(o, '🆘 มีคนขอความช่วยเหลือจากหน้าล็อกอิน', '🆘');
      out(200, { ok: 1 });
    });
    return;
  }
  if (url === '/api/gcfg') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ gid: GOOGLE_ID, tts: process.env.ELEVENLABS_API_KEY ? 1 : 0 })); }
  if (url === '/api/status') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ online: [...online.values()].filter(o => !isAdmin(o)).length })); }   // login screen: how many real players are in town
  const file = path.normalize(path.join(PUBLIC, url === '/' ? 'index.html' : url));
  if (file !== PUBLIC && !file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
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
  const hit = STATIC.get(file); if (hit) return send1(hit);
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    buf = STA.parts(file, buf, n => fs.readFileSync(path.join(path.dirname(file), n), 'utf8'));   // 🧩 parts of game.js and style.css put back in place (server/static.js)
    if (ADS_HEAD && ADS_PAGES.test(path.basename(file))) buf = Buffer.from(buf.toString('utf8').replace('</head>', ADS_HEAD + '</head>'));   // AdSense code in the page head (site check)
    STA.entry(file, buf, f => { if (!STATIC.has(file) && STA.keep(buf, STATIC.bytes)) { STATIC.set(file, f); STATIC.bytes += buf.length + 2 * (f.gz?.length || 0); } send1(f); });   // gzip off the main thread; big files not kept in RAM (server/static.js)
  });
});
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 131072, verifyClient: ({ origin, req }) => origin ? okHost(origin) : /^(::ffff:)?(127\.0\.0\.1|::1)$/.test(req?.socket?.remoteAddress || '') });
const wsPerIp = new Map();
wss.on('connection', (ws, req) => {
  ws.ip = String(req.headers['fly-client-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const _cn = (wsPerIp.get(ws.ip) || 0) + 1;
  if (_cn > 10 && !/^(::ffff:)?(127\.0\.0\.1|::1)$/.test(ws.ip)) { try { ws.close(1008, 'too many connections'); } catch {} return; }   // (not for this machine itself: the load-test bots)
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
  for (const a of accounts.values()) { stallClose(a, true); shiftEnd(a); }   // (a shift cut short by an update is still paid)
  for (const a of accounts.values()) if (a.cook) { const r = D.RECIPES.find(x => x.id === a.cook.rid); if (r) for (const [k, q] of Object.entries(r.in)) addItem(a, k, q * (a.cook.n || 1)); a.cook = null; a.sd = true; }
  await save(true); await store.close(); process.exit(0);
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

// ------------------------------------------------------------------ 🗄️ daily backup (7 days kept) + restoring one player
let bkDay = '', rsUndo = {};
async function dailyBackup(boot) {
  const d = dayKey(); if (bkDay === d) return;
  if (!boot && new Date(now() + 7 * 3600e3).getUTCHours() < 4) return;   // the daily copy is taken after 04:00 Thai time (quiet), or on boot if today's is missing
  try {
    if (await store.hasBackup(d)) { bkDay = d; return; }
    const rows = [...accounts.values()].map(recOf).concat([metaRec()]);
    const size = await store.backup(d, rows); bkDay = d;
    console.log(`[backup] ${d}: ${rows.length} records, ${(size / 1e6).toFixed(1)} MB`);
  } catch (e) { console.error('backup failed:', e.message); }
}
async function adminGangRestore(a, text) {   // admin chat: "/restoregang <gang name>" brings a disbanded gang back (30-day list first, then the daily backups, newest first)
  const name = text.replace(/^\/restoregang\s*/, '').trim(), key = nameKey(name); if (!key) return toast(a, 'ใช้: /restoregang <ชื่อแก๊ง>', '🗄️', false);
  if ([...gangs.values()].some(g => nameKey(g.name) === key)) return toast(a, `แก๊ง ${name} ยังอยู่ (หรือมีแก๊งชื่อนี้แล้ว)`, '🗄️', false);
  toast(a, `🔎 กำลังค้นแก๊ง ${name} ในข้อมูลสำรอง… รอสักครู่`, '🗄️');
  const live = new Set([...gangs.values()].map(g => nameKey(g.name))), gone = new Set(), hit = g => g && (nameKey(g.name) === key || g.id === name || nameKey(g.name).includes(key));
  let old = [...gangsGone].reverse().find(hit), from = 'รายการแก๊งที่ถูกยุบ';
  try { if (!old) for (const b of await store.listBackups()) { const rows = await store.readBackup(b.day); const gs = rows?.find(r => r?.login === '__meta')?.gangs || [];
    for (const g of gs) if (!live.has(nameKey(g.name))) gone.add(g.name); old = gs.find(g => !live.has(nameKey(g.name)) && hit(g)); if (old) { from = 'สำรองวันที่ ' + b.day; break; } } }
  catch (e) { logErr('restoregang', e); return toast(a, 'อ่านข้อมูลสำรองไม่ได้: ' + e.message, '🗄️', false); }
  if (!old) return sysMail(a, `🗄️ ไม่พบแก๊ง ${name} ในข้อมูลสำรอง 7 วัน\n\nแก๊งที่หายไปแล้วแต่ยังอยู่ในสำรอง:\n${[...gone].slice(0, 30).map(n => '• ' + n).join('\n') || 'ไม่มี'}`), toast(a, `ไม่พบแก๊ง ${name} · ดูรายชื่อแก๊งที่กู้ได้ในจดหมาย`, '🗄️', false);
  const inGang = l => { const o = accounts.get(l), g = o?.gang && gangs.get(o.gang); return !!g?.mem?.[l]; };
  const r = GDB.revive(old, id => gangs.has(id), inGang, () => 'g' + gangSeq++); if (r.err) return toast(a, r.err, '🗄️', false);
  const g = r.g; gangs.set(g.id, g); gangsGone = gangsGone.filter(x => x !== old);
  for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (!o) continue; o.gang = g.id; o.sd = true; const msg = `🏴 แก๊ง ${g.name} กลับมาแล้ว! แอดมินกู้แก๊งคืนให้ (สมาชิก แต้ม เลเวล ของแต่ง และเงินคลังส่วนที่เหลือ) · ฐานบนแผนที่ต้องตั้งใหม่`;
    if (o.ws) { toast(o, msg, '🏴'); markMe(o); } else sysMail(o, msg); }
  gdirty(); dirty = true; await save(true); sendRoster(); console.log(`[restoregang] ${a.login} restored ${g.id} ${g.name} from ${from}`);
  return toast(a, `กู้แก๊ง ${g.name} จาก${from}แล้ว · สมาชิก ${Object.keys(g.mem).length} คน${r.lost.length ? ` (${r.lost.length} คนอยู่แก๊งอื่นแล้ว ไม่ได้ดึงกลับ)` : ''} · คลัง ${money(g.bank)}`, '🗄️');
}
async function adminBackupCmd(a, text) {   // admin chat: "/backup" lists the copies · "/restore <id> <YYYY-MM-DD>" puts one player back · "/restore <id> undo"
  const [cmd, who, day] = text.trim().split(/\s+/);
  if (cmd === '/backup') {
    const L = await store.listBackups().catch(e => { toast(a, 'อ่านรายการสำรองไม่ได้: ' + e.message, '🗄️', false); return null; }); if (!L) return;
    return sysMail(a, `🗄️ ข้อมูลสำรอง (เก็บ 7 วันล่าสุด)\n\n${L.length ? L.map(b => `• ${b.day}${b.n ? ` · ${b.n} บัญชี` : ''} · ${b.mb} MB`).join('\n') : 'ยังไม่มี'}\n\nกู้ผู้เล่นคนเดียว: พิมพ์ในแชท /restore <ไอดี> <วันที่>\nเช่น /restore somchai ${L[0]?.day || dayKey()}\nย้อนการกู้: /restore <ไอดี> undo`) || toast(a, 'ส่งรายการสำรองไปที่จดหมายแล้ว ✉️', '🗄️');
  }
  const l = String(who || '').toLowerCase(); if (!l) return toast(a, 'ใช้: /restore <ไอดี> <YYYY-MM-DD> หรือ /restore <ไอดี> undo', '🗄️', false);
  let r;
  if (day === 'undo') { r = rsUndo[l]?.rec; if (!r) return toast(a, 'ไม่มีการกู้ของไอดีนี้ให้ย้อน', '🗄️', false); }
  else { const rows = await store.readBackup(day).catch(() => null); if (!rows) return toast(a, `ไม่มีข้อมูลสำรองวันที่ ${day} (พิมพ์ /backup ดูรายการ)`, '🗄️', false);
    r = rows.find(x => x && String(x.login || '').toLowerCase() === l); if (!r) return toast(a, `ไม่พบไอดี ${l} ในสำรองวันที่ ${day}`, '🗄️', false); }
  const x = accounts.get(l);
  if (x?.ws) { send(x, { t: 'kicked', msg: 'แอดมินกำลังกู้ข้อมูลตัวละครให้ เข้าเกมใหม่ได้เลย' }); try { x.ws.close(); } catch { } detach(x); }
  if (x && day !== 'undo') { rsUndo[l] = { t: now(), rec: JSON.parse(JSON.stringify(recOf(x))) }; gdirty(); }
  const h = hydrate(JSON.parse(JSON.stringify(r)));
  if (x) { for (const k of SAVE_KEYS) x[k] = h[k]; x.sd = true; } else { accounts.set(l, h); h.sd = true; }   // same object: houses, phone book, gangs keep pointing at it
  if (day === 'undo') delete rsUndo[l];
  dirty = true; await save(true);
  console.log(`[restore] ${a.login} restored ${l} from ${day}`);
  return toast(a, `กู้ ${l} ${day === 'undo' ? 'กลับเป็นก่อนกู้' : 'จากสำรองวันที่ ' + day} แล้ว · เงิน ${money((x || h).money)}${day === 'undo' ? '' : ` · ย้อนได้ด้วย /restore ${l} undo`}`, '🗄️');
}

async function main() {
  await store.init();
  await load();
  // 🐕 watchdog: if the game loop freezes for 30 s (endless loop, deadlock) a side thread kills the process so fly restarts it
  if (process.env.WATCHDOG !== '0') { const { Worker } = require('worker_threads'), hb = new Int32Array(new SharedArrayBuffer(4));
    setInterval(() => Atomics.store(hb, 0, Math.floor(Date.now() / 1000) % 2e9), 1000).unref?.();
    Atomics.store(hb, 0, Math.floor(Date.now() / 1000) % 2e9);
    new Worker(`const { workerData: hb } = require('worker_threads'); setInterval(() => { if (Math.floor(Date.now() / 1000) % 2e9 - Atomics.load(hb, 0) > 30) { require('fs').writeSync(2, '[watchdog] game loop frozen 30s, restarting\\n'); process.kill(process.pid, 'SIGKILL'); } }, 5000);`, { eval: true, workerData: hb }).unref(); }
  setTimeout(() => dailyBackup(true), 30e3); setTimeout(() => pinUpgradeAll(), +process.env.PIN_UPGRADE_MS || 90e3);   // 🔒 after the first backup
  setInterval(() => dailyBackup(false), 15 * 60e3).unref?.();   // 🗄️ (stood behind the // above since 13 Dec: no copy on days without a restart)
  try { const h = require('perf_hooks').monitorEventLoopDelay({ resolution: 20 }); h.enable();
    setInterval(() => { const p = h.percentile(99) / 1e6, mx = h.max / 1e6; if (mx > 250) console.warn(`event loop stall: p99 ${p.toFixed(0)}ms max ${mx.toFixed(0)}ms · online ${online.size}`); h.reset(); }, 60e3).unref?.(); } catch { }
  let slowLog = 0;   // ⏱️ lag hunting: say in the Fly logs when one tick takes too long (at most once a minute)
  setInterval(() => { const t0 = Date.now(); try { tick(); } catch (e) { logErr('tick', e); } const ms = Date.now() - t0; if (ms > 60 && t0 > slowLog) { slowLog = t0 + 60e3; console.warn(`slow tick ${ms}ms · online ${online.size}`); } }, TICK);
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
  ADM_CHAT, ADS, ADS_GAME, CHEF_MARGIN, DGC, DZ, EMOJIS, EXAM_MS, FISH_RATE, FURN_MULTI_MAX, GEM_DAY, GEM_RATE, INF_MONEY, MAYOR, NM, NPC_BUY, PET_LEASH, PLOT_AREAS,
  ROOM, S3_OPEN, SPEED, ST, UMB, WED, YARD_FL, accounts, achClaim, achSweep, addItem, addVirtue, addXp, admCol, adminBackupCmd, adminGangRestore, adminStats, allJobs,
  altsOf, answerReq, apply, aqAct, arcEnd, areaId, ate, aucEnds, aucView, bailCost, bankOp, bedPos, beds, begSpot, bidBest, bidSell, bkHour, blockOp, blocks, boost,
  broadcast, bugFixed, bugReport, buildingOpen, byName, byPhone, canVisit, cardClaim, cd, chairs, chatLog, chefM, clamp, clean, cleanText, comfort, cookUse, coopView,
  coupleTop, credit, cure, dayKey, dayNum, delUpload, depressed, deskShut, desks, detach, dgFinish, dgLeft, dgView, dist, docFlag, docLog, docPickup, donate, eCap,
  earn, eatFeed, ecoDay, eggMayor, eggOf, enLog, enSum, enterRoom, epScene, eqSweep, errGroups, ev, ev7Claim, ev7Mark, ev7View, evBusy, exitRoom, faceOf, fbase, feed,
  fishCol, fishLv, flingOff, foTick, folksView, foodSound, friendOf, funEgg, furnOf, gachaOp, ghostBoard, giveCatch, goHome, godInf, godLock, godNoCd, godTop,
  grevView, gymUsers, hCap, hasLic, hasUmb, hatchEgg, hcSend, hhmm, hidden, holdsHome, homeNear, homeUp, hopOff, hourNow, houses, hqGameEnd, ideaOp, ideaView,
  impersonates, inJail, inOwnHome, infect, infoOf, isAdmin, isBed, isMod, isShut, jailRoom, jobGame, jobPay, joy, kingsOf, knockOut, lbClaim, lbNote, ledAdd,
  ledSweep, legendRoll, logErr, lottoNext, lottoOp, lvXp, lvl, mailClaim, mailTrim, markMe, market, mayorMod, mayorOp, mayorPerk, mayorRoll, mkt, modAct, money,
  monkFast, moveCap, msAct, msName, msat, muted, n3Claim, nameKey, nbDaily, nbEv, nbWelcomeChat, nearPlayer, need, nmOp, now, npcBuyPrice, npcSellPrice, nxEv, nxMsg,
  nxStart, nyShow, obEv, online, paperAdd, paperView, passOp, passengersOf, pay, payAdminView, payBills, payCredit, payRevoke, payVerify, petBondLv, petBuff,
  phoneAct, pick, place, playerById, plotByArea, plotGive, plushGot, possSt, presenceChanged, projBuilt, projGive, projUse, projView, pushAll, quest, recentChat,
  refSend, refUse, reportPlayer, request, resign, revive, rideOff, riding, riftBcast, riftFinish, riftStart, rint, ritualLog, rkOk, rnd, rodOf, saveGrevDisk,
  saveUpload, selectLifeGoal, send, sendRoster, shabuPots, shiftAct, sig0337, sleepCd, sleepWell, spend, sponOp, stallOp, stallView, stalls, standUp, startTest,
  starterYard, stat, stockTrade, studyAct, sus, susSum, syncBed, sysMail, teleport, tenants, tgRun, tier, titleDef, toast, tourHint, tourMsg, trackSale, tradeClose,
  tradeConfirm, tradeOffer, turnOf, umbNpc, uniXp, useItem, vipOn, voteCount, wantedOf, waterCrop, waterLeft, wear, wedView, wellbeing, wkAucTick, workRow, worldView,
  wstock, xtraSend, ySprinkle, yardFarm, yardOpen, zoneId,
  get announceText() { return announceText; }, set announceText(v) { announceText = v; }, get auc() { return auc; },
  get aucHall() { return aucHall; }, set aucHall(v) { aucHall = v; }, get barStage() { return barStage; }, set barStage(v) { barStage = v; },
  get brdFirst() { return brdFirst; }, get bugs() { return bugs; }, set bugs(v) { bugs = v; },
  get bugsDirty() { return bugsDirty; }, set bugsDirty(v) { bugsDirty = v; }, get cu() { return cu; }, set cu(v) { cu = v; },
  get dirty() { return dirty; }, set dirty(v) { dirty = v; }, get dst() { return dst; }, get eggCounts() { return eggCounts; }, get elect() { return elect; },
  get event() { return event; }, set event(v) { event = v; }, get fc() { return fc; }, set fc(v) { fc = v; },
  get fcDay() { return fcDay; }, set fcDay(v) { fcDay = v; }, get festForce() { return festForce; }, set festForce(v) { festForce = v; },
  get fishOrders() { return fishOrders; }, set fishOrders(v) { fishOrders = v; }, get fishRecs() { return fishRecs; },
  get gameReviews() { return gameReviews; }, set gameReviews(v) { gameReviews = v; }, get gangSeq() { return gangSeq; }, set gangSeq(v) { gangSeq = v; },
  get gangsGone() { return gangsGone; }, set gangsGone(v) { gangsGone = v; }, get ghosts() { return ghosts; }, get godGoals() { return godGoals; },
  get hqMoved() { return hqMoved; }, get ideas() { return ideas; }, get mailSeq() { return mailSeq; }, set mailSeq(v) { mailSeq = v; }, get mayor() { return mayor; },
  get mods() { return mods; }, get nextEventAt() { return nextEventAt; }, set nextEventAt(v) { nextEventAt = v; },
  get nextListing() { return nextListing; }, set nextListing(v) { nextListing = v; },
  get npcRosterDirty() { return npcRosterDirty; }, set npcRosterDirty(v) { npcRosterDirty = v; }, get paperAds() { return paperAds; },
  get payOrders() { return payOrders; }, get possBook() { return possBook; }, get reviews() { return reviews; }, set reviews(v) { reviews = v; },
  get rift() { return rift; }, get stockI() { return stockI; }, get tomeFirst() { return tomeFirst; }, get wdAt() { return wdAt; }, set wdAt(v) { wdAt = v; },
  get wed() { return wed; }, set wed(v) { wed = v; }, get ww() { return ww; }, set ww(v) { ww = v; }, get wwDone() { return wwDone; }, set wwDone(v) { wwDone = v; },
  get zn() { return zn; }, set zn(v) { zn = v; }, get znDone() { return znDone; }, set znDone(v) { znDone = v; },
};
// 🧱 the parts of the town, in this order: each takes what it needs from TOWN and adds what it gives. index.js itself uses the names on the left.
const { join } = require('./cmd');
const {
  DSC, GANG, distName, distOf, distPts, distView, gangOf, gangPts, gangRoll, gangView, gangs, gdirty, ghqFit, ghqStray, hqRefit, hqSlot, hqTiles, hqView, inMyHq, lk,
  weekKey,
} = join(TOWN, require('./town_gangs'));
const {
  specChanged, znIn,
} = join(TOWN, require('./town_zombie'));
const {
  HGC, hgAct, hgFrozen, hgLobbyAct, hgOp, hgPartyLeave,
} = join(TOWN, require('./town_haunt'));
const {
  wwIn, wwSendAll, wwSpeed,
} = join(TOWN, require('./town_werewolf'));
join(TOWN, require('./town_culprit'));
const {
  brdBook, brdBoth, brdTwo,
} = join(TOWN, require('./town_breed'));
const {
  RESTO_OUT, TAXI, TAXI_DEST, cancelOrder, custNpcDel, finishOrder, orderView, orders, ordersChanged, ridersOnline, spawnNpcOrder,
} = join(TOWN, require('./town_delivery'));
const {
  FC, RAR, fcCatch, fcView, fishKg, seaKey, townRec,
} = join(TOWN, require('./town_fishing'));
const {
  czAct,
} = join(TOWN, require('./town_casino'));
const {
  famMe, famShown, folkAdd, folkBday, folkHidden, folkLv, folkNear, folkOf, folkReq, inHours, storiesView, storyOf,
} = join(TOWN, require('./town_folk'));
const {
  barAct, barView, drunkLv, drunkPub, inBar,
} = join(TOWN, require('./town_bar'));
const {
  ghostTick, jailFree, jailTick,
} = join(TOWN, require('./town_crime'));
const {
  aucTick, hallOf, rivalTick,
} = join(TOWN, require('./town_auction'));
const {
  FX0, almsTick, dogTick, misDesk, misTick, misView, phAt, posSt, starWalk,
} = join(TOWN, require('./town_missions'));
const {
  DET, bigTick, detView, utC, utState, utView,
} = join(TOWN, require('./town_detective'));
const {
  FOLK_DEF, botById, botPub, botSay, botTick, bots, folkArrive, folkDoing, folkPlan, npcs, routeTo, sees, standNear, workerOn,
} = join(TOWN, require('./town_npcs'));
const {
  lkFloats, lkView, toArea,
} = join(TOWN, require('./town_lk'));
const {
  godAct, possSend,
} = join(TOWN, require('./town_god'));
const {
  fbTick,
} = join(TOWN, require('./town_football'));
const CMDS = require('./cmd')(TOWN), ACTS = require('./act')(TOWN);
const MAINT_UNTIL = Date.parse('2026-11-29T18:00:00+07:00');   // 🚧 planned: closed while the players move onto the volume
if (require.main === module && Date.now() < MAINT_UNTIL) maintenance({ message: 'planned maintenance' }, MAINT_UNTIL);
else if (require.main === module) main().catch(e => { console.error('fatal:', e); if (!accounts.size && (e.code || /ECONN|timeout|quota|terminated|no players|JSON/i.test(e.message))) maintenance(e); else process.exit(1); });
module.exports = { server };
