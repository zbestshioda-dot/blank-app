'use strict';
// 🗂️ panels (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ panels
let phoneOrigin = false;
let panelOpenT = 0;
// Restore only browsing state. Never restore a transaction or a selection to purchase.
const menuPositions = new Map();
const rememberMenus = new Set('achv folks journal career plantshop toolshop furnshop fashion barber arcade auras cstore dealer petshop tshop bakery restaurant balloon eggbook pshop spon news kitchen hospital craft'.split(' '));
const menuKeys = ['_page', '_filter', '_q', 'ptab', 'ftab', 'vtab', 'petab', 'oc', 'bt', 'gt', 'kt', 'care', 'workshop', 'n'];
const menuPositionKey = p => p.kind === 'folks' && p.tab === 'story' ? 'folkStories' : p.kind;
function rememberPosition() {
  if (!panel || !rememberMenus.has(panel.kind)) return;
  const body = $('#panelBody');
  const saved = { owner: myId, scroll: body.parentElement.scrollTop };
  for (const key of menuKeys) if (panel[key] != null) saved[key] = panel[key];
  menuPositions.set(menuPositionKey(panel), saved);
}
function openPanel(p) {
  if (me?.career === 'shaman' && (p.kind === 'staff' && STN(p.st)?.career !== 'fishing' || p.kind === 'player' && P.get(p.pid)?.npc)) {   // 🧿 nobody dares talk to a shaman
    const o = p.kind === 'player' ? P.get(p.pid) : STAFF_AT[p.st]; return toast(`😨 ${o?.short || o?.name || 'NPC'} ตัวสั่น ไม่กล้าคุยกับหมอผี...`, '🧿', false);
  }
  if (document.activeElement?.id === 'pFindQ') document.activeElement.blur();
  if (p.kind === 'chat') p.sig = 'x';
  if (p.kind === 'player') { const o = P.get(p.pid); if (o && !o.npc) send({ t: 'info', id: p.pid }); }
  if (p.kind === 'achv' || p.kind === 'profile') send({ t: 'achsync' });   // unlock goals already reached (the server only checks when a number goes up)
  if (p.kind === 'gems' || p.kind === 'topup' && !payRes) send({ t: 'pay', op: 'view' });   // 💎 prices + my orders
  if (p.kind === 'phone') phoneOrigin = true;
  $('#panel').classList.toggle('fromPhone', phoneOrigin);
  if (phoneOrigin && !$('#phoneBack')) {
    const back = document.createElement('button');
    back.id = 'phoneBack';
    back.textContent = '‹ ' + tr('มือถือ');
    back.onclick = () => openPanel({ kind: 'phone' });
    $('#panelBody').before(back);
  }
  if (p.kind === 'bag' && panel?.kind !== 'bag') FX.play('bag');
  else if (!panel && p.kind !== 'lbook') FX.play('open');
  const diffP = !panel || panel.kind !== p.kind || panel.st !== p.st || menuPositionKey(panel) !== menuPositionKey(p);
  if (diffP) rememberPosition();
  const saved = diffP && menuPositions.get(menuPositionKey(p));
  const restore = saved && saved.owner === myId && (!p.tab || p.kind === 'folks') && !p.brief && !menuKeys.some(key => p[key] != null);
  if (restore) {
    for (const key of menuKeys) if (saved[key] != null && p[key] == null) p[key] = saved[key];
  }
  if (diffP) { TRYON = TRYX = null; tryPrev(); } panel = p; panelSig = ''; panelOpenT = performance.now(); if (diffP) { const b = $('#panelBody'); if (b) b.innerHTML = ''; } $('#panel').classList.remove('hidden'); $('#panel').classList.toggle('phMode', p.kind === 'phone'); $('#panel').classList.toggle('sp', SP_KINDS.has(p.kind)); $('#panel').classList.toggle('bagMode', p.kind === 'bag' && p.gtab !== 'wear'); $('#panel').classList.toggle('soc', !!p.soc); $('#panel').classList.toggle('bookMode', p.kind === 'lbook'); refreshPanel(true);
  if (diffP) $('#panelBody').parentElement.scrollTop = restore ? saved.scroll : 0;
  if (p.kind === 'chat' && !TOUCH_UI) setTimeout(() => $('#chatIn')?.focus(), 50);   // phones: no keyboard until they tap the box (it would push the sheet up)
}
function closePanel() {
  rememberPosition();
  if (phoneOrigin) {
    phoneOrigin = false;
    phQ = '';
    $('#panel').classList.remove('fromPhone');
  }
  if (panel) FX.play('close');
  panel = null;
  TRYON = TRYX = null;
  tryPrev();
  $('#panel').classList.add('hidden');
  svClose();
  drainPhoneNotices();
}
// 👗 fashion shop: try an outfit on your own in-world character (client-only, no server state). Tap again / buy / close to revert.
let tryTold = 0;   // how to stop trying is said once: the line lies over the picture
function tryOnToggle(id, root) {
  if (!G?.outfitDefs?.[id]) return;
  TRYON = (TRYON && TRYON.of === id) ? null : { of: id, dye: 0 };
  FX.play('click');
  (root || document).querySelectorAll('.look.trying').forEach(e => e.classList.remove('trying'));
  if (TRYON) { try { (root || document).querySelector(`canvas[data-try="${CSS.escape(id)}"]`)?.closest('.look')?.classList.add('trying'); } catch { }
    if (!tryTold++) toast(`👗 กำลังลองชุด "${ofName(G.outfitDefs[id]) || id}" — ดูตัวอย่างด้านบน · แตะชุดเดิมเพื่อยกเลิก`, '👀');
  } else toast('↩️ เลิกลองชุด กลับไปชุดเดิม', '👚');
  tryPrev();
}
// 🚗🛋️ tap a car / paint colour / furniture picture: preview it with my character (client-only, like the outfit try-on)
function tryXToggle(x, c, root) {
  const same = TRYX && JSON.stringify(TRYX) === JSON.stringify(x); TRYON = null; TRYX = same ? null : x; FX.play('click');
  (root || document).querySelectorAll('.look.trying').forEach(e => e.classList.remove('trying'));
  if (TRYX) { c?.closest('.look')?.classList.add('trying'); if (!tryTold++) toast('ดูตัวอย่างด้านบน · แตะรูปเดิมอีกครั้งเพื่อปิด', '👀'); }
  tryPrev();
}
function drawTryX(g, W, H, step) {
  const me0 = { ...(P.get(myId) || {}), id: -1, g: me.gender, lk: me.look || {}, ps: 0, pt: 0, whlT: 0, pose: '' };
  if (TRYX.car) {
    const v = G.shop.vehicles[TRYX.car], sp = vehSpr(TRYX.car, 'side'); if (!v || !sp) return;
    const T = Math.min(56, (W - 30) / (sp[2] / atlas.tile * (VEH_SCALE[TRYX.car] || 1)), (H - 70) / (sp[3] / atlas.tile * (VEH_SCALE[TRYX.car] || 1)));
    const oc = ctx, ot = TS; ctx = g; TS = T; VEH_HUE = TRYX.hue || 0;
    try { drawRide({ ...me0, veh: TRYX.car }, v, W / 2, H - 22 + (v.kind === 'heli' ? T * 1.2 : 0), T * 1.55 / CH_REF, 'side', 'left'); } finally { ctx = oc; TS = ot; VEH_HUE = 0; }
  } else if (TRYX.furn) {
    const sp = atlas?.sprites?.[furnSpr(TRYX.furn)]; if (!sp) return;
    const wT = sp[2] / atlas.tile, hT = sp[3] / atlas.tile, T = Math.min(48, (W - 80) / wT, (H - 30) / Math.max(hT, 1.7)), fw = wT * T, fh = hT * T, fx = W - 14 - fw;
    g.imageSmoothingEnabled = false; g.drawImage(atlasImg, sp[0], sp[1], sp[2], sp[3], fx, H - 20 - fh, fw, fh);
    drawCharTo(g, me0, Math.min(fx - 22, W * .3), H - 20, T * 1.55 / CH_REF, 'front', 0);
  }
}
// 👗 the shop sheet covers the in-world character, so show a floating live preview of my own character wearing the outfit being tried on
let tryPrevRAF = 0;
function tryPrev() {
  let el = document.getElementById('tryPrev');
  if (!(TRYON || TRYX) || !me) { if (el) el.remove(); if (tryPrevRAF) { cancelAnimationFrame(tryPrevRAF); tryPrevRAF = 0; } return; }
  if (!el) { el = document.createElement('canvas'); el.id = 'tryPrev'; document.body.appendChild(el); }
  const mk = TRYON?.of === MASK_OF, ew = TRYX || mk ? 260 : 160, eh = TRYX ? 180 : 200; if (el.width !== ew || el.height !== eh) { el.width = ew; el.height = eh; }   // mk: its little masks need room at the sides, and it brings its own light
  if (tryPrevRAF) { cancelAnimationFrame(tryPrevRAF); tryPrevRAF = 0; }
  const g = el.getContext('2d');
  (function draw(t) {
    if (!(TRYON || TRYX) || !me || !document.getElementById('tryPrev')) { tryPrevRAF = 0; return; }
    tryPrevRAF = requestAnimationFrame(draw);
    const W = el.width, H = el.height; g.clearRect(0, 0, W, H);
    if (!mk) { const gr = g.createRadialGradient(W / 2, H * .55, 8, W / 2, H * .55, W * .6); gr.addColorStop(0, 'rgba(255,236,170,.6)'); gr.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const rw = TRYX ? W * .42 : 42;
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(W / 2, H - 18, rw, 10, 0, 0, 7); g.fill();
    g.fillStyle = '#e9c98a'; g.beginPath(); g.ellipse(W / 2, H - 21, rw - 3, 8, 0, 0, 7); g.fill(); g.strokeStyle = '#a9742f'; g.lineWidth = 2; g.stroke(); }
    if (!chImg || !CH_ATLAS) return;
    const step = Math.floor(t / 150) % 4, bob = Math.abs(Math.sin(t / 150 * Math.PI / 2)) * 1.5;
    if (TRYX) { if (atlasImg) drawTryX(g, W, H, step); return; }
    drawWorn(g, { id: 3, g: me.gender, lk: me.look || {}, of: TRYON.of }, W / 2, H - (mk ? 30 : 22) - bob, mk ? 140 : 165, t, step);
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
// 🧭 menus tied to a spot in town (a bed, a door, a plot…): if that spot is gone, close quietly instead of showing an error (UI audit M4)
const PANEL_CTX = new Set(['bed', 'cbed', 'hbed', 'hstair', 'coop', 'door', 'fairgame', 'gate', 'gplot', 'lot', 'merit', 'staff', 'yzone', 'player', 'ride', 'mod']);
// boxes inside the panel the player scrolled (only these keep their place on a refresh; reading scrollTop on every element was slow)
// body.pnOn / dlgOn2 / mgOn mirror '#panel / #dlg / #mg is open' for CSS (was body:has(#panel:not(.hidden)) …: :has on <body> re-checked on every change)
for (const [id, cl] of [['panel', 'pnOn'], ['dlg', 'dlgOn2'], ['mg', 'mgOn'], ['fishCue', 'fcOn'], ['hamMenu', 'hamOn'], ['login', 'loginOn'], ['ticker', 'tkOn'], ['runWin', 'runOn'], ['mapView', 'mapOn']]) { const watch = () => { const e = document.getElementById(id); if (!e) return setTimeout(watch, 400); const f = () => document.body.classList.toggle(cl, !e.classList.contains('hidden')); new MutationObserver(f).observe(e, { attributes: true, attributeFilter: ['class'] }); f(); }; watch(); }
const PSCR = new Set(); addEventListener('scroll', e => { if (e.target.nodeType === 1 && e.target.closest?.('#panelBody')) PSCR.add(e.target); }, { capture: true, passive: true });
function refreshPanel(force) {
  if (!panel || !me) return;
  if (panel.kind === 'lbook' && performance.now() < lbHoldT) { clearTimeout(lbLate); lbLate = setTimeout(() => refreshPanel(), lbHoldT - performance.now() + 30); return; }   // 📖 don't redraw under a cover / page that is still moving
  if (!force && performance.now() < panelTouchT) { panelLate = true; return; }
  panelLate = false;
  let html = ''; try { html = renderPanel(panel) || ''; } catch (e) { if (PANEL_CTX.has(panel.kind)) return closePanel(); console.error('renderPanel', panel?.kind, e); html = '<div class="sub">⚠️ โหลดหน้านี้ไม่สำเร็จ ลองปิดแล้วเปิดใหม่อีกครั้ง</div>'; }
  if (panel.soc) html = socHead(panel.kind) + html.replace(/<h2>[\s\S]*?<\/h2>/, '');
  if (panel.st && me && panel.kind !== 'bag' && panel.kind !== 'staff') html = html.replace('</h2>', `<small class="wal">🪙 ${money(me.money)}</small></h2>`);   // the HUD is covered on phones: show the wallet on the title
  const stf = panel.st && STAFF_AT[panel.st];
  if (stf) html = html.replace('</h2>', `</h2><div class="npcSay"><canvas class="npcFace" data-staff="${stf.id}" width="48" height="56"></canvas><div data-m="${svJ({ fn: 'svTalk', st: panel.st })}"><b>${esc(stf.name)}</b>${esc(stf.line(me))}<i class="npcTk">💬</i></div>${TTS_ON && FX.opts.voice ? `<button class="ttsBtn" data-tts="${esc(stf.line(me))}" data-who="${stf.id}" aria-label="ฟังเสียง">🔊</button>` : ''}</div>`);
  if (!force && html === panelSig) return svPopDraw();
  const ae = document.activeElement;
  if (!force && ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.id === 'bagSort') && $('#panelBody').contains(ae)) { if (panel.kind === 'chat') { const box = $('#chatMsgs'); if (box) box.innerHTML = chatHtml(); } if (ae.id === 'svQ') { svFound($('#panelBody')); svPopDraw(); } return; }
  panelSig = html;
  const body = $('#panelBody'); const keep = ae && body.contains(ae) && ae.id ? { id: ae.id, v: ae.value, s: ae.selectionStart } : null;
  const scroll = body.parentElement.scrollTop;
  const keepSc = [...PSCR].filter(e => body.contains(e) && (e.scrollTop > 0 || e.scrollLeft > 0)).map(e => { const k = scKey(e); return [k, [...body.querySelectorAll(k)].indexOf(e), e.scrollTop, e.scrollLeft]; });
  const selling = panel.kind === 'stalls' && body.querySelector('#stItem')?.value;
  const drafts = [...body.querySelectorAll('input[id]:not([type=checkbox]):not([type=range]):not(#pFindQ),textarea[id]')].filter(e => e.value).map(e => [e.id, e.value, e.defaultValue]);   // typed text survives a refresh (mobile keyboard closed = not focused)
  const dK = t => (t || '').replace(/[^\p{L}\p{M}\p{N}]/gu, ''), openD = [...body.querySelectorAll('details[open] > summary')].map(e => dK(e.textContent));   // emoji may turn into icons after drawing: compare letters only   // sections the player opened stay open (they used to snap shut on every refresh)
  body.dataset.menu = panel.kind;
  body.innerHTML = html; bindPanel(body); panelFind(body);
  if (openD.length) for (const sm of body.querySelectorAll('details > summary')) if (openD.includes(dK(sm.textContent)) || openD.includes(dK(window.tr?.(sm.textContent.trim())))) sm.parentElement.open = true;
  // Picking a goal below the fold should reveal its milestones immediately.
  const selected = panel.kind === 'dreams' && panel.goal !== me.lifeGoal;
  if (selected) panel.goal = me.lifeGoal;
  if (selected || scroll) body.parentElement.scrollTop = selected ? 0 : scroll;   // 0 stays 0: skip the write (a forced layout)
  PSCR.clear();
  for (const [id, v, d0] of drafts) { const n = document.getElementById(id); if (n && (!n.value && (n.tagName === 'TEXTAREA' || n.type === 'text' || !n.type || n.type === 'search') || n.type === 'number' && v !== d0 && n.defaultValue === d0)) n.value = v; }   // a number the player changed (market qty/price) stays put while its default is the same
  for (const [k, i, t, l] of keepSc) { const e = body.querySelectorAll(k)[i]; if (e) { e.scrollTop = t; e.scrollLeft = l; } }
  if (keep) { const n = document.getElementById(keep.id); if (n) { n.value = keep.v; n.focus(); try { n.setSelectionRange(keep.s, keep.s); } catch { } } }
  if (panel.kind === 'stalls') {
    const item = body.querySelector('#stItem');
    if (item && selling && [...item.options].some(o => o.value === selling)) item.value = selling;
    stallPreview(body);
  }
  if (panel.kind === 'tpass' && !keepSc.length) { const sc = body.querySelector('.vpScroll'), c = sc?.querySelector('.vpCol:not(.on)') || sc?.lastElementChild; if (c) sc.scrollLeft = c.offsetLeft - sc.offsetLeft - 60; }
  for (const id of ['chatMsgs', 'callMsgs']) { const cm = document.getElementById(id); if (cm) cm.scrollTop = cm.scrollHeight; }
  svPopDraw();
}
// 🔍 long lists (bag, shops, ranks…): a search box on top that hides what does not match (display only, nothing sent)
const PF_SEL = '.bagSlots .bslot:not(.empty), .list > .item, .looks > .look';
function panelFind(body) {
  if (!panel || panel.kind === 'phone' || panel.kind === 'chat' || body.querySelector('#bagSrch,#mSearch,.noFind')) return;   // the bag has its own search box
  const pageSizes = { achv: 6, folks: innerHeight < 500 ? 4 : 6, career: me.mis ? 3 : 6, tguide: 4, merit: innerHeight < 500 ? 6 : 8, fishclub: innerHeight < 500 ? 18 : 20,
    auras: 4, eggbook: 10, spon: 6, kitchen: 4, mail: 2,
    folkgift: 8, journal: innerHeight < 500 ? 10 : 8, craft: 4 };
  const size = pageSizes[panel.kind];
  if (panel.kind === "tguide" && panel._page == null) panel._page = Math.floor((me.tg?.c || 0) / size);
  const selectors = { folks: '.folkRow', journal: '.jEntry', mail: '.mailItem' };
  const all = [...body.querySelectorAll(selectors[panel.kind] || PF_SEL)];
  if (all.length < 12 && (!size || all.length <= size)) return;
  const top = [...body.children].find(c => c.contains(all[0])); if (!top) return;
  const w = document.createElement('div'); w.className = 'pFind';
  w.innerHTML = '<input id="pFindQ" type="search" placeholder="🔍 ค้นหาชื่อ..." autocomplete="off" enterkeyhint="search"><span class="pfN"></span>';
  top.before(w);
  const inp = w.firstChild, n = w.lastChild;
  const paged = size && all.length > size;
  const en = window.LT_LANG === 'en';
  const pageText = document.createElement('span');
  const empty = document.createElement('div');
  const filters = {
    achv: ['.done', en ? 'Claimed' : 'รับแล้ว', '.item:not(.done)', en ? 'Remaining' : 'ยังไม่รับ'],
    folks: ['.noTalk', en ? 'Not talked' : 'ยังไม่ได้คุย', '.noGift', en ? 'No gift yet' : 'ยังไม่ให้ของ']
  };
  if (panel.kind === 'folks' && panel.tab === 'story') {
    filters.folks = ['.story-on', en ? 'Active' : 'เล่นต่อ', '.story-locked', en ? 'Locked' : 'ยังล็อก', '.story-wait', en ? 'Tomorrow' : 'พรุ่งนี้', '.story-done', en ? 'Completed' : 'จบแล้ว'];
  }
  if (panel.kind === 'kitchen' && !['buy','slice'].includes(panel.kt)) {
    filters.kitchen = ['.readyDish', en ? 'Ingredients ready' : 'วัตถุดิบครบ', '.seaDish', en ? 'Seafood' : 'อาหารทะเล', '.sweetDish', en ? 'Desserts' : 'ของหวาน', '.mainDish', en ? 'Mains' : 'อาหารหลัก'];
  }
  const filter = filters[panel.kind];
  if (filter && paged) {
    const select = document.createElement('select');
    select.setAttribute('aria-label', en ? 'Filter' : 'กรองรายการ');
    select.add(new Option(en ? 'All' : 'ทั้งหมด', ''));
    for (let i = 0; i < filter.length; i += 2) select.add(new Option(filter[i + 1], filter[i]));
    select.value = panel._filter || '';
    select.onchange = () => {
      panel._filter = select.value;
      panel._page = 0;
      run();
    };
    w.insertBefore(select, inp);
  }
  if (paged) {
    w.classList.add('paged');
    empty.className = 'sub';
    empty.setAttribute('role', 'status');
    empty.textContent = en ? 'No results' : 'ไม่เจอ';
    w.after(empty);
    for (const offset of [-1, 1]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = offset < 0 ? '‹' : '›';
      button.setAttribute('aria-label', offset < 0 ? (en ? 'Previous' : 'ก่อนหน้า') : (en ? 'Next' : 'ถัดไป'));
      button.onclick = () => {
        panel._page += offset;
        run();
        w.scrollIntoView({ block: 'start' });
      };
      w.append(button);
      if (offset < 0) w.append(pageText);
    }
  }
  const run = () => {
    const q = (panel._q = inp.value).trim().toLowerCase();
    const matches = [];
    const activeFilter = filter && paged && filter.some((value, i) => i % 2 === 0 && value === panel._filter) ? panel._filter : '';
    for (const e of all) {
      // Quantity options would otherwise match every numeric search in the market.
      const source = panel.kind === 'stalls' ? e.querySelector('.nm') || e : e;
      const ok = (!activeFilter || e.matches(activeFilter)) && (!q || source.textContent.toLowerCase().includes(q));
      if (ok) matches.push(e);
      e.classList.toggle('pfHide', !ok);
    }
    const hit = matches.length;
    if (paged) {
      empty.hidden = hit > 0;
      const pages = Math.max(1, Math.ceil(hit / size));
      const page = panel._page = clamp(panel._page || 0, 0, pages - 1);
      matches.forEach((row, i) => row.classList.toggle('pfHide', Math.floor(i / size) !== page));
      pageText.textContent = (page + 1) + '/' + pages;
      pageText.previousSibling.disabled = !page;
      pageText.nextSibling.disabled = page === pages - 1;
      if (q) for (const row of matches.slice(page * size, (page + 1) * size)) {
        const group = row.closest('details');
        if (group) group.open = true;
      }
    }
    for (const list of body.querySelectorAll('.picker')) {
      const dock = list.nextElementSibling;
      if (dock?.classList.contains('pDock')) dock.hidden = !!list.querySelector('.sel.pfHide');
    }
    body.querySelectorAll('.bagSlots .bslot.empty').forEach(e => e.classList.toggle('pfHide', !!q));
    n.textContent = q && !paged ? (hit ? String(hit) : en ? 'None' : 'ไม่เจอ') : '';
  };
  inp.value = panel._q || '';
  inp.oninput = () => { panel._page = 0; run(); };
  run();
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
    if (fs && !chStill(() => chSrc(fs + ':down0'))) { if (c.isConnected) setTimeout(draw, 200); return; }   // its outfit picture is still loading: draw it once it is there
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); chStill(() => drawCharTo(g, { g: c.dataset.og || me.gender, lk: c.dataset.bald ? { hs: 'bald' } : c.dataset.og ? {} : me.look || {}, of: c.dataset.of }, 36, 92, 86 / CH_REF, 'front', 0));
  });
function stallPreview(root) {
  const item = root.querySelector('#stItem'), qty = root.querySelector('#stQty');
  const price = root.querySelector('#stPrice'), net = root.querySelector('#stNet');
  if (!net) return;
  const submit = root.querySelector('#stSubmit');
  const update = () => {
    const limit = G.items[item.value].base * 5, count = me.inv[item.value] || 0;
    qty.max = count;
    price.max = limit;
    const n = Number(qty.value), p = Number(price.value);
    submit.disabled = !Number.isInteger(n) || !Number.isInteger(p) || n < 1 || n > count || p < 1 || p > limit;
    if (submit.disabled) {
      net.textContent = tr('จำนวนหรือราคาไม่ถูกต้อง');
      return;
    }
    const each = Math.floor(p * .97);
    net.textContent = tr('รับสุทธิต่อชิ้น') + ' ' + money(each) + ' · ' +
      tr('ขายหมดทีละชิ้น') + ' ' + money(each * n);
  };
  item.onchange = qty.oninput = price.oninput = update;
  update();
}
function bindPanel(root) {
  if (panel?.kind === 'stalls') {
    root.querySelectorAll('[data-stall-qty]').forEach(select => {
      select.onchange = () => {
        panel.stallPick = { id: Number(select.dataset.stallQty), qty: Number(select.value) };
        refreshPanel(true);
      };
    });
  }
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
          c.innerHTML = bare ? `🛒 ซื้อ${q > 1 ? ` ×${q}` : ''} · ${money(tot)}` : b.innerHTML.replace(mm[0], q > 1 ? `×${q} · ${money(tot)}` : mm[0]); if (q > 1) c.disabled = tot > me.money + (panel.kind === 'cstore' && m.a === 'buy' ? Math.max(0, me.bank || 0) : 0); } else if (q > 1) c.innerHTML += ` ×${q}`; }
      dock.querySelector('.pActs').append(c); }
    dock.querySelectorAll('[data-pq]').forEach(x => x.onclick = () => { panel.pq = clamp(q + +x.dataset.pq, 1, 10); FX.play('click'); refreshPanel(true); });
    l.after(dock);
  });
  // 🏷️ classes instead of CSS :has() inside menus (each :has rule made every menu redraw re-check the whole list: ~25% of the layout time)
  root.querySelectorAll('.item').forEach(it => { if (it.querySelector(':scope>button:disabled')) it.classList.add('itDis'); });
  root.querySelectorAll('.em .fspr').forEach(c => c.closest('.em').classList.add('emSpr'));
  root.querySelectorAll('.list').forEach(l => { if (l.querySelector(':scope>.item')) l.classList.add('hasItem'); });
  root.querySelectorAll('.bagSlots').forEach(b => { if (b.querySelector(':scope>.bagEmpty')) b.classList.add('bsEmpty'); });
  root.querySelectorAll('.bagG').forEach(b => { if (b.querySelector('.bagEmpty')) b.classList.add('bgEmpty'); });
  root.querySelectorAll('.bagDet').forEach(b => { if (b.querySelector('.bdDiscard')) b.classList.add('hasDisc'); if (b.querySelector('.bdLocked')) b.classList.add('hasLock'); });
  { const sh = root.closest?.('.sheet'); if (sh && root.id === 'panelBody') {   // the window itself: what kind of content it holds (was .sheet:has(...))
    const q = s => !!root.querySelector(s);
    sh.classList.toggle('shQ', q(':scope > .list > .qitem')); sh.classList.toggle('shBag', q('#bagSrch')); sh.classList.toggle('shPick', q('.list.shop.picker'));
    sh.classList.toggle('shProf', panel?.kind === 'profile' || q(':scope > .pcG')); sh.classList.toggle('pcMine', !!q(':scope > .pTabs')); sh.classList.toggle('shDream', q('.dreams')); sh.classList.toggle('shWide', q('.fcSell,.obHelpList,.dsShop')); sh.classList.toggle('shShop', q('.dsShop,.gcHead')); sh.classList.toggle('shSv', q('.svShop')); sh.classList.toggle('shNp', q('.npPage')); } }
  bindStocks(root); bindWall(root); bindPay(root); svBind(root); npBind(root);
  { const vr = root.querySelector('#volRange'); if (vr) vr.oninput = () => { const p = Math.max(0, Math.min(100, +vr.value || 0)); FX.setOpt('vol', p / 100); const l = root.querySelector('#volLbl'); if (l) l.textContent = p + '%'; }; }
  // 📜 a long description under a place's title folds to 2 lines; tap to read it all (stays open while this menu is open)
  if (panel?.st) { const d = root.querySelector('h2 ~ .sub'); if (d && d.scrollHeight > parseFloat(getComputedStyle(d).lineHeight) * (innerWidth > innerHeight && innerHeight <= 520 ? 1.6 : 2.6)) {
    const more = document.createElement('span'); more.className = 'subMore'; d.classList.add('fold'); d.after(more);
    const show = () => { d.classList.toggle('open', !!panel?.subOpen); more.textContent = panel?.subOpen ? 'ย่อ ▴' : 'อ่านต่อ ▾'; };
    d.onclick = more.onclick = () => { if (panel) { panel.subOpen = !panel.subOpen; show(); } }; show(); } }
  root.querySelectorAll('[data-detx]').forEach(b => b.onclick = () => { const i = +b.dataset.detx; DETX.has(i) ? DETX.delete(i) : DETX.add(i); FX.play('click'); refreshPanel(); });
  root.querySelectorAll('[data-dtab]').forEach(b => b.onclick = () => { DETN.tab = +b.dataset.dtab; FX.play('click'); refreshPanel(); });
  root.querySelectorAll('[data-dsus]').forEach(b => b.onclick = () => { DETN.s = +b.dataset.dsus; FX.play('click'); refreshPanel(); });
  root.querySelectorAll('[data-dev]').forEach(b => b.onclick = () => { DETN.e = +b.dataset.dev; FX.play('click'); refreshPanel(); });
  root.querySelectorAll('[data-detnav]').forEach(b => b.onclick = () => { const [x, y] = b.dataset.detnav.split(',').map(Number); closePanel(); guide = { x, y, area: 'town', label: b.dataset.label, mis: 1 }; autoNav = false; paintNav(); toast(`นำทางไป ${b.dataset.label} — เดินตามลูกศร`, '📍', false); });
  root.querySelectorAll('img.phZoom').forEach(i => { i.style.cursor = 'zoom-in'; i.onclick = () => zoomPic(i.src); });
  { const ti = root.querySelector('#tipIn'); if (ti) ti.oninput = () => { if (panel) panel.tip = Math.max(0, Math.min(500, Math.floor(+ti.value) || 0)); }; }   // keep the tip through panel redraws
  if (root.closest?.('#panel.sp') || $('#panel')?.classList.contains('sp')) root.querySelectorAll('.setRow button, .srow button').forEach(b => { const t = b.textContent.trim(); if (!/^(เปิด|ปิด)(อยู่)?$/.test(t)) return; b.classList.add('tgl'); b.classList.toggle('on', t.startsWith('เปิด')); b.textContent = t.startsWith('เปิด') ? 'เปิด' : 'ปิด'; });   // ⚙️ on/off buttons become switches
  root.querySelectorAll('[data-m]').forEach(b => { b.onpointerdown = () => { b.dataset.tap = 1; setTimeout(() => delete b.dataset.tap, 260); }; });   // pressed look at once, before the server answers (an attribute, never a class: the themes size a button by its class, so it shrank under the finger, the row moved and the click hit the one beside it)
  root.querySelectorAll('.look.dcard[data-sel]').forEach(c => { c.style.cursor = 'pointer'; c.onclick = e => { if (e.target.closest('[data-m]') || Date.now() - hamDragged < 400) return; FX.play('click'); decoFromPanel = true; startPlace(c.dataset.sel); }; });   // 🛋️ จัดบ้าน: tap a card = hold that piece (see-through) over the room
  root.querySelectorAll('.look:not(.dcard)').forEach(c => {         // shop cards: a tap anywhere on the card presses its only button (the buttons are small on phones)
    const bs = [...c.querySelectorAll('[data-m]')]; if (bs.length !== 1 || bs[0].disabled) return;
    c.style.cursor = 'pointer'; c.onclick = e => { if (!e.target.closest('[data-m],canvas[data-try],[data-trycar],canvas[data-tryfurn]')) bs[0].click(); };   // (not the picture: that one only tries it on. It used to ask to buy as well, and a second tap to stop trying bought it)
  });
  // 💸 pricey buttons (10,000 LC+ or 💎50+; 💎 is a pixel-icon span, read its aria-label) need a second tap: a tap at the end of a scroll bought a 250,000 LC outfit by mistake
  const bigCost = b => { if (b.dataset.sure || /"fn":"(sv|lb)/.test(b.dataset.m || '')) return 0;   /* 🛍️ shop view: the shelf opens the closer look, the closer look is the second tap */ if (/"t":"vpaint"/.test(b.dataset.m || '')) return 1;   /* 🎨 car paint: 1,500 LC a tap, players tapped through colours and lost all their cash (bug report 14 Dec) → tap twice */ const t = [...b.childNodes].map(n => n.nodeType === 3 ? n.nodeValue : n.getAttribute?.('aria-label') || n.textContent).join(''); if (/ขาย|ถอน|รับ|ฝาก/.test(t)) return 0; const mm = /([\d,]+)\s?LC/.exec(t), mg = /💎\s?([\d,]+)/.exec(t); return mm && +mm[1].replace(/,/g, '') >= 10000 || mg && +mg[1].replace(/,/g, '') >= 50; };
  // 💎 any buy paid with gems asks first (user-set 12 Dec): popup with the price + item name, then sends
  const gemCost = b => { if (/"fn":"(sv|lb)/.test(b.dataset.m || '')) return 0; const t = [...b.childNodes].map(n => n.nodeType === 3 ? n.nodeValue : /\/gem\.webp/.test(n.src || '') ? '💎' : n.getAttribute?.('aria-label') || n.alt || n.textContent).join(''); if (/ขาย|ถอน|รับ|ฝาก|เติม|\+\s?💎/.test(t)) return 0; const mg = /💎\s?([\d,]+)|([\d,]+)\s?💎/.exec(t); return mg ? +(mg[1] || mg[2]).replace(/,/g, '') : 0; };
  const gemName = b => { const c = b.closest('.item, .look, .fcard, .row, .itemRow, .svCard, .svK, li'); const n = c?.querySelector('b, small, .nm'); return n && !n.contains(b) ? n.textContent.trim().slice(0, 40) : ''; };
  root.querySelectorAll('[data-m]').forEach(b => { if (armed && armed.m === b.dataset.m && Date.now() < armed.until) { b.dataset.lbl = b.innerHTML; b.innerHTML = '✅ แตะอีกครั้งเพื่อซื้อ'; } });
  root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    if (performance.now() - panelOpenT < 300 || Date.now() - hamDragged < 400) return;   // (or the tap that ended an icon drag)      // the tap that opened this panel must not also press a button in it
    const gc = gemCost(b);
    if (gc > 0 && !me?.gemInf) {
      FX.play('click'); const nm = gemName(b);
      return popup(`💎 ใช้เพชร <b>${gc.toLocaleString()}</b> เม็ด${nm ? ` ซื้อ <b>${esc(nm)}</b>` : ''}?<br><small>มีอยู่ 💎${(me?.gems || 0).toLocaleString()}</small>`, [['💎 ยืนยันซื้อ', 'primary', () => { const m = JSON.parse(b.dataset.m); if (m.fn) return FN[m.fn](m, root); if (m.t === 'act' && m.a === 'outfit' || m.t === 'vpaint') { TRYON = TRYX = null; tryPrev(); } send(m); }], ['ยกเลิก', '', () => { }]]);
    }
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
  if (root.querySelector('.looks.cmp,.list.shopg')) cardHold(root);
  requestAnimationFrame(() => root.querySelectorAll('.tabs,.bagCats,.mkBuffs,.svCs').forEach(e => { if (e.scrollWidth > e.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(e).overflowX)) { const end = () => { e.classList.toggle('hsL', e.scrollLeft > 4); e.classList.toggle('hsR', e.scrollLeft + e.clientWidth < e.scrollWidth - 4); }; end(); e.addEventListener('scroll', end, { passive: true }); } }));   // ↔️ a tab row that scrolls sideways fades at the edge that has more (UI audit L1)
  // Phone, book, bag and regular sheets can use different zoom on the same viewport.
  const sheet = root.parentElement;
  const zoomKey = [innerWidth, innerHeight, document.documentElement.dataset.ui, panel?.kind, sheet.className].join('/');
  if (root.id === "panelBody" && bindPanel.zk !== zoomKey) {
    const width = root.offsetWidth;
    if (width) {
      bindPanel.zk = zoomKey;
      const zoom = root.getBoundingClientRect().width / width;
      $('#panel').style.setProperty('--tapZ', zoom > .3 && zoom < 3 ? zoom.toFixed(3) : 1);
    }
  }
  const gs = root.querySelector('#godSpd');
  if (gs) { gs.oninput = () => { $('#godSpdV').textContent = (+gs.value).toFixed(1); }; gs.onchange = () => send({ t: 'god', op: 'speed', v: +gs.value }); }
  const f = root.querySelector('#chatForm'); if (f) f.onsubmit = e => { e.preventDefault(); const i = $('#chatIn'); if (!i.value.trim()) return; const ch = chatTab === 'all' ? 'world' : chatTab; if (!worldOk(ch)) return; send({ t: 'chat', text: i.value, ch }); i.value = ''; };
  const cf = root.querySelector('#callForm'); if (cf) cf.onsubmit = e => { e.preventDefault(); const i = $('#callIn'); if (i.value.trim()) send({ t: 'call_msg', text: i.value }); i.value = ''; };
  // 🧍 portraits: the first 8 at once, the rest a few per frame (townsfolk list drew 40+ characters in one go = the menu opened late)
  const chunked = (els, fn) => { let i = 0; const run = () => { if (!els[0]?.isConnected) return; const end = i ? i + 6 : 8; for (; i < els.length && i < end; i++) fn(els[i]); if (i < els.length) requestAnimationFrame(run); }; if (els.length) whenChars(run); };
  chunked([...root.querySelectorAll('[data-staff]')], c => {
    const n = STAFF.find(x => x.id === c.dataset.staff) || STAFF.find(x => x.career === c.dataset.staff); if (!n) return;
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); drawCharTo(g, n, 24, 98, 100 / CH_REF, 'front', 0);
  });
  chunked([...root.querySelectorAll('[data-look]')], function lookDraw(c) {
    const [cat, id] = c.dataset.look.split(':'), lk = { ...(me.look || {}), [cat]: id }, g = c.getContext('2d');
    if (!chSrc((me.gender === 'f' && CH_ATLAS?.at['f:down0'] ? 'f:' : '') + 'down0')) { const re = () => { if (!c.isConnected) return; if (!chSrc((me.gender === 'f' && CH_ATLAS?.at['f:down0'] ? 'f:' : '') + 'down0')) return setTimeout(re, 300); lookDraw(c); }; return setTimeout(re, 300); }   // 🐞 the plain body sheet was never loaded (a job uniform on): wait for it, else the circles stayed empty
    if (cat === 'hs' && !HAIRS) { const re = () => { if (!c.isConnected) return; if (!HAIRS) return setTimeout(re, 300); g.clearRect(0, 0, c.width, c.height); drawCharTo(g, { g: me.gender, lk }, 36, 92, 86 / CH_REF, 'front', 0); }; return re(); }   // 💇 styles still loading
    if (cat === 'face') { g.clearRect(0, 0, c.width, c.height); drawCharTo(g, { g: me.gender, lk }, 36, 128, 118 / CH_REF, 'front', 0); }   // 😊 faces: the whole head, up close (sized for the new big-head body)
    else drawCharTo(g, { g: me.gender, lk }, 36, 92, 86 / CH_REF, 'front', 0);
  });
  bindSpr(root); lbBind(root); ctcBind(root);
  root.querySelectorAll('[data-pet]').forEach(c => { const draw = () => { if (!PET_AT || !petGet()) return setTimeout(draw, 300); drawPetIcon(c, c.dataset.pet); }; draw(); });
  if (root.querySelector('canvas[data-pp]')) ppStart();
  root.querySelectorAll('[data-wing]').forEach(wingShow);
  root.querySelectorAll('[data-show]').forEach(c => drawShow(c));
  root.querySelectorAll('[data-lk]').forEach(c => { const draw = () => { if (!lkImgReady()) { lkLoad(); if (c.isConnected) setTimeout(draw, 300); return; } const s = LKJ.sprites[c.dataset.lk], g = c.getContext('2d'), k = Math.min(c.width / s[2], c.height / s[3]); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); g.drawImage(LKIMG, s[0], s[1], s[2], s[3], (c.width - s[2] * k) / 2, (c.height - s[3] * k) / 2, s[2] * k, s[3] * k); }; draw(); });
  root.querySelectorAll('[data-of]').forEach(drawOfCv);
  root.querySelectorAll('[data-wear]').forEach(wearShow);
  root.querySelectorAll('[data-fxme]').forEach(fxShow);
  root.querySelectorAll('[data-rkch]').forEach(c => whenChars(function draw() {   // 🏆 podium: a top player's own look
    let p; try { p = JSON.parse(c.dataset.rkch); } catch { return; }
    const sh = OUTFIT_SHEET[p.of], fs = sh && p.g === 'f' && CH_ATLAS.rows[`f${sh}:down0`] !== undefined ? 'f' + sh : sh;
    if (fs && !chStill(() => chSrc(fs + ':down0'))) { if (c.isConnected) setTimeout(draw, 200); return; }
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); chStill(() => drawCharTo(g, { g: p.g, lk: p.lk || {}, of: p.of }, 36, 92, 86 / CH_REF, 'front', 0));
  }));
  root.querySelectorAll('[data-trycar],canvas[data-tryfurn]').forEach(c => { c.style.cursor = 'pointer'; c.onclick = () => tryXToggle(c.dataset.trycar ? { car: c.dataset.trycar, hue: +c.dataset.hue || 0 } : { furn: c.dataset.tryfurn }, c, root); });   // 🚗🛋️ tap to preview
  root.querySelectorAll('canvas[data-try]').forEach(c => { c.style.cursor = 'pointer'; c.onclick = () => tryOnToggle(c.dataset.try, root); });   // 👗 tap an outfit to try it on your own character
  const ms = root.querySelector('#mSearch'); if (ms) ms.oninput = () => { panel.q = ms.value; refreshPanel(true); }; const mq = root.querySelector('#mqIn'); if (mq) mq.oninput = () => { panel.mq = mq.value; refreshPanel(true); };
}
// 🪷 window titles show no emoji / icon in front of the text (user ask 14 Dec, the ribbon title of the nlt look)
(() => {
  const RX = /^[\s\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}]+/u;
  const clean = () => {
    if (!document.body.classList.contains('nlt')) return;
    document.querySelectorAll('#panel .sheet h2,#crop .sheet h2,#mg .sheet h2').forEach(h => {
      for (let n = h.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3) { const t = n.nodeValue.replace(RX, ''); if (t !== n.nodeValue) n.nodeValue = t; if (t.trim()) break; }
        else if (n.nodeType === 1 && (n.matches('img,canvas,svg,.pxi') || !n.textContent.replace(RX, '').trim())) n.style.display = 'none';
        else break;
      }
    });
  };
  const mo = new MutationObserver(() => { mo.disconnect(); clean(); watch(); });
  const watch = () => document.querySelectorAll('#panel,#crop,#mg').forEach(e => mo.observe(e, { childList: true, subtree: true, characterData: true }));
  watch();
})();
