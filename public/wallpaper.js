'use strict';
// 🖼️ the phone's wallpaper, the ☰ menu + quick row, the bag's search box (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js); the phone itself = phone.js
// ---- phone wallpaper (this device only): a preset colour, or the player's own picture with zoom / position / darkness
const WALL_COLS = ['linear-gradient(160deg,#ffd3e2,#c9a8ff)', 'linear-gradient(160deg,#a8e6ff,#3a7bd5)', 'linear-gradient(160deg,#b9f6ca,#2e9e6b)', 'linear-gradient(160deg,#ffe29a,#ff8a5c)',
  'linear-gradient(160deg,#2b2d42,#0b0c18)', 'linear-gradient(160deg,#ff9a9e,#fecfef)', 'linear-gradient(160deg,#fdfbfb,#d6dde6)', 'linear-gradient(160deg,#4b2c20,#a46a3c)',
  '#e84a5f', '#2f80ed', '#27ae60', '#111'];
const WALL_DEF = { z: 1, x: 50, y: 50, d: 0 };
let PWALL = null; try { PWALL = JSON.parse(localStorage.getItem('lt_wall') || 'null'); } catch { }
function wallSave() { try { if (PWALL) localStorage.setItem('lt_wall', JSON.stringify(PWALL)); else localStorage.removeItem('lt_wall'); return true; } catch { toast('รูปใหญ่เกินไป เก็บในเครื่องไม่ได้ ลองรูปอื่น', '⚠️', false); return false; } }
function wallStyle(W) {
  if (!W) return '';
  if (!W.img) return WALL_COLS[W.c] ? `background:${WALL_COLS[W.c]}` : '';
  const z = W.z ?? 1, x = W.x ?? 50, y = W.y ?? 50, d = W.d ?? 0;
  return `background:linear-gradient(rgba(0,0,0,${d}),rgba(0,0,0,${d})),url(${W.img}) ${x}% ${y}%/cover;transform:scale(${z});transform-origin:${x}% ${y}%`;
}
const wallLayer = () => `<div class="phWall" style="${wallStyle(PWALL)}"></div>`;
function bindWall(root) {
  const f = root.querySelector('#wallFile'), pk = root.querySelector('#wallPick');
  if (pk && f) pk.onclick = () => f.click();
  if (f) f.onchange = () => {
    const file = f.files?.[0]; if (!file) return;
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const old = PWALL; PWALL = { img: c.toDataURL('image/jpeg', .8), ...WALL_DEF };
      if (!wallSave()) PWALL = old; else toast('ตั้งวอลเปเปอร์แล้ว', '🖼️');
      refreshPanel(true);
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast('เปิดรูปนี้ไม่ได้', '⚠️', false); };
    img.src = url;
  };
  root.querySelectorAll('input[data-wall]').forEach(r => {
    r.oninput = () => { if (!PWALL?.img) return; PWALL[r.dataset.wall] = +r.value; root.querySelectorAll('.phWall').forEach(w => w.setAttribute('style', wallStyle(PWALL))); };
    r.onchange = () => { wallSave(); panelSig = ''; };
  });
}
// not in the phone any more: dropped (main story is under the quests, auction/best home are in 📅 กิจกรรม, delivery is inside 📞 โทรศัพท์) or moved to the ☰ menu
const HAM = ['อัปเดต', 'ตู้เสื้อผ้า', 'สัตว์เลี้ยง', 'ตั้งค่า', 'เรื่องเล่า', 'การเงิน', 'แจ้งบั๊ก', 'ชวนเพื่อน'];
const HAM_IC = { 'การเงิน': '💸', 'สัตว์เลี้ยง': '🐾', 'ตั้งค่า': '⚙️', 'รางวัล': '🏆', 'สมุดปลา': '🐟' };
// 🎆 one icon grid; the player long-presses and drags an icon anywhere to rearrange (kept in this browser only)
const hamSaved = () => { try { const v = JSON.parse(localStorage.getItem('lt_ham2') || 'null'); return Array.isArray(v) ? v : null; } catch { return null; } };
const hamOrder = () => { const sv = (hamSaved() || []).filter(n => HAM.includes(n)); return [...new Set([...sv, ...HAM])]; };
let hamDrag = null, hamDragged = 0;
addEventListener('touchmove', e => { if (hamDrag) e.preventDefault(); }, { passive: false });   // while dragging a ☰ button the menu must not scroll
function hamDragInit(el) {   // (the 📱 phone's home screen has its own: phone.js)
  el.onpointerdown = e => {
    const btn = e.target.closest('button[data-n]'); if (!btn) return;
    const x0 = e.clientX, y0 = e.clientY, sc = el.scrollTop, t = setTimeout(() => { hamDrag = { btn }; btn.classList.add('drag'); navigator.vibrate?.(20); }, 350);
    const move = ev => {
      if (!hamDrag) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8 || el.scrollTop !== sc) clearTimeout(t); return; }
      ev.preventDefault(); const o = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('button[data-n]');
      if (o && o !== btn && el.contains(o)) { const r = o.getBoundingClientRect(); ev.clientX > r.left + r.width / 2 ? o.after(btn) : o.before(btn); }
      btn.style.transform = ''; const b = btn.getBoundingClientRect();   // the icon rides under the finger, like a real phone
      btn.style.transform = `translate(${ev.clientX - b.left - b.width / 2}px,${ev.clientY - b.top - b.height / 2}px) scale(1.15)`;
    };
    const up = () => {
      clearTimeout(t); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!hamDrag) return; hamDrag.btn.classList.remove('drag'); hamDrag.btn.style.transform = ''; hamDrag = null; hamDragged = Date.now();
      try { localStorage.setItem('lt_ham2', JSON.stringify([...el.querySelectorAll('button[data-n]')].map(c => c.dataset.n))); } catch { }
    };
    addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
}
// 🧭 quick nav (Phase 2A, 13 Dec): 5 fixed shortcuts that only call the existing buttons/screens. Top of ☰ menu (not draggable, not in lt_ham2);
// landscape: the same buttons as a row left of ☰ (#navQ), hidden when there is no room.
const NAVQ = [['ev', '🎁', 'กิจกรรม'], ['quests', '📜', 'ภารกิจ'], ['shop', '💎', 'เติมเงิน'], ['bag', '🎒', 'กระเป๋า'], ['set', '⚙️', 'ตั้งค่า']];
function navQGo(k) {
  if (k === 'ev') { const on = e => e && !e.classList.contains('hidden'), ev = $('#evBtn'); if (on(ev) && !ev.classList.contains('nbHide') && ev.getClientRects().length && getComputedStyle(ev).visibility !== 'hidden') return ev.click(); const e7 = $('#ev7Btn'); return (on(e7) ? e7 : $('#passBtn'))?.click(); }   /* ⭐ fold only when it is really on screen (touch layouts keep it in the DOM, unseen: its tap only flips a class); 7-day/pass open their own panels even while their tile is folded away */   // (7-day gift may still wait behind the newcomer path: its badge is shown here, so open it)   // phones: open the event fold · desktop: 7-day gift, else town pass
  if (k === 'quests') return panel?.kind === 'quests' ? closePanel() : openPanel({ kind: 'quests' });
  if (k === 'shop') return $('#topupBtn')?.click();   // existing top-up → openPanel({kind:'gems'})
  if (k === 'bag') return $('#bagBtn')?.click();
  if (k === 'set') return openPanel({ kind: 'settings' });
}
const navQBadge = k => k === 'ev' && !$('#ev7Btn')?.classList.contains('hidden') ? ($('#ev7N')?.textContent || '').trim() : '';
const navQHtml = () => `<div class="navQ">${NAVQ.map(([k, ic, n]) => { const b = navQBadge(k); return `<button type="button" data-nq="${k}" title="${esc(tr(n))}"><i>${ic}</i><b class="nqL">${tr(n)}</b>${b ? `<em>${/^\d+$/.test(b) ? b : '!'}</em>` : ''}</button>`; }).join('')}</div>`;
{ const row = document.createElement('div'); row.id = 'navQ'; row.className = 'hidden'; document.body.append(row); let sig = '';
  setInterval(() => {   // landscape only, beside ☰; skipped when it would touch the status card, minimap or news ticker
    const hb = $('#hamBtn'), b = document.body.classList, land = innerWidth > innerHeight && innerHeight <= 900;
    const r = hb?.getBoundingClientRect(), ok = land && r && r.width && b.contains('inGame') && b.contains('nlt') && !b.contains('noHud') && !b.contains('photo');
    if (!ok) return row.classList.add('hidden');
    const h = navQHtml(); if (h !== sig) { sig = h; row.innerHTML = h; }
    row.classList.remove('hidden'); const tk = $('#ticker span')?.getBoundingClientRect(), tb = tk && tk.width && tk.left < r.left ? tk.bottom + 4 : 0; row.style.top = Math.round(Math.max(r.top, tb)) + 'px';  /* under the news ticker when it runs over ☰ */ const lx = Math.min(r.left, ...[...document.querySelectorAll('#topBar .tile')].filter(t => t !== row && t.getClientRects().length && getComputedStyle(t).visibility !== 'hidden').map(t => t.getBoundingClientRect()).filter(q => q.width && Math.abs(q.top - r.top) < 12).map(q => q.left));   /* left of every tile on ☰'s line (💎 📱 …) */ row.style.right = Math.round(innerWidth - lx + 6) + 'px';
    const q = row.getBoundingClientRect(), hit = s => { const e = $(s), o = e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect();   /* (fixed boxes have no offsetParent) */ return o && o.width && !(o.right <= q.left || o.left >= q.right || o.bottom <= q.top || o.top >= q.bottom); };
    if (q.left < 8 || ['#card .sInfo', '#qBox', '#miniWrap', '#mClock', '#ticker span', '#chatBox', '#panel:not(.hidden) .sheet', '#hamMenu:not(.hidden)'].some(hit)) row.classList.add('hidden');
  }, 700);
  row.addEventListener('click', e => { const t = e.target.closest('[data-nq]'); if (!t) return; e.stopPropagation(); FX.play('click'); navQGo(t.dataset.nq); });
}
FN.evTiles = () => { closePanel(); navQGo('ev'); };   // 🎁 phone app: the event tiles (they lived in ☰, which is gone: user 14 Dec)
function hamToggle(on) {
  const el = $('#hamMenu'), b = $('#hamBtn'); if (!el || !b) return;
  on = on ?? el.classList.contains('hidden'); el.classList.toggle('hidden', !on); b.classList.toggle('on', on); if (!on) return; $('#navQ')?.classList.add('hidden');   // the landscape row steps aside at once (its placer re-checks every 0.7 s)
  const all = {}; for (const a of PH_MORE) all[a[0]] = [a[1], a[2]]; for (const a of PH_APPS) all[a[0]] = [HAM_IC[a[0]] || '📱', a[1]];
  const sup = { 'สนับสนุน': { fn: 'open', kind: 'phone', set: { tab: 'support' } }, 'สมุดปลา': { fn: 'open', kind: 'phone', set: { tab: 'fish' } } };   // phone tabs: open the phone on that tab
  // ⚙️ is not repeated in the grid: the quick-nav strip above already has it (HAM keeps it, so the phone and farm HUD are unchanged)
  const tbx = [...document.querySelectorAll('#topBar > .tile')].filter(t => t.id !== 'evBtn' && t.id !== 'passBtn' && !t.classList.contains('hidden') && !t.classList.contains('nbHide'))   // ⭐ the event tiles (7 days, news, bus 99, festival) live here now
    .map(t => `<button data-n="${esc(t.querySelector('i')?.textContent || '')}" data-h="${esc(JSON.stringify({ fn: 'tbTile', id: t.id }))}"><i>${{ ev7Btn: '🎁', paperBtn: '📰', busBtn: '🚌', lkBtn: '🏮' }[t.id] || t.querySelector('b')?.textContent || ''}</i><span>${esc(t.querySelector('i')?.textContent || '')}</span></button>`).join('');
  el.innerHTML = navQHtml() + tbx + hamOrder().filter(n => all[n] && n !== 'ตั้งค่า').map(n => `<button data-n="${esc(n)}" data-h="${esc(JSON.stringify(sup[n] || all[n][1]))}"><i>${all[n][0]}</i><span>${n}</span></button>`).join('')
    + `<div class="hamTip">✋ แตะค้างแล้วลาก เพื่อจัดเอง${hamSaved() ? ' · <u data-hreset="1">คืนค่าเดิม</u>' : ''}</div>`;
  hamDragInit(el);
  const r = b.getBoundingClientRect(); el.style.top = r.top + 'px'; el.style.right = Math.max(6, innerWidth - r.left + 6) + 'px';
}
document.addEventListener('click', e => {
  if (e.target.closest?.('#hamBtn')) { FX.play('click'); return hamToggle(); }
  if (e.target.closest?.('#hamMenu [data-hreset]')) { try { localStorage.removeItem('lt_ham2'); } catch { } return hamToggle(true); }
  { const q = e.target.closest?.('#hamMenu [data-nq]'); if (q) { FX.play('click'); hamToggle(false); return navQGo(q.dataset.nq); } }
  if (Date.now() - hamDragged < 400 && e.target.closest?.('#hamMenu')) return;   // the tap that ended a drag
  const h = e.target.closest?.('#hamMenu [data-h]');
  if (h) { FX.play('click'); hamToggle(false); const m = JSON.parse(h.dataset.h); return m.fn ? FN[m.fn](m, document) : openPanel(m); }
  if (!e.target.closest?.('#hamMenu')) hamToggle(false);
});
// 🎒 bag search: typing filters the bag (the old inline oninput could not reach the game's code, so nothing happened · bug 12 Dec)
document.addEventListener('input', e => {
  if (e.target.id !== 'bagSrch' || panel?.kind !== 'bag') return;
  const v = e.target.value, at = e.target.selectionStart; panel.bq = v; refreshPanel(true);
  const n = document.getElementById('bagSrch'); if (n && n !== e.target) { n.focus(); try { n.setSelectionRange(at, at); } catch { } }
});
document.addEventListener('change', e => { if (e.target.id !== 'bagSort' || panel?.kind !== 'bag') return; panel.gsort = e.target.value; e.target.blur(); FX.play('click'); refreshPanel(true); });
