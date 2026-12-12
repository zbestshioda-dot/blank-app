// © Lifetown ชีวิตนี้เลือกได้ — newlifetownth.fly.dev · สงวนลิขสิทธิ์ ห้ามคัดลอก ดัดแปลง หรือนำไปเผยแพร่ซ้ำโดยไม่ได้รับอนุญาต
'use strict';
const TOUCH_UI = matchMedia('(pointer: coarse)').matches;
(() => {
// 🔒 runs only on our own site: a copy on another domain shows where the real game is instead
if (!/^(newlifetownth\.fly\.dev|localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  document.body.innerHTML = '<div style="font:16px sans-serif;text-align:center;padding:40px 16px;color:#333;background:#fff8ec;min-height:100vh">เกมนี้เล่นได้ที่เว็บทางการเท่านั้น<br><br><a href="https://newlifetownth.fly.dev" style="font-size:20px">newlifetownth.fly.dev</a><br><br><small>© Lifetown ชีวิตนี้เลือกได้ · สงวนลิขสิทธิ์</small></div>';
  return;
}
const $ = s => document.querySelector(s);
try { const rf = new URLSearchParams(location.search).get('ref'); if (rf) localStorage.setItem('ltRef', rf.toUpperCase()); } catch { }   // invite link: the code is used once this player is in the game
const COLORS = ['#4aa3d1', '#7ac96b', '#e2b13c', '#d9907a', '#4fc3a1', '#4aa3d1', '#6b7fe0', '#a56be0', '#e06bb4', '#9aa4ad'];
const job = c => me?.career === c || !!me?.admin && me.god?.alljobs !== false;   // admins can do every job's work (unless switched off)
// 🍸 how drunk someone looks: 2 = very drunk (sways, 🥴), 1 = tipsy, 0 = sober (the server sends when each wears off)
const dkLv = p => { const d = p?.dk; if (!d) return 0; const n = Date.now() + clockOff; return d[1] > n ? 2 : d[0] > n ? 1 : 0; };
const dkSway = (p, t) => { const l = dkLv(p); return l ? Math.sin(t / 260 + (Math.abs(+p.id || 0) % 7)) * (l === 2 ? .08 : .03) : 0; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// ---- pixel icons: emoji anywhere in the page (panels, buttons, toasts, the HUD) are swapped for the game's own pixel-art
// icons (public/assets/icons.webp). Text drawn on the canvas keeps its emoji.
const PXI = { map: null, re: null, cols: 16, rows: 12 };
function pxIconize(root) {
  if (!PXI.re || !root) return;
  const doNode = t => {
    const v = t.nodeValue; if (!v || !PXI.re.test(v)) return; PXI.re.lastIndex = 0;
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
fetch('assets/icons.json?v=3').then(r => r.json()).then(j => {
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
let avatar = clamp(creds?.avatar ?? 0, 0, 3), gender = creds?.gender || 'm';
const SHIRT_IDS = ['white', 'blue', 'green', 'red'];
const sw = $('#swatches');
// character creator: a big live preview (walking in place, tap ◀ ▶ to turn), gender toggle, round shirt colours
let prevView = 'front';
function paintSw() {
  sw.innerHTML = '';
  const row = document.createElement('div'); row.className = 'genders';
  for (const [g, l] of [['m', 'ชาย'], ['f', 'หญิง']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.className = g === gender ? 'on' : ''; b.onclick = () => { gender = g; paintSw(); }; row.appendChild(b); }
  sw.appendChild(row);
  const lab = document.createElement('div'); lab.className = 'lbl'; lab.textContent = 'สีเสื้อตัวแรก'; sw.appendChild(lab);
  const shirts = document.createElement('div'); shirts.className = 'shirts';
  SHIRT_IDS.forEach((id, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'dot' + (i === avatar ? ' on' : ''); const chip = document.createElement('i'); chip.style.background = STARTER_COLORS.shirt[id]; b.appendChild(chip); b.title = id; b.setAttribute('aria-label', id);
    b.onclick = () => { avatar = i; paintSw(); }; shirts.appendChild(b);
  });
  sw.appendChild(shirts);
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
    const W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
    // stage: soft light, round pedestal, sparkles
    const gr = g.createRadialGradient(W / 2, H * .55, 10, W / 2, H * .55, W * .62); gr.addColorStop(0, 'rgba(255,236,170,.75)'); gr.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(W / 2, H - 22, 62, 14, 0, 0, 7); g.fill();
    g.fillStyle = '#e9c98a'; g.beginPath(); g.ellipse(W / 2, H - 26, 58, 12, 0, 0, 7); g.fill(); g.strokeStyle = '#a9742f'; g.lineWidth = 3; g.stroke();
    for (let i = 0; i < 6; i++) { const a = t / 1400 + i * 1.05, x = W / 2 + Math.cos(a) * (70 + i * 3), y = H * .5 + Math.sin(a * 1.3) * 70, o = (Math.sin(t / 300 + i * 2) + 1) / 2; g.globalAlpha = o * .9; g.fillStyle = '#fff3b0'; g.fillRect(x - 2, y - 6, 4, 12); g.fillRect(x - 6, y - 2, 12, 4); } g.globalAlpha = 1;
    const step = Math.floor(t / 150) % 4, bob = Math.abs(Math.sin(t / 150 * Math.PI / 2)) * 2;
    drawCharTo(g, { g: gender, lk: { hair: 'brown', shirt: SHIRT_IDS[avatar], pants: 'gray' } }, W / 2, H - 28 - bob, 215 / CH_ATLAS.h, prevView, step);
  }
  requestAnimationFrame(draw);
})();
// ---- pixel character (public/assets/pchar.webp, built by tools/build_pixel_chars.py)
// every frame has 4 layers: base (outline, skin, shoes) + shirt / pants / hair stored as grey shading and tinted per player
let CH_ATLAS = null, chImg = null; const chWait = [], chCache = new Map();
// recoloured character frames: an LRU cache (a hit moves the frame to the back) big enough for a busy square, so frames are not rebuilt every frame
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const CH_MAX = IOS ? 350 : 600;   // (~30 MB of small canvases; 1400 was too much for iPhones, which also cap all canvases together)
const chGet = k => { const c = chCache.get(k); if (c) { chCache.delete(k); chCache.set(k, c); } return c; };
const chPut = (k, c) => { chCache.set(k, c); while (chCache.size > CH_MAX) { const k0 = chCache.keys().next().value, o = chCache.get(k0); chCache.delete(k0); if (o && o !== c) o.width = o.height = 0; } return c; };   // (shrinking frees the pixels now: iPhones cap all canvases together)
const whenChars = fn => { if (chImg) fn(); else chWait.push(fn); };
// one small image per outfit sheet (public/assets/pchar/, tools/split_pchar.py), loaded the first time someone wears it:
// the old single atlas decoded to ~135 MB and iPhones reloaded the page
const CH_V = 'b24', chSheets = {};
function chSheet(g) {
  let e = chSheets[g]; if (e) return e.ok ? e.im : null;
  e = chSheets[g] = { im: new Image(), ok: false }; e.im.onload = () => { e.ok = true; if (g === '_base' || g === 'f') chBoot(); }; e.im.onerror = () => setTimeout(() => { delete chSheets[g]; }, 5000);
  e.im.src = `assets/pchar/${g}.webp?v=${CH_V}`; return null;
}
// where a frame lives: { img, y } once its sheet is loaded, else null (and the sheet starts loading)
function chSrc(frame) { const a = CH_ATLAS?.at[frame]; if (!a) return null; const im = chSheet(a[0]); return im ? { img: im, y: a[1] * CH_ATLAS.h } : null; }
function chBoot() { if (chImg || !chSheets._base?.ok || !chSheets.f?.ok) return; chImg = chSheets._base.im; chWait.splice(0).forEach(f => f()); }
fetch(`assets/pchar/index.json?v=${CH_V}`).then(r => r.json()).then(j => { ['barista','sharkhood','cyber317','vampire','sakurasam','dragonemp','skater','denim','bball','kstreet','rockstar','harajuku','elf','viking','witch','starmage','windgod','darkknight','mchef','fireman','flightatt','captain','idol','astronaut','duckhood','froghood','capyhood','penghood','foxhood','unihood','hanbok','autumnkim','pirate','pharaoh','gala','royalking'].forEach(id => ['', 'f'].forEach(pf => ['down0','down1','down2','up0','up1','left0','left1','left2'].forEach((fn, ri) => { j.at[`${pf}${id}:${fn}`] = [pf + id, ri]; }))); CH_ATLAS = { ...j, rows: j.at, canvas: [j.w, j.h] }; chSheet('_base'); chSheet('f'); });
const DEFAULT_LOOK = { hair: 'brown', shirt: 'white', pants: 'gray' };
// starter colours are known before login (the creator screen); everything else comes from the server
const STARTER_COLORS = { shirt: { white: '#ffffff', blue: '#5aa0e0', green: '#7cc06a', red: '#e0645a' }, hair: { brown: '#6e4528' }, pants: { gray: '#bdbdbd' } };
const lookColor = (cat, id) => typeof id === 'string' && id[0] === '#' ? id : G?.looks?.[cat]?.[id]?.color || STARTER_COLORS[cat][id] || STARTER_COLORS[cat][Object.keys(STARTER_COLORS[cat])[0]];
// one tinted frame, cached per (frame, colours)
function charFrame(frame, lk) {
  const key = `${frame}|${lk.shirt}|${lk.pants}|${lk.hair}`; let c = chGet(key); if (c) return c;
  const { w, h } = CH_ATLAS, real = chSrc(frame), S = real || chSrc(frame.split(':').pop()); if (!S) return null;
  const sy = S.y, src = S.img, bx = 0;
  c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.drawImage(src, bx, sy, w, h, 0, 0, w, h);
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; const t = tmp.getContext('2d');
  [['shirt', 1], ['pants', 2], ['hair', 3]].forEach(([cat, col]) => {
    t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, w, h);
    t.drawImage(src, bx + col * w, sy, w, h, 0, 0, w, h);
    t.globalCompositeOperation = 'multiply'; t.fillStyle = lookColor(cat, lk[cat]); t.fillRect(0, 0, w, h);
    t.globalCompositeOperation = 'destination-in'; t.drawImage(src, bx + col * w, sy, w, h, 0, 0, w, h);
    g.drawImage(tmp, 0, 0);
  });
  if (real) chPut(key, c);   // (a stand-in while the outfit sheet loads is not kept; chSrc makes a new object each call, so compare by 'was it found')
  return c;
}
// one recoloured layer (hair) of a frame on its own canvas
function charLayer(frame, col, cat, lk) {
  const { w, h } = CH_ATLAS, S = chSrc(frame) || chSrc(frame.split(':').pop());
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = c.getContext('2d'); if (!S) return c;
  t.drawImage(S.img, col * w, S.y, w, h, 0, 0, w, h);
  t.globalCompositeOperation = 'multiply'; t.fillStyle = lookColor(cat, lk[cat]); t.fillRect(0, 0, w, h);
  t.globalCompositeOperation = 'destination-in'; t.drawImage(S.img, col * w, S.y, w, h, 0, 0, w, h);
  return c;
}
// women wearing an outfit that only exists as a men's sheet: her own head on the outfit's body ('head'), or her hair showing
// under the outfit's hat ('hair'); hoods, masks and helmets that cover everything keep the outfit as drawn
const FEM_HEAD = { coat: 'head', office: 'head', merchant: 'head', thai: 'head', tuxedo: 'head', hoodie: 'head', pajama: 'head', tracksuit: 'head',
  chef: 'hair', farmer: 'hair', fisher: 'hair', rider: 'hair', cowboy: 'hair', magician: 'hair', beggar: 'hair', pilot: 'hair', devil: 'hair' };
const FEM_NECK = 52, FEM_HAT = 30;   // atlas rows: where her head ends / where her hair may show below a hat
function femOutfitFrame(sheet, step, lk) {
  const key = `F|${sheet}|${step}|${lk.shirt}|${lk.pants}|${lk.hair}`; let c = chGet(key); if (c) return c;
  const { w, h } = CH_ATLAS, body = charFrame(sheet + ':' + step, lk), mode = FEM_HEAD[sheet];
  c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (mode === 'head') {
    g.drawImage(body, 0, FEM_NECK, w, h - FEM_NECK, 0, FEM_NECK, w, h - FEM_NECK);
    g.drawImage(charFrame('f:' + step, lk), 0, 0, w, FEM_NECK, 0, 0, w, FEM_NECK);
    g.drawImage(charLayer('f:' + step, 3, 'hair', lk), 0, FEM_NECK, w, h - FEM_NECK, 0, FEM_NECK, w, h - FEM_NECK);
  } else {
    g.drawImage(body, 0, 0);
    g.drawImage(charLayer('f:' + step, 3, 'hair', lk), 0, FEM_HAT, w, h - FEM_HAT, 0, FEM_HAT, w, h - FEM_HAT);
  }
  return chPut(key, c);
}
// draw one character with its feet at (fx, fy), k = scale per sprite pixel; view = front | side | back; step = walk step 0-3; faceLeft for the side view
const OUTFIT_SHEET = { rancher: 'farmer', bartender: 'tuxedo', templeboy: 'scout', teacher: 'scout', undertaker: 'tuxedo', mechanic: 'tracksuit', thug: 'hoodie', photographer: 'student', detective: 'detective', courier: 'rider', cashier: 'merchant', doctor: 'doctor', police: 'police', farmer: 'farmer', chef: 'chef', merchant: 'merchant', office: 'office', fisher: 'fisher', fishing: 'fisher', rider: 'rider', beggar: 'beggar', thief: 'thief',
  pajama: 'pajama', tracksuit: 'tracksuit', hoodie: 'hoodie', cowboy: 'cowboy', devil: 'devil', pilot: 'pilot', magician: 'magician', thai: 'thai', tuxedo: 'tuxedo', admin: 'admin',
  student: 'student', scout: 'scout', songkran: 'songkran', lanna: 'lanna', phasin: 'phasin', muaythai: 'muaythai', bunny: 'bunny', chinese: 'chinese', lukthung: 'lukthung', chakri: 'chakri', angel: 'angel', santa: 'santa',
  tigerpj: 'tigerpj', pigpj: 'pigpj', alien: 'alien', alien2: 'alien2', reaper: 'reaper', photog: 'photog', scrubs: 'scrubs', raincoat: 'raincoat', explorer: 'explorer', catsuit: 'catsuit', chicken: 'chicken', surf: 'surf', hiphop: 'hiphop', thairoyal: 'thairoyal', martial: 'martial', knight: 'knight', fortune: 'fortune', dino: 'dino', tanktop: 'tanktop', bear: 'bear', panda: 'panda', cathood: 'cathood', kitsune: 'kitsune', barista: 'barista', sharkhood: 'sharkhood', cyber317: 'cyber317', vampire: 'vampire', sakurasam: 'sakurasam', dragonemp: 'dragonemp', skater: 'skater', denim: 'denim', bball: 'bball', kstreet: 'kstreet', rockstar: 'rockstar', harajuku: 'harajuku', elf: 'elf', viking: 'viking', witch: 'witch', starmage: 'starmage', windgod: 'windgod', darkknight: 'darkknight', mchef: 'mchef', fireman: 'fireman', flightatt: 'flightatt', captain: 'captain', idol: 'idol', astronaut: 'astronaut', duckhood: 'duckhood', froghood: 'froghood', capyhood: 'capyhood', penghood: 'penghood', foxhood: 'foxhood', unihood: 'unihood', hanbok: 'hanbok', autumnkim: 'autumnkim', pirate: 'pirate', pharaoh: 'pharaoh', gala: 'gala', royalking: 'royalking', swim: 'swim', maid: 'maid', coat: 'coat', racer: 'racer', winter: 'winter', loykrathong: 'loykrathong', wedding: 'wedding', passdec: 'passdec' };   // women's versions are the 'f' + name sheets
const ofName = o => o ? (me?.gender === 'f' && o.nf ? o.nf : o.name) : '';
// 🎨 furniture grade by comfort ⭐ (same 5 colours as pet/fish rarity)
const FGRADE = ['', 'ธรรมดา', 'ดี', 'ดีมาก', 'หรู', 'หรูหรา'];
// 👗 outfit rarity by price (💎 outfits are epic/legendary)
const ofGrade = o => !o.price && !o.gems ? 3 : o.gems ? (o.gems >= 250 ? 5 : 4) : o.price >= 250000 ? 5 : o.price >= 150000 ? 4 : o.price >= 100000 ? 3 : o.price >= 50000 ? 2 : 1;
const furnGrade = f => { const c = f.comfort || 0; return c >= 6 ? 5 : c >= 4 ? 4 : c >= 2 ? 3 : c >= 1 ? 2 : 1; };
const WALK = { front: ['down0', 'down1', 'down0', 'down2'], back: ['up0', 'up1', 'up0', 'up1'], side: ['left0', 'left1', 'left0', 'left2'] };
// admin cloak aura: a pulsing dark-violet glow behind the body, sparks orbiting around it (front half drawn over the sprite)
// 👽 the aliens fire light out of their eyes for a moment every few seconds: down at the camera from the front, ahead from the side
function eyeBeams(px, py, H, t, sx, hue) {
  const c = t % 4200; if (c > 1500) return; const a = Math.sin(c / 1500 * Math.PI), ey = py - H * .74, L = TS * 3.2;
  const eyes = sx ? [[px + sx * H * .1, ey]] : [[px - H * .085, ey], [px + H * .085, ey]];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y] of eyes) {
    const x2 = x + sx * L, y2 = y + (sx ? TS * .25 : L), g = ctx.createLinearGradient(x, y, x2, y2);
    g.addColorStop(0, `hsla(${hue},100%,85%,${.95 * a})`); g.addColorStop(.4, `hsla(${hue},100%,60%,${.55 * a})`); g.addColorStop(1, `hsla(${hue},100%,50%,0)`);
    const w = H * .05, nx = sx ? 0 : 1, ny = sx ? 1 : 0;   // the beam widens as it goes
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - nx * w * .4, y - ny * w * .4); ctx.lineTo(x2 - nx * w * 3, y2 - ny * w * 3); ctx.lineTo(x2 + nx * w * 3, y2 + ny * w * 3); ctx.lineTo(x + nx * w * .4, y + ny * w * .4); ctx.fill();
    const r = ctx.createRadialGradient(x, y, 0, x, y, H * .12); r.addColorStop(0, `hsla(${hue},100%,92%,${a})`); r.addColorStop(1, `hsla(${hue},100%,60%,0)`);
    ctx.fillStyle = r; ctx.beginPath(); ctx.arc(x, y, H * .12, 0, 7); ctx.fill();
  }
  ctx.restore();
}
// ❄️ a few flakes drifting down around the player (no state: worked out from the clock)
function winterSnow(px, py, H, t, seed) {
  ctx.save(); ctx.fillStyle = '#fff';
  for (let i = 0; i < 12; i++) { const ph = (t / 2400 + i * .113 + (seed % 7) * .07) % 1, a = Math.sin(ph * Math.PI);
    const x = px + Math.sin(i * 12.9 + seed) * TS * .6 + Math.sin(t / 650 + i * 2.1) * TS * .07, y = py - H * 1.2 + ph * H * 1.15, r = TS * (.035 + (i % 3) * .015);
    ctx.globalAlpha = a * .9; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawAura(px, py, H, t, front, gold) {
  const fox = gold === 'fox', reap = gold === 'reaper', al = gold === 'alien' ? 112 : gold === 'alien2' ? 282 : null; if (fox || reap || al != null) gold = false;   // 👽 aliens glow in their own colour (al = hue)   // 💀 reaper: a blood-red glow, red embers and dark red smoke   // 🦊 nine-tail fox: a pink glow, pink sparks and pink smoke puffs
  const cy = py - H * .45, angel = gold === 'angel', fairy = gold === 'fairy', soft = angel || fairy;   // 😇 angel: white-gold light, halo and falling feathers · 🧚 fairy: pink-lilac glitter
  ctx.save();
  if (!front) {
    const pul = 1 + Math.sin(t / 380) * .08, r = H * .62 * pul, g = ctx.createRadialGradient(px, cy, H * .08, px, cy, r);
    if (angel) { g.addColorStop(0, 'rgba(255,252,230,.7)'); g.addColorStop(.55, 'rgba(255,236,170,.34)'); g.addColorStop(1, 'rgba(255,220,120,0)'); }
    else if (fairy) { g.addColorStop(0, 'rgba(255,214,242,.7)'); g.addColorStop(.55, 'rgba(238,160,255,.34)'); g.addColorStop(1, 'rgba(200,100,255,0)'); }
    else if (gold) { g.addColorStop(0, 'rgba(255,236,150,.7)'); g.addColorStop(.55, 'rgba(255,190,50,.38)'); g.addColorStop(1, 'rgba(200,120,0,0)'); }
    else if (al != null) { g.addColorStop(0, `hsla(${al},100%,72%,.7)`); g.addColorStop(.55, `hsla(${al},95%,55%,.38)`); g.addColorStop(1, `hsla(${al},90%,40%,0)`); }
    else if (reap) { g.addColorStop(0, 'rgba(255,90,70,.75)'); g.addColorStop(.55, 'rgba(220,20,30,.45)'); g.addColorStop(1, 'rgba(120,0,0,0)'); }
    else if (fox) { g.addColorStop(0, 'rgba(255,190,232,.6)'); g.addColorStop(.55, 'rgba(255,120,200,.32)'); g.addColorStop(1, 'rgba(255,90,180,0)'); }
    else { g.addColorStop(0, 'rgba(200,130,255,.75)'); g.addColorStop(.55, 'rgba(130,50,235,.42)'); g.addColorStop(1, 'rgba(60,0,120,0)'); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, cy, r * .78, r, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = angel ? `rgba(255,248,200,${.45 + Math.sin(t / 300) * .2})` : fairy ? `rgba(255,190,240,${.45 + Math.sin(t / 300) * .2})` : gold ? `rgba(255,220,120,${.4 + Math.sin(t / 300) * .2})` : reap ? `rgba(255,60,50,${.5 + Math.sin(t / 300) * .2})` : al != null ? `hsla(${al},100%,65%,${.5 + Math.sin(t / 300) * .2})` : fox ? `rgba(255,170,225,${.4 + Math.sin(t / 300) * .2})` : `rgba(214,170,255,${.35 + Math.sin(t / 300) * .2})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(px, py - 2, H * .36 * pul, H * .11 * pul, 0, 0, 7); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const a = t / 900 + i * Math.PI * 2 / 9, z = Math.sin(a);
    if ((z > 0) !== front) continue;
    const rise = ((t / 1600 + i * .37) % 1), x = px + Math.cos(a) * H * .38, y = py - H * (.08 + rise * .85), s = (1.6 + z * .8) * (1 - rise * .5) * H / 60;
    ctx.fillStyle = `hsla(${angel ? 46 + i * 3 : fairy ? 300 + i * 8 : gold ? 42 + i * 2 : reap ? (i * 4) % 20 : al != null ? al + i * 3 : fox ? 320 + i * 4 : 270 + i * 9},100%,${(soft ? 82 : 70) + z * 8}%,${.85 * (1 - rise)})`;
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, s * 2.2), 0, 7); ctx.fill();
  }
  if (front && angel) {                                                          // a glowing halo over the head and a few feathers drifting down
    const hy = py - H * 1.02 + Math.sin(t / 700) * H * .02;
    const hw = Math.round(H * .4), hh = Math.round(H * .12), pad = Math.ceil(H * .3);
    const hc = glowGet('halo', hw, hh, pad, g => { g.strokeStyle = 'rgb(255,240,170)'; g.lineWidth = Math.max(2, H * .05); g.shadowColor = '#ffe9a0'; g.shadowBlur = H * .25; g.beginPath(); g.ellipse(hw / 2, hh / 2, hw / 2, hh / 2, 0, 0, 7); g.stroke(); });
    ctx.globalAlpha = .8 + Math.sin(t / 250) * .15; ctx.drawImage(hc, px - hw / 2 - pad, hy - hh / 2 - pad, hw + pad * 2, hh + pad * 2); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 5; i++) { const f = (t / 3200 + i * .21) % 1, fx = px + Math.sin(t / 900 + i * 2) * H * .4 + (i - 2) * H * .1, fy = py - H * (.95 - f * .9);
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(Math.sin(t / 500 + i) * .8); ctx.globalAlpha = .85 * (1 - f); ctx.beginPath(); ctx.ellipse(0, 0, Math.max(1, H * .025), Math.max(2, H * .06), 0, 0, 7); ctx.fill(); ctx.restore(); }
  }
  if (fox || reap) {                                                             // 🦊 pink smoke (💀 dark red for the reaper): soft puffs curling up from the feet, swelling and fading
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 8; i++) {
      const u = (t / 2600 + i / 8) % 1, side = i % 2 ? 1 : -1; if ((i % 4 < 2) !== front) continue;   // half behind the body, half in front
      const x = px + side * H * (.18 + u * .22) + Math.sin(t / 700 + i * 1.7) * H * .06, y = py - H * (.02 + u * .8), r = H * (.07 + u * .16);
      ctx.fillStyle = reap ? `rgba(${150 + (i * 13) % 60},10,20,${(front ? .3 : .45) * Math.sin(u * Math.PI)})` : `rgba(255,${150 + (i * 13) % 60},${215 + (i * 7) % 30},${(front ? .3 : .42) * Math.sin(u * Math.PI)})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.arc(x + r * .6, y - r * .3, r * .7, 0, 7); ctx.arc(x - r * .55, y - r * .2, r * .6, 0, 7); ctx.fill();
    }
  }
  if (front && fairy) {                                                          // twinkling stars around her
    for (let i = 0; i < 6; i++) { const a = t / 1100 + i * 1.05, tw = .5 + .5 * Math.sin(t / 220 + i * 2), x = px + Math.cos(a) * H * .45, y = py - H * (.25 + (i % 3) * .28) + Math.sin(a * 1.3) * H * .06, r = Math.max(1.5, H * .04) * (.6 + tw * .8);
      ctx.fillStyle = `rgba(255,${i % 2 ? 235 : 200},255,${.5 + tw * .5})`; ctx.fillRect(x - r * .3, y - r, r * .6, r * 2); ctx.fillRect(x - r, y - r * .3, r * 2, r * .6); }
  }
  ctx.restore();
}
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
//#part vehicles.js
//#part bigsign.js
// ---- loading screen: shown from the moment you press "enter the city" until the town and the characters are ready to draw
const LD = { on: false, t0: 0, shown: 0, tip: 0 };
const LD_TIPS = ['มือใหม่ซื้อเบ็ดกับน้าเล็กไปตกปลาขาย หาเงินง่ายที่สุด', 'วัดอยู่บนสนามหญ้าใต้บ่อน้ำกลางเมือง ไหว้พระได้พรรายได้ +5%', 'สวนสนุกเล่นเครื่องเล่นแล้วพลังงานกับความสุขเพิ่ม', 'ที่ครัวใหญ่มีเกมหั่นผักผลไม้ ใครก็เล่นหาเงินได้', 'ทุกคนได้บ้านฟรี ไปที่หมู่บ้านจัดสรร แล้วชวนเพื่อนมาเที่ยวบ้าน', 'เครื่องร้อน? เปิดโหมดประหยัดแบตที่ ⚙️ ตั้งค่า', 'กดค้างปุ่มใช้งาน = วิ่ง'];
function loadScr(on) {
  const el = $('#loadScr'); if (!el) return;
  if (on) { if (LD.on) return; LD.on = true; LD.t0 = performance.now(); LD.shown = 0; el.classList.remove('hidden', 'out'); $('#ldTip').textContent = LD_TIPS[Math.floor(Math.random() * LD_TIPS.length)]; loadTick(); }
  else if (LD.on) { LD.on = false; el.classList.add('out'); setTimeout(() => { if (!LD.on) el.classList.add('hidden'); }, 380); }
}
{ let n = 0; const fx = $('.ldFx'), sc = $('#ldScore'), rd = $('#ldRider');   // tap the floating balloons (and honk the rider) while waiting
  fx && fx.addEventListener('pointerdown', e => { const i = e.target.closest('i'); if (!i || i.classList.contains('pop')) return; i.classList.add('pop'); n++;
    const b = document.createElement('b'); b.className = 'ldBoom'; b.textContent = n % 10 ? '💥+1' : '🎉+' + n; b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px'; $('#loadScr').appendChild(b); setTimeout(() => b.remove(), 650);
    sc.textContent = `💥 แตกไป ${n} ลูก` + (n >= 20 ? ' เก่งมาก!' : ''); try { FX.ensure(); FX.play(n % 10 ? 'pop' : 'levelup'); } catch (_) {} });
  fx && fx.addEventListener('animationiteration', e => e.target.classList.remove('pop'));
  rd && rd.addEventListener('pointerdown', () => { rd.classList.remove('hop'); void rd.getBoundingClientRect(); rd.classList.add('hop'); try { FX.ensure(); FX.play('ding'); } catch (_) {} }); }
function loadTick() {
  if (!LD.on) return;
  const steps = [['เชื่อมต่อเซิร์ฟเวอร์', ws && ws.readyState === 1, 1], ['เข้าสู่ระบบ', !!G, 1], ['โหลดภาพเมือง', !!atlasImg, 4], ['โหลดตัวละคร', !!chImg, 2], ['โหลดไอคอน', !!PXI.map, 1]];
  const tot = steps.reduce((a, s) => a + s[2], 0), done = steps.reduce((a, s) => a + (s[1] ? s[2] : 0), 0), cur = steps.find(s => !s[1]);
  const goal = done / tot, el = (performance.now() - LD.t0) / 1000, creep = cur ? Math.min(.9 * cur[2] / tot, el * .03) : 0;   // creep forward while waiting so it never looks stuck
  LD.shown = Math.max(LD.shown, Math.min(.99, goal + creep)); if (!cur) LD.shown = 1;
  $('#ldFill').style.setProperty('--p', LD.shown.toFixed(3)); $('#ldPct').textContent = Math.floor(LD.shown * 100) + '%'; { const r = $('#ldRider'); if (r) r.style.left = (LD.shown * 100).toFixed(1) + '%'; }   // 🛵 rides along the bar to the home
  $('#ldMsg').textContent = cur ? 'กำลังพากลับบ้าน...' : 'ถึงบ้านแล้ว!';
  if (el > 4 && Math.floor(el / 4) !== LD.tip) { LD.tip = Math.floor(el / 4); const tp = $('#ldTip'); tp.textContent = LD_TIPS[(LD.tip * 3) % LD_TIPS.length]; tp.classList.remove('in'); void tp.offsetWidth; tp.classList.add('in'); }
  if (!cur && me) return setTimeout(() => loadScr(false), 250);
  setTimeout(loadTick, 120);
}
//#part ads.js
//#part promovideo.js
//#part network.js
//#part chatbox.js
//#part toasts.js
//#part hud.js
//#part music.js
//#part cave.js
// 💞 closeness, rings, proposals and the wedding (the arch in the temple) · the same data drives the phone's couple app
let WEDI = null, WEDDIV = false;
function wedHtml(st, phone) {
  const W = WEDI; if (!W || Date.now() - W._t > 3000) send({ t: 'wedinfo' }); if (!W) return '<h2>💒 ซุ้มแต่งงาน</h2><div class="sub">กำลังโหลด...</div>';
  G.rings = W.rings;
  const bar = v => `<span style="display:inline-block;width:70px;height:7px;border-radius:4px;background:#f3d0dc;vertical-align:middle;overflow:hidden"><span style="display:block;height:100%;width:${Math.min(100, v / W.need * 100)}%;background:#e0508a"></span></span> ${Math.min(v, W.need)}/${W.need}`;
  let h = `<h2>${phone ? '💞 คู่รัก' : '💒 ซุ้มแต่งงาน'}</h2>`;
  if (W.wed) h += `<div class="jobbox">💒 ${esc(W.wed.an)} กับ ${esc(W.wed.bn)} ${W.wed.began ? 'กำลังทำพิธีอยู่!' : 'กำลังจะแต่งงาน (รอทั้งคู่มาที่ซุ้ม)'}${!phone && W.wed.began && !W.wed.me ? '<br>' + B('🎉 อวยพร รับขนมแต่งงาน', { t: 'act', st, a: 'bless' }, 'primary') : ''}</div>`;
  if (W.spouse) {
    const S = W.spouse, R = W.rings[S.ring];
    h += `<div class="item"><div class="em">${R ? `<canvas data-spr="ring_${S.ring}" width="40" height="40"></canvas>` : '💞'}</div><div class="nm"><b>คู่ของ ${esc(S.name)}</b><small>${R?.name || ''} · แต่งเมื่อ ${new Date(S.since).toLocaleDateString('th-TH')} · ${S.on ? '🟢 ออนไลน์' : 'ออฟไลน์'}</small></div></div>
      <div class="jobbox">💗 ความรัก <b>${S.lp || 0}</b> · ขั้น <b>${S.tier.name}</b>${S.tier.next ? ` (อีก ${S.tier.next - (S.lp || 0)} ถึงขั้นถัดไป)` : ' (ขั้นสูงสุด)'}<br>
        วันนี้ ${S.today}/${W.loveDay} · สัปดาห์นี้ ${S.wn} 💗<br>${S.near ? '✅ อยู่ใกล้คู่ตอนนี้: ความรักเพิ่ม และรายได้ +10%' : 'อยู่ใกล้คู่ (ไม่เกิน 6 ช่อง) ความรักจะเพิ่มทุก 2 นาที และทำงานได้เงิน +10%'}</div>
      <div class="grid2">${B('💞 ไปหาคู่', { fn: 'spGo' }, 'primary', !S.on)}${B('🏡 ไปบ้านคู่', { fn: 'spHome' }, '', !S.on)}</div>
      ${WEDDIV ? `<div class="jobbox">หย่าแล้วต้องรอ 7 วันถึงแต่งใหม่ได้ และแหวนไม่คืน ${B('💔 ยืนยันหย่า', { fn: 'spDiv' }, 'warn')}</div>` : B('💔 หย่า', { fn: 'spDivAsk' })}`;
  } else if (!phone) {
    h += W.ring ? `<div class="sub">มี ${W.rings[W.ring].icon} ${W.rings[W.ring].name} แล้ว · เลือกเพื่อนสนิทที่ออนไลน์อยู่แล้วกดขอแต่งงาน</div>`
      : `<div class="sub">ซื้อแหวนก่อน แล้วขอเพื่อนสนิทแต่งงาน (ความสนิทครบ ${W.need} ❤️)</div><div class="list">${Object.entries(W.rings).map(([k, R]) => `<div class="item"><div class="em"><canvas data-spr="ring_${k}" width="40" height="40"></canvas></div><div class="nm"><b>${R.name}</b><small>${k === 'diamond' ? 'ชื่อคู่เรืองแสงระดับตำนาน · พลุมหาพลุตอนแต่ง' : k === 'gold' ? 'ชื่อคู่สีทอง' : 'แหวนคู่เรียบหรู'}</small></div>${B(R.gems ? `💎${R.gems}` : money(R.price), { t: 'act', st, a: 'buy', tier: k }, 'primary')}</div>`).join('')}</div>`;
  }
  if (phone) h += `<div class="secT" style="margin-top:8px">👑 คู่รักประจำสัปดาห์</div><div class="sub">สิ้นสัปดาห์: ที่ 1 ได้ฉายา 👑 คู่รักแห่งเมือง 7 วัน + 💎30 คนละ · ที่ 2 💎20 · ที่ 3 💎10</div>
    <div class="list">${W.top.length ? W.top.map((x, i) => `<div class="item"><div class="em">${['🥇', '🥈', '🥉'][i] || '💞'}</div><div class="nm"><b>${esc(x.an)} 💞 ${esc(x.bn)}</b><small>${x.n} 💗 สัปดาห์นี้</small></div></div>`).join('') : '<div class="sub">ยังไม่มีคู่ไหนสะสมความรักสัปดาห์นี้</div>'}</div>`;
  const list = W.list.filter(x => x.mut);
  h += `<div class="secT" style="margin-top:8px">❤️ ความสนิทกับเพื่อน</div><div class="sub">ได้ +1 ทุก 2 นาทีที่อยู่ใกล้กัน (ทั้งคู่ต้องบันทึกเบอร์กันและกัน) · วันละไม่เกิน ${W.day}</div>
    <div class="list">${list.length ? list.map(x => `<div class="item"><div class="em">${x.v >= W.need ? '💞' : '🤝'}</div><div class="nm"><b>${esc(x.n)}</b><small>${bar(x.v)}${x.sp ? ' · แต่งงานแล้ว' : ''}${x.id ? '' : ' · ออฟไลน์'}</small></div>${!phone && W.ring && !W.spouse && x.v >= W.need && x.id && !x.sp ? B('💍 ขอแต่งงาน', { t: 'act', st, a: 'propose', id: x.id }, 'primary') : ''}</div>`).join('') : '<div class="sub">ยังไม่มีเพื่อนที่บันทึกเบอร์กันทั้งสองฝ่าย</div>'}</div>`;
  return h;
}
// 📅 events calendar: every timed event in one place, each row opens the event
let CAL = null;
function calHtml() {
  const C = CAL; if (!C) return '<h2>📅 กิจกรรม</h2><div class="sub">กำลังโหลด...</div>';
  const left = t => { const m = Math.max(0, Math.round((t - (Date.now() + clockOff)) / 60000)); return m < 60 ? `อีก ${m} นาที` : m < 1440 ? `อีก ${Math.floor(m / 60)} ชม. ${m % 60} นาที` : `อีก ${Math.floor(m / 1440)} วัน ${Math.floor(m % 1440 / 60)} ชม.`; };
  const row = (ic, title, sub, btn) => `<div class="item"><div class="em">${ic}</div><div class="nm"><b>${title}</b><small>${sub}</small></div>${btn || ''}</div>`;
  const day = 864e5, soon = C.fc.end || C.fc.at - (Date.now() + clockOff) < 3600e3, wk = C.weekEnd - (Date.now() + clockOff) < day;   // "now" = running, or starting / closing within the hour / day
    const rows = [[soon, row('🎣', C.fc.end ? '<span style="color:#e05555">กำลังแข่งตกปลา!</span>' : 'แข่งตกปลา ทุกวัน 20:00', C.fc.end ? `จบ${left(C.fc.end)} · ไปที่ท่าตกปลาเลย` : `เริ่ม${left(C.fc.at)} · ปลาตัวหนักสุดชนะ ${money(C.prize)}`)],
    [wk, row('🏆', 'ประมูลประจำสัปดาห์', C.auc ? `${esc(C.auc.name)} · ${C.auc.bid ? `${money(C.auc.bid)} โดย ${esc(C.auc.by)}` : 'ยังไม่มีคนเสนอ'} · ปิด${left(C.weekEnd)}` : 'ของชุดนี้ขายหมดแล้ว', B('ดู', { fn: 'openAuc' }))],
    [wk, row('🏡', 'ประกวดบ้านสวย', `${C.home ? `นำอยู่: ${esc(C.home.n)} ❤️ ${C.home.hearts}` : 'ยังไม่มีใครได้หัวใจ'} · ตัดสิน${left(C.weekEnd)}`, B('ดู', { fn: 'openHomes' }))],
    [C.lotto - (Date.now() + clockOff) < 3600e3, row('🎟️', 'หวยเมือง', `ออก${left(C.lotto)}`)],
    [C.xmas, row('🔨', 'โรงช่างคราฟ', C.xmas ? '🎄 เดือนนี้มีเกล็ดหิมะ ❄️ + สูตรคริสต์มาส!' : 'ลานหญ้าตรงข้ามธนาคาร · 🎄 สูตรคริสต์มาสเปิด 1 ธ.ค.')],
  ];
  const now = rows.filter(r => r[0]).map(r => r[1]).join(''), rest = rows.filter(r => !r[0]).map(r => r[1]).join('');
  return `<h2>📅 กิจกรรม</h2>${evBanners()}<div class="secT">🔥 ตอนนี้</div><div class="list">${now || '<div class="sub">ตอนนี้ยังไม่มีกิจกรรมที่กำลังจะเริ่ม ดูด้านล่าง</div>'}</div>
    ${rest ? `<details style="margin-top:6px"><summary class="secT" style="cursor:pointer">📅 กิจกรรมอื่น (${rows.filter(r => !r[0]).length})</summary><div class="list">${rest}</div></details>` : ''}`;
}

// 🏆 weekly auction: one-of-a-kind furniture, bid in baht (money is held while you lead, handed back if outbid)
let AUC = null;
function aucWHtml() {
  const A = AUC; if (!A) return '<h2>🏆 ประมูลประจำสัปดาห์</h2><div class="sub">กำลังโหลด...</div>';
  if (!A.lot) return '<h2>🏆 ประมูลประจำสัปดาห์</h2><div class="sub">ของประมูลชุดนี้ขายหมดแล้ว รอชุดใหม่นะ</div>';
  const end = new Date(A.ends).toLocaleString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return `<h2>🏆 ประมูลประจำสัปดาห์</h2><div class="sub">ของชิ้นนี้มี<b>ชิ้นเดียวในเมือง</b> เรืองแสง ✨ · ปิดประมูล ${end} · เงินถูกหักตอนเสนอราคา ถ้ามีคนแซงได้เงินคืนทันที</div>
    <div class="look fcard on" style="margin:8px auto;max-width:200px"><canvas data-spr="${A.spr}" width="96" height="80"></canvas><small>${esc(A.name)}</small><em>ความสบาย +${A.comfort}</em></div>
    <div class="sub">ราคาตอนนี้ <b>${A.bid ? money(A.bid) : 'ยังไม่มีคนเสนอ'}</b>${A.by ? ` โดย <b>${esc(A.by)}</b>${A.mine ? ' (คุณ)' : ''}` : ''}</div>
    ${A.mine ? '<div class="jobbox">👑 คุณนำการประมูลอยู่</div>' : `<div class="grid2"><input id="aucWAmt" type="number" inputmode="numeric" min="${A.min}" step="100" value="${A.min}">${B('🏆 เสนอราคา', { fn: 'aucWBid' }, 'primary', me.money < A.min)}</div><div class="sub">ขั้นต่ำ ${money(A.min)} · มีเงิน ${money(me.money)}</div>`}`;
}
// 🤖 person-check: a button at a random spot; tapping it with a real finger lets work go on
function hcShow(m) {
  document.getElementById('hcBox')?.remove();
  const d = document.createElement('div'); d.id = 'hcBox';
  d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(20,10,30,.55);touch-action:none';
  d.innerHTML = `<div style="position:absolute;left:50%;top:10%;transform:translateX(-50%);color:#fff;font-weight:bold;text-align:center;font-size:15px;text-shadow:0 2px 3px #000">🤖 ป้องกันโปรแกรมช่วยเล่น<br>แตะปุ่มด้านล่างเพื่อยืนยันว่าเป็นคนจริง${m.sec ? ` (${m.sec} วิ)` : ''}</div>
    <button style="position:absolute;left:${(m.x * 100).toFixed(1)}%;top:${(m.y * 100).toFixed(1)}%;transform:translate(-50%,-50%);padding:14px 22px;border-radius:18px;border:3px solid #fff;background:#3ecf6a;color:#fff;font-size:18px;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,.4)">🙋 ฉันเป็นคนจริง</button>`;
  d.querySelector('button').onclick = e => { if (!e.isTrusted) return; send({ t: 'hc', tok: m.tok }); d.remove(); };
  document.body.appendChild(d);
}
// clicks and taps made by a script (not a finger) are dropped; the code's own .click() calls happen inside a real tap, so they pass
let lastReal = 0, untrSent = 0;
for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'keydown', 'keyup']) addEventListener(ev, e => { if (e.isTrusted) lastReal = Date.now(); }, { capture: true, passive: true });
for (const ev of ['click', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'keydown']) addEventListener(ev, e => {
  if (e.isTrusted || Date.now() - lastReal < 800) return;
  e.stopImmediatePropagation(); e.preventDefault?.();
  if (Date.now() - untrSent > 60000) { untrSent = Date.now(); send({ t: 'untr' }); }
}, { capture: true });
// 🎆 fireworks over the fountain square (bursts scheduled when the message arrives; drawn only while you are in town)
const FW_AT = { x: 50, y: 33.6 }; let FWB = [];
function fwShow(m) {
  const f = G.fireworks?.[m.k]; if (!f) return;
  toast(`🎆 ${m.n} จุดพลุ${f.name}ที่ลานน้ำพุ!`, '🎆');
  const t0 = performance.now();
  for (let i = 0; i < f.n; i++) FWB.push({ t: t0 + Math.random() * f.dur * 1000, x: FW_AT.x + (Math.random() - .5) * 9, y: FW_AT.y - 5 - Math.random() * 4, h: Math.floor(Math.random() * 360), big: m.k === 'l' && Math.random() < .3 });
}
function drawFw(X, Y) {
  if (!FWB.length) return; const now = performance.now(); FWB = FWB.filter(b => now - b.t < 2000);
  if (areaOf(me.x, me.y)?.id !== 'town') return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const b of FWB) {
    const e = (now - b.t) / 1000; if (e < 0) continue;
    const bx = b.x * TS + X, by = b.y * TS + Y, up = Math.min(1, e / .6);
    if (e < .6) { ctx.fillStyle = `hsl(${b.h},100%,75%)`; ctx.fillRect(bx - 2, by + (1 - up) * TS * 5 - 2, 4, 6); continue; }   // the rocket going up
    const k = (e - .6) / 1.4, r = TS * (b.big ? 3.4 : 2) * Math.sqrt(k), a = 1 - k;
    for (let i = 0; i < 28; i++) { const ang = i / 28 * Math.PI * 2; ctx.fillStyle = `hsla(${(b.h + i * 4) % 360},100%,65%,${a})`; ctx.beginPath(); ctx.arc(bx + Math.cos(ang) * r, by + Math.sin(ang) * r + k * k * TS, Math.max(1, 3 * a), 0, 7); ctx.fill(); }
  }
  ctx.restore();
}
// 🏡 house contest: the ❤️ button shows while you stand in someone else's home or yard
let HOMES = null;
function homesPanel() {
  const H = HOMES; if (!H) return '<h2>🏡 บ้านสวย</h2><div class="sub">กำลังโหลด...</div>';
  const pz = H.prizes.map((p, i) => `${['🥇', '🥈', '🥉'][i]} ${money(p.money)} + 💎x${p.gshard}`).join(' · ');
  const open = H.open.length ? H.open.map(o => `<div class="item"><div class="em">🏠</div><div class="nm"><b>${esc(o.n)}</b><small>❤️ ${o.h} สัปดาห์นี้ · ความสบาย ${o.c}</small></div>${o.me ? '<small>บ้านฉัน</small>' : B('ไปเยี่ยม', { fn: 'homeVisit', id: o.id }, 'primary')}</div>`).join('') : '<div class="sub">ตอนนี้ยังไม่มีบ้านเปิดอยู่</div>';
  const top = H.board.length ? H.board.map((x, i) => `<div class="item"><div class="em">${['🥇', '🥈', '🥉'][i] || i + 1}</div><div class="nm"><b>${esc(x.n)}</b></div><small>❤️ ${x.hearts}</small></div>`).join('') : '<div class="sub">ยังไม่มีใครได้หัวใจสัปดาห์นี้</div>';
  return `<h2>🏡 ประกวดบ้านสวย</h2><div class="sub">เข้าไปเยี่ยมบ้านคนอื่นแล้วกด ❤️ ได้บ้านละ 1 ครั้งต่อวัน (ไอดีอายุ 3 วันขึ้นไปถึงนับคะแนน) · รีเซ็ตทุกวันจันทร์ · รางวัล ${pz} · อันดับ 1 ได้ฉายา 🏡 บ้านสวยที่สุดในเมือง 7 วัน · บ้านคุณสัปดาห์นี้ ❤️ ${H.mine}</div>
    <div class="secT">🏆 อันดับสัปดาห์นี้</div><div class="list">${top}</div><div class="secT" style="margin-top:10px">🏠 บ้านที่เปิดอยู่ตอนนี้</div><div class="list">${open}</div>`;
}
const homeHere = () => { const A = me && areaOf(me.x, me.y); if (!A) return null; const y = /^yard(\d+)$/.exec(A.id || ''); return y ? +y[1] : A.house ?? null; };
setInterval(() => {
  const i = homeHere(), vis = i != null && i !== me?.house;
  $('#likeBtn')?.classList.toggle('hidden', !vis);
  let sb = $('#homeSocBar');
  if (!sb && $('#likeBtn')) {
    sb = document.createElement('div'); sb.id = 'homeSocBar'; sb.className = 'hidden';
    sb.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:25;display:flex;gap:6px;pointer-events:auto';
    sb.innerHTML = '<button type="button" id="hWaterBtn" style="padding:6px 11px;border-radius:999px;border:2px solid #3a8ad8;background:#e8f4ff;color:#154a80;font:700 12px Mitr,sans-serif;box-shadow:0 3px 8px rgba(0,0,0,.25);cursor:pointer">💧 รดน้ำสวนเพื่อน</button><button type="button" id="hDineBtn" style="padding:6px 11px;border-radius:999px;border:2px solid #d4892a;background:#fff4df;color:#6b3c08;font:700 12px Mitr,sans-serif;box-shadow:0 3px 8px rgba(0,0,0,.25);cursor:pointer">🍽️ กินข้าวบ้านเพื่อน</button>';
    document.body.appendChild(sb);
    $('#hWaterBtn').onclick = () => { FX.play('click'); send({ t: 'homeact', op: 'water' }); };
    $('#hDineBtn').onclick = () => { FX.play('click'); send({ t: 'homeact', op: 'dine' }); };
  }
  if (sb) sb.style.display = vis ? 'flex' : 'none';
}, 1000);
$('#likeBtn').onclick = () => { FX.play('click'); send({ t: 'homelike' }); };
$('#restBtn').onclick = () => { if (!me || me.down) return; FX.play('click'); send({ t: 'rest', on: me.pose !== 'rest' }); };
// running: toggle with the 🏃 button, or hold Shift on a keyboard
let running = false, shiftRun = false, runSetT = 0;
const canRun = () => !!me && me.energy > G.run.minEnergy && !me.down;
function setRun(on) { if (on && wwIsWolf()) on = false; if (on && !canRun()) { if (me) toast('เหนื่อยเกินไป วิ่งไม่ไหว พักหรือกินอะไรก่อน', '🥵', false); on = false; } if (on === running) return; running = on; runSetT = performance.now(); send({ t: 'run', on }); $('#actBtn').classList.toggle('run', on); $('#runBtn').classList.toggle('on', on); }
$('#runBtn').onclick = () => { FX.play('click'); setRun(!running); };
$('#bagBtn').onclick = () => { FX.play('click'); panel?.kind === 'bag' ? closePanel() : openPanel({ kind: 'bag' }); };
$('#begBtn').onclick = () => { if (!me || me.down) return; FX.play('click'); send({ t: 'beg', on: me.pose !== 'beg' }); };
$('#talkBtn').onclick = () => talk();
$('#updBtn').onclick = () => location.reload();
// emoji over your head
// 😊 painted emotes (tools/cut_emotes.py -> assets/emotes.webp, 6 x 4 cells of 96px); the key is still an emoji so old messages / AI players keep working
const EMO_KEYS = ['😊', '😂', '😜', '😍', '😘', '☺️', '😢', '😭', '😱', '😵', '😠', '😡', '😴', '🤩', '🤔', '💡', '😅', '😎', '👍', '🙏', '👋', '✌️', '🫰', '👏'];
const EMO_ALIAS = { '😀': '😊', '💤': '😴', '❤️': '🫰', '🎉': '👏', '❓': '🤔', '🔥': '😡' };
const EMOJIS = EMO_KEYS;
const EMO_SHEET = new Image(); EMO_SHEET.src = 'assets/emotes.webp?v=1';
function drawEmo(e, x, y, sz) {   // a painted emote centred on x, y (falls back to the emoji when it has no picture)
  const i = EMO_KEYS.indexOf(EMO_ALIAS[e] || e);
  if (i >= 0 && EMO_SHEET.complete && EMO_SHEET.naturalWidth) { ctx.drawImage(EMO_SHEET, (i % 6) * 96, (i / 6 | 0) * 96, 96, 96, x - sz / 2, y - sz / 2, sz, sz); return; }
  ctx.font = `${Math.round(sz * .8)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y);
}
$('#emoPick').innerHTML = EMO_KEYS.map((e, i) => `<button data-e="${e}" aria-label="emote ${i + 1}"><i class="emoI" style="background-position:${(i % 6) * 20}% ${(i / 6 | 0) * 100 / 3}%"></i></button>`).join('');
$('#emoPick').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { send({ t: 'emo', e: b.dataset.e }); $('#emoPick').classList.add('hidden'); });
$('#emoBtn').onclick = () => { FX.play('click'); $('#emoPick').classList.toggle('hidden'); };
// the admin's announcement scrolls across the top now and then (nothing to show = no ticker)
const TICKER_DEFAULT = '';
let tickerAnn = '';
function setTicker(text) { if ((text || '') !== tickerAnn) showTicker.n = 0; tickerAnn = text || ''; const t = [...tickerAnn]; $('#ticker').firstElementChild.textContent = tickerAnn ? '📢 ' + (t.length > 40 ? t.slice(0, 38).join('') + '… แตะอ่าน' : tickerAnn) : TICKER_DEFAULT; }   // short: a long line was cut mid-sentence
$('#ticker').onclick = () => { if (tickerAnn) popup(`📢 ${esc(tickerAnn)}`, [['👌 โอเค', 'primary', () => { }]]); };
function showTicker() { const t = $('#ticker'); if (!G || !tickerAnn || (showTicker.n = (showTicker.n || 0) + 1) > 2) return; /* each announcement runs twice, then stays quiet */ t.classList.remove('hidden'); const sp = t.firstElementChild; sp.style.animation = 'none'; void sp.offsetWidth; sp.style.animation = ''; setTimeout(() => t.classList.add('hidden'), 16500); }
setTimeout(showTicker, 8000); setInterval(showTicker, 180000);
// away from the keyboard: no touch / key for 2 minutes = "ไม่อยู่"
let lastInput = performance.now(), afkSent = false;
const poke = () => { lastInput = performance.now(); if (afkSent) { afkSent = false; send({ t: 'afk', on: false }); } };
['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(e => addEventListener(e, poke, { passive: true, capture: true }));
setInterval(() => { if (G && me && !afkSent && performance.now() - lastInput > 120000) { afkSent = true; send({ t: 'afk', on: true }); } }, 5000);

// ------------------------------------------------------------------ areas & collision
let AREA = {};
const areaOf = (x, y) => G?.areas.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || null;   // the town comes first: its park / football zones read as 'town'
const zoneOf = (x, y) => G?.areas.find(r => r.in && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)?.id || areaOf(x, y)?.id;
const roomOf = (x, y) => { const a = areaOf(x, y); return a && a.kind === 'room' ? a : null; };
const mapOf = id => { const a = AREA[id]; return a ? (a.kind === 'room' ? a.area : a.id) : 'town'; };
const tileAt = (x, y) => (x < 0 || y < 0 || x >= G.map.w || y >= G.map.h) ? ' ' : G.map.tiles[y][x];
const solid = (x, y) => G.solid.includes(tileAt(Math.floor(x), Math.floor(y)));
// the client checks with the full radius; the server allows a hair less, so rounding never causes a rejection
// home yards: which zone a spot is in, and whether the owner has opened it up yet
const yZone = (x, y) => clamp(Math.floor((x - 1) / G.yard.zw), 0, 2) + 3 * clamp(Math.floor((y - 1) / G.yard.zh), 0, 2);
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
const yardLocked = (x, y) => { if (x < G.yard.x0) return false; const a = areaOf(x, y); return !!a?.yard && !yzOpen(a.house, yZone(x - a.x, y - a.y)); };
const blockedAt = (x, y) => { const r = G.radius; return yardLocked(x, y) || houseLocked(x - r, y - r) || houseLocked(x + r, y - r) || houseLocked(x - r, y + r) || houseLocked(x + r, y + r) || solid(x - r, y - r) || solid(x + r, y - r) || solid(x - r, y + r) || solid(x + r, y + r) || roomWalls.some(b => x + r > b[0] && x - r < b[1] && y + r > b[2] && y - r < b[3]); };

//#part input.js
//#part tapwalk.js
//#part football.js
//#part interaction.js
//#part mainloop.js
//#part drawing.js
//#part petscook.js
//#part trashrun.js
//#part riders.js
//#part missions.js
//#part zombie.js
//#part werewolf.js
//#part amusement.js
//#part temple.js
//#part wanderers.js
//#part haunted.js
//#part stranger.js
//#part watbells.js
//#part ranch.js
//#part watgate.js
//#part jobstaff.js
//#part panels.js
//#part fair.js
//#part loykrathong.js
//#part loginevent.js
//#part loginscreen.js
//#part icu.js
//#part dialogbox.js
//#part daily.js
//#part profile.js
//#part stockpanel.js
//#part shadowletters.js
//#part gang.js
//#part wallpaper.js
// ------------------------------------------------------------------ map readability
const nightLevel = () => clamp((0.2 - Math.cos((hourNow() / 24 - 0.5) * Math.PI * 2)) / 1.2, 0, 0.55);
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  return `rgb(${Math.round((t - r) * p + r)},${Math.round((t - g) * p + g)},${Math.round((t - b) * p + b)})`;
}
const signCache = new Map();
try { document.fonts?.ready?.then(() => { signCache.clear(); textWCache.clear(); TBOX.clear(); }); document.fonts?.addEventListener?.("loadingdone", () => { signCache.clear(); textWCache.clear(); TBOX.clear(); }); } catch { }   // Safari draws blank text while a web font loads: redraw the tags once fonts arrive
// 💳 VIP level card in the name tag: a little bank card coloured by level, the number in the middle
const VIP_CARD = [null, ['#e7a35f', '#9c5a1f'], ['#eef2f7', '#98a3b3'], ['#ffe066', '#d99a00'], ['#7ff0e0', '#1ea89a'], ['#ff8be0', '#8b5cff']];
function vipCard(g, x, y, w, fs, lv, glow) {   // glow = ✨ topped up this month (server/vip.js MONTH)
  const [c1, c2] = VIP_CARD[Math.min(5, Math.max(1, lv | 0))], h = fs * 1.02, t = y - h / 2 + fs * .04;
  const gr = g.createLinearGradient(x, t, x + w, t + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  g.save(); if (glow) { g.shadowColor = '#fff6b0'; g.shadowBlur = fs * .7; }
  g.fillStyle = gr; g.beginPath(); g.roundRect(x, t, w, h, h * .18); g.fill(); g.shadowBlur = 0;
  if (glow) { const sh = g.createLinearGradient(x, t, x + w, t + h); sh.addColorStop(.35, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.75)'); sh.addColorStop(.65, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 1, t + h * .14, w - 2, h * .14);   // magnetic stripe
  g.font = `900 ${Math.round(fs * .82)}px 'Mitr','Noto Sans Thai',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = Math.max(2, fs * .2); g.strokeStyle = 'rgba(40,24,8,.85)'; g.strokeText(String(lv), x + w / 2, t + h * .6); g.fillStyle = '#fff'; g.fillText(String(lv), x + w / 2, t + h * .6);
  if (glow) { g.font = `${Math.round(fs * .6)}px sans-serif`; g.fillText('✨', x + w - fs * .05, t + fs * .05); }
  g.restore();
}
// 📏 where a text really lands, from the pixels: drawn once, centred, on a scratch canvas. The browser's own width can be
// off for Thai + emoji (iPad Safari by a lot, some Android a little), so tags sized from it spilled out of their pill.
// -> { dx: nudge to add to a centred x, w: drawn width } (CSS px, cached per font + text)
const TBOX = new Map();
function textBox(t, font = ctx.font) {
  const k = font + '|' + t; let b = TBOX.get(k); if (b) return b;
  const c = textBox.c || (textBox.c = document.createElement('canvas')), g = c.getContext('2d', { willReadFrequently: true });
  g.font = font; const est = g.measureText(t).width, fs = +(/([\d.]+)px/.exec(font)?.[1] || 16);
  const W = Math.ceil(est * 2 + fs * 6), H = Math.ceil(fs * 3); c.width = W; c.height = H;   // resizing resets the font
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(t, W / 2, H / 2);
  const d = g.getImageData(0, 0, W, H).data; let x0 = -1, x1 = -1;
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 8) { if (x0 < 0) x0 = x; x1 = x; break; }
  b = x0 < 0 ? { dx: 0, w: est } : { dx: W / 2 - (x0 + x1 + 1) / 2, w: x1 - x0 + 1 };
  if (TBOX.size > 2000) TBOX.clear(); TBOX.set(k, b); return b;
}
function sign(text, x, y, o = {}) {
  const fs = Math.max(10, Math.round(o.size || TS * .36)), h = o.h || fs * 1.55;
  const key = `${text}|${fs}|${h}|${o.bg || ''}|${o.border || ''}|${o.color || ''}|${o.vl || ''}${o.vg ? '*' : ''}|${DPR}`;
  let c = signCache.get(key);
  if (!c) {
    const font = `700 ${fs}px 'Mitr','Noto Sans Thai',sans-serif`, parts = text.split('\u0001'), CW = fs * 1.5, pad = 2;   // \u0001 = 💳 VIP card
    const bx = parts.map(t => textBox(t, font)), w = bx.reduce((s, b) => s + b.w, 0) + (parts.length - 1) * (CW + 4) + fs * .9;
    c = document.createElement('canvas'); c.width = Math.ceil((w + pad * 2) * DPR); c.height = Math.ceil((h + pad * 2) * DPR); c.w = w + pad * 2; c.h = h + pad * 2;
    const g = c.getContext('2d'); g.scale(DPR, DPR); g.translate(pad + w / 2, pad + h / 2);
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = o.bg || 'rgba(58,36,20,.88)'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill();
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = 2; g.stroke(); }
    g.fillStyle = o.color || '#fff';
    let x = -w / 2 + fs * .45;   // each part centred in its own measured slot
    parts.forEach((t, i) => { g.fillStyle = o.color || '#fff'; g.fillText(t, x + bx[i].w / 2 + bx[i].dx, fs * .04); x += bx[i].w; if (i < parts.length - 1) { vipCard(g, x + 2, 0, CW, fs, o.vl, o.vg); x += CW + 4; } });
    if (signCache.size > 400) signCache.delete(signCache.keys().next().value);
    signCache.set(key, c);
  }
  ctx.drawImage(c, Math.round((x - c.w / 2) * DPR) / DPR, Math.round((y - c.h / 2) * DPR) / DPR, c.w, c.h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';   // callers draw text after a sign with these (setting the font every time is slow)
}
const PAX = new Map();
let STN_M = null;   // id -> station (a find over ~1,000 stations was run several times a frame)
const STN = id => { if (id === 'water') return waterNear; if (STN_M?.src !== G.stations) { STN_M = new Map(G.stations.map(s => [s.id, s])); STN_M.src = G.stations; } return STN_M.get(id); };
let atlas = null, atlasImg = null;
let PET_AT = null, petImg = null;
fetch('assets/pets.json?v=6').then(r => r.json()).then(j => { PET_AT = j; }).catch(() => { });
// 🐾 pets.webp is big (≈21 MB once decoded): fetched the first time a pet is actually drawn, not for everyone at login
let petAsked = false; const petGet = () => { if (!petImg && !petAsked) { petAsked = true; const im = new Image(); im.onload = () => { petImg = im; }; im.onerror = () => { petAsked = false; }; im.src = 'assets/pets.webp?v=8'; } return petImg; };
// 📱 phones get the half-size atlas (~25 MB decoded instead of ~100 MB: iPhones were reloading to a white screen, and it draws faster);
// halving every sprite rectangle and the tile size keeps every draw call the same
const HALF_ATLAS = TOUCH_UI || IOS || LITE;
const AV = 'v71';   // atlas version: bump after any atlas rebuild (the texture atlas below uses it too, so phones never mix an old picture with a new map)
fetch(`assets/atlas.json?v=${AV}`).then(r => r.json()).then(j => {
  if (HALF_ATLAS) { j.tile /= 2; for (const k in j.sprites) j.sprites[k] = j.sprites[k].map(v => v / 2); }
  atlas = j; const im = new Image(); im.onload = async () => { if (!HALF_ATLAS) try { atlasImg = await createImageBitmap(im); return; } catch { } atlasImg = im; };   // PC: decoded once and kept (a plain image of this size was re-decoded on first use / after the browser dropped it: 100+ ms freezes)
  im.src = 'assets/' + (SNOW ? 'atlas_snow' : 'atlas') + (HALF_ATLAS ? '_half' : '') + '.webp?v=' + AV;
});
// 📱 phones: buildings, trees, props and cars are drawn from their own full-size file (assets/bld/), loaded when near and dropped when far,
// so they stay sharp (the half atlas made shops blurry) without the memory of the full atlas; until one arrives the half atlas stands in
const SHARP_OK = (name, s) => s[2] * s[3] >= 250 && !name.startsWith('g_') && !name.startsWith('fl_');   // half-atlas size; tools/build_half_atlas.py exports the same set (1000+ px full size)
const BLDI = new Map(), BLDQ = []; let bldBusy = 0, bldT = 0;   // name -> { img, ok, used } · waiting names · loads in flight · seconds tick
setInterval(() => bldT++, 1000);
function bldPump() {
  while (bldBusy < 4 && BLDQ.length) {
    const e = BLDI.get(BLDQ.shift()); if (!e || e.img.src) continue;
    bldBusy++; const done = ok => { bldBusy--; if (ok) e.ok = true; else e.bad = true; bldPump(); };
    e.img.onload = () => (e.img.decode ? e.img.decode() : Promise.resolve()).then(() => done(1), () => done(1));   // decode before the first draw: no hitch mid-frame
    e.img.onerror = () => done(0); e.img.src = `assets/bld/${e.n}${SNOW ? '_s' : ''}.webp?v=${AV}`;
  }
}
function bldImg(name) {
  let e = BLDI.get(name);
  if (!e) { e = { n: name, img: new Image(), ok: false, used: 0 }; BLDI.set(name, e); BLDQ.push(name); bldPump(); }
  e.used = bldT; return e.ok ? e.img : null;
}
if (HALF_ATLAS) setInterval(() => { for (const [k, e] of BLDI) if (bldT - e.used > 30 && (e.ok || e.bad)) { e.img.src = ''; BLDI.delete(k); } }, 10e3);   // not drawn for 30 s = far away: let it go
// draw atlas sprite `name` (rect s) at dx,dy,dw,dh: the sharp single file on phones once it is in, else the atlas
function aDraw(name, s, dx, dy, dw, dh) {
  const bi = HALF_ATLAS && SHARP_OK(name, s) && bldImg(name); ctx.imageSmoothingEnabled = true;   // (some pixel-art drawers leave it off: cars came out blocky)
  if (bi) ctx.drawImage(bi, dx, dy, dw, dh); else ctx.drawImage(atlasImg, s[0], s[1], s[2], s[3], dx, dy, dw, dh);
}
let TEXA = null;   // 📱 with the half atlas, the ground/floor textures come from a small full-size sheet so lawns and floors stay sharp
if (HALF_ATLAS) fetch(`assets/atlas_tex.json?v=${AV}`).then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { TEXA = { ...j, img: im }; gCache.clear(); }; im.src = 'assets/' + (SNOW ? 'atlas_snow' : 'atlas') + '_tex.webp?v=' + AV; }).catch(() => { });   // ❄️ the snowy atlas is baked ahead (tools/build_snow_atlas.js): building it on the phone ran iPhones out of memory
// ❄️ winter: the lawns are snow and trees / bushes carry snow on top. Done once on a copy of the atlas when it loads,
// so every place that draws grass or a tree (ground chunks, the map edge, shop thumbnails) gets the snowy look for free.
// Not run in the game any more: tools/build_snow_atlas.js runs it once and saves assets/atlas_snow.webp
const SNOW = false && [12, 1, 2].includes(new Date(Date.now() + 7 * 3600e3).getUTCMonth() + 1);   // off (user 12 Dec: show the painted grass); was the Thai cool season   // real Thai cool season (Dec–Feb, Bangkok time)
function snowAtlas(im, j) {
  try {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const GROUND = /^(g_grass|g_grass3|g_grass_dots|g_grass_flowers|o_grass)$/, PLANT = /^(tree|tree\d|tree_\w+|pine\d?|bush\d?|hedge|hedge_flower|palm|palm_small|x_tree|o_topiary|o_hedgering|o_hedgecube|o_pottree)$/;
    for (const [name, r] of Object.entries(j.sprites)) {
      const ground = GROUND.test(name); if (!ground && !PLANT.test(name)) continue;
      const [x, y, w, h] = r, im2 = g.getImageData(x, y, w, h), d = im2.data;
      if (ground) {                       // lawn -> snow: keep the texture's light and shade, cool white-blue
        for (let i = 0; i < d.length; i += 4) { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, v = Math.max(200, Math.min(246, 226 + (l - 110) * .45)); d[i] = v - 8; d[i + 1] = v - 2; d[i + 2] = Math.min(255, v + 8); }
      } else {                            // leaves facing up get a snow cap (2-3 px thick), plus a few flakes caught inside
        const op = (px, py) => px >= 0 && py >= 0 && px < w && py < h && d[(py * w + px) * 4 + 3] > 40;
        const leaf = i => { const r0 = d[i], g0 = d[i + 1], b0 = d[i + 2]; return g0 >= r0 - 6 && g0 + 30 > b0; };   // green-ish (not the brown trunk)
        const cap = new Uint8Array(w * h), th = Math.max(3, Math.round(h / 13));
        const air = new Uint8Array(w * h), st = [];   // transparent pixels connected to the sprite's border = open sky (holes inside the crown are not)
        for (let px = 0; px < w; px++) st.push(px, (h - 1) * w + px); for (let py = 0; py < h; py++) st.push(py * w, py * w + w - 1);
        while (st.length) { const q = st.pop(); if (air[q] || d[q * 4 + 3] > 40) continue; air[q] = 1; const qx = q % w; if (qx > 0) st.push(q - 1); if (qx < w - 1) st.push(q + 1); if (q >= w) st.push(q - w); if (q < w * (h - 1)) st.push(q + w); }
        for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
          const i = (py * w + px) * 4; if (d[i + 3] < 200 || (d[i] > d[i + 1] + 10 && d[i + 1] >= d[i + 2])) continue;   // not the brown trunk; soft ground shadows stay as they are
          let top = py < th; for (let k = 1; k <= th && !top; k++) if (py - k >= 0 && air[(py - k) * w + px]) top = true;   // open sky just above
          // the top of each leaf clump inside the crown: a darker shadow line just above it
          const lum = q => d[q] * .3 + d[q + 1] * .59 + d[q + 2] * .11;
          let clump = false; if (py > 2 && py < h * .75) for (let k = 1; k <= 2; k++) { const q = ((py - k) * w + px) * 4; if (d[q + 3] > 200 && leaf(i) && lum(q) < lum(i) - 28) { clump = true; break; } }
          const hsh = (px * 73856093 ^ py * 19349663) >>> 0;
          if (top || clump || hsh % 97 === 0) cap[py * w + px] = 1;
        }
        for (let p = 0; p < cap.length; p++) if (cap[p]) { const i = p * 4, sh = (d[i] + d[i + 1] + d[i + 2]) / 3 < 70 ? 222 : 246; d[i] = sh - 6; d[i + 1] = sh; d[i + 2] = 255; }
      }
      g.putImageData(im2, x, y);
    }
    return c;
  } catch { return im; }
}
function spr(name, cx, by, X, Y, scale = 1) {
  if (name[0] === 'b' && name[1] === 'n' && name[2] === '_') return benchSpr(name, cx, by, X, Y);
  const s = atlas && atlasImg && atlas.sprites[name]; if (!s) return false;
  const w = s[2] / atlas.tile * TS * scale, h = s[3] / atlas.tile * TS * scale;
  aDraw(name, s, Math.round(cx * TS + X - w / 2), Math.round(by * TS + Y - h), Math.round(w), Math.round(h));
  return true;
}
// 🪑 the benches (assets/benches.webp): wood / stone, seen from the front, the back and both sides
let BNJ = null, BNIMG = null, bnAsked = false;
function benchSpr(name, cx, by, X, Y) {
  if (!bnAsked) { bnAsked = true; fetch('assets/benches.json?v=1').then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { BNJ = j; BNIMG = im; }; im.src = 'assets/benches.webp?v=1'; }).catch(() => { }); }
  const s = BNJ?.s[name]; if (!s) return false;
  const w = s[2] / BNJ.tile * TS, h = s[3] / BNJ.tile * TS;
  ctx.drawImage(BNIMG, s[0], s[1], s[2], s[3], Math.round(cx * TS + X - w / 2), Math.round(by * TS + Y - h), Math.round(w), Math.round(h));
  return true;
}
// which way someone on a bench faces: the seat station under them says (worked out once per spot)
const SEATF = new Map();
function seatFace(p) {
  const key = Math.round(p.x * 20) + ':' + Math.round(p.y * 20);
  if (!SEATF.has(key)) { const st = G?.stations?.find(q => q.type === 'seat' && q.face && Math.abs(q.x - p.x) < .2 && Math.abs(q.y - p.y) < .2); SEATF.set(key, st?.face || ''); }
  return SEATF.get(key);
}
function sprF(name, cx, by, X, Y, flip) {   // a sprite, mirrored left-right when flip is set (turned furniture)
  if (!flip) return spr(name, cx, by, X, Y);
  const px = Math.round(cx * TS + X); ctx.save(); ctx.translate(px, 0); ctx.scale(-1, 1); const r = spr(name, 0, by, 0, Y); ctx.restore(); return r;
}
function tex(name, tx, ty, px, py) {
  const T = TEXA?.sprites[name], s = T || atlas && atlasImg && atlas.sprites[name]; if (!s) return false;
  const q = T ? TEXA.tile : atlas.tile, img = T ? TEXA.img : atlasImg;
  // sample 1px inside each quarter: the lossy atlas bleeds a little at sprite edges, which showed as lines between tiles
  // (only the outer rim of the 2x2 block is skipped, so the pattern runs on unbroken across the middle of the block: no grid on cobbles)
  const ix = tx & 1, iy = ty & 1;
  ctx.drawImage(img, s[0] + (ix ? q : 1), s[1] + (iy ? q : 1), q - 1, q - 1, Math.floor(px), Math.floor(py), Math.ceil(TS) + 1, Math.ceil(TS) + 1);
  return true;
}
// your own house: the floor / wallpaper picked for this storey (wd.houses[i][14] = { storey: [floor, wall] })
// shop / home-menu preview of a floor (the real floor texture) or a wallpaper (its colour and pattern)
// 🎨 gang HQ floor / wallpaper: the house styles, bought with the gang bank (server/gstyle.js: boss buys, boss/vice switch)
function gStyleBox(g) {
  const sec = (fl, defs, mine, cur) => Object.entries(defs).map(([id, d]) => { const has = !d.price || mine.includes(id), on = cur === id || !cur && !d.price, pr = d.price * (g.stMul || 2);
    return `<div class="look fcard ${on ? 'on' : ''}">${styleThumb(fl, id)}<small>${esc(d.name)}</small>${on ? '<em>✅ ใช้อยู่</em>' : has ? B('ใช้ลายนี้', { fn: 'gang', op: 'gdstyle', w: fl ? 'fl' : 'wl', id }, '', g.role === 'mem') : B(money(pr), { fn: 'gang', op: 'gdstyle', w: fl ? 'fl' : 'wl', id }, 'good', g.role !== 'boss' || g.bank < pr)}</div>`; }).join('');
  return `<div class="sub">เปลี่ยนพื้นและผนังในฐานแก๊ง · ซื้อด้วยเงินคลังแก๊ง (หัวหน้าซื้อ · หัวหน้า/รองสลับลายได้) · ซื้อครั้งเดียวใช้ได้ตลอด · คลัง ${money(g.bank)}</div>
    <div class="secT">🟫 พื้น</div><div class="looks rshop">${sec(true, G.shop.hfloors, g.gfl || [], g.gst?.[0])}</div><div class="secT">🎨 ผนัง</div><div class="looks rshop">${sec(false, G.shop.hwalls, g.gwl || [], g.gst?.[1])}</div>`;
}
function styleThumb(isFloor, id) {
  if (isFloor) return `<canvas class="fspr" data-spr="${id}" width="96" height="80"></canvas>`;
  const w = G.shop.hwalls[id]; return `<div class="wallSw ${w.pat || ''}" style="--c:${w.c};--d:${shade(w.c, -.3)};--e:${shade(w.c, -.18)}"></div>`;
}
const ghqSt = (rm, i) => HQS.find(h => h.sl === rm.gs)?.st?.[i];   // 🎨 the gang's chosen floor (0) / wallpaper (1) for its HQ room
const houseStyle = rm => wd?.houses?.[rm.house]?.[14]?.[rm.floor || 1] || ['fl_wood', 'cream'];
function wallPat(w, px, py, S, tx) {          // brick / wood plank / damask texture over the wallpaper (upper band + wall, above the wainscot)
  const top = py - TS, h = TS * 1.58; ctx.save(); ctx.beginPath(); ctx.rect(px, top + TS * .1, S, h - TS * .1); ctx.clip();
  if (w.pat === 'brick') { const bh = TS / 5; ctx.fillStyle = shade(w.c, -.3);
    for (let r = 0; r * bh < h; r++) { const y = top + r * bh; ctx.fillRect(px, y, S, Math.max(1, TS * .03)); const off = (r % 2) * TS / 4 + (tx % 2) * TS / 2; for (let x = -off; x < S; x += TS / 2) ctx.fillRect(px + x, y, Math.max(1, TS * .03), bh); } }
  else if (w.pat === 'plank') { ctx.fillStyle = shade(w.c, -.28); for (let i = 0; i <= 4; i++) ctx.fillRect(px + i * TS / 4, top, Math.max(1, TS * .03), h); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(px + TS * .06, top, TS * .05, h); }
  else if (w.pat === 'damask') { ctx.fillStyle = shade(w.c, .25); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const cx = px + (c + .5 + (r % 2) * .5) * TS / 2, cy = top + (r + .5) * TS * .4; ctx.beginPath(); ctx.moveTo(cx, cy - TS * .1); ctx.lineTo(cx + TS * .07, cy); ctx.lineTo(cx, cy + TS * .1); ctx.lineTo(cx - TS * .07, cy); ctx.fill(); } }
  ctx.restore();
}
const FLOOR = { mayorhome: 'fl_mhmarble', condo: 'fl_marble', condounit: 'fl_wood', fashion: 'fl_marble', police: 'fl_concrete', office: 'fl_carpet_blue', market: 'fl_beige', warehouse: 'fl_concrete', rider: 'fl_stone', dealer: 'fl_white', toolshop: 'fl_concrete',
  restaurant: 'fl_checker', kitchen: 'fl_bluecheck', hospital: 'fl_mint', school: 'fl_tatami', bank: 'fl_marble', house: 'fl_wood', cstore: 'fl_white', petshop: 'fl_yellow',
  bar: 'fl_walnut', casino: 'fl_casino', arcade: 'fl_neon', adminroom: 'fl_neon', inn: 'fl_herring', bakery: 'fl_pinkcheck', barber: 'fl_diamond', furnshop: 'fl_oak', plantshop: 'fl_terracotta', gym: 'fl_gym', jail: 'fl_slate' };
const WALL = { mayorhome: '#f3ead6', condo: '#e4e9ec', condounit: '#efe7dc', fashion: '#f6d6e4', police: '#c7d3e6', office: '#c9d3dc', market: '#f1e3c4', warehouse: '#8d7a5e', rider: '#3f6b63', dealer: '#dfe6ec', toolshop: '#b9a17f',
  restaurant: '#e9cfa4', kitchen: '#f3f3f3', hospital: '#e6f1f6', school: '#cfe0c4', bank: '#efe2bb', house: '#ecd2b2', cstore: '#e4efe9', petshop: '#f6e6c8',
  furnshop: '#d9c2a0', barber: '#d7ebef', plantshop: '#cfe3bf', casino: '#6a2233', arcade: '#2f2a5c', adminroom: '#2f2a5c', inn: '#e8d4b0', bar: '#7a4630', bakery: '#fbe1dc', gym: '#a3acb4', jail: '#8c9096' };
// every shop its own wall texture too (they all looked like the same plain grey wall)
const WALL_PAT = { furnshop: 'plank', plantshop: 'plank', inn: 'plank', toolshop: 'plank', bar: 'brick', gym: 'brick', jail: 'brick', warehouse: 'brick', restaurant: 'brick', casino: 'damask', bank: 'damask', fashion: 'damask', barber: 'damask', condo: 'damask' };
function under(tx, ty) {
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { const c = tileAt(tx + dx, ty + dy); if (',=kmspc'.includes(c)) return c; }
  return '.';
}
const depthCache = new Map(); let drawArea = null;
// 🌊 water: one pixel per tile (colour by depth), stretched with smoothing = shallow-to-deep blends smoothly instead of
// square steps. Built once per area; land pixels hold the shallow colour so the shore side is the lightest.
const inTXA = (tx, ty) => { if (TXA === undefined) TXA = G.areas?.find(a => a.id === 'toxic') || null; return !!TXA && tx >= TXA.x && ty >= TXA.y && tx < TXA.x + TXA.w && ty < TXA.y + TXA.h; };
let WCV = null;
function waterCv(A) {
  if (WCV?.id === A.id) return WCV.c;
  const c = document.createElement('canvas'); c.width = A.w; c.height = A.h;
  const g = c.getContext('2d'), d = g.createImageData(A.w, A.h), P = [[96, 190, 232], [74, 166, 222], [60, 146, 212], [50, 128, 198], [42, 112, 184]];
  for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) { const tx = x + A.x, ty = y + A.y, col = G.map.tiles[ty]?.[tx] === 'w' ? P[waterDepth(tx, ty)] : [128, 208, 238], i = (y * A.w + x) * 4; d.data[i] = col[0]; d.data[i + 1] = col[1]; d.data[i + 2] = col[2]; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); WCV = { id: A.id, c }; return c;
}
// paint the smooth water for tiles [tx0..tx1) x [ty0..ty1) at (px, py) (one tile of margin so the blend has no seams)
function waterPaint(A, tx0, ty0, tx1, ty1, px, py) {
  const ax = Math.max(A.x, tx0 - 1), ay = Math.max(A.y, ty0 - 1), bx = Math.min(A.x + A.w, tx1 + 1), by = Math.min(A.y + A.h, ty1 + 1); if (bx <= ax || by <= ay) return;
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(waterCv(A), ax - A.x, ay - A.y, bx - ax, by - ay, px + (ax - tx0) * TS, py + (ay - ty0) * TS, (bx - ax) * TS, (by - ay) * TS);
  ctx.imageSmoothingEnabled = sm;
}
function waterLayer(A, x0, y0, x1, y1, X, Y, tm) {
  let any = false; for (let ty = y0; ty <= y1 && !any; ty++) for (let tx = x0; tx <= x1; tx++) if (G.map.tiles[ty][tx] === 'w') { any = true; break; }
  if (!any || ECO && FX_LOW) return;
  // ✨ sparkles that come and go, soft drifting ripple lines (a few per screen; deep water sparkles more)
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (G.map.tiles[ty][tx] !== 'w') continue;
    const px = tx * TS + X, py = ty * TS + Y, dep = waterDepth(tx, ty), hv = hash(tx, ty), ph = Math.sin(tm * 1.5 + tx * .9 + ty * 1.7);
    if (hv < .5) { ctx.fillStyle = `rgba(255,255,255,${.12 + .08 * ph})`; ctx.beginPath(); ctx.ellipse(px + TS * (.45 + ph * .12), py + TS * (.35 + hv * .4), TS * .2, Math.max(1, TS / 30), 0, 0, 7); ctx.fill(); }
    if (dep >= 1 && hv > .72) { const sp = (tm * .9 + hash(ty, tx) * 7) % 5; if (sp < 1) { const a = Math.sin(sp * Math.PI), sx = px + TS * hash(tx + 7, ty), sy = py + TS * hash(tx, ty + 7), r = TS * .09 * a;
      ctx.fillStyle = `rgba(255,255,240,${.85 * a})`; ctx.fillRect(sx - r, sy - .6, r * 2, 1.2); ctx.fillRect(sx - .6, sy - r, 1.2, r * 2); } }   // a twinkle: a little 4-point star
  }
}
function waterDepth(tx, ty) {
  const k = ty * 4096 + tx; let d = depthCache.get(k); if (d !== undefined) return d;
  d = 4; const A = drawArea; if (!A || tx < A.x || ty < A.y || tx >= A.x + A.w || ty >= A.y + A.h) return 4;   // open sea past the map edge
  for (let r = 1; r <= 4 && d === 4; r++) for (let j = -r; j <= r && d === 4; j++) for (let i = -r; i <= r; i++) {
    const x = tx + i, y = ty + j; if (A && (x < A.x || y < A.y || x >= A.x + A.w || y >= A.y + A.h)) continue;   // the map's own edge is open sea
    const c = tileAt(x, y); if (c !== 'w' && c !== ' ') { d = r - 1; break; }
  }
  depthCache.set(k, d); return d;
}
// text widths are measured once per font+text (labels and name tags are redrawn every frame)
const textWCache = new Map();
function textW(text) {
  const k = ctx.font + '|' + text; let w = textWCache.get(k);
  if (w === undefined) { w = ctx.measureText(text).width; if (textWCache.size > 3000) textWCache.clear(); textWCache.set(k, w); }
  return w;
}
// the ground outdoors never changes: bake it into 8x8-tile chunks once and blit those (water stays live for its ripples)
const GCH = 8; const gCache = new Map(); let gKey = '';
// 🌤️ cast shadows of buildings, trees and props are painted into the ground pieces once per half game-hour (the sun
// moves slowly), so they cost nothing per frame and phones get them too. People and cars keep live shadows (computers).
// A piece made for an older sun position is still shown while at most 2 new pieces are drawn per frame (no hitch).
let gSun = '', gBuilt = 0; const gLast = new Map();
const nightAt = h => clamp((0.2 - Math.cos((h / 24 - 0.5) * Math.PI * 2)) / 1.2, 0, 0.55);
function sunKey(A) { const h = Math.round(hourNow() * 2) / 2; return A.kind === 'room' || 1 - nightAt(h) / 0.55 < 0.05 ? '' : String(h); }
function groundChunk(A, cx, cy) {
  const cell = A.id + ':' + cx + ',' + cy, key = cell + '|' + gSun; let c = gCache.get(key);
  if (c) { gCache.delete(key); gCache.set(key, c); return c; }
  const old = gLast.get(cell), oc = old && gCache.get(old);
  if (oc && gBuilt >= 1) return oc;   // the sun moved: keep the last piece a moment, one is redrawn per frame (phones hitched redrawing two)
  gBuilt++;
  c = document.createElement('canvas'); c.width = c.height = Math.ceil(GCH * TS * DPR);
  const g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  const tx0 = cx * GCH, ty0 = cy * GCH, tx1 = Math.min(tx0 + GCH, A.x + A.w), ty1 = Math.min(ty0 + GCH, A.y + A.h);
  ctx = g;
  try {
    let wet = false; for (let ty = Math.max(ty0, A.y); ty < ty1 && !wet; ty++) for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) if (G.map.tiles[ty][tx] === 'w') { wet = true; break; }
    if (wet) waterPaint(A, tx0, ty0, tx0 + GCH, ty0 + GCH, 0, 0);
    for (let ty = Math.max(ty0, A.y); ty < ty1; ty++) for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) { const ch = G.map.tiles[ty][tx]; if (ch !== 'w' || inTXA(tx, ty)) drawTile(ch, tx, ty, (tx - tx0) * TS, (ty - ty0) * TS, 0); }   // 🔋 battery saver: still water baked in, not redrawn every frame
    if (!SNOW) sandPass(A, tx0, ty0, c);
    for (let ty = Math.max(ty0, A.y); ty < ty1; ty++) for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) groundDeco(tx, ty, (tx - tx0) * TS, (ty - ty0) * TS);
    for (let ty = Math.max(ty0, A.y); ty < ty1; ty++) for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) drawEdges(tx, ty, (tx - tx0) * TS, (ty - ty0) * TS);
    if (A.kind !== 'room') for (let ty = Math.max(ty0, A.y) - 1; ty <= ty1; ty++) for (let tx = Math.max(tx0, A.x) - 1; tx <= tx1; tx++) bigDeco(tx, ty, (tx - tx0) * TS, (ty - ty0) * TS);   // 🪵 (ground.js) one square past the piece: an item cut by its edge carries on
    coastPass(A, tx0, ty0, c);
  } finally { ctx = mainCtx; }
  if (gSun) bakeShadows(g, c.width, A, tx0, ty0, +gSun);
  if (oc) { gCache.delete(old); oc.width = oc.height = 0; }
  gLast.set(cell, key);
  gCache.set(key, c); if (gCache.size > (IOS ? 24 : 36)) { const k0 = gCache.keys().next().value, o = gCache.get(k0); gCache.delete(k0); o.width = o.height = 0; }   // (shrinking frees the pixels right away on iOS)
  return c;
}
let bakeBuf = null;
function bakeShadows(g, W, A, tx0, ty0, h) {
  if (!atlasImg) return;
  const off = clamp((h - 12) / 6, -1.2, 1.2), k = 0.45 - off * 0.75, d = 0.32 + Math.abs(off) * 0.28, day = 1 - nightAt(h) / 0.55;   // same sun as the live shadows had
  // 🌫️ soft edges (user 12 Dec: hard-edged shadows read as dark squares on the lawn): the shadows are drawn small, then stretched back
  // smoothed. Drawing them small is also ~5x cheaper (a sun step redraws every piece). A tile of margin so pieces meet without a seam.
  const M = Math.ceil(TS * DPR), WB = W + 2 * M, F = Math.max(3, Math.round(TS * DPR / 7)), sw = Math.ceil(WB / F), z = DPR / F;
  if (!bakeBuf) bakeBuf = document.createElement('canvas');
  if (bakeBuf.width !== sw) bakeBuf.width = bakeBuf.height = sw;
  const b = bakeBuf.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, sw, sw); b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'medium';
  const inA = (x, y) => x >= A.x && x <= A.x + A.w && y >= A.y && y <= A.y + A.h + .5;
  const near = (x, y) => x > tx0 - 16 && x < tx0 + GCH + 16 && y > ty0 - 12 && y < ty0 + GCH + 1;   // a shadow falls down from its foot (~12 tiles sideways, up to ~10 down): things above this piece reach into it
  let n = 0;
  const one = (name, cx, by) => {
    if (!near(cx, by) || !inA(cx, by)) return;
    const s = atlas.sprites[name]; if (!s || FLAT.test(name)) return;
    const w = s[2] / atlas.tile * TS, hh = s[3] / atlas.tile * TS; if (hh < TS * .7) return;
    b.setTransform(z, 0, -k * z, -d * z, ((cx - tx0) * TS * DPR + M) / F, ((by - ty0) * TS * DPR + M) / F);
    const sa = silOf(s); if (sa) b.drawImage(sa, -w / 2, -hh, w, hh); n++;
  };
  for (const e of G.map.buildings) one(e.sprite, e.x + e.w / 2, e.y + e.h + .02);
  for (const p of G.props) if (!p.z && !p.until && !p.open && !p.rg && !GROUND_PROP.test(p.s)) one(p.s, p.x, p.y);   // props that come and go keep no shadow
  for (const tr of G.trees) one(tr[2], tr[0] + .5, tr[1] + 1.05);
  if (!n) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalAlpha = 0.3 * day; g.drawImage(bakeBuf, 0, 0, sw, sw, -M, -M, sw * F, sw * F); g.restore();
}
let TXA;   // the toxic forest's rect (found once)
// the ground a tile shows: a post / tree / building square takes the ground around it (drawTile and the edge/curve passes agree on it)
function groundCh(ch, tx, ty) {
  if (ch === 'o' && !roomGrid[ty * G.map.w + tx]) { const n = [tileAt(tx - 1, ty), tileAt(tx + 1, ty), tileAt(tx, ty + 1), tileAt(tx, ty - 1)]; ch = [...',kcp'].find(c => n[0] === c && n[1] === c || n[2] === c && n[3] === c) || (n.some(c => ',kcp'.includes(c)) && (() => { const g = n.filter(c => 'ms.f'.includes(c)), k = c => g.filter(x => x === c).length; return g.sort((x, y) => k(y) - k(x))[0]; })()) || [...',kcp'].find(c => n.includes(c)) || (n.filter(c => c === '.').length >= 2 ? '.' : under(tx, ty)); }   // (a lamp on the grass by a road: grass, not a road square) a post inside a pavement keeps it (not the road beside it); a post at its edge stands on the ground (no stone square under temple lamps)
  if (ch === 'B' || ch === 'T') ch = under(tx, ty);
  if (ch === 'o') ch = 'i';
  if (ch === 'g') ch = '.';
  return ch;
}
function drawTile(ch, tx, ty, px, py, tm) {
  ch = groundCh(ch, tx, ty);
  if (TXA === undefined) TXA = G.areas?.find(a => a.id === 'toxic') || null;
  if (TXA && tx >= TXA.x && ty >= TXA.y && tx < TXA.x + TXA.w && ty < TXA.y + TXA.h && tex(ch === 'm' ? 'tx_g2' : ch === 'c' || ch === 'w' ? 'tx_g3' : 'tx_g1', tx, ty, px, py)) return;   // ☠️ poisoned ground
  const S = Math.ceil(TS) + 1;
  const hk = ch === 'i' || ch === '#' ? hTile(roomGrid[ty * G.map.w + tx], tx, ty) : '';   // 🏡 a home's ground floor not open yet
  if (hk === 'void') { ctx.fillStyle = '#1d1a22'; ctx.fillRect(px, py, S, S); return; }
  if (hk) ch = '#';
  switch (ch) {
    case '.': case 'm': {   // one lawn under everything; clover / dots / flowers sit on it as soft patches (no tile squares)
      tex('g_grass', tx, ty, px, py); const v = hash(tx, ty);
      const o = ch === 'm' ? (v < .7 ? 'g_grass3' : v < .85 ? 'g_grass_dots' : '') : v < .1 ? 'g_grass_dots' : v < .16 ? 'g_grass_flowers' : v < .3 ? 'g_grass3' : '';
      if (o) blendTex(o, 'blob', tx, ty, px, py); return;
    }
    case 's': tex('g_sand', tx, ty, px, py); return;
    case 'k': tex('g_terracotta', tx, ty, px, py); return;
    case 'c': tex('g_cobble', tx, ty, px, py); return;
    case 'p': tex('g_planks', tx, ty, px, py); return;
    case 'f': tex('g_grass', tx, ty, px, py); return;                 // garden beds are drawn by drawPlot on top
    case ',': {
      tex('g_sidewalk', tx, ty, px, py);
      const hz = tileAt(tx - 1, ty) === '=' && tileAt(tx + 1, ty) === '=', vt = tileAt(tx, ty - 1) === '=' && tileAt(tx, ty + 1) === '=';
      if (hz || vt) { if (!tex('g_asphalt', tx, ty, px, py)) { ctx.fillStyle = '#41464e'; ctx.fillRect(px, py, S, S); } ctx.fillStyle = '#eef0f2'; for (let i = 0; i < 4; i++) hz ? ctx.fillRect(px + 2, py + i * TS / 4 + 2, TS - 4, TS / 8) : ctx.fillRect(px + i * TS / 4 + 2, py + 2, TS / 8, TS - 4); }
      return;
    }
    case '=': {
      if (!tex('g_asphalt', tx, ty, px, py)) { ctx.fillStyle = '#41464e'; ctx.fillRect(px, py, S, S); }
      const v = hash(tx, ty); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(px + v * TS * .7, py + (1 - v) * TS * .7, 3, 3);
      const zc = zebraAt(tx, ty);
      if (zc) { ctx.fillStyle = 'rgba(240,242,244,.92)'; for (let i = 0; i < 3; i++) zc === 'v' ? ctx.fillRect(px + (i + .2) * TS / 3, py + 1, TS / 6, TS - 2) : ctx.fillRect(px + 1, py + (i + .2) * TS / 3, TS - 2, TS / 6); return; }
      ctx.fillStyle = '#f2d25c';
      const up = tileAt(tx, ty - 1) === '=', dn = tileAt(tx, ty + 1) === '=', left = tileAt(tx - 1, ty) === '=', right = tileAt(tx + 1, ty) === '=';
      if (up && !dn && left && right && tx % 2 === 0 && tileAt(tx, ty - 2) !== '=') ctx.fillRect(px + TS * .15, py - 2, TS * .7, 4);
      if (left && !right && up && dn && ty % 2 === 0 && tileAt(tx - 2, ty) !== '=') ctx.fillRect(px - 2, py + TS * .15, 4, TS * .7);
      return;
    }
    case 'w': {
      // deeper (darker) the further from land
      const dep = waterDepth(tx, ty);
      if (tex('g_water', tx, ty, px, py)) { if (dep) { ctx.fillStyle = `rgba(20,60,110,${dep * .07})`; ctx.fillRect(px, py, S, S); } }   // 🎨 painted water (tools/add_ground_cozy2.py), darker further out
      else { ctx.fillStyle = ['#5cb3e3', '#4aa2da', '#3d8fd1', '#3480c4', '#2c72b6'][dep]; ctx.fillRect(px, py, S, S); }
      const ph = Math.sin(tm * 1.5 + tx * .9 + ty * 1.7);
      if (dep >= 3 && hash(tx, ty) < .12) { const sp = (tm * .8 + hash(ty, tx) * 6) % 6; if (sp < 1) { ctx.fillStyle = `rgba(255,255,255,${.5 * (1 - sp)})`; ctx.fillRect(px + TS * .3, py + TS * .4, TS * .4 * (1 - sp * .5), Math.max(2, TS / 14)); } }
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(px + TS * (.2 + ph * .1), py + TS * .3, TS * .35, Math.max(2, TS / 16));
      ctx.fillStyle = 'rgba(20,60,120,.18)'; ctx.fillRect(px + TS * .5, py + TS * (.7 + ph * .05), TS * .3, Math.max(2, TS / 16));
      if (',.sk'.includes(tileAt(tx, ty - 1))) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(px, py, S, Math.max(2, TS / 12)); }
      return;
    }
    case 'i': { const rm = roomGrid[ty * G.map.w + tx]; if (rm?.rk === 'haunt' && HG_FLOOR.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.drawImage(HG_FLOOR, (tx % 2) * 48, (ty % 2) * 48, 48, 48, px, py, S, S); return; }
      if (!tex((rm?.rk === 'house' && houseStyle(rm)[0]) || (rm?.rk === 'ghq' && ghqSt(rm, 0)) || FLOOR[rm?.rk] || 'fl_wood', tx, ty, px, py)) { ctx.fillStyle = '#b89a78'; ctx.fillRect(px, py, S, S); } return; }
    case 'D': { tex('fl_wood', tx, ty, px, py); ctx.fillStyle = 'rgba(160,40,40,.55)'; ctx.fillRect(px + 2, py + TS * .2, TS - 4, TS * .6); return; }
    case '#': {
      const rm = roomGrid[ty * G.map.w + tx];
      if (rm && (hk === 'back' || !hk && ty === rm.y && tx > rm.x && tx < rm.x + rm.w - 1 || rm.rk === 'ghq' && ghqSt(rm, 1) && tileAt(tx, ty + 1) === 'i')) {   // 🎨 a gang HQ's wall sits inside its slot: the row above the floor
        // back wall: wallpaper with a faint pattern, a chair rail, a darker wainscot and a skirting board
        if (rm.rk === 'haunt' && HG_WALL.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.drawImage(HG_WALL, (tx % 4) * 24, 0, 24, 96, px, py - TS, S, TS * 2); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(px, py + TS * .9, S, TS * .1); return; }   // 🏚️ painted teak planks
        const hw = rm.rk === 'house' ? G.shop.hwalls?.[houseStyle(rm)[1]] : rm.rk === 'ghq' && ghqSt(rm, 1) ? G.shop.hwalls?.[ghqSt(rm, 1)] : rm.rk === 'haunt' ? { c: '#5b3f2c', pat: 'plank' } : null, c = hw?.c || WALL[rm.rk] || '#dddddd';   // 🏚️ the haunted house: old dark teak planks
        // the back wall stands taller than one tile: an upper band (with a cornice) above the room
        ctx.fillStyle = shade(c, .05); ctx.fillRect(px, py - TS, S, S);
        ctx.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 4; i++) ctx.fillRect(px + i * TS / 4 + TS / 8 - 1, py - TS + TS * .2, 2, TS * .8);
        ctx.fillStyle = shade(c, -.5); ctx.fillRect(px, py - TS, S, TS * .1);
        ctx.fillStyle = c; ctx.fillRect(px, py, S, S);
        ctx.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 4; i++) ctx.fillRect(px + i * TS / 4 + TS / 8 - 1, py + 3, 2, TS * .5);
        ctx.fillStyle = shade(c, -.18); ctx.fillRect(px, py + TS * .6, S, TS * .3);
        ctx.fillStyle = shade(c, .12); ctx.fillRect(px, py + TS * .58, S, Math.max(2, TS * .05));
        ctx.fillStyle = shade(c, -.45); ctx.fillRect(px, py + TS * .88, S, TS * .12);
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(px, py, S, Math.max(2, TS * .06));
        if (hw?.pat) wallPat(hw, px, py, S, tx); else if (!hw && WALL_PAT[rm.rk]) wallPat({ c, pat: WALL_PAT[rm.rk] }, px, py, S, tx);
      } else if (rm) {
        // side and front walls: one solid wall with a wooden trim where it meets the floor
        ctx.fillStyle = '#3a2b24'; ctx.fillRect(px, py, S, S);
        const fl = (dx, dy) => 'ioD'.includes(tileAt(tx + dx, ty + dy));
        ctx.fillStyle = '#7a5434';
        if (fl(1, 0)) ctx.fillRect(px + TS - TS * .14, py, TS * .14 + 1, S);
        if (fl(-1, 0)) ctx.fillRect(px, py, TS * .14, S);
        if (fl(0, -1)) ctx.fillRect(px, py, S, TS * .14);
      } else { ctx.fillStyle = '#2a2730'; ctx.fillRect(px, py, S, S); ctx.fillStyle = '#3a3542'; ctx.fillRect(px + 2, py + 2, TS - 4, TS - 4); }
      return;
    }
    case ' ': ctx.fillStyle = '#07090c'; ctx.fillRect(px, py, S, S); return;
    default: ctx.fillStyle = '#5e9b57'; ctx.fillRect(px, py, S, S);
  }
}
function houseInfo(b) {
  const h = wd?.houses?.[b.house]; if (!h) return { label: '🏠' };
  const [owner, cf] = h, mine = me && me.house === b.house;
  if (!owner) return { label: '🌱 ที่ว่าง' };
  return { label: `🏠 บ้าน${owner}`, stars: cf, mine };
}
// village homes take the look their owner picked; an empty plot is just a lawn with a little sign
function homeSprite(b) {
  const i = b.house ?? b.yhouse; if (i === undefined) return b.sprite;
  const h = wd?.houses?.[i]; if (!h || !h[0]) return b.house !== undefined ? '' : b.sprite;
  return G.homeLv?.[(h[11] || 1) - 1]?.spr || b.sprite;
}
function drawBuildingSprite(b, X, Y) {
  const sp = homeSprite(b);
  if (!sp) {
    const x0 = b.x * TS + X, y0 = b.y * TS + Y;
    ctx.fillStyle = '#6fae5e'; ctx.fillRect(x0, y0, b.w * TS, b.h * TS); ctx.strokeStyle = '#c9a26a'; ctx.lineWidth = Math.max(2, TS * .08); ctx.setLineDash([TS * .25, TS * .18]); ctx.strokeRect(x0 + 2, y0 + 2, b.w * TS - 4, b.h * TS - 4); ctx.setLineDash([]);
    ctx.font = `${Math.round(TS * .7)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🌱', x0 + b.w * TS / 2, y0 + b.h * TS / 2);
    return;
  }
  const s = atlas && atlasImg && atlas.sprites[sp], cx = (b.x + b.w / 2) * TS + X, by = (b.y + b.h + .02) * TS + Y;
  if (s && !drawArea?.kind?.startsWith?.('room')) softShadow(cx, by - TS * .1, b.w * TS * .56, TS * .45, .3);   // the building's foot on the ground
  if (s && !FX_LOW && spr(sp, b.x + b.w / 2, b.y + b.h + .02, X, Y)) { const w = s[2] / atlas.tile * TS, h = s[3] / atlas.tile * TS; bldShade(s, Math.round(cx - w / 2), Math.round(by - h), Math.round(w), Math.round(h)); return; }
  if (!spr(sp, b.x + b.w / 2, b.y + b.h + .02, X, Y)) { ctx.fillStyle = '#8a7a6a'; ctx.fillRect(b.x * TS + X, b.y * TS + Y, b.w * TS, b.h * TS); }
}
function drawBuildingSign(b, X, Y) {
  const s = atlas?.sprites[homeSprite(b) || b.sprite]; const hTiles = s ? s[3] / atlas.tile : b.h;
  const cx = (b.x + b.w / 2) * TS + X, top = (b.y + b.h - hTiles) * TS + Y;
  if (b.house !== undefined) {
    const h = houseInfo(b);
    sign(h.label + (h.stars ? ` ⭐${h.stars}` : ''), cx, top - TS * .1, { size: TS * .26, bg: h.mine ? 'rgba(255,201,77,.95)' : h.forSale ? 'rgba(40,120,70,.95)' : 'rgba(18,22,28,.85)', color: h.mine ? '#222' : '#fff' });
    return;
  }
  if (b.deco && !b.label) return;
  if (b.renov) { sign(`🚧 ${b.label} · ปิดปรับปรุง`, cx, top - TS * .15, { size: TS * .32, bg: 'rgba(150,90,10,.92)', border: '#ffc94d88' }); return; }
  if (b.deco) { ctx.globalAlpha = .75; sign(`${b.icon} ${b.label}`, cx, top - TS * .1, { size: TS * .26 }); ctx.globalAlpha = 1; return; }
  const open = isOpen(b.id);
  sign(`${b.icon} ${b.label}${open ? '' : ' · ปิด'}`, cx, top - TS * .15, { size: TS * .34, bg: open ? 'rgba(18,22,28,.9)' : 'rgba(90,30,30,.92)', border: '#ffc94d88' });
  const o = G.hours[b.id]; if (o && o[1] - o[0] < 24) sign(`${hhmm(o[0])}–${hhmm(o[1])}`, cx, top + TS * .32, { size: TS * .22, bg: 'rgba(0,0,0,.55)' });
}
//#part ground.js
//#part shadows.js
//#part traffic.js
//#part navmaps.js
//#part bigmap.js
//#part intro.js
//#part interiors.js
//#part homedeco.js
//#part garden.js
//#part atmosphere.js
//#part fishing.js
//#part sfxglue.js
//#part trade.js
//#part jobgames.js
//#part officegames.js
window.__ltCu = { send: o => send(o), cu: () => CU, me: () => me, pos: () => [...P.values()].map(p => [p.id, p.x, p.y, inMyDim(p) ? 1 : 0]) };   // 🧪 tools: culprit playtest
window.__lt = { rideGrid(keys, T = 56) {   // 🧪 tools/play.js: every ride × side-left / side-right / front / back on one canvas (to line riders up)
    const cw = T * 4, ch = T * 3.6, c = document.createElement('canvas'); c.width = cw * 4; c.height = ch * keys.length; const g = c.getContext('2d');
    g.fillStyle = '#cfe3c4'; g.fillRect(0, 0, c.width, c.height);
    const me0 = { ...(P.get(myId) || {}), id: -1, g: me.gender, lk: me.look || {}, ps: 0, pt: 0, whlT: 0, pose: '' }, oc = ctx, ot = TS; ctx = g; TS = T;
    try { keys.forEach((k, r) => [['side', 'left'], ['side', 'right'], ['front', 'down'], ['back', 'up']].forEach(([view, dir], i) => {
      const x = cw * i + cw / 2, y = ch * r + ch - T * .5; g.strokeStyle = '#0003'; g.beginPath(); g.moveTo(cw * i + 6, y); g.lineTo(cw * i + cw - 6, y); g.stroke();
      drawRide({ ...me0, veh: k }, G.shop.vehicles[k], x, y, T * 1.55 / CH_ATLAS.h, view, dir); g.fillStyle = '#000'; g.font = '12px sans-serif'; g.fillText(`${k} ${view}`, cw * i + 4, ch * r + 14); })); } finally { ctx = oc; TS = ot; }
    Object.assign(c.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999 }); document.body.appendChild(c); return c.width + 'x' + c.height;
  }, hqTest(fn) { fn({ m: P.get(myId), me, set(h, d, p) { HQS = h; DIST = d; HQP = p; layoutFurniture(); } }); }, tryXToggle, s3Mg, folkFace, dialog, dlgTap, get folks() { return FOLKS; }, tradeTest(m) { trade = m; renderTrade(); }, nbFirstFish, showStory, showTut, hoodTalk, HOOD, PF, FN, openPanel, btnTour, openMap, get hg() { return { real: hgReal, v: HGV }; }, msShow, kBanner, get eco() { return ECO; }, get fxLow() { return FX_LOW; }, get dpr() { return DPR; }, get zn() { return ZN; }, get TS() { return TS; }, get picking() { return picking; }, get placing() { return placing; }, send, mgStart, mgMenu, get traffic() { return traffic; }, get ambs() { return ambs; }, ambStart, P, camera, walkTo, get wd() { return wd; }, get me() { return me; }, get myId() { return myId; }, get running() { return running; }, get apath() { return autoPath ? 1 : 0; }, get TRYON() { return TRYON; }, tryOnToggle, get TS() { return TS; }, openPanel, drawCharTo, get G() { return G; }, talkTo, spicCrop, get STAFF() { return STAFF; }, get tox() { return TOX; }, gearHtml, nbGo, miniOpen, starPop };   // read-only hooks for automated UI tests
$('#tchatForm').onsubmit = e => { e.preventDefault(); const i = $('#tchatIn'); if (i.value.trim()) send({ t: 'trade_chat', text: i.value }); i.value = ''; };
window.__lt && (window.__lt.guide = k => setGuide(k, false, true), window.__lt.toast = toast, window.__lt.popup = popup, window.__lt.dialogClose = dialogClose, window.__lt.dialog = dialog, window.__lt.gmap = () => G, window.__lt.gbench = (rad = 0, at = null) => { const A = drawArea, r = []; if (!A) return null; const mx = (at?.[0] ?? me?.x ?? 0) / GCH | 0, my = (at?.[1] ?? me?.y ?? 0) / GCH | 0; for (let cy = Math.floor(A.y / GCH); cy < Math.ceil((A.y + A.h) / GCH); cy++) for (let cx = Math.floor(A.x / GCH); cx < Math.ceil((A.x + A.w) / GCH); cx++) { if (rad && (Math.abs(cx - mx) > rad || Math.abs(cy - my) > rad)) continue; gCache.clear(); gLast.clear(); gBuilt = 0; const t = performance.now(); groundChunk(A, cx, cy); r.push(performance.now() - t); } r.sort((a, b) => b - a); return { n: r.length, max: Math.round(r[0]), p90: Math.round(r[Math.floor(r.length * .1)]), avg: Math.round(r.reduce((a, b) => a + b, 0) / r.length) }; });   // 🧪 how long baking each ground chunk takes   // 🧪 tools/play.js
})();
