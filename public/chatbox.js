'use strict';
// 💬 chat box under the status card (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- the chat box under the status card: tabs, foldable, type straight into it
let cbTab = 'all', cbFolded = false, cbUnread = 0;
try { const v = localStorage.getItem('lt_cb'); cbFolded = v === '1' || v === null && matchMedia('(max-width:600px) and (orientation:portrait)').matches; } catch { }   // phones start with the chat folded: the town stays visible
const blkd = m => !m.sys && (me?.blk || []).includes(m.name);   // 🔇 someone you blocked: their old lines stay hidden too
const cbShow = m => blkd(m) ? false : cbTab === 'all' ? true : (cbTab === 'sys' ? m.sys : cbTab === 'world' ? m.w : cbTab === 'gang' ? m.g : !m.sys && !m.w && !m.g);
const admChat = m => `<b class="admN admW a-${m.ac}" data-raw>👑 <u style="text-shadow:none!important">${esc(m.name)}</u></b>`;   // an admin in the world chat: the letters in their own colour (God → หน้าตา)
function paintChatBox(added) {
  const box = $('#cbMsgs'); if (!box) return;
  if (added && cbFolded) { if (!added.sys) { cbUnread++; $('#cbNew').textContent = cbUnread; } return; }   // folded: just count (unfolding repaints)
  box.innerHTML = chatLog.filter(cbShow).slice(-40).map(m => m.sys ? `<div class="sys">• ${esc(m.text)}</div>`
    : `<div class="${m.call ? 'call' : m.g ? 'g' : m.w ? 'w' : ''}">${m.call ? '📞 ' : m.g ? '🏴 ' : m.w ? '🌐 ' : ''}${m.vl ? `<span class="vipC v${Math.min(5, m.vl)}${m.vg ? ' vg' : ''}">${m.vl | 0}</span>` : ''}${m.ac ? admChat(m) : `<b${m.adm ? ' class="admN"' : m.vl ? ` class="vipN v${Math.min(5, m.vl)}"` : ''}>${m.adm ? '👑 ' : ''}${esc(m.name)}</b>`}: ${esc(m.text)}</div>`).join('') + CHOUT.map(q => `<div class="wt">⏳ ${esc(q.o.text)}</div>`).join('') || '<div class="sys">ยังไม่มีข้อความ</div>';
  box.scrollTop = box.scrollHeight;
  if (added && cbFolded && !added.sys) { cbUnread++; $('#cbNew').textContent = cbUnread; }
}
function foldChat(f) {
  cbFolded = f; $('#chatBox').classList.toggle('hidden', f); $('#cbOpen').classList.toggle('hidden', !f);
  if (!f) { cbUnread = 0; $('#cbNew').textContent = ''; paintChatBox(); }
  try { localStorage.setItem('lt_cb', f ? '1' : '0'); } catch { }
}
$('#cbFold').onclick = () => { FX.play('click'); foldChat(true); };
$('#cbOpen').onclick = () => { FX.play('click'); foldChat(false); };
// 🍂 warm HUD: ride → rest → emoji stack above the action button with no gaps (user ask 13 Dec)
if (document.body.classList.contains('warm')) setInterval(() => {
  const row = matchMedia('(orientation:landscape) and (max-height:620px)').matches;   // phones sideways: a row left of 🎒 (the column ran over the clock, 14 Dec)
  const up = document.body.classList.contains('cln') ? 30 : 0, rb = up ? '98px' : '82px';   // the clean HUD's big button stands higher, its name is under it (1 Jan)
  let i = 0; for (const id of ['rideBtn', 'restBtn', 'emoBtn']) { const e = $('#' + id); if (!e || e.classList.contains('hidden') || e.classList.contains('nbHide')) continue;
    if (!row && id === 'restBtn') { if (e.style.getPropertyValue('bottom') !== rb) { e.style.setProperty('bottom', rb, 'important'); e.style.setProperty('right', '76px', 'important'); e.style.removeProperty('left'); } continue; }   // 😌 sits 45° up-left of the action button (14 Dec)
    const v = row ? 'calc(22px + env(safe-area-inset-bottom))' : 100 + up + 58 * i + 'px', left = row && document.documentElement.classList.contains('lefty'), r = left ? 'auto' : row ? `calc(${176 + 58 * i}px + env(safe-area-inset-right))` : '', l = left ? 176 + 58 * i + 'px' : ''; i++;   // ✋ left-handed: the row runs to the right of 🎒
    if (e.style.getPropertyValue('bottom') !== v) e.style.setProperty('bottom', v, 'important');
    for (const [k, x] of [['right', r], ['left', l]]) if (e.style.getPropertyValue(k) !== x) x ? e.style.setProperty(k, x, 'important') : e.style.removeProperty(k); }
}, 500);
// 📱 phones: the chat folds itself after 15 s untouched (it covered the town), and the small right-hand buttons sit behind one ⋯ button
if (TOUCH_UI) {
  document.body.classList.add('tui');
  let cbT = 0; const kick = () => { clearTimeout(cbT); cbT = setTimeout(() => { if (cbFolded) return; if (document.activeElement?.id === 'cbIn') kick(); else foldChat(true); }, 15000); };
  $('#chatBox').addEventListener('pointerdown', kick); $('#cbIn').addEventListener('input', kick); $('#cbOpen').addEventListener('click', kick); kick();
  const TH = $('#thumbs'), MORE = ['runBtn', 'restBtn', 'emoBtn', 'rideBtn'];   // (phones: the ride button sits under ⋯ unless you are riding)
  { // 🎉 phones: the event tiles fold into one button (the count = how many are on now)
    const tb = $('#topBar'), ev = document.createElement('button'); ev.className = 'tile'; ev.id = 'evBtn'; ev.type = 'button'; ev.title = 'กิจกรรม'; ev.innerHTML = '<b class="q">⭐</b><em></em>';
    $('#tbRow').after(ev); ev.after($('#passBtn'));   /* the town pass joins the events */ ev.onclick = () => { FX.play('click'); tb.classList.toggle('evOpen'); };
    tb.addEventListener('click', e => { const t = e.target.closest('.tile'); if (t && t !== ev && !t.closest('#tbRow')) tb.classList.remove('evOpen'); });
    setInterval(() => { const n = [...tb.children].filter(c => c.classList.contains('tile') && c !== ev && !c.classList.contains('hidden') && !c.classList.contains('nbHide')).length; ev.querySelector('em').textContent = n || ''; ev.classList.toggle('hidden', !n); if (nbHudShown && nbHudShown.evBtn === false) ev.classList.add('nbHide'); }, 1000);
  }
  $('#qBox').addEventListener('click', e => { if ($('#qBox').classList.contains('nb') || document.body.classList.contains('farm') || !matchMedia('(max-width:600px) and (orientation:portrait)').matches || e.target.closest('#jobLine')) return; FX.play('click'); openPanel({ kind: 'quests' }); });   // phones: the quest chip opens the quest list
  $('#moreBtn').onclick = () => { FX.play('click'); TH.classList.toggle('more'); };

  for (const id of MORE) $('#' + id)?.addEventListener('click', () => setTimeout(() => TH.classList.remove('more'), 400));
  setInterval(() => $('#moreBtn').classList.toggle('hidden', !MORE.some(id => { const b = $('#' + id); return b && !b.classList.contains('hidden'); })), 1000);
}
{ const cb = $('#chatBox'), grip = $('#cbResize'), msgs = $('#cbMsgs');
  if (cb && grip && msgs) {
    try { const sv = JSON.parse(localStorage.getItem('lt_cbsize') || 'null'); if (sv?.w) cb.style.width = sv.w + 'px'; if (sv?.h) msgs.style.maxHeight = sv.h + 'px'; } catch { }
    let dr = null;
    grip.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); grip.setPointerCapture?.(e.pointerId); dr = { x: e.clientX, y: e.clientY, w: cb.offsetWidth, h: msgs.offsetHeight || 110 }; });
    grip.addEventListener('pointermove', e => { if (!dr) return; e.preventDefault(); const w = Math.max(180, Math.min(Math.min(520, innerWidth - 20), Math.round(dr.w + (e.clientX - dr.x)))), h = Math.max(60, Math.min(Math.min(340, innerHeight - 160), Math.round(dr.h - (e.clientY - dr.y)))); cb.style.width = w + 'px'; msgs.style.maxHeight = h + 'px'; });
    const end = () => { if (!dr) return; try { localStorage.setItem('lt_cbsize', JSON.stringify({ w: cb.offsetWidth, h: parseInt(msgs.style.maxHeight, 10) || msgs.offsetHeight })); } catch { } dr = null; };
    grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
  }
}
document.querySelectorAll('#chatBox [data-ct]').forEach(b => b.onclick = () => {
  cbTab = b.dataset.ct; document.querySelectorAll('#chatBox [data-ct]').forEach(x => x.classList.toggle('on', x === b));
  $('#cbIn').placeholder = cbTab === 'gang' ? (me?.gang ? 'แตะเพื่อพิมพ์ · แชทแก๊ง (เห็นแค่สมาชิก)' : 'ยังไม่มีแก๊ง · เข้าร่วมได้ในแอป 🏴') : cbTab === 'world' || cbTab === 'all' ? 'แตะเพื่อพิมพ์ · แชทโลก (ทุกคนในเมืองเห็น)' : 'แตะเพื่อพิมพ์ · คุยกับคนใกล้ๆ';
  paintChatBox();
});
$('#cbForm').onsubmit = e => { e.preventDefault(); const i = $('#cbIn'); if (!i.value.trim()) return; const ch = cbTab === 'gang' ? 'gang' : cbTab === 'world' || cbTab === 'all' ? 'world' : 'near'; if (ch !== 'gang' && !worldOk(ch)) return; chatSay({ t: 'chat', text: i.value, ch }); i.value = ''; i.blur(); };
// 📮 a chat line is kept until the server says it has it: written while the connection is down, it goes out by itself on coming back
// (the server knows its number `cid`, so it is never said twice). After two minutes it is no longer news: back into the box it goes.
const CHOUT = []; let choN = 0;
const CHO_ID = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function chatSay(o) {
  const q = { o: { ...o, cid: CHO_ID + choN++ }, t: Date.now(), at: Date.now() }; CHOUT.push(q); if (CHOUT.length > 5) choBack(CHOUT.shift());
  if (!netUp()) toast('เน็ตหลุดอยู่ ข้อความจะส่งให้เองเมื่อต่อได้', '📡', false); else ws.send(JSON.stringify(q.o));
  choPaint();
}
const netUp = () => !!ws && ws.readyState === 1 && !!G && !!me;
function choBack(q) { for (const id of ['cbIn', 'chatIn']) { const i = $('#' + id); if (i && !i.value) i.value = q.o.text; } toast('ข้อความยังไม่ได้ส่ง ใส่กลับไว้ในช่องพิมพ์แล้ว', '📡', false); }
function choGot(cid) { const i = CHOUT.findIndex(q => q.o.cid === cid); if (i >= 0) { CHOUT.splice(i, 1); choPaint(); } }
function choSend(all) {
  const t = Date.now(); for (const q of [...CHOUT]) if (t - q.t > 120e3) { CHOUT.splice(CHOUT.indexOf(q), 1); choBack(q); choPaint(); }
    else if (netUp() && (all || t - q.at > 6000)) { q.at = t; ws.send(JSON.stringify(q.o)); }
}
const choPaint = () => { paintChatBox(); crLive(); };
setInterval(choSend, 2000);
foldChat(cbFolded);
// the chat window can be dragged anywhere (by its ⠿ grip, or the folded 💬 button); one spot per screen orientation
{
  const feed = $('#feed'), key = () => 'lt_cbpos_' + (innerWidth > innerHeight ? 'l' : 'p');
  const place = (x, y) => {
    const w = feed.offsetWidth || 200, h = Math.max(40, feed.offsetHeight || 40);
    x = Math.max(0, Math.min(innerWidth - Math.min(w, 120), x)); y = Math.max(0, Math.min(innerHeight - Math.min(h, 40), y));
    feed.style.setProperty('left', x + 'px', 'important'); feed.style.setProperty('top', y + 'px', 'important'); feed.dataset.mv = 1; return [x, y];
  };
  const load = () => { let v = null; try { v = JSON.parse(localStorage.getItem(key()) || 'null'); } catch { }
    if (v) place(v[0], v[1]); else if (feed.dataset.mv) { delete feed.dataset.mv; feed.style.removeProperty('left'); feed.style.removeProperty('top'); try { placeLog(); } catch { } } };   // not moved: leave the spot placeLog() gave it (wiping it on every resize put ✉️ on the quest box)
  let moved = false;
  const drag = el => el.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const r = feed.getBoundingClientRect(), sx = e.clientX, sy = e.clientY; moved = false; let last = null;
    const mv = ev => { if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return; moved = true; ev.preventDefault(); last = place(r.left + ev.clientX - sx, r.top + ev.clientY - sy); };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (moved && last) try { localStorage.setItem(key(), JSON.stringify(last)); } catch { } };
    addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  drag($('#cbGrip')); drag($('#cbOpen'));
  $('#cbOpen').addEventListener('click', e => { if (moved) { moved = false; e.stopImmediatePropagation(); foldChat(true); } }, true);   // a drag is not a tap
  $('#cbGrip').ondblclick = () => { try { localStorage.removeItem(key()); } catch { } load(); };
  addEventListener('resize', () => setTimeout(load, 60)); load();
  // ⌨️ on-screen keyboard up while typing in the chat (uifit.js sets <html class="kb">): lift the chat so its box and ส่ง stay above the keyboard
  addEventListener('uifit', () => { const a = document.activeElement, vv = window.visualViewport;
    if (!vv || !document.documentElement.classList.contains('kb') || !a || !feed.contains(a)) { feed.style.removeProperty('transform'); return; }
    feed.style.removeProperty('transform'); const r = feed.getBoundingClientRect(), bot = vv.offsetTop + vv.height - 4;
    if (r.bottom > bot) feed.style.transform = `translateY(${Math.round(Math.max(bot - r.bottom, vv.offsetTop + 2 - r.top))}px)`; });
  $('#cbIn').addEventListener('blur', () => feed.style.removeProperty('transform'));
}
function logLine(html, cls, bubbleOnly) {
  const l = $('#log'); const d = document.createElement('div');
  if (cls) d.className = cls; d.innerHTML = html;
  l.appendChild(d); setTimeout(() => d.remove(), 9000); while (l.children.length > 5) l.firstChild.remove();
}

