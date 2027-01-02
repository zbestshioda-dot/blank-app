'use strict';
/* 🎬 the story's scenes (23 Dec, user ask: every scene of the main story should look good). The picture is a stage: the view glides to whoever speaks, words come on a bus ticket,
   a chapter opens with its ticket and ends with the ticket punched. Letters are paper, townsfolk scenes play over the live town between two black bars.
   (part of game.js: the server puts this file back at its `//#part storyscene.js` line, inside game.js's wrapper)
   Who calls msShow: network.js (mscut, msplay, moment), FN.msAsk, love scenes (dialogbox.js), stranger.js, bus 99 (daily.js). Shapes + pictures: server/storyscene.js.
   Season 3's questions and small games play on the same stage: storygames.js. Look = public/css/storyscene.css, test tools/storyscene.test.js */
let msQ = null, msCam = null;   // the scene on screen · a scene in town: where the view is and where it glides to
// what moves in front of a picture, and where to look: _ = no one in it is speaking (_30-70 = slowly from one to the other, line by line), else who stands there (me = you), in % from the left (,% from the top when low). z = closer
const SS_PIC = {
  n_ticket_wake: 'dust _57 me60', ch1_hosp: 'dust _46 d_doctor40 me90', n_ticket_somjai: 'dust _38-64 somjai36 me64', ch1: 'gold _38-67 somjai36 dam67', n_sign: 'gold _30-58 dam27,40 me58 tonkla77',
  t_joe_48: 'gold _32-70 joe32 me70', n_joe_cafe: 'gold _52 joe38 me67', ch2_pier: 'fly _60 tonkla67', t_choei_12: 'dust _30-73 choei30 me73', t_mprang_27: 'dust _46,55 mprang42,58 me49,50',
  ch3: 'fog _72,45 mprang79,75', n_flashlight: 'fog _68 me76 mprang90,65', n_bus_night: 'fog _36 choei28,48 me37 somjai63,55 joe71,50 dam83,50 mprang92,75', t_mprang_56: 'gold _60 me29 choei65 mprang73,55', ch3_choei: 'dust _38-71 choei37 nuan71',
  n_detective: 'dust _56 me30 d_detective60', t_detective_30: 'dust _37-76 d_detective37 me76', n_tonkla_night: 'fly _56 tonkla50,52 me63,52', ch4: 'dust _50 d_detective46 may63', t_may_19: 'dust _34-62 may32 me62',
  n_fortune: 'ember _36-67 d_fortune35 me67', ch5_temple: 'fly _55', t_may_46: 'gold _36 may22 me33 dam65,45 nuan77,45', t_tonkla_32: '_55 me30 tonkla77', t_doctor_24: 'dust _32-67 d_doctor32 me67',
  ch5: 'mag _66 d_fortune70', t_fortune_18: 'ember _52 me28 d_fortune78', n_bbq: 'ember _46 dam26,45 tonkla41 me63 james81,58', t_somjai_18: 'dust _50 somjai28 me70', n_porch_cry: '_55 choei43 me66 joe77',
  ch6: '_34-74 choei34 somjai74', t_detective_39: 'gold _60 me37 choei65', ch6_merit: 'gold _60 choei63 somjai77', t_mprang_41: 'fly _44 choei36 me81', t_dam_37: 'fly _50 me34 dam43', t_dam_12: 'gold _35-69 me35 dam69',
  ch7: 'fog _56 dam65', n_underwater: 'bub _62 me52', t_dam_62: 'fly _48 me27 dam35', ch7_pier: 'fly _38-76 dam38 somjai76', n_bakery_star: 'dust _50 mprang38,65 me61', t_choei_60: 'gold _37-74 choei37 me74',
  n_choei_bus: 'gold _60 choei60', n_town: 'gold _48', n_drive_bus: 'leaf _70 me81',
  s2_ch11: 'fog _62', n_choei_shelter: 'leaf _48,48 choei42,48 me53,48', n_watch: 'fly _56,55 me61', n_fortune_letter: 'ember _38-72 me36 d_fortune72', s2_watch: 'fog _58,50', n_doctor: 'gold _52 d_doctor40,52 me62,45', n_joe_bench: 'gold _54 joe43 me66',
  s2_ch12: 'mag _46', t_dam_1: 'gold _46 dam36 me66', n_cave_runes: 'mag _52 choei15,58 me24,50 dam46,45', n_crystal_gear: 'mag _42 me51,50', s2_ch13: 'mag _45,55', n_tv_317: 'fog _42,45 me52', s2_screen_reflect: '_54 me57',
  s2_somjai_home: '_42,55', s2_rift_boss: 'mag _50', n_somjai_hug: 'gold _53 me49 somjai57', s2_shadow_self: 'mag _50,60 z1.25', n_fair_star: 'gold _34-64 dam31 mprang58,65 me72', s2_end_shadow: 'mag _62', n_shadow_hug: '_52 me55',
  s2_pier_friends: 'fog _66,55', n_all_pier: 'fog _60 me24 dam49 somjai56 choei65 joe73 tonkla83 d_doctor66,58 mprang77,85 d_fortune90,62', s2_ch14: 'gold _68', n_pier_dawn: 'gold _56 me51', n_stars: 'star _60 me74',
  s3_bus_fog: 'fog _68 me65 choei77', s3_tickets: 'dust _40-72 me37 choei72', s3_coffee: 'gold _30-59 dam27 me59', t_somjai_5: 'gold _52,40 me56', s3_dough: 'dust _50 somjai40 me59', s3_stars: 'gold _54 me46 mprang62,48',
  s3_choei_sunset: 'gold _44 choei38 me54', s3_forget: 'fog _46 may35 tonkla42 me57', s3_match: 'dust _38-65 me37 tonkla65', s3_party: 'gold _40 dam15,50 choei29,48 somjai41 mprang59,52 tonkla67,48 me82', s3_walk_night: 'fly _31-64 dam31 me64',
  s3_rain_pier: 'rain _36-66 dam34 me66', s3_envelope: 'rain _35-66 me35 dam66', s3_push: 'rain _62 dam53 me73', s3_water: 'rain _52,40 dam40 me81', s3_spirit: '_38 dam34 me70', s3_letter: 'rain _44 me40', epilogue: 'leaf _62 joe40,55 somjai53,60 dam65,55 mprang79,80 choei88,58',
  t_may_2: 'gold _30-72 may30 me72', t_may_19: 'dust _34-62 may34 me61', t_may_43: 'gold _38-66 may38 me65', t_somjai_50: 'gold _40-80 joe40 somjai82 me20', t_joe_13: 'dust _40-76 joe41 me77', n_ticket_somjai: 'gold _37-64 somjai37 me64',
  s3_fire_in: 'ember _48', s3_fire_out: 'ember _40', s2_joe_coffee: 'dust _56',
  bus99_door: 'rain _46,42', bus99_inside: 'dust _50,36 pax50,42', bus99_gone: 'mag _50,58',   // daily.js busRide
  fam_propose: 'gold _48,45', fam_wedding: 'gold _50,60', fam_stork: 'dust _48,62',   // family.js
  'end/happy': 'dust _48,60', 'end/true': '_70,60', 'end/love': 'gold _58,60', 'end/friendship': 'leaf _48,50', 'end/tragic': 'fog _33,45', 'end/secret': 'star _48,55',
  sv_room: 'dust _50,72 z1',
  'shift/bartender_bg': 'ember _50', 'shift/chef_bg': 'dust _50', 'shift/shaman_bg': 'fly _50', 'shift/undertaker_bg': 'fog _50', 'shift/thug_bg': 'ember _50', t_detective_15: 'dust _50 d_bank36 me77', t_joe_28: 'gold _45 joe36 me56', t_may_31: 'gold _45 may27 me62', t_tonkla_71: 'dust _55 tonkla48 me74', t_james_12: 'dust _50 james36 me72',   // plotview.js, meetview.js
  // the letters' pictures
  t_somjai_81: 'dust _55 somjai73 me36', t_fortune_5: 'ember _48 d_fortune27 me72', t_mprang_66: 'gold _52 me38 mprang51 choei64', t_joe_46: 'dust _60 joe74 somjai60 me47', t_tonkla_15: '_55 tonkla47 me68', t_mprang_4: 'gold _56 mprang52,56 me66',
  t_choei_16: 'dust _50 choei36 me64', t_joe_35: 'gold _52 joe43 me65', t_doctor_40: 'dust _58 d_doctor64 me81', t_tonkla_38: 'dust _52 tonkla45,48 me60,48', t_fortune_39: 'gold _50 d_fortune30 me73',
};
const MS_VID = new Set(['n_porch_cry', 'n_shadow_hug', 's3_spirit', 'end/true']);   // these move: <key>.mp4 plays once over its still picture (muted), then rests on its last frame
// the band with the name, one colour per person (white letters on it: contrast 4.5 or more)
const SS_INK = { somjai: '#ad4a30', choei: '#467186', dam: '#a32d2a', joe: '#3d4a70', mprang: '#bd3a74', may: '#86508f', tonkla: '#2f7a55', nuan: '#94621a', james: '#3a6bb0', d_doctor: '#1f7d86', d_detective: '#7a5a35', d_fortune: '#6b41a4', d_guide: '#3577a8', d_merchant: '#3f4664', d_bartender: '#92274a', d_restaurant: '#a8432c', d_thug: '#50602c', d_bank: '#2f6b74', pax: '#35656a', me: '#46752f' };
const SS = { w: 1, h: 1, seen: new Set(), hue: new Map(), glow: {}, t: 0 }, ssStill = matchMedia('(prefers-reduced-motion: reduce)');
const ssE = s => $('#msCut ' + s), ssPg = () => ssE('.ssSt')?.lastElementChild;
const msHtml = x => esc(x).replace(/&lt;(\/?)(b|i|br)&gt;/g, '<$1$2>').replace(/\{n\}/g, () => `<b>${esc(me?.name || 'คุณ')}</b>`).replace(/\{q([1-7])\}/g, (_, i) => esc(s3q(i))).replace(/\{(lv|tk)\}/g, (_, k) => esc(s3Who(k)));
// {lv} = who waited in chapter 28 · {tk} = the three names on the tickets
const s3Who = k => k === 'lv' ? tr(msNm(msQ?.lv || me?.s3?.love || 'may')) : (msQ?.tk || me?.s3?.tk || []).map(id => tr(msNm(id))).join(' · ') || tr('ทุกคน')   // {qN}: season 3 answers, from this browser only
// the English of a line comes before the typing. The word list keeps who speaks in front of it ("@choei:…") and {love} for the one you chose
function ssTr(l) {
  const x = String(l.x ?? ''); if (window.LT_LANG !== 'en') return x;
  const lv = MSV?.love, nm = lv && msNm(lv), y = nm ? x.split(nm).join('{love}') : x, E = window.LT_EN;
  for (const k of [`@${l.s}:${x}`, `@{love}:${x}`, y]) if (E[k]) return E[k].replace(/^@[^:]*:/, '').replace(/\{love\}/g, tr(nm || ''));
  return tr(x);
}
const ssWord = l => msHtml(unmood(ssTr(l)));
function ssDom() {
  let ov = $('#msCut'); if (ov) return ov; warmFilter();
  ov = document.createElement('div'); ov.id = 'msCut'; ov.className = 'hidden';
  ov.innerHTML = `<div class="ssSt"></div><canvas class="ssFx"></canvas><i class="ssBar"></i><i class="ssBar b"></i><div class="ssHd"><span></span><b></b></div>
    <div class="ssTalk"><div class="ssLn"></div><div class="ssOp"></div><div class="ssWay" aria-hidden="true"><s></s><i></i></div></div><div class="ssTk"></div><button type="button" class="ssSkip">ข้าม</button>`;
  document.body.appendChild(ov); ov.querySelector('.ssSkip').onclick = msSkip;
  new ResizeObserver(() => { if (!msQ) return; ssFit(); ssView(msQ.lines[msQ.i], 1); }).observe(ov.querySelector('.ssSt'));   // the phone turned, the keyboard came up
  ov.addEventListener('click', e => { if (!e.target.closest('button,textarea,input')) msTap(); });
  return ov;
}
// q = a scene: { ss 1–3, no (chapter, 0 = an ordinary day), ti, si / sn (step / steps), bg, lines [{ s, nm, x, bg, pf (a ready face), me, sys }], and what comes after: opts | s2opts | s3opts | epopts,
//   fin (chapter over), end (an ending), letter, lock, s3quiz, s3mg, more, replay } · { side: 1, title, lines } = over the live town · seat = the ghost bus (daily.js bus99Set): tonight's passenger, there in the lines with pax: 1
function msShow(q) {
  closePanel(); dialogClose(); clearInterval(msQ?.tm); clearTimeout(msQ?.tt); msQ?.game?.quit?.(); if (joy) joyEnd(); keysUp();
  const ov = ssDom(), town = !q.bg, L = q.lines || [], was = ov.classList.contains('art') && !ov.classList.contains('hidden');
  msQ = { ...q, i: 0, lines: [...L, ...(q.end?.lines || [])], endAt: q.end ? L.length : -1, town, t0: performance.now() };
  ov.className = `${town ? 'town' : 'art'} s${q.ss || 0}${q.letter ? ' mail' : ''}`; document.body.classList.toggle('msw', town);
  if (!q.bg || !was) { ssStop(); ssE('.ssSt').innerHTML = ''; }   // (from one scene straight into the next: the pictures melt into each other)
  ssE('.ssLn').innerHTML = ssE('.ssOp').innerHTML = ssE('.ssTk').innerHTML = ''; ssE('.ssOp').classList.remove('done'); ssHead(q); ssWay(); ssFit();
  const m = P.get(myId); msCam = town && m ? { cx: camS.x || m.rx, cy: camS.y || m.ry, x: m.rx, y: m.ry } : null;
  if (q.bg) { ssPage(q.bg); for (const k of new Set(msQ.lines.map(l => l.bg))) if (k && k !== q.bg) new Image().src = ssSrc(k); }
  if (q.letter) return ssMail();
  const id = q.ss + '.' + q.no; if (q.ss && !q.si && !q.replay && L.length && !SS.seen.has(id)) { SS.seen.add(id); return ssOpen(); }   // the first scene of a chapter: its ticket first
  if (!msQ.lines.length) return ssAfter();
  FX.play(q.end && !L.length ? 'levelup' : 'click'); msLine();
}
function ssHead(q) {
  const a = q.letter ? 'จดหมาย' : q.kick ? q.kick : q.mt ? 'วันนี้มีนัด' : q.ev ? 'อีเวนต์ทั้งเมือง' : q.ss ? `ภาค ${q.ss} · ${q.no ? `บทที่ ${q.no}` : 'บทพิเศษ'}` : '';
  ssE('.ssHd span').textContent = a; ssE('.ssHd b').textContent = q.ti || q.title || ''; ssE('.ssSkip').textContent = q.replay ? 'ออก' : 'ข้าม';
}
// ---- the picture: every picture is a page of its own that can slide and grow; a new one melts over the old
const ssSrc = k => k.includes('/') ? `assets/${k}.webp` : fkMs(k);
function ssSpot(k, l) {
  const p = SS_PIC[k] || '_50', at = w => p.match(new RegExp(`(?:^| )${w}(\\d+)(?:-(\\d+))?(?:,(\\d+))?`)), w = l && (l.me ? 'me' : l.s), m = w && at(w), f = m || at('_'), o = f[2] && !!l === msQ.i % 2 > 0;
  return { x: +f[o ? 2 : 1], y: +(f[3] || 30), on: !!m, slow: !!f[2], z: +(p.match(/ z([\d.]+)/) || [])[1] || 1 };
}
function ssPage(k) {
  const st = ssE('.ssSt'), old = [...st.children]; if (old.at(-1)?.dataset.k === k) return;
  const pg = document.createElement('div'), im = new Image(); pg.className = 'ssPg'; pg.dataset.k = k; pg.innerHTML = '<div></div>'; pg.firstChild.append(im); if (k === 'bus99_inside') im.insertAdjacentHTML('afterend', bus99Set(msQ.seat || 0)); im.alt = ''; im.draggable = false; st.append(pg);
  const go = () => { if (pg._on) return; pg._on = 1; pg._r = im.naturalWidth / im.naturalHeight || 1.79; ssHue(k, im); ssView(null, 1); if (MS_VID.has(k)) ssVid(pg, k); void pg.offsetWidth; pg.classList.add('on'); ssView(msQ?.lines[msQ.i]); setTimeout(() => old.forEach(ssDrop), 750); };
  im.onload = im.onerror = go; im.src = ssSrc(k); if (im.complete && im.naturalWidth) go(); else setTimeout(go, 2500);
}
function ssVid(pg, k) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.src = `assets/${k.includes('/') ? k : 'ms/' + k}.mp4`; pg.firstChild.append(v); v.play().catch(() => { });
}
const ssDrop = pg => { pg.querySelector('video')?.pause(); pg.remove(); };
const ssStop = () => document.querySelectorAll('#msCut video').forEach(v => v.pause());
// the view: the picture fills the stage; whoever speaks comes to the middle, a little closer (cut = no glide)
function ssView(l, cut) {
  const pg = ssPg(); if (!pg?._r) return;
  const f = ssSpot(pg.dataset.k, l), wide = SS.w > SS.h * 1.2, H = Math.max(SS.h, SS.w / pg._r), W = H * pg._r;
  const z = f.z * (f.on ? wide ? clamp(SS.h * .6 / (H * (1.06 - f.y / 100)), 1.08, 1.32) : 1.14 : cut ? 1.06 : 1);   // on a wide screen the ticket lies over the picture: someone low in it comes closer, until the face is above the ticket
  pg.style.width = W + 'px'; pg.style.height = H + 'px'; pg.classList.toggle('cut', !!cut); pg.classList.toggle('slow', f.slow);
  pg.style.transform = `translate3d(${clamp(SS.w / 2 - W * z * f.x / 100, SS.w - W * z, 0).toFixed(1)}px,${clamp(SS.h * .42 - H * z * f.y / 100, SS.h - H * z, 0).toFixed(1)}px,0) scale(${z.toFixed(3)})`;
}
function ssFit() { const st = ssE('.ssSt'); if (!st) return; SS.w = st.clientWidth || 1; SS.h = st.clientHeight || 1; const c = ssE('.ssFx'), k = Math.min(1.5, devicePixelRatio || 1); c.width = Math.round(SS.w * k); c.height = Math.round(SS.h * k); }
// the dark part under the picture takes the colour of the picture's own lower edge
function ssHue(k, im) {
  let c = SS.hue.get(k);
  if (!c) {
    c = [262, 20]; try { const v = document.createElement('canvas'), g = v.getContext('2d'); v.width = 6; v.height = 5; g.drawImage(im, 0, 0, 6, 5); const d = g.getImageData(0, 3, 6, 2).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i++) if (i % 4 < 3) s[i % 4] += d[i];
      const [r, gr, b] = s, M = Math.max(r, gr, b), n = Math.min(r, gr, b), D = M - n; if (M) c = [D ? Math.round(60 * (M === r ? ((gr - b) / D + 6) % 6 : M === gr ? (b - r) / D + 2 : (r - gr) / D + 4)) : 262, Math.round(Math.min(46, 70 * D / (M || 1)))]; } catch { }
    SS.hue.set(k, c);
  }
  const ov = $('#msCut'); ov.style.setProperty('--h', c[0]); ov.style.setProperty('--s', c[1] + '%');
}
// ---- little things in front of a picture. Each one's place comes from its number and the clock (nothing is remembered between frames); drawn by the game's own loop
const ssGlow = c => SS.glow[c] || (SS.glow[c] = (() => { const v = document.createElement('canvas'); v.width = v.height = 32; const g = v.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, `rgba(${c},1)`); r.addColorStop(.3, `rgba(${c},.5)`); r.addColorStop(1, `rgba(${c},0)`); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return v; })());
const ssMote = (n, col, up, size) => (g, t, w, h) => { const G = ssGlow(col); for (let i = 0; i < n; i++) { const a = (i * .618) % 1, b = (i * .377 + .13) % 1, y = (((b + t * up * (.5 + a)) % 1) + 1) % 1, s = size * h * (.5 + a); g.globalAlpha = (.25 + .55 * Math.abs(Math.sin(t * (.5 + b) + i * 2.4))) * Math.min(1, y * 6, (1 - y) * 6); g.drawImage(G, (a + Math.sin(t * .3 + i) * .03) * w - s / 2, y * h - s / 2, s, s); } };
const SS_FX = {
  dust: ssMote(22, '255,236,196', -.012, .016), gold: ssMote(20, '255,206,120', -.02, .024), ember: ssMote(20, '255,150,60', -.09, .016), mag: ssMote(26, '180,190,255', -.05, .024), fly: ssMote(12, '222,255,130', .006, .03), star: ssMote(30, '255,255,255', 0, .013),
  fog(g, t, w, h) { const G = ssGlow('214,224,238'); for (let i = 0; i < 6; i++) { const s = h * (.9 + (i % 3) * .3), x = ((((i * .23 + t * (.008 + i * .002)) % 1.5) + 1.5) % 1.5 - .25) * w; g.globalAlpha = .1 + .05 * Math.sin(t * .4 + i * 1.7); g.drawImage(G, x - s, h * (.55 + (i % 2) * .22) - s * .3, s * 2, s * .6); } },
  rain(g, t, w, h) { g.globalAlpha = .34; g.strokeStyle = '#cfe0ff'; g.lineWidth = Math.max(1, h / 420); g.beginPath(); for (let i = 0; i < 60; i++) { const a = (i * .618) % 1, b = (i * .377) % 1, y = (b + t * (1.5 + a * .8)) % 1.1 * h, x = (((a * 1.2 - y / h * .1) % 1.2) + 1.2) % 1.2 * w, l = h * (.035 + b * .03); g.moveTo(x, y); g.lineTo(x - l * .1, y + l); } g.stroke(); },
  bub(g, t, w, h) { g.strokeStyle = '#d8f6ff'; g.lineWidth = Math.max(1, h / 420); for (let i = 0; i < 20; i++) { const a = (i * .618) % 1, b = (i * .377) % 1, y = 1 - (b + t * (.05 + a * .06)) % 1, r = h * (.004 + a * .009); g.globalAlpha = .55 * Math.min(1, y * 5); g.beginPath(); g.arc((a + Math.sin(t * 1.4 + i) * .012) * w, y * h, r, 0, 7); g.stroke(); } },
  leaf(g, t, w, h) { for (let i = 0; i < 14; i++) { const a = (i * .618) % 1, b = (i * .377) % 1, y = (b + t * (.045 + a * .03)) % 1.1, x = (((a + t * .02 + Math.sin(t * .8 + i) * .04) % 1.1) + 1.1) % 1.1, s = h * (.012 + b * .01); g.save(); g.globalAlpha = .85; g.translate(x * w, y * h); g.rotate(t * (.6 + a) + i); g.scale(1, .35 + .6 * Math.abs(Math.sin(t * 1.1 + i))); g.fillStyle = ['#f0b765', '#e58f5a', '#f4d9a0'][i % 3]; g.beginPath(); g.ellipse(0, 0, s, s * .55, 0, 0, 7); g.fill(); g.restore(); } },
};
// called every frame by mainloop.js: true = the picture covers the town, which then isn't drawn at all
function ssFrame(t) {
  if (msQ.town) return false;
  const k = ssPg()?.dataset.k, fx = SS_FX[(SS_PIC[k] || '').split(' ')[0]], c = ssE('.ssFx'), g = c.getContext('2d');
  if (t - SS.t > 30) { SS.t = t; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, c.width, c.height); if (fx && !msQ.game && !ssStill.matches && !FX_LOW) { fx(g, t / 1000, c.width, c.height); g.globalAlpha = 1; } }
  return performance.now() - msQ.t0 > 700;
}
// ---- words
function ssFace(l) {
  if (l.pf) return l.pf; if (l.me) return pplFace(pplMe(), me.name); if (msQ.bg && ssSpot(l.bg || msQ.bg, l).on) return '';   // (the picture shows them already, with the right face)
  const f = folkById(l.s), k = picOf(f?.name || l.nm); return k && TACHIE.has(k) ? `<img src="${tcSrc(k, tcMood(l.x))}" style="${tcFit(k)}" alt="" draggable="false">` : f ? folkFace(f, 84) : '';
}
const ssCard = (l, body = '<p class="noicon" data-raw></p><i class="ssNx"></i>') => { const who = l.me ? 'me' : l.s || 'pax', h = ssFace(l); return `<div class="ssC ${who === 'me' ? 'me' : ''}${h ? '' : ' nof'}" data-who="${esc(who + (l.nm || ''))}" style="--n:${SS_INK[who] || '#6f4323'}"><i class="ssPap"></i>${h ? `<div class="ssFc">${h}</div>` : ''}<b class="ssNm">${esc(l.me ? me.name : l.nm || msNm(l.s))}</b>${body}</div>`; };
// a line is laid out whole and uncovered letter by letter: the ticket keeps its size while it is typed (a Thai vowel or tone mark never comes without its letter)
function ssType(p, html, then) {
  const q = msQ, T = [], end = () => { clearInterval(q.tm); q.tm = 0; q.typed = 1; p.classList.remove('noicon'); p.innerHTML = html; p.parentElement.classList.add('ok'); then?.(); };
  p.innerHTML = html; const w = document.createTreeWalker(p, 4); while (w.nextNode()) T.push([w.currentNode, w.currentNode.data]);
  for (const x of T) { const s = document.createElement('s'); s.textContent = x[1]; x[0].after(s); x[0].data = ''; x.push(s); }
  let i = 0, k = 0; q.typed = 0; q.done = end; p.parentElement.classList.remove('ok');
  if (q.fast || !T.length) return end();
  q.tm = setInterval(() => { const [n, s, r] = T[i]; k += 2; while (/[ัำ-ฺ็-๎]/.test(s[k] || '')) k++; n.data = s.slice(0, k); r.textContent = s.slice(k); if (k >= s.length) { k = 0; if (++i >= T.length) end(); } }, 30);
}
function msLine() {
  const q = msQ, ov = $('#msCut'), l = q.lines[q.i] || { x: '' }, ln = ssE('.ssLn'), who = l.me ? 'me' : l.s || (l.pf ? 'pax' : ''), c = ln.firstElementChild;
  if (q.i === q.endAt) { ov.classList.add('last'); ssE('.ssHd span').textContent = 'ฉากจบ'; if (q.end.tag !== undefined) ssE('.ssHd b').textContent = ssNm(q.end.name); if (q.i) FX.play('levelup'); }
  if (l.bg) ssPage(l.bg); ov.classList.toggle('pax', !!l.pax); ssView(l);
  if (msCam) { const w = msWho(l.s) || P.get(myId); if (w) { msCam.x = w.rx; msCam.y = w.ry + VH * .16 / TS; } }
  if (!who) ln.innerHTML = `<div class="ssN${l.sys ? ' sys' : ''}"><p class="noicon" data-raw></p><i class="ssNx"></i></div>`;
  else if (c?.dataset.who === who + (l.nm || '') && c.classList.contains('nof') === !ssFace(l)) { const im = c.querySelector('.ssFc>img'); if (im && !l.pf) { const s = im.src; im.src = tcSrc(picOf(folkById(l.s)?.name || l.nm), tcMood(l.x)); if (im.src !== s) { im.style.animation = 'none'; void im.offsetWidth; im.style.animation = ''; } } }   // the same person goes on: the ticket stays, the face follows the words
  else { ln.innerHTML = ssCard(l); if (l.me) ctcBind(ln); }
  ssE('.ssOp').innerHTML = ''; ssWay(); ssType(ln.querySelector('p'), ssWord(l), q.i >= q.lines.length - 1 ? ssTail : null); q.fast = 0;
}
// 🚌 the bus on its way through the chapter: one stop per step, the bus moves a little with every line
function ssWay(stops, at) {
  const q = msQ, w = ssE('.ssWay'), n = q.lines.length, f = n ? (q.i + 1) / n : 1, N = stops ?? (q.replay || !q.sn ? 0 : q.sn), x = at ?? (N ? (Math.min(q.si, N - 1) + f) / N : f);
  w.classList.toggle('hidden', !!(q.letter || !q.ss && n < 2)); w.style.setProperty('--x', x.toFixed(3)); if (w.dataset.n !== '' + N) { w.dataset.n = N; w.firstElementChild.innerHTML = '<u></u>'.repeat(N ? N + 1 : 2); }
  [...w.firstElementChild.children].forEach((e, i, A) => e.classList.toggle('on', x >= i / (A.length - 1) - .001));
}
// ---- after the last line: a decision, the ticket at the end of a chapter, an ending
const ssOpts = q => q.plopts ? q.plopts.map(o => [o.t, { t: 'plot', op: 'next', id: o.id }]) : q.opts ? q.opts.map(o => [o.t, { t: 'ms', a: 'adv', c: o.i }]) : (q.s2opts || q.s3opts || q.epopts || []).map(o => [o.t, q.epopts ? { t: 'epilogue', op: 'choose', id: o.id } : { t: q.s2opts ? 's2' : 's3', op: 'pick', id: o.id }]);
function ssTail() {
  const L = ssOpts(msQ), op = ssE('.ssOp'); if (!L.length) return;
  op.innerHTML = L.map(([t], i) => `<button type="button" class="ssO" style="--d:${i}" data-raw>${ssWord({ x: t })}</button>`).join('') + '<button type="button" class="ssNo">ยังไม่ตัดสินใจ</button>'; $('#msCut').classList.add('ask');
  op.querySelectorAll('.ssO').forEach((b, i) => b.onclick = () => { if (op.classList.contains('done')) return; op.classList.add('done'); b.classList.add('on'); FX.play('snap'); navigator.vibrate?.(18); setTimeout(() => ssGo(L[i][1]), 520); });   // the ticket is punched, then it goes
  if (msQ.s3sec) {   // ⏳ no time to think it over: the bar runs out, then the story decides (onclick, not click(): couple.js stops clicks no finger made)
    const q = msQ; op.querySelector('.ssNo').remove(); op.insertAdjacentHTML('afterbegin', `<div class="ssSec"><i style="animation-duration:${q.s3sec}s"></i></div>`); FX.play('heart');
    setTimeout(() => { if (msQ === q && !op.classList.contains('done')) op.querySelectorAll('.ssO')[q.s3auto]?.onclick(); }, q.s3sec * 1000); return;
  }
  op.querySelector('.ssNo').onclick = () => { if (!msQ) return; const ss = msQ.ss; FX.play('click'); msClose(); if (ss > 1) FN.openMain({ ss }); };   // nobody is trapped: the story window asks again
}
// send a story step and keep the picture until the next scene comes (1.4 s: nothing came, a toast said why)
function ssGo(m) {
  const q = msQ; if (!q) return send(m); ssE('.ssLn').innerHTML = ssE('.ssOp').innerHTML = ssE('.ssTk').innerHTML = ''; $('#msCut').classList.remove('ask', 'tick'); q.hold = 1; send(m); q.tt = setTimeout(() => { if (msQ === q) msClose(); }, 1400);
}
function msTap() {
  const q = msQ; if (!q || q.hold || performance.now() - q.t0 < 250) return; if (q.game) return q.game.tap?.();
  if (q.ph === 'open') return ssOpened(); if (q.ph) return; if (!q.typed) return q.done();
  if (q.i < q.lines.length - 1) { q.i++; return msLine(); }
  ssAfter();
}
function msSkip() {   // = the whole last line at once, then it goes on like any tap; watching again = back to the bus
  const q = msQ; if (!q || q.hold) return; FX.play('click'); if (q.replay) return ssNext(); if (q.game) return q.game.skip();
  if (q.ph === 'open') ssOpened(); if (q.i < q.lines.length - 1) { clearInterval(q.tm); q.i = Math.max(q.i + 1, q.i < q.endAt - 1 ? q.endAt - 1 : q.lines.length - 1); q.fast = 1; return msLine(); } if (!q.typed) return q.done(); ssAfter();
}
function ssAfter() { const q = msQ; if (ssOpts(q).length) return; if (q.replay) return ssNext(); q.end ? ssEnd() : q.fin ? ssFin() : ssNext(); }
function ssNext() {   // the scene is over: what now
  const q = msQ, ss = q.ss; if (q.wk) { msClose(); return openPanel({ kind: 'week', st: q.wk }); } if (q.pl || q.mt) return plNext(q); if (q.ss === 3 && !q.replay && !q.letter) { if (q.s3quiz) return s3Quiz(); if (q.s3mg) return s3Mg(q.s3mg); if (q.more) return ssGo({ t: 's3', op: 'adv' }); }
  const st = MSV?.step, on = ss === 1 && !q.ep && !q.replay && !q.end; if (on && st?.k === 'scene') return ssGo({ t: 'ms', a: 'adv' });   // scenes play on by themselves
  msClose(); if (q.then) return q.then(); if (q.lock) return FN.openMemLock(); if (!ss) return;
  if (on) { if (st) toast(st.k === 'choice' ? 'มีเรื่องให้ตัดสินใจ แตะ 📖 ได้เลย' : msHint(st), '📕'); return; }   // what is next, no window to close
  FN.openMain({ ss }); if (q.replay) $('#panel .r9')?.scrollIntoView({ block: 'center' });
}
// ---- tickets
const ssTic = (c, a, b, x = '') => `<div class="ssTi ${c} s${msQ.ss || 1}"><div class="ssTa">${a}</div><div class="ssTb">${b}</div><i class="ssPu"></i></div>${x}`;
const ssNo = q => q.no ? `<small>บทที่</small><strong>${q.no}</strong>` : '<small>บทพิเศษ</small><strong>★</strong>', ssNm = t => String(t || '').replace(/^[^\p{L}\p{N}«"]+/u, '').split(' — ')[0];
const SS_LINE = ['', 'สาย 99', 'เที่ยว 03:17', 'เที่ยวสีแดง'];
function ssTicket(ph, html) { const q = msQ, t = ssE('.ssTk'); q.ph = ph; $('#msCut').classList.add('tick'); ssE('.ssLn').innerHTML = ssE('.ssOp').innerHTML = ''; t.innerHTML = html; t.className = 'ssTk ' + ph; }
function ssOpen() {
  const q = msQ; ssTicket('open', ssTic('', `<small>ภาค ${q.ss} · ${SS_LINE[q.ss]}</small><b>${esc(q.ti)}</b>`, ssNo(q))); FX.play('busbell');
  q.tt = setTimeout(() => { if (msQ !== q || q.ph !== 'open') return; ssE('.ssTk')?.classList.add('pun'); FX.play('snap'); q.tt = setTimeout(() => { if (msQ === q && q.ph === 'open') ssOpened(); }, 620); }, 1500);
}
function ssOpened() { const q = msQ; clearTimeout(q.tt); q.ph = ''; ssE('.ssTk').innerHTML = ''; $('#msCut').classList.remove('tick'); msLine(); }
const ssPay = r => r.pay || r.gems ? `<div class="ssPy">${r.pay ? fkCoin(r.pay) : ''}${r.gems ? fkGem(r.gems) : ''}</div>` : '';
const ssBtn = (L, f) => { const t = ssE('.ssTk'); t.insertAdjacentHTML('beforeend', `<div class="ssBt">${L.map(([x, c]) => `<button type="button" class="${c || ''}">${x}</button>`).join('')}</div>`); t.querySelectorAll('.ssBt button').forEach((b, i) => b.onclick = () => { if (!msQ) return; FX.play('click'); f[i](); }); };
function ssFin() {
  const q = msQ, r = q.fin, on = q.ss === 1 && !q.ep && MSV?.step?.k === 'scene';
  ssTicket('fin', ssTic('pun', `<small>${r.n ? `จบบทที่ ${r.n} แล้ว` : 'จบบทพิเศษแล้ว'}</small><b>${esc(r.t)}</b>${ssPay(r)}`, ssNo({ no: r.n }), r.next ? `<p class="ssNe">${r.tmr ? 'บทต่อไปเปิดพรุ่งนี้' : 'บทต่อไป'}<b>${esc(r.next)}</b></p>` : '')); FX.play('progress');
  ssBtn(on ? [['ไปบทต่อไป', 'pri'], ['พักก่อน']] : [['เก็บตั๋ว', 'pri']], on ? [ssNext, () => { msClose(); toast('บทต่อไปรออยู่ แตะ 📖 มาอ่านต่อได้ทุกเมื่อ', '📕'); }] : [ssNext]);
}
function ssEnd() {
  const q = msQ, e = q.end; $('#msCut').classList.add('last');
  ssTicket('end', ssTic('pun big', `<small>ตั๋วปลายทาง</small><b>${esc(ssNm(e.name))}</b>${ssPay(e)}`, e.total ? `<small>ฉากจบ</small><strong>${e.n}/${e.total}</strong>` : '<small>ภาค</small><strong>จบ</strong>', e.isNew ? '<p class="ssNe new">ฉากจบใหม่ เก็บเข้าสมุดแล้ว</p>' : '')); FX.play('legend');
  if (q.ss === 3) return ssBtn([['ส่งคำนี้ให้เขาจริง ๆ', 'pri'], ['เก็บตั๋ว']], [s3Send, ssNext]);
  ssBtn(q.ss === 1 ? [['ดูสมุดฉากจบ', 'pri'], ['กลับเข้าเมือง']] : [['เก็บตั๋ว', 'pri']], q.ss === 1 ? [() => { msClose(); FN.openMain({ ss: 1 }); FN.r9End(); }, () => msClose()] : [ssNext]);
}
// 💌 the words of question 3 leave the game: the phone's own share sheet, else copied. Nothing goes to the server
async function s3Send() {
  const x = String(s3ans()[3] || '').trim() || tr('คิดถึงนะ สบายดีไหม');
  try { if (navigator.share) return await navigator.share({ text: x }); await navigator.clipboard.writeText(x); toast('คัดลอกคำของคุณแล้ว วางในแชตของเขาได้เลย', '💌'); }
  catch (e) { if (e?.name !== 'AbortError') toast(x, '💌'); }
}
// 💌 a letter: the whole of it on one sheet, line after line; the sender's face is the stamp
function ssMail() {
  const q = msQ, f = folkById(q.letter), [kind, head] = q.ti.split(' · ');
  ssTicket('mail', `<div class="ssMa"><div class="ssSm">${f ? fkPic(f, q.ss < 3) : ''}</div><small>จดหมายถึง <span data-raw>${esc(me.name)}</span></small>${q.ss < 3 && head ? `<b>${esc(head)}</b>` : ''}<div class="ssMb" data-raw>${q.lines.map((l, i) => `<p style="--d:${i}">${ssWord(l)}</p>`).join('')}</div><em>${esc(q.nm)}</em></div>${q.got ? `<p class="ssNe got">เศษความทรงจำ +1 <span>(มี ${q.got.shards} ชิ้น)</span>${fkCoin(q.got.pay)}</p>` : ''}`);
  ssE('.ssHd span').textContent = kind; ssE('.ssHd b').textContent = ''; FX.play('page'); ssBtn([['เก็บจดหมาย', 'pri']], [ssNext]);
}
// Enter / Space / → = go on · 1–9 = choose · Esc = skip. Nothing walks or opens behind a scene (input.js asks first)
function ssKey(e) {
  const k = e.key; if (msQ.game?.key && k !== 'Escape') return msQ.game.key(e);
  const b = /^[1-9]$/.test(k) && $('#msCut').querySelectorAll('.ssO')[k - 1];
  if (b) b.click(); else if (k === 'Enter' || k === ' ' || k === 'ArrowRight') { if (e.repeat) return e.preventDefault(); if (document.activeElement?.closest?.('#msCut button')) return; e.preventDefault(); const p = $('#msCut .ssBt .pri'); p ? p.click() : msTap(); } else if (k === 'Escape') msSkip();
}
function msClose() {
  clearInterval(msQ?.tm); clearTimeout(msQ?.tt); ssStop(); msQ = null; msCam = null; document.body.classList.remove('msw');
  const ov = $('#msCut'); if (!ov || ov.classList.contains('hidden')) return; ov.classList.add('bye'); setTimeout(() => { if (msQ) return; ov.className = 'hidden'; ov.dataset.ch = ''; ov.querySelector('.ssSt').innerHTML = ov.querySelector('.ssLn').innerHTML = ov.querySelector('.ssOp').innerHTML = ov.querySelector('.ssTk').innerHTML = ''; }, 230);
}
// a speaker standing in the same map as you (a scene in town: the view goes to them)
const msWho = id => { const m = id && P.get(myId), a = m && areaOf(m.x, m.y)?.id; return a ? [...P.values()].find(p => p.fid === id && areaOf(p.x, p.y)?.id === a) : null; };
