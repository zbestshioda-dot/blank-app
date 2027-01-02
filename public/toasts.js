'use strict';
// 🍞 toasts and popups (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ toasts and popups
const recentToasts = new Map();
function toastNow(msg, icon) { toast.busyUntil = 0; recentToasts.delete(icon + msg); toast(msg, icon, true, true); }   // keeps what is queued; it shows after this one   // time-critical (fishing cues): skip the newcomer queue
// a small phone has room for one thing at a time (user-set 23 Dec): a notice without an empty place waits for one instead of lying on the buttons. Town news makes way for it at once.
// The older of two goes first, and comes back if you had no time to read it. Warnings never wait, the others 12 s at most: then they stand over your own bars
function noticeRoom() {
  const box = $('#notices'), t = performance.now(), back = [];
  for (;;) {
    const L = [...box.children].reverse(), many = L.length > 2, r = many ? null : placeNotices(), c = STG.cur; if (!many && !(r?.q < 3)) break;   // (two at most)
    if (r?.wait && c?.low && !c.first) { stgPause(); continue; }
    if (L.length > 1 && L.at(-1)._n[4]) L.unshift(L.pop());   // (one that comes back from waiting does not push out the one you are reading)
    const d = L.find(e => e.classList.contains('routine') && (L.length > 1 || r.wait && t - (e._n[4] || t) < 12e3)) || many && L[0];
    if (!d) { if (r.wait && c?.shapes?.length > 1) { c.shapes = c.shapes.slice(-1); stgPut(c); continue; } break; }   // a warning: the card gets smaller to let it in
    d.remove(); if (t - d._at < d._ms * .4) { d._n[4] ||= t; recentToasts.delete(d._key); back.push(d._n); }
  }
  if (back.length) { toast.q = [...back, ...toast.q || []].slice(0, 6); if (!toast.drainT) toast.drainT = setTimeout(toastDrain, 400); }
}
function toastDrain() { toast.drainT = 0; const n = toast.q.shift(); if (n) toast(...n); if (toast.q.length && !toast.drainT) toast.drainT = setTimeout(toastDrain, Math.max(50, toast.busyUntil - performance.now() + 50)); }
// Queue background rewards while browsing. Keep immediate feedback for actions and warnings.
const browsingPanel = () => phoneOrigin || (typeof panel !== 'undefined' && !!panel);
const fishingBusy = () => typeof me !== 'undefined' && (me?.cast || $('.nbFishPop') || $('.catchPop') || $('.statueInfo'));
const phoneNotices = new Map();
let phoneNoticeTimer;
function drainPhoneNotices() {
  if (!phoneNotices.size || phoneNoticeTimer || browsingPanel() || fishingBusy()) return;
  const [key, show] = phoneNotices.entries().next().value;
  phoneNotices.delete(key);
  show();
  phoneNoticeTimer = setTimeout(() => { phoneNoticeTimer = 0; drainPhoneNotices(); }, 2500);
}
function deferPhoneNotice(key, show) {
  if (phoneNotices.size >= 8 && !phoneNotices.has(key)) phoneNotices.delete(phoneNotices.keys().next().value);
  phoneNotices.set(key, show);
}
function toast(msg, icon = '✅', ok = true, urgent = false, since = 0) {   // since: when it began to wait for an empty place
  if (ok && !urgent && fsMute(msg)) return;   // 🗣️ somebody is showing you your first steps (firststeps.js)
  const raw = String(msg), icon0 = icon; if (ok && icon === '🔩' && /^ได้/.test(raw)) return;   // a tool part dropped: its line on the left says it (gainfeed.js)
  msg = String(tr(msg)).replace(/\s*[·,]?\s*(?:มี)?(?:ความสุข|สุข|Joy|Happiness)\s*\+\s*\d+/g, '').replace(/\s*[·,]?\s*ความสุขเพิ่ม(?:ขึ้น)?/g, '');   // 😊 happiness is off: drop their bits from older messages
  toast.q = toast.q || []; toast.busyUntil = toast.busyUntil || 0;
  // never stack the same message: identical text within 8 s is dropped
  const key = icon + msg, t0 = performance.now();
  if (recentToasts.get(key) > t0 - 8000 || toast.q.some(x => x[0] === raw && x[1] === icon0)) return;
  recentToasts.set(key, t0); if (recentToasts.size > 50) recentToasts.delete(recentToasts.keys().next().value);
  { const e = /^\s*(\p{RI}\p{RI}|\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*)\s*/u.exec(msg); if (e && msg.length > e[0].length) { icon = e[1]; msg = msg.slice(e[0].length); } }   // one icon per notice: the message's own (they stood side by side: 💬 💬)
  // notices float above your own character's head (the CBT ticker stays at the top of the screen)
  // notices pop up in the middle of the screen, as the same card as the fishing cue
  if (fsOn() && ok && toast.busyUntil > performance.now()) {   // newcomer: one notice at a time, the rest wait their turn (warnings never wait)
    recentToasts.delete(key); if (toast.q.length < 4) toast.q.push([raw, icon0, ok, urgent, since]);
    if (!toast.drainT) toast.drainT = setTimeout(toastDrain, toast.busyUntil - performance.now() + 50);
    return;
  }
  const DANGER = new RegExp(['หมาป่า', 'ซอมบี้', 'อันตราย', 'ระวัง', 'หนีให้รอด', 'ถูกปล้น', 'โดนจับ', 'werewolf', 'zombie', 'danger', 'careful', 'robbed', 'arrested'].join('|'), 'i');   // danger lines get the red trim
  const routine = ok && !urgent && !DANGER.test(msg);
  gainSay(msg); if (routine && isGain(raw) && !stgBlocked()) return gainText(msg, icon);   // 🎁 something you got: the lines on the left. In a window: here, next to what you tapped
  const reward = icon === '📬' || icon === '🎁' || raw.includes('🎁') || msg.includes('ปลดล็อกความสำเร็จ') || /achievement unlocked/i.test(msg);
  if (routine && (fishingBusy() || phoneOrigin || (reward && browsingPanel()))) {
    recentToasts.delete(key);
    return deferPhoneNotice(key, () => toast(msg, icon));
  }
  const box = $('#notices'), d = document.createElement('div'), life = Math.min(7000, 3200 + msg.length * 45);
  Object.assign(d, { _n: [raw, icon0, ok, urgent, since], _key: key, _at: t0, _ms: life });
  d.className = 'notice' + (ok ? (DANGER.test(msg) ? ' warn' : '') : ' bad'); d.innerHTML = `<b>${esc(icon)}</b><small>${esc(msg)}</small>`;
  d.style.animationDuration = `.25s, ${life}ms`;
  if (routine) d.classList.add('routine');
  if (routine && reward) d.classList.add('queuedReward');
  box.prepend(d); popMoved(); if (!d.isConnected) return;   // (it waits)
  toast.busyUntil = performance.now() + Math.min(life, 2400); setTimeout(() => d.remove(), life);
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
  ctx.save(); ctx.font = `600 ${fs}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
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
function popup(html, buttons, ms = 20000, wait = false) {   // wait: someone else asks (joins the line); 'soft' = only news from the game: stays under an open window and its time waits too; without it: the question you just opened, shown first
  const d = document.createElement('div'); d.className = 'req' + (wait === true && buttons.length < 3 ? ' ask' : '');
  d.innerHTML = `<div>${html}</div><div class="btns"></div>`;
  for (const [label, cls, fn] of buttons) { const b = document.createElement('button'); b.className = cls; b.textContent = label; b.onclick = () => { fn(); d.remove(); }; d.querySelector('.btns').appendChild(b); }
  const x = document.createElement('button'); x.className = 'reqX'; x.textContent = '✕'; x.onclick = () => d.remove(); d.appendChild(x);   // ✕ close without answering
  const box = wait !== 'soft' && (panel || mapOpen()) ? $('#reqTop') : $('#reqs'); if (wait) box.appendChild(d); else box.prepend(d);
  if (wait === 'soft') { d.classList.add('soft'); const t = setInterval(() => { if (!stgBlocked() && d.style.visibility !== 'hidden') ms -= 500; if (ms <= 0 || !d.isConnected) { clearInterval(t); d.remove(); } }, 500); } else setTimeout(() => d.remove(), ms);   // over an open panel / map it goes on top (it was hidden behind it); one card shows at a time (popstage.js)
  return d;
}
function showReq(r) {
  const what = r.kind === 'hop' ? 'ขอซ้อนท้าย / ขึ้นรถของคุณ 🛵🚗' : r.kind === 'trade' ? 'ขอแลกเปลี่ยนของกับคุณ 🤝' : r.kind === 'phone' ? 'ขอเบอร์โทรของคุณ 📱 (ตกลง = แลกเบอร์กัน)' : r.kind === 'breed' ? `ชวนผสมพันธุ์ <b>${esc(G.pets[r.x]?.name || '')}</b> กับ <b>${esc(ptName(r.y))}</b> ของคุณ คนละ <b>${money(r.fee)}</b> ได้ไข่คนละใบ` : r.kind === 'docfee' ? `ขอรักษาคุณที่เตียงโรงพยาบาล 🩺 ค่ารักษา <b>${money(r.fee)}</b> ต่อการรักษา 1 ครั้ง (จ่ายตอนรักษาสำเร็จ)` : `เสนอปฐมพยาบาลให้คุณ 💉 ค่ารักษา <b>${money(r.fee)}</b>`;
  popup(`<b>${esc(r.from.name)}</b> ${CAREER_ICON(r.from.c)} ${what}`, [['ตกลง', 'good', () => send({ t: 'req_ans', id: r.id, ok: true })], ['ปฏิเสธ', '', () => send({ t: 'req_ans', id: r.id, ok: false })]], 20000, true);
  FX.play('ding');
}
function showRing(r) {
  popup(`📞 สายเรียกเข้าจาก <b>${esc(r.name)}</b> <small>(${r.phone}${r.known ? '' : ' · ไม่อยู่ในรายชื่อ'})</small>`, [['📞 รับสาย', 'good', () => send({ t: 'req_ans', id: r.id, ok: true })], ['ไม่รับ', 'warn', () => send({ t: 'req_ans', id: r.id, ok: false })]], 25000, true);
  FX.play('ding'); setTimeout(() => FX.play('ding'), 600); if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
}
function paintCallChip() { const c = $('#callChip'); if (call) { if (c.classList.contains('hidden')) c._put = 0; c.classList.remove('hidden'); c.classList.toggle('unread', !!call.unread); c.textContent = call.unread ? `📞 ${call.with} · 💬 ${call.unread} ใหม่` : `📞 คุยกับ ${call.with}`; } else c.classList.add('hidden'); if (call && !c._put) popMoved(); }
function paintDogChip() {
  const c = $('#dogChip'), q = me?.dogq;
  if (!q) return c.classList.add('hidden');
  const left = Math.max(0, Math.ceil((q.until - Date.now() - clockOff) / 1000));
  const tm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (c.classList.contains('hidden')) c._put = 0; c.classList.remove('hidden'); c.classList.toggle('late', left < 30); c.innerHTML = `${esc(q.kind === 'thief' ? `🚨 จับโจร ${q.name} · ${tm}` : `🐕 น้อง${q.name} · ${dogWarm(q)} · ${tm}`)}<span class="chipX" data-x="dog">✕</span>`; if (!c._put) popMoved();
  document.querySelectorAll('.dogcd').forEach(el => { el.textContent = tm; });
}
setInterval(paintDogChip, 500);
const quitAsk = (txt, go) => popup(txt, [['ยกเลิกเลย', 'warn', go], ['ทำต่อ', 'good', () => { }]], 10000);
$('#dogChip').addEventListener('click', e => { if (!e.target.closest('.chipX')) return; e.stopImmediatePropagation(); const q = me?.dogq; if (q) quitAsk(q.kind === 'thief' ? `ยกเลิกเคสจับโจร "${esc(q.name)}"?` : `ยกเลิกเคสตามหาน้อง${esc(q.name)}?`, () => send({ t: 'questquit' })); }, true);
$('#misChip').addEventListener('click', e => { if (!e.target.closest('.chipX')) return; e.stopImmediatePropagation(); if (me?.case && !me.mis) return quitAsk('ส่งคดีนี้คืนผู้กอง? (คดีจะปิดไม่สำเร็จ)', () => send({ t: 'det', op: 'quit' })); const m = me?.mis; if (m) quitAsk(`ยกเลิกภารกิจ "${esc(m.title)}"?`, () => send({ t: 'mission', op: 'quit' })); }, true);
$('#dogChip').onclick = () => { const q = me?.dogq; if (q) popup(`🐕 ตามหา "น้อง${q.name}" ของ${q.owner}<br>📍 แถว ${q.hint} · ดูวงสีเหลืองบนมินิแมพ ฟังเสียงเห่า เจอแล้วยืนนิ่งๆ ให้มันเข้ามาหา`, [['ตกลง', 'good', () => { }]], 8000); };
$('#topRight').appendChild($('#cbOn'));   /* 🟢 under the clock, top right (user-set 10 Dec) */ $('#cbOn').onclick = e => { e.stopPropagation(); openPanel({ kind: 'friends' }); };
$('#callChip').onclick = () => openPanel({ kind: 'phone', tab: 'call' });
const PF_C = new Set('brahmin office police beggar monk cashier templeboy thug detective courier chef teacher rancher rider'.split(' ')), pfIc = (k, n) => `<img class="pfi" src="assets/prof/${k === 'c' && !PF_C.has(n) ? 'g' : k}_${n}.webp?v=1" alt="">`;   // 🪪 the player page's own icons (tools/cut_icons.py): i_ = a thing of the page, g_ = a job's tool, c_ = a job (seven jobs show their tool)
const CAREER_ICON = c => G?.careers[c]?.icon || '';

