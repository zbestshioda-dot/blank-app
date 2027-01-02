'use strict';
// 🎵 background music (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- background music: four time slots and outdoor ambience (assets/music), cross-faded as the in-game clock turns
window.BGM_EXT = true;
// played through Web Audio (not an <audio> element): phones then don't treat the game as a media player, so the music
// doesn't show up in the notification shade or stop YouTube/Spotify; it mixes in and goes quiet when the game is hidden
const BGM = { vol: .42, buf: {}, src: {}, gain: {}, loading: {}, raw: {} };
// All tracks are mono. Decode directly at playback resolution off the game thread.
const audioDecoders = new Map();
function bgmLoad(k, ac) {
  if (BGM.loading[k] || !LATE.on || !(atlasImg && chImg && PXI.map)) return;   // (no sound before the first touch anyway; and the town's own pictures first: 1.2 MB of music held them up on a phone, 2 Jan)
  BGM.loading[k] = 1;
  const rate = FX.opts.liteAudio ? 16000 : 24000;
  let decoder = ac;
  try {
    if (!audioDecoders.has(rate)) audioDecoders.set(rate, new OfflineAudioContext(1, 1, rate));
    decoder = audioDecoders.get(rate);
  } catch { /* older browsers can use the live context */ }
  fetch('assets/music/' + k + '.mp3?v=5')
    .then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
    .then(data => new Promise((ok, no) => decoder.decodeAudioData(data, ok, no)))
    .then(buf => { BGM.buf[k] = buf; BGM.raw[k] = 1; BGM.loading[k] = 0; })
    .catch(() => { BGM.raw[k] = 0; setTimeout(() => { BGM.loading[k] = 0; }, 15000); });
}
function townTrack(h) {
  return h < 6 ? 'piano' : h < 10 ? 'morning' : h < 16 ? 'atlas' : h < 18.5 ? 'evening' : 'piano';
}
let lastRiver;
function riverGain(m) {
  const now = performance.now(), elapsed = now - (lastRiver?.time ?? -Infinity);
  if (lastRiver?.map === G.map && elapsed < 2000) {
    const moved = Math.hypot(m.x - lastRiver.x, m.y - lastRiver.y);
    if (moved < .2 || (moved < 3 && elapsed < (FX.opts.liteAudio ? 500 : 250))) return lastRiver.gain;
  }
  let distance = 6, pan = 0;
  const x = Math.floor(m.x), y = Math.floor(m.y);
  for (let j = y - 6; j <= y + 6; j++) for (let i = x - 6; i <= x + 6; i++) {
    if (tileAt(i, j) !== 'w') continue;
    const d = Math.hypot(m.x - i - .5, m.y - j - .5);
    if (d < distance) { distance = d; pan = (i + .5 - m.x) / 6; }
  }
  const gain = .32 * (1 - distance / 6);
  lastRiver = { map: G.map, x: m.x, y: m.y, time: now, gain, pan };
  return gain;
}
const natureTracks = ['birds', 'wind', 'crickets', 'river'];
const musicTracks = ['login', 'morning', 'atlas', 'evening', 'piano', 'haunt', 'day', 'night'];
let lastTownSlot, lastHome, nearbyFriends = new Set(), nextListen = 0;
function townScene(ac, m, room, slot, talking, levels) {
  const area = areaOf(m.x, m.y)?.id;
  const home = room?.rk === 'house' && room.house === me.house;
  if (home && lastHome === false && me.pet) FX.play('pet', [PET_VOICE[me.pet] || 'squeak', .65]);
  lastHome = home;
  if (lastTownSlot && slot !== lastTownSlot && !room && !talking) {
    if (slot === 'morning') FX.play('dawn');
    if (slot === 'piano') FX.play('dusk');
  }
  lastTownSlot = slot;
  if (ac.currentTime >= nextListen) {
    nextListen = ac.currentTime + (FX.opts.liteAudio ? 3 : 1);
    const seen = new Set(), names = new Set((me.friends || []).filter(f => f.on).map(f => f.n));
    if (names.size) for (const p of P.values()) {
      if (p.id === myId || p.npc || !names.has(p.name) || !inMyDim(p) || areaOf(p.x,p.y)?.id !== area) continue;
      if (Math.hypot(p.x-m.x,p.y-m.y) > (nearbyFriends.has(p.id) ? 7 : 4)) continue;
      seen.add(p.id);
      if (!talking && !nearbyFriends.has(p.id)) FX.play('friend');
    }
    nearbyFriends = seen;
  }
  if (!FX.opts.ambience || !FX.opts.vol) return FX.scene('', false);
  const wet = wd?.ev?.id === 'rain';
  let place = room?.rk || area, pan = 0, strength = 1;
  if (!room && area === 'town') {
    if (m.x >= 95 && levels.river) place = 'sea';
    for (const [id,x,y] of [['fountain',50,33.6],['market',63,30.45]]) {
      const d = Math.hypot(x-m.x,y-m.y);
      if (d >= 7) continue;
      place = id; strength = 1 - d/7; pan = (x-m.x)/7;
      if (id === 'fountain') levels.river = Math.max(levels.river || 0, .13 * strength * (talking ? .55 : 1));
      break;
    }
  }
  FX.scene(wet && room ? 'roof' : place, wet, !!room, talking, pan, strength);
  return place === 'fountain' ? pan : lastRiver?.pan || 0;
}
function bgmTick() {
  const ac = FX.ctx(); if (!ac || ac.state !== 'running') return;
  const inGame = !!(G && me), m = inGame && P.get(myId), room = m && roomOf(m.x, m.y);
  const intro = NS.on && NS.L?.[NS.i].fx === 'wake', haunted = inGame && hgIn();
  const slot = inGame ? townTrack(hourNow()) : 'login';
  const levels = {}; let pending;
  const talking = !!dlgQ;
  const mix = BGM.vol * (talking ? .48 : room ? .74 : 1);
  const song = k => mix * ({ morning: .82, atlas: .72, evening: .87, piano: .8 }[k] ?? .82);
  if (!intro && FX.opts.vol > 0 && FX.opts.music) {
    let want = haunted ? 'haunt' : room?.rk === 'bar' ? 'login' : slot;
    if (BGM.raw[want] === 0 && inGame && !haunted) {
      if (!BGM.loading[want]) bgmLoad(want, ac);
      want = slot === 'piano' ? 'night' : 'day';
    }
    // Keep the previous song audible while the next one downloads.
    if (!BGM.buf[want]) {
      pending = want; bgmLoad(want, ac);
      const prev = musicTracks.find(k => BGM.src[k] && k !== 'haunt' && k !== 'login');
      if (prev && inGame && !haunted) levels[prev] = song(prev);
    } else levels[want] = song(want);
  }
  if (m && !intro && !haunted && !room && FX.opts.ambience) {
    if (!FX.opts.liteAudio || slot === 'atlas' || slot === 'evening') levels.wind = .075;
    if (slot === 'morning') levels.birds = .6;
    if (slot === 'piano') levels.crickets = .085;
    levels.river = riverGain(m) * .68;
    if (levels.river) levels.wind *= .55;
    if (talking) for (const k of natureTracks) levels[k] = (levels[k] || 0) * .55;
  }
  let pan = 0;
  if (m && !intro && !haunted) pan = townScene(ac, m, room, slot, talking, levels) || 0;
  else { FX.scene('', false); lastHome = lastTownSlot = undefined; }
  for (const k of [...musicTracks, ...natureTracks]) {
    const target = (levels[k] || 0) * Math.max(0, Math.min(1, FX.opts.vol));
    if (target && BGM.src[k] && BGM.buf[k].sampleRate !== (FX.opts.liteAudio ? 16000 : 24000) && audioDecoders.has(BGM.buf[k].sampleRate)) {
      const old = BGM.src[k], gain = BGM.gain[k];
      gain.gain.setTargetAtTime(0, ac.currentTime, .1); old.stop(ac.currentTime + .5);
      old.onended = () => { old.disconnect(); gain.disconnect(); };
      BGM.src[k] = BGM.gain[k] = BGM.buf[k] = null;
    }
    if (!target && !BGM.src[k] && k !== pending) BGM.buf[k] = null;
    if (target > 0 && !BGM.src[k]) {
      if (!BGM.buf[k]) { bgmLoad(k, ac); continue; }
      const g = ac.createGain(), s = ac.createBufferSource(); g.gain.value = 0;
      if (k === 'river' && ac.createStereoPanner && !FX.opts.liteAudio) {
        g.spatial = ac.createStereoPanner(); g.connect(g.spatial); g.spatial.connect(ac.destination);
      } else g.connect(ac.destination);
      s.buffer = BGM.buf[k]; s.loop = true; s.connect(g); s.start();
      BGM.src[k] = s; BGM.gain[k] = g;
    }
    const g = BGM.gain[k]; if (!g) continue;
    if (g.spatial) g.spatial.pan.setTargetAtTime(pan, ac.currentTime, .16);
    g.gain.value = Math.max(0, g.gain.value + (target - g.gain.value) * (talking ? .25 : .075));
    if (target === 0 && g.gain.value < .001) { try { BGM.src[k].stop(); } catch { } BGM.src[k].disconnect(); g.disconnect(); BGM.src[k] = BGM.gain[k] = null; BGM.buf[k] = null; }   // faded out: let the buffer go
  }
}
setInterval(bgmTick, 100);
// login music: try to start at page load (allowed when the browser trusts the site); otherwise it starts on the very first touch/click/key
try { FX.ensure(); } catch { }
setInterval(() => { try { if (!me) FX.ensure(); } catch { } }, 1000);
['click', 'pointerup', 'touchend', 'keyup'].forEach(e => addEventListener(e, () => { try { FX.ensure(); } catch { } }, { passive: true }));
const dayNow = () => { const c = G.clock || { dawn: 0, dusk: 24, dayMin: 24 }, mid = (c.dayMin + (24 - c.dusk) * (G.dayMs / 60000 - c.dayMin) / (24 - (c.dusk - c.dawn))) * 60000; return Math.floor((Date.now() + clockOff + (wd?.toff || 0) + G.dayMs - mid) / G.dayMs); };
const isInside = rid => { const m = P.get(myId); return !!m && roomOf(m.x, m.y)?.id === rid; };
const FORCE_PHASE = new URLSearchParams(location.search).get('phase');   // ?phase=0.95 previews a time of day
const isOpen = (kind, h = hourNow()) => { const o = G?.hours[kind]; return !o || (h >= o[0] && h < o[1]) || (o[1] > 24 && h < o[1] - 24); };   // past 24 = after midnight (the bar)
setInterval(() => {
  if (!wd || !G) return;
  const h = hourNow();
  paintCardClock(h);
  twins99();
  { const l = dkLv(P.get(myId)); document.body.classList.toggle('drunk1', l === 1); document.body.classList.toggle('drunk2', l === 2);
    const pn = performance.now(); for (const [id, s] of P) { const dl = dkLv(s); if (dl && !(s.bubble && pn < s.bt) && Math.random() < (dl === 2 ? .12 : .05)) { s.bubble = ['ฮึก!', 'ฮึ๊ก~', 'อึ๊ก!'][Math.random() * 3 | 0]; s.bt = pn + 1400; if (id === myId) FX.play('plop'); } } }   // 🥴 drunk people hiccup now and then (everyone sees it)   // 🥴 the screen sways while drunk
  const dt = me?.date; $('#clock').innerHTML = `${dt ? `<span>📅 ${dtTxt(dt)}</span><i> · </i>` : ''}<span>🕐 ${hhmm(h)} · 👥 ${wd.on}</span>`;
  document.querySelectorAll('.qcd').forEach(el => { const t = qcdTxt(+el.dataset.t); if (el._q !== t) el.textContent = el._q = t; });
  document.querySelectorAll('.cd').forEach(el => {
    const left = Math.max(0, Math.ceil((+el.dataset.t - (Date.now() + clockOff)) / 1000));
    el.textContent = left > 0 ? `อีก ${left >= 60 ? Math.floor(left / 60) + ' นาที ' : ''}${left % 60} วิ` : 'พร้อมเก็บเกี่ยว!';
  });
}, 500);

document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => b.dataset.open === 'chat' ? openChatBox() : openPanel({ kind: b.dataset.open }));
function openChatBox() { foldChat(false); setTimeout(() => $('#cbIn').focus(), 30); }
$('#panelX').onclick = closePanel;
$('#mini').onclick = () => { if (!G) return; mapZoom = 1; openMap(); };
// the status card folds down to a small strip (face, money, slim bars); folded by default on phones
const PORTRAIT_MQ = matchMedia('(max-width:600px) and (orientation:portrait)');
// notices go in the open ground just under the player's feet (the camera keeps the player in the middle), below the
// left column (status card, quest box, nav/chat/mail): they used to sit at 34% height, on top of the quest list
function placeNotices() {
  const box = $('#notices'); if (!box) return;
  if (!box.children.length || !P.get(myId)) return void (box._box = null);
  const on = c => document.body.classList.contains(c), clr = () => { for (const k of ['left', 'top', 'right', 'bottom']) box.style.removeProperty(k); };
  if (['pnOn', 'mapOn', 'dlgOn2', 'mgOn', 'fcOn'].some(on)) { box._box = null;   // talks / mini-games: CSS puts it on their edge
    clr(); popShape(box, ''); const map = mapOpen(), w = (map ? $('#mapView') : on('pnOn') ? $('#panel .sheet') : null)?.getBoundingClientRect(); if (!w?.height) return;
    const y = w.top - box.offsetHeight - 8; if (y >= 6) return void box.style.setProperty('top', Math.round(y) + 'px', 'important');   // a window is open: just above it when there is room (user-set 23 Dec: never in the way)
    const { q } = popPlace(box, innerWidth / 2, h => Math.max(w.top, 0) + 12 + h / 2, { top: true, till: innerHeight * (innerHeight < 480 ? 1 : .62), over: map ? '#mapView button,#mapView input' : '#panel button,#panel input,#panel select,#panel textarea,#panelX', shapes: ['', 's', 't'] }); box._box = null; if (q === 3) return;   // a tall one: on its title or in a gap, off every button of it
    clr(); popShape(box, ''); const x = $('#panelX')?.getBoundingClientRect(), b = box.getBoundingClientRect(); if (x?.height && b.top < x.bottom + 4 && b.bottom > x.top - 4 && b.right > x.left - 6) box.style.setProperty('top', Math.round(x.bottom + 8) + 'px', 'important'); return;   // buttons everywhere: at least off its close button
  }
  const s = popSelf(true), old = box._box && [...box.children].find(e => e._y !== undefined), stay = old ? box._box.top + old._y - old.offsetTop * (box.currentCSSZoom || 1) : undefined;   // the one you are reading stays where it is when another comes or goes
  const r = popPlace(box, innerWidth / 2, h => (s ? s.bottom : innerHeight / 2 + 60) + 12 + h / 2, { top: true, way: true, stay, push: '.shareChip,#fcChip' + ($('#notices>.notice:not(.routine)') ? ',.gf' : ''), shapes: ['', 's', 't'] });   // just under your feet, or the nearest empty place, narrower if need be (windows / talks / mini-games: CSS puts it on their edge). → how it fits, see noticeRoom
  for (const e of box.children) e._y = e.offsetTop * (box.currentCSSZoom || 1); return r;
}
addEventListener('resize', () => { try { placeNotices(); } catch { } });
// 📐 left column (status card + quest + story, then ✉️ / chat under it): measured on screen (works with the --uiz zoom), and kept
// above the fixed walk stick: when it would reach the stick, the card goes 'tight' (one quest line, story title only; tap the quest title for all)
// and ✉️ moves beside the walk stick instead of under the card (15 Dec)
function untight() { $('#card').classList.remove('tight'); const ms = $('#msLine'); if (ms?.dataset.af) { ms.classList.remove('fold'); delete ms.dataset.af; } }
// what sits at the bottom-left under the left column: the walk stick, or the action buttons when left-handed
function stickBox() { if (document.documentElement.classList.contains('lefty')) { const t = $('#thumbs'); if (!t || !t.getClientRects().length) return null; const r = t.getBoundingClientRect(), a = $('#actBtn')?.getBoundingClientRect(); return a && a.height ? { left: r.left, right: r.right, top: Math.min(a.top, r.bottom - 90), bottom: r.bottom, width: r.width, height: r.height, lefty: 1 } : null; }
  return stickBox0(); }
function stickBox0() { const st = $('#stick'); if (!st || !document.body.classList.contains('joyfix') || getComputedStyle(st).display === 'none') return null; const r = st.getBoundingClientRect(); return r.height ? r : null; }
const placeLog = () => { const cd = $('#card'), db = $('#docBack'), ev = $('#eventBar'), feed = $('#feed'), sr = stickBox(), MAIL = 52;
  let cr = cd.getBoundingClientRect();
  const lim = !sr ? 0 : cr.right > innerWidth / 2 - 40 ? Math.min(sr.top - MAIL - 12, innerHeight / 2 - 56) : sr.top - MAIL - 12;   // narrow phones: the card reaches the middle, so it also stops above the player's head
  if (!sr) untight();
  else if (cd.classList.contains('tight')) { if (placeLog.full && cr.top + placeLog.full <= lim) { untight(); cr = cd.getBoundingClientRect(); } }
  else { placeLog.full = cr.height; if (cr.height && cr.bottom > lim) { cd.classList.add('tight'); cr = cd.getBoundingClientRect(); } }
  if (sr && cd.classList.contains('tight') && cr.bottom > sr.top - 6) { const ms = $('#msLine'); if (ms && !ms.classList.contains('fold')) { ms.classList.add('fold'); ms.dataset.af = 1; cr = cd.getBoundingClientRect(); } }   // very low screens: the story box folds to its 📖 too (not saved)
  let top = cr.bottom + 6; if (db && !db.classList.contains('hidden')) { const r = db.getBoundingClientRect(); if (r.top >= top - 8) top = Math.max(top, r.bottom + 6); }   // the chat goes under 💼 back-to-work
  if (ev) ev.style.removeProperty('top');   // phones: the event line sits on the very top (style.css), the HUD moves down under it
  if (!feed.dataset.mv) { const side = sr && top + MAIL > sr.top - 6; feed.classList.toggle('side', !!side);
    if (side) { feed.style.left = Math.round(sr.lefty ? sr.right + 6 : sr.left + sr.width * 1.26 + 6) + 'px'; feed.style.top = Math.round(Math.min(sr.bottom, innerHeight - 4) - Math.max(MAIL, $('#mailFab')?.getBoundingClientRect().height || 0)) + 'px'; } /* beside the walk stick, just outside its touch circle (1.8 × reach) */ else { feed.style.removeProperty('left'); if (sr) top = Math.max(cr.bottom + 1, Math.min(top, sr.top - feed.getBoundingClientRect().height)); feed.style.top = Math.round(top) + 'px'; } }   // (a few px short of room: closer to the card, not onto the stick)
  document.body.style.setProperty('--cardW', Math.round(cr.right) + 'px'); const tr = $('#topRight'); if (tr) { const r = tr.getBoundingClientRect(); document.body.style.setProperty('--miniW', Math.round(r.width) + 'px'); document.body.style.setProperty('--trBot', Math.round(r.bottom + 8) + 'px'); } };
addEventListener('resize', () => placeLog());
let plQ = 0, plM; function placeLogSoon(moved) { plM ||= moved; if (!plQ) plQ = requestAnimationFrame(() => { const f = $('#feed').style, was = f.top + f.left, m = plM; plQ = 0; plM = null; try { placeLog(); if (STG.cur) stgTick(); if (m || was !== f.top + f.left || $('#notices').firstChild) $('#reqs').firstChild ? reqSync() : popMoved(); } catch { } }); }   // (the buttons moved: a card, a question or a notice that stands there now steps aside in the same moment)
{ const ask = placeLogSoon;   // card grew/shrank (quest text, fold) or the screen changed: re-place once per frame at most
  const layoutObserver = new ResizeObserver(ask); for (const e of document.querySelectorAll('#card,#topRight,#feed,#cbOpen,#chatBox,#thumbs button')) layoutObserver.observe(e);   // (or the chat opened, its count grew, a button came)
  addEventListener('uifit', () => { untight(); placeLog.full = 0; ask(); }); }
const setCard = mini => { $('#card').classList.toggle('mini', mini); placeLog(); try { localStorage.setItem('lt_card', mini ? '1' : '0'); } catch { } };
$('#qBox .qHead').addEventListener('click', e => { if (e.target.closest('#cardToggle') || !$('#qBox').classList.contains('nb') && !$('#card').classList.contains('tight')) return; FX.play('click'); $('#qBox').classList.toggle('all'); });   // phones: the starter list shows only the current step; tap the title for all
$('#cardToggle').onclick = e => { e.stopPropagation(); FX.play('click'); setCard(!$('#card').classList.contains('mini')); };
{ let c = null; try { c = localStorage.getItem('lt_card'); } catch { } setCard(c === null ? innerWidth < 700 && innerHeight > innerWidth : c === '1'); }
// what each bar means and how to fill it
const BAR_HELP = {
  energy: ['⚡', 'พลังงาน: ใช้ตอนทำงาน/ตกปลา/เรียน · เพิ่มได้จาก 🎡 เล่นเครื่องเล่นในสวนสนุก หรือ 🛏️ นอนที่เตียงในบ้าน · 🪑 นั่งพักฟื้นได้นิดหน่อยถึงครึ่งหลอด (อาหารไม่เพิ่มพลังงาน)'],
  hunger: ['🍗', 'ความอิ่ม: ลดลงเรื่อยๆ · เพิ่มได้จากการกินอาหาร (ร้านอาหาร ตลาด สั่งในมือถือ หรือของในกระเป๋า 🎒) ถ้าหิวนานเลือดจะลด'],
  health: ['❤️', 'สุขภาพ: ลดเมื่อหิวนานหรือป่วย · เพิ่มได้จาก 🎡 สวนสนุก (สระว่ายน้ำดีที่สุด), กินให้อิ่มเกิน 60, ชุดปฐมพยาบาล 🩹, นอนเตียงให้หมอรักษา'],
  happy: ['😊', 'ความสุข: ลดลงเรื่อยๆ ถ้าต่ำกว่า 20 จะทำงานไม่ได้ · เพิ่มได้จากกินของที่อยากกิน 🤤, นั่งม้านั่งที่จัตุรัส, คุยแชท, โทรหาเพื่อน, บริจาคให้ขอทาน, นอนบ้านตัวเอง'],
};
document.querySelectorAll('[data-bar]').forEach(b => b.onclick = e => { e.stopPropagation(); const [ic, t] = BAR_HELP[b.dataset.bar]; FX.play('click'); popup(`${ic} ${me ? Math.floor(me[b.dataset.bar] ?? 100) + ' · ' : ''}${t}`, [['เข้าใจแล้ว', 'good', () => {}]], 12000); });
// cancel the yellow guide arrow (button under the status card)
function paintNav() {
  const b = $('#navX');
  if (!guide || guide.alms) { b.classList.add('hidden'); return; }   // 🙏 the alms round has its own chip
  if (b.classList.contains('hidden')) setTimeout(popMoved, 80);   // (once it floats over your head) nothing stays on it
  b.classList.remove('hidden'); b.setAttribute('aria-label', tr('ยกเลิกนำทาง'));
  b.innerHTML = `<b>${esc(guide.label || 'นำทาง')}</b><i></i><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6"/></svg>`;
}
// office runners: after an envelope is delivered, one tap walks you back to the office front desk for the next one
function paintDocBack() {   // 💼 gone: tap your own character instead (selfMenu in navmaps.js, user-set 12 Dec)
  const b = $('#docBack'); if (!b.classList.contains('hidden')) { b.classList.add('hidden'); placeLog(); }
}
function pinMine(c) {   // 📍 cancel-guide floats over your head (above the title), 💼 back-to-work under your feet
  const m = P.get(myId), nx = $('#navX'), db = $('#docBack'); if (!m) return;
  const x = Math.round(m.rx * TS - c.x) + 'px';
  if (!nx.classList.contains('hidden')) { nx.style.left = x; nx.style.top = Math.round((MYTAG || m.ry * TS - c.y - TS * 1.7) - 6) + 'px'; } MYTAG = 0;   // (no name over you, e.g. a hidden admin: just above the head, or there was no way to call the arrow off)
  if (!db.classList.contains('hidden') && db.style.getPropertyPriority('left') !== 'important') {   // (dragged by the player: stays where they put it) 💼 back-to-work sits under the status card (beside the folded 📖 if that is the last thing there), never over the quests
    const cd = $('#card'), cr = cd.getBoundingClientRect(), last = [...cd.children].filter(e => e.offsetParent && e.offsetHeight).pop(), lr = last?.getBoundingClientRect(), hr = $('#hud').getBoundingClientRect();
    const side = lr && lr.width < 90 && lr.bottom >= cr.bottom - 2, L = side ? lr.right + 8 : cr.left, T = side ? lr.top + (lr.height - db.offsetHeight) / 2 : cr.bottom + 6;
    const l = Math.round(L - hr.left) + 'px', t = Math.round(T - hr.top) + 'px'; if (db.style.left !== l) db.style.left = l; if (db.style.top !== t) { db.style.top = t; placeLog(); }
  }
}
makeDrag($('#docBack'), 'lt_docb');   // 💼 drag it anywhere (user-set 12 Dec); a tap still walks you to work
$('#docBack').onclick = () => { FX.play('click'); const wk = workTarget(me?.career); if (wk) setGuide(wk, false, true); else openPanel({ kind: 'career' }); paintDocBack(); };
$('#navX').onclick = () => { guide = null; FS.shut = 1; FX.play('click'); paintNav(); placeLog(); toast('ยกเลิกการนำทางแล้ว', '📍'); };
// fullscreen / landscape (Android Chrome & desktop; iOS only via "Add to Home Screen" + the manifest)
async function screenMode(mode) {
  const el = document.documentElement;
  try {
    if (mode === 'exit') { if (document.fullscreenElement) await document.exitFullscreen(); try { screen.orientation.unlock(); } catch { } return; }
    if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
    if (mode === 'landscape') { try { await screen.orientation.lock('landscape'); toast('ล็อกจอแนวนอนแล้ว', '🔄'); } catch { toast('อุปกรณ์นี้ล็อกแนวนอนไม่ได้ หมุนเครื่องเองได้เลย', '🔄', false); } }
    if (mode === 'free') try { screen.orientation.unlock(); } catch { }
  } catch { toast('เบราว์เซอร์นี้เปิดเต็มจอไม่ได้ (iPhone: แชร์ → เพิ่มไปยังหน้าจอโฮม)', '⛶', false); }
  setTimeout(resize, 300);
}
document.addEventListener('fullscreenchange', () => { if (panel?.kind === 'settings') refreshPanel(true); setTimeout(resize, 200); });
// side menu can be folded away (remembered on this device)
$('#mapX').onclick = closeMap;
$('#mapView').addEventListener('pointerdown', e => { if (e.target.id === 'mapView') closeMap(); });
$('#panel').addEventListener('pointerdown', e => { if (e.target === $('#panel')) closePanel(); });
// 📣 event banners: a swipeable strip on the phone home screen and the events app; tap opens the event
const EV_DIST = new Image(); lateImg(EV_DIST, 'assets/ev_dist.webp?v=1');   // 🗺️ shown only once the picture is uploaded
function evBanners() {
  const mo = new Date(Date.now() + 7 * 3600e3).getUTCMonth() + 1;
  const list = [...(EV_DIST.naturalWidth ? [['dist', 'openDist']] : []), ...(mo === 11 || mo === 12 ? [['xmas', 'openCal']] : []), ['auc', 'openAuc'], ['home', 'openHomes'], ['fish', 'openCal']];
  return `<div class="evBan">${list.map(([k, fn]) => `<img src="assets/ev_${k}.webp?v=1" alt="" data-m='{"fn":"${fn}"}'>`).join('')}</div><div class="evDots">${list.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>`;
}
document.addEventListener('scroll', e => { const b = e.target; if (!b.classList?.contains('evBan')) return; const i = Math.round(b.scrollLeft / (b.clientWidth + 8)); b.nextElementSibling?.querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k === i)); }, true);   // ● the dots under the banner follow the swipe
setInterval(() => { const b = document.querySelector('.evBan'); if (!b || b.matches(':hover') || b._touch > Date.now()) return; const n = Math.round(b.scrollLeft / b.clientWidth) + 1; b.scrollTo({ left: n * b.clientWidth >= b.scrollWidth - 2 ? 0 : n * b.clientWidth, behavior: 'smooth' }); }, 4500);
document.addEventListener('touchstart', e => { const b = e.target.closest?.('.evBan'); if (b) b._touch = Date.now() + 8000; }, { passive: true });
