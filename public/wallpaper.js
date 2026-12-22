'use strict';
// 📱 phone wallpaper (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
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
const PH_APPS = [
  ['โทรศัพท์', { fn: 'qtab', set: { tab: 'contacts' } }, 0, 'call'], ['จดหมาย', { fn: 'open', kind: 'mail' }, 2, 'mail'], ['เดลิเวอรี', { fn: 'qtab', set: { tab: 'food' } }, 3],
  ['การ์ดบริษัท', { fn: 'open', kind: 'bank', set: { btab: 'stock' } }, 4], 
  ['ตั้งค่า', { fn: 'open', kind: 'settings' }, 9], ['รางวัล', { fn: 'open', kind: 'achv' }, 11, 'ach'],
  ['สัตว์เลี้ยง', { fn: 'open', kind: 'pets' }, 12], ['สมุดปลา', { fn: 'qtab', set: { tab: 'fish' } }, 13]];
// the rest of the old menu, as plain apps on the last row
const PH_MORE = [['งาน', '💼', { fn: 'open', kind: 'career' }, 0, 'linear-gradient(#d6ecff,#3f7fd6)'], ['เควสต์', '📜', { fn: 'open', kind: 'quests' }, 0, 'linear-gradient(#fff3c4,#e0a83a)'], ['สมุดชีวิต', '📖', { fn: 'openLBook' }, 0, 'linear-gradient(#f3dcc0,#a0703a)'], ['แชท', '💬', { fn: 'qtab', set: { tab: 'chat' } }, 0, 'linear-gradient(#bff0c0,#2fa84f)'], ['ตลาดกลาง', '🏪', { fn: 'open', kind: 'market', set: { st: 'market', ph: 1 } }, 0, 'linear-gradient(#ffe2b0,#e08a2e)'], ['เฟอร์นิเจอร์', '🛋️', { fn: 'open', kind: 'furnshop', set: { st: 'furnshop', ph: 1 } }, 0, 'linear-gradient(#f3dcc0,#a0703a)'], ['แผงลอย', '🏮', { fn: 'openStalls' }, 0, 'linear-gradient(#ffd6a5,#e85d04)'], ['คู่รัก', '💍', { fn: 'openCouple' }, 0, 'linear-gradient(#ffd1e3,#e0508a)'], ['กิจกรรม', '📅', { fn: 'openCal' }, 0, 'linear-gradient(#bfe3ff,#3b7bd1)'], ['อีเวนต์', '🎁', { fn: 'evTiles' }, 0, 'linear-gradient(#ffe0a0,#e0602a)'], ['ประมูล', '🏆', { fn: 'openAuc' }, 0, 'linear-gradient(#ffe680,#b8860b)'], ['บ้านสวย', '🏡', { fn: 'openHomes' }, 0, 'linear-gradient(#ffe7a8,#e08a2c)'], ['lifebook', '📘', { fn: 'social', k: 'ideas' }, 0, 'linear-gradient(#8ec5ff,#1d6fe0)'], ['ชาวเมือง', '💞', { fn: 'openFolks' }, 0, 'linear-gradient(#ffd0e4,#e0508a)'], ['เพื่อน', '👥', { fn: 'open', kind: 'friends' }, 0, 'linear-gradient(#c8f0ff,#2f9be0)'], ['เรื่องหลัก', '📕', { fn: 'openMain' }, 0, 'linear-gradient(#ffd38a,#8a3b2a)'], ['บันทึก', '📜', { fn: 'openJournal' }, 0, 'linear-gradient(#fff0c8,#e0a23a)'], ['วอลเปเปอร์', '🖼️', { fn: 'qtab', set: { tab: 'wall' } }, 0, 'linear-gradient(#ffe0f4,#b07cf0)'], ['การเงิน', '💸', { fn: 'openLedger' }, 0, 'linear-gradient(#d2f5ff,#2fa0c8)'], ['อัปเดต', '🆕', { fn: 'open', kind: 'news' }, 0, 'linear-gradient(#d8ffd2,#3fb54f)'], ['เรื่องเล่า', '📕', { fn: 'story' }, 0, 'linear-gradient(#ffe3c2,#e0613a)'], ['บทช่วยสอน', '📖', { fn: 'tut' }, 0, 'linear-gradient(#ffe9c8,#e0913a)'], ['ลอตเตอรี่', '🎫', { fn: 'openLotto' }, 0, 'linear-gradient(#ffd0d0,#e0404a)'], ['ตั๋วสาย 99', '🚌', { fn: 'open', kind: 'bus99' }, 0, 'linear-gradient(#5a6b7a,#1e2a36)'], ['ชวนเพื่อน', '🤝', { fn: 'openInvite' }, 0, 'linear-gradient(#c7f7c0,#2fb36a)'], ['เลือกตั้ง', '🏛️', { fn: 'openMayor' }, 0, 'linear-gradient(#9bb8ff,#3d5bd9)'], ['แก๊ง', '🏴', { fn: 'openGang' }, 0, 'linear-gradient(#ff9a8a,#c9302c)'], ['ดูโฆษณา', '🎁', { fn: 'adReward' }, 0, 'linear-gradient(#ffe08a,#ff9f43)'], ['อันดับ', '🏅', { fn: 'open', kind: 'rank' }, 0, 'linear-gradient(#ffe7a0,#d9a93a)'],
  ['กลุ่มเฟสบุ๊ค', '👥', { fn: 'fbGroup' }, 0, 'linear-gradient(#7fb0ff,#1877f2)'], ['สนับสนุน', '💖', { fn: 'qtab', set: { tab: 'support' } }, 0, 'linear-gradient(#ffd0e4,#f06b9c)'],
  ['ตู้เสื้อผ้า', '👗', { fn: 'open', kind: 'bag', set: { gtab: 'wear' } }, 0, 'linear-gradient(#ffe0f0,#c95fa0)'],
  ['ตู้ปลา', '🐠', { fn: 'qtab', set: { tab: 'aq' } }, 0, 'linear-gradient(#cdefff,#2f8fd8)'],   // 🐠 home tank (it lived in the old fish book app)
  ['แจ้งบั๊ก', '🐞', { fn: 'open', kind: 'bug' }, 0, 'linear-gradient(#ffd9c2,#e0673b)'],
  ['แนวนอน', '🔄', { fn: 'fs', mode: 'landscape' }, 0, 'linear-gradient(#d8e6ff,#5a7bd8)'],   // 🔄 full screen + landscape (same as ⚙️)
  ['กาชา', '🎱', { fn: 'gacha' }, 0, 'linear-gradient(#d9c2ff,#7a4fc0)'],   // 🎱 gacha.js: shown when gcOn()
  ['God', '👑', { fn: 'open', kind: 'god' }, 1, 'linear-gradient(#fff1a8,#f0b830)']];
const phOk = a => (!a[3] || me.admin) && (a[2].fn !== 'adReward' || G.ads) && (a[2].fn !== 'openTopup' || G.pay) && (a[2].fn !== 'gacha' || gcOn());   // is this app there for me now?
// the home screen, grouped so the everyday apps come first
const PH_GROUPS = [
  ['ประจำวัน', 'Daily', ['เควสต์','กิจกรรม','อีเวนต์','รางวัล','จดหมาย','สมุดชีวิต','กาชา']],
  ['สังคม', 'Social', ['โทรศัพท์','แชท','เพื่อน','lifebook','คู่รัก','แก๊ง']],
  ['งานและเงิน', 'Economy', ['ตลาดกลาง','แผงลอย','ไรเดอร์','การเงิน','การ์ดบริษัท','ตั๋วสาย 99','บิล']],
  ['บ้านและเมือง', 'Town', ['ตู้เสื้อผ้า','เฟอร์นิเจอร์','ตู้ปลา','สัตว์เลี้ยง','ชาวเมือง','เลือกตั้ง']],
  ['เกมและตั้งค่า', 'Game', ['ตั้งค่า','แนวนอน','อัปเดต','เรื่องเล่า','ชวนเพื่อน','แจ้งบั๊ก']],
];
function phoneLabel(name) {
  const en = window.LT_LANG === 'en';
  if (name === 'กิจกรรม') return en ? 'Calendar' : 'ปฏิทินเมือง';
  if (name === 'อีเวนต์') return en ? 'Events & Pass' : 'อีเวนต์และพาส';
  return name;
}
// not in the phone any more: dropped (main story is under the quests, auction/best home are in 📅 กิจกรรม, delivery is inside 📞 โทรศัพท์) or moved to the ☰ menu
const HAM = ['อัปเดต', 'ตู้เสื้อผ้า', 'สัตว์เลี้ยง', 'ตั้งค่า', 'เรื่องเล่า', 'การเงิน', 'แจ้งบั๊ก', 'ชวนเพื่อน'];
const PH_OUT = new Set(['งาน', 'สมุดปลา', 'เรื่องหลัก', 'บันทึก', 'ประมูล', 'บ้านสวย', 'เดลิเวอรี', 'ลอตเตอรี่', 'บทช่วยสอน', 'วอลเปเปอร์', 'อันดับ', 'สนับสนุน', 'กลุ่มเฟสบุ๊ค', 'โหมดถ่ายรูป', ]);   // ⚙️ settings also stays in the phone (HUD settings must always be reachable, Phase 2C)   // 🌾 farm HUD: no ☰ button, its apps live in the phone   // 🎫 lotto: the seller in the square · 🖼️ wallpaper: in ⚙️ · 🏆 ranks: the board at the town hall · 💖 support: the 💎 · 👥 group: in lifebook
const HAM_IC = { 'การเงิน': '💸', 'สัตว์เลี้ยง': '🐾', 'ตั้งค่า': '⚙️', 'รางวัล': '🏆', 'สมุดปลา': '🐟' };
// 🎆 one icon grid; the player long-presses and drags an icon anywhere to rearrange (kept in this browser only)
const hamSaved = () => { try { const v = JSON.parse(localStorage.getItem('lt_ham2') || 'null'); return Array.isArray(v) ? v : null; } catch { return null; } };
const hamOrder = () => { const sv = (hamSaved() || []).filter(n => HAM.includes(n)); return [...new Set([...sv, ...HAM])]; };
let hamDrag = null, hamDragged = 0;
addEventListener('touchmove', e => { if (hamDrag) e.preventDefault(); }, { passive: false });   // while dragging a ☰ button the menu must not scroll
function hamDragInit(el, key = 'lt_ham2') {   // also the 📱 phone home screen (its own key)
  el.onpointerdown = e => {
    const btn = e.target.closest('button[data-n]'); if (!btn) return;
    const root = el.closest('.phPages') || el; let flipT = 0;   // 📱 the phone's pages: drop on any page, held at the edge = next page
    const x0 = e.clientX, y0 = e.clientY, sc = el.scrollTop, t = setTimeout(() => { hamDrag = { btn }; btn.classList.add('drag'); navigator.vibrate?.(20); }, 350);
    const move = ev => {
      if (!hamDrag) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8 || el.scrollTop !== sc) clearTimeout(t); return; }
      ev.preventDefault(); const o = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('button[data-n]');
      if (o && o !== btn && root.contains(o)) { const r = o.getBoundingClientRect(); ev.clientX > r.left + r.width / 2 ? o.after(btn) : o.before(btn); }
      if (root !== el && Date.now() - flipT > 700) { const r = root.getBoundingClientRect(), d = ev.clientX < r.left + 28 ? -1 : ev.clientX > r.right - 28 ? 1 : 0; if (d) { flipT = Date.now(); phGo(root, Math.round(root.scrollLeft / root.clientWidth) + d); } }
      btn.style.transform = ''; const b = btn.getBoundingClientRect();   // the icon rides under the finger, like a real phone
      btn.style.transform = `translate(${ev.clientX - b.left - b.width / 2}px,${ev.clientY - b.top - b.height / 2}px) scale(1.15)`;
    };
    const up = () => {
      clearTimeout(t); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!hamDrag) return; hamDrag.btn.classList.remove('drag'); hamDrag.btn.style.transform = ''; hamDrag = null; hamDragged = Date.now();
      try { localStorage.setItem(key, JSON.stringify([...root.querySelectorAll('button[data-n]')].map(c => c.dataset.n))); } catch { }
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
const FB_GROUP = 'https://www.facebook.com/share/g/197qjw65nT/';   // the game's Facebook group (the 👥 app in the phone)
const PH_TITLE = { chat: 'แชท', wall: 'วอลเปเปอร์', mkt: 'เดลิเวอรี', taxi: 'แท็กซี่', support: 'สนับสนุน', contacts: 'โทรศัพท์', call: 'กำลังคุย', food: 'เดลิเวอรี', rider: 'งานไรเดอร์', bills: 'บิล', fish: 'สมุดปลา', wx: 'อากาศ', music: 'เพลง' };
let phPg = 0;   // the phone home page the player swiped to (kept across re-renders)
// 🖱️ computers: the wheel, a mouse drag, or a tap on the dots flips the phone pages (no swiping with a mouse)
const phMotion = matchMedia('(prefers-reduced-motion: reduce)');
const phGo = (el, i) => el.scrollTo({ left: Math.max(0, Math.min(i, el.children.length - 1)) * el.clientWidth, behavior: phMotion.matches ? 'instant' : 'smooth' });
document.addEventListener('wheel', e => {
  const el = e.target.closest?.('.phPages');
  if (!el) return;
  if (el.closest('body.nlt:not(.farm)')) {
    if (e.ctrlKey || el.classList.contains('srch')) return;
    const page = e.target.closest('.phPage');
    if (page && Math.abs(e.deltaY) > Math.abs(e.deltaX) && page.scrollHeight > page.clientHeight) {
      if (e.deltaY < 0 ? page.scrollTop > 0 : page.scrollTop + page.clientHeight < page.scrollHeight - 1) return;
    }
  }
  e.preventDefault();
  if (el._wT > performance.now()) return;
  el._wT = performance.now() + 350;
  phGo(el, phPg + (e.deltaY + e.deltaX > 0 ? 1 : -1));
}, { passive: false });
document.addEventListener('click', e => {
  const dot = e.target.closest?.('.phDots i');
  const pages = dot?.closest('.phScr')?.querySelector('.phPages');
  if (!pages) return;
  // Commit the selected page before a clock refresh can interrupt scrolling.
  phPg = [...dot.parentNode.children].indexOf(dot);
  pages.scrollTo({ left: phPg * pages.clientWidth, behavior: 'instant' });
});
let phDrag = null;
document.addEventListener('pointerdown', e => { const el = e.pointerType === 'mouse' && e.target.closest?.('.phPages'); phDrag = el ? { el, x: e.clientX, sl: el.scrollLeft, mv: 0 } : null; });
document.addEventListener('pointermove', e => { if (!phDrag || !(e.buttons & 1) || hamDrag) return; const dx = e.clientX - phDrag.x; if (Math.abs(dx) > 8) { phDrag.mv = 1; phDrag.el.style.scrollSnapType = 'none'; phDrag.el.scrollLeft = phDrag.sl - dx; } });
document.addEventListener('pointerup', e => { if (!phDrag) return; const { el, x, mv } = phDrag; phDrag = null; if (!mv) return; el.style.scrollSnapType = ''; const dx = e.clientX - x; phGo(el, phPg + (dx < -40 ? 1 : dx > 40 ? -1 : 0)); addEventListener('click', ev => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true }); });
document.addEventListener('scroll', e => { const el = e.target; if (!el.classList?.contains('phPages') || el.classList.contains('srch')) return; phPg = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)); el.parentNode.querySelectorAll('.phDots i').forEach((d, i) => d.classList.toggle('on', i === phPg)); }, true);
// 🔍 phone app search: all pages become one grid of the apps whose name matches
let phQ = '';
document.addEventListener('input', e => { if (e.target.classList?.contains('phSearch')) { phQ = e.target.value; phFind(phQ); } });
function phFind(q) {
  const el = document.querySelector('.phPages'); if (!el) return; q = q.trim().toLowerCase();
  el.classList.toggle('srch', !!q); el.parentNode.classList.toggle('srching', !!q);
  if (!q) el.scrollLeft = phPg * el.clientWidth;
  let n = 0; el.querySelectorAll('.phApp').forEach(b => { const ok = !q || [b.textContent, b.dataset?.n].some(v => v?.toLowerCase().includes(q)); b.style.display = ok ? '' : 'none'; n += ok; });
  let no = el.querySelector('.phNone'); if (q && !n) { if (!no) { no = document.createElement('div'); no.className = 'phNone'; el.appendChild(no); } no.textContent = tr('ไม่พบแอปชื่อ') + ' "' + q + '"'; } else no?.remove();
}
setInterval(() => { if (phMotion.matches) return; const b = document.querySelector('.phScr.home .evBan'); if (!b || b.matches(':hover') || b.children.length < 2) return; const w = b.clientWidth, n = Math.round(b.scrollLeft / Math.max(1, w)) + 1; b.scrollTo({ left: n >= b.children.length ? 0 : n * w, behavior: 'smooth' }); }, 5000);   // the event cards rotate
// 📱 drawn app icons (12 Dec sheet, tools/phone_icons.py): app name -> assets/phapp/<file>.webp
// 🎒 bag search: typing filters the bag (the old inline oninput could not reach the game's code, so nothing happened · bug 12 Dec)
document.addEventListener('input', e => {
  if (e.target.id !== 'bagSrch' || panel?.kind !== 'bag') return;
  const v = e.target.value, at = e.target.selectionStart; panel.bq = v; refreshPanel(true);
  const n = document.getElementById('bagSrch'); if (n && n !== e.target) { n.focus(); try { n.setSelectionRange(at, at); } catch { } }
});
document.addEventListener('change', e => { if (e.target.id !== 'bagSort' || panel?.kind !== 'bag') return; panel.gsort = e.target.value; e.target.blur(); FX.play('click'); refreshPanel(true); });
const PH_ICO = { 'เควสต์': 'quest', 'โทรศัพท์': 'call', 'จดหมาย': 'mail', 'เพื่อน': 'friends', 'lifebook': 'lifebook', 'แผงลอย': 'stall', 'บิล': 'bill', 'การ์ดบริษัท': 'stock', 'กิจกรรม': 'events', 'เลือกตั้ง': 'vote',
  'ชาวเมือง': 'town', 'คู่รัก': 'couple', 'แก๊ง': 'gang', 'ตู้เสื้อผ้า': 'wardrobe', 'ตู้ปลา': 'aquarium', 'สัตว์เลี้ยง': 'pets', 'รางวัล': 'rewards', 'ตั๋วสาย 99': 'bus99', 'ดูโฆษณา': 'ads', 'ตั้งค่า': 'settings', 'แนวนอน': 'landscape', 'God': 'god',
  'แชท': 'hud/chat', 'สมุดชีวิต': 'hud/book', 'ตลาดกลาง': 'hud/coin', 'เฟอร์นิเจอร์': 'hud/wardrobe', 'แจ้งบั๊ก': 'hud/bug', 'ชวนเพื่อน': 'hud/invite', 'อัปเดต': 'hud/update', 'การเงิน': 'hud/money', 'เรื่องเล่า': 'hud/tales' };   // not on the sheet: the HUD icon set
const phLong = l => l.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length > 7;   // Thai marks take no width
const PH_DRAWN = false;   // 📱 app icons back to their own colours (user ask 13 Dec): the sheet icons + coloured emoji tiles, not the cream paper tiles
// 📱 new app tiles (one sheet, tools/sheets/phone_apps.png, user 14 Dec): each picture is the whole tile
const PH_T = { 'เควสต์': 'quest', 'โทรศัพท์': 'call', 'จดหมาย': 'mail', 'เพื่อน': 'friends', 'lifebook': 'lifebook', 'กิจกรรม': 'events', 'เลือกตั้ง': 'vote', 'ชาวเมือง': 'town', 'ตู้เสื้อผ้า': 'wardrobe', 'ตู้ปลา': 'aquarium', 'สัตว์เลี้ยง': 'pets', 'รางวัล': 'rewards',
  'ตั้งค่า': 'settings', 'แนวนอน': 'landscape', 'สมุดชีวิต': 'book', 'แชท': 'chat', 'ตลาดกลาง': 'market', 'เฟอร์นิเจอร์': 'furniture', 'อีเวนต์': 'evtiles', 'อัปเดต': 'update', 'เรื่องเล่า': 'tales', 'ชวนเพื่อน': 'invite', 'แจ้งบั๊ก': 'bug', 'การ์ดบริษัท': 'stock',
  'แผงลอย': 'stall', 'คู่รัก': 'couple', 'การเงิน': 'money', 'ตั๋วสาย 99': 'bus99', 'แก๊ง': 'gang', 'กาชา': 'gacha' };
const phIco = l => PH_T[l] ? `<i class="pt" style="background:url(assets/phapp2/${PH_T[l]}.webp?v=1) center/100% 100% no-repeat"></i>` : PH_DRAWN && PH_ICO[l] ? `<i class="pi" style="--pi:url(assets/${PH_ICO[l].includes('/') ? PH_ICO[l] + '.webp?v=d1' : 'phapp/' + PH_ICO[l] + '.webp?v=1'})"></i>` : '';
// 🔴 red dot on an app with something new (user 14 Dec)
const phNew = (l, m) => { try {
  if (l === 'lifebook') return lbUnread() > 0; if (l === 'แชท') return chatNew();
  if (l === 'อัปเดต') return localStorage.getItem('lt_news') !== NEWS[0]?.v;
  if (l === 'เรื่องหลัก') return !!(MSV?.step && !MSV.end && MSV.step.k === 'scene');
  if (l === 'ไรเดอร์') return (me.jobs || []).some(j => j.state === 'open');
  if (l === 'การเงิน') return (me.bills || []).length > 0;
  if (m?.fn === 'tbTile') return !!document.getElementById(m.id)?.classList.contains('has');   // 🎁 event tiles (7 days, krathong…) already know when there is something to collect
} catch { } return false; };
let phAnchor;
function phoneGrid() {   // columns, rows and the height (px) one page of apps has
  if (innerWidth > innerHeight && innerHeight <= 540) return { cols: 6, rows: 3, rowH: 72, avail: innerHeight * .94 - 86 };
  const w = Math.min(320, innerWidth * .88, innerHeight * .94 * 562 / 1046);
  return { cols: 4, rows: 4, rowH: w * .17 + 32, avail: w * 1046 / 562 * .952 - (innerHeight <= 640 ? 108 : 134) };
}
// 📂 small folders share a page while they fit, so the phone is 2–3 swipes instead of 5. secs: [name, n icons] in order → pages of section indexes
function phonePack(secs, { cols, rowH, avail }, head = 26) {
  const pages = []; let left = 0;
  secs.forEach(([, n], i) => { const h = head + Math.ceil(n / cols) * rowH; if (!pages.length || h > left) { pages.push([]); left = avail; } pages.at(-1).push(i); left -= h; });
  return pages;
}
window.addEventListener('resize', () => {
  const pages = document.querySelector('#panel:not(.hidden) .phPages');
  if (!pages) return;
  if (document.activeElement?.classList.contains('phSearch')) return;
  const { cols, rows } = phoneGrid();
  if (+pages.dataset.per !== cols * rows) {
    phAnchor = pages.children[phPg]?.querySelector('.phApp')?.dataset.n;
    refreshPanel(true);
  }
});
const favoriteKey = () => 'lt_favorites_' + me.name;
function phoneFavorites() {
  try {
    const names = JSON.parse(localStorage.getItem(favoriteKey()) || '[]');
    return Array.isArray(names) ? names.filter(n => typeof n === 'string') : [];
  } catch { return []; }
}
document.addEventListener('change', e => {
  const select = e.target;
  if (!select.matches?.('.phChoose') || !select.value || panel?.kind !== 'phone') return;
  const choice = select.value;
  select.selectedIndex = 0;
  phQ = '';
  if (choice.startsWith('page:')) {
    phPg = Number(choice.slice(5));
    document.querySelector('.phSearch').value = '';
    phFind('');
    return;
  }
  const name = choice.slice(4);
  const names = phoneFavorites();
  const next = names.includes(name) ? names.filter(n => n !== name) : [name, ...names];
  try { localStorage.setItem(favoriteKey(), JSON.stringify(next)); }
  catch { return toast(window.LT_LANG === 'en' ? 'Cannot save favorites' : 'บันทึกแอปโปรดไม่ได้', '⚠️', false); }
  phPg = 0;
  refreshPanel(true);
});
function phonePanel(p) {
  const tab = p.tab || (call ? 'call' : 'home');
  const dt = me?.date, clock = hhmm(hourNow());
  const status = `<div class="phStat"><b>${clock}</b><span>📶 🔋</span></div>`;
  if (tab === 'home') {
    const hint0 = (() => { try { if (localStorage.getItem('lt_phHint')) return ''; localStorage.setItem('lt_phHint', 1); } catch { } return '<div class="phHint">👆 ปัดซ้าย-ขวา เพื่อดูแอปอื่น</div>'; })();   // the swipe tip shows once
    if (phQ) setTimeout(() => phFind(phQ), 0);   // the panel redraws now and then: keep the search
    const badge = k => (k === 'call' && call) || (k === 'mail' && (me.mailN || 0) > 0) || (k === 'bills' && (me.bills || []).length) || (k === 'ach' && achTodo().length) ? '<em></em>' : '';
    const app = ([l, m, i, bk]) => `<button class="phApp" data-n="${esc(l)}" data-m="${esc(JSON.stringify(m))}">${phIco(l) || `<i style="background-position:${(i % 4) * 100 / 3}% ${Math.floor(i / 4) * 100 / 3}%"></i>`}${badge(bk)}<small${phLong(phoneLabel(l)) ? ' data-l="l"' : ''}>${esc(phoneLabel(l))}</small></button>`;
    const emApp = ([l, e, m, , bg]) => `<button class="phApp em" data-n="${esc(l)}" data-m="${esc(JSON.stringify(m))}">${phIco(l) || `<i style="background:${bg}">${e}</i>`}${phNew(l, m) ? '<em></em>' : ''}<small${phLong(phoneLabel(l)) ? ' data-l="l"' : ''}>${esc(phoneLabel(l))}</small></button>`;
    const all = {}; for (const a of PH_APPS) if (!PH_OUT.has(a[0])) all[a[0]] = app(a);
    if (job('rider')) all['ไรเดอร์'] = emApp(['ไรเดอร์', '🛵', { fn: 'qtab', set: { tab: 'rider' } }, 0, 'linear-gradient(#ffe7a8,#f08a24)']);   // 🛵 riders could not find their job list (it hid as a tab in เดลิเวอรี)
    if (document.body.classList.contains('farm')) for (const t of document.querySelectorAll('#topBar > .tile')) {   // 🌾 the event tiles (7 days, news, bus 99, festival) the ☰ menu used to carry
      if (t.id === 'evBtn' || t.id === 'passBtn' || t.classList.contains('hidden') || t.classList.contains('nbHide')) continue;
      const l = t.querySelector('i')?.textContent || ''; if (l && !PH_ICO[l]) { const ic = { ev7Btn: 'hud/gift', paperBtn: 'hud/news', busBtn: 'hud/bus', lkBtn: 'hud/krathong' }[t.id]; if (ic) PH_ICO[l] = ic; } if (l) all[l] = emApp([l, { ev7Btn: '🎁', paperBtn: '📰', busBtn: '🚌', lkBtn: '🏮' }[t.id] || '⭐', { fn: 'tbTile', id: t.id }, 0, 'linear-gradient(#fff3c4,#e0a83a)']);
    }
    for (const a of PH_MORE.filter(a => !PH_OUT.has(a[0]) && phOk(a))) all[a[0]] = emApp(a);
    // one swipeable page per group (no scrolling down); anything not in a group goes on the last page
    const phSv = (() => { try { const v = JSON.parse(localStorage.getItem('lt_ph1') || 'null'); return Array.isArray(v) ? v : []; } catch { return []; } })();   // ✋ the player's own icon order
    const nbHide = nbActive() && !localStorage.getItem('lt_allapps') ? new Set(['การ์ดบริษัท', 'แก๊ง', 'ตั๋วสาย 99', 'แผงลอย', 'คู่รัก', 'การเงิน', 'บิล']) : null;
    const grid = phoneGrid(), { cols, rows } = grid;
    const per = cols * rows, pgs = [], available = new Set(Object.keys(all).filter(n => !nbHide?.has(n)));
    const en = window.LT_LANG === 'en';
    // A custom order can cross category boundaries. Keep it intact on numbered pages.
    const custom = phSv.some(n => available.has(n));
    const groups = custom ? [['แอปของฉัน', 'My apps', [...phSv, ...available]]] : PH_GROUPS;
    const favorites = phoneFavorites().filter(n => available.has(n));
    const folders = [['แอปโปรด', 'Favorites', favorites], ...groups];
    for (const [th, english, names] of [...folders, ['อื่น ๆ', 'More', [...available]]]) {
      const items = names.filter(n => available.delete(n));
      for (let i = 0; i < items.length; i += per) {
        const page = items.slice(i, i + per);
        pgs.push([en ? english : th, page.length, page.map(n => all[n]).join(''), page.includes(phAnchor)]);
      }
    }
    if (nbHide) pgs.push([en ? 'More' : 'เพิ่มเติม', cols, `<div class="phUnlock">${B('🔓 แสดงแอปขั้นสูงทั้งหมด', { fn: 'nbShowAll' })}</div>`]);
    const packed = phonePack(pgs, grid), at = phAnchor ? packed.findIndex(ix => ix.some(i => pgs[i][3])) : -1; if (at >= 0) phPg = at; phAnchor = null;
    phPg = Math.min(phPg, packed.length - 1); setTimeout(() => { document.querySelectorAll('.phApps').forEach(a => hamDragInit(a, 'lt_ph1')); const el = document.querySelector('.phPages'); if (el && phPg) el.scrollLeft = phPg * el.clientWidth; }, 0);
    const pages = packed.map(ix => `<div class="phPage">${ix.map(i => `<div class="phSec">${pgs[i][0]}</div><div class="phApps">${pgs[i][2]}</div>`).join('')}</div>`).join('');
    const folderOptions = packed.flatMap((ix, i) => ix.map(k => `<option value="page:${i}">${i + 1} · ${esc(pgs[k][0])}</option>`)).join('');
    const pinOptions = Object.keys(all).filter(n => !nbHide?.has(n)).map(n =>
      `<option value="pin:${esc(n)}">${favorites.includes(n) ? '★' : '☆'} ${esc(tr(phoneLabel(n)))}</option>`).join('');
    const title = en ? 'Folders & favorites' : 'หมวดและแอปโปรด';
    const choose = `<select class="phChoose" aria-label="${title}"><option value="">★</option><optgroup label="${title}">${folderOptions}</optgroup><optgroup label="${en ? 'Pin or unpin' : 'ปักหมุดหรือเอาออก'}">${pinOptions}</optgroup></select>`;
    const dots = packed.map((g, i) => `<i class="${i === phPg ? 'on' : ''}"></i>`).join('');
    return `<div class="phone"><div class="phScr home">${wallLayer()}${status}<div class="phClock sm"><b>${clock}</b><small>${dt ? dtTxt(dt) : ''}</small></div><div class="phTools"><input class="phSearch" type="search" placeholder="🔍 ค้นหาแอป" autocomplete="off" value="${esc(phQ)}">${choose}<button class="phX" data-m='{"fn":"phClose"}' title="ปิดมือถือ">✕</button></div><div class="phPages" data-per="${per}" style="--ph-cols:${cols}">${pages}</div><div class="phDots">${dots}</div>${hint0}</div><img class="phFrame" src="assets/phone/frame2.webp?v=1" alt=""></div>`;
  }
  let body = '';
  if (tab === 'contacts') {
    const fMap = new Map((me.friends || []).map(f => [f.p, f]));
    const onl = new Set((me.friends || []).filter(f => f.on).map(f => f.p));
    const fav = new Set((me.friends || []).filter(f => f.fav).map(f => f.p)), list = (me.contacts || []).slice().sort((x, y) => fav.has(y.p) - fav.has(x.p) || onl.has(y.p) - onl.has(x.p) || (fMap.get(y.p)?.lastOff || 0) - (fMap.get(x.p)?.lastOff || 0));
    const delMode = !!p.cDel, AVC = ['#f4a261', '#2a9d8f', '#e76f51', '#8e7dd6', '#4f9ad8', '#e05a8a', '#5fae5a', '#c9a227'];
    const av = (n, on) => { const t = [...String(n || '?')][0].toUpperCase(), h = [...String(n || '')].reduce((x, ch) => x + ch.charCodeAt(0), 0); return `<div class="ctcAv" style="background:${AVC[h % AVC.length]}">${esc(t)}${on ? '<i></i>' : ''}</div>`; };
    const row = c => {   // 📇 one line like a real phone book: round letter picture, name, status, call button
      const f = fMap.get(c.p), cn = f?.n || c.n, isOn = onl.has(c.p);
      const st = isOn ? (f?.where ? `ออนไลน์ · ${esc(f.where)}` : 'ออนไลน์') : friendSeenTxt(f?.lastOff);
      const acts = delMode ? B('🗑️ ลบเบอร์', { fn: 'delContact', phone: c.p, n: cn }, 'cDelBtn')
        : `${B(fav.has(c.p) ? '★' : '☆', { t: 'contact_pin', phone: c.p }, 'ctcB star' + (fav.has(c.p) ? ' on' : ''))}${isOn ? B('📍', { t: 'friendgo', phone: c.p }, 'ctcB') : ''}${B('📞', { t: 'call', phone: c.p }, 'ctcB call', !!call)}`;
      return `<div class="ctcR">${av(cn, isOn)}<div class="ctcT"><b>${esc(cn)}</b><small>${c.p} · ${st}</small></div><div class="ctcA">${acts}</div></div>`;
    };
    const favs = list.filter(c => fav.has(c.p)), rest = list.filter(c => !fav.has(c.p)).sort((x, y) => String(fMap.get(x.p)?.n || x.n).localeCompare(String(fMap.get(y.p)?.n || y.n), 'th'));
    let letter = '', rows = favs.length ? `<div class="ctcH">⭐</div>${favs.map(row).join('')}` : '';
    for (const c of rest) { const l = [...String(fMap.get(c.p)?.n || c.n || '?')][0].toUpperCase(); if (l !== letter) { letter = l; rows += `<div class="ctcH">${esc(l)}</div>`; } rows += row(c); }
    const taxiRow = G.taxi ? `<div class="ctcR"><div class="ctcAv" style="background:#f2c230">🚕</div><div class="ctcT"><b>แท็กซี่ Lifetown</b><small>${G.taxi.phone.replace(/(\d{3})(\d{3})/, '$1-$2')} · เรียกได้ 24 ชม.</small></div><div class="ctcA">${B('📞', { fn: 'qtab', set: { tab: 'taxi' } }, 'ctcB call')}</div></div>` : '';
    body = `<div class="ctc"><div class="ctcMe">${av(me.name)}<div class="ctcT"><b>${esc(me.name || '')}</b><small>📱 เบอร์ของคุณ: <b>${me.phone}</b></small><small>บอกเบอร์นี้ให้เพื่อน แล้วเพื่อนจะบันทึกและโทรหาคุณได้</small></div></div>
      <div class="ctcDial"><input id="phIn" inputmode="numeric" maxlength="6" placeholder="เบอร์ 6 หลัก">${B('📞', { fn: 'dialNum' }, 'ctcB call')}${B('บันทึก', { fn: 'addContact' }, 'ctcB txt')}</div>
      <div class="ctcLinks">${B('🛵 สั่งเดลิเวอรี', { fn: 'qtab', set: { tab: 'food' } }, 'ctcB link')}${list.length ? B(delMode ? '✅ เสร็จสิ้น' : '🗑️ จัดการ/ลบเบอร์', { fn: 'qtab', set: { cDel: delMode ? 0 : 1 } }, 'ctcB link') : ''}</div>
      <div class="ctcList">${taxiRow}${rows || (taxiRow ? '' : '<div class="sub">ยังไม่มีรายชื่อ</div>')}</div></div>`;
  } else if (tab === 'taxi') {
    const T = G.taxi; if (!T) body = '<div class="sub">ยังไม่เปิดบริการ</div>';
    else {
      const AA = areaOf(me.x, me.y), ar = AA?.id || '', area = ar.startsWith('yard') ? 'housing' : ar, inRoom = !AA || AA.kind === 'room' || ar === 'farm';
      const OUT = { housing: { x: 50, y: 4 }, park: { x: 54, y: 57.4 }, temple: { x: 59.7, y: 72.3 } }, here = OUT[area] || { x: me.x, y: me.y };
      const fee = d => { const t = OUT[d.id] || d; return Math.round(T.base + Math.hypot(here.x - t.x, here.y - t.y) * T.perTile + (area !== 'town' ? T.far : 0) + (OUT[d.id] ? T.far : 0)); };
      const rows = T.dest.filter(d => Math.hypot(me.x - d.x, me.y - d.y) >= 3).map(d => [d, fee(d)]).sort((x, y) => x[1] - y[1])
        .map(([d, f]) => `<button class="txT" data-m='${JSON.stringify({ fn: 'taxiGo', dest: d.id })}' data-q="${esc((d.label + ' ' + tr(d.label)).toLowerCase())}" ${inRoom || me.money < f ? 'disabled' : ''}><i>${d.icon}</i><b>${esc(window.LT_LANG === 'en' ? tr(d.label) : d.label.replace(' 24 ชม.', '').replace(' · สาขา', ' '))}</b><small>${money(f)}</small></button>`).join('');
      body = `<input class="txQ" type="search" maxlength="20" placeholder="🔍 ค้นหาปลายทาง" autocomplete="off"><div class="sub">${inRoom ? '🚪 ออกไปรอริมถนนข้างนอกก่อน แล้วค่อยเรียกรถ' : `แตะที่ที่จะไป แท็กซี่มารับถึงที่ · โทร ${T.phone.replace(/(\d{3})(\d{3})/, '$1-$2')}`}</div><div class="txG">${rows}</div>`;
    }
  } else if (tab === 'call') {
    if (!call) body = '<div class="sub">ยังไม่มีสาย — โทรหาเพื่อนจากแท็บรายชื่อ (เพื่อนต้องออนไลน์)</div>';
    else { call.unread = 0; setTimeout(paintCallChip, 0); }
    if (call) body = `<div class="jobbox ok">📞 กำลังคุยกับ <b>${esc(call.with)}</b><div class="sub">${call.payer ? `คุณเป็นคนโทร · ค่าโทร ${money(call.fee)}/นาที · จ่ายแล้ว ${money(call.paid)} (${call.mins} นาที)` : 'อีกฝ่ายเป็นคนจ่ายค่าโทร'}</div></div><div id="callMsgs">${callLog.map(m => `<div class="${m.me ? 'me' : ''}"><b>${m.me ? 'คุณ' : esc(m.name)}</b>: ${esc(m.text)}</div>`).join('')}</div>
      <form id="callForm" class="rowf"><input id="callIn" maxlength="120" placeholder="พิมพ์คุยในสาย..." autocomplete="off"><button class="primary" type="submit">ส่ง</button></form><div class="grid2">${B('➖ ย่อหน้าต่าง (คุยต่อได้)', { fn: 'callMin' })}${B('📵 วางสาย', { t: 'call_end' }, 'warn big')}</div>`;
  } else if (tab === 'food') {
    const open = isOpen('restaurant');
    const rows = Object.entries(G.items).filter(([, it]) => it.menu).map(([id, it]) => itemRow(id, B(`สั่ง ${money(it.base)}+ส่ง`, { fn: 'order', item: id }, 'good', !open), eatText(it.eat))).join('');
    const mine = (me.myOrders || []).filter(o => o.src !== 'market').map(o => itemRowRaw(G.items[o.item].icon, esc(G.items[o.item].name), o.state === 'open' ? '⏳ รอไรเดอร์รับออเดอร์' : o.state === 'taken' ? `🏃 ${esc(o.rider)} กำลังไปรับที่ร้าน` : `🛵 ${esc(o.rider)} กำลังมาส่ง`, o.state === 'open' ? B('ยกเลิก', { t: 'order_cancel', id: o.id }, 'warn') : '')).join('');
    body = `<div class="sub">${open ? 'ร้านอาหารเปิดอยู่' : '🔒 ร้านอาหารปิด (07:00–23:00)'} · ค่าส่งคิดตามระยะทาง · ไรเดอร์ผู้เล่นมาส่งถึงตัว (ถ้าไม่มีไรเดอร์ ร้านส่งเองแต่ช้า)</div>
      ${mine ? `<div class="sub"><b>ออเดอร์ของฉัน</b></div><div class="list">${mine}</div>` : ''}
      <div class="rowf" style="margin:8px 0">ทิปไรเดอร์ <input id="tipIn" type="number" inputmode="numeric" min="0" max="500" value="${p.tip || 0}" style="width:90px"> LC</div><div class="list">${rows}</div>`;
  } else if (tab === 'mkt') {
    const mk = wd?.mk || {}, q = (p.mq || '').trim().toLowerCase();
    const rows = Object.entries(G.items).filter(([id, it]) => (mk[id]?.n || 0) > 0 && !it.egg && (!q || it.name.toLowerCase().includes(q))).sort((a, b) => a[1].name.localeCompare(b[1].name, 'th'))
      .map(([id]) => itemRow(id, `<div class="col2">${B(`x1 ${money(mk[id].best)}`, { fn: 'morder', item: id, qty: 1 }, 'good', me.money < mk[id].best)}${mk[id].n > 1 ? B('x5', { fn: 'morder', item: id, qty: 5 }) : ''}</div>`, `ผู้เล่นวางขาย ${mk[id].n} ชิ้น · ถูกสุด ${money(mk[id].best)}`)).join('');
    const mine = (me.myOrders || []).filter(o => o.src === 'market').map(o => itemRowRaw(G.items[o.item].icon, `${esc(G.items[o.item].name)} x${o.qty}`, o.state === 'open' ? '⏳ รอไรเดอร์รับออเดอร์' : o.state === 'taken' ? `🏃 ${esc(o.rider)} กำลังไปรับที่ตลาด` : `🛵 ${esc(o.rider)} กำลังมาส่ง`, o.state === 'open' ? B('ยกเลิก', { t: 'order_cancel', id: o.id }, 'warn') : '')).join('');
    body = `<div class="sub">🏪 สั่งของที่ผู้เล่นวางขายในตลาดกลาง ไรเดอร์ไปรับที่ตลาดแล้วมาส่งถึงตัว · จ่ายค่าของ + ค่าส่ง (ไม่มีใครรับใน 10 นาที ของจะส่งเข้ากระเป๋าให้เอง)</div>
      ${mine ? `<div class="sub"><b>ออเดอร์ของฉัน</b></div><div class="list">${mine}</div>` : ''}
      <input id="mqIn" placeholder="🔍 ค้นหาสินค้า" value="${esc(p.mq || '')}" autocomplete="off" oninput="this.dataset.v=this.value">
      <div class="rowf" style="margin:8px 0">ทิปไรเดอร์ <input id="tipIn" type="number" inputmode="numeric" min="0" max="500" value="${p.tip || 0}" style="width:90px"> LC</div><div class="list">${rows || '<div class="sub">ตอนนี้ยังไม่มีผู้เล่นวางขายของ</div>'}</div>`;
  } else if (tab === 'rider') body = riderJobs();
  else if (tab === 'bills') body = billsBox();
  else if (tab === 'chat') { chatSeen(); body = chatBody(); }
  else if (tab === 'fish') body = fishBook();
  else if (tab === 'aq') body = aqBox();
  else if (tab === 'support') body = `<div class="phSup"><div class="big">💖</div><b>สนับสนุน Lifetown ชีวิตนี้เลือกได้</b><small>ขอบคุณที่เล่นด้วยกันนะครับ ทุกการสนับสนุนช่วยให้เซิร์ฟเวอร์เปิดต่อและมีอัปเดตใหม่ๆ</small>
    <div class="qrBox"><img src="assets/ui/support_qr.png?v=1" alt="QR สนับสนุน" onerror="this.parentNode.classList.add('none')"><span>QR สนับสนุนเร็วๆ นี้</span></div>
    <a class="qrSave" href="assets/ui/support_qr.png?v=1" download="lifetown-support-qr.png">📥 บันทึกรูป QR</a><small class="qrHint">หรือกดค้างที่รูปแล้วเลือก "บันทึกรูปภาพ"</small>
    <div class="by">ผู้จัดทำ<br><b>นาย วราวุฒิ สีเสือ</b></div></div>`;
  else if (tab === 'wx') { const ev = wd?.ev, h = hourNow(); body = `<div class="phWx"><div class="big">${ev?.id === 'rain' ? '🌧️' : h >= 19 || h < 6 ? '🌙' : h < 8 || h >= 17 ? '⛅' : '☀️'}</div><b>${clock}</b><small>${dt ? dtTxt(dt) : ''}</small><div class="jobbox">${ev ? esc(ev.text) : 'วันนี้อากาศปกติ ไม่มีเหตุการณ์พิเศษ'}</div></div>`; }
  else if (tab === 'wall') {
    const W = PWALL || {}, sw = WALL_COLS.map((c, i) => `<button class="wSw${!W.img && W.c === i ? ' on' : ''}" style="background:${c}" data-m='{"fn":"wallSet","c":${i}}'></button>`).join('');
    const sl = (k, l, min, max, st) => `<label class="wSl">${l}<input type="range" data-wall="${k}" min="${min}" max="${max}" step="${st}" value="${W[k] ?? WALL_DEF[k]}"></label>`;
    body = `<div class="wPrev">${wallLayer()}</div>
      <div class="sub"><b>📷 ใช้รูปของคุณ</b></div><div class="grid2"><button class="good" id="wallPick" type="button">📷 เลือกรูป</button><input type="file" id="wallFile" accept="image/*" hidden>${B('↺ ค่าเริ่มต้น', { fn: 'wallSet', c: -1 })}</div>
      ${W.img ? `<div class="sub" style="margin-top:8px"><b>ปรับรูป</b></div>${sl('z', '🔍 ซูม', 1, 3, .05)}${sl('x', '↔️ ซ้าย-ขวา', 0, 100, 1)}${sl('y', '↕️ ขึ้น-ลง', 0, 100, 1)}${sl('d', '🌙 ความมืด', 0, .6, .02)}` : ''}
      <div class="sub" style="margin-top:8px"><b>🎨 สีพื้นฐาน</b></div><div class="wSws">${sw}</div>
      <div class="sub">วอลเปเปอร์เก็บไว้ในเครื่องนี้เท่านั้น ถ้าเปลี่ยนเครื่องต้องตั้งใหม่</div>`;
  }
  else if (tab === 'music') body = `<div class="phWx"><div class="big">🎵</div><b>${(h => h >= 6 && h < 19 ? 'เพลงกลางวัน' : 'เพลงกลางคืน')(hourNow())}</b><small>เพลงเปลี่ยนเองตามเวลาในเกม</small></div><div class="grid2">${B(FX.opts.music ? '🎵 เพลง: เปิด' : '🔇 เพลง: ปิด', { fn: 'toggle', k: 'music' }, FX.opts.music ? 'primary' : '')}${B(FX.opts.sfx ? '🔊 เสียงเอฟเฟกต์: เปิด' : '🔇 เสียงเอฟเฟกต์: ปิด', { fn: 'toggle', k: 'sfx' }, FX.opts.sfx ? 'primary' : '')}</div>`;
  const sub = tab === 'contacts' || tab === 'call' ? `<div class="tabs ctcSeg">${B('📇 รายชื่อ', { fn: 'qtab', set: { tab: 'contacts' } }, tab === 'contacts' ? 'primary' : '')}${B(call ? '📞 กำลังคุย' : '📞 สาย', { fn: 'qtab', set: { tab: 'call' } }, tab === 'call' ? 'primary' : '')}</div>`
    : tab === 'food' || tab === 'rider' || tab === 'mkt' ? `<div class="tabs">${B('🍔 อาหาร', { fn: 'qtab', set: { tab: 'food' } }, tab === 'food' ? 'primary' : '')}${B('🏪 ของจากตลาด', { fn: 'qtab', set: { tab: 'mkt' } }, tab === 'mkt' ? 'primary' : '')}${job('rider') ? B('🛵 งานไรเดอร์', { fn: 'qtab', set: { tab: 'rider' } }, tab === 'rider' ? 'primary' : '') : ''}</div>` : '';
  return `<div class="phone"><div class="phScr">${status}<div class="phHead"><button data-m='{"fn":"qtab","set":{"tab":"home"}}'>‹</button><b>${PH_TITLE[tab] || ''}</b><button class="phX" data-m='{"fn":"phClose"}' title="ปิดมือถือ">✕</button></div><div class="phBody">${sub}${body}</div></div><img class="phFrame" src="assets/phone/frame2.webp?v=1" alt=""></div>`;
}
document.addEventListener('input', e => {   // 🚕 taxi search
  if (!e.target.classList?.contains('txQ')) return;
  const t = e.target.value.trim().toLowerCase(); for (const b of e.target.parentNode.querySelectorAll('.txT')) b.hidden = !!t && !b.dataset.q.includes(t);
});
