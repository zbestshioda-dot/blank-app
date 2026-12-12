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
// ------------------------------------------------------------------ network
let lastMsgT = 0;
let connT = 0;
function connect() {
  if (ws && ws.readyState === 1) { sendLogin(); return; }
  if (ws && ws.readyState === 0) { if (Date.now() - connT < 6000) return; try { ws.onclose = null; ws.close(); } catch { } }
  if (ws && ws.readyState === 2) { try { ws.onclose = null; } catch { } ws = null; }   // a socket stuck "connecting" (phone woke from sleep): drop it and dial again
  connT = Date.now();
  const s = ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => { if (s === ws && wantLogin) sendLogin(); };
  ws.onmessage = e => { if (s !== ws) return; lastMsgT = Date.now(); try { handle(JSON.parse(e.data)); } catch (err) { console.error('ws handle', err); } };
  ws.onclose = e => {
    if (s !== ws) return;
    const many = e?.code === 1008;   // the server allows 10 game connections per internet address: too many tabs open
    if (many) toast('เปิดเกมไว้หลายแท็บเกินไป ปิดแท็บเกมอื่นก่อนนะ แล้วจะเชื่อมต่อให้เอง', '📑', false);
    else if (G && !restartAt) toast('การเชื่อมต่อหลุด กำลังเชื่อมต่อใหม่...', '📡', false);
    setTimeout(() => { if (wantLogin) connect(); }, many ? 10000 : 2000);
  };
}
// 🔧 the server is restarting for an update: a calm banner instead of "connection lost", gone once we are back in
let restartAt = 0;
function restartBar(on) {
  let b = $('#rsBar'); if (!on) { b?.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'rsBar'; b.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 8px);transform:translateX(-50%);z-index:9999;background:#2b1d14e8;color:#ffe7b0;border:2px solid #f0c25a;border-radius:12px;padding:8px 14px;font-size:14px;text-align:center;max-width:calc(100vw - 32px);pointer-events:none'; document.body.appendChild(b); }
  b.innerHTML = '🔧 <b>กำลังอัปเดตเกม</b> กลับมาใน ~20 วินาที<br><small>ไม่ต้องทำอะไร ข้อมูลไม่หาย เกมจะต่อใหม่เอง</small>';
}
setInterval(() => { if (restartAt && Date.now() - restartAt > 120000) { restartAt = 0; restartBar(false); } }, 5000);   // never stuck on screen
// a random id for this phone/browser (kept in localStorage): lets admins see accounts played from the same device
const DEVID = (() => { try { let d = localStorage.getItem('lt_dev'); if (!d) { d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('lt_dev', d); } return d; } catch { return ''; } })();
function sendLogin() { if (creds?.guest) return send({ t: 'guest', dev: DEVID }); send({ t: 'login', ...creds, dev: DEVID }); }
// a socket that stopped talking while the game is on screen (the phone switched networks): the world froze for players. The server
// sends the world every second, so 8 quiet seconds means the line is dead: drop it and reconnect.
setInterval(() => {
  if (!wantLogin || document.hidden || !ws) return;
  if (G && ws.readyState === 1 && lastMsgT && Date.now() - lastMsgT > 15000) { lastMsgT = Date.now(); try { ws.close(); } catch { } }
  else if (ws.readyState === 0 && Date.now() - connT > 8000 || ws.readyState === 3 && Date.now() - connT > 5000) connect();   // stuck dialling, or closed and the retry timer was lost while asleep
}, 2000);
function send(o) { if (o.item && LOCKS.has(o.item) && (o.t === 'toss' || o.a === 'sell' || o.a === 'list')) return toast('ของนี้ล็อกอยู่ ปลดล็อกในกระเป๋าก่อน', '🔒', false);   // 🔒 locked items can't be thrown away or sold
  if (o.t === 'act' && panel?.kind === 'market') { if (!o.st) o.st = panel.st || 'market'; if (panel.ph || o.st === 'market') o.ph = 1; } else if (o.t === 'act' && panel?.ph) o.ph = 1;
  if (o.t === 'yfarm' && o.op === 'plant' && o.crop) { farmLast = o.crop; try { localStorage.setItem('lt_fcrop', o.crop); } catch { } } if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); else if (G && o.t === 'act' && !send.warn) { send.warn = 1; setTimeout(() => send.warn = 0, 3000); toast('ยังไม่เชื่อมต่อ ลองอีกครั้ง', '📡', false); } }
let fixId = 0;                          // the server's last position correction we have applied
const doAct = (st, a, extra = {}) => send({ t: 'act', st, a, ...extra });

let freeRn = '';   // 🤬 the server swapped a rude name for "ชาวเมือง…": the next rename is free (holds that name)
function handle(m) {
  switch (m.t) {
    case 'nameReset': freeRn = me?.name || ' '; alert(`ชื่อเดิมของคุณมีคำไม่สุภาพ ระบบเปลี่ยนเป็น "${me?.name || ''}" ให้ก่อน · ตั้งชื่อใหม่ได้ฟรี 1 ครั้ง`); FN.rename(); break;
    case 'loginfail': if (G) { toast(m.msg, '⚠️', false); setTimeout(() => location.reload(), 2500); }   // in town already (a reconnect was refused): back to the login screen, never a frozen town
      if ((creds?.tok || creds?.google) && !m.create) { try { localStorage.removeItem('lt_creds'); } catch { } creds = null; } loginBusy(false); loginShake(); promo.open(); $('#loginErr').textContent = m.msg; $('#createErr').textContent = m.msg; wantLogin = false; break;
    case 'newchar':     // new ID: pick gender + first shirt once
      loginBusy(false); wantLogin = false; $('#loginForm').classList.add('hidden');
      $('#createName').textContent = m.quick ? '🎮 เล่นเลย · ผูกบัญชีทีหลังได้ที่ ⚙️ ตั้งค่า' : 'ID: ' + m.name; $('#inCname').value = ''; introPlay(); break;
    case 'kicked': wantLogin = false; toast(m.msg, '⚠️', false); if (G) setTimeout(() => location.reload(), 2500); break;
    case 'init': try { if (localStorage.getItem('lt_ref') && m.relog) setTimeout(() => send({ t: 'refcode' }), 1500); } catch {}
      if (G && G.build && m.build !== G.build) $('#updBar').classList.remove('hidden');
      if (restartAt) { restartAt = 0; restartBar(false); toast('อัปเดตเสร็จแล้ว เล่นต่อได้เลย', '✨'); }     // a new version was deployed
      if (!G) setTimeout(() => FX.play('jingle', .8), 400);   // 🎵 town hook once per visit
      window.trDeep?.(m); G = m; myId = m.id; setTimeout(joyFixShow, 0); if (isPwa()) setTimeout(() => me?.nb?.done && send({ t: 'nb.pwa', on: 1 }), 5000); /* 📲 home-screen 💎50 */ setTimeout(pushRefresh, 4000); pushAskAt = Date.now() + 4 * 60e3; adsInit(); P.clear(); buildAreas(); chCache.clear(); buildStaff(); fixId = 0; afkSent = false; running = false; $('#actBtn').classList.remove('run'); $('#runBtn').classList.remove('on'); lastInput = performance.now();
      if (!creds?.guest) { creds = m.relog ? { name: m.relog.name, tok: m.relog.tok } : creds.tok ? { name: creds.name, tok: creds.tok } : { name: creds.name, pin: creds.pin }; if (creds.tok) localStorage.setItem('lt_creds', JSON.stringify({ name: creds.name, tok: creds.tok })); } if (gPendLink) { const gc = gPendLink; gPendLink = null; setTimeout(() => send({ t: 'glink', google: gc }), 500); } promo.stop(); gMode = 'link';
      $('#login').classList.add('hidden'); $('#hud').classList.remove('hidden'); document.body.classList.add('inGame');
      chatLog.length = 0; m.chat.forEach(c => chatLog.push(c)); setTimeout(() => paintChatBox(), 0);
      { let tutDone = false; try { tutDone = !!localStorage.getItem('lt_tut2'); } catch { } tutPending = !!(m.isNew || !tutDone); }
      $('#topupBtn').classList.remove('hidden'); $('#topupBtn').onclick = () => { FX.play('click'); openPanel({ kind: 'gems' }); }; $('#passBtn').onclick = () => FN.openPass(); $('#meGems').onclick = e => { e.stopPropagation(); FX.play('click'); openPanel({ kind: 'gems' }); };
      if (tutPending) setTimeout(() => me && (m.isNew ? showStory(0) : showTut(0)), 400);   // 📖 brand-new characters get the opening story first
      else if (!creds?.guest) { setTimeout(() => { if (!me || panel || dlgQ || msQ) return; const prevN = localStorage.getItem('lt_news'); checkNews(); if (prevN === NEWS[0]?.v) { setTimeout(() => { if (!panel && !dlgQ && !msQ) { if (m.pay?.on && !payBackRef) payBanner(); else lkBanner(); } }, 2200); } }, 1100); } setTimeout(() => { send({ t: 'ms', a: 'view' }); send({ t: 'coop' }); send({ t: 'folks' }); send({ t: 'xtra' }); if (nbActive() && G.nbSteps && $('#tut').classList.contains('hidden') && !panel) nbAutoGuide(); }, 1500);   // 📕 know the main-story step so townsfolk can offer it
      if (payBackRef) { const r = payBackRef; payBackRef = ''; setTimeout(() => { send({ t: 'pay', op: 'check', ref: r }); openPanel({ kind: 'topup' }); }, 1200); }
      break;
    case 'me': { if (!me) { try { const rc = localStorage.getItem('ltRef'); if (rc) { localStorage.removeItem('ltRef'); setTimeout(() => send({ t: 'refuse', code: rc }), 2500); } } catch { } }
      const prev = me; me = m.d && prev ? { ...prev, ...m } : m; if (!prev || prev.frame !== me.frame) setTimeout(paintPortrait, 0); $('#meName').textContent = me.name; $('#meName').dataset.len = String(me.name || '').length > 8 ? 'l' : ''; paintHud(); refreshPanel(); if (prev && prev.pose !== 'bed' && me.pose === 'bed') sleepFade(); if (m.inv && MSV?.step?.k === 'give') { try { msHud(); } catch { } } if (prev && prev.id === me.id) onMeDiff(prev, me); if (!prev || prev.misAt !== me.misAt) misReadyWatch(); break; }   // d: only the fields that changed
    case 'announce': setTicker(m.text); showTicker(); break;
    case 'wd': {   // the full snapshot on login, then only the parts that changed (d: 1)
      if ('ann' in m && (m.ann || '') !== tickerAnn) setTicker(m.ann);
      wd = m.d && wd ? { ...wd, ...m } : m; if (m.mkd) wd.mk = { ...wd.mk, ...m.mkd }; clockOff = m.now - Date.now(); if (m.dayMs) G.dayMs = m.dayMs; paintEvent(); if (wd.fest) festCardSoon();
      if (!m.d || Object.keys(m).some(k => k !== 't' && k !== 'd' && k !== 'now' && k !== 'on')) refreshPanel();
      if (m.houses) { const hs = JSON.stringify(m.houses.map(h => [h[2], h[7], h[8], h[9], h[15]])); if (G && hs !== lastHouses) { lastHouses = hs; layoutFurniture(); } }
      if (m.condo) { const cs = JSON.stringify(m.condo); if (G && cs !== lastCondo) { lastCondo = cs; layoutFurniture(); } }   // 🏢 who is in which condo room, in what style
      break; }
    case 'roster': {
      const ids = new Set();
      for (const p of m.players) {
        ids.add(p.id);
        let s = P.get(p.id);
        if (!s) { s = { x: p.x, y: p.y, rx: p.x, ry: p.y, ox: 0, oy: 0, f: p.f, bubble: '', bt: 0 }; P.set(p.id, s); }
        if (p.fn && p.fn !== s.fn && String(p.fn).startsWith('pool:') && s.name) setTimeout(() => { const q = s.fn && funPos(s); if (!q) return; FX.burst(q.x, q.y - .5, '#d8f2ff', 22); FX.ring(q.x, q.y - .4, '#ffffff', 900, 1.4); FX.play('splash'); }, 60);   // jumping into the pool: a big splash
        Object.assign(s, { dk: p.dk || 0, gk: p.gk || '', mc: p.mc || 0, vl: p.vl || 0, vg: p.vg || 0, um: p.um || 0, umb: p.umb || 0, id: p.id, name: p.name, av: p.av, c: p.c, lv: p.lv, dz: p.dz || [], pose: p.pose, title: p.title, tr: p.tr, g: p.g, lk: p.lk, npc: p.npc, zb: p.zb || '', hg: p.hg || '', ap: p.ap || 0, adm: p.adm, w: p.w, sad: p.sad, of: p.of || '', face: p.face || '', th: p.th, afk: p.afk, wk: p.wk, desc: p.desc, tf: p.tf, fn: p.fn || '', veh: p.veh || '', vc: p.vc || 0, ps: p.ps || 0, fl: p.fl || 0, pt: p.pt || '', pn: p.pn || '', plv: p.plv || 0, pl: p.pl || 0, gg: p.gg || 0, bl: p.bl || '', au: p.au || '', wwm: p.wwm || 0, fid: p.fid || '', mayo: p.mayo || 0 });
        if (p.id !== myId) { if (p.fc && !s.fc) { s.fcB = findWater(p.x, p.y); s.fcT = performance.now(); } s.fc = p.fc || 0; if (!s.fc) s.fcB = null; }
        if (p.id === myId && !s.init) { s.init = true; s.x = s.rx = p.x; s.y = s.ry = p.y; }
      }
      for (const id of [...P.keys()]) if (!ids.has(id) && !(id === ADM_NPC && admIn())) P.delete(id);
      break;
    }
    case 'ball': fbMsg(m); break;
    case 'ps': for (const [id, x, y, f] of m.p) { const s = P.get(id); if (s && id !== myId) { if (Math.hypot(x - s.x, y - s.y) > 4) { s.rx = x; s.ry = y; } s.x = x; s.y = y; s.f = f; } } break;
    case 'whl': { const o = P.get(m.id); if (o) { o.whlT = performance.now() + 1400; if (Math.hypot(o.x - (P.get(myId)?.x || 0), o.y - (P.get(myId)?.y || 0)) < 12) FX.play('rev'); } break; }
    case 'jg': jgOpen(m.k, m.seed); break;
    case 'caught': FX.play('levelup'); { const s0 = P.get(myId); if (s0) { FX.burst(s0.x, s0.y - .6, '#ff4a4a', 18); FX.float(s0.x, s0.y - 1, '🚓 จับได้!', '#ffe14d', .6); } } break;
    case 'taxi': {
      const t0 = performance.now();
      if (m.phase === 'come') { taxiFx = { k: 'taxi', dx: 1, dy: 0, x: m.x - 5, y: m.y + .2, fx: m.x - 5, tx: m.x - 1.3, t0, dur: m.wait - 900 }; FX.play('notice'); setTimeout(() => FX.play('pop'), m.wait - 1000); }
      else { taxiFx = { k: 'taxi', dx: 1, dy: 0, x: m.x - 1.3, y: m.y + .2, fx: m.x - 1.3, tx: m.x + 9, t0: t0 + 700, dur: 1800, ease: 1 }; }
      break;
    }
    case 'fix': {
      if (m.fx) fixId = m.fx;
      const s = P.get(myId);
      if (s) {
        // small corrections are blended in over a few frames instead of snapping (no jitter against walls)
        if (!m.tp && Math.hypot(m.x - s.x, m.y - s.y) < 1.2) { s.ox += s.x - m.x; s.oy += s.y - m.y; }
        else { s.ox = s.oy = 0; }
        s.x = s.rx = m.x; s.y = s.ry = m.y; lastSent = '';
      }
      if (m.tp) { setTimeout(() => { const s1 = P.get(myId), id = s1 && areaOf(s1.x, s1.y)?.id; if (id === 'temple' || id === 'park') adFull('enter_' + id); }, 1500); closePanel(); FX.play('whoosh'); holdAfterTp = true; fadeT = performance.now(); }
      break;
    }
    case 'toast': toast(m.msg, m.icon, m.ok); toastSfx(m); if (m.ok !== false && /ตำนาน|สวมออร่าเดิน|ระดับ 5 ดาว|อวกาศ/.test(m.msg || '')) { FX.play('legend'); const p0 = P.get(myId); if (p0) { FX.burst(p0.x, p0.y - .6, '#ffd34d', 22); FX.sparkle(p0.x, p0.y - .8, '#fff3c4', 14); } } break;
    case 'recap': {
      const parts = [];
      if (m.earned > 0) parts.push(`💰 รายได้ตอนไม่อยู่ <b>+${money(m.earned)}</b>`);
      if (m.ripe > 0) parts.push(`🌾 ผักในสวนพร้อมเก็บ <b>${m.ripe} แปลง</b>`);
      if (m.unread > 0) parts.push(`📬 จดหมายยังไม่อ่าน <b>${m.unread} ฉบับ</b>`);
      if (parts.length) {
        const hrs = m.offMin >= 60 ? `${Math.floor(m.offMin / 60)} ชม.` : `${Math.max(1, m.offMin)} นาที`;
        const btns = m.ripe > 0 ? [['รับทราบ', 'primary', () => { }]] : [['รับทราบ', 'primary', () => { }]];
        popup(`🌅 <b>ยินดีต้อนรับกลับมา!</b> <small>(ไม่อยู่ ${hrs})</small><br><div style="margin-top:3px;line-height:1.35">${parts.join('<br>')}</div>`, btns, 14000);
      }
      break;
    }
    case 'tfx':   // temple effects
      if (m.kind === 'bell') { bellT = performance.now(); FX.play('bell'); FX.ring(m.x, m.y, '#ffd34d', 1400, 1.6); if (navigator.vibrate) navigator.vibrate(30); }
      else if (m.kind === 'pray') { FX.play('pray'); const p0 = P.get(myId); if (p0) { FX.float(p0.x, p0.y - 1.6, '✨', '#ffe9a0', .6); FX.burst(p0.x, p0.y - 1, '#ffd34d', 14); } }
      else if (m.kind === 'alms') { FX.play('chime'); FX.burst(m.x, m.y - .8, '#ffd34d', 18); FX.float(m.x, m.y - 1.4, '🙏', '#ffe9a0', .6); }
      if (panel?.kind === 'wpray') refreshPanel(true);
      break;
    case 'siamsi': FX.play('chime'); siamsiPop(m); break;
    case 'nbegg': if (me.nb) me.nb.egg = { at: m.at }; setTimeout(() => { try { msHud(); } catch { } }, 2500); setTimeout(() => nbEggCard(), $('.nbStepCard') ? 1800 : 0); break;   // after the step card, not on top of it
    case 'nbdone': setTimeout(nbPwaCard, 2600); break;
    case 'tgfin': FX.play('levelup'); setTimeout(() => { const T = me?.tg, ch = T && !T.done && G.tguide?.ch[T.c], k = ch && !(ch.lv && (me.lv || 1) < ch.lv) && tgGo(ch.steps.find(st => !T.s?.[st.id])); if (k && targetOf(k) && !panel) setGuide(k, true); }, 2500); break;   // 📘 next chapter: arrow to its first step
    case 'nbfish': nbFirstFish(m.id); break;
    case 'nbstep': $('#stick')?.classList.remove('nbHint'); if (m.i === 2) setTimeout(btnTourOnce, 6000); if (m.i === 1 && JOYFIX && TOUCH_UI && !nbMoved) setTimeout(nbStickHint, 3000); if (nbDay1()) { nbStepCard(m.i); if (m.i === 2) { const shown = +($('#meMoney').textContent || '0').replace(/[^\d]/g, '') || 0; nbMoneyUp(shown < me.money ? shown : nbMoneyPrev ?? shown); } } FX.play('levelup'); if (pendingDaily && !dailyWait()) { const d = pendingDaily; pendingDaily = null; setTimeout(() => showDaily(d), 2500); } setTimeout(() => { const S = G.nbSteps, p = me?.nb?.p || [], i = S ? S.findIndex((st, j) => (p[j] || 0) < st.n) : -1; if (i >= 0 && nbGo(i)) setGuide(nbGo(i), true); }, 900); break;
    case 'cz': czMsg(m); break;
    case 'catch': catchPop(m.item, m.first, m.kg, m.pb); if ((G.items[m.item]?.rar || 0) >= 4 || G.items[m.item]?.temple) shareOffer({ k: 'fish', item: m.item }); break;
    case 'share': shareOffer(m); break;
    case 'fc': fcMsg(m); break;
    case 'hc': hcShow(m); break;
    case 'dg': {                                  // 🗝️ treasure cave: sounds from what changed, then redraw
      const o = DGV?.g, n = m.g;
      if (o && n) { if (n.hp < o.hp) { FX.play('chop'); DGHIT = Date.now(); } else if (n.bag.money > o.bag.money) FX.play('coin'); else if (n.f > o.f) FX.play('pop'); if (n.relics.length > o.relics.length) FX.play('levelup'); }
      if (o && !n && m.res) FX.play(m.res.over === 'dead' ? 'fail' : 'chime');
      DGV = m; if (panel?.kind === 'dg') refreshPanel(true); break;
    }
    case 'wedinfo': WEDI = m; m._t = Date.now(); if (['wed', 'couple'].includes(panel?.kind)) refreshPanel(true); break;
    case 'wedask': openPanel({ kind: 'wedask', ...m }); FX.play('coin'); break;
    case 'fw': fwShow(m); break;
    case 'cal': CAL = m; if (panel?.kind === 'cal') refreshPanel(true); break;
    case 'auc': AUC = m; if (panel?.kind === 'auc') refreshPanel(true); break;
    case 'homes': HOMES = m; if (panel?.kind === 'homes') refreshPanel(true); break;
    case 'folks': FOLKS = m.list || []; LOVEV = { id: m.mylove || '', dated: m.dated || 0 }; if (m.stories) STORIES = m.stories; if (panel?.kind === 'folks' || panel?.kind === 'folkgift' || panel?.kind === 'journal') refreshPanel(true); break;
    case 'storysay': storySay(m); break;
    case 'coop': coopHud(m); break;
    case 'n3': N3V = m; xtraQueue(); if (panel?.kind === 'n3') refreshPanel(true); break;
    case 'paper': PAPER = m; xtraQueue(); if (panel?.kind === 'paper') refreshPanel(true); break;
    case 'rift': RIFT = m; riftHud(); break;
    case 'hqs': HQS = m.list || []; if (G) layoutFurniture(); break;
    case 'gdcat': window.__gdc = m; if (panel?.kind === 'gang') refreshPanel(true); break;
    case 'dist': DIST = m.list || []; PB.id = null; break;   // the next place check is silent
    case 'nm': NMV = m; $('#nmBtn')?.classList.toggle('hidden', !m.open); if (panel?.kind === 'nightmkt') refreshPanel(true); break;
    case 'spon': SPONV = m; if (panel?.kind === 'spon') refreshPanel(true); break;
    case 'ghosts': GHOSTS = m.list || []; break;
    case 'ghost': BUS = m; $('#busBtn')?.classList.toggle('hidden', !m.on); break;
    case 'ghostride': busRide(m); break;
    case 'moment': msShow({ title: m.title, side: 1, lines: m.lines }); FX.play('chime'); break;   // ☔🌌 server/moments.js
    case 'folklove': loveScene(m); break;
    case 'ms': MSV = m; msHud(); if (panel?.kind === 'ms' || panel?.kind === 'lbook') refreshPanel(true); break;
    case 'mscut': msCut(m); break;
    case 'msplay': FX.play('chime'); msShow({ title: m.title, bg: m.bg, lines: m.lines || [], s2opts: m.s2opts, s2: !m.s3, s3: m.s3, s3opts: m.s3opts, s3quiz: m.s3quiz, s3mg: m.s3mg, more: m.more }); break;
    case 'proj': PROJ = m; if (panel?.kind === 'proj') refreshPanel(true); break;
    case 'tiles': for (const [x, y, c] of m.set || []) { const r = G.map.tiles[y]; if (r) G.map.tiles[y] = r.slice(0, x) + c + r.slice(x + 1); } gCache.clear(); GAT.clear(); PCACHE.clear(); buildMini(); break;   // 🏗️ the map changed (a town project was built)
    case 'storylog': STORYLOG = m; if (panel?.kind === 'storylog') refreshPanel(true); break;
    case 'folksay': { const o = m.id != null && P.get(m.id); if (o) { o.bubble = m.text; o.bt = performance.now(); } else toast(m.text, '💞'); FX.play(m.mood === 'ok' ? 'click' : 'chime'); if (m.mood !== 'ok' && o) FX.float(o.x, o.y - 1.6, m.mood === 'love' ? '💖' : '💗', '#ff8fc0', .6); break; }
    case 'frecs': FRECS = m.list || []; if (panel?.kind === 'fishrecs') refreshPanel(true); break;
    case 'egg': eggFx(m); break;
    case 'amb': ambStart(m); break;
    case 'zn': case 'zspawn': case 'zdie': znMsg(m); break;
    case 'tox': TOX = m.n; break;   // ☠️ this visit's rocks / ore / dead trees in the toxic forest
    case 'tnode': { const n = TOX?.[m.i]; if (n) { n.hp = m.hp; n.hitT = performance.now(); FX.play(m.hp > 0 ? 'chop' : 'bang'); } break; }
    case 'tbite': FX.play('zbite'); toast(`🧟 โดนซอมบี้กัด! สุขภาพ -${m.d}`, '🩸', false); break;
    case 'hg': case 'hglob': case 'hgend': hgMsg(m); break;
    case 'hgscare': hgScare(); break;
    case 'hgcall': hgCall(m); break;
    case 'adminroom': adminScene(m.desk); break;
    case 'hgqc': { FX.play('pop'); toast(`💬 ${m.name} (${m.room}): ${m.text}`, '👻'); const s0 = P.get(m.id); if (s0) { s0.bubble = m.text; s0.bt = performance.now() + 4500; } break; }
    case 'sleepfx': sleepFade(); break;
    case 'eggbook': EGGBOOK = m; if (panel?.kind === 'eggbook' || panel?.kind === 'lbook') refreshPanel(true); break;
    case 'memlock': MEMLOCK = m; if (panel?.kind === 'memlock') refreshPanel(true); break;
    case 'hginv': popup(`👻 <b>${esc(m.from)}</b> ชวนคุณเข้าตี้บ้านผีสิง (ห้อง ${esc(m.code)} · ${m.n}/3)`, [['✅ เข้าตี้เลย', 'primary', () => send({ t: 'haunt', op: 'pjoin', code: m.code })], ['ปฏิเสธ', '', () => {}]], 25000); FX.play('giggle'); break;
    case 'hgdash': if (Date.now() > hgDashT) { hgDashT = Date.now() + 1500; hgSnd('sting', .7) || FX.play('groan'); } if (navigator.vibrate) navigator.vibrate(70); hgStaticT = Date.now() + 220; hgStaticA = .25; break;   // 💨 a ghost lunges at you
    case 'ww': case 'wwturn': case 'wwdie': wwMsg(m); break;
    case 'cu': case 'curole': case 'cureveal': cuMsg(m); break;
    case 'mypic': myPic = m.pic || ''; paintPortrait(); if (panel?.kind === 'profile') refreshPanel(true); break;
    case 'myspic': mySPic = m.pic || ''; if (panel?.kind === 'profile') refreshPanel(true); break;
    case 'lotto': window.__lotto = m; if (panel?.kind === 'lotto') refreshPanel(true); break;
    case 'ideas': window.__ideas = m; if (panel?.kind === 'ideas' || panel?.kind === 'gidea') refreshPanel(true); break;
    case 'mayor': window.__mayor = m; if (panel?.kind === 'mayor') refreshPanel(true); break;
    case 'gangs': window.__gangs = m; if (panel?.kind === 'gang') refreshPanel(true); break;
    case 'stockhist': stockHist[m.id] = { i: m.i, c: m.c }; if (panel?.kind === 'bank') document.querySelectorAll('#panelBody canvas[data-chart]').forEach(drawStockChart); break;
    case 'mailsent': { const ta = $('#mailText'); if (ta) ta.value = ''; FX.play('chime'); if (panel?.kind === 'mail') { panel.sent = m.to; panel.to = m.to; panel.sentT = Date.now(); refreshPanel(true); setTimeout(() => { if (panel?.kind === 'mail' && Date.now() - panel.sentT >= 3900) { panel.sent = ''; refreshPanel(true); } }, 4000); } break; }
    case 'lkv': LKV = m; lkUi(); if (panel?.kind === 'lkev' || panel?.kind === 'lk') refreshPanel(true); break;
    case 'lkf': lkSpawn(m, 0); break;
    case 'lkfl': for (const f of m.list || []) if (!LKF.some(k => k.key === f.k)) lkSpawn(f, 0); break;   // floats already on the water when we arrived
    case 'stalls': window.STALLSV = m; if (panel?.kind === 'stalls') refreshPanel(); break;
    case 'grev': window.GREV = m; if (panel?.kind === 'grev') refreshPanel(true); break;
    case 'fairgo': closePanel(); fairPlay(m); break;
    case 'clawgrab': clawHold = m; break;   // 🧸 the server says whether the toy under the claw holds
    case 'lks': lkSky(m); break;
    case 'ev7': EV7 = m; ev7Ui(); if (panel?.kind === 'ev7') refreshPanel(true); break;
    case 'mail': mailList = m.list || []; if (panel?.kind === 'mail') refreshPanel(true); break;
    case 'hatch': { if (m.egg && !m.anim && atlas?.sprites?.egg_h1) { eggCrack(m.egg, () => handle({ ...m, anim: 1 })); break; } const pt = G.pets[m.id], q = P.get(myId); FX.play(m.rar >= 5 ? 'legend' : 'pop'); if (q) { FX.burst(q.x, q.y - .6, '#fff3c4', 24); FX.sparkle(q.x, q.y - .8, '#ffe27a', 18); FX.column(q.x, q.y, m.rar >= 4 ? '#ffd34d' : '#bfe8ff'); } flashScreen(m.rar >= 4 ? '255,220,120' : '255,255,255', .3); if (pt) { const d = document.createElement('div'); d.className = 'hatchPop'; d.innerHTML = `<div><small>🐣 ไข่ฟักแล้ว!</small><canvas data-pet="${m.id}" width="120" height="120"></canvas><b>${pt.icon} ${esc(pt.name)}</b><span class="rtag r${pt.rar}">${G.fishRarity[pt.rar]}</span><small>ตั้งชื่อได้ในแอพ 🐾 สัตว์เลี้ยง · แตะเพื่อปิด</small></div>`; d.onclick = () => d.remove(); document.body.appendChild(d); try { drawPetIcon(d.querySelector('canvas'), m.id); } catch { } setTimeout(() => d.remove(), 7000); } break; }
    case 'restart': restartAt = Date.now(); restartBar(true); break;
    case 'refcode': window.__ref = m; try { const _rc = localStorage.getItem('lt_ref'); if (_rc && m.canUse && !me?.guest) { localStorage.removeItem('lt_ref'); send({ t: 'refuse', code: _rc }); } } catch {} if (panel?.kind === 'invite') refreshPanel(true); break;
    case 'fbinfo': fbInfo.set(m.iid, m); if (panel?.kind === 'fbprof' && panel.iid === m.iid) refreshPanel(true); break;
    case 'info': infoCache.set(m.id, m); if (panel?.kind === 'player' && panel.pid === m.id) refreshPanel(true); break;
    case 'tchat': tradeChat.push(m); if (tradeChat.length > 30) tradeChat.shift(); paintTradeChat(); if (!m.mine) FX.play('pop'); break;
    case 'chat': {
      if (blkd(m)) break;
      chatLog.push(m); if (chatLog.length > 60) chatLog.shift();
      paintChatBox(m);
      const s = P.get(m.id); if (s && !m.sys && !m.g) {   // world chat floats over the head too
        const em = (m.text.match(/\p{Extended_Pictographic}(\u200d\p{Extended_Pictographic}|\ufe0f)*/gu) || []).slice(0, 3).join('');   // emoji in a chat line float big over your head
        const only = em && !m.text.replace(/[\p{Extended_Pictographic}\ufe0f\u200d\s]/gu, '');
        if (em) { s.emo = em; s.emoT = performance.now() + 4500; }
        if (!only) { s.bubble = m.text; s.bt = performance.now() + 6500; }
      }
      if (m.sys) { if (/🦈|💎|🎊|🏅|🎓/.test(m.text)) FX.play('notice'); } else if (m.g && m.id !== myId) FX.play('pop');   // 🔇 town chat is silent (user-set 10 Dec), gang chat still pops
      if (panel?.kind === 'chat') refreshPanel(true);
      break;
    }
    case 'ledger': ledgerRes = m; if (panel?.kind === 'ledger') refreshPanel(true); break;
    case 'pay': payRes = m; if (panel?.kind === 'topup') refreshPanel(true); break;
    case 'tpass': passRes = m; if (panel?.kind === 'tpass') refreshPanel(true); break;
    case 'offer': offerPop(m); break;
    case 'payadmin': payAdm = m; if (panel?.kind === 'payadmin') refreshPanel(true); break;
    case 'payqr': payOpenRef = m.ref; if (panel?.kind === 'topup') refreshPanel(true); else openPanel({ kind: 'topup' }); break;
    case 'payredir': toast('กำลังไปหน้าชำระเงิน…', '💳'); setTimeout(() => { location.href = m.url; }, 300); break;
    case 'godfind': godFindRes = m; if (panel?.kind === 'god') refreshPanel(true); break;
    case 'quiz': {                                  // classroom pop quiz
      document.querySelectorAll('.req.quiz').forEach(e => e.remove()); if (m.end) break;
      const d = popup(`${m.teacher ? '👩‍🏫 <b>อาจารย์เรียกตอบ!</b>' : '📝 <b>ควิซประจำคาบ</b>'} <small>(${m.sec} วินาที)</small><br>${esc(m.q)}`, m.o.map((txt, i) => [txt, 'good', () => send({ t: 'quizans', i })]), m.sec * 1000);
      d.classList.add('quiz'); FX.play('ding'); break; }
    case 'bite': if (nbFishHelp()) toastNow('ทุ่นจม! กดปุ่มใหญ่เลย', '🎣'); fishBiteT = performance.now(); FX.play('bite'); if (navigator.vibrate) navigator.vibrate([60, 40, 90]); if (bobber) { FX.ring(bobber.x, bobber.y, '#fff', 600, 1.1); FX.burst(bobber.x, bobber.y, '#dff4ff', 10); } break;
    case 'hooked': if (nbFishHelp()) toastNow('ติดเบ็ดแล้ว! กดค้างปุ่มใหญ่ = กรอ · สายเป็นสีแดง = ปล่อยนิ้ว', '🐟'); fightStart(m.fight); break;
    case 'mt': misLive = m; break;
    case 'mini': miniOpen(m); break;
    case 'mtw': twistDlg(m.icon, m.text, m.ch); FX.play('notice'); break;
    case 'mstar': starPop(m); break;
    case 'bigj': BIGJ = m.bj; break;
    case 'ck': ckLive = { prog: m.prog, t: performance.now() }; break;
    case 'kfx': cookFx(m.kind); break;
    case 'rb': rbResult(m); break;
    case 'trashrun': runStart(m.seed); break;
    case 'rbfx': FX.play('notice'); if (navigator.vibrate) navigator.vibrate([40, 40, 40]); break;
    case 'afx': if (m.kind === 'gavel') { FX.play('ding'); } else if (m.kind === 'bid') FX.play('pop'); else if (m.kind === 'win') { FX.play('coin', true); FX.play('levelup'); } else if (m.kind === 'lose') FX.play('lose'); else FX.play('notice'); if (panel?.kind === 'warehouse') refreshPanel(true); break;
    case 'mq': misAsk(m); break;
    case 'exam': if (EXAM && EXAM.bed === m.bed) { EXAM.ready = m.ready; refreshPanel(); } break;
    case 'ftool': FTOOL.set(m.id, [m.k, performance.now()]); break;
    case 'detlook': DETP['dets' + m.i] && (MISNPC = DETP['dets' + m.i]); dialog({ name: `🔍 สังเกต${m.name}`, npc: 'misnpc', lines: [m.sign, 'ร่องรอยนี้มาจากที่ไหน... ตรงกับคำให้การไหม?'], choices: [{ label: '🗂️ เปิดกระดานสืบสวน', fn: () => { dialogClose(); openPanel({ kind: 'detcase' }); } }, { label: '👋 ปิด', fn: dialogClose }] }); break;
    case 'detsay': DETP['dets' + m.i] && (MISNPC = DETP['dets' + m.i]); dialog({ name: `${m.name} (ผู้ต้องสงสัย)`, npc: 'misnpc', lines: [m.say], choices: [{ label: '🔍 สังเกตแบบเชอร์ล็อก (⚡1)', cls: 'good', fn: () => { dialogClose(); send({ t: 'det', op: 'look', i: m.i }); } }, { label: '🗂️ เปิดกระดานสืบสวน', fn: () => { dialogClose(); openPanel({ kind: 'detcase' }); } }, { label: '👋 ขอบคุณ', fn: dialogClose }] }); break;
    case 'mfx': if (m.kind === 'promo') { FX.play('levelup'); break; } if (m.kind === 'pick') { FX.play('pop'); } else if (m.kind === 'catch') { FX.play('pet', ['squeak', 1]); FX.play('chime'); } else FX.play('ding'); if (navigator.vibrate) navigator.vibrate(25); break;
    case 'req': showReq(m); break;
    case 'ring': showRing(m); break;
    case 'call': {
      if (m.open) { call = { with: m.with, phone: m.phone, fee: m.fee || 0, payer: !!m.payer, paid: 0, mins: 0, unread: 0 }; callLog.length = 0; FX.play('chime'); openPanel({ kind: 'phone', tab: 'call' }); }
      else { if (call) toast(`📞 ${m.why || 'วางสายแล้ว'}`, '📵', false); call = null; if (panel?.kind === 'phone') refreshPanel(true); }
      paintCallChip(); break;
    }
    case 'call_msg': {
      callLog.push(m); if (callLog.length > 50) callLog.shift();
      if (!m.me) {
        const c = { call: 1, name: m.name, text: m.text }; chatLog.push(c); paintChatBox(c); FX.play('pop');
        // call window minimised: count it on the chip and show the line over your head
        if (call && !(panel?.kind === 'phone' && panel.tab === 'call')) { call.unread = (call.unread || 0) + 1; toast(`📞 ${m.name}: ${m.text}`, '📞'); if (navigator.vibrate) navigator.vibrate(60); paintCallChip(); }
      }
      if (panel?.kind === 'phone') refreshPanel(true);
      break;
    }
    case 'call_fee': if (call) { call.mins = m.mins; call.paid = m.paid; if (panel?.kind === 'phone') refreshPanel(true); } break;
    case 'dtest': showDriveTest(m); break;
    case 'emo': { const s = P.get(m.id); if (s) { s.emo = m.e; s.emoT = performance.now() + 4200; } if (m.id !== myId) FX.play('pop'); break; }
    case 'modreps': modReps = m.list; if (panel?.kind === 'mod') refreshPanel(true); break;
    case 'review':
      if (m.op === 'list') { revList = m.list; if (panel?.kind === 'god') refreshPanel(true); }
      else if (m.op === 'ask') revAsk(m.p);
      else if (m.op === 'res') revShow(m.p);
      break;
    case 'bugs': bugList = m.list; bugErrs = m.errs || []; if (panel?.kind === 'god') refreshPanel(true); break;
    case 'astats': aStats = m.s; if (panel?.kind === 'astats') refreshPanel(true); else openPanel({ kind: 'astats' }); break;
    case 'reset': try { localStorage.removeItem('lt_tut2'); } catch { } guide = null; setTimeout(() => showTut(0), 600); break;
    case 'crave': FX.play('ding'); break;
    case 'ach': FX.play('levelup'); { const a = G.ach?.find(x => x.id === m.id); if (a) kBanner('🏅 ' + a.title, 'ปลดล็อกความสำเร็จ', 'gold'); }
    { const s = P.get(myId); if (s) { FX.burst(s.x, s.y, '#ffd34d', 24); FX.ring(s.x, s.y, '#ffd34d', 900, 1.6); } } break;
    case 'daily': if (dailyWait()) pendingDaily = m; else setTimeout(() => showDaily(m), 700); break;
    case 'quest': {
      const s = P.get(myId);
      if ((m.kind === 'done' || m.kind === 'wdone') && QUEST_GIVER[m.type]) questPop(m.type, m.text, QUEST_GIVER[m.type].thx, m.reward);
      if (m.kind === 'done' || m.kind === 'wdone') kBanner('เควสต์สำเร็จ!', m.text, 'gold');
      if (m.kind === 'wdone') { toast(`เควสต์รายสัปดาห์สำเร็จ: ${m.text} · รางวัล ${money(m.reward)}`, '🗓️'); FX.play('levelup'); break; }
      if (m.kind === 'wall') { toast(`ทำเควสต์รายสัปดาห์ครบทั้งหมด! โบนัส ${money(m.reward)} 🎉`, '🗓️'); FX.play('chime'); if (s) FX.burst(s.x, s.y, '#7fd3ff', 30); break; }
      if (m.kind === 'done') { toast(`เควสต์สำเร็จ: ${m.text} · รางวัล ${money(m.reward)}`, '📜'); FX.play('levelup'); if (s) { FX.ring(s.x, s.y, '#ffd34d', 900, 1.4); FX.float(s.x, s.y - .7, 'เควสต์สำเร็จ!', '#ffd34d', .5); } }
      else { toast(`ทำเควสต์ครบทั้ง 3 ข้อ! โบนัส ${money(m.reward)} · ติดต่อกัน ${m.streak} วัน 🔥`, '🏆'); setTimeout(() => FX.play('chime'), 500); if (s) { FX.burst(s.x, s.y, '#ffd34d', 30); FX.ring(s.x, s.y, '#ffffff', 1100, 2.2); } }
      break;
    }
    case 'trade': {
      if (m.open && !trade) FX.play('pop');
      trade = m.open ? m : null;
      if (!m.open && m.reason) { const ok = m.reason.startsWith('✅'); toast(m.reason, '🤝', ok); if (ok) FX.play('chime'); else FX.play('fail'); }
      renderTrade(); break;
    }
  }
}
//#part chatbox.js
// ------------------------------------------------------------------ toasts and popups
const recentToasts = new Map();
function toastNow(msg, icon) { toast.busyUntil = 0; recentToasts.delete(icon + msg); toast(msg, icon); }   // keeps what is queued; it shows after this one   // time-critical (fishing cues): skip the newcomer queue
function toastDrain() { toast.drainT = 0; const n = toast.q.shift(); if (n) toast(...n); if (toast.q.length && !toast.drainT) toast.drainT = setTimeout(toastDrain, Math.max(50, toast.busyUntil - performance.now() + 50)); }
function toast(msg, icon = '✅', ok = true) {
  msg = tr(msg);
  toast.q = toast.q || []; toast.busyUntil = toast.busyUntil || 0;
  // never stack the same message: identical text within 8 s is dropped
  const key = icon + msg, t0 = performance.now();
  if (recentToasts.get(key) > t0 - 8000) return;
  recentToasts.set(key, t0); if (recentToasts.size > 50) recentToasts.delete(recentToasts.keys().next().value);
  // notices float above your own character's head (the CBT ticker stays at the top of the screen)
  // notices pop up in the middle of the screen, as the same card as the fishing cue
  if (nbQuiet() && ok && toast.busyUntil > performance.now()) {   // newcomer: one notice at a time, the rest wait their turn (warnings never wait)
    if (toast.q.length < 4 && !toast.q.some(x => x[0] === msg)) { recentToasts.delete(key); toast.q.push([msg, icon, ok]); }
    if (!toast.drainT) toast.drainT = setTimeout(toastDrain, toast.busyUntil - performance.now() + 50);
    return;
  }
  const box = $('#notices'), d = document.createElement('div'), life = Math.min(7000, 3200 + msg.length * 45);
  placeNotices();
  toast.busyUntil = performance.now() + Math.min(life, 2400);
  d.className = 'notice' + (ok ? '' : ' bad'); d.innerHTML = `<b>${esc(icon)}</b><small>${esc(msg)}</small>`;
  d.style.animationDuration = `.25s, ${life}ms`;
  box.prepend(d); while (box.children.length > 2) box.lastChild.remove();
  setTimeout(() => d.remove(), life);
}
const heads = [];
const wrapCache = new Map();
function wrapText(text, maxW) {   // cached: the same bubble is wrapped every frame while it is shown
  const key = ctx.font + '|' + maxW + '|' + text, hit = wrapCache.get(key); if (hit) return hit;
  const r = wrapRaw(text, maxW); if (wrapCache.size > 300) wrapCache.clear(); wrapCache.set(key, r); return r;
}
function wrapRaw(text, maxW) {
  const out = []; let line = '';
  for (const ch of [...text]) { const tryL = line + ch; if (textW(tryL) > maxW && line) { out.push(line); line = ch.trim() ? ch : ''; } else line = tryL; }
  if (line) out.push(line); return out.slice(0, 4);
}
function drawHeads(X, Y) {
  const m = P.get(myId), now = performance.now(); if (!m) { heads.length = 0; return; }
  for (let i = heads.length - 1; i >= 0; i--) if (now - heads[i].t > heads[i].life) heads.splice(i, 1);
  if (!heads.length) return;
  const fs = clamp(Math.round(TS * .26), 12, 15), lh = fs * 1.35, maxW = Math.min(VW - 40, 340);   // same card look as the fishing cue: dark, gold rim
  ctx.save(); ctx.font = `600 ${fs}px 'Mitr','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let by = (m.ry + (m.oy || 0)) * TS + Y - TS * 2.15 - (m.pose ? 0 : 0);
  const cx = clamp((m.rx + (m.ox || 0)) * TS + X, maxW / 2 + 8, VW - maxW / 2 - 8);
  { let tot = 0; for (const h of heads) tot += wrapText(h.text, maxW - 28).length * lh + 18; by = Math.max(by, 44 + tot); }   // near the top edge: keep the cards below the news ticker
  for (let i = heads.length - 1; i >= 0; i--) {                    // newest closest to the head, older ones above
    const h = heads[i], age = now - h.t, a = Math.min(1, age / 180, (h.life - age) / 450);
    const lines = wrapText(h.text, maxW - 28), w = Math.max(...lines.map(l => textW(l))) + 28, hh = lines.length * lh + 14;
    by -= hh + 4; const y = by + (1 - Math.min(1, age / 180)) * 8;
    ctx.globalAlpha = Math.max(0, a);
    if (!TOUCH_UI && !ECO && !FX_LOW) { ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4; }
    ctx.fillStyle = h.ok ? 'rgba(48,30,12,.9)' : 'rgba(70,22,14,.92)'; ctx.beginPath(); ctx.roundRect(cx - w / 2, y, w, hh, 13); ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.strokeStyle = h.ok ? '#d9b25a' : '#e0574a'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#fff6e0'; lines.forEach((l, k) => ctx.fillText(l, cx, y + 7 + lh * (k + .5)));
  }
  ctx.restore();
}
function siamsiPop(m) {   // fortune sticks: a shaking cylinder, then the stick number and its slip
  const c = { 'ดีมาก': '#2f9e44', 'ดี': '#3b8ed0', 'ปานกลาง': '#c9851a' }[m.luck] || '#555';
  popup(`<div class="siamsi"><div class="ssTube">🥢</div><div class="ssNo">เซียมซีใบที่ <b>${m.n}</b></div><div class="ssLuck" style="background:${c}">${esc(m.luck)}</div><div class="ssText">${esc(m.text)}</div></div>`, [['🙏 สาธุ', 'good', () => { }]], 30000);
}
// ⚙️ menus drawn like the settings page: rows inside soft cards, round pill buttons
const SP_KINDS = new Set(['settings', 'god', 'ledger', 'achv', 'rewards', 'news', 'friends', 'journal', 'cal', 'rank', 'tpass', 'gems', 'keys', 'storylog', 'bills', 'homes', 'folks', 'proj', 'paper', 'fishrecs', 'ms']);
function popup(html, buttons, ms = 20000) {
  const d = document.createElement('div'); d.className = 'req';
  d.innerHTML = `<div>${html}</div><div class="btns"></div>`;
  for (const [label, cls, fn] of buttons) { const b = document.createElement('button'); b.className = cls; b.textContent = label; b.onclick = () => { fn(); d.remove(); }; d.querySelector('.btns').appendChild(b); }
  const x = document.createElement('button'); x.className = 'reqX'; x.textContent = '✕'; x.onclick = () => d.remove(); d.appendChild(x);   // ✕ close without answering
  (panel ? $('#reqTop') : $('#reqs')).appendChild(d); setTimeout(() => d.remove(), ms);   // over an open panel it goes on top (it was hidden behind it)
  return d;
}
function showReq(r) {
  const what = r.kind === 'hop' ? 'ขอซ้อนท้าย / ขึ้นรถของคุณ 🛵🚗' : r.kind === 'trade' ? 'ขอแลกเปลี่ยนของกับคุณ 🤝' : r.kind === 'phone' ? 'ขอเบอร์โทรของคุณ 📱 (ตกลง = แลกเบอร์กัน)' : r.kind === 'docfee' ? `ขอรักษาคุณที่เตียงโรงพยาบาล 🩺 ค่ารักษา <b>${money(r.fee)}</b> ต่อการรักษา 1 ครั้ง (จ่ายตอนรักษาสำเร็จ)` : `เสนอปฐมพยาบาลให้คุณ 💉 ค่ารักษา <b>${money(r.fee)}</b>`;
  popup(`<b>${esc(r.from.name)}</b> ${CAREER_ICON(r.from.c)} ${what}`, [['ตกลง', 'good', () => send({ t: 'req_ans', id: r.id, ok: true })], ['ปฏิเสธ', 'warn', () => send({ t: 'req_ans', id: r.id, ok: false })]]);
  FX.play('ding');
}
function showRing(r) {
  popup(`📞 สายเรียกเข้าจาก <b>${esc(r.name)}</b> <small>(${r.phone}${r.known ? '' : ' · ไม่อยู่ในรายชื่อ'})</small>`, [['📞 รับสาย', 'good', () => send({ t: 'req_ans', id: r.id, ok: true })], ['ไม่รับ', 'warn', () => send({ t: 'req_ans', id: r.id, ok: false })]], 25000);
  FX.play('ding'); setTimeout(() => FX.play('ding'), 600); if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
}
function paintCallChip() { const c = $('#callChip'); if (call) { c.classList.remove('hidden'); c.classList.toggle('unread', !!call.unread); c.textContent = call.unread ? `📞 ${call.with} · 💬 ${call.unread} ใหม่` : `📞 คุยกับ ${call.with}`; } else c.classList.add('hidden'); }
function paintDogChip() {
  const c = $('#dogChip'), q = me?.dogq;
  if (!q) return c.classList.add('hidden');
  const left = Math.max(0, Math.ceil((q.until - Date.now() - clockOff) / 1000));
  const tm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  c.classList.remove('hidden'); c.classList.toggle('late', left < 30); c.innerHTML = `${esc(q.kind === 'thief' ? `🚨 จับโจร ${q.name} · ${tm}` : `🐕 ตามหา น้อง${q.name} · ${tm}`)}<span class="chipX" data-x="dog">✕</span>`;
  document.querySelectorAll('.dogcd').forEach(el => { el.textContent = tm; });
}
setInterval(paintDogChip, 500);
const quitAsk = (txt, go) => popup(txt, [['ยกเลิกเลย', 'warn', go], ['ทำต่อ', 'good', () => { }]], 10000);
$('#dogChip').addEventListener('click', e => { if (!e.target.closest('.chipX')) return; e.stopImmediatePropagation(); const q = me?.dogq; if (q) quitAsk(q.kind === 'thief' ? `ยกเลิกเคสจับโจร "${esc(q.name)}"?` : `ยกเลิกเคสตามหาน้อง${esc(q.name)}?`, () => send({ t: 'questquit' })); }, true);
$('#misChip').addEventListener('click', e => { if (!e.target.closest('.chipX')) return; e.stopImmediatePropagation(); if (me?.case && !me.mis) return quitAsk('ส่งคดีนี้คืนผู้กอง? (คดีจะปิดไม่สำเร็จ)', () => send({ t: 'det', op: 'quit' })); const m = me?.mis; if (m) quitAsk(`ยกเลิกภารกิจ "${esc(m.title)}"?`, () => send({ t: 'mission', op: 'quit' })); }, true);
$('#dogChip').onclick = () => { const q = me?.dogq; if (q) popup(`🐕 ตามหา "น้อง${q.name}" ของ${q.owner}<br>📍 แถว ${q.hint} · ดูวงสีเหลืองบนมินิแมพ ฟังเสียงเห่า`, [['ตกลง', 'good', () => { }]], 8000); };
$('#topRight').appendChild($('#cbOn'));   /* 🟢 under the clock, top right (user-set 10 Dec) */ $('#cbOn').onclick = e => { e.stopPropagation(); openPanel({ kind: 'friends' }); };
$('#callChip').onclick = () => openPanel({ kind: 'phone', tab: 'call' });
const CAREER_ICON = c => G?.careers[c]?.icon || '';

// ------------------------------------------------------------------ HUD
function paintCardClock(h) {
  const dt = me?.date; if (dt) $('#cDate').textContent = dtTxt(dt);
  $('#cTime').textContent = hhmm(h);
  if (wd) { const t = `${wd.on}<i> ออนไลน์</i>`; if ($('#cbOn').innerHTML !== t) $('#cbOn').innerHTML = t; }
  $('#cWx').textContent = wd?.ev?.id === 'rain' ? '🌧️' : h >= 19 || h < 6 ? '🌙' : h < 8 || h >= 17 ? '⛅' : '☀️';
}
// today's quests listed in the card: tap one and you walk there by yourself
// 🌱 starter path in the quest card (new players until it is done): tap a step to be walked there
function nbTap(i) {
  nbTapped.add(i); try { nbHudApply(); } catch { }
  const st = G.nbSteps[i]; FX.play('click');
  if (st.go) return setGuide(nbGo(i), false, true);
  if (i === 3) { foldChat(false); const c = $('#cbIn'); if (c) { c.value = 'สวัสดีครับ/ค่ะ มือใหม่ฝากตัวด้วยนะ 🙏'; c.focus(); } return toast('กด "ส่ง" เพื่อทักทายทุกคนในเมือง', '💬'); }
  if (i >= 5) return me.nb?.egg && !me.nb.egg.h ? nbEggCard() : i === 6 ? (send({ t: 'nb.eggpet' }), FX.play('pop'), toast('🤚 ลูบไข่แล้ว! ไข่สั่นดุ๊กดิ๊กเหมือนดีใจ', '🥚')) : toast('ตก-ขายปลาให้ครบก่อน แล้วจะได้ไข่สัตว์เลี้ยง', '🥚');
}
// 🌱 newcomers: the starter list is running / a v2 newcomer's first day (quiet mode, egg, tomorrow card)
function nbActive() { return !!me?.nb && !me.nb.done; }
function nbDay1() { return me?.nb?.v === 2; }
function nextThaiMidnight() { const t = Date.now() + clockOff, D = 864e5, B = 7 * 3600e3; return (Math.floor((t + B) / D) + 1) * D - B; }   // server time, not the phone's clock
const thaiDay = t => new Date(t + 7 * 3600e3).toISOString().slice(0, 10);
function nbFirstDay() { return nbDay1() && thaiDay(me.nb.t0) === thaiDay(Date.now() + clockOff); }
function nbQuiet() { return nbFirstDay() && nbActive(); }   // the newcomer's first day, starter path still running: one thing at a time
// show / hide the HUD buttons for a v2 newcomer (tools/hud.test.js covers hudVisible); a button that appears glows once and is named
const nbTapped = new Set();   // starter steps the player tapped: their buttons show at once (the list points at them)
const NB_HUD_NAME = { runBtn: '👟 วิ่ง (กดค้าง = วิ่ง)', restBtn: '😌 พัก (นั่งพักฟื้นพลัง)', cbOpen: '💬 แชท', emoBtn: '😀 อิโมจิ' };
let nbHudShown = null;
const nbHudQuiet = () => nbActive() && nbDay1() && (nbFirstDay() || (me.lv || 1) < 3);   // 🌱 fewer buttons: first day, or until Lv.3 while the starter path runs
function nbHudApply() {
  const on = nbHudQuiet(), p = me?.nb?.p || [], done = !!me?.nb?.done, was = nbHudShown; nbHudShown = {};
  for (const id of Object.keys(NB_HUD)) {
    const el = $('#' + id); if (!el) continue;
    const vis = !on || hudVisible(id, p, done) || (NB_HUD[id][0] === 'cur' && nbTapped.has(NB_HUD[id][1])); nbHudShown[id] = vis;
    el.classList.toggle('nbHide', !vis);
    if (on && was && vis && was[id] === false) { el.classList.add('nbNew'); setTimeout(() => el.classList.remove('nbNew'), 2600); if (NB_HUD_NAME[id]) toast(`ปุ่มใหม่: ${NB_HUD_NAME[id]}`, '✨'); }
  }
}
const nbToolJob = () => { const T = G.gear?.types || {}, cs = [...Object.keys(me?.inv || {}).map(k => G.items[k]?.kind === 'gear' && G.items[k].gt), ...(me?.gup || []).map(u => u.t)]; return cs.find(c => c && T[c]?.career && targetOf('staff_' + c)) || ''; };   // the career whose tool you bought: the 'first job' step walks you to its staff
const nbGo = i => i === 1 && nbDay1() ? 'nbwater' : G.nbSteps?.[i]?.id === 'job' && nbToolJob() ? 'staff_' + nbToolJob() : G.nbSteps?.[i]?.go;   // the starter step's guide target (v2: the fishing step points at the water itself)
// 🎉 newcomer moments: a small card per starter step, the first fish held up, the first money counting up
let nbCount = null, nbMoneyLast = null, nbMoneyPrev = null;
function nbMoneyUp(from) {
  const el = $('#meMoney'), t0 = performance.now(); nbCount = 1;
  const tick = () => { const k = Math.min(1, (performance.now() - t0) / 1000), to = Math.round(me.money); el.textContent = Math.round(from + (to - from) * k).toLocaleString('en-US'); el.classList.toggle('nbUp', k < 1); if (k < 1) requestAnimationFrame(tick); else nbCount = null; };
  tick();
}
function nbStepCard(i) {
  const S = G.nbSteps || [], p = me?.nb?.p || [], done = S.filter((st, j) => j === i || (p[j] || 0) >= st.n).length, st = S[i];   // the step just finished counts even before its update arrives
  if (!st) return;
  const d = document.createElement('div'); d.className = 'nbStepCard';
  d.innerHTML = `<b>✅ ${esc(st.text.split(' (')[0])}</b><small>${st.money ? '+' + money(st.money) : st.gems ? '+💎' + st.gems : ''}</small><i><u style="width:${Math.round(done / S.length * 100)}%"></u></i><em>${done}/${S.length}</em>`;
  document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 1300); setTimeout(() => d.remove(), 1700);
  const r = $('#meMoney').getBoundingClientRect();
  for (let k = 0; k < 6; k++) { const c = document.createElement('span'); c.className = 'nbCoin'; c.innerHTML = nbImg('coin', 22); c.style.left = (innerWidth / 2 - 10 + (k - 3) * 14) + 'px'; c.style.top = (innerHeight * .42) + 'px'; document.body.appendChild(c);
    setTimeout(() => { c.style.left = r.left + 'px'; c.style.top = r.top + 'px'; c.style.opacity = '.2'; }, 60 + k * 70); setTimeout(() => c.remove(), 1000 + k * 70); }
}
function nbFirstFish(id) {
  const it = G.items[id]; if (!it) return;
  const d = document.createElement('div'); d.className = 'hatchPop nbFishPop';
  d.innerHTML = `<div><small>🎉 ตัวแรกในชีวิต!</small><b style="font-size:84px;line-height:1.1">${it.icon}</b><b>${esc(it.name)}</b><small>${'⭐'.repeat(it.rar || 1)} ตัวใหญ่หายาก! ขายได้เงินก้อนโต · ตกอีก 2 ตัว แล้วไปขายที่สมาคมประมง</small></div>`;
  d.onclick = () => d.remove(); document.body.appendChild(d); FX.play('levelup'); setTimeout(() => d.remove(), 5000);
  const q = P.get(myId); if (q) { FX.burst(q.x, q.y - .6, '#ffe27a', 30); FX.sparkle(q.x, q.y - .8, '#fff3c4', 24); }
  setTimeout(() => {   // 🍾 something odd on the hook too: the story starts here
    if (!me) return; d.remove();
    const m = document.createElement('div'); m.className = 'hatchPop nbFishPop';
    m.innerHTML = `<div><small>🎣 เบ็ดเกี่ยวอะไรขึ้นมาอีกอย่าง...</small><b style="font-size:84px;line-height:1.1">🍾</b><b>ขวดปิดผนึก มีจดหมายข้างใน</b><small>ลายมือเขียนว่า "ถ้าเจอ อย่าบอกใคร"</small><small>📖 บทที่ 1 เริ่มแล้ว · ดูในแชทมือถือ 💬</small></div>`;
    m.onclick = () => m.remove(); document.body.appendChild(m); FX.play('chime'); setTimeout(() => m.remove(), 5500);
    try { localStorage.removeItem('lt_chatSeen'); } catch { } msHud();
  }, 4200);
}
// 🥚 the newcomer's egg: name it, pat it, watch the countdown (hatches 30 min – 2 h after it is earned)
function nbEggCard() {
  const e = me?.nb?.egg; if (!e || e.h) return;
  $('.nbEgg')?.remove();
  const d = document.createElement('div'); d.className = 'hatchPop nbCard nbEgg';
  const left = () => e.at ? Math.max(1, Math.ceil((e.at - Date.now() - clockOff) / 60e3)) + ' นาที' : 'พรุ่งนี้';
  const nameUi = e.n
    ? `<div class="nbEggLocked" style="padding:6px 10px;border-radius:10px;background:#e6f9e6;color:#1b6b28;font-weight:700;margin:4px 0">✅ ตั้งชื่อแล้ว: เจ้า${esc(e.n)}</div>`
    : `<div class="nbEggForm"><input class="nbEggName" maxlength="12" placeholder="ตั้งชื่อไข่..."><button type="button" class="primary nbEggOk">✏️ ตั้งชื่อ</button></div>`;
  d.innerHTML = `<div>${nbImg('egg', 96, 'nbEggPic')}<b>${e.n ? 'เจ้า' + esc(e.n) : 'ไข่สัตว์เลี้ยงของคุณ!'}</b><span class="nbEggLeft">ฟักใน ${left()}</span>
    <div class="nbEggMsg" style="min-height:18px;font-size:12.5px;color:#8a4f16;font-weight:600;margin:2px 0"></div>
    ${nameUi}
    <button type="button" class="good nbEggPat">🤚 ลูบไข่</button><small>แตะพื้นหลังเพื่อปิด</small></div>`;
  d.onclick = ev => { if (ev.target === d) d.remove(); };
  const okBtn = d.querySelector('.nbEggOk');
  if (okBtn) okBtn.onclick = () => {
    const n = d.querySelector('.nbEggName').value.trim(); if (!n) return toast('พิมพ์ชื่อก่อนนะ', '✏️');
    e.n = n; send({ t: 'nb.eggname', name: n }); d.querySelector('b').textContent = 'เจ้า' + n;
    d.querySelector('.nbEggForm').outerHTML = `<div class="nbEggLocked" style="padding:6px 10px;border-radius:10px;background:#e6f9e6;color:#1b6b28;font-weight:700;margin:4px 0">✅ ตั้งชื่อแล้ว: เจ้า${esc(n)}</div>`;
    FX.play('chime'); const pb = d.querySelector('.nbEggPat'); pb.textContent = `🤚 ลูบเจ้า${n}หน่อย!`; pb.classList.add('go');
  };
  const patLines = ['💕 ไข่สั่นดุ๊กดิ๊ก! เหมือนจะชอบใจนะ', '✨ ไข่อุ่นขึ้นนิดนึง! ฟักไวขึ้นด้วย', '🎵 มีเสียงตึกตักเบาๆ ข้างในไข่!', '💛 เจ้าไข่ดีใจใหญ่เลย! (ความสุข +2)'];
  d.querySelector('.nbEggPat').onclick = () => {
    const p = d.querySelector('.nbEggPic'); p.classList.remove('wob'); void p.offsetWidth; p.classList.add('wob');
    send({ t: 'nb.eggpet' }); FX.play('chime');
    const meP = P.get(myId); if (meP) { FX.float(meP.x, meP.y - 1.1, '💕', '#ff7aa8', .6); FX.burst(meP.x, meP.y - .5, '#ffd86b', 12); }
    e.pat = (e.pat || 0) + 1; if (e.pat <= 5 && e.at) { e.at = Math.max(Date.now() + clockOff + 60e3, e.at - 60e3); d.querySelector('.nbEggLeft').textContent = 'ฟักใน ' + left(); }
    d.querySelector('.nbEggMsg').textContent = patLines[e.pat % patLines.length];
  };
  document.body.appendChild(d); FX.play('chime');
}
// 📲 end of the starter path: add the game to the home screen = 💎50 (claimed when the game is opened from there)
const isPwa = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
function nbPwaCard() {
  if (isPwa()) return send({ t: 'nb.pwa', on: 1 });
  const d = document.createElement('div'); d.className = 'hatchPop nbCard nbPwa';
  d.innerHTML = `<div><b style="font-size:64px;line-height:1.1">📲</b><b>เพิ่มเกมลงหน้าจอมือถือ</b><span>รับทันที <b>💎50 เพชร!</b></span><small>เปิดเกมจากไอคอนบนหน้าจอครั้งแรก รับเพชรอัตโนมัติ</small>
    <button type="button" class="primary nbPwaGo">📲 เพิ่มลงหน้าจอโฮม</button><small style="display:block;margin-top:10px">🛴 พรุ่งนี้กลับมา รับ<b>สกู๊ตเตอร์ไฟฟ้าฟรี!</b></small><small>แตะพื้นหลังเพื่อปิด</small></div>`;
  d.onclick = ev => { if (ev.target === d) d.remove(); };
  d.querySelector('.nbPwaGo').onclick = () => { d.remove(); document.querySelector('.instBtn[data-inst="m"]')?.click(); };
  document.body.appendChild(d); FX.play('levelup');
}
// ✨ a glowing fish shadow in the lake right in front of a newcomer's spawn, until the first fish is caught
function drawNbFish(X, Y, t) {
  if (!me?.nb || me.nb.v !== 2 || me.nb.f1 || me.cast) return;
  const s = Date.now() / 1000, x = (74.3 + Math.sin(s * .7) * .35) * TS + X, y = (52.7 + Math.cos(s * .5) * .2) * TS + Y, a = .55 + Math.sin(s * 3) * .25;
  ctx.save(); const g = ctx.createRadialGradient(x, y, 0, x, y, TS * .9); g.addColorStop(0, `rgba(150,250,255,${a * .8})`); g.addColorStop(1, 'rgba(150,250,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, TS * .9, 0, 7); ctx.fill();
  ctx.globalAlpha = .85; ctx.shadowColor = '#bffcff'; ctx.shadowBlur = TS * .6; ctx.fillStyle = 'rgba(25,70,105,.85)';
  ctx.beginPath(); ctx.ellipse(x, y, TS * .42, TS * .16, Math.sin(s * .7) * .3, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - TS * .38, y); ctx.lineTo(x - TS * .62, y - TS * .14); ctx.lineTo(x - TS * .62, y + TS * .14); ctx.fill();
  ctx.restore();
}
const nbFishHelp = () => nbDay1() && !me.nb.f1;   // talk a newcomer through their very first fish
const nbEggWaiting = () => nbDay1() && !!me.nb.egg && !me.nb.egg.h;
// 🖼️ newcomer + festival art (tools/add_nb_icons.py → assets/nb)
const NB_ART_V = 1;
const nbImg = (n, px, cls = '') => `<img class="nbI ${cls}" src="assets/nb/${n}.webp?v=${NB_ART_V}" alt="" style="width:${px}px;height:${px}px">`;
function nbTomorrowCard() {
  try { localStorage.setItem('lt_nbcard', '1'); } catch { }
  const e = me.nb?.egg, tmr = me.login?.tomorrow || 0, d = document.createElement('div'); d.className = 'hatchPop nbCard';
  const egg = e && !e.h ? `ไข่ของคุณฟักใน ${e.at ? Math.max(1, Math.ceil((e.at - Date.now() - clockOff) / 60e3)) + ' นาที' : 'เร็วๆ นี้'}` : 'ตกปลา 1 ตัว + ขายปลา = ได้ไข่สัตว์เลี้ยง';
  d.innerHTML = `<div>${nbImg('moon', 72)}<b>พรุ่งนี้รอคุณอยู่!</b><span>${nbImg('gift', 30)} พรุ่งนี้เข้าเกม รับ<b>สกู๊ตเตอร์ไฟฟ้าฟรี</b> + ${money(500)}</span><span>${nbImg('egg', 30)} ${egg}</span>${tmr ? `<span>${nbImg('coin', 30)} โบนัสเข้าเกม ${money(tmr)}</span>` : ''}<button class="primary">โอเค! พรุ่งนี้เจอกัน</button></div>`;
  d.onclick = () => { d.remove(); };
  document.body.appendChild(d); FX.play('chime');
  if (nbTomorrowCard.sent !== 1) { nbTomorrowCard.sent = 1; send({ t: 'nbev', k: 'card' }); }
}
// 🌙 show the tomorrow card early (5 min in, or once the egg is earned): only half the newcomers stayed long enough to see it at the end
setInterval(() => {
  if (!nbDay1() || nbTomorrowCard.sent || panel || me.cast || $('.hatchPop') || !$('#tut')?.classList.contains('hidden')) return;
  try { if (localStorage.getItem('lt_nbcard')) return void (nbTomorrowCard.sent = 1); } catch { }
  if (Date.now() + clockOff - (me.nb.t0 || 0) >= 5 * 60e3 || me.nb.egg) nbTomorrowCard();
}, 15000);
// ---- NB_HUD start (pure: tools/hud.test.js reads this block)
// a v2 newcomer's first day: which HUD buttons show. ['cur', k] = from when step k is the current one (or done);
// ['done', k] = once step k is done; 'end' = after the whole path. Anything not listed is always shown.
const NB_N = [1, 1, 1, 1, 1, 1, 1];   // how many of each starter step (server NB: rod, first fish, sell, chat, buy, egg name, first job)
const NB_HUD = { runBtn: ['done', 0], restBtn: ['done', 1], phoneBtn: ['done', 2], cbOpen: ['cur', 3], emoBtn: 'end', passBtn: 'end', busBtn: 'end', spiritBtn: 'end', evBtn: 'end', eyeBtn: 'end', ev7Btn: 'end', lkBtn: 'end', paperBtn: 'end', nmBtn: 'end', topupBtn: 'end', eventBar: 'end', goHomeBtn: 'end' };
function hudVisible(id, p, done) {
  const r = NB_HUD[id]; if (!r || done) return true;
  if (r === 'end') return false;
  const ok = k => (p[k] || 0) >= NB_N[k], cur = NB_N.findIndex((n, k) => !ok(k));
  return r[0] === 'done' ? ok(r[1]) : ok(r[1]) || cur >= r[1] || cur < 0;
}
// ---- NB_HUD end
function paintNb(box) {
  if (!paintNb.opened) { paintNb.opened = 1; if ($('#card')?.classList.contains('mini')) setCard(false); }   // newcomers see the list open (once; they can fold it)
  const S = G.nbSteps, p = me.nb.p || [], done = S.filter((st, i) => (p[i] || 0) >= st.n).length, first = S.findIndex((st, i) => (p[i] || 0) < st.n);
  $('#qBox').classList.add('nb'); $('#qBox').classList.remove('qDone'); $('#qCount').textContent = `${done}/${S.length}`; const hd = $('#qBox .qHead span'); if (hd) hd.textContent = '🌱 ภารกิจมือใหม่';
  const html = S.map((st, i) => { const ok = (p[i] || 0) >= st.n; return `<button class="qRow ${ok ? 'done' : ''} ${i === first ? 'cur' : ''}" data-nb="${ok ? '' : i}"><i>${ok ? '☑' : i === first ? '◆' : '☐'}</i><span>${esc(st.text)} <small>${st.n > 1 ? `(${Math.min(p[i] || 0, st.n)}/${st.n}) ` : ''}${st.money ? '+' + money(st.money) : '+💎' + st.gems}</small></span></button>`; }).join('')
    + `<div class="qRow rew"><i>🎁</i><span>ครบ ${S.length} ข้อ: 💎${G.nbEnd.gems} + 🥚 ไข่สัตว์เลี้ยง</span></div>`;
  if (box.dataset.h === html) return; box.dataset.h = html; box.innerHTML = html;
  box.querySelectorAll('[data-nb]').forEach(b => b.onclick = () => { if (b.dataset.nb !== '') nbTap(+b.dataset.nb); });
}
// 📘 town guide (rules: server/tguide.js): the current chapter sits on top of today's quests; tap a step = arrow there / open its app
function tgRows() {
  const T = me?.tg, C = G.tguide?.ch, ch = T && !T.done && C?.[T.c]; if (!ch) return '';
  const s = T.s || {}, first = ch.steps.findIndex(st => !s[st.id]);
  const head = `<button class="qRow tgHead" data-tgp="1"><i>📘</i><span>คู่มือเมือง บทที่ ${T.c + 1}/${C.length}: ${ch.icon} ${esc(ch.name)} <small>+${money(ch.money)}${ch.gems ? ' 💎' + ch.gems : ''} ›</small></span></button>`;
  if (ch.lv && (me.lv || 1) < ch.lv) return '';   // nothing to do until that level: hide the guide (it comes back at the level)
  return head + ch.steps.map((st, i) => `<button class="qRow tg ${s[st.id] ? 'done' : ''} ${i === first ? 'cur' : ''}" data-tg="${s[st.id] ? '' : st.id}"><i>${s[st.id] ? '☑' : i === first ? '◆' : '☐'}</i><span>${esc(st.text)}${i === first && (tgGo(st) || st.open) ? `<em>› แตะเพื่อ${tgGo(st) ? 'เดินไปอัตโนมัติ' : 'เปิดเลย'}</em>` : ''}</span></button>`).join('');
}
const tgGo = st => st?.go === '@job' ? CAREER_TARGET[me.career] || G.careers?.[me.career]?.where : st?.go;
function tgTap(id) {
  const ch = G.tguide.ch[me.tg.c], st = ch?.steps.find(x => x.id === id); if (!st) return; FX.play('click');
  const k = tgGo(st); if (k && targetOf(k)) return setGuide(k, false, true);
  if (st.open === 'pets') return FN.openPets(); if (st.open === 'ideas') return FN.openIdeas(); if (st.open === 'folks') return FN.openFolks(); if (st.open === 'gang') return FN.openGang();
  toast(st.text, ch.icon);
}
function tguidePanel() {
  const C = G.tguide?.ch || [], T = me.tg;
  if (!T) return '<h2>📘 คู่มือเมือง</h2><div class="sub">ทำภารกิจมือใหม่ให้ครบก่อน แล้วคู่มือเมืองจะเปิดให้ทีละบท</div>';
  const rows = C.map((ch, i) => { const ok = i < T.c, cur = i === T.c && !T.done, lock = cur && ch.lv && (me.lv || 1) < ch.lv;
    return `<div class="item ${ok ? 'done' : ''}" style="${cur ? 'outline:2px solid #c9a45a' : ''}"><div class="em">${ok ? '✅' : ch.icon}</div><div class="nm">บทที่ ${i + 1}: ${esc(ch.name)}${ch.lv ? ` <small>(Lv.${ch.lv})</small>` : ''}<small>${ch.steps.map(st => (cur && T.s?.[st.id] ? '☑ ' : '• ') + esc(st.text)).join('<br>')}</small></div><div style="margin-left:auto;text-align:right;font-size:12px;font-weight:700;white-space:nowrap">${lock ? '🔒' : `+${money(ch.money)}${ch.gems ? `<br>💎${ch.gems}` : ''}`}</div></div>`; }).join('');
  return `<h2>📘 คู่มือเมือง</h2><div class="sub">${T.done ? 'จบคู่มือเมืองแล้ว เก่งมาก!' : `ทำทีละบท ทุกบทได้รางวัลทันที · จบครบ ${C.length} บท: +${money(G.tguide.end.money)} + 💎${G.tguide.end.gems}`}</div>
    <div class="list">${rows}</div>${T.done ? '' : `<div style="text-align:center;margin-top:10px">${B('🙈 ไม่ต้องแนะนำแล้ว', { fn: 'tgSkip' })}</div>`}`;
}
function paintQuestBox() {
  const q = me.quests, box = $('#qList'); if (!box) return;
  if (nbActive() && G.nbSteps) return paintNb(box);
  const tgr = tgRows(); $('#qBox').classList.toggle('nb', !!tgr);   // 📘 guide running: the compact card shows its current step (phones too)
  if (tgr && !paintQuestBox.tgOpen) { paintQuestBox.tgOpen = 1; if ($('#card')?.classList.contains('mini')) setCard(false); }   // open once per visit, like the starter list
  { const t = tgr ? '📘 คู่มือเมือง' : '📜 เควสต์วันนี้', hd = $('#qBox .qHead span'); if (hd && hd.textContent !== t) { hd.textContent = t; box.dataset.h = ''; } }
  if (!q) return;
  const jt = me.jobTip ? `<div class="qRow cur"><i>💼</i><span>${esc(me.jobTip)}</span></div>` : '';
  const done = q.list.filter(x => x.done).length; $('#qBox').classList.toggle('qDone', !tgr && !jt && done === 3); $('#qBox').classList.toggle('hasJt', !!jt); $('#qCount').textContent = tgr ? `${me.tg.c + 1}/${G.tguide.ch.length}` : `${done}/3`;
  const first = tgr ? -1 : q.list.findIndex(x => !x.done);
  const html = tgr + jt + q.list.map((x, i) => {
    const tgt = x.type === 'earn' ? CAREER_TARGET[me.career] : questTgt(x.type);
    return `<button class="qRow ${x.done ? 'done' : ''} ${i === first ? 'cur' : ''}" data-q="${x.done ? '' : tgt || ''}"><i>${x.done ? '☑' : i === first ? '◆' : '☐'}</i><span>${esc(x.text)} <small>(${Math.min(x.p, x.n)}/${x.n})</small>${i === first && tgt ? '<em>› แตะเพื่อเดินไปอัตโนมัติ</em>' : ''}</span></button>`;
  }).join('') + `<button class="qRow rew" data-open-r="1"><i>🎁</i><span>รางวัลความคืบหน้า${achTodo().length ? ' <i class="dot"></i>' : ''} <small>เข้าเกม ${me.login?.streak || 0} วันติด</small></span></button><button class="qRow more" data-open-q="1"><span>ดูเควสต์ทั้งหมด ›</span></button>`;
  if (box.dataset.h === html) return; box.dataset.h = html; box.innerHTML = html;
  box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { FX.play('click'); if (b.dataset.q) setGuide(b.dataset.q, false, true); else openPanel({ kind: 'quests' }); });
  box.querySelector('[data-open-q]').onclick = () => { FX.play('click'); openPanel({ kind: 'quests' }); };
  box.querySelectorAll('[data-tg]').forEach(b => b.onclick = () => { if (b.dataset.tg) tgTap(b.dataset.tg); });
  box.querySelector('[data-tgp]')?.addEventListener('click', () => { FX.play('click'); openPanel({ kind: 'tguide' }); });
  box.querySelector('[data-open-r]').onclick = () => { FX.play('click'); openPanel({ kind: 'rewards' }); };
}
function paintHud() {
  try { nbHudApply(); } catch { }
  if (pendingDaily && !dailyWait() && !panel && !$('.hatchPop')) { const d = pendingDaily; pendingDaily = null; setTimeout(() => showDaily(d), 1500); }
  if (!me) return;
  const c = G.careers[me.career];
  if (window.__lastCar !== undefined && window.__lastCar === 'none' && me.career !== 'none' && CAREER_TARGET[me.career]) setGuide(CAREER_TARGET[me.career], true);   // just hired: arrow to the first workplace
  window.__lastCar = me.career;
  if ((me.docjob?.dest || '') !== (window.__docDest || '')) { window.__docDest = me.docjob?.dest || ''; if (me.docjob) setGuide(me.docjob.dest, true); }   // a new envelope: point the way
  $('#card').classList.toggle('admin', !!me.admin); $('#godBtn').classList.toggle('hidden', !me.admin); { const fb = $('#flyBtn'); if (fb) { fb.classList.toggle('hidden', !me.admin); fb.classList.toggle('on', !!me.god?.fly); } }
  $('#meCareer').textContent = me.career === 'none' ? '🙂 ว่างงาน' : `${c.icon} ${c.name} Lv.${me.lv}`;
  // ring around the portrait: progress to the next job level
  const jx = me.jx, pct = !jx ? 0 : jx.max ? 100 : Math.min(100, jx.cur / jx.need * 100);
  $('#jx').classList.toggle('hidden', !jx);
  if (jx) {
    $('#jxL').textContent = `EXP ${c.name} Lv.${jx.L}${jx.pay ? ` · เงิน +${jx.pay}%` : ''}`;
    $('#jxV').textContent = jx.max ? 'MAX' : me.career === 'office' ? `${Math.floor(jx.cur)}/${jx.need} กะ · ${pct.toFixed(1)}%` : `${(Math.floor(jx.cur * 10) / 10).toFixed(1)}/${jx.need}${jx.gain < 100 ? ` · ได้ ${jx.gain}%` : ''}`;
    $('#jxU').style.width = pct + '%';
    { const pj = window.__jxP, k = me.career; if (pj && pj.k === k && !jx.max) { const d = jx.L === pj.L ? jx.cur - pj.cur : 0; const p0 = d > 0.004 && P.get(myId); if (p0) FX.float(p0.x, p0.y - 1.3, `+${d < 1 ? d.toFixed(2) : d.toFixed(1)} EXP`, '#9be7ff', .5); } window.__jxP = { k, L: jx.L, cur: jx.cur }; }   // ⭐ show the EXP each action gave
  }
  $('#lvRing').style.background = `conic-gradient(#ffc94d ${pct}%, rgba(255,255,255,.12) 0)`; $('#lvPct').textContent = `★ ${pct.toFixed(1)}%`;
  paintQuestBox();
  // status pills (icons from the UI sheet where we have one)
  const ic = (f, alt) => f ? `<img src="assets/ui/${f}.png" alt="">` : alt;
  const DZ_IC = { cold: 'i_cold', flu: 'i_cold', poison: 'i_belly', insomnia: 'i_sleepy', exhaust: 'i_sad', malnut: 'i_meal' };
  const chips = (me.dz || []).map(d => `<span class="chip bad" data-dz="${d}">${ic(DZ_IC[d], G.diseases[d].icon)} ${G.diseases[d].name}</span>`);
  if (me.awake > 32 * 60 && !(me.dz || []).includes('insomnia')) chips.push(`<span class="chip warnc" data-dz="_sleepy">${ic('i_sleepy')} ง่วงนอน</span>`);
  if (me.hunger < 20) chips.push(`<span class="chip warnc" data-dz="_hungry">${ic('i_leg')} หิวมาก</span>`);
  if (me.happy < 20) chips.push(`<span class="chip bad" data-dz="_sad">${ic('i_sad')} ซึมเศร้า</span>`);
  if (me.craving) chips.push(`<span class="chip crave" data-dz="_crave">${ic('i_bulb')} อยากกิน${itemIco(me.craving.item, 24, 18)}${esc(G.items[me.craving.item].name)}</span>`);
  { const d = P.get(myId)?.dk, l = dkLv(P.get(myId)); if (l) chips.push(`<span class="chip crave" data-dz="_drunk">${l === 2 ? '🥴 เมาหนัก' : '🍺 มึนๆ'} ${Math.max(1, Math.ceil((d[0] - Date.now() - clockOff) / 60e3))}น.</span>`); }   // 🍸 how long until sober
  for (const [k, u] of me.bf || []) { const b = G.buffs?.[k], m = Math.ceil((u - Date.now() - clockOff) / 60e3); if (b && m > 0) chips.push(`<span class="chip study" data-dz="_bf" title="${esc(b.desc)}">${b.icon} ${b.name} ${m}น.</span>`); }   // 🍳 chef dish buffs
  if (me.desk >= 0 && me.enrolled) chips.push(`<span class="chip study" data-dz="_study">📖 เรียนอยู่ ${Math.round((me.study || 0) * 100)}%</span>`);
  if (nbEggWaiting()) chips.push(`<span class="chip study" data-dz="_nbegg">${nbImg('egg', 18)} ${me.nb.egg.n ? esc(me.nb.egg.n) : 'ไข่'} ฟักใน ${me.nb.egg.at ? Math.max(1, Math.ceil((me.nb.egg.at - Date.now() - clockOff) / 60e3)) + ' น.' : 'พรุ่งนี้'}</span>`);
  { const tn = Date.now() + clockOff, mn = x => Math.ceil((x - tn) / 60e3);   // 🙏 active buffs (blessing from praying / giving alms, merit from releasing fish)
    if ((me.bless || 0) > tn) chips.push(`<span class="chip buff" data-dz="_bless">✨ พร ${mn(me.bless)}น.</span>`);
    if ((me.merit || 0) > tn) chips.push(`<span class="chip buff" data-dz="_merit">🙏 บุญ ${mn(me.merit)}น.</span>`); }
  if (me.prayed === 0 && (me.lv || 0) >= 2) chips.push('<span class="chip study" data-dz="_pray">🪷 ยังไม่ได้ทำบุญวันนี้</span>');
  $('#statusBox').classList.toggle('hidden', !chips.length); guestBar(!!me?.guest);
  { const n = me.mailN || 0, f = $('#mailFab'); if (f) { f.classList.toggle('hidden', !n); $('#mailFabN').textContent = n > 9 ? '9+' : n; if (!f.onclick) f.onclick = () => openPanel({ kind: 'mail' }); } }
  paintPortrait(); $('#phoneBtn').classList.toggle('has', (me.mailN || 0) > 0 || (me.bills || []).length > 0 || achTodo().length > 0 || chatNew());
  const dzBox = $('#dzChips'), fold = lsGet('lt_stFold') === '1', html = !chips.length ? '' : fold ? `<span class="chip ${chips.some(x => x.includes('chip bad')) ? 'bad' : 'study'}" data-dz="_fold">📋 สถานะ ${chips.length} ▸</span>` : chips.join('') + '<span class="chip" data-dz="_fold">◂ ซ่อน</span>';   // 📋 tap to fold the status chips (they cover the map on phones)
  if (dzBox.dataset.h !== html) { dzBox.dataset.h = html; dzBox.innerHTML = html; dzBox.querySelectorAll('[data-dz]').forEach(c => c.onclick = () => dzInfo(c.dataset.dz)); bindSpr(dzBox); }
  if (me.money !== nbMoneyLast) { nbMoneyPrev = nbMoneyLast ?? me.money; nbMoneyLast = me.money; }
  if (!nbCount) $('#meMoney').textContent = me.monInf ? '∞' : Math.round(me.money).toLocaleString('en-US'); $('#meGems').textContent = me.gemInf ? '∞' : (me.gems || 0).toLocaleString('en-US');
  const qs = me.quests; if (qs) { const d = qs.list.filter(x => x.done).length; const ql = $('#qline'); ql.textContent = d === 3 ? '📜 เควสต์ครบแล้ว ✅' : `📜 เควสต์ ${d}/3 · กดดู`; ql.title = d === 3 ? 'เควสต์ครบแล้ว' : `เควสต์ ${d}/3`; ql.classList.toggle('done', d === 3); ql.classList.toggle('all', d === 3); ql.classList.toggle('hidden', d === 3); }
  $('#bJ').style.width = (me.happy ?? 80) + '%'; $('#vJ').textContent = Math.floor(me.happy ?? 80);
  jailBar();
  { const v = me.virtue || 0, e = $('#meVirtue'), t = `😇 ${v > 0 ? '+' : ''}${v}`; if (e.textContent !== t) { e.textContent = t; e.style.background = v >= 500 ? '#e8b923' : v > 0 ? '#3a9a4a' : v <= -500 ? '#8a1c1c' : v < 0 ? '#c0482b' : '#6b6b6b'; e.dataset.tier = v >= 500 ? 'gold' : v > 0 ? 'good' : v < 0 ? 'bad' : 'zero'; } }
  $('#bJ').style.background = me.happy < 20 ? '#7d7d9c' : me.happy < 45 ? '#d9a94a' : '#f08ad0';
  $('#bE').style.width = Math.min(100, me.energy / (me.eCap || 100) * 100) + '%'; $('#bH').style.width = me.hunger + '%'; $('#bL').style.width = Math.min(100, me.health / (me.hCap || 100) * 100) + '%';
  $('#vE').textContent = Math.floor(me.energy) + (me.eCap > 100 ? '/' + me.eCap : ''); $('#vH').textContent = Math.floor(me.hunger); $('#vL').textContent = Math.floor(me.health) + (me.hCap > 100 ? '/' + me.hCap : '');
  hudDelta('money', me.monInf ? null : me.money, $('#card .l1'), 1);   // floating +n / -n on the HUD when a value really moves
  for (const [k, v] of [['energy', me.energy], ['hunger', me.hunger], ['health', me.health], ['happy', me.happy ?? 80]]) { const b = $(`.bar[data-bar="${k}"]`); if (!b) continue; b.classList.toggle('low', v < 25); hudDelta(k, v, b, 3); }
  { const fun = me.pose === 'fun', bed = me.pose === 'bed';   // ▶▶ next to the bars that are filling fast (park rides, sleeping)
    for (const [k, on] of [['energy', (fun || bed) && me.energy < (me.eCap || 100) || (me.pose === 'seat' || me.pose === 'rest') && me.energy < 50], ['health', fun && me.health < (me.hCap || 100)], ['happy', fun && (me.happy ?? 80) < 100]]) document.querySelector(`.bar[data-bar="${k}"]`)?.classList.toggle('boost', !!on); }
  $('#card').style.borderLeftColor = COLORS[me.avatar ?? 0] || '#999';
  { const cd = $('#card'), k = cd.offsetHeight + 'x' + cd.offsetWidth; if (k !== paintHud.k) { paintHud.k = k; placeLog(); } }   // only when the card changed size (was every 'me' message = forced re-layout ~2×/s)
  $('#restBtn').classList.toggle('on', me.pose === 'rest');
  const atDesk = me.career === 'office' && me.chair != null && me.chair >= 0 || me.desk != null && me.desk >= 0; $('#mgBtn').classList.add('hidden'); if (!$('#mg').classList.contains('hidden') && !JG.cur && !$('#mgBody .mgEnd') && !$('#gLinkBtn')) mgClose();   // (mini-games were removed)
  if (!placing && !picking) $('#restBtn').innerHTML = me.pose === 'rest' ? '<span>🧍</span><small>ลุก</small>' : me.ride && [...P.values()].some(p => p.ps === myId) ? '<span>🤸</span><small>เหวี่ยงลง</small>' : '<span>😌</span><small>พัก</small>';   // 🤸 riding with passengers: rest = fling them off
  $('#begBtn').classList.toggle('hidden', !job('beggar'));
  $('#begBtn').classList.toggle('on', me.pose === 'beg');
  $('#begBtn').innerHTML = me.pose === 'beg' ? '<span>🧍</span><small>ลุก</small>' : '<span>🥣</span><small>ขอทาน</small>';

  paintNav();
  $('#phoneBtn').classList.toggle('has', job('rider') && (me.jobs || []).some(j => j.state === 'open'));
  const dn = $('#downView');
  if (me.down) {
    dn.classList.remove('hidden');
    paintDown();
  } else dn.classList.add('hidden');
}
// knocked out / jailed: show what is happening and when it ends
function paintDown() {
  const dn = $('#downView'); if (!me?.down) return;
  const left = me.down.until ? Math.max(0, Math.ceil((me.down.until - Date.now() - clockOff) / 1000)) : 0, mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  dn.innerHTML = me.down.kind === 'veg' ? `<b>🥬 หิวจนหมดแรง นอนเป็นผัก</b><span>ฟื้นในอีก <b class="big-cd">${mm}</b></span>`
    : me.down.kind === 'jail' ? `<b>⛓️ ติดคุกอยู่ที่สถานีตำรวจ</b><span>พ้นโทษในอีก <b class="big-cd">${mm}</b></span>`
    : `<b>🚑 หมดสติอยู่บนเตียงโรงพยาบาล</b><span>พักฟื้นสักครู่ เจ้าหน้าที่กำลังรักษาให้</span><span>ฟื้นในอีก <b class="big-cd">${mm}</b> · รักษาโรคให้หายด้วย${me.down.free ? ' · <b>ฟรี 💚</b>' : ''}</span>`;
}
setInterval(() => { if (me?.down) paintDown(); }, 500);
// 🎉 a festival on now (server/data.js FESTS): its line in the event bar; on New Year's Eve a live countdown to midnight
function festText() {
  const F = wd?.fest; if (!F) return '';
  if (F.ny) { const left = Math.max(0, Math.floor((F.ny - (Date.now() + clockOff)) / 1000)); if (left > 0) { const h = Math.floor(left / 3600), mm = Math.floor(left / 60) % 60, ss = left % 60; return `🎆 นับถอยหลังปีใหม่ ${h}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} · เที่ยงคืนมีพลุทั้งเมืองที่ลานน้ำพุ`; } }
  return `${F.icon} ${F.text}`;
}
setInterval(() => { if (wd?.fest?.ny && !wd.ev) paintEvent(); }, 1000);
setInterval(() => { if (panel?.kind === 'bag' && typeof nbEggWaiting === 'function' && nbEggWaiting()) refreshPanel(true); }, 30000);   // the egg countdown in the bag
const FEST_ART = { newyear: ['ev_newyear', 'firework'], cny: ['ev_cny', 'angpao'], valentine: ['ev_valentine', 'heart'] };   // [banner, icon] (null = emoji only)
function festCardSoon(ms = 2500) { if (!festCardSoon.t) festCardSoon.t = setTimeout(() => { festCardSoon.t = 0; festCard(); }, ms); }   // one pending check at a time (wd arrives every second)
function festCard() {   // 🎉 a festival's card with its banner, once a day (never over a newcomer's first steps or an open panel)
  const F = wd?.fest, art = F && FEST_ART[F.id]; if (!art || !me || nbQuiet() || $('.festCard')) return;
  if (panel || $('#daily')?.offsetParent || $('.hatchPop') || !$('#tut').classList.contains('hidden')) return void festCardSoon(3000);   // wait for the daily bonus, tutorial or another card
  const k = 'lt_fest_' + F.id + '_' + thaiDay(Date.now() + clockOff); try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch { }
  const d = document.createElement('div'); d.className = 'hatchPop festCard';
  const ico = px => art[1] ? nbImg(art[1], px) : `<i style="font-style:normal;font-size:${px}px">${F.icon}</i>`;
  d.innerHTML = `<div>${art[0] ? `<img class="festBan" src="assets/nb/${art[0]}.webp?v=${NB_ART_V}" alt="">` : `<div style="font-size:64px">${F.icon}</div>`}<b>${ico(34)} ${esc(F.name)}</b><span>${esc(F.text)}</span><button class="primary">${ico(24)} เย้!</button></div>`;
  d.onclick = () => d.remove(); document.body.appendChild(d); FX.play('chime');
}
function paintEvent() {
  const e = $('#eventBar'), ev = wd?.ev || (wd?.fest ? { text: festText() } : null);
  // 📢 a new event runs once along the top, then goes away (still in 📱 weather + 📅 events)
  if (ev) { if (e.dataset.t !== ev.text) { e.dataset.t = ev.text; e.innerHTML = `<span>${esc(ev.text)}</span>`; e.classList.remove('hidden');
    e.firstElementChild.addEventListener('animationend', () => e.classList.add('hidden'), { once: true }); } } else { e.classList.add('hidden'); e.dataset.t = ''; }
  document.body.classList.toggle('hasEvent', false);
  try { placeLog(); } catch { }   // (placeLog is defined further down)
}
// same clock as the server: days are slow, nights run twice as fast (server/data.js CLOCK)
const hourOfPhase = m => { const c = G.clock || { dawn: 0, dusk: 24, dayMin: 24 }, dayH = c.dusk - c.dawn; return m < c.dayMin ? c.dawn + m * dayH / c.dayMin : (c.dusk + (m - c.dayMin) * (24 - dayH) / (G.dayMs / 60000 - c.dayMin)) % 24; };
const hourNow = () => FORCE_PHASE !== null ? +FORCE_PHASE * 24 : hourOfPhase(((((Date.now() + clockOff + (wd?.toff || 0)) % G.dayMs) + G.dayMs) % G.dayMs) / 60000);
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

// ------------------------------------------------------------------ input
const keys = {};
let joy = null;
// 🕹️ fixed joystick (setting, on by default): the stick stays at the bottom-left; only a touch on it moves you
let JOYFIX = true; try { const v = localStorage.getItem('lt_joyfix'); if (v !== null) JOYFIX = v === '1'; } catch { }
const JOY_R = 50;
function joyHome() { const st = $('#stick'); if (!st) return null; const r = st.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
function joyFixShow() { const st = $('#stick'); if (!st) return; const on = JOYFIX && TOUCH_UI && !!G; document.body.classList.toggle('joyfix', on); st.style.left = st.style.top = ''; st.style.display = on ? 'block' : 'none'; st.firstElementChild.style.transform = ''; }
// letter keys by their position, so WASD / E / space work with a Thai keyboard layout too
// some keyboards/IMEs send no e.code, only the Thai character: map the Thai Kedmanee keys back to their letters
const TH_KEY = { 'ไ': 'w', 'ฟ': 'a', 'ห': 's', 'ก': 'd', 'ำ': 'e', 'ิ': 'b', 'ร': 'i', 'ท': 'm', 'ๆ': 'q', '้': 'h', 'ย': 'p', 'พ': 'r', 'ด': 'f', 'แ': 'c', 'ะ': 't', '"': 'w', 'ฤ': 'a', 'ฆ': 's', 'ฏ': 'd', 'ฎ': 'e' };
const K = e => /^Key[A-Z]$/.test(e.code || '') ? e.code.slice(3).toLowerCase() : e.code === 'Space' ? ' ' : TH_KEY[e.key] || e.key || '';
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) { if (K(e) === 'Escape') e.target.blur(); return; }
  keys[K(e).toLowerCase()] = true;
  if (!G) return;
  if (K(e) === 'e' || K(e) === ' ') { e.preventDefault(); if (FG) { if (!e.repeat) fightPress(); reelHold = true; return; } if (!e.repeat) onAction(); }
  if (K(e) === 'Enter' && !panel) { e.preventDefault(); openChatBox(); }
  if (K(e) === 'Escape') { closePanel(); }
  if (K(e) === 'b' || K(e) === 'i') openPanel({ kind: 'bag' });
  if (K(e) === 'm') { if ($('#mapView').classList.contains('hidden')) { mapZoom = 1; openMap(); } else $('#mapX').click(); }
  if (K(e) === 'q') openPanel({ kind: 'quests' });
  if (K(e) === 'h' || K(e) === '?') openPanel({ kind: 'keys' });
  if (K(e) === 'v') $('#eyeBtn')?.click();   // 👁️ hide / show every button (photo mode)
  if (K(e) === 'p') openPanel({ kind: 'phone' });
  if (K(e) === 'r') $('#restBtn').click();
  if (K(e) === 'f') talk();
  if (K(e) === 'Shift' && !running) { shiftRun = true; setRun(true); }
  if (K(e) === 'c' || K(e) === 't' || K(e) === 'Enter' && panel) { e.preventDefault(); openChatBox(); }
});
addEventListener('keyup', e => { keys[K(e).toLowerCase()] = false; if (K(e) === 'e' || K(e) === ' ') reelHold = false; if (K(e) === 'Shift' && shiftRun) { shiftRun = false; setRun(false); } });
const keysUp = () => { for (const k in keys) keys[k] = false; };
addEventListener('blur', keysUp);
document.addEventListener('visibilitychange', keysUp);
document.addEventListener('focusin', e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) keysUp(); });
document.addEventListener('focusout', keysUp);

const cv = $('#cv'), mainCtx = cv.getContext('2d'); let ctx = mainCtx;   // ctx is swapped to an offscreen canvas while ground chunks are baked
// 🔤 bitmap text: every canvas text uses Itim (the UI font), and on the town canvas each text is turned into a picture once
// and reused (same look on every phone, cheaper than drawing letters every frame). Emoji keep their own font.
const TXT = new Map(), TXT_SEEN = new Map();
(() => {
  const P = CanvasRenderingContext2D.prototype, fd = Object.getOwnPropertyDescriptor(P, 'font'), fm = new Map();
  Object.defineProperty(P, 'font', { configurable: true, get: fd.get, set(v) {
    let f = fm.get(v); if (f === undefined) { f = /sans-serif|monospace/.test(v) && !/Emoji|ItimUI/.test(v) ? String(v).replace(/(\d(?:\.\d+)?px\s+)/, "$1'ItimUI',") : v; if (fm.size < 500) fm.set(v, f); }
    fd.set.call(this, f);
  } });
  try { document.fonts.load("16px 'ItimUI'", 'กa').then(() => TXT.clear()); document.fonts.addEventListener('loadingdone', () => TXT.clear()); } catch { }
  const nFill = P.fillText, nStroke = P.strokeText, tmp = document.createElement('canvas').getContext('2d');
  const draw = (c, stroke, s, x, y, mw) => {
    const st = stroke ? c.strokeStyle : c.fillStyle;
    if (typeof st !== 'string' || s === '' || s == null || mw !== undefined) return false;
    const m = c.getTransform(), sc = Math.round(Math.hypot(m.a, m.b) * 20) / 20; if (!sc) return false;
    const k = `${stroke ? 's' + c.lineWidth + c.lineJoin : 'f'}|${c.font}|${st}|${c.textAlign}|${c.textBaseline}|${sc}|${s}`;
    let im = TXT.get(k);
    if (!im) {
      const n = (TXT_SEEN.get(k) || 0) + 1; if (n < 2) { if (TXT_SEEN.size > 3000) TXT_SEEN.clear(); TXT_SEEN.set(k, n); return false; }   // texts that change every frame stay live
      TXT_SEEN.delete(k);
      tmp.font = c.font; tmp.textAlign = c.textAlign; tmp.textBaseline = c.textBaseline; const t = tmp.measureText(s);
      const pad = 2 + (stroke ? c.lineWidth / 2 : 0), l = t.actualBoundingBoxLeft + pad, a = t.actualBoundingBoxAscent + pad;
      const w = l + t.actualBoundingBoxRight + pad, h = a + t.actualBoundingBoxDescent + pad; if (!(w > 0 && h > 0) || w * sc > 4096) return false;
      im = document.createElement('canvas'); im.width = Math.ceil(w * sc); im.height = Math.ceil(h * sc); im.l = l; im.a = a; im.w = w; im.h = h;
      const g = im.getContext('2d'); g.scale(sc, sc); g.font = c.font; g.textAlign = c.textAlign; g.textBaseline = c.textBaseline;
      if (stroke) { g.strokeStyle = st; g.lineWidth = c.lineWidth; g.lineJoin = c.lineJoin; nStroke.call(g, s, l, a); } else { g.fillStyle = st; nFill.call(g, s, l, a); }
      if (TXT.size > 800) TXT.delete(TXT.keys().next().value);
      TXT.set(k, im);
    }
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; c.drawImage(im, x - im.l, y - im.a, im.w, im.h); c.imageSmoothingEnabled = sm;
    return true;
  };
  mainCtx.fillText = function (s, x, y, mw) { if (!draw(this, false, s, x, y, mw)) nFill.apply(this, arguments); };
  mainCtx.strokeText = function (s, x, y, mw) { if (!draw(this, true, s, x, y, mw)) nStroke.apply(this, arguments); };
})();
let TS = 40, VW = 0, VH = 0, DPR = 1;
// battery saver (on by default on phones): 30 frames a second, a lighter canvas, no cast shadows, a slower minimap. Phones ran hot at 60 fps.
let ECO = TOUCH_UI; try { const v = localStorage.getItem('lt_eco'); if (v !== null) ECO = v === '1'; } catch { }
let FPS_CAP = 0; try { FPS_CAP = +localStorage.getItem('lt_fps') || 0; } catch { }   // 🎞️ frame-rate lock: 0 auto, 30, 60
// the mouse wheel zooms the town in and out (computers); kept between visits
let zoomMul = 1; try { zoomMul = clamp(+localStorage.getItem('lt_zoom') || 1, .7, 1.6); } catch { }
// 📱 sharpness: phones draw at 2x too (1.5x was stretched ~2x by the browser: everything looked soft); a phone that
// can't keep ~22 fps at 2x drops to 1.5x by itself and remembers it
let DPR_LOW = false; try { DPR_LOW = localStorage.getItem('lt_dprlow2') === '1'; localStorage.removeItem('lt_dprlow'); } catch { }
// battery saver level 2 (only phones that are still slow after the 1.5x step): no light shafts, mist, fireflies, birds or
// lamp flicker. Shadows, the day/night sky and the night lights stay: they are cheap pictures now. Remembered per phone.
let FX_LOW = false; try { FX_LOW = localStorage.getItem('lt_fxlow') === '1'; } catch { }
if (TOUCH_UI && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4)) FX_LOW = true;   // 📱 weak phone (≤4 GB / ≤4 cores): no mist, fog, fireflies, sparkles, petals from the start
let dwN = 0, dwS = 0;
// 🖼️ light pictures (computers too, 8 Dec): the phone's half-size atlas (~23 MB on the graphics card instead of ~90 MB);
// buildings, props and cars still come sharp from their own files (assets/bld/). Laptops stuttered on the full one.
// ⚙️ → 🖼️ turns it off (takes a reload). Remembered per browser.
let LITE = true; try { LITE = localStorage.getItem('lt_lite') !== '0'; } catch { }
function dprWatch(dt) {
  if (!ECO || FX_LOW || document.hidden || performance.now() < 10e3) return;
  const step1 = !DPR_LOW && DPR > 1.5;
  dwN++; dwS += dt; if (dwS < (step1 ? 3.5 : 6)) return;
  const fps = dwN / dwS; dwN = dwS = 0;
  if (step1) { if (fps < 22 && performance.now() > 2e4) { DPR_LOW = true; try { localStorage.setItem('lt_dprlow2', '1'); } catch { } resize(); } return; }
  if (fps < 22 && performance.now() > 18e3) { FX_LOW = true; try { localStorage.setItem('lt_fxlow', '1'); } catch { } }
}
let cvNew = false;   // canvas just resized (cleared): draw it this frame even in battery saver, or Android flashes black/white
function resize() {
  DPR = Math.min(DPR_LOW ? 1.5 : 2,   // sharp on phones too (was 1.15–1.5x on 3x screens = blurry)
  window.devicePixelRatio || 1);
  VW = innerWidth; VH = innerHeight;
  const w = Math.round(VW * DPR), h = Math.round(VH * DPR);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cvNew = true; }
  TS = Math.round(clamp(Math.min(VW, VH) / 9.5, 34, 54) * zoomMul);   // whole pixels: tile seams stay put while scrolling
}
addEventListener('resize', () => { const fold = Math.abs(innerWidth - VW) > 80; resize(); if (fold) gfxRecover(); }); resize();   // 📱 folding / unfolding a phone can wipe cached pictures (names, minimap): redraw them
cv.addEventListener('wheel', e => { if (!G) return; e.preventDefault(); zoomMul = clamp(zoomMul * (e.deltaY < 0 ? 1.1 : 1 / 1.1), .7, 1.6); try { localStorage.setItem('lt_zoom', zoomMul.toFixed(2)); } catch { } resize(); }, { passive: false });

let down = null, mouseHold = null, lastPtrMouse = false;
cv.addEventListener('pointerdown', e => {
  if (!G) return;
  lastPtrMouse = e.pointerType === 'mouse';
  cv.setPointerCapture(e.pointerId);
  down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
  if ((e.pointerType === 'touch' || e.pointerType === 'pen') && !joy) {
    if (JOYFIX) { const h = joyHome(); if (h && Math.hypot(e.clientX - h[0], e.clientY - h[1]) < JOY_R * 1.8) { joy = { id: e.pointerId, ox: h[0], oy: h[1], dx: 0, dy: 0, fix: 1 }; down.moved = true; joyMove(e); } }
    else joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0 };
  }
  else if (e.button === 0) mouseHold = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
});
// 🖐️ decorating: press on a piece and drag it where you want; let go and it is put down there (a plain tap still works as before)
let fDrag = null;
const decoXY = e => { const c = camera(); return [(e.clientX + c.x) / TS, (e.clientY + c.y) / TS]; };
cv.addEventListener('pointerdown', e => {
  if (!G || !me || !(placing || picking) || e.button > 0) return;
  const [wx, wy] = decoXY(e);
  if (picking) { const k0 = placing; pickTap(wx, wy); if (!placing || placing === k0) return; fDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, drop: true, g: [wx, wy, placing.x, placing.y] }; }
  else if (!placing.brush) { fDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, drop: false }; placeTap(wx, wy); }
  else return;
  cv.setPointerCapture(e.pointerId); e.stopImmediatePropagation(); e.preventDefault();
}, true);
cv.addEventListener('pointermove', e => {
  if (!fDrag || fDrag.id !== e.pointerId || !placing) return;
  if (Math.hypot(e.clientX - fDrag.x, e.clientY - fDrag.y) > 6) fDrag.moved = true;
  if (fDrag.moved) { const [wx, wy] = decoXY(e), g = fDrag.g;
    if (g && !placing.cell) { placing.x = clamp(Math.round((g[2] + wx - g[0]) * 4) / 4, placing.bx[0], placing.bx[1]); placing.y = clamp(Math.round((g[3] + wy - g[1]) * 4) / 4, placing.bx[2], placing.bx[3]); layoutFurniture(); }
    else placeTap(wx, wy); }
  e.stopImmediatePropagation();
}, true);
const fDragEnd = e => {
  if (!fDrag || fDrag.id !== e.pointerId) return;
  const d = fDrag; fDrag = null; e.stopImmediatePropagation();
  const tb = $('#decoTray:not(.hidden) .dtSt')?.getBoundingClientRect();
  if (d.moved && placing && !placing.brush && tb && e.clientY >= tb.top - 10 && e.clientX >= tb.left - 10 && e.clientX <= tb.right + 10) return $('#plStore')?.click();   // dropped on 📦: put away
  if (d.moved && placing && !placing.brush && !d.tray && (d.drop || !placeBad())) $('#plOk')?.click();   // dragged and let go: put it down there (a bad spot from a tap-move just stays in hand, red)
};
cv.addEventListener('pointerup', fDragEnd, true); cv.addEventListener('pointercancel', fDragEnd, true);
cv.addEventListener('pointermove', e => {
  if (mouseHold && mouseHold.id === e.pointerId) { mouseHold.x = e.clientX; mouseHold.y = e.clientY; }
  if (down && down.id === e.pointerId && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) down.moved = true;
  if (joy && joy.id === e.pointerId) joyMove(e);
});
let nbMoved = false;
function joyMove(e) {
  if (!nbMoved) { nbMoved = true; $('#stick')?.classList.remove('nbHint'); }
  let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy), max = JOY_R;
  if (d > max) { if (!joy.fix) { joy.ox += dx - dx / d * max; joy.oy += dy - dy / d * max; } dx = dx / d * max; dy = dy / d * max; }   // a fixed stick never drifts after your finger
  joy.dx = dx / max; joy.dy = dy / max;
  const st = $('#stick');
  if (joy.fix) st.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
  else if (down?.moved) { st.style.display = 'block'; st.style.left = (joy.ox - 60) + 'px'; st.style.top = (joy.oy - 60) + 'px'; st.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; }
}
const joyEnd = () => { joy = null; if (JOYFIX && TOUCH_UI) joyFixShow(); else $('#stick').style.display = 'none'; };
const endPtr = e => {
  if (mouseHold && mouseHold.id === e.pointerId) { const held = performance.now() - mouseHold.t > 260; mouseHold = null; if (held && down) down.moved = true; }
  if (down && down.id === e.pointerId) { if (!down.moved && performance.now() - down.t < 350) onTap(e.clientX, e.clientY); down = null; }
  if (joy && joy.id === e.pointerId) joyEnd();
};
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
// a popup appearing under your finger used to swallow the touch: always release the stick
addEventListener('pointerup', e => { if (joy && joy.id === e.pointerId) joyEnd(); });
addEventListener('pointercancel', e => { if (joy && joy.id === e.pointerId) joyEnd(); });
joyFixShow();

let camLift = 0;
const camRide = { x: 0, y: 0 };
function camera() {
  const m = P.get(myId); let x = m ? (camS.on ? camS.x : m.rx + m.ox) : 50, y = m ? (camS.on ? camS.y : m.ry + m.oy) : 36;
  if (m?.pose === 'fun' && m.fn) { const fo = funPos(m); if (fo) { camRide.x += (fo.x - camRide.x) * .08; camRide.y += (fo.y - 1 - camRide.y) * .08; x = camRide.x; y = camRide.y; } } else if (m) { camRide.x = x; camRide.y = y; }   // on a ride the view follows you, gently
  const so = specId ? P.get(specId) : null; if (so) { x = so.rx; y = so.ry; }   // 👁 watching someone else
  if (msCam) { msCam.cx += (msCam.x - msCam.cx) * .06; msCam.cy += (msCam.y - msCam.cy) * .06; x = msCam.cx; y = msCam.cy; }   // 🎬 in-world cutscene: the view glides to whoever speaks
  if (window.__camAt) { x = window.__camAt[0]; y = window.__camAt[1]; return { x: x * TS - VW / 2, y: y * TS - VH / 2 }; }   // automated screenshots only
  const target = panel && !trade && !(VW > VH && VH <= 520) ? VH * 0.24 : 0;   // landscape popups sit in the middle, no lift
  camLift += (target - camLift) * 0.18;
  const a = so ? areaOf(so.x, so.y) : m ? areaOf(m.x, m.y) : null;
  if (a) {   // keep the view inside the current map/room (you never see past its edge)
    const fit = (pos, lo, size, view) => size * TS + TS * 2 <= view ? lo + size / 2 : clamp(pos, lo + view / TS / 2 - 1, lo + size - view / TS / 2 + 1);
    x = fit(x, a.x, a.w, VW); y = fit(y, a.y - (a.kind === 'room' ? .6 : 0), a.h + (a.kind === 'room' ? 1.2 : 0), VH - camLift * 2);
  }
  return { x: x * TS - VW / 2, y: y * TS - VH / 2 + camLift };
}
// tap the screen: a person under your finger opens their profile (walking somewhere is done from the 🗺️ map)
function onTap(sx, sy) {
  $('#emoPick').classList.add('hidden');
  if (!G || !me || sx == null) return;
  const c = camera(), wx = (sx + c.x) / TS, wy = (sy + c.y) / TS, m = P.get(myId); if (!m) return;
  if (placing) return placeTap(wx, wy);
  if (picking) return pickTap(wx, wy);
  const here = areaOf(m.x, m.y)?.id, myRoom = roomOf(m.x, m.y);
  for (const q of [...PETST.values(), ...(myRoom?.rk === 'petshop' ? shopPets(myRoom) : [])]) {   // petting a pet (yours, someone's or the shop's) makes it hop happily
    if (PETST.get(q.owner) === q && roomOf(q.x, q.y)) continue;   // (pets are hidden indoors)
    if (areaOf(q.x, q.y)?.id !== here || Math.hypot(q.x - wx, (q.y - .35) - wy) > .6) continue;
    return petPlay(q, true);
  }
  let hit = null, hd = .8;
  for (const p of P.values()) {
    if (!inMyDim(p) || p.id === myId || p.zb || p.hg || areaOf(p.x, p.y)?.id !== here) continue;
    const d = Math.hypot(p.rx - wx, (p.ry - .35) - wy); if (d < hd) { hd = d; hit = p; }
  }
  if (hit) { FX.play('click'); if (hit.npc && !hit.bot) return talkToTown(hit); return openPanel({ kind: 'player', pid: hit.id }); }
  for (const n of STAFF) {   // tapping a staff NPC (Chef Mee, shopkeepers...) talks to them when you are close enough
    if (somOff(n) || areaOf(n.rx, n.ry)?.id !== here || Math.hypot(n.rx - wx, (n.ry - .35) - wy) > .8) continue;
    const s = STN(n.st); FX.play('click');
    if (s && Math.hypot(m.x - s.x, m.y - s.y) > (s.r || 1.3) + .8) { autoNav = false; walkTo(s.x, s.y + 1); return toast(`เดินเข้าไปใกล้ ${n.short || n.name} ก่อน`, '💬', false); }   // stop in front of them, not on top (the player hid the NPC · bug 12 Dec)
    return n.guide ? guideTalk(n) : n.som ? somTalk(n) : talkTo(n, n.st);
  }
  if (lastPtrMouse && !me.down) { autoNav = false; walkTo(wx, wy); }   // computers: click the ground to walk there
}
// ---- tap-to-walk: breadth-first path over free tiles of the current area, followed by the movement loop
let autoPath = null, autoNav = false, autoT = 0;
// walking by itself to a place picked on the map: one hop at a time (room exit → gate → door → place), using the doors on the way
function autoGuide(m) {
  const tg = nextHop(m, guide); if (!tg) { autoNav = false; return; }
  const d = Math.hypot(tg.x - m.x, tg.y - m.y), t = performance.now();
  if (tg.final) { if (d < 1.2) { autoNav = false; autoPath = null; const A0 = areaOf(m.x, m.y), dr = G.stations.find(s => s.type === 'door' && s.area === A0?.id && Math.hypot(s.x - tg.x, s.y - tg.y) < .6); if (dr) send({ t: 'enter', st: dr.id }); return; } }
  else if (d < 1.1 && t > autoT) {                          // at a way point: go through it
    autoT = t + 1600; autoPath = null;
    const A = areaOf(m.x, m.y);
    if (A?.kind === 'room') return tg.st ? doAct(tg.st, 'go') : send({ t: 'exit' });
    const gt = G.stations.find(s => s.type === 'gate' && s.area === A?.id && Math.hypot(s.x - tg.x, s.y - tg.y) < .2);
    if (gt) return doAct(gt.id, 'go');
    const door = G.stations.find(s => s.type === 'door' && s.area === A?.id && Math.hypot(s.x - m.x, s.y - m.y) < s.r + .6);
    if (door) return send({ t: 'enter', st: door.id });
    return;
  }
  if (t < autoT) return;
  if (!autoPath || Math.hypot(autoPath.tx - tg.x, autoPath.ty - tg.y) > .5) { walkTo(tg.x, tg.y); if (!autoPath) { autoNav = false; toast('เดินไปเองไม่ได้ ลองเดินเองตามลูกศร', '📍', false); } }
}
function walkTo(wx, wy) {
  const m = P.get(myId), A = areaOf(m.x, m.y); if (!A || me.down) return;
  const W = G.map.w, free = (x, y) => x >= A.x && y >= A.y && x < A.x + A.w && y < A.y + A.h && !blockedAt(x + .5, y + .5);
  const sx = Math.floor(m.x), sy = Math.floor(m.y), gx = Math.floor(wx), gy = Math.floor(wy);
  const prev = new Map([[sy * W + sx, -1]]), q = [[sx, sy]];
  let best = sy * W + sx, bd = Math.hypot(sx - gx, sy - gy);
  for (let qi = 0; qi < q.length && qi < 6000; qi++) {
    const [x, y] = q[qi]; const dd = Math.hypot(x - gx, y - gy); if (dd < bd) { bd = dd; best = y * W + x; } if (!dd) break;
    for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ex, ny = y + ey, k = ny * W + nx; if (!prev.has(k) && free(nx, ny)) { prev.set(k, y * W + x); q.push([nx, ny]); } }
  }
  const path = []; for (let k = best; k !== -1; k = prev.get(k)) path.push([k % W + .5, Math.floor(k / W) + .5]);
  path.reverse(); path.shift();
  // the last step goes to the exact spot you tapped when it is walkable
  if (bd === 0 && !blockedAt(wx, wy)) path.push([wx, wy]);
  if (!path.length) return;
  autoPath = { pts: path, goal: path[path.length - 1], stuck: 0, tries: 0, tx: wx, ty: wy };
  FX.ring(wx, wy, '#ffc94d', 450, .5);
}
// returns the direction to walk this frame (or null), and steers around anything that blocks the way
function autoStep(m, dt) {
  const ap = autoPath; if (!ap) return null;
  // how far we move this frame: a fast car passes a waypoint in one frame, so "reached" must be at least one step
  // (it used to be .12 tiles: the car overshot, turned back, overshot again — the shaking while driving home)
  const rv = me.ride && !roomOf(m.x, m.y) && !me.pose ? G.shop.vehicles[me.ride] : null, step = G.speed * (me.speedBase || me.speed || 1) * (rv ? rv.speed : running ? G.run.mul : 1) * dt;
  while (ap.pts.length && Math.hypot(ap.pts[0][0] - m.x, ap.pts[0][1] - m.y) < Math.max(.12, step * 1.1)) ap.pts.shift();
  // cut corners: head straight for a later waypoint when the way there is clear (smooth lines instead of tile zig-zags)
  const clear = (x1, y1) => { const L = Math.hypot(x1 - m.x, y1 - m.y), n = Math.ceil(L / .2); for (let i = 1; i <= n; i++) { const x = m.x + (x1 - m.x) * i / n, y = m.y + (y1 - m.y) * i / n; if (blockedAt(x, y) || blockedAt(x + .3, y) || blockedAt(x - .3, y) || blockedAt(x, y + .3) || blockedAt(x, y - .3)) return false; } return true; };
  for (let k = 0; k < 3 && ap.pts.length > 1 && clear(ap.pts[1][0], ap.pts[1][1]); k++) ap.pts.shift();
  if (!ap.pts.length) { autoPath = null; return null; }
  const [tx, ty] = ap.pts[0]; let dx = tx - m.x, dy = ty - m.y; const l = Math.hypot(dx, dy);
  dx /= l; dy /= l;
  if (ap.stuck > .35) {                 // not getting anywhere: turn aside, then plan the route again
    if (++ap.tries > 4) { autoPath = null; toast('ไปต่อไม่ได้ มีอะไรขวางทางอยู่', '🚧', false); return null; }
    ap.stuck = 0; const side = ap.tries % 2 ? 1 : -1; [dx, dy] = [-dy * side, dx * side]; ap.sideT = .25; ap.side = [dx, dy];
    const g = [ap.tx, ap.ty]; setTimeout(() => { if (autoPath === ap) { walkTo(g[0], g[1]); if (autoPath) autoPath.tries = ap.tries; } }, 260);
  }
  if (ap.sideT > 0) { ap.sideT -= dt; [dx, dy] = ap.side; }
  return [dx, dy];
}
// talk to the nearest person (player or townsfolk) within a few steps
function nearestPerson(r = 3) {
  const m = P.get(myId); if (!m) return null; const here = areaOf(m.x, m.y)?.id;
  let best = null, bd = r;
  for (const p of P.values()) {
    if (!inMyDim(p) || p.id === myId || p.zb || p.hg || areaOf(p.x, p.y)?.id !== here) continue;
    const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p; }
  }
  return best;
}
// 💬 the big button talks to a townsperson standing right next to you (no need to tap them), unless a place is closer
const TT = { p: null };
function talkTarget() {
  const m = P.get(myId); if (!m || me?.cast || me?.pass || driving() || swimming() || placing || picking) return null;
  const here = areaOf(m.x, m.y)?.id; let best = null, bd = 2.3;
  for (const p of P.values()) {
    if (!p.npc || p.bot || p.zb || p.hg || p.id === myId || areaOf(p.x, p.y)?.id !== here) continue;
    const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p; }
  }
  if (!best || near && !(near.type === 'pier' && bd <= 1.3 || near.type === 'seat' && (bd <= 1.5 || bd < Math.hypot(near.x - m.x, near.y - m.y)))) return null;   // a counter, door, bed or job in reach always wins (it stole the button in shops and the hospital); by the water only someone right beside you
  return best;
}
function talk() {
  if (!G || !me) return;
  FX.play('click');
  // whoever is closest wins: a player or townsperson standing next to you comes before the staff behind the desk
  const p = nearestPerson(3.5), m = P.get(myId), sf = near && STAFF_AT[near.id];
  const pd = p ? Math.hypot(p.x - m.x, p.y - m.y) : 1e9, sd = sf ? Math.hypot(sf.x - m.x, sf.y - m.y) : 1e9;
  if (p && pd <= sd + .4) return p.npc && !p.bot ? talkToTown(p) : openPanel({ kind: 'player', pid: p.id });
  if (sf) return onAction();
  toast('ไม่มีใครอยู่ใกล้ๆ เดินเข้าไปใกล้คนที่อยากคุยก่อน', '💬', false);
}

//#part football.js
// ------------------------------------------------------------------ interaction
let near = null, actCd = 0;
// ☠️ toxic forest: rocks and ore you can swing at (drawn here until the art comes: assets tx_rock, tx_cu/ag/au/di, tx_tree)
let TOX = null;
const TOX_COL = { cu: '#d0773a', ag: '#dfe6ee', au: '#ffd24a', di: '#6fe8ff' };
const toxNear = () => { const m = P.get(myId); if (!TOX || !m || areaOf(m.x, m.y)?.id !== 'toxic') return null; let b = null, bd = 1.7; for (const n of TOX) { if (n.k === 'tree' || n.hp <= 0) continue; const d = Math.hypot(n.x - m.x, n.y - m.y); if (d < bd) { bd = d; b = n; } } return b; };
function drawTox(n, X, Y, t) {
  const px = n.x * TS + X, py = n.y * TS + Y, sh = n.hitT && t - n.hitT < 150 ? Math.sin(t / 15) * TS * .05 : 0;
  if (n.k === 'tree') { if (spr('tx_tree', n.x, n.y + .3, X, Y)) return; ctx.strokeStyle = '#4a3a2c'; ctx.lineWidth = TS * .16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, py + TS * .3); ctx.lineTo(px, py - TS * 1.3); ctx.moveTo(px, py - TS * .7); ctx.lineTo(px - TS * .45, py - TS * 1.15); ctx.moveTo(px, py - TS * .95); ctx.lineTo(px + TS * .4, py - TS * 1.45); ctx.stroke(); return; }
  if (n.hp <= 0) return;
  if (spr(n.k === 'rock' ? 'tx_rock' : 'tx_' + n.k, n.x + sh / TS, n.y + .3, X, Y)) return;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(px, py + TS * .25, TS * .45, TS * .14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7d7f86'; ctx.strokeStyle = '#3c3e44'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px + sh, py, TS * .42, TS * .32, 0, 0, 7); ctx.fill(); ctx.stroke();
  const c = TOX_COL[n.k]; if (c) { ctx.fillStyle = c; for (const [dx, dy] of [[-.15, -.08], [.12, .05], [.02, -.17]]) { ctx.beginPath(); ctx.moveTo(px + sh + dx * TS, py + (dy - .09) * TS); ctx.lineTo(px + sh + (dx + .07) * TS, py + dy * TS); ctx.lineTo(px + sh + dx * TS, py + (dy + .09) * TS); ctx.lineTo(px + sh + (dx - .07) * TS, py + dy * TS); ctx.fill(); } }
}
function findNear() {
  const m = P.get(myId); if (!m || !G || me?.down) return null;
  const here = areaOf(m.x, m.y)?.id;
  if (me?.pose === 'gym') return { id: 'gymbeat', type: 'gymbeat', icon: '💪', label: gymBeat.n >= 10 ? `🔥 คอมโบ ${gymBeat.n} · เร็ว x2` : gymBeat.n >= 1 ? `⚡ ${gymBeat.n} · เร็ว x1.5` : 'กดตามจังหวะ = เร็วขึ้น!', x: m.x, y: m.y };   // 🏋️ on a machine: the big button keeps the beat
  { const c = me?.mis?.cur; if (c?.k === 'work' && here === (c.area || 'town') && Math.hypot(c.x - m.x, c.y - m.y) < 1.9) return { id: 'misboost', type: 'misboost', icon: '⚡', label: `${c.label} · ⚡ ลงมือ! (มินิเกม)`, x: c.x, y: c.y }; }   // ⚡ a job on the spot: a quick action game finishes it (standing still still works, slowly)
  { const c = me?.mis?.cur; if (c?.k === 'twist' && c.tw) return { id: 'mistw', type: 'mistw', icon: '🔀', label: 'เหตุการณ์ไม่คาดคิด · แตะเพื่อเลือก', x: m.x, y: m.y }; }
  if (BIGJ && here === 'town' && Math.hypot(BIGJ.x - m.x, BIGJ.y - m.y) < 4.5 && !G.stations.some(s => (s.type === 'door' || s.type === 'gate') && s.area === here && Math.hypot(s.x - m.x, s.y - m.y) <= s.r)) return { id: 'bigj', type: 'bigj', icon: BIGJ.icon, label: `👥 ${BIGJ.title} · แตะรัวๆ ช่วยกัน! (${Math.floor(BIGJ.prog / BIGJ.max * 100)}%)${(BIGJ.n || 0) < 2 ? ' · ต้องมีคนช่วย 2 คนขึ้นไป' : ''}`, x: BIGJ.x, y: BIGJ.y };
  if (hgIn()) {   // 🏚️ a frozen friend to revive, or something on the floor to pick up
    const r = roomOf(m.x, m.y);
    for (const p of P.values()) if (p.id !== myId && hgDown(p.id) && Math.hypot(p.x - m.x, p.y - m.y) < 1.5) return { id: 'hrev', type: 'hrev', icon: '🧶', label: 'ผูกข้อมือเรียกขวัญ', x: p.x, y: p.y };
    for (const [k, ix, iy] of HGV.here || []) if (Math.hypot(r.x + ix - m.x, r.y + iy - m.y) < 1.2) return { id: 'hpick', type: 'hpick', icon: HGV.it?.[k]?.[1] || '✋', label: 'เก็บ' + (HGV.it?.[k]?.[0] || ''), x: r.x + ix, y: r.y + iy };
  }
  { const ta = me?.tomeAt; for (const s of G.stations) if (s.type === 'tome') { const on = ta && ta[0] === s.n; s.x = on ? ta[1] : -99; s.y = on ? ta[2] : -99; } }   // 📕 only your next tome, at today's random spot (the rest stay hidden)
  let best = null, bd = 1e9;
  for (const s of G.stations) {
    if (s.until && Date.now() + clockOff >= s.until) continue;
    if (s.area === 'town' && projHides(s)) continue;
    if (s.area !== here || s.type === 'yzone' && yzOpen(s.idx, s.z) || (s.type === 'lk' || s.type === 'lksky') && !lkOnC()) continue;
    const d = Math.hypot(s.x - m.x, s.y - m.y);
    if (d <= s.r && d < bd && (s.type !== 'hdoor' || hgDoor(s))) { bd = d; best = s; }
  }
  if (me?.gang?.id) for (const h of HQS) if (h.id === me.gang.id && h.area === here && Math.hypot(h.tx + 3 - m.x, h.ty + 3.4 - m.y) < 1.8) return { id: 'ghqd', type: 'ghqdoor', icon: '🏴', label: `เข้าฐานแก๊ง ${h.name}`, x: h.tx + 3, y: h.ty + 3.4 };   // 🏴 our HQ's front door on the map
  { const r = areaOf(m.x, m.y), g = me?.gang;   // 🪑 my gang's HQ: sit / drink / eat / play with a placed piece
    if (r && (r.rk === 'ghq' || r.gyard) && g?.hq?.sl === r.gs) { const h = HQS.find(q => q.sl === r.gs), fl = r.gyard ? 9 : 1;
      for (const [k, f0, x, y, , kd, u] of h?.gd || []) { const L = GDU[u], d = Math.hypot(r.x + x - m.x, r.y + y - m.y); if (L && f0 === fl && d <= (kd === 'wall' ? 3 : 2.2) && d < bd) { bd = d; best = { id: 'gdu' + k, type: 'gduse', k, u, icon: L[0], label: L[1], x: r.x + x, y: r.y + y, r: 2.2, area: here }; } } } }
  if (best?.type === 'hdoor') { const d = hgDoor(best); best = { ...best, label: d[1], icon: d[2] >= 0 && !d[3] ? '🔒' : '🚪' }; }
  if (here === 'town' && wd?.stalls?.length) for (const st of wd.stalls) { const d = Math.hypot(st.x - m.x, st.y - m.y); if (d <= 2.4 && d < bd) { bd = d; best = { id: 'stall_' + st.l, type: 'stall_spot', icon: '🏮', label: st.sign, x: st.x, y: st.y, r: 2.4, area: 'town' }; } }
  if (MSV?.step && !MSV.end && MSV.step.k === 'go' && MSV.step.at) { const h = MSV.step.h, nowH = hourNow(), okH = !h || (h[0] <= h[1] ? (nowH >= h[0] && nowH < h[1]) : (nowH >= h[0] || nowH < h[1])); const ms0 = okH && STN(MSV.step.at); if (ms0 && ms0.area === here && Math.hypot(ms0.x - m.x, ms0.y - m.y) <= (ms0.r || 1) + 2.5) return { id: 'ms_go', type: 'ms_go', icon: '🔍', label: 'สำรวจตรงนี้', x: ms0.x, y: ms0.y, r: (ms0.r || 1) + 2.5, area: here }; }
  if (me?.case && here === 'town') {   // 🕵️ question a suspect / pick up a clue
    me.case.sus.forEach((q, i) => { const d = Math.hypot(q.x - m.x, q.y - m.y); if (d <= 2 && d < bd) { bd = d; best = { id: 'dets' + i, type: 'dets', i, icon: '🗣️', label: `สอบปากคำ ${q.name}`, x: q.x, y: q.y, r: 2, area: here }; } });
    me.case.clues.forEach((q, i) => { const d = Math.hypot(q.x - m.x, q.y - m.y); if (!q.found && d <= 2.4 && d < bd + .5) { bd = d; best = { id: 'detc' + i, type: 'detc', i, icon: '🔎', label: 'ตรวจเบาะแส', x: q.x, y: q.y, r: 2.4, area: here }; } });
  }
  // ☂️ the umbrella man (only around while it rains): a yellow ring and the action button talk to him
  for (const p of P.values()) if (p.umb && p.npc) { const d = Math.hypot(p.x - m.x, p.y - m.y); if (d <= 1.8 && d < bd) { bd = d; best = { id: 'umbman', type: 'umb', npc: p, label: 'คุยกับลุงชัย (ซื้อร่ม)', icon: '☂️', x: p.x, y: p.y, r: 1.8, area: here }; } }
  for (const n of STAFF) if (n.som && !somOff(n) && areaOf(n.rx, n.ry)?.id === here) { const d = Math.hypot(n.rx - m.x, n.ry - m.y); if (d <= 1.3 && d < bd) { bd = d; best = { id: 'som', type: 'som', npc: n, label: 'คุยกับลุงสมชาย', icon: '🧓', x: n.rx, y: n.ry, r: 1.3, area: here }; } }   // 🧓 he has no spot of his own (stands between the doctor and a bed)
  if (here === 'town' && FBALL && zoneOf(m.x, m.y) === 'field') { const d = Math.hypot(FBALL.rx - m.x, FBALL.ry - (m.y - .1)); if (d <= 1.25 && d < bd + .6) { bd = d; best = { id: 'fbball', type: 'ball', icon: '⚽', label: '⚽ เตะ!' }; } }   // ⚽ near the ball: the action button kicks it
  // vegetable fields laid out in a home yard
  const ya = AREA[here];
  if (ya?.yard) { const h = wd?.houses?.[ya.house]; if (h) for (const k of h[2]) {
    const pos = furnPos(h, k); if (!pos || pos[0] !== 9 || !G.shop.furniture[fbase(k)]?.field) continue;
    const tile = G.shop.furniture[fbase(k)].tile, x = ya.x + pos[1], y = ya.y + pos[2] - (tile ? .5 : .9), d = Math.hypot(x - m.x, y - m.y), rr = tile ? 1.0 : 1.6;
    if (d < rr && d < bd) { bd = d; best = { id: 'yf:' + k, type: 'yfield', k, house: ya.house, x, y, r: rr, icon: '🌱', label: tile ? 'แปลงดิน' : 'แปลงผัก', tile }; }
  } }
  // the water's edge (with a rod): fish right here; keeps the spot while a cast is out
  if (!best && (me?.rods || []).length) {
    const pool = waterPoolAt(m.x, m.y);
    if (pool) { waterNear = { id: 'water', type: 'pier', pool, label: `ตกปลา · ${POOL_NAME[pool]}`, icon: '🎣', x: m.x, y: m.y, r: 3, area: here }; best = waterNear; }
    else if (me.cast && waterNear) best = waterNear;
    else waterNear = null;
  }
  // rider: hand the food to the customer you are standing next to
  if (me?.career === 'rider') for (const j of me.jobs || []) if (j.mine && j.state === 'picked') {
    const tgt = j.npc ? (j.area === here ? j.dest : null) : (() => { const p = P.get(j.custId); return p && areaOf(p.x, p.y)?.id === here ? p : null; })();
    if (tgt && Math.hypot(tgt.x - m.x, tgt.y - m.y) < 2.2) return { id: 'deliver' + j.id, type: 'deliver', oid: j.id, icon: '🥡', label: `ส่งอาหารให้ ${j.cust}`, x: tgt.x, y: tgt.y };
  }
  return best;
}
const onBike = () => { const m = P.get(myId), v = me?.ride && G.shop?.vehicles?.[me.ride]; return !!(v && v.kind === 'moto' && !v.mount && me.ride !== 'escoot' && m && !roomOf(m.x, m.y) && !me.pose); };
let nbGlowDone = false;
const gymBeat = { n: 0 };
(function gymPulse() {   // the button pulses on every 800 ms beat (performance.now() % 800 ≈ 0), the same clock the tap is judged by
  const b = $('#actBtn'); if (b && me?.pose === 'gym') { b.classList.add('beatOn'); setTimeout(() => b.classList.remove('beatOn'), 160); } else gymBeat.n = 0;
  setTimeout(gymPulse, 800 - performance.now() % 800);
})();
const nmNear = () => { const m = P.get(myId); if (!(NMV?.open && m)) return false; const d = Math.hypot(m.x - NM_SPOT.x, m.y - NM_SPOT.y); return d < 3 && !(near && Math.hypot(m.x - near.x, m.y - near.y) < d); };   // a closer person/place (พี่โฟกัส, ลุงจุก by the hall) wins over the stall   // 🏮 tap the big button at the stall
// 🛵 a friend on a bike/car right next to you: the big button hops on
const HN = { o: null };
const hopNear = () => { const m = P.get(myId); if (!m || me?.ride || me?.pass || me?.pose) return null; let b = null, bd = 2.5;
  for (const o of P.values()) { const v = o.veh && G.shop?.vehicles?.[o.veh]; if (o.id === myId || o.npc || !v || v.kind === 'heli' || v.mount || o.veh === 'escoot') continue; const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < bd) { bd = d; b = o; } }
  return b; };
const ltsNear = () => { const m = P.get(myId); return !!(LTS.near && m && areaOf(m.x, m.y)?.id === 'town'); };
const busNear = () => { const m = P.get(myId); return !!(BUS?.on && m && Date.now() + clockOff < BUS.until && Math.hypot(m.x - BUS.x, m.y - BUS.y) < 4); };
// 📜 standing by something the town built (not the bridge you walk on): its plaque with the builders' names
const projNear = () => { const m = P.get(myId); if (!m || !PROJ?.done?.length || areaOf(m.x, m.y)?.id !== 'town') return null;
  return PROJ.done.find(d => { const L = G.projPlace?.[d.id]; return L && d.id !== 'bridge13' && Math.abs(m.x - L.cx) < L.w / 2 + .8 && m.y > L.by - 3.2 && m.y < L.by + 1.6; }) || null; };
function onAction() {
  if (!nbGlowDone && near && (near.id === 'water' || STAFF_AT[near.id])) { nbGlowDone = true; $('#actBtn').classList.remove('nbGlow'); }
  if (driving() || swimming()) return send({ t: 'rideoff' });
  if (me.pass) return send({ t: 'hopoff' });
  if (busNear()) return send({ t: 'ghost' });   // 🚌 standing at bus 99: the big button gets you on
  if (me?.cast && waterNear) return me.cast.state === 'fight' ? fightPress() : strike();   // 🎣 a cast is out: the button stays the rod even if a person/NPC walks up
  if (!near || near.type !== 'gate') { const n = toxNear(); if (n) { const t0 = performance.now(); if (t0 < actCd) return; actCd = t0 + 330; const m = P.get(myId); if (m) { m.swT = t0; m.swF = n.x < m.x; } return send({ t: 'mine.hit', i: n.i }); } }   // ☠️ swing the pickaxe
  if (!near) { const d = projNear(); if (d) return openPanel({ kind: 'projsign', id: d.id }); }   // 📜 a finished town building: read its plaque
  { const tp = talkTarget(); if (tp) return talkToTown(tp); }
  if (nmNear()) { send({ t: 'nm', op: 'view' }); return openPanel({ kind: 'nightmkt' }); }   // 🏮 at the night-market stall
  if (!near && ltsNear()) return FN.openLotto();   // 🎫 by the lottery seller: the big button (the pop-up button was in the way)
  if (!near) { const o = hopNear(); if (o) return send({ t: 'req', kind: 'hop', to: o.id }); }
  if (!near && onBike()) { const t0 = performance.now(); if (t0 < actCd) return; actCd = t0 + 1800; return send({ t: 'wheelie' }); }
  if (!near) { toast('เดินเข้าไปใกล้สถานที่ต่างๆ (ไอคอนลอย) เพื่อใช้งาน', '👣', true); return; }
  if (near.type === 'ghqdoor') return send({ t: 'gang', op: 'hqin' });
  if (near.type === 'gduse') {   // 🗺️ 📌 📮 open here; the rest the server does
    const g = me?.gang;
    if (near.u === 'plan') return FN.openDist();
    if (near.u === 'store') return g?.role === 'mem' ? openPanel({ kind: 'gang', gtab: 'deco' }) : startPick();
    if (near.u === 'board') { if (g?.role === 'mem') return toast(g.note ? '📌 ' + g.note : 'ยังไม่มีประกาศ', '📌', true);
      const t = prompt('ประกาศถึงสมาชิกแก๊ง (ไม่เกิน 120 ตัว · เว้นว่าง = ลบ)', g?.note || ''); return t == null ? undefined : send({ t: 'gang', op: 'gdnote', text: t }); }
    if (near.u === 'mail') { const t = prompt('จดหมายถึงสมาชิกแก๊งทุกคน (ส่งได้ทุก 30 นาที)', ''); return t?.trim() ? send({ t: 'gang', op: 'gdmail', text: t }) : undefined; }
    return send({ t: 'gang', op: 'gduse', k: near.k });
  }
  if (near.type === 'ms_go') { const t0 = performance.now(); if (t0 < actCd) return; actCd = t0 + 700; return FN.msAdv(); }
  if (near.type === 'stall_spot') return FN.openStalls();
  if (near.type === 'mayordesk') return FN.openMayor();   // 🏛️ the mayor's desk in the residence: the election / mayor app
  if (near.type === 'ball') return fbKick();
  const t = performance.now();
  const master = me.admin && me.god?.doors;
  if (near.type === 'door' && near.renov && !master) return toast(`${near.label} ปิดปรับปรุงชั่วคราว 🚧`, '🚧', false);
  if (near.type === 'door' && near.house !== undefined && wd?.houses?.[near.house]?.[0]) { if (t < actCd) return; actCd = t + 1300; return send({ t: 'enter', st: near.id }); }   // 🏠 a house with an owner: walk straight in like any building (the server checks who may enter)
  if (near.type === 'door' && near.house === undefined) {
    if (t < actCd) return; actCd = t + 1300;
    if (!isOpen(near.bld) && !master) { const o = G.hours[near.bld]; return toast(`${near.label} ปิดอยู่ (เปิด ${hhmm(o[0])}–${hhmm(o[1])})`, '🔒', false); }
    return send({ t: 'enter', st: near.id });
  }
  if (near.type === 'exit') { if (t < actCd) return; actCd = t + 1300; return send({ t: 'exit' }); }
  if (near.type === 'gate' && near.renov && !master) return toast('ไร่ชานเมืองปิดปรับปรุงชั่วคราว 🚧', '🚧', false);
  if (near.type === 'gate') { if (t < actCd) return; actCd = t + 1300; return doAct(near.id, 'go'); }
  if (near.type === 'deliver') return send({ t: 'order_deliver', id: near.oid });
  if (near.type === 'gymbeat') {   // on the beat (±170 ms of the 800 ms pulse): a hit, the combo grows; off the beat: the combo resets
    const ph = performance.now() % 800, hit = Math.min(ph, 800 - ph) < 170;
    if (!hit) { gymBeat.n = 0; FX.play('click'); return; }
    gymBeat.n++; FX.play(gymBeat.n % 10 ? 'ding' : 'levelup'); if (navigator.vibrate) navigator.vibrate(15); if (!(gymBeat.n % 10)) toast(`💪 ตรงจังหวะ ${gymBeat.n} ครั้งติด! เยี่ยมมาก`, '💪');
    return send({ t: 'gymbeat' });
  }
  if (near.type === 'misboost') { if (t < actCd || $('#miniG')) return; actCd = t + 800; FX.play('click'); return send({ t: 'mission', op: 'mini0' }); }
  if (near.type === 'mistw') { const c = me.mis.cur; return twistDlg(c.icon || '🔀', String(c.label || '').replace(/^🔀 /, ''), c.tw); }
  if (near.type === 'bigj') { FX.play('chop'); if (navigator.vibrate) navigator.vibrate(12); return send({ t: 'mission', op: 'big' }); }
  if (near.type === 'hpick' || near.type === 'hrev') { if (t < actCd) return; actCd = t + 350; FX.play('pop'); return send({ t: 'haunt', op: near.type === 'hpick' ? 'pick' : 'revive' }); }
  if (near.type === 'hdoor' || near.type === 'hexit') { if (t < actCd) return; actCd = t + 700; if (near.type === 'hdoor') hgSnd(Math.random() < .35 ? 'creak' : 'door', .6); return doAct(near.id, 'go'); }
  if (near.type === 'apin') { if (t < actCd) return; actCd = t + 250; FX.play('click'); if (navigator.vibrate) navigator.vibrate(15); return doAct(near.id, 'knock'); }
  if (near.type === 'seat') return doAct(near.id, 'sit');
  if (near.type === 'wbell') { if (t < actCd) return; actCd = t + 600; bellT = performance.now(); return doAct(near.id, 'ring'); }
  if (near.type === 'siamsi') { if (t < actCd) return; actCd = t + 1500; return doAct(near.id, 'shake'); }
  if (near.type === 'trash' && me.redeem && me.crook) { if (t < actCd) return; actCd = t + 1000; return doAct(near.id, 'clean'); }   // 🧹 the police quest
  if (near.type === 'trash' && job('beggar')) { if (t < actCd) return; actCd = t + 1500; return doAct(near.id, 'run'); }
  if (near.type === 'trash') return toast('ถังขยะ · ขอทานวิ่งเก็บขยะเริ่มจากตรงนี้', '🗑️', false);
  if (near.type === 'chair' && me.career === 'office') return doAct(near.id, 'sit');
  if (near.type === 'sdesk' && me.career === 'teacher') { if (t < actCd) return; actCd = t + 800; return doAct(near.id, 'teach'); }
  if (near.type === 'sdesk' && me.enrolled) return doAct(near.id, 'sit');
  if (near.type === 'gym') { if (t < actCd) return; actCd = t + 600; return doAct(near.id, 'use'); }
  if (near.type === 'rgate') { if (t < actCd) return; actCd = t + 800; return doAct(near.id, 'use'); }
  if (near.type === 'rbarn') { if (me.career !== 'rancher' && !me.admin) return toast('ต้องเป็นคนเลี้ยงสัตว์ก่อน · คุยกับลุงทุ่งที่สำนักงานฟาร์มเพื่อสมัครงาน', '🐄', false); if (t < actCd) return; actCd = t + 1200; return doAct(near.id, 'use'); }
  if (/^k(pantry|board|pan|pot|grill|plate)$/.test(near.type)) { if (t < actCd) return; actCd = t + 250; return doAct(near.id, 'use'); }   // cooking battle stations
  if (near.type === 'kitchen' && me.cook) { if (t < actCd) return; actCd = t + 400; return doAct(near.id, 'serve'); }   // the server decides (the client copy can lag right after picking up the plate)
  if (near.type === 'pier') {                                         // fishing is all on the big button: cast, strike, (hold to reel), lift
    if (!me.cast) { if (t < actCd) return; actCd = t + 900; if (nbFishHelp()) setTimeout(() => toastNow('เหวี่ยงแล้ว! รอทุ่นจม… แล้วกดปุ่มใหญ่', '🎣'), 400); return doAct(near.id, 'cast'); }
    if (me.cast.state === 'fight') return fightPress();
    return strike();
  }
  if (near.type === 'umb') return talkToTown(near.npc);
  if (near.type === 'som') return somTalk(near.npc);
  if (near.type === 'dets') { if (t < actCd) return; actCd = t + 800; return send({ t: 'det', op: 'ask', i: near.i }); }
  if (near.type === 'detc') { if (t < actCd) return; actCd = t + 800; return send({ t: 'det', op: 'clue', i: near.i }); }
  if (near.type === 'note') return dialog({ name: near.label, face: null, lines: [near.text], choices: [{ label: '👌 โอเค', fn: dialogClose }] });   // a plain readable sign
  if (near.type === 'tome') { if (t < actCd) return; actCd = t + 1500; return doAct(near.id, 'take'); }   // 📕 a secret tome
  if (near.type === 'wish' || near.type === 'secret') { if (t < actCd) return; actCd = t + 900; return doAct(near.id, near.type === 'wish' ? 'toss' : 'read'); }
  if (panel?.st === near.id) { closePanel(); return; }
  if (dlgQ) { dlgTap(); return; }
  if (STAFF_AT[near.id]?.guide) return guideTalk(STAFF_AT[near.id]);
  if (STAFF_AT[near.id]) return talkTo(STAFF_AT[near.id], near.id);
  openPanel({ kind: near.type, st: near.id });
}
// the big button: tap = use / enter, press and hold = run while held
{
  const ab = $('#actBtn'); let hold = null;
  ab.addEventListener('pointerdown', e => { e.preventDefault(); ab.setPointerCapture?.(e.pointerId); if (FG) { reelHold = true; fightPress(); hold = { id: e.pointerId, fish: 1 }; return; } hold = { id: e.pointerId, ran: false, tm: setTimeout(() => { if (hold) { hold.ran = true; setRun(true); if (navigator.vibrate) navigator.vibrate(20); } }, 320) }; });
  const up = e => { if (!hold || hold.id !== e.pointerId) return; if (hold.fish) { reelHold = false; hold = null; return; } clearTimeout(hold.tm); const ran = hold.ran; hold = null; if (ran) setRun(false); else if (e.type === 'pointerup') onAction(); };
  ab.addEventListener('pointerup', up); ab.addEventListener('pointercancel', up);
  ab.addEventListener('contextmenu', e => e.preventDefault());
}

// ------------------------------------------------------------------ main loop
let stuckT = 0, unstickAt = 0, downHintAt = 0;
let last = performance.now(), sendT = 0, lastSent = '', holdAfterTp = false, meMoving = false, fadeT = 0;
let homeBtnT = 0;
let frameT = 0, FDT = 1 / 60, liveT = 0, mdtS = 1 / 60;
const camS = { x: 0, y: 0, on: false };
function frame(t) {
  requestAnimationFrame(frame); placeBan(t);
  // battery saver: full 60 fps while you walk, touch or anything moves near you; 30 fps only when standing idle
  const idle = performance.now() - Math.max(lastInput, liveT) > 1500 && !joy;
  if (FPS_CAP ? !cvNew && t - frameT < (FPS_CAP < 60 ? 31 : 12) : ECO && !cvNew && (idle || DPR_LOW ? t - frameT < 31 : t - frameT < 12)) return; frameT = t; cvNew = false;   // (and never more than 60 fps on phones: 90/120 Hz screens heat up and slow down)
  dlgTick();
  if (G && me && t - homeBtnT > 400) { homeBtnT = t; const m0 = P.get(myId), r0 = m0 && areaOf(m0.x, m0.y); { const vs = (me.vehicles || []).filter(k => G.shop.vehicles[k]), rb = $('#rideBtn'), v = G.shop.vehicles[me.ride]; rb.classList.toggle('hidden', !vs.length || !!(r0 && r0.kind === 'room')); rb.classList.toggle('on', !!v); const lbl = v ? `<span>🚶</span><small>ลงรถ</small>` : `<span>${G.shop.vehicles[vs[0]]?.icon || '🛵'}</span><small>ขี่รถ</small>`; if (rb.dataset.lbl !== lbl) { rb.dataset.lbl = lbl; rb.innerHTML = lbl; } } paintDocBack(); const atHome = !!ghqHere() || r0 && (r0.rk === 'house' || r0.yard) && r0.house === me.house; $('#homeBtn').classList.toggle('hidden', !atHome || !!placing); const gh = $('#goHomeBtn'); if (gh) gh.classList.toggle('hidden', !me.hown || !!me.guest || atHome || !!me.jail || !!me.down || hgIn() || !!placing); if (placing && !atHome) endPlace(); }
  const dt = Math.min(0.1, (t - last) / 1000); last = t; FDT = dt; dprWatch(dt);   // up to 1/10 s: a phone at 10–20 fps no longer plays in slow motion
  // my own movement uses a smoothed frame time: a single slow frame (a hiccup on a phone) is spread out instead of jumping
  // the player (a fast car most of all) forward in one go; a phone that is slow all the time still moves at full speed
  mdtS += (dt - mdtS) * .2; const mdt = Math.min(dt, mdtS * 1.35 + .004);
  if (!G || !me) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#14181d'; ctx.fillRect(0, 0, cv.width, cv.height); return; }
  if (RUN && !RUN.over && !document.getElementById('runWin')?.classList.contains('hidden')) return;   // the trash run covers the screen: don't draw the town under it (phones lagged)
  const m = P.get(myId);
  if (m) {
    let dx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    let dy = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
    if (joy && Math.hypot(joy.dx, joy.dy) > 0.15) { dx = joy.dx; dy = joy.dy; }
    if (mouseHold && !dx && !dy && performance.now() - mouseHold.t > 260) { const c = camera(), hx = (mouseHold.x + c.x) / TS - m.rx, hy = (mouseHold.y + c.y) / TS - (m.ry - .35), l = Math.hypot(hx, hy); if (l > .3) { dx = hx / l; dy = hy / l; } }
    if (dx || dy) { autoPath = null; autoNav = false; }
    else if (autoNav && guide && !me.down) autoGuide(m);
    if (!dx && !dy && autoPath && !me.down) { const st = autoStep(m, mdt); if (st) [dx, dy] = st; }
    const ox0 = m.x, oy0 = m.y;
    if (holdAfterTp) { if (!dx && !dy && !joy) holdAfterTp = false; else { dx = 0; dy = 0; } }
    if (me.down) {
      if ((dx || dy) && performance.now() > downHintAt) { downHintAt = performance.now() + 4000; toast(me.down.kind === 'jail' ? 'ติดคุกอยู่ เดินไม่ได้ รอพ้นโทษ' : me.down.kind === 'hosp' ? 'คุณหมดสติอยู่บนเตียง เดินไม่ได้ · รอเจ้าหน้าที่รักษาให้ฟื้น (ดูเวลาด้านล่าง)' : 'หิวจนหมดแรง เดินไม่ได้ · กินอะไรสักอย่างเพื่อฟื้น', '🛏️', false); }
      dx = 0; dy = 0;
    }
    if (hgDown(myId)) { dx = 0; dy = 0; }   // 😱 frozen by a ghost in the haunted house
    if (driving()) {                          // bumper cars: touching another car bounces you both apart
      const now0 = performance.now(), s = STN('ride_bumper');
      if (now0 > bump.until) {
        const others = [...P.values()].filter(o => o.id !== myId && o.pose === 'fun' && String(o.fn).startsWith('bumper:')).map(o => [o.rx, o.ry]);
        const used = ridersOf('bumper'); for (let i = 0; i < 4; i++) if (!used.has(i)) { const q = seatPos(s, i, now0 / 1000); others.push([q.x, q.y - .32]); }
        for (const [ox, oy] of others) { const ddx = m.x - ox, ddy = m.y - oy, dd = Math.hypot(ddx, ddy); if (dd < .85) { bump.x = ddx / (dd || 1); bump.y = ddy / (dd || 1); bump.until = now0 + 380; FX.play('pop'); FX.burst((m.x + ox) / 2, (m.y + oy) / 2 - .4, '#ffd45e', 8); if (navigator.vibrate) navigator.vibrate(60); break; } }
      }
      if (now0 < bump.until) { dx = bump.x * 1.4; dy = bump.y * 1.4; }
    }
    if (me.pass) {                             // riding as a passenger: you go where the driver goes
      const d = P.get(me.pass);
      if ((dx || dy) && performance.now() > downHintAt) { downHintAt = performance.now() + 4000; toast('นั่งรถเพื่อนอยู่ · กดปุ่ม "ลงรถ" เพื่อลง', '🛵', false); }
      if (d) { m.x = d.x; m.y = d.y; m.rx = d.rx; m.ry = d.ry; m.f = d.f; }
      dx = 0; dy = 0;
    }
    const l = Math.hypot(dx, dy); meMoving = false;
    if (l > 0.01) {
      if (l > 1) { dx /= l; dy /= l; }
      { const dl = dkLv(m); if (dl && !driving()) { const a0 = Math.sin(performance.now() / 380) * (dl === 2 ? .6 : .22), c0 = Math.cos(a0), s0 = Math.sin(a0); [dx, dy] = [dx * c0 - dy * s0, dx * s0 + dy * c0]; } }   // 🥴 drunk: the path weaves
      if (running && (!canRun() || me.run === false && performance.now() - runSetT > 1500)) setRun(false);
      const rv = me.ride && !roomOf(m.x, m.y) && !me.pose ? G.shop.vehicles[me.ride] : null, sp = G.speed * (me.speedBase || me.speed || 1) * (rv ? rv.speed : running ? G.run.mul : 1) * (HGV?.on && hgIn() ? HGV.slow || 1 : 1) * mdt;
      // round to what we send so client and server always agree
      const r2 = v => Math.round(v * 100) / 100;
      const swim = swimming(), inPool0 = nearPoolW(m.x, m.y), ar0 = rv?.fly || me.admin && me.god?.fly ? areaOf(m.x, m.y) : null, stuck = !ar0 && !swim && blockedAt(m.x, m.y), free0 = (x, y) => stuck && !solid(x, y) ? true : ar0 ? x > ar0.x + .6 && y > ar0.y + .8 && x < ar0.x + ar0.w - .6 && y < ar0.y + ar0.h - .4 : !blockedAt(x, y);   // helicopters fly over everything, but stay on this map
      const free = (x, y) => ar0 && !rv?.fly ? free0(x, y) : swim ? inPoolW(x, y) : nearPoolW(x, y) && (!inPool0 || poolDeep(x, y) > poolDeep(m.x, m.y) + .001) ? false : free0(x, y);   // swimmers stay in the water; nobody walks or drives into it
      const bx = m.x, by = m.y;
      for (let i = 0, n = Math.max(1, Math.ceil(sp / .3)), ss = sp / n; i < n; i++) {   // long steps (fast car, slow phone) in small pieces: never jump through a wall
        const nx = r2(m.x + dx * ss); if (free(nx, m.y)) m.x = nx;
        const ny = r2(m.y + dy * ss); if (free(m.x, ny)) m.y = ny;
      }
      // corner assist: brushing the edge of a tree, pole or pot slides you around it instead of stopping dead
      if (m.x === bx && m.y === by && !ar0) {
        const slide = (ax, ay, px, py) => { if (!ax && !ay) return false; for (let o = .06; o <= .52; o += .04) for (const sg of [1, -1]) { const qx = bx + px * o * sg, qy = by + py * o * sg; if (free(qx, qy) && free(r2(qx + ax * sp), r2(qy + ay * sp))) { const k = Math.min(sp, o); m.x = r2(bx + px * k * sg); m.y = r2(by + py * k * sg); if (!free(m.x, m.y)) { m.x = bx; m.y = by; continue; } return true; } } return false; };
        if (Math.abs(dx) >= Math.abs(dy)) slide(Math.sign(dx), 0, 0, 1) || slide(0, Math.sign(dy), 1, 0);
        else slide(0, Math.sign(dy), 1, 0) || slide(Math.sign(dx), 0, 0, 1);
      }
      m.f = Math.round(((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4))) % 8; meMoving = Math.hypot(m.x - m.rx, m.y - m.ry) > 0.001;
      stepAcc += Math.hypot(m.x - m.rx, m.y - m.ry);
      if (stepAcc > 0.62) { stepAcc = 0; FX.play('step', tileAt(Math.floor(m.x), Math.floor(m.y))); if (Math.random() < .5) FX.dust(m.x, m.y); }
    }
    if (autoPath) autoPath.stuck = Math.hypot(m.x - ox0, m.y - oy0) < .004 ? autoPath.stuck + dt : 0;
    if (dx || dy) { fbAim = [dx, dy, performance.now()]; const z = zoneOf(m.x, m.y); if (z !== lastZone) { if (z === 'park' && lastZone) adFull('enter_park'); lastZone = z; } }   // walking into the amusement park counts as entering it (ads are rate-limited inside adFull)
    // watchdog: trying to walk but not moving for a while (and not against a wall) -> clear whatever holds us and ask the server to resync
    { const tryMove = (dx || dy) && !me.down, moved = Math.hypot(m.x - ox0, m.y - oy0) > .002, wall = tryMove && blockedAt(m.x + Math.sign(dx) * .35, m.y + Math.sign(dy) * .35);
      stuckT = tryMove && !moved && !wall ? stuckT + dt : 0;
      if (stuckT > 1.2 && performance.now() > unstickAt) { unstickAt = performance.now() + 4000; stuckT = 0; holdAfterTp = false; reelHold = false; if (!me.cast) FG = null; send({ t: 'unstick', x: m.x, y: m.y, why: JSON.stringify({ cast: me.cast?.state || 0, FG: !!FG, joy: !!joy, pose: me.pose || 0, down: me.down?.kind || 0 }) }); } }
    // walking into a gate's yellow circle takes you through it, no button needed
    if ((dx || dy) && near?.type === 'gate' && near.id.startsWith('ygate') && Math.hypot(near.x - m.x, near.y - m.y) < near.r * .75 && performance.now() > actCd) { actCd = performance.now() + 2000; autoPath = null; doAct(near.id, 'go'); }
    // walking down onto the door mat takes you outside, no button needed
    if (dy > .3 && near?.type === 'exit' && Math.hypot(near.x - m.x, near.y - m.y) < Math.max(.7, near.r * .6) && performance.now() > actCd) { actCd = performance.now() + 1500; autoPath = null; send({ t: 'exit' }); }
    m.rx = m.x; m.ry = m.y;
    if (meMoving || autoPath || me.pass || m.pose === 'fun') liveT = performance.now();
    // smooth camera: eases after you instead of being glued to every step; snaps on teleports
    { const tx = m.rx + m.ox, ty = m.ry + m.oy; if (!camS.on || Math.hypot(tx - camS.x, ty - camS.y) > 3) { camS.x = tx; camS.y = ty; camS.on = true; } else { const e = me.ride && !roomOf(m.x, m.y) && !me.pose ? 1 : 1 - Math.exp(-dt * 9); camS.x += (tx - camS.x) * e; camS.y += (ty - camS.y) * e; } }
    m.ox *= 0.8; m.oy *= 0.8; if (Math.abs(m.ox) < .002) m.ox = 0; if (Math.abs(m.oy) < .002) m.oy = 0;
    sendT += dt;
    const sig = m.x.toFixed(2) + ',' + m.y.toFixed(2);
    if (sendT > 0.066 && sig !== lastSent) { sendT = 0; lastSent = sig; send({ t: 'p', x: +m.x.toFixed(2), y: +m.y.toFixed(2), f: m.f, fx: fixId }); }
  }
  { const k = 1 - Math.exp(-dt * 10); for (const p of P.values()) if (p.id !== myId) { const ddx = p.x - p.rx, ddy = p.y - p.ry; if (Math.abs(ddx) + Math.abs(ddy) > 6) { p.rx = p.x; p.ry = p.y; } else { p.rx += ddx * k; p.ry += ddy * k; if (Math.abs(ddx) + Math.abs(ddy) > .02) liveT = performance.now(); } } }
  stepPets(dt); stepFight(dt);

  near = findNear();
  // the big button's state is worked out first and written once (its classes used to be rewritten several times a frame)
  const abEl = $('#actBtn'), abC = { idle: abEl.classList.contains('idle'), closed: abEl.classList.contains('closed') };
  const ab = { classList: { add: (...c) => c.forEach(k => abC[k] = true), remove: (...c) => c.forEach(k => abC[k] = false), toggle: (k, on) => (abC[k] = on === undefined ? !abC[k] : !!on) } };
  { const g = !!near && (near.id === 'water' || !!STAFF_AT[near.id]) && nbQuiet() && !nbGlowDone; if (g !== abEl.classList.contains('nbGlow')) abEl.classList.toggle('nbGlow', g); }   // 🌱 the big button glows when something is in reach, until the first press
  if (wwIsWolf()) { const cd = wwCdLeft('summon'); ab.classList.remove('closed'); ab.classList.toggle('idle', cd > 0); actIco('📯'); ACT_LBL.v = cd ? `สมุน ${cd} วิ` : 'เรียกสมุน'; }
  else if (placing) { ab.classList.remove('idle', 'closed'); actIco('🔄'); ACT_LBL.v = 'หมุน'; }
  else if (picking) { ab.classList.add('idle'); actIco('✋'); ACT_LBL.v = 'แตะของ'; }
  else if (busNear()) { ab.classList.remove('idle', 'closed'); actIco('🚌'); ACT_LBL.v = 'ขึ้นรถสาย 99'; }
  else if (TT.p = talkTarget()) { ab.classList.remove('idle', 'closed'); actIco('💬'); ACT_LBL.v = 'คุยกับ' + String(TT.p.name || '').replace(/\s*\(.*$/, ''); }
  else if (nmNear()) { ab.classList.remove('idle', 'closed'); actIco('🏮'); ACT_LBL.v = 'ตลาดนัด'; }
  else if (!near && ltsNear()) { ab.classList.remove('idle', 'closed'); actIco('🎫'); ACT_LBL.v = 'ซื้อลอตเตอรี่'; }
  else if (!near && projNear()) { ab.classList.remove('idle', 'closed'); actIco('📜'); ACT_LBL.v = 'อ่านป้าย'; }
  else if (near) {
    ab.classList.remove('idle'); let ico = near.icon;
    const closed = near.type === 'door' && near.house === undefined && (near.renov || !isOpen(near.bld));
    const stf = STAFF_AT[near.id];
    if (stf) { ico = '💬'; staffGreet(stf); }
    if (/^k(pantry|board|pan|pot|grill|plate)$/.test(near.type) || near.type === 'kitchen' && me.cook) ico = cookCue(near)[0];
    if (near.type === 'trash' && me.redeem && me.crook) ico = '🧹';
    if (near.type === 'pier') actRod(); else actIco(ico);
    ACT_LBL.v = near.type === 'trash' && me.redeem && me.crook ? 'เก็บขยะ' : stf ? `คุยกับ${stf.short}` : near.type === 'door' ? (near.house !== undefined ? (me.house === near.house ? 'เข้าบ้าน' : `บ้าน #${near.house + 1}`) : near.renov ? '🚧 ปิดปรับปรุง' : closed ? '🔒 ปิดอยู่' : 'เข้า ' + near.label)
      : near.type === 'exit' ? 'ออกจากอาคาร' : near.type === 'gate' ? (near.renov ? '🚧 ปิดปรับปรุง' : near.label) : near.type === 'seat' ? 'นั่ง' : near.type === 'rgate' ? (ranchOpen() ? '🚪 ปิดประตู' : '🚪 เปิดประตู') : near.type === 'rbarn' ? rbarnLbl(near) : near.type === 'gym' ? (me.pose === 'gym' && Math.hypot(me.x - near.x, me.y - near.y) < .5 ? '⏹️ หยุด' : near.label + (me.gymPass > Date.now() + clockOff ? '' : ` 🎫${G.gymPass?.price || ''}`)) : near.type === 'sdesk' ? (me.career === 'teacher' ? '👩‍🏫 สอน' : 'นั่งเรียน')
      : near.type === 'pier' ? (me.cast ? fishCue()[1] : 'เหวี่ยงเบ็ด') : /^k(pantry|board|pan|pot|grill|plate)$/.test(near.type) || near.type === 'kitchen' && me.cook ? cookCue(near)[1] : near.label;
    ab.classList.toggle('closed', closed);
  } else { ab.classList.add('idle'); ab.classList.remove('closed'); actIco('tap', '<img class="hudI" src="assets/hud/tap.webp?v=1" alt="" style="width:1.15em;height:1.15em">'); ACT_LBL.v = 'ใช้งาน'; }
  if (placing) { }
  else if (driving()) { ab.classList.remove('idle', 'closed'); actIco('🚪'); ACT_LBL.v = 'ลงจากรถ'; }
  else if (swimming()) { ab.classList.remove('idle', 'closed'); actIco('🪜'); ACT_LBL.v = 'ขึ้นจากสระ'; }   // in a bumper car the big button gets you out
  else if (me.pass) { ab.classList.remove('idle', 'closed'); actIco('🚶'); ACT_LBL.v = 'ลงรถ'; }       // riding with a friend
  else if (!near && (HN.o = hopNear())) { ab.classList.remove('idle', 'closed'); actIco(G.shop.vehicles[HN.o.veh].kind === 'moto' ? '🛵' : '🚗'); ACT_LBL.v = G.shop.vehicles[HN.o.veh].kind === 'moto' ? 'ซ้อนท้าย' : 'ขึ้นรถ'; }
  else if (!near && onBike()) { ab.classList.remove('idle', 'closed'); actIco('🔥'); ACT_LBL.v = 'สับโดด'; }   // on a bike with nothing around: pop a wheelie
  for (const k of ['idle', 'closed']) if (abEl.classList.contains(k) !== !!abC[k]) abEl.classList.toggle(k, !!abC[k]);
  paintFishCue();
  if (panel?.st && !panel.ph && (!near || near.id !== panel.st)) closePanel();
  if (panel?.kind === 'player' && !P.get(panel.pid)) closePanel();
  draw(t);
}
requestAnimationFrame(frame);

// ------------------------------------------------------------------ drawing
const hash = (x, y) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };
// 📏 renderer profiler (tools/play.js --bench): off unless a bench turns it on. pfm('x') charges the time since the last
// mark to 'x'; with PF.flush the canvas is read back first, so the drawing really happens inside the step it belongs to.
const PF = { on: false, flush: true, t: {}, n: 0, last: 0 };
const pfm = k => { if (!PF.on) return; if (PF.flush) mainCtx.getImageData(0, 0, 1, 1); const n = performance.now(); PF.t[k] = (PF.t[k] || 0) + n - PF.last; PF.last = n; };
function draw(t) {
  if (PF.on) { PF.n++; if (PF.flush) mainCtx.getImageData(0, 0, 1, 1); PF.last = performance.now(); }
  // snap the camera to whole device pixels so the map does not shimmer against the player while walking
  const c = camera(), X = Math.round(-c.x * DPR) / DPR, Y = Math.round(-c.y * DPR) / DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";   // smooth scaling: pixel art at 1.3–1.7x looked blocky
  ctx.fillStyle = '#07090c'; ctx.fillRect(0, 0, VW, VH);
  const meP = P.get(myId), A = meP ? areaOf(meP.x, meP.y) : null, myRoom = A && A.kind === 'room' ? A : null;
  let x0 = Math.max(0, Math.floor(c.x / TS)), y0 = Math.max(0, Math.floor(c.y / TS));
  let x1 = Math.min(G.map.w - 1, Math.ceil((c.x + VW) / TS)), y1 = Math.min(G.map.h - 1, Math.ceil((c.y + VH) / TS));
  if (A) { x0 = Math.max(x0, A.x); y0 = Math.max(y0, A.y); x1 = Math.min(x1, A.x + A.w - 1); y1 = Math.min(y1, A.y + A.h - 1); }
  // only things inside the area you are in are drawn: inside a building you never see the street
  const inside = (x, y) => !A || (x >= A.x && x <= A.x + A.w && y >= A.y && y <= A.y + A.h + .5);
  const tm = t / 1000;
  // outdoors the land and sea carry on past the edge of the map (the edge column repeats), so the view never ends in black
  drawArea = A;
  if (A && !myRoom) {
    const vx0 = Math.floor(c.x / TS) - 1, vy0 = Math.floor(c.y / TS) - 1, vx1 = Math.ceil((c.x + VW) / TS), vy1 = Math.ceil((c.y + VH) / TS);
    for (let ty = vy0; ty <= vy1; ty++) for (let tx = vx0; tx <= vx1; tx++) {
      if (tx >= A.x && tx < A.x + A.w && ty >= A.y && ty < A.y + A.h) continue;
      const cx = clamp(tx, A.x + 1, A.x + A.w - 2), cy = clamp(ty, A.y + 1, A.y + A.h - 2);
      const ch = G.map.tiles[cy][cx];
      drawTile(ch === 'w' ? 'w' : ch === 's' ? 's' : '.', tx, ty, tx * TS + X, ty * TS + Y, tm);
    }
  }
  if (A && !myRoom && atlasImg) {
    const k = TS + '|' + DPR + '|' + ECO; if (k !== gKey) { gKey = k; gCache.clear(); gLast.clear(); }
    gSun = sunKey(A); gBuilt = 0;
    waterLayer(A, x0, y0, x1, y1, X, Y, tm);
    for (let cy = Math.floor(y0 / GCH); cy <= Math.floor(y1 / GCH); cy++) for (let cx = Math.floor(x0 / GCH); cx <= Math.floor(x1 / GCH); cx++) ctx.drawImage(groundChunk(A, cx, cy), cx * GCH * TS + X, cy * GCH * TS + Y, GCH * TS, GCH * TS);
  } else {
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) drawTile(G.map.tiles[ty][tx], tx, ty, tx * TS + X, ty * TS + Y, tm);
    if (!myRoom) for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) drawEdges(tx, ty, tx * TS + X, ty * TS + Y);
  }
  if (myRoom) for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if ('io'.includes(G.map.tiles[ty][tx])) for (let d = 0; d < 4; d++) if (tileAt(tx + SIDES[d][0], ty + SIDES[d][1]) === '#') edgeDraw('curbShadow', d, tx * TS + X, ty * TS + Y);
  if (A?.id === 'town' && pitchOnScreen(G.football.pitch, X, Y)) drawPitch(X, Y);
  pfm('ground');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const night = nightLevel(), doorCols = [];
  for (const s of G.stations) {
    if (!inside(s.x, s.y)) continue;
    const px = s.x * TS + X, py = s.y * TS + Y;
    if (px < -80 || py < -80 || px > VW + 80 || py > VH + 80) continue;
    if (s.type === 'gplot') { drawPlot(s, px, py, t); continue; }
    const isNear = near && near.id === s.id;
    if (s.type === 'door' || s.type === 'exit' || s.type === 'staff' || STAFF_AT[s.id] || s.type === 'square' || s.type === 'pshop' || s.type === 'gate' && !/^ygate/.test(s.id)) {   // 🚪 (and 🗣️ spots to talk to a townsperson, map gates, the town hall) a way in: a soft red glow, always on (brighter when you stand in it) so you can see where to go in
      if (s.renov) continue;
      if (s.type === 'door' && s.house === undefined && !isOpen(s.bld)) { ctx.strokeStyle = 'rgba(150,150,160,.75)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(px, py, TS * .62, TS * .3, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); continue; }   // closed for the night: a grey ring, so the door can still be found
      const a = (isNear ? 1 : .7) + Math.sin(t / 380) * .15, rx = TS * .62, ry = TS * .3, hh = TS * (isNear ? 1.9 : 1.5);   // GTA-style marker: a glowing pink-red light column on a bright ring
      doorCols.push([s.y + 2, 7, { k: 'dcol', x: s.x, y: s.y, a, hh }]);   // the column is sorted with buildings/people so a wall can't hide it
      ctx.fillStyle = `rgba(255,60,110,${a * .35})`; ctx.strokeStyle = `rgba(255,90,130,${Math.min(1, a)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke(); continue;
    }
    if (isNear) { ctx.fillStyle = 'rgba(255,201,77,.35)'; ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, py, TS * .85, TS * .4, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  }
  if (near?.type === 'umb' || near?.type === 'som') { const u = near.npc, px = (u.rx ?? u.x) * TS + X, py = (u.ry ?? u.y) * TS + Y, pr = 1 + Math.sin(t / 220) * .06; ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py + TS * .05, TS * .75 * pr, TS * .38 * pr, 0, 0, 7); ctx.stroke(); }
  if (near?.type === 'deliver') { const px = near.x * TS + X, py = near.y * TS + Y; ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py + TS * .2, TS * .9, TS * .45, 0, 0, 7); ctx.stroke(); }
  if (me?.gang?.id) for (const h of HQS) if (h.id === me.gang.id && h.area === A?.id) {   // 🏴 my gang's HQ door: the same glowing marker + light column as a shop door
    const x = h.tx + 3, y = h.ty + 3.4, px = x * TS + X, py = y * TS + Y, on = near?.type === 'ghqdoor', a = (on ? 1 : .7) + Math.sin(t / 380) * .15;
    doorCols.push([y + 2, 7, { k: 'dcol', x, y, a, hh: TS * (on ? 1.9 : 1.5) }]); ctx.fillStyle = `rgba(255,60,110,${a * .35})`; ctx.strokeStyle = `rgba(255,90,130,${Math.min(1, a)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(px, py, TS * .62, TS * .3, 0, 0, 7); ctx.fill(); ctx.stroke();
  }
  const ents = doorCols;
  const vis = (x, y, r = 8) => inside(x, y) && x * TS + X > -r * TS && x * TS + X < VW + r * TS && y * TS + Y > -2 * TS && y * TS + Y < VH + r * TS;
  for (const b of G.map.buildings) if (vis(b.x + b.w / 2, b.y + b.h)) ents.push([b.y + b.h, 0, b]);
  for (const p of G.props) if (vis(p.x, p.y, 4) && !(p.until && Date.now() + clockOff >= p.until) && !projHides(p)) !hqHides(p.x, p.y - .3) && ents.push([GROUND_PROP.test(p.s) ? -1e9 : p.sy ?? p.y, 1, p]);
  if (PROJ?.done?.length && PART.m && (A?.id === 'town')) for (const d of PROJ.done) { const L = G.projPlace?.[d.id]; if (!L || !vis(L.cx, L.by - 3, 10) || !projArt(d.id)) continue;   // 🏗️ what the town built
    if (d.id === 'bridge13') { ents.push([L.by - 3.2, 31, { id: d.id, part: 'deck', L }]); ents.push([L.by - .7, 31, { id: d.id, part: 'rail', L }]); }
    else ents.push([L.by, 31, { id: d.id, L }]); }
  if (A?.id === 'town') {
    window._trImg ||= { win: Object.assign(new Image(), { src: 'assets/props/win_moto.webp?v=1' }), bus: Object.assign(new Image(), { src: 'assets/props/bus_stop.webp?v=1' }) };
    for (const s of G.stations) if (s.type === 'transit' && vis(s.x, s.y, 6)) ents.push([s.y - .1, 41, { draw(X, Y) {
      const im = window._trImg[s.kind === 'win' ? 'win' : 'bus'];
      if (im && im.complete && im.naturalWidth) { const w = TS * (s.kind === 'win' ? 3.35 : 3.5), h = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, s.x * TS + X - w / 2, s.y * TS + Y - h + TS * .22, w, h); }
    } }]);
    for (const st of wd?.stalls || []) if (vis(st.x, st.y, 4)) ents.push([st.y - .15, 41, { draw(X, Y) {
      const cx = st.x * TS + X, cy = st.y * TS + Y, w = TS * 2.1, h = TS * 1.45;
      const pal = { gold: ['#e6a817', '#fff2b2', '#8c5a00', '#3a2200'], sakura: ['#e87ca8', '#ffe0ee', '#9c3460', '#5a1632'], neon: ['#2b1854', '#3ef2ff', '#7b3eff', '#120826'] }[st.th] || ['#d95c2b', '#fff1d6', '#7a3b18', '#4a2510'];
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(cx, cy + TS * .28, w * .48, TS * .16, 0, 0, 7); ctx.fill();
      ctx.fillStyle = pal[2]; ctx.fillRect(cx - w * .44, cy - h * .65, TS * .12, h * .85); ctx.fillRect(cx + w * .32, cy - h * .65, TS * .12, h * .85);
      ctx.fillStyle = pal[3]; ctx.beginPath(); ctx.roundRect(cx - w * .46, cy - TS * .18, w * .92, TS * .44, 4); ctx.fill();
      ctx.fillStyle = pal[1]; ctx.fillRect(cx - w * .42, cy - TS * .14, w * .84, TS * .12);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? pal[1] : pal[0]; ctx.fillRect(cx - w * .5 + i * (w / 6), cy - h * .85, w / 6 + .5, TS * .42); }
      ctx.strokeStyle = pal[2]; ctx.lineWidth = 1.5; ctx.strokeRect(cx - w * .5, cy - h * .85, w, TS * .42);
      ctx.font = `700 ${Math.max(10, Math.round(TS * .28))}px Mitr,sans-serif`; ctx.textAlign = 'center';
      const lbl = `🏮 ${st.sign} (${st.c})`; const tw = Math.min(TS * 3.6, ctx.measureText(lbl).width + 12);
      ctx.fillStyle = st.th === 'neon' ? 'rgba(18,10,40,.92)' : 'rgba(52,30,14,.88)'; ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy - h * 1.28, tw, TS * .44, 6); ctx.fill();
      ctx.strokeStyle = pal[1]; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = st.th === 'neon' ? '#8bfaff' : '#fff6df'; ctx.fillText(lbl, cx, cy - h * 1.0, tw - 8);
      ctx.restore();
    } }]);
  }
  if (A?.id === 'town') { xtraEnts(ents, vis); cuEnts(ents, vis); }
  if (TOX && A?.id === 'toxic') for (const n of TOX) if ((n.hp > 0 || n.k === 'tree') && vis(n.x, n.y, 3)) ents.push([n.y + .3, 77, n]);
  if (Date.now() + clockOff < (G.xmasEnd || 0) && vis(XMAS_DEER.x, XMAS_DEER.y, 3)) ents.push([XMAS_DEER.y + .3, 6, XMAS_DEER]);   // 🎄 the showcase reindeer pulling the sleigh   // manholes, puddles, grass tufts lie flat
  for (const tr of G.trees) if (vis(tr[0] + .5, tr[1] + 1, 4) && !hqHides(tr[0] + .5, tr[1] + .5)) ents.push([tr[1] + .95, 2, tr]);
  for (const h of HQS) if (h.area === A?.id && vis(h.tx + 3, h.ty + 3, 8)) ents.push([h.ty + 3, 14, { fx: 'ghq', h }]);
  if (HQP && A?.id) ents.push([-1e9 + 1, 14, { fx: 'hqzone' }]);
  for (const f of roomFurniture) if (vis(f[1], f[2], 4)) ents.push([/rug|carpet|welcome|f_mat|ad_mat|ad_neon|br_stage|^~|^y_soil/.test(f[0]) ? -1e9 : f[2], 3, f]);   // rugs and mats lie on the floor: always under people
  if (A?.id === 'town') for (const s of G.stations) if (s.type === 'ride' && vis(s.cx, rideBottom(s), 10)) ents.push([s.k === 'pool' || s.k === 'bumper' ? -1e8 : rideBottom(s), 8, s]);
  if (A?.id === 'temple' || A?.id === 'town') crowdEnts(A, ents, vis);
  if (A?.id === 'town' && vis(AREA.park.x + 20, AREA.park.y + 14, 26)) crowdEnts(AREA.park, ents, vis);   // the park's visitors, only while it is near the view
  if (A?.id === 'town' && vis(G.football.pitch.x + 9, G.football.pitch.y + 5, 22)) fbEnts(ents, vis);
  if ((A?.id === 'town' || A?.id === 'temple') && lkOnC()) lkEnts(A, ents, vis);
  if (A?.id === 'temple' && G.fair?.on) fairEnts(ents, vis);
  if (A?.id === 'town' && RIDE_IMG()) { const c = STN('ride_carousel'); if (c && vis(c.cx, rideBottom(c), 12)) ents.push([rideBottom(c) + .5, 9, c]); }   // the carousel roof goes over its riders
  if (A?.id === 'temple') { for (const st of G.stations) if (st.type === 'wat' && vis(st.cx, st.cy + st.h / 2, 12)) ents.push([st.k === 'sala' ? st.cy - st.h / 2 + .3 : st.cy + st.h / 2, 11, st]); ents.push([A.y + 1, 12, 'top'], [A.y + A.h, 12, 'bot']);
    { const t0 = performance.now(); watMonks(A, Math.min(.1, (t0 - (window.__watT || t0)) / 1000)); window.__watT = t0; for (const n of WATM) if (vis(n.rx, n.ry, 3)) ents.push([n.ry + .3, 4, n]); }
    ents.push([-1e8, 14, { fx: 'koi' }], [-1e8, 14, { fx: 'lotus' }], [A.y + 12.75, 14, { fx: 'incense', x: A.x + 22, y: A.y + 12.7 }], [A.y + 14, 14, { fx: 'leaves' }]); }
  { const s = A?.id === 'town' && STN('gate_temple'), F = s?.facade;   // the temple complex: one strip per tile column, each sorted by the ground's front edge there
    if (F && vis(F.cx, F.bv - 6, 16)) { loadWat(); if (WIMG) { const n = Math.ceil(F.w); for (let i = 0; i < n; i++) { const xm = F.x0 + i + .5, d = Math.min(1, Math.abs(xm - F.cx) / F.hw); ents.push([F.bv - F.lv * d + .05, 13, { s, i }]); } } else ents.push([s.y + 2.2, 13, { s }]); } }
  { const g = G.parkArch; if (A?.id === 'town' && g && vis(g.x, g.y, 8)) ents.push([g.y, 10, { x: g.x, y: g.y - .7, id: 'gate_park' }]); }
  if (A?.id === 'town' && G.ranch && vis((G.ranch.x0 + G.ranch.x1) / 2, (G.ranch.y0 + G.ranch.y1) / 2, 20)) for (const q of ranchAnimals(Date.now() + clockOff)) ents.push([q.y, 40, q]);   // the amusement park's arch over the walk from the avenue
  PAX.clear(); for (const p of P.values()) if (p.ps) (PAX.get(p.ps) || PAX.set(p.ps, []).get(p.ps)).push(p);   // driver id -> passengers, once a frame
  for (const p of P.values()) if (inMyDim(p) && vis(p.rx, p.ry, 3)) {
    if (p.ps && P.get(p.ps)?.veh) continue;   // passengers are drawn with the bike / inside the car they ride in
    const rs = p.pose === 'fun' && p.fn ? STN('ride_' + String(p.fn).split(':')[0]) : null;   // riders are drawn with their ride (in front of it; behind the shooting counter)
    ents.push([rs ? (rs.k === 'shooting' ? (RIDE_IMG() ? rideBottom(rs) + .4 : rs.cy - rs.h / 2 + .4) : rs.k === 'bumper' || rs.k === 'pool' ? p.ry + .3 : rideBottom(rs) + .2) : p.ry + .3 + (p.veh && G.shop?.vehicles?.[p.veh]?.fly && !roomOf(p.x, p.y) ? 1e5 : 0), 4, (TRYON && p.id === myId) ? { ...p, of: TRYON.of, dye: 0 } : p]);
  }   // helicopters fly over the roofs
  for (const p of P.values()) { if (!inMyDim(p)) continue; const q = p.pt && PETST.get(p.id); if (q && vis(q.x, q.y, 3) && !roomOf(p.x, p.y) && !petOnBike(p)) ents.push([q.y + .3, 6, q]); }   // pets wait outside: none indoors
  { const q = lostDog(); if (q && vis(q.x, q.y, 3)) ents.push([q.y + .3, 6, q]); }
  { const q = thiefNpc(); if (q && vis(q.rx, q.ry, 3)) ents.push([q.ry + .3, 4, q]); }
  misEnts(ents, vis); detEnts(ents, vis);
  if (me?.alms) me.alms.pts.forEach((q, i) => { if (!me.alms.got[i] && vis(q[0], q[1], 4)) ents.push([q[1] + .2, 7, { k: 'beacon', x: q[0], y: q[1] }]); });   // 🙏 alms stops
  rivalEnts(ents, vis);
  if (me?.cook && myRoom?.rk === 'kitchen') ents.push([1e8, 7, { k: 'cook' }]);
  if (myRoom?.rk === 'petshop') for (const q of shopPets(myRoom)) ents.push([q.y + .3, 6, q]);   // the shop's own animals
  for (const n of STAFF) if (vis(n.rx, n.ry, 3) && !somOff(n)) ents.push([n.ry + .3, 4, n]);
  { const t0 = performance.now(); stepAmbs(Math.min(.1, (t0 - (window.__ambT || t0)) / 1000)); window.__ambT = t0; }
  for (const a of ambs) if (a.area === A?.id) { if (!a.body.gone) ents.push([a.body.ry + .3, 4, a.body]); ents.push([a.y + halfY(a), 5, a]); }
  if (taxiFx) { const k = Math.min(1, Math.max(0, (performance.now() - taxiFx.t0) / taxiFx.dur)), e = taxiFx.ease ? k * k : 1 - (1 - k) * (1 - k); taxiFx.x = taxiFx.fx + (taxiFx.tx - taxiFx.fx) * e; if (performance.now() > taxiFx.t0 + taxiFx.dur + 4000) taxiFx = null; else ents.push([taxiFx.y + halfY(taxiFx), 5, taxiFx]); }
  if (A?.id === 'town') { stepTraffic(); for (const c of traffic) if (vis(c.x, c.y, 4)) ents.push([c.y + halfY(c), 5, c]); }
  if (myRoom?.rk === 'hospital') (wd?.beds || []).forEach((b, i) => { if (b && b[5]) { const s = STN('bed' + i); ents.push([s.y + .3, 4, npcPatient(b, s)]); } });
  ents.sort((a, b) => a[0] - b[0]);
  pfm('list');
  if (!myRoom && !ECO) drawCastShadows(ents, X, Y, night);
  pfm('shadows');
  drawZDecals(X, Y, t, A);
  NAMEQ = [];
  try {
  for (const [, k, e] of ents) {
    if (k === 0) drawBuildingSprite(e, X, Y);
    else if (k === 1 && e.s === 'trafficlight') drawTL(e, X, Y);
    else if (k === 1 && e.s === 'manhole') { const py = e.y * TS + Y; ctx.save(); ctx.translate(0, py); ctx.scale(1, .55); ctx.translate(0, -py); spr(e.s, e.x, e.y, X, Y, e.sc || 1); ctx.restore(); }   // seen from an angle: an oval, not a flat circle
    else if (k === 1) { if ((!e.open || isOpen(e.open)) && !(e.rg === 3 && ranchOpen()) && !(e.rg === 4 && !ranchOpen())) spr(e.s, e.x + (e.rg < 3 && ranchOpen() ? (e.rg === 1 ? -1.55 : 1.55) : 0), e.y - (e.z || 0), X, Y, e.sc || 1);if (e.txt) { ctx.save(); ctx.font = `bold ${Math.round(TS * .26)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#4a2a12';   // words written on a sign board
      e.txt.split('|').forEach((l, i, ls) => ctx.fillText(l, e.x * TS + X + (e.tx || 0) * TS, (e.y - (e.ty || 1.2) + (i - (ls.length - 1) / 2) * .32) * TS + Y)); ctx.restore(); } }   // rg: the ranch gate (1/2 old leaves slide aside; 3 closed, 4 open pictures)   // rg: the ranch gate's two leaves slide aside when it is open   // z: hung on a wall; open: only while that shop is open
    else if (k === 2) { const tr = e, gu = gust(), sw = (Math.sin(t / 1300 + tr[0] * .7 + tr[1] * .4) * .022 + Math.sin(t / 470 + tr[0]) * .006) * (1 + gu * 2.2) - gu * .05 * (1 + .3 * Math.sin(t / 260 + tr[0])), bx = (tr[0] + .5) * TS + X, byy = (tr[1] + 1.05) * TS + Y; ctx.save(); ctx.translate(bx, byy); ctx.transform(1, 0, -sw, 1, 0, 0); ctx.translate(-bx, -byy); spr(tr[2], tr[0] + .5, tr[1] + 1.05, X, Y); ctx.restore(); }   // trees sway in the breeze
    else if (k === 3) {
      if (e[0][0] === '~') drawStairs(e[1], e[2], e[0] === '~stairs_d', X, Y);
      else if (e[3] === 'ghost') { const bad = !!placeBad(); decoGrid(e[1], e[2], X, Y, bad); ctx.globalAlpha = .6 + Math.sin(t / 200) * .2; if (bad) ctx.filter = 'sepia(1) saturate(6) hue-rotate(-50deg)'; sprF(e[0], e[1], e[2], X, Y, e[5]); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.strokeStyle = bad ? '#ff4a4a' : '#ffd770'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(e[1] * TS + X, e[2] * TS + Y, TS * .55, TS * .2, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); if (e[4]?.spk) drawSprinkler(e, X, Y, t); }
      else { if (e[3]) { ctx.save(); if (!TOUCH_UI && !ECO && !FX_LOW) { ctx.shadowColor = e[3]; ctx.shadowBlur = TS * (.35 + Math.sin(t / 300) * .15); } }   // ✨ legend crafted pieces glow
        sprF(e[0], e[1], e[2], X, Y, e[5]); if (e[3]) ctx.restore(); if (e[4]?.aq) drawAqFish(e, X, Y, t); else if (e[4]) drawYardCrop(e, X, Y, t); }
    }
    else if (k === 5) drawCar(e, X, Y);
    else if (k === 6) { drawPet(e, X, Y, t); if (e === XMAS_DEER) xmasSign(X, Y, t); }
    else if (k === 7) drawMisThing(e, X, Y, t);
    else if (k === 8) drawRideThing(e, X, Y, t);
    else if (k === 9) { const b2 = rideBottom(e), H0 = rH('car_base', RG.car.w); rdraw('car_roof', e.cx * TS + X, (b2 - H0 + .45) * TS + Y, RG.car.roofW, .5, .93, false, Math.sin(t / 900) * .012); }
    else if (k === 10) drawParkGate(e.x, e.y + .7, X, Y, e.id === 'gate_park');
    else if (k === 11) drawWat(e, X, Y, t);
    else if (k === 12) drawWatWall(e, X, Y);
    else if (k === 31) drawProj(e, X, Y, t);
    else if (k === 77) drawTox(e, X, Y, t);
    else if (k === 13) drawWatTownGate(e, X, Y);
    else if (k === 40) drawAnimal(e, X, Y);
    else if (k === 15) drawFb(e, X, Y, t);
    else if (k === 17) drawLk(e, X, Y, t);
    else if (k === 18) drawFair(e, X, Y, t);
    else if (k === 14) { if (e.fx === 'balloon' || e.fx === 'bunting' || e.fx === 'bubbles' || e.fx === 'pigeon' || e.fx === 'butterflies' || e.fx === 'critter') drawCrowdFx(e, X, Y, t); else if (e.fx === 'shaman') drawShaman(X, Y, t); else if (e.fx === 'hood') drawHood(X, Y, t); else if (e.fx === 'lotto') drawLotto(X, Y, t); else if (e.fx === 'ghostw') drawGhostW(e.g, X, Y, t); else if (e.fx === 'ghq') drawHQ(e.h, X, Y); else if (e.fx === 'hqzone') drawHQZone(X, Y, t); else drawWatFx(e, X, Y, t); }
    else if (k === 41) e.draw(X, Y, t);
    else if (!((placing || picking) && e.id !== myId)) drawPlayer(e, X, Y, t);   // 🏠 decorating: other people step out of the picture
  }
  } finally { const q = NAMEQ; NAMEQ = null; tagSpread(q); const a0 = ctx.globalAlpha; for (const [a, al] of q) { ctx.globalAlpha = al; nameAndBubble0(...a); } ctx.globalAlpha = a0; pinMine(c); }
  pfm('sprites');
  if (A?.id === 'town') townXtraDraw(X, Y, t);
  if (A?.yard) drawYardLocks(A, X, Y, t);
  for (const b of G.map.buildings) if (vis(b.x + b.w / 2, b.y + b.h)) drawBuildingSign(b, X, Y);
  if (A?.id === 'town' && G.ranch && vis(G.ranch.gate[0] + 1.5, G.ranch.y1, 6)) { const R = G.ranch; sign(`🐄 ฟาร์มปศุสัตว์ · ${ranchOpen() ? 'ประตูเปิด' : 'ประตูปิด'}`, (R.gate[0] + 1.5) * TS + X, (R.y1 - .9) * TS + Y, { size: TS * .3, bg: 'rgba(110,70,35,.92)', border: '#e8c58a88' }); for (const b of R.barns) sign(`${b.icon} ${b.label}`, b.x * TS + X, (R.y0 + .2) * TS + Y, { size: TS * .26, bg: 'rgba(150,50,40,.9)', border: '#ffd9a088' }); }
  for (const s of G.stations) {
    if (s.type === 'gplot' || !inside(s.x, s.y)) continue;
    const px = s.x * TS + X, py = s.y * TS + Y;
    if (px < -60 || py < -60 || px > VW + 60 || py > VH + 60) continue;
    const isNear = near && near.id === s.id;
    if (/^(door|exit|bed|hbed|chair|seat|staff|sdesk|trash|wish|secret|tome|note|gym|rgate|ranch)$/.test(s.type) && !isNear && !(s.type === 'tome' && s.n === 0 && !me?.tome?.length && (() => { const o = P.get(myId); return o && Math.hypot(o.x - s.x, o.y - s.y) < 3; })())) continue;
    if ((s.type === 'lk' || s.type === 'lksky') && !lkOnC()) continue;
    if (s.until && Date.now() + clockOff >= s.until) continue;
    if (s.type === 'door' && s.house !== undefined || s.type === 'apin') continue;
    if (s.type === 'hdoor' && !hgDoor(s)) continue;
    if (s.type === 'yzone' && yzOpen(s.idx, s.z)) continue;
    if (s.type === 'proj') sign(`🏗️ สร้างเมืองด้วยกัน${PROJ?.cur ? ` · ${Math.floor(PROJ.cur.got / PROJ.cur.goal * 100)}%` : ''}`, px, py - TS * 2.6 + Math.sin(t / 500) * 3, { size: TS * .42, bg: 'rgba(200,110,30,.95)', border: '#ffd77a' });   // big floating sign over the donation box
    if (s.type === 'craft') sign('🔨 โรงช่างคราฟ ✨', px + TS * .5, py - TS * 3 + Math.sin(t / 500) * 3, { size: TS * .5, bg: 'rgba(170,95,25,.95)', border: '#ffd77a' });   // floating sign over the workshop
    if (s.type === 'square') { sign('📋 ประกาศเมือง', px, py - TS * 2.55 + Math.sin(t / 380 + s.x) * 3, { size: TS * .34, bg: 'rgba(120,75,35,.95)', border: '#ffd77a' }); continue; }   // the town notice board: a named sign, not a bare emoji
    if (STAFF_AT[s.id]) continue;   // a shopkeeper / guide stands here: no floating sticker over their head
    ctx.font = `${Math.round(TS * (isNear ? .7 : .55))}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillStyle = '#fff';
    ctx.fillText(s.type === 'door' ? '🚪' : s.type === 'hdoor' ? (hgDoor(s)?.[2] >= 0 && !hgDoor(s)[3] ? '🔒' : '🚪') : s.icon, px, py - TS * (s.type === 'lot' || s.type === 'gate' ? 1.1 : 1.7) + Math.sin(t / 380 + s.x) * 3);
    if (s.type === 'gate') sign(`${s.icon} ${s.label}`, px, py - TS * 1.8, { size: TS * .3, bg: 'rgba(40,90,150,.92)' });
  }
  drawOtherCasts(X, Y, t); drawNbFish(X, Y, t); drawBobber(X, Y, t); drawMisGuide(X, Y, t);
  drawSirens(X, Y);
  FX.draw(ctx, X, Y, TS); drawFw(X, Y);
  drawGuide(X, Y, t); drawSniff(X, Y, t); cropTags();
  if (autoPath) {                          // tap-to-walk route: dotted line and a marker where you tapped
    const m = P.get(myId), pts = [[m.rx, m.ry], ...autoPath.pts];
    ctx.save(); ctx.setLineDash([TS * .14, TS * .14]); ctx.lineDashOffset = -t / 40; ctx.lineWidth = Math.max(3, TS * .08); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,201,77,.9)'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x * TS + X, y * TS + Y) : ctx.moveTo(x * TS + X, y * TS + Y)); ctx.stroke(); ctx.setLineDash([]);
    const [gx, gy] = autoPath.goal, pr = 1 + Math.sin(t / 160) * .12;
    ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(gx * TS + X, gy * TS + Y, TS * .32 * pr, TS * .16 * pr, 0, 0, 7); ctx.stroke(); ctx.restore();
  }
  if (myRoom) drawRoomLabels(myRoom, X, Y, t);
  pfm('signs+fx');
  if (!myRoom) drawShafts(t, night);
  else if (!ECO && !FX_LOW) {              // indoors: warm lamp light from the middle of the room, darker corners
    const r = myRoom, cx = (r.x + r.w / 2) * TS + X, cy = (r.y + r.h / 2) * TS + Y, R0 = Math.max(r.w, r.h) * TS * .62;
    const gl = ctx.createRadialGradient(cx, cy - TS, TS, cx, cy, R0);
    gl.addColorStop(0, 'rgba(255,214,150,.10)'); gl.addColorStop(.7, 'rgba(255,200,140,0)'); gl.addColorStop(1, 'rgba(30,15,5,.28)');
    ctx.fillStyle = gl; ctx.fillRect(r.x * TS + X, r.y * TS + Y, r.w * TS, r.h * TS);
  }
  if (myRoom) {   // 💡 lamps you placed light up the room around them (they used to give no light)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = glowImg('255,205,130', TS * 2.4), pulse = .3 + Math.sin(t / 900) * .03;
    for (const f of roomFurniture) if (f[3] !== 'ghost' && /lamp|lantern|candle|chandel/.test(f[0]) && vis(f[1], f[2], 4)) glowAt(lg, f[1] * TS + X, (f[2] - 1.1) * TS + Y, pulse);
    ctx.restore();
  }
  else if (night > .15) {   // 🌙 garden lamps / lanterns in yards light up after dark too (bug 12 Dec: only indoor ones did)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = glowImg('255,205,130', TS * 2.6), pulse = Math.min(1, night / .55) * (.36 + Math.sin(t / 900) * .03);
    for (const f of roomFurniture) if (f[3] !== 'ghost' && /lamp|lantern|candle|chandel|xh_hlmp/.test(f[0]) && vis(f[1], f[2], 4)) glowAt(lg, f[1] * TS + X, (f[2] - 1.1) * TS + Y, pulse);
    ctx.restore();
  }
  if (myRoom?.rk === 'bar') drawBarFx(myRoom, X, Y, t);
  pfm('sunlight');
  if (!myRoom) { const hy = hgYard(); drawRain(t, hy); if (hy && Date.now() < hgFlash) { ctx.fillStyle = 'rgba(220,230,255,.4)'; ctx.fillRect(0, 0, VW, VH); } drawAtmos(t, night, A); if (A?.id === 'toxic') drawToxFog(t); }
  pfm('atmos');
  // inside: no day/night, but the office turns its lights off after work hours
  let dark = myRoom ? 0 : night;
  if (myRoom && myRoom.rk === 'office') { const h = hourNow(); if (h >= G.shift.ot || h < 6) dark = 0.62; }
  if (!myRoom && drawArea?.id === 'town') { drawSmoke(X, Y, t); drawClouds(X, Y, night); }
  if (!myRoom) drawSky(night, dark, wd?.ev?.id === 'rain');   // sunlight + dusk + moonlight + darkness: one picture
  else if (dark > 0.01) { ctx.fillStyle = `rgba(8,12,48,${dark})`; ctx.fillRect(0, 0, VW, VH); }
  pfm('sky');
  if (dark > 0.01 && !myRoom) drawLights(X, Y, dark);
  pfm('lights');
  if (!myRoom) drawZTint(t);
  drawHeads(X, Y);
  if (myRoom?.rk === 'haunt') drawHaunt(myRoom, X, Y, t);
  if (!hgIn() && !ECO) { const _h3 = hourNow(); if (_h3 >= 3 + 17 / 60 && _h3 < 3 + 20 / 60) hgStatic(t); }
  if (myRoom && myRoom.rk === 'office' && dark > 0) sign(`💡 ไฟปิดแล้ว (เลิกงาน ${hhmm(G.shift.ot)})`, VW / 2, VH * .2, { size: 14 });
  // short fade through black when you go through a door or a gate
  const fp = (performance.now() - fadeT) / 350;
  if (fp < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - fp})`; ctx.fillRect(0, 0, VW, VH); }
  pfm('heads');
  if (t - (window.__miniT || 0) > (ECO ? 400 : 100)) { window.__miniT = t; drawMini(); }
  pfm('minimap');
}
// 🍸 the night bar's show lights: the room is dimmed, coloured spotlights sweep the floor, a mirror ball throws sparkles and
// laser fans shoot from the stage. Everything pulses faster while someone sings. Closed (daytime): just the dim room.
function drawBarFx(r, X, Y, t) {
  const x0 = r.x * TS + X, y0 = r.y * TS + Y, W = r.w * TS, H = r.h * TS, P = (dx, dy) => [(r.x + dx) * TS + X, (r.y + dy) * TS + Y];
  const sg = me?.bar?.sg && me.bar.sg.until > Date.now() + clockOff, on = isOpen('bar'), beat = sg ? .5 + .5 * Math.sin(t / 140) : .5 + .5 * Math.sin(t / 420);
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, W, H); ctx.clip();
  ctx.fillStyle = on ? 'rgba(18,4,40,.38)' : 'rgba(10,8,20,.25)'; ctx.fillRect(x0, y0, W, H);
  if (!on) { ctx.restore(); return; }
  ctx.globalCompositeOperation = 'lighter';
  const COL = ['255,40,120', '40,220,255', '140,60,255', '60,255,120', '255,200,40'];
  // sweeping spotlights on the floor
  for (let i = 0; i < (ECO ? 2 : 4); i++) {
    const k = t / (2600 + i * 700) + i * 1.7, [cx, cy] = P(8 + Math.sin(k) * 5.5, 7 + Math.cos(k * 1.3) * 3), R0 = TS * (1.6 + beat * .5);
    if (ECO) { ctx.fillStyle = `rgba(${COL[i]},.16)`; ctx.beginPath(); ctx.ellipse(cx, cy, R0, R0 * .55, 0, 0, 7); ctx.fill(); continue; }
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R0); g.addColorStop(0, `rgba(${COL[i]},.32)`); g.addColorStop(1, `rgba(${COL[i]},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, R0, R0 * .55, 0, 0, 7); ctx.fill();
  }
  // lasers: two fans from the stage's top corners, sweeping across the room
  const ci = Math.floor(t / 1800) % COL.length;
  for (const [sx, sy, dir] of [[11.2, 1.4, -1], [14.2, 1.4, 1]]) {
    const [ox, oy] = P(sx, sy), n = ECO ? 3 : 6, base = Math.PI / 2 + dir * .35 + Math.sin(t / 900 + sx) * .55;
    for (let j = 0; j < n; j++) {
      const a = base + (j - (n - 1) / 2) * .16 * (1 + .4 * Math.sin(t / 600)), L = TS * 13, ex = ox + Math.cos(a) * L, ey = oy + Math.sin(a) * L, c = COL[(ci + j) % COL.length];
      if (!ECO) { ctx.strokeStyle = `rgba(${c},${.10 + beat * .08})`; ctx.lineWidth = TS * .22; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke(); }
      ctx.strokeStyle = `rgba(${c},${.55 + beat * .35})`; ctx.lineWidth = Math.max(1, TS * .04); ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke();
    }
    ctx.fillStyle = `rgba(255,255,255,${.6 + beat * .4})`; ctx.beginPath(); ctx.arc(ox, oy, TS * .1, 0, 7); ctx.fill();
  }
  // the mirror ball over the dance floor, and the sparkles it throws
  const [bx, by] = P(8, 1.0), br = TS * .38;
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(200,200,220,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, y0); ctx.lineTo(bx, by - br); ctx.stroke();
  const bg = ctx.createRadialGradient(bx - br * .3, by - br * .3, br * .1, bx, by, br); bg.addColorStop(0, '#fff'); bg.addColorStop(.5, '#b8bcd0'); bg.addColorStop(1, '#5a5f78');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { const a = t / 500 + i, fx = bx + Math.cos(a) * br * .6, fy = by + Math.sin(a * 1.3) * br * .6; ctx.fillStyle = `rgba(${COL[i % 5]},.8)`; ctx.fillRect(fx - 1.5, fy - 1.5, 3, 3); }
  for (let i = 0; i < (ECO ? 14 : 34); i++) {
    const a = i * 2.399 + t / 2200, d = (i * 37 % 100) / 100, [sx, sy] = P(8 + Math.cos(a) * (1 + d * 6.5), 6.5 + Math.sin(a) * (1 + d * 4.2)), tw = .5 + .5 * Math.sin(t / 160 + i * 1.9);
    ctx.fillStyle = `rgba(${COL[i % 5]},${.25 + tw * .55})`; const z = TS * (.05 + tw * .05); ctx.fillRect(sx - z, sy - z, z * 2, z * 2);
  }
  ctx.restore();
}
// home yard: locked zones lie under a hazy overgrown fog with a lock and the price of the next unlock
function drawYardLocks(A, X, Y, t) {
  const yz = wd?.houses?.[A.house]?.[9] || [], price = G.yard.price[yz.length];
  for (let z = 0; z < 9; z++) {
    if (yzOpen(A.house, z)) continue;
    const c = z % 3, r = Math.floor(z / 3), x0 = (A.x + 1 + c * G.yard.zw) * TS + X, y0 = (A.y + 1 + r * G.yard.zh) * TS + Y, w = G.yard.zw * TS, h = G.yard.zh * TS;
    if (x0 > VW || y0 > VH || x0 + w < 0 || y0 + h < 0) continue;
    ctx.fillStyle = 'rgba(28,46,24,.62)'; ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = 'rgba(255,230,160,.55)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.strokeRect(x0 + 3, y0 + 3, w - 6, h - 6); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.font = `${Math.round(TS * .9)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText('🔒', x0 + w / 2, y0 + h / 2 - TS * .4 + Math.sin(t / 500 + z) * 2);
    if (A.house === me.house && price) sign(`ปลดล็อก ${money(price)}`, x0 + w / 2, y0 + h / 2 + TS * .55, { size: TS * .3 });
  }
}
// 🐠 fish swimming to and fro behind the glass of a home tank
const AQ_SLOTS = { aqua: 4, xaquarium: 6 };
function drawAqFish(e, X, Y, t) {
  const s = atlas?.sprites[e[0]]; if (!s || !atlasImg) return;
  const w = s[2] / atlas.tile * TS, h = s[3] / atlas.tile * TS, cx = e[1] * TS + X, top = e[2] * TS + Y - h, y0 = top + h * .25, y1 = top + h * .5, hw = w * .36;
  e[4].aq.forEach((id, i) => {
    const f = atlas.sprites[G.items[id]?.spr]; if (!f) return;
    const fw = w * (G.items[id].rar >= 4 ? .26 : .2), fh = fw * f[3] / f[2], sp = .00045 * (.7 + (i % 3) * .15), ph = i * 1.9 + e[1];
    const x = cx + Math.sin(t * sp + ph) * (hw - fw / 2), right = Math.cos(t * sp + ph) > 0, y = y0 + (y1 - y0) * ((i * .37 + .15) % 1) + Math.sin(t / 650 + i) * h * .015;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (!right) ctx.scale(-1, 1);
    ctx.drawImage(atlasImg, f[0], f[1], f[2], f[3], -fw / 2, -fh / 2, fw, fh); ctx.restore();
  });
}
// a vegetable field in a home yard: seedlings that grow, then the ripe crop bobbing on top
function drawYardCrop(e, X, Y, t) {
  if (e[4].spk) return drawSprinkler(e, X, Y, t);
  if (e[4].tile) return drawSoilCrop(e, X, Y, t);
  const pl = wd?.houses?.[e[4].house]?.[10]?.[e[4].k], px = e[1] * TS + X, py = (e[2] - 1) * TS + Y;
  if (near?.id === 'yf:' + e[4].k) { ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3; ctx.strokeRect(px - TS - 2, py - TS - 2, TS * 2 + 4, TS * 2 + 4); }
  if (!pl) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = `700 ${Math.round(TS * .6)}px sans-serif`; ctx.fillText('+', px, py); return; }
  const [crop, readyAt] = pl, it = G.items[crop], total = G.crops[crop].grow * 1000, left = readyAt - (Date.now() + clockOff), prog = clamp(1 - left / total, 0, 1);
  const cr = CROP_ROW[crop];
  if (CROP_IMG.naturalWidth && cr !== undefined) {   // 🌱 four painted plants (seed -> sprout -> half -> ripe), back row first
    const col = left <= 0 ? 3 : Math.min(2, Math.floor(prog * 3)), w = TS * .95, h = w * 112 / 96;
    for (const [dx, dy] of [[-.45, -.2], [.45, -.2], [-.45, .75], [.45, .75]]) {
      const sway = Math.sin(t / 600 + dx * 3 + dy) * TS * .03, bob = col === 3 ? Math.sin(t / 420 + dx * 4) : 0;
      ctx.save(); ctx.translate(Math.round(px + dx * TS), Math.round(py + dy * TS)); ctx.transform(1, 0, -sway / TS * .6, 1, 0, 0);
      ctx.drawImage(CROP_IMG, col * 96, cr * 112, 96, 112, Math.round(-w / 2), Math.round(-h + bob), Math.round(w), Math.round(h)); ctx.restore();
    }
  } else
  for (const [dx, dy] of [[-.5, -.4], [0, -.4], [.5, -.4], [-.5, .4], [0, .4], [.5, .4]]) {
    const cx = px + dx * TS, cy = py + dy * TS, sway = Math.sin(t / 600 + dx * 3 + dy) * TS * .02;
    if (left > 0) {
      const h = TS * (.12 + prog * .38);
      ctx.fillStyle = '#3f8a2a'; ctx.fillRect(cx - 1 + sway, cy - h, 2, h); ctx.fillStyle = prog < .5 ? '#7cc843' : '#4fa632';
      ctx.beginPath(); ctx.ellipse(cx - h * .35 + sway, cy - h * .7, h * .38, h * .2, -.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + h * .35 + sway, cy - h * .85, h * .38, h * .2, .5, 0, 7); ctx.fill();
    } else { ctx.fillStyle = '#fff'; ctx.font = `${Math.round(TS * .48)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(it.icon, cx, cy - TS * .12 + Math.sin(t / 260 + dx * 4) * 1.5); }
  }
  if (left <= 0) { ctx.font = `${Math.round(TS * .38)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText('✨', px + TS * .8, py - TS * .85 + Math.sin(t / 200) * 3); }
  else { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(px - TS * .85, py + TS * .8, TS * 1.7, 4); ctx.fillStyle = '#9be15d'; ctx.fillRect(px - TS * .85, py + TS * .8, TS * 1.7 * prog, 4); }
}
// a sprinkler: the ghost shows the cells it reaches; a placed one sprays a ring of droplets now and then
// 🚦 a crisp pixel traffic light drawn in code (the old sprite was a blurry 15 px stick); red → green → yellow, the lights at one crossing in step
function drawTL(e, X, Y) {
  const u = TS / 16, x = Math.round(e.x * TS + X), y = Math.round(e.y * TS + Y), R = (px, py, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + px * u, y + py * u, w * u, h * u); };
  R(-2.5, -1, 5, 1.5, 'rgba(0,0,0,.25)');                       // foot shadow
  R(-1.5, -20, 3, 20, '#1d2229'); R(-.8, -20, 1, 19.5, '#59636e');   // the pole
  R(-3, -1.5, 6, 1.5, '#1d2229');                                // its base
  R(-4, -33, 8, 15, '#1d2229'); R(-3, -32, 6, 13, '#353c46');    // the box
  const ph = ((Date.now() + clockOff) / 1000 + Math.floor(e.x / 12) * 7) % 14, on = ph < 6 ? 0 : ph < 12 ? 2 : 1;
  [['#ff4a3d', '#5a1d1a'], ['#ffc531', '#5a4614'], ['#43e06a', '#17502a']].forEach(([lit, off], i) => {
    const cy = -30.5 + i * 4; R(-2, cy, 4, 3, i === on ? lit : off); if (i === on) { R(-1.4, cy + .4, 1.2, 1, 'rgba(255,255,255,.7)'); ctx.save(); ctx.globalAlpha = .22; ctx.fillStyle = lit; ctx.beginPath(); ctx.arc(x, y + (cy + 1.5) * u, 4.5 * u, 0, 7); ctx.fill(); ctx.restore(); }
  });
}
function drawSprinkler(e, X, Y, t) {
  const r = e[4].spk, cx = Math.floor(e[1]), cy = Math.round(e[2]) - 1, x0 = (cx - r) * TS + X, y0 = (cy - r) * TS + Y, w = (2 * r + 1) * TS;
  if (e[4].ghost) { ctx.fillStyle = 'rgba(90,170,255,.18)'; ctx.fillRect(x0, y0, w, w); ctx.strokeStyle = 'rgba(120,200,255,.8)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(x0, y0, w, w); ctx.setLineDash([]); return; }
  const ph = ((t + cx * 377 + cy * 911) % 6000) / 1400; if (ph > 1) return;
  const px = (cx + .5) * TS + X, py = (cy + .5) * TS + Y, R = (r + .5) * TS * ph;
  ctx.fillStyle = `rgba(150,210,255,${.75 * (1 - ph)})`;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ctx.beginPath(); ctx.arc(px + Math.cos(a) * R, py + Math.sin(a) * R * .8 - Math.sin(ph * Math.PI) * TS * .3, Math.max(1.5, TS * .05), 0, 7); ctx.fill(); }
}
// a crop on a soil tile: wet soil darkens, a dry one asks for water; the plant goes seed -> sprout -> leafy -> budding -> ripe
const CROP_TINT = {}, CROP_IMG = new Image(), CROP_ROW = { rice: 0, corn: 1, chili: 2, durian: 3, tomato: 4, sunflower: 5, pumpkin: 6, watermelon: 7 }; CROP_IMG.src = 'assets/crops.webp?v=1';
function cropTint(id) {                         // the ripe crop's colour, for the buds (sampled once from its emoji)
  if (CROP_TINT[id]) return CROP_TINT[id];
  try { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.font = '14px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(G.items[id].icon, 8, 9);
    const d = g.getImageData(0, 0, 16, 16).data; let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && !(d[i + 1] > d[i] + 20 && d[i + 1] > d[i + 2] + 20)) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
    return (CROP_TINT[id] = n ? `rgb(${r / n | 0},${gg / n | 0},${b / n | 0})` : '#ffcf4a'); } catch { return (CROP_TINT[id] = '#ffcf4a'); }
}
// 🏷️ floating tags over the beds (like an MMO field): neighbouring cells of the same crop share one tag
// ✅ ripe (how many) · 💧 needs water · ⏳ growing (time left on the soonest)
function cropTags() {
  const q = TAGQ.splice(0), now = Date.now() + clockOff, seen = new Array(q.length).fill(false);
  for (let i = 0; i < q.length; i++) {
    if (seen[i]) continue; const grp = [i]; seen[i] = true;
    for (let g = 0; g < grp.length; g++) for (let j = 0; j < q.length; j++) if (!seen[j] && q[j][0][0] === q[grp[g]][0][0] && Math.abs(q[j][1] - q[grp[g]][1]) < TS * 1.2 && Math.abs(q[j][2] - q[grp[g]][2]) < TS * 1.2) { seen[j] = true; grp.push(j); }
    const cells = grp.map(k => q[k]), ripe = cells.filter(c => c[0][1] <= now).length, dry = cells.filter(c => c[0][1] > now && c[0][2] === 0).length;
    const soon = Math.min(...cells.map(c => c[0][1] - now)), mm = soon > 0 ? `${Math.floor(soon / 60e3)}:${String(Math.ceil(soon % 60e3 / 1000) % 60).padStart(2, '0')}` : '';
    const x = cells.reduce((s, c) => s + c[1], 0) / cells.length, y = Math.min(...cells.map(c => c[2])), nm = G.items[cells[0][0][0]]?.name || '';
    const txt = ripe ? `✅ ${nm} เก็บได้ ${ripe}` : dry ? `💧 ${nm} รดน้ำ ${dry}` : `⏳ ${nm} ${mm}`;
    sign(txt, x, y - TS * .95, { size: TS * .24, bg: ripe ? 'rgba(40,120,40,.92)' : dry ? 'rgba(30,90,170,.92)' : 'rgba(30,24,18,.8)' });
  }
}
function drawSoilCrop(e, X, Y, t) {
  const pl = wd?.houses?.[e[4].house]?.[10]?.[e[4].k], px = e[1] * TS + X, py = (e[2] - .5) * TS + Y;
  if (pl && FARM_TAGS) TAGQ.push([pl, px, py]);
  if (near?.id === 'yf:' + e[4].k) { ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 2; ctx.strokeRect(px - TS / 2 + 1, py - TS / 2 + 1, TS - 2, TS - 2); }
  if (!pl) return;
  const [crop, readyAt, w] = pl, it = G.items[crop], left = readyAt - (Date.now() + clockOff), total = G.crops[crop].grow * 1000 * (w === 0 ? 2 : 1), prog = clamp(1 - left / total, 0, 1);
  if (left > 0 && w !== 0) { ctx.fillStyle = 'rgba(40,20,5,.32)'; ctx.fillRect(px - TS * .42, py - TS * .42, TS * .84, TS * .84); }   // watered: dark damp soil
  const sway = Math.sin(t / 600 + e[1] * 3) * TS * .03, by = py + TS * .22, st = left <= 0 ? 4 : Math.min(3, Math.floor(prog * 4));
  const cs = atlas?.sprites?.[`cr_${crop}_${st}`], cr = CROP_ROW[crop];
  if (CROP_IMG.complete && CROP_IMG.naturalWidth && cr !== undefined) {   // 🌱 painted growth sheet (seed, sprout, half, ripe), feet on the tile
    const w = TS * 1.1, h = w * 112 / 96, bob = st === 4 ? Math.sin(t / 420 + e[1] * 3) * 1 : 0;
    ctx.save(); ctx.translate(Math.round(px), Math.round(py + TS * .44)); ctx.transform(1, 0, -sway / TS * .6, 1, 0, 0);
    ctx.drawImage(CROP_IMG, [0, 1, 2, 2, 3][st] * 96, cr * 112, 96, 112, Math.round(-w / 2), Math.round(-h + bob), Math.round(w), Math.round(h)); ctx.restore();
  } else if (cs && atlasImg) {                          // the painted plant (anchored at its feet, sways a touch, ripe ones bob)
    const w = cs[2] / atlas.tile * TS, h = cs[3] / atlas.tile * TS, bob = st === 4 ? Math.sin(t / 420 + e[1] * 3) * 1 : 0;
    ctx.save(); ctx.translate(Math.round(px), Math.round(py + TS * .46)); ctx.transform(1, 0, -sway / TS * .6, 1, 0, 0);
    aDraw(`cr_${crop}_${st}`, cs, Math.round(-w / 2), Math.round(-h + bob), Math.round(w), Math.round(h)); ctx.restore();
  } else {
  const leaf = (ang, len, wid, col) => { ctx.save(); ctx.translate(px + sway * .5, by - TS * .04); ctx.rotate(ang + sway / TS); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -len / 2, wid, len / 2, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(20,60,20,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len * .8); ctx.stroke(); ctx.restore(); };
  if (st === 0) {                               // seeds just sown
    ctx.fillStyle = '#3b2412'; ctx.beginPath(); ctx.ellipse(px, by - TS * .05, TS * .2, TS * .08, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8d6a0'; for (const [dx, dy] of [[-.08, -.06], [.06, -.04], [0, -.1]]) ctx.fillRect(px + dx * TS - 1, by + dy * TS - 1, 3, 2);
  } else if (st === 1) {                        // sprout: two small leaves
    ctx.fillStyle = '#4a8a2a'; ctx.fillRect(px - 1 + sway, by - TS * .2, 2, TS * .2);
    leaf(-.9, TS * .2, TS * .07, '#8ad24e'); leaf(.9, TS * .2, TS * .07, '#8ad24e');
  } else {                                      // leafy rosette, then buds in the crop's colour
    const n = st === 2 ? 5 : 7, L = TS * (st === 2 ? .32 : .42);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * (Math.PI * 1.1 / (n - 1)); leaf(a + Math.PI / 2, L * (i % 2 ? .82 : 1), TS * .085, i % 2 ? '#3f9a4a' : '#52b25a'); }
    leaf(0, L * 1.05, TS * .09, '#2f8a44');
    if (st === 3) { ctx.fillStyle = cropTint(crop); for (const [dx, dy] of [[-.12, -.3], [.13, -.27], [0, -.4]]) { ctx.beginPath(); ctx.arc(px + dx * TS + sway, by + dy * TS, TS * .055, 0, 7); ctx.fill(); } }
    if (st === 4) { ctx.font = `${Math.round(TS * .5)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.fillText(it.icon, px + sway, by - TS * .32 + Math.sin(t / 260 + e[1] * 4) * 1.5); }
  }
  }
  {                                             // countdown under the crop: time left (or ready) with a thin progress bar
    const bw = TS * .8, bx = px - bw / 2, ty = py + TS * .5;
    const lbl = left <= 0 ? 'เก็บได้!' : left >= 3600e3 ? `${Math.floor(left / 3600e3)}ชม.${Math.floor(left % 3600e3 / 60000)}น.` : `${Math.floor(left / 60000)}:${String(Math.floor(left % 60000 / 1000)).padStart(2, '0')}`;
    ctx.font = `700 ${Math.max(9, Math.round(TS * .2))}px 'Mitr','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(lbl).width + 8;
    ctx.fillStyle = left <= 0 ? 'rgba(40,120,30,.9)' : 'rgba(20,14,8,.72)'; ctx.fillRect(px - tw / 2, ty - TS * .13, tw, TS * .26);
    if (left > 0) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(bx, ty + TS * .13, bw, 3); ctx.fillStyle = w === 0 ? '#ffb347' : '#6fdc6f'; ctx.fillRect(bx, ty + TS * .13, bw * prog, 3); }
    ctx.fillStyle = '#fff'; ctx.fillText(lbl, px, ty + 1); ctx.textBaseline = 'alphabetic';
  }
  if (left > 0 && w === 0) {                    // dry: a little water drop asks to be watered
    const bob = Math.sin(t / 300 + e[1]) * 2; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(px + TS * .3, py - TS * .32 + bob, TS * .14, 0, 7); ctx.fill();
    ctx.font = `${Math.round(TS * .2)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.fillText('💧', px + TS * .3, py - TS * .25 + bob);
  }
}
// 🧰 the garden tool in the hand for a moment after planting / watering / harvesting (0 hoe chops, 1 can tips and drips, 2 seed bag shakes)
const FTOOL = new Map(), FTOOL_IMG = new Image(); FTOOL_IMG.src = 'assets/ftools.webp?v=1';
function drawFTool(p, px, py, H, dir) {
  const f = FTOOL.get(p.id), u = f ? (performance.now() - f[1]) / 1200 : 2; if (u > 1 || !FTOOL_IMG.naturalWidth) return;
  const k = f[0], s = dir === 'left' ? -1 : 1, sz = TS * .62, a = k === 0 ? Math.sin(u * Math.PI * 3) * .7 - .2 : k === 1 ? Math.min(1, u * 4) * .6 : Math.sin(u * Math.PI * 6) * .25;
  ctx.save(); ctx.translate(px + s * TS * .24, py - H * .36); ctx.scale(s, 1); ctx.rotate(a);
  ctx.drawImage(FTOOL_IMG, k * 64, 0, 64, 64, -sz * .15, -sz * .85, sz, sz);
  if (k === 1 && u > .25) { ctx.fillStyle = '#7cc8ff'; for (let i = 0; i < 3; i++) { const d = ((u * 3 + i / 3) % 1) * TS * .35; ctx.fillRect(sz * .78 + i * 2, -sz * .3 + d, 2, 3); } }
  ctx.restore();
}
// a garden bed: wooden frame, dark tilled soil in furrows, crops planted in two rows that grow and ripen
function drawPlot(s, px, py, t) {
  const lot = wd?.lots?.[s.lot], isNear = near && near.id === s.id;
  const unlocked = lot && s.n < lot[1], x0 = px - TS * .95, y0 = py - TS * .95, W = TS * 1.9;
  const b = Math.max(3, TS * .09);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x0 + 3, y0 + 4, W, W);                          // shadow
  ctx.fillStyle = '#8a5a32'; ctx.fillRect(x0, y0, W, W);                                          // wooden frame
  ctx.fillStyle = '#a8733f'; ctx.fillRect(x0, y0, W, b * .6);
  ctx.fillStyle = unlocked ? '#5a3a22' : '#4a3a2e'; ctx.fillRect(x0 + b, y0 + b, W - 2 * b, W - 2 * b);   // soil
  for (let i = 0; i < 4; i++) {                                                                    // furrows
    const fy = y0 + b + (W - 2 * b) * (i + .5) / 4;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x0 + b + 2, fy, W - 2 * b - 4, Math.max(2, TS * .05));
    ctx.fillStyle = 'rgba(255,220,170,.10)'; ctx.fillRect(x0 + b + 2, fy - Math.max(2, TS * .05), W - 2 * b - 4, Math.max(1, TS * .03));
  }
  if (isNear) { ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3; ctx.strokeRect(x0 - 2, y0 - 2, W + 4, W + 4); }
  if (!unlocked) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x0, y0, W, W); ctx.fillStyle = '#fff'; ctx.font = `${Math.round(TS * .45)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(lot ? '🔒' : '', px, py); return; }
  const pl = lot[2][s.n];
  if (!pl) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = `700 ${Math.round(TS * .6)}px sans-serif`; ctx.fillText('+', px, py); return; }
  const [crop, readyAt] = pl, it = G.items[crop], total = G.crops[crop].grow * 1000;
  const left = readyAt - (Date.now() + clockOff), prog = clamp(1 - left / total, 0, 1);
  const spots = [[-.48, -.35], [0, -.35], [.48, -.35], [-.48, .4], [0, .4], [.48, .4]];
  for (const [dx, dy] of spots) {
    const cx = px + dx * TS, cy = py + dy * TS, sway = Math.sin(t / 600 + dx * 3 + dy) * TS * .02;
    if (left > 0) {                                     // sprout → leafy plant
      const h = TS * (.12 + prog * .38);
      ctx.fillStyle = '#3f8a2a'; ctx.fillRect(cx - 1 + sway, cy - h, 2, h);
      ctx.fillStyle = prog < .5 ? '#7cc843' : '#4fa632';
      ctx.beginPath(); ctx.ellipse(cx - h * .35 + sway, cy - h * .7, h * .38, h * .2, -.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + h * .35 + sway, cy - h * .85, h * .38, h * .2, .5, 0, 7); ctx.fill();
    } else {                                            // ripe: the crop itself, bobbing a little
      ctx.fillStyle = '#fff'; ctx.font = `${Math.round(TS * .48)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(it.icon, cx, cy - TS * .12 + Math.sin(t / 260 + dx * 4) * 1.5);
    }
  }
  if (left <= 0) { ctx.fillStyle = '#fff'; ctx.font = `${Math.round(TS * .38)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText('✨', px + TS * .75, py - TS * .8 + Math.sin(t / 200) * 3); }
  else { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x0 + b, y0 + W - b - 4, W - 2 * b, 4); ctx.fillStyle = '#9be15d'; ctx.fillRect(x0 + b, y0 + W - b - 4, (W - 2 * b) * prog, 4); }   // growth bar
}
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
// the bell rings by itself at dawn and at dusk while you are in the temple
// 🔔 temple bells: at 6:00 and 18:00 three strokes (loud in the temple, softer in town); and now and then a lone stroke in the temple
// (or faintly near the temple gate in town)
{ let lastH = -1, nextAmb = performance.now() + 20000; setInterval(() => { if (!G || !me) return; const h = Math.floor(hourNow()), m = P.get(myId), ar = m && areaOf(m.x, m.y)?.id, inT = ar === 'temple';
  const gate = STN('gate_temple'), dg = m && gate && ar === 'town' ? Math.hypot(m.x - gate.x, m.y - gate.y) : 1e9;
  if (lastH >= 0 && h !== lastH && (h === 6 || h === 18) && (inT || ar === 'town')) { const k = inT ? 1 : dg < 30 ? .5 : .25; for (let i = 0; i < 3; i++) setTimeout(() => { if (inT) bellT = performance.now(); FX.play('bell', k); }, i * 2600); }
  lastH = h;
  if (performance.now() > nextAmb) { nextAmb = performance.now() + 50000 + Math.random() * 60000; if (inT) { bellT = performance.now(); FX.play('bell', .7); } else if (dg < 18) FX.play('bell', .3); }
}, 1000); }
const WAT = { red: '#b8322a', red2: '#8e241e', green: '#2f7d4f', gold: '#e3b23c', gold2: '#b88516', white: '#f6f0e2', shade: '#d9cfba', wood: '#8a5a2b', wood2: '#6b421d' };
let bellT = 0;
function poly(pts, fill, stroke, lw = 2) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
// a Thai gable roof seen from the front: stacked tiers, gold gable panel, chofa horns on top and naga tails at the eaves
function thaiRoof(cx, base, half, height, tiers = 3) {
  const u = TS;
  for (let i = tiers - 1; i >= 0; i--) {
    const hw = half * (1 - i * .16), b = base - i * height * .14, top = base - height - i * height * .05;
    poly([[cx - hw, b], [cx, top], [cx + hw, b]], i % 2 ? WAT.green : WAT.red, WAT.gold, Math.max(2, u * .08));
    poly([[cx - hw * .82, b - u * .12], [cx, top + height * .14], [cx + hw * .82, b - u * .12]], null, i % 2 ? '#4fa06e' : '#d9493c', Math.max(1, u * .05));
  }
  const top = base - height;
  poly([[cx - half * .42, base - height * .18], [cx, top + height * .3], [cx + half * .42, base - height * .18]], WAT.gold, WAT.gold2, 2);   // the gable panel
  ctx.fillStyle = WAT.gold2; ctx.beginPath(); ctx.arc(cx, base - height * .38, Math.max(3, half * .08), 0, 7); ctx.fill();
  ctx.strokeStyle = WAT.gold; ctx.lineWidth = Math.max(2, u * .12); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, top + u * .1); ctx.quadraticCurveTo(cx + u * .1, top - u * .7, cx + u * .45, top - u * .55); ctx.stroke();   // chofa
  for (const sd of [-1, 1]) { const ex = cx + sd * half, ey = base; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.quadraticCurveTo(ex + sd * u * .35, ey - u * .1, ex + sd * u * .3, ey - u * .55); ctx.stroke(); }   // naga tails
  ctx.lineCap = 'butt';
}
function drawWat(s, X, Y, t) {
  loadWat();
  const u = TS, x0 = (s.cx - s.w / 2) * u + X, y0 = (s.cy - s.h / 2) * u + Y, W = s.w * u, H = s.h * u, cx = x0 + W / 2, by = y0 + H;
  ctx.save();
  if (WIMG && WAT_SPR[s.k]) {
    const [wT, dy] = WAT_SPR[s.k], sw = s.k === 'bell' ? Math.max(0, 1 - (performance.now() - bellT) / 1600) : 0;
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(cx + u * .2, by + dy * u - u * .25, wT * u * .42, u * .55, 0, 0, 7); ctx.fill();
    wdraw(WJ.s[s.k + '2'] ? s.k + '2' : s.k, cx + Math.sin(performance.now() / 45) * sw * u * .06, by + dy * u, wT);
    ctx.restore(); return;
  }
  if (s.k === 'bot') {                       // the ordination hall
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x0 + u * .3, by - u * .1, W, u * .4);
    ctx.fillStyle = WAT.white; ctx.fillRect(x0, by - u * .9, W, u * .9); ctx.fillStyle = WAT.shade; ctx.fillRect(x0, by - u * .2, W, u * .2);   // platform
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i % 2 ? WAT.shade : '#ece4d2'; ctx.fillRect(cx - u * (1.4 - i * .2), by - u * (.3 + i * .3), u * (2.8 - i * .4), u * .3); }   // steps
    const wl = x0 + u * .9, ww = W - u * 1.8, wt = by - u * 4.3;
    ctx.fillStyle = WAT.white; ctx.fillRect(wl, wt, ww, u * 3.4); ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(wl, wt, ww, u * .5);
    for (let i = 0; i < 6; i++) { const px = wl + u * .1 + i * (ww - u * .5) / 5; ctx.fillStyle = '#efe6d2'; ctx.fillRect(px, wt + u * .2, u * .35, u * 3.2); ctx.fillStyle = WAT.gold; ctx.fillRect(px - u * .05, wt + u * .1, u * .45, u * .25); }   // columns
    ctx.fillStyle = WAT.red2; ctx.fillRect(cx - u * .95, by - u * 3.4, u * 1.9, u * 2.5); ctx.fillStyle = WAT.gold; ctx.fillRect(cx - u * .8, by - u * 3.25, u * 1.6, u * 2.35);   // the gilded door
    ctx.strokeStyle = WAT.gold2; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, by - u * 3.25); ctx.lineTo(cx, by - u * .9); ctx.stroke();
    for (const sd of [-1, 1]) for (const k of [1.9, 3.6]) { const wx = cx + sd * u * k - u * .4; ctx.fillStyle = WAT.gold; ctx.fillRect(wx - u * .08, by - u * 3.1, u * .96, u * 1.5); ctx.fillStyle = WAT.red; ctx.fillRect(wx, by - u * 3, u * .8, u * 1.3); }
    thaiRoof(cx, wt + u * .2, W / 2 + u * .2, u * 5.2, 3);
  } else if (s.k === 'chedi') {              // a white bell-shaped chedi with a golden spire
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(cx + u * .3, by, W * .55, u * .5, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 4; i++) { const w = W * (1 - i * .14), h = u * .55; ctx.fillStyle = i % 2 ? WAT.shade : WAT.white; ctx.fillRect(cx - w / 2, by - h * (i + 1), w, h); ctx.fillStyle = WAT.gold; ctx.fillRect(cx - w / 2, by - h * (i + 1), w, u * .08); }
    const db = by - u * 2.2, dr = W * .36;
    ctx.fillStyle = WAT.white; ctx.beginPath(); ctx.moveTo(cx - dr, db); ctx.bezierCurveTo(cx - dr, db - dr * 1.6, cx + dr, db - dr * 1.6, cx + dr, db); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.07)'; ctx.beginPath(); ctx.moveTo(cx + dr * .2, db); ctx.bezierCurveTo(cx + dr * .3, db - dr * 1.4, cx + dr, db - dr * 1.3, cx + dr, db); ctx.closePath(); ctx.fill();
    ctx.fillStyle = WAT.gold; ctx.fillRect(cx - dr, db - u * .18, dr * 2, u * .18);
    const sb = db - dr * 1.2; ctx.fillStyle = WAT.gold; ctx.fillRect(cx - u * .5, sb - u * .4, u, u * .45);
    for (let i = 0; i < 7; i++) { const w = u * (.8 - i * .1); ctx.fillStyle = i % 2 ? WAT.gold2 : WAT.gold; ctx.fillRect(cx - w / 2, sb - u * (.4 + (i + 1) * .32), w, u * .32); }
    poly([[cx - u * .1, sb - u * 2.6], [cx, sb - u * 4.6], [cx + u * .1, sb - u * 2.6]], WAT.gold);
    const gl = .5 + Math.sin(t / 600) * .5; ctx.fillStyle = `rgba(255,240,180,${.25 * gl})`; ctx.beginPath(); ctx.arc(cx, sb - u * 4.5, u * .35, 0, 7); ctx.fill();
  } else if (s.k === 'bell') {               // the bell tower; the bell swings for a moment when someone strikes it
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x0 + u * .2, by - u * .1, W, u * .35);
    ctx.fillStyle = WAT.white; ctx.fillRect(x0, by - u * .7, W, u * .7);
    for (const px of [x0 + u * .2, x0 + W - u * .55]) { ctx.fillStyle = WAT.red; ctx.fillRect(px, by - u * 3.8, u * .35, u * 3.1); }
    ctx.fillStyle = WAT.wood; ctx.fillRect(x0 + u * .1, by - u * 3.9, W - u * .2, u * .25);
    const sw = Math.max(0, 1 - (performance.now() - bellT) / 1600), ang = Math.sin((performance.now() - bellT) / 90) * .35 * sw;
    ctx.save(); ctx.translate(cx, by - u * 3.65); ctx.rotate(ang);
    ctx.fillStyle = WAT.gold2; ctx.fillRect(-u * .05, 0, u * .1, u * .3);
    ctx.fillStyle = WAT.gold; ctx.beginPath(); ctx.moveTo(-u * .3, u * .3); ctx.quadraticCurveTo(-u * .35, u * 1.3, -u * .55, u * 1.4); ctx.lineTo(u * .55, u * 1.4); ctx.quadraticCurveTo(u * .35, u * 1.3, u * .3, u * .3); ctx.closePath(); ctx.fill();
    ctx.restore();
    thaiRoof(cx, by - u * 3.9, W / 2 + u * .4, u * 2.2, 2);
  } else if (s.k === 'shop') {               // the temple shop: a little wooden stall
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x0 + u * .3, by - u * .1, W, u * .35);
    ctx.fillStyle = WAT.wood2; ctx.fillRect(x0, by - u * 2.6, W, u * 2.6); ctx.fillStyle = WAT.wood; ctx.fillRect(x0, by - u * 1.2, W, u * 1.2);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x0 + i * W / 6, by - u * 1.2, 2, u * 1.2); }
    ctx.font = `${Math.round(u * .62)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ['🪷', '🌼', '🍙', '🍡', '🧋'].forEach((e, i) => ctx.fillText(e, x0 + u * .7 + i * (W - u * 1.4) / 4, by - u * 1.15));
    for (const px of [x0 + u * .1, x0 + W - u * .35]) { ctx.fillStyle = WAT.red; ctx.fillRect(px, by - u * 3.6, u * .25, u * 3.6); }
    poly([[x0 - u * .4, by - u * 3.2], [x0 + u * .6, by - u * 4.3], [x0 + W - u * .6, by - u * 4.3], [x0 + W + u * .4, by - u * 3.2]], WAT.red, WAT.gold, 2);
    ctx.fillStyle = WAT.gold; ctx.fillRect(cx - u * 1.5, by - u * 4.1, u * 3, u * .6); ctx.fillStyle = WAT.red2; ctx.font = `700 ${Math.round(u * .38)}px 'Mitr','Noto Sans Thai',sans-serif`; ctx.textBaseline = 'middle'; ctx.fillText('ร้านของวัด', cx, by - u * 3.8);
  } else if (s.k === 'sala') {               // the open sala: red posts and a Thai roof over a wooden floor (see-through when you are under it)
    const m = P.get(myId), under = m && m.rx > s.cx - s.w / 2 && m.rx < s.cx + s.w / 2 && m.ry > s.cy - s.h / 2 - .5 && m.ry < s.cy + s.h / 2;
    for (const [px, py] of [[0, 0], [9, 0], [0, 5], [9, 5]]) { ctx.fillStyle = WAT.red; ctx.fillRect(x0 + px * u + u * .3, y0 + py * u - u * 2.4, u * .4, u * 3.1); }
    ctx.globalAlpha = under ? .35 : 1;
    const rt = y0 - u * 2.6;
    poly([[x0 - u * .6, rt + u * 1.2], [x0 + u * 1.2, rt - u * 1.4], [x0 + W - u * 1.2, rt - u * 1.4], [x0 + W + u * .6, rt + u * 1.2]], WAT.red, WAT.gold, Math.max(2, u * .1));
    poly([[x0 + u * .6, rt - u * .2], [x0 + u * 2, rt - u * 2.4], [x0 + W - u * 2, rt - u * 2.4], [x0 + W - u * .6, rt - u * .2]], WAT.green, WAT.gold, Math.max(2, u * .08));
    ctx.strokeStyle = WAT.gold; ctx.lineWidth = Math.max(2, u * .1); ctx.lineCap = 'round';
    for (const sd of [-1, 1]) { const ex = sd < 0 ? x0 - u * .6 : x0 + W + u * .6; ctx.beginPath(); ctx.moveTo(ex, rt + u * 1.2); ctx.quadraticCurveTo(ex + sd * u * .3, rt + u, ex + sd * u * .2, rt + u * .5); ctx.stroke(); }
    ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
  }
  ctx.restore();
}
// the white temple wall with a red cap and gold-tipped posts; a little Thai arch where the gate is
function drawWatWall(side, X, Y) {
  const T = AREA.temple; if (!T) return; const u = TS;
  const seg = (x0, y0, x1, y1) => { const a = [x0 * u + X, y0 * u + Y], b = [x1 * u + X, y1 * u + Y];
    if (y0 === y1) { ctx.fillStyle = WAT.white; ctx.fillRect(a[0], a[1] - u * .9, b[0] - a[0], u * 1.1); ctx.fillStyle = WAT.red; ctx.fillRect(a[0], a[1] - u * 1.05, b[0] - a[0], u * .22); ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(a[0], a[1] + u * .05, b[0] - a[0], u * .15);
      for (let x = x0; x <= x1; x += 4) { const px = x * u + X; ctx.fillStyle = WAT.white; ctx.fillRect(px - u * .2, a[1] - u * 1.3, u * .4, u * 1.5); ctx.fillStyle = WAT.gold; ctx.beginPath(); ctx.arc(px, a[1] - u * 1.35, u * .14, 0, 7); ctx.fill(); } }
    else { ctx.fillStyle = WAT.white; ctx.fillRect(a[0] - u * .2, a[1] - u * .9, u * .55, b[1] - a[1] + u * .9); ctx.fillStyle = WAT.red; ctx.fillRect(a[0] - u * .25, a[1] - u * .9, u * .65, b[1] - a[1]); ctx.fillStyle = WAT.white; ctx.fillRect(a[0] - u * .15, a[1] - u * .7, u * .45, b[1] - a[1]); } };
  const L = T.x + .3, R = T.x + T.w - .7, top = T.y + .9, bot = T.y + T.h - .1;
  if (side === 'top') { seg(T.x, top, T.x + T.w, top); seg(L, top, L, T.y + 16); seg(L, T.y + 18, L, bot); seg(R, top, R, bot);
    const gx = (T.x + .5) * u + X, gy = (T.y + 18) * u + Y;                 // the arch over the gate
    for (const dy of [-2.1, .1]) { ctx.fillStyle = WAT.white; ctx.fillRect(gx - u * .3, gy + dy * u - u * 1.8, u * .6, u * 1.9); }
    poly([[gx - u * .7, gy - u * 3.8], [gx, gy - u * 5.4], [gx + u * .7, gy - u * 3.8]], WAT.red, WAT.gold, 2);
  } else seg(T.x, bot, T.x + T.w, bot);
}
//#part ranch.js
// the way in from town: a small Thai arch at the end of the south-west lane
function drawWatTownGate(e, X, Y) {
  const s = e.s, F = s.facade;
  if (WIMG && F && e.i !== undefined) {
    const r = WJ.s.entrance, k = r[2] / F.w, sx = r[0] + e.i * k, sw = Math.min(k, r[0] + r[2] - sx); if (sw <= 0) return;
    const h = r[3] / k, x0 = Math.floor((F.x0 + e.i) * TS + X), x1 = Math.ceil((F.x0 + e.i + sw / k) * TS + X) + 1, y0 = (F.by - h) * TS + Y;
    ctx.drawImage(WIMG, sx, r[1], sw, r[3], x0, y0, x1 - x0, h * TS); return;
  }
  const u = TS, gx = s.x * u + X, gy = (s.y + .9) * u + Y;
  for (const dy of [-1.3, 1.3]) { ctx.fillStyle = WAT.white; ctx.fillRect(gx - u * .25, gy + dy * u - u * 2.6, u * .5, u * 2.6); ctx.fillStyle = WAT.gold; ctx.fillRect(gx - u * .3, gy + dy * u - u * 2.75, u * .6, u * .2); }
  thaiRoof(gx, gy - u * 3.6, u * 1.9, u * 1.8, 2);
  ctx.fillStyle = WAT.gold; ctx.fillRect(gx - u * 1.1, gy - u * 3.5, u * 2.2, u * .55); ctx.fillStyle = WAT.red2; ctx.font = `700 ${Math.round(u * .36)}px 'Mitr','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🛕 วัด', gx, gy - u * 3.22);
}
// the arch over the way in (town side and park side), with the park's name on its board
function drawParkGate(x, y, X, Y, town) {
  const sp = town && atlas?.sprites?.b_parkgate;
  if (sp && atlasImg) {                              // the big painted entrance by the south avenue (seen from town)
    const W = 7.2, w = W * TS, h = w * sp[3] / sp[2], px = x * TS + X, py = (y + .8) * TS + Y;
    aDraw('b_parkgate', sp, Math.round(px - w / 2), Math.round(py - h), Math.round(w), Math.round(h));
    ctx.font = `700 ${Math.round(TS * .5)}px 'Mitr','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#b4467a';
    ctx.fillText('🎡 สวนสนุก', px, py - h * (1 - .256)); return;
  }
  if (!RIDE_IMG()) return;
  const W = 4.4, H = rH('park_gate', W), px = x * TS + X, py = y * TS + Y;
  rdraw('park_gate', px, py, W);
  const fs = Math.round(TS * .42); ctx.font = `700 ${fs}px 'Mitr','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#b4467a'; ctx.fillText('🎡 สวนสนุก', px, py - H * TS * (1 - .205));
}
function drawRideThing(s, X, Y, t) {
  const T = t / 1000, u = TS, P2 = (x, y) => [x * TS + X, y * TS + Y], b = rideBottom(s), used0 = ridersOf(s.k), npcs = (RIDE_NPC_ON[s.k] || []).filter(i => !used0.has(i)), used = new Set([...used0, ...npcs]);
  if (RIDE_IMG() && drawRideImg(s, X, Y, t, used)) { /* painted */ }
  else if (s.k === 'carousel') {
    const [cx, by] = P2(s.cx, b - 1.15), rx = (s.w / 2 - .3) * u;
    ctx.fillStyle = '#b9894a'; ctx.beginPath(); ctx.ellipse(cx, by + u * .25, rx, u * 1.05, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f6e0b0'; ctx.beginPath(); ctx.ellipse(cx, by, rx, u * 1.0, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ctx.fillStyle = (Math.floor(T * 3) + i) % 2 ? '#fff6a8' : '#ffb347'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rx * .97, by + u * .18 + Math.sin(a) * u * .97, u * .07, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#e8c45a'; ctx.fillRect(cx - u * .12, by - u * 4.2, u * .24, u * 4.2);
    for (let i = 0; i < 6; i++) if (!used.has(i)) { const q = seatPos(s, i, T); if (Math.sin(q.a) < 0) { const [x, y] = P2(q.x, q.y - q.lift); drawSeatProp('carousel', x, y, RIDE_COL[i]); } }
    for (let i = 0; i < 6; i++) if (!used.has(i)) { const q = seatPos(s, i, T); if (Math.sin(q.a) >= 0) { const [x, y] = P2(q.x, q.y - q.lift); drawSeatProp('carousel', x, y, RIDE_COL[i]); } }
    const [rx0, ry0] = P2(s.cx, b - 5.3), n = 12;            // the striped tent roof, turning slowly
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2 + T * .3, a1 = (i + 1) / n * Math.PI * 2 + T * .3;
      ctx.fillStyle = i % 2 ? '#ff8fb8' : '#fff1dc'; ctx.beginPath(); ctx.moveTo(rx0, ry0 - u * 1.6);
      ctx.lineTo(rx0 + Math.cos(a0) * rx * 1.05, ry0 + Math.sin(a0) * u * .55); ctx.lineTo(rx0 + Math.cos(a1) * rx * 1.05, ry0 + Math.sin(a1) * u * .55); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#a8506e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(rx0, ry0, rx * 1.05, u * .55, 0, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = '#ffd45e'; ctx.beginPath(); ctx.moveTo(rx0, ry0 - u * 2.3); ctx.lineTo(rx0 + u * .5, ry0 - u * 2.05); ctx.lineTo(rx0, ry0 - u * 1.8); ctx.fill();
  } else if (s.k === 'ferris') {
    const [cx, cy] = P2(s.cx, b - 4.5), R = 3.1 * u, [bx, by] = P2(s.cx, b);
    ctx.strokeStyle = '#8a8fa8'; ctx.lineWidth = Math.max(3, u * .14);
    ctx.beginPath(); ctx.moveTo(bx - u * 2.6, by - u * .2); ctx.lineTo(cx, cy); ctx.lineTo(bx + u * 2.6, by - u * .2); ctx.stroke();
    ctx.strokeStyle = '#f2f2ff'; ctx.lineWidth = Math.max(2, u * .1); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#d8d8ec'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) { const a = T * .22 + i * Math.PI / 8; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke(); }
    for (let i = 0; i < 24; i++) { const a = T * .22 + i * Math.PI / 12; ctx.fillStyle = (Math.floor(T * 2) + i) % 3 ? '#fff6a8' : '#ff8fb8'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, u * .06, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#c86b98'; ctx.beginPath(); ctx.arc(cx, cy, u * .3, 0, 7); ctx.fill();
    for (let i = 0; i < 8; i++) { const q = seatPos(s, i, T), [x, y] = P2(q.x, q.y); drawSeatProp('ferris', x, y, RIDE_COL[i]); if (!used.has(i)) drawSeatFront('ferris', x, y, RIDE_COL[i]); }
    ctx.fillStyle = '#7a5a46'; ctx.fillRect(bx - u * 1.2, by - u * .9, u * 2.4, u * .9); ctx.fillStyle = '#ffd45e'; ctx.fillRect(bx - u * 1.3, by - u * 1.15, u * 2.6, u * .3);
  } else if (s.k === 'coaster') {
    const pts = []; for (let i = 0; i <= 80; i++) pts.push(coasterPt(s, i / 80));
    ctx.strokeStyle = '#d9dce8'; ctx.lineWidth = 2;
    for (let i = 0; i < 80; i += 5) { const [x, y] = P2(pts[i].x, pts[i].y), [, gy] = P2(0, b - .2); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, gy); ctx.stroke(); }
    ctx.strokeStyle = '#e0484f'; ctx.lineWidth = Math.max(3, u * .16); ctx.beginPath();
    pts.forEach((p, i) => { const [x, y] = P2(p.x, p.y); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
    for (let i = 0; i < 6; i++) if (!used.has(i)) { const q = seatPos(s, i, T), [x, y] = P2(q.x, q.y); drawSeatProp('coaster', x, y, '#ffd45e'); drawSeatFront('coaster', x, y, '#ffd45e'); }
    const [sx, sy] = P2(s.cx, b - .2); ctx.fillStyle = '#7a5a46'; ctx.fillRect(sx - u * 1.6, sy - u * 1.1, u * 3.2, u * 1.1);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e0484f'; ctx.fillRect(sx - u * 1.8 + i * u * .6, sy - u * 1.45, u * .6, u * .35); }
  } else if (s.k === 'bumper') {
    const [x0, y0] = P2(s.cx - s.w / 2, s.cy - s.h / 2), W2 = s.w * u, H2 = s.h * u;
    ctx.fillStyle = '#3b3f52'; ctx.fillRect(x0, y0, W2, H2);
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1; for (let i = 1; i < s.w; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * u, y0); ctx.lineTo(x0 + i * u, y0 + H2); ctx.stroke(); }
    ctx.strokeStyle = '#ffd45e'; ctx.lineWidth = Math.max(4, u * .2); ctx.strokeRect(x0 + 2, y0 + 2, W2 - 4, H2 - 4);
    for (let i = 0; i < 4; i++) if (!used.has(i)) { const q = seatPos(s, i, T), [x, y] = P2(q.x, q.y); drawSeatProp('bumper', x, y, q.car); drawSeatFront('bumper', x, y, q.car); }
    ctx.strokeStyle = 'rgba(200,200,220,.6)'; ctx.lineWidth = 2; for (const fx of [0, 1]) for (const fy of [0, 1]) { ctx.beginPath(); ctx.moveTo(x0 + 4 + fx * (W2 - 8), y0 + 4 + fy * (H2 - 8)); ctx.lineTo(x0 + 4 + fx * (W2 - 8), y0 - u * 1.4 + fy * (H2 - 8)); ctx.stroke(); }
  } else if (s.k === 'shooting') {
    const [x0, y0] = P2(s.cx - s.w / 2, s.cy - s.h / 2), W2 = s.w * u, H2 = s.h * u;
    ctx.fillStyle = '#8a5a3c'; ctx.fillRect(x0, y0 + H2 * .55, W2, H2 * .45);                  // counter (north side faces the promenade)
    ctx.fillStyle = '#f6e0b0'; ctx.fillRect(x0 + u * .2, y0 + H2 * .55, W2 - u * .4, u * .25);
    ctx.fillStyle = '#4a3a5c'; ctx.fillRect(x0, y0 - u * 1.4, W2, H2 * .55 + u * 1.4);             // back wall with the targets
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
      const x = x0 + ((i * 1.4 + T * (r ? -.9 : .9)) % (s.w)) * u, y = y0 - u * .9 + r * u * .9;
      ctx.fillStyle = r ? '#ffffff' : '#ffd45e'; ctx.beginPath(); ctx.arc(((x - x0) % W2 + W2) % W2 + x0, y, u * .22, 0, 7); ctx.fill();
      ctx.fillStyle = '#e0484f'; ctx.beginPath(); ctx.arc(((x - x0) % W2 + W2) % W2 + x0, y, u * .1, 0, 7); ctx.fill();
    }
    for (let i = 0; i < Math.ceil(s.w / .8); i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e0484f'; ctx.fillRect(x0 + i * u * .8, y0 - u * 1.9, u * .8, u * .5); }
  } else if (s.k === 'pool') {
    const [x0, y0] = P2(s.cx - s.w / 2, s.cy - s.h / 2);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x0 + u * .3, y0 + i * s.h * u / 4); ctx.lineTo(x0 + s.w * u - u * .3, y0 + i * s.h * u / 4); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.strokeStyle = '#d8dde8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0 + u * 1.2, y0 - u * .3); ctx.lineTo(x0 + u * 1.2, y0 + u * .8); ctx.moveTo(x0 + u * 1.7, y0 - u * .3); ctx.lineTo(x0 + u * 1.7, y0 + u * .8); ctx.stroke();
    ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = u * .16; ctx.beginPath(); ctx.arc(x0 + s.w * u - u * 1.5, y0 + s.h * u + u * .45, u * .3, 0, 7); ctx.stroke();
  }
  if (chImg) for (const i of npcs) drawRideNpc(s, i, X, Y, t);
  const ty = RIDE_IMG() && { carousel: 1, ferris: 1, coaster: 1, shooting: 1 }[s.k] ? b - { carousel: 12.4, ferris: 12.9, coaster: 10.6, shooting: 7.9 }[s.k] : s.top ? s.cy - s.h / 2 - (s.k === 'shooting' ? 2.6 : .9) : b - (s.k === 'ferris' ? 8.2 : s.k === 'carousel' ? 7.9 : s.k === 'coaster' ? 4.6 : .5);
  const [lx, ly] = P2(s.cx, ty); sign(`${s.icon} ${s.label}`, lx, ly, { size: TS * .3, bg: 'rgba(160,50,110,.92)' });
}
const npcPatients = {};
function npcPatient(b, s) {
  const key = b[1]; let n = npcPatients[key];
  if (!n) { const h = [...String(b[0])].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7); n = npcPatients[key] = { id: key, npc: 1, name: b[0], g: h % 2 ? 'f' : 'm', lk: { hair: ['brown', 'black', 'blonde', 'ginger'][h % 4], shirt: SHIRT_IDS[(h >> 3) % 4], pants: ['gray', 'jeans', 'brown'][(h >> 5) % 3] }, pose: 'hosp', dz: ['🤒'] }; }
  n.rx = n.x = s.x; n.ry = n.y = s.y; return n;
}
//#part jobstaff.js
// ------------------------------------------------------------------ panels
let panelOpenT = 0;
function openPanel(p) {
  if (me?.career === 'shaman' && (p.kind === 'staff' && STN(p.st)?.career !== 'fishing' || p.kind === 'player' && P.get(p.pid)?.npc)) {   // 🧿 nobody dares talk to a shaman
    const o = p.kind === 'player' ? P.get(p.pid) : STAFF_AT[p.st]; return toast(`😨 ${o?.short || o?.name || 'NPC'} ตัวสั่น ไม่กล้าคุยกับหมอผี...`, '🧿', false);
  }
  if (document.activeElement?.id === 'pFindQ') document.activeElement.blur();   // a new menu starts with an empty search
  if (p.kind === 'chat') p.sig = 'x';
  if (p.kind === 'player') { const o = P.get(p.pid); if (o && !o.npc) send({ t: 'info', id: p.pid }); }
  if (p.kind === 'achv' || p.kind === 'profile') send({ t: 'achsync' });   // unlock goals already reached (the server only checks when a number goes up)
  if (!panel) FX.play('open');
  const diffP = !panel || panel.kind !== p.kind || panel.st !== p.st; if (diffP) { TRYON = TRYX = null; tryPrev(); } panel = p; panelSig = ''; panelOpenT = performance.now(); if (diffP) { const b = $('#panelBody'); if (b) b.innerHTML = ''; } $('#panel').classList.remove('hidden'); $('#panel').classList.toggle('phMode', p.kind === 'phone'); $('#panel').classList.toggle('sp', SP_KINDS.has(p.kind)); $('#panel').classList.toggle('bagMode', p.kind === 'bag' && p.gtab !== 'wear'); $('#panel').classList.toggle('soc', !!p.soc); $('#panel').classList.toggle('bookMode', p.kind === 'lbook'); refreshPanel(true);
  if (p.kind === 'chat' && !TOUCH_UI) setTimeout(() => $('#chatIn')?.focus(), 50);   // phones: no keyboard until they tap the box (it would push the sheet up)
}
function closePanel() { if (panel) FX.play('close'); panel = null; TRYON = TRYX = null; tryPrev(); $('#panel').classList.add('hidden'); }
// 👗 fashion shop: try an outfit on your own in-world character (client-only, no server state). Tap again / buy / close to revert.
function tryOnToggle(id, root) {
  if (!G?.outfitDefs?.[id]) return;
  TRYON = (TRYON && TRYON.of === id) ? null : { of: id, dye: 0 };
  FX.play('click');
  (root || document).querySelectorAll('.look.trying').forEach(e => e.classList.remove('trying'));
  if (TRYON) { try { (root || document).querySelector(`canvas[data-try="${CSS.escape(id)}"]`)?.closest('.look')?.classList.add('trying'); } catch { }
    toast(`👗 กำลังลองชุด "${ofName(G.outfitDefs[id]) || id}" — ดูตัวอย่างด้านบน · แตะชุดเดิมเพื่อยกเลิก`, '👀');
  } else toast('↩️ เลิกลองชุด กลับไปชุดเดิม', '👚');
  tryPrev();
}
// 🚗🛋️ tap a car / paint colour / furniture picture: preview it with my character (client-only, like the outfit try-on)
function tryXToggle(x, c, root) {
  const same = TRYX && JSON.stringify(TRYX) === JSON.stringify(x); TRYON = null; TRYX = same ? null : x; FX.play('click');
  (root || document).querySelectorAll('.look.trying').forEach(e => e.classList.remove('trying'));
  if (TRYX) { c?.closest('.look')?.classList.add('trying'); toast('ดูตัวอย่างด้านบน · แตะรูปเดิมอีกครั้งเพื่อปิด', '👀'); }
  tryPrev();
}
function drawTryX(g, W, H, step) {
  const me0 = { ...(P.get(myId) || {}), id: -1, g: me.gender, lk: me.look || {}, ps: 0, pt: 0, whlT: 0, pose: '' };
  if (TRYX.car) {
    const v = G.shop.vehicles[TRYX.car], sp = vehSpr(TRYX.car, 'side'); if (!v || !sp) return;
    const T = Math.min(56, (W - 30) / (sp[2] / atlas.tile * (VEH_SCALE[TRYX.car] || 1)), (H - 70) / (sp[3] / atlas.tile * (VEH_SCALE[TRYX.car] || 1)));
    const oc = ctx, ot = TS; ctx = g; TS = T; VEH_HUE = TRYX.hue || 0;
    try { drawRide({ ...me0, veh: TRYX.car }, v, W / 2, H - 22 + (v.kind === 'heli' ? T * 1.2 : 0), T * 1.55 / CH_ATLAS.h, 'side', 'left'); } finally { ctx = oc; TS = ot; VEH_HUE = 0; }
  } else if (TRYX.furn) {
    const sp = atlas?.sprites?.[furnSpr(TRYX.furn)]; if (!sp) return;
    const wT = sp[2] / atlas.tile, hT = sp[3] / atlas.tile, T = Math.min(48, (W - 80) / wT, (H - 30) / Math.max(hT, 1.7)), fw = wT * T, fh = hT * T, fx = W - 14 - fw;
    g.imageSmoothingEnabled = false; g.drawImage(atlasImg, sp[0], sp[1], sp[2], sp[3], fx, H - 20 - fh, fw, fh);
    drawCharTo(g, me0, Math.min(fx - 22, W * .3), H - 20, T * 1.55 / CH_ATLAS.h, 'front', 0);
  }
}
// 👗 the shop sheet covers the in-world character, so show a floating live preview of my own character wearing the outfit being tried on
let tryPrevRAF = 0;
function tryPrev() {
  let el = document.getElementById('tryPrev');
  if (!(TRYON || TRYX) || !me) { if (el) el.remove(); if (tryPrevRAF) { cancelAnimationFrame(tryPrevRAF); tryPrevRAF = 0; } return; }
  if (!el) { el = document.createElement('canvas'); el.id = 'tryPrev'; document.body.appendChild(el); }
  const ew = TRYX ? 260 : 160, eh = TRYX ? 180 : 200; if (el.width !== ew || el.height !== eh) { el.width = ew; el.height = eh; }
  if (tryPrevRAF) { cancelAnimationFrame(tryPrevRAF); tryPrevRAF = 0; }
  const g = el.getContext('2d');
  (function draw(t) {
    if (!(TRYON || TRYX) || !me || !document.getElementById('tryPrev')) { tryPrevRAF = 0; return; }
    tryPrevRAF = requestAnimationFrame(draw);
    const W = el.width, H = el.height; g.clearRect(0, 0, W, H);
    const gr = g.createRadialGradient(W / 2, H * .55, 8, W / 2, H * .55, W * .6); gr.addColorStop(0, 'rgba(255,236,170,.6)'); gr.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const rw = TRYX ? W * .42 : 42;
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(W / 2, H - 18, rw, 10, 0, 0, 7); g.fill();
    g.fillStyle = '#e9c98a'; g.beginPath(); g.ellipse(W / 2, H - 21, rw - 3, 8, 0, 0, 7); g.fill(); g.strokeStyle = '#a9742f'; g.lineWidth = 2; g.stroke();
    if (!chImg || !CH_ATLAS) return;
    const step = Math.floor(t / 150) % 4, bob = Math.abs(Math.sin(t / 150 * Math.PI / 2)) * 1.5;
    if (TRYX) { if (atlasImg) drawTryX(g, W, H, step); return; }
    drawCharTo(g, { g: me.gender, lk: me.look || {}, of: TRYON.of }, W / 2, H - 22 - bob, 165 / CH_ATLAS.h, 'front', step);
  })(performance.now());
}
// phones: when the keyboard closes the browser can leave the whole page pushed up; put it back
addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement || document.activeElement === document.body) { if (scrollY || document.documentElement.scrollTop) scrollTo(0, 0); } }, 80));
// a finger on the panel (tap or scroll): hold redraws until it lifts, so taps are not lost and lists do not jump back
let panelTouchT = 0; let armed = null;   // the pricey button waiting for its confirming second tap
addEventListener('pointerdown', e => { if (e.target.closest?.('#panel')) panelTouchT = Infinity; }, true);
let panelLate = false;   // an update arrived while a finger was on the panel: draw it as soon as the finger lifts (it used to be dropped → stale shop cards)
addEventListener('click', e => { if (panelTouchT !== Infinity && e.target.closest?.('#panel')) { panelTouchT = performance.now() + 40; setTimeout(() => { if (panelLate && performance.now() >= panelTouchT) { panelLate = false; refreshPanel(); } }, 50); } });   // the tap's click already ran: show its result now, not 450 ms later (equip/buy felt slow)
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { if (panelTouchT === Infinity) { panelTouchT = performance.now() + 450; setTimeout(() => { if (panelLate && performance.now() >= panelTouchT) { panelLate = false; refreshPanel(); } }, 470); } }, true);
const scKey = e => e.id ? '#' + e.id : e.tagName + [...e.classList].map(c => '.' + CSS.escape(c)).join('');
function refreshPanel(force) {
  if (!panel || !me) return;
  if (panel.kind === 'lbook' && performance.now() < lbHoldT) { clearTimeout(lbLate); lbLate = setTimeout(() => refreshPanel(), lbHoldT - performance.now() + 30); return; }   // 📖 don't redraw under a cover / page that is still moving
  if (!force && performance.now() < panelTouchT) { panelLate = true; return; }
  panelLate = false;
  let html = ''; try { html = renderPanel(panel) || ''; } catch (e) { console.error('renderPanel', panel?.kind, e); html = '<div class="sub">⚠️ โหลดหน้านี้ไม่สำเร็จ ลองปิดแล้วเปิดใหม่อีกครั้ง</div>'; }
  if (panel.soc) html = socHead(panel.kind) + html.replace(/<h2>[\s\S]*?<\/h2>/, '');
  if (panel.st && me) html = html.replace('</h2>', `<small class="wal">🪙 ${money(me.money)}</small></h2>`);   // the HUD is covered on phones: show the wallet on the title
  const stf = panel.st && STAFF_AT[panel.st];
  if (stf) html = html.replace('</h2>', `</h2><div class="npcSay"><canvas class="npcFace" data-staff="${stf.id}" width="48" height="56"></canvas><div><b>${esc(stf.name)}</b>${esc(stf.line(me))}</div>${TTS_ON && FX.opts.voice ? `<button class="ttsBtn" data-tts="${esc(stf.line(me))}" data-who="${stf.id}" aria-label="ฟังเสียง">🔊</button>` : ''}</div>`);
  if (!force && html === panelSig) return;
  const ae = document.activeElement;
  if (!force && ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA') && $('#panelBody').contains(ae)) { if (panel.kind === 'chat') { const box = $('#chatMsgs'); if (box) box.innerHTML = chatHtml(); } return; }
  panelSig = html;
  const body = $('#panelBody'); const keep = ae && body.contains(ae) && ae.id ? { id: ae.id, v: ae.value, s: ae.selectionStart } : null;
  const scroll = body.parentElement.scrollTop;
  const keepSc = [...body.querySelectorAll('*')].filter(e => e.scrollTop > 0 || e.scrollLeft > 0).map(e => { const k = scKey(e); return [k, [...body.querySelectorAll(k)].indexOf(e), e.scrollTop, e.scrollLeft]; });
  const drafts = [...body.querySelectorAll('input[id]:not([type=checkbox]):not([type=range]):not(#pFindQ),textarea[id]')].filter(e => e.value).map(e => [e.id, e.value, e.defaultValue]);   // typed text survives a refresh (mobile keyboard closed = not focused)
  const dK = t => (t || '').replace(/[^\p{L}\p{M}\p{N}]/gu, ''), openD = [...body.querySelectorAll('details[open] > summary')].map(e => dK(e.textContent));   // emoji may turn into icons after drawing: compare letters only   // sections the player opened stay open (they used to snap shut on every refresh)
  body.innerHTML = html; bindPanel(body); panelFind(body);
  if (openD.length) for (const sm of body.querySelectorAll('details > summary')) if (openD.includes(dK(sm.textContent)) || openD.includes(dK(window.tr?.(sm.textContent.trim())))) sm.parentElement.open = true;
  body.parentElement.scrollTop = scroll;
  for (const [id, v, d0] of drafts) { const n = document.getElementById(id); if (n && (!n.value && (n.tagName === 'TEXTAREA' || n.type === 'text' || !n.type || n.type === 'search') || n.type === 'number' && v !== d0 && n.defaultValue === d0)) n.value = v; }   // a number the player changed (market qty/price) stays put while its default is the same
  for (const [k, i, t, l] of keepSc) { const e = body.querySelectorAll(k)[i]; if (e) { e.scrollTop = t; e.scrollLeft = l; } }
  if (keep) { const n = document.getElementById(keep.id); if (n) { n.value = keep.v; n.focus(); try { n.setSelectionRange(keep.s, keep.s); } catch { } } }
  if (panel.kind === 'tpass' && !keepSc.length) { const sc = body.querySelector('.vpScroll'), c = sc?.querySelector('.vpCol:not(.on)') || sc?.lastElementChild; if (c) sc.scrollLeft = c.offsetLeft - sc.offsetLeft - 60; }
  for (const id of ['chatMsgs', 'callMsgs']) { const cm = document.getElementById(id); if (cm) cm.scrollTop = cm.scrollHeight; }
}
// 🔍 long lists (bag, shops, ranks…): a search box on top that hides what does not match (display only, nothing sent)
const PF_SEL = '.bagSlots .bslot:not(.empty), .list > .item, .looks > .look';
function panelFind(body) {
  if (!panel || panel.kind === 'phone' || panel.kind === 'chat' || body.querySelector('#bagSrch')) return;   // the bag has its own search box
  const all = [...body.querySelectorAll(PF_SEL)];
  if (all.length < 12) return;
  const top = [...body.children].find(c => c.contains(all[0])); if (!top) return;
  const w = document.createElement('div'); w.className = 'pFind';
  w.innerHTML = '<input id="pFindQ" type="search" placeholder="🔍 ค้นหาชื่อ..." autocomplete="off" enterkeyhint="search"><span class="pfN"></span>';
  top.before(w);
  const inp = w.firstChild, n = w.lastChild;
  const run = () => {
    const q = (panel._q = inp.value).trim().toLowerCase(); let hit = 0;
    for (const e of all) { const ok = !q || e.textContent.toLowerCase().includes(q); e.classList.toggle('pfHide', !ok); if (ok) hit++; }
    body.querySelectorAll('.bagSlots .bslot.empty').forEach(e => e.classList.toggle('pfHide', !!q));
    n.textContent = q ? (hit ? `เจอ ${hit}` : 'ไม่เจอ') : '';
  };
  inp.value = panel._q || ''; inp.oninput = run; run();
}
function bindStocks(root) {
  const qi = root.querySelector('#skQty');   // the typed amount is kept in the panel state, so a refresh (price tick, money change) no longer snaps it back
  if (qi) qi.oninput = () => { if (panel) panel.skq = qi.value; const c = root.querySelector('#skCost'), q = Math.floor(+qi.value || 0); if (c && q > 0) c.innerHTML = skCostTxt(q, +qi.dataset.price); };
  root.querySelectorAll('canvas[data-spark]').forEach(drawSpark);
  root.querySelectorAll('canvas[data-chart]').forEach(c => { drawStockChart(c); const hv = e => { const r = c.getBoundingClientRect(); drawStockChart(c, e.clientX - r.left); }; c.onpointermove = hv; c.onpointerdown = hv; c.onpointerleave = () => drawStockChart(c); });
}
function zoomPic(src) {   // a player's photo, big
  document.querySelector('.howTo')?.remove();
  const d = document.createElement('div'); d.className = 'howTo'; d.innerHTML = `<div class="howCard" style="text-align:center"><img src="${src}" alt="" style="display:block;width:min(78vw,420px);max-height:62vh;object-fit:contain;border-radius:14px;margin:0 auto 10px;background:#e9d4ad"><button type="button" class="primary">ปิด</button></div>`;
  d.onclick = () => d.remove(); document.body.appendChild(d);
}
// LifeBook: the town's blue social app — ideas (and bug reports), friends and jobs in one place
const lbUnread = () => (me?.lbn || []).filter(x => x.t > (me.lbnSeen || 0)).length;
function friendSeenTxt(t) {
  if (!t || !Number.isFinite(t)) return 'ออฟไลน์';
  const m = Math.max(0, Math.floor((Date.now() + (clockOff || 0) - t) / 60e3));
  if (m < 1) return 'ออฟไลน์ · เมื่อกี้';
  if (m < 60) return `ออฟไลน์ · ${m} นาทีที่แล้ว`;
  const h = Math.floor(m / 60);
  if (h < 24) return `ออฟไลน์ · ${h} ชม.ที่แล้ว`;
  return `ออฟไลน์ · ${Math.floor(h / 24)} วันที่แล้ว`;
}
function lbNotiHtml() {
  const L = me.lbn || [], seen = me.lbnSeen || 0, ago = t => { const m = Math.max(0, Math.round((Date.now() + clockOff - t) / 60e3)); return m < 1 ? 'เมื่อกี้' : m < 60 ? `${m} นาทีที่แล้ว` : m < 1440 ? `${Math.floor(m / 60)} ชม.ที่แล้ว` : `${Math.floor(m / 1440)} วันที่แล้ว`; };
  return `<h2>🔔 แจ้งเตือน</h2>${pushState() !== 'on' ? `<div class="jobbox">📲 อยากรู้ทันทีแม้ไม่ได้เปิดเกม? ${B('🔔 เปิดแจ้งเตือนบนมือถือ', { fn: 'pushOn' }, 'primary')}</div>` : ''}${L.length ? `<div class="list">${L.map(x => `<div class="item lbN ${x.t > seen ? 'new' : ''}"><div class="em">${x.ic}</div><div class="nm" style="font-weight:400">${esc(x.text)}<small>${ago(x.t)}</small></div></div>`).join('')}</div>` : '<div class="sub">ยังไม่มีแจ้งเตือน · มีคนถูกใจ/คอมเมนต์โพสต์ เพื่อนโพสต์ใหม่ หรือมีคนซื้อของที่คุณวางขาย จะเด้งมาที่นี่</div>'}`;
}
function socHead(k) {
  const t = (l, kk, on) => `<button class="${on ? 'on' : ''}" data-m='{"fn":"social","k":"${kk}"}'>${l}</button>`;
  const sub = k === 'ideas' || k === 'bug' || k === 'gidea' || k === 'grev' ? `<div class="socSub">${t('📰 ฟีด', 'ideas', k === 'ideas')}${t('💡 เสนอไอเดีย', 'gidea', k === 'gidea')}${t('⭐ รีวิวเกม', 'grev', k === 'grev')}<button data-m='{"fn":"fbGroup"}'>👥 กลุ่มเฟสบุ๊ค</button></div>` : '';
  const grp = k === 'career' ? `<div class="fbGrp"><b>💼 กลุ่มหางาน Lifetown</b><small>🌐 กลุ่มสาธารณะ · เลือกอาชีพที่ใช่ แล้วไปสมัครที่สถานที่ทำงานได้เลย</small></div>` : '';
  return `<div class="socHead"><b>lifebook</b><small>โซเชียลของ Lifetown</small></div><div class="socTabs">${t('🏠 ฟีด', 'ideas', k === 'ideas' || k === 'bug' || k === 'gidea' || k === 'grev')}${t('👥 เพื่อน', 'friends', k === 'friends')}${t('💼 กลุ่มหางาน', 'career', k === 'career')}${t(`🔔 แจ้งเตือน${lbUnread() ? ` <em class="lbB">${lbUnread()}</em>` : ''}`, 'noti', k === 'noti')}</div>${sub}${grp}`;
}
const fbInfo = new Map();   // 📘 lifebook profile cards by post id
const DETX = new Set();   // 🕵️ suspects crossed out on the case board (this device only)
const drawOfCv = c => whenChars(function draw() {   // an outfit preview canvas (data-of = outfit id, data-og = gender)
    const sh = OUTFIT_SHEET[c.dataset.of], fs = sh && (c.dataset.og || me.gender) === 'f' && CH_ATLAS.rows[`f${sh}:down0`] !== undefined ? 'f' + sh : sh;
    if (fs && !chSrc(fs + ':down0')) { if (c.isConnected) setTimeout(draw, 300); return; }   // its outfit sheet is still loading: draw it once it is there
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); drawCharTo(g, { g: c.dataset.og || me.gender, lk: c.dataset.og ? {} : me.look || {}, of: c.dataset.of }, 36, 92, 86 / CH_ATLAS.h, 'front', 0);
  });
function bindPanel(root) {
  // 🛍️ a list of things to buy shows as a grid of cards (mail, contacts and other lists stay as rows)
  root.querySelectorAll('.list').forEach(l => { const its = [...l.children].filter(c => c.classList.contains('item'));
    if (its.length >= 2 && its.every(it => [...it.querySelectorAll('button')].some(b => /"a":"(buy|rod)"/.test(b.dataset.m || '')))) l.classList.add('shop'); });
  // 🛒 shop grids (farm-sim style): tap a card to pick it, then buy from the bar at the bottom with − / + quantity
  root.querySelectorAll('.list.shop').forEach(l => {
    const its = [...l.children].filter(c => c.classList.contains('item')), mOf = b => { try { return JSON.parse(b.dataset.m); } catch { return {}; } };
    const keyOf = (it, i) => { const b = it.querySelector('[data-m]'), m = b ? mOf(b) : {}; return String(m.item ?? m.id ?? m.k ?? i); };
    l.classList.add('picker'); let sel = null;
    its.forEach((it, i) => { const b0 = it.querySelector('[data-m]'); if (!b0) return; const k = keyOf(it, i);
      const tag = document.createElement('div'); tag.className = 'pTag'; tag.textContent = b0.textContent.trim(); it.append(tag); if (b0.disabled) it.classList.add('no');
      if (panel?.pick === k) { sel = it; it.classList.add('sel'); }
      it.onclick = () => { if (!panel || panel.pick === k) return; FX.play('click'); panel.pick = k; panel.pq = 1; refreshPanel(true); }; });
    const dock = document.createElement('div'); dock.className = 'pDock';
    if (!sel) { dock.classList.add('hint'); dock.innerHTML = '<div class="pHint">👆 แตะสินค้าเพื่อดูรายละเอียดและซื้อ</div>'; l.after(dock); return; }
    const q = clamp(panel.pq || 1, 1, 10), bs = [...sel.querySelectorAll('[data-m]')].map(b => [b, mOf(b)]);
    const hasQ = bs.some(([, m]) => m.qty !== undefined), acts = bs.filter(([, m]) => !(m.qty > 1 && bs.some(([, o]) => o.a === m.a && o.qty === 1)));
    const nm = sel.querySelector('.nm');
    dock.innerHTML = `<div class="pInfo"><div class="em">${sel.querySelector('.em')?.innerHTML || ''}</div><div class="nm">${nm ? nm.innerHTML : ''}</div></div>`
      + (hasQ ? `<div class="pQty"><button data-pq="-1"${q <= 1 ? ' disabled' : ''}>−</button><b>${q}</b><button data-pq="1"${q >= 10 ? ' disabled' : ''}>+</button></div>` : '') + '<div class="pActs"></div>';
    for (const [b, m] of acts) { const c = b.cloneNode(true); c.className = (b.className + ' pAct').trim();
      if (m.qty !== undefined) { m.qty = q; c.dataset.m = JSON.stringify(m); const mm = /([\d,]+)\s?LC/.exec(b.textContent);
        if (mm) { const tot = +mm[1].replace(/,/g, '') * q, bare = /^[\d,]+\s?LC$/.test(b.textContent.trim());
          c.innerHTML = bare ? `🛒 ซื้อ${q > 1 ? ` ×${q}` : ''} · ${money(tot)}` : b.innerHTML.replace(mm[0], q > 1 ? `×${q} · ${money(tot)}` : mm[0]); if (q > 1) c.disabled = tot > me.money; } else if (q > 1) c.innerHTML += ` ×${q}`; }
      dock.querySelector('.pActs').append(c); }
    dock.querySelectorAll('[data-pq]').forEach(x => x.onclick = () => { panel.pq = clamp(q + +x.dataset.pq, 1, 10); FX.play('click'); refreshPanel(true); });
    l.after(dock);
  });
  bindStocks(root); bindWall(root); bindPay(root);
  { const vr = root.querySelector('#volRange'); if (vr) vr.oninput = () => { const p = Math.max(0, Math.min(100, +vr.value || 0)); FX.setOpt('vol', p / 100); const l = root.querySelector('#volLbl'); if (l) l.textContent = p + '%'; }; }
  // 📜 a long description under a place's title folds to 2 lines; tap to read it all (stays open while this menu is open)
  if (panel?.st) { const d = root.querySelector('h2 ~ .sub'); if (d && d.scrollHeight > parseFloat(getComputedStyle(d).lineHeight) * (innerWidth > innerHeight && innerHeight <= 520 ? 1.6 : 2.6)) {
    const more = document.createElement('span'); more.className = 'subMore'; d.classList.add('fold'); d.after(more);
    const show = () => { d.classList.toggle('open', !!panel?.subOpen); more.textContent = panel?.subOpen ? 'ย่อ ▴' : 'อ่านต่อ ▾'; };
    d.onclick = more.onclick = () => { if (panel) { panel.subOpen = !panel.subOpen; show(); } }; show(); } }
  root.querySelectorAll('[data-detx]').forEach(b => b.onclick = () => { const i = +b.dataset.detx; DETX.has(i) ? DETX.delete(i) : DETX.add(i); FX.play('click'); refreshPanel(); });
  root.querySelectorAll('[data-detnav]').forEach(b => b.onclick = () => { const [x, y] = b.dataset.detnav.split(',').map(Number); closePanel(); guide = { x, y, area: 'town', label: b.dataset.label, mis: 1 }; autoNav = false; paintNav(); toast(`นำทางไป ${b.dataset.label} — เดินตามลูกศร`, '📍', false); });
  root.querySelectorAll('[data-detacc]').forEach(b => b.onclick = () => { const q = me.case?.sus[+b.dataset.detacc]; if (q) popup(`👉 ชี้ตัว <b>${esc(q.name)}</b> เป็นคนร้าย?<br><small>ถ้าผิด คนร้ายตัวจริงจะหนีไป</small>`, [['👉 ชี้ตัวเลย', 'warn', () => { DETX.clear(); closePanel(); send({ t: 'det', op: 'accuse', i: +b.dataset.detacc }); }], ['ยังก่อน', 'good', () => { }]], 15000); });
  root.querySelectorAll('img.phZoom').forEach(i => { i.style.cursor = 'zoom-in'; i.onclick = () => zoomPic(i.src); });
  { const ti = root.querySelector('#tipIn'); if (ti) ti.oninput = () => { if (panel) panel.tip = Math.max(0, Math.min(500, Math.floor(+ti.value) || 0)); }; }   // keep the tip through panel redraws
  if (root.closest?.('#panel.sp') || $('#panel')?.classList.contains('sp')) root.querySelectorAll('.setRow button, .srow button').forEach(b => { const t = b.textContent.trim(); if (!/^(เปิด|ปิด)(อยู่)?$/.test(t)) return; b.classList.add('tgl'); b.classList.toggle('on', t.startsWith('เปิด')); b.textContent = t.startsWith('เปิด') ? 'เปิด' : 'ปิด'; });   // ⚙️ on/off buttons become switches
  root.querySelectorAll('[data-m]').forEach(b => { b.onpointerdown = () => { b.classList.add('tap'); setTimeout(() => b.classList.remove('tap'), 260); }; });   // pressed look at once, before the server answers
  root.querySelectorAll('.look:not(.dcard)').forEach(c => {         // shop cards: a tap anywhere on the card presses its only button (the buttons are small on phones)
    const bs = [...c.querySelectorAll('[data-m]')]; if (bs.length !== 1 || bs[0].disabled) return;
    c.style.cursor = 'pointer'; c.onclick = e => { if (!e.target.closest('[data-m]')) bs[0].click(); };
  });
  // 💸 pricey buttons (10,000 LC+ or 💎50+; 💎 is a pixel-icon span, read its aria-label) need a second tap: a tap at the end of a scroll bought a 250,000 LC outfit by mistake
  const bigCost = b => { const t = [...b.childNodes].map(n => n.nodeType === 3 ? n.nodeValue : n.getAttribute?.('aria-label') || n.textContent).join(''); if (/ขาย|ถอน|รับ|ฝาก/.test(t)) return 0; const mm = /([\d,]+)\s?LC/.exec(t), mg = /💎\s?([\d,]+)/.exec(t); return mm && +mm[1].replace(/,/g, '') >= 10000 || mg && +mg[1].replace(/,/g, '') >= 50; };
  root.querySelectorAll('[data-m]').forEach(b => { if (armed && armed.m === b.dataset.m && Date.now() < armed.until) { b.dataset.lbl = b.innerHTML; b.innerHTML = '✅ แตะอีกครั้งเพื่อซื้อ'; } });
  root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    if (performance.now() - panelOpenT < 300 || Date.now() - hamDragged < 400) return;   // (or the tap that ended an icon drag)      // the tap that opened this panel must not also press a button in it
    if (bigCost(b) || b.dataset.lbl) {
      if (!(armed && armed.m === b.dataset.m && Date.now() < armed.until)) {
        armed = { m: b.dataset.m, until: Date.now() + 4000 }; FX.play('click');
        root.querySelectorAll('[data-lbl]').forEach(o => { o.innerHTML = o.dataset.lbl; delete o.dataset.lbl; });
        b.dataset.lbl = b.innerHTML; b.innerHTML = '✅ แตะอีกครั้งเพื่อซื้อ';
        setTimeout(() => { if (b.dataset.lbl && (!armed || armed.m !== b.dataset.m || Date.now() >= armed.until)) { b.innerHTML = b.dataset.lbl; delete b.dataset.lbl; } }, 4100);
        return;
      }
      armed = null;
    }
    FX.play('click');
    const m = JSON.parse(b.dataset.m);
    if (m.fn) return FN[m.fn](m, root);
    if (m.t === 'act' && m.a === 'outfit' || m.t === 'vpaint') { TRYON = TRYX = null; tryPrev(); }   // 👗 bought / wore it: show the real outfit, not the try-on
    send(m);
  });
  if (root.querySelector('.bagSlots')) bagDrag(root);
  const gs = root.querySelector('#godSpd');
  if (gs) { gs.oninput = () => { $('#godSpdV').textContent = (+gs.value).toFixed(1); }; gs.onchange = () => send({ t: 'god', op: 'speed', v: +gs.value }); }
  const f = root.querySelector('#chatForm'); if (f) f.onsubmit = e => { e.preventDefault(); const i = $('#chatIn'); if (!i.value.trim()) return; const ch = chatTab === 'all' ? 'world' : chatTab; if (!worldOk(ch)) return; send({ t: 'chat', text: i.value, ch }); i.value = ''; };
  const cf = root.querySelector('#callForm'); if (cf) cf.onsubmit = e => { e.preventDefault(); const i = $('#callIn'); if (i.value.trim()) send({ t: 'call_msg', text: i.value }); i.value = ''; };
  root.querySelectorAll('[data-staff]').forEach(c => whenChars(() => {
    const n = STAFF.find(x => x.id === c.dataset.staff) || STAFF.find(x => x.career === c.dataset.staff); if (!n) return;
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); drawCharTo(g, n, 24, 98, 100 / CH_ATLAS.h, 'front', 0);
  }));
  root.querySelectorAll('[data-look]').forEach(c => whenChars(() => {
    const [cat, id] = c.dataset.look.split(':'), lk = { ...(me.look || {}), [cat]: id }, g = c.getContext('2d');
    drawCharTo(g, { g: me.gender, lk }, 36, 92, 86 / CH_ATLAS.h, 'front', 0);
  }));
  bindSpr(root);
  root.querySelectorAll('[data-pet]').forEach(c => { const draw = () => { if (!PET_AT || !petGet()) return setTimeout(draw, 300); drawPetIcon(c, c.dataset.pet); }; draw(); });
  if (root.querySelector('canvas[data-pp]')) ppStart();
  root.querySelectorAll('[data-show]').forEach(c => drawShow(c));
  root.querySelectorAll('[data-lk]').forEach(c => { const draw = () => { if (!lkImgReady()) { lkLoad(); if (c.isConnected) setTimeout(draw, 300); return; } const s = LKJ.sprites[c.dataset.lk], g = c.getContext('2d'), k = Math.min(c.width / s[2], c.height / s[3]); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); g.drawImage(LKIMG, s[0], s[1], s[2], s[3], (c.width - s[2] * k) / 2, (c.height - s[3] * k) / 2, s[2] * k, s[3] * k); }; draw(); });
  root.querySelectorAll('[data-of]').forEach(drawOfCv);
  root.querySelectorAll('canvas[data-trycar],canvas[data-tryfurn]').forEach(c => { c.style.cursor = 'pointer'; c.onclick = () => tryXToggle(c.dataset.trycar ? { car: c.dataset.trycar, hue: +c.dataset.hue || 0 } : { furn: c.dataset.tryfurn }, c, root); });   // 🚗🛋️ tap to preview
  root.querySelectorAll('canvas[data-try]').forEach(c => { c.style.cursor = 'pointer'; c.onclick = () => tryOnToggle(c.dataset.try, root); });   // 👗 tap an outfit to try it on your own character
  const ms = root.querySelector('#mSearch'); if (ms) ms.oninput = () => { panel.q = ms.value; refreshPanel(true); }; const mq = root.querySelector('#mqIn'); if (mq) mq.oninput = () => { panel.mq = mq.value; refreshPanel(true); };
}
//#part fair.js
//#part loykrathong.js
//#part loginevent.js
// ---- login screen: townsfolk to meet, falling petals, live online count
function buildCast() {
  const box = document.getElementById('heroCast'); if (!box || !FACES) return;
  const cast = [['office_f', 'นภา', 'napa'], ['fisher_m', 'น้าเล็ก', 'lek'], ['doctor_f', 'หมอแพร', 'prae'], ['chef_m', 'เชฟหมี', 'mee'], ['mprang_happy', 'มะปราง', 'mprang'], ['rider_m', 'พี่ต่อ', 'tor'], ['farmer_f', 'ข้าวหอม', 'khaohom'], ['police_f', 'ดาบสมศรี', 'somsri']], n = Object.keys(FACES.faces).length, px = innerWidth <= 860 ? 42 : 58;
  box.innerHTML = cast.map(([f, nm, k]) => { const st = faceStyle(f, px); return PICS_ORDER.includes(k) ? `<div class="cm">${dlgFace('pic:' + k, null, px)}${nm}</div>` : st ? `<div class="cm"><i class="qface" style="${st}"></i>${nm}</div>` : ''; }).join('');
}
(function loginFx() {
  const cv = document.getElementById('petals'), login = document.getElementById('login'); if (!cv || !login) return;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  leafLoop(cv, () => !login.classList.contains('hidden') && login.isConnected && getComputedStyle(login).display !== 'none');
  const online = () => fetch('/api/status').then(r => r.json()).then(j => { for (const id of ['heroOnline', 'promoOnline']) { const e = document.getElementById(id); if (e) e.innerHTML = j.online > 0 ? `<i></i>ตอนนี้มีคนออนไลน์ ${j.online} คน` : '<i></i>🌸 เมืองกำลังรอคุณอยู่'; } }).catch(() => { });
  online(); setInterval(() => { if (!login.classList.contains('hidden')) online(); }, 20000);
})();
fetch('assets/portraits.json?v=6').then(r => r.json()).then(j => { FACES = j; buildCast(); }).catch(() => { });
fetch('assets/anime.json?v=2').then(r => r.json()).then(j => { ANI = j; buildCast(); }).catch(() => { });
const faceHtml = (type, px = 46, alt) => { const g = QUEST_GIVER[type], pk = picOf(g?.name); if (pk) return dlgFace('pic:' + pk, null, px); const st = faceStyle(alt || g?.f, px) || faceStyle(g?.f, px); return st ? `<i class="qface" style="${st}"></i>` : ''; };
function questPop(type, title, line, reward) {
  const g = QUEST_GIVER[type]; if (!g || !FACES) return;
  document.querySelector('.questPop')?.remove();
  const d = document.createElement('div'); d.className = 'questPop';
  d.innerHTML = `${faceHtml(type, 64, g.thxF)}<div><b>${esc(g.name)}</b><span>“${esc(line)}”</span><small>${esc(title)} · <b style="color:var(--acc)">+${money(reward)}</b></small></div>`;
  document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 3800); setTimeout(() => d.remove(), 4400);
}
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
// cast shadows: every standing sprite is drawn once as a black silhouette, sheared along the sun direction
// (one small silhouette per sprite, made when first needed: a black copy of the whole atlas was +47 MB on phones, +188 MB on PC)
let silMap = new WeakMap(), shadowBuf = null;
function silOf(s) {
  let c = silMap.get(s); if (c || !atlasImg) return c || null;
  c = document.createElement('canvas'); c.width = Math.max(1, Math.round(s[2])); c.height = Math.max(1, Math.round(s[3]));
  const g = c.getContext('2d'); g.drawImage(atlasImg, s[0], s[1], s[2], s[3], 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1e1650'; g.fillRect(0, 0, c.width, c.height);   // cool deep indigo, not black
  silMap.set(s, c); return c;
}
// back from another app: phones may have thrown away the canvases (black screen) or left a dead connection; rebuild both
function gfxRecover() {
  PCACHE.clear();   // (ground.js pass tiles: the phone may have dropped their pixels too)
  HQ_TINT.clear(); TINT.clear(); chCache.clear(); glowCache.clear(); signCache.clear(); TXT.clear(); if (G?.areas) buildMini(); DYE = new WeakMap(); gCache.clear(); gLast.clear(); silMap = new WeakMap(); shadeMap = new WeakMap(); WCV = null; shadowBuf = null; bakeBuf = null; skyCv = null; skyKey = ''; lightImgs.clear();
  cv.width = 0; resize();
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (Date.now() - hiddenAt > 1500) gfxRecover();
  if (ws && ws.readyState === 1 && Date.now() - lastMsgT > 6000) { try { ws.close(); } catch { } }   // a socket that went quiet in the background: reconnect
  else if (wantLogin && (!ws || ws.readyState !== 1)) connect();   // closed, or stuck dialling while the phone slept
});
addEventListener('pagehide', () => { try { ws?.close(); } catch { } });   // tab / app closed: leave the map right away
addEventListener('pageshow', e => { if (e.persisted) { gfxRecover(); if (wantLogin && (!ws || ws.readyState > 1)) connect(); } });
cv.addEventListener('contextrestored', gfxRecover);
const FLAT = /^(f_rug|flowerbed|fl_|g_|pond|grass_tuft|manhole|puddle|tuft)/;
const GROUND_PROP = /^(manhole|puddle|tuft|grass_tuft|rp_mud|w_lotus2?|w_krathong|w_lantern)$/;
function drawCastShadows(ents, X, Y, night) {
  if (!atlasImg) return;
  const day = 1 - night / 0.55; if (day < 0.05) return;
  const h = hourNow(), off = clamp((h - 12) / 6, -1.2, 1.2);
  const k = 0.45 - off * 0.75, d = 0.32 + Math.abs(off) * 0.28;      // morning: long shadows to the right; evening: to the left
  const W = Math.ceil(VW * DPR), H = Math.ceil(VH * DPR);
  if (!shadowBuf) shadowBuf = document.createElement('canvas');
  if (shadowBuf.width !== W || shadowBuf.height !== H) { shadowBuf.width = W; shadowBuf.height = H; }
  const g = shadowBuf.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
  const one = (name, cx, by, scale = 1) => {
    const s = atlas.sprites[name]; if (!s || FLAT.test(name)) return;
    const w = s[2] / atlas.tile * TS * scale, hh = s[3] / atlas.tile * TS * scale;
    if (hh < TS * .7) return;
    const ox = (cx * TS + X) * DPR, oy = (by * TS + Y) * DPR;
    g.setTransform(DPR, 0, -k * DPR, -d * DPR, ox, oy);
    { const sa = silOf(s); if (sa) g.drawImage(sa, -w / 2, -hh, w, hh); }   // the sprite's top is sheared down and sideways, away from its base
  };
  for (const [, kind, e] of ents) {   // buildings, trees and props are baked into the ground (groundChunk)
    if (kind === 5) { const [n, sc] = carSprite(e); one(n, e.x, e.y + halfY(e), sc); }
    else if (kind === 4 && e.rx != null) {          // people: a body-shaped blob
      g.setTransform(DPR, 0, -k * DPR, -d * DPR, ((e.rx) * TS + X) * DPR, ((e.ry + .32) * TS + Y) * DPR);
      g.fillStyle = '#000'; g.beginPath(); g.ellipse(0, -TS * .55, TS * .2, TS * .55, 0, 0, 7); g.fill();
    }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.26 * day; ctx.drawImage(shadowBuf, 0, 0); ctx.restore();
}
// 🌅 the sky over the town as ONE picture: warm sunlight from the top-left (golden at dawn/dusk), the soft vignette, the
// dusk/dawn glow, the moonlit night vignette and the night darkness. These were 4-5 screen-size gradients redrawn every
// frame (the slowest thing on phones); now they are painted together at screen size and copied 1:1 (stretching a small
// picture was slow on weak phones), and only painted again when what they show changes by a visible step (~2.5%).
// Layering them first gives the same colours.
let skyCv = null, skyKey = '';
function skyLayer(night, dark, rain) {
  const h = hourNow(), W = Math.ceil(VW * DPR), H = Math.ceil(VH * DPR), q = v => Math.round(v * 40);
  const day = 1 - night / 0.55, gold = clamp(Math.abs(h - 12) / 6, 0, 1);
  const dusk = clamp(1 - Math.abs(h - 18) / 1.6, 0, 1), dawn = clamp(1 - Math.abs(h - 6.2) / 1.3, 0, 1);
  const gold2 = rain || FX_LOW ? 0 : clamp(1 - Math.abs(h - 16.9) / 1.5, 0, 1);   // 🌇 golden hour (15.4-18.4)
  // 🌫️ low fog late at night / before dawn / in rain (drawn once into this cached picture, not every frame)
  const fog = FX_LOW ? 0 : rain ? .7 : 0;   // (the late-night fog made the town look hazy/washed out: rain only now, 10 Dec)
  const key = [W, H, rain ? 1 : 0, q(day), q(gold), q(dusk), q(dawn), q(night), q(dark), q(fog), q(gold2), h < 12 ? 1 : 0].join();
  if (key === skyKey && skyCv) return skyCv;
  skyKey = key; if (!skyCv) skyCv = document.createElement('canvas');
  if (skyCv.width !== W || skyCv.height !== H) { skyCv.width = W; skyCv.height = H; }
  const g = skyCv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (day >= 0.05) {
    const warm = g.createLinearGradient(0, 0, VW, VH);
    warm.addColorStop(0, `rgba(255,${226 - gold * 40},${150 - gold * 60},${(.16 + gold * .14) * day})`);
    warm.addColorStop(.55, 'rgba(255,220,150,0)');
    warm.addColorStop(1, `rgba(60,30,80,${.12 * day})`);
    g.fillStyle = warm; g.fillRect(0, 0, VW, VH);
    const v = g.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .35, VW / 2, VH / 2, Math.hypot(VW, VH) * .62);
    v.addColorStop(0, 'rgba(20,10,0,0)'); v.addColorStop(1, `rgba(20,10,0,${.32 * day + .1})`);
    g.fillStyle = v; g.fillRect(0, 0, VW, VH);
  }
  // dusk (16.5-19.5) glows orange-pink along the horizon; dawn (5-7.5) is peach and cool
  if ((dusk > .02 || dawn > .02) && !rain) {
    const gr = g.createLinearGradient(0, 0, 0, VH), a = Math.max(dusk, dawn);
    if (dusk >= dawn) { gr.addColorStop(0, `rgba(120,60,150,${.28 * a})`); gr.addColorStop(.55, `rgba(255,120,80,${.20 * a})`); gr.addColorStop(1, `rgba(255,170,90,${.36 * a})`); }
    else { gr.addColorStop(0, `rgba(255,170,150,${.14 * a})`); gr.addColorStop(.6, `rgba(255,214,170,${.10 * a})`); gr.addColorStop(1, `rgba(120,150,210,${.16 * a})`); }
    g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
  }
  // deep night: cool moonlight vignette so the middle of the screen stays readable
  if (night > .25) { const k = (night - .25) / .3, v = g.createRadialGradient(VW / 2, VH * .55, Math.min(VW, VH) * .25, VW / 2, VH * .55, Math.hypot(VW, VH) * .6); v.addColorStop(0, 'rgba(60,90,180,0)'); v.addColorStop(1, `rgba(4,8,30,${.32 * k})`); g.fillStyle = v; g.fillRect(0, 0, VW, VH); }
  if (dark > 0.01) { g.fillStyle = `rgba(8,12,48,${dark})`; g.fillRect(0, 0, VW, VH); }
  // 🎨 one palette for the whole town: warm light from above, cool shade below, laid over everything (buildings drawn in
  // different colours sit together). Part of this cached picture: free per frame (a soft-light pass cost ~25% more drawing)
  if (!FX_LOW && day > .05) { const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, `rgba(255,190,130,${.09 * day})`); gr.addColorStop(.55, 'rgba(210,170,200,0)'); gr.addColorStop(1, `rgba(110,120,210,${.1 * day})`); g.fillStyle = gr; g.fillRect(0, 0, VW, VH); }
  // ☀️ sun glow: a warm light leak from the sun's side of the sky (same side as the shadows' lean: morning left, afternoon right)
  if (!rain && !FX_LOW && day > .3) { const sx = h < 12 ? 0 : VW, r = Math.hypot(VW, VH) * .7, gr = g.createRadialGradient(sx, 0, 0, sx, 0, r); gr.addColorStop(0, `rgba(255,236,190,${.28 * day})`); gr.addColorStop(.35, `rgba(255,214,150,${.1 * day})`); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.globalCompositeOperation = 'screen'; g.fillStyle = gr; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'source-over'; }
  // 🌇 golden hour: low warm light pouring in from the sun's side (right, the afternoon side), honey tint over the town
  if (gold2 > .02) { const gr = g.createLinearGradient(VW, VH * .2, 0, VH * .8); gr.addColorStop(0, `rgba(255,190,90,${.34 * gold2})`); gr.addColorStop(.5, `rgba(255,160,80,${.1 * gold2})`); gr.addColorStop(1, 'rgba(255,150,80,0)'); g.globalCompositeOperation = 'screen'; g.fillStyle = gr; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(255,165,60,${.08 * gold2})`; g.fillRect(0, 0, VW, VH); }
  // 🌧️ rain grade: cool teal over everything, a bit greyer at the top (wet sky), cleaner at the bottom
  if (rain && !FX_LOW) { const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, 'rgba(70,110,130,.22)'); gr.addColorStop(1, 'rgba(20,90,110,.12)'); g.fillStyle = gr; g.fillRect(0, 0, VW, VH); }
  if (fog > .02) { const gr = g.createLinearGradient(0, VH * .45, 0, VH); gr.addColorStop(0, 'rgba(200,210,225,0)'); gr.addColorStop(.6, `rgba(190,200,220,${.05 * fog})`); gr.addColorStop(1, `rgba(195,205,225,${.13 * fog})`); g.fillStyle = gr; g.fillRect(0, VH * .45, VW, VH * .55); }
  return skyCv;
}
function drawSky(night, dark, rain) {
  const c = skyLayer(night, dark, rain);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, 0, 0);
  ctx.restore();
}
// slow light shafts in the daytime (a few thin shapes, drawn live: they drift)
function drawShafts(t, night) {
  const day = 1 - night / 0.55; if (day < 0.05 || FX_LOW) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const ph = t / 9000;
  for (let i = 0; i < 4; i++) {
    const x = ((i * .31 + ph * .05) % 1.2 - .1) * VW * 1.3, w = VW * (.06 + .04 * Math.sin(ph + i * 2));
    const a = (.035 + .02 * Math.sin(ph * 2 + i)) * day;
    ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = '#ffe2a8';
    ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + w, -10); ctx.lineTo(x + w + VH * .9, VH + 10); ctx.lineTo(x + VH * .9, VH + 10); ctx.fill();
  }
  ctx.restore();
}
// 💡 soft glows painted once per colour and size (in screen pixels) and copied 1:1: a lamp, a lit window or a firefly is
// one plain copy instead of a new gradient every frame. Stops are [position, alpha (brightest = 1), colour if not the main one].
const lightImgs = new Map();
function glowImg(rgb, rx, ry = rx, stops = [[0, 1], [1, 0]]) {
  const w = Math.max(2, Math.round(rx * 2 * DPR)), h = Math.max(2, Math.round(ry * 2 * DPR)), key = rgb + w + 'x' + h + JSON.stringify(stops);
  let c = lightImgs.get(key); if (c) return c;
  if (lightImgs.size > 80) lightImgs.clear();   // sizes change with the zoom
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.scale(w / 2, h / 2); const gr = g.createRadialGradient(1, 1, 0, 1, 1, 1);
  for (const [p, a, col] of stops) gr.addColorStop(p, `rgba(${col || rgb},${a})`);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 2); lightImgs.set(key, c); return c;
}
// draw a glow centred on (px, py) in screen units (placed in whole device pixels; callers wrap it in save/restore)
const glowAt = (img, px, py, a) => { if (a <= 0.003) return; ctx.globalAlpha = Math.min(1, a); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(img, Math.round(px * DPR - img.width / 2), Math.round(py * DPR - img.height / 2)); };
const SHI = new Map();   // the shadow pictures: own cache (sharing the lights' one pushed lamps out = redrawn every frame)
function shImg(rx, ry) {
  const k = rx + 'x' + ry + '|' + DPR; let c = SHI.get(k); if (c) return c; if (SHI.size > 150) SHI.clear();
  c = document.createElement('canvas'); c.width = Math.max(2, Math.round(rx * 2 * DPR)); c.height = Math.max(2, Math.round(ry * 2 * DPR));
  const g = c.getContext('2d'); g.scale(c.width / 2, c.height / 2); const gr = g.createRadialGradient(1, 1, 0, 1, 1, 1); gr.addColorStop(0, 'rgba(28,20,72,1)'); gr.addColorStop(.45, 'rgba(32,24,82,.75)'); gr.addColorStop(1, 'rgba(40,30,96,0)');   // hue-shifted: shadows lean blue-purple, not grey
  g.fillStyle = gr; g.fillRect(0, 0, 2, 2); SHI.set(k, c); return c;
}
// 🏠 chimney smoke: soft puffs rising from homes someone lives in, drifting with the wind (one cached puff picture, scaled)
function drawSmoke(X, Y, t) {
  if (FX_LOW || !atlas || wd?.ev?.id === 'rain') return;
  const im = glowImg('238,238,244', 16, 16, [[0, .9], [.6, .45], [1, 0]]), T = t / 1000, gu = gust();
  for (const b of G.map.buildings) {
    if (b.house === undefined || !wd?.houses?.[b.house]?.[0]) continue;
    const s = atlas.sprites[homeSprite(b)]; if (!s) continue;
    const w = s[2] / atlas.tile * TS, h = s[3] / atlas.tile * TS, cx = (b.x + b.w / 2) * TS + X + w * (hash(b.x, b.y + 1) < .5 ? -.22 : .22), top = (b.y + b.h + .02) * TS + Y - h * .9;
    if (cx < -TS * 3 || cx > VW + TS * 3 || top < -TS * 3 || top > VH + TS * 2) continue;
    for (let i = 0; i < 5; i++) {
      const p = (T * .22 + i / 5 + hash(b.x, b.y)) % 1, r = TS * (.14 + p * .38);
      const x = cx + Math.sin(T * 1.3 + i * 2 + p * 4) * TS * .12 + p * TS * (.4 + gu * 1.6), y = top - p * TS * 1.9;
      ctx.globalAlpha = .45 * Math.sin(p * Math.PI) * (1 - p * .4); ctx.drawImage(im, x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.globalAlpha = 1;
}
// 🌤️ the sun as the cast shadows see it (same numbers as bakeShadows): k = sideways lean, d = length down, day = strength
let SUNV = { t: -1e9 };
function sunVec() {
  const n = performance.now(); if (n - SUNV.t < 1000) return SUNV;
  const h = hourNow(), off = clamp((h - 12) / 6, -1.2, 1.2), day = drawArea?.kind === 'room' ? 0 : clamp(1 - nightAt(h) / .55, 0, 1);
  return SUNV = { t: n, k: .45 - off * .75, d: .32 + Math.abs(off) * .28, day, gold: clamp(1 - Math.abs(h - 16.9) / 1.5, 0, 1) };
}
// a person's long shadow on the ground, leaning away from the sun like the trees' and buildings' (a stretched soft blob)
function sunShadow(px, py, H, w) {
  const v = sunVec(); if (v.day < .05 || FX_LOW) return;
  const L = H * Math.hypot(v.k, v.d) * (1 + v.gold * .7), a = Math.atan2(v.d, v.k);
  ctx.save(); ctx.translate(px, py); ctx.rotate(a); softShadow(L * .45, 0, L * .55, Math.max(w, TS * .2) * .9, .26 * v.day); ctx.restore();
}
// 🏛️ the elected mayor: a gold ring on the floor (sparks running round it) and gold flames licking up around them (or their car: car = its half-width in tiles)
function drawMayorFx(px, py, H, t, car, front) {
  const rx = TS * (car || .5), ry = rx * (car ? .28 : .34), lo = FX_LOW || ECO, pul = .8 + Math.sin(t / 420) * .2;
  ctx.save();
  if (!front) {
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .5 * pul; ctx.drawImage(glowImg('255,170,40', 24), px - rx * 1.4, py - ry * 1.7, rx * 2.8, ry * 3.4);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(3, TS * .085); ctx.strokeStyle = 'rgba(120,70,8,.85)'; ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, 7); ctx.stroke();   // a dark rim so it reads on snow too
  ctx.lineWidth = Math.max(2, TS * .05); ctx.strokeStyle = `rgb(255,${200 + pul * 30 | 0},70)`; ctx.stroke();
  ctx.lineWidth = Math.max(1, TS * .018); ctx.strokeStyle = 'rgba(255,248,210,.9)'; ctx.beginPath(); ctx.ellipse(px, py - ry * .06, rx * .97, ry * .9, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  const sp = glowImg('255,236,160', 8); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (lo ? 3 : 6); i++) { const a = t / 600 + i * Math.PI * 2 / (lo ? 3 : 6), s = TS * .1; ctx.drawImage(sp, px + Math.cos(a) * rx - s, py + Math.sin(a) * ry - s, s * 2, s * 2); }
  }
  // flames: gold-orange tongues rising from the ring, shrinking and fading as they climb (drawn solid so they show on light ground)
  ctx.globalCompositeOperation = 'source-over';
  const fl = glowImg('255,150,20', 16, 16, [[0, 1, '255,240,150'], [.35, .9, '255,196,50'], [.7, .45], [1, 0]]), n = lo ? 10 : 22, Hh = car ? TS * 1.1 : H * .85;
  for (let i = 0; i < n; i++) {
    const ph = (t / (800 + (i % 4) * 90) + i * .618) % 1, a = i * 2.39996; if (!car && (Math.sin(a) > 0) !== !!front) continue;   // front half after the body, back half behind it
    const x = px + Math.cos(a) * rx * 1.02 + Math.sin(t / 260 + i) * TS * .05, y = py + Math.sin(a) * ry - ph * Hh * (.7 + (i % 3) * .15);
    const w = TS * .13 * (1 - ph * .55), h = w * 2.8; ctx.globalAlpha = (1 - ph) * (front ? .6 : .95); ctx.drawImage(fl, x - w, y - h, w * 2, h * 2);
  }
  ctx.restore();
}
// ☁️ cloud shadows: 3 big soft blue shadows drifting slowly across the town in the daytime (same picture as the contact shadows)
function drawClouds(X, Y, night) {
  const day = 1 - night / .55; if (FX_LOW || day < .3 || wd?.ev?.id === 'rain') return;
  const t = (Date.now() + clockOff) / 1000, Wm = G.map.w * TS, Hm = G.map.h * TS;
  for (let i = 0; i < 3; i++) {
    const rx = TS * (5 + i * 1.5), ry = rx * .55, span = Wm + rx * 4;
    const wx = ((t * TS * .12 * (1 + i * .25) + i * span / 3) % span) - rx * 2, wy = ((hash(i, 99) * Hm + t * TS * .03) % Hm);
    const px = wx + X, py = wy + Y; if (px < -rx * 2 || px > VW + rx * 2 || py < -ry * 2 || py > VH + ry * 2) continue;
    softShadow(px, py, rx, ry, .1 * day); softShadow(px + rx * .45, py - ry * .2, rx * .7, ry * .7, .07 * day);
  }
}
// 🌑 soft contact shadow (dark in the middle, fading out): things sit ON the ground instead of floating. Cached pictures
const softShadow = (px, py, rx, ry, a) => { rx = Math.max(2, Math.round(rx / 2) * 2); ry = Math.max(2, Math.round(ry / 2) * 2); const im = shImg(rx, ry), ga = ctx.globalAlpha; ctx.globalAlpha = ga * a; ctx.drawImage(im, px - rx, py - ry, rx * 2, ry * 2); ctx.globalAlpha = ga; };
// 🏢 walls: the side turned away from the sun is darker and the foot of the wall darker still (a shaded copy of the sprite, made once per side)
let shadeMap = new WeakMap();
function bldShade(s, x, y, w, h) {
  const hr = hourNow(), day = 1 - nightLevel() / .55; if (day < .05) return;
  const k = .45 - clamp((hr - 12) / 6, -1.2, 1.2) * .75, side = k >= 0 ? 1 : 0;   // the shadows' lean (bakeShadows): that side is the dark one
  let m = shadeMap.get(s); if (!m) shadeMap.set(s, m = []);
  let c = m[side];
  if (!c) {
    c = m[side] = document.createElement('canvas'); c.width = Math.max(1, Math.round(s[2])); c.height = Math.max(1, Math.round(s[3]));
    const g = c.getContext('2d'); g.drawImage(atlasImg, s[0], s[1], s[2], s[3], 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in';
    const gx = g.createLinearGradient(0, 0, c.width, 0); gx.addColorStop(side, 'rgba(36,26,104,.75)'); gx.addColorStop(side ? .45 : .55, 'rgba(10,14,40,0)'); gx.addColorStop(1 - side, 'rgba(255,232,180,.4)');
    g.fillStyle = gx; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-atop'; const gy = g.createLinearGradient(0, c.height * .82, 0, c.height); gy.addColorStop(0, 'rgba(30,22,84,0)'); gy.addColorStop(1, 'rgba(26,18,70,.55)'); g.fillStyle = gy; g.fillRect(0, c.height * .82, c.width, c.height * .18);
  }
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * day * clamp(.38 + Math.abs(k) * .35, 0, .65); ctx.drawImage(c, x, y, w, h); ctx.globalAlpha = ga;
}
//#part traffic.js
// ------------------------------------------------------------------ navigation across maps
const GATE_TO = { field_in: 'field', town_from_field: 'town', temple_in: 'temple', town_from_temple: 'town', farm_in: 'farm', town_from_farm: 'town', housing_in: 'housing', town_from_housing: 'town', park_in: 'park', town_from_park: 'town' };
function targetOf(key) {
  if (key && typeof key === 'object') return key;
  if (key === 'bus99' && BUS) return { x: BUS.x, y: BUS.y, label: 'ป้ายรถเมล์หน้าวัด', area: 'town' };
  if (key === 'nbwater') return { x: 72.2, y: 52.6, label: 'ริมทะเลสาบ (ยืนริมน้ำแล้วกดปุ่มใหญ่)', area: 'town' };   // 🌱 where a newcomer fishes: the lake edge they were born at (server D.NB_SPAWN) (the lake's own fishing spot)
  if (key === 'lotto') return { x: LTS.x, y: LTS.y, label: 'คนขายลอตเตอรี่', area: 'town' };   // 🎫 walks round the fountain: aim at where he is now
  if (key && key[0] === 'p' && /^p\d+$/.test(key)) { const p = P.get(+key.slice(1)); return p && { player: p.id, label: p.name }; }
  const s = STN(key); return s && { x: s.x, y: s.y, label: s.label, area: s.area };
}
const CAREER_TARGET = { bartender: 'bar', monk: 'wat_pray', cashier: 'cstore', police: 'police', beggar: 'square', none: 'staff_fishing', office: 'office', farmer: 'coop', merchant: 'warehouse', doctor: 'hospital', rider: 'rider' };
const QUEST_TARGET = { work: 'office', harvest: 'door_estate', fish: 'fishclub', buy: 'cstore3', cook: 'kitchen', treat: 'hospital', deliver: 'rider', sell: 'market', eat: 'restaurant', sit: 'seatb43.6', study: 'school' };
const questTgt = t => QUEST_TARGET[t] || (t.startsWith('job_') ? CAREER_TARGET[t.slice(4)] || G.careers?.[t.slice(4)]?.where : null);
function nbStickHint() { if (nbMoved) return; $('#stick')?.classList.add('nbHint'); setTimeout(() => $('#stick')?.classList.remove('nbHint'), 25000); }
function setGuide(key, quiet, auto) {
  const g = targetOf(key); if (!g) return;
  guide = g; autoNav = !!auto; autoPath = null;
  if ((g.label === 'เจ้าหน้าที่' || g.label === window.tr?.('เจ้าหน้าที่')) && STAFF_AT[key]) g.label = STAFF_AT[key].short;
  { const m0 = P.get(myId); if (m0 && !g.player && g.x != null && Math.hypot(m0.x - g.x, m0.y - g.y) < 1.6) { quiet = true; autoNav = false; g.here = 1; } }   // already there: no walking notice
  if (!quiet) { toast(auto ? `กำลังเดินไป ${g.label} (ขยับจอยเพื่อหยุดเดินเอง)` : `นำทางไป ${g.label} — เดินตามลูกศรสีเหลือง (ยกเลิกได้ที่ปุ่มใต้สถานะ)`, '📍'); FX.play('notice'); }
  paintNav(); placeLog();
}
// the next point to walk to: room exit -> gate to the right map -> building door -> target
function nextHop(m, g) {
  const curA = areaOf(m.x, m.y); if (!curA) return null;
  let tgt = g;
  if (g.player) { const p = P.get(g.player); if (!p) return null; tgt = { x: p.x, y: p.y, area: areaOf(p.x, p.y)?.id, label: p.name }; }
  if (curA.id === tgt.area) return { ...tgt, final: true };
  if (curA.rk === 'jail') return null;   // 🔒 no way out of the cell
  if (curA.kind === 'room') { const sd = curA.floor > 1 && G.stations.find(s => s.type === 'hstair' && s.down && s.room === curA.id); return sd ? { x: sd.x, y: sd.y, label: sd.label, area: curA.id, st: sd.id } : { x: curA.exit.x, y: curA.exit.y - 1, label: 'ทางออก', area: curA.id }; }   // upper house floors have no exit: down the stairs first
  const tMap = mapOf(tgt.area);
  if (tMap !== curA.id) {
    const gates = G.stations.filter(s => s.type === 'gate' && s.area === curA.id);
    const gt = gates.find(s => GATE_TO[s.to] === tMap) || gates.find(s => GATE_TO[s.to] === 'town') || gates[0];
    return gt && { x: gt.x, y: gt.y, label: gt.label, area: curA.id };
  }
  const room = AREA[tgt.area];
  return room && { x: room.doorPt.x, y: room.doorPt.y + .3, label: tgt.label + ' (ประตู)', area: curA.id };
}
function drawGuide(X, Y, t) {
  if (!guide) return;
  const m = P.get(myId); if (!m) return;
  const tg = nextHop(m, guide); if (!tg) { guide = null; paintNav(); return; }
  const dx = tg.x - m.x, dy = tg.y - m.y, d = Math.hypot(dx, dy);
  if (tg.final && d < 2) { const here = guide.here; guide = null; paintNav(); placeLog(); if (!here) { FX.play('ding'); toast('ถึงแล้ว! กดปุ่มใหญ่สีแดงเพื่อใช้งาน', '📍'); } return; }   // already standing there: the glowing button says it, no extra notice
  const a = Math.atan2(dy, dx), cx = m.rx * TS + X, cy = m.ry * TS + Y, r = TS * 1.15 + Math.sin(t / 180) * 4;
  ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a);
  ctx.fillStyle = '#ffc94d'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(TS * .42, 0); ctx.lineTo(-TS * .24, -TS * .3); ctx.lineTo(-TS * .1, 0); ctx.lineTo(-TS * .24, TS * .3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  const gx = tg.x * TS + X, gy = tg.y * TS + Y;
  ctx.strokeStyle = `rgba(255,201,77,${.55 + .45 * Math.sin(t / 160)})`; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(gx, gy + TS * .15, TS * 1.2, TS * .6, 0, 0, 7); ctx.stroke();
  sign(`📍 ${tg.label} · ${Math.round(d)} ม.`, cx, cy + TS * 1.05, { size: TS * .3, bg: 'rgba(255,201,77,.95)', color: '#222' });
}

//#part bigmap.js
//#part intro.js
// ------------------------------------------------------------------ areas, interiors
let roomGrid = [], roomFurniture = [], roomWalls = [];   // roomWalls: footprints [x0, x1, y0, y1] of the walls and screens players put up in their homes
const FURN_SPRITE = { rugr: 'f_rug_round', rugb: 'f_rug_blue', cactus: 'f_cactus', plant2: 'f_plant2', lamp: 'f_floorlamp', table: 'f_table_chairs', rtable: 'f_round_table', shelf: 'f_bookshelf', desk: 'f_laptop_desk', wardrobe2: 'f_wardrobe', mirror: 'f_mirror', armchair: 'f_armchair', bunk: 'f_bunk', coffee: 'f_coffee', winer: 'f_wine_rack',
  bookcase: 'f_bookshelf_wide', gclock: 'f_clock', teddy: 'i_teddy', flamp: 'f_floorlamp', vase: 'f_vase', plant: 'f_plant', sofa: 'f_sofa_red', tv: 'f_tv', bed: 'f_bed_pink', aqua: 'f_aquarium', art: 'f_pictures', piano: 'f_guitar', jacuzzi: 'f_bath' };
// where each piece of bought furniture stands in the house (by kind, so a home always looks arranged)
const FURN_POS = { sbed: [3.4, 3.3], bookcase: [4.6, 1.6], gclock: [6.3, 1.5], teddy: [2.9, 6.8], flamp: [10.2, 6.6], vase: [4.9, 4.3], tv: [8, 2.9], sofa: [8, 6.7], plant: [11, 8.7], aqua: [9.6, 8.7], art: [9.2, 1.05], piano: [1.1, 5.9], bed: [2.2, 6.2], jacuzzi: [11.8, 5.5] };
function buildAreas() {
  AREA = Object.fromEntries(G.areas.map(a => [a.id, a]));
  roomGrid = new Array(G.map.w * G.map.h);
  for (const r of G.areas) if (r.kind === 'room') for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) roomGrid[y * G.map.w + x] = r;
  buildMini(); layoutFurniture();
}
// where a piece stands: [floor, x, y] in room tiles; [0] = put away; unplaced old pieces keep their default spot on floor 1
const fbase = k => String(k).split('#')[0];   // partition pieces are owned many times over: wdoor, wdoor#2 ...
const furnSpr = k => FURN_SPRITE[k] || G?.shop?.furniture?.[fbase(k)]?.spr;
const FURN_CAT_TH = { basic: 'พื้นฐาน', live: 'ห้องนั่งเล่น', bed: 'ห้องนอน', kitchen: 'ห้องครัว', bath: 'ห้องน้ำ', deco: 'ของตกแต่ง', fun: 'บันเทิง', wall: 'ผนังกั้นห้อง', garden: 'สวนหน้าบ้าน', starter: 'ประจำบ้าน' };
function furnShort(k, cnt) {
  const f = G?.shop?.furniture?.[fbase(k)]; if (!f) return '';
  if (k === 'aqua') return '🐠 ใส่ปลา 4 ตัว · ⭐+3';
  if (k === 'xaquarium') return '🐠 ใส่ปลา 6 ตัว · ⭐+3';
  if (f.sprk === 1) return '💦 รดน้ำ 3×3 อัตโนมัติ';
  if (f.sprk === 2) return '💦 รดน้ำ 5×5 อัตโนมัติ';
  if (f.field && f.tile) return '🌱 ปลูกผัก · ต่อแปลงได้';
  if (f.field) return '🌱 ปลูกผักในสวนบ้าน';
  const parts = [];
  if (f.comfort) parts.push(`⭐+${f.comfort}`);
  if (f.cat === 'wall') parts.push(f.vwall ? '🧱 กั้นแนวตั้ง 3 ช่อง' : f.solid ? '🧱 กั้นทางเดิน' : '🚪 เดินผ่านได้');
  else if (f.cat === 'garden') parts.push(f.solid ? '🌳 ในสวน · กั้นทาง' : '🌳 ในสวน');
  else if (f.rot) parts.push('🔄 หมุนได้ 4 ทิศ');
  else if (f.glow) parts.push('✨ เรืองแสงกลางคืน');
  if (f.multi && cnt) parts.push(`มี ${cnt} ชิ้น`);
  return parts.length ? parts.join(' · ') : '🎀 ของแต่งบ้าน';
}
function furnDetailBox(k, st, own) {
  const f = k && G?.shop?.furniture?.[fbase(k)]; if (!f) return '';
  const cnt = (me.furniture || []).filter(x => fbase(x) === k).length, has = !f.multi && cnt > 0;
  const cat = FURN_CAT_TH[f.cat || 'basic'] || 'ของตกแต่ง';
  const where = f.cat === 'garden' ? '🌳 วางได้ในสวนหน้าบ้าน' : '🏠 วางได้ในห้องภายในบ้าน';
  const traits = [];
  if (k === 'aqua') traits.push('🐠 ใส่ปลาที่ตกได้สูงสุด 4 ตัว ว่ายโชว์ในบ้านและเพิ่มความสบายทะลุเพดานได้อีกสูงสุด +10');
  else if (k === 'xaquarium') traits.push('🐠 ใส่ปลาที่ตกได้สูงสุด 6 ตัว ว่ายโชว์ในบ้านและเพิ่มความสบายทะลุเพดานได้อีกสูงสุด +10');
  if (f.sprk === 1) traits.push('💦 รดน้ำแปลงผักรอบตัวอัตโนมัติ 3×3 ช่องทุกเช้า');
  if (f.sprk === 2) traits.push('💦 รดน้ำแปลงผักรอบตัวอัตโนมัติ 5×5 ช่องทุกเช้า');
  if (f.field && f.tile) traits.push('🌱 แปลงดิน 1 ช่อง วางต่อกันเป็นแปลงใหญ่ได้ (สูงสุด 200 ช่อง)');
  else if (f.field) traits.push('🌱 วางในสวนเพื่อปลูกผักและเก็บเกี่ยวผลผลิตได้');
  if (f.rot) traits.push('🔄 หมุนหันทิศทางได้ 4 ทิศตอนจัดบ้าน');
  if (f.glow) traits.push('✨ มีแสงเรืองรองสวยงามในตอนกลางคืน');
  if (f.vwall) traits.push('🧱 ผนังแนวตั้งยาว 3 ช่อง สำหรับแบ่งห้องซ้าย–ขวา (เดินชนได้)');
  else if (f.cat === 'wall') traits.push(f.solid ? '🧱 กั้นทางเดินได้ เหมาะสำหรับแบ่งห้อง' : '🚪 เดินทะลุผ่านได้ ไม่ขวางทางเดิน');
  else if (f.cat === 'garden' && !f.field && !f.sprk) traits.push(f.solid ? '🚧 กั้นทางเดิน (เดินชนได้)' : '🚶 เดินผ่านได้ ไม่ขวางทาง');
  traits.push(f.multi ? `📦 ซื้อซ้ำได้หลายชิ้น${cnt ? ` (มีแล้ว ${cnt} ชิ้น)` : ''}` : has ? '✅ คุณมีชิ้นนี้แล้ว (จัดวางได้ในโหมด 🛋️ จัดบ้าน)' : '📦 ซื้อครั้งเดียว เก็บไว้จัดวางในบ้านได้ตลอด');
  const comfTxt = f.comfort ? `⭐ ความสบาย <b>+${f.comfort}</b> (นอนที่บ้านฟื้นแรงเพิ่ม +${f.comfort * 2}, ความสุข +${f.comfort})` : '🎀 ของตกแต่ง (ไม่เพิ่มค่าความสบาย)';
  const buyBtn = has ? '<span class="tag">มีแล้ว ✓</span>' : f.gem
    ? B(`ซื้อ 💎${f.gem}`, { t: 'act', st, a: 'buy', item: k }, own ? 'primary' : '', !own || (me.gems || 0) < f.gem && !me.gemInf)
    : B(`ซื้อ ${money(f.price)}`, { t: 'act', st, a: 'buy', item: k }, own ? 'good' : '', !own || me.money < f.price);
  return `<div class="finfo-box"><div class="finfo-top"><canvas data-spr="${furnSpr(k)}" data-tryfurn="${k}" width="96" height="80"></canvas><div class="finfo-meta"><b>${f.icon} ${esc(f.name)}</b><span class="finfo-cat">${cat} · ${where}</span><div class="finfo-comf">${comfTxt}</div></div>${B('✕', { fn: 'qtab', set: { fpick: '' } }, 'finfo-x')}</div><ul class="finfo-list">${traits.map(t => `<li>${t}</li>`).join('')}</ul><div class="finfo-act">${buyBtn}</div></div>`;
}

// 🔄 turned furniture: [sprite, mirror]. Pieces with views (FURNITURE.rot = [front, side, back?]) turn 4 ways: front, side, back, other side
const furnView = (k, f) => { const R = G?.shop?.furniture?.[fbase(k)]?.rot; f = +f || 0; if (!R) return [furnSpr(k), !!f]; return [R[f & 1 ? 1 : f === 2 && R[2] ? 2 : 0], f === 3 || f === 2 && !R[2]]; };
const furnPos = (h, k) => { const p = h[7]?.[k]; if (p) return p[0] ? p : null; return FURN_POS[k] ? [1, FURN_POS[k][0], FURN_POS[k][1]] : null; };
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
