'use strict';
// 📱 the in-game phone (part of game.js; home screen redone + split from wallpaper.js 23 Dec): today's card, the apps in cards on two pages, four apps always at hand in the bottom bar.
// Arranging: hold an app (or tap จัดแอป), then drag it, or tap two and they swap. Look = the "📱 Phone" block at the end of style.css, sizes from phoneGrid(); test tools/phone_ui.test.js
// [name, what a tap does]; the pictures: PH_T below
const PH_APPS = [
  ['โทรศัพท์', { fn: 'qtab', set: { tab: 'contacts' } }], ['จดหมาย', { fn: 'open', kind: 'mail' }], ['เดลิเวอรี', { fn: 'qtab', set: { tab: 'food' } }],
  ['การ์ดบริษัท', { fn: 'open', kind: 'bank', set: { btab: 'stock' } }], ['ตั้งค่า', { fn: 'open', kind: 'settings' }], ['รางวัล', { fn: 'open', kind: 'achv' }],
  ['สัตว์เลี้ยง', { fn: 'open', kind: 'pets' }], ['สมุดปลา', { fn: 'qtab', set: { tab: 'fish' } }]];
// [name, emoji (apps with no drawn picture), what a tap does, admins only, tile colour]
const PH_MORE = [['งาน', '💼', { fn: 'open', kind: 'career' }, 0, 'linear-gradient(#d6ecff,#3f7fd6)'], ['เควสต์', '📜', { fn: 'open', kind: 'quests' }, 0, 'linear-gradient(#fff3c4,#e0a83a)'], ['สมุดชีวิต', '📖', { fn: 'openLBook' }, 0, 'linear-gradient(#f3dcc0,#a0703a)'], ['แชท', '💬', { fn: 'qtab', set: { tab: 'chat' } }, 0, 'linear-gradient(#bff0c0,#2fa84f)'], ['ตลาดกลาง', '🏪', { fn: 'open', kind: 'market', set: { st: 'market', ph: 1 } }, 0, 'linear-gradient(#ffe2b0,#e08a2e)'], ['เฟอร์นิเจอร์', '🛋️', { fn: 'open', kind: 'furnshop', set: { st: 'furnshop', ph: 1 } }, 0, 'linear-gradient(#f3dcc0,#a0703a)'], ['แผงลอย', '🏮', { fn: 'openStalls' }, 0, 'linear-gradient(#ffd6a5,#e85d04)'], ['คู่รัก', '💍', { fn: 'openCouple' }, 0, 'linear-gradient(#ffd1e3,#e0508a)'], ['กิจกรรม', '📅', { fn: 'openCal' }, 0, 'linear-gradient(#bfe3ff,#3b7bd1)'], ['อีเวนต์', '🎁', { fn: 'evTiles' }, 0, 'linear-gradient(#ffe0a0,#e0602a)'], ['ประมูล', '🏆', { fn: 'openAuc' }, 0, 'linear-gradient(#ffe680,#b8860b)'], ['บ้านสวย', '🏡', { fn: 'openHomes' }, 0, 'linear-gradient(#ffe7a8,#e08a2c)'], ['lifebook', '📘', { fn: 'social', k: 'ideas' }, 0, 'linear-gradient(#8ec5ff,#1d6fe0)'], ['ชาวเมือง', '💞', { fn: 'openFolks' }, 0, 'linear-gradient(#ffd0e4,#e0508a)'], ['เพื่อน', '👥', { fn: 'open', kind: 'friends' }, 0, 'linear-gradient(#c8f0ff,#2f9be0)'], ['เรื่องหลัก', '📕', { fn: 'openMain' }, 0, 'linear-gradient(#ffd38a,#8a3b2a)'], ['บันทึก', '📜', { fn: 'openJournal' }, 0, 'linear-gradient(#fff0c8,#e0a23a)'], ['วอลเปเปอร์', '🖼️', { fn: 'qtab', set: { tab: 'wall' } }, 0, 'linear-gradient(#ffe0f4,#b07cf0)'], ['การเงิน', '💸', { fn: 'openLedger' }, 0, 'linear-gradient(#d2f5ff,#2fa0c8)'], ['อัปเดต', '🆕', { fn: 'open', kind: 'news' }, 0, 'linear-gradient(#d8ffd2,#3fb54f)'], ['เรื่องเล่า', '📕', { fn: 'story' }, 0, 'linear-gradient(#ffe3c2,#e0613a)'], ['บทช่วยสอน', '📖', { fn: 'tut' }, 0, 'linear-gradient(#ffe9c8,#e0913a)'], ['ลอตเตอรี่', '🎫', { fn: 'openLotto' }, 0, 'linear-gradient(#ffd0d0,#e0404a)'], ['ตั๋วสาย 99', '🚌', { fn: 'open', kind: 'bus99' }, 0, 'linear-gradient(#5a6b7a,#1e2a36)'], ['ชวนเพื่อน', '🤝', { fn: 'openInvite' }, 0, 'linear-gradient(#c7f7c0,#2fb36a)'], ['เลือกตั้ง', '🏛️', { fn: 'openMayor' }, 0, 'linear-gradient(#9bb8ff,#3d5bd9)'], ['แก๊ง', '🏴', { fn: 'openGang' }, 0, 'linear-gradient(#ff9a8a,#c9302c)'], ['ดูโฆษณา', '🎁', { fn: 'adReward' }, 0, 'linear-gradient(#ffe08a,#ff9f43)'], ['อันดับ', '🏅', { fn: 'open', kind: 'rank' }, 0, 'linear-gradient(#ffe7a0,#d9a93a)'],
  ['กลุ่มเฟสบุ๊ค', '👥', { fn: 'fbGroup' }, 0, 'linear-gradient(#7fb0ff,#1877f2)'], ['สนับสนุน', '💖', { fn: 'qtab', set: { tab: 'support' } }, 0, 'linear-gradient(#ffd0e4,#f06b9c)'],
  ['ตู้เสื้อผ้า', '👗', { fn: 'open', kind: 'bag', set: { gtab: 'wear' } }, 0, 'linear-gradient(#ffe0f0,#c95fa0)'],
  ['ตู้ปลา', '🐠', { fn: 'qtab', set: { tab: 'aq' } }, 0, 'linear-gradient(#cdefff,#2f8fd8)'],   // 🐠 home tank (it lived in the old fish book app)
  ['แจ้งบั๊ก', '🐞', { fn: 'open', kind: 'bug' }, 0, 'linear-gradient(#ffd9c2,#e0673b)'],
  ['แนวนอน', '🔄', { fn: 'fs', mode: 'landscape' }, 0, 'linear-gradient(#d8e6ff,#5a7bd8)'],   // 🔄 full screen + landscape (same as ⚙️)
  ['กาชา', '🎱', { fn: 'gacha' }, 0, 'linear-gradient(#d9c2ff,#7a4fc0)'],   // 🎱 gacha.js: shown when gcOn()
  ['God', '👑', { fn: 'open', kind: 'god' }, 1, 'linear-gradient(#fff1a8,#f0b830)']];
const phOk = a => (!a[3] || me.admin) && (a[2].fn !== 'adReward' || G.ads) && (a[2].fn !== 'openTopup' || G.pay) && (a[2].fn !== 'gacha' || gcOn());   // is this app there for me now?
// the home screen: the apps people open every day come first; the cards are sized so everything fits on two pages
const PH_GROUPS = [
  ['ประจำวัน', 'Daily', ['เควสต์', 'กิจกรรม', 'อีเวนต์', 'รางวัล', 'จดหมาย', 'สมุดชีวิต', 'ไรเดอร์', 'กาชา']],
  ['ผู้คน', 'People', ['โทรศัพท์', 'แชท', 'เพื่อน', 'lifebook', 'ชาวเมือง', 'คู่รัก', 'แก๊ง', 'ชวนเพื่อน', 'เลือกตั้ง']],
  ['เงินและร้าน', 'Money & shops', ['ตลาดกลาง', 'แผงลอย', 'การเงิน', 'การ์ดบริษัท']],
  ['บ้านของฉัน', 'My home', ['ตู้เสื้อผ้า', 'เฟอร์นิเจอร์', 'ตู้ปลา', 'สัตว์เลี้ยง']],
  ['เกม', 'Game', ['ตั้งค่า', 'อัปเดต', 'เรื่องเล่า', 'ตั๋วสาย 99', 'แนวนอน', 'แจ้งบั๊ก', 'ดูโฆษณา', 'God']],
];
const PH_DOCK = ['เควสต์', 'แชท', 'จดหมาย', 'โทรศัพท์'];   // the bottom bar until the player picks their own four (saved as favourites)
const PH_LABEL = { 'กิจกรรม': ['ปฏิทิน', 'Calendar'], 'อีเวนต์': ['อีเวนต์', 'Events'], 'โทรศัพท์': ['โทรศัพท์', 'Phone'], 'เพื่อน': ['เพื่อน', 'Friends'], 'ตลาดกลาง': ['ตลาดกลาง', 'Market'], 'ตู้ปลา': ['ตู้ปลา', 'Fish tank'], 'ตั๋วสาย 99': ['ตั๋วสาย 99', 'Bus 99'], 'ชวนเพื่อน': ['ชวนเพื่อน', 'Invite'], 'แจ้งบั๊ก': ['แจ้งบั๊ก', 'Bug'], 'แนวนอน': ['แนวนอน', 'Rotate'], 'ดูโฆษณา': ['ดูโฆษณา', 'Watch ad'] };   // one short line under the icon
const phoneLabel = n => PH_LABEL[n]?.[window.LT_LANG === 'en' ? 1 : 0] || n;
const PH_OUT = new Set(['งาน', 'สมุดปลา', 'เรื่องหลัก', 'บันทึก', 'ประมูล', 'บ้านสวย', 'เดลิเวอรี', 'ลอตเตอรี่', 'บทช่วยสอน', 'วอลเปเปอร์', 'อันดับ', 'สนับสนุน', 'กลุ่มเฟสบุ๊ค', 'โหมดถ่ายรูป', ]);   // ⚙️ settings also stays in the phone (HUD settings must always be reachable, Phase 2C)   // 🌾 farm HUD: no ☰ button, its apps live in the phone   // 🎫 lotto: the seller in the square · 🖼️ wallpaper: in ⚙️ · 🏆 ranks: the board at the town hall · 💖 support: the 💎 · 👥 group: in lifebook
const FB_GROUP = 'https://www.facebook.com/share/g/197qjw65nT/';   // the game's Facebook group (the 👥 app in the phone)
const PH_TITLE = { chat: 'แชท', wall: 'วอลเปเปอร์', mkt: 'เดลิเวอรี', taxi: 'แท็กซี่', support: 'สนับสนุน', contacts: 'โทรศัพท์', call: 'โทรศัพท์', aq: 'ตู้ปลา', food: 'เดลิเวอรี', rider: 'งานไรเดอร์', bills: 'บิล', fish: 'สมุดปลา', wx: 'อากาศ', music: 'เพลง' };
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
  const scr = el.parentNode, hit = b => [b.textContent, b.dataset?.n].some(v => v?.toLowerCase().includes(q));
  el.classList.toggle('srch', !!q); scr.classList.toggle('srching', !!q);
  if (!q) el.scrollLeft = phPg * el.clientWidth;
  el.querySelectorAll('.phCp').forEach(b => b.remove());
  let n = 0; el.querySelectorAll('.phApp').forEach(b => { const ok = !q || hit(b); b.style.display = ok ? '' : 'none'; n += ok; });
  if (q) for (const b of [...scr.querySelectorAll('.phDock .phApp')].reverse()) if (hit(b)) { const c = b.cloneNode(true); c.classList.add('phCp'); c.onclick = () => b.click(); el.prepend(c); n++; }   // the bottom bar's apps are found too
  let no = el.querySelector('.phNone'); if (q && !n) { if (!no) { no = document.createElement('div'); no.className = 'phNone'; el.appendChild(no); } no.textContent = tr('ไม่พบแอปชื่อ') + ' "' + q + '"'; } else no?.remove();
}
// 📱 the ☰ list's icons (farmhud.js): app name -> assets/phapp/<file>.webp
const PH_ICO = { 'เควสต์': 'quest', 'โทรศัพท์': 'call', 'จดหมาย': 'mail', 'เพื่อน': 'friends', 'lifebook': 'lifebook', 'แผงลอย': 'stall', 'บิล': 'bill', 'การ์ดบริษัท': 'stock', 'กิจกรรม': 'events', 'เลือกตั้ง': 'vote',
  'ชาวเมือง': 'town', 'คู่รัก': 'couple', 'แก๊ง': 'gang', 'ตู้เสื้อผ้า': 'wardrobe', 'ตู้ปลา': 'aquarium', 'สัตว์เลี้ยง': 'pets', 'รางวัล': 'rewards', 'ตั๋วสาย 99': 'bus99', 'ดูโฆษณา': 'ads', 'ตั้งค่า': 'settings', 'แนวนอน': 'landscape', 'God': 'god',
  'แชท': 'hud/chat', 'สมุดชีวิต': 'hud/book', 'ตลาดกลาง': 'hud/coin', 'เฟอร์นิเจอร์': 'hud/wardrobe', 'แจ้งบั๊ก': 'hud/bug', 'ชวนเพื่อน': 'hud/invite', 'อัปเดต': 'hud/update', 'การเงิน': 'hud/money', 'เรื่องเล่า': 'hud/tales' };   // not on the sheet: the HUD icon set
// 📱 new app tiles (one sheet, tools/sheets/phone_apps.png, user 14 Dec): each picture is the whole tile
const PH_T = { 'เควสต์': 'quest', 'โทรศัพท์': 'call', 'จดหมาย': 'mail', 'เพื่อน': 'friends', 'lifebook': 'lifebook', 'กิจกรรม': 'events', 'เลือกตั้ง': 'vote', 'ชาวเมือง': 'town', 'ตู้เสื้อผ้า': 'wardrobe', 'ตู้ปลา': 'aquarium', 'สัตว์เลี้ยง': 'pets', 'รางวัล': 'rewards',
  'ตั้งค่า': 'settings', 'แนวนอน': 'landscape', 'สมุดชีวิต': 'book', 'แชท': 'chat', 'ตลาดกลาง': 'market', 'เฟอร์นิเจอร์': 'furniture', 'อีเวนต์': 'evtiles', 'อัปเดต': 'update', 'เรื่องเล่า': 'tales', 'ชวนเพื่อน': 'invite', 'แจ้งบั๊ก': 'bug', 'การ์ดบริษัท': 'stock',
  'แผงลอย': 'stall', 'คู่รัก': 'couple', 'การเงิน': 'money', 'ตั๋วสาย 99': 'bus99', 'แก๊ง': 'gang', 'กาชา': 'gacha' };
const phIco = l => PH_T[l] ? `<i class="pt" style="background:url(assets/phapp2/${PH_T[l]}.webp?v=1) center/100% 100% no-repeat"></i>` : '';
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
const phLs = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
// sizes (px) for this window; the page of apps gets them as --ic / --row, so four rows fit above the bottom bar on nearly every phone
function phoneGrid() {
  if (innerWidth > innerHeight && innerHeight <= 540) { const avail = innerHeight * .94 - 88, row = Math.max(54, Math.min(59, Math.floor((avail - 12) / 3) - 25)); return { cols: 7, ic: row - 17, row, head: 25, avail }; }   // sideways: three cards of one line each
  const w = Math.min(344, innerWidth * .88, innerHeight * .94 * 562 / 1046), h = w * 1046 / 562 * .952, ic = Math.floor(Math.max(42, Math.min(w * .158, (h - 316) / 5)));
  return { cols: 4, ic, row: ic + 17, head: 27, avail: h - 148 - ic };
}
// 📂 cards share a page while they fit. secs: [name, n icons] in order → pages of card indexes
function phonePack(secs, { cols, row, head, avail }) {
  const pages = []; let left = 0;
  secs.forEach(([, n], i) => { const r = Math.ceil(n / cols), h = head + r * row + (r - 1) * 5; if (!pages.length || h > left) { pages.push([]); left = avail; } pages.at(-1).push(i); left -= h + 6; });
  return pages;
}
window.addEventListener('resize', () => {
  const pages = document.querySelector('#panel:not(.hidden) .phPages');
  if (!pages || document.activeElement?.classList.contains('phSearch')) return;
  const g = phoneGrid();
  if (pages.dataset.per !== g.cols + '/' + g.ic + '/' + Math.round(g.avail)) {
    phAnchor = pages.children[phPg]?.querySelector('.phApp')?.dataset.n;
    refreshPanel(true);
  }
});
const favoriteKey = () => 'lt_favorites_' + me.name;
const phoneFavorites = () => { const v = phLs(favoriteKey()); return Array.isArray(v) ? v.filter(n => typeof n === 'string') : []; };
// ✋ the player's own order: lt_ph2 = { card: [apps] }; an order made before the cards (lt_ph1, one long list) stays one list
function phoneGroups() {
  const en = window.LT_LANG === 'en', sv = phLs('lt_ph2'), old = phLs('lt_ph1'), mine = sv ? sv['*'] : Array.isArray(old) && old.length ? old : null;
  if (Array.isArray(mine)) return [['*', en ? 'My apps' : 'แอปของฉัน', mine]];
  const moved = new Set(Object.values(sv || {}).flat());
  return [...PH_GROUPS.map(([k, e, names]) => [k, en ? e : k, [...(sv?.[k] || []), ...names.filter(n => !moved.has(n))]]), ['อื่น ๆ', en ? 'More' : 'อื่น ๆ', sv?.['อื่น ๆ'] || []]];
}
const phSwap = (a, b) => { const h = document.createComment(''); a.replaceWith(h); b.replaceWith(a); h.replaceWith(b); };
function phSave(scr) {
  const names = s => [...s.querySelectorAll('.phApp')].map(b => b.dataset.n), g = {}, was = phoneFavorites();
  for (const a of scr.querySelectorAll('.phApps')) (g[a.dataset.g] ||= []).push(...names(a));
  const dock = names(scr.querySelector('.phDock')), fav = g.fav || []; delete g.fav;
  try {
    localStorage.setItem('lt_ph2', JSON.stringify(g));
    if (was.length || dock.join() !== PH_DOCK.join()) localStorage.setItem(favoriteKey(), JSON.stringify([...dock, ...fav]));
  } catch { toast('บันทึกการจัดแอปไม่ได้', '⚠️', false); }
}
// hold an app a moment, then drag: onto another app = it moves there; onto the bottom bar = the two change places; let go without moving = arranging mode
document.addEventListener('pointerdown', e => {
  const btn = e.target.closest?.('.phScr.home .phApp'); if (!btn || phQ) return;
  const scr = btn.closest('.phScr'), pg = scr.querySelector('.phPages'), x0 = e.clientX, y0 = e.clientY; let flipT = 0, far = 0, tgt = null;
  const hold = setTimeout(() => { hamDrag = { btn }; btn.classList.add('drag'); navigator.vibrate?.(20); }, 350);
  const move = ev => {
    const d = Math.hypot(ev.clientX - x0, ev.clientY - y0);
    if (!hamDrag) { if (d > 8) clearTimeout(hold); return; }
    ev.preventDefault(); if (d > 12) far = 1; if (!far) return;
    const at = document.elementFromPoint(ev.clientX, ev.clientY), o = at?.closest?.('.phApp'), box = at?.closest?.('.phApps');
    tgt?.classList.remove('on'); tgt = null;
    if (o && o !== btn && scr.contains(o)) {
      if (o.closest('.phDock') || btn.closest('.phDock')) (tgt = o).classList.add('on');
      else { const r = o.getBoundingClientRect(); ev.clientX > r.left + r.width / 2 ? o.after(btn) : o.before(btn); }
    } else if (box && !o && scr.contains(box) && !btn.closest('.phDock') && box !== btn.parentNode) box.append(btn);
    if (Date.now() - flipT > 700) { const r = pg.getBoundingClientRect(), s = ev.clientX < r.left + 24 ? -1 : ev.clientX > r.right - 24 ? 1 : 0; if (s) { flipT = Date.now(); phGo(pg, phPg + s); } }   // held at the edge = next page
    btn.style.transform = ''; const b = btn.getBoundingClientRect();   // the icon rides under the finger, like a real phone
    btn.style.transform = `translate(${ev.clientX - b.left - b.width / 2}px,${ev.clientY - b.top - b.height / 2}px) scale(1.15)`;
  };
  const up = () => {
    clearTimeout(hold); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    if (!hamDrag) return; btn.classList.remove('drag'); btn.style.transform = ''; hamDrag = null; hamDragged = Date.now();
    if (tgt) phSwap(btn, tgt); if (far) phSave(scr); else if (panel) panel.ed = 1;
    refreshPanel(true);
  };
  addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
// arranging mode: tap two apps and they change places (no dragging needed); a tap beside the apps = done
document.addEventListener('click', e => {
  const scr = e.target.closest?.('.phScr.ed'); if (!scr) return;
  const b = e.target.closest('.phApp');
  if (!b) { if (!e.target.closest('button,.phDots')) { panel.ed = 0; refreshPanel(true); } return; }
  e.stopPropagation(); e.preventDefault(); if (Date.now() - hamDragged < 400) return;
  FX.play('click'); const a = scr.querySelector('.phApp.pk');
  if (!a) return b.classList.add('pk');
  a.classList.remove('pk'); if (a === b) return;
  phSwap(a, b); phSave(scr); refreshPanel(true);
}, true);
Object.assign(FN, {
  phEd() { panel.ed = panel.ed ? 0 : 1; panel.fs = 0; phQ = ''; refreshPanel(true); },
  phReset() { popup('คืนตำแหน่งแอปเป็นแบบเดิมทั้งหมด?', [['↺ คืนแบบเดิม', 'primary', () => { try { for (const k of ['lt_ph1', 'lt_ph2', favoriteKey()]) localStorage.removeItem(k); } catch { } phPg = 0; refreshPanel(true); }], ['ยกเลิก', '', () => { }]], 10000); },
  phSrch() { panel.fs = panel.fs ? 0 : 1; phQ = ''; refreshPanel(true); if (panel.fs) document.querySelector('.phSearch')?.focus(); },
  phTalk(m) { closePanel(); document.querySelector(`#chatBox [data-ct="${m.ct}"]`)?.click(); openChatBox(); },
  phTip(m) { panel.tip = m.v; refreshPanel(true); },
});
const phSky = () => { const h = hourNow(), n = h >= 19 || h < 6; return wd?.ev?.id === 'rain' ? ['🌧️', 'ฝนตก', 'rain'] : n ? ['🌙', 'กลางคืน', 'night'] : h < 8 ? ['⛅', 'เช้า', 'dusk'] : h >= 17 ? ['⛅', 'เย็น', 'dusk'] : ['☀️', 'แดดดี', 'day']; };
// ☀️ today's card: the date, the weather and the ONE thing waiting for you; a tap opens it
function phDay() {
  const mail = me.mailN || 0, ach = achTodo().length, q = me.quests?.list?.filter(x => !x.done).length || 0, sky = phSky();
  const [app, text, m] = mail ? ['จดหมาย', `จดหมายใหม่ ${mail}`, { fn: 'open', kind: 'mail' }]
    : ach ? ['รางวัล', `รางวัลรอรับ ${ach}`, { fn: 'open', kind: 'achv' }]
    : chatNew() ? ['แชท', 'ข้อความใหม่', { fn: 'qtab', set: { tab: 'chat' } }]
    : (me.bills || []).length ? ['การเงิน', 'บิลค้างจ่าย', { fn: 'qtab', set: { tab: 'bills' } }]
    : q ? ['เควสต์', `เควสต์เหลือ ${q}`, { fn: 'open', kind: 'quests' }]
    : ['กิจกรรม', 'แข่งตกปลา 20:00', { fn: 'openCal' }];
  return `<div class="phDay"><button class="phWxB" data-m='{"fn":"qtab","set":{"tab":"wx"}}' aria-label="อากาศ">${sky[0]}</button><button class="phDn" data-m='${JSON.stringify(m)}'><small>${me.date ? `<span>${dtTxt(me.date)}</span> · ` : ''}<span>${sky[1]}</span></small><b>${phIco(app)}<span>${text}</span></b></button></div>`;
}
const PH_SIG = '<svg viewBox="0 0 44 12" aria-hidden="true"><path d="M0 8h3v4H0zM5 5.5h3V12H5zM10 3h3v9h-3zM15 0h3v12h-3z"/><path d="M24 1.5h15a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H24a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zm0 1.4a.6.6 0 0 0-.6.6v5c0 .3.3.6.6.6h15a.6.6 0 0 0 .6-.6v-5a.6.6 0 0 0-.6-.6zM42 4.4h1.4v3.2H42zM24.4 3.9h11.4v4.2H24.4z"/></svg>';
const PH_BACK = '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>';
// the number (or true = a dot) on an app with something new
const phBadge = (l, m) => l === 'โทรศัพท์' ? !!call : l === 'จดหมาย' ? me.mailN || 0 : l === 'รางวัล' ? achTodo().length : l === 'lifebook' ? lbUnread() : phNew(l, m);
function phHome(p, status) {
  const en = window.LT_LANG === 'en', ed = !!p.ed, fs = !ed && (p.fs || !!phQ), all = {};
  if (phQ) setTimeout(() => phFind(phQ), 0);   // the panel redraws now and then: keep the search
  const add = (l, m, pic) => { const n = phBadge(l, m); all[l] = `<button class="phApp" data-n="${esc(l)}" data-m="${esc(JSON.stringify(m))}">${phIco(l) || pic}${n ? n === true ? '<em></em>' : `<em class="n">${n > 99 ? '99+' : n}</em>` : ''}<small>${esc(phoneLabel(l))}</small></button>`; };
  const emo = (e, bg) => `<i class="em" style="background:${bg}">${e}</i>`;
  for (const [l, m] of PH_APPS) if (!PH_OUT.has(l)) add(l, m);
  if (job('rider')) add('ไรเดอร์', { fn: 'qtab', set: { tab: 'rider' } }, emo('🛵', 'linear-gradient(#ffe7a8,#f08a24)'));   // 🛵 riders could not find their job list (it hid as a tab in เดลิเวอรี)
  if (document.body.classList.contains('farm')) for (const t of document.querySelectorAll('#topBar > .tile')) {   // 🌾 the event tiles (7 days, news, bus 99, festival) the ☰ menu used to carry
    if (t.id === 'evBtn' || t.id === 'passBtn' || t.classList.contains('hidden') || t.classList.contains('nbHide')) continue;
    const l = t.querySelector('i')?.textContent || ''; if (!l) continue;
    if (!PH_ICO[l]) { const ic = { ev7Btn: 'hud/gift', paperBtn: 'hud/news', busBtn: 'hud/bus', lkBtn: 'hud/krathong' }[t.id]; if (ic) PH_ICO[l] = ic; }
    add(l, { fn: 'tbTile', id: t.id }, emo({ ev7Btn: '🎁', paperBtn: '📰', busBtn: '🚌', lkBtn: '🏮' }[t.id] || '⭐', 'linear-gradient(#fff3c4,#e0a83a)'));
  }
  for (const a of PH_MORE) if (!PH_OUT.has(a[0]) && phOk(a)) add(a[0], a[2], emo(a[1], a[4]));
  const hide = nbActive() && !localStorage.getItem('lt_allapps') ? new Set(['การ์ดบริษัท', 'แก๊ง', 'ตั๋วสาย 99', 'แผงลอย', 'คู่รัก', 'การเงิน']) : null;
  const left = new Set(Object.keys(all).filter(n => !hide?.has(n))), pins = phoneFavorites(), g = phoneGrid(), secs = [];
  const dock = [...new Set([...pins, ...PH_DOCK])].filter(n => left.has(n)).slice(0, 4); for (const n of dock) left.delete(n);
  const per = g.cols * Math.max(1, Math.floor((g.avail - g.head + 5) / (g.row + 5)));
  const groups = [['fav', en ? 'Favorites' : 'แอปโปรด', pins], ...phoneGroups()], names = groups.map(x => x[2].filter(n => left.delete(n)));
  names[names.length - 1].push(...left);   // an app no card knows goes on the last one
  groups.forEach(([k, title], i) => { for (let j = 0; j < names[i].length; j += per) secs.push([title, names[i].slice(j, j + per), k]); });
  const packed = phonePack(secs.map(s => [s[0], s[1].length]), g), at = phAnchor ? packed.findIndex(ix => ix.some(i => secs[i][1].includes(phAnchor))) : -1; if (at >= 0) phPg = at; phAnchor = null;
  phPg = Math.max(0, Math.min(phPg, packed.length - 1)); setTimeout(() => { const el = document.querySelector('.phPages'); if (el && phPg && !phQ) el.scrollLeft = phPg * el.clientWidth; }, 0);
  const pages = packed.map(ix => `<div class="phPage">${ix.map(i => `<section class="phCard"><b>${secs[i][0]}</b><div class="phApps" data-g="${esc(secs[i][2])}">${secs[i][1].map(n => all[n]).join('')}</div></section>`).join('')}</div>`);
  if (hide) pages[pages.length - 1] = pages.at(-1).replace(/<\/div>$/, `<div class="phUnlock">${B('🔓 แสดงแอปทั้งหมด', { fn: 'nbShowAll' })}</div></div>`);
  if (p.hint == null) { p.hint = packed.length > 1 && phLs('lt_phHint') == null; if (p.hint) try { localStorage.setItem('lt_phHint', 1); } catch { } }   // the swipe tip: only the first time the phone is opened
  const top = ed ? '<div class="phTop"><div class="phEdT"><b>จัดเรียงแอป</b><small>แตะ 2 แอปเพื่อสลับที่กัน</small></div><button class="phOk" data-m=\'{"fn":"phEd"}\'>เสร็จ</button></div>'
    : fs ? `<div class="phTop"><input class="phSearch" type="search" placeholder="🔍 ค้นหาแอป" autocomplete="off" value="${esc(phQ)}"><button class="phNo" data-m='{"fn":"phSrch"}'>ยกเลิก</button></div>`
    : `<div class="phTop">${phDay()}<button class="phFB" data-m='{"fn":"phSrch"}' aria-label="ค้นหาแอป">🔍</button><button class="phX" data-m='{"fn":"phClose"}' aria-label="ปิดมือถือ">✕</button></div>`;
  return `<div class="phone" style="--ic:${g.ic}px;--row:${g.row}px;--ph-cols:${g.cols}"><div class="phScr home${ed ? ' ed' : ''}">${wallLayer()}${status}${top}
    <div class="phPages" data-per="${g.cols}/${g.ic}/${Math.round(g.avail)}">${pages.join('')}</div>
    <div class="phBar">${ed ? '<button data-m=\'{"fn":"qtab","set":{"tab":"wall"}}\'>วอลเปเปอร์</button>' : p.hint && !phPg ? '<span class="phHint">ปัดดูต่อ</span>' : ''}<div class="phDots">${packed.map((_, i) => `<i${i === phPg ? ' class="on"' : ''}></i>`).join('')}</div>${ed ? '<button class="r" data-m=\'{"fn":"phReset"}\'>คืนแบบเดิม</button>' : '<button class="r" data-m=\'{"fn":"phEd"}\'>จัดแอป</button>'}</div>
    <div class="phDock">${dock.map(n => all[n]).join('')}</div></div><img class="phFrame" src="assets/phone/frame2.webp?v=1" alt=""></div>`;
}
// 🛵 what the ride to where you stand costs: the same sum as server/delivery.js (mk = goods from the market)
function phFee(mk) {
  const F = G.dfee; if (!F) return 0;
  const A = areaOf(me.x, me.y), g = F.gate[A?.id?.startsWith('yard') ? 'housing' : A?.id], p = g || A?.outside || me;
  return Math.round(Math.round(F.b + (Math.hypot(p.x - F.from.x, p.y - F.from.y) + (g ? F.far : 0)) * F.k) * (mk ? F.mk : wd?.ev?.id === 'hungry' ? F.busy : 1));
}
const PH_TIPS = [0, 20, 50, 100, 500];
const phTips = p => `<div class="phTip"><span>ทิป</span><div>${PH_TIPS.map(v => `<button${(p.tip || 0) === v ? ' class="on"' : ''} data-m='{"fn":"phTip","v":${v}}'>${v || 'ไม่ทิป'}</button>`).join('')}</div><input type="hidden" id="tipIn" value="${p.tip || 0}"></div>`;
const phNote = (ok, title, sub) => `<div class="phNote ${ok ? 'ok' : 'no'}"><b>${title}</b><small>${sub}</small></div>`;
const phNone = (l, title, sub, btn = '') => `<div class="phEmpty">${phIco(l)}<b>${title}</b>${sub ? `<small>${sub}</small>` : ''}${btn}</div>`;   // an empty page says what to do next
// 💬 the chat app = an inbox: the town's chat, your gang's, and the story people who wrote to you; a tap opens each one
function phInbox() {
  const v = MSV, st = v?.step && !v.end && v.step, f = st?.npc && folkById(st.npc), last = t => [...chatLog].reverse().find(m => !m.sys && !m.call && !blkd(m) && (t === 'gang' ? m.g : m.w));
  if (st?.npc && !FOLKS && !phInbox.ask) { phInbox.ask = 1; send({ t: 'folks' }); }
  const row = (pic, name, text, m, small = '') => `<button class="phMsg" data-m="${esc(JSON.stringify(m))}"><span>${pic}</span><span><b>${name}</b>${text}${small ? `<small>${small}</small>` : ''}</span></button>`;
  const talk = (ct, app, name, none) => { const m = last(ct); return row(phIco(app), name, m ? `<i data-raw>${esc(m.name)}: ${esc(m.text)}</i>` : `<i>${none}</i>`, { fn: 'phTalk', ct }); };
  const story = !st ? '' : row(f ? folkFace(f, 46) : phIco('เรื่องเล่า'), f ? esc(f.name) : 'เรื่องหลัก', `<i>${esc(msHint(st))}</i>`, { fn: 'openMain' }, `บทที่ ${v.ch + 1}: ${esc(v.chs[v.ch] || '')}`);
  const cliff = chatCliff() ? `<div class="phMsg"><span>🕯️</span><span><b>ไม่ระบุชื่อ</b><i>${hoodOn() ? 'ฉันรออยู่แล้ว ที่วัด ตรงทางเข้า 🕯️<br>มาคนเดียวนะ' : 'ฉันรู้แล้วว่าใครอยู่เบื้องหลังเรื่องนี้... แต่ตอนนี้คุยไม่ได้<br>พรุ่งนี้มาเจอฉันที่วัด ตรงทางเข้า 🥚 ไข่ก็จะฟักพอดี'}</i></span></div>` : '';
  return `${story || cliff ? `<h4>ข้อความถึงคุณ</h4>${story}${cliff}` : ''}<h4>ห้องแชท</h4>${talk('world', 'แชท', 'แชทโลก', 'คุยกับทุกคนที่ออนไลน์อยู่')}${me.gang ? talk('gang', 'แก๊ง', 'แชทแก๊ง', 'คุยกันเฉพาะคนในแก๊ง') : ''}`;
}
function phonePanel(p) {
  const tab = p.tab || (call ? 'call' : 'home');
  const dt = me?.date, clock = hhmm(hourNow()), status = `<div class="phStat"><b>${clock}</b>${PH_SIG}</div>`;
  if (tab === 'home') return phHome(p, status);
  let body = '';
  if (tab === 'contacts') body = ctcBody(p);   // 📇 public/contacts.js
  else if (tab === 'taxi') {
    const T = G.taxi; if (!T) body = '<div class="sub">ยังไม่เปิดบริการ</div>';
    else {
      const AA = areaOf(me.x, me.y), ar = AA?.id || '', area = ar.startsWith('yard') ? 'housing' : ar, inRoom = !AA || AA.kind === 'room' || ar === 'farm';
      const OUT = { housing: { x: 50, y: 4 }, park: { x: 54, y: 57.4 }, temple: { x: 59.7, y: 72.3 } }, here = OUT[area] || { x: me.x, y: me.y };
      const fee = d => { const t = OUT[d.id] || d; return Math.round(T.base + Math.hypot(here.x - t.x, here.y - t.y) * T.perTile + (area !== 'town' ? T.far : 0) + (OUT[d.id] ? T.far : 0)); };
      const rows = T.dest.filter(d => Math.hypot(me.x - d.x, me.y - d.y) >= 3).map(d => [d, fee(d)]).sort((x, y) => x[1] - y[1])
        .map(([d, f]) => `<button class="txT" data-m='${JSON.stringify({ fn: 'taxiGo', dest: d.id })}' data-q="${esc((d.label + ' ' + tr(d.label)).toLowerCase())}" ${inRoom || me.money < f ? 'disabled' : ''}><i>${d.icon}</i><b>${esc(window.LT_LANG === 'en' ? tr(d.label) : d.label.replace(' 24 ชม.', '').replace(' · สาขา', ' '))}</b><small>${money(f)}</small></button>`).join('');
      body = `<input class="txQ" type="search" maxlength="20" placeholder="🔍 ค้นหาปลายทาง" autocomplete="off"><div class="sub">${inRoom ? '🚪 ออกไปรอริมถนนข้างนอกก่อน แล้วค่อยเรียกรถ' : `แตะที่ที่จะไป แท็กซี่มารับถึงที่ · โทร ${T.phone.replace(/(\d{3})(\d{3})/, '$1-$2')}`}</div><div class="txG">${rows}</div>`;
    }
  } else if (tab === 'call') body = ctcCall();
  else if (tab === 'food') {
    const open = isOpen('restaurant');
    const rows = Object.entries(G.items).filter(([, it]) => it.menu).map(([id, it]) => itemRow(id, B(`สั่ง ${money(it.base)}`, { fn: 'order', item: id }, 'good', !open), eatText(it.eat))).join('');
    const mine = (me.myOrders || []).filter(o => o.src !== 'market').map(o => itemRowRaw(G.items[o.item].icon, esc(G.items[o.item].name), o.state === 'open' ? '⏳ รอไรเดอร์รับออเดอร์' : o.state === 'taken' ? `🏃 ${esc(o.rider)} กำลังไปรับที่ร้าน` : `🛵 ${esc(o.rider)} กำลังมาส่ง`, o.state === 'open' ? B('ยกเลิก', { t: 'order_cancel', id: o.id }, 'warn') : '')).join('');
    body = `${phNote(open, open ? 'ร้านอาหารเปิดอยู่' : 'ร้านอาหารปิดแล้ว', `เปิด 07:00–23:00 · ค่าส่งถึงตรงนี้ ${money(phFee())}`)}${phTips(p)}
      ${mine ? `<h4>ออเดอร์ของฉัน</h4><div class="list">${mine}</div>` : ''}<h4>เมนู</h4><div class="list">${rows}</div>`;
  } else if (tab === 'mkt') {
    const mk = wd?.mk || {}, q = (p.mq || '').trim().toLowerCase();
    const rows = Object.entries(G.items).filter(([id, it]) => (mk[id]?.n || 0) > 0 && !it.egg && (!q || it.name.toLowerCase().includes(q))).sort((a, b) => a[1].name.localeCompare(b[1].name, 'th'))
      .map(([id]) => itemRow(id, `<div class="col2">${B(`x1 ${money(mk[id].best)}`, { fn: 'morder', item: id, qty: 1 }, 'good', me.money < mk[id].best)}${mk[id].n > 1 ? B('x5', { fn: 'morder', item: id, qty: 5 }) : ''}</div>`, `ผู้เล่นวางขาย ${mk[id].n} ชิ้น · ถูกสุด ${money(mk[id].best)}`)).join('');
    const mine = (me.myOrders || []).filter(o => o.src === 'market').map(o => itemRowRaw(G.items[o.item].icon, `${esc(G.items[o.item].name)} x${o.qty}`, o.state === 'open' ? '⏳ รอไรเดอร์รับออเดอร์' : o.state === 'taken' ? `🏃 ${esc(o.rider)} กำลังไปรับที่ตลาด` : `🛵 ${esc(o.rider)} กำลังมาส่ง`, o.state === 'open' ? B('ยกเลิก', { t: 'order_cancel', id: o.id }, 'warn') : '')).join('');
    body = `${phNote(1, 'ของที่ผู้เล่นวางขายในตลาดกลาง', `ค่าส่งถึงตรงนี้ ${money(phFee(1))} · ไม่มีไรเดอร์รับใน 10 นาที ของเข้ากระเป๋าให้เอง`)}${rows || q ? phTips(p) : ''}
      ${mine ? `<h4>ออเดอร์ของฉัน</h4><div class="list">${mine}</div>` : ''}
      ${rows || q ? `<input id="mqIn" placeholder="🔍 ค้นหาสินค้า" value="${esc(p.mq || '')}" autocomplete="off" oninput="this.dataset.v=this.value"><div class="list">${rows || '<div class="sub">ไม่พบสินค้าชื่อนี้</div>'}</div>` : phNone('ตลาดกลาง', 'ตอนนี้ยังไม่มีผู้เล่นวางขายของ', 'ลองเอาของในกระเป๋าไปวางขายคนแรกดู', B('ไปตลาดกลาง', { fn: 'open', kind: 'market', set: { st: 'market', ph: 1 } }, 'good'))}`;
  } else if (tab === 'rider') body = riderJobs();
  else if (tab === 'bills') body = billsBox();
  else if (tab === 'chat') { chatSeen(); body = phInbox(); }
  else if (tab === 'fish') body = fishBook();
  else if (tab === 'aq') body = aqBox();
  else if (tab === 'support') body = `<div class="phSup"><div class="big">💖</div><b>สนับสนุน Lifetown ชีวิตนี้เลือกได้</b><small>ขอบคุณที่เล่นด้วยกันนะครับ ทุกการสนับสนุนช่วยให้เซิร์ฟเวอร์เปิดต่อและมีอัปเดตใหม่ๆ</small>
    <div class="qrBox"><img src="assets/ui/support_qr.png?v=1" alt="QR สนับสนุน" onerror="this.parentNode.classList.add('none')"><span>QR สนับสนุนเร็วๆ นี้</span></div>
    <a class="qrSave" href="assets/ui/support_qr.png?v=1" download="lifetown-support-qr.png">📥 บันทึกรูป QR</a><small class="qrHint">หรือกดค้างที่รูปแล้วเลือก "บันทึกรูปภาพ"</small>
    <div class="by">ผู้จัดทำ<br><b>นาย วราวุฒิ สีเสือ</b></div></div>`;
  else if (tab === 'wx') {
    const ev = wd?.ev, h = hourNow(), sky = phSky(), part = [[6, 'เช้า', '⛅'], [8, 'กลางวัน', '☀️'], [17, 'เย็น', '⛅'], [19, 'กลางคืน', '🌙']], now = h < 6 || h >= 19 ? 3 : h < 8 ? 0 : h < 17 ? 1 : 2;
    body = `<div class="phWx ${sky[2]}"><div class="big">${sky[0]}</div><b>${clock}</b><small>${dt ? dtTxt(dt) : ''}</small></div>
      <div class="phParts">${part.map(([t, l, ic], i) => `<div${i === now ? ' class="on"' : ''}><i>${ic}</i><b>${l}</b><small>${String(t).padStart(2, '0')}:00</small></div>`).join('')}</div>
      <div class="jobbox">${ev ? esc(ev.text) : 'วันนี้อากาศปกติ ไม่มีเหตุการณ์พิเศษ'}</div>`;
  } else if (tab === 'wall') {
    const W = PWALL || {}, sw = WALL_COLS.map((c, i) => `<button class="wSw${!W.img && W.c === i ? ' on' : ''}" style="background:${c}!important" data-m='{"fn":"wallSet","c":${i}}' aria-label="สีที่ ${i + 1}"></button>`).join('');
    const sl = (k, l, min, max, st) => `<label class="wSl">${l}<input type="range" data-wall="${k}" min="${min}" max="${max}" step="${st}" value="${W[k] ?? WALL_DEF[k]}"></label>`;
    body = `<div class="wBox"><div class="wPrev">${wallLayer()}<i></i><i></i></div><div>
      <div class="wBtn"><button class="good" id="wallPick" type="button">เลือกรูปจากเครื่อง</button><input type="file" id="wallFile" accept="image/*" hidden>${B('ใช้รูปเดิมของเกม', { fn: 'wallSet', c: -1 })}</div>
      ${W.img ? `<h4>ปรับรูป</h4>${sl('z', '🔍 ซูม', 1, 3, .05)}${sl('x', '↔️ ซ้าย-ขวา', 0, 100, 1)}${sl('y', '↕️ ขึ้น-ลง', 0, 100, 1)}${sl('d', '🌙 ความมืด', 0, .6, .02)}` : ''}
      <h4>สีพื้น</h4><div class="wSws">${sw}</div><div class="sub">เก็บไว้ในเครื่องนี้เท่านั้น เปลี่ยนเครื่องต้องตั้งใหม่</div></div></div>`;
  } else if (tab === 'music') body = `<div class="phWx"><div class="big">🎵</div><b>${(h => h >= 6 && h < 19 ? 'เพลงกลางวัน' : 'เพลงกลางคืน')(hourNow())}</b><small>เพลงเปลี่ยนเองตามเวลาในเกม</small></div><div class="grid2">${B(FX.opts.music ? '🎵 เพลง: เปิด' : '🔇 เพลง: ปิด', { fn: 'toggle', k: 'music' }, FX.opts.music ? 'primary' : '')}${B(FX.opts.sfx ? '🔊 เสียง: เปิด' : '🔇 เสียง: ปิด', { fn: 'toggle', k: 'sfx' }, FX.opts.sfx ? 'primary' : '')}</div>`;
  const seg = (k, l) => `<button${tab === k ? ' class="on"' : ''} data-m='{"fn":"qtab","set":{"tab":"${k}"}}'>${l}</button>`;
  const sub = tab === 'contacts' || tab === 'call' ? ctcSeg(tab)
    : tab === 'food' || tab === 'rider' || tab === 'mkt' ? `<div class="ctcSeg">${seg('food', 'อาหาร')}${seg('mkt', 'ตลาดกลาง')}${job('rider') ? seg('rider', 'งานไรเดอร์') : ''}</div>` : '';
  return `<div class="phone"><div class="phScr">${status}<div class="phHead"><button data-m='{"fn":"qtab","set":{"tab":"home"}}' aria-label="กลับ">${PH_BACK}</button><b>${phoneLabel(PH_TITLE[tab] || '')}</b><button class="phX" data-m='{"fn":"phClose"}' aria-label="ปิดมือถือ">✕</button></div><div class="phBody" data-tab="${tab}">${sub}${body}</div></div><img class="phFrame" src="assets/phone/frame2.webp?v=1" alt=""></div>`;
}
document.addEventListener('input', e => {   // 🚕 taxi search
  if (!e.target.classList?.contains('txQ')) return;
  const t = e.target.value.trim().toLowerCase(); for (const b of e.target.parentNode.querySelectorAll('.txT')) b.hidden = !!t && !b.dataset.q.includes(t);
});
