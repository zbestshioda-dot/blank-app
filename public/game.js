// © Lifetown ชีวิตนี้ปั้นได้ — lifetown.asia · สงวนลิขสิทธิ์ ห้ามคัดลอก ดัดแปลง หรือนำไปเผยแพร่ซ้ำโดยไม่ได้รับอนุญาต
'use strict';
const TOUCH_UI = matchMedia('(pointer: coarse)').matches;
(() => {
// 🔒 runs only on our own site: a copy on another domain shows where the real game is instead
if (!/^(newlifetownth\.fly\.dev|(www\.)?lifetown\.asia|localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  document.body.innerHTML = '<div style="font:16px sans-serif;text-align:center;padding:40px 16px;color:#333;background:#fff8ec;min-height:100vh">เกมนี้เล่นได้ที่เว็บทางการเท่านั้น<br><br><a href="https://lifetown.asia" style="font-size:20px">lifetown.asia</a><br><br><small>© Lifetown ชีวิตนี้ปั้นได้ · สงวนลิขสิทธิ์</small></div>';
  return;
}
const $ = s => document.querySelector(s);
// 🐢 the town's big pictures and the music wait until somebody touches the login page (a visitor who only looks loads ~2 MB, not 8); a phone that played before starts at once
const LATE = { on: false, q: [] }, late = f => { if (LATE.on) f(); else LATE.q.push(f); }, lateImg = (im, src) => { let n = 0; im.addEventListener?.('error', () => { if (n++ < 8) setTimeout(() => { im.src = src; }, 1500 * n); }); late(() => { im.src = src; }); return im; };
const lateGo = () => { if (LATE.on) return; LATE.on = true; for (const f of LATE.q.splice(0)) f(); };
try { if (window.lgKept || localStorage.getItem('lt_creds') || /gcred=/.test(location.hash)) LATE.on = true; } catch { }
for (const e of ['pointerdown', 'touchstart', 'keydown', 'focusin']) addEventListener(e, lateGo, { capture: true, passive: true, once: true });
// 📡 files the town can't open without: a dropped line must not leave the loading bar standing for good, so ask again (1.5 s, 3 s, … 10 s apart) until they come
const again = (f, n = 1) => f(n).catch(() => new Promise(ok => setTimeout(ok, Math.min(10000, 1500 * n))).then(() => again(f, n + 1)));
const getJson = url => again(n => { const c = new AbortController(), t = setTimeout(() => c.abort(), 20000 * n); return fetch(url, { signal: c.signal }).then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }).finally(() => clearTimeout(t)); });
const bootImg = (url, timeout = 0) => again(n => new Promise((ok, no) => {
  const im = new Image();
  const timer = timeout && setTimeout(() => { im.src = ''; no(); }, timeout * Math.min(n, 3));
  im.onload = () => { clearTimeout(timer); ok(im); };
  im.onerror = () => { clearTimeout(timer); no(); };
  if (timeout) im.fetchPriority = 'high';
  im.src = n === 1 ? url : url + (url.includes('?') ? '&' : '?') + 'retry=' + n;
}));
// 🔄 a phone may open a tab it had put to sleep from its own store: yesterday's page in today's town, buttons in old places. The page knows its own build (the server writes it here, static.js):
// an old one loads itself again once, before the play starts; if that did not help, or for a guest, the update bar asks
const PAGE_B = '@BUILD@'.replace(/^@.*/, '');
const pageOld = b => { try { if (!creds?.guest && sessionStorage.getItem('lt_oldpg') !== b) { sessionStorage.setItem('lt_oldpg', b); location.reload(); return true; } } catch { } $('#updBar').classList.remove('hidden'); return false; };
const artSheet = (json, img, put) => getJson(json).then(j => bootImg(img).then(im => put(im, j)));   // a picture sheet + where its pieces are: asked again until it comes (one dropped line left the whole park without its rides)
// Read only known channel names before removing the invitation code from the URL.
const campaignChannels = ['facebook', 'tiktok', 'youtube', 'line', 'discord'];
const campaignClips = ['fish', 'home', 'chef'];
function signupLink(search) {
  const params = new URLSearchParams(search);
  const code = (params.get('ref') || '').toUpperCase();
  if (/^[A-Z0-9]{6}$/.test(code)) return { source: 'invite', code };
  const pot = (params.get('pot') || '').toUpperCase(), card = params.get('card') || '';   // 🔗 a friend's shabu link or postcard (inviteview.js)
  if (/^[A-Z0-9]{6}$/.test(pot)) return { source: 'pot', code: pot };
  if (/^[\w-]{8}$/.test(card)) return { source: 'card', card };
  const key = (params.get('utm_source') || '').toLowerCase();
  if (key === 'share') return { source: key };
  if (!campaignChannels.includes(key)) return { source: 'unknown' };
  const clip = params.get('utm_content');
  return { source: key + (params.get('utm_medium') === 'paid' ? '_paid' : ''), clip: campaignClips.includes(clip) ? clip : undefined };
}
const signupEntry = signupLink(location.search);
// Google returns to / in this tab. Carry only the normalized tag across that redirect.
try {
  if (location.hash?.startsWith('#gcred=')) {
    const saved = JSON.parse(sessionStorage.getItem('ltSignupTag') || 'null');
    if (saved?.until > Date.now() && signupEntry.source === 'unknown') {
      signupEntry.source = saved.source;
      if (campaignClips.includes(saved.clip)) signupEntry.clip = saved.clip;
    }
    sessionStorage.removeItem('ltSignupTag');
  } else if (signupEntry.source === 'unknown') sessionStorage.removeItem('ltSignupTag');
  else sessionStorage.setItem('ltSignupTag', JSON.stringify({ source: signupEntry.source, clip: signupEntry.clip, until: Date.now() + 1800000 }));
} catch {}
let pendingInvite = signupEntry.code;
try {
  pendingInvite ||= localStorage.getItem('lt_ref') || localStorage.getItem('ltRef');
  localStorage.removeItem('ltRef');
  if (pendingInvite) localStorage.setItem('lt_ref', pendingInvite);
  if (signupEntry.code || signupEntry.card) {
    const url = new URL(location.href);
    for (const k of ['ref', 'pot', 'card', 'openExternalBrowser']) url.searchParams.delete(k);
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  }
} catch {}
function applyInvite(m) {
  if (!pendingInvite || me?.guest) return;
  const code = pendingInvite;
  pendingInvite = null;
  try { localStorage.removeItem('lt_ref'); } catch {}
  if (m.canUse) send({ t: 'refuse', code });
}
const inviteLink = code => location.origin + '/?ref=' + encodeURIComponent(code);
const COLORS = ['#4aa3d1', '#7ac96b', '#e2b13c', '#d9907a', '#4fc3a1', '#4aa3d1', '#6b7fe0', '#a56be0', '#e06bb4', '#9aa4ad'];
const job = c => me?.career === c || !!me?.admin && me.god?.alljobs !== false;   // admins can do every job's work (unless switched off)
// 🍸 how drunk someone looks: 2 = very drunk (sways, 🥴), 1 = tipsy, 0 = sober (the server sends when each wears off)
const dkLv = p => { const d = p?.dk; if (!d) return 0; const n = Date.now() + clockOff; return d[1] > n ? 2 : d[0] > n ? 1 : 0; };
const dkSway = (p, t) => { const l = dkLv(p); return l ? Math.sin(t / 260 + (Math.abs(+p.id || 0) % 7)) * (l === 2 ? .08 : .03) : 0; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// ---- pixel icons: emoji anywhere in the page (panels, buttons, toasts, the HUD) are swapped for the game's own pixel-art
// icons (public/assets/icons.webp). Text drawn on the canvas keeps its emoji.
const PXI = { map: null, re: null, cols: 16, rows: 15 };
function pxIconize(root) {
  if (!PXI.re || !root) return;
  const doNode = t => {
    const v = window.tr ? window.tr(t.nodeValue) : t.nodeValue; if (!v || !PXI.re.test(v)) return; PXI.re.lastIndex = 0;   // English: the whole line first, an icon in it would cut it in two
    const p = t.parentElement; if (!p || p.closest('input,textarea,select,option,script,style,canvas,.noicon,[contenteditable],#actBtn,#fishCue')) return;
    const frag = document.createDocumentFragment(); let last = 0;
    v.replace(PXI.re, (m, off) => {
      const i = PXI.map[m.replace(/️/g, '')]; if (i === undefined) return m;
      if (off > last) frag.appendChild(document.createTextNode(v.slice(last, off)));
      const e = document.createElement('span'); e.className = 'pxi'; e.setAttribute('aria-label', m); e.title = '';
      e.style.backgroundPosition = `calc(-${i % PXI.cols} * var(--pxs)) calc(-${Math.floor(i / PXI.cols)} * var(--pxs))`;
      frag.appendChild(e); last = off + m.length; return m;
    });
    if (last === 0) return;
    if (last < v.length) frag.appendChild(document.createTextNode(v.slice(last)));
    t.replaceWith(frag);
  };
  if (root.nodeType === 3) return doNode(root);
  if (root.nodeType !== 1) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) list.push(n);
  list.forEach(doNode);
}
getJson('assets/icons.json?v=12').then(j => {
  PXI.map = {}; for (const [k, v] of Object.entries(j.map)) PXI.map[k.replace(/️/g, '')] = v;
  PXI.cols = j.cols; PXI.rows = j.rows;
  document.documentElement.style.setProperty('--pxrows', j.rows); document.documentElement.style.setProperty('--pxcols', j.cols);
  const keys = Object.keys(PXI.map).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  PXI.re = new RegExp(`(?<!\\u200D)(?:${keys.join('|')})\\uFE0F?(?!\\u200D|[\\u{1F3FB}-\\u{1F3FF}])`, 'gu');
  pxIconize(document.body);
  new MutationObserver(recs => { for (const r of recs) { if (r.type === 'characterData') pxIconize(r.target); else r.addedNodes.forEach(n => pxIconize(n)); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
}).catch(() => { });
const money = n => Math.round(n).toLocaleString('en-US') + ' LC';   // 🪙 LifeCoin (real-money top-up prices stay ฿)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hhmm = h => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;

// ------------------------------------------------------------------ state
let ws, G = null, lastHouses = '', lastCondo = '';
let me = null, wd = null, myId = 0;
let TRYON = null, TRYX = null;   // TRYX: 🚗 a vehicle (+ paint) or 🛋️ a furniture piece previewed next to my character   // 👗 fashion shop: client-only try-on (my own character wears this outfit until I buy / close / tap again)
const P = new Map();                    // id -> player sprite
let clockOff = 0;
let panel = null, panelSig = '', tarotSeen = '';
let trade = null, tradeSig = '';
let call = null; const callLog = [];
const chatLog = [];
let creds = null, wantLogin = false;
let guide = null;                       // the yellow guide arrow's target
try { creds = JSON.parse(localStorage.getItem('lt_creds') || 'null'); } catch { }

// ------------------------------------------------------------------ login UI
// new characters pick a gender and a starter shirt; everyone starts with the same hairstyle
let avatar = clamp(creds?.avatar ?? 0, 0, 3), gender = creds?.gender || 'm', faceSel = 1, skinSel = 'warm', hsSel = '';   // hsSel '' = the body's own hair style (boys spiky, girls bob)
const SKIN_PICK = [['fair', '#f7cdb0'], ['warm', '#f8d0b0'], ['light', '#f2b98d'], ['brown', '#b9703f'], ['dark', '#7f4a2b']];   // (new body: 'warm' = the sheets' own pale peach)
const SHIRT_IDS = ['white', 'blue', 'green', 'red'];
const sw = $('#swatches');
// character creator: a big live preview (walking in place, tap ◀ ▶ to turn), gender toggle, round shirt colours
let prevView = 'front';
function paintSw() {
  sw.innerHTML = '';
  const row = document.createElement('div'); row.className = 'genders';
  for (const [g, l] of [['m', 'ชาย'], ['f', 'หญิง']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.className = g === gender ? 'on' : ''; b.onclick = () => { if (gender !== g) faceSel = g === 'f' ? 5 : 1; gender = g; paintSw(); }; row.appendChild(b); }
  sw.appendChild(row);
  const lab = document.createElement('div'); lab.className = 'lbl'; lab.textContent = 'สีเสื้อ'; sw.appendChild(lab);
  const shirts = document.createElement('div'); shirts.className = 'shirts';
  SHIRT_IDS.forEach((id, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'dot' + (i === avatar ? ' on' : ''); const chip = document.createElement('i'); chip.style.background = STARTER_COLORS.shirt[id]; b.appendChild(chip); b.title = id; b.setAttribute('aria-label', id);
    b.onclick = () => { avatar = i; paintSw(); }; shirts.appendChild(b);
  });
  sw.appendChild(shirts);
  const sl = document.createElement('div'); sl.className = 'lbl'; sl.textContent = 'สีผิว'; sw.appendChild(sl);   // 🎨 skin tone (also free at the barber later)
  const skins = document.createElement('div'); skins.className = 'shirts skins';
  SKIN_PICK.forEach(([id, col]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot' + (id === skinSel ? ' on' : ''); const chip = document.createElement('i'); chip.style.background = col; b.appendChild(chip); b.setAttribute('aria-label', id); b.onclick = () => { skinSel = id; paintSw(); }; skins.appendChild(b); });
  sw.appendChild(skins);
  const fl = document.createElement('div'); fl.className = 'lbl'; fl.textContent = 'หน้าตา'; sw.appendChild(fl);   // 😊 4 free faces per gender: boys f1-f4, girls f5-f8 (all 8 + more at the barber)
  const faces = document.createElement('div'); faces.className = 'shirts faces';
  for (let i = gender === 'f' ? 5 : 1, e = i + 3; i <= e; i++) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'dot' + (i === faceSel ? ' on' : ''); const cv = document.createElement('canvas'); cv.width = cv.height = 48; b.appendChild(cv);
    const paint = () => { const im = faceImg('front'); if (!im) return setTimeout(paint, 300); const g = cv.getContext('2d'); g.fillStyle = (SKIN_PICK.find(k => k[0] === skinSel) || SKIN_PICK[1])[1]; g.beginPath(); g.arc(24, 24, 24, 0, 7); g.fill(); g.imageSmoothingEnabled = false; g.drawImage(im, i * 52, 0, 52, 48, -2, -2, 52, 48); }; paint();
    b.onclick = () => { faceSel = i; paintSw(); }; faces.appendChild(b);
  }
  sw.appendChild(faces);
  const hl = document.createElement('div'); hl.className = 'lbl'; hl.textContent = 'ทรงผม'; sw.appendChild(hl);   // 💇 the 4 free styles (more at the barber)
  const hss = document.createElement('div'); hss.className = 'shirts faces';
  ['m_spiky', 'f_bob', 'swept', 'pony'].forEach(id => {
    const on = (hsSel || (gender === 'f' ? 'f_bob' : 'm_spiky')) === id;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'dot' + (on ? ' on' : ''); b.setAttribute('aria-label', id); const cv = document.createElement('canvas'); cv.width = cv.height = 48; b.appendChild(cv);
    const paint = () => { if (!HAIRS) return setTimeout(paint, 300); const i = HAIRS.styles.indexOf(id), g = cv.getContext('2d'), f = HAIRS.fp[id][0]; g.imageSmoothingEnabled = false; const dr = () => g.drawImage(hairsImg, i * 126 + f[0] + f[2] / 2 - 34, f[1] - 22, 68, 68, 0, 0, 48, 48); dr(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#6e4528'; g.fillRect(0, 0, 48, 48); g.globalCompositeOperation = 'destination-in'; dr(); }; paint();   // (brown, like the starter hair)
    b.onclick = () => { hsSel = id; paintSw(); }; hss.appendChild(b);
  });
  sw.appendChild(hss);
}
(function previewLoop() {
  const cv = document.getElementById('cbPrev'); if (!cv) return; const g = cv.getContext('2d'); let spin = 0;
  const views = ['front', 'side', 'back', 'side'];
  document.getElementById('rotL').onclick = () => { spin = (spin + 3) % 4; prevView = views[spin]; };
  document.getElementById('rotR').onclick = () => { spin = (spin + 1) % 4; prevView = views[spin]; };
  cv.onclick = () => { spin = (spin + 1) % 4; prevView = views[spin]; };
  function draw(t) {
    requestAnimationFrame(draw);
    const box = document.getElementById('createBox'); if (!box || box.classList.contains('hidden') || !chImg) return;
    const k = Math.min(3, Math.max(1, Math.round((window.devicePixelRatio || 1) * 2) / 2)), W = 170, H = 252;   // the glass of the mirror (style.css 🪞), drawn at the screen's real pixels: sharp on phones
    if (cv.width !== W * k) { cv.width = W * k; cv.height = H * k; } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { const a = t / 1400 + i * 1.05, x = W / 2 + Math.cos(a) * (70 + i * 3), y = H * .5 + Math.sin(a * 1.3) * 70, o = (Math.sin(t / 300 + i * 2) + 1) / 2; g.globalAlpha = o * .9; g.fillStyle = '#fff3b0'; g.fillRect(x - 2, y - 6, 4, 12); g.fillRect(x - 6, y - 2, 12, 4); } g.globalAlpha = 1;
    const step = Math.floor(t / 150) % 4, bob = Math.abs(Math.sin(t / 150 * Math.PI / 2)) * 2;
    g.imageSmoothingEnabled = false;   // crisp pixels on the big preview
    drawCharTo(g, { g: gender, lk: { hair: 'brown', shirt: SHIRT_IDS[avatar], pants: 'gray', face: 'f' + faceSel, skin: skinSel, ...(hsSel ? { hs: hsSel } : {}) } }, W / 2, H + 12 - bob, 2.5, prevView, step);   // (standing close to it: the shoes are under the frame)
  }
  requestAnimationFrame(draw);
})();
const CH_V='b60', chSheets = {};
//#part pchar.js
// ---- glows drawn once into a bitmap and reused: a canvas blur (shadowBlur) every frame is one of the slowest things a phone can do
const glowCache = new Map();
function glowGet(key, w, h, pad, paint) {
  const k = `${key}|${Math.round(w)}|${Math.round(h)}|${DPR}`; let c = glowCache.get(k);
  if (c) { glowCache.delete(k); glowCache.set(k, c); }   // LRU: a glow in use stays, the oldest unused one goes
  if (!c) {
    c = document.createElement('canvas'); c.width = Math.ceil((w + pad * 2) * DPR); c.height = Math.ceil((h + pad * 2) * DPR); c.pad = pad;
    const g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.translate(pad, pad); paint(g);
    if (glowCache.size > 120) { const k0 = glowCache.keys().next().value, o = glowCache.get(k0); glowCache.delete(k0); o.width = o.height = 0; }
    glowCache.set(k, c);
  }
  return c;
}
//#part sitpose.js
//#part carpaint.js
//#part vehicles.js
//#part bigsign.js
//#part placesign.js
// ---- loading screen: shown from the moment you press "enter the city" until the town and the characters are ready to draw
const LD = { on: false, t0: 0, step: '', stepT: 0, note: '', shown: 0, tip: 0, msg: '', drew: 0, all: 0, due: 0 };   // drew = frames of the town drawn, all = since when everything has arrived, due = when this tick should have come
const LD_TIPS = ['มือใหม่มีเบ็ดในตัวแล้ว ตกปลาไปขายน้าเล็ก หาเงินง่ายที่สุด', 'ไหว้พระที่วัดก่อนทำงาน รายได้ทุกอย่าง +5% นาน 20 นาที', 'พลังหมดแวะสวนสนุก เครื่องเล่นฟรี นั่งแล้วพลังงานคืน', 'ระหว่างรอ ลองแตะชาวเมืองดูสิ', 'ที่ครัวใหญ่มีเกมหั่นผักผลไม้ ใครก็เล่นหาเงินได้',
  'ทุกคนได้บ้านฟรี ไปที่หมู่บ้านจัดสรร แล้วชวนเพื่อนมาเที่ยวบ้าน', 'ฝนตกเมื่อไหร่ พืชโตเร็วขึ้นเท่าตัว', 'ไม่ชอบงานที่ทำ เปลี่ยนอาชีพได้ ลองจนเจองานที่ใช่', 'เครื่องร้อน? เปิดโหมดประหยัดแบตในหน้าตั้งค่า', 'กดค้างปุ่มใช้งาน = วิ่ง'];   // (shown 3 apart: keep the count off multiples of 3)
function ldTip(t) {   // Thai lines break at the spaces only (each phrase its own span); English goes in whole, that is how lang.js finds it
  const e = $('#ldTip'); if (window.LT_LANG === 'en') e.textContent = t; else e.innerHTML = t.split(' ').map(x => `<span>${esc(x)}</span>`).join(' ');
  e.classList.remove('in'); void e.offsetWidth; e.classList.add('in');
}
function loadScr(on) {
  if (on) lateGo();
  const el = $('#loadScr'); if (!el) return;
  if (on) { if (LD.on) return; LD.on = true; LD.t0 = LD.stepT = performance.now(); LD.shown = 0; LD.step = ''; el.classList.remove('hidden', 'out'); ldTip(eerTip(LD_TIPS)); loadTick(); }
  else if (LD.on) { LD.on = false; el.classList.add('out'); setTimeout(() => { if (!LD.on) el.classList.add('hidden'); }, 380); }
}
function loadTick() {   // (the people walking along the bar and the headline: loadscr.js)
  if (!LD.on) return;
  const now = performance.now(), el = (now - LD.t0) / 1000, all = ws && ws.readyState === 1 && G && me && atlasImg && chImg && PXI.map; if (!all) LD.all = 0; else if (!LD.all) { LD.all = now; LD.drew = 0; }
  // the last step: the first frames of a town are heavy (up to seconds on a phone). 100% = they are drawn and the phone keeps up again, so nothing freezes under a full bar (5 s at most)
  const ready = LD.all && (LD.drew > 3 || LD.drew > 2 && now - LD.due < 60 || now - LD.all > 5000);
  const steps = [['กำลังเรียกรถเมล์สาย 99...', ws && ws.readyState === 1, 1], ['น้องแมวกำลังหาทางกลับบ้าน...', !!G, 2], ['กำลังเปิดไฟทั้งเมือง...', !!atlasImg, 4], ['ชาวเมืองกำลังแต่งตัว...', !!chImg, 2], ['กำลังจัดของเข้าร้าน...', !!PXI.map, 1], ['กำลังปูถนนกลับบ้าน...', ready, 3]];
  const tot = steps.reduce((a, s) => a + s[2], 0), done = steps.reduce((a, s) => a + (s[1] ? s[2] : 0), 0), cur = steps.find(s => !s[1]), creep = cur ? Math.min(.9 * cur[2] / tot, el * .03) : 0;   // creep forward while waiting so it never looks stuck
  LD.shown = cur ? Math.max(LD.shown, LD.shown + (Math.min(.99, done / tot + creep) - LD.shown) * .45) : 1;   // the number counts up instead of jumping
  const msg = cur ? LD.note || cur[0] : 'ถึงบ้านแล้ว!', q = Math.floor(LD.shown * 100); $('#loadScr').style.setProperty('--p', LD.shown.toFixed(3)); $('#ldPct').textContent = q + '%'; $('#ldBar').setAttribute('aria-valuenow', q);
  // 📡 the same step for 20 s: slow or broken line. It keeps trying by itself (getJson, bootImg); the button is for those who don't want to wait
  const had = steps.map(s => s[1] ? 1 : 0).join(''); if (had !== LD.step || document.hidden || !cur) { LD.step = had; LD.stepT = now; }
  const rb = $('#ldRetry'), rt = LD.note ? 'แตะเพื่อลองใหม่' : 'เน็ตสะดุด แตะเพื่อลองใหม่'; rb.hidden = !LD.note && now - LD.stepT < 20000; if (rb.textContent !== rt) rb.textContent = rt;
  if (msg !== LD.msg) $('#ldMsg').textContent = LD.msg = msg;
  if (el > 4 && Math.floor(el / 4) !== LD.tip) { LD.tip = Math.floor(el / 4); ldTip(LD_TIPS[(LD.tip * 3) % LD_TIPS.length]); }
  if (!cur) return setTimeout(() => loadScr(false), 450);   // long enough to see everybody cheer
  const wait = LD.all ? 50 : 120; LD.due = now + wait; setTimeout(loadTick, wait);
}
//#part ads.js
//#part loginform.js
//#part promovideo.js
//#part network.js
//#part chatbox.js
//#part popstage.js
//#part gainfeed.js
//#part toasts.js
//#part hud.js
//#part music.js
//#part couple.js
// ------------------------------------------------------------------ areas & collision
let AREA = {};
const areaOf = (x, y) => G?.areas.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || null;   // the town comes first: its park / football zones read as 'town'
const zoneOf = (x, y) => G?.areas.find(r => r.in && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)?.id || areaOf(x, y)?.id;
const roomOf = (x, y) => { const a = areaOf(x, y); return a && a.kind === 'room' ? a : null; };
const mapOf = id => { const a = AREA[id]; return a ? (a.kind === 'room' ? a.area : a.id) : 'town'; };
const tileAt = (x, y) => (x < 0 || y < 0 || x >= G.map.w || y >= G.map.h) ? ' ' : G.map.tiles[y][x];
//#part posts.js
const solid = (x, y) => { x = Math.floor(x); y = Math.floor(y); return G.solid.includes(tileAt(x, y)) && !postOpen(x, y); };
// the client checks with the full radius; the server allows a hair less, so rounding never causes a rejection
// home yards: which zone a spot is in, and whether the owner has opened it up yet
const yzNo = (c, r) => !r ? 21 + c : c < 2 ? 17 - 3 * c + r : c > 4 ? 3 * c + r - 7 : c + 3 * r - 5;   // column, row -> zone number (as in server/data_yards.js)
const yzAt = z => { for (let r = 0; r < G.yard.rows; r++) for (let c = 0; c < G.yard.cols; c++) if (yzNo(c, r) === z) return [c, r]; };
const yX = A => A.x + (A.fx || 0), yY = A => A.y + (A.fy || 0);   // the corner garden pieces are counted from: the old yard's, inside the wider one of 28 Dec
const yZone = (x, y) => yzNo(clamp(Math.floor((x + G.yard.fx - 1) / G.yard.zw), 0, G.yard.cols - 1), clamp(Math.floor((y + G.yard.fy - 1) / G.yard.zh), 0, G.yard.rows - 1));
const yzCan = (open, z) => { const [c, r] = yzAt(z); return z < 9 || open.includes(!r ? yzNo(c, 1) : yzNo(c < 3 ? c + 1 : c - 1, r)); };   // a new zone opens after the one between it and the house
const yzOpen = (house, z) => G.yard.start.includes(z) || (wd?.houses?.[house]?.[9] || []).includes(z);
// 🏡 house ground floors grow with the home level: the part not open yet is shut off (same sizes as server/data.js HOUSE_LV_SIZE)
const HLV_SIZE = [[14, 10], [16, 10], [16, 11], [18, 11], [18, 12], [20, 12], [20, 13], [22, 14], [24, 15], [26, 16]];
const hRect = lv => { const [w, h] = HLV_SIZE[Math.max(0, Math.min(9, (lv || 1) - 1))]; return { x0: 7 - w / 2, x1: 7 + w / 2, y0: 10 - h, y1: 10 }; };
const hLv = house => Math.max(1, wd?.houses?.[house]?.[11] || 1);
// what a tile of a big ground floor is at its home's level: '' open as built · 'void' shut · 'back' / 'side' the walls of the open part
function hTile(rm, tx, ty) {
  if (!rm || rm.rk !== 'house' || !rm.fx) return '';
  const R = hRect(hLv(rm.house)), x = tx - rm.x - rm.fx, y = ty - rm.y - rm.fy;
  if (x < R.x0 || x >= R.x1 || y < R.y0) return 'void';
  if (y === R.y0) return R.y0 > -rm.fy ? 'back' : '';
  if ((x === R.x0 || x === R.x1 - 1) && R.x0 > -rm.fx) return y < R.y1 - 1 ? 'side' : '';
  return '';
}
const houseLocked = (x, y) => { const rm = roomGrid[Math.floor(y) * G.map.w + Math.floor(x)]; const k = hTile(rm, Math.floor(x), Math.floor(y)); return k === 'void' || k === 'back' || k === 'side'; };
const yardLocked = (x, y) => { if (y < 130) return false; const a = areaOf(x, y); return !!a?.yard && !yzOpen(a.house, yZone(x - yX(a), y - yY(a))); };
const blockedAt = (x, y) => { const r = G.radius; return yardLocked(x, y) || houseLocked(x - r, y - r) || houseLocked(x + r, y - r) || houseLocked(x - r, y + r) || houseLocked(x + r, y + r) || solid(x - r, y - r) || solid(x + r, y - r) || solid(x - r, y + r) || solid(x + r, y + r) || postHit(x, y, r) || roomWalls.some(b => x + r > b[0] && x - r < b[1] && y + r > b[2] && y - r < b[3]); };

//#part input.js
//#part tapwalk.js
//#part football.js
//#part interaction.js
//#part mainloop.js
//#part statues.js
//#part drawing.js
//#part townart.js
//#part petscook.js
//#part trashrun.js
//#part photogame.js
//#part missions.js
//#part petpic.js
//#part chaseview.js
//#part zombie.js
//#part auraview.js
//#part drawplayer.js
//#part wings.js
//#part fairfx.js
//#part pixfx.js
//#part maskfx.js
//#part amusement.js
//#part temple.js
//#part waterlife.js
//#part newyear.js
//#part fireworks.js
//#part wanderers.js
//#part haunted.js
//#part stranger.js
//#part watbells.js
//#part ranch.js
//#part watgate.js
//#part jobstaff.js
//#part nametag.js
//#part minimap.js
//#part panels.js
//#part fair.js
//#part loykrathong.js
//#part loginevent.js
//#part loginscreen.js
//#part icu.js
//#part dialogbox.js
//#part portraits.js
//#part dialogrun.js
//#part guidetalk.js
//#part daily.js
//#part bus99.js
//#part townfolk.js
//#part eggpage.js
//#part folktalk.js
//#part casinoview.js
//#part winscene.js
//#part barview.js
//#part merit.js
//#part showcase.js
//#part sharecard.js
//#part projart.js
//#part persona.js
//#part storyhud.js
//#part townscene.js
//#part baginfo.js
//#part fishcompview.js
//#part storyscene.js
//#part storygames.js
//#part people.js
//#part cave.js
//#part aquarium.js
//#part riderview.js
//#part garage.js
//#part knowhow.js
//#part handheld.js
//#part memlock.js
//#part passview.js
//#part libraryview.js
//#part projview.js
//#part craftview.js
//#part partswap.js
//#part policeview.js
//#part hospitalview.js
//#part icuview.js
//#part officeview.js
//#part schoolview.js
//#part staffview.js
//#part armgame.js
//#part misgames.js
//#part jobminis.js
//#part ranchgames.js
//#part careergames.js
//#part careergames2.js
//#part careergames3.js
//#part classgames.js
//#part classgames2.js
//#part classgames3.js
//#part classroom.js
//#part misplay.js
//#part gymgame.js
//#part albumview.js
//#part cookview.js
//#part decoview.js
//#part plushview.js
//#part goddata.js
//#part lagmeter.js
//#part smooth.js
//#part rowdrag.js
//#part transitview.js
//#part folks.js
//#part route99.js
//#part scenes.js
//#part lbook.js
//#part lifediary.js
//#part fishbook.js
//#part paper.js
//#part journal.js
//#part questbook.js
//#part today.js
//#part backview.js
//#part medals.js
//#part bookshelf.js
//#part election.js
//#part friends.js
//#part mailview.js
//#part mentorview.js
//#part pickgift.js
//#part gangview.js
//#part petview.js
//#part breedview.js
//#part itemuse.js
//#part wardrobe.js
//#part jobview.js
//#part rankview.js
//#part moneyview.js
//#part homesview.js
//#part setview.js
//#part godview.js
//#part chatroom.js
//#part market.js
//#part marketlink.js
//#part stallview.js
//#part calendar.js
//#part coupleview.js
//#part family.js
//#part famtalk.js
//#part social.js
//#part profile.js
//#part topup.js
//#part shopview.js
//#part shoppics.js
//#part fxplace.js
//#part stockpanel.js
//#part profcard.js
//#part founder.js
//#part shadowletters.js
//#part gang.js
//#part gearview.js
//#part renderpanel.js
//#part panelhome.js
//#part soilview.js
//#part weekview.js
//#part cabview.js
//#part cabgames.js
//#part capsuleview.js
//#part guestview.js
//#part meetview.js
//#part plotview.js
//#part lifework.js
//#part gardzombie.js
//#part picker.js
//#part homepets.js
//#part henview.js
//#part henhand.js
//#part neighview.js
//#part inviteview.js
//#part nyphoto.js
//#part dropview.js
//#part duang.js
//#part paneltown.js
//#part panelwork.js
//#part auctionview.js
//#part panelhelp.js
//#part contacts.js
//#part wallpaper.js
//#part phone.js
const AV = 'v161';   // atlas version: bump after any atlas rebuild (the texture atlas below uses it too, so phones never mix an old picture with a new map)
//#part maptiles.js
//#part atlaspics.js
//#part groundbake.js
//#part drawtile.js
//#part ground.js
//#part season.js
//#part shadows.js
//#part traffic.js
//#part navmaps.js
//#part bigmap.js
//#part newscene.js
//#part intro.js
//#part interiors.js
//#part homedeco.js
//#part myhome.js
//#part garden.js
//#part atmosphere.js
//#part fishing.js
//#part sfxglue.js
//#part fishart.js
//#part gacha.js
//#part gwheel.js
//#part digfx.js
//#part juice.js
//#part toolgrip.js
//#part toolbtn.js
//#part trade.js
//#part jobgames.js
//#part policegames.js
//#part storegames.js
//#part typegame.js
//#part workgames.js
//#part shift.js
//#part shiftpolice.js
//#part shiftchef.js
//#part shiftmech.js
//#part shiftdoctor.js
//#part shiftcashier.js
//#part shiftbartender.js
//#part shiftteacher.js
//#part shiftdetective.js
//#part shiftrider.js
//#part shiftrancher.js
//#part shiftphotographer.js
//#part shiftmerchant.js
//#part shiftundertaker.js
//#part shiftcourier.js
//#part shiftoffice.js
//#part shiftbeggar.js
//#part shiftthug.js
//#part shifttempleboy.js
//#part shiftmonk.js
//#part shiftbrahmin.js
//#part shiftshaman.js
//#part rounds.js
//#part hudpins.js
//#part hudclean.js
//#part officegames.js
//#part farmhud.js
//#part eerie.js
//#part coach.js
//#part onboard.js
//#part nextgoal.js
//#part stuck.js
//#part firststeps.js
//#part nearly.js
//#part homeway.js
//#part tour.js
//#part bboard.js
//#part detnote.js
//#part undertaker.js
//#part possess.js
//#part seaview.js
//#part seafix.js
//#part seafolk.js
//#part seaboat.js
//#part seabond.js
//#part seacase.js
//#part boatview.js
window.__ltCu = { send: o => send(o), ftool: k => FTOOL.set(myId, [k, performance.now()]), fishUp: id => (fishUp = { t0: performance.now(), id }), cast: () => me?.cast?.state || "", me: () => me, pl: id => P.get(id), catchPop: (item, first, kg, pb, daily) => catchPop({ item, first, kg, pb, daily }), pos: () => [...P.values()].map(p => [p.id, p.x, p.y, inMyDim(p) ? 1 : 0]) };   // 🧪 tools: culprit playtest
window.__lt = { fs: () => ({ ...FS, on: fsOn(), g: fsGoal(), busy: obBusy(), q: STG.q.map(x => x.key), cur: STG.cur?.key, guide: !!guide, walk: obWalking() }), hh: () => HHD.a, wkr: m => { RKW = m; refreshPanel(true); }, nr: () => ({ q: nrQuiet(), L: nrList().map(x => [x.id, x.p, x.t]), me, o: [obOn(), newDay(), !!tgRows(), me.nx, !!me.mis] }), gz: () => GZ.a, pk: () => ({ a: PKR.a, me, hp: HPT.act, cam: camera(), TS, L: P.get(myId) }), pko: p => openPanel(p), gzt: gzTalk, gzc: () => dialogClose(), gst: () => GVA.act.map(({ fig, ...g }) => g), walk: (x, y) => walkTo(x, y), mentor: m => mtoMsg(m), mini: g => miniOpen(g), mq: m => misAsk(m), gym: gymPlay, jgPlay: (k, seed) => jgOpen(k, seed), jgAt: () => JG.cur?.at?.(), icu: (kind, icon, c) => { me.mis = { kind: 'icu', cur: { icon } }; me.icu = { kind, who: 'ช่างปูนเดช', ...c }; icuG = null; icuClosedT = 0; icuOpen(); }, get icuNow() { return icuG; }, grip: (l, T) => tgSheet(l, T), sit: (l, k) => sitSheet(l, k), daily: d => showDaily(d, 1), get sea() { return SEA; }, openMap: id => openMap(id), talkFolk: o => talkToTown(o), bindPanel: r => bindPanel(r), mini: m => miniOpen(m), get run() { return RUN; }, runGo: (s, k) => k ? { l: () => runMove(-1), r: () => runMove(1), u: runJump, d: runSlide }[k]() : runStart(s), rite: m => utRite(m), get riteNow() { return UTR; }, rideGrid(keys, T = 56) {   // 🧪 tools/play.js: every ride × side-left / side-right / front / back on one canvas (to line riders up)
    const cw = T * 4, ch = T * 3.6, c = document.createElement('canvas'); c.width = cw * 4; c.height = ch * keys.length; const g = c.getContext('2d');
    g.fillStyle = '#cfe3c4'; g.fillRect(0, 0, c.width, c.height);
    const me0 = { ...(P.get(myId) || {}), id: -1, g: me.gender, lk: me.look || {}, ps: 0, pt: 0, whlT: 0, pose: '' }, oc = ctx, ot = TS; ctx = g; TS = T;
    try { keys.forEach((k, r) => [['side', 'left'], ['side', 'right'], ['front', 'down'], ['back', 'up']].forEach(([view, dir], i) => {
      const x = cw * i + cw / 2, y = ch * r + ch - T * .5; g.strokeStyle = '#0003'; g.beginPath(); g.moveTo(cw * i + 6, y); g.lineTo(cw * i + cw - 6, y); g.stroke();
      drawRide({ ...me0, veh: k }, G.shop.vehicles[k], x, y, T * 1.55 / CH_REF, view, dir); g.fillStyle = '#000'; g.font = '12px sans-serif'; g.fillText(`${k} ${view}`, cw * i + 4, ch * r + 14); })); } finally { ctx = oc; TS = ot; }
    Object.assign(c.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999 }); document.body.appendChild(c); return c.width + 'x' + c.height;
  }, worn: (g, q, x, y, h, t, step) => drawWorn(g, q, x, y, h, t, step), charGrid(list, T = 64) {   // 🧪 tools/play.js: characters [{of, g, lk}] × front / back / side walk frames on one canvas (to check the outfit sheets)
    const cw = T * 1.5, ch = T * 2.2, c = document.createElement('canvas'); c.width = cw * 6; c.height = ch * list.length; const g = c.getContext('2d');
    g.fillStyle = '#cfe3c4'; g.fillRect(0, 0, c.width, c.height);
    list.forEach((p, r) => [['front', 0], ['front', 1], ['back', 0], ['back', 1], ['side', 0], ['side', 1]].forEach(([v, st], i) => drawCharTo(g, { lk: {}, ...p }, cw * i + cw / 2, ch * r + ch - 6, T * 1.55 / CH_REF, v, st, true)));
    Object.assign(c.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999 }); document.body.appendChild(c); return c.width + 'x' + c.height;
  }, charFrameT: (f, lk) => charFrame(f, { ...DEFAULT_LOOK, ...lk }), hqTest(fn) {   // 🧪 one built frame (tools: speck check)
   fn({ m: P.get(myId), me, set(h, d, p) { HQS = h; DIST = d; HQP = p; layoutFurniture(); } }); }, tryXToggle, PFX, s3Mg, msEnd: () => msClose(), get jg() { return JG.cur; }, get sft() { return SFT.cur; }, sftOpen: k => sftOpen(k), folkFace, dialog, dlgTap, get folks() { return FOLKS; }, get staff() { return STAFF; }, tradeTest(m) { trade = m; renderTrade(); }, nbFirstFish, nsPlay, nsLife, nsHow, NS_A, hoodTalk, HOOD, PF, FN, openPanel, btnTour, openMap, busRide, doAct, drawCharTo, get hg() { return { real: hgReal, v: HGV }; }, msShow, kBanner, placeSign, get place() { return { PB, TURF, art: turfArt, paint: turfPaint, at: distAt, me: () => P.get(myId) }; }, get eco() { return ECO; }, get fxLow() { return FX_LOW; }, get dpr() { return DPR; }, get TS() { return TS; }, get picking() { return picking; }, get placing() { return placing; }, send, mgStart, mgMenu, get traffic() { return traffic; }, get ambs() { return ambs; }, ambStart, P, camera, walkTo, get wd() { return wd; }, get me() { return me; }, get myId() { return myId; }, get running() { return running; }, get apath() { return autoPath ? 1 : 0; }, get TRYON() { return TRYON; }, tryOnToggle, get TS() { return TS; }, openPanel, drawCharTo, get G() { return G; }, talkTo, spicCrop, get STAFF() { return STAFF; }, get tox() { return TOX; }, gearHtml, nbGo, miniOpen, starPop };   // read-only hooks for automated UI tests
$('#tchatForm').onsubmit = e => { e.preventDefault(); const i = $('#tchatIn'); if (i.value.trim() && !send({ t: 'trade_chat', text: i.value })) return; i.value = ''; };
window.__lt && (window.__lt.closePanel = () => closePanel(), window.__lt.tgm = () => TGM, window.__lt.fg = () => FG && { mode: FG.mode, ten: FG.ten, dist: FG.dist, run: FG.run, surf: performance.now() >= FG.surf && performance.now() <= FG.surfEnd }, window.__lt.walk = (x, y) => walkTo(x, y), window.__lt.act = (st, op, ex) => doAct(st, op, ex), window.__lt.guide = k => setGuide(k, false, true), window.__lt.toast = toast, window.__lt.panel = () => panel, window.__lt.msEnd = () => msClose(), window.__lt.popReset = () => { stgEnd(); STG.q.length = 0; toast.q = []; toast.busyUntil = 0; recentToasts.clear(); $('#reqs').replaceChildren(); $('#reqTop').replaceChildren(); gainClear(); }, window.__lt.gain = gain, window.__lt.gains = () => GF.q.length + GF.on.length, window.__lt.stg = () => STG.q.length, window.__lt.pop = { questPop, shareOffer, showReq, showRing, handle, nbStepCard, ngBox, ngShow, paintDogChip, paintCallChip, setCall: v => { call = v; paintCallChip(); } }, window.__lt.meXY = () => { const c = camera(), m = P.get(myId); return m && [m.rx * TS - c.x, (m.ry - .35) * TS - c.y, TS]; }, window.__lt.popup = popup, window.__lt.dialogClose = dialogClose, window.__lt.dialog = dialog, window.__lt.gmap = () => G, window.__lt.gcBake = gcBake, window.__lt.gbench = (rad = 0, at = null) => { const A = drawArea, r = []; if (!A) return null; const mx = (at?.[0] ?? me?.x ?? 0) / GCH | 0, my = (at?.[1] ?? me?.y ?? 0) / GCH | 0; for (let cy = Math.floor(A.y / GCH); cy < Math.ceil((A.y + A.h) / GCH); cy++) for (let cx = Math.floor(A.x / GCH); cx < Math.ceil((A.x + A.w) / GCH); cx++) { if (rad && (Math.abs(cx - mx) > rad || Math.abs(cy - my) > rad)) continue; clearGroundCache(); PCACHE.clear(); gBuilt = 0; const t = performance.now(); groundChunk(A, cx, cy); r.push(performance.now() - t); } r.sort((a, b) => b - a); return { n: r.length, max: Math.round(r[0]), p90: Math.round(r[Math.floor(r.length * .1)]), avg: Math.round(r.reduce((a, b) => a + b, 0) / r.length) }; });   // 🧪 how long baking each ground chunk takes   // 🧪 tools/play.js
})();
