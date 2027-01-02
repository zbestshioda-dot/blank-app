'use strict';
const DROP = require('./outfitdrop');
// 🔑 Google and PIN login, guests, login rewards: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const ACQ = require('./acquisition'), BF = require('./buffs'), COACH = require('./coach'), D = require('./data'), DL = require('./delivery'), EG = require('./eggs'),
  FARM = require('./farm'), FH = require('./freehome'), GR = require('./gear'), LOOKS = require('./looks'), MPERK = require('./mayorperk'),
  MS = require('./mainstory'), NBM = require('./newbie'), OB = require('./onboard'), PAY = require('./pay'), PHOTO = require('./photo'), PIN = require('./auth'),
  PUSH = require('./push'), Q = require('./quests'), RF = require('./refund'), RV = require('./review'), S3 = require('./season3'), SF = require('./safety'),
  SHIFT = require('./shift'), SK = require('./stocks'), STUDY = require('./study'), TGD = require('./tguide'), TR = require('./tour'), VITALS = require('./vitals'),
  VP = require('./vpaint'), YGIFT = require('./yeargift'), crypto = require('crypto');
const NET = require('./netlimit'), BACK = require('./back');   // 🌅 a missed day, the welcome gift
const CAB = require('./cab'), bigSend = require('./bigsend');   // 📦 the first message, packed
const SEAP = require('./seaplan');   // 🛖 which decks are still missing
const WEEKS = require('./townweek').pub(require('./weekstories'));   // 🎬 the stories of the week
module.exports = town => {
const {
  ADMINS, ADMIN_NAME, ADMIN_TITLE, AURA_FX, BUILD, GUIDES_OFF, NB, NB_END, RAR, RESTO_OUT, RICH, ROOM, S3_OPEN, SPEED, TAXI, TAXI_DEST, VERSION, accounts, achSweep,
  addItem, apologyGift, billUp, brdBook, cd, chatLog, cleanText, credit, dayKey, detach, devBanned, fcView, feed, folksView, gangOf, gcLetter, ghqStray, hydrate,
  impersonates, isAdmin, ledSweep, lk, lvl, markMe, markSeen, mayorPerk, meSend, momentsMail, money, moveCap, msView, nbDaily, nbEv, now, nxStart, online, payOn,
  payPv, phAt, presenceChanged, projView, promoSync, recentChat, rint, santaGift, sealLogin, seenOn, send, sendRoster, starterYard, stat, sysLog, sysMail, toast,
  tomeMail, worldView, yearGift,
} = town;
const achOf = a => D.ACHIEVEMENTS.filter(x => !x.old || (a.ach || []).includes(x.id));   // titles of games that are gone: only those who have them see them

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
    if (!m.create) return netFull(ws) || ws.send(JSON.stringify({ t: 'newchar', name: id }));
    return login(ws, { ...m, google: undefined, tok: undefined, name: id, pin: String(crypto.randomInt(1e7, 1e8)) }, null, g);
  }
  if (!a.stok) a.stok = crypto.randomBytes(16).toString('hex');
  return login(ws, { name: a.login, dev: m.dev }, a);
}
async function googleLink(a, m) {
  if (m.off) { a.gsub = ''; a.gmail = ''; a.stok = ''; markMe(a); town.dirty = true; return toast(a, 'ยกเลิกการผูกบัญชี Google แล้ว', '🔑'); }
  const g = await googleCheck(m.google);
  if (!g) return toast(a, 'ผูกบัญชี Google ไม่สำเร็จ ลองใหม่อีกครั้ง', '🔑', false);
  const o = byGsub(g.sub); if (o && o !== a) return toast(a, 'บัญชี Google นี้ผูกกับตัวละครอื่นไปแล้ว', '🔑', false);
  a.gsub = g.sub; a.gmail = g.email; a.quick = 0; a.sd = true; town.dirty = true; markMe(a);
  toast(a, `ผูกบัญชี Google (${g.email}) แล้ว! ครั้งหน้ากด "เข้าสู่ระบบด้วย Google" ได้เลย ไม่ต้องจำ PIN`, '🔑');
}
// 🎮 play now, no sign-up: a real saved character with a made-up ID and an unknown PIN; this device keeps the session key,
// and the player binds it later (⚙️: set their own PIN, or Google) so it works on another phone
const quickId = () => { for (;;) { const id = 'lt' + crypto.randomInt(1e6, 1e7); if (!accounts.has(id)) return id; } };
function quickPin(a, m) {
  const pin = String(m.pin ?? '');
  if (!/^\d{4,8}$/.test(pin)) return toast(a, 'PIN ต้องเป็นตัวเลข 4-8 หลัก', '🔑', false);
  if (!a.quick || !cd(a, 'qpin', 3000, true)) return;   // only the made-up PIN of a play-now character (others change it with the old PIN / support)
  a.salt = crypto.randomBytes(8).toString('hex'); a.hash = PIN.hashPinSync(pin, a.salt); a.quick = 0; a.pinLock = null; a.sd = true; town.dirty = true; markMe(a);   // save-ok: new PIN, old lock-out cleared
  toast(a, `ผูกบัญชีแล้ว! เข้าเครื่องอื่นได้ด้วย ID "${a.login}" + PIN ที่ตั้งไว้`, '🔑');
}
function login(ws, m, pre, gNew) {
  if (m.google && !pre) { googleLogin(ws, m); return; }
  if (m.quick && !pre) {
    if (!m.create) return netFull(ws) || ws.send(JSON.stringify({ t: 'newchar', name: '', quick: 1 }));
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
    if (!_admDev && netFull(ws)) return;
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
    if (ws.ai) a.ai = ws.ai;   // one of the town's own players (town_mates.js): only its made-up socket carries this
    if (m.qk) a.quick = 1;   // 🎮 play-now character: reminded to bind it
    if (gNew) { a.gsub = gNew.sub; a.gmail = gNew.email; a.stok = crypto.randomBytes(16).toString('hex'); }
    NET.count(regPerIp, ws.ip, dayKey()); ws.may = 0;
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
  const _offMin = a.lastOff ? Math.floor((now() - a.lastOff) / 60000) : 0;
  const _offEarn = a.lastOff ? (a.ledger || []).reduce((s, r) => s + (r[0] >= a.lastOff && r[1] > 0 ? r[1] : 0), 0) + Math.max(0, Math.round((a.money - (a.ledBal ?? a.money)) || 0)) : 0;   // sold in the market while away (read a field that never was until 28 Dec: always 0)
  ledSweep(a, '📬 ตอนออฟไลน์ (เช่น ของในตลาดขายได้)');
  const daily = dailyLogin(a); ledSweep(a, '🎁 โบนัสเข้าเมือง'); sealLogin(a); ev7Mark(a); pinWarn(a, ws); tomeMail(a); momentsMail(a);
  const _ripe = Object.values(a.ycrops || {}).filter(c => Array.isArray(c) && c[1] > 0 && now() >= c[1]).length;
  const _unread = (a.mail || []).filter(m => !m.read).length;
  ledSweep(a, '📬 ตอนออฟไลน์ (เช่น ของในตลาดขายได้)'); a.ws = ws; ws.acct = a; a.id = town.nextId++; a.lastPosT = now(); a.moved = true; a.loginAt = now();
  if (a.x >= 440 && a.y < 281 && !D.areaAt(a.x, a.y)) { const g = D.GATES.housing_in; a.x = g.x; a.y = g.y; a.wakeHome = 1; }   // left the game in a yard before the yards moved (28 Dec): wakes at home
  if (!D.areaAt(a.x, a.y) || D.blockedMe(a.x, a.y)) { a.x = D.SPAWN.x; a.y = D.SPAWN.y; }
  { const ar = D.areaAt(a.x, a.y); if (ar?.yard || ar?.rk === 'house') { const g = D.GATES.housing_in; a.x = g.x; a.y = g.y; a.wakeHome = 1; } }
  if (ghqStray(a)) { a.x = D.SPAWN.x; a.y = D.SPAWN.y; }   // 🏴 woke up in an HQ that is no longer my gang's   // homes move between plots: wake up on the village street
  town.wakeOut(a);   // 🕐 left the game in a shop that is closed now: wakes in front of it (town_hours.js)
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
  town.dirty = true;
  if (isNew && a.nb.source === 'pot') town.potGuest(a, String(m.code || '').toUpperCase()); if (!isNew) town.pcdHome(a);   // 🍲💌 town_card.js
  if (isNew && !a.ai) { town.nbArrivals.push({ id: a.id, name: a.name, t: now(), by: new Set() }); feed(`🎉 ${a.name} เพิ่งย้ายมาเมืองนี้ครั้งแรก! ทักทายในแชทโลกหน่อย 👋`); }
  setTimeout(() => a.ws === ws && billUp(a), 1500);
  setTimeout(() => { const p = a.ws === ws && RV.pending(town.reviews, lk(a)); if (p) send(a, { t: 'review', op: 'ask', p: RV.view(p, lk(a)) }); }, 9000);   // 📝 an open review you have not voted on
  bigSend(a.ws, {
    t: 'init', id: a.id, dfee: DL.info(RESTO_OUT, D.RIDER), tour: TR.book(), breed: brdBook(), gacha: town.gachaOn, parkArch: D.PARK_ARCH, relog: (a.stok || (a.stok = crypto.randomBytes(16).toString('hex'), a.sd = true, town.dirty = true, a.stok)) ? { name: a.login, tok: a.stok } : null, gid: GOOGLE_ID,
    map: { w: D.W, h: D.H, tiles: D.TILES, posts: D.POSTS.view(), und: D.UND, buildings: D.BUILDINGS, dirt: D.DIRT }, projPlace: D.PROJ_PLACE, stations: D.STATIONS.filter(s => s.type !== 'fishspot').map(s => s.type === 'tome' ? { ...s, x: -99, y: -99, bx: 0, by: 0 } : s), /* 📕 tome spots come one at a time in me.tomeAt */ areas: D.AREAS, looks: D.LOOKS, shirts: D.SHIRTS, solid: D.SOLID,
    gard: FARM.GARD, picker: FARM.PICKER, homePets: require('./homeup').HOME_PETS, items: D.ITEMS, buffs: BF.BUFFS, cats: D.CATEGORIES, crops: D.CROPS, recipes: D.RECIPES, any: D.ANY, sea: { hb: town.boatState(a), step: town.sea?.step || 0, decks: SEAP.STAGES.map(L => L.flatMap(k => SEAP.DECKS[k])) }, weeks: WEEKS, cab: CAB.PUB, guests: town.gvBook, henB: town.henBook, vpaint: { cost: VP.COST, hues: VP.HUES, cols: VP.COLS }, crafts: D.CRAFTS, shardGems: D.SHARD_GEMS, gear: { types: GR.TYPES, ores: GR.ORES, smeltN: GR.SMELT_N, swap: { n: GR.SWAP_N, max: GR.SWAP_MAX, fee: GR.SWAP_FEE }, cost: Array.from({ length: GR.MAX + 1 }, (_, i) => i >= 2 ? GR.money(i) : 0), hours: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.hours(i)), bonus: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.bonus(i)), extra: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.extra(i)), mats: Object.fromEntries(Object.keys(GR.TYPES).map(t => [t, Array.from({ length: GR.MAX + 1 }, (_, i) => GR.mats(t, i))])) }, fireworks: D.FIREWORKS, cook: D.COOK, photo: PHOTO.pub(phAt), careers: D.CAREERS, ghost: D.GHOST, licenses: D.LICENSES,
    titles: D.OFFICE_TITLES, wages: D.OFFICE_WAGE, speed: SPEED, clock: D.CLOCK, run: D.RUN, build: BUILD, fishing: D.FISHING, rides: D.RIDES, gym: D.GYM, study: STUDY.GAMES, ranch: D.RANCH, gymPass: D.GYM_PASS, football: D.FOOTBALL, lk: D.LK, fair: D.FAIR, pool: D.POOL, pshop: D.PSHOP, sweets: D.SWEETS, tarot: D.TAROT, fortuneCfg: D.FORTUNE, energyMul: D.ENERGY_MUL, pay: payOn() || payPv() || isAdmin(a) ? { on: payOn() ? 1 : 0, pv: payPv() ? 1 : 0, sb: PAY.SANDBOX ? 1 : 0, vip: PAY.PACKS.find(x => x.id === 'vip').thb, angel: PAY.PACKS.find(x => x.id === 'angel').thb } : null, ads: ADS_GAME ? { client: ADS_CLIENT, test: ADS_TEST ? 1 : 0, daily: ADS.daily, gems: ADS.gems, energy: ADS.energy } : null, tshop: D.TSHOP, templeq: { pray: D.TEMPLEQ.pray }, homeTiers: D.HOME_TIERS, homeStyles: D.HOME_STYLES, homeLv: D.HOME_LV, jobGames: D.JOBGAMES, wsh: { ...SHIFT.rules(), pm: D.JOB_PAY_MUL }, balloons: D.BALLOONS, taxi: { phone: TAXI.phone, base: TAXI.base, perTile: TAXI.perTile, far: TAXI.far, dest: TAXI_DEST }, outfitDefs: D.OUTFITS, drop: DROP.LIST, doctor: D.DOCTOR, icu: D.ICU, adminName: ADMIN_NAME, adminTitle: ADMIN_TITLE, radius: D.RADIUS, chat: [...sysLog.slice(-10), ...chatLog.filter(m => !(m.id < 0)).slice(-30), ...(gangOf(a)?.chat || []).slice(-15)].sort((x, y) => (x.ts || 0) - (y.ts || 0)), isNew, dayMs: D.DAY_MS, hours: D.HOURS, deskOf: D.DESK_OF, shift: D.SHIFT, months: D.MONTHS, monthDays: D.MONTH_DAYS,
    auraFx: AURA_FX, foodE: VITALS.foodEnergy({ hunger: 1 }) ? VITALS.FOOD_E : 0, eggBook: EG.BOOK, props: D.PROPS, roomSize: D.ROOM_SIZE, trees: D.TREES, yard: D.YARD, cstore: D.CSTORE, stocks: D.STOCKS.map(({ id, name, icon, desc }) => ({ id, name, icon, desc })), stockFee: [D.STOCK.fee, D.STOCK.feeMin], stockTax: SK.STEPS, diseases: D.DISEASES, treatments: D.TREATMENTS, ach: achOf(a), lux: D.LUX_TITLES, payTitle: D.PAY_TITLE, eggBook: EG.BOOK, epilogue: MS.EPILOGUE, folkLv: D.FOLK_LV, folkPay: D.FOLK_REWARD, s2: MS.S2, s3: { open: S3_OPEN, ch: S3.CH, q: S3.Q, sample: S3.SAMPLE, care: S3.CARE, letter: Object.fromEntries(Object.entries(S3.LETTER).map(([k, v]) => [k, v.t])), ld: S3.LETTER_DAYS, ends: Object.fromEntries(Object.entries(S3.ENDS).map(([k, e]) => [k, [e.t, e.h, e.bg]])) }, treats: D.TREATS, fish: D.FISH, fishRarity: D.FISH_RARITY, fishSets: RAR.SETS, fishSea: RAR.SEASONS, fishAt: Object.fromEntries(Object.entries(RAR.AT).map(([k, v]) => [k, v.name])), fishCol: D.FISH_COL, casino: D.CASINO, arcade: D.ARCADE, bar: D.BAR, rich: RICH.gems, xmasEnd: D.XMAS_END, vapid: PUSH.publicKey(), nbSteps: NB.map(({ id, text, n, go, money, gems }) => ({ id, text, n, go, money, gems })), nbEnd: NB_END, tguide: TGD.pub(), pets: D.PETS, frameDefs: D.FRAMES, rods: D.RODS, rodOrder: D.ROD_ORDER,
    shop: { vehicles: D.VEHICLES, tools: D.TOOLS, toolPrices: D.TOOL_PRICES, housePrices: D.HOUSE_PRICES, houseRent: D.HOUSE_RENT, furniture: D.FURNITURE, plantIndoor: D.PLANT_INDOOR, hfloors: D.HOME_FLOORS, hwalls: D.HOME_WALLS, floorPrice: D.FLOOR_PRICE, floors: D.HOUSE_FLOORS, bank: D.BANK },
  });
  meSend(a, true); send(a, worldView()); send(a, msView(a));
  send(a, { t: 'mypic', pic: a.pic || '', avp: a.avp || '' }); if (a.spic) send(a, { t: 'myspic', pic: a.spic }); send(a, projView(a)); send(a, { t: 'mail', list: a.mail || [] }); send(a, ev7View(a)); send(a, town.lkView(a)); send(a, fcView(a)); send(a, folksView(a)); { const t = now(); send(a, { t: 'lkfl', list: town.lkFloats.filter(f => t - f.k < 300e3).map(f => ({ ...f, age: t - f.k })) }); }
  if (daily) send(a, { t: 'daily', ...daily });
  const _gst = !isNew && town.gvCome(a, _offMin / 60); if (!isNew) setTimeout(() => a.ws === ws && town.gvSend(a, _gst), 1200); if (a.hen) setTimeout(() => a.ws === ws && town.henSend(a), 1500);   // 🌼 who dropped by the garden
  if (!isNew && (_offEarn > 0 || _gst || (_offMin >= 30 && _unread > 0))) setTimeout(() => a.ws === ws && send(a, { t: 'recap', offMin: _offMin, earned: _offEarn, ripe: _ripe, unread: _unread }), 2600);
  setTimeout(() => { if (a.ws === ws) { nbDaily(a); gcLetter(a); } }, 4000);
  setTimeout(() => a.ws === ws && promoSync(a), 4500);   // older saves: promotions missed by the old count   // 🥚 the egg hatches / the day-2 gift arrives once the phone is connected (so the hatch card shows)
  if (!a.rod && a.career === 'none' && !NBM.isV2(a)) setTimeout(() => a.ws === ws && toast(a, `💡 ยังไม่มีเงิน? ซื้อเบ็ด ${money(D.FISHING.rod)} กับน้าเล็กที่สมาคมประมง แล้วตกปลาขาย — วิธีหาเงินที่ง่ายที่สุดสำหรับมือใหม่!`, '🎣'), 6000);
  presenceChanged(a);
  if (!isAdmin(a)) feed(`👋 ${a.name} เข้าเมือง`);   // (admins come in without a word: user, 25 Dec)
}
function guestLogin(ws) {
  let gTot = 0, gIp = 0;
  for (const o of online.values()) if (o.guest) { gTot++; if (o.ws?.ip === ws.ip) gIp++; }
  const no = NET.local(ws.ip) ? NET.guestNo(gTot, 0) : NET.guestNo(gTot, gIp);
  if (no) { turnedAway('guest'); return fail(ws, no === 'net' ? 'มีผู้เยี่ยมชมจากเน็ตนี้หลายคนแล้ว กด "เล่นเลย ไม่ต้องสมัคร" แทนได้' : 'ขณะนี้ผู้เยี่ยมชมเต็มชั่วคราว กรุณาลองใหม่หรือสมัครเข้าเล่นจริง'); }
  const a = hydrate({ v: VERSION, created: now(), login: '', name: 'ผู้เยี่ยมชม#' + rint(100, 999), avatar: 2, gender: 'm',
    look: { hair: 'brown', shirt: 'sky', pants: 'gray' }, wardrobe: { hair: ['brown'], shirt: ['sky'], pants: ['gray'] } });
  a.guest = 1; a.x = D.SPAWN.x; a.y = D.SPAWN.y; a.afk = false; a.fixId = 0; a.mvb = moveCap(a);
  a.ws = ws; ws.acct = a; a.id = town.nextId++; a.lastPosT = now(); a.moved = true; a.loginAt = now();
  online.set(a.id, a);
  bigSend(a.ws, {
    t: 'init', id: a.id, dfee: DL.info(RESTO_OUT, D.RIDER), parkArch: D.PARK_ARCH, relog: null, gid: GOOGLE_ID,
    map: { w: D.W, h: D.H, tiles: D.TILES, posts: D.POSTS.view(), und: D.UND, buildings: D.BUILDINGS }, projPlace: D.PROJ_PLACE, stations: D.STATIONS.filter(s => s.type !== 'fishspot').map(s => s.type === 'tome' ? { ...s, x: -99, y: -99, bx: 0, by: 0 } : s), /* 📕 tome spots come one at a time in me.tomeAt */ areas: D.AREAS, looks: D.LOOKS, shirts: D.SHIRTS, solid: D.SOLID,
    gard: FARM.GARD, picker: FARM.PICKER, homePets: require('./homeup').HOME_PETS, items: D.ITEMS, buffs: BF.BUFFS, cats: D.CATEGORIES, crops: D.CROPS, recipes: D.RECIPES, any: D.ANY, sea: { hb: town.boatState(a), step: town.sea?.step || 0, decks: SEAP.STAGES.map(L => L.flatMap(k => SEAP.DECKS[k])) }, weeks: WEEKS, cab: CAB.PUB, guests: town.gvBook, henB: town.henBook, vpaint: { cost: VP.COST, hues: VP.HUES, cols: VP.COLS }, crafts: D.CRAFTS, shardGems: D.SHARD_GEMS, gear: { types: GR.TYPES, ores: GR.ORES, smeltN: GR.SMELT_N, swap: { n: GR.SWAP_N, max: GR.SWAP_MAX, fee: GR.SWAP_FEE }, cost: Array.from({ length: GR.MAX + 1 }, (_, i) => i >= 2 ? GR.money(i) : 0), hours: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.hours(i)), bonus: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.bonus(i)), extra: Array.from({ length: GR.MAX + 1 }, (_, i) => GR.extra(i)), mats: Object.fromEntries(Object.keys(GR.TYPES).map(t => [t, Array.from({ length: GR.MAX + 1 }, (_, i) => GR.mats(t, i))])) }, fireworks: D.FIREWORKS, cook: D.COOK, photo: PHOTO.pub(phAt), careers: D.CAREERS, ghost: D.GHOST, licenses: D.LICENSES,
    titles: D.OFFICE_TITLES, wages: D.OFFICE_WAGE, speed: SPEED, clock: D.CLOCK, run: D.RUN, build: BUILD, fishing: D.FISHING, rides: D.RIDES, gym: D.GYM, study: STUDY.GAMES, ranch: D.RANCH, gymPass: D.GYM_PASS, football: D.FOOTBALL, lk: D.LK, fair: D.FAIR, pool: D.POOL, pshop: D.PSHOP, sweets: D.SWEETS, tarot: D.TAROT, fortuneCfg: D.FORTUNE, energyMul: D.ENERGY_MUL, pay: null, ads: ADS_GAME ? { client: ADS_CLIENT, test: ADS_TEST ? 1 : 0, daily: ADS.daily, gems: ADS.gems, energy: ADS.energy } : null, tshop: D.TSHOP, templeq: { pray: D.TEMPLEQ.pray }, homeTiers: D.HOME_TIERS, homeStyles: D.HOME_STYLES, homeLv: D.HOME_LV, jobGames: D.JOBGAMES, wsh: { ...SHIFT.rules(), pm: D.JOB_PAY_MUL }, balloons: D.BALLOONS, taxi: { phone: TAXI.phone, base: TAXI.base, perTile: TAXI.perTile, far: TAXI.far, dest: TAXI_DEST }, outfitDefs: D.OUTFITS, drop: DROP.LIST, doctor: D.DOCTOR, icu: D.ICU, adminName: ADMIN_NAME, adminTitle: ADMIN_TITLE, radius: D.RADIUS, chat: [...sysLog.slice(-10), ...chatLog.filter(m => !(m.id < 0)).slice(-30), ...(gangOf(a)?.chat || []).slice(-15)].sort((x, y) => (x.ts || 0) - (y.ts || 0)), isNew: 0, dayMs: D.DAY_MS, hours: D.HOURS, deskOf: D.DESK_OF, shift: D.SHIFT, months: D.MONTHS, monthDays: D.MONTH_DAYS,
    auraFx: AURA_FX, foodE: VITALS.foodEnergy({ hunger: 1 }) ? VITALS.FOOD_E : 0, eggBook: EG.BOOK, props: D.PROPS, roomSize: D.ROOM_SIZE, trees: D.TREES, yard: D.YARD, cstore: D.CSTORE, stocks: D.STOCKS.map(({ id, name, icon, desc }) => ({ id, name, icon, desc })), stockFee: [D.STOCK.fee, D.STOCK.feeMin], stockTax: SK.STEPS, diseases: D.DISEASES, treatments: D.TREATMENTS, ach: achOf(a), lux: D.LUX_TITLES, payTitle: D.PAY_TITLE, eggBook: EG.BOOK, epilogue: MS.EPILOGUE, folkLv: D.FOLK_LV, folkPay: D.FOLK_REWARD, s2: MS.S2, s3: { open: S3_OPEN, ch: S3.CH, q: S3.Q, sample: S3.SAMPLE, care: S3.CARE, letter: Object.fromEntries(Object.entries(S3.LETTER).map(([k, v]) => [k, v.t])), ld: S3.LETTER_DAYS, ends: Object.fromEntries(Object.entries(S3.ENDS).map(([k, e]) => [k, [e.t, e.h, e.bg]])) }, treats: D.TREATS, fish: D.FISH, fishRarity: D.FISH_RARITY, fishSets: RAR.SETS, fishSea: RAR.SEASONS, fishAt: Object.fromEntries(Object.entries(RAR.AT).map(([k, v]) => [k, v.name])), fishCol: D.FISH_COL, casino: D.CASINO, arcade: D.ARCADE, bar: D.BAR, rich: RICH.gems, xmasEnd: D.XMAS_END, vapid: PUSH.publicKey(), nbSteps: NB.map(({ id, text, n, go, money, gems }) => ({ id, text, n, go, money, gems })), nbEnd: NB_END, tguide: TGD.pub(), pets: D.PETS, frameDefs: D.FRAMES, rods: D.RODS, rodOrder: D.ROD_ORDER,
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
      const t = now(); a.pinLock = PIN.addFail(a.pinLock, t); a.sd = true; town.dirty = true;
      loginFail('i:' + ws.ip, 15, 10 * 60000);
      if (a.ws) toast(a, `⚠️ มีคนพยายามเข้าบัญชีคุณด้วย PIN ผิด${a.gsub ? '' : ' · แนะนำผูก Google ที่ ⚙️ ตั้งค่า'}`, '🛡️', false);
      else {
        a.pinBad = { n: (a.pinBad?.n || 0) + 1, t };
        if (a.pinBad.n === 1 || a.pinBad.n % 10 === 0) PUSH.send(a, '🛡️ มีคนพยายามเข้าบัญชีคุณ', `ใส่ PIN ผิด ${a.pinBad.n} ครั้ง · ถ้าไม่ใช่คุณ เข้าเกมแล้วผูกบัญชี Google`, { tag: 'pinbad' });
      }
      const wait = PIN.lockLeft(a.pinLock, t);
      return fail(ws, `PIN ไม่ถูกต้อง${wait ? ` · ลองใหม่ได้ในอีก ${PIN.waitText(wait)}${g}` : ''}`, 'pin');
    }
    if (PIN.needsUpgrade(a.hash)) { const h0 = a.hash; PIN.hashPin(pin, a.salt).then(h => { if (a.hash === h0) { a.hash = h; a.sd = true; town.dirty = true; } }).catch(() => { }); }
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
    const h0 = a.hash; try { const w = await PIN.wrapOld(h0, a.salt); if (a.hash === h0) { a.hash = w; a.sd = true; town.dirty = true; n++; } } catch (e) { console.error('pin upgrade', a.login, e.message); }
  }
  if (n) console.log(`[pin] upgraded ${n} old PIN hashes to scrypt`);
}
function fail(ws, msg, why) { try { if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'loginfail', msg, why })); } catch { } }   // why: noid / taken / pin = the login page adds one button that puts it right (public/loginform.js)

const loginFails = new Map(), regPerIp = new Map();
// 🚪 too many new accounts from this address today: said BEFORE the character maker; once let in there, this connection may finish (rules: netlimit.js)
function netFull(ws) {
  if (ws.may || !NET.full(regPerIp, ws.ip, dayKey())) { ws.may = 1; return false; }
  turnedAway('signup'); fail(ws, 'วันนี้มีคนสมัครจากเน็ตนี้เยอะมากแล้ว ลองสลับไปใช้เน็ตมือถือหรือ Wi-Fi อื่น หรือสมัครพรุ่งนี้'); return true;
}
const turnedAway = k => { NET.turned(town.turned, dayKey(), k); town.gdirty(); };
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
  if (e.days.length < 7 && !e.days.includes(d)) { e.days.push(d); a.sd = true; town.dirty = true; }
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
  a.sd = true; town.dirty = true; markMe(a); send(a, ev7View(a));
  toast(a, 'รับรางวัลกิจกรรมแล้ว: ' + got.join(' · '), '🎁');
}

function dailyLogin(a) {
  const today = Q.dayKey();
  markSeen(a); town.vipGive(a, false);
  if (a.loginDays == null) a.loginDays = a.loginStreak || 0;     // older saves: start the total from the streak
  if (a.lastLogin === today) return null;
  const back = BACK.gift(a, now()), row = BACK.streak(a, now()); a.loginStreak = row.n;   // (both read lastLogin: before it is written)
  a.lastLogin = today; a.loginDays = (a.loginDays || 0) + 1;
  const reward = loginReward(a.loginStreak), gems = a.loginStreak % 7 === 0 ? 10 : 2;
  a.money += reward; a.earned += reward; a.gems = (a.gems || 0) + gems; town.dirty = true;
  if (back) { a.money += back.lc; a.earned += back.lc; a.gems += back.gems; }   // 🌅 away for a week or more: a gift on each of the first three days back
  let big = null;
  if (a.loginDays % BIG_EVERY === 0) {
    big = bigReward(a, a.loginDays / BIG_EVERY); a.gems += 50; big.gems = 50;
    a.money += big.cash; a.earned += big.cash;
    if (big.item) a.keep = [...(a.keep || []), big.item];
    if (!isAdmin(a)) setTimeout(() => feed(`🎉 ${a.name} เข้าเกมครบ ${a.loginDays} วัน ได้รางวัลใหญ่${big.item ? ` ${D.FURNITURE[big.item].icon}${D.FURNITURE[big.item].name}` : ''}!`), 2000);
  }
  setTimeout(() => a.ws && stat(a, 'loginDays', a.loginDays, true), 2500);
  return { streak: a.loginStreak, reward, gems, table: LOGIN_BONUS, days: a.loginDays, big, login: loginView(a), ...(back ? { back } : {}), ...(row.saved ? { saved: 1 } : {}) };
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
  a.achGot = [...got, ...todo]; a.gems = (a.gems || 0) + gem; markMe(a); town.dirty = true;
  toast(a, `รับรางวัลความสำเร็จ ${todo.length} รายการ ได้ 💎${gem}`, '💎');
}

// 🌅 "วันนี้" asks what waits next (public/backview.js)
function soonSend(a) {
  const v = loginView(a), n = v.streak + 1; send(a, { t: 'soon', L: BACK.soon(a, { t: now(), s3: S3_OPEN, week: town.week.cur, pot: town.ngbPot(a), ...town.wkTell(), nm: f => String(town.FOLK_DEF[f]?.name || '').replace(/\s*\(.*$/, ''), pay: { n: v.tomorrow, g: n % 7 ? 2 : 10, big: v.toBig === 1 } }) });
}

return {
  ACH_GEMS, ADS, ADS_CLIENT, ADS_GAME, ADS_HEAD, ADS_PAGES, GEM_DAY, GEM_RATE, GOOGLE_ID, achClaim, byName, ev7Claim, ev7Mark, ev7View, googleLink, guestLogin, login,
  loginView, pinUpgradeAll, quickPin, selectLifeGoal, soonSend,
};
};
