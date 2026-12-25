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
const ML = require('./memlock');
const MISBOOST = require('./misboost');
const STEPS = require('./steps');   // 👣 may this step be taken?
const HOLD = require('./hold');   // ✋ hand / 🙌 head
const FISHF = require('./fishfight');
const DIG = require('./dig');   // ⛏️ which yard cell the hoe hits   // 🎣 bite window + fight numbers
const BUGAPI = require('./bugapi');
const DOCFEE = require('./docfee'), WWRIDE = require('./wwride'), MPERK = require('./mayorperk'), TTS = require('./tts'), ttsLim = { ip: new Map(), day: '', used: 0 };   // 🔊 NPC voice (ElevenLabs)
const TTS_POOL = {   // ElevenLabs ready-made voices, handed out in turn so each NPC sounds different (ELEVENLABS_VOICE_<group> / ELEVENLABS_VOICES override)
  m: ['pNInz6obpgDQGcFmaJgB', 'CwhRBWXzGAHq8TQ4Fs17', 'IKne3meq5aSn9XLyUdCD', 'N2lVS1w4EtoT3dr4eOWO', 'cjVigY5qzO86Huf0OWal', 'onwK4e9ZLuTAKqWW03F9', 'VR6AewLTigWG4xSOukaG', 'ErXwobaYiN019PkySvjV', 'yoZ06aMxZJJ28mfd3POQ', 'GBv7mTt0atIp3Br8iCZE'],
  f: ['21m00Tcm4TlvDq8ikWAM', 'cgSgspJ2msm6clMCkdW9', 'FGY2WhTYpPnrIDTdsKH5', 'XB0fDUnXU5powFXDhCwa', 'Xb7hH8MSUJpSbSDYk0k2', 'XrExE9yKIg1WjnnlVkGX', 'pFZP5JQG7iQjIQuC4Bku', '9BWtsMINqrJLrRacOk9x'],
  fo: ['XrExE9yKIg1WjnnlVkGX'], mo: ['pqHfZKP75CvOlQylNhV4', '2EiwWnXFnvU5JabPnv8n', 'D38z5RcWu1voky8WS1ja', 'JBFqnCBsd6RMkjVDRZzb'], my: ['TX3LPaxmHKxFdv7VOQHJ', 'bIHbv24MWmeRgasZH58o'],
};
const LOGINHELP = require('./loginhelp'), lhLim = { ip: new Map(), all: [] };
const GYMBEAT = require('./gymbeat');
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
const BOX = require('./box');
const MKT = require('./market');   // 🏪 offers between players, price list, the 8% fee
const BD = require('./bids');   // 📢 buy orders (ประกาศรับซื้อ)
const RF = require('./refund');
const AVPICK = require('./avpick');   // 🙂 profile character picker (server/avpick.js)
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
const BUILD = crypto.createHash('sha1').update(['index.html', 'news.js', 'npclooks.js', 'game.js', ...(() => { try { return require('./static').partNames(fs.readFileSync(path.join(__dirname, '..', 'public', 'game.js'), 'utf8')); } catch { return []; } })(), 'style.css', 'fx.js', 'uifit.js', 'lang.js', 'lang_en.js', 'assets/atlas.json'].map(f => { try { return fs.readFileSync(path.join(__dirname, '..', 'public', f)); } catch { return ''; } }).join('|')).digest('hex').slice(0, 10);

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
const CALN = require('./calendar');   // 📅 festivals ahead, when the election closes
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

// ------------------------------------------------------------------ gangs / clubs
// A gang is a team: members' income earns gang points, a daily team mission pays everyone, the bank
// funds a bigger gang house (more members, a bonus on income, a quick energy refill).
const gangs = new Map();   // id -> gang; saved inside the __meta record
let gangSeq = 1, gangsGone = [];   // gangsGone: disbanded gangs kept 30 days (gdisband.js), saved in __meta
const GDB = require('./gdisband');
function gangDisband(g) {   // 💥 the 24 h are up: the gang goes, members get their share
  const a = accounts.get(g.boss) || { login: g.boss }, r = gangGone(g, a);
  for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (!o) continue; o.gang = ''; o.sd = true; if (o.ws && ghqStray(o)) teleport(o, D.SPAWN.x, D.SPAWN.y); const v = r[l] ? ` · ได้เงินที่ลงไว้คืน ${money(r[l])}` : '';
    if (o.ws) { toast(o, `แก๊ง ${g.name} ถูกยุบแล้ว${v}`, '🏴'); markMe(o); } else sysMail(o, `🏴 แก๊ง ${g.name} ถูกหัวหน้ายุบแล้ว${v} · ตั้งแก๊งใหม่หรือขอเข้าแก๊งอื่นได้ที่เมนูแก๊ง`); }
}
setInterval(() => { try { const t = now(); for (const g of [...gangs.values()]) if (GDB.due(g, t)) gangDisband(g); } catch (e) { logErr('gdisband', e); } }, 60e3).unref?.();
function gangGone(g, a) {   // 💥 disband: half the bank back to members by what each donated, keep a copy, take the HQ down → { login: LC }
  const r = GDB.refund(g); gangsGone = GDB.archive(gangsGone, g, now(), lk(a)); hqDrop(g); gangs.delete(g.id); gdirty();
  for (const [l, v] of Object.entries(r)) { const o = accounts.get(l); if (o) { o.money += v; o.sd = true; } }
  return r;
}
const GANG = {
  rename: 300,   // 💎 to rename a gang (boss only)
  create: 20000, dayCap: 300, perPt: 40, msnPer: 150, msnPay: 800, msnBank: 500, restMs: 30 * 60e3,
  icons: ['🐉', '🦅', '🌸', '⚡', '🔥', '🐯', '🐺', '🦈', '🌙', '👑'],
  colors: ['#e0584a', '#e8913a', '#e8c83a', '#5cb85c', '#3aa6c9', '#5b6fd8', '#a65bd8', '#e86fa6'],
  lv: [{ n: 'กระท่อม', cap: 10, inc: 0, rest: 30, cost: 0, pts: 0 }, { n: 'บ้านแก๊ง', cap: 15, inc: .02, rest: 50, cost: 30000, pts: 1000 },
    { n: 'คลับเฮาส์', cap: 20, inc: .03, rest: 70, cost: 150000, pts: 6000 }, { n: 'คฤหาสน์', cap: 30, inc: .05, rest: 100, cost: 600000, pts: 25000 },
    { n: 'ป้อมปราการ', cap: 35, inc: .06, rest: 110, cost: 1200000, pts: 50000 }, { n: 'วังแก๊ง', cap: 40, inc: .07, rest: 120, cost: 2000000, pts: 90000 },
    { n: 'ตึกระฟ้า', cap: 45, inc: .08, rest: 130, cost: 3500000, pts: 150000 }, { n: 'อาณาจักร', cap: 50, inc: .085, rest: 140, cost: 5500000, pts: 240000 },
    { n: 'จักรวรรดิ', cap: 55, inc: .09, rest: 145, cost: 8000000, pts: 350000 }, { n: 'ตำนานแห่งเมือง', cap: 60, inc: .1, rest: 150, cost: 12000000, pts: 500000 }],
};
const gdirty = () => { bugsDirty = true; dirty = true; };
const weekKey = () => { const d = new Date(now() + 7 * 3600e3), day = (d.getUTCDay() + 6) % 7; return new Date(d.getTime() - day * 86400e3).toISOString().slice(0, 10); };
const lk = a => String(a.login).toLowerCase();
function gangOf(a) {
  if (!a.gang) return null;
  const g = gangs.get(a.gang);
  if (!g || !g.mem[lk(a)]) { a.gang = ''; a.sd = true; return null; }   // the gang is gone or I was removed
  return g;
}
const GANG_W_TIERS = [
  { goal: 1500,  money: 2500,  gems: 5,  bank: 5000,  name: 'ขั้นทองแดง' },
  { goal: 4500,  money: 6000,  gems: 15, bank: 15000, name: 'ขั้นเงิน' },
  { goal: 10000, money: 15000, gems: 35, bank: 30000, name: 'ขั้นทอง' },
];
const GANG_W_MIN = 50;   // minimum weekly points contributed to claim weekly tier rewards
function gangRoll(g) {                       // new week: weekly points restart; new day: a fresh team mission
  const w = weekKey();
  if (g.week !== w) { g.week = w; g.wpts = 0; g.wmsn = { w, claimed: {}, banked: [] }; for (const m of Object.values(g.mem)) { m.p = 0; delete m.dn; } gdirty(); }
  if (!g.wmsn || g.wmsn.w !== w) { g.wmsn = { w, claimed: {}, banked: [] }; gdirty(); }
  const d = dayKey(); if (!g.msn || g.msn.d !== d) { g.msn = { d, prog: 0, done: 0 }; gdirty(); }
}
const gangGoal = g => GANG.msnPer * Math.max(2, Object.keys(g.mem).length);
function gangAdd(g, login, n, gang) {   // gang = points for the gang only (donations): not the member's own weekly share
  gangRoll(g); g.pts += n; g.wpts += n; const m = g.mem[login]; if (m && !gang) m.p = (m.p || 0) + n;
  g.msn.prog += n;
  if (!g.msn.done && g.msn.prog >= gangGoal(g)) {
    g.msn.done = 1; g.bank += GANG.msnBank;
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (!o) continue; credit(o, GANG.msnPay); if (o.ws) toast(o, `🏴 ภารกิจแก๊งวันนี้สำเร็จ! ได้ ${GANG.msnPay} LC`, '🎉'); }
  }
  g.wmsn.banked = g.wmsn.banked || [];
  GANG_W_TIERS.forEach((tr, ti) => {
    if (g.wpts >= tr.goal && !g.wmsn.banked.includes(ti)) {
      g.wmsn.banked.push(ti); g.bank += tr.bank;
      for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) toast(o, `🏆 ภารกิจแก๊งประจำสัปดาห์ (${tr.name}) สำเร็จ! เข้าหน้าแก๊งกดรับ ${money(tr.money)} + 💎${tr.gems}`, '🏴'); }
      if (ti === GANG_W_TIERS.length - 1) feed(`🏆🏴 แก๊ง ${g.icon} ${g.name} พิชิตภารกิจแก๊งประจำสัปดาห์ครบทั้ง 3 ขั้นแล้ว!`);
    }
  });
  gdirty();
}
function gangPts(a, amount) {
  const g = gangOf(a); if (!g || amount <= 0) return;
  const d = dayKey(); if (!a.gpd || a.gpd.d !== d) a.gpd = { d, p: 0 };
  const n = Math.min(Math.max(1, Math.round(amount / GANG.perPt)), GANG.dayCap - a.gpd.p); if (n <= 0) return;
  a.gpd.p += n; gangAdd(g, lk(a), n);
}
function gangView(a) {
  const g = gangOf(a); if (!g) return null; gangRoll(g);
  const L = GANG.lv[g.lvl - 1], N = GANG.lv[g.lvl], my = g.mem[lk(a)], role = my.r;
  const rk = { boss: 0, vice: 1, mem: 2 };
  const mem = Object.entries(g.mem).map(([l, v]) => { const o = accounts.get(l); const on = o?.ws && !isAdmin(o) ? 1 : 0, sd = Math.max(0, ...(o?.seen || [])); return { l, n: o?.name || l, r: v.r, p: v.p || 0, dn: v.dn || 0, on, ago: on ? 0 : o?.lastOn ? now() - o.lastOn : null, agd: !on && !o?.lastOn && sd ? Math.max(0, dayNum() - sd) : null /* old saves only know the day */ }; }).sort((x, y) => rk[x.r] - rk[y.r] || y.p - x.p);
  const rank = 1 + [...gangs.values()].filter(o => o.wpts > g.wpts).length;
  return { dis: g.dis || 0, note: g.note || '', party: { why: GDC.partyWhy(g, role, dayKey()), cost: GDC.PARTY.cost, until: g.party?.day === dayKey() ? g.party.until : 0, n: g.party?.who?.length || 0, pay: GDC.partyPay(g, lk(a), now()) }, gd: g.gd || [], gp: g.gp || {}, gst: g.gst || [], gfl: g.gfl || [], gwl: g.gwl || [], stMul: GST.MUL, lux: GDC.lux(g), luxMax: GDC.LUX_MAX, hq: g.hq ? { s: g.hq.s, tx: g.hq.tx, ty: g.hq.ty, sl: g.hq.sl } : null, fit: [GDC.fit(g.lvl, false), GDC.fit(g.lvl, true)], hqc: { cost: g.hqf ? 0 : HQC.cost, upkeep: HQC.upkeep, styles: HQC.styles, w: HQC.w, h: HQC.h, ok: HQC.ok, ...(g.hq ? {} : { lots: HQLOTS }) }, dist: distGang(a, g), my: lk(a), id: g.id, name: g.name, icon: g.icon, color: g.color, role, lvl: g.lvl, ln: L.n, cap: L.cap, pts: g.pts, wpts: g.wpts, bank: g.bank, inc: L.inc, rest: L.rest, restLeft: Math.max(0, Math.ceil(((a.cd?.gangrest || 0) - now()) / 1000)),
    next: N ? { n: N.n, cost: N.cost, pts: N.pts, cap: N.cap, inc: N.inc, rest: N.rest } : null, mem, req: role === 'mem' ? [] : g.req, rank, msn: { goal: gangGoal(g), prog: g.msn.prog, done: g.msn.done, pay: GANG.msnPay }, wmsn: { min: GANG_W_MIN, tiers: GANG_W_TIERS.map((tr, i) => ({ i, ...tr, done: g.wpts >= tr.goal ? 1 : 0, claimed: (g.wmsn?.claimed?.[i] || []).includes(lk(a)) ? 1 : 0 })) }, mine: my.p || 0 };
}
function gangList(a) {
  const list = [...gangs.values()].map(g => { gangRoll(g); return { id: g.id, name: g.name, icon: g.icon, color: g.color, n: Object.keys(g.mem).length, cap: GANG.lv[g.lvl - 1].cap, wpts: g.wpts, pts: g.pts, lvl: g.lvl, ln: GANG.lv[g.lvl - 1].n, boss: accounts.get(g.boss)?.name || '', asked: g.req.some(r => r.l === lk(a)) ? 1 : 0 }; })
    .sort((x, y) => y.wpts - x.wpts || y.pts - x.pts).slice(0, 40).map((g, i) => ({ ...g, rank: i + 1 }));
  const g = gangOf(a), fc = {};   // faces of my gang (and of who is knocking): only here, never in the state sent every few seconds
  if (g) for (const l of [...Object.keys(g.mem), ...(g.mem[lk(a)]?.r === 'mem' ? [] : g.req.map(r => r.l))]) { const o = accounts.get(l), f = o && faceOf(o); if (f) fc[l] = f; }
  send(a, { t: 'gangs', list, fc, create: GANG.create, icons: GANG.icons, colors: GANG.colors });
}
function gangOp(a, m) {
  const op = m.op, me = lk(a);
  if (op === 'list') return gangList(a);
  if (op === 'wclaim') {
    const g = gangOf(a); if (!g) return;
    gangRoll(g);
    const ti = Math.floor(+m.i), tr = GANG_W_TIERS[ti]; if (!tr) return;
    if (g.wpts < tr.goal) return toast(a, `แต้มสัปดาห์ยังไม่ถึง ${tr.goal.toLocaleString()} แต้ม`, '🏴', false);
    const myp = g.mem[me]?.p || 0;
    if (myp < GANG_W_MIN) return toast(a, `ต้องมีส่วนร่วมอย่างน้อย ${GANG_W_MIN} แต้มในสัปดาห์นี้ก่อน (ตอนนี้ ${myp})`, '🏴', false);
    const w = weekKey();
    if (!a.gwc || a.gwc.w !== w) a.gwc = { w, t: [] };
    const cl = g.wmsn.claimed[ti] || (g.wmsn.claimed[ti] = []);
    if (cl.includes(me) || a.gwc.t.includes(ti)) return toast(a, 'คุณรับรางวัลขั้นนี้ไปแล้วในสัปดาห์นี้', '✅', false);
    cl.push(me); a.gwc.t.push(ti); credit(a, tr.money); a.gems = (a.gems || 0) + tr.gems; joy(a, 8);
    a.sd = true; gdirty(); markMe(a);
    return toast(a, `🏆 รับรางวัลภารกิจแก๊งประจำสัปดาห์ (${tr.name}): ${money(tr.money)} + 💎${tr.gems}!`, '🎉');
  }
  if (op === 'create') {
    if (a.gang && gangOf(a)) return toast(a, 'คุณอยู่ในแก๊งอยู่แล้ว ต้องออกก่อน', '🏴', false);
    const name = cleanText(m.name, 14).replace(/\s+/g, ' ');
    if (name.length < 2) return toast(a, 'ตั้งชื่อแก๊งอย่างน้อย 2 ตัวอักษร', '🏴', false);
    if (SF.badName(name) || impersonates(name) || [...gangs.values()].some(g => nameKey(g.name) === nameKey(name))) return toast(a, 'ชื่อนี้ใช้ไม่ได้หรือมีคนใช้แล้ว', '🏴', false);
    if (a.money < GANG.create) return toast(a, `ตั้งแก๊งใช้เงิน ${GANG.create.toLocaleString()} LC`, '💸', false);
    const icon = GANG.icons.includes(m.icon) ? m.icon : GANG.icons[0], color = GANG.colors.includes(m.color) ? m.color : GANG.colors[0];
    a.money -= GANG.create; const id = 'g' + gangSeq++;
    gangs.set(id, { id, name, icon, color, boss: me, mem: { [me]: { r: 'boss', p: 0 } }, req: [], pts: 0, wpts: 0, bank: 0, lvl: 1, week: weekKey(), t: now(), msn: null });
    a.gang = id; a.sd = true; gdirty(); markMe(a);
    return toast(a, `ตั้งแก๊ง ${icon} ${name} แล้ว! ชวนเพื่อนมาเข้าร่วมได้เลย`, '🏴');
  }
  if (op === 'req') {
    if (gangOf(a)) return toast(a, 'คุณอยู่ในแก๊งอยู่แล้ว', '🏴', false);
    const g = gangs.get(m.id); if (!g) return toast(a, 'ไม่พบแก๊งนี้', '🏴', false);
    if (Object.keys(g.mem).length >= GANG.lv[g.lvl - 1].cap) return toast(a, 'แก๊งนี้เต็มแล้ว', '🏴', false);
    if (g.req.some(r => r.l === me)) return toast(a, 'ขอเข้าไปแล้ว รอหัวหน้าตอบรับ', '⏳', false);
    if (g.req.length >= 20) return toast(a, 'มีคนขอเข้าเยอะอยู่ ลองใหม่ภายหลัง', '🏴', false);
    g.req.push({ l: me, n: a.name, t: now() }); gdirty();
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws && g.mem[l].r !== 'mem') { toast(o, `${a.name} ขอเข้าแก๊ง`, '🏴'); markMe(o); } }
    gangList(a); return toast(a, `ส่งคำขอเข้า ${g.name} แล้ว`, '📨');
  }
  const g = gangOf(a); if (!g) return toast(a, 'คุณยังไม่มีแก๊ง', '🏴', false);
  const role = g.mem[me].r, staff = role !== 'mem', tl = String(m.l || '').toLowerCase(), tm = g.mem[tl], to = accounts.get(tl);
  if (op === 'hq' || op === 'hqdrop') return hqOp(a, g, m);
  if (/^gd|^hqin$/.test(op)) return gdOp(a, g, role, m);
  if (op === 'rename') {                   // the boss renames the gang for 💎300
    if (role !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊งเปลี่ยนชื่อได้', '🏴', false);
    const name = String(m.name || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
    if (name.length < 2) return toast(a, 'ตั้งชื่อแก๊งอย่างน้อย 2 ตัวอักษร', '🏴', false);
    if (name === g.name) return toast(a, 'ชื่อนี้คือชื่อเดิมของแก๊ง', '🏴', false);
    if (SF.badName(name) || impersonates(name) || [...gangs.values()].some(o => o !== g && nameKey(o.name) === nameKey(name))) return toast(a, 'ชื่อนี้ใช้ไม่ได้หรือมีคนใช้แล้ว', '🏴', false);
    const cost = GANG.rename; if (!godInf(a) && (a.gems || 0) < cost) return toast(a, `เพชรไม่พอ เปลี่ยนชื่อแก๊งใช้ 💎${cost} (มี 💎${a.gems || 0})`, '💎', false);
    if (!godInf(a)) a.gems -= cost;
    const old = g.name; g.name = name; gdirty(); markMe(a);
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { toast(o, `แก๊ง ${old} เปลี่ยนชื่อเป็น ${g.icon} ${name}`, '🏴'); markMe(o); } }
    feed(`🏴 แก๊ง ${old} เปลี่ยนชื่อเป็น ${g.icon} ${name}`);
    return gangList(a);
  }
  if (op === 'accept' || op === 'deny') {
    if (!staff) return toast(a, 'เฉพาะหัวหน้า/รองหัวหน้า', '🏴', false);
    const i = g.req.findIndex(r => r.l === tl); if (i < 0) return;
    g.req.splice(i, 1);
    if (op === 'accept') {
      if (!to || to.gang && gangOf(to)) { gdirty(); markMe(a); return toast(a, 'คนนี้เข้าแก๊งอื่นไปแล้ว', '🏴', false); }
      if (Object.keys(g.mem).length >= GANG.lv[g.lvl - 1].cap) { g.req.unshift({ l: tl, n: to.name, t: now() }); return toast(a, 'แก๊งเต็มแล้ว อัปเกรดบ้านแก๊งเพื่อรับเพิ่ม', '🏴', false); }
      g.mem[tl] = { r: 'mem', p: 0 }; to.gang = g.id; to.sd = true;
      if (to.ws) { toast(to, `ยินดีด้วย! คุณเข้าแก๊ง ${g.icon} ${g.name} แล้ว`, '🏴'); markMe(to); }
      toast(a, `รับ ${to.name} เข้าแก๊งแล้ว`, '✅');
    }
    gdirty(); return markMe(a);
  }
  if (op === 'leave') {
    if (role === 'boss' && Object.keys(g.mem).length > 1) return toast(a, 'หัวหน้าต้องส่งต่อตำแหน่งให้คนอื่นก่อนออก', '🏴', false);
    if (role === 'boss') { const bk = gangGone(g, a)[me] || 0; toast(a, `ยุบแก๊งแล้ว คืนเงินคลัง 50% (${bk.toLocaleString()} LC)`, '🏴'); }
    else { delete g.mem[me]; toast(a, `ออกจากแก๊ง ${g.name} แล้ว`, '🏴'); }
    a.gang = ''; a.sd = true; gdirty(); if (ghqStray(a)) teleport(a, D.SPAWN.x, D.SPAWN.y); return markMe(a);
  }
  if (op === 'donate') {
    if (!cd(a, 'gdon', 2000)) return;
    const amt = Number.isFinite(+m.amt) ? Math.floor(+m.amt) : 0;
    if (amt < 100 || amt > 1e9) return toast(a, 'บริจาคขั้นต่ำ 100 LC', '🏴', false);
    if (a.money < amt) return toast(a, 'เงินสดไม่พอ', '💸', false);
    a.money -= amt; g.bank += amt; gangAdd(g, me, Math.floor(amt / 50), true); g.mem[me].dn = (g.mem[me].dn || 0) + amt; a.sd = true; gdirty(); markMe(a);
    return toast(a, `บริจาค ${amt.toLocaleString()} LC เข้าคลังแก๊ง · แก๊ง +${Math.floor(amt / 50).toLocaleString()} แต้ม (ไม่นับเป็นแต้มส่วนตัว)`, '💰');
  }
  if (op === 'rest') {
    const L = GANG.lv[g.lvl - 1];
    if (!cd(a, 'gangrest', GANG.restMs)) return;
    const lx = inMyHq(a) ? GDC.lux(g) : 0, e = L.rest + lx;   // ✨ resting inside a well-decorated HQ gives more
    enLog(a, Math.min(eCap(a), a.energy + e) - a.energy, 'พักที่บ้านแก๊ง'); a.energy = Math.min(eCap(a), a.energy + e); markMe(a);
    return toast(a, `พักที่${L.n}แก๊ง พลังงาน +${e}${lx ? ` (ความหรูฐาน +${lx})` : ''}`, '🛋️');
  }
  if (op === 'upgrade') {
    if (role !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊ง', '🏴', false);
    const N = GANG.lv[g.lvl]; if (!N) return toast(a, 'บ้านแก๊งอัปเกรดสูงสุดแล้ว', '🏴', false);
    if (g.bank < N.cost) return toast(a, `เงินคลังไม่พอ ต้องใช้ ${N.cost.toLocaleString()} LC`, '💸', false);
    if (g.pts < N.pts) return toast(a, `แต้มแก๊งไม่พอ ต้องมี ${N.pts.toLocaleString()} แต้ม`, '🏴', false);
    g.bank -= N.cost; g.lvl++; gdirty(); hqSend();   // the HQ sign shows the new level
    { const ch = ghqFit(g); if (ch.length) broadcast({ t: 'tiles', set: ch }); }
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { toast(o, `บ้านแก๊งอัปเป็น ${N.n}! 🎉`, '🏠'); markMe(o); } }
    return;
  }
  if (op === 'disband' || op === 'disundo') {   // 💥 asks for a disband in 24 h / takes it back (boss only)
    if (role !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊ง', '🏴', false);
    if (op === 'disband' && g.dis) return toast(a, 'กดยุบไว้แล้ว รอครบ 24 ชม. (กดยกเลิกได้)', '🏴', false);
    if (op === 'disundo' && !g.dis) return;
    if (op === 'disband') g.dis = now() + GDB.WAIT; else delete g.dis; gdirty();
    const msg = op === 'disband' ? `⏳ หัวหน้ากดยุบแก๊ง ${g.name} · จะยุบจริงใน 24 ชม. ถ้าไม่เห็นด้วยคุยกับหัวหน้าได้ (หัวหน้ากดยกเลิกได้)` : `↩️ หัวหน้ายกเลิกการยุบแก๊ง ${g.name} แล้ว`;
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (!o) continue; if (o.ws) { toast(o, msg, '🏴'); markMe(o); } else sysMail(o, '🏴 ' + msg); }
    return;
  }
  if (!tm || !to) return;
  if (op === 'kick') {
    if (!staff || tm.r === 'boss' || (tm.r === 'vice' && role !== 'boss')) return toast(a, 'ไม่มีสิทธิ์ไล่คนนี้ออก', '🏴', false);
    delete g.mem[tl]; to.gang = ''; to.sd = true; gdirty(); if (to.ws && ghqStray(to)) teleport(to, D.SPAWN.x, D.SPAWN.y);
    if (to.ws) { toast(to, `คุณถูกให้ออกจากแก๊ง ${g.name}`, '🏴', false); markMe(to); } else sysMail(to, `🏴 คุณถูกให้ออกจากแก๊ง ${g.name} · ขอเข้าแก๊งอื่นหรือตั้งแก๊งใหม่ได้ที่เมนูแก๊ง`);
    return markMe(a);
  }
  if (op === 'vice') {
    if (role !== 'boss' || tm.r === 'boss') return;
    tm.r = tm.r === 'vice' ? 'mem' : 'vice'; gdirty(); if (to.ws) markMe(to); return markMe(a);
  }
  if (op === 'boss') {
    if (role !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊ง', '🏴', false);
    if (tl === me) return;   // handing the gang to yourself would leave it with no boss
    tm.r = 'boss'; g.mem[me].r = 'vice'; g.boss = tl; gdirty();
    if (to.ws) { toast(to, `คุณเป็นหัวหน้าแก๊ง ${g.name} แล้ว`, '👑'); markMe(to); } return markMe(a);
  }
}
// 🗺️ gang districts (rules in server/district.js): influence from members' pay + time in a district, holders judged at 22:00
const DSR = require('./district'), DSC = DSR.DS;
let dst = DSR.fresh();   // saved in __meta
function distOf(a) {
  const r = D.roomAt(a.x, a.y), gs = r ? (r.rk === 'ghq' ? r.gs : null) : D.GHQ_YARDS.find(y => y.id === areaId(a))?.gs;
  if (gs != null) { const h = [...gangs.values()].find(g => g.hq?.sl === gs)?.hq; return h ? h.did : null; }   // 🏴 inside the HQ / its garden: the district the HQ belongs to
  return r ? (r.outside ? DSR.at(r.area, r.outside.x, r.outside.y) : null) : DSR.at(areaId(a), a.x, a.y); }
const gInfo = id => { const g = gangs.get(id); return g ? { icon: g.icon, name: g.name, color: g.color } : null; };
const distName = id => 'ย่าน' + (DSC.list.find(d => d.id === id)?.n || '');
function distPts(a, n) {
  if (now() < DSC.start || !a.gang || a.guest || isAdmin(a)) return;
  const g = gangOf(a), did = g && distOf(a); if (!did) return;
  const day = dayKey(); a.dpp = a.dpp || {}; if (a.dpp.d !== day) a.dpp.s = [];
  const k = DSR.take(a.dpp, day, n); if (!k) return;
  DSR.add(dst, did, g.id, k); a.sd = true; gdirty();
  if (!a.dpp.s.includes(did)) { a.dpp.s.push(did); if (a.ws) toast(a, `🗺️ ได้แต้มอิทธิพล${distName(did)}ให้แก๊ง`, '🗺️'); }
}
const distView = () => ({ t: 'dist', list: DSC.list.map(d => ({ id: d.id, n: d.n, at: d.at, g: gInfo(dst.hold[d.id]) })) });
function distGang(a, g) {   // the 🗺️ tab in the gang panel: each district's holder, top 3, my gang's influence
  return { start: DSC.start, min: DSC.min, cap: DSC.cap, left: Math.max(0, DSC.cap - (a.dpp?.d === dayKey() ? a.dpp.n : 0)), list: DSC.list.map(d => { const p = dst.pts[d.id] || {};
    return { n: d.n, g: gInfo(dst.hold[d.id]), mine: p[g.id] || 0, top: Object.entries(p).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([id, n]) => ({ ...gInfo(id), p: n })).filter(x => x.name) }; }) };
}
function distTick() {
  const t = now(); if (t < DSC.start) return;
  for (const o of online.values()) if (!o.afk) distPts(o, 1);   // 1 a minute just for being there
  if (t < DSC.start + 864e5 - 3600e3) return;
  const k = DSR.nightKey(t), day = dayKey();
  if (bkHour() === DSC.hour - 1 && dst.warned !== day) {   // an hour before: everyone hears about it
    dst.warned = day; gdirty();
    feed('🗺️ อีก 1 ชม. (22:00) ตัดสินเจ้าถิ่นแต่ละย่าน! สมาชิกแก๊งไปทำงานหรือเดินในย่านเพื่อเก็บแต้มอิทธิพล');
    for (const o of online.values()) toast(o, '🗺️ 22:00 คืนนี้ตัดสินเจ้าถิ่นย่าน! แก๊งไหนมีแต้มอิทธิพลมากสุดได้ยึดย่าน', '🗺️');
    for (const o of accounts.values()) if (o.gang && o.push?.length && !o.ws) PUSH.send(o, '🗺️ คืนนี้ 22:00 ตัดสินเจ้าถิ่นย่าน!', 'เข้าเกมมาช่วยแก๊งเก็บแต้มอิทธิพลก่อนตัดสิน', { tag: 'dist' });
  }
  if (t < DSC.start + 864e5 || dst.last === k) return;
  dst.last = k; const ch = DSR.judge(dst, id => gangs.has(id)); gdirty(); hqNight();
  for (const c of ch) {
    const to = gInfo(c.to), from = gInfo(c.from), msg = to ? `🗺️ แก๊ง ${to.icon} ${to.name} ยึด${distName(c.did)}ได้แล้ว!` : `🗺️ ${distName(c.did)}ไม่มีเจ้าถิ่นแล้ว`;
    feed(msg); paperAdd(msg, to ? [gangs.get(c.to).boss] : []);
    for (const [id, txt] of [[c.to, `🎉 แก๊งเราได้เป็นเจ้าถิ่น${distName(c.did)}! ทำงานในย่านนี้ได้เงิน +5%`], [c.from, `😢 แก๊งเราเสีย${distName(c.did)}${to ? ' ให้แก๊ง ' + to.name : ''}`]]) {
      const g = id && gangs.get(id); if (g) for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) toast(o, txt, '🗺️', true); }
    }
  }
  if (!ch.length) feed('🗺️ ตัดสินเจ้าถิ่นแล้ว ทุกย่านยังเป็นของเจ้าเดิม');
  const v = distView(); for (const o of online.values()) send(o, v);
}
setInterval(() => { try { distTick(); } catch (e) { console.error('distTick', e); } }, 60e3).unref?.();
// 🏠 gang HQs on the map (rules in server/ghq.js): placed in a held district, solid 6x3 base, upkeep each night
const GHQ = require('./ghq'), HQC = GHQ.HQ, GDC = require('./gdecor'), GST = require('./gstyle');
const HQLOTS = require('./townplan').GHQ_LOTS;
const hqArea = h => D.areaAt(h.tx + HQC.w / 2, h.ty + HQC.h / 2)?.id;
const hqMine = g => (x, y) => { const did = DSR.at(D.areaAt(x, y)?.id, x, y); return !!did && dst.hold[did] === g.id; };
const hqView = () => ({ t: 'hqs', list: [...gangs.values()].filter(g => g.hq).map(g => ({ id: g.id, s: g.hq.s, tx: g.hq.tx, ty: g.hq.ty, area: hqArea(g.hq), name: g.name, icon: g.icon, color: g.color, lv: g.lvl, ln: GANG.lv[g.lvl - 1]?.n, sl: g.hq.sl, st: g.gst || null, gd: Object.entries(g.gp || {}).map(([k, p]) => [k, ...p, GDC.DEC[GDC.base(k)]?.kind || '', GDC.USE[GDC.base(k)] || '']) })) });
const hqSlot = () => { const used = new Set([...gangs.values()].map(g => g.hq?.sl)); for (let k = 0; k < D.GHQ_ROOMS.length; k++) if (!used.has(k)) return k; return -1; };
// 🏴 inside the HQ: go in from the map, buy decor with the gang bank (boss/vice), put it down where you stand, put away, sell back
const ghqStray = a => { const ar = D.areaAt(a.x, a.y); return ar?.gs != null && gangOf(a)?.hq?.sl !== ar.gs; };   // standing in an HQ room/garden that isn't my gang's
const inMyHq = a => D.areaAt(a.x, a.y)?.gs != null && !ghqStray(a);
const hqSend = () => { const v = hqView(); for (const o of online.values()) send(o, v); };
function gdOp(a, g, role, m) {
  const op = m.op;
  if (op === 'gdcat') return send(a, { t: 'gdcat', list: GDC.LIST, max: GDC.MAX });
  if (op === 'hqin') {
    if (a.down) return;
    if (wwIn(a) || znIn(a)) return toast(a, '🌙 คืนนี้คุณร่วมกิจกรรมอยู่ ประตูทุกบานปิดตาย เข้าฐานไม่ได้', '🚪', false);
    if (g.hq?.sl == null || !D.GHQ_ROOMS[g.hq.sl]) return toast(a, 'แก๊งยังไม่มีฐาน', '🏴', false);
    if (Math.hypot(a.x - (g.hq.tx + HQC.w / 2), a.y - (g.hq.ty + HQC.h)) > 3.5) return toast(a, 'เดินไปที่ประตูฐานก่อน', '🚪', false);
    if (!cd(a, 'door', 1200, true)) return;
    const r = D.GHQ_ROOMS[g.hq.sl]; if (g.note) toast(a, `📌 ประกาศแก๊ง: ${g.note}`, '📌'); return teleport(a, r.spawn.x, r.spawn.y);
  }
  if (op === 'gduse') {   // 🪑 any member: sit / drink / eat / have fun with a placed piece (rules in gdecor.js)
    if (a.down || !cd(a, 'gduse', 800, true)) return;
    const ar = D.areaAt(a.x, a.y), u = GDC.useOf(g, String(m.k || ''), ar?.gs != null ? { gs: ar.gs, out: !!ar.gyard, x: a.x - ar.x, y: a.y - ar.y } : null);
    if (u.err != null) return u.err ? toast(a, u.err, '🏴', false) : undefined;
    if (u.u === 'sit' || u.u === 'sleep') {
      const id = 'gd' + g.id + ':' + m.k;
      for (const o of online.values()) if (o !== a && o.seat === id) return toast(a, u.u === 'sleep' ? 'เตียงนี้มีคนนอนแล้ว' : 'ที่นั่งนี้มีคนนั่งแล้ว', '🪑', false);
      if (u.u === 'sleep') {   // 🛏️ gang bed: lie down (energy x2 while lying) + a nap like at home, sharing its 2-min wait
        standUp(a); a.pose = 'bed'; a.seat = id; place(a, ar.x + u.x, ar.y + u.y); sendRoster();
        if (!sleepCd(a, true)) return toast(a, `นอนพักบน${u.n} (เดินเพื่อลุก) · ทุกเตียงใช้เวลาพักร่วมกัน นอนได้อีกใน ${Math.ceil(((a.cd.homesleep || 0) - now()) / 1000)} วินาที`, '😴');
        const e = Math.min(eCap(a), a.energy + GDC.UC.sleep.energy) - a.energy; enLog(a, e, 'นอนที่ฐานแก๊ง'); a.energy += e;
        a.health = Math.min(hCap(a), a.health + 3); sleepWell(a); joy(a, 3); markMe(a);
        return toast(a, `นอนหลับบน${u.n} พลังงาน +${Math.round(e)}${gdPop(a, g, u.u)} (เดินเพื่อลุก)`, '😴');
      }
      standUp(a); a.pose = 'seat'; a.seat = id; place(a, ar.x + u.x, ar.y + u.y + .15); sendRoster(); if (cd(a, 'sitjoy', 10 * 60e3, true)) joy(a, 3);
      return toast(a, `นั่ง${u.n}${gdPop(a, g, u.u)} (เดินเพื่อลุก)`, '🛋️');
    }
    if (u.u === 'game') {   // 🕹️ free mini-game: the end comes back through 'fair' op 'end' (hqGameEnd)
      const gk = GDC.GAME[GDC.base(m.k)], G0 = D.ARCADE.games[gk] || D.FAIR.games[gk]; if (!G0 || !cd(a, 'fairg', 1500)) return;
      a.fairG = { k: gk, t: now(), id: crypto.randomBytes(6).toString('hex'), hq: g.id }; gangRoll(g);
      const b = g.hqb?.w === g.week && g.hqb[gk], ps = gdPop(a, g, u.u); toast(a, `🕹️ ${G0.name}${ps}`, '🕹️');
      return send(a, { t: 'fairgo', k: gk, id: a.fairG.id, name: G0.name + (b ? ` · สถิติแก๊ง ${b[1]} (${b[0]})` : ''), icon: G0.icon || '🎯' });
    }
    if (!GDC.UC[u.u] && u.u !== 'fun') return;   // plan / board / mail: the client opens those itself
    if (u.u === 'fun') { if (!cd(a, 'gdfun', 10 * 60e3)) return; joy(a, 4); return toast(a, `${u.n} กับเพื่อนแก๊ง · ความสุขเพิ่ม${gdPop(a, g, u.u)}`, '🎉'); }
    const C = GDC.UC[u.u]; if (!cd(a, 'gdeat', 3 * 60e3)) return;
    if (!pay(a, C.p)) { a.cd.gdeat = 0; return; }
    g.bank += C.p; gdirty();
    if (C.energy) { const e = Math.min(eCap(a), a.energy + C.energy) - a.energy; enLog(a, e, 'ฐานแก๊ง'); a.energy += e; }
    if (C.hunger) eatFeed(a, C.hunger, 'ฐานแก๊ง');
    return toast(a, `${u.n} · จ่าย ${money(C.p)} เข้าคลังแก๊ง${gdPop(a, g, u.u)}`, u.u === 'food' ? '🍖' : '🥤');
  }
  if (op === 'gdparty') {   // 🎉 BBQ party (rules in gdecor.js)
    const err = GDC.partyWhy(g, role, dayKey()); if (err) return toast(a, err, '🎉', false);
    g.bank -= GDC.PARTY.cost; g.party = { day: dayKey(), until: now() + GDC.PARTY.ms, who: [] }; gdirty();
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { toast(o, `🎉 ${a.name} จัดปาร์ตี้หมูกระทะที่ฐานแก๊ง! เข้าฐานภายใน 30 นาที รับเงินงานเพิ่ม (ยิ่งคนมาเยอะยิ่งได้มาก)`, '🎉', true); markMe(o); } }
    return;
  }
  if (op === 'gdnote') {   // 📌 the boss/vice pins a note on the gang board
    if (role === 'mem') return toast(a, 'เฉพาะหัวหน้า/รองหัวหน้าแก๊ง', '📌', false);
    if (muted(a) || !cd(a, 'gdnote', 5000)) return;
    g.note = clean(m.text, 120); gdirty();
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { if (g.note && o !== a) toast(o, `📌 ประกาศแก๊ง: ${g.note}`, '📌'); markMe(o); } }
    return toast(a, g.note ? 'ติดประกาศแล้ว' : 'ลบประกาศแล้ว', '📌');
  }
  if (op === 'gdmail') {   // 📮 the gang mailbox: one letter to every member (in the HQ, once per 30 min)
    const text = clean(m.text, 300); if (!text || muted(a) || !inMyHq(a)) return;
    if (!cd(a, 'gdmail', 30 * 60e3)) return;
    let n = 0;
    for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (!o || o === a || blocks(o, a)) continue;
      mailTrim(o.mail = [{ id: now() + '' + (mailSeq = (mailSeq + 1) % 1000), from: a.name, text: '[🏴 ' + g.name + '] ' + text, t: now(), read: 0 }, ...(o.mail || [])]);
      markMe(o); n++; if (o.ws) { send(o, { t: 'mail', list: o.mail }); toast(o, `📬 จดหมายแก๊งจาก ${a.name}`, '📬'); } }
    if (!n) { a.cd.gdmail = 0; return toast(a, 'แก๊งยังไม่มีสมาชิกคนอื่นให้ส่ง', '📮', false); }
    dirty = true; stat(a, 'mails'); return toast(a, `ส่งจดหมายถึงสมาชิก ${n} คนแล้ว`, '📮');
  }
  if (!cd(a, 'gdop', 300, true)) return;   // a drag or a 🔄 sends the whole HQ list to everyone: not faster than this
  if (op === 'gdstyle') {   // 🎨 HQ floor / wallpaper (rules in gstyle.js)
    const r = GST.style(g, m, role, { floors: D.HOME_FLOORS, walls: D.HOME_WALLS }); if (r.err) return toast(a, r.err, '🎨', false);
    gdirty(); for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) markMe(o); } hqSend();
    return toast(a, r.paid ? `ซื้อลาย${r.name} ${money(r.paid)} จากคลังแก๊ง` : `เปลี่ยนเป็นลาย${r.name}แล้ว`, '🎨');
  }
  const ar = D.areaAt(a.x, a.y), r = GDC.apply(g, role, m, ar?.gs != null ? { gs: ar.gs, out: !!ar.gyard, x: a.x - ar.x, y: a.y - ar.y } : null);
  if (r.err != null) return r.err ? toast(a, r.err, '🏴', false) : undefined;
  if (r.ok) toast(a, r.ok, op === 'gdsell' ? '♻️' : '🛋️');
  gdirty(); for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) markMe(o); }   // every member's storage bar stays right
  if (op !== 'gdbuy') hqSend();
}
function gdPop(a, g, u) {   // 🎢 using an HQ piece: energy + health pop (once a minute, harder in a richer HQ) + a 30-min buff by kind
  let s = '';
  if (cd(a, 'gdpop', GDC.POP.cd, true)) {
    const p = GDC.pop(GDC.lux(g)), e = Math.min(eCap(a), a.energy + p.e) - a.energy, h = Math.min(hCap(a), a.health + p.h) - a.health;
    if (e > 0) { enLog(a, e, 'ของใช้ฐานแก๊ง'); a.energy += e; } if (h > 0) a.health += h;
    if (e > 0 || h > 0) s += ` · ⚡+${Math.round(e)} ❤️+${Math.round(h)}`;
  }
  const k = BF.gang(a, u, now()); if (k) s += ` · บัพ ${BF.BUFFS[k].icon}${BF.BUFFS[k].name} 30 นาที`;
  markMe(a); return s;
}
function ghqFit(g) {   // 🏠 room + garden grow with the gang level (rows from gdecor.js); returns the changed tiles
  const sl = g.hq?.sl, set = []; if (sl == null) return set;
  for (const [A, out] of [[D.GHQ_ROOMS[sl], false], [D.GHQ_YARDS[sl], true]]) if (A) GDC.tiles(g.lvl, out).forEach((row, j) => [...row].forEach((c, i) => { if (D.setTile(A.x + i, A.y + j, c)) set.push([A.x + i, A.y + j, c]); }));
  return set;
}
function hqTiles(h, put) {   // turn the base solid (put) or give back what was there; returns the changed tiles
  const [x0, y0, x1, y1] = GHQ.rect(h.tx, h.ty), ch = []; let i = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++, i++) { const c = put ? 'o' : h.orig[i]; if (D.setTile(x, y, c)) ch.push([x, y, c]); }
  return ch;
}
let hqBack = [];    // ↩️ gangs whose house went when the districts were drawn anew on 23 Dec: they build again free of charge (once per town: dst.back)
let hqMoved = [];   // gangs whose HQ had to step aside at this boot: their members get a letter once the accounts are in
function hqRefit() {   // 🗺️ at boot, before any base is put down (rules in ghq.js)
  const L = [...gangs.values()].filter(g => g.hq);
  for (const g of L) {
    const h = g.hq, ar = hqArea(h); h.did ??= DSR.oldAt(ar, h.tx + HQC.w / 2, h.ty + HQC.h / 2);   // (its district is written on it since 23 Dec)
    const to = GHQ.refit(D.TILES, h, D.STATIONS.filter(t => t.area === ar), L.filter(o => o !== g).map(o => GHQ.rect(o.hq.tx, o.hq.ty)), (x, y) => D.areaAt(x, y)?.id === ar && DSR.at(ar, x, y) === h.did);
    if (to) { [h.tx, h.ty] = to; hqMoved.push(g); }
    const [x0, y0, x1, y1] = GHQ.rect(h.tx, h.ty); h.orig = ''; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) h.orig += D.TILES[y][x];
  }
}
function hqDrop(g, why) {
  if (!g?.hq) return; const set = hqTiles(g.hq, false), sl = g.hq.sl, fx = g.hq.tx + HQC.w / 2, fy = g.hq.ty + HQC.h + 1; g.hq = null; gdirty();
  for (const o of online.values()) if (D.areaAt(o.x, o.y)?.gs === sl) teleport(o, fx, fy);   // nobody stays inside: the slot goes to the next gang
  if (set.length) broadcast({ t: 'tiles', set }); hqSend();
  if (why) for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { toast(o, `🏚️ ฐานแก๊งถูกรื้อ: ${why}`, '🏠', true); markMe(o); } else if (o && g.mem[l].r !== 'mem') sysMail(o, `🏚️ ฐานแก๊ง ${g.name} ถูกรื้อ: ${why} · ของแต่งในฐานยังอยู่ครบในคลังแก๊ง ยึดย่านได้เมื่อไหร่ตั้งฐานใหม่ได้`); }
}
function hqNight() {   // after the nightly judging: lost district or no upkeep = taken down
  for (const g of gangs.values()) {
    if (!g.hq) continue;
    const did = GHQ.home(dst.hold, g.id, g.hq.did); if (!did) { hqDrop(g, 'แก๊งไม่มีย่านเหลือแล้ว'); continue; } g.hq.did = did;
    if (g.bank < HQC.upkeep) { hqDrop(g, `เงินคลังไม่พอจ่ายค่าส่วนกลาง ${money(HQC.upkeep)}`); continue; }
    g.bank -= HQC.upkeep; gdirty();
  }
}
function hqOp(a, g, m) {
  if (m.op === 'hqdrop') { if (g.mem[lk(a)].r !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊ง', '🏠', false); hqDrop(g, `${a.name} รื้อฐานเอง`); return; }
  if (g.mem[lk(a)].r !== 'boss') return toast(a, 'เฉพาะหัวหน้าแก๊งตั้งฐานได้', '🏠', false);
  if (g.hq) return toast(a, 'แก๊งมีฐานแล้ว รื้อฐานเดิมก่อนถึงจะย้ายได้', '🏠', false);
  const L = HQLOTS[m.lot], s = Math.floor(+m.s), tx = L ? L[0] : Math.floor(+m.tx), ty = L ? L[1] : Math.floor(+m.ty);   // m.lot = one of the town's lots, picked from the gang window; else the ground the boss stands on
  if (!HQC.styles[s] || !Number.isFinite(tx) || !Number.isFinite(ty)) return;
  if (!L && Math.hypot(a.x - (tx + HQC.w / 2), a.y - (ty + HQC.h)) > 6) return toast(a, 'ต้องยืนอยู่ตรงจุดที่จะตั้งฐาน', '🏠', false);
  const ar = D.areaAt(tx + HQC.w / 2, ty + HQC.h / 2)?.id;
  const others = [...gangs.values()].filter(o => o.hq).map(o => GHQ.rect(o.hq.tx, o.hq.ty));
  const did = GHQ.home(dst.hold, g.id, DSR.at(ar, tx + HQC.w / 2, ty + HQC.h / 2)); if (!did) return toast(a, 'แก๊งต้องยึดย่านได้ก่อน ถึงจะตั้งฐานได้', '🗺️', false);
  const err = GHQ.why(D.TILES, tx, ty, D.STATIONS.filter(t => t.area === ar), others, L ? () => true : hqMine(g)); if (err) return toast(a, `ตั้งฐานตรงนี้ไม่ได้: ${err}`, '🚫', false);
  const cost = g.hqf ? 0 : HQC.cost; if (g.bank < cost) return toast(a, `เงินคลังไม่พอ ตั้งฐานใช้ ${money(cost)}`, '💸', false);
  const [x0, y0, x1, y1] = GHQ.rect(tx, ty); let orig = ''; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) orig += D.TILES[y][x];
  const sl = hqSlot(); if (sl < 0) return toast(a, 'ฐานแก๊งในเมืองเต็มแล้ว', '🏠', false);
  g.bank -= cost; delete g.hqf; g.hq = { s, tx, ty, orig, t: now(), sl, did }; gdirty();
  GDC.ensureWh(g); const set = [...hqTiles(g.hq, true), ...ghqFit(g)]; if (set.length) broadcast({ t: 'tiles', set }); hqSend();
  { const e = GHQ.exitAt(tx, ty, D.blocked); if (e) for (const o of online.values()) if (o.x >= x0 - .3 && o.x < x1 + 1.3 && o.y >= y0 - .3 && o.y < y1 + 1.3) teleport(o, e.x, e.y); }   // whoever stood on that lawn steps out in front of the new house
  feed(L ? `🏠 แก๊ง ${g.icon} ${g.name} ตั้งฐาน ${HQC.styles[s]} แล้ว! อยู่${L[2]}` : `🏠 แก๊ง ${g.icon} ${g.name} ตั้งฐาน ${HQC.styles[s]} ที่${distName(did)}!`);
  for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) { toast(o, `🏠 แก๊งตั้งฐาน ${HQC.styles[s]} แล้ว!`, '🎉', true); markMe(o); } }
}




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
// ------------------------------------------------------------------ ZOMBIE NIGHT: every 13th (Bangkok) at 20:00, the dead rise
// 60s warning to get out of buildings -> anyone still inside is overrun (dead, back at the square); zombies come in waves
// wherever living players are and chase them; survive to the end = a reward by mail. Buildings stay unsafe (doors sealed) all wave.
const GN = require('./ghostnight'), ZR = require('./zombie');   // ZR: how many / how fast it ramps up
const ZN = { warn: 60e3, dur: 5 * 60e3, waveEvery: 70e3, cap: 90,
  near: { r: 16 },   // between waves: keep ZR.nearWant(wave) zombies within r tiles of every survivor, new ones crawl out ZR.SPAWN_R tiles away
  prize: { money: 2000, gems: 1 },   // 4 nights a day now (was 5,000 + 💎5 once a month)
  kinds: { walk: { speed: 1.6, r: .7, name: 'ซอมบี้' }, girl: { speed: 1.8, r: .7, name: 'ซอมบี้สาว' }, run: { speed: 3.2, r: .7, name: 'ซอมบี้วิ่ง' }, brute: { speed: 1.3, r: 1.05, name: 'ซอมบี้ยักษ์' } },
  // edge guards: on each of the 4 sides of the map, 2 fast runners + 1 fat one patrol the edge and run down anyone hugging it
  guard: { band: 13, side: [['run', 3.5, 'ซอมบี้วิ่งไว'], ['run', 3.5, 'ซอมบี้วิ่งไว'], ['brute', 1.7, 'ซอมบี้อ้วน']] } };
let zn = null, znDone = '', znSeq = 0, znAnnounced = '';
const znAlive = a => zn?.ph === 'on' && zn.alive.has(a.id);
const znIn = a => !!(zn && (zn.ph === 'warn' ? zn.joined?.has(a.id) : zn.alive?.has(a.id)));
const zombies = () => npcs.filter(n => n.zb && !n.mz);   // (☠️ the toxic forest's own zombies, n.mz, live by their own rules)
function znId() { let id; do id = -(9000 + (znSeq++ % 900)); while (npcs.some(n => n.id === id)); return id; }   // ids recycle (cap < 900), never two at once
// 👁 spectators: who (bitten / sitting out) is watching which survivor right now; survivors see how many are watching
function specCount(set, a) { let all = 0, me = 0; for (const o of online.values()) if (o.specOn && !set.has(o.id) && set.has(o.specOn)) { all++; if (o.specOn === a.id) me++; } return [all, me]; }
let specQ = null;
function specChanged() { if (specQ) return; specQ = setTimeout(() => { specQ = null; if (zn?.ph === 'on') znSendAll(); if (ww?.ph === 'on') wwSendAll(); }, 400); }
function znState(a) {
  if (!zn) return { t: 'zn', ph: 'off' };
  const names = zn.ph === 'on' ? [...zn.alive].map(id => online.get(id)?.name).filter(Boolean).slice(0, 30) : [];
  return { t: 'zn', ph: zn.ph, end: zn.ph === 'warn' ? zn.t0 : zn.end, wave: zn.wave || 0, alive: zn.alive?.size || 0, joined: zn.joined?.has(a.id) ? 1 : 0, names, ids: zn.ph === 'on' && !zn.alive.has(a.id) ? [...zn.alive].slice(0, 60) : [], aliveIds: zn.ph === 'on' ? [...zn.alive].slice(0, 120) : [], deadIds: zn.ph === 'on' ? [...zn.dead].slice(0, 120) : [], joinedIds: zn.ph === 'warn' ? [...zn.joined].slice(0, 120) : [], me: zn.ph === 'on' ? (zn.alive.has(a.id) ? 'alive' : zn.dead.has(a.id) ? 'dead' : 'out') : '', ...(zn.ph === 'on' ? (([w, wm]) => ({ watch: w, watchMe: wm }))(specCount(zn.alive, a)) : {}) };
}
function znSendAll() { for (const o of online.values()) send(o, znState(o)); }
function znStart(t, test) {
  zn = { ph: 'warn', t0: t + (test ? 15e3 : ZN.warn), joined: new Set(), alive: new Set(), dead: new Set(), wave: 0, test };
  if (!test) { znDone = GN.slot(t).key; dirty = true; }
  feed('🧟 คืนปล่อยผี! ซอมบี้กำลังบุกเมือง ออกจากอาคารด่วน!');
  for (const o of online.values()) toast(o, `🧟 ซอมบี้กำลังบุกเมือง! ออกจากอาคารภายใน ${Math.round((zn.t0 - t) / 1000)} วินาที คนที่อยู่ในอาคารจะโดนรุมกิน`, '☣️', false);
  znSendAll();
}
// zombie night is fought in town: the park, the housing estate (and its yards) and the temple are closed
const ZN_NOGO = id => id === 'toxic' || id === 'housing' || id === 'temple' || /^yard\d+$/.test(id);
const ZN_BACK = { toxic: 'town_from_toxic', field: 'town_from_field', park: 'town_from_park', housing: 'town_from_housing', temple: 'town_from_temple' };
function znEvict(a) {
  const id = areaId(a); if (!ZN_NOGO(id)) return;
  if (a.fun) rideOff(a);
  const g = D.GATES[ZN_BACK[id] || 'town_from_housing'] || D.SPAWN; teleport(a, g.x, g.y);
  toast(a, '🧟 คืนปล่อยผี: พาคุณกลับเข้าเมืองแล้ว สวนสนุก หมู่บ้านจัดสรร และวัด ปิดชั่วคราว', '🚧', false);
}
function znKill(a, why) {
  if (!znAlive(a)) return;
  zn.alive.delete(a.id); zn.dead.add(a.id);
  if (!a.down) { if (a.fun) rideOff(a); const s = ST.square; const p = standNear('town', s.x + rnd(-2, 2), s.y + rnd(1, 3)) || [D.SPAWN.x, D.SPAWN.y]; teleport(a, p[0], p[1]); }
  send(a, { t: 'zdie', why });
  feed(`🧟 ${a.name} ${why === 'in' ? 'โดนซอมบี้รุมในอาคาร' : 'โดนซอมบี้กัด'} · เหลือผู้รอด ${zn.alive.size} คน`);
  znSendAll();
}
// how far (tiles) a point is from one side of its area: 0 N, 1 E, 2 S, 3 W
function znEdgeD(A, x, y, side) { return side === 0 ? y - A.y : side === 1 ? A.x + A.w - x : side === 2 ? A.y + A.h - y : x - A.x; }
function znGuards(area, pts) {
  zn.guarded = zn.guarded || new Set(); if (zn.guarded.has(area)) return; zn.guarded.add(area);
  const A = D.AREAS.find(r => r.id === area), tiles = walkableIn(area);
  for (let side = 0; side < 4; side++) {
    const band = tiles.filter(([x, y]) => { const d = znEdgeD(A, x + .5, y + .5, side); return d > 1.5 && d < 7; }); if (!band.length) continue;
    ZN.guard.side.forEach(([kind, speed, name], i) => {
      const [x, y] = pick(band);
      const z = { id: znId(), zb: kind, name, area, x: x + .5, y: y + .5, f: 2, path: [], wait: 1.5 + i * .4, speed: speed * rnd(.95, 1.05), zt: 0, g: 'm', look: {}, side, band, guard: 1,
        next: () => znGuardGoal(z), stay: () => .15 };
      npcs.push(z); pts.push([area, z.x, z.y]);
    });
  }
}
// a guard chases living players who come within `band` tiles of its edge; otherwise it walks up and down that edge
function znGuardGoal(z) {
  const A = D.AREAS.find(r => r.id === z.area); let best = null, bd = 1e9;
  for (const o of online.values()) if (znAlive(o) && areaId(o) === z.area && znEdgeD(A, o.x, o.y, z.side) < ZN.guard.band) { const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < bd) { bd = d; best = o; } }
  z.tgt = best;
  if (best) return znLead(z, best);
  const [x, y] = pick(z.band); return [x + .5, y + .5];
}
// where to run to: straight at the target when close, else where it will be (its speed × the time to get there), so zombies cut you off
function znLead(z, o) {
  const d = Math.hypot(o.x - z.x, o.y - z.y), v = o.zv;
  if (!v || d < 2.5 || z.lead === 0) return [o.x, o.y];
  const T = Math.min(2.5, d / Math.max(1, z.speed)) * (z.lead || 1);
  for (let k = 1; k >= 0.2; k -= .2) { const x = o.x + v[0] * T * k, y = o.y + v[1] * T * k; if (!D.blocked(x, y) && areaId({ x, y }) === z.area) return [x, y]; }
  return [o.x, o.y];
}
function znSpawn(t) {
  zn.wave++; const pts = [], last = t + ZN.waveEvery >= zn.end;
  const areas = new Map();
  for (const o of online.values()) if (znAlive(o)) { const id = areaId(o); if (D.AREAS.find(r => r.id === id)?.kind === 'map') (areas.get(id) || areas.set(id, []).get(id)).push(o); }
  if (ZR.guardsOn(zn.wave)) for (const area of areas.keys()) znGuards(area, pts);   // wave 1 = warm-up, no edge guards
  for (const [area, ps] of areas) {
    const n = ZR.waveN(zn.wave, ps.length), tiles = walkableIn(area);
    for (let i = 0; i < n && zombies().length < ZN.cap; i++) {
      let p = null;
      for (let k = 0; k < 30 && !p; k++) { const [x, y] = pick(tiles), d = Math.min(...ps.map(o => Math.hypot(o.x - x - .5, o.y - y - .5))); if (d > 11 && d < 26) p = [x + .5, y + .5]; }
      if (!p) { const [x, y] = pick(tiles); if (Math.min(...ps.map(o => Math.hypot(o.x - x - .5, o.y - y - .5))) > 6) p = [x + .5, y + .5]; }
      if (!p) continue;
      const r = Math.random(), kind = last && i < 2 ? 'brute' : r < ZR.runP(zn.wave) ? 'run' : r < .7 ? 'walk' : 'girl', K = ZN.kinds[kind];
      const z = { id: znId(), zb: kind, name: K.name, area, x: p[0], y: p[1], f: 2, path: [], wait: 1.2, speed: K.speed * rnd(.92, 1.08), zt: 0, g: 'm', look: {}, lead: i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : .6,   // some chase, some cut you off
        next: () => znGoal(z), stay: () => .15 };
      npcs.push(z); pts.push([area, +p[0].toFixed(1), +p[1].toFixed(1)]);
    }
  }
  npcRosterDirty = true;
  if (pts.length) broadcast({ t: 'zspawn', p: pts, wave: zn.wave });
  for (const o of online.values()) if (znAlive(o)) toast(o, `🧟 ซอมบี้ระลอก ${zn.wave}${last ? ' (ระลอกสุดท้าย! ซอมบี้ยักษ์มาแล้ว)' : ''} โผล่มาแล้ว วิ่งหนีให้รอด!`, '🧟', false);
}
// the map is big: between waves zombies keep crawling out close to every survivor so nobody gets to rest,
// and the ones left far behind (no survivor within 32 tiles) sink back into the ground
function znTrickle(t) {
  if (!zn.wave || t < (zn.tr || 0)) return; zn.tr = t + 2500;
  const live = [...online.values()].filter(znAlive), pts = [], N = ZN.near;
  for (const z of zombies()) if (!z.guard && !live.some(o => areaId(o) === z.area && Math.hypot(o.x - z.x, o.y - z.y) < 32)) { npcs.splice(npcs.indexOf(z), 1); npcRosterDirty = true; }
  const want = ZR.nearWant(zn.wave);
  for (const o of live.sort(() => Math.random() - .5)) {
    const area = areaId(o); if (D.AREAS.find(r => r.id === area)?.kind !== 'map') continue;
    let n = zombies().filter(z => z.area === area && Math.hypot(o.x - z.x, o.y - z.y) < N.r).length;
    for (let k = 0; k < 2 && n < want && zombies().length < ZN.cap; k++) {
      let p = null;
      for (let j = 0; j < 40 && !p; j++) {
        const ang = rnd(0, 6.283), r = rnd(...ZR.SPAWN_R), x = Math.floor(o.x + Math.cos(ang) * r) + .5, y = Math.floor(o.y + Math.sin(ang) * r) + .5;
        if (!D.blocked(x, y) && D.TILES[Math.floor(y)]?.[Math.floor(x)] !== 'D' && D.areaAt(x, y)?.id === area && live.every(q => Math.hypot(q.x - x, q.y - y) > 7)) p = [x, y];
      }
      if (!p) break;
      const rr = Math.random(), kind = rr < ZR.runP(zn.wave, 1) ? 'run' : rr < .7 ? 'walk' : 'girl', K = ZN.kinds[kind];
      const z = { id: znId(), zb: kind, name: K.name, area, x: p[0], y: p[1], f: 2, path: [], wait: 1, speed: K.speed * rnd(.92, 1.08), zt: 0, g: 'm', look: {}, lead: Math.random() < .4 ? 0 : 1,
        next: () => znGoal(z), stay: () => .15 };
      npcs.push(z); pts.push([area, +p[0].toFixed(1), +p[1].toFixed(1)]); n++;
    }
  }
  if (pts.length) { npcRosterDirty = true; broadcast({ t: 'zspawn', p: pts, wave: zn.wave }); }
}
// who a zombie goes for: the nearest living player in its area, else it shuffles about
function znGoal(z) {
  let best = null, bd = 1e9;
  for (const o of online.values()) if (znAlive(o) && areaId(o) === z.area) { const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < bd) { bd = d; best = o; } }
  z.tgt = best;
  if (best) return znLead(z, best);
  const [x, y] = pick(walkableIn(z.area)); return [x + .5, y + .5];
}
function znEnd(t) {
  const alive = [...zn.alive].map(id => online.get(id)).filter(Boolean);
  for (const a of alive) { sysMail(a, `📜 จดหมายผู้รอดชีวิต\n\nถึง ${a.name}\n\nคืนนี้เมืองของเราเผชิญกับฝูงซอมบี้ แต่คุณเอาตัวรอดมาได้จนฟ้าสาง! ความกล้าหาญและไหวพริบของคุณทำให้ทุกคนมีความหวัง\n\nทางเมืองขอมอบรางวัลผู้รอดชีวิตเป็นของขวัญ แล้วเจอกันใหม่คืนวันที่ 13 เดือนหน้า... ถ้ากล้า 🧟`, { ...ZN.prize }); stat(a, 'zsurvive'); joy(a, 10); }
  for (const z of zombies()) npcs.splice(npcs.indexOf(z), 1);
  npcRosterDirty = true;
  feed(alive.length ? `🌅 ฟ้าสางแล้ว ซอมบี้หายไปหมด · ผู้รอดชีวิต ${alive.length} คน: ${alive.slice(0, 8).map(a => a.name).join(', ')}${alive.length > 8 ? ' ...' : ''}` : '🌅 ฟ้าสางแล้ว ซอมบี้หายไปหมด · คืนนี้ไม่มีใครรอดเลย!');
  const was = zn; zn = null;
  for (const o of online.values()) { send(o, { t: 'zn', ph: 'end', won: was.alive.has(o.id) ? 1 : 0, n: alive.length, names: alive.map(a => a.name).slice(0, 30), ids: alive.map(a => a.id) }); }
}
// 🚫 zombie night + werewolf night switched off (user 21 Dec); admin ⚙️ can still start one to test
const NIGHTS_OFF = true;
function znTick() {
  const t = now(), sl = GN.slot(t), hm = GN.hhmm(sl.at);   // 🧟 once in every 6 hours, at a random time (server/ghostnight.js)
  if (!NIGHTS_OFF && !zn && znDone !== sl.key) {
    const w = sl.at - t, k = sl.key + (w <= 5 * 60e3 ? 'b' : 'a');
    if (w > 0 && w <= 30 * 60e3 && znAnnounced !== k) {
      if (!znAnnounced.startsWith(sl.key)) pushAll('🧟 ซอมบี้กำลังจะบุกเมือง!', `${hm} น. เข้าเกมมาเอาตัวรอด รอดจนจบรับ ${money(ZN.prize.money)} + 💎${ZN.prize.gems}`, 'zn');
      znAnnounced = k;
      feed(`🌕 คืนปล่อยผี! ซอมบี้จะบุกเมืองเวลา ${hm} น. เตรียมตัวให้พร้อม`);
      for (const o of online.values()) if (now() - (o.created || 0) > 10 * 60e3) toast(o, `🌕 ${hm} น. ซอมบี้จะบุกเมือง! อยู่นอกอาคารแล้วเอาตัวรอดให้ได้ รับรางวัลผู้รอดชีวิต`, '🧟');
    }
    if (w <= 0 && w > -30 * 60e3 && !evBusy('zn')) znStart(t);
  }
  if (!zn) return;
  if (zn.ph === 'warn' && t >= zn.t0) {
    zn.ph = 'on'; zn.end = t + (zn.test ? 150e3 : ZN.dur); zn.next = t;
    for (const o of online.values()) if (!hidden(o) && o.login && zn.joined?.has(o.id)) zn.alive.add(o.id);
    for (const o of online.values()) if (znAlive(o) && (D.areaAt(o.x, o.y)?.kind === 'room' || o.down)) znKill(o, 'in');
    znSendAll();
  }
  if (zn.ph !== 'on') return;
  if (!zn.alive.size && !zn.allDead) zn.allDead = t;
  if (t >= zn.end || zn.allDead && t - zn.allDead > 8000) return znEnd(t);
  if (t >= zn.next && t < zn.end - 25e3) { zn.next = t + (zn.test ? 40e3 : ZN.waveEvery); znSpawn(t); }
  if (t < zn.end - 15e3) znTrickle(t);
  for (const o of online.values()) if (znAlive(o) && (D.areaAt(o.x, o.y)?.kind === 'room' || o.down)) znKill(o, 'in');
  for (const o of online.values()) if (znAlive(o)) znEvict(o);
  for (const o of online.values()) if (znAlive(o)) {   // each survivor's running speed (smoothed), for zombies that head them off
    const p = o.zp, dt = p ? (t - p[2]) / 1000 : 0;
    if (p && dt > 0 && dt < 2 && areaId(o) === p[3]) { const vx = (o.x - p[0]) / dt, vy = (o.y - p[1]) / dt, ok = Math.hypot(vx, vy) < 12; o.zv = ok ? [((o.zv?.[0] || 0) + vx) / 2, ((o.zv?.[1] || 0) + vy) / 2] : null; }
    o.zp = [o.x, o.y, t, areaId(o)];
  }
  for (const z of zombies()) {
    if (z.wait > 0) continue;
    const tg = z.tgt;
    if (tg && znAlive(tg) && areaId(tg) === z.area && Math.hypot(tg.x - z.x, tg.y - z.y) < ZN.kinds[z.zb].r) { znKill(tg, 'bite'); z.wait = 1.5; z.path = []; continue; }
    if (t > z.zt) { z.zt = t + 700 + Math.random() * 300; z.path = []; }   // re-aim at a moving target
    else if (tg && Math.hypot(tg.x - z.x, tg.y - z.y) < 1.6) z.path = [[tg.x, tg.y]];
  }
  if (t % 5000 < 250) znSendAll();
}
setInterval(() => { try { if (online.size || zn) znTick(); } catch (e) { console.error('znTick', e); } }, 250).unref?.();
// ------------------------------------------------------------------ ☠️ ป่าพิษ glue (rules: server/toxic.js)
// Each visit rolls its own rocks/ore (a.tox, not saved). No PPE = health drains every second. Zombies (n.mz) wander near
// where they rose and only chase a player inside their range; get far enough away and they give up.
const TX = require('./toxic');
function txEnter(a) {
  if (a.ride) { a.ride = ''; a.mvb = moveCap(a); markMe(a); sendRoster(); }   // ⛏️ no vehicles in the mine
  const g = D.GATES.toxic_in; a.tox = { nodes: TX.roll(walkableIn('toxic').filter(([x, y]) => !require('./toxicplan').onTrail(x, y)), [[g.x, g.y]]) }; send(a, { t: 'tox', n: a.tox.nodes });
  toast(a, GR.level(a, 'ppe') ? '☠️ ป่าพิษ: ใส่ชุด PPE แล้ว ปลอดภัยจากอากาศพิษ · ระวังซอมบี้!' : '☠️ ไม่มีชุด PPE! อากาศพิษกินสุขภาพทุกวินาที รีบออกหรือไปซื้อที่ 🔨 โรงช่างคราฟ', '☠️', !!GR.level(a, 'ppe'));
}
const mzs = () => npcs.filter(n => n.mz);
function mzGoal(z) {
  const o = z.tgt; if (o) { const d = Math.hypot(z.x - o.x, z.y - o.y) || 1; return d < .7 ? null : [o.x + (z.x - o.x) / d * .6, o.y + (z.y - o.y) / d * .6]; }   // beside you, not on you
  const near = walkableIn('toxic').filter(([x, y]) => Math.hypot(x - z.home[0], y - z.home[1]) < 7); const [x, y] = pick(near.length ? near : walkableIn('toxic')); return [x + .5, y + .5];
}
let txSec = 0;
function txTick() {
  const t = now(), ins = [...online.values()].filter(o => areaId(o) === 'toxic' && !o.down);
  for (const o of online.values()) if (o.tox && areaId(o) !== 'toxic') { o.tox = null; send(o, { t: 'tox', n: null }); }
  for (const o of ins) if (!o.tox) txEnter(o);
  if (!ins.length) { if (mzs().length) { for (const z of mzs()) npcs.splice(npcs.indexOf(z), 1); npcRosterDirty = true; } return; }
  const C = TX.CFG, tiles = walkableIn('toxic');
  for (let k = mzs().length; k < C.zombies; k++) {   // keep the forest stocked, rising out of sight
    let p = null; for (let j = 0; j < 30 && !p; j++) { const [x, y] = pick(tiles); if (ins.every(o => Math.hypot(o.x - x, o.y - y) > 10)) p = [x + .5, y + .5]; }
    if (!p) break;
    const z = { id: znId(), zb: pick(['walk', 'girl', 'walk', 'brute']), mz: 1, name: 'ซอมบี้ป่าพิษ', area: 'toxic', x: p[0], y: p[1], home: p, f: 2, path: [], wait: 1, speed: rnd(1.3, 1.7), zt: 0, bt: 0, g: 'm', look: {},
      next: () => mzGoal(z), stay: () => z.tgt ? .1 : rnd(1.5, 4) };
    npcs.push(z); npcRosterDirty = true;
  }
  for (const z of mzs()) {
    let o = z.tgt;
    if (o && (o.down || !online.has(o.id) || areaId(o) !== 'toxic' || Math.hypot(o.x - z.x, o.y - z.y) > C.leash)) { z.tgt = o = null; z.path = []; z.wait = 1.2; }   // got away: it stops
    if (!o) { let bd = C.aggro; for (const q of ins) { const d = Math.hypot(q.x - z.x, q.y - z.y); if (d < bd) { bd = d; o = q; } } if (o) { z.tgt = o; z.path = []; z.wait = 0; } continue; }
    const d = Math.hypot(o.x - z.x, o.y - z.y);
    if (d < C.bite && t > z.bt) {
      z.bt = t + C.biteMs; const dmg = TX.bite(GR.bonus(GR.level(o, 'ppe')));
      o.health = Math.max(0, o.health - dmg); send(o, { t: 'tbite', d: dmg }); markMe(o);
      if (o.health <= 0) { knockOut(o); feed(`🧟 ${o.name} โดนซอมบี้ป่าพิษรุมจนหมดสติ`); }
    } else if (t > z.zt) { z.zt = t + 700; z.path = []; } else if (d < 1.6) z.path = d < .7 ? [] : [[o.x + (z.x - o.x) / d * .6, o.y + (z.y - o.y) / d * .6]];   // stop beside you, not on top of you (you could not see yourself)
  }
  if (t - txSec >= 1000) {   // the toxic air, once a second
    txSec = t;
    for (const o of ins) { const dr = TX.drain(GR.level(o, 'ppe')); if (!dr) continue; o.health = Math.max(0, o.health - dr); markMe(o); if (o.health <= 0) { knockOut(o); feed(`☠️ ${o.name} สูดอากาศพิษจนหมดสติ`); } }
  }
}
setInterval(() => { try { if (online.size) txTick(); } catch (e) { console.error('txTick', e); } }, 250).unref?.();
// ------------------------------------------------------------------ 🏚️ บ้านผีสิง: 1–3 players, 3 copies of the house (rules: server/haunt.js)
// Ghosts are npcs (n.hg = kind) moved by npcTick; this glue keeps the queue, starts runs, pays and sends the state.
const HG = require('./haunt'), HGC = HG.CFG;
const FORT = require('./fortune');   // 🔮 real-life horoscope by birth weekday
const hgRuns = new Array(D.HAUNT.n).fill(null);
let hgQ = [], hgQT = 0, hgSolo = new Map(), hgScanT = 0, hgCallT = 0;
const hgRun = a => a && a.hgI != null ? hgRuns[a.hgI] : null;
const hgFrozen = a => !!hgRun(a)?.down[a.id];
const hgPos = (a, inst) => { const r = D.areaAt(a.x, a.y); return r?.rk === 'haunt' && r.hi === inst ? { id: a.id, room: r.hk, x: a.x - r.x, y: a.y - r.y } : { id: a.id, room: -1, x: 0, y: 0 }; };
const hgDayN = a => a.hgd?.d === dayKey() ? a.hgd.n : 0;
const hgNear = a => areaId(a) === 'temple' && Math.hypot(a.x - D.HAUNT.entry.x, a.y - D.HAUNT.entry.y) < 4;
const hgParties = new Map();   // code -> { code, lead, mem: [id...] }
const hgPartyOf = id => { for (const p of hgParties.values()) if (p.mem.includes(id)) return p; return null; };
function hgPartySync(p) { if (!p) return; for (const id of p.mem) { const o = online.get(id); if (o) send(o, hgLobby(o)); } }
function hgPartyLeave(a) {
  const p = hgPartyOf(a.id); if (!p) return;
  p.mem = p.mem.filter(x => x !== a.id);
  if (!p.mem.length) { hgParties.delete(p.code); return; }
  if (p.lead === a.id) p.lead = p.mem[0];
  hgPartySync(p);
}
function hgPartyOp(a, m) {
  if (m.op === 'pcreate') {
    if (!cd(a, 'hgp', 3000, true)) return;
    if (a.hgI != null || a.down || inJail(a)) return toast(a, 'ตอนนี้สร้างตี้ไม่ได้', '🏚️', false);
    hgPartyLeave(a);
    let code; do code = String(rint(1000, 9999)); while (hgParties.has(code));
    const p = { code, lead: a.id, mem: [a.id] }; hgParties.set(code, p);
    toast(a, `👻 สร้างตี้บ้านผีสิงแล้ว! รหัสห้อง: ${code}`, '🏚️');
    return send(a, hgLobby(a));
  }
  if (m.op === 'pjoin') {
    if (a.hgI != null || a.down || inJail(a)) return toast(a, 'ตอนนี้เข้าตี้ไม่ได้', '🏚️', false);
    if (!cd(a, 'hgj', 2500, true)) return;   // no guessing 4-digit codes at speed
    const code = String(m.code || '').replace(/\D/g, '').slice(0, 4), p = hgParties.get(code), ld = p && online.get(p.lead);
    if (!p || (ld && blocks(ld, a))) return toast(a, 'ไม่พบห้องตี้รหัสนี้', '🏚️', false);
    if (p.mem.includes(a.id)) return send(a, hgLobby(a));
    if (p.mem.length >= 3) return toast(a, 'ตี้เต็มแล้ว (สูงสุด 3 คน)', '🏚️', false);
    hgPartyLeave(a); p.mem.push(a.id);
    for (const id of p.mem) { const o = online.get(id); if (o && o !== a) toast(o, `👻 ${a.name} เข้าตี้บ้านผีสิงแล้ว (${p.mem.length}/3)`, '🏚️'); }
    toast(a, `👻 เข้าตี้ห้อง ${code} แล้ว (${p.mem.length}/3)`, '🏚️');
    return hgPartySync(p);
  }
  if (m.op === 'pleave') { hgPartyLeave(a); toast(a, 'ออกจากตี้บ้านผีสิงแล้ว', '🏚️'); return send(a, hgLobby(a)); }
  if (m.op === 'pinvite') {
    if (!cd(a, 'hgp', 3000, true)) return;
    const p = hgPartyOf(a.id); if (!p) return toast(a, 'สร้างตี้ก่อนแล้วค่อยชวนเพื่อน', '🏚️', false);
    if (p.mem.length >= 3) return toast(a, 'ตี้เต็มแล้ว (3/3)', '🏚️', false);
    const o = byPhone.get(String(m.phone || '')) || online.get(+m.id);
    if (!o || !o.ws || o === a || hidden(o) || blocks(o, a)) return toast(a, 'เพื่อนคนนี้ไม่ได้ออนไลน์อยู่', '🏚️', false);
    send(o, { t: 'hginv', code: p.code, from: a.name, n: p.mem.length });
    return toast(a, `📨 ส่งคำชวนเข้าตี้ (${p.code}) ให้ ${o.name} แล้ว`, '👻');
  }
  if (m.op === 'pstart') {
    const p = hgPartyOf(a.id); if (!p || p.lead !== a.id) return toast(a, 'เฉพาะหัวตี้เท่านั้นที่กดเริ่มได้', '🏚️', false);
    const ids = p.mem.filter(id => { const o = online.get(id); return o && o.ws && o.hgI == null && !o.down && !inJail(o); });
    if (ids.length < 2) return toast(a, 'ต้องมีสมาชิกในตี้ที่พร้อมอย่างน้อย 2 คน (ถ้าเล่นคนเดียวกดปุ่มเล่นคนเดียวได้เลย)', '🏚️', false);
    if (!hgStart(ids, now())) return toast(a, 'บ้านผีสิงเต็มทั้ง 3 หลัง รอสักครู่แล้วกดเริ่มใหม่', '🏚️', false);
    hgParties.delete(p.code); return;
  }
}
const hgLobby = a => { const _p = hgPartyOf(a.id); return ({ t: 'hglob', q: hgQ.map(id => online.get(id)?.name || '?'), inQ: hgQ.includes(a.id) ? 1 : 0, left: hgQT && hgQ.includes(a.id) ? Math.max(0, hgQT - now()) : 0, party: _p ? { code: _p.code, lead: _p.lead === a.id ? 1 : 0, mem: _p.mem.map(id => online.get(id)?.name || '?') } : null, sl: hgSolo.has(a.id) ? Math.max(0, hgSolo.get(a.id) - now()) : 0, fee: HGC.fee, win: HGC.win, perDay: HGC.perDay, n: hgDayN(a),
  free: hgRuns.filter(r => !r).length, wins: a.hgw || 0, best: a.hgBest || 0, soloWin: HGC.soloWin, mins: HGC.ms / 60e3 }); };
const hgLobbyAll = () => { for (const id of hgQ) { const o = online.get(id); if (o) send(o, hgLobby(o)); } };
function hgOut(a, lake) { a.hgI = null; a.hgLast = ''; const o = lake ? D.LAKE_EDGE : D.HAUNT.entry; teleport(a, o.x, o.y); send(a, { t: 'hg', on: 0 }); }
function hgStart(ids, t) {
  const inst = hgRuns.findIndex(r => !r); if (inst < 0) return false;
  const solo = ids.length < 2, go = [], paid = new Set();
  for (const id of ids) {
    const a = online.get(id); if (!a || a.hgI != null || a.down || inJail(a)) continue;   // (queued from anywhere: they are brought in)
    const fee = !solo && !a.guest && hgDayN(a) < HGC.perDay;   // 🕯️ once today's 3 paid rounds are done, team entry is free too (no prize either)
    if (fee && !pay(a, HGC.fee)) continue;
    if (fee) paid.add(a);
    go.push(a);
  }
  if (!solo && go.length < 2) { for (const a of go) { if (paid.has(a)) a.money += HGC.fee; toast(a, 'เพื่อนเข้าไม่ได้ คืนค่าธูปเทียนให้ · เล่นคนเดียวแทน', '🏚️', false); } }
  if (!go.length) return true;
  const run = hgRuns[inst] = HG.newRun(go.map(a => a.id), t); run.solo = solo || go.length < 2;
  const R = D.HAUNT.rooms[inst];
  run.names = Object.fromEntries(go.map(a => [a.id, a.name]));
  go.forEach((a, i) => { if (!a.guest && TR.mark(a, 'haunt')) markMe(a); a.hgI = inst; a.hgLast = ''; teleport(a, R[0].x + 5.5 + i * 1.5, R[0].y + 7); toast(a, run.solo ? '🏚️ เล่นคนเดียว: หากุญแจ 3 ดอก + ของทำพิธี 4 อย่าง แล้วไปห้องตั้งศพ' : `🏚️ เข้าบ้านผีสิงแล้ว! หากุญแจ 3 ดอก + ของทำพิธี 4 อย่าง แล้วทุกคนยืนบนเทียนในห้องตั้งศพพร้อมกัน`, '👻'); });
  if (HG.MODS[run.mod]) for (const a of go) toast(a, HG.MODS[run.mod], '🌙');
  run.ghosts.forEach((k, i) => {
    const G0 = HG.GHOSTS[k], r = R[3 + i % 2], sp = HG.SPOTS[r.hk][0];   // they start in the locked rooms and come looking after warpMs
    const z = { id: znId(), hg: k, hgI: inst, name: G0.name, area: r.id, x: r.x + sp[0], y: r.y + sp[1], f: 2, path: [], wait: 4, speed: G0.speed * (run.mod === 'fast' ? 1.15 : 1), zt: 0, g: 'm', look: {}, warpT: t + HGC.warpMs };
    z.next = () => hgGoal(z); z.stay = () => .2; npcs.push(z);
  });
  npcRosterDirty = true;
  return true;
}
function hgGoal(z) {
  const run = hgRuns[z.hgI]; if (!run) return null;
  let best = null, bd = 1e9;
  for (const id of run.ids) { const o = online.get(id); if (!o || run.down[id] || run.out.includes(id) || areaId(o) !== z.area) continue; const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < bd) { bd = d; best = o; } }
  z.tgt = best; if (best) return [best.x, best.y];
  const [x, y] = pick(walkableIn(z.area)); return [x + .5, y + .5];
}
function hgEnd(inst, res) {
  const run = hgRuns[inst]; if (!run) return; run.ph = 'over'; hgRuns[inst] = null;
  for (let i = npcs.length - 1; i >= 0; i--) if (npcs[i].hg && npcs[i].hgI === inst) npcs.splice(i, 1);
  npcRosterDirty = true;
  for (const id of run.ids) {
    const a = online.get(id); if (!a || run.out.includes(id)) continue;
    const got = a.guest ? 0 : HG.reward(run, false, hgDayN(a)); if (got) { a.ledCtx = '🏚️ บ้านผีสิง'; earn(a, got, true); a.ledCtx = null; }
    hgOut(a); send(a, { t: 'hgend', won: 0, got, why: Date.now() >= run.end ? 'time' : 'all' });
    toast(a, `💀 ${Date.now() >= run.end ? 'หมดเวลา' : 'ขวัญหนีกันหมดทีม'}… ผีไล่ออกมาจากบ้าน${got ? ` (ได้ค่าปลอบใจ ${money(got)})` : ''}`, '👻', false);
  }
  if (res === 'win' && run.out.length && !run.solo) feed(`🏚️ ${run.out.map(id => run.names?.[id]).filter(Boolean).join(', ')} ทำพิธีไล่ผีสำเร็จ หนีออกจากบ้านผีสิงได้!`);
}
function hgEscape(a, run) {
  const n = hgDayN(a), got = a.guest ? 0 : HG.reward(run, true, n);
  a.hgd = { d: dayKey(), n: n + 1 }; a.hgw = (a.hgw || 0) + 1;
  const sec = Math.round((now() - run.t0) / 1000), rec = !run.solo && (!a.hgBest || sec < a.hgBest); if (rec) a.hgBest = sec;   // ⏱️ personal best (team runs)
  if (got) { a.ledCtx = '🏚️ บ้านผีสิง'; earn(a, got, true); a.ledCtx = null; }
  joy(a, 8); a.sd = true; dirty = true; markMe(a);
  hgOut(a, EER.hauntLake(Math.random())); send(a, { t: 'hgend', won: 1, got, perfect: run.caught ? 0 : 1, cap: n >= HGC.perDay ? 1 : 0, solo: run.solo ? 1 : 0, sec, rec: rec ? 1 : 0 });
  if (rec && sec < 240) feed(`⏱️ ${a.name} หนีออกจากบ้านผีสิงได้ใน ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} นาที!`);
}
function hgLobbyAct(a, m) {
  if (m.a === 'view') return send(a, hgLobby(a));
  if (m.a === 'unq') { hgQ = hgQ.filter(id => id !== a.id); hgSolo.delete(a.id); if (hgQ.length < 2) hgQT = 0; hgLobbyAll(); return send(a, hgLobby(a)); }   // ❌ cancel before the countdown ends
  if (wwIn(a) || znIn(a)) return toast(a, 'คุณกำลังเข้าร่วมกิจกรรมคืนนี้อยู่ เข้าบ้านผีสิงไม่ได้', '🏚️', false);
  if (a.hgI != null || hgSolo.has(a.id) || !cd(a, 'hgq', 800, true)) return;
  if (m.a === 'solo') { hgQ = hgQ.filter(id => id !== a.id); hgSolo.set(a.id, now() + HG.WAIT.solo); return send(a, hgLobby(a)); }   // ⏳ a short countdown first (can cancel)
  if (m.a === 'queue') {
    if (!a.guest && hgDayN(a) < HGC.perDay && a.money < HGC.fee) return toast(a, `ต้องมีค่าธูปเทียน ${money(HGC.fee)}`, '💸', false);
    if (!hgQ.includes(a.id)) hgQ.push(a.id);
    hgQT = HG.qDue(hgQ.length, hgQT, now());
    if (hgQ.length < HGC.max && now() > hgCallT) {   // 📣 call the town (at most every 2 min)
      hgCallT = now() + 120e3; feed(`👻 ${a.name} รอเพื่อนเข้าบ้านผีสิงที่วัด (${hgQ.length}/${HGC.max})`);
      for (const o of online.values()) if (o !== a && o.hgI == null && !hgQ.includes(o.id)) send(o, { t: 'hgcall', name: a.name, n: hgQ.length });
    }
    for (const id of hgQ) { const o = online.get(id); if (o && o !== a) toast(o, `👻 ${a.name} เข้าคิวบ้านผีสิงแล้ว (${hgQ.length}/${HGC.max})`, '🏚️'); }
    hgLobbyAll();
  }
}
function hgOp(a, m) {
  if (/^p(create|join|leave|invite|start)$/.test(m.op || '')) return hgPartyOp(a, m);
  if (m.op === 'queue' || m.op === 'unq') return hgLobbyAct(a, { a: m.op });   // 👻 join (or leave) the queue from anywhere in town
  const run = hgRun(a); if (!run || !cd(a, 'hgop', 300, true)) return;
  const ps = run.ids.map(id => online.get(id)).filter(Boolean).map(o => hgPos(o, a.hgI)), me = ps.find(p => p.id === a.id);
  if (m.op === 'quit') { HG.leave(run, a.id); hgOut(a); return toast(a, '🏃 หนีออกจากบ้านผีสิงแล้ว (ยอมแพ้)', '🏚️', false); }
  if (m.op === 'pick') { const it = HG.pick(run, me); if (!it) return; const [nm0, ic] = HG.ITEMS[it.k], nm = it.k[0] === 'k' ? `${nm0} (เปิด${HG.keyRoom(run, +it.k[1])})` : nm0; for (const id of run.ids) { const o = online.get(id); if (o) toast(o, `${o === a ? 'คุณ' : a.name} เจอ${nm}!`, ic); } a.hgLast = ''; return; }
  if (m.op === 'revive') { const id = HG.revive(run, me, ps, now()); if (id == null) return; const o = online.get(id); if (o) { toast(o, `🧶 ${a.name} ผูกข้อมือเรียกขวัญให้แล้ว ลุกได้!`, '🙏'); place(o, o.x, o.y, true); } return toast(a, `🧶 ผูกข้อมือเรียกขวัญให้ ${o?.name || 'เพื่อน'} แล้ว`, '🙏'); }
  if (m.op === 'qchat') {
    if (!cd(a, 'hgqc', 1500, true)) return;
    const QC = { ghost: '👻 ผีมา! ระวัง!', help: '🆘 ช่วยด้วย! โดนไล่/โดนแช่แข็ง!', key: '🔑 เจอกุญแจแล้ว!', item: '🕯️ เจอของทำพิธีแล้ว!', rite: '🙏 มาห้องศพทำพิธีกัน!', run: '🚪 หนีออกประตูเลย!' };
    const text = QC[String(m.k || '')]; if (!text) return;
    const rm = D.HAUNT.rooms[a.hgI]?.[me?.room]?.name || 'บ้านผีสิง';
    for (const id of run.ids) { const o = online.get(id); if (o) send(o, { t: 'hgqc', id: a.id, name: a.name, room: rm, text }); }
    return;
  }
}
function hgAct(a, s) {
  const run = hgRun(a); if (!run) { hgOut(a); return; }
  if (run.down[a.id] || !cd(a, 'door', 600, true)) return;
  const p = hgPos(a, a.hgI);
  if (s.type === 'hexit') {
    if (run.ph !== 'escape') return toast(a, '🚪 ประตูปิดตาย… ต้องทำพิธีในห้องตั้งศพให้สำเร็จก่อน', '👻', false);
    if (HG.exit(run, p)) hgEscape(a, run); return;
  }
  const d = HG.door(run, s.i, p.room); if (!d) return;
  if (d.need != null) return toast(a, `🔒 ประตูล็อก ต้องใช้${HG.ITEMS['k' + d.need][0]}`, '🗝️', false);
  const r = D.HAUNT.rooms[a.hgI][d.room], [dx, dy] = d.y < 3 ? [0, 1.2] : d.y > 7 ? [0, -1.2] : d.x < 3 ? [1.2, 0] : [-1.2, 0];
  if (d.room !== HG.SHRINE && run.ph !== 'escape') for (const z of npcs) if (z.hg && z.hgI === a.hgI && z.area === areaId(a) && Math.hypot(z.x - a.x, z.y - a.y) < HGC.followR && !z.follow)
    z.follow = { k: d.room, x: r.x + d.x + dx * .6, y: r.y + d.y + dy * .6, at: now() + HGC.followMs };   // 👣 a ghost close behind comes through the same door a moment later
  teleport(a, r.x + d.x + dx, r.y + d.y + dy);
}
function hgTick() {
  const t = now();
  hgQ = hgQ.filter(id => { const o = online.get(id); return o && o.hgI == null && !inJail(o); });
  { const d = HG.qDue(hgQ.length, hgQT, t); if (d !== hgQT) { hgQT = d; hgLobbyAll(); } }
  if (hgQT && t >= hgQT) { const ids = hgQ.splice(0, HGC.max); hgQT = 0; if (!hgStart(ids, t)) { hgQ.unshift(...ids); hgQT = t + 3e3; } hgLobbyAll(); }
  for (const [id, at] of hgSolo) if (t >= at) { hgSolo.delete(id); const o = online.get(id); if (o && o.hgI == null && !hgStart([id], t)) toast(o, 'บ้านผีสิงเต็มทุกหลัง รอสักครู่นะ', '🏚️', false); }
  if (t > hgScanT) {   // someone in a house they are not playing (came back after a restart, a teleport...): put them outside
    hgScanT = t + 2000;
    for (const o of online.values()) { const r = D.areaAt(o.x, o.y); if (r?.rk === 'haunt' && (o.hgI !== r.hi || !hgRuns[r.hi]?.ids.includes(o.id))) { o.hgI = null; hgOut(o); } }
  }
  hgRuns.forEach((run, inst) => {
    if (!run) return;
    for (const id of [...run.ids]) { const o = online.get(id); if (!o || o.hgI !== inst || hgPos(o, inst).room < 0) { HG.leave(run, id); if (o && o.hgI === inst) o.hgI = null; } }
    const ps = run.ids.map(id => online.get(id)).filter(Boolean).map(o => hgPos(o, inst)), R = D.HAUNT.rooms[inst];
    const gs = npcs.filter(n => n.hg && n.hgI === inst), gp = gs.map(z => { const r = ROOM[z.area]; return { z, room: r.hk, x: z.x - r.x, y: z.y - r.y, r: HG.GHOSTS[z.hg].r }; });
    for (const g of gp) {
      const z = g.z;
      if (z.follow && t >= z.follow.at) {
        const f = z.follow; z.follow = null;
        if (!ps.some(p => p.room === g.room && !run.down[p.id])) {   // (still someone to chase here: stay)
          z.area = R[f.k].id; z.x = f.x; z.y = f.y; z.path = []; z.wait = .5; z.warpT = t + HGC.warpMs;
          for (const p of ps) if (p.room === f.k) { const o = online.get(p.id); if (o) toast(o, '👣 ผีตามเข้ามาทางประตู! วิ่ง!', '👻', false); }
          continue;
        }
      }
      if (z.wait > 0) continue;
      if (z.dashEnd && t > z.dashEnd) { z.speed = z.base; z.dashEnd = 0; }
      if (!z.dashEnd && t > (z.dashCd || 0)) {   // 💨 close enough: a sudden lunge (the target hears it coming)
        const tg = z.tgt; if (tg && areaId(tg) === z.area && !run.down[tg.id] && Math.hypot(tg.x - z.x, tg.y - z.y) < HGC.dash.r) {
          z.base = z.base || z.speed; z.speed = z.base * HGC.dash.mul; z.dashEnd = t + HGC.dash.ms; z.dashCd = t + HGC.dash.cd; z.path = []; z.zt = 0; send(tg, { t: 'hgdash' }); } }
      if (t > z.zt) { z.zt = t + 600; z.path = []; }
      if (t > z.warpT && !ps.some(p => p.room === g.room && !run.down[p.id])) {
        z.warpT = t + HGC.warpMs; const k = HG.warpRoom(run, ps);
        if (k >= 0 && k !== g.room) { const r = R[k], sp = pick(HG.SPOTS[k] || [[7, 3]]); z.area = r.id; z.x = r.x + sp[0]; z.y = r.y + sp[1]; z.path = []; z.wait = 1.2;
          for (const p of ps) if (p.room === k) { const o = online.get(p.id); if (o) toast(o, '🥶 รู้สึกเย็นวาบ… มีอะไรบางอย่างเข้ามาในห้อง', '👻', false); } }
      }
    }
    for (const id of HG.touch(run, gp, ps, t)) {
      const g = gp.find(q => q.room === ps.find(p => p.id === id)?.room); if (g) { g.z.wait = HGC.stunMs / 1000; g.z.path = []; }
      { const o = online.get(id); if (o) send(o, { t: 'hgscare' }); }
      if (run.solo) {   // practising alone: no friend to revive you, so the ghost throws you back to the hall and takes 45 s
        delete run.down[id]; run.end -= HGC.soloHit; (run.safe ||= {})[id] = t + HGC.safeMs * 2; const o = online.get(id); for (const q of gp) if (q === g || q.z.area === R[0].id) { const r = R[1 + Math.floor(Math.random() * 2)], sp = pick(HG.SPOTS[r.hk]); Object.assign(q.z, { area: r.id, x: r.x + sp[0], y: r.y + sp[1], path: [], wait: 3 }); }   // the hall you land in is empty
        if (o) { teleport(o, R[0].x + 7, R[0].y + 6.5); toast(o, `😱 ${g ? HG.GHOSTS[g.z.hg].name : 'ผี'}จับตัวคุณ! ถูกเหวี่ยงกลับโถงหน้าบ้าน (เวลา -${HGC.soloHit / 1000} วิ)`, '👻', false); }
        continue;
      }
      for (const o2 of run.ids.map(i => online.get(i)).filter(Boolean)) toast(o2, o2.id === id ? `😱 ${g ? HG.GHOSTS[g.z.hg].name : 'ผี'}จับตัวคุณ! ขวัญหนี… รอเพื่อนมาผูกข้อมือ` : `😱 ${online.get(id)?.name} ขวัญหนี! ไปผูกข้อมือเรียกขวัญให้เร็ว`, '👻', false);
    }
    for (const id of run.saved?.splice(0) || []) { const o = online.get(id); if (o) toast(o, '📜 ผ้ายันต์กันผีไว้ได้! (ใช้ไปแล้ว)', '🙏'); }
    const rt = HG.riteStep(run, ps, t);
    if (rt === 'done') {
      for (const g of gp) { const sp = pick(HG.SPOTS[0]); g.z.area = R[0].id; g.z.x = R[0].x + sp[0]; g.z.y = R[0].y + sp[1]; g.z.path = []; g.z.wait = 2; g.z.base = (g.z.base || g.z.speed) * HGC.escapeMul; g.z.speed = g.z.base; g.z.dashEnd = 0; }
      for (const id of run.ids) { const o = online.get(id); if (o) toast(o, '🔔 พิธีสำเร็จ! ประตูหน้าบ้านเปิดแล้ว… แต่ผีทั้งหมดรออยู่ที่โถง วิ่งออกไปให้ได้!', '🚪'); }
    }
    const end = HG.over(run, t); if (end) return hgEnd(inst, end);
    for (const id of run.ids) {
      const o = online.get(id); if (!o) continue;
      const v = { t: 'hg', on: 1, ...HG.view(run, hgPos(o, inst).room, t) }, sig = JSON.stringify({ ...v, left: 0 });
      if (sig !== o.hgLast || t - (o.hgSent || 0) > 5000) { o.hgLast = sig; o.hgSent = t; send(o, v); }
    }
  });
}
setInterval(() => { try { if (online.size) hgTick(); } catch (e) { console.error('hgTick', e); } }, 250).unref?.();
// ------------------------------------------------------------------ 🐺 WEREWOLF NIGHT: on the full-moon night (Bangkok) at 21:00
// one random player in town turns into the werewolf (the host) and hunts the others. Whoever gets bitten turns into a minion wolf and
// hunts too. Wolves have skills: 👃 sniff (humans show red on their minimap + an arrow), ⚡ sprint, 📯 summon two AI minions.
// Humans see nobody on their minimap. The host must keep moving: standing still for 3 s passes the curse to a human.
// Humans alive at dawn get the full prize; if the wolves bite everyone, the pot is shared (the first host gets most).
const WW = { hour: 21, warn: 30e3, dur: 4 * 60e3, afk: 3000, grace: 4000, speed: 1.4, bite: .95, prize: { money: 1500, gems: 1 }, perHead: 800, perKill: 200,   // 4 nights a day now (was 3,000 + 💎3 · 1,500 · 400 on the full moon)
  min: 2,
  sk: { sniff: { dur: 10000, cd: 22000 }, sprint: { dur: 6000, cd: 14000, mul: 2.35 }, summon: { dur: 20000, cd: 40000, n: 2, speed: 3.1 }, hide: { dur: 10000, cd: 40000, human: 1 } } };   // hide: 🎭 a human passes for a nameless townsperson
let ww = null, wwDone = '', wwAnnounced = '', wwSeq = 0;
const wwOn = () => ww?.ph === 'on';
const wwWolf = a => wwOn() && ww.wolves.has(a.id);
const wwAlive = a => wwOn() && ww.alive.has(a.id);
const wwIn = a => !!(ww && (ww.ph === 'warn' ? ww.joined?.has(a.id) : (ww.alive?.has(a.id) || ww.wolves?.has(a.id))));
const evDim = a => ww?.ph === 'on' ? (ww.wolves.has(a.id) || ww.alive.has(a.id) ? 1 : 0) : zn?.ph === 'on' ? (zn.alive.has(a.id) ? 1 : 0) : cu && cu.ph !== 'warn' ? (cu.all.has(a.id) ? 1 : 0) : 0;   // 🕵️ culprit game: players only see each other
const sameDim = (a, o) => evDim(a) === evDim(o);
const wwSk = a => ww.sk.get(a.id) || ww.sk.set(a.id, {}).get(a.id);
const wwSpeed = a => wwWolf(a) ? WW.speed * ((ww.sk.get(a.id)?.sprintUntil || 0) > now() ? WW.sk.sprint.mul : 1) : 1;
const wwMinions = () => npcs.filter(n => n.wwm);
function wwState(a) {
  if (!ww) return { t: 'ww', ph: 'off' };
  const h = online.get(ww.wolf), on = ww.ph === 'on', s = on && (ww.wolves.has(a.id) || ww.alive.has(a.id)) ? wwSk(a) : null, t = now();
  return { t: 'ww', ph: ww.ph, end: ww.ph === 'warn' ? ww.t0 : ww.end, alive: ww.alive?.size || 0, joined: ww.joined?.has(a.id) ? 1 : 0, wolf: ww.wolf || 0, wname: h?.name || '', host: ww.host || 0,
    wolves: on ? [...ww.wolves] : [], humans: on && ww.wolves.has(a.id) ? [...ww.alive] : [], ids: on && !ww.wolves.has(a.id) && !ww.alive.has(a.id) ? [...ww.alive] : [], aliveIds: on ? [...ww.alive].slice(0, 120) : [], joinedIds: ww.ph === 'warn' ? [...ww.joined].slice(0, 120) : [],
    me: !on ? '' : ww.wolves.has(a.id) ? 'wolf' : ww.alive.has(a.id) ? 'alive' : 'out', boss: ww.wolf === a.id ? 1 : 0,
    sk: s ? { sniff: s.sniffUntil || 0, sniffCd: s.sniffCd || 0, sprint: s.sprintUntil || 0, sprintCd: s.sprintCd || 0, summonCd: s.summonCd || 0, hide: s.hideUntil || 0, hideCd: s.hideCd || 0 } : null,
    trails: on && ww.wolves.has(a.id) && (s?.sniffUntil || 0) > t ? [...ww.alive].filter(id => !((ww.sk.get(id)?.hideUntil || 0) > t)).map(id => (ww.trails?.get(id) || []).map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)])).filter(tr => tr.length > 0) : [],
    hid: on ? [...ww.alive].map(id => [id, ww.sk.get(id)?.hideUntil || 0]).filter(([, u]) => u > t) : [], ...(on ? (([w, wm]) => ({ watch: w, watchMe: wm }))(specCount(new Set([...ww.alive, ...ww.wolves]), a)) : {}) };   // who is in disguise right now (until when)
}
function wwSendAll() { for (const o of online.values()) send(o, wwState(o)); }
function wwStart(t, test) {
  if (zn) return;
  ww = { ph: 'warn', t0: t + (test ? 10e3 : WW.warn), joined: new Set(), alive: new Set(), wolves: new Set(), kills: new Map(), sk: new Map(), trails: new Map(), test, n: 0 };
  if (!test) { wwDone = GN.wolf(t).key; dirty = true; }
  feed('🌕🐺 คืนจันทร์เต็มดวง! ใครสักคนในเมืองกำลังจะกลายเป็นหมาป่า... ออกมาข้างนอกให้หมด');
  for (const o of online.values()) toast(o, `🌕 คืนจันทร์เต็มดวง! อีก ${Math.round((ww.t0 - t) / 1000)} วินาที จะมีคนกลายเป็นหมาป่า ทุกคนจะถูกพาออกมาในเมือง`, '🐺', false);
  wwSendAll();
}
// everyone taking part is brought out into town: from a building to its door, from other maps to the town spawn
function wwBringOut(a) {
  if (a.fun) rideOff(a);
  const r = D.roomAt(a.x, a.y);
  if (r?.outside && D.areaAt(r.outside.x, r.outside.y)?.id === 'town') return teleport(a, r.outside.x, r.outside.y);
  if (areaId(a) !== 'town') { const p = standNear('town', D.SPAWN.x + rnd(-2, 2), D.SPAWN.y + rnd(-1, 2)) || [D.SPAWN.x, D.SPAWN.y]; teleport(a, p[0], p[1]); }
}
function wwPickWolf(t, not) {   // a random human becomes the cursed host
  const c = [...ww.alive].map(id => online.get(id)).filter(o => o && o.id !== not && areaId(o) === 'town' && !o.down);
  if (!c.length) return false;
  const w = pick(c); ww.alive.delete(w.id); ww.wolves.add(w.id); ww.wolf = w.id; ww.since = t; ww.lastSeen = t; ww.wx = w.x; ww.wy = w.y;
  if (!ww.host) ww.host = w.id;
  if (!ww.kills.has(w.id)) ww.kills.set(w.id, 0);
  if (w.run) { w.run = false; } w.ride = ''; w.mvb = moveCap(w); markMe(w); sendRoster();   // 🐺 wolves go on foot
  send(w, { t: 'wwturn', boss: 1 });
  for (const o of online.values()) if (o !== w && wwIn(o)) toast(o, `🐺 ${w.name} กลายเป็นหมาป่าแล้ว! วิ่งหนีเร็ว!`, '🐺', false);
  wwSendAll(); return true;
}
function wwRelease(t, why) {   // the host is human again (back among the survivors), another human becomes the host
  const old = online.get(ww.wolf), id = ww.wolf; ww.wolf = 0;
  if (old) { ww.wolves.delete(id); ww.sk.delete(id); ww.alive.add(id); markMe(old); toast(old, why === 'afk' ? '😮‍💨 คุณยืนนิ่งเกิน 3 วินาที คำสาปหมาป่าหลุดไปหาคนอื่นแล้ว! ตอนนี้คุณเป็นคนธรรมดา วิ่งหนีด้วย!' : '🐺 คำสาปหมาป่าหลุดไปหาคนอื่นแล้ว', '🌕', false); }
  else ww.wolves.delete(id);
  if (!wwPickWolf(t, id) && old && online.has(id)) { ww.alive.delete(id); ww.wolves.add(id); ww.wolf = id; ww.since = t; ww.lastSeen = t; markMe(old); }
  sendRoster(); wwSendAll();
}
// a bite: the human turns into a minion wolf (the kill counts for whoever bit, or the wolf who summoned the AI minion)
function wwEat(byId, o) {
  const by = online.get(byId);
  ww.alive.delete(o.id); ww.wolves.add(o.id); ww.kills.set(byId, (ww.kills.get(byId) || 0) + 1); if (!ww.kills.has(o.id)) ww.kills.set(o.id, 0);
  if (o.run) o.run = false; o.ride = ''; o.mvb = moveCap(o); markMe(o); sendRoster();
  send(o, { t: 'wwdie', by: by?.name || 'หมาป่า' }); if (by) send(by, { t: 'mfx', kind: 'catch' });
  feed(`🐺 ${by?.name || 'หมาป่า'} กัด ${o.name} กลายเป็นหมาป่าลูกน้อง! เหลือมนุษย์ ${ww.alive.size} คน`);
  wwSendAll();
}
// 🐺 wolf skills (they replace the bag, run and action buttons while you are a wolf)
function wwSkill(a, m) {
  const t = now(), k = String(m.k || ''), S = WW.sk[k]; if (!S || a.down) return;
  if (S.human ? !wwAlive(a) : !wwWolf(a)) return;
  const s = wwSk(a);
  const cdKey = k + 'Cd'; if ((s[cdKey] || 0) > t) return toast(a, `สกิลยังไม่พร้อม รออีก ${Math.ceil((s[cdKey] - t) / 1000)} วิ`, '⏳', false);
  s[cdKey] = t + S.cd;
  if (k === 'sniff') { s.sniffUntil = t + S.dur; toast(a, '🩸 ตามทางเลือด! เห็นรอยเลือดตามเส้นทางของมนุษย์ทุกคน 10 วินาที', '🩸'); }
  else if (k === 'hide') { s.hideUntil = t + S.dur; ww.trails?.delete(a.id); toast(a, '🎭 ปลอมตัวเป็นชาวบ้าน 10 วินาที! หมาป่าจะเห็นคุณเป็นคนเดินถนนไม่มีชื่อ และลบรอยเลือดทั้งหมด', '🎭'); setTimeout(() => { if (wwOn()) wwSendAll(); }, S.dur + 50); wwSendAll(); return; }
  else if (k === 'sprint') { s.sprintUntil = t + S.dur; s.sprinting = 1; a.run = false; a.mvb = moveCap(a); markMe(a); toast(a, '⚡ วิ่งไวมาก! (6 วินาที)', '⚡'); }
  else if (k === 'summon') {
    for (let i = 0; i < S.n; i++) {
      const p = standNear('town', a.x + rnd(-1.5, 1.5), a.y + rnd(-1.5, 1.5)) || [a.x, a.y];
      const z = { id: -(9900 + (wwSeq++ % 90)), wwm: 1, owner: a.id, name: `สมุนของ${a.name}`, area: 'town', x: p[0], y: p[1], f: 2, path: [], wait: .4, speed: S.speed * rnd(.95, 1.05), zt: 0, g: 'm', look: {}, until: t + S.dur, lead: i ? .7 : 0,
        next: () => wwMinionGoal(z), stay: () => .15 };
      npcs.push(z);
    }
    npcRosterDirty = true; toast(a, '📯 เรียกสมุน 2 ตัวมาช่วยล่า (20 วิ)', '📯');
  }
  send(a, wwState(a));
}
function wwMinionGoal(z) {
  let best = null, bd = 1e9;
  for (const id of ww?.alive || []) { const o = online.get(id); if (o && areaId(o) === 'town' && !((ww.sk.get(id)?.hideUntil || 0) > now())) { const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < bd) { bd = d; best = o; } } }
  z.tgt = best; if (best) return znLead(z, best);
  const [x, y] = pick(walkableIn('town')); return [x + .5, y + .5];
}
function wwClearMinions() { const ms = wwMinions(); if (!ms.length) return; for (const z of ms) npcs.splice(npcs.indexOf(z), 1); npcRosterDirty = true; }
function wwEnd() {
  const was = ww; ww = null; wwClearMinions(); sendRoster();
  for (const id of was.wolves) { const o = online.get(id); if (o) markMe(o); }
  const alive = [...was.alive].map(id => online.get(id)).filter(Boolean), wolves = [...was.kills.entries()].map(([id, k]) => [online.get(id), k]).filter(([o]) => o);
  if (!was.n) { for (const o of online.values()) send(o, { t: 'ww', ph: 'off' }); return; }
  let txt;
  if (alive.length) {
    for (const a of alive) { sysMail(a, `🌅 คุณรอดจากคืนจันทร์เต็มดวง!\n\nหมาป่าตามล่าทั้งคืน แต่คุณวิ่งหนีจนฟ้าสาง ทางเมืองมอบรางวัลผู้รอดชีวิตให้เต็มจำนวน`, { ...WW.prize }); joy(a, 8); stat(a, 'wwsurvive'); }
    for (const [o, k] of wolves) if (k) sysMail(o, `🐺 คืนนี้คุณเป็นหมาป่าและกัดได้ ${k} คน แต่ยังมีมนุษย์รอดถึงเช้า\n\nได้ค่าล่า ${money(k * WW.perKill)}`, { money: k * WW.perKill });
    txt = `🌅 ฟ้าสาง หมาป่าแพ้! มนุษย์รอด ${alive.length} คน: ${alive.slice(0, 8).map(a => a.name).join(', ')}`;
  } else {
    const pot = WW.perHead * was.n, host = online.get(was.host), tk = wolves.reduce((s, [, k]) => s + k, 0), share = new Map();
    if (host) share.set(host, Math.round(pot * .5));
    const rest = host ? pot * .5 : pot;
    for (const [o, k] of wolves) share.set(o, (share.get(o) || 0) + Math.round(tk ? rest * k / tk : o === host ? rest : 0));
    for (const [o, v] of share) if (v > 0) { sysMail(o, `🐺 หมาป่าชนะ! ไม่มีมนุษย์รอดถึงเช้า\n\n${o === host ? 'คุณคือโฮสหมาป่าตัวแรก ได้การ์ดบริษัทมากที่สุด' : 'คุณช่วยล่าด้วย ได้การ์ดบริษัทตามจำนวนที่กัด'}: ${money(v)}`, { money: v }); joy(o, 8); }
    txt = `🐺 หมาป่าชนะ! กัดคนทั้งเมืองกลายเป็นหมาป่า · โฮส ${host?.name || '-'} ได้การ์ดบริษัทมากสุด`;
  }
  feed(txt);
  for (const o of online.values()) send(o, { t: 'ww', ph: 'end', won: alive.some(a => a.id === o.id) ? 1 : 0, wolfWon: alive.length ? 0 : 1, names: alive.map(a => a.name).slice(0, 20), host: online.get(was.host)?.name || '', msg: txt });
}
function wwTick() {
  const t = now(), wl = GN.wolf(t), hm = GN.hhmm(wl.at);   // 🐺 once in every 6 hours, 2-4 h after the zombie night (server/ghostnight.js)
  if (!NIGHTS_OFF && !ww && !zn && wwDone !== wl.key && dayKey() !== D.LK.day) {   // (no werewolf night on Loy Krathong night)
    const w = wl.at - t;
    if (w > 0 && w <= 30 * 60e3 && wwAnnounced !== wl.key) { wwAnnounced = wl.key; pushAll('🐺 คืนหมาป่ากำลังมา!', `${hm} น. จะมีคนกลายเป็นหมาป่า เข้าเกมมาวิ่งหนีให้รอด`, 'ww'); feed(`🌕 คืนหมาป่า! ${hm} น. จะมีคนกลายเป็นหมาป่า เตรียมตัวให้พร้อม`); for (const o of online.values()) toast(o, `🐺 ${hm} น. คืนหมาป่า! อยู่นอกอาคารแล้ววิ่งหนีให้รอด`, '🐺'); }
    if (w <= 0 && w > -30 * 60e3 && !evBusy('ww')) wwStart(t);
  }
  if (!ww) return;
  if (ww.ph === 'warn' && t >= ww.t0) {
    ww.ph = 'on'; ww.end = t + (ww.test ? 150e3 : WW.dur);
    for (const o of online.values()) if (o.login && !hidden(o) && !o.down && ww.joined?.has(o.id)) { wwBringOut(o); ww.alive.add(o.id); if (o.ride) { o.ride = ''; o.mvb = moveCap(o); markMe(o); } }   // 🐺 humans run on foot too
    ww.n = ww.alive.size;
    if (ww.n < WW.min && !ww.test || !wwPickWolf(t)) { feed('🌕 คืนนี้คนในเมืองน้อยเกินไป หมาป่าไม่ออกล่า...'); return wwEnd(); }
    return;
  }
  if (ww.ph !== 'on') return;
  const w = online.get(ww.wolf);
  if (!w || !w.ws || w.down) { if (ww.alive.size) wwRelease(t, 'gone'); }
  else {
    if (w.x !== ww.wx || w.y !== ww.wy) { ww.wx = w.x; ww.wy = w.y; ww.lastSeen = t; }
    if (ww.alive.size && t - ww.since > WW.grace && t - ww.lastSeen > WW.afk) { feed(`🐺 หมาป่า ${w.name} ยืนนิ่ง คำสาปหลุด!`); wwRelease(t, 'afk'); return; }
  }
  for (const id of [...ww.alive, ...ww.wolves]) { const o = online.get(id); if (!o) { ww.alive.delete(id); continue; } if (areaId(o) !== 'town' || D.roomAt(o.x, o.y)) wwBringOut(o); }
  for (const id of ww.wolves) { const s = ww.sk.get(id); if (s?.sprinting && s.sprintUntil <= t) { s.sprinting = 0; const o = online.get(id); if (o) markMe(o); } }
  // bites: player wolves and AI minions
  const hunters = [...[...ww.wolves].map(id => online.get(id)).filter(o => o && !o.down && areaId(o) === 'town').map(o => [o.id, o]), ...wwMinions().map(z => [z.owner, z])];
  for (const id of [...ww.alive]) { const o = online.get(id); if (!o || o.down) continue; const h = hunters.find(([, q]) => Math.hypot(o.x - q.x, o.y - q.y) < WW.bite); if (h) wwEat(h[0], o); }
  // AI minions: re-aim often, vanish when their time is up
  for (const z of wwMinions()) {
    if (t > z.until) { npcs.splice(npcs.indexOf(z), 1); npcRosterDirty = true; continue; }
    if (z.wait > 0) continue;
    if (t > z.zt) { z.zt = t + 600 + Math.random() * 300; z.path = []; }
    else if (z.tgt && Math.hypot(z.tgt.x - z.x, z.tgt.y - z.y) < 1.6) z.path = [[z.tgt.x, z.tgt.y]];
  }
  // 🩸 record recent footsteps of alive humans for the Blood Trail skill
  if (ww.trails) {
    for (const id of ww.alive) {
      const o = online.get(id); if (!o || areaId(o) !== 'town' || (ww.sk.get(id)?.hideUntil || 0) > t) continue;
      let tr = ww.trails.get(id); if (!tr) { tr = []; ww.trails.set(id, tr); }
      const last = tr[tr.length - 1];
      if (!last || Math.hypot(o.x - last[0], o.y - last[1]) >= .75) { tr.push([o.x, o.y, t]); }
      while (tr.length > 26 || (tr.length && t - tr[0][2] > 18000)) tr.shift();
    }
    for (const id of [...ww.trails.keys()]) if (!ww.alive.has(id)) ww.trails.delete(id);
  }
  if (t >= ww.end || !ww.alive.size) return wwEnd();
  if (t % 3000 < 250) wwSendAll();
  else if (t % 1000 < 250) { for (const id of ww.wolves) if ((ww.sk.get(id)?.sniffUntil || 0) > t) { const o = online.get(id); if (o) send(o, wwState(o)); } }
}
setInterval(() => { try { if (online.size || ww) wwTick(); } catch (e) { console.error('wwTick', e); } }, 250).unref?.();
// 🕵️ ใครคือคนร้าย: rules in server/culprit.js; here only timers, sends, toasts, mail
const CUL = require('./culprit'), CUR = CUL.CU;
let cu = null, cuKey = '';
function cuState(a) {
  if (!cu) return { t: 'cu', ph: 'off' };
  const me = cu.alive.has(a.id) ? (cu.crooks.has(a.id) ? 'crook' : 'town') : cu.out.has(a.id) ? 'out' : '';
  return { t: 'cu', ph: cu.ph, left: Math.max(0, cu.end - now()), round: cu.round, rounds: CUR.rounds, joined: cu.joined.has(a.id) ? 1 : 0, nj: cu.joined.size, me,
    stolen: cu.stolen, need: CUR.gems, gems: me ? cu.gems.filter(g => !g.gone).map(g => [g.x, g.y]) : [], clues: me && me !== 'out' ? cu.clues.filter(c => !c.got.has(a.id)).map(c => [c.x, c.y]) : [],
    players: me ? [...cu.alive].map(id => [id, online.get(id)?.name || '?']) : [], notes: cu.notes.get(a.id) || [], vote: cu.votes.get(a.id) || 0, mates: me === 'crook' ? [...cu.crooks] : [], ids: cu.ph !== 'warn' ? [...cu.all] : [] };
}
function cuSendAll() { for (const o of online.values()) send(o, cuState(o)); }
function cuStart(test) {
  cu = { ph: 'warn', end: now() + (test ? 20e3 : CUR.warn), test, joined: new Set(), alive: new Set(), crooks: new Set(), allCrooks: new Set(), out: new Set(), all: new Set(),
    round: 0, stolen: 0, gems: [], clues: [], votes: new Map(), hits: new Map(), did: new Set(), notes: new Map(), still: new Map() };
  feed('🕵️ ใครคือคนร้าย! มีคนร้ายแฝงตัวอยู่ในเมือง กดเข้าร่วมภายใน 3 นาที');
  for (const o of online.values()) toast(o, '🕵️ เกม "ใครคือคนร้าย" กำลังจะเริ่ม! อ่านกติกาแล้วกดเข้าร่วม', '🕵️');
  cuSendAll();
}
function cuRound(t) {
  cu.round++; cu.ph = 'play'; cu.end = t + (cu.test ? 90e3 : CUR.round); cu.votes.clear();
  const tiles = walkableIn('town').filter(([x, y]) => !D.roomAt(x + .5, y + .5));
  cu.gems = CUL.spread(tiles, CUR.spots); cu.clues = CUL.spread(tiles, CUR.clues, Math.random, 4).map(c => ({ ...c, got: new Set() }));
  if (cu.test) for (const id of cu.alive) { const o = online.get(id), g = standNear('town', o.x, o.y + 2), c = standNear('town', o.x, o.y - 2); if (g) cu.gems.push({ x: g[0], y: g[1] }); if (c) cu.clues.push({ x: c[0], y: c[1], got: new Set() }); }   // 🧪 admin test: one 💎 + 🧩 right beside each player
  feed(`🕵️ รอบ ${cu.round}/${CUR.rounds} เริ่มแล้ว! ชาวเมืองเก็บเบาะแส 🧩 · คนร้ายแอบขโมย 💎`);
  cuSendAll();
}
function cuBegin(t) {
  for (const id of cu.joined) { const o = online.get(id); if (o?.ws && !o.down && !hidden(o)) { wwBringOut(o); cu.alive.add(id); } }
  if (cu.alive.size < (cu.test ? 2 : CUR.min)) { feed(`🕵️ คนเข้าร่วมไม่ถึง ${CUR.min} คน ยกเลิกเกมคืนนี้`); return cuEnd(''); }
  for (const id of CUL.pickCrooks([...cu.alive])) { cu.crooks.add(id); cu.allCrooks.add(id); }
  cu.all = new Set(cu.alive);
  for (const id of cu.alive) send(online.get(id), { t: 'curole', crook: cu.crooks.has(id) ? 1 : 0, n: cu.crooks.size });
  cuRound(t);
}
function cuClue(o, c) {
  c.got.add(o.id); cu.did.add(o.id);
  const cr = [...cu.crooks].map(id => online.get(id)).filter(Boolean); if (!cr.length) return;
  const txt = CUL.clueText(pick(cr), pick(CUL.KINDS), D.SPAWN, k => D.CAREERS[k]?.name || 'ว่างงาน');
  cu.notes.set(o.id, [...(cu.notes.get(o.id) || []), txt]);
  toast(o, '🧩 เบาะแส: ' + txt, '🧩'); send(o, cuState(o));
}
function cuSteal(o, g) {
  g.gone = 1; cu.stolen++; cu.did.add(o.id);
  toast(o, `💎 ขโมยสำเร็จ! (${cu.stolen}/${CUR.gems})`, '🤫');
  for (const id of cu.all) { const q = online.get(id); if (!q || q === o) continue;
    toast(q, cu.alive.has(id) && Math.hypot(q.x - o.x, q.y - o.y) <= CUR.see ? '👀 มีคนทำอะไรแปลก ๆ ใกล้คุณ!' : `🚨 ของมีค่าหายไปแถว${CUL.side(g, D.SPAWN)}ของน้ำพุ! (${cu.stolen}/${CUR.gems})`, cu.alive.has(id) && Math.hypot(q.x - o.x, q.y - o.y) <= CUR.see ? '👀' : '🚨'); }
  const w = CUL.winner(cu.crooks, cu.stolen, cu.round, false, cu.test ? 99 : cu.alive.size);
  if (w) return cuEnd(w);
  cuSendAll();
}
function cuVoteEnd(t) {
  const id = CUL.tally(cu.votes, cu.alive), was = cu.crooks.has(id), nm = online.get(id)?.name || '?';
  for (const [v, tg] of cu.votes) if (cu.crooks.has(tg)) cu.hits.set(v, (cu.hits.get(v) || 0) + 1);
  if (id) { cu.alive.delete(id); cu.crooks.delete(id); cu.out.add(id); }
  const txt = id ? `🗳️ ${nm} โดนจับ... ${was ? 'เป็นคนร้ายจริง! 🎉' : 'เป็นชาวเมืองบริสุทธิ์ 😱'}` : '🗳️ คะแนนเท่ากันหรือไม่มีใครโหวต ไม่มีใครโดนจับ';
  feed(txt);
  for (const q of cu.all) { const o = online.get(q); if (o) send(o, { t: 'cureveal', txt, crook: was ? 1 : 0 }); }
  const w = CUL.winner(cu.crooks, cu.stolen, cu.round, true, cu.test ? 99 : cu.alive.size);
  if (w) return cuEnd(w);
  cuRound(t);
}
function cuEnd(w) {
  const was = cu; cu = null; let fin = null;
  if (w) {
    const day = dayKey(), names = [...was.allCrooks].map(id => online.get(id)?.name || '?').join(', ');
    for (const id of was.all) {
      const o = online.get(id); if (!o) continue;   // left mid-game: no prize
      const crook = was.allCrooks.has(id), won = (w === 'crook') === crook, v = CUL.prize(crook, won, was.did.has(id), was.hits.get(id) || 0, o.cul?.day === day);
      o.cul = { ...(o.cul || {}), g: (o.cul?.g || 0) + 1, w: (o.cul?.w || 0) + (won ? 1 : 0), ...(v ? { day } : {}) }; o.sd = true; dirty = true;
      if (v) sysMail(o, `🕵️ ใครคือคนร้าย: ${won ? 'ฝั่งคุณชนะ! 🎉' : 'ฝั่งคุณแพ้'}\n\nคนร้ายคือ ${names}\nรางวัล ${money(v)}`, { money: v });
    }
    const txt = w === 'town' ? `🎉 ชาวเมืองชนะ! จับคนร้ายได้ครบ: ${names}` : `🤫 คนร้ายชนะ! ${names} รอดไปได้ (ขโมย 💎 ${was.stolen})`;
    feed(txt); fin = { w, txt };
  }
  for (const o of online.values()) send(o, { t: 'cu', ph: 'off', ...(fin && was.all.has(o.id) ? { fin: { ...fin, mine: was.allCrooks.has(o.id) ? 'crook' : 'town' } } : {}) });
}
function cuTick() {
  const t = now();
  if (!cu) {
    const th = new Date(t + 7 * 3600e3), key = dayKey();
    if (CUR.days.includes(th.getUTCDay()) && th.getUTCHours() === CUR.hour && th.getUTCMinutes() < 5 && cuKey !== key && !evBusy('cu')) { cuKey = key; cuStart(false); }
    return;
  }
  if (cu.ph === 'warn') { if (t >= cu.end) cuBegin(t); else if (t % 3000 < 500) cuSendAll(); return; }
  for (const id of [...cu.alive]) { const o = online.get(id); if (!o?.ws) { cu.alive.delete(id); cu.crooks.delete(id); cu.all.delete(id); } }   // left the game
  const w0 = CUL.winner(cu.crooks, cu.stolen, cu.round, false, cu.test ? 99 : cu.alive.size); if (w0) return cuEnd(w0);
  if (cu.ph === 'play') {
    for (const id of cu.alive) {
      const o = online.get(id); if (areaId(o) !== 'town' || D.roomAt(o.x, o.y)) wwBringOut(o);
      for (const c of cu.clues) if (!c.got.has(id) && Math.hypot(o.x - c.x, o.y - c.y) < CUR.reach) cuClue(o, c);
      if (!cu.crooks.has(id)) continue;
      const s = cu.still.get(id);
      if (!s || s.x !== o.x || s.y !== o.y) cu.still.set(id, { x: o.x, y: o.y, t });
      else if (t - s.t >= CUR.still) { const g = cu.gems.find(g => !g.gone && Math.hypot(o.x - g.x, o.y - g.y) < CUR.reach); if (g) { s.t = t; cuSteal(o, g); if (!cu) return; } }
    }
    if (t >= cu.end) { cu.ph = 'vote'; cu.end = t + CUR.vote; feed(`🗳️ หมดเวลารอบ ${cu.round}! โหวตจับคนร้าย 30 วินาที`); cuSendAll(); return; }
  } else if (cu.ph === 'vote' && t >= cu.end) return cuVoteEnd(t);
  if (t % 3000 < 500) cuSendAll();
}
setInterval(() => { try { if (online.size || cu) cuTick(); } catch (e) { console.error('cuTick', e); } }, 500).unref?.();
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
// 🥚 pet breeding (rules: server/breed.js): both pets at the full bond level, standing at ลุงทุ่ง's office; the egg is laid there and fetched there
let sealN = 0;   // 🏅 the last town number given out (saved with the town: a deleted account never gives its number back)
let brdFirst = {};   // who found each secret mix first (login, saved with the town)
const brdBook = () => BR.book(D.PETS, Object.fromEntries(Object.entries(brdFirst).map(([k, l]) => [k, accounts.get(l)?.name || ''])));
const brdHere = a => [ST.ranch, ST.staff_rancher].some(s => s && areaId(a) === s.area && dist(a, s) <= BR.NEAR);
const brdFast = a => godNoCd(a);
function brdNo(a, id, who = '') {   // why this pet cannot be a parent, in words ('' = it can)
  const q = BR.no(a, id, D.PETS, now()), nm = D.PETS[id] ? a.pnames?.[id] || D.PETS[id].name : 'สัตว์เลี้ยง';
  return !q || q === 'rest' && brdFast(a) ? '' : who + { none: 'ยังไม่ได้เลือกสัตว์เลี้ยง', kind: `${nm}ผสมพันธุ์ไม่ได้ ใช้ได้เฉพาะตัวที่ขายเป็นเงิน LC`, lv: `${nm}ต้องสนิทเต็มเลเวล ${BR.LV} ก่อน`, rest: `${nm}กำลังพักอยู่ พรุ่งนี้ค่อยมาใหม่` }[q];
}
function brdBoth(a, o, x, y) {   // a's pet x with o's pet y: '' or the reason why not
  if (!brdHere(a) || !brdHere(o)) return 'ต้องยืนอยู่กับลุงทุ่งที่ฟาร์มปศุสัตว์ทั้งสองคน';
  if (a.guest || o.guest) return 'ต้องเป็นบัญชีจริงทั้งสองคน';
  if (a.brd?.egg) return 'ไข่ของคุณยังอยู่ในตู้ฟัก รับลูกก่อนนะ'; if (o.brd?.egg) return `ไข่ของ ${o.name} ยังอยู่ในตู้ฟัก`;
  return brdNo(a, x) || brdNo(o, y, `ของ ${o.name}: `) || (BR.worth(a, x, y, D.PETS) || BR.worth(o, x, y, D.PETS) ? '' : 'คู่นี้ไม่มีตัวใหม่ให้ใครแล้ว ลองคู่อื่นนะ');
}
function brdPay(a, n) { ledSweep(a); if (!pay(a, n)) return false; ledSweep(a, '🥚 ค่ารังผสมพันธุ์สัตว์'); return true; }
function brdTwo(f, a, r) {   // the friend said yes: each pays half, each gets an egg of their own
  const q = brdBoth(f, a, r.x, r.y); if (q) { toast(f, q, '🥚', false); return toast(a, q, '🥚', false); }
  if (!brdPay(a, r.fee)) return toast(f, `${a.name} เงินไม่พอค่ารัง`, '💸', false);
  if (!brdPay(f, r.fee)) { ledSweep(a); a.money += r.fee; ledSweep(a, '🥚 คืนค่ารังผสมพันธุ์สัตว์'); markMe(a); return toast(a, `${f.name} เงินไม่พอค่ารัง คืนเงินให้แล้ว`, '💸', false); }
  for (const [p, w, id] of [[f, a, r.x], [a, f, r.y]]) {
    BR.lay(p, r.x, r.y, D.PETS, now(), Math.random(), { mine: [id], w: w.name, paid: r.fee, fast: brdFast(p) }); joy(p, 5); markMe(p); send(p, { t: 'brd', laid: 1 });
  }
}
function brdMsg(a, m) {
  if (!cd(a, 'brd', 500, true)) return;
  if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะผสมพันธุ์สัตว์ได้', '🥚', false);
  if (!brdHere(a)) return toast(a, 'ต้องไปหาลุงทุ่งที่ฟาร์มปศุสัตว์ก่อน', '🥚', false);
  if (m.op === 'pair') {
    const x = String(m.x || ''), y = String(m.y || ''); if (x === y) return toast(a, 'เลือกสองตัวที่ต่างกัน', '🥚', false);
    if (a.brd?.egg) return toast(a, 'ไข่ใบเดิมยังอยู่ในตู้ฟัก รับลูกก่อนนะ', '🥚', false);
    const q = brdNo(a, x) || brdNo(a, y); if (q) return toast(a, q, '🥚', false);
    if (!BR.worth(a, x, y, D.PETS)) return toast(a, 'คู่นี้ไม่มีตัวใหม่ให้คุณแล้ว ลองคู่อื่นนะ', '🥚', false);
    const n = BR.fee(x, y, D.PETS); if (!brdPay(a, n)) return;
    BR.lay(a, x, y, D.PETS, now(), Math.random(), { paid: n, fast: brdFast(a) }); joy(a, 5); markMe(a); return send(a, { t: 'brd', laid: 1 });
  }
  if (m.op !== 'hatch') return;
  const e = a.brd?.egg, r = BR.hatch(a, D.PETS, now(), Math.random());
  if (!r) return toast(a, e ? 'ไข่ยังไม่ฟัก รออีกหน่อยนะ' : 'ยังไม่มีไข่ในตู้ฟัก', '🥚', false);
  if (!r.id) { ledSweep(a); a.money += r.back; ledSweep(a, '🥚 คืนค่ารังผสมพันธุ์สัตว์'); markMe(a); return toast(a, `คุณมีสัตว์ที่คู่นี้ให้ได้ครบแล้ว ลุงทุ่งคืนค่ารัง ${money(r.back)}`, '🥚'); }
  const P = D.PETS[r.id]; a.pet = r.id; joy(a, 8 + P.rar * 3); markMe(a); sendRoster();
  if (r.mix && !brdFirst[r.id]) { brdFirst[r.id] = lk(a); gdirty(); broadcast({ t: 'brd', book: brdBook() }); feed(`🐣 ${a.name} เป็นคนแรกของเมืองที่ผสมพันธุ์ได้ ${P.icon}${P.name}!`); }
  else if (r.mix || P.rar >= 4) feed(`🐣 ${a.name} ผสมพันธุ์สัตว์ได้ ${P.icon}${P.name}!`);
  send(a, { t: 'hatch', id: r.id, rar: P.rar, egg: 1, brd: 1, ...(r.mix ? { mix: 1 } : {}), ...(r.near ? { near: 1 } : {}) });
}
// 🔔 the egg is ready while its owner is away: the phone says so once
setInterval(() => { try { const t = now(); for (const o of accounts.values()) { const e = o.brd?.egg; if (e && !e.s && e.t <= t) { e.s = 1; o.sd = true; dirty = true; if (o.ws) markMe(o); else if (o.push?.length) PUSH.send(o, '🐣 ไข่ฟักแล้ว!', 'ลูกสัตว์ตัวใหม่รอคุณอยู่กับลุงทุ่ง', { tag: 'brd' }); } } } catch (e) { console.error('brdTick', e.message); } }, 60e3).unref?.();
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

// ------------------------------------------------------------------ food delivery
const orders = new Map();                          // id -> order
let nextOrder = 1, npcOrderAt = 0, ridersWas = 0, npcOrderLast = 0;
const MENU = Object.keys(D.ITEMS).filter(k => D.ITEMS[k].menu);
const PICKUP = ST.restaurant;                      // the restaurant counter (inside)
const RESTO_OUT = D.ROOMS.find(r => r.bld === 'restaurant').outside;
// 🚕 taxi: call it on the phone (or dial its number), pick where to go; it drives up to you and drops you at the door
const TAXI = { phone: '888888', base: 35, perTile: 1.6, far: 40, wait: 3500 };
const TAXI_DEST = [
  ...D.STATIONS.filter(s => s.type === 'door' && s.area === 'town' && s.house === undefined && !s.renov).map(s => ({ id: s.id, label: s.label, icon: s.icon, x: s.x, y: s.y + .9 })),
  { id: 'park', label: 'สวนสนุก', icon: '🎡', ...D.GATES.park_in },
  { id: 'temple', label: 'วัด Lifetown', icon: '🛕', ...D.GATES.temple_in },
  { id: 'field', label: 'สนามฟุตบอล', icon: '⚽', ...D.GATES.field_in },
  { id: 'housing', label: 'หมู่บ้านจัดสรร', icon: '🏘️', ...D.GATES.housing_in },
  { id: 'square', label: 'จัตุรัสกลางเมือง', icon: '⛲', x: 50, y: 34.5 },
].filter(d => d.x !== undefined);
function taxiFee(a, d) {
  let area = areaId(a) || 'town'; if (area.startsWith('yard')) area = 'housing';
  const OUT = { field: { x: 5.5, y: 32 }, housing: { x: 50, y: 4 }, park: { x: 54, y: 57.4 }, temple: { x: 59.7, y: 72.3 } };
  const here = OUT[area] || { x: a.x, y: a.y }, there = OUT[d.id] || d;
  return Math.round(TAXI.base + Math.hypot(here.x - there.x, here.y - there.y) * TAXI.perTile + (area !== 'town' ? TAXI.far : 0) + (OUT[d.id] ? TAXI.far : 0));
}
function taxiCall(a, m) {
  if (a.down) return toast(a, 'คุณหมดสติอยู่ เรียกแท็กซี่ไม่ได้', '🚕', false);
  const ar = areaId(a);
  if (!ar || ROOM[ar]) return toast(a, 'ออกไปรอริมถนนข้างนอกก่อน แล้วค่อยเรียกแท็กซี่', '🚕', false);
  if (a.taxi) return toast(a, 'แท็กซี่กำลังมารับ รอแป๊บนึงนะ', '🚕', false);
  const d = TAXI_DEST.find(x => x.id === m.dest); if (!d) return;
  if (Math.hypot(a.x - d.x, a.y - d.y) < 3) return toast(a, 'คุณอยู่ตรงนั้นแล้ว', '🚕', false);
  const fee = taxiFee(a, d);
  if (!pay(a, fee)) return;
  a.taxi = d.id; standUp(a); if (a.ride) a.ride = ''; markMe(a);
  send(a, { t: 'taxi', phase: 'come', x: a.x, y: a.y, wait: TAXI.wait });
  toast(a, `🚕 เรียกแท็กซี่แล้ว ไป${d.label} ค่าโดยสาร ${money(fee)} · รถกำลังมารับ...`, '🚕');
  setTimeout(() => {
    if (a.taxi !== d.id) return; a.taxi = null;
    if (!a.ws || a.down || inJail(a) || a.hgI != null) { a.money += fee; a.sd = true; if (a.ws) { markMe(a); toast(a, 'เรียกแท็กซี่ไม่สำเร็จ คืนเงินแล้ว', '🚕', false); } return; }
    teleport(a, d.x, d.y);
    send(a, { t: 'taxi', phase: 'drop', x: d.x, y: d.y });
    toast(a, `🚕 ถึง${d.label}แล้ว ขอบคุณที่ใช้บริการแท็กซี่ Lifetown ครับ`, '🚕');
  }, TAXI.wait);
}
// 🚑 a doctor out in town calls the hospital car: it drives up, picks them up and brings them back to the hospital, free
function docAmb(a) {
  if (a.career !== 'doctor') return toast(a, 'เรียกรถโรงพยาบาลได้เฉพาะหมอ', '🚑', false);
  const here = D.areaAt(a.x, a.y);
  if (a.down || inJail(a) || a.hgI != null || a.taxi) return;
  if (!here || here.kind !== 'map') return toast(a, areaId(a) === 'r_hospital' ? 'คุณอยู่ในโรงพยาบาลแล้ว' : 'ออกไปรอข้างนอกก่อน แล้วค่อยเรียกรถโรงพยาบาล', '🚑', false);
  if (!cd(a, 'docamb', 20000)) return;
  a.taxi = 'amb'; standUp(a); if (a.ride) a.ride = ''; markMe(a);
  const ev = { t: 'amb', id: a.id, x: +a.x.toFixed(2), y: +a.y.toFixed(2), area: here.id }; for (const o of online.values()) if (areaId(o) === here.id) send(o, ev);
  toast(a, '🚑 เรียกรถโรงพยาบาลแล้ว รถกำลังมารับ...', '🚑');
  setTimeout(() => {
    if (a.taxi !== 'amb') return; a.taxi = null;
    if (!a.ws || a.down || inJail(a)) return;
    const R = D.AREAS.find(r => r.id === 'r_hospital'), n = standNear('r_hospital', R.x + R.w / 2, R.y + R.h - 2) || [R.x + R.w / 2, R.y + R.h - 2];
    teleport(a, n[0], n[1]); toast(a, '🏥 ถึงโรงพยาบาลแล้ว พร้อมรักษาคนไข้!', '🚑');
  }, 4500);
}
const deliveryFee = (x, y) => DL.fee(RESTO_OUT, D.RIDER, D.areaAt(x, y), x, y);   // 🛵 server/delivery.js
const ridersOnline = () => [...online.values()].filter(r => r.career === 'rider' && !r.down);
function orderView(o) {
  return { id: o.id, item: o.item, qty: o.qty || 1, src: o.src || 'food', state: o.state, fee: o.fee, tip: o.tip, cust: o.custName, npc: !!o.npc, rider: o.riderName || '', t: o.t,
    dest: o.npc ? { x: o.npc.x, y: o.npc.y } : null, area: o.npc ? o.npc.area : null };
}
function ordersChanged() { for (const a of online.values()) if (a.career === 'rider' || allJobs(a) || [...orders.values()].some(o => o.cust === a)) markMe(a); }
function placeOrder(a, m) {
  if (!cd(a, 'order', 10000)) return;
  const id = m.item, it = D.ITEMS[id];
  if (!it || !it.menu) return;
  if (!buildingOpen('restaurant')) return toast(a, `ร้านอาหารปิดแล้ว (เปิด ${D.HOURS.restaurant.map(hhmm).join('–')})`, '🔒', false);
  if ([...orders.values()].filter(o => o.cust === a).length >= 2) return toast(a, 'สั่งได้ทีละไม่เกิน 2 ออเดอร์', '🛵', false);
  const fee = Math.round(deliveryFee(a.x, a.y) * (ev('hungry') ? DL.BUSY : 1)), tip = clamp(Math.floor(+m.tip) || 0, 0, 500);
  const total = it.base + fee + tip;
  if (!pay(a, total)) return;
  const o = { id: nextOrder++, cust: a, custName: a.name, item: id, price: it.base, fee, tip, state: 'open', t: now(), rider: null };
  orders.set(o.id, o); markMe(a);
  const rs = ridersOnline();
  rs.forEach(r => toast(r, `🛵 ออเดอร์ใหม่! ${it.icon}${it.name} ส่งให้ ${a.name} ค่าส่ง ${money(fee)}${tip ? ` + ทิป ${money(tip)}` : ''} (เปิดแอพไรเดอร์ใน 📱)`, '🔔'));
  toast(a, rs.length ? `สั่ง ${it.icon}${it.name} แล้ว ${money(total)} รอไรเดอร์รับออเดอร์ (มีไรเดอร์ออนไลน์ ${rs.length} คน)` : `สั่ง ${it.icon}${it.name} แล้ว ${money(total)} — ตอนนี้ไม่มีไรเดอร์ ร้านจะส่งเองแต่ช้ากว่า`, '🛵');
  ordersChanged();
}
// order goods from the central market from the phone: bought from players' stalls now, a rider fetches them from the market
function placeMarketOrder(a, m) {
  const id = m.item, it = D.ITEMS[id]; if (!it) return;
  if ([...orders.values()].filter(o => o.cust === a).length >= 2) return toast(a, 'สั่งได้ทีละไม่เกิน 2 ออเดอร์', '🛵', false);
  let want = clamp(Math.floor(+m.qty) || 1, 1, 10);
  const offers = MKT.offers(accounts.values(), a, id);
  let n = 0, cost = 0; for (const [L] of offers) { const k = Math.min(L.qty, want - n); n += k; cost += k * L.price; if (n >= want) break; }
  if (!n) return toast(a, 'ตอนนี้ไม่มีผู้เล่นวางขายของชิ้นนี้', '🏪', false);
  const fee = Math.round(deliveryFee(a.x, a.y) * DL.MARKET), tip = clamp(Math.floor(+m.tip) || 0, 0, 500);
  if (!pay(a, cost + fee + tip)) return;
  let left = n; const soldBy = new Map();
  for (const [L, o] of offers) { while (left > 0 && L.qty > 0) { L.qty--; left--; credit(o, MKT.net(L.price), a); soldBy.set(o, (soldBy.get(o) || 0) + 1); } if (L.qty <= 0) o.listings = o.listings.filter(x => x !== L); if (!left) break; }
  for (const [o, k] of soldBy) { trackSale(id, k); lbNote(o, '💰', `${a.name} สั่ง ${it.icon}${it.name} ของคุณ ${k} ชิ้น`); stat(o, 'psold', k); if (o.ws) { quest(o, 'sell', k); toast(o, `${a.name} สั่ง ${it.icon}${it.name} ของคุณ ${k} ชิ้น (ไรเดอร์กำลังมารับ)`, '💰'); } }
  const o = { id: nextOrder++, cust: a, custName: a.name, item: id, qty: n, price: cost, fee, tip, state: 'open', t: now(), rider: null, src: 'market' };
  orders.set(o.id, o); markMe(a); wdAt = 0;
  const rs = ridersOnline();
  rs.forEach(r => toast(r, `🛵 ออเดอร์ใหม่จากตลาดกลาง! ${it.icon}${it.name} x${n} ส่งให้ ${a.name} ค่าส่ง ${money(fee)}${tip ? ` + ทิป ${money(tip)}` : ''}`, '🛵'));
  toast(a, `สั่ง ${it.icon}${it.name} x${n} แล้ว ${money(cost + fee + tip)} · ${rs.length ? `รอไรเดอร์ไปรับที่ตลาด (ออนไลน์ ${rs.length} คน)` : 'ยังไม่มีไรเดอร์ออนไลน์ ถ้าไม่มีใครรับใน 10 นาที ของจะส่งเข้ากระเป๋าให้เอง'}`, '🛵');
  ordersChanged();
}
function spawnNpcOrder() {
  const spots = [...D.STATIONS.filter(s => s.type === 'door' && s.house !== undefined && s.area === 'housing'), ...D.STATIONS.filter(s => s.type === 'seat' && (s.area === 'town' || s.area === 'housing'))];
  const s = pick(spots), id = pick(MENU);
  const fee = Math.round(deliveryFee(s.x, s.y) * (ev('hungry') ? DL.BUSY : 1));
  const o = { id: nextOrder++, cust: null, custName: pick(D.NPC_NAMES), item: id, price: 0, fee, tip: rint(0, 3) ? 0 : rint(10, D.RIDER.tipMax),
    state: 'open', t: now(), rider: null, npc: { x: s.x, y: s.y + (s.type === 'door' ? .4 : 0), area: s.area } };
  orders.set(o.id, o); ordersChanged();
}
// an NPC customer waits at the delivery spot (in front of their house / on a bench) while a rider has their order
function custNpcAdd(o) {
  if (!o.npc || npcs.some(n => n.custOf === o.id)) return;
  const sp = D.blocked(o.npc.x, o.npc.y) ? (standNear(o.npc.area, o.npc.x, o.npc.y) || [o.npc.x, o.npc.y]) : [o.npc.x, o.npc.y];
  o.npc.x = sp[0]; o.npc.y = sp[1];
  npcs.push({ id: -(2000 + o.id), custOf: o.id, name: `${o.custName} (รออาหาร)`, area: o.npc.area, x: sp[0], y: sp[1], f: 6, path: [], wait: 1e9, look: randLook(), g: Math.random() < .5 ? 'f' : 'm', speed: 1, next: () => null, stay: () => 1e9 });
  npcRosterDirty = true;
}
function custNpcDel(o) { const i = npcs.findIndex(n => n.custOf === o.id); if (i >= 0) { npcs.splice(i, 1); npcRosterDirty = true; } }
function cancelOrder(o, why) {
  orders.delete(o.id); custNpcDel(o);
  if (o.cust && o.src === 'market') { addItem(o.cust, o.item, o.qty || 1); o.cust.money += o.fee + o.tip; o.cust.sd = true; markMe(o.cust); toast(o.cust, `ส่งของจากตลาดไม่สำเร็จ (${why}) · ${D.ITEMS[o.item].name} x${o.qty || 1} ใส่กระเป๋าให้แล้ว คืนค่าส่ง`, '↩️', false); }
  else if (o.cust) { o.cust.money += o.price + o.fee + o.tip; o.cust.sd = true; markMe(o.cust); toast(o.cust, `ออเดอร์ ${D.ITEMS[o.item].name} ถูกยกเลิก (${why}) คืนเงินแล้ว`, '↩️', false); }
  if (o.rider) toast(o.rider, `ออเดอร์ของ ${o.custName} ถูกยกเลิก (${why})`, '↩️', false);
  ordersChanged();
}
function finishOrder(o, rider) {
  orders.delete(o.id); custNpcDel(o);
  if (o.cust) { addItem(o.cust, o.item, o.qty || 1); markMe(o.cust); o.cust.sd = true; }
  if (rider) {
    const t = now(), row = workRow(rider, 'rider', t), fee = WPAY.fast(o.fee * D.RIDER.mul, (t - Math.max(o.takenAt || 0, rider.rdT || 0)) / 1000); rider.rdT = t;   // the city tops up the customer's fee (22 ธ.ค.: x1.25 → x2.9)
    const got = earn(rider, (fee * (1 + WPAY.bonus(row)) * (1 + [0, .1, .2, .35][tier(rider, 'rider')]) * jobPay(rider) + o.tip) * wellbeing(rider));
    addXp(rider); stat(rider, 'delivered'); quest(rider, 'deliver');
    toast(rider, `ส่ง${o.src === 'market' ? 'ของ' : 'อาหาร'}ให้ ${o.custName} สำเร็จ! ได้ ${money(got)}${o.tip ? ` (รวมทิป ${money(o.tip)})` : ''}${WPAY.bonus(row) ? ' · ' + WPAY.words(row) : ''}`, '🛵');
    if (o.cust) toast(o.cust, `${rider.name} มาส่ง ${D.ITEMS[o.item].icon}${D.ITEMS[o.item].name} แล้ว! (อยู่ในกระเป๋า 🎒)`, '🛵');
  } else if (o.cust) toast(o.cust, `${o.src === 'market' ? 'ตลาดกลางส่งของให้เอง' : 'ร้านมาส่ง'} ${D.ITEMS[o.item].icon}${D.ITEMS[o.item].name}${o.qty > 1 ? ' x' + o.qty : ''} แล้ว (อยู่ในกระเป๋า 🎒)`, '🛵');
  ordersChanged();
}
function riderAct(a, m) {
  const o = orders.get(+m.id);
  if (m.t === 'order_cancel') { if (o && o.cust === a && o.state === 'open') { if (o.src === 'market') return toast(a, 'ออเดอร์ตลาดกลางยกเลิกเองไม่ได้ รอไรเดอร์ส่งหรือระบบส่งอัตโนมัติใน 10 นาที', '🛵', false); cancelOrder(o, 'ลูกค้ายกเลิก'); } return; }
  if (!need(a, 'rider')) return;
  if (!o) return toast(a, 'ออเดอร์นี้ไม่มีแล้ว', '🛵', false);
  if (m.t === 'order_take') {
    if (o.state !== 'open') return toast(a, 'มีไรเดอร์คนอื่นรับไปแล้ว', '🛵', false);
    if (o.cust === a) return toast(a, 'รับออเดอร์ของตัวเองไม่ได้', '🛵', false);
    if ([...orders.values()].filter(x => x.rider === a).length >= 3) return toast(a, 'รับได้ทีละไม่เกิน 3 ออเดอร์', '🛵', false);
    if (!hasLic(a, 'driving')) return send(a, { t: 'needlic', why: 'รับออเดอร์' });   // 🪪 a card with the way to the test
    if (!spend(a, 5)) return;                       // every job / quest costs energy
    o.state = 'taken'; o.rider = a; o.riderName = a.name; o.takenAt = now(); custNpcAdd(o);
    if (o.cust) toast(o.cust, `${a.name} รับออเดอร์แล้ว กำลังไปรับ${o.src === 'market' ? 'ของที่ตลาด' : 'อาหารที่ร้าน'}`, '🛵');
    toast(a, o.src === 'market' ? 'รับออเดอร์แล้ว! ไปรับของที่ตลาดกลางก่อน' : 'รับออเดอร์แล้ว! ไปรับอาหารที่เคาน์เตอร์ร้านอาหารก่อน', '🛵');
    return ordersChanged();
  }
  if (m.t === 'order_drop') { if (o.rider === a) { o.state = 'open'; o.rider = null; o.riderName = ''; custNpcDel(o); ordersChanged(); } return; }
  if (m.t === 'order_deliver') {
    if (o.rider !== a || o.state !== 'picked') return toast(a, o.src === 'market' ? 'ยังไม่ได้รับของจากตลาดกลาง' : 'ยังไม่ได้รับอาหารจากร้าน', '🛵', false);
    const tgt = o.cust ? o.cust : o.npc, ok = tgt && areaId(a) === (o.cust ? areaId(o.cust) : o.npc.area) && Math.hypot(a.x - tgt.x, a.y - tgt.y) < 2.5;
    if (o.cust && !o.cust.ws) return cancelOrder(o, 'ลูกค้าออฟไลน์');
    if (!ok) return toast(a, `ต้องไปให้ถึงตัวลูกค้าก่อน (${o.custName})`, '📍', false);
    return finishOrder(o, a);
  }
}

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

// ------------------------------------------------------------------ fishing
const OSEA = require('./outfitsea');   // 🍂 outfits sold in one season
const RAR = D.RAREFISH;   // 🎣 what bites, and the fish that want a season, a spot, an hour (server/rarefish.js)
function fishLuck(a) {   // the rod in hand + everything that helps it
  const rod = rodOf(a) || D.RODS.bamboo; let { luck, junk } = rod;
  if (projBuilt('bridge13')) luck *= 1.15;   // 🌉 the town built the new bridge: rarer fish for everyone
  if (a.career === 'brahmin') luck *= 1.3;   // 🔱 a brahmin's blessing: rarer fish
  if ((a.merit || 0) > now()) { luck *= 1.3; junk *= .8; }
  return { luck: luck * Math.max(1, petBuff(a).fish || 1), junk };
}
const dayHour = h => h >= D.CLOCK.dawn && h < D.CLOCK.dusk;
const rollFish = (a, pool) => { const h = hourNow(); return RAR.common(D.FISH[pool] || D.FISH.lake, D.ITEMS, { ...fishLuck(a), lv: fishLv(a), h, day: dayHour(h), bloom: ev('bloom') }); };
const seaKey = () => RAR.seasonKey(D.dateAt(now()));
const rareCtx = (a, c) => { const h = c.ch ?? hourNow(); return { h, day: dayHour(h), se: RAR.seasonOf(D.dateAt(now()).month), zone: RAR.zoneOf(areaId(a), c.pool), x: c.x, y: c.y, rain: ev('rain'), ppe: GR.level(a, 'ppe') > 0,
  duo: c.pool === 'sea' && [...online.values()].some(o => o !== a && o.cast?.pool === 'sea' && dist(o, a) < 6) }; };
const rareRoll = (a, c) => RAR.roll(rareCtx(a, c), { luck: fishLuck(a).luck, mine: a.rf?.m, key: seaKey(), max: NBM.easyFish(a) ? 3 : 6 });
// 🌀 right spot, right hour: the water says so (once a game day), and the book writes the riddle's answer down
function rareSense(a, c) {
  const id = RAR.sense(rareCtx(a, c), { mine: a.rf?.m, key: seaKey() }), k = id + '|' + D.dayAt(now()); if (!id || a._rfK === k) return; a._rfK = k;
  const first = RAR.found(a, id), big = D.ITEMS[id].rar === 6; if (first) a.sd = true;
  toast(a, big ? (first ? 'เงาใหญ่เท่าเรือลอดใต้ทุ่นไป! จดที่กับเวลาลงสมุดปลาให้แล้ว' : 'เงาใหญ่เท่าเรือลอดใต้ทุ่นไป! มันมาแล้ว') : first ? 'น้ำตรงนี้หมุนแปลกๆ มีตัวอะไรวนอยู่ จดที่กับเวลาลงสมุดปลาให้แล้ว' : 'น้ำตรงนี้หมุนแปลกๆ มันมาแล้ว รีบตก', big ? '🔱' : '🌀');
}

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
// ------------------------------------------------------------------ 🎰 casino (in-game baht only)
const CZ = D.CASINO;
function czDay(a) { const d = dayKey(); if (!a.cz || a.cz.d !== d) a.cz = { d, net: 0 }; return a.cz; }
// take a bet: whole baht in range, the player can afford it and has not hit today's loss limit
function czBet(a, v) {
  const bet = Math.floor(+v || 0), c = czDay(a);
  if (!(bet >= CZ.min && bet <= CZ.max)) { toast(a, `แทงได้ครั้งละ ${money(CZ.min)}–${money(CZ.max)}`, '🎰', false); return 0; }
  if (-c.net + bet > CZ.dayLoss) { toast(a, `วันนี้เสียไปเกือบถึงเพดาน ${money(CZ.dayLoss)} แล้ว พักก่อนนะ พรุ่งนี้มาใหม่`, '🛑', false); return 0; }
  if (a.money < bet) { toast(a, `เงินไม่พอ (ต้องใช้ ${money(bet)})`, '💸', false); return 0; }
  a.money -= bet; c.net -= bet; ledAdd(a, -bet, '🎰 คาสิโน (แทง)'); stat(a, 'casino'); a.sd = true;
  return bet;
}
function czPay(a, win, game, bet) {
  if (win <= 0) return; win = Math.round(win);
  a.money += win; czDay(a).net += win; ledAdd(a, win, '🎰 คาสิโน (ได้)'); a.sd = true;
  if (CZR.jackpot(CZ, bet, win)) feed(`🎰 ${a.name} ได้แจ็คพอต${game} ${money(win)}!!`);
}
const CZR = require('./casino');   // 🎰 rules: server/casino.js
const czRoll = () => CZR.roll(CZ), bjCard = () => CZR.bjCard(), bjVal = CZR.bjVal;
function bjView(a) { const b = a.bj; return b ? { bet: b.bet, p: b.p, d: b.done ? b.d : [b.d[0], 0], pv: bjVal(b.p), dv: b.done ? bjVal(b.d) : null, done: b.done || 0, res: b.res || '', win: b.win || 0 } : null; }
function bjEnd(a) { const b = CZR.bjSettle(a.bj, bjCard); czPay(a, b.win, 'แบล็กแจ็ก', b.bet); }
function czAct(a, s, m) {
  const k = s.type + '.' + m.a;
  if (!cd(a, 'casino', 400, true)) return;
  if (k === 'slot.spin') {
    const bet = czBet(a, m.bet); if (!bet) return markMe(a);
    const r = [czRoll(), czRoll(), czRoll()], m3 = CZR.slotMul(CZ, r), win = bet * m3;
    czPay(a, win, 'สล็อต', bet); markMe(a);
    return send(a, { t: 'cz', g: 'slot', r, bet, win, mul: m3 });
  }
  if (k === 'hilo.roll') {
    const pick = String(m.pick || ''); if (!CZR.HILO.test(pick)) return;
    const bet = czBet(a, m.bet); if (!bet) return markMe(a);
    const d = [1, 2, 3].map(() => 1 + Math.floor(Math.random() * 6)), sum = d[0] + d[1] + d[2];
    const win = CZR.hiloWin(CZ, pick, d, bet);
    czPay(a, win, 'ไฮโล', bet); markMe(a);
    return send(a, { t: 'cz', g: 'hilo', d, sum, pick, bet, win });
  }
  if (k === 'roul.spin') {
    const pick = String(m.pick ?? ''); if (!CZR.roulOk(pick)) return;
    const bet = czBet(a, m.bet); if (!bet) return markMe(a);
    const n = Math.floor(Math.random() * 37), red = CZ.red.includes(n), win = CZR.roulWin(CZ, pick, n, bet);
    czPay(a, win, 'รูเล็ต', bet); markMe(a);
    return send(a, { t: 'cz', g: 'roul', n, red, pick, bet, win });
  }
  if (k === 'bj.deal') {
    if (a.bj && !a.bj.done) return send(a, { t: 'cz', g: 'bj', bj: bjView(a) });
    const bet = czBet(a, m.bet); if (!bet) return markMe(a);
    a.bj = { bet, p: [bjCard(), bjCard()], d: [bjCard(), bjCard()] };
    if (bjVal(a.bj.p) === 21 || bjVal(a.bj.d) === 21) bjEnd(a);
    markMe(a); return send(a, { t: 'cz', g: 'bj', bj: bjView(a) });
  }
  if (/^bj\.(hit|stand|double)$/.test(k)) {
    const b = a.bj; if (!b || b.done) return send(a, { t: 'cz', g: 'bj', bj: bjView(a) });
    if (m.a === 'double') {
      if (b.p.length !== 2) return;
      const more = czBet(a, b.bet); if (!more) return markMe(a);
      b.bet += more; b.p.push(bjCard()); bjEnd(a);
    } else if (m.a === 'hit') { b.p.push(bjCard()); if (bjVal(b.p) >= 21) bjEnd(a); }
    else bjEnd(a);
    markMe(a); return send(a, { t: 'cz', g: 'bj', bj: bjView(a) });
  }
}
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
// 💞 friendship with the townsfolk: talk once a day (+1), a gift once a day (liked +3, loved +6, anything else +1, x2 on
// their birthday). Each new level pays a reward once; at higher levels they greet you by name and say more.
const FAM = require('./family');   // 💍 marriage with a townsperson + children (server/family.js)
const BEF = require('./befriend');   // the rules: what a present is worth, how near, how long they wait (server/befriend.js)
const FLIFE = require('./folklife');   // 🚶 the townsfolk's own days and visits
const QUIET = require('./quiet');   // 🤐 ตาเฉย: silent until you heard his first words
const KLUN = require('./klun.js');   // 🌊 the stranger from another town
const folkOf = (a, id) => (a.folk || (a.folk = {}))[id] || (a.folk[id] = { p: 0, lv: 0 });
const folkLv = p => BEF.level(D.FOLK_LV, p);
const folkBday = def => BEF.birthday(def, D.dateAt(now()));
function folkAdd(a, def, n, why) {
  const f = folkOf(a, def.id), before = folkLv(f.p); f.p += n; const lv = folkLv(f.p); a.sd = true; dirty = true;
  if (lv > (f.lv || 0)) {
    HM.remember(a, dayKey(), 'neighbors', def.name, lv);
    f.lv = lv; const r = D.FOLK_REWARD[lv] || 0;
    if (r) credit(a, r);
    toast(a, `💞 ${def.name} นับคุณเป็น "${D.FOLK_LVN[lv]}" แล้ว!${r ? ` ได้รับ ${money(r)}` : ''}`, '💞'); joy(a, 5);
    if (lv >= 3) feed(`💞 ${a.name} กลายเป็น${D.FOLK_LVN[lv]}ของ${def.name}`);
    const near = (REL[def.id] || []).filter(r => r.t !== 'rival' && r.t !== 'work' && FOLK_DEF[r.w]);   // 🔗 family and friends hear about you: +1 with each of them
    for (const r of near) folkOf(a, r.w).p += 1;
    if (near.length) toast(a, `🔗 ${def.name.replace(/\s*\(.*$/, '')}เล่าเรื่องคุณให้${near.map(r => FOLK_DEF[r.w].name.replace(/\s*\(.*$/, '')).join(', ')}ฟัง · 💞 +1`, '🔗');
  } else if (why) toast(a, `${why} · 💞 +${n} (${f.p}/${D.FOLK_LV[Math.min(D.FOLK_LV.length - 1, lv + 1)]})`, '💞');
  markMe(a); send(a, folksView(a)); return before !== lv;
}
// the walking townsperson (npc) or the counter a staff member / shopkeeper stands at; null when not close enough
function folkNear(a, def, npcId) {
  if (folkHidden(a, def) || S3.gone(a, def.id)) return null;
  if (FAM.married(a) && a.fam.id === def.id && inOwnHome(a)) return { id: null };   // 💍 your husband / wife is at home with you
  if (def.desk) return def.sts.map(id => ST[id]).find(p => p && areaId(a) === p.area && dist(a, p) <= 5) ? { id: null } : null;
  const n = npcs.find(x => (npcId != null ? x.id === npcId : true) && x.fid === def.id);
  return n && areaId(a) === n.area && dist(a, n) <= BEF.REACH ? n : null;
}
function folkTalkDesk(a, m) {
  const def = FOLK_DEF[String(m.fid || '')]; if (!def || !def.desk && !(FAM.married(a) && a.fam.id === def.id) || !folkNear(a, def)) return;
  nbEv(a, 'chat'); tgRun(a, 'folktalk'); nxEv(a, 'folktalk'); tourHint(a, 'folktalk');   // A validated greeting counts even after today's friendship bonus.
  const f = folkOf(a, def.id), d = dayKey(); if (f.talk === d) return; f.talk = d; folkAdd(a, def, 1, `คุยกับ${def.name}`); quest(a, 'folk');
}
function folkTalk(a, n) {
  const def = FOLK_DEF[n.fid]; if (!def || S3.gone(a, def.id) || areaId(a) !== n.area || dist(a, n) > 3.5) return;
  nbEv(a, 'chat'); tgRun(a, 'folktalk'); nxEv(a, 'folktalk'); tourHint(a, 'folktalk');   // A validated greeting counts even after today's friendship bonus.
  const f = folkOf(a, def.id), d = dayKey();
  if (f.talk === d) return; f.talk = d; folkAdd(a, def, 1, `คุยกับ${def.name}`); quest(a, 'folk');
}
// 💘 dating a townsperson: at "เหมือนครอบครัว" (lv 4+) you may confess; one partner at a time, not while married to a player;
// a date once a (Thai) day = happiness + friendship. Kids, monks and elders are never datable.
const NO_LOVE = new Set(['mprang', 'james', 'd_templeboy', 'd_monk']);
const loveOk = def => !NO_LOVE.has(def.id);   // 💘 every grown-up can be courted (kids and the monks never)
function folkLove(a, m) {
  const op = m.op, def = FOLK_DEF[String(m.fid || '')]; if (!def || S3.gone(a, def.id)) return;
  const nm = def.name.replace(/\s*\(.*$/, ''), f = folkOf(a, def.id);
  if (op === 'end') {
    if (a.npcLove?.id !== def.id) return;
    const F = a.fam, wedOff = F?.id === def.id && FAM.married(a), back = FAM.vowed(a) && F.id === def.id && !a.ring; if (F?.id === def.id) { FAM.part(a, now()); wdAt = 0; }
    a.sd = true; a.npcLove = null; joy(a, -10); markMe(a); send(a, folksView(a));   // save-ok (the player's own choice; children stay)
    send(a, { t: 'folklove', op: 'end', fid: def.id });
    return toast(a, wedOff ? `💔 หย่ากับ${nm}แล้ว${F.kids.length ? ' · ลูกอยู่กับคุณ' : ''} แต่งงานใหม่ได้หลังครบ 7 วัน` : `💔 เลิกกับ${nm}แล้ว · ${back ? 'ได้แหวนคืน' : 'ยังเป็นเพื่อนกันได้นะ'}`, '💔');
  }
  if (!folkNear(a, def)) return toast(a, `ต้องอยู่ใกล้${nm}ก่อน`, '💘', false);
  if (op === 'ask') {
    if (!loveOk(def)) return toast(a, `${nm}ไม่ใช่คนที่จะจีบได้นะ`, '💘', false);
    if (a.npcLove) return toast(a, 'คุณมีแฟนอยู่แล้ว ต้องเลิกก่อนถึงจะจีบคนใหม่ได้', '💘', false);
    if (a.spouse) return toast(a, 'คุณแต่งงานแล้ว จีบคนอื่นไม่ได้นะ', '💍', false);
    if (folkLv(f.p) < 4) return toast(a, `ต้องสนิทกับ${nm}ถึงขั้น "${D.FOLK_LVN[4]}" ก่อน`, '💘', false);
    a.npcLove = { id: def.id, since: now(), d: '' }; joy(a, 20); markMe(a);
    feed(`💘 ${a.name} กับ${nm} เป็นแฟนกันแล้ว!`); paperAdd(`💘 ${a.name} กับ${nm} คบกันแล้ว!`, [lk(a), 'npc:' + def.id]); send(a, folksView(a));
    return send(a, { t: 'folklove', op: 'ask', fid: def.id });
  }
  if (op === 'date') {
    if (a.npcLove?.id !== def.id) return;
    const d = dayKey(); if (a.npcLove.d === d) return toast(a, `วันนี้เดทกับ${nm}ไปแล้ว พรุ่งนี้ค่อยนัดใหม่นะ`, '💘', false);
    a.npcLove.d = d; FAM.dated(a); a.sd = true; joy(a, 12); folkAdd(a, def, 2, `ไปเดทกับ${nm}`); markMe(a); send(a, folksView(a));
    return send(a, { t: 'folklove', op: 'date', fid: def.id });
  }
}
// 💍 the family: ask, wed at the temple's arch, live together, children (rules in server/family.js)
const folkNm = def => def.name.replace(/\s*\(.*$/, '');
function famBody(id) {   // how they look at home: the same as in town
  const def = FOLK_DEF[id]; if (!def) return 0; const n = npcs.find(x => x.fid === id), of = n ? (n.c && D.CAREERS[n.c] ? n.c : '') : (def.sts || []).map(x => ST[x]?.career).find(Boolean) || '';
  return { id, n: folkNm(def), g: def.g, of, lk: n?.look ? NLOOK.vary(n.look, n.id + (n.name || ''), n.g, n.name) : NLOOK.vary({ ...def.look }, id + def.name, def.g, def.name) };
}
const famMe = a => { const id = a.fam?.id || a.npcLove?.id, F = FAM.view(a, id ? folkOf(a, id).p : 0, dayKey(), now()); if (F?.id && (FOLK_DEF[F.id]?.g || 'm') === (a.gender || 'm')) F.sm = 1; return F; };   // sm: two grooms / two brides → the ceremony picture without a couple in it
const famShown = h => FAM.shown(h, now(), famBody);
const famChanged = a => { a.sd = true; dirty = true; wdAt = 0; markMe(a); };
function famOp(a, m) {
  const op = m.op, F = a.fam, day = dayKey(), id = op === 'vow' ? String(m.fid || '') : F?.id, def = FOLK_DEF[id], nm = def && folkNm(def), out = x => send(a, { t: 'fam', op, fid: id, ...x });
  if (op === 'vow') {
    if (!def || !loveOk(def)) return; if (!folkNear(a, def)) return toast(a, `ต้องอยู่ใกล้${nm}ก่อน`, '💍', false);
    const err = FAM.vow(a, id, folkOf(a, id).p, now()); if (err) return toast(a, err, '💍', false);
    joy(a, 20); famChanged(a); feed(`💍 ${a.name} ขอ${nm}แต่งงานแล้ว! งานแต่งเร็วๆ นี้ที่วัด`); return out();
  }
  if (!inOwnHome(a) || !F) return toast(a, 'ต้องอยู่ที่บ้านของคุณก่อน', '🏡', false);
  if (op === 'born') {
    if (!FAM.basket(a, now())) return; const g = F.sx || 'f', n = String(m.n || '').replace(/\s+/g, ' ').trim().slice(0, 14);
    if (n.length < 1) return toast(a, 'ตั้งชื่อลูกก่อนนะ', '👶', false); if (impersonates(n)) return toast(a, SF.badName(n) ? 'ชื่อนี้มีคำไม่สุภาพ ลองชื่ออื่นนะ' : 'ใช้ชื่อนี้ไม่ได้ ลองชื่ออื่นนะ', '👶', false);
    if (!pay(a, FAM.P.baby)) return;
    const B = famBody(id)?.lk || {}, L = a.look || {}, k = FAM.born(a, n, NLOOK.vary({ hair: pick([L.hair, B.hair].filter(Boolean)) || 'black', skin: pick([L.skin, B.skin].filter(Boolean)) || 'warm' }, n + lk(a) + F.kids.length, g));   // hair and skin from one parent each
    joy(a, 30); famChanged(a); feed(g === 'f' ? `👶 ${a.name} กับ${nm} มีลูกสาวชื่อ ${n}` : `👶 ${a.name} กับ${nm} มีลูกชายชื่อ ${n}`); paperAdd(`👶 ${a.name} กับ${nm} มีลูกชื่อ ${n}`, [lk(a), 'npc:' + id]); return out({ n: k.n });
  }
  if (op === 'care' || op === 'wear') {
    const i = m.i | 0, k = F.kids[i]; if (!k) return;
    if (op === 'wear') { if (FAM.stage(k) < 2) return; k.of = k.of ? 0 : 1; return famChanged(a); }
    const w = String(m.k || ''); if (!FAM.CARE.includes(w) || k.c[w] === day) return; if (w === 'milk' && !pay(a, FAM.P.milk)) return;
    const up = FAM.care(k, w, day); joy(a, 5); famChanged(a); out({ i, k: w });
    return up === 2 && toast(a, FAM.stage(k) === 1 ? `👶 ${k.n}คลานได้แล้ว!` : `👶 ${k.n}เดินได้แล้ว!`, '👶');
  }
  if (!FAM.married(a) || !def) return;
  if (op === 'talk' || op === 'mem') { op === 'talk' ? FAM.talk(a, now()) : FAM.mem(a, String(m.k || ''), m.v | 0); dirty = true; return markMe(a); }
  if (op === 'hug') { if (!FAM.once(a, 'hug', day)) return; joy(a, 10); famChanged(a); folkAdd(a, def, 1, `กอด${nm}`); return out(); }
  if (op === 'help') {
    const k = String(m.k || ''); if (!FAM.HELP.includes(k) || F.help === day) return;
    let n = 0; if (k === 'garden') { for (const pl of Object.values(a.ycrops || {})) if (waterCrop(pl, now())) n++; if (!n) return toast(a, 'สวนไม่มีแปลงที่ต้องรดน้ำ', '🌱', false); }
    if (k === 'meal') { const e = Math.min(eCap(a), a.energy + FAM.P.en) - a.energy; if (e <= 0) return toast(a, 'พลังงานเต็มอยู่ เอาไว้หิวก่อนนะ', '🍳', false); enLog(a, e, 'คู่ทำกับข้าวให้'); a.energy += e; n = e; }
    if (k === 'lunch') addItem(a, 'fried_rice', 1);
    FAM.once(a, 'help', day); famChanged(a); return toast(a, { meal: `${nm}ทำกับข้าวให้ พลังงาน +${n}`, garden: `${nm}รดน้ำให้แล้ว ${n} ช่อง`, lunch: `${nm}ห่อข้าวผัดให้ 1 กล่อง` }[k], { meal: '🍳', garden: '🌱', lunch: '🍱' }[k]);
  }
}
function famWed(a) {   // 💒 the ceremony at the arch: the townsperson comes along
  const err = FAM.canWed(a), def = FOLK_DEF[a.fam?.id]; if (err || !def) return toast(a, err || 'ต้องขอแต่งงานก่อน', '💒', false);
  if (wed) return toast(a, 'ตอนนี้มีงานแต่งอีกคู่อยู่ ลองใหม่หลังจบนะ', '💒', false); if (!pay(a, FAM.P.wed)) return; const nm = folkNm(def);
  FAM.wed(a, now()); if (!(a.outfits || []).includes('wedding')) a.outfits = [...(a.outfits || []), 'wedding']; a.outfit = 'wedding'; joy(a, 40); famChanged(a);
  for (const o of online.values()) send(o, { t: 'fw', k: a.fam.ring === 'diamond' ? 'l' : 'm', n: `${a.name} 💞 ${nm}` });
  paperAdd(`💍 ${a.name} กับ${nm} แต่งงานกันแล้ว`, [lk(a), 'npc:' + def.id]); feed(`💞 ${a.name} กับ${nm} แต่งงานกันแล้ว! ${D.RINGS[a.fam.ring]?.icon || '💍'}`); sendRoster(); return send(a, { t: 'fam', op: 'wed', fid: def.id });
}
setInterval(() => { for (const a of online.values()) if (a.ws && a.fam && !a.fam.told && FAM.basket(a, now())) { a.fam.told = 1; famChanged(a); toast(a, '👶 นกกระสามาส่งแล้ว! กลับบ้านไปรับลูกได้เลย', '👶'); } }, 60e3).unref?.();
function folkGift(a, m) {
  const n0 = m.fid ? null : npcs.find(x => x.id === m.id), def = FOLK_DEF[m.fid || n0?.fid], id = String(m.item || ''), n = def && folkNear(a, def, n0?.id);
  if (!def) return;
  if (!n) return toast(a, `ยังไม่ได้ให้นะ ต้องยืนใกล้${def.name.replace(/\s*\(.*$/, '')}ก่อน · ของยังอยู่ในกระเป๋า`, '🎁', false);
  if (!(a.inv[id] > 0) || !D.ITEMS[id]) return toast(a, 'ไม่มีของชิ้นนี้ในกระเป๋า', '🎁', false);
  if (D.ITEMS[id].kind === 'gear') return toast(a, 'อุปกรณ์ให้เป็นของขวัญไม่ได้', '🎁', false);   // 🛠️ tools/rods stay yours (user ask 18 Dec)
  const f = folkOf(a, def.id), d = dayKey(); if (f.gift === d) return toast(a, `วันนี้ให้ของ${def.name}ไปแล้ว พรุ่งนี้ค่อยมาใหม่นะ`, '🎁', false);
  addItem(a, id, -1); f.gift = d; f.mg = [id, now()];   // 💭 the townsperson remembers your last gift
  const bd = folkBday(def), { love, like, pts } = BEF.gift(def, id, bd), it = D.ITEMS[id];
  if (love || like) f.known = [...new Set([...(f.known || []), id])];
  const say = love ? `ว้าว! ${it.name} ของโปรดเลย ขอบคุณมากๆ` : like ? `${it.name}! ชอบมากเลย ขอบคุณนะ` : `ขอบคุณนะ (${it.name})`;
  send(a, { t: 'folksay', id: n.id, text: (bd ? '🎂 จำวันเกิดได้ด้วย! ' : '') + say, mood: love ? 'love' : like ? 'like' : 'ok' });
  folkAdd(a, def, pts, `ให้${it.icon}${it.name}กับ${def.name}${bd ? ' (วันเกิด x2)' : ''}`);
}
const FOLKREQ = require('./folkreq');   // 📋 today's favour of each townsperson (rules: server/folkreq.js)
const folkReq = (a, def) => S3.gone(a, def.id) ? undefined : ({ ...FOLKREQ.make(def, dayKey() + def.id + lk(a), D.ITEMS), done: a.folk?.[def.id]?.req === dayKey() ? 1 : 0 });
function folkDo(a, m) {
  const n0 = m.fid ? null : npcs.find(x => x.id === m.id), def = FOLK_DEF[m.fid || n0?.fid], n = def && folkNear(a, def, n0?.id);
  if (!def || !n) return toast(a, 'ต้องยืนใกล้ๆ ถึงจะส่งของได้', '📋', false);
  const r = folkReq(a, def), it = D.ITEMS[r.item];
  if (r.done) return toast(a, `วันนี้ช่วย${def.name}ไปแล้ว พรุ่งนี้มีเรื่องใหม่`, '📋', false);
  if ((a.inv[r.item] || 0) < r.n) return toast(a, `ยังมี ${it.icon}${it.name} ไม่ครบ (${a.inv[r.item] || 0}/${r.n})`, '📋', false);
  addItem(a, r.item, -r.n); folkOf(a, def.id).req = dayKey(); credit(a, r.pay); quest(a, 'folk'); joy(a, 4); nxEv(a, 'favour');
  send(a, { t: 'folksay', id: n.id, text: `ได้ ${it.name} แล้ว! ขอบคุณมากเลยนะ นี่ค่าเหนื่อย ${money(r.pay)}`, mood: 'like' });
  folkAdd(a, def, 4, `ช่วย${def.name} สำเร็จ · ได้ ${money(r.pay)}`);
}
// 📖 townsfolk story arcs (server/stories.js): progress lives in a.folk[owner].s = { ch, st, day } (saved with the friendship)
const SY = require('./stories'), REL = require('./relations');
const storyOf = (a, o) => { const f = folkOf(a, o); return f.s || (f.s = { ch: 0, st: 0 }); };
// 'do' steps count from the moment the step became current (base kept per chapter:step)
function storyProg(a, s, st) {
  const k = s.ch + ':' + s.st, v = a.stats?.[st.stat] || 0;
  if (s.bk !== k) { s.bk = k; s.b = v; a.sd = true; }
  return Math.max(0, v - (s.b || 0));
}
const inHours = (h, r) => !r || (r[0] <= r[1] ? h >= r[0] && h < r[1] : h >= r[0] || h < r[1]);
const FSTORY = require('./folkstory');   // where a player stands in each story (rules)
const storyP = (a, o) => S3.gone(a, o) ? 1e3 : folkOf(a, o).p;   // 🕯️ nobody can grow closer to someone who has gone: their last chapters open one a day
const storyNow = (a, o) => FSTORY.now(SY[o], storyOf(a, o), storyP(a, o), dayKey());
// 🧓 someone who only turns up after another story (ลุงสมชาย wakes at the end of หมอแพร's)
const folkHidden = (a, def) => !!def?.after && storyNow(a, def.after).state !== 'done';
const storiesView = a => Object.keys(SY).filter(o => FOLK_DEF[o] && !folkHidden(a, FOLK_DEF[o])).map(o => { const s = storyOf(a, o); return FSTORY.view(o, SY[o], s, storyP(a, o), dayKey(), st => storyProg(a, s, st)); });
// 📜 read back: every chapter you finished (and the steps done in the current one), as plain lines
function storyLog(a, m) {
  const o = String(m.o || ''), S = SY[o]; if (!S || !FOLK_DEF[o]) return;
  const s = storyOf(a, o), nm = id => (FOLK_DEF[id]?.name || '').replace(/\s*\(.*$/, '');
  const chs = S.ch.slice(0, Math.min(S.ch.length, s.ch + 1)).map((c, i) => {
    const steps = i < s.ch ? c.steps : c.steps.slice(0, s.st);
    return { t: c.t, done: i < s.ch ? 1 : 0, lines: steps.flatMap(st => [st.k === 'go' ? `📍 ${st.label}` : st.npc ? `💬 ${nm(st.npc)}` : '', ...(st.q ? [`❓ ${st.q}`] : []), ...(st.lines || [])].filter(Boolean)) };
  }).filter(c => c.lines.length);
  send(a, { t: 'storylog', o, name: S.name, chs });
}
function storyAdv(a, m) {
  const o = String(m.o || ''), S = SY[o]; if (!S || !FOLK_DEF[o]) return;
  const r = storyNow(a, o); if (r.state !== 'on') return;
  const st = r.step, s = storyOf(a, o);
  if (st.npc) {
    const def = FOLK_DEF[st.npc];
    if (!def || !S3.gone(a, st.npc) && !folkNear(a, def)) return toast(a, `ต้องอยู่ใกล้${def?.name || 'คนนั้น'}ก่อน`, '📖', false);
  }
  if (st.k === 'give') {   // one item (item, n) or several (items: [[id, n], ...])
    const need = st.items || [[st.item, st.n]], miss = need.find(([id, n]) => (a.inv[id] || 0) < n);
    if (miss) { const it = D.ITEMS[miss[0]]; return toast(a, `ยังมี ${it.icon}${it.name} ไม่ครบ (${a.inv[miss[0]] || 0}/${miss[1]})`, '📖', false); }
    for (const [id, n] of need) addItem(a, id, -n);
  }
  if (st.k === 'pay' && !pay(a, st.cost)) return;   // a story that costs money (pay() says why not)
  if (st.k === 'do') {   // do something N times from when this step began (catch fish, cook, harvest...)
    const got = storyProg(a, s, st); if (got < st.n) return toast(a, `${st.label} ยังไม่ครบ (${got}/${st.n})`, '📖', false);
  }
  if (st.k === 'go') {
    let p = ST[st.at]; if (!p) return;
    const bd = p.room && D.BUILDINGS.find(b => b.st === st.at);
    if (bd && st.h) p = { x: bd.x + bd.w / 2, y: bd.y + bd.h + .45, r: 1.9, area: bd.area || 'town' };   // a time-window step ("front of the shop at 4am"): the street in front of the building, the shop itself is shut
    if (areaId(a) !== p.area || dist(a, p) > (p.r || 1) + 2.5) return toast(a, `ยังไม่ถึง${st.label} · กด 📍 นำทางได้`, '📖', false);
    if (!inHours(hourNow(), st.h)) return toast(a, `ต้องมาช่วง ${hhmm(st.h[0])}–${hhmm(st.h[1] % 24)} (เวลาในเกม) · อีก ~${Math.max(1, Math.round(D.minsTo(st.h[0])))} นาที`, '🕰️', false);
  }
  if (st.k === 'choice' && st.ok >= 0 && Math.floor(+m.c) !== st.ok) {   // ok -1: any answer moves the story on · hard: a wrong answer restarts the chapter
    if (st.hard) { s.st = 0; a.sd = true; send(a, folksView(a)); }
    send(a, { t: 'storysay', o, npc: st.npc, lines: [st.wrong || 'ลองคิดใหม่อีกทีนะ', ...(st.hard ? ['❌ ตอบผิด! ต้องเริ่มบทนี้ใหม่ตั้งแต่ต้น'] : [])] }); return;
  }
  s.st++; let end = null;
  if (s.st >= r.ch.steps.length) {
    credit(a, r.ch.pay); s.ch++; s.st = 0; s.day = dayKey(); joy(a, 8);
    end = { t: r.ch.t, pay: r.ch.pay, last: s.ch >= S.ch.length, next: S.ch[s.ch]?.need ?? null };
    folkAdd(a, FOLK_DEF[o], 3, `📖 จบบท "${r.ch.t}" · ได้ ${money(r.ch.pay)}`);
    if (end.last) {
      stat(a, 'story_' + o); stat(a, 'storyDone'); feed(`📖 ${a.name} ช่วย${FOLK_DEF[o].name}จนจบเรื่อง "${S.name}"!`);
      const all = Object.keys(SY).length - 1;   // ลุงสมชาย's bonus arc (added later) doesn't move the 50-story finish line
      if (a.stats.storyDone === all) { credit(a, 100000); feed(`🏆 ${a.name} จบเนื้อเรื่องครบทั้ง ${all} เรื่อง! รู้ความลับทั้งหมดของเมืองแล้ว`); toast(a, `🏆 จบครบทุกเรื่อง! ได้ 100,000 LC และฉายา "ผู้รู้ความลับของเมือง"`, '🏆'); }
    }
  }
  a.sd = true; dirty = true; markMe(a);
  send(a, { t: 'storysay', o, npc: st.npc || null, label: st.label || '', lines: st.lines || [], end, bg: st.bg });
  send(a, folksView(a));
}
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
// 🍸 the night bar: how drunk someone is (it wears off with time), the karaoke stage and a bar fight (one of each at a time)
const drunkLv = a => a.dk ? Math.max(0, a.dk.v - (now() - a.dk.t) / 60000 * D.BAR.sober) : 0;
// when the tipsy / very drunk looks wear off (others see you sway until then)
const drunkPub = a => { const v = drunkLv(a), B0 = D.BAR, at = lim => v > lim ? now() + (v - lim) / B0.sober * 60000 : 0; return v > B0.tipsy ? [Math.round(at(B0.tipsy)), Math.round(at(B0.drunk))] : 0; };
let barStage = null, barBrawl = null;
const inBar = a => areaId(a) === 'r_bar';
const barView = () => {
  const t = now();
  if (barStage && barStage.until < t) barStage = null;
  if (barBrawl && barBrawl.until < t) barBrawl = null;
  return { sg: barStage ? { id: barStage.id, n: barStage.name, song: barStage.song, until: barStage.until, tips: barStage.tips } : null, br: barBrawl ? { n: barBrawl.name, until: barBrawl.until } : null };
};
const barTell = () => { for (const o of online.values()) if (inBar(o)) markMe(o); };

// A guest's streak belongs to one game night, including the hours after midnight.
const barStreak99 = new WeakMap();
function drink99(a, id, t) {
  const h = D.hourAt(t);
  if (h >= D.CLOCK.dawn && h < D.CLOCK.dusk) return barStreak99.delete(a);
  const night = D.dayAt(t) - (h < D.CLOCK.dawn ? 1 : 0);
  let run = barStreak99.get(a);
  if (!run || run.night !== night || run.id !== id) {
    run = { id, night, count: 0 };
    barStreak99.set(a, run);
  }
  if (++run.count === 3) send(a, { t: 'bar99' });
}
function barAct(a, s, m) {
  const B0 = D.BAR, t = now();
  if (s.type === 'bar' && m.a === 'drink') {
    const d = B0.drinks[m.id]; if (!d) return;
    if (!cd(a, 'bdrink', 1200, true)) return;
    if (d.drunk > 0 && drunkLv(a) >= B0.max - 5) return toast(a, 'บาร์เทนเดอร์ไม่ขายแอลกอฮอล์ให้แล้ว คุณเมามากเกินไป! ลองน้ำเปล่าหรือกาแฟดำก่อนนะ', '🙅', false);
    if (!pay(a, d.price)) return;
    drink99(a, m.id, t);
    a.dk = { v: clamp(drunkLv(a) + d.drunk, 0, B0.max), t };
    if (d.health) a.health = clamp(a.health + d.health, 1, hCap(a));
    joy(a, d.happy); stat(a, 'drinks'); markMe(a); sendRoster(); FX0(a, 'pick');
    const bt = [...online.values()].find(o => o !== a && o.career === 'bartender' && inBar(o));   // 🍸 a bartender on shift gets a tip
    if (bt) { earn(bt, Math.max(5, Math.round(d.price * .15)), true); toast(bt, `💵 ${a.name} สั่ง${d.icon}${d.name} ทิปให้คุณ ${money(Math.max(5, Math.round(d.price * .15)))}`, '🍸'); }
    const v = drunkLv(a);
    if (d.drunk > 0 && v >= B0.brawl && !barView().br && Math.random() < B0.brawlChance) {   // 🥊 too much: a fight breaks out, the police are called
      barBrawl = { lk: lk(a), name: a.name, until: t + B0.brawlFor * 1000 };
      joy(a, -6); feed(`🚨 ${a.name} เมาอาละวาดที่บาร์ชิลล์ราตรี! ตำรวจกำลังไป`);
      for (const o of online.values()) if (o.career === 'police' && o !== a) toast(o, '🚨 แจ้งเหตุ: มีคนเมาก่อเรื่องที่บาร์ชิลล์ราตรี! รีบไประงับเหตุที่เคาน์เตอร์บาร์ ได้รางวัล', '🚓');
      barTell();
      return toast(a, `🥴 คุณเมาจนหาเรื่องคนอื่น! มีคนแจ้งตำรวจแล้ว... (ถ้าตำรวจมาจะโดนปรับ ${money(B0.brawlFine)})`, '🚨', false);
    }
    return toast(a, `${d.icon} ${d.name} ${d.drunk < 0 ? 'สร่างขึ้นหน่อยแล้ว' : v >= B0.drunk ? 'เริ่มเดินเซแล้วนะ 🥴' : v >= B0.tipsy ? 'กรึ่มๆ กำลังดี 😊' : 'ชื่นใจ!'}`, d.icon);
  }
  if (s.type === 'bar' && m.a === 'calm') {   // 🚓 an officer calms the fight down
    const br = barView().br; if (!br) return toast(a, 'ตอนนี้ไม่มีเหตุวุ่นวายในบาร์', '🍸', false);
    if (a.career !== 'police' && !allJobs(a)) return toast(a, 'ต้องเป็นตำรวจถึงจะระงับเหตุได้ (ไปสมัครที่สถานีตำรวจ)', '👮', false);
    if (barBrawl.lk === lk(a)) return toast(a, 'คุณเป็นคนก่อเรื่องเองนะ!', '🥴', false);
    const p = Math.round(B0.brawlPay * jobPay(a)), o = accounts.get(barBrawl.lk);
    barBrawl = null; earn(a, p); quest(a, 'job_police'); addXp(a, 1); joy(a, 6); markMe(a);
    if (o) { const f = Math.min(Math.max(0, Math.floor(o.money)), B0.brawlFine); o.money -= f; o.dk = { v: Math.min(drunkLv(o), B0.tipsy), t: now() }; markMe(o); if (o.ws) toast(o, `👮 ${a.name} มาระงับเหตุแล้ว โดนปรับ ${money(f)} · สร่างเมาขึ้นเยอะเลย`, '🚓', false); }
    feed(`🚓 ${a.name} ระงับเหตุวุ่นวายที่บาร์ได้สำเร็จ`); barTell(); sendRoster();
    return toast(a, `🚓 ระงับเหตุเรียบร้อย! ได้รางวัล ${money(p)}`, '🚓');
  }
  if (s.type === 'bstage' && m.a === 'sing') {   // 🎤 hold the stage for a minute
    const st0 = barView().sg; if (st0 && st0.id !== a.id) return toast(a, `${st0.n} กำลังร้องอยู่ รอคิวก่อนนะ`, '🎤', false);
    if (st0) return toast(a, 'คุณกำลังร้องอยู่แล้ว', '🎤', false);
    if (!cd(a, 'bsing', B0.singCd * 1000)) return;
    const song = B0.songs[+m.i] || B0.songs[Math.floor(Math.random() * B0.songs.length)];
    barStage = { id: a.id, lk: lk(a), name: a.name, song, until: t + B0.sing * 1000, tips: 0 };
    joy(a, B0.singJoy + (drunkLv(a) >= B0.tipsy ? 4 : 0)); stat(a, 'sing'); markMe(a); sendRoster();
    for (const o of online.values()) if (inBar(o) && o !== a) toast(o, `🎤 ${a.name} ขึ้นเวทีร้องเพลง "${song}" · ให้ทิปได้ที่เวที`, '🎶');
    barTell(); return toast(a, `🎤 ขึ้นเวทีแล้ว! ร้องเพลง "${song}" · คนในบาร์ให้ทิปได้นะ`, '🎶');
  }
  if (s.type === 'bstage' && m.a === 'tip') {
    const st0 = barView().sg, amt = +m.amt; if (!st0) return toast(a, 'ตอนนี้ไม่มีใครร้องเพลง', '🎤', false);
    if (st0.id === a.id) return toast(a, 'ทิปตัวเองไม่ได้นะ 😆', '🎤', false);
    if (!B0.tips.includes(amt) || !cd(a, 'btip', 1500, true)) return;
    const o = online.get(st0.id); if (!o) return;
    if (!pay(a, amt)) return;
    barStage.tips += amt; credit(o, amt, a); joy(o, 2); markMe(a);
    toast(o, `💵 ${a.name} ทิปให้ ${money(amt)}! ร้องต่อเลย 🎶`, '🎤'); barTell();
    return toast(a, `💵 ทิป ${money(amt)} ให้${o.name}แล้ว`, '🎤');
  }
}
// 🚔 crimes: virtue down + wanted stars; police (or the NPC patrol) arrest; the jail; bail
function jailUp(a, stars, by) {
  const r = jailRoom(); if (!r || godLock(a)) return;
  stars = Math.max(1, Math.min(5, stars));
  if (a.pass) hopOff(a); if (a.fun) rideOff(a); a.ride = ''; a.cast = null;
  a.jail = { until: now() + stars * D.JAIL.perStar, s: stars, by: by || '' }; a.wanted = 0; a.wantedT = 0; a.npcWarn = 0;
  teleport(a, r.spawn.x, r.spawn.y); sendRoster();
  for (const [to, n, amt] of CRIME.refund(a)) {   // 👛 every stolen coin back to its owner
    const v = accounts.get(to) || [...accounts.values()].find(x => x.name === n); if (!v) continue;
    v.money = (v.money || 0) + amt; markMe(v);
    if (v.ws) toast(v, `👮 จับ ${a.name} ได้แล้ว! ได้เงินที่ถูกล้วงคืน ${money(amt)}`, '💰'); else sysMail(v, `👮 จับ ${a.name} เข้าคุกแล้ว · คืนเงินที่ถูกล้วงให้คุณ ${money(amt)}`);
  }
  toast(a, `🔒 ถูกจับเข้าคุก ${stars * D.JAIL.perStar / 60e3} นาที${by ? ` (โดย ${by})` : ''} · พับผ้าลดโทษ หรือจ่ายประกันตัว`, '🚔', false);
  feed(`🚔 ${a.name} ถูกจับเข้าคุก ${'⭐'.repeat(stars)}`);
}
function jailFree(a, why) {
  a.jail = null; if (a.crook) a.crook = 2; const r = jailRoom();
  if (r && areaId(a) === 'r_jail') teleport(a, r.outside.x, r.outside.y);
  sendRoster(); markMe(a); toast(a, why || '🔓 พ้นโทษแล้ว ออกจากคุก', '🔓');
}
const nearP = (a, o, d = 2.6) => areaId(a) === areaId(o) && Math.hypot(a.x - o.x, a.y - o.y) <= d;
function crimeAct(a, m) {
  const C = D.CRIMES[m.k], o = online.get(+m.id); if (!C || !o || o === a) return;
  if (inJail(a) || a.down) return toast(a, 'ตอนนี้ทำไม่ได้', '🚫', false);
  if (!nearP(a, o)) return toast(a, 'อยู่ไกลเกินไป เดินเข้าไปใกล้ๆ ก่อน', '⚠️', false);
  if (godLock(o) || inJail(o) || o.down) return toast(a, 'ตอนนี้ทำกับคนนี้ไม่ได้', '🚫', false);
  if (blocks(o, a)) return toast(a, `${o.name} บล็อกคุณไว้ ทำอะไรเขาไม่ได้`, '🚫', false);
  if (now() - (o.created || 0) < 24 * 3600e3) return toast(a, 'คนนี้เพิ่งมาเมืองไม่ถึงวัน ทำร้ายมือใหม่ไม่ได้', '🛡️', false);
  if (now() - (a.created || 0) < 24 * 3600e3) return toast(a, 'มาเมืองไม่ถึงวัน ยังทำผิดไม่ได้นะ 😇', '🛡️', false);
  if (!cd(a, 'crime', C.cd)) return;
  addVirtue(a, C.virtue); a.crook = 1; a.wanted = Math.min(5, wantedOf(a) + C.star); a.wantedT = now(); stat(a, 'crime');
  if (m.k === 'pick') {
    const amt = Math.random() < C.ok ? Math.floor(Math.min(C.max, Math.max(0, o.money) * C.take)) : 0;
    if (amt > 0) { o.money -= amt; a.money += amt; a.loot = [...(a.loot || []), { to: String(o.name).toLowerCase(), n: o.name, amt }].slice(-30); }   // 👛 goes back to its owner when the crook is jailed
    toast(a, amt ? `👛 ล้วงได้ ${money(amt)} · ความดี ${C.virtue} · ติดหมายจับ ⭐${a.wanted}` : `👛 พลาด! ถูกจับได้คาหนังคาเขา · ความดี ${C.virtue} · ติดหมายจับ ⭐${a.wanted}`, '🦹', false);
    toast(o, amt ? `👛 ${a.name} ล้วงกระเป๋าคุณไป ${money(amt)}! ตำรวจกำลังตามจับ` : `👛 ${a.name} พยายามล้วงกระเป๋าคุณ แต่พลาด!`, '🚨', false);
  } else {
    o.health = Math.max(5, o.health - C.dmg); joy(o, -5);
    toast(a, `👊 ทำร้าย ${o.name} · ความดี ${C.virtue} · ติดหมายจับ ⭐${a.wanted}`, '🦹', false);
    toast(o, `👊 ${a.name} ทำร้ายคุณ! เลือด -${C.dmg} · ตำรวจกำลังตามจับ`, '🚨', false);
  }
  const cops = [...online.values()].filter(p => p !== a && p.career === 'police' && !inJail(p));
  for (const p of cops) toast(p, `🚨 แจ้งเหตุ: ${a.name} ${C.name} (⭐${a.wanted}) · เดินไปแตะตัวแล้วกด "🚔 จับกุม"`, '🚓');
  toast(a, '🦹 คุณกลายเป็นโจร: ใส่ชุดโจร ชื่อแดง ใครก็จับคุณได้ ร้านค้าไม่ขายให้ · หายเมื่อความดีกลับมาเป็น 0', '🦹', false);
  if (!cops.length) toast(a, `🚓 ไม่มีตำรวจออนไลน์ สายตรวจ NPC จะตามจับคุณใน ${D.JAIL.npcAfter / 1000} วินาที`, '🚓', false);
  markMe(a); markMe(o); sendRoster();
}
function arrestAct(a, m) {
  const o = online.get(+m.id); if (!o || o === a) return;
  const cop = a.career === 'police' || allJobs(a);   // 🦹 anyone may catch a wanted crook; the police also get their job's pay
  if (inJail(a) || a.down || CRIME.crookOf(a)) return toast(a, 'โจรจับโจรไม่ได้นะ', '🦹', false);
  const s = wantedOf(o); if (!s || inJail(o)) return toast(a, 'คนนี้ไม่มีหมายจับ', '👮', false);
  if (!nearP(a, o)) return toast(a, 'อยู่ไกลเกินไป เดินเข้าไปใกล้ๆ ก่อน', '⚠️', false);
  if (godLock(o)) return toast(a, 'จับคนนี้ไม่ได้', '🚫', false);
  if (!cd(a, 'arrest', 3000)) return;
  const fine = CRIME.takeFine(o, s); jailUp(o, s, a.name);
  const day = dayKey(), key = String(o.login || o.name); if (a.arrPaid?.d !== day) a.arrPaid = { d: day, ids: [] };
  const same = (o.devs || []).some(d => (a.devs || []).includes(d));   // 🛡️ your own second account (same phone/browser): no reward
  if (same) { sus(a, 'arrestalt'); toast(a, `🚔 จับ ${o.name} เข้าคุกแล้ว (ไม่ได้รางวัล: บัญชีเครื่องเดียวกัน)`, '🚔'); }
  else if (a.arrPaid.ids.includes(key)) toast(a, `🚔 จับ ${o.name} เข้าคุกแล้ว (จับคนนี้ได้รางวัลวันละครั้ง)`, '🚔');
  else {
    a.arrPaid.ids.push(key); a.arrPaid.ids = a.arrPaid.ids.slice(-200);
    const r = cop ? D.JAIL.reward * s : 0; if (r) { earn(a, r); addXp(a, D.JAIL.xp * s, 'police'); quest(a, 'job_police'); } a.money += fine; addVirtue(a, 10);
    toast(a, `🚔 จับ ${o.name} สำเร็จ! ได้ค่าปรับ ${money(fine)}${r ? ` + ค่าจับกุม ${money(r)}` : ''} · ความดี +10`, '🚔');
  }
  markMe(a);
}
function bailAct(a, m) {
  const o = m.id ? online.get(+m.id) : a;
  if (!o || !inJail(o)) return toast(a, 'คนนี้ไม่ได้อยู่ในคุก', '🔓', false);
  if (o !== a && inJail(a)) return;
  if (!cd(a, 'bail', 2000)) return;
  const c = bailCost(o); if (!pay(a, c)) return;
  jailFree(o, o === a ? `🔓 ประกันตัวแล้ว (${money(c)})` : `🔓 ${a.name} จ่ายประกันตัวให้คุณ (${money(c)})`);
  if (o !== a) toast(a, `🔓 ประกันตัว ${o.name} แล้ว (${money(c)})`, '🔓');
  markMe(a);
}
// 👻 wandering ghosts (seen only by a brahmin or a shaman)
const seer = a => a.career === 'brahmin' || a.career === 'shaman';
const mapOfArea = id => D.AREAS.find(r => r.id === id)?.in || id;
let ghostsW = [], ghostQ = [], ghostVer = 1, ghostSeq = 0, ghostPts = null, ghostSec = 0;
function ghostMake() {
  ghostPts ||= ['town', 'temple'].flatMap(id => areaPts(id).filter((p, i) => i % 7 === 0).map(p => [p[0], p[1], id]));
  const [x, y, area] = pick(ghostPts), w = Math.floor(Math.random() * D.GHOST.wishes.length);
  ghostsW.push({ id: ++ghostSeq, x: +x.toFixed(2), y: +y.toFixed(2), area, w }); ghostVer++;
}
const ghostList = () => ghostsW.map(g => { const [item, name, ask] = D.GHOST.wishes[g.w]; return { id: g.id, x: g.x, y: g.y, area: g.area, item, name, ask }; });
function ghostGive(a, m) {
  if (!seer(a)) return;
  const g = ghostsW.find(q => q.id === +m.id); if (!g) return toast(a, 'ผีตนนี้ไปสู่สุคติแล้ว', '👻', false);
  if (mapOfArea(areaId(a)) !== g.area || Math.hypot(a.x - g.x, a.y - g.y) > 3) return toast(a, 'อยู่ไกลเกินไป เดินเข้าไปใกล้ๆ ก่อน', '⚠️', false);
  const [item, name] = D.GHOST.wishes[g.w];
  if (!(a.inv[item] > 0)) return toast(a, `ต้องมี ${D.ITEMS[item]?.name || item} ในกระเป๋า`, '👻', false);
  if (!cd(a, 'ghost', D.GHOST.cd)) return;
  addItem(a, item, -1); ghostsW = ghostsW.filter(q => q !== g); ghostQ.push(now() + D.GHOST.respawn); ghostVer++;
  const pay = Math.round(D.GHOST.pay * (a.career === 'shaman' ? D.GHOST.shamanMul : 1));
  earn(a, pay); addXp(a, 1); stat(a, 'ghost'); if (a.career === 'brahmin') addVirtue(a, 5);
  markMe(a); toast(a, `👻 ${name} ได้สิ่งที่ปรารถนาแล้ว ไปสู่สุคติ · ได้ ${money(pay)}${a.career === 'brahmin' ? ' · ความดี +5' : ''}`, '🕯️');
}
function ghostTick(t) {
  if (!ghostsW.length && !ghostQ.length) for (let i = 0; i < D.GHOST.n; i++) ghostMake();
  ghostQ = ghostQ.filter(at => at > t || (ghostMake(), false));
  for (const a of online.values()) {
    const v = seer(a) ? ghostVer : 0;
    if (a._gv !== v) { a._gv = v; send(a, { t: 'ghosts', list: v ? ghostList() : [] }); }
  }
  if (t - ghostSec < 1000) return; ghostSec = t;
  for (const a of online.values()) {   // 🧿 a shaman near a monk (or on the temple grounds) loses 1 virtue a second
    if (a.career !== 'shaman' || (a.virtue || 0) <= -1000) continue;
    const near = areaId(a) === 'temple' || [...online.values()].some(o => o.career === 'monk' && o !== a && areaId(o) === areaId(a) && Math.hypot(o.x - a.x, o.y - a.y) < 3);
    if (near) { addVirtue(a, -1); markMe(a); if (!a._mkw || t - a._mkw > 60e3) { a._mkw = t; toast(a, '🙏 ใกล้พระ... พลังมืดอ่อนลง ค่าความดี -1 ทุกวินาที', '🧿', false); } }
  }
}
function jailTick(t) {   // keep inmates in the cell, let them out on time; the NPC patrol picks up the wanted
  const r = jailRoom(); if (!r) return;
  const cops = [...online.values()].some(o => o.career === 'police' && !inJail(o));
  for (const a of online.values()) {
    if (a.jail) { if (!inJail(a)) jailFree(a); else if (areaId(a) !== 'r_jail') teleport(a, r.spawn.x, r.spawn.y); continue; }
    if (areaId(a) === 'r_jail') teleport(a, r.outside.x, r.outside.y);
    const w = wantedOf(a); if (!w || godLock(a)) continue;
    if (t - a.wantedT > (cops ? D.JAIL.npcMax : D.JAIL.npcAfter)) jailUp(a, w, 'สายตรวจ NPC');
  }
}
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
  switch (key) {
    // ---------------- 🎈 balloon seller: buy a colour once, then hold whichever you like (or none)
    case 'lk.float': return lkFloat(a, s, m);
    case 'fairgame.start': {             // 🎪 a temple-fair game: pay, play the mini-game on the phone, then 'fair' op 'end' with the score
      const G0 = D.FAIR.games[s.k]; if (!G0) return;
      if (!cd(a, 'fairg', 1500)) return;
      if (!pay(a, G0.price)) return;
      a.fairG = { k: s.k, t: now(), id: crypto.randomBytes(6).toString('hex') };
      return send(a, { t: 'fairgo', k: s.k, id: a.fairG.id, name: G0.name });
    }
    case 'arcm.start': {                 // 🕹️ an arcade machine: pay a coin, play on the phone, tickets by score ('fair' op 'end')
      const G0 = D.ARCADE.games[s.k]; if (!G0) return;
      if (!cd(a, 'fairg', 1500)) return;
      if (!pay(a, G0.price)) return;
      a.fairG = { k: s.k, t: now(), id: crypto.randomBytes(6).toString('hex'), arc: 1 };
      return send(a, { t: 'fairgo', k: s.k, id: a.fairG.id, name: G0.name, icon: G0.icon });
    }
    case 'dg.view': return send(a, dgView(a));
    case 'dg.enter': {
      if (a.dg) return send(a, dgView(a));
      if (!cd(a, 'dg', 800)) return;
      const extra = dgLeft(a) <= 0; if (extra && !(a.dgTorch > 0)) return toast(a, `วันนี้ลงถ้ำครบ ${DGC.perDay} รอบแล้ว (ใช้ 🔥 คบเพลิงสำรองได้)`, '🗝️', false);
      if (!pay(a, DGC.ticket)) return;
      if (extra) a.dgTorch--; else a.dgd = { d: dayKey(), n: (a.dgd?.d === dayKey() ? a.dgd.n : 0) + 1 };
      const g = DG.start(Math.random); g.pot += a.dgPot || 0; a.dgPot = 0;
      if (a.dgCharm > 0) { a.dgCharm--; DG.relic(g, Math.random); }   // 🧿 the charm: start with one relic
      a.dg = g; a.dgRes = null; a.sd = true; markMe(a); return send(a, dgView(a));
    }
    case 'dg.door': case 'dg.act': case 'dg.leave': {
      const g = a.dg; if (!g || !cd(a, 'dgact', 250, true)) return;
      if (m.a === 'door') DG.pick(g, +m.i, Math.random);
      else if (m.a === 'act') DG.act(g, String(m.x), Math.random, [0, 1, 2].includes(m.q) ? m.q : 1);
      else DG.leave(g);
      if (g.over) dgFinish(a); a.sd = true; dirty = true; return send(a, dgView(a));
    }
    case 'dg.furn': {                        // 🗝️ coin-shop furniture: one of each, to the house (or kept until they have one)
      const f = D.FURNITURE[m.k]; if (!f?.dgc) return; if (furnOf(a).includes(m.k)) return toast(a, `มี${f.name}แล้ว`, '🪙', false);
      if ((a.dgc || 0) < f.dgc) return toast(a, `เหรียญโบราณไม่พอ (ต้องใช้ 🪙${f.dgc})`, '🪙', false);
      a.dgc -= f.dgc; if (a.hown) a.furniture = [...(a.furniture || []), m.k]; else a.keep = [...(a.keep || []), m.k];
      a.sd = true; markMe(a); wdAt = 0; toast(a, `ได้ ${f.icon} ${f.name}!${a.hown ? ' ส่งไปที่บ้านแล้ว' : ' เก็บไว้ให้จนกว่าจะมีบ้าน'}`, '🪙'); return send(a, dgView(a));
    }
    case 'dg.buy': {
      const it = Object.hasOwn(DGC.shop, m.k) && DGC.shop[m.k]; if (!it) return; if ((a.dgc || 0) < it.coin) return toast(a, `เหรียญโบราณไม่พอ (ต้องใช้ 🪙${it.coin})`, '🪙', false);   // (hasOwn: 'constructor' etc. must not count as an item)
      if (m.k === 'potion' && (a.dgPot || 0) >= 3) return toast(a, 'มียาติดตัวครบ 3 ขวดแล้ว', '🧪', false);
      a.dgc -= it.coin; if (m.k === 'torch') a.dgTorch = (a.dgTorch || 0) + 1; else if (m.k === 'potion') a.dgPot = (a.dgPot || 0) + 1; else a.dgCharm = (a.dgCharm || 0) + 1;
      a.sd = true; markMe(a); toast(a, `ได้ ${it.icon} ${it.name}`, it.icon); return send(a, dgView(a));
    }
    case 'wed.buy': {                        // 💍 a ring: one at a time, used up when a proposal is accepted
      const R = Object.hasOwn(D.RINGS, m.tier) && D.RINGS[m.tier]; if (!R) return;
      if (a.ring) return toast(a, 'คุณมีแหวนอยู่แล้ว', '💍', false); if (a.spouse || a.fam?.id) return toast(a, 'คุณแต่งงานแล้ว', '💞', false);
      if (R.gems) { if ((a.gems || 0) < R.gems) return toast(a, `เพชรไม่พอ (ต้องใช้ 💎${R.gems})`, '💎', false); a.gems -= R.gems; } else if (!pay(a, R.price)) return;
      a.ring = m.tier; a.sd = true; markMe(a); send(a, wedView(a));
      return toast(a, `ได้${R.icon}${R.name}แล้ว! ขอเพื่อนสนิท หรือแฟนที่เป็นชาวเมืองแต่งงานได้เลย`, R.icon);
    }
    case 'wed.propose': {
      if (!cd(a, 'wedask', 5000)) return;
      const b = online.get(+m.id), err = MR.canPropose(a, b, now()); if (err) return toast(a, err, '💍', false);
      if (!b.ws) return toast(a, `${b.name}ไม่ได้ออนไลน์`, '💍', false);
      if (wed) return toast(a, 'ตอนนี้มีงานแต่งอีกคู่อยู่ รอให้จบก่อนนะ', '💒', false);
      b.wedAsk = { from: lk(a), at: now() }; send(b, { t: 'wedask', id: a.id, name: a.name, ring: a.ring });
      return toast(a, `💍 ขอ${b.name}แต่งงานแล้ว รอคำตอบนะ...`, '💍');
    }
    case 'wed.bless': {
      if (!wed?.began) return toast(a, 'ตอนนี้ไม่มีพิธีแต่งงาน', '💒', false);
      if (lk(a) === wed.a || lk(a) === wed.b) return toast(a, 'เจ้าบ่าวเจ้าสาวรอรับคำอวยพรอยู่นะ 😊', '💒', false);
      wed.bless = wed.bless || []; if (wed.bless.includes(lk(a))) return toast(a, 'อวยพรไปแล้ว ขอบคุณนะ', '🎉', false);
      wed.bless.push(lk(a)); addItem(a, 'wedcake', 1); joy(a, 8); markMe(a);
      for (const x of [wed.a, wed.b]) { const o = accounts.get(x); if (o?.ws) toast(o, `🎉 ${a.name} อวยพรให้คุณทั้งคู่`, '🎉'); }
      return toast(a, '🎉 อวยพรแล้ว ได้ 🎂 ขนมแต่งงาน', '🎂');
    }
    case 'craft.make': {                  // 🔨 workshop: make a craft-only piece from materials
      if (!cd(a, 'craft', 800)) return;
      const r = CR.craft(a, String(m.rid || ''), D); if (!r.ok) return toast(a, r.msg, '🔨', false);
      joy(a, 5); stat(a, 'crafted'); markMe(a); wdAt = 0;
      return toast(a, r.msg + (a.hown ? ' ส่งไปที่บ้านแล้ว · จัดวางได้ด้วย 🛋️ จัดบ้าน' : ' เก็บไว้ให้ก่อน มีบ้านเมื่อไหร่วางได้เลย'), r.f.icon);
    }
    case 'craft.gbuy': case 'craft.gsend': case 'craft.smelt': case 'toolshop.gbuy': case 'toolshop.gsend': case 'craft.gcancel': case 'toolshop.gcancel': {   // 🛠️ buy a starter piece, send one to be upgraded, smelt ore
      if (!cd(a, 'craft', 600)) return;
      nbEv(a, 'tool');
      if (m.a === 'gcancel') { const r = GR.cancel(a, +m.i | 0); if (r.ok) { ledSweep(a, '🛠️ ยกเลิกอัปเกรด'); markMe(a); wdAt = 0; } return toast(a, r.msg, '🛠️', r.ok); }   // ↩️ wrong tap: all back
      { const t = m.a === 'gbuy' ? String(m.g || '') : GR.parse(String(m.k || ''))?.t, mineGear = t === 'pick' || t === 'ppe';   // ⛏️🦺 only at the workshop; career tools + reel at the tool shop
        if (m.a !== 'smelt' && mineGear !== (s.type === 'craft')) return toast(a, mineGear ? 'อีเต้อและชุด PPE รับ/อัปเกรดได้ที่ 🔨 โรงช่างคราฟเท่านั้น' : 'อุปกรณ์อาชีพและรอกเบ็ด ซื้อ/อัปเกรดที่ 🛠️ ร้านอุปกรณ์', '🛠️', false); }
      const r = m.a === 'gbuy' ? GR.buy(a, String(m.g || '')) : m.a === 'gsend' ? GR.send(a, String(m.k || '')) : GR.smelt(a, String(m.o || ''));
      if (!r.ok) return toast(a, r.need ? `ของไม่พอ: ${money(r.cost)} ${Object.entries(r.need).map(([k, q]) => `${D.ITEMS[k].icon}${D.ITEMS[k].name} ${a.inv[k] || 0}/${q}`).join(' · ')}` : r.msg, '🛠️', false);
      if (r.cost) ledSweep(a, '🛠️ โรงช่างอุปกรณ์');
      markMe(a); wdAt = 0; return toast(a, r.msg, r.fail ? '🔥' : '🛠️', !r.fail);
    }
    case 'craft.shard': {                 // 💎 gem shards for the legend recipes
      if (!cd(a, 'craft', 800)) return;
      const r = CR.buyShard(a, m.n, D); if (!r.ok) return toast(a, r.msg, '💎', false);
      markMe(a); wdAt = 0; return toast(a, r.msg, '💎');
    }
    case 'claw.start': {                 // 🧸 claw machine: the toys and whether each one would hold are fixed now; the aim is the player's
      const C = D.ARCADE.claw, P = Object.keys(D.ARCADE.prizes).filter(k => k !== 'py_gold');
      if (!cd(a, 'fairg', 1500)) return;
      if (!pay(a, C.price)) return;
      const toys = Array.from({ length: C.n }, (_, i) => ({ id: P[Math.floor(Math.random() * P.length)], x: +((i + .5) / C.n + (Math.random() - .5) * .06).toFixed(3) }));
      if (Math.random() < C.gold) toys[Math.floor(Math.random() * C.n)].id = 'py_gold';
      const hold = toys.map(t => Math.random() < (C.hold[t.id] ?? C.holdDef) ? 1 : 0);
      a.fairG = { k: 'claw', t: now(), id: crypto.randomBytes(6).toString('hex'), arc: 1, toys, hold }; nxEv(a, 'claw');
      return send(a, { t: 'fairgo', k: 'claw', id: a.fairG.id, name: 'ตู้คีบตุ๊กตา', icon: '🧸', toys });
    }
    case 'arcade.buy': {                 // 🎟️ prize counter: tickets -> a plush toy
      const cost = D.ARCADE.prizes[m.id]; if (!cost) return;
      if (!cd(a, 'aprize', 500, true)) return;
      if ((a.tix || 0) < cost) return toast(a, `ตั๋วไม่พอ (ต้องใช้ 🎟️${cost})`, '🎟️', false);
      a.tix -= cost; plushGot(a, m.id); markMe(a);
      return toast(a, `🎉 แลกได้${D.ITEMS[m.id].name}แล้ว! อยู่ในกระเป๋า`, '🧸');
    }
    case 'lksky.go': case 'lksky.release': return lkSky(a, s);
    case 'balloon.buy': {
      const B = D.BALLOONS[m.id]; if (!B) return; a.balloons = a.balloons || [];
      if (a.balloons.includes(m.id)) return toast(a, 'มีลูกโป่งสีนี้แล้ว', '🎈', false);
      if (B.gems) { if ((a.gems || 0) < B.gems) return toast(a, `เพชรไม่พอ (ต้องใช้ 💎${B.gems})`, '💎', false); a.gems -= B.gems; }
      else if (!pay(a, B.price)) return;
      a.balloons.push(m.id); a.balloon = m.id; markMe(a); sendRoster(); FX0(a, 'pick');
      return toast(a, `🎈 ได้${B.name}แล้ว! ถืออยู่ในมือ (เปลี่ยนสีหรือเก็บได้ที่ร้านลูกโป่ง)`, '🎈');
    }
    case 'balloon.hold': {
      if (m.id && !(a.balloons || []).includes(m.id)) return;
      a.balloon = m.id || ''; markMe(a); sendRoster(); return;
    }
    // ---------------- 🔮 fortune teller's tent: pick a topic (money / work / love), pay a few coins, draw one tarot card, once a day
    case 'fortune.read': {
      const F = D.FORTUNE, d = dayKey(), topic = String(m.topic || ''), bd = Math.floor(+m.bd);
      if (!F.topics[topic] || !(bd >= 0 && bd <= 6)) return;
      if (a.fortune?.d === d) return toast(a, 'วันนี้คุณดูดวงไปแล้ว พรุ่งนี้มาใหม่นะ', '🔮', false);
      if (!cd(a, 'fortune', 1500, true)) return;
      if (!pay(a, F.price)) return;
      const id = pick(Object.keys(D.TAROT)), r = Math.random() < .35 ? 1 : 0, good = D.TAROT[id].s[r] > 0;
      a.fortune = { d, topic, id, r, good: good ? 1 : 0, paid: good ? F.bonus : 0, bd, sees: FORT.lifeSees(bd, topic, good, d + (a.login || ''), now()), luck: FORT.lifeLuck(bd, d + (a.login || ''), now()) };
      if (good) { a.money += F.bonus; a.earned = (a.earned || 0) + F.bonus; joy(a, 6); }
      stat(a, 'tarot'); markMe(a); FX0(a, 'pick');
      return;
    }
    // ---------------- getting around
    case 'gate.go': {
      const g = D.GATES[s.to]; if (!g) return;
      if (wwIn(a) && D.areaAt(g.x, g.y)?.id !== 'town') return toast(a, '🌕 คืนหมาป่า: ผู้เข้าร่วมออกนอกเมืองไม่ได้จนกว่าจะฟ้าสาง!', '🐺', false);
      if (znIn(a) && ['park_in', 'housing_in', 'temple_in', 'field_in', 'toxic_in'].includes(s.to)) return toast(a, '🧟 คืนปล่อยผี: ผู้เข้าร่วมออกนอกเมืองไม่ได้ เอาตัวรอดในเมืองให้ได้!', '🚧', false);
      if (!cd(a, 'door', 1200, true)) return;
      teleport(a, g.x, g.y); if (s.to === 'toxic_in') txEnter(a); return;
    }
    case 'ride.play': {                    // amusement park: buy a ticket and get on (walking away gets you off)
      const R = D.RIDES[s.k]; if (!R) return;
      if (a.fun?.k === s.k) return toast(a, `คุณเล่น${R.name}อยู่แล้ว เดินออกเพื่อลง`, 'ℹ️', false);
      const riders = [...online.values(), ...bots()].filter(o => o !== a && o.fun?.k === s.k);
      if (riders.length >= R.cap) return toast(a, `${R.name}เต็มแล้ว (${R.cap} คน) รอคิวสักครู่`, '⏳', false);
      if (R.price && !pay(a, R.price)) return;   // the park is free now
      const used = new Set(riders.map(o => o.fun.slot)); let slot = 0; while (used.has(slot)) slot++;
      standUp(a); a.cast = null; a.pose = 'fun'; a.fun = { k: s.k, slot, until: now() + R.mins * 60000 };
      if (s.k === 'bumper') place(a, s.cx - 3 + (slot % 4) * 2, s.cy + .3, true); else if (s.k === 'pool') { const q = POOL.seat(D.POOL, slot); place(a, q.x, q.y, true); } else place(a, s.x, s.y);   // bumper cars: you drive it yourself inside the arena
      markMe(a); sendRoster(); joy(a, 2); stat(a, 'rides'); nxEv(a, 'ride');
      return toast(a, s.k === 'bumper' ? `🚗 ขึ้นรถบั๊มพ์แล้ว! ขับไปชนคนอื่นได้เลย ได้พลังงาน เลือด และความสุขทุกวินาที (${R.mins} นาที) · กดปุ่ม "ลงจากรถ" เพื่อออก` : `${R.icon} ขึ้น${R.name}แล้ว! ได้พลังงาน เลือด และความสุขทุกวินาที (${R.mins} นาที) · เดินออกเพื่อลง`, R.icon);
    }
    case 'ride.stop': { if (a.fun) { rideOff(a); markMe(a); } return; }
    case 'seat.sit': {
      for (const o of online.values()) if (o !== a && o.seat === s.id) return toast(a, 'ที่นั่งนี้มีคนนั่งแล้ว', '🪑', false);
      standUp(a); a.pose = 'seat'; a.seat = s.id; place(a, s.x, s.y); quest(a, 'sit'); sendRoster(); if (cd(a, 'sitjoy', 10 * 60e3, true)) joy(a, 3);   // once per 10 min: sitting up and down no longer farms happiness
      return toast(a, 'นั่งเล่นที่โต๊ะ คุยกับคนรอบๆ ได้ (เดินเพื่อลุก) · อยากได้พลังงานคืนไปสวนสนุกหรือนอนที่เตียงในบ้าน', '🪑');
    }
    case 'bank.bills': return payBills(a);
    case 'fashion.buy': case 'barber.buy': {
      if (!LOOKS.soldAt(s.type, m.cat)) return toast(a, s.type === 'barber' ? 'ร้านทำผมทำได้แค่ผมกับหน้าตา' : 'ย้อมผม/เปลี่ยนหน้าได้ที่ร้านทำผม 💈', '💈', false);
      const cat = D.LOOKS[m.cat], it = cat && cat[m.id]; if (!it) return;
      const W = a.wardrobe; if ((W[m.cat] || []).includes(m.id) || LOOKS.freeLook(m.cat, m.id)) return wear(a, m);
      if (!pay(a, it.price)) return;
      W[m.cat] = [...(W[m.cat] || []), m.id]; joy(a, 8); wear(a, m);
      return toast(a, `ซื้อ${it.name}แล้ว ใส่ให้เลย!`, '💇');
    }
    case 'fashion.outfit': {                // whole outfits: bought once, then worn / taken off from here or the settings
      const it = D.OUTFITS[m.id]; if (!it) return; if (it.adm && !isAdmin(a)) return toast(a, 'ชุดนี้เปิดให้เฉพาะแอดมินทดสอบก่อนครับ', '🔒', false);
      const v = it.g || (m.v === 'm' || m.v === 'f' ? m.v : '');   // ♂/♀ version (user 20 Dec): anyone may wear either; women-only outfits have only ♀
      if ((a.outfits || []).includes(m.id)) { const sw = v && a.outfit === m.id && (a.ofg || a.gender) !== v; a.outfit = a.outfit === m.id && !sw ? '' : m.id; if (v) a.ofg = v; markMe(a); return sendRoster(); }
      if (!it.price && !it.gems || it.nosale) return;
      const shut = OSEA.closed(it, D.dateAt(now())); if (shut) return toast(a, shut, '🍂', false);
      const nm = (v || a.gender) === 'f' && it.nf ? it.nf : it.name;
      if (it.gems) { if (!godInf(a) && (a.gems || 0) < it.gems) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${it.gems}`, '💎', false); if (!godInf(a)) a.gems -= it.gems; }
      else if (!pay(a, it.price)) return;
      a.outfits = [...(a.outfits || []), m.id]; a.outfit = m.id; a.ofg = v || a.gender; FXP.fresh(a); joy(a, 15); markMe(a); sendRoster();
      if (it.price >= 250000 || it.gems) feed(`👗 ${a.name} ถอย${nm}มาใส่ ${it.gems ? `💎${it.gems}` : `ราคา ${money(it.price)}`}!`);
      return toast(a, `ซื้อ${nm}แล้ว ใส่ให้เลย! (ถอด/ใส่ได้ที่ ⚙️ ตั้งค่า หรือที่ร้านนี้)`, '👗');
    }
    // ---------------- office
    case 'police.redeem': {                // 🦹 the special quest: pick up rubbish round town for virtue only, until virtue is 0
      if (!CRIME.crookOf(a)) return toast(a, 'เควสนี้สำหรับคนที่ความดีติดลบจากการทำผิดเท่านั้น', '👮', false);
      a.redeem = 1; markMe(a); return toast(a, `👮 รับเควส "ทำความดีชดเชย" แล้ว: เดินไปเก็บขยะที่ถังขยะทั่วเมือง ถังละ +${CRIME.BIN_V} ความดี (ไม่ได้เงิน) จนความดีกลับมาเป็น 0`, '🧹');
    }
    case 'trash.clean': {
      const r = CRIME.cleanBin(a, s.id, now()); if (r.err) return toast(a, r.err, '🗑️', false);
      addVirtue(a, r.v); markMe(a); return toast(a, `🧹 เก็บขยะแล้ว ความดี +${r.v}${CRIME.crookOf(a) ? ` (ตอนนี้ ${a.virtue})` : ''}`, '🧹');
    }
    case 'trash.run': case 'trash.dig': {   // beggars: an endless run through the street picking up rubbish (played on the client)
      if (a.career !== 'beggar' && !allJobs(a)) return toast(a, 'วิ่งเก็บขยะได้เฉพาะขอทาน', '🗑️', false);
      if (now() < (a.runNext || 0)) return toast(a, `เหนื่อยอยู่ พักอีก ${Math.ceil((a.runNext - now()) / 1000)} วินาทีค่อยวิ่งใหม่`, '😮‍💨', false);
      if (!spend(a, 6)) return;
      a.run0 = now(); markMe(a); return send(a, { t: 'trashrun', seed: rint(1, 1e9) });
    }
    case 'chair.sit': {                       // the desks are just furniture now: office work is running documents
      return toast(a, 'งานบริษัทตอนนี้คือส่งเอกสาร 📄 รับงานได้ที่ฝ่ายบุคคล (เคาน์เตอร์หน้าออฟฟิศ)', '📄', false);
    }
    case 'office.resign': return resign(a);
    case 'office.job': if (!need(a, 'office')) return; return docPickup(a, m);
    // ---------------- market
    case 'market.list': {
      if (!cd(a, 'mkt', 400, true)) return;
      const id = m.item, it = D.ITEMS[id];
      let q = Number.isFinite(+m.qty) ? Math.floor(+m.qty) : 0; const price = Number.isFinite(+m.price) ? Math.floor(+m.price) : 0;
      if (!it || !(q > 0) || !(price > 0)) return toast(a, 'ใส่จำนวนและราคาให้ถูกต้อง', '⚠️', false);
      if ((a.inv[id] || 0) < q) return toast(a, 'มีของไม่พอ', '⚠️', false);
      if (it.egg || it.nosell) return toast(a, 'ของชิ้นนี้วางขายไม่ได้', '🚫', false);
      if (price > it.base * 5) return toast(a, `ตั้งราคาได้ไม่เกิน ${money(it.base * 5)} ต่อชิ้น`, '⚠️', false);
      { const r = bidSell(a, id, q, price); if (r) { if (r.n >= q) return; q -= r.n; } }   // 📢 someone already wants it at this price or more: sold to them first
      if ((a.listings || []).length >= 8) return toast(a, 'วางขายได้พร้อมกันไม่เกิน 8 รายการ', '⚠️', false);
      addItem(a, id, -q);
      a.listings = [...(a.listings || []), { id: nextListing++, item: id, qty: q, price, t: now() }];
      markMe(a); wdAt = 0;
      return toast(a, `วางขาย ${it.icon}${it.name} x${q} ราคา ${money(price)}/ชิ้น`, '🏷️');
    }
    case 'market.bid': {                    // 📢 post a buy order: the money is held until it fills, is cancelled or 3 days pass
      const id = m.item, it = D.ITEMS[id]; if (!it || it.egg || it.nosell || it.kind === 'gear' && !GR.parse(id)) return toast(a, 'ของชิ้นนี้ประกาศรับซื้อไม่ได้', '⚠️', false);
      const price = Math.floor(+m.price); if (price > it.base * 5) return toast(a, `ตั้งราคารับซื้อได้ไม่เกิน ${money(it.base * 5)} ต่อชิ้น`, '⚠️', false);
      let cheap = Infinity; for (const o of accounts.values()) if (o !== a) for (const L of o.listings || []) if (L.item === id) cheap = Math.min(cheap, L.price);
      if (cheap <= price) return toast(a, `มีคนวางขายอยู่แล้วชิ้นละ ${money(cheap)} กดซื้อในแท็บ "ซื้อ" ได้เลย ถูกกว่า`, '🛍️', false);
      const r = BD.post(a, id, +m.qty, price, now(), nextListing++); if (r.err) return toast(a, r.err, '⚠️', false);
      markMe(a); wdAt = 0; a.sd = true;
      return toast(a, `📢 ประกาศรับซื้อ ${it.icon}${it.name} x${r.bid.qty} ชิ้นละ ${money(price)} · กันเงินไว้ ${money(r.bid.qty * price)} (ไม่มีคนขายใน 3 วัน คืนเงินให้)`, '📢');
    }
    case 'market.unbid': { const back = BD.cancel(a, +m.id); if (!back) return; markMe(a); wdAt = 0; a.sd = true; return toast(a, `ยกเลิกประกาศรับซื้อ คืนเงิน ${money(back)}`, '💰'); }
    case 'market.fill': {                   // 📢 sell into the buy orders
      const id = m.item, q = Math.min(a.inv[id] || 0, Math.floor(+m.qty) || 0); if (!D.ITEMS[id] || q <= 0) return toast(a, 'ไม่มีของชิ้นนี้', '⚠️', false);
      if (!cd(a, 'sell', 300)) return;
      if (!bidSell(a, id, q, 0)) return toast(a, 'ตอนนี้ไม่มีคนประกาศรับซื้อของชิ้นนี้แล้ว', '📢', false);
      return;
    }
    case 'market.unlist': {
      if (!cd(a, 'mkt', 400, true)) return;
      const L = (a.listings || []).find(x => x.id === +m.id); if (!L) return;
      a.listings = a.listings.filter(x => x !== L); addItem(a, L.item, L.qty); markMe(a); wdAt = 0;
      return toast(a, `เก็บ ${D.ITEMS[L.item].name} x${L.qty} กลับเข้ากระเป๋า`, '📦');
    }
    case 'market.buy': {
      if (!cd(a, 'mkt', 400, true)) return;
      const id = m.item, it = D.ITEMS[id]; if (!it) return;
      let want = clamp(Math.floor(+m.qty) || 1, 1, 50), bought = 0, spent = 0;
      const soldBy = new Map(), offers = MKT.offers(accounts.values(), a, id);
      if (!offers.length) return toast(a, 'ตอนนี้ไม่มีผู้เล่นวางขายของชิ้นนี้', '🏪', false);
      for (const [L, o] of offers) {
        while (want > 0 && L.qty > 0 && a.money >= L.price) {
          a.money -= L.price; L.qty--; want--; bought++; spent += L.price; soldBy.set(o, (soldBy.get(o) || 0) + 1);
          credit(o, MKT.net(L.price), a);
        }
        if (L.qty <= 0) o.listings = o.listings.filter(x => x !== L);
        if (want <= 0 || a.money < L.price) break;
      }
      for (const [o, n] of soldBy) { trackSale(id, n); lbNote(o, '💰', `${a.name} ซื้อ ${it.icon}${it.name} ของคุณ ${n} ชิ้น`); stat(o, 'psold', n); if (o.ws) { quest(o, 'sell', n); toast(o, `${a.name} ซื้อ ${it.icon}${it.name} ของคุณ ${n} ชิ้น`, '💰'); } }
      if (!bought) return toast(a, 'เงินไม่พอ', '💸', false);
      addItem(a, id, bought); markMe(a); wdAt = 0;
      return toast(a, `ซื้อ ${it.icon}${it.name} x${bought} จากผู้เล่น รวม ${money(spent)}`, '🛍️');
    }
    case 'cstore.buy': {                      // the 24-hour convenience store: always stocked, a little dearer than the market
      const id = m.item, it = D.ITEMS[id]; if (!it || !D.CSTORE.items.includes(id)) return;
      const q = clamp(Math.floor(+m.qty) || 1, 1, 20), unit = Math.ceil(it.base * D.CSTORE.markup);
      if (!pay(a, unit * q)) return;
      addItem(a, id, q); markMe(a); quest(a, 'buy', q);
      if (it.umb) { sendRoster(); return toast(a, `ซื้อ ☂️ร่มกันฝนแล้ว ${money(unit * q)} · เก็บไว้ในกระเป๋า ฝนตกตอนอยู่ข้างนอกจะกางให้เอง ไม่เปียก ไม่เป็นหวัด`, '☂️'); }
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} ${money(unit * q)} · ขอบคุณที่ใช้บริการ 🙏`, '🏪');
    }
    case 'market.npcbuy': return toast(a, 'ร้าน NPC ที่ตลาดกลางเลิกขายแล้ว · ซื้อจากผู้เล่นได้ หรือสั่งให้ไรเดอร์ไปรับมาส่งในแอพ 📱 เดลิเวอรี', '🏪', false);
    case 'market.npcbuy_old': {
      const id = m.item, it = D.ITEMS[id]; if (!it || it.kind === 'fish' && (it.base >= 1000 || it.rar >= 3) || it.menu) return;
      const q = clamp(Math.floor(+m.qty) || 1, 1, 20), unit = npcSellPrice(id);
      if (!pay(a, unit * q)) return;
      addItem(a, id, q); markMe(a);
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} จากร้าน NPC ${money(unit * q)} (แพงกว่าซื้อจากผู้เล่น)`, '🏪');
    }
    case 'fishclub.sellall': {
      const skip = new Set(Array.isArray(m.skip) ? m.skip.map(String) : []);
      const fish = Object.entries(a.inv || {}).filter(([id, q]) => q > 0 && D.ITEMS[id]?.kind === 'fish' && !D.ITEMS[id].nosell && !skip.has(id));
      if (!fish.length) return toast(a, 'ไม่มีปลาที่ปลดล็อกให้ขาย', '🔒', false);
      if (!cd(a, 'sell', 500)) return;
      let total = 0, qtyAll = 0;
      for (const [id, have] of fish) {
        const q = Math.min(have, 500);
        for (let i = 0; i < q; i++) { total += npcBuyPrice(a, id, FISH_RATE); if (market[id]) market[id].mult = Math.max(0.4, market[id].mult * 0.985); }
        addItem(a, id, -q); qtyAll += q;
      }
      const got = earn(a, Math.round(total)); quest(a, 'sell', qtyAll); NBM.mark(a, 'fishSale', now()); stat(a, 'sold', qtyAll); a.sd = true; markMe(a); wdAt = 0;
      send(a, { t: 'fishReceipt', qty: qtyAll, got });
      return toast(a, `💰 ขายปลาทั้งหมด ${qtyAll.toLocaleString()} ตัว ได้เงิน ${money(got)}`, '🎣');
    }
    case 'market.sell': case 'fishclub.sell': {
      const id = m.item, it = D.ITEMS[id];
      if (s.type === 'fishclub' && it?.kind !== 'fish') return toast(a, 'สมาคมรับซื้อเฉพาะปลา', '🎣', false);
      const have = a.inv[id] || 0;
      let q = m.qty === 'all' ? have : Math.floor(+m.qty);
      if (!it || !(q > 0)) return toast(a, 'ไม่มีของชิ้นนี้', '⚠️', false);
      if (it.nosell) return toast(a, it.kind === 'gear' ? `${it.name}เป็นของแจกฟรี ขายไม่ได้ · อัปเกรดเป็น +2 แล้วขายได้` : `${it.name}ขายไม่ได้ เก็บไว้คราฟที่โรงช่าง 🔨`, '🚫', false);
      if (it.bake) return toast(a, `${it.name}ขายคืนร้านไม่ได้ กินเองหรือฝากให้เพื่อนเลย 🧁`, '🚫', false);
      q = Math.min(q, have, 500);
      if (q <= 0) return toast(a, 'ไม่มีของชิ้นนี้', '⚠️', false);
      if (!cd(a, 'sell', 300)) return;
      const bidTop = s.type === 'market' ? bidBest(a, id) : 0;   // 📢 a player wants it: the NPC pays half (sell to the player instead)
      const rate = (s.type === 'market' ? FARM.npcRate(it, NPC_BUY) : s.type === 'fishclub' ? FISH_RATE : 0.5) * (bidTop ? .5 : 1);   // the fish club pays far better than the market's NPC
      let total = 0;
      const own = a.career === 'merchant' && it.kind === 'goods' || a.career === 'chef' && it.kind === 'meal' ? msat(a, id) : null;   // a merchant's restock sales only press their own price, not everyone's
      for (let i = 0; i < q; i++) { if (own) { total += npcBuyPrice(a, id, rate) * own[0]; own[0] = Math.max(0.55, own[0] * 0.985); } else { total += npcBuyPrice(a, id, rate); market[id].mult = Math.max(0.4, market[id].mult * 0.985); } }
      addItem(a, id, -q);
      if (a.career === 'chef' && it.kind === 'meal') total += CHEF.lvBonus(chefM(id), total, q, jobPay(a));   // 5 ธ.ค.: the level bonus counts the cook's fee only, not the ingredients
      else if ({ merchant: 'goods', farmer: 'crop' }[a.career] === it.kind && !it.ranch || a.career === 'rancher' && it.ranch) total *= jobPay(a) * (a.career === 'rancher' ? 1 + boost(a, 'rancher') : 1);   // your own trade's goods sell better the higher your job level
      const got = earn(a, total); quest(a, 'sell', q);
      if (it.kind === 'fish') NBM.mark(a, 'fishSale', now());
      if (s.type === 'fishclub') send(a, { t: 'fishReceipt', qty: q, got });
      return toast(a, `ขาย ${it.icon}${it.name} x${q} ให้ NPC ได้ ${money(got)}${bidTop ? ` · NPC ให้ครึ่งราคาเพราะมีผู้เล่นรับซื้อชิ้นละ ${money(bidTop)} อยู่!` : ' (วางขายให้ผู้เล่นที่ตลาดกลางได้ราคาดีกว่ามาก)'}`, bidTop ? '📢' : '💰', !bidTop);
    }
    // ---------------- merchant
    case 'warehouse.auction': return aucStart(a, m);
    case 'warehouse.claim': return aucClaim(a, m.how === 'items' ? 'items' : 'cash');
    case 'warehouse.bid': return aucBid(a, m);
    case 'warehouse.buy': {
      if (!need(a, 'merchant')) return;
      const id = m.item, it = D.ITEMS[id];
      if (!it || !it.wholesale) return;
      let q = clamp(Math.floor(+m.qty) || 1, 1, 10);
      const myStock = wstock(a, id);
      if (myStock < q) q = Math.floor(myStock);
      if (q <= 0) return toast(a, 'สินค้าหมดสต็อก รอเติมของหน่อย', '📦', false);
      const unit = Math.round(it.wholesale * (1 - 0.06 * tier(a, 'merchant')));
      if (a.money < unit * q) return toast(a, `เงินไม่พอ (ต้องใช้ ${money(unit * q)})`, '💸', false);
      if (!spend(a, 4)) return;
      a.money -= unit * q;
      a.wst[id][0] -= q; addItem(a, id, q); addXp(a, 0.5); markMe(a); quest(a, 'buy', q); stat(a, 'wholesale', q);
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} ราคาส่ง ${money(unit * q)}`, '📦');
    }
    // ---------------- food
    case 'restaurant.eat': case 'bakery.eat': {
      const it = D.ITEMS[m.item]; if (!it || !(s.type === 'bakery' ? it.bake : it.menu)) return;
      if (monkFast(a)) return;
      if (!cd(a, 'eat', 4000)) return;
      if (!pay(a, it.base)) { a.cd.eat = 0; return; }
      eatFeed(a, it.eat.hunger, 'กิน ' + it.name);
      if (it.eat.energy && it.bake) a.energy = Math.min(eCap(a), a.energy + it.eat.energy);
      if (it.eat.happy) joy(a, it.eat.happy);
      if (it.base < 100 && !it.bake) infect(a, 'poison', 0.03);
      ate(a, m.item);
      markMe(a); quest(a, 'eat');
      { const tx = VITALS.eatTxt({ ...it.eat, energy: it.bake ? it.eat.energy : 0, health: 0 }); return toast(a, `กิน${it.name}${tx ? ' · ' + tx : ' อร่อย!'}`, it.icon, true, foodSound(m.item, it)); }
    }
    case 'restaurant.buy': case 'bakery.buy': {      // take-away: keep it in your bag for later
      const it = D.ITEMS[m.item]; if (!it || !(s.type === 'bakery' ? it.bake : it.menu)) return;
      const q = clamp(Math.floor(+m.qty) || 1, 1, 10);
      if (!pay(a, it.base * q)) return;
      addItem(a, m.item, q); markMe(a);
      return toast(a, `ซื้อ${it.icon}${it.name} x${q} ใส่กระเป๋าแล้ว ${money(it.base * q)} (กินได้ทุกเมื่อในกระเป๋า 🎒)`, '🥡');
    }
    case 'market.pickup': {
      if (!need(a, 'rider')) return;
      const mine = [...orders.values()].filter(o => o.rider === a && o.state === 'taken' && o.src === 'market');
      if (!mine.length) return toast(a, 'ไม่มีออเดอร์ของจากตลาดที่ต้องรับ', '🛵', false);
      mine.forEach(o => { o.state = 'picked'; if (o.cust) toast(o.cust, `${a.name} รับของจากตลาดแล้ว กำลังไปส่ง`, '🛵'); });
      ordersChanged();
      return toast(a, `รับของ ${mine.length} ออเดอร์จากตลาดแล้ว! ไปส่งให้ลูกค้า`, '📦');
    }
    case 'restaurant.pickup': {
      if (!need(a, 'rider')) return;
      const mine = [...orders.values()].filter(o => o.rider === a && o.state === 'taken' && o.src !== 'market');
      if (!mine.length) return toast(a, 'ไม่มีออเดอร์อาหารที่ต้องรับ (ของจากตลาดไปรับที่ตลาดกลาง)', '🛵', false);
      mine.forEach(o => { o.state = 'picked'; if (o.cust) toast(o.cust, `${a.name} รับอาหารแล้ว กำลังไปส่ง`, '🛵'); });
      ordersChanged();
      return toast(a, `รับอาหาร ${mine.length} ออเดอร์แล้ว! ไปส่งให้ลูกค้า (ดูทางในแอพ)`, '🥡');
    }
    case 'kitchen.cook': {                  // start a cooking battle: the ingredients come out of your bag onto the counter
      if (a.cook) return toast(a, 'กำลังทำออเดอร์อยู่ ทำให้เสร็จก่อนนะ', '🍳', false);
      const r = D.RECIPES.find(x => x.id === m.rid); if (!r) return;
      const n = clamp(Math.floor(+m.qty) || 1, 1, 5);   // 🍳 cook several plates in one go
      for (const [k, q] of Object.entries(r.in)) if ((a.inv[k] || 0) < q * n) return toast(a, 'วัตถุดิบไม่พอ', '🥬', false);
      if (!cd(a, 'cook', 1500) || !spend(a, 12 + 6 * (n - 1))) return;
      for (const [k, q] of Object.entries(r.in)) addItem(a, k, -q * n);
      const comps = Object.keys(r.in).map(ing => ({ ing, ops: r.ops[ing] || [], k: 0, at: 'pantry', t: 0, prog: 0, ready: false, burnt: false }));
      const sec = 40 + comps.reduce((s0, c) => s0 + 14 + c.ops.reduce((x, o) => x + D.COOK[o] + 10, 0), 0);   // roomy timer
      const limit = Math.round(sec * 1.35 * 1000), t = now();
      a.cook = { rid: r.id, n, comps, hand: -1, plated: false, t0: t, limit, until: t + limit, ckAt: 0 };
      markMe(a); return toast(a, `🔥 ออเดอร์เข้า! ${D.ITEMS[r.id].icon}${D.ITEMS[r.id].name}${n > 1 ? ` x${n}` : ''} ภายใน ${Math.round(limit / 1000)} วินาที — เริ่มที่ 🧺 ตู้วัตถุดิบ`, '🍳');
    }
    case 'kitchen.serve': {
      const c = a.cook; if (!c || c.hand !== 'plate') return toast(a, !c ? 'ยังไม่มีออเดอร์' : c.plated ? 'ไปยกจานที่ 🍽️ โต๊ะจัดจานก่อน แล้วค่อยมาเสิร์ฟ' : 'ยังไม่มีจานพร้อมเสิร์ฟ · ทำครบทุกอย่างแล้ววางที่ 🍽️ โต๊ะจัดจาน', 'ℹ️', false);
      a.cook = null;
      const it = D.ITEMS[c.rid], left = Math.max(0, (c.until - now()) / c.limit), extra = Math.random() < 0.2 * tier(a, 'chef') + (left > .5 ? .1 : 0) ? 1 : 0;
      const cn = c.n || 1, row = a.career === 'chef' ? workRow(a, 'chef') : null, tip = Math.round(CHEF_MARGIN * (.5 * cn + (row ? .6 : 0)) * left * jobPay(a) * (1 + WPAY.bonus(row)));   // a small tip (was 35% of the dish's price: cooking paid far more than other jobs); chefs a bit more per round (22 ธ.ค.)
      addItem(a, c.rid, cn + extra); if (a.career === 'chef' || allJobs(a)) addXp(a, cn, 'chef'); quest(a, 'cook', cn); stat(a, 'cooked', cn + extra); if (tip > 0) earn(a, tip); markMe(a);
      if (Math.random() < 0.02) infect(a, 'injury');
      let ord = 0, st = 0;   // 👨‍🍳 chefs only: a customer order filled pays the cook's fee again; ⭐ stars for the chef of the week
      if (a.career === 'chef') {
        CHEF.orders(a, D.RECIPES, now()); if (CHEF.fill(a, c.rid, now())) { ord = Math.round(chefM(c.rid) * jobPay(a)); earn(a, ord); CHEF.orders(a, D.RECIPES, now()); }
        st = CHEF.stars(left, c.bad); CHEF.addStars(a, st, weekKey()); a.sd = true; markMe(a);
      }
      send(a, { t: 'kfx', kind: 'serve' });
      return toast(a, `🛎️ เสิร์ฟ ${it.icon}${it.name}${cn > 1 ? ` x${cn}` : ''} สำเร็จ!${st ? ` ${'⭐'.repeat(st)}` : ` เหลือเวลา ${Math.round(left * 100)}%`}${extra ? ' · ทำไว ได้เพิ่มอีก 1 จาน!' : ''}${tip ? ` · ทิป ${money(tip)}` : ''}${WPAY.bonus(row) ? ' · ' + WPAY.words(row) : ''}${ord ? ` · 📋 ตรงออเดอร์ลูกค้า +${money(ord)}` : ''}`, '🍳');
    }
    case 'kitchen.board': return send(a, { t: 'kboard', top: CHEF.board([...accounts.values()].filter(o => !isAdmin(o)), weekKey()), me: CHEF.weekStars(a, weekKey()), ord: a.career === 'chef' ? CHEF.orders(a, D.RECIPES, now()) : [] });
    case 'kpantry.use': case 'kboard.use': case 'kpan.use': case 'kpot.use': case 'kgrill.use': case 'kplate.use': return cookUse(a, s);
    case 'kitchen.buy': {                   // anyone can cook now (the chef career is closed)
      const id = m.item, it = D.ITEMS[id];
      if (!it || !D.RECIPES.some(r => !r.catch && id in r.in)) return;   // 🎣 catch-recipe fish are never sold here
      const q = clamp(Math.floor(+m.qty) || 1, 1, 20), cost = Math.ceil(D.ITEMS[id].base * 1.3) * q;
      if (!pay(a, cost)) return;
      addItem(a, id, q); a.sd = true; markMe(a);
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} ราคา ${money(cost)} (แพงกว่าซื้อจากผู้เล่นมาก)`, '🛒');
    }
    // ---------------- shops
    case 'toolshop.buy': return toast(a, 'ร้านอุปกรณ์เปลี่ยนระบบแล้ว ส่งอัปเกรดได้จากรายการด้านบน', '🛠️', false);
    case 'toolshop.buy_old': {
      const c = m.career, def = D.TOOLS[c]; if (!def) return;
      const cur = tier(a, c);
      if (cur >= 3) return toast(a, `${def.name}ของคุณอัปเกรดสูงสุดแล้ว`, 'ℹ️', false);
      if (!pay(a, D.TOOL_PRICES[cur])) return;
      a.tools = { ...a.tools, [c]: cur + 1 }; markMe(a); eqSweep(a);
      if (cur + 1 === 3) feed(`🛠️ ${a.name} อัปเกรด${def.name}ถึงระดับสูงสุด!`);
      return toast(a, `อัปเกรด ${def.icon}${def.name} เป็นระดับ ${cur + 1}: ${def.fx[cur]}`, '🛠️');
    }
    case 'dealer.dtest': return startTest(a, 'driving', s);
    case 'library.read': {                 // 📚 the town library: read a book for a little happiness (once per 10 minutes)
      if (!cd(a, 'libread', 10 * 60e3, true)) return toast(a, 'เพิ่งอ่านจบไปเล่มหนึ่ง พักสายตาก่อน แล้วค่อยมายืมเล่มใหม่นะ', '📚', false);
      joy(a, 6); markMe(a);
      return toast(a, `📖 อ่าน "${pick(['เชอร์ล็อก โฮมส์ ฉบับภาษาไทย', 'ตำนาน Lifetown ชีวิตนี้ปั้นได้', 'คู่มือตกปลาฉบับน้าเล็ก', 'สูตรอาหารของเชฟหมี', 'นิทานก่อนนอน 100 เรื่อง', 'ปริศนาฆาตกรรมในหมู่บ้าน', 'ประวัติศาสตร์วัดประจำเมือง', 'บันทึกคดีผู้กองเดช'])}" จบแล้ว ใจฟูขึ้น สุข +6`, '📚');
    }
    case 'school.ptest': return startTest(a, 'policeExam', s);
    case 'school.answer': case 'dealer.answer': {
      const T = a.dtest; if (!T) return;
      a.dtest = null;
      const ans = Array.isArray(m.ans) ? m.ans : [];
      const right = T.qs.filter((q, i) => +ans[i] === q.ok).length;
      if (right < T.qs.length) return toast(a, `สอบไม่ผ่าน ตอบถูก ${right}/${T.qs.length} ข้อ ต้องจ่ายค่าสอบใหม่`, '❌', false);
      if (!a.licenses.includes(T.lic)) a.licenses = [...a.licenses, T.lic];
      markMe(a); joy(a, 10);
      if (T.lic === 'driving') return toast(a, 'สอบใบขับขี่ผ่าน! ใช้ได้ตลอดชีพ · ขับรถได้ทุกคัน และรับออเดอร์ไรเดอร์ได้แล้ว', '🪪');
      UNI.paid(a, T.lic); return toast(a, `สอบนายสิบตำรวจผ่าน! ${uniXp(a, UNI.gradXp(T.lic, D.LICENSES))}`, '👮');
    }
    case 'bank.stock': return stockTrade(a, m);
    case 'bank.deposit': case 'bank.withdraw': case 'bank.borrow': case 'bank.repay': return bankOp(a, m);
    // ---------------- university
    case 'school.enroll': {
      const id = ['hs', 'polAcad'].includes(m.lic) ? m.lic : 'degree', L = D.LICENSES[id];
      if (a.licenses.includes(id)) return toast(a, `คุณจบ${L.name}แล้ว`, 'ℹ️', false);
      if (L.need && !a.licenses.includes(L.need)) return toast(a, `ต้องจบ${D.LICENSES[L.need].name}ก่อน`, '🎓', false);
      if (a.enrolled) return toast(a, `คุณกำลังเรียน${D.LICENSES[a.enrolled].name}อยู่ กด "เข้าเรียน" ได้เลย`, 'ℹ️', false);
      if (!pay(a, L.price)) return;
      a.enrolled = id; a.classes = 0; markMe(a);
      return toast(a, `ลงทะเบียนเรียน${L.name}แล้ว! ต้องเข้าเรียน ${L.classes} คาบ ไปนั่งโต๊ะเรียนแล้วเริ่มคาบแรกได้เลย`, '🎓');
    }
    case 'school.class': return toast(a, 'เดินไปนั่งที่ 📖 โต๊ะเรียนตัวไหนก็ได้ แล้วกดเริ่มคาบ 1 คาบ = 1 เกมสั้นๆ', '📖');
    case 'sdesk.teach': {   // 👩‍🏫 a teacher helps the student at this desk: more EXP for the class they are in (or the next one), the teacher gets paid
      if (!need(a, 'teacher')) return;
      const b = desks[s.idx]; if (!b || b === a || !b.enrolled) return toast(a, 'โต๊ะนี้ยังว่าง ไปโต๊ะที่มีนักเรียนนั่งอยู่', '📖', false);
      if ((b.tut || 0) > now()) return toast(a, `${b.name} เพิ่งได้รับการสอนไป รอให้จบคาบนี้ก่อน`, '⏳', false);
      if ((b.taughtT || 0) > now()) return toast(a, `สอน ${b.name} ได้อีกใน ${Math.ceil((b.taughtT - now()) / 1000)} วิ`, '⏳', false);
      if (!cd(a, 'teach', 4000, true)) return;
      b.taughtT = now() + 40000; b.tut = now() + STUDY.HELP; markMe(b); joy(b, 2);
      toast(b, `อาจารย์${a.name}มาช่วยสอน! คาบนี้ได้ EXP เพิ่ม`, '👩‍🏫');
      const got = earn(a, 100 * jobPay(a) * (b.npc ? 1 : 1.3)); addXp(a); quest(a, 'work'); stat(a, 'taught');   // 5 ธ.ค.: flat base (was 70+8*lvl on top of jobPay)
      return toast(a, `สอน ${b.name} เรียบร้อย ได้ค่าสอน ${money(got)}`, '👩‍🏫');
    }
    case 'rgate.use': {                       // 🐄 the ranch gate: anyone can open or close it (not on someone standing in it)
      const R = D.RANCH, y = R.y1; if (!cd(a, 'rgate', 800, true)) return;
      const open = D.TILES[y][R.gate[0]] !== 'o';
      if (m.open && open) return;   // 🚶 an auto-walk only ever opens it
      if (open && [...online.values()].some(o => Math.abs(o.y - (y + .5)) < .9 && o.x > R.gate[0] - .3 && o.x < R.gate[1] + 1.3)) return toast(a, 'มีคนยืนขวางประตูอยู่', '🚪', false);
      const set = []; for (let x = R.gate[0]; x <= R.gate[1]; x++) if (D.setTile(x, y, open ? 'o' : ',')) set.push([x, y, open ? 'o' : ',']);
      broadcast({ t: 'tiles', set }); return toast(a, open ? 'ปิดประตูฟาร์มแล้ว สัตว์ไม่หนีออกไปแน่นอน' : 'เปิดประตูฟาร์มแล้ว', '🚪');
    }
    case 'rbarn.use': {                       // 🐄 rancher work: feed the animals, come back when they are ready, collect
      if (!need(a, 'rancher')) return;
      const W = D.RANCH.work[s.k]; if (!W) return;
      const r = a.ranch = a.ranch || {}, t = now();
      if (!r[s.k]) {
        if (!cd(a, 'rbarn', 1200) || !spend(a, 5)) return;
        r[s.k] = t + W.sec * 1000; markMe(a);
        return toast(a, `${W.feed}แล้ว อีก ${W.sec} วิ กลับมา${W.got}ได้`, s.icon);
      }
      if (t < r[s.k]) return toast(a, `ยังไม่พร้อม อีก ${Math.ceil((r[s.k] - t) / 1000)} วิ`, '⏳', false);
      if (!cd(a, 'rbarn', 1200)) return;
      const it = D.ITEMS[W.item], n = W.n + Math.min(3, Math.floor((lvl(a) - 1) / 4));   // +1 per 4 levels, at most +3 (5 ธ.ค.)
      addItem(a, W.item, n); r[s.k] = 0; addXp(a, 1, 'rancher'); stat(a, 'ranch', n); quest(a, 'job_rancher'); markMe(a);
      const ex = W.extra && D.ITEMS[W.extra[0]]; if (ex) addItem(a, W.extra[0], W.extra[1]);
      return toast(a, `${W.got}ได้ ${it.icon}${it.name} x${n}${ex ? ` + ${ex.icon}${ex.name} x${W.extra[1]}` : ''} · เอาไปขายที่ตลาดกลาง ให้เชฟซื้อไปทำอาหาร`, s.icon);
    }
    case 'gym.use': {                         // 🏋️ step onto a machine (or off it again)
      if (a.gym?.idx === s.idx) { standUp(a); markMe(a); return toast(a, 'พักจากเครื่องแล้ว', '🏋️'); }
      const M = D.GYM[s.k]; if (!M) return;
      const u = gymUsers[s.idx]; if (u && u !== a && u.ws && u.gym?.idx === s.idx) return toast(a, `${u.name} กำลังใช้เครื่องนี้อยู่`, M.icon, false);
      if (M.energy < 0 && a.energy < 8) return toast(a, 'เหนื่อยเกินไป ลองเล่นโยคะ หรือกินอะไรก่อนนะ', '😮‍💨', false);
      if (!((a.gymPass || 0) > now())) {     // 🎫 no day pass yet: buy one now
        if (!cd(a, 'gympass', 1500) || !pay(a, D.GYM_PASS.price)) return;
        a.gymPass = now() + D.GYM_PASS.hours * 3600e3; ledSweep(a, '🏋️ บัตรฟิตเนสรายวัน');
        toast(a, `ซื้อบัตรฟิตเนส ${money(D.GYM_PASS.price)} แล้ว ใช้ได้ ${D.GYM_PASS.hours} ชม.`, '🎫');
      }
      standUp(a); gymUsers[s.idx] = a; a.gym = { idx: s.idx, k: s.k, acc: 0 }; a.pose = 'gym'; place(a, s.x, s.y); sendRoster(); markMe(a);
      return toast(a, 'กดปุ่มใหญ่เล่นเกม เห็นผลไวขึ้นถึง 2 เท่า', M.icon);
    }
    case 'sdesk.sit': {
      const id = a.enrolled; if (!id || !D.LICENSES[id]) return toast(a, 'ต้องลงทะเบียนเรียนที่เคาน์เตอร์มหาวิทยาลัยก่อน', '🎓', false);
      if (desks[s.idx] && desks[s.idx] !== a) return toast(a, 'โต๊ะนี้มีคนนั่งแล้ว', '📖', false);
      if (a.desk !== s.idx) { standUp(a); desks[s.idx] = a; a.desk = s.idx; a.pose = 'study'; place(a, s.x, s.y); sendRoster(); markMe(a); }
      return send(a, { t: 'study', op: 'in', i: s.idx });
    }
    case 'dealer.renew': return toast(a, 'ใบขับขี่ใช้ได้ตลอดชีพแล้ว ไม่ต้องต่ออายุ 🪪', '🪪', false);
    case 'school.claim': {   // 🎓 diplomas from before courses gave EXP: pick it up once
      if (a.career === 'none') return toast(a, 'สมัครงานก่อน แล้วค่อยมารับ EXP นะ', '🎓', false);
      const n = UNI.claim(a, D.LICENSES); if (!n) return; a.sd = true;
      return toast(a, `รับ EXP จากวุฒิที่เรียนไว้แล้ว · ${uniXp(a, n)}`, '🎓');
    }
    case 'school.learn': {
      const l = D.LICENSES[m.lic]; if (!l || l.classes || l.test || l.where !== 'school') return;
      if (a.licenses.includes(m.lic)) return toast(a, 'คุณมีใบนี้แล้ว', 'ℹ️', false);
      if (l.need && !a.licenses.includes(l.need)) return toast(a, `ต้องจบ${D.LICENSES[l.need].name}ก่อน`, '🎓', false);
      if (!pay(a, l.price)) return;
      a.licenses = [...a.licenses, m.lic]; markMe(a);
      UNI.paid(a, m.lic); return toast(a, `ได้รับ ${l.name} แล้ว! · ${uniXp(a, UNI.gradXp(m.lic, D.LICENSES))}`, '🎓');
    }
    // ---------------- hospital
    case 'hospital.medbuy': {
      const it = D.ITEMS[m.item]; if (!it || !it.pharmacy) return;
      if (!pay(a, it.base)) return;
      addItem(a, m.item, 1); markMe(a);
      return toast(a, `ซื้อ ${it.icon}${it.name} ${money(it.base)} ใส่กระเป๋าแล้ว (กดใช้ในกระเป๋า 🎒)`, '💊');
    }
    case 'hospital.heal': {
      if (a.health >= 98 && !(a.dz || []).length) return toast(a, a.health >= 100 ? EER.TXT.doctor : 'คุณสุขภาพดีอยู่แล้ว', a.health >= 100 ? '🩺' : 'ℹ️', false);
      const price = (a.dz || []).length ? 1500 + 500 * (a.dz.length - 1) : 800;
      if (!pay(a, price)) return;
      a.health = Math.min(hCap(a), a.health + 40); for (const d of [...(a.dz || [])]) cure(a, d); markMe(a);
      return toast(a, `พยาบาล NPC รักษา ${money(price)} — หายป่วยแล้ว (นอนรอหมอผู้เล่นที่เตียงถูกกว่ามาก)`, '🏥');
    }
    case 'bed.lie': {
      if (beds[s.idx] && beds[s.idx] !== a) return toast(a, 'เตียงนี้มีคนนอนอยู่แล้ว', '🛏️', false);
      if (a.career === 'doctor' && !(a.dz || []).length) return toast(a, 'คุณเป็นหมอ เดินไปที่เตียงที่มีคนไข้แล้วรักษาได้เลย', 'ℹ️', false);
      standUp(a); beds[s.idx] = a; a.bed = s.idx; a.pose = 'bed'; place(a, s.x, s.y);
      sendRoster(); wdAt = 0; markMe(a);
      const docs = [...online.values()].filter(o => o.career === 'doctor' && o !== a);
      for (const d of docs) toast(d, `🛏️ ${a.name} นอนรอหมออยู่ที่โรงพยาบาล เตียง ${s.idx + 1}`, '🩺');
      return toast(a, docs.length ? `นอนรอหมอแล้ว (หมอออนไลน์ ${docs.length} คน) หมอจะเสนอค่ารักษาให้คุณกดตกลงก่อน` : 'นอนรอหมอแล้ว ตอนนี้ไม่มีหมอผู้เล่น หมอเวร NPC จะเดินมารักษาให้ (~450 LC)', '🛏️');
    }
    case 'bed.exam': {                    // 🩺 a doctor starts examining this bed's patient: the treatment can be chosen once the exam is done
      if (!need(a, 'doctor')) return;
      const pt = beds[s.idx]; if (!pt || pt === a) return;
      if (!pt.npc && !DOCFEE.ok(pt, a.id, now())) return;   // a player patient: the fee is agreed first (the bed panel asks)
      if (!(a.exam && a.exam.bed === s.idx && a.exam.pid === pt.id && a.exam.dz === (pt.dz || [])[0])) a.exam = { bed: s.idx, pid: pt.id, dz: (pt.dz || [])[0], t: now() };
      return send(a, { t: 'exam', bed: s.idx, ready: a.exam.t + EXAM_MS });
    }
    case 'bed.revive': case 'bed.treat': {
      if (!need(a, 'doctor')) return;
      const pt = beds[s.idx];
      if (!pt || pt === a) return toast(a, 'เตียงนี้ยังไม่มีคนไข้', '🛏️', false);
      if (!cd(a, 'treat', 1500) || !spend(a, 8)) return;
      const bm = (1 + boost(a, 'doctor')) * jobPay(a) * wb;
      if (m.a === 'revive') {
        if (!pt.down) return toast(a, 'คนไข้รู้สึกตัวดีอยู่แล้ว', 'ℹ️', false);
        const fee = Math.min(400, Math.floor(pt.money)); pt.money -= fee;
        const got = earn(a, (fee + 120) * bm); revive(pt, 35, `หมอ${a.name}`); addXp(a, 2, 'doctor'); stat(a, 'revived');
        feed(`💓 หมอ${a.name} ช่วยชีวิต ${pt.name} สำเร็จ`);
        return toast(a, `ช่วยให้ ${pt.name} ฟื้นแล้ว ได้ ${money(got)} · ต่อไปวินิจฉัยโรคที่ป่วยอยู่`, '💓');
      }
      if (pt.down) return toast(a, 'คนไข้หมดสติอยู่ ต้องช่วยให้ฟื้นก่อน', '💓', false);
      if (!pt.npc && !DOCFEE.ok(pt, a.id, now())) return toast(a, '🤝 เสนอค่ารักษาให้คนไข้กดตกลงก่อน', '🤝', false);
      const target = (pt.dz || [])[0];
      if (!target) {                                    // check-up only
        let fee = 25, paid = 0;
        if (!pt.npc) { const f = paid = DOCFEE.take(pt); credit(a, f, pt); fee = 40; markMe(pt); toast(pt, `หมอ${a.name}ตรวจร่างกายให้ สุขภาพ +25 (ค่ารักษา ${money(f)})`, '🩺'); }   // the agreed fee goes straight to the doctor; the town adds a small bonus
        pt.health = Math.min(hCap(pt), pt.health + 25);
        const got = earn(a, fee * bm); addXp(a, 1, 'doctor');
        if (pt.npc) beds[s.idx] = null; else standUp(pt);   // one check-up per visit (staying in bed let a doctor tap it over and over for money)
        wdAt = 0;
        return toast(a, `ตรวจร่างกาย ${pt.name} เรียบร้อย ได้ ${money(got + paid)}`, '🩺');
      }
      if (!(a.exam && a.exam.bed === s.idx && a.exam.pid === pt.id && a.exam.dz === target && now() - a.exam.t >= EXAM_MS - 300)) return toast(a, '🩺 ตรวจอาการคนไข้ให้เสร็จก่อน แล้วค่อยเลือกการรักษา', '🩺', false);
      docLog(a, now() - a.exam.t - EXAM_MS, DZ[target].cure === m.tx);
      if (DZ[target].cure === m.tx) a.exam = null;   // a wrong cure keeps the exam: the doctor can try another treatment right away (the patient already lost 5 health)
      if (DZ[target].cure !== m.tx) {
        pt.health = Math.max(1, pt.health - 5); if (!pt.npc) { markMe(pt); toast(pt, `หมอ${a.name}วินิจฉัยผิด! อาการยังไม่ดีขึ้น (สุขภาพ -5)`, '😣', false); }
        wdAt = 0;
        return toast(a, 'วินิจฉัยผิด! คนไข้ไม่ได้เป็นโรคที่รักษานี้ ลองเลือกวิธีรักษาอื่นได้เลย', '❌', false);
      }
      let fee = 55, paid = 0;
      if (pt.npc) pt.dz = pt.dz.filter(x => x !== target);
      else { cure(pt, target); const f = paid = DOCFEE.take(pt); credit(a, f, pt); fee = 60; markMe(pt); toast(pt, `หมอ${a.name}รักษา${DZ[target].name}หายแล้ว! (ค่ารักษา ${money(f)})`, '💉'); }
      pt.health = Math.min(hCap(pt), pt.health + 20);
      const got = earn(a, fee * bm); addXp(a, 2, 'doctor'); quest(a, 'treat'); stat(a, 'treated');
      if (!pt.dz.length) { if (pt.npc) beds[s.idx] = null; else standUp(pt); }
      wdAt = 0;
      if (!pt.npc) feed(`🩺 หมอ${a.name} รักษา${DZ[target].name}ให้ ${pt.name} สำเร็จ`);
      return toast(a, `วินิจฉัยถูกต้อง! รักษา${DZ[target].name}หาย ได้ ${money(got + paid)}`, '💉');
    }
    // ---------------- fishing (anyone with a rod)
    // ---------------- ICU: emergency cases (doctors). A random case: CPR (press on the beat) or surgery (stop the marker in the zone)
    case 'police.dog': {
      if (!need(a, 'police')) return;
      if (a.dogq) return toast(a, 'คุณมีเคสหมาหายอยู่แล้ว', 'ℹ️', false);
      if (deskShut(a, 'police')) return;
      if ((a.dogNext || 0) > now()) return toast(a, `ยังไม่มีเคสใหม่ รออีก ${Math.ceil((a.dogNext - now()) / 1000)} วินาที`, '⏳', false);
      if (areaId(a) !== 'town' && !D.roomAt(a.x, a.y)) return;
      const out = D.roomAt(a.x, a.y)?.outside, from = out ? { x: out.x, y: out.y } : a, sp = dogSpot({ x: from.x, y: from.y, area: 'town' });
      if (!sp) return toast(a, 'ยังไม่มีเคสหมาหายในตอนนี้ ลองใหม่อีกครั้ง', 'ℹ️', false);
      if (!spend(a, D.DOGQ.energy)) return;
      const limit = Math.round(Math.max(150, Math.min(420, sp[2] / SPEED * 2.5 + 75)) * 1000), t = now();
      const bl = D.BUILDINGS.filter(b => b.label && (!b.area || b.area === 'town')).map(b => [b, Math.hypot(b.x + b.w / 2 - sp[0], b.y + b.h - sp[1])]).sort((p, q) => p[1] - q[1])[0];
      const jit = () => rnd(-6, 6);
      a.dogq = { dog: pick(D.DOGQ.dogs), name: pick(D.DOGQ.names), owner: pick(D.DOGQ.owners), x: sp[0] + .5, y: sp[1] + .5, t0: t, limit, until: t + limit, wm: sp[2] / SPEED / 60,
        hint: bl && bl[1] < 14 ? `ใกล้ ${bl[0].label}` : (D.areaAt(sp[0], sp[1])?.name || 'ในเมือง'), hc: [Math.round(sp[0] + jit()), Math.round(sp[1] + jit()), 12] };
      markMe(a); return toast(a, `🐕 ${a.dogq.owner}แจ้งว่า "น้อง${a.dogq.name}" หายไป! ตามหาให้เจอภายใน ${Math.round(limit / 60000 * 10) / 10} นาที`, '🐕');
    }
    case 'police.thief': {                 // a thief was seen somewhere in town: drive out and catch him (red name, red dot on the map)
      if (!need(a, 'police')) return;
      if (a.dogq) return toast(a, 'คุณมีเคสค้างอยู่แล้ว ทำให้จบก่อน', 'ℹ️', false);
      if (deskShut(a, 'police')) return;
      if ((a.thiefNext || 0) > now() && !godNoCd(a)) return toast(a, `ยังไม่มีแจ้งเหตุใหม่ รออีก ${Math.ceil((a.thiefNext - now()) / 1000)} วินาที`, '⏳', false);
      const out = D.roomAt(a.x, a.y)?.outside, from = out ? { x: out.x, y: out.y } : a, sp = dogSpot({ x: from.x, y: from.y, area: 'town' });
      if (!sp) return toast(a, 'ยังไม่มีแจ้งเหตุ ลองใหม่อีกครั้ง', 'ℹ️', false);
      if (!spend(a, D.THIEFQ.energy)) return;
      const limit = Math.round(Math.max(150, Math.min(360, sp[2] / SPEED * 2 + 60)) * 1000), t = now();
      const stole = pick(D.THIEFQ.stole);
      a.dogq = { kind: 'thief', dog: '', name: pick(D.THIEFQ.names), owner: `เจ้าของ${stole}`, stole, x: sp[0] + .5, y: sp[1] + .5, t0: t, limit, until: t + limit, wm: sp[2] / SPEED / 60, hint: D.areaAt(sp[0], sp[1])?.name || 'ในเมือง', hc: null };
      markMe(a); return toast(a, `🚨 แจ้งเหตุ! โจร "${a.dogq.name}" ฉก${a.dogq.stole}แล้วหนี · ดูจุดแดงบนมินิแมพ มันจะวิ่งหนี รอจังหวะที่หอบแล้วเข้าไปจับ ภายใน ${Math.round(limit / 6000) / 10} นาที`, '🚨');
    }
    case 'police.dogquit': { if (a.dogq) { if (a.dogq.kind === 'thief') a.thiefNext = now() + D.THIEFQ.next; else a.dogNext = now() + D.DOGQ.next; a.dogq = null; markMe(a); toast(a, 'ยกเลิกเคสหมาหายแล้ว', 'ℹ️', false); } return; }
    case 'icu.start': {                     // an emergency case, played out in the hospital: fetch what is needed, work on the patient
      if (!need(a, 'doctor')) return;
      if (a.mis) return toast(a, 'คุณมีเคส/ภารกิจค้างอยู่แล้ว', 'ℹ️', false);
      if ((a.icuNext || 0) > now() && !(isAdmin(a) && a.god?.nocd)) return toast(a, `เคสถัดไปยังไม่เข้า รออีก ${Math.ceil((a.icuNext - now()) / 1000)} วินาที`, '⏳', false);
      if (!spend(a, D.ICU.energy)) return;
      const l = lvl(a, 'doctor'), base = D.ICU.pay[Math.min(l, D.ICU.pay.length) - 1];
      a.mis = icuCase(a, pick(ICUG.CASES), base * 1.2); markMe(a);
      return toast(a, `🚨 ${a.mis.title} — ${a.mis.story}`, '🚑');
    }
    case 'icu.done': case 'icu.skip': {   // 🏥 a hands-on game ended (skip = finish the step by standing instead)
      const mi = a.mis, c = mi?.steps?.[mi.i]; if (mi?.kind !== 'icu' || !mi.game || !c) return;
      const done = key === 'icu.done', sc = done ? ICUG.judge(mi.game, m) : 0; mi.game = null; c.gdone = 1;
      if (sc >= ICUG.PASS) { c.prog = c.sec; mi.bonus = (mi.bonus || 0) + .2 * sc; toast(a, `✅ แม่นยำ ${Math.round(sc * 100)}% · ทำขั้นนี้สำเร็จ (โบนัสค่าตอบแทน)`, '🩺'); misNext(a); }
      else { toast(a, done ? `😓 แม่นยำ ${Math.round(sc * 100)}% ยังไม่พอ ยืนทำต่อจนเสร็จ` : 'ยืนทำขั้นนี้ต่อจนเสร็จ', '🩺', false); markMe(a); }
      return;
    }
    case 'icu.quit': { if (a.mis?.kind === 'icu') { a.mis = null; a.icuNext = now() + D.ICU.next / 2; a.misNext = Math.max(a.misNext || 0, a.icuNext); markMe(a); toast(a, 'ส่งต่อเคสให้หมอคนอื่นแล้ว', '🚑', false); } return; }   // save-ok: a quit case clears itself
    case 'fishclub.info': return;
    case 'fishclub.order': {                 // deliver a fish order: first one in gets the pay
      foTick(); const o = fishOrders.find(x => x.id === +m.id), it = o && D.ITEMS[o.item];
      if (!o) return toast(a, 'ออเดอร์นี้มีคนส่งไปแล้ว หรือหมดเวลาแล้ว', '📋', false);
      if ((a.inv[o.item] || 0) < o.qty) return toast(a, `ต้องมี ${it.icon}${it.name} ${o.qty} ตัว (มี ${a.inv[o.item] || 0})`, '📋', false);
      if (!cd(a, 'sell', 500)) return;
      fishOrders = fishOrders.filter(x => x !== o); foTick();
      addItem(a, o.item, -o.qty); credit(a, o.pay); if (o.gems) a.gems = (a.gems || 0) + o.gems;
      stat(a, 'fishorder'); markMe(a); wdAt = 0;
      feed(`📋 ${a.name} ส่งออเดอร์ ${it.icon}${it.name} x${o.qty} ให้สมาคมประมง รับ ${money(o.pay)}${o.gems ? ` + 💎${o.gems}` : ''}`);
      return toast(a, `📋 ส่งออเดอร์สำเร็จ! ได้ ${money(o.pay)}${o.gems ? ` + 💎${o.gems}` : ''}`, '💰');
    }
    case 'pier.release': case 'merit.release': {                   // 🙏 let a fish go in the temple's lotus pond: merit = better fishing luck for a while
      if (s.pool !== 'temple' && s.type !== 'merit') return toast(a, 'ปล่อยปลาทำบุญได้ที่สระบัวในวัดเท่านั้น', '🙏', false);
      const id = m.item, it = D.ITEMS[id];
      if (it?.kind !== 'fish' || !(a.inv[id] > 0)) return toast(a, 'ไม่มีปลาตัวนี้ในกระเป๋า', '⚠️', false);
      if (!cd(a, 'release', 800)) return;
      const t = now(), mins = Math.min(60, Math.max(2, Math.round(it.base / 10)));
      addItem(a, id, -1); a.merit = Math.min(t + 3 * 3600e3, Math.max(a.merit || 0, t) + mins * 60e3);
      stat(a, 'merit'); a.sd = true; markMe(a);
      if (a.vRel?.d !== dayKey()) a.vRel = { d: dayKey(), n: 0 };   // 😇 releasing fish also raises virtue: +2 a fish, up to +50 a day
      const vg = Math.min(2, 50 - a.vRel.n); if (vg > 0) { a.vRel.n += vg; addVirtue(a, vg); sendRoster(); }
      setTimeout(() => { const s = EER.merit(hourNow(), a.name); if (s) toast(a, s, '🕯️', false); }, 1800);   // 🌙 at night the merit goes to... you
      return toast(a, `🙏 ปล่อย ${it.icon}${it.name} คืนสระบัว ได้บุญ +${mins} นาที${vg > 0 ? ` · ความดี +${vg}` : ' · ความดีวันนี้เต็มแล้ว'} · โชคปลาหายากดีขึ้น (เหลือ ${Math.ceil((a.merit - t) / 60e3)} นาที)`, '🙏');
    }
    case 'petshop.buy': {                                  // adopt a pet at a pet shop (kept forever) and bring it out
      m.id = m.pet; const P = D.PETS[m.id]; if (!P || P.adm || P.bred) return;
      if (P.until && s.type !== 'xmasshow') return toast(a, '🎄 ของรุ่นจำกัด ซื้อได้ที่มุมโชว์คริสต์มาสริมถนนลานจัตุรัส', '🎄', false);
      if (P.until && now() >= P.until && !(a.pets || []).includes(m.id)) return toast(a, 'หมดเขตขายแล้ว (ของรุ่นจำกัด)', '🎄', false);
      a.pets = a.pets || [];
      if (a.pets.includes(m.id)) return toast(a, `คุณมี${P.name}แล้ว`, 'ℹ️', false);
      if (P.gem) { if (!godInf(a) && (a.gems || 0) < P.gem) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${P.gem} (มี 💎${a.gems || 0})`, '💎', false); if (!godInf(a)) a.gems -= P.gem; feed(`💎 ${a.name} รับ${P.icon}${P.name} สัตว์เลี้ยงออร่ามาเลี้ยง!`); }
      else if (!pay(a, P.price)) return;
      a.pets.push(m.id); a.pet = m.id; markMe(a); joy(a, 6 + P.rar * 3); sendRoster();
      if (P.until) feed(`🎄 ${a.name} ได้${P.icon} ${P.name}แล้ว! ของรุ่นจำกัด ขายถึง 31 ธ.ค. เท่านั้น`);
      return toast(a, `${P.icon} รับ${P.name}มาเลี้ยงแล้ว! มันเดินตามคุณไปทุกที่ — แตะที่ตัวมันเพื่อเล่นด้วย`, '🐾');
    }
    case 'petshop.leash': {                                // a leash: walk your pet on a lead (switch it on / off in the 🐾 app)
      if (a.leash) return toast(a, 'คุณมีสายจูงแล้ว เปิด/ปิดได้ในแอพ 🐾 สัตว์เลี้ยง', 'ℹ️', false);
      if (!pay(a, PET_LEASH)) return;
      a.leash = 1; a.leashOn = 1; markMe(a); sendRoster();
      return toast(a, '🦮 ซื้อสายจูงแล้ว! ใส่ให้สัตว์เลี้ยงเรียบร้อย (ถอดได้ในแอพ 🐾)', '🦮');
    }
    case 'fishclub.rod': case 'staff.rod': {                 // buy a rod (it goes into the bag and into your hand)
      const id = D.RODS[m.rod] ? m.rod : 'bamboo', r = D.RODS[id];
      a.rods = a.rods || [];
      if (a.rods.includes(id)) return toast(a, `คุณมี${r.name}แล้ว`, 'ℹ️', false);
      if (!pay(a, r.price)) return;
      a.rods.push(id); a.rodEq = id; a.rod = 1; markMe(a); eqSweep(a); joy(a, 4); nbEv(a, 'rod');
      return toast(a, `ได้${r.icon}${r.name}แล้ว! ถือไว้ในมือแล้ว · เดินไปริมน้ำที่ไหนก็ได้ (ทะเลสาบ บ่อ ทะเล) แล้วกดปุ่มใหญ่เพื่อเหวี่ยงเบ็ด`, '🎣');
    }
    case 'wish.toss': {                    // the wishing fountain: a 10 LC coin, a fortune, and once a day maybe 1,000 LC back
      const E = D.EGG, e = eggOf(a), d = dayKey(); if (e.d !== d) { e.d = d; e.wn = 0; e.ww = 0; }
      if (!cd(a, 'wish', 1200, true)) return;
      if (e.wn >= E.wishDay) return toast(a, `วันนี้โยนเหรียญครบ ${E.wishDay} ครั้งแล้ว น้ำพุขอพักก่อน พรุ่งนี้มาใหม่นะ`, '⛲', false);
      if (!pay(a, E.wishCost)) return;
      e.wn++; const win = !e.ww && Math.random() < 1 / E.wishOdds, f = pick(D.FORTUNES);
      if (win) { e.ww = 1; a.money += E.wishWin; a.earned += E.wishWin; stat(a, 'wishwin'); joy(a, 8); feed(`⛲✨ ${a.name} โยนเหรียญที่น้ำพุแล้วได้ ${money(E.wishWin)}!`); }
      markMe(a); send(a, { t: 'egg', k: 'wish', win: win ? E.wishWin : 0, f });
      if (ev('rain')) setTimeout(() => a.ws && funEgg(a, 'wish_rain'), 600);
      if (e.wn >= Math.min(10, E.wishDay)) setTimeout(() => a.ws && funEgg(a, 'wish_10'), 1100);
      return;
    }
    case 'tome.take': {                    // 📕 a secret tome (server/tomes.js): order, weekly unlock, its own condition
      if (!cd(a, 'tome', 1500, true)) return;
      const r = TM.take(a, s.n, { h: hourNow(), rain: ev('rain'), dow: TM.thaiDow(now()) }, now(), tomeFirst);
      if (r.err) return toast(a, `✨ ${r.err}`, r.have ? '📕' : '✨', false);
      a.gems = (a.gems || 0) + TM.GEMS + (r.done ? TM.DONE_GEMS : 0); stat(a, 'tomes', a.tome.length, true); joy(a, 8);
      if (r.done) { a.frames = a.frames || []; if (!a.frames.includes(TM.DONE_FRAME)) a.frames.push(TM.DONE_FRAME); a.frame = TM.DONE_FRAME; }
      if (r.first) { bugsDirty = true; dirty = true; for (const p of online.values()) if (p !== a) toast(p, `📕 ${a.name} เป็นคนแรกที่เจอตำราลับเล่มที่ ${s.n + 1}!`, '🥇'); }
      const T = TM.TOMES[s.n];
      feed(r.done ? `🧠📕 ${a.name} ไขตำราลับครบทั้ง 10 เล่ม!` : r.first ? `📕✨ ${a.name} เป็นคนแรกของเมืองที่เจอตำรา "${T.name}"!` : `📕 ${a.name} เจอตำราลับเล่มที่ ${s.n + 1}`);
      markMe(a); send(a, { t: 'egg', k: 'tome', n: s.n, name: T.name, clue: T.clue, code: T.code, got: a.tome.length, gems: TM.GEMS + (r.done ? TM.DONE_GEMS : 0), first: r.first ? 1 : 0, done: r.done ? 1 : 0 });
      return;
    }
    case 'secret.read': {                  // one of the five little signs in the corners of town
      const E = D.EGG, e = eggOf(a);
      if (e.s.includes(s.n)) return toast(a, `🪧 "คุณเจอที่ลับแล้ว!" · ป้ายนี้คุณเจอไปแล้ว (${e.s.length}/5)`, '🪧', false);
      e.s.push(s.n); a.gems = (a.gems || 0) + E.secretGems; stat(a, 'secrets', e.s.length, true); joy(a, 6);
      let frame = false;
      if (e.s.length >= 5) { a.frames = a.frames || []; if (!a.frames.includes(E.secretFrame)) { a.frames.push(E.secretFrame); frame = true; } }
      feed(e.s.length >= 5 ? `🗺️ ${a.name} เจอที่ลับครบทั้ง 5 จุดในเมือง!` : `🪧 ${a.name} เจอที่ลับในเมือง! (${e.s.length}/5)`);
      markMe(a); send(a, { t: 'egg', k: 'secret', n: e.s.length, gems: E.secretGems, frame: frame ? D.FRAMES[E.secretFrame].name : '' });
      return;
    }
    case 'pier.cast': {                    // cast from the water's edge (the big button); the float lands a couple of tiles out
      if (!rodOf(a)) return toast(a, `ต้องมีเบ็ดตกปลาก่อน — ซื้อได้ที่สมาคมประมง (เริ่ม ${money(D.RODS.bamboo.price)})`, '🎣', false);
      if (a.cast) return;
      if (riding(a)) return toast(a, 'ลงจากรถก่อนถึงจะตกปลาได้', '🎣', false);
      if (HOLD.onHead(a)) return toast(a, HOLD.HEAD_MSG, '🎣', false);
      if (!spend(a, 8)) return;
      const f1 = NBM.easyFish(a) || COACH.on(a), bite = now() + (f1 ? rnd(2000, 3000) : rnd(2500, 7000) / Math.sqrt(rodOf(a).luck)), r = rodOf(a);   // 🌱 a newcomer's first fish bites fast and waits long
      if (f1) NBM.mark(a, 'cast', now());
      a.cast = { state: 'wait', ch: hourNow(), bite, win: FISHF.win(r, fishLv(a), f1), st: s.id, pool: s.pool, x: a.x, y: a.y }; if (!f1) rareSense(a, a.cast); markMe(a);
      return;
    }
    case 'pier.reel': case 'pier.hook': {   // strike: too early (only a nibble) scares the fish, inside the bite window hooks it and the fight starts
      const c = a.cast; if (!c) return;
      if (c.state === 'wait' && NBM.firstFish(a)) {
        if (NBM.mark(a, 'early', now())) a.sd = true;
        return;
      }
      if (c.state === 'wait') { c.bite = Math.max(c.bite, now() + 1500); markMe(a); return toast(a, 'ยังไม่ใช่! ทุ่นแค่ไหว รอให้ทุ่นจมก่อนค่อยตวัด', '⏳', false); }
      if (c.state !== 'bite') return;
      const id = NBM.firstFish(a) ? NBM.pickFirst(D.FISH[c.pool] || D.FISH.lake, D.ITEMS) : legendRoll(a, c) || rareRoll(a, c) || rollFish(a, c.pool) || (NBM.easyFish(a) ? (D.FISH[c.pool] || D.FISH.lake).filter(([i]) => i).sort((x, y) => y[1] - x[1])[0]?.[0] : null), it = id ? D.ITEMS[id] : null, rar = it ? it.rar || 1 : 0, r = rodOf(a) || D.RODS.bamboo;
      if (NBM.firstFish(a)) NBM.mark(a, 'hook', now());
      c.state = 'fight'; c.fish = id; c.t0 = now(); c.fight = FISHF.fight(r, fishLv(a), rar, it?.base || 0, !!NBM.easyFish(a), rint(1, 1e9), GR.bonus(GR.level(a, 'reel'))); c.min = c.fight.min;
      markMe(a); return send(a, { t: 'hooked', fight: { ...c.fight, guide: !!NBM.firstFish(a) } });
    }
    case 'pier.land': {                     // the fish was played out and lifted at the right moment
      const c = a.cast; if (!c || c.state !== 'fight') return;
      if (now() - c.t0 < c.min && !NBM.easyFish(a)) { a.cast = null; markMe(a); return toast(a, 'ดึงแรงเกินไป ปลาหลุด!', '💨', false); }
      a.cast = null; return giveCatch(a, c.fish);
    }
    case 'pier.lose': {                     // the line snapped, the fish ran off with it or the hook slipped
      if (!a.cast) return;
      if (a.cast.state === 'fight' && NBM.easyFish(a) && m.why !== 'cancel') { const f = a.cast.fish; a.cast = null; return giveCatch(a, f); }   // 🌱 the first 3 fish never get away
      const L = a.cast.state === 'fight' && m.why !== 'cancel' && D.ITEMS[a.cast.fish]?.rar === 6 && a.cast.fish, why = L ? `🔱 นั่นมัน${D.ITEMS[L].name}! สายรั้งไม่อยู่ ${rodOf(a)?.luck < 2.4 ? 'ต้องใช้เบ็ดทองคำขึ้นไปกับรอกดีๆ' : 'พรุ่งนี้เวลาเดิมมาแก้มือได้'}` : FISHF.loseMsg(m.why);
      a.cast = null; markMe(a); return toast(a, why, '🎣', false);
    }
    // ---------------- houses
    // ---------------- the temple
    case 'wpray.pray': {
      if (!cd(a, 'pray', 60000)) return;
      const has = (a.inv.offering || 0) > 0;
      if (has) addItem(a, 'offering', -1); else if (!pay(a, D.TEMPLEQ.pray)) return;
      const amu = (a.inv.amulet || 0) > 0, mins = D.TEMPLEQ.blessMin * (amu ? 2 : 1);
      a.bless = now() + mins * 60000; joy(a, has ? 12 : 8); stat(a, 'pray'); stat(a, 'merit'); markMe(a);
      send(a, { t: 'tfx', kind: 'pray' }); nxEv(a, 'pray');
      if (a.prayDay !== dayKey()) {         // 🙏 merit of the day: the first prayer each (real) day gives energy + money, every 5th day also gems
        a.prayDay = dayKey(); a.prayDays = (a.prayDays || 0) + 1;
        const cash = Math.min(600, 150 + lvl(a) * 20), en = 25, gem = a.prayDays % 5 === 0 ? 3 : 0;
        enLog(a, Math.min(eCap(a), a.energy + en) - a.energy, 'ทำบุญประจำวัน'); a.energy = Math.min(eCap(a), a.energy + en); credit(a, cash); if (gem) a.gems = (a.gems || 0) + gem; markMe(a);
        toast(a, `🪷 บุญประจำวัน! +⚡${en} +${money(cash)}${gem ? ` +💎${gem}` : ''} · ทำบุญมาแล้ว ${a.prayDays} วัน (ครบทุก 5 วันรับ 💎3)`, '🪷');
      }
      setTimeout(() => { const s = EER.merit(hourNow(), a.name); if (s) toast(a, s, '🕯️', false); }, 1800);   // 🌙 at night the merit goes to... you
      return toast(a, `🙏 ไหว้พระขอพร${has ? 'ด้วยชุดธูปเทียนดอกไม้' : ` (ค่าธูปเทียน ${money(D.TEMPLEQ.pray)})`} · ได้รับพร ${mins} นาที${amu ? ' (ผ้ายันต์นำโชค 🧧 x2)' : ''}: รายได้ทุกอย่าง +5% ✨ ความสุขเพิ่ม`, '🙏');
    }
    case 'wpray.wish': {                    // 👶 married to a townsperson: ask for a child (two real days)
      const err = FAM.wish(a, now()); if (err) return toast(a, err, '👶', false);
      joy(a, 8); famChanged(a); send(a, { t: 'tfx', kind: 'pray' }); return toast(a, '🙏 ขอพรแล้ว อีก 2 วันนกกระสาจะมาส่งที่บ้าน', '👶');
    }
    case 'wed.npc': return famWed(a);
    case 'wpray.alms': {                    // monks: the morning alms round through town
      if (!need(a, 'monk')) return;
      if (a.alms) return toast(a, 'กำลังบิณฑบาตอยู่ เดินตามลูกศรไปจุดต่อไป', '🙏', false);
      const h = hourNow(); if (h < D.TEMPLEQ.almsFrom || h >= D.TEMPLEQ.almsTo) return toast(a, `ออกบิณฑบาตได้ช่วงเช้า ${hhmm(D.TEMPLEQ.almsFrom)}–${hhmm(D.TEMPLEQ.almsTo)}`, '🌅', false);
      if ((a.almsDay || -1) === D.dayAt(now())) return toast(a, 'วันนี้ออกบิณฑบาตไปแล้ว พรุ่งนี้เช้าค่อยออกใหม่', '🙏', false);
      if (!spend(a, 6)) return;
      const doors = D.STATIONS.filter(x => x.type === 'door' && x.area === 'town' && x.house === undefined && !x.renov).sort(() => Math.random() - .5);
      const pts = []; for (const d of doors) { if (pts.length >= D.TEMPLEQ.almsStops) break; if (pts.every(p => Math.hypot(p[0] - d.x, p[1] - d.y) > 12)) pts.push([d.x, d.y + 1.2, d.label]); }
      a.alms = { pts, got: pts.map(() => 0), t0: now() }; a.almsDay = D.dayAt(now()); markMe(a);
      return toast(a, `🙏 ออกบิณฑบาต ${pts.length} จุด เดินตามลูกศรได้เลย ครบแล้วกลับมาที่โบสถ์`, '🙏');
    }
    case 'siamsi.shake': {
      if (!cd(a, 'siamsi', 20000)) return;
      if (!pay(a, 10)) return;
      const n = rint(1, 28), f = D.FORTUNES[(n * 7 + D.dayAt(now())) % D.FORTUNES.length];
      joy(a, 2); markMe(a); nxEv(a, 'siamsi');
      return send(a, { t: 'siamsi', n, text: f, luck: ['ดีมาก', 'ดี', 'ปานกลาง', 'ดีมาก', 'ดี'][n % 5] });
    }
    case 'wbell.ring': {
      if (!cd(a, 'bell', 3000, true)) return;
      for (const o of online.values()) if (o.ws && areaId(o) === 'temple') send(o, { t: 'tfx', kind: 'bell', x: s.x, y: s.y - 2.2, by: a.id });
      if (cd(a, 'bellJoy', 60000, true)) { joy(a, 2); markMe(a); }
      return;
    }
    case 'pshop.buy': case 'sweets.buy': {
      const id = m.item, it = D.ITEMS[id]; if (!it || !(s.items || (s.type === 'sweets' ? D.SWEETS : D.PSHOP).items).includes(id)) return;
      const q = clamp(Math.floor(+m.qty) || 1, 1, 20), unit = Math.ceil(it.base * D.PSHOP.markup);
      if (!pay(a, unit * q)) return;
      addItem(a, id, q); markMe(a); quest(a, 'buy', q); joy(a, 1);
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} ${money(unit * q)} · ใส่กระเป๋าแล้ว (กดใช้ในกระเป๋า 🎒)`, it.icon);
    }
    case 'tshop.buy': {
      const id = m.item, it = D.ITEMS[id]; if (!it || !D.TSHOP.items.includes(id)) return;
      const q = clamp(Math.floor(+m.qty) || 1, 1, 20), unit = Math.ceil(it.base * D.TSHOP.markup);
      if (!pay(a, unit * q)) return;
      addItem(a, id, q); markMe(a); quest(a, 'buy', q);
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} ${money(unit * q)} · อนุโมทนาบุญ 🙏`, '🪔');
    }
    case 'house.buy': case 'house.rent': return toast(a, 'บ้านแจกฟรีแล้ว ดูบ้านของคุณได้ที่คุณจิ๋ม สำนักงานอสังหาฯ (ทางเข้าหมู่บ้าน) 🏡', '🏡', false);
    case 'house.sell': case 'estate.sell': {
      if (!a.hown) return toast(a, 'คุณยังไม่มีบ้าน', '🏠', false);
      if (m.a === 'sell' && s.type !== 'estate' && houses[s.house] !== a) return toast(a, 'นี่ไม่ใช่บ้านของคุณ', '🔒', false);
      // 💎 special pieces (diamonds, gifts, crafted, dungeon coins, auction) are not sold back: they move to storage (a.keep) for the next house
      const spec = k => { const f = D.FURNITURE[fbase(k)]; return !!f && (f.gem || f.gift || f.craft || f.dgc || D.AUC_LOTS.includes(fbase(k))); };
      const kept = (a.furniture || []).filter(k => spec(k) && !(a.keep || []).includes(k));
      const freeGf = k => a.yfree && (k === 'gfield' || k === 'gfield#2');
      const back = Math.round(FH.sellBack(a) + (a.furniture || []).reduce((t, k) => t + (spec(k) || freeGf(k) ? 0 : D.FURNITURE[fbase(k)]?.price || 0) * 0.4, 0) + (a.yz || []).reduce((t, z, n) => t + D.YARD.price[n] * 0.5, 0));
      if (a.house >= 0 && houses[a.house] === a) { const r = D.roomAt(a.x, a.y), y = D.areaAt(a.x, a.y); if (r?.house === a.house || y?.yard && y.house === a.house) teleport(a, D.GATES.housing_in.x, D.GATES.housing_in.y); houses[a.house] = null; }
      for (const id of a.aq || []) addItem(a, id, 1); a.aq = [];   // the fish come back to the bag
      if (kept.length) a.keep = [...(a.keep || []), ...kept];
      a.hown = null; a.house = -1; a.furniture = []; a.hlv = 0; a.fpos = {}; a.yz = []; a.ycrops = {}; a.money += back; markMe(a); wdAt = 0;
      return toast(a, `ขายบ้านคืนโครงการได้ ${money(back)}${kept.length ? ` · เฟอร์นิเจอร์พิเศษ ${kept.length} ชิ้น (💎/ของรางวัล/คราฟต์) เก็บไว้ให้ ย้ายไปบ้านใหม่ได้` : ''}`, '🏠');
    }
    case 'estate.buy': {                    // buy a home from the agent: a size and a look; it stands in the village whenever you are online
      const T = D.HOME_TIERS[0], st = 0;   // 🏡 everyone starts in the free cabin, then upgrades
      if (a.hown) return toast(a, 'คุณมีบ้านแล้ว (ต่อเติมชั้นและขยายสวนได้ที่บ้าน)', '🏠', false);
      if (!pay(a, T.price)) return;
      a.hown = { style: st, tier: 0, lv: 1, paid: T.price }; a.furniture = (a.furniture || []).filter(k => !D.FURNITURE[fbase(k)]?.field); a.fpos = {}; a.ycrops = {};
      a.hlv = T.floors; a.yz = [0, 2].slice(0, T.zones); a.yfree = 0; starterYard(a);
      plotGive(a, true); markMe(a); wdAt = 0; joy(a, 20);
      feed(`🏠 ${a.name} ซื้อ${T.name}หลังใหม่!`);
      send(a, { t: 'share', k: 'house', name: T.name });   // 📤 offer the share card
      return toast(a, `ยินดีด้วย! ได้${T.name}แล้ว 🎉 บ้านของคุณจะตั้งอยู่ในหมู่บ้านตอนที่คุณออนไลน์ · กด "🏠 ไปบ้านฉัน" กับคุณจิ๋มได้เลย`, '🏠');
    }
    case 'estate.upgrade': {                // 🏡 next home level: a bigger, finer house outside (each step costs more)
      if (!a.hown) return toast(a, 'รับบ้านกระท่อมฟรีกับคุณจิ๋มก่อนนะ', '🏠', false);
      return homeUp(a, 'lv', 0, true);
    }
    case 'estate.style': return toast(a, 'ตอนนี้เปลี่ยนเป็นระบบอัปเกรดบ้านแล้ว ดูได้ที่คุณจิ๋ม 🏡', '🏡', false);
    case 'estate.home': return a.hown ? goHome(a) : toast(a, 'คุณยังไม่มีบ้าน ซื้อกับคุณจิ๋มได้เลย', '🏠', false);
    case 'estate.visit': { const o = online.get(+m.id); if (!o || !o.hown) return toast(a, 'ไม่พบบ้านของคนนี้ตอนนี้', '🏘️', false); return goHome(a, o); }
    case 'house.list': case 'house.rentout': {
      return toast(a, 'ระบบประกาศขาย/ปล่อยเช่าบ้านปิดแล้ว ตอนนี้ทุกคนซื้อบ้านของตัวเองได้ที่คุณจิ๋ม', '🏡', false);
      const p = Math.max(0, Math.floor(+m.price) || 0);
      if (m.a === 'list') { a.houseSale = Math.min(p, D.HOUSE_PRICES[s.house] * 4); toast(a, p ? `ประกาศขายบ้าน ${money(a.houseSale)}` : 'ยกเลิกประกาศขายแล้ว', '🪧'); }
      else { a.houseRent = Math.min(p, D.HOUSE_RENT[s.house] * 4); toast(a, p ? `ปล่อยเช่า ${money(a.houseRent)}/วัน (ระหว่างมีผู้เช่า คุณนอนบ้านนี้ไม่ได้)` : 'ยกเลิกปล่อยเช่าแล้ว', '🔑'); }
      markMe(a); wdAt = 0; return;
    }
    case 'house.furnish': {
      if (houses[s.house] !== a) return toast(a, 'นี่ไม่ใช่บ้านของคุณ', '🔒', false);
      const f = D.FURNITURE[m.item]; if (!f || f.gift || f.craft || f.nosale) return;
      if (a.furniture.includes(m.item)) return toast(a, `มี${f.name}แล้ว`, 'ℹ️', false);
      if (!pay(a, f.price)) return;
      a.furniture = [...a.furniture, m.item]; markMe(a); wdAt = 0;
      return toast(a, `ซื้อ ${f.icon}${f.name} ความสบาย +${f.comfort} (รวม ${comfort(a)})`, f.icon);
    }
    case 'plantshop.seed': {                // 🌱 seed packets + 🪓🚿 the tools, into the bag
      const id = String(m.item || ''), pr = FARM.shopPrice(id, D.CROPS); if (!pr || !D.ITEMS[id]) return;
      const tool = Object.hasOwn(FARM.TOOL_PRICE, id); if (tool && a.inv?.[id] > 0) return toast(a, `มี${D.ITEMS[id].name}แล้ว`, 'ℹ️', false);
      const q = tool ? 1 : clamp(Math.floor(+m.qty) || 1, 1, 50);
      if (!pay(a, pr * q)) return;
      addItem(a, id, q); markMe(a);
      return toast(a, `ซื้อ ${D.ITEMS[id].icon}${D.ITEMS[id].name} x${q} แล้ว · อยู่ในกระเป๋า`, D.ITEMS[id].icon);
    }
    case 'furnshop.buy': case 'plantshop.buy': {                  // the furniture shop (and the plant nursery: garden pieces and potted plants only): delivered to your own house
      if (!a.hown) return toast(a, 'ต้องมีบ้านของตัวเองก่อน ซื้อบ้านได้ที่คุณจิ๋ม สำนักงานอสังหาฯ 🏡', '🛋️', false);
      if ((m.hfloor || m.hwall) && s.type === 'furnshop') {             // a floor or a wallpaper for the house: bought once, then chosen per storey in the home menu
        const fl = !!m.hfloor, id = String(m.hfloor || m.hwall), def = (fl ? D.HOME_FLOORS : D.HOME_WALLS)[id], key = fl ? 'hfl' : 'hwl';
        if (!def) return; if (!def.price || (a[key] || []).includes(id)) return toast(a, `มี${def.name}แล้ว`, 'ℹ️', false);
        if (!pay(a, def.price)) return;
        a[key] = [...(a[key] || []), id]; joy(a, 3); markMe(a);
        return toast(a, `ซื้อ${fl ? 'พื้น' : 'วอลเปเปอร์'} "${def.name}" แล้ว · เปลี่ยนได้ที่ 🛋️ จัดบ้าน › แท็บพื้น/ผนัง`, fl ? '🟫' : '🎨');
      }
      const f = D.FURNITURE[m.item]; if (!f || f.gift || f.craft) return;   // craft-only pieces come from the workshop
      if (f.nosale) return toast(a, 'แปลงผักเลิกขายแล้ว · ซื้อจอบที่ร้านต้นไม้ แล้วขุดดินในสวนเองได้เลย', '⛏️', false);
      if (s.type === 'plantshop' && f.cat !== 'garden' && !D.PLANT_INDOOR.includes(m.item)) return toast(a, 'ร้านต้นไม้ขายแต่ต้นไม้และของแต่งสวนนะ', '🌳', false);
      let key = m.item;
      if (f.multi) {                        // walls, doors, screens, garden pieces: buy as many as you need (up to 20 at a time)
        const max = f.max || FURN_MULTI_MAX, have = a.furniture.filter(k => fbase(k) === m.item).length, q = Math.min(clamp(Math.floor(+m.qty) || 1, 1, 20), max - have);
        if (q <= 0) return toast(a, `มี${f.name}ครบ ${max} ชิ้นแล้ว`, 'ℹ️', false);
        if (!pay(a, f.price * q)) return;
        const add = []; for (let n = 1, made = 0; made < q; n++) { const k = n === 1 ? m.item : `${m.item}#${n}`; if (!a.furniture.includes(k)) { add.push(k); made++; } }
        a.furniture = [...a.furniture, ...add]; joy(a, 1); markMe(a); wdAt = 0;
        return toast(a, `ซื้อ ${f.icon}${f.name} x${q} แล้ว (มี ${have + q} ชิ้น) · ส่งไปคลังบ้าน (ไม่อยู่ในกระเป๋า) วางได้ด้วยปุ่ม 🛋️ จัดบ้าน`, f.icon);
      } else if (a.furniture.includes(m.item)) return toast(a, `มี${f.name}แล้ว`, 'ℹ️', false);
      if (f.gem) { if (!godInf(a) && (a.gems || 0) < f.gem) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${f.gem} (มี 💎${a.gems || 0})`, '💎', false); if (!godInf(a)) a.gems -= f.gem; }
      else if (!pay(a, f.price)) return;
      a.furniture = [...a.furniture, key]; joy(a, 5); markMe(a); wdAt = 0;
      return toast(a, `ซื้อ ${f.icon}${f.name} ส่งไปที่บ้านเลขที่ ${a.house + 1} แล้ว · ความสบาย +${f.comfort} (รวม ${comfort(a)}) · จัดวางได้ด้วยปุ่ม 🛋️ จัดบ้าน`, f.icon);
    }
    case 'dealer.buy': case 'dealer.sell': {   // the car showroom
      const v = D.VEHICLES[m.v]; if (!v) return;
      const own = (a.vehicles || []).includes(m.v);
      if ((v.hidden || v.admin && !isAdmin(a)) && !own) return toast(a, 'รุ่นนี้เลิกขายแล้ว', '🚗', false);
      if (v.locked && !own && m.a === 'buy') return toast(a, '🔒 รุ่นนี้ยังไม่เปิดขาย รอติดตามเร็วๆ นี้', '🚁', false);
      if (m.a === 'sell') {
        if (!own || !cd(a, 'dealer', 500, true)) return; if (v.gem) return toast(a, 'รถพิเศษ (เพชร) ขายคืนไม่ได้', '💎', false);
        if (m.v === 'police' && a.policeCar) return toast(a, 'รถสายตรวจเป็นของสถานีตำรวจ (ยืมใช้) ขายไม่ได้', '🚓', false);
        if (m.v === 'delivery' && a.riderBike) return toast(a, 'รถคันนี้เป็นของศูนย์ไรเดอร์ (ยืมใช้) ขายไม่ได้', '🛵', false); const back = Math.round(v.price * .6);
        a.vehicles = a.vehicles.filter(x => x !== m.v); if (a.ride === m.v) a.ride = ''; a.money += back; markMe(a); sendRoster();
        return toast(a, `ขาย${v.name}ให้โชว์รูม ได้ ${money(back)} (60%)`, '💰');
      }
      if (own) return toast(a, `มี${v.name}แล้ว`, 'ℹ️', false);
      if (v.until && now() >= v.until) return toast(a, 'หมดเขตขายแล้ว (ของรุ่นจำกัด)', '🎄', false);
      if (v.until && s.type !== 'xmasshow') return toast(a, '🎄 ของรุ่นจำกัด ซื้อได้ที่มุมโชว์คริสต์มาสริมถนนลานจัตุรัส', '🎄', false);
      if (v.job && a.career !== v.job) return toast(a, `${v.name} ขายเฉพาะตำรวจ`, '🚓', false);
      if (v.license && !(a.licenses || []).includes(v.license)) return toast(a, 'ต้องมีใบขับขี่ก่อน สอบได้ที่โชว์รูมรถ 🪪', '🪪', false);
      if (v.gem && isAdmin(a)) { /* admins: unlimited diamonds */ }
      else if (v.gem) { if ((a.gems || 0) < v.gem) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${v.gem} (มี 💎${a.gems || 0})`, '💎', false); a.gems -= v.gem; }
      else if (!pay(a, v.price)) return;
      a.vehicles = [...(a.vehicles || []), m.v]; a.ride = m.v; eqSweep(a); joy(a, 15); a.mvb = moveCap(a); markMe(a); sendRoster();
      if (v.until) feed(`🎄 ${a.name} ได้${v.icon} ${v.name}แล้ว! ของรุ่นจำกัด ขายถึง 31 ธ.ค. เท่านั้น`);
      if (v.gem || v.price >= 250000) feed(`${v.gem ? '💎' : ''}${v.icon} ${a.name} ถอย${v.name}${v.gem ? ' รุ่นพิเศษ!' : 'ป้ายแดง!'}`);
      return toast(a, `ได้${v.name}แล้ว! กดปุ่ม ${v.icon} ขี่/ลงรถ ได้ทุกที่นอกอาคาร`, v.icon);
    }
    case 'yzone.unlock': {                    // home yard: open up one more zone of ground
      const i = s.idx; if (houses[i] !== a) return toast(a, 'เฉพาะเจ้าของบ้านเท่านั้นที่ขยายสวนได้', '🔒', false);
      return homeUp(a, 'zone', s.z, true);
    }
    case 'hstair.go': case 'hstair.build': {   // house floors: stairs up/down, and building the next floor
      const i = s.idx, o = houses[i], tn = tenants[i], master = isAdmin(a) && a.god?.doors;
      const to = s.down ? s.fl - 1 : s.fl + 1;
      if (m.a === 'build') {
        if (o !== a) return toast(a, 'ขยายบ้านได้เฉพาะเจ้าของบ้าน', '🔒', false);
        return homeUp(a, 'floor', 0, true);
      }
      if (!s.down) {
        if (!master && o !== a && !o) return toast(a, 'ขึ้นชั้นบนได้เฉพาะเจ้าของบ้านและเพื่อน', '🔒', false);
        if (!master && to > 1 + ((o && o.hlv) || 0)) return toast(a, o === a ? `ยังไม่มีชั้น ${to} — ต่อเติมได้ ${money(D.FLOOR_PRICE[to])}` : `บ้านหลังนี้ยังไม่มีชั้น ${to}`, '🏗️', false);
      }
      const r = D.floorRoom(i, to); if (!r) return;
      if (!cd(a, 'door', 800, true)) return;
      standUp(a);
      const st = D.STATIONS.find(x => x.type === 'hstair' && x.idx === i && x.fl === to && (s.down ? !x.down : x.down));
      return st ? teleport(a, st.x + (s.down ? (st.x < r.x + (r.fx || 0) + 7 ? 1.3 : -1.3) : -1.4), st.y - .1) : teleport(a, r.spawn.x, r.spawn.y);
    }
    case 'hbed.sleep': {
      const i = s.idx, sp = !!houses[i] && !tenants[i] && a.spouse?.login === lk(houses[i]), own = (houses[i] === a || sp) && !tenants[i], rent = tenants[i] === a;   // 💞 a spouse sleeps there like the owner
      if (!own && !rent) return toast(a, houses[i] === a ? 'บ้านนี้ปล่อยเช่าอยู่ คุณนอนไม่ได้' : 'นอนได้เฉพาะเจ้าของบ้านหรือผู้เช่า', '🔒', false);
      if (houses[i] && bedPos(houses[i]) === undefined) return toast(a, 'ยังไม่ได้วางเตียงในบ้าน วางเตียงก่อนถึงจะนอนได้ (🛋️ จัดบ้าน)', '🛏️', false);
      if (a.utilOff) return toast(a, 'ถูกตัดน้ำตัดไฟเพราะค้างค่าน้ำค่าไฟ! จ่ายบิลที่ธนาคารหรือในแอพมือถือก่อน', '🔌', false);
      if (!sleepCd(a)) return;
      const e = 50 + (own ? comfort(houses[i]) * 2 : 0);
      enLog(a, Math.min(eCap(a), a.energy + e) - a.energy, 'นอนที่บ้าน'); a.energy = Math.min(eCap(a), a.energy + e); a.health = Math.min(hCap(a), a.health + 5); sleepWell(a);
      a.usage = { sleep: (a.usage?.sleep || 0) + 1 }; joy(a, 6 + (own ? comfort(houses[i]) : 0));
      markMe(a);
      if (EER.at317(hourNow())) { const b = EER.busStop(D.STATIONS); if (b) { teleport(a, b.x, b.y + 1); return toast(a, EER.TXT.sleepwalk, '🚏'); } }   // 🌙 went to bed at 03:17: wakes up at the bus stop
      return toast(a, `นอนหลับสบาย พลังงาน +${e} หายง่วงแล้ว 😊`, '😴');
    }
  }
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
// ---- riders: "steal the customer" - an orange rival rider shows up in town; walk into them and it is a turn-based battle
const RB = require('./rbattle'), rbStats = RB.stats;
function rivalSpawn(a, force) {
  if (a.career !== 'rider' && !allJobs(a) || a.rb || a.rival || areaId(a) !== 'town') return false;
  const opts = reachFrom(a.x, a.y, 16, 45, 9); if (!opts.length) return false;
  const c = pick(opts), L = Math.max(1, lvl(a) + rint(-1, 1));
  a.rival = { x: c[0] + .5, y: c[1] + .5, until: now() + 180000, name: `ไรเดอร์ส้ม${pick(RB.NAMES)}`, lv: L, cust: pick(RB.CUST) };
  markMe(a); send(a, { t: 'rbfx', kind: 'spawn' });
  toast(a, `📣 ${a.rival.name} กำลังจะไปแย่งลูกค้า (${a.rival.cust}) ของคุณ! ตามไปขวางเลย (จุดสีส้มบนมินิแมพ)`, '🧡');
  return true;
}
function rivalTick(a, t) {
  if (a.career !== 'rider' && !allJobs(a)) { if (a.rival) { a.rival = null; markMe(a); } return; }
  if (a.career === 'rider' && !a.rival && !a.rb && t > (a.rivalNext || (a.rivalNext = t + rnd(45, 90) * 1000))) { a.rivalNext = t + rnd(100, 200) * 1000; rivalSpawn(a); }
  const r = a.rival; if (!r) return;
  if (t > r.until) { a.rival = null; markMe(a); return toast(a, `${r.name} แย่งลูกค้าไปส่งแล้ว... ช้าไปนิด`, '🧡', false); }
  if (areaId(a) === 'town' && Math.hypot(a.x - r.x, a.y - r.y) < 1.5) {          // caught up: battle!
    if (a.energy < 4 * D.ENERGY_MUL) { a.rival = null; markMe(a); return toast(a, `ทันตัว${r.name}แล้ว แต่หมดแรงจะแข่ง (ต้องมีพลังงาน ⚡) — มันแย่งลูกค้าไปแล้ว`, '😵', false); }
    spend(a, 4);
    const bike = a.ride && D.VEHICLES[a.ride] ? 3 : 0;
    a.rb = { foe: { ...RB.foe(r.lv), name: r.name }, me: { ...rbStats(lvl(a), bike), name: a.name, drinks: 2 }, cust: r.cust, turn: 0 }; a.rb.tell = RB.tell(a.rb);
    a.rival = null; markMe(a); send(a, { t: 'rb', start: 1, st: rbView(a) });
  }
}
const rbView = a => a.rb && { foe: a.rb.foe, me: a.rb.me, cust: a.rb.cust, tell: a.rb.tell };
function rbAct(a, m) {
  const b = a.rb; if (!b) return;
  const me = b.me, foe = b.foe;
  if (m.mv === 'run') { a.rb = null; joy(a, -2); markMe(a); return send(a, { t: 'rb', end: 'run', ev: [{ who: 'me', text: `${me.name} ยอมถอย... ${foe.name} แย่งลูกค้าไปได้` }] }); }
  const { ev, end } = RB.round(b, m.mv, Math.random, m.q);
  if (end) {
    const won = end === 'win'; a.rb = null;
    if (won) {
      const pay = Math.round(250 * jobPay(a) * (1 + boost(a, 'rider')));   // 5 ธ.ค.: flat base (was 120+40*lvl on top of jobPay: ~10k a win at Lv50)
      earn(a, pay); addXp(a, 1); stat(a, 'rbwin'); joy(a, 6);
      ev.push({ who: 'me', text: `${foe.name} หมดแรงใจ! ${b.cust} เลือกคุณ · ได้ค่าส่ง+ทิป ${money(pay)}`, win: 1 });
    } else { a.energy = Math.max(0, a.energy - 5); joy(a, -3); ev.push({ who: 'foe', text: `${me.name} หมดแรงใจ... ${foe.name} แย่งลูกค้าไปได้`, lose: 1 }); }
    markMe(a); return send(a, { t: 'rb', end: won ? 'win' : 'lose', ev, st: { foe, me } });
  }
  send(a, { t: 'rb', ev, st: rbView(a) });
}
// ---- the auction house (merchants): a lot comes up, you and three rival bidders each hand in one sealed bid (a guess of
// what it is worth); the highest bid wins and pays it. The house buys the lot back from the winner at its true value,
// so bidding under the true value is profit and bidding over it is a loss. An appraiser gives a rough range.
const WAUC = require('./wauc');
// 👥 the shared lot (user-set 17 Dec): a lot opened in the auction hall is shared by every merchant who opens a lot while
// it still has time; each keeps an own copy (same items, bots, true value) and the hall keeps everyone's sealed bids.
let aucHall = null;   // { id, lot, until, ppl: Set(names), bids: { name: { bid, at } } }
const hallOf = c => c && aucHall && c.hall === aucHall.id ? aucHall : null;
const hallMark = h => { for (const n of h.ppl) { const o = byName(n); if (o?.ws) markMe(o); } };
function aucStart(a, m = {}) {
  if (!need(a, 'merchant')) return;
  if (a.auc && a.auc.stage === 'bid') return;
  if ((a.aucNext || 0) > now()) return toast(a, 'ล็อตถัดไปกำลังขึ้นเวที รอแป๊บ', '⏳', false);
  if (WAUC.todayProfit(a, dayKey()) >= WAUC.DAY_CAP) return toast(a, `💰 วันนี้กำไรจากการประมูลครบ ${money(WAUC.DAY_CAP)} แล้ว พรุ่งนี้มาใหม่นะ`, '🔨', false);
  if (a.auc?.pend) aucClaim(a, 'cash');   // a won lot left unclaimed: sold back to the house
  const t = now(), secret = !!m.secret;
  if (secret && a.aucS === dayKey()) return toast(a, '🎯 ล็อตลับวันนี้เปิดไปแล้ว พรุ่งนี้มีใหม่', '🔨', false);
  if (!spend(a, 4)) return;
  if (secret) { a.aucS = dayKey(); a.auc = WAUC.lot(D.ITEMS, id => market[id]?.mult || 1, tier(a, 'merchant'), t, Math.random, true); markMe(a); return send(a, { t: 'afx', kind: 'gavel' }); }
  const h = aucHall && aucHall.until - t > 6000 ? aucHall : null;
  if (h && !h.ppl.has(a.name)) {   // join the lot already on the stage
    a.auc = { ...h.lot, bots: h.lot.bots.map(x => ({ ...x })), my: 0, hall: h.id }; h.ppl.add(a.name);
    hallMark(h); toast(a, `👥 เข้าร่วมล็อตเดียวกับพ่อค้าคนอื่น (${h.ppl.size} คน)`, '🔨');
  } else {
    a.auc = WAUC.lot(D.ITEMS, id => market[id]?.mult || 1, tier(a, 'merchant'), t);
    aucHall = { id: t + ':' + a.name, lot: { ...a.auc, bots: a.auc.bots.map(x => ({ ...x })) }, until: a.auc.until, ppl: new Set([a.name]), bids: {} }; a.auc.hall = aucHall.id;
    for (const o of online.values()) if (o !== a && o.career === 'merchant' && areaId(o) === 'r_warehouse' && !(o.auc && o.auc.stage === 'bid')) toast(o, `🔨 ${a.name} เปิดล็อตใหม่ · กด "เปิดล็อต" ภายใน ${Math.round((aucHall.until - t - 6000) / 1000)} วินาที เพื่อแข่งล็อตเดียวกัน`, '👥');
  }
  markMe(a); send(a, { t: 'afx', kind: 'gavel' });
}
function aucBid(a, m) {
  const c = a.auc; if (!c || c.stage !== 'bid' || now() > c.until) return;
  const v = Math.round(+m.amt || 0); if (!(v > 0)) return toast(a, 'ใส่ราคาที่จะประมูลก่อน', 'ℹ️', false);
  if (v > a.money) return toast(a, `เงินสดไม่พอ (มี ${money(a.money)})`, '💸', false);
  c.my = v; c.myAt = now(); markMe(a); send(a, { t: 'afx', kind: 'bid' });
  const h = hallOf(c); if (h) { h.bids[a.name] = { bid: v, at: c.myAt }; hallMark(h); }
}
// 📦 a won lot: sell it back to the house now (true value, inside the daily profit cap) or take the goods to sell to players
function aucClaim(a, how) {
  const c = a.auc; if (!c || !c.pend) return;
  c.pend = 0;
  if (how === 'items') {
    for (const [id, q] of Object.entries(c.items)) addItem(a, id, q);
    c.net = null; c.took = 1; toast(a, '📦 รับของเข้ากระเป๋าแล้ว · วางขายให้ผู้เล่นได้ที่แผงลอยหน้าน้ำพุหรือตลาดกลาง', '🛒');
  } else {
    const po = WAUC.payout(a, c, c.paid, dayKey()), net = po.net; earn(a, po.pay, true); c.net = net;
    if (po.capped) toast(a, `💰 กำไรวันนี้ครบ ${money(WAUC.DAY_CAP)} แล้ว รอบนี้ได้กำไรแค่ ${money(net)}`, '🔨', false);
    if (net > 0) joy(a, 3);
    toast(a, net >= 0 ? `💰 ขายคืนโรงประมูล ได้ ${money(po.pay)} · กำไร ${money(net)}` : `📉 ขายคืนได้ ${money(po.pay)} · ขาดทุน ${money(-net)}`, net >= 0 ? '💰' : '📉', net >= 0);
    if (c.secret && net >= 3000) feed(`🎯 พ่อค้า ${a.name} ทำกำไร ${money(net)} จากล็อตลับวันนี้ที่โรงประมูล!`);
  }
  markMe(a);
}
function aucTick(a, t) {
  const c = a.auc;
  if (c.pend && t - c.until > 120e3) return aucClaim(a, 'cash');   // nobody chose in 2 minutes: sold back to the house
  if (c.stage !== 'bid') return;
  for (const b of c.bots) if (!b.sent && t >= b.at) { b.sent = true; markMe(a); }
  if (t < c.until) return;
  const h = hallOf(c), others = h ? Object.entries(h.bids).map(([name, x]) => ({ name, bid: x.bid, at: x.at })) : [];
  const win = WAUC.close(c, a.name, others);
  a.aucNext = t + 2500;
  if (win.me && a.money < win.bid) {
    c.win = 'สละสิทธิ์ (เงินไม่พอ)'; toast(a, `🔨 เงินสดไม่พอจ่ายค่าประมูล ${money(win.bid)} — สละสิทธิ์รอบนี้`, '💸', false);
  } else if (win.me) {
    a.money -= win.bid; c.paid = win.bid; c.pend = 1;
    addXp(a, .6); quest(a, 'buy', 1); stat(a, 'wholesale', Object.values(c.items).reduce((x, y) => x + y, 0));
    toast(a, `🔨 ชนะประมูล! จ่าย ${money(win.bid)} · เลือก: ขายคืนโรงประมูล หรือรับของไปขายเอง`, '🔨');
  } else { if (c.my) addXp(a, .2); toast(a, `🔨 ${win.name} ชนะไปที่ ${money(win.bid)} (มูลค่าจริง ${money(c.real)})${c.my ? ' · ได้ EXP อาชีพจากการลงสนาม' : ''}`, '🔨', false); }   // 📈 a bid that lost still teaches a little
  send(a, { t: 'afx', kind: win.me ? 'win' : 'other' }); markMe(a);
}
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
// ---- job missions (server/missions.js): a short story per career played out in town, step by step
const TRASHRUN = require('./trashrun');
const ICUG = require('./icugame');   // 🏥 ICU CPR / surgery game
const MP = require('./misplay');   // 🎭 moods, warm and cold, company on the way, cargo
const MIS = require('./missions'), MISFUN = require('./misfun'), MISARC = require('./misstory');
const POSNET = require('./posnet'), posSt = POSNET.make();
// reachable town tiles from (x, y): [x, y, steps] with min..max steps of walking and at least minE straight-line distance
function reachFrom(x0, y0, min, max, minE = 0) {
  const openAround = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && D.blocked(x + dx + .5, y + dy + .5)) return false; return true; };
  const A = D.AREAS.find(r => r.id === 'town'), sx = Math.floor(x0), sy = Math.floor(y0), out = [];
  const dist = new Map([[sy * 4096 + sx, 0]]), q = [[sx, sy]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i], d = dist.get(y * 4096 + x);
    if (d >= min && d <= max && Math.hypot(x - sx, y - sy) >= minE && D.TILES[y][x] !== 'D' && !D.roomAt(x + .5, y + .5) && (min === 0 || openAround(x, y))) out.push([x, y, d]);   // 🐞 bug report 18 Dec: a patient sat in a gap between trees (hidden, player stuck) → mission spots only on open ground
    if (d >= max) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = ny * 4096 + nx;
      if (nx <= A.x || ny <= A.y || nx >= A.x + A.w - 1 || ny >= A.y + A.h - 1 || dist.has(k) || D.blocked(nx + .5, ny + .5)) continue;
      dist.set(k, d + 1); q.push([nx, ny]);
    }
  }
  return out;
}
const misLook = who => {
  const [kind, name] = who.includes(':') ? who.split(':') : ['m', who], h = [...name].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7);
  const hair = kind === 'o' ? 'silver' : ['brown', 'black', 'blonde', 'red', 'brown'][h % 5], shirt = D.SHIRTS[h % D.SHIRTS.length];
  return { name, g: kind === 'f' || (kind === 'o' && h % 2) || (kind === 'k' && h % 2) ? 'f' : 'm', lk: { hair, shirt, pants: ['gray', 'blue', 'black', 'brown'][(h >> 3) % 4] }, kid: kind === 'k', old: kind === 'o' };
};
let townReach = null;
function misPlace(where, prev) {
  if (where === 'here') return { x: prev.x, y: prev.y, d: 0 };
  if (where === 'far' || where === 'near') {
    const opts = where === 'far' ? reachFrom(prev.x, prev.y, 30, 90, 16) : reachFrom(prev.x, prev.y, 6, 18, 4);
    const c = opts.length ? pick(opts) : [Math.floor(prev.x), Math.floor(prev.y), 0];
    return { x: c[0] + .5, y: c[1] + .5, d: c[2] };
  }
  const st = ST[MIS.PLACES[where] || where]; if (!st) return { x: prev.x, y: prev.y, d: 0 };
  let x = st.x, y = st.y, bd = 1e9, nb = null;   // snap to the nearest tile you can really walk to (the ranch sits behind a fence)
  for (const [tx, ty] of (townReach ||= reachFrom(D.SPAWN.x, D.SPAWN.y, 0, 9999))) { const d = Math.hypot(tx + .5 - x, ty + .5 - y); if (d < bd) { bd = d; nb = [tx + .5, ty + .5]; } }
  if (nb && bd > 1) [x, y] = nb;
  return { x, y, d: Math.round(Math.hypot(x - prev.x, y - prev.y) * 1.4), label: st.label };
}
// build mission steps from raw step lists (see server/missions.js); returns { steps, est (s) }
function misSteps(raw, prev) {
  let est = 0; const steps = [];
  for (const r of raw) {
    const k = r[0], pl = misPlace(r[1], prev), st = { k, x: pl.x, y: pl.y };
    est += (pl.d || Math.hypot(pl.x - prev.x, pl.y - prev.y) * 1.4) / SPEED * 2.3;
    if (k === 'go') st.label = r[2];
    else if (k === 'find') { st.icon = r[2]; st.label = r[3]; st.hc = [Math.round(pl.x + rnd(-5, 5)), Math.round(pl.y + rnd(-5, 5)), 10]; est += 32; }
    else if (k === 'collect') {
      st.icon = r[3]; st.label = r[4]; const pool = reachFrom(pl.x, pl.y, 0, 10), items = [];
      for (let i = 0; i < 40 && items.length < r[2] && pool.length; i++) { const c = pick(pool); if (items.every(([x, y]) => Math.hypot(x - c[0] - .5, y - c[1] - .5) >= 2)) items.push([c[0] + .5, c[1] + .5, 0]); }
      st.items = items; st.hc = [Math.round(pl.x), Math.round(pl.y), 9]; est += items.length * 6;
    }
    else if (k === 'deliver') { st.who = misLook(r[2]); st.label = r[3]; }
    else if (k === 'work') { st.sec = r[2]; st.icon = r[3]; st.label = r[4]; st.prog = 0; est += r[2] * 1.3; }
    else if (k === 'chase') { st.animal = r[2]; st.label = r[3]; st.cx = pl.x; st.cy = pl.y; st.flee = 0; est += 40; }
    else if (k === 'escort') {
      st.who = misLook(r[3]); st.label = r[4]; const to = misPlace(r[2], pl); st.to = { x: to.x, y: to.y }; st.fx = pl.x; st.fy = pl.y; st.phase = 0;
      est += (to.d || Math.hypot(to.x - pl.x, to.y - pl.y) * 1.4) / 2.4 * 2 + 34; prev = to; steps.push(st); continue;
    }
    else if (k === 'talk') { st.who = misLook(r[2]); st.q = r[3]; const ord = r[4].map((_, i) => i).sort(() => Math.random() - .5); st.ans = ord.map(i => r[4][i]); st.right = ord.indexOf(r[5]); st.label = `คุยกับ${st.who.name}`; MP.talk(st, steps.some(s => s.k === 'talk') ? 1 : 2); est += 32; }   // answers in random order (the right one is written first)
    steps.push(st); prev = { x: st.x, y: st.y };
  }
  return { steps, est };
}
// def = [title, icon, story, raw] to play a set mission (exam, story episode) instead of a random one
const misDesk = a => { const l = MIS.M[a.career]; if (!l || a.mis) return null; if (a.misO?.car !== a.career) a.misO = { car: a.career, L: MISOFF.offers(l, a.misRecent) }; return a.misO.L; };   // 📋 the three on the desk (server/misoffer.js; not saved)
function misBuild(a, car, force, def) {
  const list = MIS.M[car]; if (!list) return null;
  let idx = -1;
  if (!def) {
    a.misRecent = (a.misRecent || []).filter(i => i < list.length);
    do idx = rint(0, list.length - 1); while (a.misRecent.includes(idx) && a.misRecent.length < list.length - 1);
    if (force != null && list[force]) idx = force;                    // picked at the desk (admins: any)
    a.misRecent = [...a.misRecent, idx].slice(-6);
  }
  const [title, icon, story, raw] = def || list[idx];
  const out = D.roomAt(a.x, a.y)?.outside; let prev = out ? { x: out.x, y: out.y } : { x: a.x, y: a.y };
  if (D.areaAt(prev.x, prev.y)?.id === 'temple' && ST.gate_temple) prev = { x: ST.gate_temple.x, y: ST.gate_temple.y };   // plan the town steps from the temple gate
  const { steps, est } = misSteps(raw, prev), tw = now() - (a.twAt || 0) > 20 * 60e3 && MISFUN.twistRoll();   // 🔀 at most one surprise in 20 min
  if (tw) a.twAt = now();
  if (tw && steps.length) { const j = rint(1, steps.length), p = steps[j - 1]; steps.splice(j, 0, { k: 'twist', x: p.to?.x ?? p.x, y: p.to?.y ?? p.y, tw: tw[0], icon: tw[1], label: `🔀 ${tw[2]}` }); }   // 🔀 a surprise mid-way
  const limit = Math.round(clamp(est + 40, 120, 720) * 1000), t = now();
  return { car, idx, title, icon, story, steps, i: 0, t0: t, limit, until: t + limit, trail: [], mtAt: 0, acc: [], wrong: 0, pen: 0, bonus: 0 };
}
function icuCase(a, def, pay) {   // bed steps: the doctor stands beside the ICU bed, the patient lies on it
  const R = D.AREAS.find(r => r.id === 'r_hospital'), P = { cab: [1.6, 3.9], fridge: [5.6, 3.8], xray: [14.2, 4.6], iv: [13.6, 6.6], desk: [3.5, 3.6], monitor: [12.25, 4.0] };
  const at = w => { if (w === 'bed') return [ST.icu.x + 1.1, ST.icu.y - .3]; const [x, y] = P[w]; const n = D.blocked(R.x + x, R.y + y) ? standNear('r_hospital', R.x + x, R.y + y) : [R.x + x, R.y + y]; return n; };
  const [title, icon, story, raw] = def, steps = raw.map(r => { const [x, y] = at(r[1]); return r[0] === 'go' ? { k: 'go', x, y, label: r[2], area: 'r_hospital' } : { k: 'work', x, y, sec: r[2], icon: r[3], label: r[4], prog: 0, area: 'r_hospital', ...(r[1] === 'bed' ? { bed: 1 } : {}) }; });
  const limit = Math.round((25 + steps.reduce((s0, st) => s0 + (st.sec || 0) + 6, 0)) * 1.45 * 1000), t = now();
  const who = ICUG.patient(def, pick);
  return { kind: 'icu', car: 'doctor', idx: -1, title, icon, who, story: `${who} · ${story}`, steps, i: 0, t0: t, limit, until: t + limit, trail: [], mtAt: 0, payFixed: Math.round(pay) };
}
function misView(a) {
  const m = a.mis; if (!m) return null;
  const c = m.steps[m.i];
  const cur = c && { tw: c.k === 'twist' ? MISFUN.TWISTS.find(w => w[0] === c.tw)?.[3].map(x => x[0]) : undefined, area: c.area || 'town', k: c.k, x: c.x, y: c.y, label: c.label, icon: c.icon, who: c.who, items: c.items, sec: c.sec, prog: c.prog, hc: c.hc, animal: c.animal, to: c.to, phase: c.phase, fx: c.fx, fy: c.fy, cx: c.cx, cy: c.cy, co: c.co, fk: c.fk, ft: c.ft, cg: c.cg ? { k: c.cg.k, v: Math.round(c.cg.v), eyes: c.cg.eyes } : undefined };
  return { exam: m.exam || 0, arc: m.arc || 0, kind: m.kind || '', who: m.kind === 'icu' ? m.who : undefined, title: m.title, icon: m.icon, story: m.story, i: m.i, until: m.until, t0: m.t0, steps: m.steps.map((s, j) => ({ k: s.k, label: s.label, done: j < m.i })), cur };
}
const ecoMis = (a, m, ...r) => { if (!isAdmin(a)) ECO.mission(ecoDay(), m.car, ...r); };   // 📊 how missions end (server/ecostat.js)
function misNext(a) {
  const m = a.mis; m.i++;
  if (m.i < m.steps.length) { FX0(a, 'step'); markMe(a); return; }
  const t = now(), min = (t - m.t0) / 60000, early = t - m.t0 < m.limit * .5;
  const pay0 = m.payFixed ? Math.round(m.payFixed * 1.4 * (early ? 1.25 : 1) * jobPay(a) * (1 + boost(a, m.car))) : Math.round((115 + 75 * Math.min(min, m.limit / 60000 * .5)) * (MIS.PAY[m.car] || 1) * (early ? 1.25 : 1) * jobPay(a) * (1 + boost(a, m.car)));
  const sn = MISFUN.stars({ frac: (t - m.t0) / m.limit, acc: m.acc, wrong: m.wrong, pen: m.pen }), fans = a.misFan?.[m.car] || 0;   // ⭐ 1–3 stars, tips, regulars
  const pay1 = Math.round(pay0 * Math.max(.5, 1 + (m.bonus || 0)) * (m.arc ? 1.5 : m.exam ? 1.3 : 1)), tipv = MISFUN.tip(pay1, sn, fans), pay = pay1 + tipv;
  if (sn === 3 && !m.kind) { a.misFan = { ...a.misFan, [m.car]: fans + 1 }; const ft = MISFUN.fanTitle(fans + 1); if (ft && ft !== MISFUN.fanTitle(fans)) feed(`⭐ ${a.name} ${ft}แล้ว! (${G_CAR_NAME(m.car)})`); }
  a.mis = null; if (m.kind === 'icu') { a.icuNext = t + D.ICU.next; a.misNext = Math.max(a.misNext || 0, t + 18000); quest(a, 'treat'); stat(a, 'treated'); feed(`🚑 หมอ${a.name} ช่วยชีวิตคนไข้ในเคส "${m.title}" สำเร็จ`); } else { a.misNext = t + 18000; if (m.car === 'doctor') a.icuNext = Math.max(a.icuNext || 0, t + 18000); quest(a, 'job_' + m.car); stat(a, 'jobmis'); if (m.car === 'detective') a.cases = [...(a.cases || []), { t: m.title, i: m.icon, d: t, c: m.steps.filter(s => s.k === 'talk' || s.k === 'find').map(s => s.label).slice(0, 4) }].slice(-40); }   /* 🕵️ the case notebook */ earn(a, pay); addXp(a, JX.misXp(m.car), m.car); stat(a, 'missions'); joy(a, 6); markMe(a);   // save-ok: the finished mission clears itself
  ecoMis(a, m, 'ok', min, (t - m.t0) / m.limit, a.lastDed?.gross ?? pay, sn);   // 📊
  const dd = a.lastDed || { tax: 0, loan: 0, net: pay }, ded = [dd.tax ? `ภาษี ${money(dd.tax)}` : '', dd.loan ? `ผ่อนกู้ ${money(dd.loan)}` : ''].filter(Boolean).join(' · ');
  send(a, { t: 'mstar', icu: m.kind === 'icu' ? m.who || 1 : 0, title: m.title, icon: m.icon, pay: dd.gross ?? pay, net: ded ? dd.net : 0, ded, cap: dd.cap < 1 ? [dd.cap < .5 ? 5 : 3, Math.round(dd.cap * 100)] : 0, early, n: sn, tip: tipv, fans: sn === 3 && !m.kind ? fans + 1 : 0,
    why: MISFUN.starWhy({ frac: (t - m.t0) / m.limit, acc: m.acc, wrong: m.wrong, pen: m.pen, skip: m.skip }) });   // 💰 everything about the pay is on this one card (it was a long notice beside a card with only stars)
  if (m.exam) {   // 🎖️ promotion exam: 2+ stars to pass
    if (sn >= 2) { a.rkOk = { ...a.rkOk, [m.car]: m.exam }; const nt = RANK.titleOf(m.car, m.exam); feed(`🎖️ ${a.name} สอบผ่าน เลื่อนขั้นเป็น${nt}!`); toast(a, `🎖️ สอบผ่าน! เลื่อนขั้นเป็น${nt}${RANK.NO_SALARY.has(m.car) ? '' : ` เงินเดือนฐานเป็น ${RANK.RANKS[m.exam][2].toLocaleString()} LC/วัน`}`, '🎖️'); send(a, { t: 'mfx', kind: 'promo' }); }
    else toast(a, '😢 สอบเลื่อนขั้นไม่ผ่าน (ต้องได้ 2 ดาวขึ้นไป) ลองสอบใหม่ได้ที่ NPC อาชีพ', '🎖️', false);
  }
  if (m.arc) { a.arcEp = { ...a.arcEp, [m.car]: Math.max(a.arcEp?.[m.car] || 0, m.arc) }; if (m.arc >= 3) feed(`📖 ${a.name} เล่นเนื้อเรื่องอาชีพ${G_CAR_NAME(m.car)}จบครบ 3 ตอนแล้ว!`); }
}
const G_CAR_NAME = c => D.CAREERS?.[c]?.name || c;
const FX0 = (a, kind) => send(a, { t: 'mfx', kind });
// ⭐ stars on the way to g: they lie in c.co, what they bring adds up in m.stars -> how much more just now
function starWalk(a, c, m, g) {
  if (!c.co) { const A = D.AREAS.find(r => r.id === 'town'); c.co = CHASE.stars(a, g, (x, y) => x > A.x && y > A.y && x < A.x + A.w - 1 && y < A.y + A.h - 1 && !D.blocked(x + .5, y + .5), (x, y) => D.TILES[y][x] === 'D'); if (c.co.length) markMe(a); }
  const n = CHASE.pick(c.co, a); if (!n) return 0;
  const e = CHASE.pay(m.stars || 0, n); m.stars = (m.stars || 0) + e; send(a, { t: 'mfx', kind: 'star', x: a.x, y: a.y, p: Math.round(m.stars * 100), full: e < .001 ? 1 : 0 }); markMe(a); return e;
}
// 🎭 a mission's talk: the page gets the mood, then the question (rules: server/misplay.js)
const misSay = (a, c) => send(a, { t: 'mq', who: c.who, q: c.q, ans: c.ans, md: c.md ? { v: c.md.v, d: c.md.d, say: c.md.say, e: c.md.e, cue: c.md.cue, act: c.md.n > 0 ? MP.ACT : undefined } : undefined });
const misSpot = (x, y) => { const L = reachFrom(x, y, 3, 7, 3).filter(p => MP.clear(x, y, p[0] + .5, p[1] + .5, chaseOk)); if (!L.length) return null; const p = pick(L); return [p[0] + .5, p[1] + .5]; };
const misUp = (a, s, up, good = 1) => send(a, { t: 'mfx', kind: 'play', x: a.x, y: a.y, s, p: Math.round((up || 0) * 100), good });
function misTick(a, t, dt) {
  const m = a.mis, c = m.steps[m.i];
  if (t > m.until) ecoMis(a, m, 'late');   // 📊
  if (t > m.until) { a.mis = null; if (m.kind === 'icu') a.icuNext = t + D.ICU.next; else a.misNext = t + 36000; joy(a, -3); markMe(a); return toast(a, `⏰ หมดเวลา! ภารกิจ "${m.title}" ล้มเหลว`, '😢', false); }
  if (c && MIS.insideTarget(c, D.roomAt(a.x, a.y)?.outside)) return misNext(a);   // already inside that building
  if (!c || areaId(a) !== (c.area || 'town')) return;
  const d = Math.hypot(a.x - c.x, a.y - c.y);
  const last = m.trail[m.trail.length - 1]; if (!last || Math.hypot(a.x - last[0], a.y - last[1]) > .35) { m.trail.push([a.x, a.y]); if (m.trail.length > 80) m.trail.shift(); }
  if (!c.area && c.k !== 'twist') {   // ⭐ stars on the way of a long walk
    const g = c.k === 'escort' ? { x: c.fx, y: c.fy } : c.k === 'chase' ? { x: c.cx, y: c.cy } : c;
    const e = starWalk(a, c, m, g); if (e) m.bonus = (m.bonus || 0) + e;
  }
  let live = false;
  switch (c.k) {
    case 'go': if (d < 1.6) misNext(a); return;
    case 'deliver': {   // 📦 fragile, hot or secret: server/misplay.js
      if (c.cg === undefined) { const k = MP.cargoOf(m.car, c.label, m.title); if (k && !(m.cgN >= 2)) { MP.load(c, a, k, chaseOk); if (c.cg) { m.cgN = (m.cgN || 0) + 1; toast(a, `${MP.CARGO[k][0]} ${MP.CARGO[k][1]}`, MP.CARGO[k][0]); markMe(a); } } else c.cg = null; }
      if (d < 1.6) { const h = MP.handOver(m, c); if (h) misUp(a, h.s === 2 ? 'ของสมบูรณ์!' : h.s ? 'พอรับได้' : 'ของเยินไปหน่อย', h.up, h.s); return misNext(a); }
      if (!c.cg) return; const e = MP.carry(c, a, dt, t, chaseOk); if (e) misUp(a, e === 'bump' ? 'กระแทก! เดินช้าลงหน่อย' : 'โดนเห็น! หลบเร็ว', 0, 0); live = true; break;
    }
    case 'find': {   // 🔍 warm and cold
      if (!c.fk) { MP.hide(c, a, reachFrom(c.x, c.y, 4, 14, 3).filter(p => Math.hypot(p[0] + .5 - c.hc[0], p[1] + .5 - c.hc[1]) < c.hc[2] - 1), chaseOk); markMe(a); }
      if (d < 1.4) { misUp(a, 'เจอแล้ว!', c.fk.some(f => f[2]) ? 0 : MP.add(m, .04)); return misNext(a); }
      const f = MP.seek(c, a); if (f) { m.until -= 5000; misUp(a, f, 0, 0); markMe(a); } return;
    }
    case 'twist': m.until += dt * 1000; if (c.sentAt && t - c.sentAt > 30000) { toast(a, '🔀 ปล่อยเหตุการณ์ผ่านไป ทำภารกิจต่อ', '🔀'); return misNext(a); }   // ignored for 30 s: no effect, go on
      if (!c.sentAt) { c.sentAt = t; const w = MISFUN.TWISTS.find(x => x[0] === c.tw); send(a, { t: 'mtw', icon: w[1], text: w[2], ch: w[3].map(x => x[0]) }); } return;   // 🔀 the clock waits for the choice
    case 'talk':
      if (d < 1.8 && !c.asked && t > (c.askAt || 0)) { c.asked = true; misSay(a, c); }
      if (d > 4) c.asked = false;
      return;
    case 'collect': {
      let got = false;
      for (const it of c.items) if (!it[2] && Math.hypot(a.x - it[0], a.y - it[1]) < 1.2) { it[2] = 1; got = true; }
      if (got) { FX0(a, 'pick'); if (c.items.every(it => it[2])) misNext(a); else markMe(a); }
      return;
    }
    case 'work':
      if (m.kind === 'icu' && !c.gdone && d < 1.9 && ICUG.kindFor(c) && (!c.bed || Math.hypot(a.x - ST.icu.x, a.y - ST.icu.y) < 2.1)) { if (!m.game) { m.game = ICUG.make(ICUG.kindFor(c), lvl(a, 'doctor'), m.who || 'คนไข้'); markMe(a); } break; }   // 🏥 hands-on: the clock runs, the bar waits for the game
      if (d < 1.9 && !a.down && !MISBOOST.held(m.mini, m.i, t)) { c.prog = Math.min(c.sec, c.prog + dt * GR.speed(GR.level(a, m.car))); live = true; if (c.prog >= c.sec) { MISFUN.stood(m, c); return misNext(a); } }
      break;
    case 'chase': {
      const r = CHASE.flee(c, a, 'animal', dt, t, chaseOk); if (r === 'slip') FX0(a, 'slip');
      if (r === 'catch') { FX0(a, 'catch'); if (m.car === 'photographer') { phGot(a, PHOTO.CHASE[c.animal], 2); } return misNext(a); }
      live = true; break;
    }
    case 'escort': {
      if (c.phase === 0) { if (Math.hypot(a.x - c.fx, a.y - c.fy) < 1.6) { c.phase = 1; m.trail = [[a.x, a.y]]; markMe(a); } live = true; break; }
      { const w = MP.walk(c, a, dt, t, misSpot);   // 👫 a balloon, sore legs, a turning world: server/misplay.js
        if (w === 'good' || w === 'late') { m.trail = [[a.x, a.y]]; misUp(a, MP.EV[c.last].ok, w === 'good' ? MP.add(m, .04) : 0); } if (w === 'start') FX0(a, 'step'); if (w) { live = true; break; } }
      const fd = Math.hypot(a.x - c.fx, a.y - c.fy); c.wait = fd > 9;
      if (fd > 1.4) {                         // follow your footsteps (never through walls); far behind = still walks on (used to stand frozen: "ยายค้าง")
        while (m.trail.length > 1 && Math.hypot(m.trail[0][0] - c.fx, m.trail[0][1] - c.fy) < .3) m.trail.shift();
        // cut corners: head for the newest footstep in clear view, so backtracking / overshooting the customer does not make them walk the detour too
        const clear = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .3); for (let i = 1; i <= n; i++) if (D.blocked(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; };
        if (t > (c.losAt || 0)) { c.losAt = t + 400; for (let j = m.trail.length - 1; j > 0; j--) if (Math.hypot(m.trail[j][0] - c.fx, m.trail[j][1] - c.fy) < 12 && clear(c.fx, c.fy, m.trail[j][0], m.trail[j][1])) { m.trail.splice(0, j); break; } }
        const tgt = m.trail[0] || [a.x, a.y];
        const dx = tgt[0] - c.fx, dy = tgt[1] - c.fy, l = Math.hypot(dx, dy) || 1, st = Math.min(l, 2.5 * dt);
        c.fx += dx / l * st; c.fy += dy / l * st;
      }
      if (Math.hypot(c.fx - c.to.x, c.fy - c.to.y) < 2.2) return misNext(a);
      live = true; break;
    }
  }
  if (live && t > m.mtAt) { m.mtAt = t + 200; send(a, { t: 'mt', k: c.k, prog: c.prog, cx: c.cx, cy: c.cy, st: c.st, ti: c.ti || 0, g: c.g || 0, fx: c.fx, fy: c.fy, wait: c.wait ? 1 : 0, phase: c.phase, ev: c.ev ? { k: c.ev.k, m: c.ev.m, p: +c.ev.p.toFixed(2), ...MP.EV[c.ev.k] } : undefined, cg: c.cg ? { v: Math.round(c.cg.v), w: +(c.cg.k === 'frag' ? c.cg.w / 100 : c.cg.w / MP.EYE.hold).toFixed(2) } : undefined }); }
}
// ---- 🕵️ detective: "who did it?" — a generated case in town. Suspects (townsfolk standing around town) differ in gender,
// shirt, hair and trouser colours you can see on them; clue spots each reveal one trait of the culprit; the culprit lies
// about where they were, and the CCTV clue shows that place was empty. Name the culprit on the case board.
const DETR = require('./detective'), DET = DETR.DET;
const MONK = require('./monk');   // 🙏 monk rules
const UT = require('./undertaker');   // ⚱️ cemetery rules   // 🕵️ case rules
function detView(a) {
  const c = a.case; if (!c) return null;
  return { title: c.title, icon: c.icon, t0: c.t0, until: c.until, scene: c.scene,
    sus: c.sus.map(q => ({ name: q.name, g: q.g, lk: q.lk, x: q.x, y: q.y, desc: q.desc, said: q.said || '', sign: q.sign || '' })),
    clues: c.clues.map(q => ({ x: q.x, y: q.y, icon: q.icon, found: !!q.found, text: q.found ? q.text : '' })), hr: c.hr || 0, lv: c.lv || 1 };
}
function detBuild(a) {
  return DETR.build({ L: lvl(a), stOf: at => ST[at] || ST.square, reachFrom, blocked: (x, y, r) => D.blocked(x, y, r), now });
}
// ---- 🔐 Shadow Letters (rules: server/shadow.js): a per-player case: decode the place, see raw evidence there, conclude who / why / how
function shadowAct(a, m) {
  const t = now(), S = a.sh || (a.sh = { wrongs: 0, goat: '', n: 0, next: 0 }), god = isAdmin(a) && a.god?.nocd;
  if (m.op === 'start') {
    if (S.cur) return toast(a, 'จดหมายฉบับเดิมยังไขไม่จบ', '🔐', false);
    const st = ST.staff_detective; if (!st || areaId(a) !== st.area || Math.hypot(a.x - st.x, a.y - st.y) > 4) return toast(a, 'รับจดหมายได้ที่ผู้กองเดชในหอสมุดเมือง', '🕵️', false);
    if (S.next > t && !god) return toast(a, `เงายังเงียบอยู่... จดหมายฉบับต่อไปมาในอีก ${Math.ceil((S.next - t) / 60e3)} นาที`, '🌑', false);
    if (a.down || !spend(a, SHD.EN)) return;
    S.cur = SHD.makeCase(S.wrongs, S.goat); S.until = t + SHD.LIMIT; markMe(a);
    return toast(a, '📬 จดหมายจากเงามาถึงแล้ว! ถอดรหัสให้ได้ว่ามันจะไปที่ไหน (10 นาที)', '🔐');
  }
  const c = S.cur; if (!c) return;
  const close = (msg, ic, ok) => { S.cur = null; S.next = t + SHD.CD; markMe(a); return toast(a, msg, ic, ok); };
  if (m.op === 'quit') return close('ทิ้งจดหมายของเงาแล้ว', 'ℹ️', false);
  if (t > S.until) { S.wrongs++; S.goat = ''; return close('⏰ ช้าไป! เงาลงมือเสร็จแล้วหายตัวไป', '🌑', false); }
  if (m.op === 'guess') {
    if (c.decoded) return; if (c.lockUntil > t) return toast(a, 'สมองตื้อ... รอสักครู่ค่อยเดาใหม่', '🧠', false);
    if (!SHD.guess(c, m.name)) { c.lockUntil = t + SHD.LOCK; markMe(a); return toast(a, '❌ ไม่ใช่ที่นั่น · ลองดูรูปคำอีกที (รอ 30 วินาที)', '🔐', false); }
    c.decoded = true; markMe(a); return toast(a, `💡 ถอดได้แล้ว! "${c.place}" · รีบไปที่นั่นก่อนเงาจะหนี`, '🔐');
  }
  if (m.op === 'look') {
    const s = ST[c.st]; if (!c.decoded || c.seen || !s) return;
    if (areaId(a) !== s.area || Math.hypot(a.x - s.x, a.y - s.y) > 4) return toast(a, areaId(a) === s.area ? `ยังไม่ถึงที่เกิดเหตุ อีก ${Math.round(Math.hypot(a.x - s.x, a.y - s.y))} เมตร` : `ที่เกิดเหตุอยู่ที่${c.place}ในเมือง`, '🏃', false);
    c.seen = true; FX0(a, 'pick'); markMe(a); return toast(a, '🔎 ถึงที่เกิดเหตุ! จดหลักฐานลงสมุดแล้ว · สรุปคดีได้เลย', '🔎');
  }
  if (m.op === 'solve') {
    if (!c.seen) return; const ans = { who: +m.who, why: +m.why, how: +m.how, pins: m.pins };
    if (!SHD.filed(ans) || !c.sus[ans.who]) return toast(a, 'ทุกช่องต้องเลือกคำตอบและปักหลักฐานอย่างน้อย 1 ชิ้น', '🧠', false);
    const j = SHD.judge(c, ans), pay = Math.round(j.pay * SHD.payMul(S.wrongs, a.career === 'detective'));
    S.n++; if (j.all) S.wrongs = 0, S.goat = ''; else S.wrongs++, S.goat = j.goat;
    if (pay) earn(a, pay); if (a.career === 'detective') addXp(a, 1 + j.n); joy(a, j.all ? 10 : 2);
    if (j.all) feed(`🔐 ${a.name} ไขจดหมายของเงาได้ทั้งหมด! (${c.place})`);
    S.cur = null; S.next = t + SHD.CD; markMe(a);
    return send(a, { t: 'caseend', icon: '🔐', title: `จดหมายจากเงา · ${c.loot}หายจาก${c.place}`, ok: j.all, pay, rows: SHD.solution(c, ans), note: j.all ? '' : `${j.goat ? `${j.goat}ถูกจับแทนคนร้ายตัวจริง · ` : ''}เงาจำได้ จดหมายฉบับหน้าจะยากขึ้น แต่ค่าจ้างสูงขึ้น` });   // the answers, with the evidence that showed them
  }
}
// ---- ⚱️ undertaker cemetery (rules: server/undertaker.js). Positions in a.ut are tile offsets from the cemetery corner.
const utC = () => { const s = ST.cemetery; return s ? { x: s.x - 8, y: s.y - 24.5 } : { x: 0, y: 0 }; };
function untilHour(h) { const t0 = now(); let t = t0; for (let i = 0; i < 400 && Math.floor(D.hourAt(t)) !== h; i++) t += 10e3; return t === t0 ? t0 + D.DAY_MS : t; }   // next game time the clock reads hour h
function utState(a) {
  const u = a.ut || (a.ut = UT.fresh()), t = now(), night = UT.isSpiritHour(hourNow());
  UT.dayDecay(u, dayKey());
  if (!night && (!u.day || u.day.until < t)) u.day = UT.makeDay(untilHour(18));
  if (night && (!u.night || u.night.until < t)) { u.night = UT.makeNight(untilHour(5), u.peace); u.q = null; }   // a new night: new spirits (yesterday's request fades)
  if (!night) u.lamp = 0;
  return u;
}
function utView(a) {
  if (a.career !== 'undertaker') return null;
  const u = utState(a), c = utC(), night = UT.isSpiritHour(hourNow()), q = u.q;
  return { peace: u.peace, lamp: u.lamp, n: u.n, c: [c.x, c.y], night: night ? 1 : 0,
    ch: !night && u.day ? u.day.ch.map(h => ({ k: h.k, x: h.x, y: h.y, done: h.done })) : [],
    f: night && u.lamp && u.night ? u.night.f.map(q => ({ id: q.id, x: q.x, y: q.y, got: q.got })) : [],
    s: night && u.lamp && u.night ? u.night.s.map(q => ({ x: q.x, y: q.y, name: q.name, rare: q.rare, gone: q.gone })) : [],
    q: q ? { k: q.k, item: q.item || '', st: q.st || '', ask: q.ask, stage: q.stage, si: q.si, name: q.name, monk: q.monkN || '', ...(q.k === 'find' ? { x: q.x, y: q.y, thing: q.thing, icon: q.icon } : {}) } : null };
}
const utNear = (a, x, y, r) => { const c = utC(); return areaId(a) === 'temple' && Math.hypot(a.x - (c.x + x), a.y - (c.y + y)) <= r; };
function utAct(a, m) {
  if (!cd(a, 'ut', 350, true)) return;
  if (m.op === 'join') {   // 🙏 a monk joins an undertaker's send-off rite
    if (a.career !== 'monk') return toast(a, 'ร่วมพิธีส่งวิญญาณได้เฉพาะพระ', '🙏', false);
    const o = [...online.values()].find(x => x.id === m.id), q = o?.ut?.q, sp = q && o.ut.night?.s[q.si];
    if (!sp || q.stage !== 'ready' || !utNear(a, sp.x, sp.y, UT.COOP_R)) return toast(a, 'เดินเข้าไปใกล้จุดทำพิธีก่อน (ไม่เกิน 4 ช่อง)', '🙏', false);
    q.monk = a.id; q.monkN = a.name; markMe(o); sendRoster();
    toast(o, `🙏 ${a.name} มาร่วมพิธีส่งวิญญาณ · รางวัล ×${UT.COOP}`, '🙏'); return toast(a, `🙏 ร่วมพิธีกับ${o.name}แล้ว · รอจุดโคมส่งวิญญาณ`, '🙏');
  }
  if (a.career !== 'undertaker') return toast(a, 'ต้องเป็นสัปเหร่อก่อน', '⚱️', false);
  const u = utState(a), t = now(), night = UT.isSpiritHour(hourNow()), q = u.q;
  if (m.op === 'view') return markMe(a);
  if (m.op === 'chore') {
    const h = u.day?.ch[+m.i]; if (night || !h || h.done) return; if (!utNear(a, h.x, h.y, 2.2)) return;
    if (a.down || !spend(a, 2)) return;
    const C = UT.CHORES.find(x => x.k === h.k); h.done = 1; UT.addPeace(u, UT.CHORE.peace); earn(a, Math.round(UT.CHORE.pay * jobPay(a))); addXp(a, UT.CHORE.xp); FX0(a, 'pick'); markMe(a);
    return toast(a, `${C.icon} ${C.done} · ความสงบ +${UT.CHORE.peace}`, '⚱️');
  }
  if (m.op === 'lamp') {
    if (!night) return toast(a, 'ตะเกียงวิญญาณใช้ได้ตอนกลางคืน 18:00–05:00', '🏮', false);
    u.lamp = u.lamp ? 0 : 1; markMe(a); return toast(a, u.lamp ? '🏮 จุดตะเกียงวิญญาณแล้ว · มองเห็นของกลางคืนและดวงวิญญาณในลานสุสาน' : 'ดับตะเกียงแล้ว', '🏮');
  }
  if (!night || !u.lamp || !u.night) return;
  if (m.op === 'forage') {
    const f = u.night.f[+m.i]; if (!f || f.got || !utNear(a, f.x, f.y, 2.2)) return;
    f.got = 1; addItem(a, f.id, 1); FX0(a, 'pick'); markMe(a); return toast(a, `✨ เก็บ${D.ITEMS[f.id].name}`, D.ITEMS[f.id].icon);
  }
  if (m.op === 'talk') {
    const i = +m.i, sp = u.night.s[i]; if (!sp || sp.gone || !utNear(a, sp.x, sp.y, 2.4)) return;
    if (q && q.si !== i) return send(a, { t: 'utsay', name: sp.name, say: 'ดูเหมือนคุณกำลังช่วยดวงวิญญาณดวงอื่นอยู่นะ... ไว้ค่อยมาคุยกันใหม่' });
    if (!q) { u.q = { ...UT.request(sp, [...u.night.f.filter(f => !f.got), ...u.night.s]), si: i, name: sp.name }; markMe(a); return send(a, { t: 'utsay', name: sp.name, say: u.q.ask }); }
    if (q.stage === 'go' && q.k === 'bring') {
      if (!(a.inv[q.item] > 0)) return send(a, { t: 'utsay', name: sp.name, say: `${q.ask} (ยังไม่มี${D.ITEMS[q.item].name}ในกระเป๋า)` });
      addItem(a, q.item, -1); q.stage = 'ready'; markMe(a); sendRoster();
    }
    if (q.stage === 'ready') { a.utRise = t; return send(a, { t: 'utrite', name: sp.name, rare: sp.rare, mem: UT.memOf(q), bye: q.bye, ms: UT.RISE_MS, n: UT.STARS, gs: i }); }
    return send(a, { t: 'utsay', name: sp.name, say: q.ask });
  }
  if (m.op === 'tell') {
    const st = q && q.k === 'tell' && q.stage === 'go' && ST[q.st]; if (!st || areaId(a) !== st.area || dist(a, st) > 4) return;
    q.stage = 'ready'; markMe(a); sendRoster(); return toast(a, `${q.say} · กลับไปบอก${q.name}ที่ลานสุสาน`, '💌');
  }
  if (m.op === 'find') {   // the lost thing: close enough with the lantern on
    if (!q || q.k !== 'find' || q.stage !== 'go' || !utNear(a, q.x, q.y, UT.FIND_R + .7)) return;
    q.stage = 'ready'; FX0(a, 'pick'); markMe(a); sendRoster(); return toast(a, `${q.icon} เจอ${q.thing}แล้ว · เอากลับไปให้${q.name}`, q.icon);
  }
  if (m.op === 'rise') {
    const sp = q && q.stage === 'ready' && u.night.s[q.si]; if (!sp || !utNear(a, sp.x, sp.y, 3)) return;
    if (!a.utRise || t - a.utRise < UT.RISE_MS * .9) return; a.utRise = 0; const light = UT.rise(m.stars, m.mem);
    const mk = q.monk && [...online.values()].find(x => x.id === q.monk), coop = !!(mk && mk.career === 'monk' && utNear(mk, sp.x, sp.y, UT.COOP_R));
    const R = UT.reward(lvl(a), sp.rare, coop, light), pay = Math.round(R.money * jobPay(a));
    sp.gone = 1; u.q = null; u.n++; UT.addPeace(u, R.peace); earn(a, pay); addXp(a, R.xp); if (R.drop) addItem(a, R.drop, 1);
    stat(a, 'missions'); joy(a, 6); markMe(a); sendRoster();
    if (coop) { const M = UT.monkReward(UT.COOP); earn(mk, M.money); addVirtue(mk, M.virtue); markMe(mk); toast(mk, `🙏 ร่วมส่งวิญญาณ${sp.name}สำเร็จ · ปัจจัยบำรุงวัด ${money(M.money)} · ความดี +${M.virtue}`, '🙏'); }
    send(a, { t: 'utbye', name: sp.name, x: utC().x + sp.x, y: utC().y + sp.y, say: q.bye, rare: sp.rare });
    if (sp.rare) feed(`🏮 ${a.name} ส่งดวงวิญญาณหายาก${sp.name}ขึ้นฟ้าได้สำเร็จ`);
    return toast(a, `🏮 ส่ง${sp.name}ขึ้นฟ้าแล้ว · ${money(pay)} · EXP +${R.xp}${light >= .1 ? ` · แสงนำทาง +${Math.round(light * 30)}%` : ''}${coop ? ' (พระร่วมพิธี ×1.5)' : ''}${R.drop ? ` · ได้${D.ITEMS[R.drop].name}!` : ''}`, '🏮');
  }
}
function utCraft(a, id) {   // 🧿 night charms (any time, from the notebook)
  if (a.career !== 'undertaker') return; const c = UT.CHARMS[id]; if (!c) return;
  if (!UT.canCraft(a.inv, id)) return toast(a, 'วัตถุดิบยังไม่พอ', '🧿', false);
  for (const [k, n] of Object.entries(c.need)) addItem(a, k, -n); addItem(a, id, 1); markMe(a);
  return toast(a, `🧿 ทำ${D.ITEMS[id].name}สำเร็จ`, D.ITEMS[id].icon);
}
function detAct(a, m) {
  const t = now();
  if (m.op === 'start') {
    if (a.career !== 'detective') return toast(a, 'ต้องเป็นนักสืบเอกชนก่อน ถึงจะรับคดีได้', '🕵️', false);
    if (a.case) return toast(a, 'คุณมีคดีที่ยังไม่ปิดอยู่ ดูได้ที่กระดานสืบสวน', '🗂️', false);
    if (a.mis) return toast(a, 'ทำภารกิจที่ค้างอยู่ให้เสร็จก่อน', '📋', false);
    const st = ST.staff_detective; if (!st || areaId(a) !== st.area || Math.hypot(a.x - st.x, a.y - st.y) > 4) return toast(a, 'รับคดีได้ที่ผู้กองเดชในหอสมุดเมือง', '🕵️', false);
    if ((a.detNext || 0) > t && !(isAdmin(a) && a.god?.nocd)) return toast(a, `ผู้กองยังไม่มีคดีใหม่ รออีก ${Math.ceil((a.detNext - t) / 1000)} วินาที`, '⏳', false);
    if (a.down || !spend(a, 8)) return;
    a.case = detBuild(a); markMe(a);
    return toast(a, `${a.case.icon} คดีใหม่: ${a.case.title}! ผู้ต้องสงสัย ${a.case.sus.length} คนอยู่ในเมือง · เก็บเบาะแส ${a.case.clues.length} จุด สอบปากคำ แล้วชี้ตัวคนร้ายที่กระดานสืบสวน (7 นาที)`, '🕵️');
  }
  const c = a.case; if (!c) return;
  if (t > c.until) { a.case = null; a.detNext = t + DET.cd; markMe(a); return toast(a, '⏰ หมดเวลา! คนร้ายหนีไปได้ คดีนี้ปิดไม่สำเร็จ', '🕵️', false); }
  if (m.op === 'quit') { a.case = null; a.detNext = t + DET.cd; markMe(a); return toast(a, 'ส่งคดีคืนผู้กองแล้ว', 'ℹ️', false); }
  if (m.op === 'ask') {
    const q = c.sus[+m.i]; if (!q || areaId(a) !== 'town' || Math.hypot(a.x - q.x, a.y - q.y) > 2.4) return;
    q.said = q.said || DETR.statement(q);
    markMe(a); return send(a, { t: 'detsay', i: +m.i, name: q.name, g: q.g, lk: q.lk, say: q.said });
  }
  if (m.op === 'look') {   // 🔍 Sherlock look (rules: server/sherlock.js, SHL)
    const i = +m.i, q = c.sus[i]; if (!q || areaId(a) !== 'town' || Math.hypot(a.x - q.x, a.y - q.y) > 2.4) return;
    if (!q.sign) { if (!spend(a, 1)) return; q.sign = SHL.signFor(c.sus, i, c.ci); }
    markMe(a); return send(a, { t: 'detlook', i, name: q.name, sign: q.sign });
  }
  if (m.op === 'clue') {
    const q = c.clues[+m.i]; if (!q || q.found || areaId(a) !== 'town' || Math.hypot(a.x - q.x, a.y - q.y) > 2.8) return;
    q.found = true; FX0(a, 'pick'); markMe(a); return toast(a, `🔎 เจอเบาะแส! ${q.text}`, '🔎');
  }
  if (m.op === 'accuse') {
    const i = +m.i, e = +m.e; if (!c.sus[i]) return;
    if (!DETR.ready(c)) return toast(a, 'ต้องเจอเบาะแสอย่างน้อย 1 ชิ้น และสอบปากคำอย่างน้อย 1 คนก่อน', '🗂️', false);
    const J = DETR.judge(c, i, e); if (J.bad) return toast(a, 'เลือกเบาะแสที่เจอแล้ว 1 ชิ้นเป็นหลักฐาน', '🗂️', false);
    a.case = null; a.detNext = t + DET.cd;
    const N = c.sus.length, eye = SHL.eyeBonus(c.clues), mul = jobPay(a) * (1 + boost(a, 'detective'));
    if (!J.ok) {   // wrong: mood −10, 20% for the legwork, and the answer
      const cp = Math.round(DETR.pay(c, t, mul) * DETR.CONSOLE); if (cp) earn(a, cp); joy(a, -10); markMe(a);
      return send(a, { t: 'caseend', icon: c.icon, title: c.title, ok: false, pay: cp, rows: DETR.solution(c, i, e), note: 'ได้ค่าเหนื่อย 20% ของค่าจ้าง' });
    }
    const pay = Math.round(DETR.pay(c, t, mul) * (eye ? 1 + SHL.BONUS : 1));
    a.cases = [...(a.cases || []), { t: c.title, i: c.icon, d: t, c: [...c.clues.filter(q => q.found && q.k !== 'herring').map(q => q.text.replace(/\s*\(.*\)$/, '')), `คนร้าย: ${c.sus[c.ci].name}`].slice(0, 5) }].slice(-40);
    quest(a, 'job_detective'); stat(a, 'missions'); earn(a, pay); addXp(a, 2); joy(a, 8); markMe(a);
    feed(`🕵️ นักสืบ${a.name} ปิดคดี "${c.title}" จับ${c.sus[c.ci].name}ได้สำเร็จ`);
    return send(a, { t: 'caseend', icon: c.icon, title: c.title, ok: true, pay, rows: DETR.solution(c, i, e), note: `ใช้เวลา ${Math.round((t - c.t0) / 1000)} วิ${eye ? ' · 🎩 ตาเชอร์ล็อก +20%' : ''}` });
  }
}
// ---- 👥 the town's big co-op job (rules: server/misfun.js): one at a time, anyone helps on the spot, 2+ people needed
let BIGJ = null, bigNextAt = Date.now() + 3 * 60000, bigSentAt = 0;
const bigView = () => BIGJ && { title: BIGJ.title, icon: BIGJ.icon, story: BIGJ.story, x: BIGJ.x, y: BIGJ.y, prog: BIGJ.prog, max: BIGJ.max, until: BIGJ.until, n: Object.keys(BIGJ.who).length, cars: BIGJ.cars };
function bigTick(t) {
  if (!BIGJ) {
    if (MISFUN.BJ_OFF || t < bigNextAt || online.size < 2) return;   // switched off: server/misfun.js BJ_OFF
    const b = MISFUN.bjNew(t), st = ST[MIS.PLACES[b.place]]; if (!st) { bigNextAt = t + MISFUN.BJ_GAP; return; }
    const n = standNear('town', st.x, st.y + (st.type === 'gate' ? 4.5 : 3)) || [st.x, st.y + 3]; b.x = n[0]; b.y = n[1]; BIGJ = b;   // a bit off the door so it still opens (gates like the temple are wider: further off)
    feed(`👥 งานใหญ่! ${b.icon} ${b.title} · ต้องการคนช่วย 2 คนขึ้นไป (${b.cars.map(G_CAR_NAME).join(' ')} ได้แต้มคูณ 2)`);
  } else if (MISFUN.bjDone(BIGJ) || t > BIGJ.until || (!Object.keys(BIGJ.who).length && t > BIGJ.t0 + 5 * 60e3)) {   // nobody came in 5 min → gone
    const b = BIGJ, ok = MISFUN.bjDone(b), ids = Object.keys(b.who); BIGJ = null; bigNextAt = t + MISFUN.BJ_GAP; bigSentAt = t; broadcast({ t: 'bigj', bj: null });   // tell everyone now (the early return below would skip it until the next job)
    if (ok) {
      const names = [];   // who's keys are text, player ids are numbers: online.get(+id) (a === lookup never matched, nobody got paid)
      for (const id of ids) { const a = online.get(+id), pay = MISFUN.bjPay(b.who[id], ids.length); if (!a || !pay) continue; names.push(a.name); earn(a, pay); addXp(a, 2, a.career); joy(a, 10); markMe(a); toast(a, `👥 ${b.icon} งานใหญ่ "${b.title}" สำเร็จ! ได้ ${money(pay)}`, '🏆'); }
      feed(`🏆 ${b.icon} "${b.title}" สำเร็จ! ขอบคุณ ${names.slice(0, 6).join(', ')}${names.length > 6 ? ` และอีก ${names.length - 6} คน` : ''}`);
    } else feed(`😢 ${b.icon} งานใหญ่ "${b.title}" ไม่สำเร็จ คนช่วยไม่พอ`);
  }
  if (t - bigSentAt > (BIGJ ? 1000 : 10000)) { bigSentAt = t; broadcast({ t: 'bigj', bj: bigView() }); }
}
function bigHelp(a) {
  if (!BIGJ || a.down || areaId(a) !== 'town' || Math.hypot(a.x - BIGJ.x, a.y - BIGJ.y) > MISFUN.BJ_R || !cd(a, 'bigj', 220, true)) return;
  MISFUN.bjTap(BIGJ, a.id, a.career);
  if (BIGJ.who[a.id] === MISFUN.BJ_SHARE || BIGJ.who[a.id] === MISFUN.BJ_SHARE + 1) toast(a, '👥 ได้การ์ดบริษัทแล้ว! ช่วยต่อยิ่งได้เยอะ', '👥');
}
// 📸 photographer: free shots at photo spots, the album, hire-a-photographer (rules: server/photo.js)
const phAt = k => { const st = ST[MIS.PLACES[k] || k]; return st ? { x: st.x, y: st.y } : null; };
function phGot(a, id, st) {   // a photo for the album (+ weekly stars); toasts a new photo / a finished section
  if (!id || st < 1) return; const r = PHOTO.addPhoto(a, id, st); PHOTO.addStars(a, st, weekKey()); a.sd = true;
  if (r.section) { a.gems = (a.gems || 0) + PHOTO.SECTION_GEMS; toast(a, `📔 อัลบั้มหมวด ${PHOTO.CATS[r.section]} ครบแล้ว! ได้ 💎${PHOTO.SECTION_GEMS}`, '📔'); }
  else if (r.fresh) toast(a, `📔 รูปใหม่ในอัลบั้ม: ${PHOTO.BY[id].name} ${'⭐'.repeat(st)} (${PHOTO.count(a)}/${PHOTO.ALBUM.length})`, '📸');
  markMe(a);
}
function photoAct(a, m) {
  const t = now(), day = dayKey(), wk = weekKey(), isPh = a.career === 'photographer' || allJobs(a);
  const here = () => isPh && areaId(a) === 'town' && !a.down ? PHOTO.shotsHere(a, phAt, hourNow(), ev('rain')) : [];
  if (m.op === 'look') return send(a, { t: 'phlook', here: here().map(x => [x.id, PHOTO.shotToday(a, x.id, day) ? 1 : 0]), top: PHOTO.board([...accounts.values()].filter(o => !isAdmin(o)), wk, 5, faceOf), me: PHOTO.weekStars(a, wk) });
  if (m.op === 'shoot') {
    if (!isPh) return toast(a, 'ถ่ายรูปรับงานได้เฉพาะอาชีพช่างภาพ', '📸', false);
    const x = PHOTO.BY[m.id]; if (!x || !here().includes(x)) return toast(a, 'ต้องยืนอยู่ที่จุดถ่ายรูป (ดูจุดในอัลบั้ม 📔)', '📸', false);
    if (PHOTO.shotToday(a, x.id, day)) return toast(a, 'วันนี้ถ่ายรูปนี้ไปแล้ว พรุ่งนี้มาใหม่', '📸', false);
    if (a.phShot?.hire) return toast(a, 'ถ่ายรูปให้ผู้จ้างให้เสร็จก่อน', '📸', false);
    if (!cd(a, 'phshot', 1500) || !spend(a, PHOTO.SHOT_E)) return;
    const sp = PHOTO.spec(x.subj, x.id); a.phShot = { id: x.id, sp, t0: t };
    return send(a, { t: 'mini', ...sp, icon: '📸', hint: PHOTO.HINT, label: x.name, own: 1 });
  }
  if (m.op === 'snap') {
    const g = a.phShot; if (!g) return; a.phShot = null;
    const st = PHOTO.stars(PHOTO.judge(g.sp, m.taps, t - g.t0, m.call));
    if (g.hire) {   // 🤝 a hired portrait: the fee (held since accept) goes to the photographer, or back on a miss
      const c = [...accounts.values()].find(o => o.id === g.hire.from);
      if (!st) { if (c) { credit(c, g.hire.fee); toast(c, `📷 ${a.name} ถ่ายเบลอ คืนเงิน ${money(g.hire.fee)} แล้ว`, '📸', false); } return toast(a, '📷 ภาพเบลอ! คืนเงินให้ผู้จ้างแล้ว', '📸', false); }
      credit(a, g.hire.fee, c || a); PHOTO.addStars(a, st, wk); addXp(a, 1); stat(a, 'phhire'); a.sd = true;
      if (c) { PHOTO.portrait(c, a.name, st, t); c.sd = true; if (c.ws) { markMe(c); toast(c, `📸 ${a.name} ถ่ายรูปให้คุณแล้ว ${'⭐'.repeat(st)} · ดูได้ในโปรไฟล์`, '📸'); } }
      markMe(a); return toast(a, `📸 ถ่ายรูปให้ ${g.hire.name} ${'⭐'.repeat(st)} · ได้ค่าจ้าง ${money(g.hire.fee)}`, '📸');
    }
    if (!st) return toast(a, '📷 ภาพเบลอ! ลองใหม่ได้ (ไม่เสียโควต้าวันนี้)', '📸', false);
    PHOTO.daily(a, day).ids.push(g.id);
    const pay = Math.round(PHOTO.SHOT_PAY * st * jobPay(a) * (1 + (boost(a, 'photographer') || 0)));
    earn(a, pay); addXp(a, st / 3); phGot(a, g.id, st);
    return toast(a, `📸 ${PHOTO.BY[g.id].name} ${'⭐'.repeat(st)} · ได้ ${money(pay)}`, '📸');
  }
  if (m.op === 'hire') {
    const o = online.get(m.id), fee = Math.floor(+m.fee);
    if (!o || o === a || o.career !== 'photographer') return toast(a, 'คนนี้ไม่ใช่ช่างภาพ', '📸', false);
    if (!PHOTO.feeOk(fee)) return toast(a, `ค่าจ้าง ${money(PHOTO.FEE_MIN)}–${money(PHOTO.FEE_MAX)}`, '📸', false);
    if (o.phReq && o.phReq.until > t) return toast(a, 'ช่างภาพคนนี้มีคนจ้างรออยู่ ลองใหม่อีกสักครู่', '📸', false);
    if (!cd(a, 'phhire', 5000)) return;
    o.phReq = { from: a.id, fee, until: t + PHOTO.HIRE_MS }; send(o, { t: 'phreq', name: a.name, fee });
    return toast(a, `📸 ส่งคำขอจ้าง ${o.name} ${money(fee)} แล้ว · ยืนใกล้ๆ กันไว้นะ (เงินจะหักเมื่อเขารับงาน)`, '📸');
  }
  if (m.op === 'accept' || m.op === 'decline') {
    const q = a.phReq; a.phReq = null; const c = q && online.get(q.from);
    if (!q || q.until < t || !c) return toast(a, 'คำขอหมดอายุแล้ว', '📸', false);
    if (m.op === 'decline') return toast(c, `${a.name} ไม่สะดวกรับงานถ่ายรูปตอนนี้`, '📸', false);
    if (areaId(c) !== areaId(a) || Math.hypot(c.x - a.x, c.y - a.y) > PHOTO.HIRE_NEAR) { toast(c, `${a.name} อยากถ่ายให้ แต่อยู่ไกลเกินไป เดินไปใกล้ๆ แล้วจ้างใหม่`, '📸', false); return toast(a, 'ผู้จ้างอยู่ไกลเกินไป (ต้องห่างไม่เกิน 6 ช่อง)', '📸', false); }
    if (!pay(c, q.fee)) { toast(a, 'ผู้จ้างเงินไม่พอแล้ว', '📸', false); return; }
    const sp = PHOTO.spec('couple', null); a.phShot = { hire: { from: c.id, fee: q.fee, name: c.name }, sp, t0: t };
    const job = a.phShot; setTimeout(() => { if (a.phShot !== job) return; a.phShot = null; credit(c, q.fee); toast(c, `📷 ${a.name} ไม่ได้ถ่าย คืนเงิน ${money(q.fee)} แล้ว`, '📸', false); }, PHOTO.HIRE_MS).unref?.();   // never shot: the fee goes back
    toast(c, `📸 ${a.name} รับงานแล้ว กำลังถ่ายรูปให้คุณ... ยิ้ม!`, '📸');
    return send(a, { t: 'mini', ...sp, icon: '📸', hint: PHOTO.HINT, label: `ถ่ายรูป ${c.name}`, own: 1 });
  }
}
function misAct(a, m) {
  if (m.op === 'boost') {   // 💪 tapping on a work step speeds it up (rules: server/misboost.js)
    const c = a.mis?.steps[a.mis.i], p = !a.down && areaId(a) === (c?.area || 'town') && c ? MISBOOST.boost(c, Math.hypot(a.x - c.x, a.y - c.y)) : null;
    if (p != null && cd(a, 'misboost', 190, true)) c.prog = p; return;
  }
  if (m.op === 'big') return bigHelp(a);
  if (m.op === 'mini0') {   // ⚡ start the action mini-game of a work step (rules: server/misfun.js)
    const c = a.mis?.steps[a.mis.i]; if (c?.k !== 'work' || a.down || areaId(a) !== (c.area || 'town') || Math.hypot(a.x - c.x, a.y - c.y) > 2.2) return;
    const sp0 = a.mis.car === 'photographer' ? PHOTO.nearestPlace({ x: c.x, y: c.y }, phAt) : null;   // 📸 the viewfinder shows the spot (and its album photo if it is one)
    const spec = MISFUN.miniSpec(a.mis.car, Math.random, sp0 ? { bg: sp0.id, subj: sp0.subj } : { icon: c.icon }); a.mis.mini = { spec, t0: now(), i: a.mis.i, ph: sp0?.id }; c.mg = 1;
    return send(a, { t: 'mini', car: a.mis.car, ...spec.pub, icon: c.icon || spec.pub.icon, label: c.label });
  }
  if (m.op === 'mini') {
    const mm = a.mis?.mini; if (!mm || mm.i !== a.mis.i) return;
    if (m.skip) { a.mis.mini = null; return; }   // ✕: the bar goes on by itself
    const sc = MISFUN.miniScore(mm.spec, m, now() - mm.t0); a.mis.mini = null; if (sc == null) return;
    if (sc <= 0) return toast(a, '😅 พลาด! ลองใหม่อีกที (หรือยืนทำไปเรื่อยๆ ก็ได้)', '⚡', false);
    (a.mis.acc ||= []).push(sc); if (mm.spec.pub.g === 'hire') a.hireR = { t: now(), s: sc }; if (mm.spec.pub.g === 'photo') phGot(a, mm.ph, PHOTO.stars(sc)); toast(a, sc >= 1 ? '⚡ เป๊ะมาก! งานเสร็จ' : `⚡ งานเสร็จ (แม่น ${Math.round(sc * 100)}%)`, '⚡'); return misNext(a);
  }
  if (m.op === 'twist') {   // 🔀 the choice at a twist
    const ms = a.mis, c = ms?.steps[ms.i], tw = c?.k === 'twist' && MISFUN.TWISTS.find(w => w[0] === c.tw), ch = tw && tw[3][+m.i]; if (!ch) return;
    const e = ch[1]; ms.bonus = (ms.bonus || 0) + (e.pay || 0); ms.pen = (ms.pen || 0) + (e.pen || 0);
    if (e.virtue) addVirtue(a, e.virtue);
    if (e.time) ms.until -= e.time * 1000;
    if (e.hp) a.health = Math.max(1, (a.health || 100) + e.hp);
    if (e.add) { const ex = misSteps(e.add, { x: a.x, y: a.y }); ms.steps.splice(ms.i + 1, 0, ...ex.steps); ms.until += Math.round((ex.est + 20) * 1000); }
    toast(a, `${tw[1]} ${ch[0]}${e.pay > 0 ? ` · ค่าจ้าง +${Math.round(e.pay * 100)}%` : e.pay < 0 ? ` · ค่าจ้าง ${Math.round(e.pay * 100)}%` : ''}${e.virtue > 0 ? ` · ความดี +${e.virtue}` : e.virtue < 0 ? ` · ความดี ${e.virtue}` : ''}${e.pen ? ' · ดาวลด' : ''}`, tw[1]);
    return misNext(a);
  }
  if (m.op === 'start') {
    const car = allJobs(a) && MIS.M[m.car] ? m.car : a.career;
    if (!car || car === 'none' || !MIS.M[car]) return toast(a, 'ต้องมีอาชีพก่อน ถึงจะรับภารกิจได้', 'ℹ️', false);
    if (a.mis) return toast(a, 'คุณมีภารกิจค้างอยู่แล้ว', 'ℹ️', false);
    if (!isAdmin(a)) {                                    // missions are handed out by the job's NPC
      const st = ST[m.st], ok = st && st.id === 'staff_' + car && areaId(a) === st.area && Math.hypot(a.x - st.x, a.y - st.y) < (st.r || 1.5) + 2.5;
      if (!ok) return toast(a, 'รับภารกิจได้ที่ NPC ของอาชีพคุณ', '📋', false);
      if (deskShut(a, car)) return;
    }
    if ((a.misNext || 0) > now() && !(isAdmin(a) && a.god?.nocd)) return toast(a, `ยังไม่มีงานใหม่ รออีก ${Math.ceil((a.misNext - now()) / 1000)} วินาที`, '⏳', false);
    const out = D.roomAt(a.x, a.y)?.outside, where = out ? D.areaAt(out.x, out.y)?.id : areaId(a);
    if (where !== 'town' && where !== 'temple') return toast(a, 'ภารกิจอาชีพทำในตัวเมือง กลับเข้าเมืองก่อนนะ', '🏙️', false);   // 🙏 monks / temple boys get their missions inside the temple grounds
    if (a.down) return;
    let def = null, exam = 0, arc = 0; const L = lvXp(car, a.xp[car] || 0), ok = rkOk(a, car, L);
    if (m.mode === 'exam') {   // 🎖️ promotion exam: two jobs back to back, 2+ stars to pass
      if (RANK.rankOf(L) <= ok) return toast(a, 'ยังไม่ถึงเลเวลสอบเลื่อนขั้น', '🎖️', false);
      const l = MIS.M[car], i1 = rint(0, l.length - 1), i2 = (i1 + rint(1, l.length - 1)) % l.length; exam = ok + 1;
      def = [`สอบเลื่อนขั้น: ${l[i1][0]}`, '🎖️', `ข้อสอบเป็น${RANK.titleOf(car, exam)} (ต้องได้ 2 ดาว) · ${l[i1][2]} · แล้วต่อด้วย: ${l[i2][2]}`, [...l[i1][3], ...l[i2][3]]];
    }
    if (m.mode === 'arc') {    // 📖 the career's story, one episode per rank
      const A = MISARC.ARC[car], ep = a.arcEp?.[car] || 0;
      if (!A || ep >= A.length) return toast(a, 'เล่นเนื้อเรื่องอาชีพนี้ครบทุกตอนแล้ว', '📖', false);
      if (RANK.held(L, ok) < ep) return toast(a, `ตอนที่ ${ep + 1} ปลดล็อกเมื่อได้ขั้น${RANK.titleOf(car, ep)} · สอบเลื่อนขั้นที่ NPC อาชีพให้ผ่านก่อน`, '📖', false);
      arc = ep + 1; def = [`📖 ตอนที่ ${arc}: ${A[ep][0]}`, A[ep][1], A[ep][2], A[ep][3]];
    }
    if (!spend(a, 5)) return;
    a.mis = misBuild(a, car, !def && m.idx != null && (isAdmin(a) || car === a.career && misDesk(a)?.includes(+m.idx)) ? +m.idx : null, def); a.misO = null; a.mis.exam = exam; a.mis.arc = arc; markMe(a);
    const hr = MP.hired(a.hireR, now(), a.mis); if (hr) { delete a.hireR; toast(a, `👔 ${hr}`, '👔'); }   // save-ok: told once
    return toast(a, `${a.mis.icon} ภารกิจใหม่: ${a.mis.title} — ${a.mis.story} (เวลา ${Math.round(a.mis.limit / 6000) / 10} นาที)${D.roomAt(a.x, a.y) ? ' · 🚪 เดินออกนอกอาคารเพื่อเริ่มทำภารกิจ' : ''}`, '📋');
  }
  if (!a.mis) return;
  if (m.op === 'quit') ecoMis(a, a.mis, 'quit');
  if (m.op === 'quit') { if (a.mis.kind === 'icu') a.icuNext = now() + D.ICU.next / 2; else a.misNext = now() + 30000; if (a.mis.car === 'doctor') { a.icuNext = Math.max(a.icuNext || 0, now() + 22500); a.misNext = Math.max(a.misNext || 0, now() + 22500); } a.mis = null; markMe(a); return toast(a, 'ยกเลิกภารกิจแล้ว', 'ℹ️', false); }   // save-ok: a quit case clears itself
  if (m.op === 'unask') { const c = a.mis.steps[a.mis.i]; if (c?.k === 'talk' && c.asked) { c.asked = false; c.askAt = now() + 2500; } return; }
  if (m.op === 'care') { const c = a.mis.steps[a.mis.i]; if (c?.k === 'escort' && !a.down && cd(a, 'miscare', 90, true)) MP.care(c, a); return; }   // 👫 the hand you give on the way
  if (m.op === 'feel') {   // 🎭 how you speak to them
    const c = a.mis.steps[a.mis.i]; if (c?.k !== 'talk' || !c.asked || !cd(a, 'misfeel', 250, true)) return; const r = MP.feel(c, +m.i); if (r === null) return;
    if (r === 'leave') { const p = misPlace('near', c); c.x = p.x; c.y = p.y; c.asked = false; c.askAt = now() + 1500; MP.talk(c, 1); a.mis.wrong = (a.mis.wrong || 0) + 1; a.mis.until += 8000; markMe(a); return toast(a, `${c.who.name} ไม่พอใจ เดินหนีไปแล้ว ตามไปคุยใหม่นะ`, '💨', false); }
    return misSay(a, c);
  }
  if (m.op === 'answer') {
    const c = a.mis.steps[a.mis.i]; if (!c || c.k !== 'talk' || !c.asked || c.md?.n > 0) return;
    if (+m.i === c.right) { const e = MP.talkEnd(a.mis, c); if (e) { misUp(a, 'ถูกใจมาก!', e.up); if (e.say) { toast(a, `💬 ${c.who.name}${e.say}`, '💬'); return misNext(a); } } toast(a, `✅ ${c.who.name}: ขอบคุณมาก เข้าใจแล้ว!`, '💬'); return misNext(a); }
    a.mis.until -= 20000; a.mis.wrong = (a.mis.wrong || 0) + 1; c.asked = false; c.askAt = now() + 2500; if (c.md) c.md.v = Math.max(20, c.md.v - 25), c.md.say = ''; markMe(a);
    return toast(a, `❌ ${c.who.name} ดูไม่ค่อยพอใจคำตอบนี้... (เสียเวลา 20 วิ) ลองคุยใหม่อีกครั้ง`, '💬', false);
  }
}
// ---- lost-dog cases (police): a dog hides somewhere reachable in town; find it (walk up to it) before the time limit
function dogSpot(a) {
  const A = D.AREAS.find(r => r.id === 'town'), sx = Math.floor(a.x), sy = Math.floor(a.y);
  if (areaId(a) !== 'town') return null;
  const dist = new Map([[sy * 4096 + sx, 0]]), q = [[sx, sy]], far = [];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i], d = dist.get(y * 4096 + x);
    if (d >= D.DOGQ.minSteps && d <= D.DOGQ.maxSteps && Math.hypot(x - sx, y - sy) >= 28 && D.TILES[y][x] !== 'D' && !D.roomAt(x + .5, y + .5)) far.push([x, y, d]);
    if (d >= D.DOGQ.maxSteps) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = ny * 4096 + nx;
      if (nx <= A.x || ny <= A.y || nx >= A.x + A.w - 1 || ny >= A.y + A.h - 1 || dist.has(k) || D.blocked(nx + .5, ny + .5)) continue;
      dist.set(k, d + 1); q.push([nx, ny]);
    }
  }
  return far.length ? pick(far) : null;
}
function almsTick(a, t) {
  const A = a.alms; if (a.career !== 'monk') { a.alms = null; markMe(a); return; }
  if (hourNow() >= D.TEMPLEQ.almsTo + 2) { a.alms = null; markMe(a); return toast(a, 'สายแล้ว จบการบิณฑบาตวันนี้ (ยังไม่ครบทุกจุด)', '🙏', false); }
  A.pts.forEach((p, i) => {   // distance only: on a laggy phone the server's position trails a little, so the reach is generous
    if (A.got[i] || Math.hypot(a.x - p[0], a.y - p[1]) > 3.2) return;
    A.got[i] = 1; const f = pick(D.TEMPLEQ.almsFood), tip = rint(...D.TEMPLEQ.almsTip);
    addItem(a, f, 1); earn(a, tip); quest(a, 'job_monk'); markMe(a); send(a, { t: 'tfx', kind: 'alms', x: p[0], y: p[1] });
    toast(a, `🙏 ญาติโยมหน้า${p[2]} ใส่บาตร ${D.ITEMS[f].icon}${D.ITEMS[f].name} + ปัจจัย ${money(tip)} (${A.got.filter(Boolean).length}/${A.pts.length})`, '🙏');
  });
  const w = ST.wat_pray;
  if (A.got.every(Boolean) && areaId(a) === 'temple' && Math.hypot(a.x - w.x, a.y - w.y) < 3) {
    const row = workRow(a, 'monk', t), pay = Math.round(D.TEMPLEQ.almsPay * jobPay(a) * (1 + WPAY.bonus(row))); a.alms = null; earn(a, pay); addXp(a, 1); joy(a, 8); markMe(a);   // save-ok
    feed(`🙏 ${a.name} บิณฑบาตครบทุกจุดแล้ว`);
    return toast(a, `🙏 กลับถึงวัด บิณฑบาตเสร็จเรียบร้อย ได้ปัจจัยจากวัด ${money(pay)} · อย่าลืมฉันเช้าก่อนเที่ยงนะ`, '🙏');
  }
}
// 🏃 the thief runs, the dog is shy (rules: server/chase.js); where they are goes out five times a second while you are near
const CHASE = require('./chase'), chaseOk = (x, y) => !D.blocked(x, y) && D.areaAt(x, y)?.id === 'town';
function dogMove(a, c, t, dt) {
  const q = c.ch ||= { cx: c.x, cy: c.y }, th = c.kind === 'thief';
  if (areaId(a) !== 'town' || Math.hypot(a.x - q.cx, a.y - q.cy) > 20) return '';
  const r = th ? CHASE.flee(q, a, 'thief', dt, t, chaseOk) : CHASE.coax(q, a, dt, t, chaseOk); c.x = q.cx; c.y = q.cy;
  if (r === 'slip' || r === 'shy' || t > (c.sAt || 0)) { c.sAt = t + 200; send(a, { t: 'ct', x: +c.x.toFixed(2), y: +c.y.toFixed(2), st: +(q.st ?? 1).toFixed(2), ti: q.ti || 0, g: q.g || 0, tr: +(q.tr || 0).toFixed(2), ev: r }); }
  return r;
}
function dogTick(a, t, dt) {
  const c = a.dogq, got = dogMove(a, c, t, dt);
  if (c.kind === 'thief') {
    if (got === 'catch') {
      const min = (t - c.t0) / 60000, early = t - c.t0 < c.limit * .5;
      const pay = Math.round((D.THIEFQ.base + D.THIEFQ.perMin * (c.wm ?? min / 2)) * (early ? 1.25 : 1) * jobPay(a) * (1 + boost(a, 'police')));
      a.dogq = null; a.thiefNext = t + D.THIEFQ.next; earn(a, pay); quest(a, 'job_police'); addXp(a, 1.2); stat(a, 'thieves'); joy(a, 8); markMe(a); send(a, { t: 'caught' });   // save-ok
      feed(`🚓 ${a.name} จับโจร "${c.name}" ได้แล้ว!`);
      return toast(a, `🚓 จับ "${c.name}" ได้แล้ว! ได้${c.stole}คืนเจ้าของ · รางวัล ${money(pay)}${early ? ' (จับไว โบนัส +25%)' : ''}`, '🚓');
    }
    if (t > c.until) { a.dogq = null; a.thiefNext = t + D.THIEFQ.next * 2; markMe(a); joy(a, -4); toast(a, `⏰ ช้าไป! "${c.name}" หนีออกนอกเมืองไปแล้ว`, '😤', false); }
    return;
  }
  if (got === 'home') {          // found!
    const min = (t - c.t0) / 60000, early = t - c.t0 < c.limit * .5;
    const pay = Math.round((D.DOGQ.base + D.DOGQ.perMin * (c.wm ?? min / 2)) * (early ? 1 + D.DOGQ.early : 1) * jobPay(a) * (1 + boost(a, 'police')));
    a.dogq = null; a.dogNext = t + D.DOGQ.next; earn(a, pay); quest(a, 'job_police'); addXp(a, 1); stat(a, 'dogs'); joy(a, 6); markMe(a);
    return toast(a, `🐕 เจอ "น้อง${c.name}" แล้ว! ส่งคืน${c.owner} ใช้เวลา ${Math.floor(min)} นาที ${Math.round((min % 1) * 60)} วิ${early ? ' · เจอเร็ว โบนัส +25%' : ''} · ได้ ${money(pay)}`, '🐕');
  }
  if (t > c.until) { a.dogq = null; a.dogNext = t + D.DOGQ.next * 2; markMe(a); toast(a, `⏰ หมดเวลา! ตามหา "น้อง${c.name}" ไม่ทัน ${c.owner}เสียใจมาก เคสล้มเหลว`, '😢', false); joy(a, -4); }
}
// a fish (or junk) landed: xp, the bag, the fish book, the news feed
// ⚖️ fish weights (kg): by rarity, small kinds lighter and big ones heavier; most catches are on the light side, a few are monsters
const FISH_KG = { 1: [.1, 1.2], 2: [.4, 3.5], 3: [1, 9], 4: [4, 40], 5: [10, 80], 6: [60, 300] };
const FISH_SMALL = new Set(['shrimp', 'guppy', 'goldfish', 'clownfish', 'seahorse', 'anchovy', 'angelfish', 'goby', 'sfish', 'sardine', 'crab', 'tp_tapian']);
const FISH_BIG = new Set(['shark', 'hammerhead', 'swordfish', 'tuna', 'stingray', 'pangasius', 'tp_naga', 'mayorkoi']);
function fishKg(id) {
  const it = D.ITEMS[id], r = FISH_KG[Math.min(6, it?.rar || 1)] || FISH_KG[1];
  const mul = FISH_SMALL.has(id) ? .3 : FISH_BIG.has(id) ? 2 : 1, x = Math.random() < .03 ? 1 + Math.random() * .35 : Math.pow(Math.random(), 1.8);
  return Math.max(.05, Math.round((r[0] + (r[1] - r[0]) * x) * mul * 100) / 100);
}
const kgTxt = kg => `${kg.toFixed(2)} กก.`;
let fishRecs = {};   // 📜 the town's all-time records: { fishId: { n: name, l: login, kg, t } }
function townRec(a, id, kg) {
  const r = fishRecs[id]; if (r && r.kg >= kg) return '';
  fishRecs[id] = { n: a.name, l: lk(a), kg, t: now() }; bugsDirty = true; dirty = true;
  if (r) feed(`📜 ${a.name} ทำลายสถิติเมือง! ${D.ITEMS[id]?.icon || ''}${D.ITEMS[id]?.name || ''} ${kgTxt(kg)} (เดิม ${r.n} ${kgTxt(r.kg)})`);
  return r ? ' · 📜 สถิติเมืองใหม่!' : '';
}
function recView() { return { t: 'frecs', list: Object.entries(fishRecs).map(([id, r]) => ({ f: id, n: r.n, kg: r.kg, t: r.t })).sort((x, y) => y.kg - x.kg) }; }
// 🏆 the fishing contest: every day at 20:00 (Thai time) for 15 minutes; the heaviest single fish wins. Prizes come by mail.
const FC = { hour: 20, min: 15, warn: 10, prizes: [5000, 3000, 1500], join: 200 };
let fc = null, fcDay = '', fcWarned = '', fcSendAt = 0;
const thNow = () => { const d = new Date(Date.now() + 7 * 3600e3); return { day: d.toISOString().slice(0, 10), h: d.getUTCHours(), m: d.getUTCMinutes() }; };
function fcView(a) {
  if (!fc) return { t: 'fc', on: 0 };
  const top = fcTop(), me = a && fc.best[lk(a)];
  return { t: 'fc', on: 1, end: fc.end, top: top.slice(0, 10).map(e => ({ n: e.n, kg: e.kg, f: e.id })), n: top.length,
    me: me ? { kg: me.kg, f: me.id, rank: top.findIndex(e => e.l === lk(a)) + 1 } : null, prizes: FC.prizes, join: FC.join };
}
const fcTop = () => Object.entries(fc.best).map(([l, e]) => ({ l, ...e })).sort((x, y) => y.kg - x.kg || x.t - y.t);
function fcSendAll() { for (const o of online.values()) send(o, fcView(o)); }
function fcStart(mins = FC.min) {
  fc = { start: now(), end: now() + mins * 60e3, best: {} }; bugsDirty = true; dirty = true;
  feed(`🏆🎣 การแข่งตกปลาเริ่มแล้ว! ${mins} นาที ใครตกปลาตัวที่หนักที่สุดชนะ ไปที่ท่าตกปลาได้เลย`);
  for (const o of online.values()) toast(o, `🏆 แข่งตกปลาเริ่มแล้ว! ${mins} นาที ปลาตัวหนักสุดชนะ ${FC.prizes[0].toLocaleString('en-US')} LC`, '🎣');
  fcSendAll();
}
function fcEnd() {
  const top = fcTop(); fc = null; bugsDirty = true; dirty = true;
  if (!top.length) { feed('🎣 การแข่งตกปลาจบแล้ว รอบนี้ไม่มีใครตกได้เลย พรุ่งนี้ 20:00 มาใหม่นะ'); fcSendAll(); return; }
  top.forEach((e, i) => {
    const o = accounts.get(e.l); if (!o) return;
    const prize = FC.prizes[i] || FC.join, it = D.ITEMS[e.id];
    sysMail(o, i < 3 ? `🏆 ยินดีด้วย! คุณได้อันดับ ${i + 1} การแข่งตกปลา ด้วย ${it?.icon || '🐟'}${it?.name || ''} หนัก ${kgTxt(e.kg)} รับรางวัล ${money(prize)}`
      : `🎣 ขอบคุณที่ร่วมแข่งตกปลา! ปลาตัวหนักสุดของคุณ ${it?.icon || '🐟'}${it?.name || ''} ${kgTxt(e.kg)} (อันดับ ${i + 1}) รับรางวัลร่วมสนุก ${money(prize)}`, { money: prize, ...(i < 3 ? { items: { gshard: 3 - i } } : {}) });   // top 3 also get 💎 shards for crafting
    if (i === 0) { stat(o, 'fcwin'); o.fcKing = now() + 24 * 3600e3; o.sd = true; dirty = true; if (o.ws) markMe(o); sendRoster(); }
  });
  const w = top[0], it = D.ITEMS[w.id];
  feed(`🏆 ผู้ชนะแข่งตกปลาวันนี้: ${w.n} กับ ${it?.icon || '🐟'}${it?.name || ''} หนัก ${kgTxt(w.kg)}!${top[1] ? ` · อันดับ 2 ${top[1].n} (${kgTxt(top[1].kg)})` : ''}${top[2] ? ` · อันดับ 3 ${top[2].n} (${kgTxt(top[2].kg)})` : ''}`);
  for (const o of online.values()) send(o, { ...fcView(o), last: { n: w.n, kg: w.kg, f: w.id } });
}
function fcCatch(a, id, kg) {
  if (!fc || now() > fc.end) return '';
  const l = lk(a), cur = fc.best[l];
  if (cur && cur.kg >= kg) return ' · 🏆 แข่งอยู่: ยังไม่หนักกว่าตัวเดิม';
  fc.best[l] = { n: a.name, kg, id, t: now() }; bugsDirty = true; dirty = true;
  const rank = fcTop().findIndex(e => e.l === l) + 1;
  if (rank === 1 && fcTop().length > 1) feed(`🎣 ${a.name} ขึ้นนำการแข่งตกปลา! ${D.ITEMS[id]?.icon || ''}${D.ITEMS[id]?.name || ''} ${kgTxt(kg)}`);
  fcSendAt = 0;
  return ` · 🏆 แข่งอยู่: อันดับ ${rank}`;
}
function fcTick() {
  const t = now(), th = thNow();
  if (fc) { if (t > fc.end) fcEnd(); else if (t > fcSendAt) { fcSendAt = t + 3000; fcSendAll(); } return; }
  if (th.h === FC.hour - 1 && th.m === 60 - FC.warn && fcWarned !== th.day) {
    fcWarned = th.day; feed(`📣 อีก ${FC.warn} นาที (20:00) แข่งตกปลา! ปลาตัวหนักที่สุดชนะ ${money(FC.prizes[0])} เตรียมเบ็ดไว้ให้พร้อม`);
    for (const o of online.values()) toast(o, `📣 อีก ${FC.warn} นาทีแข่งตกปลา (20:00) ไปรอที่ท่าตกปลาได้เลย`, '🎣');
    pushAll('🎣 อีก 10 นาทีแข่งตกปลา!', `20:00 ปลาตัวหนักที่สุดชนะ ${money(FC.prizes[0])} เข้าเกมไปรอที่ท่าตกปลาได้เลย`, 'fc');
  }
  if (th.h === FC.hour && th.m < FC.min && fcDay !== th.day && !zn && !ww && !rift?.on) { fcDay = th.day; fcStart(FC.min - th.m); }
}
setInterval(() => { try { fcTick(); } catch (e) { console.error('fcTick', e); } }, 1000).unref?.();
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

// ------------------------------------------------------------------ NPCs: townsfolk, job workers, the patrol and the hospital doctor
// All NPCs walk tile paths (BFS inside their own area). Townsfolk wander the village; a worker NPC for every job
// shows up and does that job whenever no player in that job is online; the patrol chases reported thieves.
const npcs = [];
const walkCache = {};
// 🚗 the bumper car arena (and any ride with a closed wall): townsfolk never aim inside, and one found in there is let out (user 21 Dec: an NPC got stuck in it)
const inArena = (x, y) => D.STATIONS.some(s => s.type === 'ride' && s.k === 'bumper' && s.w && Math.abs(x - s.cx) < s.w / 2 && Math.abs(y - s.cy) < s.h / 2);
function walkableIn(areaId) {
  if (walkCache[areaId]) return walkCache[areaId];
  const A = D.AREAS.find(r => r.id === areaId), out = [];
  for (let y = A.y + 1; y < A.y + A.h - 1; y++) for (let x = A.x + 1; x < A.x + A.w - 1; x++) if (!D.blocked(x + .5, y + .5) && D.TILES[y][x] !== 'D' && !inArena(x + .5, y + .5) && !(areaId === 'town' && x >= D.RANCH.x0 && x <= D.RANCH.x1 && y >= D.RANCH.y0 && y <= D.RANCH.y1)) out.push([x, y]);   // townsfolk keep out of the fenced ranch
  return (walkCache[areaId] = out);
}
// shortest tile walk from n to goal [x, y] inside area A (null = unreachable)
function routeTo(n, goal, areaId) {
  const A = D.AREAS.find(r => r.id === areaId), sx = Math.floor(n.x), sy = Math.floor(n.y), gx = Math.floor(goal[0]), gy = Math.floor(goal[1]);
  const key = (x, y) => y * D.W + x, prev = new Map([[key(sx, sy), -1]]), q = [[sx, sy]];
  for (let h = 0; h < q.length && q.length < 12000; h++) {
    const [x, y] = q[h]; if (x === gx && y === gy) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (prev.has(k) || nx < A.x || ny < A.y || nx >= A.x + A.w || ny >= A.y + A.h || D.blocked(nx + .5, ny + .5) && !(n.zb && D.POOL.x0 && nx >= D.POOL.x0 && nx < D.POOL.x1 && ny >= D.POOL.y0 && ny < D.POOL.y1)) continue;   // zombies wade through the park pool
      prev.set(k, key(x, y)); q.push([nx, ny]);
    }
  }
  if (!prev.has(key(gx, gy))) return null;
  const out = []; let k = key(gx, gy);
  while (k !== -1) { out.push([k % D.W + .5, Math.floor(k / D.W) + .5]); k = prev.get(k); }
  out.reverse(); out.shift();
  if (out.length) out[out.length - 1] = [goal[0], goal[1]];
  return out;
}
const HAIRS = Object.keys(D.LOOKS.hair), SH = Object.keys(D.LOOKS.shirt), PA = Object.keys(D.LOOKS.pants);
const randLook = () => ({ hair: pick(['brown', 'brown', 'black', 'black', ...HAIRS]), shirt: pick(SH), pants: pick(PA) });
let npcRosterDirty = false;
{
  const spots = D.STATIONS.filter(s => s.area === 'town' && /^(door|seat|pier|square|fishclub)$/.test(s.type)).map(s => [Math.floor(s.x) + .5, Math.floor(s.y + (s.type === 'door' ? .6 : 0)) + .5]).filter(([x, y]) => !D.blocked(x, y));
  D.FOLK.town.forEach((p, i) => {
    const [x, y] = pick(walkableIn('town'));
    npcs.push({ id: -(i + 1), folk: 1, fid: p.id, sched: p.sched, home0: 'town', name: p.name, face: p.face, area: 'town', x: x + .5, y: y + .5, f: 6, path: [], wait: rnd(0, 4),
      g: p.g, look: { ...p.look }, speed: p.kid ? rnd(1.4, 1.8) : rnd(1.1, 1.6), pickedAt: 0,
      next: function () { return folkTrip(this) ?? folkNext(this, spots); }, stay: () => rnd(4, 14) });
  });
}
// people living in the housing estate stroll around it too
{
  const hs = walkableIn('housing');
  // Keep the original roster IDs. The lakeside resident stays within walking distance of the pier.
  const lake = walkableIn('town').filter(([x, y]) => Math.hypot(x + .5 - ST.fishclub.x, y + .5 - ST.fishclub.y) < 3.9 && y > 60
    && !D.STATIONS.some(s => s.area === 'town' && Math.hypot(x + .5 - s.x, y + .5 - s.y) < (s.type === 'staff' ? 2.8 : 1.6)));   // never on top of the fishing uncle, a door or a pier: nobody could press them
  D.FOLK.housing.forEach((p, i) => {
    const lakeside = p.id === 'choei';
    const area = lakeside ? 'town' : 'housing';
    const [x, y] = pick(lakeside ? lake : hs);
    npcs.push({ id: -(40 + i), folk: 1, fid: p.id, sched: p.sched, home0: area, name: p.name, face: p.face, area, x: x + .5, y: y + .5, f: 6, path: [], wait: rnd(0, 4),
      g: p.g, look: { ...p.look }, speed: rnd(1.1, 1.5), pickedAt: 0, next: function () {
        if (lakeside) {
          const spot = folkSlot(this)?.[1] === 'home' ? lake[0] : pick(lake);
          return spot.map(v => v + .5);
        }
        return folkTrip(this) ?? folkHousingNext(this, hs);
      }, stay: () => rnd(4, 14) });
  });
}
// 🛕 temple visitors: people come in to pray, draw siamsi, ring the bell, sit at the sala or by the lotus pond (daytime; few at night)
{
  const ids = ['wat_pray', 'wat_siamsi', 'wat_ring', 'tshop', 'merit_t'], tw = walkableIn('temple');
  const spots = [...D.STATIONS.filter(s => s.area === 'temple' && (ids.includes(s.id) || /^seat_t/.test(s.id))).map(s => standNear('temple', s.x, s.y + .4) || [s.x, s.y])];
  const NAMES = ['ยายบุญมี', 'ตาสมหวัง', 'ป้าศรี', 'ลุงประเสริฐ', 'พี่แก้ว', 'น้าสมใจ', 'ป้าจันทร์', 'ลุงทองดี'];
  NAMES.forEach((name, i) => {
    const [x, y] = pick(tw), n = { id: -(300 + i), visitor: 1, name: `${name} (มาทำบุญ)`, area: 'temple', x: x + .5, y: y + .5, f: 6, path: [], wait: rnd(0, 6),
      g: /ยาย|ป้า|พี่แก้ว|น้า/.test(name) ? 'f' : 'm', look: { hair: /ยาย|ตา|ลุง/.test(name) ? 'silver' : pick(['black', 'brown']), shirt: pick(SH), pants: pick(PA) }, speed: rnd(.9, 1.3), pickedAt: 0 };
    n.next = () => {
      const h = hourNow(), night = h >= 20 || h < 6;
      if (night && i >= 2) { if (!n.away) { n.away = true; npcRosterDirty = true; } return null; }   // most go home at night
      if (n.away) { n.away = false; npcRosterDirty = true; const [gx, gy] = [D.GATES.temple_in.x, D.GATES.temple_in.y]; n.x = gx; n.y = gy; }
      return Math.random() < .75 && spots.length ? pick(spots) : pick(tw).map(v => v + .5);
    };
    n.stay = () => rnd(6, 18);
    npcs.push(n);
  });
}
// townsfolk go in and out of open shops through the front door, just like players
const PUBLIC_DOORS = D.STATIONS.filter(s => s.type === 'door' && s.area === 'town' && s.house === undefined && !s.renov && ROOM[s.to]);
// 🕐 the townsfolk's day: which part of their schedule is now (game hours)
const FOLK_DEF = Object.fromEntries([...D.FOLK.town, ...D.FOLK.housing, ...require('./deskfolk')].map(p => [p.id, p]));   // + staff and shopkeepers (desk: they stay at their counter)
const folkSched = n => FLIFE.plan(n.fid, D.dayAt(now())) || n.sched;   // 🚶 their own two days, by turns (server/folklife.js)
function folkSlot(n) { if (!n.sched) return null; const S = folkSched(n); const h = hourNow(); let cur = S[S.length - 1]; for (const sl of S) if (h >= sl[0]) cur = sl; return cur; }
function folkPlan(n) {
  const current = folkSlot(n);
  if (!current) return null;
  const S = folkSched(n), index = S.indexOf(current);
  // Most schedules repeat the night slot at 00:00. Skip that duplicate.
  for (let i = 1; i < S.length; i++) {
    const next = S[(index + i) % S.length];
    if (next[1] === current[1] && next[2] === current[2]) continue;
    return { time: hhmm(next[0]), activity: folkDoing(n, next) };
  }
  return null;
}
function folkDoing(n, sl = folkSlot(n)) {
  if (!sl) return '';
  if (sl[1] === 'visit') return `ไปหา${folkNm(FOLK_DEF[sl[2]])}`;
  if (sl[1] === 'bench') return 'พักที่ม้านั่งในสวน';
  if (n.home0 === 'housing' && sl[1] === 'stroll') return 'เดินเล่นในหมู่บ้าน';
  if (n.fid === 'choei' && sl[1] === 'home') return 'พักผ่อนริมทะเลสาบ';
  if (sl[1] === 'home') { const hId = FOLK_DEF[n.fid]?.homeDoor; const hd = hId && ST[hId]; return hd ? `พักผ่อนอยู่ที่${hd.label?.split(' ·')[0] || 'บ้าน'}` : 'พักผ่อนอยู่ในหมู่บ้าน'; }
  if (sl[1] === 'work') { const d = ST[sl[2]]; return `อยู่ที่${d?.label?.split(' ·')[0] || 'ในเมือง'}`; }
  if (sl[1] === 'hang') return sl[2].includes('fishclub') ? 'นั่งเล่นแถวสมาคมประมง' : 'เดินเล่นแถวจัตุรัส';
  return 'เดินเล่นในเมือง';
}
// gone home for the night: off the street until their day starts again
function folkGoAway(n, on) { if (!!n.away === on) return; n.away = on; n.path = []; n.inside = null; n.goingIn = null; n.leaving = false; npcRosterDirty = true; }
// 🚶 on the way to see somebody, or back on their own side of the village gate afterwards. undefined = nothing special now, null = stand still
const folkAt = id => { const T = npcs.find(x => x.fid === id); if (T) return T.away ? null : T; const s = (FOLK_DEF[id]?.sts || []).map(k => ST[k]).find(Boolean); return s ? { area: s.area, x: s.x, y: s.y, desk: s } : null; };
function folkGate(n) { const s = ST[n.area === 'housing' ? 'gate_town_h' : 'gate_housing'], p = s && standNear(n.area, s.x, s.y); if (!p) return null; n.gateTo = s.to; return p; }
function folkTrip(n) {
  const sl = folkSlot(n); if (n.fid === 'choei') return undefined;
  const back = n.inside && n.home0 === 'housing' ? () => { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; } : null;   // (village people have nothing else to do in a shop: out again)
  if (sl?.[1] !== 'visit') return back ? back() : !n.inside && n.area !== n.home0 && /^(town|housing)$/.test(n.area) ? folkGate(n) || undefined : undefined;
  const T = folkAt(sl[2]); if (!T) return back ? back() : n.area === n.home0 || n.inside ? undefined : folkGate(n) || undefined;
  const room = ROOM[T.area], way = FLIFE.way({ area: n.area, room: !!n.inside }, { area: T.area, room: !!room, outArea: 'town' });
  if (way === 'near') { if (dist(n, T) < 2.6) return folkMeet(n, T, sl[2]); n.quick = 1; if (!T.desk && !T.goingIn && !(T.hold > now())) T.hold = now() + Math.min(20, dist(n, T) * 1.5 / n.speed) * 1000;   // the other one has seen them coming and waits
    return standNear(n.area, T.x + (Math.abs(n.id) % 2 ? 1 : -1), T.y + (T.desk ? 1.4 : .2)) || undefined; }
  if (way === 'out') { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; }
  if (way === 'in') { const d = D.STATIONS.find(s => s.type === 'door' && s.area === 'town' && s.to === T.area); if (!d) return undefined; n.goingIn = d; return [d.x, d.y]; }
  return folkGate(n) || undefined;
}
const faceTo = (n, T) => { n.f = Math.round(((Math.atan2(T.y - n.y, T.x - n.x) + Math.PI) / (Math.PI / 4))) % 8; n.hf = 1; };
const sees = (a, id) => !S3.gone(a, id);   // 🕯️ who has gone in season 3 says nothing to that player any more
function folkMeet(n, T, id) {   // they stand together a while and exchange a word (bubbles for whoever is near)
  faceTo(n, T); n.hold = now() + 9000;
  if (now() < (n.metAt || 0)) return null; n.metAt = now() + 45000;
  if (!T.desk && !(T.hold > now())) { faceTo(T, n); T.hold = now() + 9000; }
  const L = pick(FLIFE.TALK[n.fid + '>' + id] || [['', '']]), host = T.desk ? { id: T.desk.id, name: folkNm(FOLK_DEF[id]) } : T;
  const say = (w, text) => { for (const o of online.values()) if (areaId(o) === n.area && dist(o, n) <= 14 && sees(o, n.fid) && sees(o, id)) { const q = w === host && id === 'choei' ? pick(QUIET.GEST) : text; if (q) send(o, { t: 'chat', id: w.id, name: w.name, text: q, ts: now(), npc: 1 }); } };
  say(n, L[0]); setTimeout(() => say(host, L[1]), 2600);
  return null;
}
function folkHousingNext(n, hs) {
  const sl = folkSlot(n);
  if (sl?.[1] === 'home' || sl?.[1] === 'bench') {
    const benches = D.STATIONS.filter(s => s.type === 'seat' && s.area === 'housing');
    if (benches.length) { const b = benches[Math.abs(n.id) % benches.length]; return [b.x, b.y + .4]; }
  }
  return pick(hs).map(v => v + .5);
}
function folkNext(n, spots) {
  const sl = folkSlot(n);
  if (sl?.[1] === 'home') {           // 🏡 walk home to their real rest building (never teleport/vanish!)
    const hId = FOLK_DEF[n.fid]?.homeDoor || 'door_inn', hd = ST[hId], hroom = hd && ROOM[hd.to];
    if (hroom && n.inside?.room?.id === hroom.id) { const w = walkableIn(hroom.id); return w.length ? pick(w).map(v => v + .5) : null; }
    if (n.inside) { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; }
    if (hroom) { n.goingIn = hd; return [hd.x, hd.y]; }
  }
  if (sl?.[1] === 'work') {
    const d = ST[sl[2]], room = d && ROOM[d.to];
    if (room && n.inside?.room?.id === room.id) { const w = walkableIn(room.id); return w.length ? pick(w).map(v => v + .5) : null; }   // at work: potter about inside
    if (n.inside) { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; }
    if (room) { n.goingIn = d; return [d.x, d.y]; }
  }
  if (sl?.[1] === 'hang' && !n.inside) {
    const near = spots.filter(([x, y]) => sl[2].some(id => { const st = ST[id]; return st && Math.hypot(st.x - x, st.y - y) < 9; }));
    if (near.length && Math.random() < .8) return pick(near);
  }
  if (n.inside) {
    if (n.inside.left-- > 0) { const w = walkableIn(n.area); return w.length ? pick(w).map(v => v + .5) : [n.inside.room.exit.x, n.inside.room.exit.y]; }
    n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y];
  }
  if (Math.random() < .3) {
    const d = pick(PUBLIC_DOORS.filter(s => buildingOpen(s.bld)));
    if (d) { n.goingIn = d; return [d.x, d.y]; }
  }
  return Math.random() < .7 ? pick(spots) : pick(walkableIn('town')).map(v => v + .5);
}
// called when a townsperson reaches the end of its walk: step through a door if that was the plan
function folkArrive(n) {
  if (n.quick) { n.quick = 0; if (!n.goingIn && !n.leaving && !n.gateTo) { n.wait = .3; return true; } }
  if (n.gateTo) { const G = D.GATES[n.gateTo], to = n.gateTo; n.gateTo = null; if (!G) return false; n.area = to === 'housing_in' ? 'housing' : 'town'; n.x = G.x; n.y = G.y; n.wait = rnd(1, 3); npcRosterDirty = true; return true; }
  if (n.goingIn) {
    const room = ROOM[n.goingIn.to]; n.goingIn = null;
    if (!room) return false;
    n.x = room.spawn.x; n.y = room.spawn.y; n.area = room.id; n.inside = { room, left: 1 + Math.floor(Math.random() * 3) }; n.wait = rnd(1, 3);   // (at work they stay: see folkNext)
    return true;
  }
  if (n.leaving) {
    const room = n.inside?.room; n.leaving = false; n.inside = null;
    if (!room) return false;
    n.x = room.outside.x; n.y = room.outside.y; n.area = 'town'; n.wait = rnd(2, 5);
    return true;
  }
  return false;
}
// ------------------------------------------------------------------ AI players
// 3–6 make-believe townspeople who behave like players: they come and go, walk to a job's staff to apply,
// go to work, fish, shop, take a break, chat (and answer when you talk to them). They show up as ordinary
// online players everywhere (roster, map, online count, profiles); they just never trade or take calls.
const BOT_VEHS = BOTS.vehs(D.VEHICLES);
const BOT_FITS = BOTS.fits(D.OUTFITS, k => fs.existsSync(path.join(__dirname, '../public/assets/pchar', k + '.webp')));
const BOT_JOBS = Object.keys(D.CAREERS).filter(k => k !== 'none' && ST['staff_' + k] && (D.AREAS.find(r => r.id === ST['staff_' + k].area)?.kind === 'room' || ST['staff_' + k].area === 'town'));
const { OFF: BOTS_OFF, TALK: BOTS_TALK, SAY: BOT_SAY } = BOTS;
let botSeq = 0, botWant = 0, botEventAt = now() + (BOTS_OFF ? 0 : 20000), botWorldAt = now() + 90000;
const bots = () => npcs.filter(n => n.bot);
const botById = id => npcs.find(n => n.bot && n.id === id);
// nearest free tile to a point inside an area (somewhere a bot can stand)
function standNear(area, x, y) {
  let best = null, bd = 1e9;
  for (const [tx, ty] of walkableIn(area)) { const d = Math.hypot(tx + .5 - x, ty + .5 - y); if (d < bd && d > .6) { bd = d; best = [tx + .5, ty + .5]; } }
  return best;
}
const stepAt = (st, d, stay, say) => { const s = ST[st]; if (!s) return null; const p = standNear(s.area, s.x, s.y + .8); return p && { area: s.area, x: p[0], y: p[1], d, stay, say, st }; };
// 🪑🎠 a break like a player's: sit on a free town bench, or (tired) ride the park to win energy back
const BOT_FUN = ['carousel', 'ferris', 'coaster'];
function botRest(n, fun) {
  if (fun) {
    const k = pick(BOT_FUN), R = D.RIDES[k], used = [...online.values(), ...bots()].filter(o => o.fun?.k === k);
    const s = ST['ride_' + k]; if (s && used.length < R.cap) { const p = standNear(s.area, s.x, s.y + 1.2); if (p) return { area: s.area, x: p[0], y: p[1], d: 'ride', k, st: s.id, stay: R.mins * 60 * rnd(.6, 1) }; }
  }
  const taken = new Set([...online.values()].map(o => o.seat).concat(bots().map(o => o.bot.seat)));
  const seats = D.STATIONS.filter(s => s.type === 'seat' && s.area === n.area && !taken.has(s.id)).sort((a, b) => dist(a, n) - dist(b, n)).slice(0, 6);
  const s = pick(seats), p = s && standNear(s.area, s.x, s.y + .6);
  return p && { area: s.area, x: p[0], y: p[1], d: 'sit', st: s.id, stay: rnd(20, 90) };
}
// what a bot does next: get a job first, then mostly work, with breaks for fishing, shopping and hanging around
function botPlan(n) {
  const b = n.bot, plan = [];
  if (n.area === 'housing') { const s = stepAt('gate_town_h', 'gate', 0); if (s) { s.to = 'town_from_housing'; b.plan = [s]; return; } }
  const hi = b.home?.house;
  if (hi >= 0 && Math.random() < .18) {   // 🏡 goes home a while: through the village gate, in at the front door
    const g = stepAt('gate_housing', 'gate', 0), d = stepAt('door_house' + hi, 'home', rnd(60, 240)), back = stepAt('gate_town_h', 'gate', 0);
    if (g && d && back) { g.to = 'housing_in'; back.to = 'town_from_housing'; d.hi = hi; b.plan = [g, d, back]; return; }
  }
  const tired = b.en < 35;
  if (tired || Math.random() < .14) { const s = botRest(n, tired ? Math.random() < .75 : Math.random() < .3); if (s) { b.plan = [s]; return; } }
  if (n.c === 'none' || Math.random() < .04) {
    const job = pick(BOT_JOBS.filter(j => j !== n.c));
    const s = job && stepAt('staff_' + job, 'apply', rnd(3, 6)); if (s) { s.job = job; plan.push(s); }
  }
  const r = Math.random(), work = D.CAREERS[plan[0]?.job || n.c]?.where;
  if (work && r < .55) { const s = stepAt(work, 'work', rnd(40, 110)); if (s) plan.push(s); }
  else if (r < .72) { const s = stepAt(pick(['pier_l1', 'pier_l2', 'pier_s1', 'pier_s2']), 'fish', rnd(30, 70)); if (s) plan.push(s); }
  else if (r < .9) {
    const d = pick(PUBLIC_DOORS.filter(s => buildingOpen(s.bld)));
    const rm = d && ROOM[d.to], w = rm && walkableIn(rm.id); if (w?.length) { const [x, y] = pick(w); plan.push({ area: rm.id, x: x + .5, y: y + .5, d: 'shop', stay: rnd(8, 20) }); }
  }
  if (!plan.length) { const [x, y] = pick(walkableIn('town')); plan.push({ area: 'town', x: x + .5, y: y + .5, d: 'idle', stay: rnd(2, 6) }); }
  b.plan = plan;
}
function botNext(n) {
  const b = n.bot; if (n.away) { n.away = false; npcRosterDirty = true; }   // back out of the house
  if (!n.pose && inArena(n.x, n.y)) { const s = ST.ride_bumper; if (s) { n.x = s.x; n.y = s.y; npcRosterDirty = true; } }   // 🚗 let out of the closed arena
  if (n.pose) { n.pose = null; n.fun = null; b.seat = null; if (b.back) { n.x = b.back[0]; n.y = b.back[1]; } npcRosterDirty = true; }   // get up off the bench / ride
  if (!b.plan.length) botPlan(n);
  const s = b.plan[0];
  b.pace = rnd(.97, 1.03);   // about a player's pace
  if (n.area === s.area) {
    if (s.d !== 'stroll' && Math.hypot(s.x - n.x, s.y - n.y) > 18 && Math.random() < .5) {   // 🚶 not a beeline: wander via a spot off the straight line, sometimes stop and look around
      const mx = (n.x + s.x) / 2 + rnd(-8, 8), my = (n.y + s.y) / 2 + rnd(-6, 6), w = walkableIn(n.area).filter(([x, y]) => Math.abs(x - mx) < 4 && Math.abs(y - my) < 4);
      if (w.length) { const [x, y] = pick(w); b.plan.unshift({ area: n.area, x: x + .5, y: y + .5, d: 'stroll', stay: 0 }); return [x + .5, y + .5]; }
    }
    return [s.x, s.y];
  }
  if (n.inside) { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; }
  const door = PUBLIC_DOORS.find(d => d.to === s.area && buildingOpen(d.bld));
  if (!door) { b.plan.shift(); return null; }
  n.goingIn = door; return [door.x, door.y];
}
// reached the end of a walk: if it was the plan's spot, do the thing there and stay a while
function botArrive(n) {
  const b = n.bot, s = b.plan[0];
  if (!s || n.area !== s.area || Math.hypot(n.x - s.x, n.y - s.y) > 1) return .4;
  b.plan.shift();
  if (s.d === 'apply') { n.c = s.job; b.xp = 0; b.lv = 1; botSay(n, pick([`สมัครเป็น${D.CAREERS[s.job].name}แล้ว!`, `ได้งาน${D.CAREERS[s.job].name}แล้ว เย้`, 'สมัครงานเรียบร้อย'])); npcRosterDirty = true; }
  if (s.d === 'work' || s.d === 'fish') b.busy = { d: s.d, until: now() + s.stay * 1000 };
  if (s.d === 'gate') { const G = D.GATES[s.to]; if (G) { n.area = s.to === 'housing_in' ? 'housing' : 'town'; n.x = G.x; n.y = G.y; npcRosterDirty = true; } return .5; }
  if (s.d === 'home' && b.home.house === s.hi) { n.away = true; npcRosterDirty = true; }   // 🚪 went inside (hidden until they come out)
  if (s.d === 'afk') { b.afk = now() + s.stay * 1000; npcRosterDirty = true; }
  if (s.d === 'sit' || s.d === 'ride') {
    const st = ST[s.st], R = s.k && D.RIDES[s.k], riders = R ? [...online.values(), ...bots()].filter(o => o.fun?.k === s.k) : [];
    if (!st || (R ? riders.length >= R.cap : [...online.values()].some(o => o.seat === st.id) || bots().some(o => o !== n && o.bot.seat === st.id))) return rnd(1, 3);   // taken meanwhile: move on
    b.back = [n.x, n.y]; n.x = st.x; n.y = st.y;
    if (R) { const used = new Set(riders.map(o => o.fun.slot)); let slot = 0; while (used.has(slot)) slot++; n.pose = 'fun'; n.fun = { k: s.k, slot }; } else { n.pose = 'seat'; b.seat = st.id; }
    npcRosterDirty = true;
  }   // 💤 stands still, "away from screen"
  return s.stay;
}
function botSay(n, text) {
  if (!BOTS_TALK) return;
  const msg = { t: 'chat', id: n.id, name: n.name, c: n.c, text, ts: now() };
  for (const o of online.values()) if (areaId(o) === n.area && dist(o, n) <= 14) send(o, msg);
}
function botJoin(quiet) {
  const name = BOTS.name(new Set(bots().map(n => n.name)));
  if (!name) return;
  const sp = standNear('town', D.SPAWN.x + rnd(-3, 3), D.SPAWN.y + rnd(-2, 2)) || [D.SPAWN.x, D.SPAWN.y];
  const g = Math.random() < .5 ? 'f' : 'm', { days, lv, worth } = BOTS.profile(), sty = BOTS.style(worth, BOT_VEHS, BOT_FITS);
  const n = { id: -(500 + botSeq++), bot: { plan: [], ...sty, sp: 0, pace: 1, en: rnd(40, 100), xp: rnd(0, 1), lv, days, worth, fishLv: rint(1, 3), title: Math.random() < .2 ? pick(D.ACHIEVEMENTS.filter(x => x.r <= 2 && !x.nt)) : null },
    name, area: 'town', x: sp[0], y: sp[1], f: 6, path: [], wait: rnd(.5, 1.5), g, look: randLook(), speed: BOTS.walkSpeed(SPEED), pickedAt: 0,
    c: Math.random() < .5 ? 'none' : pick(BOT_JOBS) };
  if (n.c === 'none') n.bot.lv = 1;
  n.bot.sp = n.speed;
  const fk = Object.keys(D.FURNITURE).filter(k => k !== 'sbed' && (D.FURNITURE[k].price || 0) <= 8000);
  n.bot.home = { bh: 1, id: n.id, name, house: -1, hown: { style: 0, tier: 0, lv: rint(1, 6) }, furniture: [...new Set(Array.from({ length: rint(4, 9) }, () => pick(fk)))], fpos: {}, hlv: 0, yz: [], ycrops: {}, hdeco: {} };
  n.next = () => botNext(n); n.stay = () => botArrive(n);
  npcs.push(n); npcRosterDirty = true;
  if (!quiet) feed(`👋 ${name} เข้าเมือง`);
}
function botLeave(n, quiet) {
  const i = npcs.indexOf(n); if (i < 0) return;
  npcs.splice(i, 1); npcRosterDirty = true; const h = n.bot.home; if (h.house >= 0 && houses[h.house] === h) { houses[h.house] = null; wdAt = 0; } h.house = -1;
  if (!quiet) feed(`🚪 ${n.name} ออกจากเมือง`);
}
// every so often someone logs off or a new one arrives, keeping 3–6 around; bots level up and chat
let botLastT = now();
function botTick(t) {
  const dt = Math.min(2, (t - botLastT) / 1000); botLastT = t;
  for (const n of bots()) {
    const b = n.bot;
    if (b.busy && t > b.busy.until) b.busy = null;
    if (b.afk && t > b.afk) { b.afk = 0; npcRosterDirty = true; }
    const rd = b.veh && n.area === 'town' && !n.inside ? b.veh : '';   // 🛵 rides outdoors only, like players
    if (rd !== (b.rd || '')) { b.rd = rd; npcRosterDirty = true; }
    n.speed = b.sp * (b.pace || 1) * (rd ? D.VEHICLES[rd].speed : 1);
    b.en = BOTS.energy(b.en, dt, n.pose, b.busy?.d);   // ⚡ tires out like a player, rests to fill up
    if (b.busy?.d === 'work' && n.c !== 'none' && Math.random() < dt / 60) {                 // about one bit of work a minute, levels slow down like a player's
      b.xp += BOTS.xpStep(b.lv);
      if (b.xp >= 1) { b.xp = 0; b.lv++; npcRosterDirty = true; if (Math.random() < .5) botSay(n, pick(['เลเวลอัปแล้ว! 🎉', `Lv.${b.lv} แล้ว เย้`, 'อัปเลเวลอีกแล้ว 😆'])); }
    }
    if (Math.random() < dt / 150) botSay(n, pick(Math.random() < .5 ? BOT_SAY.any : BOT_SAY[n.c] || BOT_SAY.any));
  }
  if (t > botWorldAt) {
    botWorldAt = t + rnd(120, 300) * 1000;
    const n = pick(bots());
    if (BOTS_TALK && n && online.size) { const wm = { t: 'chat', w: 1, id: n.id, name: n.name, c: n.c, text: pick([...BOT_SAY.any, ...(BOT_SAY[n.c] || [])]), ts: now() }; chatLog.push(wm); if (chatLog.length > 40) chatLog.shift(); broadcast(wm); }
  }
  if (t > botEventAt) {
    botEventAt = t + rnd(40, 120) * 1000;
    // 🤖 a quiet town gets 3–6 AI players; they come and go one at a time (never vanishing right next to a player)
    const real = [...online.values()].filter(o => !isAdmin(o)).length;
    botWant = BOTS_OFF ? 0 : BOTS.want(real, botWant);
    if (BOTS_OFF) { for (const n of bots()) botLeave(n, true); return; }   // 🚫 AI players removed (user-set 6 Dec): all leave quietly, none come back
    const have = bots().length;
    if (have < botWant) botJoin(true);
    else if (have > botWant) {
      const away = bots().filter(n => !n.inside && ![...online.values()].some(o => areaId(o) === n.area && dist(o, n) < 16));
      if (away.length) botLeave(pick(away), true);
    }
  }
}
// a player said something near a bot (or named it in world chat): it answers after a moment, like a person typing
function botHear(a, text, world) {
  if (!BOTS_TALK) return;
  const cand = world ? bots().filter(n => text.includes(n.name)) : bots().filter(n => n.area === areaId(a) && dist(n, a) <= 8);
  const n = pick(cand); if (!n || n.bot.replyAt > now() || (!world && Math.random() < .35)) return;
  n.bot.replyAt = now() + 6000;
  const line = BOTS.reply(text);
  setTimeout(() => {
    if (!npcs.includes(n)) return;
    if (world) { const wm = { t: 'chat', w: 1, id: n.id, name: n.name, c: n.c, text: `@${a.name} ${line}`, ts: now() }; chatLog.push(wm); if (chatLog.length > 40) chatLog.shift(); broadcast(wm); }
    else botSay(n, line);
  }, rnd(1500, 4000));
}
const botPub = n => BOTS.pub(n, D.CAREERS);

// worker NPCs: where they walk and what they do there (only while no player has that job)
const ST_XY = id => { const s = ST[id]; return s ? [s.x, s.y] : null; };
const roomPts = (rid, pts) => { const r = ROOM[rid]; return pts.map(([dx, dy]) => [r.x + dx, r.y + dy]).filter(([x, y]) => !D.blocked(x, y)); };
const WORKERS = [
  { career: 'office', name: 'คุณเก่ง (พนักงาน)', area: 'r_office', look: { hair: 'black', shirt: 'white', pants: 'black' },
    pts: () => D.STATIONS.filter(s => s.type === 'chair' && !chairs[s.idx]).map(s => [s.x, s.y]), pose: () => (hourNow() >= D.SHIFT.start && hourNow() < D.SHIFT.end ? 'chair' : null), stay: () => rnd(40, 90) },
  // 🚫 เจ๊หมวย the market seller NPC is gone (user 17 Dec)
  // 🚫 หมอแนน the on-duty doctor NPC is gone (user 17 Dec)
  { career: 'rider', name: 'พี่บอย (ไรเดอร์)', area: 'town', pts: () => [ST_XY('door_restaurant'), ...D.STATIONS.filter(s => s.type === 'door' && s.area === 'town' && s.house === undefined).map(s => [s.x, s.y + .3])].filter(p => p && !D.blocked(p[0], p[1])), stay: () => rnd(3, 6), speed: 2.4 },
  { career: 'beggar', name: 'ตาผล (ขอทาน)', area: 'town', pts: () => [[51.5, 40.6], [64.5, 33.5], [76.5, 33.5], [27, 33.5]].filter(([x, y]) => !D.blocked(x, y) && ![...online.values()].some(o => Math.hypot(o.x - x, o.y - y) < 1)), pose: () => 'beg', stay: () => rnd(60, 160) },
  { career: 'police', name: 'ดาบชัย (สายตรวจ)', area: 'town', always: true, cop: true, pts: () => D.STATIONS.filter(s => s.area === 'town' && /^(crowd|door)$/.test(s.type) && s.house === undefined).map(s => [s.x, s.y + (s.type === 'door' ? .3 : 0)]).filter(([x, y]) => !D.blocked(x, y)), stay: () => rnd(4, 10), speed: 1.6 },
];
// the restaurant waiter (always there), and police patrols for the farm and the housing estate too
const areaPts = id => walkableIn(id).map(p => [p[0] + .5, p[1] + .5]);
WORKERS.push(
  { career: 'waiter', g: 'f', name: 'น้องฝน (เด็กเสิร์ฟ)', area: 'r_restaurant', always: true, desc: 'เด็กเสิร์ฟร้านอาหาร เดินเสิร์ฟอาหารและเก็บโต๊ะทั้งวัน', look: { hair: 'black', shirt: 'white', pants: 'black' }, pts: () => areaPts('r_restaurant'), stay: () => rnd(1.5, 4), speed: 1.7 },
  { career: 'police', name: 'จ่าแดง (สายตรวจ)', area: 'town', always: true, cop: true, pts: () => areaPts('town').filter(() => Math.random() < .05), stay: () => rnd(4, 10), speed: 1.6 },
  { career: 'police', name: 'จ่าต้น (สายตรวจหมู่บ้าน)', area: 'housing', always: true, cop: true, pts: () => areaPts('housing').filter(() => Math.random() < .08), stay: () => rnd(5, 12), speed: 1.6 },
);
WORKERS.forEach((w, i) => {
  const [x, y] = pick(w.pts().length ? w.pts() : walkableIn(w.area).map(p => [p[0] + .5, p[1] + .5]));
  npcs.push({ id: -(100 + i), worker: w, name: w.name, c: w.career, area: w.area, x, y, f: 6, path: [], wait: rnd(0, 3), on: false,
    g: w.g || 'm', look: { ...randLook(), ...(w.look || {}) }, speed: w.speed || 1.3, pose: null,
    next: () => { const p = w.pts(); return p.length ? pick(p) : null; }, stay: w.stay });
});
const workerOn = n => !!n.worker && (n.worker.always || ![...online.values()].some(a => a.career === n.worker.career && !a.down));
// the NPC doctor: treats waiting patients when no player doctor is around
function npcDoctor(n) {
  if (n.busyT > now() || [...online.values()].some(a => a.career === 'doctor' && !a.down)) return;   // player doctors get the patients
  const i = beds.findIndex(b => b && (b.npc || !b.down && (b.dz || []).length) && Math.hypot(ST['bed' + beds.indexOf(b)].x - n.x, ST['bed' + beds.indexOf(b)].y + .95 - n.y) < 1.6);
  if (i < 0) return;
  const pt = beds[i]; n.busyT = now() + 9000;
  if (pt.npc) { if (Math.random() < .5) { beds[i] = null; wdAt = 0; } else pt.health = Math.min(hCap(pt), pt.health + 20); return; }
  const d = pt.dz[0], fee = Math.min(450, Math.floor(pt.money));
  pt.money -= fee; cure(pt, d); pt.health = Math.min(hCap(pt), pt.health + 15); markMe(pt);
  toast(pt, `${n.name} รักษา${DZ[d].name}ให้แล้ว ค่ารักษา ${money(fee)} (หมอผู้เล่นถูกกว่า)`, '🩺');
  if (!(pt.dz || []).length) standUp(pt);
}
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
// 🌊 พี่คลื่น from another town (rules: server/klun.js): strolls about, drops in at the bar, runs off when spoken to
{
  const spots = D.STATIONS.filter(s => s.area === 'town' && /^(door|seat|pier|square)$/.test(s.type) && s.house === undefined).map(s => [Math.floor(s.x) + .5, Math.floor(s.y + (s.type === 'door' ? .6 : 0)) + .5]).filter(([x, y]) => !D.blocked(x, y));
  const [x, y] = pick(spots), bar = ST.door_bar;
  npcs.push({ id: -960, kl: 1, name: 'พี่คลื่น', of: 'klun', area: 'town', x, y, f: 6, path: [], wait: 1, g: 'm', look: { hair: 'black', shirt: 'white', pants: 'gray' }, speed: KLUN.WALK, stay: () => rnd(3, 9), spots,
    next() {
      if (this.runOut) { const o = this.runOut; this.runOut = null; return KLUN.flee(spots, [this.x, this.y], o); }   // out of the bar: runs on, away from its door
      this.speed = KLUN.WALK; const k = KLUN.next(this.inside, this.inside?.left);
      if (k === 'stay') { this.inside.left--; const w = walkableIn(this.area); return w.length ? pick(w).map(v => v + .5) : null; }
      if (k === 'out') { this.leaving = true; const e = this.inside.room.exit; return [e.x, e.y]; }
      if (k === 'bar' && bar) { this.goingIn = bar; return [bar.x, bar.y]; }
      return pick(spots);
    } });
}
function klunRun(n, a) {   // someone spoke to him: a word, and he is gone (out of the bar first)
  if (n.runT > now() || areaId(a) !== n.area || dist(a, n) > 5) return;
  n.runT = now() + 2500; n.hold = 0; n.wait = 0; n.speed = KLUN.RUN; n.goingIn = null; n.leaving = false;
  const goal = n.inside ? [n.inside.room.exit.x, n.inside.room.exit.y] : KLUN.flee(n.spots, [n.x, n.y], [a.x, a.y]);
  if (n.inside) n.leaving = true;
  n.path = goal && routeTo(n, goal, n.area) || []; if (!n.path.length) n.leaving = false;
  const msg = { t: 'chat', id: n.id, name: n.name, text: pick(KLUN.SAY), ts: now(), npc: 1 };
  for (const o of online.values()) if (o !== a && areaId(o) === n.area && dist(o, n) <= 14) send(o, msg);   // (whoever spoke to him sees his face and his word in a window)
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
// ------------------------------------------------------------------ 🏮 Loy Krathong (D.LK)
const LKR = require('./lk');
const lkOn = (t = now()) => LKR.on(D.LK, t);
const lkFest = () => dayKey() === D.LK.day;
const lkOf = a => LKR.of(a, D.LK);
const lkView = a => LKR.view(lkOf(a), D.LK, dayKey(), lkOn(), lkFest());
const lkRecent = [];   // the last floats (for floating together)
const lkFloats = [];   // krathongs still on the water (5 min): players arriving later see them, with the floater's name
const toArea = (area, msg) => { const m = JSON.stringify(msg); for (const o of online.values()) if (o.ws?.readyState === 1 && areaId(o) === area) o.ws.send(m); };
function lkFloat(a, s, m) {
  if (!lkOn()) return toast(a, 'ยังไม่ถึงช่วงเทศกาลลอยกระทง', '🏮', false);
  const K = D.LK.kinds[m.kind]; if (!K) return;
  if (!cd(a, 'lkf', 4000)) return;
  if (!pay(a, K.price)) return;
  const e = lkOf(a), d = dayKey(), x2 = lkFest() ? 2 : 1, wish = cleanText(m.wish || '', 40);
  const got = [], r = LKR.float(e, D.LK, d, x2);
  if (r.cash) { a.money += r.cash; a.earned = (a.earned || 0) + r.cash; got.push(money(r.cash)); }
  if (r.gems) { a.gems = (a.gems || 0) + r.gems; got.push('💎' + r.gems); }
  if (r.egg) { addItem(a, 'petegg', 1); got.push('🥚 ไข่สัตว์เลี้ยง!'); }
  joy(a, 6);
  if (LKR.finish(e, D.LK)) {
    const O = D.OUTFITS[D.LK.outfit], nm = a.gender === 'f' && O.nf ? O.nf : O.name;
    if ((a.outfits || []).includes(D.LK.outfit)) { a.gems = (a.gems || 0) + 100; got.push('💎100'); }
    else { a.outfits = [...(a.outfits || []), D.LK.outfit]; a.outfit = D.LK.outfit; got.push(`🎽 ${nm} (ใส่ให้แล้ว)`); sendRoster(); }
    feed(`🏮 ${a.name} ลอยกระทงครบ ${D.LK.need} วัน ได้${nm}!`);
  }
  const t = now(), x = +(s.x + rnd(-(s.fw || 2.5), s.fw || 2.5)).toFixed(2);
  const mate = LKR.mate(lkRecent, a, t, id => online.get(id));
  if (mate) { const b = online.get(mate.id); joy(a, 5); joy(b, 5); feed(`💕 ${a.name} กับ ${b.name} ลอยกระทงคู่กัน`); got.push('💕 ลอยคู่'); markMe(b); }
  a.sd = true; markMe(a); stat(a, 'krathong');
  const fl = { t: 'lkf', k: t, sp: K.sp, x, y: s.fy || 60.4, name: a.name, wish, pair: mate ? 1 : 0, area: s.area };
  LKR.keep(lkFloats, fl, t);
  toArea(s.area, fl);
  send(a, lkView(a));
  toast(a, `🪷 ลอย${K.name}แล้ว${wish ? ` · "${wish}"` : ''}${got.length ? ' · ได้ ' + got.join(' · ') : ' (วันนี้รับรางวัลครบแล้ว)'}`, '🪷');
}
function lkSky(a, s) {
  if (!lkOn()) return toast(a, 'ยังไม่ถึงช่วงเทศกาลลอยกระทง', '🏮', false);
  if (!cd(a, 'lks', 5000)) return;
  const e = lkOf(a), free = lkFest() && e.skyFree !== dayKey();
  if (!free && !pay(a, D.LK.sky)) return;
  if (free) e.skyFree = dayKey();
  joy(a, 4); a.sd = true; markMe(a);
  toArea('temple', { t: 'lks', x: +(s.x + rnd(-1.5, 1.5)).toFixed(2), y: s.y - .5, name: a.name });
  toast(a, `🏮 ปล่อยโคมลอยแล้ว${free ? ' (ฟรีในวันลอยกระทง)' : ''} ขอให้ทุกข์โศกลอยไปกับโคม`, '🏮');
}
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
  switch (m.t) {
    case 'p': return move(a, m);
    case 'znjoin': { if (!zn || zn.ph !== 'warn') return; if (m.ok) { zn.joined.add(a.id); toast(a, '✅ ลงทะเบียนร่วมคืนปล่อยผีแล้ว! ออกมารอนอกอาคารเลย', '🧟'); } else { zn.joined.delete(a.id); toast(a, '🛡️ ข้ามคืนปล่อยผีรอบนี้แล้ว ใช้ชีวิตและเข้าบ้านได้ตามปกติ', '🛡️'); } return znSendAll(); }
    case 'cujoin': { if (!cu || cu.ph !== 'warn' || a.guest) return; if (m.ok) { cu.joined.add(a.id); toast(a, '✅ เข้าร่วม "ใครคือคนร้าย" แล้ว! รอเริ่มเกม', '🕵️'); } else cu.joined.delete(a.id); cuSendAll(); return; }
    case 'cuvote': { if (!cu || cu.ph !== 'vote' || !cu.alive.has(a.id)) return; const v = +m.id; if (cu.votes.has(a.id)) return toast(a, 'โหวตไปแล้วรอบนี้', '🗳️', false); if (v === a.id || !cu.alive.has(v)) return; cu.votes.set(a.id, v); toast(a, `🗳️ โหวต ${online.get(v)?.name || ''} แล้ว`, '🗳️'); send(a, cuState(a)); return; }
    case 'wwjoin': { if (!ww || ww.ph !== 'warn') return; if (m.ok) { ww.joined.add(a.id); toast(a, '✅ ลงทะเบียนร่วมคืนหมาป่าแล้ว! เตรียมวิ่งหนีได้เลย', '🐺'); } else { ww.joined.delete(a.id); toast(a, '🛡️ ข้ามคืนหมาป่ารอบนี้แล้ว ใช้ชีวิตและเข้าบ้านได้ตามปกติ', '🛡️'); } return wwSendAll(); }
    case 'haunt': return hgOp(a, m);
    case 'kick': return fbKick(a, m);
    case 'chat': {                          // local chat: only people near you see it (bubble over your head)
      const raw = cleanText(m.text, 120), text = clean(m.text, 120); if (!text) return;
      if (isAdmin(a) && /^\/restoregang\b/.test(raw)) return adminGangRestore(a, raw);
      if (isAdmin(a) && /^\/(backup|restore)\b/.test(raw)) return adminBackupCmd(a, raw);
      if (isAdmin(a) && /^all(\s|$)/i.test(text)) {   // admin: "all <text>" replaces the ticker notice for everyone, "all" alone restores the CBT notice
        announceText = text.slice(3).trim();
        broadcast({ t: 'announce', text: announceText }); bugsDirty = true; dirty = true;   // kept across restarts
        return toast(a, announceText ? 'ตั้งประกาศแถบด้านบนให้ทุกคนแล้ว' : 'กลับไปใช้ประกาศ CBT เดิมแล้ว', '📢');
      }
      if (!isAdmin(a) && muted(a)) return;
      { const c = TM.cheat(a, raw, dayKey()); if (c) { if (!c.again) joy(a, 3); return send(a, { t: 'egg', k: 'cheat', n: c.n, again: c.again ? 1 : 0 }); } }   // 📕 a cheat code from a tome page: only you see it
      { const r = recentChat.get(lk(a)) || []; r.push(raw); if (r.length > 8) r.shift(); recentChat.set(lk(a), r); }
      const runChatEgg = (a0, raw0) => {
        const h0 = areaId(a0);
        const bdayN = npcs.find(n => n.fid && sees(a0, n.fid) && areaId(n) === h0 && dist(a0, n) <= 5 && FOLK_DEF[n.fid] && folkBday(FOLK_DEF[n.fid]));
        const bdayDef = bdayN ? FOLK_DEF[bdayN.fid] : Object.values(FOLK_DEF).find(d => d.desk && folkBday(d) && d.sts.some(id => ST[id] && (ST[id].area || 'town') === h0 && dist(a0, ST[id]) <= 6)) || null;   // 🎂 shop staff stay at their counter (not in npcs)
        const eg = EG.checkChat(raw0, {
          hour: hourNow(),
          rain: ev('rain'),
          nearSquare: h0 === 'town' && ST.square && dist(a0, ST.square) <= 8,
          nearFountain: h0 === 'town' && ST.wish && dist(a0, ST.wish) <= 7,
          inTemple: h0 === 'temple',
          inHaunt: h0 === 'haunt' || String(h0 || '').startsWith('r_haunt'),
          inToxic: h0 === 'toxic',
          bdayNpc: bdayDef ? bdayDef.name.replace(/\s*\(.*$/, '') : null,
        });
        if (!eg) return;
        if (eg.id === 'ritual_3') {
          const tNow = now();
          for (const [uid, ts] of ritualLog) if (tNow - ts > 20000) ritualLog.delete(uid);
          ritualLog.set(a0.id, tNow);
          if (ritualLog.size >= 3) {
            const ids = [...ritualLog.keys()]; ritualLog.clear();
            const nms = [];
            for (const uid of ids) { const u = online.get(uid); if (u) { nms.push(u.name); funEgg(u, 'ritual_3', {}, true); } }
            feed(`🕯️ น้ำพุกลางเมืองสั่นสะเทือน... ${nms.slice(0, 3).join(', ')} เพิ่งปลุกบางอย่างขึ้นมา!`);
          } else toast(a0, `🕯️ น้ำพุสั่นเบาๆ... เหมือนต้องมีคนช่วยเรียกพร้อมกันอีก ${3 - ritualLog.size} คน`, '🕯️');
        } else if (eg.id === 'hood_5') {
          const clue = EG.HOOD_LINES[Math.floor(Math.random() * EG.HOOD_LINES.length)];
          funEgg(a0, 'hood_5', { clue }, true);
        } else if (eg.id === 'chat_sathu') {
          const e0 = eggOf(a0), dk = dayKey();
          if (e0.sathuD !== dk) { e0.sathuD = dk; if (!funEgg(a0, 'chat_sathu')) { joy(a0, 10); addVirtue(a0, 5); markMe(a0); sendRoster(); toast(a0, '🙏 สาธุ! จิตใจผ่องใส ความสุข +10 · ความดี +5', '🙏'); } }
        } else if (eg.id === 'chat_hbd' && bdayDef) {
          const e0 = eggOf(a0), hk = bdayDef.id + '@' + JSON.stringify(D.dateAt(now()));   // 🎂 every birthday folk, once per their birthday (the egg itself pays once)
          if (e0.hbd !== hk) { e0.hbd = hk; if (!funEgg(a0, 'chat_hbd', { npc: eg.npc })) toast(a0, `${eg.npc}ยิ้มกว้าง "ขอบคุณที่จำวันเกิดได้นะ!" · ความสนิท +3`, '🎂'); folkAdd(a0, bdayDef, 3, '🎂 อวยพรวันเกิด'); }
        } else funEgg(a0, eg.id, { name: a0.name }, true);
      };
      if (m.ch === 'gang') {                  // gang chat: only members read it (orange), kept per gang
        const g = gangOf(a); if (!g) return toast(a, 'คุณยังไม่มีแก๊ง เข้าร่วมหรือตั้งแก๊งได้ในแอป 🏴', '🏴', false);
        if (!cd(a, 'gchat', 1200)) return;
        const gm = { t: 'chat', g: 1, gn: g.name, id: a.id, name: a.name, c: a.career, text, ts: now(), vl: VIP.lvOf(a.paidThb) || 0, vg: VIP.glowOn(a, now()) ? 1 : 0, ...(isAdmin(a) ? { adm: 1 } : {}) };
        g.chat = [...(g.chat || []), gm].slice(-30); gdirty();
        for (const o of online.values()) if (o.gang === g.id && g.mem[lk(o)] && !blocks(o, a)) send(o, gm);
        return quest(a, 'chat');
      }
      if (m.ch === 'world') {                 // town-wide chat: everyone reads it in the chat box, no bubble over the head
        if (!cd(a, 'wchat', 3000)) return;
        const wm = { t: 'chat', w: 1, id: a.id, name: a.name, c: a.career, text, ts: now(), vl: VIP.lvOf(a.paidThb) || 0, vg: VIP.glowOn(a, now()) ? 1 : 0, ...(isAdmin(a) ? { adm: 1, ac: admCol(a) } : {}) };
        chatLog.push(wm); if (chatLog.length > 40) chatLog.shift();
        for (const o of online.values()) if (!blocks(o, a)) send(o, wm); botHear(a, text, true); nbWelcomeChat(a);
        if (sig0337.until > now() && raw.includes('ฉันอยู่ตรงนี้')) { sig0337.until = 0; funEgg(a, 'signal_0337', { name: a.name }, true); feed(`📡✨ ${a.name} ตอบรับสัญญาณแทรก 03:37 เป็นคนแรกของเมือง!`); }
        runChatEgg(a, raw);
        return quest(a, 'chat');            // the chat box has no 'near' tab now, so town chat counts for the chat quests
      }
      if (!cd(a, 'chat', 800)) return;
      const msg = { t: 'chat', id: a.id, name: a.name, av: a.avatar, c: a.career, text, ts: now(), ...(isAdmin(a) ? { adm: 1 } : {}) };
      const here = areaId(a);
      runChatEgg(a, raw);
      let heard = 0;
      for (const o of online.values()) if (areaId(o) === here && dist(o, a) <= 14 && sameDim(a, o) && !blocks(o, a)) { send(o, msg); if (o !== a) heard++; }
      const nb = bots().filter(n => n.area === here && dist(n, a) <= 14).length; heard += nb; botHear(a, text, false);
      if (!heard) toast(a, 'ไม่มีใครอยู่ใกล้พอจะได้ยิน (โทรหาเพื่อนได้ใน 📱)', '💬', false);
      else if (cd(a, 'chatjoy', 20000, true)) joy(a, 2);
      return quest(a, 'chat');
    }
    case 'act': return act(a, m);
    case 'ledger': { ledSweep(a); return send(a, { t: 'ledger', list: (a.ledger || []).slice(-150) }); }
    case 'rename': {                        // the name-change card: 💎10
      if (!cd(a, 'rename', 5000)) return;
      const nm = String(m.name || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim();
      if (nm.length < 2 || nm.length > 16) return toast(a, 'ชื่อต้องยาว 2–16 ตัวอักษร', '✏️', false);
      if (nm === a.name) return toast(a, 'ชื่อนี้คือชื่อเดิมของคุณ', '✏️', false);
      if (impersonates(nm)) return toast(a, SF.badName(nm) ? 'ชื่อนี้มีคำไม่สุภาพ ลองชื่ออื่นนะ' : 'ห้ามตั้งชื่อเลียนแบบแอดมินหรือทีมงาน', '✏️', false);
      if ([...accounts.values()].some(o => o !== a && String(o.name).toLowerCase() === nm.toLowerCase()) || ghosts?.some?.(g => String(g.name).toLowerCase() === nm.toLowerCase())) return toast(a, 'ชื่อนี้มีคนใช้แล้ว', '✏️', false);
      const card = !a.freeRn && (a.rnCard || 0) > 0, cost = a.freeRn || card ? 0 : 100; if (!godInf(a) && (a.gems || 0) < cost) return toast(a, `เพชรไม่พอ เปลี่ยนชื่อใช้ 💎${cost} (มี 💎${a.gems || 0})`, '💎', false);
      if (!godInf(a)) a.gems -= cost; if (card) a.rnCard--; a.freeRn = 0;
      const old = a.name; a.name = nm; a.sd = true; dirty = true; markMe(a); sendRoster();
      feed(`✏️ ${old} เปลี่ยนชื่อเป็น ${nm}`);
      return toast(a, card ? `เปลี่ยนชื่อเป็น "${nm}" แล้ว · ใช้บัตรเปลี่ยนชื่อ 1 ใบ` : `เปลี่ยนชื่อเป็น "${nm}" แล้ว · ใช้ 💎${cost}`, '✏️');
    }
    case 'gang': { if (a.down) return; if (!cd(a, 'gang', 300, true)) return; gangOp(a, m); if (['create', 'accept', 'leave', 'kick', 'disband', 'rename'].includes(m.op)) sendRoster(); return; }
    case 'visit': { if (a.down) return; const o = byPhone.get(String(m.p || '')); if (!o || !o.ws || !o.hown || hidden(o)) return toast(a, 'เพื่อนคนนี้ไม่ได้ออนไลน์อยู่ หรือยังไม่มีบ้าน', '🏡', false); return goHome(a, o); }
    case 'morder': { if (!cd(a, 'morder', 1500, true)) return; return placeMarketOrder(a, m); }
    case 'mailclaim': return mailClaim(a, m.id, m.pick);
    case 'refcode': return refSend(a);
    case 'refuse': { if (!cd(a, 'refuse', 2000, true)) return; refUse(a, m.code); return refSend(a); }
    case 'lotto': { if (!cd(a, 'lotto', 400, true)) return; return lottoOp(a, m); }
    case 'fair': {                       // the end of a fair mini-game: the score is checked against how long the game took
      const g = a.fairG;
      if (g && m.op === 'grab' && g.k === 'claw' && m.id === g.id && g.grab == null) {   // 🧸 the claw closes: tell only now whether that toy holds
        const x = +m.x; if (!Number.isFinite(x)) return;
        let i = -1, best = D.ARCADE.claw.aim; g.toys.forEach((t, j) => { const d = Math.abs(t.x - x); if (d <= best) { best = d; i = j; } });
        g.grab = i; g.gx = x; return send(a, { t: 'clawgrab', i, hold: i >= 0 ? g.hold[i] : 0 });
      }
      if (!g || m.op !== 'end' || m.id !== g.id) return; a.fairG = null;
      if (g.hq) return hqGameEnd(a, g, m);
      if (g.arc) return arcEnd(a, g, m);
      const G0 = D.FAIR.games[g.k], secs = (now() - g.t) / 1000;
      const sc = Math.max(0, Math.min(G0.max, Math.floor(+m.score) || 0)), ok = secs >= G0.min && secs < 180, cash = ok ? G0.pay[Math.min(sc, G0.pay.length - 1)] || 0 : 0;
      const got = [];
      if (cash) { a.money += cash; a.earned = (a.earned || 0) + cash; got.push(money(cash)); }
      if (ok && sc >= G0.max) {
        const _fd = dayKey(); if (a.fairGD !== _fd) { a.fairGD = _fd; a.fairGN = 0; }
        a._fairMax = (a._fairMax || 0) + 1; if (a._fairMax >= 5 && !isAdmin(a)) sus(a, 'fair_max');
        if ((a.fairGN || 0) < 3) { a.fairGN = (a.fairGN || 0) + 1; a.gems = (a.gems || 0) + 1; got.push('💎1'); }
        addItem(a, 'parkplush', 1); got.push('🧸 ตุ๊กตารางวัลใหญ่'); feed(`🎪 ${a.name} เล่น${G0.name}ได้คะแนนเต็ม!`);
      } else { a._fairMax = 0; }
      joy(a, 5); markMe(a); stat(a, 'fairgame');
      return toast(a, `${G0.name}: ได้ ${sc} คะแนน${got.length ? ' · รางวัล ' + got.join(' · ') : ' · เสียดายจัง ลองใหม่นะ'}`, '🎪', !!got.length);
    }
    case 'lkv': { if (!cd(a, 'lkv', 600, true)) return; return send(a, lkView(a)); }
    case 'ev7': { if (!cd(a, 'ev7', 600, true)) return; ev7Mark(a); if (m.op === 'claim') return ev7Claim(a); return send(a, ev7View(a)); }   // (view also counts today for players who stayed online past midnight)
    case 'review': {   // 📝 vote 1–4 on the admin's question · the admin asks / closes / lists
      if (!cd(a, 'review', 400, true)) return;
      const p = reviews.find(x => x.id === +m.id);
      if (m.op === 'vote') { const e = RV.vote(p, lk(a), m.n); if (e) return toast(a, e, '📝', false); dirty = true; return send(a, { t: 'review', op: 'res', p: RV.view(p, lk(a)) }); }
      if (m.op === 'answer') { const e = RV.answer(p, { l: lk(a), n: a.name }, m, now()); if (e) return toast(a, e, '📝', false); dirty = true; return send(a, { t: 'review', op: 'res', p: { ...RV.view(p, lk(a)), sent: 1 } }); }   // ✏️ typed, only admins read it
      if (!isAdmin(a)) return;
      if (m.op === 'new') { const id = Math.max(0, ...reviews.map(x => x.id)) + 1, r = RV.make(reviews, m.q, id, now()); if (typeof r === 'string') return toast(a, r, '📝', false);
        dirty = true; for (const o of online.values()) send(o, { t: 'review', op: 'ask', p: RV.view(r, lk(o)) }); toast(a, 'ส่งคำถามให้ผู้เล่นทุกคนแล้ว', '📝'); }
      else if (m.op === 'close' && p) { p.open = !p.open; dirty = true; }
      else if (m.op === 'del' && p) { reviews = reviews.filter(x => x !== p); dirty = true; }
      return send(a, { t: 'review', op: 'list', list: [...reviews].reverse().map(x => RV.full(x, lk(a))) });
    }
    case 'idea': { if (!cd(a, 'idea', 300, true)) return; if (m.op === 'list') return ideaView(a, m.sort); return ideaOp(a, m); }
    case 'grev': {
      if (!cd(a, 'grev', 400, true)) return;
      const l = lk(a);
      if (m.op === 'list') return send(a, grevView(a));
      if (m.op === 'post') {
        if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะเขียนรีวิวเกมได้นะ', '⭐', false);
        if (muted(a)) return;
        if (!cd(a, 'grevp', 5000)) return toast(a, 'รอสักครู่ก่อนส่งรีวิวอีกครั้ง', '⏳', false);
        const stars = clamp(Number.isFinite(+m.stars) ? Math.floor(+m.stars) : 5, 1, 5);
        const text = cleanText(m.text, 240);
        if (text.length < 2) return toast(a, 'พิมพ์ข้อความรีวิวอย่างน้อย 2 ตัวอักษรนะ', '⭐', false);
        const cur = gameReviews.find(r => r.l === l);
        if (cur) { cur.stars = stars; cur.text = text; cur.name = a.name; cur.c = a.career; cur.t = now(); }
        else { const id = Math.max(0, ...gameReviews.map(r => r.id || 0)) + 1; gameReviews.push({ id, l, name: a.name, c: a.career, stars, text, t: now(), likes: [] }); }
        saveGrevDisk(); gdirty(); toast(a, cur ? '⭐ อัปเดตรีวิวเกมของคุณแล้ว ขอบคุณมาก!' : '⭐ ส่งรีวิวเกมเรียบร้อย ขอบคุณสำหรับคำติชมนะ!', '⭐');
        return send(a, grevView(a));
      }
      if (m.op === 'like') {
        if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะกดถูกใจรีวิวได้นะ', '⭐', false);
        if (!cd(a, 'grevl', 800, true)) return;
        const r = gameReviews.find(x => x.id === +m.id); if (!r) return;
        const L = (r.likes ||= []), i = L.indexOf(l);
        if (i >= 0) L.splice(i, 1); else L.push(l);
        saveGrevDisk(); gdirty(); return send(a, grevView(a));
      }
      if (m.op === 'del') {
        const r = gameReviews.find(x => x.id === +m.id); if (!r) return;
        if (r.l !== l && !isMod(a)) return;
        gameReviews = gameReviews.filter(x => x !== r); saveGrevDisk(); gdirty();
        toast(a, 'ลบรีวิวแล้ว', '🗑️'); return send(a, grevView(a));
      }
      return;
    }
    case 'mayor': { if (a.down) return; if (!cd(a, 'mayor', 400, true)) return; return mayorOp(a, m); }
    case 'pay': { if (!cd(a, 'pay', 800, true)) return; return payOp(a, m); }
    case 'tpass': { if (!cd(a, 'tpass', 300, true)) return; return passOp(a, m); }
    case 'gemswap': {   // 💎 → ฿: 1 gem = GEM_RATE baht, at most GEM_DAY gems a day
      if (!cd(a, 'gsw', 800, true)) return;
      if (godInf(a)) return toast(a, 'แอดมินเพชรไม่จำกัด แลกเป็นเงินไม่ได้', '💎', false);
      const d = dayKey(), u = a.gsw?.d === d ? a.gsw : (a.gsw = { d, n: 0 }), n = Number.isFinite(+m.n) ? Math.floor(+m.n) : 0;
      if (n < 10) return toast(a, 'แลกขั้นต่ำ 💎10', '💎', false);
      if (u.n + n > GEM_DAY) return toast(a, `วันนี้แลกได้อีก 💎${GEM_DAY - u.n} (วันละไม่เกิน 💎${GEM_DAY})`, '💎', false);
      if ((a.gems || 0) < n) return toast(a, `เพชรไม่พอ (มี 💎${a.gems || 0})`, '💎', false);
      a.gems -= n; u.n += n; const got = n * GEM_RATE; a.money += got; ledAdd(a, got, `💎 แลกเพชร ${n} เม็ด`); a.sd = true; markMe(a);
      return toast(a, `แลก 💎${n} ได้ ${money(got)} แล้ว · วันนี้แลกไป 💎${u.n}/${GEM_DAY}`, '💎');
    }
    case 'bankop': { if (a.down) return; if (!cd(a, 'bankop', 400, true)) return; if (!['deposit', 'withdraw', 'borrow', 'repay'].includes(m.op)) return; return bankOp(a, { a: m.op, amt: m.amt }); }   // banking from the phone app
    case 'rideoff': { if (a.fun) { rideOff(a); markMe(a); } return; }
    case 'stock': { if (a.down) return; if (!cd(a, 'stock', 400, true)) return; return stockTrade(a, m); }   // trading from the phone app
    case 'hold': { if (!cd(a, 'hold', 250, true) || !HOLD.hold(a, m, D.ITEMS)) return; markMe(a); sendRoster(); return; }   // ✋ an item from the bag in the hand (everyone sees it)
    case 'umbcol': { if (!hasUmb(a) || !(m.c >= 0 && m.c < 6) || !cd(a, 'umbcol', 1000)) return; a.umbc = m.c | 0; markMe(a); sendRoster(); return toast(a, '🎨 เปลี่ยนสีร่มแล้ว', '☂️'); }
    case 'umbbuy': {                         // buying from the umbrella man (only while he is in the square)
      const n = umbNpc(); if (!n || areaId(a) !== n.area || dist(a, n) > 3.5) return toast(a, 'เดินเข้าไปใกล้ลุงชัยอีกนิด', '☂️', false);
      if (!ev('rain')) return toast(a, 'ลุงชัยเก็บร้านแล้ว รอฝนตกครั้งหน้านะ', '☂️', false);
      if (CRIME.refuses(a, 'buy')) return toast(a, 'ลุงไม่ขายให้โจรหรอก ไปทำความดีมาก่อนเถอะ', '🦹', false);
      if (hasUmb(a)) return toast(a, 'มีร่มอยู่ในกระเป๋าแล้ว ใช้ได้ตลอด ไม่ต้องซื้อเพิ่ม', '☂️', false);
      if (!pay(a, UMB.price)) return;
      if (m.c >= 0 && m.c < 6) a.umbc = m.c | 0;   // 🎨 the colour picked at uncle Chai's
      addItem(a, 'umbrella', 1); markMe(a); sendRoster();
      return toast(a, `ซื้อ ☂️ร่มกันฝน ${money(UMB.price)} · กางให้เองตอนฝนตกข้างนอก ไม่เปียก ไม่เป็นหวัด`, '☂️');
    }
    case 'mine.hit': {   // ☠️ swing the pickaxe at a rock / ore in the toxic forest
      const n = a.tox?.nodes[+m.i]; if (!n || areaId(a) !== 'toxic' || a.down || Math.hypot(a.x - n.x, a.y - n.y) > TX.CFG.reach) return;
      if (!cd(a, 'mine', TX.CFG.hitMs, true)) return;
      const r = TX.hit(n, GR.level(a, 'pick'), a.energy); if (r.err) return toast(a, r.err, '⛏️', false);
      a.energy = Math.max(0, a.energy - r.energy * D.ENERGY_MUL); send(a, { t: 'tnode', i: n.i, hp: n.hp });
      if (r.broke) { stat(a, 'mined'); const g = Object.entries(r.got); for (const [k, q] of g) addItem(a, k, q);
        if (g.length) toast(a, 'ได้ ' + g.map(([k, q]) => `${D.ITEMS[k].icon}${D.ITEMS[k].name} x${q}`).join(' ') + (g.some(([k]) => k.startsWith('or_')) ? ' · ถลุงที่ 🔨 โรงช่าง' : ''), '⛏️'); }
      markMe(a); return;
    }
    case 'npctalk': { const n = npcs.find(x => x.id === m.id); if (n?.kl) return klunRun(n, a); if (n) { BEF.wait(n, a, now()); eggMayor(a, n); if (n.fid) folkTalk(a, n); } return; }
    case 'npchold': { const n = npcs.find(x => x.id === m.id); if (n) BEF.wait(n, a, now(), true); return; }   // 💬 your window with them is still open: they wait
    case 'folkgift': return folkGift(a, m);
    case 'folklove': return folkLove(a, m);
    case 'folkdo': return folkDo(a, m);
    case 'folktalk': return folkTalkDesk(a, m);
    case 'fam': return famOp(a, m);
    case 'story': return storyAdv(a, m);
    case 'ms': return msAct(a, m);
    case 'tg': { if (m.op === 'skip' && TGD.skip(a, now())) { markMe(a); toast(a, 'ปิดคู่มือเมืองแล้ว', '📘'); } return; }
    case 'storylog': return storyLog(a, m);
    case 'folks': return send(a, folksView(a));
    case 'coop': return send(a, coopView(a));
    case 'xtra': return xtraSend(a);
    case 'n3': return n3Claim(a);
    case 'nm': return nmOp(a, m);
    case 'spon': return sponOp(a, m);
    case 'ghost': return ghostBoard(a);
    case 'proj': return m.op === 'give' ? projGive(a, m) : m.op === 'use' ? projUse(a, m) : send(a, projView(a));

    case 'lifeGoal': return selectLifeGoal(a, m.id);
    case 'achclaim': return achClaim(a, String(m.id || 'all'));
    case 'achsync': return achSweep(a);
    case 'minigame': {                      // (mini-games were removed from the game)
      return;
      const max = { math: 40, mail: 45, memo: 30 }[m.game]; if (!max) return;
      if (a.desk >= 0) {                    // students: just something to break the boredom (a little happiness, no money)
        if (!cd(a, 'minigame', 15000, true)) return;
        const sc = clamp(Math.floor(+m.score) || 0, 0, max); joy(a, sc >= 10 ? 4 : 2);
        return toast(a, `🎮 คะแนน ${sc} · หายเบื่อแล้ว ความสุข +${sc >= 10 ? 4 : 2}`, '🎮');
      }
      if (a.career !== 'office' || !(a.chair >= 0) || !cd(a, 'minigame', 15000, true)) return;
      const sc = clamp(Math.floor(+m.score) || 0, 0, max), day = D.dayAt(now());
      if (a.mgDay !== day) { a.mgDay = day; a.mgPaid = 0; }
      const bonus = Math.min(300 - a.mgPaid, Math.round(sc * 2 * jobPay(a)));
      joy(a, sc >= 10 ? 3 : 1);
      if (bonus > 0) { a.mgPaid += bonus; earn(a, bonus); return toast(a, `🎮 คะแนน ${sc} · โบนัส ${money(bonus)} ความสุข +${sc >= 10 ? 3 : 1}${a.mgPaid >= 300 ? ' (ครบโบนัสวันนี้แล้ว)' : ''}`, '🎮'); }
      return toast(a, `🎮 คะแนน ${sc} · ความสุขเพิ่มขึ้น (โบนัสเงินวันนี้ครบแล้ว)`, '🎮');
    }
    case 'enter': return enterRoom(a, m);
    case 'exit': return exitRoom(a);
    case 'toss': {                          // 🗑️ throw items away from the bag
      const it = D.ITEMS[m.item], have = a.inv?.[m.item] || 0, n = Math.min(have, Math.max(1, Math.floor(+m.n) || 1)); if (!it || !have || !cd(a, 'toss', 300)) return;
      addItem(a, m.item, -n); markMe(a); return toast(a, `🗑️ ทิ้ง ${it.icon || ''}${it.name} ${n} ชิ้นแล้ว`, '🗑️');
    }
    case 'box': {                           // 📦 home storage box: only inside your own house, once crafted
      if (!(a.furniture || []).includes('cr_box')) return toast(a, 'ต้องมี 📦 กล่องเก็บของก่อน คราฟได้ที่ 🔨 โรงช่างคราฟ', '📦', false);
      const h = holdsHome(a); if (h < 0 || D.roomAt(a.x, a.y)?.house !== h) return toast(a, 'เปิดกล่องเก็บของได้เฉพาะในบ้านตัวเอง', '🏡', false);
      if (!cd(a, 'box', 250)) return;
      const r = BOX.move(a, m.a === 'take' ? 'take' : 'put', String(m.item || ''), m.n, D); if (!r.ok) return toast(a, r.msg, '📦', false);
      markMe(a); return toast(a, r.msg, '📦');
    }
    case 'use': return D.ITEMS[m.item]?.egg ? (cd(a, 'use', 600) && hatchEgg(a, m.item)) : useItem(a, m.item);
    case 'nbev': { if (NBM.CLIENT_EV.includes(m.k)) NBM.mark(a, m.k, now()); return; }
    case 'nb.eggname': {                   // 🥚 name the newcomer's egg (the pet keeps the name)
      const e = NBM.isV2(a) && a.nb.egg; if (!e || e.h) return;
      const nm = clean(String(m.name ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ''), 12); if (!nm) return;
      e.n = nm; a.sd = true; markMe(a); nbEv(a, 'eggname'); nxEv(a, 'eggname'); return;
    }
    case 'ob.talk': { const p = ST[String(m.st || '')]; if (p && areaId(a) === p.area && dist(a, p) <= 5) obEv(a, 'talk:' + m.st); return; }   // 🎓 goal 1: talked to the staff member, standing at their desk
    case 'ob.skip': { if (OB.skip(a, now())) { markMe(a); send(a, { t: 'ob', s: a.ob.s, skip: 1 }); nxStart(a, 1); } return; }   // 🎓 the small ข้าม button
    case 'brd': return brdMsg(a, m);   // 🥚 pet breeding
    case 'tour': return tourMsg(a, m);   // 📔 the town book
    case 'next': return nxMsg(a, m);   // 🪧 the three signs
    case 'nb.cs': { if (COACH.setStep(a, m.s)) { a.sd = true; markMe(a); } return; }   // 🧭 coach progress from the phone
    case 'nb.eggpet': {                    // 🤚 pat the egg
      if (!a.nb || !cd(a, 'eggpet', 800, true)) return;   // counts even with no egg yet (old path gets it at the end) or once it hatched: nobody gets stuck on this step
      const e = a.nb.egg; if (e && !e.h) { e.pat = (e.pat || 0) + 1; if (e.pat <= 5) { if (e.at) e.at = Math.max(now() + 60e3, e.at - 60e3); joy(a, 2); } if (COACH.hatchNow(a, e)) { e.at = now(); nbDaily(a); } a.sd = true; markMe(a); }   // 🧭 coach: the 6th pat hatches it
      nbEv(a, 'eggpet'); return;
    }
    case 'nb.pwa': {                       // 📲 added to the home screen (the phone reports it runs standalone): 💎50 once
      if (a.pwa || !m.on || !a.nb || (a.playMin || 0) < 30) return;   // after 30 minutes of real play (the phone's claim can't be checked; this keeps fresh alts from farming it)
      a.pwa = 1; a.gems = (a.gems || 0) + 50; a.sd = true; markMe(a);
      return toast(a, 'ขอบคุณที่เพิ่มเกมลงหน้าจอ! รับ 💎50 แล้ว', '📲');
    }
    case 'pn': a.pn = String(m.k || '').slice(0, 24); return;   // the window that is open (its name only): for an admin who follows this player
    case 'spec': { const id = Math.trunc(+m.id) || 0; if (a.specOn !== id) { a.specOn = id; specChanged(); } return; }
    case 'pet.leash': { if (!a.leash) return toast(a, 'ซื้อสายจูงได้ที่ร้านสัตว์เลี้ยง', '🦮', false); a.leashOn = a.leashOn ? 0 : 1; markMe(a); sendRoster(); return toast(a, a.leashOn ? 'ใส่สายจูงแล้ว' : 'ถอดสายจูงแล้ว', '🦮'); }
    case 'pet.name': {
      if (!(a.pets || []).includes(m.id)) return;
      const nm = clean(m.name, 12); if (nm && impersonates(nm)) return toast(a, 'ชื่อนี้ใช้ไม่ได้', '🐾', false);
      a.pnames = { ...(a.pnames || {}) }; if (nm) a.pnames[m.id] = nm; else delete a.pnames[m.id];
      markMe(a); sendRoster(); return toast(a, nm ? `ตั้งชื่อว่า "${nm}" แล้ว` : 'ลบชื่อแล้ว', '🐾');
    }
    case 'pet.call': {                                     // bring one out (or put it away with an empty id)
      if (m.id && !(a.pets || []).includes(m.id)) return;
      a.pet = m.id || ''; markMe(a); sendRoster();
      return toast(a, a.pet ? `เรียก${D.PETS[a.pet].icon}${D.PETS[a.pet].name}ออกมาแล้ว` : 'เก็บสัตว์เลี้ยงแล้ว', '🐾', false);
    }
    case 'rod': {                                          // hold another rod from the bag
      if (!(a.rods || []).includes(m.id) || a.cast) return;
      a.rodEq = m.id; markMe(a); return toast(a, `ถือ${D.RODS[m.id].icon}${D.RODS[m.id].name}แล้ว`, '🎣');
    }
    case 'rest': {
      if (a.down) return;
      if (riding(a) && passengersOf(a).length) return flingOff(a);   // 🤸 the driver's rest button flings passengers off
      if (m.on === false) { if (a.pose === 'rest') { a.pose = null; sendRoster(); markMe(a); } return; }
      standUp(a); a.pose = 'rest'; markMe(a); sendRoster();
      return toast(a, 'นั่งพักหลับตา ช่วยแก้ง่วง · อยากได้พลังงานและเลือดคืน ไปเล่นสวนสนุก 🎡 หรือนอนที่เตียงในบ้าน 🛏️ · เดินเพื่อลุก', '😌');
    }
    case 'beg': {                           // beggars can sit down anywhere
      if (a.down || !need(a, 'beggar')) return;
      if (m.on === false || a.pose === 'beg') { if (a.pose === 'beg') { standUp(a); markMe(a); toast(a, 'เลิกนั่งขอทานแล้ว', '🥣'); } return; }
      if (depressed(a)) return toast(a, 'ไม่มีจิตใจจะทำอะไร...', '😞', false);
      standUp(a); a.pose = 'beg'; a.seat = null; if (now() - (a.begT || 0) > 60000) a.begAt = now() + rint(4, 8) * 1000; markMe(a); sendRoster();   // 🥣 the first coin always comes within seconds
      const m2 = begSpot(a);
      return toast(a, `นั่งขอทานตรงนี้แล้ว ${m2 >= 1.1 ? '— ทำเลดี คนผ่านเยอะ 👍' : m2 >= 0.9 ? '— คนผ่านพอสมควร' : '— ที่นี่คนผ่านน้อย ลองไปหน้าร้านหรือจัตุรัส'} (เดินเพื่อลุก)`, '🥣');
    }
    case 'run': {
      const on = !!m.on && a.energy > D.RUN.minEnergy;
      if (m.on && !on) toast(a, 'เหนื่อยเกินไป วิ่งไม่ไหว พักหรือกินอะไรก่อน', '🥵', false);
      if (a.run && !on) a.runT = now();        // moves already in flight were sent at running speed
      a.run = on; return markMe(a);
    }
    case 'afk': { const on = !!m.on; if (a.afk !== on) { a.afk = on; presenceChanged(a); } return; }
    case 'emo': {                           // an emoji over your head for everyone nearby
      const e = EMOJIS.includes(m.e) ? m.e : null; if (!e || !cd(a, 'emo', 1500, true)) return;
      const msg = { t: 'emo', id: a.id, e }, here = areaId(a);
      let near = 0; for (const o of online.values()) if (areaId(o) === here && dist(o, a) <= 16) { send(o, msg); if (o !== a && dist(o, a) <= 8) near++; }
      if (near || bots().some(n => n.area === here && dist(n, a) <= 8)) nbEv(a, 'social');   // the town's AI folk count too (a quiet server must not block a newcomer)
      if (a.afk) { a.afk = false; presenceChanged(a); }
      return;
    }
    case 'look': {                          // hide your job clothes / wear a reward outfit
      if ('hideJob' in m) a.hideJob = !!m.hideJob;
      if ('hideSp' in m) a.hideSp = !!m.hideSp;   // 💞 hide the long couple part of the title
      if ('outfit' in m) a.outfit = (a.outfits || []).includes(m.outfit) ? m.outfit : '';
      markMe(a); return sendRoster();
    }
    case 'show': {                          // profile showcase: outfit + pet + car to show off, and 3 pinned achievements
      a.show = SHOW.pick(a, m, id => !titleDef(id)?.nt); markMe(a); return;
    }
    case 'bug': return bugReport(a, m);
    case 'block': return blockOp(a, m);
    case 'report': return reportPlayer(a, m);
    case 'mod': return modAct(a, m);
    case 'crime': return crimeAct(a, m);
    case 'arrest': return arrestAct(a, m);
    case 'bail': return bailAct(a, m);
    case 'shamanjoin': {   // 🧿 the black shaman walks the town pavements: at virtue -1000 he lets you become his apprentice
      if ((a.virtue || 0) > -1000) return toast(a, 'หมอผีไม่สนใจคุณ... (ต้องมีค่าความดี -1000)', '🧿', false);
      if (areaId(a) !== 'town' || a.y < 28.5 || a.y > 35.5 || a.x < 3 || a.x > 93) return toast(a, 'หมอผีอยู่ไกลเกินไป', '🧿', false);
      return apply(a, 'shaman');
    }
    case 'ghostgive': return ghostGive(a, m);
    case 'rescue': {                          // 🆘 the player is stuck (can't walk, nothing responds): clear what pins them and take them to the town square
      if (inJail(a)) return toast(a, 'อยู่ในห้องขัง ออกไม่ได้จนกว่าจะพ้นโทษ', '🚔', false);
      if (a.down) return toast(a, 'คุณหมดสติอยู่ รอหมอหรือรอฟื้นก่อน', '💤', false);
      if (!cd(a, 'rescue', 60000)) return;
      if (a.pass) hopOff(a); if (a.fun) rideOff(a); a.ride = ''; a.cast = null; a.fixId = 0;
      const g = D.GATES.town_from_housing; console.log(`[rescue] ${a.name} from ${a.x.toFixed(1)},${a.y.toFixed(1)} (${areaId(a) || '-'})`);
      teleport(a, g.x, g.y); sendRoster();
      return toast(a, 'พากลับเข้าเมืองแล้ว 🏙️ ถ้ายังติดอยู่ แจ้งบั๊กอีกครั้งได้เลย', '🆘');
    }
    case 'unstick': {                         // the client could not walk for a while: drop anything that pins the player, resync the position
      if (!cd(a, 'unstick', 3000, true)) return;
      if (a.cast) a.cast = null; if (a.pose && a.pose !== 'jail' && !a.down) standUp(a);
      if (D.blocked(a.x, a.y)) { const n = standNear(areaId(a), a.x, a.y); if (n) { a.x = n[0]; a.y = n[1]; } }
      console.log(`[unstick] ${a.name} at ${a.x.toFixed(1)},${a.y.toFixed(1)} ${cleanText(m.why || '', 160)}`);
      place(a, a.x, a.y); markMe(a); return;
    }
    case 'god': return godAct(a, m);
    case 'fcbait': {                        // 🪱 contest bait: only while the contest runs, 5 for 250 LC
      if (!fc || now() > fc.end) return toast(a, 'เหยื่อแข่งตกปลาขายเฉพาะช่วงแข่ง (ทุกวัน 20:00)', '🪱', false);
      if (!cd(a, 'fcbait', 800)) return;
      if (!pay(a, 250)) return;
      addItem(a, 'fcbait', 5); markMe(a); return toast(a, 'ได้เหยื่อแข่งตกปลา 🪱 x5 · ใช้เองตอนแข่ง ปลาที่ตกได้หนักขึ้น 20–50%', '🪱');
    }
    case 'frecs': return send(a, recView());
    case 'auc': wkAucTick(); return send(a, aucView(a));
    case 'wedinfo': return send(a, wedView(a));
    case 'familyPage': {
      const partner = a.spouse && accounts.get(a.spouse.login);
      if (MR.choosePage(a, partner, m)) {
        a.sd = true;
        dirty = true;
        if (partner.ws) send(partner, wedView(partner));
      }
      return send(a, wedView(a));
    }
    case 'wedans': {                         // 💍 the answer to a proposal
      const q = a.wedAsk; a.wedAsk = null; if (!q || now() - q.at > WED.ask) return toast(a, 'คำขอนี้หมดเวลาแล้ว', '💍', false);
      const A = accounts.get(q.from); if (!A) return;
      if (!m.yes) { if (A.ws) toast(A, `💔 ${a.name} ยังไม่ตอบตกลง แหวนยังอยู่กับคุณนะ`, '💔'); return toast(a, 'ตอบปฏิเสธแล้ว', '💍'); }
      const err = MR.canPropose(A, a, now()); if (err) return toast(a, err, '💍', false);
      if (wed) return toast(a, 'ตอนนี้มีงานแต่งอีกคู่อยู่ ลองใหม่หลังจบนะ', '💒', false);
      wed = { a: lk(A), b: lk(a), an: A.name, bn: a.name, ring: A.ring, until: now() + WED.come, began: 0 }; A.ring = null; A.sd = true; dirty = true; if (A.ws) markMe(A);
      feed(`💒 ${A.name} กับ ${a.name} จะแต่งงานกัน! พิธีที่ซุ้มแต่งงานในวัด ภายใน 15 นาที`);
      for (const o of [A, a]) { if (!(o.outfits || []).includes('wedding')) o.outfits = [...(o.outfits || []), 'wedding']; o.outfit = 'wedding'; o.sd = true; if (o.ws) markMe(o); }   // 👰 both get the wedding outfit, worn now
      sendRoster();
      for (const o of [A, a]) if (o.ws) toast(o, '💒 ตกลงแล้ว! ไปที่ซุ้มแต่งงานในวัดทั้งคู่ภายใน 15 นาที พิธีเริ่มเองเมื่อมาครบ', '💒');
      return;
    }
    case 'spgo': {                           // 💞 go to your spouse
      const o = a.spouse && accounts.get(a.spouse.login); if (!o?.ws) return toast(a, 'คู่ของคุณไม่ได้ออนไลน์', '💞', false);
      if (o.fun || o.down || a.fun || a.down || inJail(a) || inJail(o) || a.hgI != null || o.hgI != null || hidden(o)) return toast(a, 'ตอนนี้ไปหาไม่ได้ ลองใหม่อีกทีนะ', '💞', false);
      if (!cd(a, 'spgo', 300000)) return;
      teleport(a, o.x, o.y); return toast(o, `💞 ${a.name} มาหาคุณแล้ว`, '💞');
    }
    case 'sphome': { const o = a.spouse && accounts.get(a.spouse.login); if (!o?.ws) return toast(a, 'ไปบ้านคู่ได้ตอนที่คู่ออนไลน์อยู่', '🏡', false); return goHome(a, o); }
    case 'spdiv': {                          // 💔 one side is enough
      const s = a.spouse; if (!s) return; const o = accounts.get(s.login);
      MR.divorce(a, o, now()); a.sd = true; dirty = true; markMe(a);
      if (o) { o.sd = true; sysMail(o, `💔 ${a.name} ขอหย่ากับคุณแล้ว ทั้งคู่แต่งงานใหม่ได้หลังครบ 7 วัน`); if (o.ws) markMe(o); }
      sendRoster(); send(a, wedView(a)); return toast(a, '💔 หย่าแล้ว แต่งงานใหม่ได้หลังครบ 7 วัน', '💔');
    }
    case 'cal': {                            // 📅 phone app: every timed event in one place
      wkAucTick(); mayorRoll(); const th = thNow(), wk = weekKey(), today20 = Date.parse(th.day + 'T20:00:00+07:00');
      const top = HM.board([...accounts.values()], wk, 1)[0], run = MY.posters(elect.c, voteCount(), l => faceOf(accounts.get(l)));
      return send(a, { t: 'cal', fc: fc ? { end: fc.end } : { at: now() < today20 ? today20 : today20 + 864e5 }, prize: FC.prizes[0], join: FC.join, min: FC.min, weekEnd: aucEnds(),
        auc: auc?.lot ? { name: D.FURNITURE[auc.lot].name, spr: D.FURNITURE[auc.lot].spr, bid: auc.bid, by: auc.name } : null, home: top || null, lotto: lottoNext()[1], lottoP: 15 * D.DAY_MS, xmas: CR.thMonth() === 12,
        fests: CALN.fests([...D.FESTS, { ...D.LK, icon: '🏮', name: 'ลอยกระทง' }], FEST.range, now()), nm: NM.wins, dist: DSC.hour, elect: { end: CALN.electEnd(wk, MAYOR.weeks), n: run.length, lead: run[0] ? { n: run[0].n, f: run[0].f } : null }, coup: coupleTop()[0] || null });
    }
    case 'aucbid': {                         // 🏆 bid baht on this week's lot: paid now, handed back if someone outbids you
      if (!cd(a, 'aucbid', 1500)) return;
      wkAucTick();
      const amt = Math.floor(+m.amt);
      if (!(amt > 0) || amt > 1e9) return toast(a, 'ใส่ราคาเป็นตัวเลข', '🏆', false);
      if (a.money < amt) return toast(a, `เงินไม่พอ (มี ${money(a.money)})`, '💸', false);
      const r = AU.bid(auc, a, amt); if (!r.ok) return toast(a, r.msg, '🏆', false);
      a.money -= amt; a.sd = true; dirty = true; markMe(a);
      const o = r.refund && accounts.get(r.refund.login);
      if (o) { o.money += r.refund.amt; o.sd = true; if (o.ws) { markMe(o); toast(o, `🏆 ${a.name} ประมูลแซงคุณ! คืนเงิน ${money(r.refund.amt)} แล้ว`, '🏆'); send(o, aucView(o)); } }
      feed(`🏆 ${a.name} เสนอราคา ${money(amt)} ประมูล ${D.FURNITURE[auc.lot].name}`);
      send(a, aucView(a)); return toast(a, `เสนอราคา ${money(amt)} แล้ว คุณนำอยู่!`, '🏆');
    }
    // (🎆 buying fireworks was removed 9 Dec: the town's own new-year/treat fireworks still play)
    case 'hc': { const r = GD.answer(a, m.tok, now()); if (!r.ok) return; if (r.fast) sus(a, 'hcfast'); a.sd = true; return toast(a, 'ขอบคุณ! เล่นต่อได้เลย', '🙋'); }
    case 'untr': if (cd(a, 'untr', 60000, true)) { sus(a, 'untrusted'); if (a.ws) hcSend(a, 'untr'); } return;   // the client saw clicks made by a script, not a finger
    case 'transit': {                        // 🏍️ Win Motorsai / 🚌 Bus 99 Fast Travel (5-10 LC, free for Day-1 newcomers)
      if (a.down || inJail(a) || a.hgI != null) return toast(a, 'ตอนนี้เดินทางไม่ได้', '🚫', false);
      if (!cd(a, 'transit', 3000)) return;
      const from = ST[m.from], home = m.to === 'home', to = home ? from : ST[m.to];
      if (!from || from.type !== 'transit' || !to || to.type !== 'transit' || (!home && from === to)) return;
      if (areaId(a) !== from.area || Math.hypot(a.x - from.x, a.y - from.y) > (from.r || 1.9) + 1.5) return toast(a, 'เดินเข้าไปใกล้จุดวิน/ป้ายรถเมล์ก่อน', '📍', false);
      if (home && !a.hown) return toast(a, 'คุณยังไม่มีบ้าน', '🏠', false);
      if (home && (wwIn(a) || znIn(a))) return toast(a, 'คุณเข้าร่วมกิจกรรมอยู่ กลับบ้านไม่ได้จนกว่าจะจบ!', '🚫', false);
      const freeNb = NBM.isV2(a) && !a.nb?.done;
      const fee = freeNb ? 0 : (from.fee || 5);
      if (fee > 0 && !pay(a, fee)) return;
      if (home) { standUp(a); if (a.ride) a.ride = ''; toast(a, `${from.icon} ${from.kind === 'win' ? 'วินมอไซค์' : 'รถเมล์สาย 99'}ส่งถึงบ้านแล้ว! ${fee ? `(ค่าโดยสาร ${money(fee)})` : '(ฟรีสำหรับมือใหม่!)'}`, from.icon); return goHome(a, a); }   // 🏠 the only ride home now (the HUD button is gone)
      standUp(a); if (a.ride) a.ride = '';
      teleport(a, to.x, to.y); markMe(a); sendRoster();
      return toast(a, `${from.icon} นั่ง${from.kind === 'win' ? 'วินมอไซค์' : 'รถเมล์สาย 99'}มาถึง ${to.label} แล้ว! ${fee ? `(ค่าโดยสาร ${money(fee)})` : '(ฟรีสำหรับมือใหม่!)'}`, from.icon);
    }
    case 'stall': return stallOp(a, m);
    case 'gacha': return gachaOp(a, m);
    case 'wings': if (!(a.wgs || []).includes(m.id) || !cd(a, 'aura', 400, true)) return; toast(a, FLY.putOn(a, m.id) ? 'กางปีกแล้ว สวยมาก!' : 'เก็บปีกแล้ว', '🕊️'); markMe(a); return sendRoster();
    case 'fxp': if (cd(a, 'fxp', 150, true) && FXP.pick(a, m.p, m.k)) { markMe(a); sendRoster(); } return;   // ✨ which effect has this place
    case 'aura': {
      if (!cd(a, 'aura', 400, true)) return;
      const id = String(m.id || '');
      if (!id || id === 'off') { a.aura = ''; a.sd = true; markMe(a); sendRoster(); return toast(a, 'ปิดออร่าเดินแล้ว', '✨'); }
      const n0 = (a.auras || []).length, r = AURA.wear(a, id, { godGems: godInf(a), pay: c => pay(a, c) }); if (!r) return;
      if ('err' in r) return r.err ? toast(a, r.err, '💎', false) : undefined;   // '' = pay() already said LC is short
      const def = r.def; if (a.auras.length > n0) FXP.fresh(a);
      a.aura = id; a.sd = true; markMe(a); sendRoster();
      return toast(a, `${def.icon} สวมออร่าเดิน "${def.name}" แล้ว!`, '✨');
    }
    case 'stalltheme': {
      if (!cd(a, 'stth', 400, true)) return;
      const id = String(m.id || ''); const def = STL.THEMES.find(x => x.id === id); if (!def) return;
      const owned = (a.stallThemes ||= ['classic']); if (!owned.includes('classic')) owned.push('classic');
      if (!owned.includes(id)) {
        if (def.cur === 'gem') { if (!godInf(a)) { if ((a.gems || 0) < def.cost) return toast(a, `เพชรไม่พอ (ต้องใช้ ${def.cost} 💎)`, '💎', false); a.gems -= def.cost; } }
        else if (def.cost > 0) { if (!pay(a, def.cost)) return; }
        owned.push(id);
      }
      a.stallTheme = id; const st0 = stalls.get(lk(a)); if (st0) st0.theme = id;
      a.sd = true; markMe(a); send(a, stallView(a));
      return toast(a, `${def.icon} เปลี่ยนธีมแผงลอยเป็น "${def.name}" แล้ว!`, '🏮');
    }
    case 'friendgo': {
      if (a.down || inJail(a) || a.hgI != null || a.dg || wwIn(a) || znIn(a)) return toast(a, 'ตอนนี้วาร์ปหาเพื่อนไม่ได้', '🚫', false);
      const o = byPhone.get(String(m.phone || ''));
      if (!o || !o.ws || hidden(o) || isAdmin(o)) return toast(a, 'เพื่อนไม่ได้ออนไลน์อยู่ตอนนี้', '📍', false);
      if (!friendOf(o, a) || !friendOf(a, o)) return toast(a, 'ต้องบันทึกเบอร์กันทั้งสองฝ่ายก่อนถึงจะวาร์ปหาได้', '📍', false);
      if (blocks(o, a) || blocks(a, o)) return toast(a, 'ไม่สามารถวาร์ปไปหาผู้เล่นนี้ได้', '🚫', false);
      if (inJail(o) || o.down || o.hgI != null || o.dg || wwIn(o) || znIn(o)) return toast(a, 'เพื่อนอยู่ในกิจกรรม/พื้นที่พิเศษ วาร์ปไปไม่ได้ตอนนี้', '📍', false);
      const ar = D.areaAt(o.x, o.y); if (!ar) return toast(a, 'วาร์ปไปหาเพื่อนไม่ได้ตอนนี้', '📍', false);
      // 📍 friend inside: a shop / public building -> right next to them; their home, yard or another private room -> at its front door
      const pub = ar.kind === 'room' && ar.house === undefined && ['town', 'housing', 'park', 'temple', 'field'].includes(ar.area) && !/^(condounit|jail)$/.test(ar.rk || '') && !ar.haunt;
      let to = { x: o.x, y: o.y };
      if (ar.yard || ar.kind === 'room' && !pub) { const h = ar.yard ? ar.house : ar.house, d = h !== undefined ? ST['door_house' + h] : null; to = d ? { x: d.x, y: d.y + .9 } : ar.outside || null; }
      if (!to || !D.areaAt(to.x, to.y)) return toast(a, 'เพื่อนอยู่ในที่ส่วนตัว วาร์ปไปไม่ได้ตอนนี้', '📍', false);
      if (!cd(a, 'friendgo', 60000)) return toast(a, 'รอคูลดาวน์วาร์ปหาเพื่อน 1 นาทีนะ', '⏳', false);
      standUp(a); if (a.ride) a.ride = '';
      teleport(a, to.x, to.y); markMe(a); sendRoster();
      if (to.x !== o.x || to.y !== o.y) { toast(o, `📍 ${a.name} มารอหน้าบ้าน/หน้าห้องของคุณแล้ว`, '📍'); return toast(a, `📍 ${o.name} อยู่ข้างใน · วาร์ปมาหน้าประตูให้แล้ว`, '📍'); }
      toast(o, `📍 ${a.name} วาร์ปมาหาคุณแล้ว!`, '📍');
      return toast(a, `📍 วาร์ปมาหา ${o.name} แล้ว!`, '📍');
    }
    case 'homeact': {                        // 🏡 social housing: help water a friend's yard or dine together
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะทำกิจกรรมบ้านเพื่อนได้นะ', '🏡', false);
      if (!cd(a, 'homeact', 3000)) return;
      const i = plotByArea.get(areaId(a)), o = houses[i];
      if (!o || o === a) return toast(a, 'ต้องอยู่ในบ้านหรือสวนของเพื่อนก่อนนะ', '🏡', false);
      if (o.bh) return toast(a, 'เจ้าของบ้านไม่อยู่ตอนนี้ ไว้มาใหม่นะ', '🏡', false);
      if (blocks(o, a)) return toast(a, 'ทำกิจกรรมที่บ้านนี้ไม่ได้', '🚫', false);
      const dk = dayKey();
      if (m.op === 'water') {
        if (a.hwD !== dk) { a.hwD = dk; a.hwN = 0; }
        if (!waterLeft(a, dk)) return toast(a, 'วันนี้ช่วยรดน้ำสวนเพื่อนครบ 10 ครั้งแล้ว พรุ่งนี้มาใหม่นะ', '💧', false);
        const t = now();
        let watered = 0;
        for (const crop of Object.values(o.ycrops || {})) {
          if (Array.isArray(crop) && waterCrop(crop, t)) watered++;
        }
        if (!watered) return toast(a, `สวนของ ${o.name} ไม่มีผักที่ต้องรดน้ำตอนนี้`, '💧', false);
        a.hwN = (a.hwN || 0) + 1; a.sd = true; const pay0 = Math.min(150, watered * 15);
        credit(a, pay0); joy(a, 4); o.sd = true; wdAt = 0;
        if (friendOf(o, a)) MR.bondAdd(a, o, dk);
        markMe(a); if (o.ws) { markMe(o); toast(o, `💧 ${a.name} ช่วยรดน้ำผักในสวนของคุณ ${watered} ช่อง!`, '💧'); }
        return toast(a, `💧 ช่วยรดน้ำสวน ${o.name} ${watered} ช่อง! ได้น้ำใจ ${money(pay0)} · ความสุข +4`, '💧');
      }
      if (m.op === 'dine') {
        if (a.hdD !== dk) { a.hdD = dk; a.hdL = []; }
        if (!Array.isArray(a.hdL)) a.hdL = [];
        if (a.hdL.includes(lk(o))) return toast(a, `วันนี้กินข้าวบ้าน ${o.name} ไปแล้ว พรุ่งนี้ค่อยมาใหม่นะ`, '🍽️', false);
        a.hdL.push(lk(o)); a.sd = true;
        if (a.spouse?.login === lk(o) && o.spouse?.login === lk(a)) {
          send(a, wedView(a));
          if (o.ws) send(o, wedView(o));
        }
        const fe = eatFeed(a, 25, 'กินข้าวบ้านเพื่อน'), e0 = a.energy; a.energy = Math.min(eCap(a), (a.energy || 0) + 15); const gotE = Math.round(fe + a.energy - e0);
        joy(a, 8); if (friendOf(o, a)) MR.bondAdd(a, o, dk);
        markMe(a);
        if (o.ws && PLOT_AREAS[i].has(areaId(o))) { o.energy = Math.min(eCap(o), (o.energy || 0) + 10); joy(o, 6); markMe(o); toast(o, `🍽️ ${a.name} มานั่งกินข้าวด้วยกันที่บ้าน! พลังงาน +10 · ความสุข +6`, '🍽️'); }
        else if (o.ws) toast(o, `🍽️ ${a.name} แวะมาทานข้าวที่บ้านคุณ`, '🍽️');
        return toast(a, `🍽️ กินข้าวบ้าน ${o.name} อิ่มอร่อย! พลังงาน +${gotE}`, '🍽️');
      }
      return;
    }
    case 'homelike': {                       // ❤️ like the home you are standing in (house contest)
      if (!cd(a, 'homelike', 1500)) return;
      const i = PLOT_AREAS.findIndex(set => set.has(areaId(a))), o = i >= 0 ? houses[i] : null;
      if (!o) return toast(a, 'ต้องอยู่ในบ้านหรือสวนของคนอื่นก่อนถึงจะกดถูกใจได้', '🏡', false);
      if (o.bh) return toast(a, `❤️ ถูกใจบ้านของ ${o.name} แล้ว`, '❤️');
      if (blocks(o, a) || blocks(a, o)) return;
      if (m.note !== undefined && (o.id !== m.host || !HM.compliments.includes(m.note) || hidden(o) || hidden(a) || a.guest || !canVisit(a, i))) return;
      const r = HM.like(o, a, { day: dayKey(), week: weekKey(), now: now() }); if (!r.ok) return toast(a, r.msg, '❤️', false);
      o.sd = true; dirty = true;
      if (!hidden(a) && !a.guest) HM.remember(o, dayKey(), 'visits', m.note);
      if (m.note) send(a, { t: 'homeSigned' });
      if (r.counted && o.ws) toast(o, `❤️ ${a.name} ถูกใจบ้านคุณ! (สัปดาห์นี้ ${o.hl.n} ❤️)`, '❤️');
      return toast(a, r.msg, '❤️');
    }
    case 'homes': {                          // 🏡 phone app: homes open right now + this week's ranking
      const wk = weekKey();
      const i = plotByArea.get(areaId(a)), host = i == null ? null : houses[i];
      const visiting = host && host !== a && !host.bh && !a.guest && !hidden(a) && !hidden(host)
        && !blocks(host, a) && !blocks(a, host) && canVisit(a, i)
        && !(host.hl?.w === wk && host.hl.by?.[lk(a)] === dayKey());
      return send(a, { t: 'homes', book: a.homeBook || {}, host: visiting ? { id: host.id, name: host.name } : null, open: [...online.values()].filter(o => o.ws && o.hown && o.house >= 0 && !hidden(o) && !blocks(o, a)).map(o => ({ id: o.id, n: o.name, h: o.hl?.w === wk ? o.hl.n : 0, c: comfort(o), lv: HU.lvOf(o, D.HOME_LV), me: o === a ? 1 : 0 })).sort((x, y) => y.h - x.h),
        board: HM.board([...accounts.values()], wk, 10, o => ({ lv: HU.lvOf(o, D.HOME_LV), f: faceOf(o) })), prizes: HM.PRIZES, mine: a.hl?.w === wk ? a.hl.n : 0 });
    }
    case 'homevisit': { const o = online.get(+m.id); if (!o || !o.hown || hidden(o) || blocks(o, a)) return toast(a, 'ไม่พบบ้านของคนนี้ตอนนี้', '🏘️', false); return goHome(a, o); }
    case 'eggbook': return send(a, { t: 'eggbook', book: EG.BOOK, found: [...new Set([...Object.keys(a.egg?.x || {}), ...Object.keys(a.eggs || {})])], counts: eggCounts });
    case 'memlock': {                       // 🔐 the memory box (rules: server/memlock.js)
      const box = () => send(a, { t: 'memlock', ...ML.view(a._ml), n: a.mlDay === dayKey() ? 3 - (a.mlN || 0) : -1 });
      if (m.op === 'start') {
        if (!cd(a, 'memlock', 1500, true)) return a._ml && box();
        a._ml = ML.open(rint); return box();
      }
      if (m.op === 'guess' && a._ml) {
        const r = ML.guess(a._ml, m.g); if (!r) return;
        if (r.won) {
          const d = dayKey(), firstToday = a.mlDay !== d;
          if (firstToday) { a.mlDay = d; a.mlN = 0; earn(a, 1500); a.gems = (a.gems || 0) + 5; joy(a, 10); a.sd = true; markMe(a); toast(a, '🔓 ถอดรหัสความทรงจำสำเร็จ! รับ 1,500 LC + 💎5 (โบนัสรายวัน)', '🔍'); }
          else if ((a.mlN || 0) < 3) { a.mlN = (a.mlN || 0) + 1; earn(a, 300); joy(a, 4); a.sd = true; markMe(a); toast(a, `🔓 ถอดรหัสสำเร็จ! รับ 300 LC (รอบรอง ${a.mlN}/3 วันนี้)`, '🔍'); }
          else { joy(a, 2); markMe(a); toast(a, '🔓 ถอดรหัสสำเร็จ! (รับรางวัลครบโควตาวันนี้แล้ว)', '🔍'); }
          if (Object.keys(a.endings || {}).length >= 1 && !(a.ep?.st >= 1)) {
            a.ep = { ...(a.ep || {}), st: 1 }; earn(a, 6000); a.gems = (a.gems || 0) + 20; a.sd = true; markMe(a);
            toast(a, '🌟 ผ่านบทที่ 9 «สถานีที่หายไป»! รับ 6,000 LC + 💎20 · ปลดล็อกบทที่ 10 แล้ว!', '📕');
            setTimeout(() => { if (a.ws) epScene(a); }, 1600);   // the box is open: chapter 10 begins
          }
        }
        return box();
      }
      return;
    }
    case 'epilogue': {
      if (!(Object.keys(a.endings || {}).length >= 1)) return toast(a, 'ต้องจบเนื้อเรื่องหลักบทที่ 1–8 อย่างน้อย 1 ฉากจบก่อน', '📕', false);
      if (m.op === 'read') return epScene(a);
      if (m.op === 'choose' && (a.ep?.st || 0) >= 1 && !(a.ep?.done)) {
        const c = MS.EPILOGUE[1], ch = c.choices.find(x => x.id === m.id); if (!ch) return;
        a.ep = { st: 2, done: ch.id }; earn(a, ch.reward.money); a.gems = (a.gems || 0) + ch.reward.gems;
        a.sd = true; dirty = true; markMe(a);
        feed(`🌟 ${a.name} จบเนื้อเรื่องภาคต่อ บทที่ 10 «ผู้พิทักษ์เมือง» แล้ว!`);
        return send(a, { t: 'msplay', ss: 1, ep: 1, no: c.ch, ti: c.t, bg: 'epilogue', lines: SC.say([ch.endLine], 'epilogue', msName), fin: SC.fin(c.ch, c.t, ch.reward) });
      }
      return;
    }
    case 's2': {                             // 🌌 Main Story Season 2 (Chapters 11-18: «เงาใต้เมือง · เสียงเรียกตอน 03:17»)
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะเล่นเนื้อเรื่องซีซัน 2 ได้', '🌌', false);
      if (!a.ep?.done && !(Object.keys(a.endings || {}).length >= 1) && !isAdmin(a)) return toast(a, 'ต้องจบเนื้อเรื่องหลักซีซัน 1 อย่างน้อย 1 ฉากจบก่อน', '📕', false);
      if (!cd(a, 's2', 600, true)) return;
      if (!a.s2 || typeof a.s2 !== 'object') a.s2 = { ch: 0, st: 0, mem: 0, sac: 0, log: [], done: '', shards: 0, dDay: '', dCnt: 0 };
      const s2 = a.s2;
      if (typeof s2.st !== 'number') s2.st = 0;
      if (typeof s2.shards !== 'number') s2.shards = 0;
      if (typeof s2.dCnt !== 'number') s2.dCnt = 0;
      if (!Array.isArray(s2.log)) s2.log = [];
      const S2_GATE_LBL = { shards: '🧩 เศษความทรงจำ (จดหมายรายวัน)', fish: '🐟 ตกปลา', harvest: '🌾 เก็บเกี่ยวผัก', dungeon: '⛏️ ลงถ้ำสมบัติ', jobDone: '💼 ทำงานสำเร็จ', cooked: '🍳 ทำอาหาร', merit: '🙏 ทำบุญ/ใส่บาตร', missions: '📋 ภารกิจรายวัน' };
      const s2GateMiss = c => {
        if (!c?.gate) return [];
        const miss = [];
        for (const [k, need] of Object.entries(c.gate)) {
          const cur = k === 'shards' ? (s2.shards || 0) : (a.stats?.[k] || 0);
          if (cur < need) miss.push(`${S2_GATE_LBL[k] || k} (${cur}/${need})`);
        }
        return miss;
      };
      const fmtLines = (arr, bg) => SC.say(arr, bg, msName);
      const out = (c, i, bg, lines, x) => send(a, { t: 'msplay', ss: 2, no: c.ch, ti: c.t, si: i, sn: c.steps.length, bg, lines, ...x });
      const finOf = c => c?.reward ? { fin: SC.fin(c.ch, c.t, c.reward, MS.S2[s2.ch]?.t) } : null;
      const advanceStep = () => {
        const c = MS.S2[s2.ch]; if (!c) return null;
        s2.st++;
        if (s2.st >= c.steps.length) {
          if (c.choices) { s2.st = c.steps.length; return null; }   // finale chapter awaits ending choice
          s2.ch++; s2.st = 0;
          if (c.reward?.money) earn(a, c.reward.money);
          if (c.reward?.gems) a.gems = (a.gems || 0) + c.reward.gems;
          joy(a, 10);
          return c;
        }
        return null;
      };
      if (m.op === 'daily') {
        const dk = dayKey();
        if (!isAdmin(a) && s2.dDay === dk) return toast(a, 'วันนี้คุณอ่านจดหมายจากชาวเมืองไปแล้ว พรุ่งนี้แวะมาอ่านฉบับใหม่นะ 💌', '💌', false);
        const list = MS.S2_DAILY || [];
        const L0 = list[(s2.dCnt || 0) % Math.max(1, list.length)];
        if (!L0) return;
        s2.dDay = dk; s2.dCnt = (s2.dCnt || 0) + 1; s2.shards = (s2.shards || 0) + 1;
        earn(a, 250); joy(a, 5); a.sd = true; dirty = true; markMe(a);
        const lines = a.s3?.dead?.[L0.who] != null ? [{ x: `📭 วันนี้ไม่มีจดหมายจาก${msName(L0.who)}`, bg: L0.bg }] : fmtLines(L0.lines, L0.bg);
        return send(a, { t: 'msplay', ss: 2, letter: L0.who, nm: msName(L0.who), ti: L0.t, bg: L0.bg, lines, got: { shards: s2.shards, pay: 250 } });
      }
      if (m.op === 'replay') {
        const ci = Math.floor(+m.i), c = MS.S2[ci];
        if (!c || (ci >= s2.ch && !s2.done && !isAdmin(a))) return toast(a, 'ต้องผ่านบทนี้ก่อนถึงจะดูย้อนหลังได้นะ', '🔒', false);
        const all = [];   // like season 1: what you answered then, else the first way
        for (const st0 of c.steps) {
          const bg = st0.bg || c.bg, o = st0.k === 'choice' && (st0.opts.find(x => s2.log.some(([n, t]) => n === c.ch && t === x.t)) || st0.opts[0]);
          all.push(...fmtLines(st0.lines, bg)); if (o) all.push(...fmtLines([st0.q || '', '>' + o.t], bg), ...fmtLines(o.lines, o.bg || bg));
        }
        const E = c.choices?.find(x => x.id === s2.done); if (E) all.push(...fmtLines(['>' + E.t, ...E.endLines], E.bg || c.bg));
        return send(a, { t: 'msplay', ss: 2, no: c.ch, ti: c.t, bg: all[0]?.bg || c.bg, lines: all, replay: 1 });
      }
      if (m.op === 'adv') {
        if (s2.done) return toast(a, 'คุณจบซีซัน 2 แล้ว สามารถดูย้อนหลังได้ทุกบทครับ', '🌌');
        const c = MS.S2[s2.ch]; if (!c) return;
        if (s2.st === 0 && !isAdmin(a)) {
          const miss = s2GateMiss(c);
          if (miss.length) return toast(a, `เงื่อนไขปลดล็อกบทที่ ${c.ch} ยังไม่ครบ: ${miss.join(' · ')}`, '🔒', false);
        }
        const st = c.steps[s2.st];
        if (!st) return toast(a, 'เลือกฉากจบซีซัน 2 ด้านล่างได้เลย!', '🌅');
        if (st.k === 'choice') {
          return out(c, s2.st, st.bg || c.bg, fmtLines([st.q || ''], st.bg || c.bg), { s2opts: st.opts.map(o => ({ id: o.id, t: o.t })) });
        }
        if (st.k === 'go' && !isAdmin(a)) {
          const stObj = st.at && ST[st.at];
          const okNear = stObj && areaId(a) === stObj.area && Math.hypot(a.x - stObj.x, a.y - stObj.y) <= (stObj.r || 2) + 5;
          const okArea = st.area && st.area !== 'town' && areaId(a) === st.area;
          if (!okArea && !okNear) return toast(a, `ต้องเดินทางไปตามจุดหมายก่อน: ${st.label}`, '📍', false);
        }
        if (st.k === 'give') {
          const need = st.n || 1;
          if (!isAdmin(a) && (a.inv[st.item] || 0) < need) {
            const it = D.ITEMS[st.item];
            return toast(a, `ยังไม่มี ${it ? it.icon + it.name : st.item} ครบ ${need} ชิ้น`, '🎁', false);
          }
          if (!isAdmin(a)) addItem(a, st.item, -need);
        }
        const i = s2.st, F = finOf(advanceStep());
        a.sd = true; dirty = true; markMe(a);
        return out(c, i, st.bg || c.bg, fmtLines(st.lines, st.bg || c.bg), F);
      }
      if (m.op === 'pick') {
        if (s2.done) return;
        const c = MS.S2[s2.ch], st = c?.steps?.[s2.st];
        if (!st || st.k !== 'choice') return;
        const o = st.opts.find(x => x.id === m.id); if (!o) return;
        s2.mem = (s2.mem || 0) + (o.mem || 0);
        s2.sac = (s2.sac || 0) + (o.sac || 0);
        s2.log.push([c.ch, o.t]);
        const bg = o.bg || st.bg || c.bg, i = s2.st, F = finOf(advanceStep());
        a.sd = true; dirty = true; markMe(a);
        return out(c, i, bg, fmtLines(o.lines, bg), F);
      }
      if (m.op === 'choose' && !s2.done) {
        const lastIdx = MS.S2.length - 1, c = MS.S2[lastIdx];
        if ((s2.ch < lastIdx || s2.st < (c.steps?.length || 0)) && !isAdmin(a)) return toast(a, 'ต้องเล่นให้ถึงบทที่ 18 ก่อนถึงจะเลือกฉากจบได้นะ', '🔒', false);
        const ch = c.choices.find(x => x.id === m.id); if (!ch) return;
        s2.ch = MS.S2.length; s2.st = 0; s2.done = ch.id;
        earn(a, ch.reward.money); a.gems = (a.gems || 0) + ch.reward.gems; joy(a, 20);
        a.sd = true; dirty = true; markMe(a);
        feed(`🌌✨ ${a.name} จบเนื้อเรื่องหลักซีซัน 2 «เงาใต้เมือง · เสียงเรียกตอน 03:17» แล้ว!`);
        const ebg = ch.bg || c.bg;
        send(a, { t: 'msplay', ss: 2, no: c.ch, ti: c.t, bg: ebg, lines: [], end: { name: ch.t, tag: '', bg: ebg, lines: fmtLines(ch.endLines, ebg), pay: ch.reward.money, gems: ch.reward.gems, isNew: 1 } });
        return toast(a, `🌌 จบซีซัน 2 สำเร็จ! รับ ${money(ch.reward.money)} + 💎${ch.reward.gems}`, '🏆');
      }
      return;
    }
    case 's3': {                             // 🎫 Season 3 «คนที่คุณยังไม่ได้บอก» (rules: server/season3.js)
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะเล่นซีซัน 3 ได้', '🎫', false);
      if (!S3_OPEN && !isAdmin(a)) return toast(a, 'ซีซัน 3 กำลังจะมาเร็ว ๆ นี้', '🎫', false);   // admins test it first
      if (!a.s2?.done && !isAdmin(a)) return toast(a, 'ต้องจบซีซัน 2 ก่อนถึงจะเริ่มซีซัน 3 ได้', '🌌', false);
      if (!cd(a, 's3', 600, true)) return;
      const s = a.s3 = S3.norm(a.s3), today = S3.dayNum(now());
      const fmt = (arr, bg) => SC.say(arr, bg, msName), no = c => Number.isInteger(c.ch) ? c.ch : 0;   // 0 = an ordinary day between the chapters
      const save = () => { a.sd = true; dirty = true; markMe(a); };
      const at = s.st, out = (c, st, L, x) => send(a, { t: 'msplay', ss: 3, s3: 1, no: no(c), ti: c.t, si: at, sn: c.steps.length, bg: L[0]?.bg || st?.bg || c.bg, lines: L, ...x });
      const finish = c => {   // after a step: pay a finished chapter (a silent one says nothing), say if the next step plays straight on
        const fin = S3.advance(s, today);
        if (fin) { earn(a, fin.reward.money); a.gems = (a.gems || 0) + fin.reward.gems; joy(a, 10); }
        save(); const nx = !fin && S3.step(s);
        return { more: nx && ['scene', 'choice', 'mg', 'quiz'].includes(nx.k) ? 1 : 0, ...(fin && !fin.silent ? { fin: { ...SC.fin(no(fin), fin.t, fin.reward, S3.CH[s.ch]?.t), tmr: 1 } } : null) };
      };
      if (m.op === 'letter') {
        const who = String(m.who || ''), Lt = Object.prototype.hasOwnProperty.call(S3.LETTER, who) ? S3.LETTER[who] : null;
        if (!Lt || (!S3.letterReady(s, who, today) && !(isAdmin(a) && s.dead[who] != null))) return;
        s.lt[who] = 1; save();
        return send(a, { t: 'msplay', ss: 3, s3: 1, letter: who, nm: msName(who), ti: Lt.t, bg: Lt.bg, lines: fmt(Lt.lines, Lt.bg) });
      }
      if (m.op === 'replay') {   // replay a finished chapter: the choices you picked (by flag) or the first one
        const ci = Math.floor(+m.i), rc = S3.CH[ci];
        if (!rc || (ci >= s.ch && !isAdmin(a))) return toast(a, 'ต้องผ่านบทนี้ก่อนถึงจะดูย้อนหลังได้นะ', '🔒', false);
        const L = [];
        for (const st0 of rc.steps) {
          if (st0.if && !S3.ok(st0.if, s.f) && ci < s.ch) continue;
          const bg = st0.bg || rc.bg; L.push(...fmt(st0.lines, bg));
          if (st0.k === 'choice') { const o = st0.opts.find(x => x.f && s.f[x.f]) || st0.opts[0]; L.push(...fmt([st0.q || '', '>' + o.t, ...o.lines], bg)); }
          if (st0.k === 'mg' && st0.mg !== 'breath') L.push(...fmt((s.mg[ci] || 0) >= 3 ? st0.win : st0.lose, bg));
        }
        return send(a, { t: 'msplay', ss: 3, s3: 1, no: no(rc), ti: rc.t, bg: L[0]?.bg || rc.bg, lines: L, replay: 1 });
      }
      const c = S3.CH[s.ch];
      if (!c) return toast(a, 'อ่านถึงบทล่าสุดแล้ว บทต่อไปกำลังมา 🎫', '🎫');
      if (S3.locked(s, today) && !isAdmin(a)) return toast(a, 'บทต่อไปเปิดพรุ่งนี้นะ วันละ 1 บท 🌙', '🌙', false);
      const st = S3.step(s); if (!st) return;
      if (m.op === 'pick') {
        const o = S3.pick(s, String(m.id || '')); if (!o) return;
        return out(c, st, fmt(o.lines, o.bg || st.bg || c.bg), finish(c));
      }
      if (m.op === 'mg') {
        if (st.k !== 'mg') return;
        const n = S3.stars(m.n); s.mg[s.ch] = Math.max(s.mg[s.ch] || 0, n);
        return out(c, st, fmt(n >= 3 ? st.win : st.lose, st.bg || c.bg), finish(c));   // (the page shows the stars at the end of its game)
      }
      if (m.op === 'quiz') {   // the answers stay in the player's browser: the server only hears "done"
        if (st.k !== 'quiz') return;
        return out(c, st, fmt(['ตาเฉยพับกระดาษแผ่นเล็กใส่กระเป๋าเสื้อ โดยไม่อ่าน'], st.bg || c.bg), finish(c));
      }
      if (m.op !== 'adv') return;
      if (st.k === 'go' && !isAdmin(a)) {
        const p = ST[st.at];
        if (!(p && areaId(a) === p.area && Math.hypot(a.x - p.x, a.y - p.y) <= (p.r || 2) + 5)) return toast(a, `เดินไปก่อนนะ: ${st.label}`, '📍', false);
      }
      if (st.k === 'stat') {
        const cur = a.stats?.[st.stat] || 0;
        if (s.sb == null) { s.sb = cur; save(); return out(c, st, fmt(st.lines, st.bg || c.bg)); }
        if (cur - s.sb < st.n && !isAdmin(a)) return toast(a, `${st.label} (${cur - s.sb}/${st.n})`, '📋', false);
        toast(a, `✅ ${st.label}`, '📋');
        const x = finish(c); return x.fin || x.more ? out(c, st, [], x) : null;   // nothing to say: straight on to what comes next
      }
      const L = fmt(st.lines, st.bg || c.bg);
      if (st.k === 'choice') return out(c, st, [...L, ...fmt([st.q || ''], st.bg || c.bg)], { s3opts: st.opts.map(o => ({ id: o.id, t: o.t })) });
      if (st.k === 'quiz') return out(c, st, L, { s3quiz: 1 });
      if (st.k === 'mg') return out(c, st, L, { s3mg: st.mg });
      return out(c, st, L, finish(c));
    }
    case 'treat': {                          // 👑 High-priced Town-Wide Treat (Gems 💎)
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะเลี้ยงคนทั้งเมืองได้', '👑', false);
      const tk = String(m.k || ''), T = Object.prototype.hasOwnProperty.call(D.TREATS, tk) ? D.TREATS[tk] : null; if (!T) return;
      if (!cd(a, 'treat', 15000)) return;
      if (!godInf(a) && (a.gems || 0) < T.gems) return toast(a, `เพชรไม่พอ (ต้องใช้ 💎${T.gems})`, '💎', false);
      if (!godInf(a)) a.gems -= T.gems;
      a.sd = true; dirty = true;
      let cnt = 0;
      for (const o of online.values()) {
        if (o.guest) continue;
        cnt++;
        if (T.money) credit(o, T.money);
        if (T.giveGems) o.gems = (o.gems || 0) + T.giveGems;
        if (T.full) { o.energy = 100; o.hunger = 100; o.happy = 100; }
        o.sd = true; markMe(o);
        send(o, { t: 'fw', k: 'l', n: a.name });
        toast(o, `${T.icon} ${a.name} เลี้ยง «${T.name}» ทั้งเมือง! คุณได้รับ ${T.giveGems ? `💎${T.giveGems} + ` : ''}${money(T.money)}${T.full ? ' + พลังเต็ม 100%' : ''}`, T.icon, true);
      }
      joy(a, 15); markMe(a);
      feed(`👑${T.icon} ${a.name} เปย์ «${T.name}» (💎${T.gems}) เลี้ยงชาวเมืองทุกคน ${cnt} คน!`);
      return toast(a, `👑 เลี้ยง «${T.name}» ให้ชาวเมือง ${cnt} คนเรียบร้อย!`, T.icon);
    }
    case 'petcare': {                        // 🐾 Companion Pet Bonding & Leveling (Lv.1-10)
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะดูแลสัตว์เลี้ยงได้', '🐾', false);
      const pid = a.pet;
      if (!pid || !D.PETS[pid] || !(a.pets || []).includes(pid)) return toast(a, 'เรียกสัตว์เลี้ยงคู่หูออกมาเดินตามก่อนนะ', '🐾', false);
      if (!cd(a, 'petcare', 1000, true)) return;
      const CARE = { pat: { xp: 10, money: 0, gems: 0, nm: 'ลูบหัว', icon: '🖐️' }, feed: { xp: 25, money: 300, gems: 0, nm: 'ให้อาหารโปรด', icon: '🍖' }, play: { xp: 40, money: 0, gems: 2, nm: 'พาวิ่งเล่น', icon: '🎾' } };
      const act = Object.prototype.hasOwnProperty.call(CARE, String(m.op || '')) ? CARE[m.op] : null;
      if (!act) return;
      if (!a.petBond || typeof a.petBond !== 'object') a.petBond = {};
      const pb = a.petBond[pid] || (a.petBond[pid] = { xp: 0, d: {} });
      if (!pb.d || typeof pb.d !== 'object') pb.d = {};
      const dk = dayKey();
      if (!isAdmin(a) && pb.d[m.op] === dk) return toast(a, `วันนี้คุณ${act.nm}ให้สัตว์เลี้ยงไปแล้ว พรุ่งนี้ค่อยดูแลอีกนะ`, act.icon, false);
      if (act.money > 0 && !godInf(a) && (a.money || 0) < act.money) return toast(a, `เงินไม่พอ (ต้องใช้ ${money(act.money)})`, '💸', false);
      if (act.gems > 0 && !godInf(a) && (a.gems || 0) < act.gems) return toast(a, `เพชรไม่พอ (ต้องใช้ 💎${act.gems})`, '💎', false);
      if (act.money > 0 && !godInf(a)) a.money -= act.money;
      if (act.gems > 0 && !godInf(a)) a.gems -= act.gems;
      const oldLv = petBondLv(a, pid);
      pb.d[m.op] = dk;
      pb.xp = Math.min(900, (pb.xp || 0) + act.xp);
      const newLv = petBondLv(a, pid);
      joy(a, 6); a.sd = true; dirty = true; markMe(a);
      const pnm = a.pnames?.[pid] || D.PETS[pid].name;
      if (newLv > oldLv) {
        HM.remember(a, dk, 'pets', pnm, newLv);
        if (newLv === 10) feed(`🏆🐾 สัตว์เลี้ยงคู่หู «${pnm}» ของ ${a.name} เติบโตถึงระดับตำนาน Lv.10 แล้ว!`);
        return toast(a, newLv === BR.LV && BR.plain(D.PETS[pid]) ? `${pnm} สนิทเต็มเลเวล 10 แล้ว! พาไปผสมพันธุ์กับลุงทุ่งได้` : `✨ ${pnm} เลเวลอัปเป็น Lv.${newLv}! บัฟสัตว์เลี้ยงแรงขึ้นแล้ว!`, '🎉', true);
      }
      return toast(a, `${act.icon} ${act.nm}ให้ ${pnm} สำเร็จ! ความสนิท +${act.xp} (Lv.${newLv})`, '🐾');
    }
    case 'paperad': {                        // 📰 Player Headlines & Ads in Morning Paper
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะลงข่าวหนังสือพิมพ์ได้', '📰', false);
      const txt = cleanText(m.text, 80).replace(/\s+/g, ' ').trim();
      if (txt.length < 4) return toast(a, 'เขียนข้อความอย่างน้อย 4 ตัวอักษรนะ', '📰', false);
      if (SF.badName(txt)) return toast(a, 'ข้อความมีคำไม่เหมาะสม กรุณาแก้ไขก่อนส่ง', '⚠️', false);
      if (!cd(a, 'paperad', 30000)) return;   // (after the text checks: a text to fix must not cost the wait)
      const gold = !!m.gold;
      if (gold) {
        if (!godInf(a) && (a.gems || 0) < 20) return toast(a, 'เพชรไม่พอ (พาดหัวกรอบทองใช้ 💎20)', '💎', false);
        if (!godInf(a)) a.gems -= 20;
      } else {
        if (!godInf(a) && (a.money || 0) < 2000) return toast(a, 'เงินไม่พอ (ลงข่าวทั่วไปใช้ 2,000 LC)', '💸', false);
        if (!godInf(a)) a.money -= 2000;
      }
      paperAds.push({ id: now(), by: a.name, l: lk(a), text: txt, gold, t: now() });
      if (paperAds.length > 12) paperAds.shift();
      a.sd = true; dirty = true; markMe(a);
      const pv = paperView(); for (const o of online.values()) send(o, pv);
      feed(`📰${gold ? '🌟' : ''} ${a.name} ลงพาดหัวหนังสือพิมพ์: "${txt}"`);
      return toast(a, gold ? '🌟 ลงพาดหัวกรอบทองหน้าหนึ่งเรียบร้อย!' : '📰 ลงข่าวในหนังสือพิมพ์ Lifetown เรียบร้อย!', '📰');
    }
    case 'rift': {                           // 🌑 Server-Wide Co-op Boss: «เงา 03:17 บุกน้ำพุ»
      if (m.op === 'start') {
        if (!isAdmin(a)) return toast(a, 'เฉพาะแอดมินที่เปิดอีเวนต์ด้วยมือได้', '🔒', false);
        if (rift && rift.on) return toast(a, 'อีเวนต์รอยแยก 03:17 กำลังทำงานอยู่แล้ว!', '🌑', false);
        riftStart(a.name);
        for (const o of online.values()) {
          send(o, { t: 'msplay', ev: 1, ti: 'เงา 03:17 บุกน้ำพุ!', bg: 's2_rift_boss',
            lines: [
              { x: 'ท้องฟ้าเหนือเมือง Lifetown มืดลงฉับพลัน! นาฬิกาเหนือลานน้ำพุกลางเมืองหยุดนิ่งที่ <b>03:17</b>...', bg: 's2_rift_boss' },
              { x: 'รอยแยกมิติสีม่วงทองเปิดออกกลางน้ำพุ! ชาวเมืองทุกคนรีบเดินไปที่ <b>ลานน้ำพุกลางเมือง</b> แล้วกด <b>✨ ส่งแสงปิดรอยแยก</b> ร่วมแรงกันภายใน 10 นาที!', bg: 's2_rift_boss' }
            ] });
        }
        return;
      }
      if (m.op === 'hit') {
        if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะร่วมปิดรอยแยกได้', '🌑', false);
        if (!rift || !rift.on) return toast(a, 'ตอนนี้ยังไม่มีรอยแยก 03:17 เปิดอยู่', '🌑', false);
        if (!cd(a, 'rifthit', 4000, true)) return;
        const stWish = ST.wish || { area: 'town', x: 50, y: 34.7 };
        if (!isAdmin(a) && (areaId(a) !== stWish.area || Math.hypot(a.x - stWish.x, a.y - stWish.y) > 12)) {
          return toast(a, 'ต้องเดินไปใกล้ลานน้ำพุกลางเมืองก่อนถึงจะส่งแสงปิดรอยแยกได้!', '📍', false);
        }
        const pLv = a.pet ? petBondLv(a, a.pet) : 0;
        const dmg = 25 + pLv * 3 + (a.s2?.done ? 15 : 0);
        rift.hp = Math.max(0, rift.hp - dmg);
        const key = lk(a);
        const rec = rift.hits[key] || (rift.hits[key] = { l: key, name: a.name, dmg: 0, n: 0 });
        rec.dmg += dmg; rec.n++;
        toast(a, `✨ ส่งแสงปิดรอยแยก -${dmg} HP! (เหลือ ${rift.hp}/${rift.maxHp})`, '✨');
        if (rift.hp <= 0) return riftFinish(true);
        return riftBcast();
      }
      return;
    }
    case 'gohome': { if (a.down) return toast(a, 'หมดสติอยู่ กลับบ้านไม่ได้', '🏥', false); if (inJail(a)) return toast(a, 'ติดคุกอยู่ กลับบ้านไม่ได้', '🔒', false); if (areaId(a) === 'haunt' || String(areaId(a) || '').startsWith('r_haunt')) return toast(a, 'อยู่ในบ้านผีสิง วาร์ปกลับไม่ได้!', '👻', false); return toast(a, 'กลับบ้านได้ที่วินมอไซค์ 🏍️ หรือป้ายรถเมล์ 🚌', '🏠', false); }   // (old clients: the free warp home is gone)
    case 'fishcol': return fishCol(a, m);
    case 'lbclaim': return lbClaim(a, m);
    case 'cardclaim': if (!cd(a, 'cardclaim', 1500, true)) return; cardClaim(a); return sendRoster();
    case 'aq': return aqAct(a, m);
    case 'pushsub': { if (!cd(a, 'pushsub', 3000, true)) return; const ok = PUSH.subscribe(a, m.sub); markMe(a); if (ok && m.first) PUSH.send(a, '🔔 เปิดแจ้งเตือนแล้ว!', 'เราจะเตือนตอนซอมบี้/หมาป่าบุก มีคนคอมเมนต์ หรือสตรีคใกล้หาย (ไม่เกินวันละ 4 ครั้ง)', { force: true }); return; }
    case 'pushoff': PUSH.unsubscribe(a, String(m.endpoint || '')); markMe(a); return;
    case 'lbnseen': a.lbnSeen = now(); a.sd = true; markMe(a); return;
    case 'trashrun.end': {                  // the run is over (crashed or quit): pay for what was picked up, if it is plausible
      if (!a.run0 || a.career !== 'beggar' && !allJobs(a)) return;
      const sec = (now() - a.run0) / 1000; a.run0 = 0; a.runNext = now() + 15000;
      // plausibility, from how the run is built: at most 30 m/s, at most ~6 pieces of rubbish per 8 m row, one coin per row
      const n = k => clamp(Math.floor(+m[k] || 0), 0, 9999), cups = n('cups'), cans = n('cans'), bottles = n('bottles'), coins = n('coins'), dist = n('dist'), items = cups + cans + bottles + coins;
      const why = dist > sec * 31 + 40 ? `ระยะทาง ${dist} ม. เกินกว่าที่วิ่งได้ใน ${Math.round(sec)} วินาที` : items > dist * .8 + 8 ? `เก็บของ ${items} ชิ้น มากเกินกว่าที่มีบนถนน ${dist} ม.` : coins > dist / 8 + 2 ? `เหรียญ ${coins} เหรียญ มากเกินกว่าที่มีบนถนน ${dist} ม.` : '';
      if (why) { markMe(a); return toast(a, `⚠️ ผลการวิ่งผิดปกติ ไม่ได้รับเงิน: ${why} (ถ้าเล่นปกติแล้วเจอแบบนี้ กด 🐞 แจ้งบัคได้เลย)`, '⚠️', false); }
      const row = dist >= 100 ? workRow(a, 'beggar') : null, { raw, pay, record, bonus } = TRASHRUN.pay({ cups, cans, bottles, coins, dist }, boost(a, 'beggar') + WPAY.bonus(row), a.stats?.runBest || 0, jobPay(a));   // rules: server/trashrun.js
      if (pay > 0) earn(a, pay); addXp(a, Math.min(2, (cups + cans + bottles) / 25)); stat(a, 'trash', cups + cans + bottles); joy(a, 3); if (pay > 0) quest(a, 'job_beggar'); markMe(a);
      if (dist > (a.stats?.runBest || 0)) stat(a, 'runBest', dist, true);
      return toast(a, `🗑️ วิ่งได้ ${dist} ม. เก็บขยะ ${cups + cans + bottles} ชิ้น เหรียญ ${coins}${record ? ` · 🏆 สถิติใหม่! โบนัส ${money(bonus)}` : ''} · ขายได้ ${money(pay)}${raw > pay ? ` (เต็มเพดานต่อรอบ จากที่คิดได้ ${money(raw)})` : ''}${WPAY.bonus(row) ? ' · ' + WPAY.words(row) : ''}`, '♻️');
    }
    case 'study': return studyAct(a, m);
    case 'frame': {                         // profile frames: buy one, wear it (or take it off with -1)
      const f = D.FRAMES[+m.id];
      if (m.op === 'wear') { if (+m.id === -1) { a.frame = -1; markMe(a); return; } if (!f || !(a.frames || []).includes(f.id) && !(f.locked && isAdmin(a))) return; a.frame = f.id; markMe(a); return toast(a, `ใส่${f.name}แล้ว`, '🖼️'); }
      if (m.op === 'buy') {
        if (!f) return; if (f.locked) return toast(a, 'กรอบพิเศษยังล็อกอยู่ เร็วๆ นี้!', '🔒', false);
        a.frames = a.frames || []; if (a.frames.includes(f.id)) return;
        if (f.gem) { if (!godInf(a) && (a.gems || 0) < f.gem) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${f.gem} (มี 💎${a.gems || 0})`, '💎', false); if (!godInf(a)) a.gems -= f.gem; }
        else if (!pay(a, f.price)) return;
        a.frames.push(f.id); a.frame = f.id; joy(a, 4); markMe(a); return toast(a, `ได้${f.name}แล้ว! ใส่ให้แล้ว`, '🖼️');
      }
      return;
    }
    case 'questquit': {   // the ✕ on the quest chip: drop a lost-dog / thief case from anywhere
      if (!a.dogq || !cd(a, 'qquit', 800, true)) return;
      const th = a.dogq.kind === 'thief'; if (th) a.thiefNext = now() + D.THIEFQ.next; else a.dogNext = now() + D.DOGQ.next;
      a.dogq = null; markMe(a); return toast(a, th ? 'ยกเลิกเคสจับโจรแล้ว' : 'ยกเลิกเคสหมาหายแล้ว', 'ℹ️', false);
    }
    case 'decor': { a.decor = m.on && inOwnHome(a) ? 1 : 0; return; }
    case 'mission': return misAct(a, m);
    case 'docamb': return docAmb(a);
    case 'gymbeat': { const g = GYMBEAT.beat(a.pose === 'gym' ? a.gym : null, now(), m.miss); if (g) { a.gymB = GYMBEAT.best(a.gymB, a.gym.k, g.n); a.happy = Math.min(100, (a.happy ?? 80) + g.happy); if (!a.down) a.health = Math.min(hCap(a), a.health + g.health); if (D.GYM[a.gym.k]?.cap) a.gym.acc += g.acc; } return; }   // 🏋️ a tap on the beat (rules: server/gymbeat.js)
    case 'det': return detAct(a, m);
    case 'ut': return m.op === 'craft' ? utCraft(a, m.id) : utAct(a, m);
    case 'homeup': { if (m.op !== 'go') return homeUp(a, String(m.op), m.z); if (!homeNear(a) || !a.hown) return; goHome(a); const y = inOwnHome(a) && D.YARDS[a.house]; return y && teleport(a, y.x + 16, y.y + 11.6); }   // 🏡 'go' = stand before your own front door and look at it
    case 'shadow': return shadowAct(a, m);
    case 'wwskill': return wwSkill(a, m);
    case 'rb': return rbAct(a, m);
    case 'rbseek': { if (a.career !== 'rider' && !allJobs(a)) return; if (a.rival || a.rb) return toast(a, 'มีไรเดอร์ส้มอยู่แล้ว ตามจุดสีส้มบนมินิแมพ', '🧡', false); if (now() < (a.rbSeekAt || 0)) return toast(a, `ยังไม่มีข่าว รออีก ${Math.ceil((a.rbSeekAt - now()) / 1000)} วินาที`, '⏳', false); a.rbSeekAt = now() + 60000; if (!rivalSpawn(a, 1)) toast(a, 'ออกไปข้างนอกในตัวเมืองก่อนนะ', '🏙️', false); return; }
    case 'reset': return resetChar(a, m);
    case 'resign': return resign(a);
    case 'paybills': return payBills(a);
    case 'donate': return donate(a, m);

    case 'jg': return jobGame(a, m);
    case 'sh': return shiftAct(a, m);
    case 'adstart': { if (ADS_GAME) a._adAt = now(); return; }
    case 'adreward': {                       // the player chose to watch a rewarded ad and watched it to the end
      if (!ADS_GAME) return;
      const _adDt = now() - (a._adAt || 0); a._adAt = 0;
      if (_adDt < 5000 || _adDt > 180000) return toast(a, 'กรุณาดูโฆษณาให้จบก่อนรับรางวัล', '🎁', false);
      const day = new Date(now() + 7 * 3600e3).toISOString().slice(0, 10);
      if (a.adDay !== day) { a.adDay = day; a.adN = 0; }
      if (a.adN >= ADS.daily) return toast(a, `วันนี้รับรางวัลจากโฆษณาครบ ${ADS.daily} ครั้งแล้ว พรุ่งนี้มาใหม่นะ`, '🎁', false);
      if (!cd(a, 'adrw', ADS.gap)) return;
      a.adN++; a.gems = (a.gems || 0) + ADS.gems; enLog(a, Math.min(eCap(a), a.energy + ADS.energy) - a.energy, 'ดูโฆษณา'); a.energy = Math.min(eCap(a), a.energy + ADS.energy); markMe(a); stat(a, 'adsWatched');
      return toast(a, `🎁 ขอบคุณที่ดูโฆษณา! ได้ 💎${ADS.gems} และพลังงาน +${ADS.energy} (วันนี้ ${a.adN}/${ADS.daily})`, '🎁');
    }
    case 'alms_give': {                     // put food in a monk's bowl
      const o = nearPlayer(a, m.to, 5), id = String(m.item || ''), it = D.ITEMS[id];
      if (!o || o.career !== 'monk') return toast(a, 'เดินเข้าไปใกล้พระก่อน', '🙏', false);
      if (!it?.eat || !(a.inv[id] > 0)) return toast(a, 'ไม่มีอาหารชิ้นนี้ในกระเป๋า', '🎒', false);
      if (!cd(a, 'almsg', 8000)) return;
      addItem(a, id, -1); addItem(o, id, 1); joy(a, 6); a.bless = Math.min(Math.max(a.bless || 0, now()) + 10 * 60000, now() + 30 * 60000); stat(a, 'merit'); markMe(a); markMe(o);   // stacks up to 30 min, never forever
      if (cd(o, 'almsxp', 30000, true)) addXp(o, .3);
      send(a, { t: 'tfx', kind: 'pray' });
      toast(o, `🙏 ${a.name} ใส่บาตร ${it.icon}${it.name}`, '🙏');
      return toast(a, `🙏 ใส่บาตร ${it.icon}${it.name} ให้${o.name}แล้ว ได้บุญ ความสุขเพิ่ม และได้รับพร 10 นาที (รายได้ +5%)`, '🙏');
    }
    case 'glink': googleLink(a, m); return;
    case 'qpin': quickPin(a, m); return;
    case 'hopoff': if (a.pass) hopOff(a); return;
    case 'wheelie': {                        // pop a wheelie on your bike (just for show, and a little fun)
      const v = riding(a); if (!v || v.kind !== 'moto' || v.mount || a.ride === 'escoot' || !cd(a, 'whl', 1800, true)) return;
      for (const o of online.values()) if (o.ws && dist(o, a) < 30) send(o, { t: 'whl', id: a.id });
      if (cd(a, 'whlJoy', 20000, true)) joy(a, 1);
      return;
    }
    case 'ride': {                           // get on / off one of your vehicles
      const k = String(m.v || '');
      if (!k || a.ride === k && !m.on) { if (D.VEHICLES[a.ride]?.fly && D.blocked(a.x, a.y)) return toast(a, 'หาที่โล่งลงจอดก่อน 🚁', '🚁', false); a.ride = ''; }
      else {
        const v = D.VEHICLES[k]; if (!v || !(a.vehicles || []).includes(k)) return;
        if (a.cast) return toast(a, 'เก็บเบ็ดก่อนถึงจะขึ้นรถได้', '🎣', false);
        if (areaId(a) === 'toxic') return toast(a, '⛏️ ในเหมืองป่าพิษห้ามใช้พาหนะ เดินเท่านั้น', '⛏️', false);
        { const w = WWRIDE.rideBlock(ww, a.id); if (w) return toast(a, w, '🐺', false); }
        if (a.pass) hopOff(a);
        if (v.license && !hasLic(a, v.license)) return send(a, { t: 'needlic', why: `ขับ${v.name}` });
        a.ride = k;
      }
      a.mvb = moveCap(a); markMe(a); return sendRoster();
    }
    case 'vpaint': {                         // 🎨 paint one of your vehicles (server/vpaint.js)
      const k = String(m.v || ''), sh = ST.paintshop; if (areaId(a) !== sh.area) return toast(a, 'ทำสีรถได้ที่อู่ช่างเปี๊ยกเท่านั้น', '🎨', false);
      const e = VP.paint(a, k, m.h, pay); if (e) return toast(a, e, '🎨', false);
      a.sd = true; markMe(a); sendRoster(); return toast(a, `🎨 ทำสี ${D.VEHICLES[k]?.name || ''} เสร็จแล้ว! (${money(VP.COST)})`, '🎨');
    }
    case 'wear': return wear(a, m);
    case 'yfarm': return yardFarm(a, m);
    case 'hstyle': {                        // put a floor / wallpaper you own on one storey of your house
      if (!a.hown) return toast(a, 'ต้องมีบ้านของตัวเองก่อน', '🏡', false);
      const fl = Math.round(+m.fl) || 1; if (fl < 1 || fl > 1 + (a.hlv || 0)) return;
      const cur = [...((a.hdeco || {})[fl] || ['fl_wood', 'cream'])];
      if (m.floor) { const d = D.HOME_FLOORS[m.floor]; if (!d || d.price && !(a.hfl || []).includes(m.floor)) return; cur[0] = m.floor; }
      if (m.wall) { const d = D.HOME_WALLS[m.wall]; if (!d || d.price && !(a.hwl || []).includes(m.wall)) return; cur[1] = m.wall; }
      a.hdeco = { ...(a.hdeco || {}), [fl]: cur }; a.sd = true; markMe(a); wdAt = 0; return;
    }
    case 'hplace': {                        // arrange your own furniture: put a piece on a floor of your house, or put it away
      const i = a.house; if (i < 0 || houses[i] !== a) return toast(a, 'ต้องมีบ้านของตัวเองก่อน', '🏡', false);
      const k = String(m.k || ''); if (!furnOf(a).includes(k)) return;
      a.fpos = { ...(a.fpos || {}) };
      const fd = D.FURNITURE[fbase(k)];
      if (m.del) {                          // throw away a spare partition piece for half its price back
        if (!fd?.multi || !a.furniture.includes(k)) return;
        const back = a.yfree && (k === 'gfield' || k === 'gfield#2') || FARM.isDug(k) ? 0 : Math.round(fd.price / 2);   // ⛏️ dug soil was free
        a.furniture = a.furniture.filter(x => x !== k); delete a.fpos[k]; if (a.ycrops) delete a.ycrops[k]; if (back) credit(a, back);
        toast(a, back ? `ขาย${fd.name}คืน ได้ ${money(back)}` : `นำ${fd.name} (ชุดแจกฟรี) ออกแล้ว`, '♻️');
      } else if (m.store) { a.fpos[k] = [0]; if (k === 'sbed' || isBed(k)) syncBed(a); if (fd?.tile) { if (a.ycrops) delete a.ycrops[k]; } else toast(a, `เก็บ${fd?.name || ''}เข้าคลังแล้ว`, '📦'); }   // save-ok (putting a piece away, as before)
      else {
        const fl = Math.round(+m.fl) || 1, x = +m.x, y = +m.y;
        if (fl === YARD_FL) {                 // out in the yard: only on ground that has been unlocked
          if (!(x >= .7 && x <= D.YARD.w - .7 && y >= 1.5 && y <= D.YARD.h - .8)) return toast(a, 'วางตรงนี้ไม่ได้', '⚠️', false);
          if (fd?.tile) {                     // soil tiles sit on the grid, one per cell, and join up with their neighbours
            const cx = Math.floor(x), cy = Math.round(y) - 1;
            if (!yardOpen(a, D.yardZone(cx + .5, cy + .5))) return toast(a, 'พื้นที่นี้ยังไม่ได้ปลดล็อก', '🔒', false);
            if (Object.entries(a.fpos).some(([o, p]) => o !== k && p[0] === YARD_FL && D.FURNITURE[fbase(o)]?.sprk && Math.floor(p[1]) === cx && Math.round(p[2]) - 1 === cy)) return toast(a, 'ช่องนี้มีสปริงเกลอร์อยู่', '💦', false);
            if (Object.entries(a.fpos).some(([o, p]) => o !== k && p[0] === YARD_FL && D.FURNITURE[fbase(o)]?.tile && Math.floor(p[1]) === cx && Math.round(p[2]) - 1 === cy)) return toast(a, 'ช่องนี้มีแปลงดินแล้ว', '🟫', false);
            a.fpos[k] = [fl, cx + .5, cy + 1]; markMe(a); wdAt = 0; return;
          }
          if (!yardOpen(a, D.yardZone(x, y))) return toast(a, 'พื้นที่นี้ยังไม่ได้ปลดล็อก', '🔒', false);
          if (fd?.sprk) {                     // sprinklers sit on a grid cell between the soil and water the cells around them
            const cx = Math.floor(x), cy = Math.round(y) - 1;
            if (Object.entries(a.fpos).some(([o, p]) => o !== k && p[0] === YARD_FL && (D.FURNITURE[fbase(o)]?.tile || D.FURNITURE[fbase(o)]?.sprk) && Math.floor(p[1]) === cx && Math.round(p[2]) - 1 === cy)) return toast(a, 'ช่องนี้มีของวางอยู่แล้ว', '💦', false);
            a.fpos[k] = [fl, cx + .5, cy + 1];
            const n = ySprinkle(a); if (n) toast(a, `สปริงเกลอร์รดน้ำผักให้แล้ว ${n} ช่อง 💦`, '💦');
            markMe(a); wdAt = 0; return;
          }
        } else if (fl < 1 || fl > 1 + (a.hlv || 0)) return toast(a, 'วางตรงนี้ไม่ได้', '⚠️', false);
        else { const R = D.houseRect(HU.lvOf(a, D.HOME_LV));   // 🏡 every floor grows with the home level
          if (!(x >= R.x0 + .7 && x <= R.x1 - .7 && y >= R.y0 + 1.2 && y <= 9.5)) return toast(a, 'ตรงนี้ยังไม่ได้ขยาย · อัปเกรดบ้านที่คุณจิ๋มเพื่อขยายห้อง', '⚠️', false); }
        a.fpos[k] = [fl, Math.round(x * 20) / 20, Math.round(y * 20) / 20, turnOf(fd, m.flip)]; nxEv(a, 'hplace'); tourHint(a, 'hplace');
        if (k === 'sbed' || isBed(k)) syncBed(a);
      }
      markMe(a); wdAt = 0; return;
    }


    case 'ktitle': { if (m.k === 'none' || kingsOf(a).some(([k]) => k === m.k)) { a.kpick = m.k; a.sd = true; markMe(a); sendRoster(); } return; }
    case 'title': { if (!m.id || (a.ach || []).includes(m.id) && !titleDef(m.id)?.nt || (a.luxT || []).includes(m.id) || m.id === 'vip' && vipOn(a) || m.id === 'mod' && SF.isMod(a, mods) || m.id === 'tid' && a.tid) { a.title = m.id || ''; if (kingsOf(a).length) a.kpick = 'none'; markMe(a); sendRoster(); }   /* picking a title by hand shows it over a contest title */ return; }
    case 'luxbuy': {
      const T = D.LUX_TITLES.find(x => x.id === m.id); if (!T || (a.luxT || []).includes(T.id) || !cd(a, 'luxbuy', 1500, true)) return;
      if (!pay(a, T.price)) return;
      a.luxT = [...(a.luxT || []), T.id]; a.title = T.id; a.sd = true; markMe(a); sendRoster();
      feed(`👑 ${a.name} ทุ่ม ${money(T.price)} ซื้อฉายา «${T.title}»!`);
      return toast(a, `ได้ฉายา «${T.title}» แล้ว ตั้งให้ลอยบนหัวเรียบร้อย`, '👑');
    }
    case 'order': return placeOrder(a, m);
    case 'order_take': case 'order_drop': case 'order_deliver': case 'order_cancel': return riderAct(a, m);
    case 'taxi': return taxiCall(a, m);
    case 'mkbook': if (D.ITEMS[m.id] && cd(a, 'mkbook', 250, true)) send(a, { t: 'mkbook', id: m.id, ...MKT.book(MKT.offers(accounts.values(), a, m.id), faceOf) }); break;   // 🏪 who sells it, at what price
    case 'ctc': case 'contact_add': case 'contact_del': case 'contact_pin': case 'call': case 'call_msg': case 'call_end': return phoneAct(a, m);
    case 'req': return request(a, m);
    case 'req_ans': return answerReq(a, m);
    case 'trade_offer': return tradeOffer(a, m);
    case 'trade_chat': {                    // chatting inside the trade window
      const tr = a.trade, text = clean(m.text, 120); if (!tr || !text || !cd(a, 'tchat', 600, true)) return;
      for (const p of [tr.a, tr.b]) send(p, { t: 'tchat', name: a.name, mine: p === a, text });
      return;
    }
    case 'pic': {                           // profile photo from the phone's album (already shrunk to a small JPEG by the client)
      const d = String(m.data || '');
      if (d && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d) || d.length > 80000)) return toast(a, 'รูปใหญ่เกินไปหรือไม่ใช่ไฟล์รูป', '🖼️', false);
      if (!cd(a, 'pic', 8000)) return;
      if (a.pic && a.pic.startsWith('/u/')) delUpload(a.pic);
      a.pic = d ? saveUpload('av', d) : ''; a.sd = true; markMe(a); sendRoster(); send(a, { t: 'mypic', pic: a.pic, avp: a.avp || '' });
      return toast(a, d ? 'เปลี่ยนรูปโปรไฟล์แล้ว' : 'ลบรูปโปรไฟล์แล้ว', '🖼️');
    }
    case 'avpick': {                        // 🙂 pick one of the 16 townsfolk pictures + a background colour (drops an uploaded photo)
      const v = AVPICK.parse(m); if (v == null || !cd(a, 'avpick', 800)) return;
      if (a.pic && a.pic.startsWith('/u/')) delUpload(a.pic);
      a.pic = ''; a.avp = v; a.sd = true; markMe(a); sendRoster(); send(a, { t: 'mypic', pic: '', avp: v });   // save-ok: the player chose a picture instead of the photo
      return;
    }
    case 'spic': {                          // 🖼️ the profile showcase backdrop: a picture from the phone's album (shrunk to a small JPEG by the client)
      const d = String(m.data || '');
      if (d && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d) || d.length > 120000)) return toast(a, 'รูปใหญ่เกินไปหรือไม่ใช่ไฟล์รูป', '🖼️', false);
      if (!cd(a, 'spic', 8000)) return;
      if (a.spic && a.spic.startsWith('/u/')) delUpload(a.spic);
      a.spic = d ? saveUpload('sp', d) : ''; a.sd = true; send(a, { t: 'myspic', pic: a.spic });
      return toast(a, d ? 'เปลี่ยนพื้นหลังหน้าโชว์แล้ว' : 'ลบรูปพื้นหลังแล้ว', '🖼️');
    }
    case 'shabu': {                         // 🍲 shabu pot: op look / start / add / eat (anywhere inside that home or its yard)
      const h = D.areaAt(a.x, a.y)?.house; if (!(h >= 0) || !houses[h]) return toast(a, 'เข้าไปในบ้านก่อนนะ', '🍲', false);
      const t = now(), potOut = p => p && SHABU.live(p, t) ? { by: p.by, until: p.until, add: p.add, ate: p.ate } : null;
      const tell = () => { const msg = { t: 'shabu', h, mine: houses[h] === a ? 1 : 0, pot: potOut(shabuPots.get(h)) }; for (const o of online.values()) if (o.ws && D.areaAt(o.x, o.y)?.house === h) send(o, { ...msg, mine: houses[h] === o ? 1 : 0 }); };
      if (m.op === 'look') return send(a, { t: 'shabu', h, mine: houses[h] === a ? 1 : 0, pot: potOut(shabuPots.get(h)) });
      if (!cd(a, 'shabu', 800, true)) return;
      let r;
      if (m.op === 'start') { r = SHABU.start(shabuPots, h, a, houses[h] === a, t); if (!r.err) { pay(a, r.cost); markMe(a); toast(a, '🍲 ตั้งหม้อแล้ว! ชวนเพื่อนในบ้านใส่วัตถุดิบ (10 นาที)', '🍲'); } }
      else if (m.op === 'add') { const id = String(m.id || ''); r = SHABU.add(shabuPots.get(h), a, id, D.ITEMS[id], (a.inv || {})[id] || 0, t); if (!r.err) { addItem(a, id, -1); markMe(a); toast(a, `🥢 ใส่${D.ITEMS[id].name}ลงหม้อแล้ว`, '🍲'); } }
      else if (m.op === 'eat') { r = SHABU.eat(shabuPots.get(h), a, t); if (!r.err) { const c = SHABU.boost(a, r.gain, t); joy(a, 5); markMe(a); FX0(a, 'pick'); toast(a, `😋 อร่อย! เพดานพลังงาน +${c}⚡ นาน 30 นาที (${r.n} คนช่วยกันใส่)`, '🍲'); } }
      else return;
      if (r.err) return toast(a, r.err, '🍲', false);
      return tell();
    }
    case 'photo': return photoAct(a, m);
    case 'bb': {                            // 📋 daily request board: take / swap / hand in / bonus box, standing at the board
      if (!cd(a, 'bb', 400, true)) return;  // a double tap does nothing twice
      const st = D.STATIONS.find(x => x.id === 'bboard'); if (!st || areaId(a) !== st.area || dist(a, st) > 4) return toast(a, 'เดินไปที่กระดานคำขอก่อน', '📋', false);
      const d = dayKey(), i = Math.floor(+m.i);
      if (m.op === 'take') { const r = BB.accept(a, i, d); if (r.err) return toast(a, r.err, '📋', false); }
      else if (m.op === 'swap') { const r = BB.reroll(a, i, d); if (r.err) return toast(a, r.err, '📋', false); toast(a, 'เปลี่ยนงานใหม่แล้ว', '🔄'); }
      else if (m.op === 'give') {
        const r = BB.turnIn(a, i, d); if (r.err) return toast(a, r.err, '📋', false);
        addItem(a, r.item, -r.n); earn(a, r.money, true, true); if (r.xp) addXp(a, r.xp); if (r.gems) a.gems = (a.gems || 0) + r.gems;
        send(a, { t: 'bbdone', money: r.money, xp: r.xp, gems: r.gems }); 
      } else if (m.op === 'box') {
        const r = BB.claimBox(a, d); if (r.err) return toast(a, r.err, '🎁', false);
        earn(a, r.money, true, true); a.gems = (a.gems || 0) + r.gems; send(a, { t: 'bbdone', money: r.money, gems: r.gems, box: 1 }); 
      } else return;
      a.sd = true; markMe(a); return;
    }
    case 'sealsee': { const v = m.told ? 1 : 2; if (SEAL.view(a, isAdmin(a)) && (a.seal?.v || 0) < v) { a.seal = { ...a.seal, v }; markMe(a); } return; }   // 🏅 1 = read the line, 2 = watched the hand stamp come down
    case 'plike': {                         // ❤️ a heart on someone's profile
      if (!cd(a, 'plike', 1500, true)) return;
      const o = playerById(m.id); if (!o || o.npc || isShut(o, a)) return;
      const r = PLIKE.like(a, o, dayKey()); if (r.err) return toast(a, r.err, '❤️', false);
      markMe(a); markMe(o); if (o.ws) { toast(o, `❤️ ${a.name} กดหัวใจให้คุณ (รวม ${r.n} ไลค์)`, '❤️'); }
      toast(a, `❤️ ส่งหัวใจให้ ${o.name} แล้ว`, '❤️');
      return send(a, infoOf(a, o));
    }
    case 'info': {                          // someone's profile: tap a player
      const bn = botById(+m.id);
      if (bn) eggMayor(a, bn);
      if (bn) { const b = bn.bot; return send(a, { t: 'info', id: bn.id, name: bn.name, pic: '', c: bn.c, lv: b.lv, title: b.title?.title || '', tr: b.title?.r || 0, adm: 0, ach: b.title ? [[b.title.title, b.title.r]] : [], worth: b.worth, days: b.days, fishLv: b.fishLv, home: 1, hslot: b.home.house >= 0 ? 1 : 0, degree: 0, phone: '' }); }
      const o = playerById(m.id); if (!o || o.npc || isShut(o, a)) return;
      return send(a, infoOf(a, o));
    }
    case 'fbinfo': {                        // 📘 lifebook: the profile of whoever wrote a post (online or not)
      const i = ideas.find(x => x.id === +m.id), o = i && accounts.get(i.l); if (!o) return toast(a, 'ไม่พบผู้เล่นคนนี้แล้ว', '📘', false);
      if (isShut(o, a)) { send(a, { t: 'fbinfo', iid: i.id, shut: 1 }); return toast(a, 'แอดมินคนนี้ปิดหน้าข้อมูลไว้', '🙈', false); }
      return send(a, { ...infoOf(a, o), t: 'fbinfo', iid: i.id, on: !!(o.ws && !hidden(o)), me: o === a ? 1 : 0, known: (a.contacts || []).some(c => c.p === o.phone) ? 1 : 0 });
    }
    case 'fbadd': {                         // 📘 ask a post's writer for their number from the feed (they must be online to answer)
      const i = ideas.find(x => x.id === +m.id), o = i && accounts.get(i.l); if (!o || o === a) return;
      if (!o.ws || hidden(o)) return toast(a, `${o.name} ออฟไลน์อยู่ ลองใหม่ตอนเขาออนไลน์ หรือส่ง ✉️ จดหมายไปก่อน`, '📵', false);
      return request(a, { kind: 'phone', to: o.id }, true);
    }
    case 'mail': {                          // letters: reach anyone, online or not
      const text = clean(m.text, 500), to = cleanText(m.to, 16);
      if (!isAdmin(a) && muted(a)) return;
      if (!text || !to) return toast(a, 'ใส่ชื่อผู้รับและข้อความ', '✉️', false);
      const bm = bots().find(x => x.name === to);
      if (bm) { if (!cd(a, 'mail', 5000)) return; stat(a, 'mails'); if (Math.random() < .6) setTimeout(() => { if (!a.ws) return; a.mail = [{ id: now() + '' + (mailSeq = (mailSeq + 1) % 1000), from: bm.name, text: pick(['ได้รับจดหมายแล้วนะ ขอบคุณที่ทักมา 😊', 'สวัสดีครับ ไว้เจอกันในเมืองนะ', 'ขอบคุณจ้า ว่างๆ ไปตกปลาด้วยกัน']), t: now(), read: 0 }, ...(a.mail || [])].slice(0, 50); markMe(a); send(a, { t: 'mail', list: a.mail }); toast(a, `📬 จดหมายใหม่จาก ${bm.name}`, '📬'); }, rnd(20, 60) * 1000); send(a, { t: 'mailsent', to: bm.name }); return toast(a, `ส่งข้อความถึง ${bm.name} แล้ว`, '✅'); }
      const o = [...accounts.values()].find(x => x.name === to);
      if (!o) return toast(a, `ไม่พบผู้เล่นชื่อ "${to}"`, '✉️', false);
      if (o === a) return toast(a, 'ส่งจดหมายถึงตัวเองไม่ได้', '✉️', false);
      if (!cd(a, 'mail', 5000)) return;
      if (blocks(o, a)) return toast(a, `ส่งข้อความถึง ${o.name} แล้ว`, '✅');   // blocked: looks sent, never arrives
      mailTrim(o.mail = [{ id: now() + '' + (mailSeq = (mailSeq + 1) % 1000), from: a.name, text, t: now(), read: 0 }, ...(o.mail || [])]);
      markMe(o); stat(a, 'mails'); dirty = true; send(o, { t: 'mail', list: o.mail });
      if (o.ws) toast(o, `📬 จดหมายใหม่จาก ${a.name}`, '📬');
      send(a, { t: 'mailsent', to: o.name });
      return toast(a, `ส่งข้อความถึง ${o.name} แล้ว`, '✅');
    }
    case 'stockhist': { const s = mkt.find(x => x.id === m.id); if (s) send(a, { t: 'stockhist', id: s.id, i: stockI, c: s.hist }); return; }
    case 'mailget': return send(a, { t: 'mail', list: a.mail || [] });
    case 'mailread': { let ch = false; for (const x of a.mail || []) if (!x.read) { x.read = 1; ch = true; } if (ch) markMe(a); return; }
    case 'maildel': { a.mail = (a.mail || []).filter(x => x.id !== m.id); markMe(a); return send(a, { t: 'mail', list: a.mail }); }
    case 'trade_confirm': return tradeConfirm(a);
    case 'trade_cancel': if (a.trade) tradeClose(a.trade, `${a.name} ยกเลิกการแลกเปลี่ยน`); return;
    case 'quest_reroll': {
      const err = Q.reroll(a, Math.floor(+m.i));
      if (err) return toast(a, err, '📜', false);
      markMe(a); return toast(a, 'เปลี่ยนเควสต์แล้ว', '📜');
    }
  }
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

// ------------------------------------------------------------------ god mode (admins only)
// 👻 what the admin who follows a player gets, once a second. The player is told nothing
const POSS_X = { career: c => D.CAREERS[c]?.name || 'ว่างงาน', lv: a => lvl(a), quests: a => Q.view(a).list.map(q => [q.text, q.p, q.n, q.done ? 1 : 0]), gear: a => Object.keys(GR.TYPES).map(t => [GR.TYPES[t].name, GR.best(a, t)]).filter(g => g[1]),
  home: a => ({ own: a.hown ? HU.lvOf(a, D.HOME_LV) : -1, plot: a.house, cf: a.hown ? comfort(a) : 0, f: Object.entries((a.furniture || []).reduce((o, k) => { const n = D.FURNITURE[fbase(k)]?.name || k; o[n] = (o[n] || 0) + 1; return o; }, {})).slice(0, 80), pets: (a.pets || []).map(p => D.PETS[p]?.name || p), cars: (a.vehicles || []).map(v => D.VEHICLES[v]?.name || v) }) };
function possSend(a, nx) { const w = possSt.by.get(a.login), x = w && accounts.get(w.l.toLowerCase()); if (!x) return; const L = POSS.queue(online.values(), a, w.l, isAdmin), i = L.indexOf(x); if (i >= 0) w.at = i; send(a, { t: 'poss', v: { ...POSS.view(possSt, a.login, x, a.possTab || 'act', now(), POSS_X), at: i + 1, of: L.length, nx } }); }
function godAct(a, m) {
  if (!isAdmin(a)) return;
  a.god = a.god || {};
  if (m.op === 'suslist') {                 // 🛡️ the players the cheat watch counted the most against in the last day
    const hits = [...accounts.values()].filter(x => x.login && (x.susL?.length || docFlag(x)?.sus || docFlag(x)?.bot)).map(x => [x, susSum(x).score]).filter(([, sc]) => sc >= 5).sort((p, q) => q[1] - p[1]).slice(0, 15).map(([x]) => x.login.toLowerCase());
    return godAct(a, { op: 'find', q: '', list: hits });
  }
  if (m.op === 'find') {                    // look a player up by login ID, display name or phone number
    const q = m.list ? '🚩 ผู้เล่นน่าสงสัย' : String(m.q || '').trim().toLowerCase(); if (!m.list && q.length < 2) return toast(a, 'พิมพ์อย่างน้อย 2 ตัวอักษร', '🔎', false);
    const hits = m.list ? m.list.map(l => accounts.get(l)).filter(Boolean) : [...accounts.values()].filter(x => x.login && (x.login.toLowerCase().includes(q) || (x.name || '').toLowerCase().includes(q) || String(x.phone || '') === q))
      .sort((x, y) => (x.login.toLowerCase() === q ? -1 : 0) - (y.login.toLowerCase() === q ? -1 : 0)).slice(0, 15);
    return send(a, { t: 'godfind', q, sus: m.list ? 1 : 0, list: hits.map(x => ({ cardTo: x.card?.until > now() ? x.card.until : 0, buys: RF.buys(x, D.OUTFITS, D.PETS, D.VEHICLES), login: x.login, g: x.gender, lk: x.look || {}, of: x.outfit || '', name: x.name, phone: x.phone, money: x.money, bank: x.bank || 0, gems: x.gems || 0, career: D.CAREERS[x.career]?.name || 'ว่างงาน',
      on: !!x.ws, mod: SF.isMod(x, mods) || mayorMod(x) ? 1 : 0, last: x.ws ? 0 : x.lastOff || 0, created: x.created || 0, days: x.loginDays || 0, lastDay: x.lastLogin || '', gmail: x.gmail ? 1 : 0, house: x.house >= 0 ? x.house + 1 : 0, doc: docFlag(x), en: enSum(x), sus: susSum(x), alts: altsOf(x), ban: x.ban && (!x.ban.until || x.ban.until > now()) ? x.ban : null })) });
  }
  if (m.op === 'home') return send(a, { t: 'godhome', ...GHOME.home({ people: accounts.values(), bugs, pay: Object.values(payOrders), errs: ALERT.list(errGroups).filter(e => now() - e.last < 864e5).length, sus: x => x.susL?.length ? susSum(x).score : 0, admin: isAdmin, now: now() }) });   // 👑 the first page (server/godhome.js)
  if (m.op === 'poss') {                    // 👻 follow a player (rules: possess.js)
    const x = m.id ? playerById(m.id) : accounts.get(String(m.login || '').toLowerCase()); if (!POSS.mayWatch(a, x, isAdmin)) return toast(a, 'สิงคนนี้ไม่ได้', '👻', false);
    if (!x.ws) return toast(a, `${x.name} ไม่ได้ออนไลน์อยู่`, '👻', false);
    POSS.start(possSt, a.login, a.name, x, possBook, now()); gdirty(); a.possTab = 'act'; return possSend(a);
  }
  if (m.op === 'possnext') {                // ⏭️ on to the next player online (d: -1 = back), the open tab stays
    const w = possSt.by.get(a.login), x = w && POSS.next(POSS.queue(online.values(), a, w.l, isAdmin), w.l, m.d === -1 ? -1 : 1, w.at); if (!w) return; if (!x) return toast(a, 'ตอนนี้ไม่มีผู้เล่นคนอื่นออนไลน์', '👻', false);
    POSS.start(possSt, a.login, a.name, x, possBook, now()); gdirty(); return possSend(a, 1);
  }
  if (m.op === 'posstab') { if (POSS.TABS.includes(m.tab)) a.possTab = m.tab; return possSend(a); }
  if (m.op === 'possoff') { if (POSS.stop(possSt, a.login, possBook, now())) gdirty(); return; }
  if (m.op === 'possbook') return send(a, { t: 'possbook', list: possBook.slice(-60).reverse() });
  if (m.op === 'ledger') {                  // a player's money history (support)
    const x = accounts.get(String(m.login || '').toLowerCase()); if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (x.ws) ledSweep(x);
    return send(a, { t: 'ledger', who: `${x.name} (${x.login})`, money: x.money, list: (x.ledger || []).slice(-150) });
  }
  if (m.op === 'payorders') return send(a, payAdminView());
  if (m.op === 'payok') {                   // credit an order by hand, after checking the money arrived in the bank app
    const o = payOrders[String(m.ref || '')]; if (!o) return toast(a, 'ไม่พบรายการนี้', '💎', false);
    if (o.st === 'paid') return toast(a, 'รายการนี้เติมเพชรไปแล้ว', '💎', false);
    payCredit(o, 'admin:' + a.login); send(a, payAdminView()); return toast(a, `ส่งของรายการ ${o.ref} ให้ ${o.l} แล้ว`, '💎');
  }
  if (m.op === 'payvoid') {                 // take back a test-mode / refunded order
    const o = payOrders[String(m.ref || '')]; if (!o) return toast(a, 'ไม่พบรายการนี้', '💎', false);
    if (o.st === 'void') return toast(a, 'รายการนี้ถูกยกเลิกไปแล้ว', '💎', false);
    const r = payRevoke(o, 'admin:' + a.login); send(a, payAdminView()); return toast(a, r, '↩️');
  }
  if (m.op === 'paycheck') { payVerify(String(m.ref || ''), 'admin').then(() => send(a, payAdminView())); return toast(a, 'กำลังตรวจสลิปอีกครั้ง…', '🔄'); }
  if (m.op === 'givemoney') {               // 💰 give (or take back) cash to one player (refunds for bugs), logged in their ledger + a mail
    const x = accounts.get(String(m.login || '').toLowerCase()), n = Math.round(+m.n || 0), why = String(m.why || '').slice(0, 80).trim();
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (!n || Math.abs(n) > 10000000) return toast(a, 'จำนวนเงินต้องไม่เป็น 0 และไม่เกิน 10,000,000', '💰', false);
    if (!isFinite(x.money)) x.money = 0;
    const had = x.money, d = Math.max(-had, n); x.money = had + d; ledAdd(x, d, n > 0 ? '👑 แอดมินคืนเงิน' : '👑 แอดมินปรับลดเงิน'); x.sd = true; dirty = true;
    sysMail(x, d > 0 ? `💰 แอดมินโอนเงินให้คุณ ${money(d)}${why ? `\n\n${why}` : ''}` : `💰 แอดมินปรับลดเงิน ${money(-d)}${why ? `\n\n${why}` : ''}`);
    if (x.ws) markMe(x);
    console.log('god money', a.login, x.login, d, why);
    return toast(a, `${x.login}: ${money(had)} → ${money(x.money)}`, '💰');
  }
  if (m.op === 'givebank') {                // 🏦 adjust player's bank balance (negative = deduct)
    const x = accounts.get(String(m.login || '').toLowerCase()), n = Math.round(+m.n || 0), why = String(m.why || '').slice(0, 80).trim();
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (!n || Math.abs(n) > 50000000) return toast(a, 'จำนวนเงินต้องไม่เป็น 0 และไม่เกิน 50,000,000', '🏦', false);
    if (!isFinite(x.bank)) x.bank = 0;
    const had = x.bank, d = Math.max(-had, n); x.bank = had + d; ledAdd(x, d, n > 0 ? '👑 แอดมินเพิ่มเงินธนาคาร' : '👑 แอดมินปรับลดเงินธนาคาร'); x.sd = true; dirty = true;
    sysMail(x, d > 0 ? `🏦 แอดมินเพิ่มเงินในธนาคารให้คุณ ${money(d)}${why ? `\n\n${why}` : ''}` : `🏦 แอดมินปรับลดเงินในธนาคาร ${money(-d)}${why ? `\n\n${why}` : ''}`);
    if (x.ws) markMe(x);
    console.log('god bank', a.login, x.login, d, why);
    return toast(a, `🏦 ${x.login}: ${money(had)} → ${money(x.bank)}`, '🏦');
  }
  if (m.op === 'resetxp') {                 // 🔄 reset a career's XP/level (e.g. office bug)
    const x = accounts.get(String(m.login || '').toLowerCase()), car = String(m.car || 'office');
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    x.xp = x.xp || {}; const oldLv = lvl(x, car); x.xp[car] = 0; x.sd = true; dirty = true;
    if (x.ws) { markMe(x); sendRoster(); }
    console.log('god resetxp', a.login, x.login, car, oldLv);
    return toast(a, `🔄 รีเซ็ต Lv.${car} ของ ${x.login} (${oldLv} → 1) แล้ว`, '🔄');
  }
  if (m.op === 'givegems') {                // give (or take back) diamonds to one player, with a mail telling them why
    const x = accounts.get(String(m.login || '').toLowerCase()), n = Math.round(+m.n || 0), why = String(m.why || '').slice(0, 80).trim();
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (!n || Math.abs(n) > 100000) return toast(a, 'จำนวนเพชรต้องไม่เป็น 0 และไม่เกิน 100,000', '💎', false);
    const had = x.gems || 0; x.gems = Math.max(0, had + n); x.sd = true; dirty = true;
    sysMail(x, n > 0 ? `💎 แอดมินส่งเพชรให้คุณ 💎${n.toLocaleString()}${why ? `\n\n${why}` : ''}` : `💎 แอดมินปรับลดเพชร 💎${Math.min(had, -n).toLocaleString()}${why ? `\n\n${why}` : ''}`);
    if (x.ws) markMe(x);
    console.log('god gems', a.login, x.login, n, why);
    return toast(a, `${x.login}: 💎${had.toLocaleString()} → 💎${x.gems.toLocaleString()}`, '💎');
  }
  if (m.op === 'refundoutfit') {            // support: a player bought an outfit / pet by mistake → take it back and return what it cost (rules: server/refund.js)
    const x = accounts.get(String(m.login || '').toLowerCase());
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    const r = RF.refund(x, String(m.id || ''), D.OUTFITS, D.PETS, D.VEHICLES); x.mvb = moveCap(x); if (typeof r === 'string') return toast(a, r, '↩️', false);
    if (r.price) { x.money += r.price; ledAdd(x, r.price, `คืนเงิน${r.name} (แอดมิน)`); }
    x.sd = true; dirty = true;
    sysMail(x, `↩️ แอดมินคืนเงิน${r.name}ให้แล้ว ${r.gems ? `💎${r.gems.toLocaleString()}` : money(r.price)}\n(เอาออกจากของคุณแล้ว)`);
    if (x.ws) { markMe(x); sendRoster(); }
    console.log('god refund', a.login, x.login, m.id);
    return toast(a, `คืน${r.name}ให้ ${x.login} แล้ว ${r.gems ? `💎${r.gems}` : money(r.price)}`, '↩️');
  }
  if (m.op === 'givecard') {                // support: hand a monthly card to a player (paid but no order went through, a gift, a make-good)
    const x = accounts.get(String(m.login || '').toLowerCase()), pk = PAY.PACKS.find(p => p.kind === 'card');
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false); if (!pk) return toast(a, 'ไม่มีแพ็กบัตรรายเดือน', '💳', false);
    const gems = m.gems ? pk.gems : 0;
    x.card = { until: Math.max(now(), x.card?.until || 0) + pk.days * 864e5, last: x.card?.last || '' }; x.gems = (x.gems || 0) + gems; x.sd = true; dirty = true;
    sysMail(x, `💳 แอดมินส่งบัตรรายเดือน ${pk.days} วันให้คุณ${gems ? ` + 💎${gems} ทันที` : ''}\nกดรับ 💎${pk.daily} ได้ทุกวันถึง ${new Date(x.card.until + 7 * 3600e3).toISOString().slice(0, 10)}`);
    if (x.ws) markMe(x);
    console.log('god card', a.login, x.login, gems);
    return toast(a, `ส่งบัตรรายเดือนให้ ${x.login} แล้ว ถึง ${new Date(x.card.until + 7 * 3600e3).toISOString().slice(0, 10)}`, '💳');
  }
  if (m.op === 'ban' || m.op === 'unban') {   // 🚫 suspend an account (days 0 = for good): they are kicked now and cannot log in until it ends
    const x = accounts.get(String(m.login || '').toLowerCase()); if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (m.op === 'unban') { x.ban = null; x.sd = true; dirty = true; toast(a, `ปลดแบน ${x.login} แล้ว`, '✅'); return godAct(a, { op: 'find', q: x.login }); }
    if (isAdmin(x)) return toast(a, 'แบนแอดมินไม่ได้', '🛡️', false);
    const days = Math.max(0, Math.min(3650, +m.days || 0)), why = cleanText(String(m.why || ''), 80);
    x.ban = { until: days ? now() + days * 86400e3 : 0, why, by: a.login, at: now() }; x.sd = true; dirty = true;
    if (x.ws) { send(x, { t: 'kicked', msg: `บัญชีนี้ถูกระงับ${days ? ` ${days} วัน` : 'ถาวร'}${why ? ' · เหตุผล: ' + why : ''}` }); try { x.ws.close(); } catch { } detach(x); }
    console.log(`[ban] ${a.login} banned ${x.login} for ${days || 'ever'} days: ${why}`);
    toast(a, `แบน ${x.login} ${days ? days + ' วัน' : 'ถาวร'} แล้ว`, '🚫'); return godAct(a, { op: 'find', q: x.login });
  }
  if (m.op === 'mod') {                     // 🛡️ make a player a helper (or take it back)
    const x = accounts.get(String(m.login || '').toLowerCase()); if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (mayorMod(x) && !SF.isMod(x, mods)) { mayor.modOff = 1; gdirty(); if (x.ws) markMe(x); return toast(a, `ถอดสิทธิ์ผู้ช่วยดูแลของนายก ${x.login} แล้ว (จนจบวาระ)`, '🛡️'); }
    const on = SF.toggleMod(mods, x.login); dirty = true; x.sd = true;
    if (on) x.title = 'mod'; else if (x.title === 'mod') x.title = '';   // 🛡️ the helper title comes and goes with the job (no announcement)
    if (x.ws) markMe(x); sendRoster();
    return toast(a, on ? `ตั้ง ${x.login} เป็น 🛡️ ผู้ช่วยดูแลแล้ว` : `ถอด ${x.login} จากผู้ช่วยดูแลแล้ว`, '🛡️');
  }
  if (m.op === 'setpin') {                  // give a player a new PIN (they asked support for help logging in)
    const x = accounts.get(String(m.login || '').toLowerCase()), pin = String(m.pin || '');
    if (!x) return toast(a, 'ไม่พบไอดีนี้', '🔎', false);
    if (!/^\d{4,8}$/.test(pin)) return toast(a, 'PIN ใหม่ต้องเป็นตัวเลข 4–8 หลัก', '🔒', false);
    x.hash = PIN.hashPinSync(pin, x.salt); x.pinLock = null; x.stok = ''; x.sd = true; dirty = true;
    if (x.ws) { send(x, { t: 'kicked', msg: 'แอดมินรีเซ็ต PIN ให้แล้ว กรุณาเข้าสู่ระบบใหม่ด้วย PIN ใหม่' }); try { x.ws.close(); } catch {} detach(x); }
    return toast(a, `ตั้ง PIN ใหม่ให้ ${x.login} แล้ว แจ้งผู้เล่นให้เปลี่ยนเองอีกครั้งหลังเข้าเกม`, '🔑');
  }
  if (m.op === 'fishcomp') {                // 🏆 start a fishing contest now (15 min), or end the running one (prizes go out)
    if (fc) { fc.end = 0; fcEnd(); return toast(a, 'จบการแข่งตกปลาแล้ว ส่งรางวัลทางจดหมาย', '🏆'); }
    fcStart(+m.min > 0 ? Math.min(60, +m.min) : FC.min); return toast(a, 'เริ่มแข่งตกปลาแล้ว', '🎣');
  }
  if (m.op === 'rain') {                    // start / stop a rain spell (testing umbrellas and crops)
    if (ev('rain')) { event.until = 0; return toast(a, 'หยุดฝนแล้ว', '🌤️'); }
    const e = D.EVENTS.find(x => x.id === 'rain'); if (!e) return;
    event = { ...e, until: now() + 240e3 }; nextEventAt = event.until + 150e3; feed(e.text); wdAt = 0; return toast(a, 'ฝนตก 4 นาที', '🌧️');
  }
  if (m.op === 'culprit') { if (cu) { cuEnd(''); return toast(a, 'หยุดเกมใครคือคนร้ายแล้ว', '🕵️'); } return cuStart(true); }
  if (m.op === 'werewolf') { if (ww) { ww.n = 0; wwEnd(); return toast(a, 'หยุดคืนหมาป่าแล้ว', '🐺'); } wwDone = ''; return wwStart(now(), true); }
  if (m.op === 'fest') {                    // 🎉 preview a festival for 10 minutes (everyone sees it; gifts are marked as test gifts)
    const id = String(m.id || ''); if (!id || festForce?.id === id) { festForce = null; toast(a, 'ปิดเทศกาลทดสอบแล้ว', '🎉'); }
    else if (D.FESTS.some(f => f.id === id)) { festForce = { id, until: now() + 10 * 60e3 }; toast(a, `เปิดเทศกาลทดสอบ 10 นาที`, '🎉'); if (id === 'newyear') { festForce.ny = now() + 13e3; setTimeout(nyShow, 13e3, FEST.yearOf(now()) + 1, true); } }   // (a 13 s countdown, then the show)
    return send(a, worldView());
  }
  if (m.op === 'zombie') { if (zn) { for (const z of zombies()) npcs.splice(npcs.indexOf(z), 1); zn = null; npcRosterDirty = true; znSendAll(); return toast(a, 'หยุดคืนปล่อยผีแล้ว', '🧟'); } znDone = ''; return znStart(now(), true); }
  if (m.op === 'gangtest') {   // 🏴 admin test: my gang takes (or lets go of) the free district I stand in + 200k in the bank, party again today
    const g = gangOf(a); if (!g) return toast(a, 'ตั้งหรือเข้าแก๊งก่อน แล้วค่อยกดทดสอบ', '🏴', false);
    const did = distOf(a); if (!did) return toast(a, 'ยืนในย่านก่อน (ในเมืองหรือวัด)', '🗺️', false);
    const h = dst.hold[did];
    if (h && h !== g.id && gangs.has(h)) return toast(a, 'ย่านนี้มีแก๊งผู้เล่นยึดอยู่ ไปทดสอบย่านที่ว่าง', '🗺️', false);
    if (h === g.id) { delete dst.hold[did]; if (dst.pts[did]) delete dst.pts[did][g.id]; if (g.hq) { const h2 = GHQ.home(dst.hold, g.id, g.hq.did); if (h2) g.hq.did = h2; else hqDrop(g, 'แอดมินปล่อยย่าน'); } }
    else { dst.hold[did] = g.id; (dst.pts[did] = dst.pts[did] || {})[g.id] = Math.max(dst.pts[did][g.id] || 0, DSC.min); g.bank += 200000; delete g.party; }
    gdirty(); broadcast(distView()); for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws) markMe(o); }
    return toast(a, h === g.id ? `ปล่อย${distName(did)}แล้ว` : `🏴 ทดสอบ: แก๊งยึด${distName(did)} · คลัง +200,000 · จัดปาร์ตี้ได้อีก`, '🏴');
  }
  if (m.op === 'nocd') { a.god.nocd = !a.god.nocd; if (a.god.nocd) a.cd = {}; toast(a, a.god.nocd ? 'God mode: ไม่มีคูลดาวน์' : 'ปิด: ไม่มีคูลดาวน์', '⚡'); }
  else if (m.op === 'lock') { a.god.lock = !a.god.lock; toast(a, a.god.lock ? 'God mode: ล็อกสเตตัสเต็ม (ไม่ป่วย/ไม่หมดสติ)' : 'ปิด: ล็อกสเตตัส', '🛡️'); }
  else if (m.op === 'fill') {
    a.hunger = a.happy = 100; a.energy = eCap(a); a.health = hCap(a); a.awake = 0; a.lowFood = a.starve = a.wet = 0;
    for (const d of [...(a.dz || [])]) cure(a, d);
    if (a.down) revive(a, 100);
    toast(a, 'สเตตัสเต็มแล้ว', '💯');
  } else if (m.op === 'cloak') { a.god.cloak = !a.god.cloak; markMe(a); sendRoster(); toast(a, a.god.cloak ? 'สวมชุดคลุมแอดมิน + ออร่า' : 'ถอดชุดคลุมแอดมิน', '🌑'); }
  else if (m.op === 'money') { a.money = 999999; toast(a, 'เงิน 999,999 LC', '💰'); }
  else if (m.op === 'inf') {
    a.god.inf = a.god.inf === false;
    if (a.god.inf) { a.god.real = Math.min(a.money, INF_MONEY - 1); a.god.realG = a.gems || 0; godTop(a); }
    else { a.money = a.god.real ?? 0; a.gems = a.god.realG ?? 0; }
    toast(a, a.god.inf ? 'เปิดเงิน/เพชรไม่จำกัด' : 'ปิดเงินไม่จำกัด กลับไปใช้เงินจริง', '💰');
  }
  else if (m.op === 'submoney') { if (godInf(a)) return toast(a, 'ปิดเงินไม่จำกัดก่อน จึงลดเงินได้', '💰', false); const v = Math.floor(+m.v); if (!Number.isSafeInteger(v) || v <= 0) return toast(a, 'ใส่จำนวนเงินให้ถูกต้อง', '💰', false); a.money = Math.max(0, a.money - v); toast(a, `ลดเงิน ${money(v)} แล้ว`, '💰'); }
  else if (m.op === 'setmoney') { if (godInf(a)) return toast(a, 'ปิดเงินไม่จำกัดก่อน', '💰', false); const v = Math.floor(+m.v); if (!Number.isSafeInteger(v) || v < 0) return toast(a, 'ใส่จำนวนเงินให้ถูกต้อง', '💰', false); a.money = v; toast(a, `ตั้งเงินเป็น ${money(v)} แล้ว`, '💰'); }
  else if (m.op === 'addmoney') { const v = Math.floor(+m.v); if (!Number.isSafeInteger(v) || v <= 0 || a.money + v > Number.MAX_SAFE_INTEGER) return toast(a, 'ใส่จำนวนเงินให้ถูกต้อง', '💰', false); a.money += v; toast(a, `เพิ่มเงิน ${money(v)} แล้ว`, '💰'); }
  else if (m.op === 'alljobs') { a.god.alljobs = a.god.alljobs === false; ordersChanged(); toast(a, a.god.alljobs === false ? 'ปิดแล้ว: ทำได้เฉพาะงานของอาชีพตัวเอง' : 'เปิดแล้ว: ทำงานได้ทุกอาชีพ', '💼'); }
  else if (m.op === 'mayortry') { a.god.mayorTry = !a.god.mayorTry; MPERK.syncLimo(a, mayorPerk(a), D.VEHICLES); markMe(a); sendRoster(); toast(a, a.god.mayorTry ? '🏛️ ลองชุดนายกเมือง: วงทอง เปลวไฟทอง และลิมูซีนนายก (ดูที่ปุ่มขี่รถ)' : 'ปิดชุดนายกเมืองแล้ว', '🏛️'); }
  else if (m.op === 'notitle') { a.god.notitle = !a.god.notitle; sendRoster(); toast(a, a.god.notitle ? 'ซ่อนฉายานายกเทศมนตรีแล้ว (ใช้ฉายาของตัวเองแทน)' : 'แสดงฉายานายกเทศมนตรีแล้ว', '🏅'); }
  else if (m.op === 'rename') {
    const nm = String(m.name || '').replace(/[\u0000-\u001f<>]/g, '').trim();
    if (nm.length < 2 || nm.length > 16) return toast(a, 'ชื่อต้องยาว 2–16 ตัวอักษร', '✏️', false);
    if ([...accounts.values()].some(o => o !== a && String(o.name).toLowerCase() === nm.toLowerCase())) return toast(a, 'ชื่อนี้มีคนใช้แล้ว', '✏️', false);
    a.name = nm; a.god.renamed = true; a.sd = true; sendRoster(); toast(a, `เปลี่ยนชื่อเป็น "${nm}" แล้ว`, '✏️');
  }
  else if (m.op === 'gender') {   // 🚻 admins only: swap their own character's sex (an outfit made for the other sex comes off)
    a.gender = a.gender === 'f' ? 'm' : 'f'; const O = D.OUTFITS[a.outfit]; if (O?.g && O.g !== a.gender) a.outfit = '';   // save-ok: only takes off an outfit the new sex can't wear (still owned)
    a.sd = true; markMe(a); sendRoster(); toast(a, `เปลี่ยนเป็น${a.gender === 'f' ? 'ผู้หญิง' : 'ผู้ชาย'}แล้ว`, '🚻');
  }
  else if (m.op === 'speed') { a.god.speed = clamp(+m.v || 1, 1, 5); a.mvb = moveCap(a); }
  else if (m.op === 'warp') { a.god.warp = !a.god.warp; toast(a, a.god.warp ? 'วาร์ป: เปิดแผนที่แล้วแตะจุดที่ต้องการ' : 'ปิดวาร์ป', '✨'); }
  else if (m.op === 'warpto') {
    const x = +m.x, y = +m.y; if (!a.god.warp || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const ar = D.areaAt(x, y); if (!ar || D.blocked(x, y)) return toast(a, 'วาร์ปไปตรงนั้นไม่ได้ (ติดสิ่งกีดขวาง)', '✨', false);
    if (a.down) return; teleport(a, x, y); sendRoster(); return;
  }
  else if (m.op === 'fly') { FLY.toggle(a); markMe(a); sendRoster(); }
  else if (m.op === 'wings') toast(a, FLY.wear(a) ? 'สวมปีกแล้ว เดินบนพื้นก็มีปีก' : 'เก็บปีกแล้ว (ตอนบินยังมีปีก)', '🕊️');
  else if (m.op === 'doors') { a.god.doors = !a.god.doors; toast(a, a.god.doors ? 'God mode: เข้าได้ทุกอาคาร แม้ปิดแล้ว' : 'ปิด: เข้าได้ทุกอาคาร', '🚪'); }
  else if (m.op === 'noname') { a.god.noname = !a.god.noname; sendRoster(); toast(a, a.god.noname ? 'ซ่อนชื่อและฉายาบนหัวคุณแล้ว ทุกคนไม่เห็น' : 'แสดงชื่อและฉายาบนหัวแล้ว', '🏷️'); }   // only this admin's own: everyone else keeps theirs
  else if (m.op === 'chatcol') { if (!ADM_CHAT.includes(m.id)) return; a.god.cc = m.id; toast(a, 'เปลี่ยนสีชื่อในแชทโลกแล้ว', '🌐'); }
  else if (m.op === 'plain') { a.god.plain = !a.god.plain; toast(a, a.god.plain ? 'ป้ายชื่อบนหัวเป็นแบบธรรมดาแล้ว (ไม่มีสีแอดมิน)' : 'ป้ายชื่อแอดมินบนหัวกลับมาแล้ว', '👑'); }
  else if (m.op === 'invis') { a.god.invis = !a.god.invis; toast(a, a.god.invis ? 'God mode: ล่องหน คนอื่นมองไม่เห็นคุณ' : 'ปิดล่องหน คนอื่นเห็นคุณแล้ว', '👻'); }
  else if (m.op === 'bugs') return send(a, { t: 'bugs', list: bugs.slice(-60).reverse(), errs: ALERT.list(errGroups) });
  else if (m.op === 'stats') return send(a, { t: 'astats', s: { ...adminStats(), goals: godGoals } });
  else if (m.op === 'goal') { if (!GHOME.goal(godGoals, m.k, m.v)) return; gdirty(); toast(a, +m.v ? 'บันทึกเป้าหมายแล้ว' : 'กลับไปใช้เป้าแนะนำแล้ว', '🎯'); return send(a, { t: 'astats', s: { ...adminStats(), goals: godGoals } }); }
  else if (m.op === 'bugreply') {   // tell the player who reported a bug that it is fixed (a letter in their mailbox)
    const b = bugs.find(x => x.t === +m.bt && (x.login || '') === (m.login || '')); if (!b) return toast(a, 'ไม่พบรายงานนี้แล้ว', '🐞', false);
    const o = bugFixed(b, m.text); if (!o) return toast(a, `ไม่พบผู้เล่น ${b.by}`, '🐞', false);
    toast(a, `ส่งจดหมายแจ้ง ${o.name} แล้ว`, '✅'); return send(a, { t: 'bugs', list: bugs.slice(-60).reverse() });
  }
  else if (m.op === 'bugclear') { bugs = m.done ? bugs.filter(b => !b.done) : []; bugsDirty = true; dirty = true; return send(a, { t: 'bugs', list: bugs.slice(-60).reverse() }); }
  markMe(a); sendRoster();
}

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
// ------------------------------------------------------------------ ⚽ the football ground: one shared ball, simulated here (10 Hz).
// Walk into the ball to dribble it; the kick button (near the ball) shoots it the way you aim. Across the goal line between the
// posts = a goal for the other side; the last player to touch it is the scorer. The ball bounces off the touchlines.
const FB = { x: 0, y: 0, vx: 0, vy: 0, sc: [0, 0], last: null, lastName: '', resetAt: 0, quietAt: 0, sentAt: 0, moved: true };
const FBP = D.FOOTBALL.pitch, FB_R = .22, FB_GOAL = D.FOOTBALL.goalH / 2;
function fbCentre() { FB.x = FBP.x + FBP.w / 2; FB.y = FBP.y + FBP.h / 2; FB.vx = FB.vy = 0; FB.moved = true; }
fbCentre();
const fbPlayers = () => [...online.values()].filter(o => !o.down && zoneId(o) === 'field');
const fbNear = o => areaId(o) === 'town' && Math.abs(o.x - (FBP.x + FBP.w / 2)) < 30 && Math.abs(o.y - (FBP.y + FBP.h / 2)) < 22;   // close enough to see the pitch
function fbSend(extra) {
  const m = JSON.stringify({ t: 'ball', x: +FB.x.toFixed(2), y: +FB.y.toFixed(2), vx: +FB.vx.toFixed(2), vy: +FB.vy.toFixed(2), sc: FB.sc, gk: FB.gk ? FB.gk.map(v => +v.toFixed(2)) : 0, ...extra });
  for (const o of online.values()) if (o.ws?.readyState === 1 && fbNear(o)) o.ws.send(m);
}
function fbTick(t, dt) {
  const ps = fbPlayers();
  for (const a of online.values()) { a._fbx = a._fbx ?? a.x; a._fby = a._fby ?? a.y; }
  if (!ps.length) { for (const a of online.values()) { a._fbx = a.x; a._fby = a.y; } if (t > FB.quietAt && (FB.sc[0] || FB.sc[1] || FB.x !== FBP.x + FBP.w / 2)) { FB.sc = [0, 0]; fbCentre(); } if (t > FB.sentAt + 2000) { FB.sentAt = t; fbSend(); } return; }   // people walking past still see the ball
  FB.quietAt = t + 5 * 60e3;   // nobody on the ground for 5 minutes: the score is wiped and the ball goes back to the spot
  if (FB.resetAt) { if (t > FB.resetAt) { FB.resetAt = 0; fbCentre(); fbSend(); } }
  else {
    // dribbling: a player walking into the ball pushes it along a little faster than they walk
    for (const a of ps) {
      const mx = (a.x - a._fbx) / Math.max(dt, .05), my = (a.y - a._fby) / Math.max(dt, .05), sp = Math.hypot(mx, my);
      const dx = FB.x - a.x, dy = FB.y - (a.y - .1), d = Math.hypot(dx, dy);
      if (d < .55 && sp > .5 && sp < 15 && (mx * dx + my * dy) > 0) {
        const k = Math.min(1.3 * sp, 7) / sp; FB.vx = mx * k; FB.vy = my * k;
        const nx = d ? dx / d : mx / sp, ny = d ? dy / d : my / sp; FB.x = a.x + nx * .56; FB.y = a.y - .1 + ny * .56;
        fbTouch(a);
      }
    }
    const cy = FBP.y + FBP.h / 2, gkOn = ps.length <= KEEPER.MAX_PLAYERS;   // 🧤 NPC keepers come out when 2 or fewer play (rules: server/keeper.js)
    if (gkOn) { const o = FB.gk || [cy, cy]; FB.gk = o.map(y => KEEPER.step(y, FB, cy, FB_GOAL, dt)); if (FB.gk.some((y, i) => Math.abs(y - o[i]) > .01)) FB.moved = true; } else if (FB.gk) { FB.gk = null; FB.moved = true; }
    const n = 4; for (let i = 0; i < n; i++) {
      FB.x += FB.vx * dt / n; FB.y += FB.vy * dt / n;
      if (FB.gk && [0, 1].some(sd => KEEPER.save(sd, FB.gk[sd], FB, FBP))) { FB.last = null; fbSend({ save: 1 }); continue; }
      if (fbEdges()) break;
    }
    const f = Math.exp(-1.1 * dt); FB.vx *= f; FB.vy *= f;
    if (Math.hypot(FB.vx, FB.vy) < .08) FB.vx = FB.vy = 0;
    if (FB.vx || FB.vy) FB.moved = true;
  }
  for (const a of online.values()) { a._fbx = a.x; a._fby = a.y; }
  if (FB.moved || t > FB.sentAt + 2000) { FB.moved = false; FB.sentAt = t; fbSend(); }
}
function fbTouch(a) { if (FB.last !== a.id) { FB.last = a.id; FB.lastName = a.name; } }
// keep the ball on the pitch; returns true once a goal is scored
function fbEdges() {
  const cy = FBP.y + FBP.h / 2, inMouth = Math.abs(FB.y - cy) < FB_GOAL - FB_R;
  if (FB.x < FBP.x + FB_R || FB.x > FBP.x + FBP.w - FB_R) {
    if (inMouth) { if (FB.x < FBP.x - .3 || FB.x > FBP.x + FBP.w + .3) { fbGoal(FB.x < FBP.x ? 1 : 0); return true; } }
    else { FB.x = Math.max(FBP.x + FB_R, Math.min(FBP.x + FBP.w - FB_R, FB.x)); FB.vx *= -.6; }
  }
  if (FB.x < FBP.x || FB.x > FBP.x + FBP.w) { const lo = cy - FB_GOAL + FB_R, hi = cy + FB_GOAL - FB_R; if (FB.y < lo || FB.y > hi) { FB.y = Math.max(lo, Math.min(hi, FB.y)); FB.vy *= -.6; } }   // inside the net
  if (FB.y < FBP.y + FB_R || FB.y > FBP.y + FBP.h - FB_R) { FB.y = Math.max(FBP.y + FB_R, Math.min(FBP.y + FBP.h - FB_R, FB.y)); FB.vy *= -.6; }
  return false;
}
// side: 0 = the blue team (attacks the right-hand goal) scored, 1 = the pink team (attacks the left-hand goal) scored
function fbGoal(side) {
  FB.sc[side]++; FB.vx = FB.vy = 0; FB.resetAt = now() + 2500;
  const a = FB.last && online.get(FB.last), who = a ? a.name : 'ใครสักคน';
  if (a && zoneId(a) === 'field') { joy(a, 4); stat(a, 'goals'); markMe(a); }
  fbSend({ goal: side, by: who });
  for (const o of fbPlayers()) toast(o, `⚽ โกล! ${who} ยิงเข้า · ${FB.sc[0]} - ${FB.sc[1]}`, '🥅', false);
  FB.last = null;
}
function fbKick(a, m) {
  if (zoneId(a) !== 'field' || a.down || FB.resetAt || !cd(a, 'kick', 350, true)) return;
  const d = Math.hypot(FB.x - a.x, FB.y - (a.y - .1)); if (d > 1.3) return;
  let dx = +m.dx || 0, dy = +m.dy || 0, l = Math.hypot(dx, dy);
  if (!l || !isFinite(l)) { dx = FB.x - a.x; dy = FB.y - (a.y - .1); l = Math.hypot(dx, dy) || 1; }
  const p = Math.max(.4, Math.min(1, +m.p || 1)), sp = 5 + 5 * p;
  FB.vx = dx / l * sp; FB.vy = dy / l * sp; fbTouch(a); FB.moved = true;
  fbSend({ kick: a.id });
}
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
    buf = STA.parts(file, buf, n => fs.readFileSync(path.join(path.dirname(file), n), 'utf8'));   // 🧩 game.js parts put back in place (server/static.js)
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
const MAINT_UNTIL = Date.parse('2026-11-29T18:00:00+07:00');   // 🚧 planned: closed while the players move onto the volume
if (require.main === module && Date.now() < MAINT_UNTIL) maintenance({ message: 'planned maintenance' }, MAINT_UNTIL);
else if (require.main === module) main().catch(e => { console.error('fatal:', e); if (!accounts.size && (e.code || /ECONN|timeout|quota|terminated|no players|JSON/i.test(e.message))) maintenance(e); else process.exit(1); });
module.exports = { server };
