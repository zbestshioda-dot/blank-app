'use strict';
// 🍂 the seasons you can see (part of game.js: the server puts it back in place, see server/static.js) · design docs/design/seasons.md
// The look follows the town's own calendar (me.date, same clock for everyone): h hot season · r rains · a orange leaves (October) · w snow.
// SEA_HAS     which pictures a look has (assets/season/<look>/, cut by tools/cut_season.py). A name it lacks = the everyday picture
// seaTick()   every frame, one comparison: a new look clears the baked ground and the old look's pictures, so only one season is in memory
// seaGround() the lawn's own textures and rims in the look's colours, once per look (nothing is recoloured while playing)
// seaSky()    a few flakes / drops / petals that belong to the ground, not to the glass: no haze over the screen, ⚙️ → จอ turns them off
const SEA_V = 20, SEA_TREES = ['tree', 'tree2', 'tree3', 'tree4', 'tree_oak', 'tree_twin', 'tree_white', 'tree_pink', 'tree_pink2', 'tree_cone', 'pine', 'pine2', 'palm', 'bush', 'bush2'];
const SEA_SNOW = `b_gym2_f busstop cartstall foodtruck icecream tx_gate b_toolshop_f b_showroom_f b_school2_f b_bank2_f b_market2_f b_hospital2_f b_tower_f b_flower2_f b_police2_f b_fire2_f b_furnshop_f b_salon_f b_library_f b_factory_f b_cafe2_f b_kitchen_f b_rider2_f b_fishstall_f b_mayorhome_f b_boutique_f b_casino_f b_cs1_f b_cs2_f b_cs4_f b_garage_f b_gas_f b_pet1_f b_pet2_f b_gym1_f b_fortune_f b_bakery_f b_condo_f b_arcade_f b_bar_f b_playland_f b_clawbooth_f b_photobooth_f hu_1 hu_2 hu_3 hu_4 hu_5 hu_6 hu_7 hu_8 hu_9 hu_10 wt_wall wt_side wt_side2 wt_post wt_gate wt_chedi wt_ash wt_naga wt_naga_l wt_bodhi wt_bowls v_plot v_gate v_fence v_side v_wicket v_booth v_clothes fence_white wall_stone o_mailbox o_lamp o_lampball o_fountain o_noticeboard o_bin`.split(' ');   // ❄️ roofs, homes, temple, fences, street things
const SEA_HAS = {
  h: new Set(['tree2', 'tree_white', 'tree_pink', 'tree_pink2', 'pinktree', 'goldtree', 'flametree', 'petals', 'petals2']),
  r: new Set([...SEA_TREES, 'puddle', 'puddle2', 'shroom', 'fern']),
  a: new Set([...SEA_TREES, 'd_bamboo', 'heap', 'leaves', 'drygrass', 'log']),
  w: new Set([...SEA_TREES, 'd_bamboo', 'memorial', 'sea', 'snowman', 'drift', 'drift2', 'rock', ...SEA_SNOW, 'bus_stop', 'win_moto', 'stalls_map', 'o_signboard', 'rp_sign', 'x_toolbox', 'x_workbench', 'rf_h', 'gate_wood_l', 'gate_wood_r', 'rf_open_l', 'rf_open_r', 'signpost', 'd_slide', 'd_seesaw', 'd_springer', 'd_swing', 'd_volley', 'd_longtail', 's_sail', 's_boat', 's_raft', 'd_swan', 'tx_cart', 'wheelbarrow', 'd_clock', 'postbox', 'd_dome', 'tx_arch', 'd_guard', 'd_lighthouse', 'd_windpump', 'hy_tent', 'kiosk', 'o_phonebooth', 'o_wedarch', 'rf_gate', 'o_cave', 'nightmarket_stall', 'h_cottage1_f', 'h_cottage2_f', 'h_cottage3_f', 'h_cottage4_f', 'h_gable_blue_f', 'h_gable_red_f', 'rb_coop', 'rb_sty', 'rb_barn', 'yg_house', 'yg_mill', 'b_market', 'hh_house', 'tx_way', 'o_tunnel', 'd_ferry0', 'd_ferry1', 'd_ferry2', 'd_boat0', 'd_boat1', 'd_boat2', 'b_sweet_f', 'gang_hq', 'watgate', 'temple', 'benches', 'traffic_light']) };
// trees and round things turned in a garden (2 Jan): from the side and the back they wear the same season picture
const SEA_TURN = new Map(['tree', 'tree_oak', 'tree_pink', 'tree_white', 'pine', 'palm', 'bush', 'bush2', 'rock', 'o_lamp', 'o_lampball', 'o_fountain'].flatMap(n => [[n + '_s', n], [n + '_b', n]]));
// whole sheets with a season look of their own: everyday file · is it on screen yet · put the new one in
const SEA_SHEET = {
  sea: ['assets/sea.webp?v=4', () => SVI, im => { SVI = im; }],   // 🛖 the village on the water (tools/sea_art.py)
  memorial: ['assets/proj/memorial_main.webp?v=2', () => typeof PART !== 'undefined' && PART.ok.memorial, im => { PART.img.memorial_main = im; }],
  bus_stop: ['assets/props/bus_stop.webp?v=5', () => globalThis._trImg?.bus, im => { globalThis._trImg.bus = im; }],
  win_moto: ['assets/props/win_moto.webp?v=5', () => globalThis._trImg?.win, im => { globalThis._trImg.win = im; }],
  stalls_map: ['assets/stalls_map.webp?v=1', () => typeof STALL_IMG !== 'undefined' && STALL_IMG, im => { STALL_IMG = im; }],
  nightmarket_stall: ['assets/nightmarket_stall.webp?v=3', () => NM_IMG.src, im => { NM_IMG = im; }],
  gang_hq: ['assets/gang_hq.webp?v=4', () => HQ_IMG.src, im => { HQ_IMG = im; HQ_TINT.clear(); }], watgate: ['assets/watgate.webp?v=6', () => GATE_IMG, im => { GATE_IMG = im; }], temple: ['assets/temple.webp?v=10', () => WIMG, im => { WIMG = im; }],
  benches: ['assets/benches.webp?v=5', () => BNIMG, im => { BNIMG = im; }], traffic_light: ['assets/props/traffic_light.webp?v=3', () => 1, im => { TL_IMG = im; }] };
const seaFile = n => seaSrc(n) || SEA_SHEET[n][0];
function seaSheets(old) {   // the old one stays up until the new one is in
  for (const [n, [, on, put]] of Object.entries(SEA_SHEET)) if (on() && (SEA_HAS[old]?.has(n) || seaSrc(n))) { const im = new Image(), k = SEA.k; im.onload = () => { if (SEA.k === k) put(im); }; im.src = seaFile(n); }
}
const SEA_NAME = { h: 'หน้าร้อน', r: 'หน้าฝน', a: 'ใบไม้เปลี่ยนสี', w: 'หน้าหนาว' }, SEA_SAY = { h: 'ดอกไม้บานรับหน้าร้อน', r: 'เข้าหน้าฝนแล้ว', a: 'ใบไม้เปลี่ยนสีแล้ว', w: 'หิมะตกแล้ว' }, SEA_IC = 'hraw';   // SEA_IC = order in assets/season/icons.webp
const seaOf = m => m >= 1 && m <= 4 ? 'h' : m >= 5 && m <= 8 ? 'r' : m === 9 ? 'a' : 'w';   // month 0–11
const SEA_TO = { h: 5, r: 9, a: 10, w: 13 };   // the month (counted on from the look's own year) that ends it
const SEA = { k: '', m: -1, try: '', fest: '', ft: 0, img: new Map(), st: [], fl: null };
const seaHas = (k, n) => SEA_HAS[k]?.has(SEA_TURN.get(n) || n);
const seaSrc = n => seaHas(SEA.k, n) ? `assets/season/${SEA.k}/${SEA_TURN.get(n) || n}.webp?v=${SEA_V}${n === 'o_mailbox' || n.startsWith('d_ferry') ? 'b' : ''}` : '';
const seaLeft = () => { const d = me?.date; if (!d) return 0; const k = seaOf(d.month); return ((SEA_TO[k] - (k === 'w' && d.month === 0 ? 12 : d.month)) * 30 - d.day + 1) * .4; };   // real hours (a game day = 24 real minutes)
// 🎄 real days when it snows whatever the town's calendar says (Bangkok time): only the look, the fish and the outfits on sale keep to the calendar
const SEA_FEST = { x: ['คริสต์มาส', 'หิมะตกรับคริสต์มาส'], n: ['ปีใหม่', 'หิมะตกรับปีใหม่'] };
const seaFest = t => { const d = new Date(t + 7 * 36e5), v = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); return v >= 1224 && v <= 1226 ? 'x' : v === 1231 || v === 101 ? 'n' : ''; };
function seaTick() {
  const now = Date.now(); if (now > SEA.ft) { SEA.ft = now + 3e3; SEA.fest = seaFest(now + clockOff); }
  let m = SEA.try || me?.date?.month; if (m === undefined) return; if (!SEA.try && SEA.fest) m = SEA.fest; if (m === SEA.m) return; SEA.m = m;
  const k = SEA.try || (SEA.fest ? 'w' : seaOf(m)), old = SEA.k; if (k === old) return;
  for (const n of new Set([...(SEA_HAS[old] || []), ...SEA_HAS[k], ...SEA_TURN.keys()])) { const e = BLDI.get(n); if (e) { if (e.ok || e.bad) e.img.src = ''; BLDI.delete(n); } }
  SEA.k = k; SEA.fl = null; fallOf = null; seaGround(); seaSheets(old); seaStand(); clearGroundCache(); seaClock();
  if (old || lsGet('lt_sea') && lsGet('lt_sea') !== k) setTimeout(() => placeSign(SEA_FEST[m]?.[1] || SEA_SAY[k], { sea: k }), old ? 400 : 6000);   // one line at the top, once per turn (also for who was away when it turned)
  if (!SEA.try) lsSet('lt_sea', k);
}
// ---- 🌿 the lawn
const SEA_RAMP = { h: [[108, 126, 50], [164, 178, 84], [206, 212, 128]], r: [[48, 96, 50], [98, 150, 78], [148, 192, 108]], a: [[122, 108, 48], [178, 163, 82], [212, 200, 124]], w: [[186, 198, 222], [224, 232, 246], [248, 251, 255]] };   // colour of a green pixel by its light (60, 120, 170)
function seaPaint(img, rects, all) {   // a copy with its greens in the season's colours, light and shade kept (all = every pixel of it, flowers too)
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }), R = SEA_RAMP[SEA.k]; g.drawImage(img, 0, 0);
  for (const [x, y, w, h] of rects) {
    const im = g.getImageData(x, y, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], v = d[i + 1], b = d[i + 2]; if (!d[i + 3] || !all && !(v >= r - 4 && v > b + 14)) continue;
      const l = r * .3 + v * .59 + b * .11, t = l < 120 ? Math.max(-.6, (l - 60) / 60) : 1 + Math.min(1.4, (l - 120) / 50), j = t < 1 ? 0 : 1, f = t - j;
      for (let q = 0; q < 3; q++) d[i + q] = R[j][q] + (R[j + 1][q] - R[j][q]) * f;
    }
    g.putImageData(im, x, y);
  }
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d').drawImage(c, 0, 0); return o;
}
function seaGround() {
  SEA.img.clear(); if (!SEA.k) return;
  if (TEXA) { TEXA.raw ||= TEXA.img; const S = TEXA.sprites; TEXA.img = seaPaint(TEXA.raw, ['g_grass', 'g_grass3', 'g_grass_dots', 'g_grass_flowers'].map(n => S[n]).filter(Boolean), SEA.k === 'w'); }
  if (BANK_IMG.naturalWidth) SEA.img.set(BANK_IMG, seaPaint(BANK_IMG, [[0, 0, BANK_IMG.naturalWidth, BANK_IMG.naturalHeight]]));
  if (KERB_IMG.naturalWidth) SEA.img.set(KERB_IMG, seaPaint(KERB_IMG, [[13 * 96, 96, 4 * 96, 96]]));
}
const SEA_TUFT = { h: ['#9aa53a', '#b9bd55'], r: ['#3f8a24', '#6cb53c'], a: ['#a8812f', '#c9a553'] };   // the little tufts groundDeco draws
const SEA_MAPG = { h: '#bcc26a', r: '#6fae5c', a: '#c9ab62', w: '#e7eef5' };   // the ranch's pasture on the map
const seaImg = im => SEA.img.get(im) || im;
// ---- 🍄 what lies on the lawn (baked with the ground, ground.js bigDeco) and what stands on it (sorted with the people)
const SEA_DECO = { r: [['l_clover', 1.8], ['fern', 1.2], ['shroom', .62], ['l_clover', 1.5], ['tuft', .75]], a: [['leaves', 1.5], ['drygrass', .95], ['l_leaves', 1.9], ['leaves', 1.25], ['drygrass', .8]], w: [['drift', 1.6], ['drift2', 1.45], ['drift', 1.25]] };
const SEA_FALL = { h: { tree_pink: 'l_petals', tree_pink2: 'l_petals', pinktree: 'petals', goldtree: 'petals2' }, a: Object.fromEntries(['tree', 'tree2', 'tree3', 'tree4', 'tree_oak', 'tree_twin', 'tree_white', 'tree_pink', 'tree_pink2'].map(n => [n, 'leaves'])), w: {} };
const SEA_ALT = { tree_twin: [[.45, 'pinktree']], tree_oak: [[.5, 'goldtree'], [.74, 'flametree']] };   // hot season: some of the green trees stand in full flower (by their place on the map: the same ones for everyone)
function seaAlt(n, x, y) { if (SEA.k !== 'h') return ''; const L = SEA_ALT[n]; if (!L) return ''; const h = hash(Math.floor(x) * 5 + 1, Math.floor(y) * 3 + 2); for (const [p, k] of L) if (h < p) return k; return ''; }
function seaPut(n, cx, by, X, Y, k = 1) {   // a season picture at its own size (120 px = a square), its foot at cx,by
  const b = bldImg(n); if (!b) return false; const w = b.naturalWidth / 120 * TS * k, h = b.naturalHeight / 120 * TS * k;
  ctx.imageSmoothingEnabled = true; ctx.drawImage(b, Math.round(cx * TS + X - w / 2), Math.round(by * TS + Y - h), Math.round(w), Math.round(h)); return true;
}
function seaPuddle(tx, ty, px, py) {   // 🌧️ rain water on streets and pavements, never on the square
  if (SEA.k !== 'r') return false; const c = tileAt(tx, ty); if (c !== '=' && c !== ',' || hash(tx * 19 + 4, ty * 23 + 9) > .05) return false;
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (tileAt(tx + a, ty + b) !== c) return false;
  const big = hash(tx, ty * 3) < .5; decoSpr(big ? 'puddle' : 'puddle2', px + TS / 2, py + TS * .85, big ? 1.6 : 1.05); return true;
}
function seaStand() {   // a few snowmen, stones and logs beside the lawns' trees: same places for everyone, nothing blocks the way
  SEA.st = []; const L = { a: ['heap', 'log', 'heap'], w: ['snowman', 'rock', 'snowman'] }[SEA.k]; if (!L || !G) return;
  for (const A of G.areas) if (/^(town|housing|temple)$/.test(A.id)) for (let y = A.y + 2; y < A.y + A.h - 2; y++) for (let x = A.x + 2; x < A.x + A.w - 2; x++) {
    const h = hash(x * 41 + 3, y * 23 + 11); if (h > .006 || !lawnOpen(x, y) || SEA.st.some(q => Math.hypot(q.x - x, q.y - y) < 9) || G.trees.some(q => Math.abs(q[0] - x) < 3 && q[1] - y > -2 && q[1] - y < 4)) continue;   // (never half behind a tree)
    const n = L[Math.floor(hash(x, y * 7) * L.length)], q = { n, x: x + .5, y: y + .8, draw(X, Y) { seaPut(n, q.x, q.y, X, Y); } }; SEA.st.push(q);
  }
}
const seaEnts = (ents, vis) => { for (const q of SEA.st) if (vis(q.x, q.y, 2) && !hqHides(q.x, q.y - .3)) ents.push([q.y, 41, q]); };
// ---- ❄️ what falls
const seaOn = () => FX.opts.sky !== false;
function seaWet(now) {   // is it raining / snowing just now? the town's own rain always; in the rains and the snow also about half of the time, a few minutes each, by the clock
  if (wd?.ev?.id === 'rain' && !SEA.fest) return 'r'; const k = SEA.k; if (k === 'h' || k === 'a') return k;
  return SEA.try || hash(Math.floor(now / 24e4), 7) < (k === 'w' ? .6 : .45) ? k : '';
}
function seaSky(X, Y, t, A) {
  if (!SEA.k || !seaOn() || A?.id === 'toxic') return; const k = seaWet(Date.now() + clockOff); if (!k) return;
  const n = { r: 40, w: 38, a: 9, h: 8 }[k] * (FX_LOW ? .5 : TOUCH_UI ? 1 : 1.8) | 0;   // one path for all of them: phones on saving mode (nearly all) can take it, weak ones get half
  if (!SEA.fl) SEA.fl = Array.from({ length: 72 }, (_, i) => [hash(i, 3), hash(i, 11), .6 + hash(i, 17) * .7, hash(i, 29)]);
  const W = VW + 60, H = VH + 60, at = (v, m) => ((v % m) + m) % m - 30; ctx.save();
  if (k === 'r') {
    ctx.strokeStyle = 'rgba(205,225,255,.5)'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < n; i++) { const f = SEA.fl[i], x = at(f[0] * W - t * .1 * f[2] + X, W), y = at(f[1] * H + t * .85 * f[2] + Y, H); ctx.moveTo(x, y); ctx.lineTo(x - 2.5, y + 15); }
    ctx.stroke();
  } else if (k === 'w') {
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = 'rgba(96,122,176,.55)'; ctx.lineWidth = 1.2; ctx.beginPath();
    for (let i = 0; i < n; i++) { const f = SEA.fl[i], r = 1.7 + f[3] * 2.1, x = at(f[0] * W + Math.sin(t / 1400 + i) * 16 + X, W), y = at(f[1] * H + t * .045 * f[2] + Y, H); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); }
    ctx.stroke(); ctx.fill();
  } else {   // 🍂 leaves / 🌸 petals drifting down, a handful
    const C = k === 'a' ? ['#e07a2c', '#d9a23a', '#c2502c'] : ['#f3a9bf', '#f6c945', '#f3a9bf'];
    for (let i = 0; i < n; i++) { const f = SEA.fl[i], x = at(f[0] * W - t * .02 * f[2] + Math.sin(t / 900 + i * 2) * 22 + X, W), y = at(f[1] * H + t * .035 * f[2] + Y, H), a = t / 700 + i, s = TS * (k === 'a' ? .1 : .06);
      ctx.setTransform(DPR, 0, 0, DPR, x * DPR, y * DPR); ctx.rotate(a); ctx.scale(1, .35 + .6 * Math.abs(Math.sin(a * 1.3))); ctx.fillStyle = C[i % 3]; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * .9, s, 0); ctx.quadraticCurveTo(0, s * .9, -s, 0); ctx.fill(); }
  }
  ctx.restore();
}
// ---- 🕐 the season's picture on the clock's round window; a tap says how long it stays
function seaClock() {
  const w = $('#cWx'); if (!w) return; let i = $('#cSea'); if (!i) { i = document.createElement('i'); i.id = 'cSea'; w.after(i); }
  i.style.backgroundPositionX = SEA_IC.indexOf(SEA.k) / 3 * 100 + '%'; i.title = SEA_FEST[SEA.m]?.[1] || SEA_NAME[SEA.k];
}
$('#mClock')?.addEventListener('click', e => { if (e.target.id !== 'cSea' && e.target.id !== 'cWx' || !SEA.k) return; const F = SEA_FEST[SEA.m], c = seaOf(me.date.month); toast(F ? `หิมะช่วง${F[0]} · ตามปฏิทินเมืองคือ${SEA_NAME[c]} อีก ${seaHrs(seaLeft())}` : `${SEA_NAME[SEA.k]} · เหลืออีก ${seaHrs(seaLeft())}`, SEA_EM[SEA.k]); });
// 🍂 an outfit sold in one season only: real hours until it is on sale again (0 = now); same rule as server/outfitsea.js
const SEA_EM = { h: '☀️', r: '🌧️', a: '🍂', w: '❄️' }, SEA_ON = { h: 'หน้าร้อน', r: 'หน้าฝน', a: 'ช่วงใบไม้เปลี่ยนสี', w: 'หน้าหนาว' }, SEA_FROM = { h: 1, r: 5, a: 9, w: 10 };
const seaWait = k => { const d = me?.date; return !d || !k || seaOf(d.month) === k ? 0 : ((SEA_FROM[k] - d.month + 12) % 12 * 30 - d.day + 1) * .4; };
const seaHrs = h => h >= 24 ? `${Math.floor(h / 24)} วัน ${Math.floor(h % 24)} ชม.` : h >= 1 ? `${Math.floor(h)} ชม.` : 'ไม่ถึงชั่วโมง';
