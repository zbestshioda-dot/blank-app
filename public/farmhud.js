'use strict';
// 🌾 farm HUD (user ask 12 Dec, from a cozy farming-game reference + a wood UI kit in assets/farm/): part of game.js (server/static.js puts it back)
// Moves the existing buttons into a wood hotbar + a row of wood buttons at the bottom, and money/gems onto a sign hanging under the clock.
// The buttons keep their ids and handlers (only their place changes); the look is the "🌾 Farm HUD" block at the end of style.css.
// Off = take "farm" out of <body class> in index.html.
function farmHud() {
  if (!document.body.classList.contains('farm') || $('#fmBar')) return;
  const mk = (id, label, title, fn) => { const b = document.createElement('button'); b.id = id; b.className = 'round sm'; b.title = title; b.innerHTML = `<span></span><small>${label}</small>`; b.onclick = () => { FX.play('click'); fn(); }; return b; };
  // hotbar (5 slots): emoji · rest · run · settings · phone (the phone takes every app of the old ☰ menu)
  const bar = document.createElement('div'); bar.id = 'fmBar';
  bar.append($('#emoBtn'), $('#restBtn'), $('#runBtn'),   // (farmHot puts the player's own choice in place)
    mk('fmSet', 'ตั้งค่า', 'ตั้งค่า', () => panel?.kind === 'settings' ? closePanel() : openPanel({ kind: 'settings' })),
    mk('fmPhone', 'มือถือ', 'มือถือ · ทุกแอปของเมือง', () => panel?.kind === 'phone' ? closePanel() : openPanel({ kind: 'phone' })));
  // the wood row under it: bag · quests · ride · map
  const row = document.createElement('div'); row.id = 'fmRow';
  row.append($('#bagBtn'), mk('fmQuest', 'เควสต์', 'เควสต์', () => panel?.kind === 'quests' ? closePanel() : openPanel({ kind: 'quests' })),
    mk('fmMap', 'แผนที่', 'แผนที่เมือง', () => openMap()),
    mk('fmGem', 'เพชร', 'เติมเพชร', () => panel?.kind === 'gems' ? closePanel() : openPanel({ kind: 'gems' })));   // 💎 user ask 12 Dec
  const floor = document.createElement('div'); floor.id = 'fmFloor';   // the wood floor under the hotbar, the dock and the big disc
  $('#hud').prepend(floor); $('#hud').append(bar, row);
  farmHot(bar, mk);
  { const rb = $('#rideBtn'); if (rb) $('#fmStash').append(rb); }   // 🛵 off the dock (user-set 12 Dec): still in the hotkey picker
  // money + gems on a sign hanging under the clock
  // who's online sits under the name, above the mail button (user ask 12 Dec)
  { const on = $('#cbOn'), sy = $('.cbHead [data-ct=sys]'); if (on && sy) sy.after(on); }   // 🟢 online count sits right after the ระบบ tab in the chat box (user-set 12 Dec)
  // buffs / status chips sit under the stats board (user ask 12 Dec)
  $('.sTop')?.after($('#statusBox'));
  const sign = document.createElement('div'); sign.id = 'fmCash'; sign.append($('#meMoney'), $('#meGems'));
  $('#mClock').after(sign);
  // the quest board hangs under the money sign (user ask 12 Dec): every quest line moves with it
  sign.after($('#msLine'), $('#qBox'));
  $('#qBox .qHead').addEventListener('click', () => { if ($('#qBox').classList.contains('nb')) return; FX.play('click'); openPanel({ kind: 'quests' }); });   // the note shows what is left; the title opens every quest (starter list: the title unfolds it, music.js)
  // fold the quest note into a small book icon (user ask 12 Dec); tap the icon to open it again (remembered on this device)
  const qb = $('#qBox'), fold = v => { qb.classList.toggle('fold', v); try { localStorage.lt_qfold = v ? '1' : ''; } catch (e) {} };
  const fb = document.createElement('button'); fb.id = 'fmQFold'; fb.type = 'button'; fb.title = 'พับเควสต์'; fb.textContent = '–';
  fb.onclick = e => { e.stopPropagation(); FX.play('click'); fold(true); }; qb.querySelector('.qHead').append(fb);
  qb.addEventListener('click', e => { if (!qb.classList.contains('fold')) return; e.stopPropagation(); e.preventDefault(); FX.play('click'); fold(false); }, true);
  try { fold(!!localStorage.lt_qfold); } catch (e) {}
}
// ⌨️ hotbar slots are the player's choice (user ask 12 Dec): hold a slot ~0.5 s → pick another button for it (saved on this device).
// Real buttons (emoji, rest, run, settings, phone) move in and out of a hidden stash so they keep their own state; the rest are small proxies.
const HOT = {
  emo: ['#emoBtn', 'อิโมจิ', 'smile'], rest: ['#restBtn', 'พัก', 'rest'], run: ['#runBtn', 'วิ่ง', 'run'], set: ['#fmSet', 'ตั้งค่า', 'settings'], phone: ['#fmPhone', 'มือถือ', 'phone'],
  bag: [() => $('#bagBtn')?.click(), 'กระเป๋า', 'bag'], quest: [() => panel?.kind === 'quests' ? closePanel() : openPanel({ kind: 'quests' }), 'เควสต์', 'book'],
  map: [() => openMap(), 'แผนที่', 'scroll'], ride: [() => $('#rideBtn')?.click(), 'ขี่รถ', 'taxi'], mail: [() => $('#mailFab')?.click(), 'จดหมาย', 'mail'], chat: [() => $('#cbOpen')?.click(), 'แชท', 'chat'], gem: [() => $('#fmGem')?.click(), 'เพชร', 'gem'],
};
// 📱 any phone app can sit on a hotbar slot too (user ask 12 Dec): same action as tapping it in the phone
const phIc = l => { const p = PH_ICO[l]; return p ? (p.includes('/') ? `assets/${p}.webp?v=d1` : `assets/phapp/${p}.webp?v=1`) : ''; };
{
  const names = new Set(Object.values(HOT).map(h => h[1]));
  const add = (l, m, ok) => { if (PH_OUT.has(l) || names.has(l) || !phIc(l)) return; names.add(l);
    HOT['ph:' + l] = [() => m.fn === 'qtab' ? openPanel({ kind: 'phone', ...m.set }) : FN[m.fn]?.(m), l, '', phIc(l), ok]; };
  for (const a of PH_APPS) add(a[0], a[1]);
  for (const a of PH_MORE) if (!a[3]) add(a[0], a[2], () => (a[2].fn !== 'adReward' || G.ads) && (a[2].fn !== 'openTopup' || G.pay));
}
const hotUrl = k => HOT[k][3] || `assets/hud/${HOT[k][2]}.webp?v=d1`;
const HOT0 = ['emo', 'rest', 'run', 'set', 'phone'];
function farmHot(bar, mk) {
  const stash = document.createElement('div'); stash.id = 'fmStash'; stash.hidden = true; $('#hud').append(stash);
  const el = k => { const [t, nm, ic] = HOT[k]; if (typeof t === 'string') return $(t); let b = document.getElementById('fmPx_' + k); if (!b) { b = mk('fmPx_' + k, nm, nm, t); b.classList.add('fmPx'); b.style.setProperty('--ic', `url(${hotUrl(k)})`); } return b; };
  let hot = null; try { hot = JSON.parse(localStorage.lt_hot || 'null'); } catch (e) {}
  if (!Array.isArray(hot) || hot.length !== 5 || hot.some(k => !HOT[k]) || new Set(hot).size !== 5) hot = HOT0.slice();
  let gold = +(localStorage.lt_hotg ?? 4) || 0;   // ✨ the gold frame sits on the last tapped slot (user-set 12 Dec)
  const paint = () => { for (const k in HOT) if (!hot.includes(k) && el(k)) stash.append(el(k)); for (const k of hot) if (el(k)) bar.append(el(k)); [...bar.children].forEach((c, i) => c.classList.toggle('fmGold', i === gold)); };
  paint();
  const pick = i => {
    $('#fmPick')?.remove();
    const d = document.createElement('div'); d.id = 'fmPick';
    const ks = Object.keys(HOT).filter(k => !HOT[k][4] || HOT[k][4]()), pg = [];   // 📄 pages of 4×3, swipe sideways for more (user ask 12 Dec)
    for (let j = 0; j < ks.length; j += 12) pg.push(ks.slice(j, j + 12));
    d.innerHTML = `<b>เลือกปุ่มช่องที่ ${i + 1}</b><div class="fmPgs">${pg.map(p => `<div>${p.map(k => `<button type="button" data-k="${esc(k)}" class="${hot[i] === k ? 'on' : ''}"><span style="--ic:url(${hotUrl(k)})"></span><small>${esc(HOT[k][1])}</small></button>`).join('')}</div>`).join('')}</div>${pg.length > 1 ? `<p class="fmDots">${pg.map((p, j) => `<i class="${j ? '' : 'on'}"></i>`).join('')}</p>` : ''}`;
    setTimeout(() => { const sc = d.querySelector('.fmPgs'); sc?.addEventListener('scroll', () => { const n = Math.round(sc.scrollLeft / sc.clientWidth); d.querySelectorAll('.fmDots i').forEach((x, j) => x.classList.toggle('on', j === n)); }, { passive: true }); }, 0);
    d.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; FX.play('click'); const k = b.dataset.k, j = hot.indexOf(k); if (j >= 0) hot[j] = hot[i]; hot[i] = k;
      try { localStorage.lt_hot = JSON.stringify(hot); } catch (er) {} paint(); d.remove(); };
    $('#hud').append(d);
    setTimeout(() => addEventListener('pointerdown', function off(e) { if (!e.target.closest('#fmPick')) { d.remove(); removeEventListener('pointerdown', off, true); } }, true), 0);
  };
  let lpT = 0, skip = false, x0 = 0, y0 = 0;
  bar.addEventListener('pointerdown', e => { const b = e.target.closest('#fmBar > button'); if (!b) return; x0 = e.clientX; y0 = e.clientY; clearTimeout(lpT);
    lpT = setTimeout(() => { skip = true; FX.play('click'); try { navigator.vibrate?.(30); } catch (er) {} pick([...bar.children].indexOf(b)); }, 520); });
  bar.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clearTimeout(lpT); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) bar.addEventListener(ev, () => clearTimeout(lpT));
  bar.addEventListener('click', e => { if (skip) { skip = false; e.stopImmediatePropagation(); e.preventDefault(); return; }   // the hold is not a tap
    const b = e.target.closest('#fmBar > button'), i = [...bar.children].indexOf(b); if (i >= 0 && i !== gold) { gold = i; try { localStorage.lt_hotg = i; } catch (er) {} paint(); } }, true);
  bar.addEventListener('contextmenu', e => e.preventDefault());
}
farmHud();
$('#cWx')?.classList.add('keepEmo');   // the weather emoji is the sun in the clock's round window
$('#eyeBtn')?.addEventListener('pointerup', function () { if (this._moved) delete this.dataset.fmAuto; });   // dragged by the player: stays where they put it
setInterval(() => {   // 👁️ photo-mode eye sits by the 📩 mail button in the left column, off the quest board (user-set 12 Dec); a dragged eye stays put
  const e = $('#eyeBtn'), mf = $('#mailFab'); if (!e || !mf || e.style.getPropertyPriority('left') && !e.dataset.fmAuto || !document.body.classList.contains('farm')) return;
  const r = mf.getBoundingClientRect(); if (!r.width) return; const port = innerHeight > innerWidth, s = e.offsetWidth || 34;
  const L = Math.round(port ? r.left + (r.width - s) / 2 : r.right + 8) + 'px', T = Math.round(port ? r.bottom + 8 : r.top + (r.height - s) / 2) + 'px';
  if (e.style.left !== L || e.style.top !== T) { e.dataset.fmAuto = 1; e.style.setProperty('left', L, 'important'); e.style.setProperty('right', 'auto', 'important'); e.style.setProperty('top', T, 'important'); }   // (an older rule pins top with !important)
}, 600);
// ⚡❤️ energy + health curve round the front of the action button (user-set 12 Dec): outer arc energy, inner arc health, wood + gold like the rest of the farm HUD
{
  const M = 30, A0 = 182, A1 = 318;   // margin round the button; arc over the top, upper-left (200°) to upper-right (340°), screen angles (user ask 13 Dec)
  const pt = (c, r, a) => [c + r * Math.cos(a * Math.PI / 180), c + r * Math.sin(a * Math.PI / 180)].map(v => v.toFixed(1)).join(' ');
  const arc = (c, r) => `M ${pt(c, r, A0)} A ${r} ${r} 0 0 1 ${pt(c, r, A1)}`;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); g.id = 'fmArc'; g.setAttribute('aria-hidden', 'true'); document.body.append(g);
  let key = '';
  const lay = () => {
    const b = $('#actBtn'), on = document.body.classList.contains('farm') && b && b.offsetParent && !document.body.classList.contains('noHud'); g.style.display = on ? '' : 'none'; if (!on) return;
    const r0 = b.getBoundingClientRect(), tf = getComputedStyle(b).transform, sc = tf && tf !== 'none' ? (m => Math.hypot(m.a, m.b))(new DOMMatrix(tf)) || 1 : 1, W = r0.width / sc, cx0 = r0.left + r0.width / 2, cy0 = r0.top + r0.height / 2;   // the button's size without its breathing pulse
    const r = { width: W, height: W, left: cx0 - W / 2, top: cy0 - W / 2 }, S = Math.round(r.width + M * 2 * (window.UIK || 1)), c = S / 2, R1 = r.width / 2 + 25 * (window.UIK || 1), RF = r.width / 2 + 16 * (window.UIK || 1), R2 = r.width / 2 + 7.5 * (window.UIK || 1), k = (S >> 2) + ',' + (Math.round(r.left) >> 2) + ',' + (Math.round(r.top) >> 2);   // 4 px steps: the big button's breathing no longer rebuilds the arcs 4x a second
    if (k !== key) {
      key = k; Object.assign(g.style, { left: Math.round(r.left - (S - r.width) / 2) + 'px', top: Math.round(r.top - (S - r.height) / 2) + 'px', width: S + 'px', height: S + 'px' }); g.setAttribute('viewBox', `0 0 ${S} ${S}`);
      g.innerHTML = [[R1, 'e', '#3f8fd0', '#7cc4f2'], [RF, 'f', '#d98a3a', '#f2b56c'], [R2, 'h', '#c45046', '#ec8276']].map(([rr, id, c1, c2]) => `<path d="${arc(c, rr)}" class="trk" stroke="#3d230e" stroke-width="9"/><path d="${arc(c, rr)}" stroke="#7a4f27" stroke-width="5.5"/>
        <path d="${arc(c, rr)}" id="fmA${id}" class="fill" pathLength="100" stroke="${c1}" stroke-width="4.5" stroke-dasharray="0 100"/><path d="${arc(c, rr)}" class="shine" pathLength="100" id="fmS${id}" stroke="${c2}" stroke-width="1.5" stroke-dasharray="0 100" transform="translate(0 -1)"/>`).join('')
        + [[R1 + 2, 'e', 11], [RF, 'f', 9], [R2 - 1, 'h', 9]].map(([rr, id, w]) => `<path d="${arc(c, rr)}" class="hit" data-k="${id}" stroke="transparent" stroke-width="${w}"/>`).join('');   // tap targets: the bar shows how much is left
    }
    { const rb = $('#rideBtn'); if (rb) {   // 🛵 small ride button at the big button's lower-left (user ask 13 Dec); the game still shows/hides it
      if (!rb.classList.contains('fmRide')) { rb.classList.add('fmRide'); document.body.append(rb); }
      const a = 162 * Math.PI / 180, rr = r.width / 2 + 23 * (window.UIK || 1); const K = window.UIK || 1, L = Math.round((r.left + r.width / 2 + rr * Math.cos(a)) / K - 21) + 'px', T = Math.round((r.top + r.height / 2 + rr * Math.sin(a)) / K - 21) + 'px'; if (k !== rb.dataset.k) { rb.dataset.k = k; rb.style.left = L; rb.style.top = T; } } }   // zoomed with the HUD: its left/top are in zoomed px
    if (!me) return;
    for (const [id, v, cap] of [['e', me.energy, me.eCap || 100], ['f', me.hunger ?? 100, 100], ['h', me.health, me.hCap || 100]]) {
      const p = Math.max(0, Math.min(100, (v || 0) / cap * 100)), d = `${p.toFixed(1)} 100`, f = $('#fmA' + id);
      if (f && f.getAttribute('stroke-dasharray') !== d) { f.setAttribute('stroke-dasharray', d); $('#fmS' + id).setAttribute('stroke-dasharray', d); }
      f?.classList.toggle('low', p < 25);
    }
  };
  setInterval(lay, 250); addEventListener('resize', () => { key = ''; lay(); });
  // 👆 tap the gold / red arc: a small tag says what is left, e.g. 88 ⚡ (user ask 12 Dec)
  const tip = document.createElement('div'); tip.id = 'fmArcTip'; document.body.append(tip); let tipT = 0;
  g.addEventListener('pointerdown', e => {
    const k = e.target.closest?.('path.hit')?.dataset.k; if (!k || !me) return; e.preventDefault(); e.stopPropagation(); FX.play('click');
    const v = Math.floor(k === 'e' ? me.energy || 0 : k === 'f' ? me.hunger ?? 100 : me.health || 0);   // 🍗 middle arc = hunger (user ask 13 Dec)
    tip.className = 'k' + k; tip.innerHTML = `<b>${v}</b><img src="assets/hud/${k === 'e' ? 'energy' : k === 'f' ? 'bowl' : 'heart'}.webp?v=d1" alt="">`;   // pictures, not emoji (the page strips emoji)
    const r = g.getBoundingClientRect(); tip.style.left = Math.round(e.clientX - r.left < r.width / 2 ? e.clientX : r.left) + 'px'; tip.style.top = Math.round(e.clientY) + 'px';
    tip.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), 2200);
  });
}
// 📈 EXP is a slim bar beside the portrait (tap = EXP now / needed), 😇 virtue sits on the portrait's top-right corner; the stats board is gone (user-set 12 Dec)
{
  const pf = $('#card .pfp'), v = $('#meVirtue');
  if (pf && document.body.classList.contains('farm')) {
    if (v) pf.append(v);
    const x = document.createElement('button'); x.type = 'button'; x.id = 'fmXp'; x.title = 'EXP อาชีพ'; x.innerHTML = '<u></u>'; pf.append(x);
    x.addEventListener('click', e => {
      e.stopPropagation(); FX.play('click'); if ($('#fmXpTip')) { $('#fmXpTip').remove(); if (me?.career && me.career !== 'none') openPanel({ kind: 'career' }); return; }   // 2nd tap: my job
      const L = ($('#jxL')?.textContent || '').trim(), V = ($('#jxV')?.textContent || '').trim(), d = document.createElement('div'); d.id = 'fmXpTip';
      d.innerHTML = `<b>${esc(L || 'EXP')}</b>${V ? `<span>EXP ${esc(V)}</span>` : ''}${me?.career && me.career !== 'none' ? `<em>${tr('แตะอีกครั้ง ดูงานของฉัน')}</em>` : ''}`; pf.append(d); setTimeout(() => d.remove(), 3500);
    });
    setInterval(() => { const w = $('#jxU')?.style.width || '0%', u = x.firstChild; if (u.style.height !== w) u.style.height = w; }, 500);
    // 📊 energy · fullness · health · EXP as four slim bars beside the portrait, each with its % (no panel behind them; user ask 13 Dec: replaces the arcs)
    const st = document.createElement('div'); st.id = 'fmStats';
    const ROWS = [['e', 'energy', 'พลังงาน'], ['f', 'bowl', 'ความอิ่ม'], ['h', 'heart', 'เลือด'], ['x', 'exp', 'EXP อาชีพ']];
    st.innerHTML = ROWS.map(([k, ic, t]) => `<div class="fs fs${k}" data-k="${k}" title="${t}"><img src="assets/hud/${ic}.webp?v=d1" alt=""><s><u></u></s><b>0%</b></div>`).join('');
    pf.append(st);
    st.addEventListener('click', e => { const r = e.target.closest('.fs'); if (!r) return; e.stopPropagation(); if (r.dataset.k === 'x') x.click(); else { FX.play('click'); r.parentNode.querySelector('.fs' + r.dataset.k + ' b').classList.add('pop'); setTimeout(() => st.querySelectorAll('b.pop').forEach(q => q.classList.remove('pop')), 600); } });
    setInterval(() => { if (!me) return;
      const jx = parseFloat($('#jxU')?.style.width) || 0;
      for (const [k, v] of [['e', (me.energy || 0) / (me.eCap || 100) * 100], ['f', me.hunger ?? 100], ['h', (me.health || 0) / (me.hCap || 100) * 100], ['x', jx]]) {
        const p = Math.max(0, Math.min(100, v)), r = st.querySelector('.fs' + k), w = p.toFixed(1) + '%', t = Math.floor(p) + '%';
        if (r.firstElementChild.nextElementSibling.firstChild.style.width !== w) r.firstElementChild.nextElementSibling.firstChild.style.width = w;
        const b = r.lastElementChild; if (b.textContent !== t) b.textContent = t; r.classList.toggle('low', k !== 'x' && p < 25);
      } }, 400);
  }
}
$('#qList')?.addEventListener('click', e => { const r = e.target.closest('div.qRow'); if (r) { e.stopPropagation(); r.classList.toggle('open'); } });   // 💼 job tip: tap to read the whole line
// ⬇️ fold the bottom bar away: only the action button (and its arcs) stays (user-set 12 Dec); a small tab brings it back
{
  const t = document.createElement('button'); t.type = 'button'; t.id = 'fmFold'; $('#hud').append(t);
  const set = on => { document.body.classList.toggle('fmFold', on); t.textContent = on ? '▴' : '▾'; t.title = on ? 'แสดงแถบปุ่ม' : 'พับแถบปุ่ม'; try { on ? localStorage.setItem('lt_barfold', 1) : localStorage.removeItem('lt_barfold'); } catch (e) {} };
  let on0 = false; try { on0 = !!localStorage.getItem('lt_barfold'); } catch (e) {} set(on0);
  t.onclick = e => { e.stopPropagation(); FX.play('click'); set(!document.body.classList.contains('fmFold')); };
  setInterval(() => {   // open: the tab sits at the hotbar's top-right corner; folded: bottom-left corner of the screen
    const b = $('#fmBar'); if (!b) return; const f = document.body.classList.contains('fmFold'), r = b.getBoundingClientRect(), w = t.offsetWidth || 30, K = window.UIK || 1;   // the tab is zoomed with the HUD: left/top in zoomed px
    const L = f ? 'calc(8px + env(safe-area-inset-left))' : Math.round(r.right / K - w * .6) + 'px', T = f ? 'auto' : Math.round(r.top / K - w * .55) + 'px', B = f ? 'calc(8px + env(safe-area-inset-bottom))' : 'auto';
    if (t.style.left !== L) t.style.left = L; if (t.style.top !== T) t.style.top = T; if (t.style.bottom !== B) t.style.bottom = B;
  }, 300);
}
// 📜📖 quest + main story as two small icons right under the clock (user ask 12 Dec): the boards stay hidden, the icons open them
{
  const row = document.createElement('div'); row.id = 'fmQS';
  row.innerHTML = `<button type="button" id="fmPI" title="มือถือ"><span style="--ic:url(assets/hud/phone.webp?v=d1)"></span><i></i></button><button type="button" id="fmQI" title="เควสต์"><span style="--ic:url(assets/phapp/quest.webp?v=1)"></span><i></i></button><button type="button" id="fmSI" title="เนื้อเรื่องหลัก"><span style="--ic:url(assets/hud/story.webp?v=d1)"></span></button><button type="button" id="fmEI" title="ล็อกอิน 7 วัน" hidden><span style="--ic:url(assets/hud/gift.webp?v=d1)"></span><i></i></button>`;
  $('#mClock')?.after(row);
  row.querySelector('#fmPI').onclick = e => { e.stopPropagation(); FX.play('click'); panel?.kind === 'phone' ? closePanel() : openPanel({ kind: 'phone' }); };   // 📱 the old phone button back under the clock (user ask 13 Dec)
  row.querySelector('#fmQI').onclick = e => { e.stopPropagation(); FX.play('click'); panel?.kind === 'quests' ? closePanel() : openPanel({ kind: 'quests' }); };
  // 📖 the story icon unfolds the old story board right under the icons; tapping the board (or ‹) folds it back (user ask 12 Dec)
  row.querySelector('#fmEI').onclick = e => { e.stopPropagation(); $('#ev7Btn')?.click(); };   // 🎁 the 7-day login gift sits next to the quests (user ask 12 Dec)
  row.querySelector('#fmSI').onclick = e => { e.stopPropagation(); FX.play('click'); const on = !document.body.classList.contains('fmMsOpen'); $('#msLine')?.classList.remove('fold'); document.body.classList.toggle('fmMsOpen', on); row.querySelector('#fmSI').classList.toggle('on', on); };
  $('#msLine')?.addEventListener('click', e => { if (!document.body.classList.contains('farm')) return; const fold = e.target.closest('.msFold'); if (fold) { e.stopImmediatePropagation(); FX.play('click'); }
    document.body.classList.remove('fmMsOpen'); row.querySelector('#fmSI').classList.remove('on'); }, true);
  setInterval(() => { row.querySelector('#fmPI').classList.toggle('has', !!$('#phoneBtn')?.classList.contains('has')); }, 1000);
  setInterval(() => { const c = $('#qCount')?.textContent || '', b = row.querySelector('#fmQI i'); if (b.textContent !== c) b.textContent = c; row.querySelector('#fmSI').hidden = !!$('#msLine')?.classList.contains('hidden');
    const ev = $('#ev7Btn'), ei = row.querySelector('#fmEI'); ei.hidden = !ev || ev.classList.contains('hidden') || ev.classList.contains('nbHide'); ei.classList.toggle('has', !!ev?.classList.contains('has')); const n = $('#ev7N')?.textContent || ''; if (ei.lastChild.textContent !== n) ei.lastChild.textContent = n; }, 1000);
}

// 📐 HUD + windows follow the screen (user ask 13 Dec): 1 = a 412 px wide phone; bigger screens get bigger, small phones a bit smaller; ⚙️ เล็ก/กลาง/ใหญ่ on top
{
  const PICK = { s: .87, m: 1, l: 1.15 }; let pick = 'm'; try { pick = PICK[localStorage.getItem('lt_uis')] ? localStorage.getItem('lt_uis') : 'm'; } catch { }
  const fit = () => {
    const s = Math.min(innerWidth, innerHeight) / 412, k = Math.min(1.45, Math.max(.8, Math.min(1.35, Math.max(.85, s)) * PICK[pick])), kp = Math.min(1.3, Math.max(.9, Math.min(1.25, Math.max(1, s)) * PICK[pick]));   // windows never shrink below today's phone size
    window.UIK = +k.toFixed(3); const R = document.documentElement.style; R.setProperty('--uik', UIK); R.setProperty('--uikp', kp.toFixed(3));
  };
  window.uiSize = v => { if (v) { pick = v; try { localStorage.setItem('lt_uis', v); } catch { } fit(); } return pick; };
  fit(); addEventListener('resize', fit);
}
