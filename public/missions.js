'use strict';
// 📋 job missions drawn in the world (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- job missions: the current step drawn in the world (people, things to find/pick up, the animal to catch,
// the spot to work at), a guide arrow toward it, a chip with the time left, and the questions people ask
let misLive = null, MISNPC = null, EXAM = null;   // EXAM: the bed a doctor is examining and when the exam is done (server time)
const MIS_CAREERS = ['office', 'monk', 'merchant', 'doctor', 'police', 'beggar', 'rider', 'chef', 'templeboy', 'undertaker', 'mechanic', 'thug', 'photographer', 'detective', 'courier', 'teacher', 'bartender', 'rancher', 'cashier'];
let BIGJ = null;   // 👥 the town's big co-op job (server/misfun.js)
// ⚡ the action mini-game of a work step: tap (stop the needle in the green), pick (right answers), mash (tap fast)
// 📸 photo art (tools/cut_photo.py): <id>.webp = one square scene each (8 places, dawn, dusk, night, rain), subj.webp = 8 subjects
const PH_BG = ['p_square', 'p_lake', 'p_temple', 'p_market', 'p_ferris', 'p_school', 'p_flower', 'p_farm', 't_dawn', 't_dusk', 't_night', 't_rain'];
const PH_SJ = ['duck', 'rabbit', 'hamster', 'cat', 'dog', 'couple', 'family', 'grad'];
const phBgSt = id => `background:url(/assets/photo/${PH_BG.includes(id) ? id : 'p_square'}.webp) center/cover`;
const phSjSt = s => `background-image:url(/assets/photo/subj.webp);background-size:800% 100%;background-position:${Math.max(0, PH_SJ.indexOf(s)) * 100 / 7}% 0`;
function miniOpen(g) {
  $('#miniG')?.remove();
  const el = document.createElement('div'); el.id = 'miniG'; el.className = 'miniG'; if (!g.own && me?.mis) el._mi = me.mis.t0 + ':' + me.mis.i; document.body.appendChild(el);
  const stop = e => e.stopPropagation(); for (const k of ['pointerdown', 'pointerup', 'click', 'touchstart']) el.addEventListener(k, stop);
  const done = res => { el.remove(); if (!res.skip) { MGA.key = ''; MGA.t = performance.now() + 1200; } send({ t: 'mission', op: 'mini', ...res }); };   // (missed: the step is still there, so it comes up again)
  const head = `${g.own ? '' : '<button class="mgX" aria-label="ข้าม">✕</button>'}<div class="mgH">${g.icon} ${esc(g.label || '')}</div><div class="mgHint">${esc(g.hint)}${TOUCH_UI ? '' : g.g === 'pick' ? ' · กด 1 2 3 ได้' : ' · กด Space ได้'}</div>`;
  const skip = () => { done({ skip: 1 }); toast('ยืนทำต่อได้ แต่ช้ากว่าและดาวลด · กด ⚡ เพื่อเล่นใหม่', '⚡'); };
  el.addEventListener('click', e => { if (e.target.closest('.mgX')) skip(); });
  el.classList.add('mgNew'); setTimeout(() => el.classList.remove('mgNew'), 450);   // it can come up under a thumb that is still tapping: the first moment counts for nothing
  el._key = (k, up) => {   // ⌨️ Space / E / Enter = the big button (held = keeps tapping), 1 2 3 = an answer, Esc = leave it
    if (el.classList.contains('mgNew')) return 1; if (k === 'Escape') { if (!up && !g.own) skip(); return 1; }
    const b = /^[123]$/.test(k) ? el.querySelectorAll('.mgOpts button')[k - 1] : /^(e| |Enter)$/.test(k) ? el.querySelector('.mgBig') : null; if (!b) return 0;
    b.dispatchEvent(new PointerEvent(up ? 'pointerup' : 'pointerdown', { cancelable: true })); return 1;
  };
  if (g.g === 'photo') {   // 📸 viewfinder: the subject sways across the frame, shoot when it is in the middle (server/photo.js keeps the same path)
    const taps = [], t0 = performance.now();
    el.classList.add('mgPh');
    el.innerHTML = `${head}<div class="phVF"><span class="phBgI" style="${phBgSt(g.bg)}"></span><i class="phS" style="${phSjSt(g.subj)}"></i><b class="phC"></b><u class="phFl"></u></div><div class="phRoll">${Array.from({ length: g.n }, () => '<span>▫️</span>').join('')}</div><button class="mgBig">📸 ชัตเตอร์</button>`;
    const s = el.querySelector('.phS'), fl = el.querySelector('.phFl'), roll = el.querySelectorAll('.phRoll span'), btn = el.querySelector('.mgBig');
    const xAt = ms => .5 + g.amp * Math.sin(2 * Math.PI * (ms / g.P + g.ph));
    btn.addEventListener('pointerdown', e => {
      e.preventDefault(); if (taps.length >= g.n) return; const ms = performance.now() - t0, acc = 1 - Math.abs(xAt(ms) - .5) / .25;
      roll[taps.length].textContent = acc >= .85 ? '🎯' : acc >= .5 ? '👍' : acc > 0 ? '😅' : '💨'; taps.push(Math.round(ms));
      fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); FX.play(acc >= .85 ? 'ding' : 'click'); if (navigator.vibrate) navigator.vibrate(15);
      if (taps.length >= g.n) { btn.disabled = true; setTimeout(() => { if (!g.own) return done({ taps }); el.remove(); send({ t: 'photo', op: 'snap', taps }); }, 500); }
    });
    const tick = () => { if (!el.isConnected) return; const ms = performance.now() - t0; s.style.left = xAt(ms) * 100 + '%'; s.style.transform = `translate(-50%,${Math.abs(Math.sin(ms / 160)) * -8}px)`; requestAnimationFrame(tick); }; return tick();
  }
  if (g.g === 'pick') {
    const ans = []; const show = k => {
      if (k >= g.rounds.length) return done({ ans });
      const r = g.rounds[k]; el.innerHTML = `${head}<div class="mgQ">${k + 1}/${g.rounds.length} · ${esc(r.q)}</div><div class="mgOpts">${r.opts.map((o, i) => `<button data-i="${i}">${esc(o)}</button>`).join('')}</div>`;
      el.querySelectorAll('.mgOpts button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); ans.push(+b.dataset.i); FX.play('pop'); show(k + 1); }));
    }; return show(0);
  }
  if (g.g === 'mash') {
    let n = 0, t0 = 0; el.innerHTML = `${head}<div class="mgBar"><i></i></div><button class="mgBig">${g.icon} แตะรัว / กดค้าง</button><div class="mgQ mgT"></div>`;
    const bar = el.querySelector('.mgBar i'), tl = el.querySelector('.mgT');
    let hold = 0, over = 0; const end = () => { if (over++) return; clearInterval(hold); done({ taps: n }); };
    const hit = () => { if (over || !el.isConnected) return clearInterval(hold); if (!t0) { t0 = performance.now(); setTimeout(end, g.ms); } n++; bar.style.width = Math.min(100, n / g.need * 100) + '%'; FX.play('chop'); if (navigator.vibrate) navigator.vibrate(8); if (n >= g.need && performance.now() - t0 > g.need / 14 * 1000) setTimeout(end, 150); };
    const big = el.querySelector('.mgBig'), up = () => clearInterval(hold);   // 👇 holding the button taps for you (7 a second): fast fingers are quicker, sore ones still finish
    big.addEventListener('pointerdown', e => { e.preventDefault(); if (e.isTrusted) big.setPointerCapture?.(e.pointerId); hit(); clearInterval(hold); hold = setInterval(hit, 140); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) big.addEventListener(k, up);
    const tick = () => { if (!el.isConnected) return; tl.textContent = t0 ? `⏱️ ${Math.max(0, (g.ms - (performance.now() - t0)) / 1000).toFixed(1)} วิ` : 'กดเพื่อเริ่ม'; requestAnimationFrame(tick); }; return tick();
  }
  let k = 0, hits = 0, z = 0, sp = 1; const zone = () => { z = .15 + Math.random() * .55; };   // tap: the needle bounces, the green zone moves each round
  el.innerHTML = `${head}<div class="mgTrack"><b></b><i></i></div><div class="mgQ mgT"></div><button class="mgBig">${g.icon} กด!</button>`;
  const zb = el.querySelector('.mgTrack b'), nd = el.querySelector('.mgTrack i'), tl = el.querySelector('.mgT'), t0 = performance.now(); let pos = 0;
  const lay = () => { zb.style.left = z * 100 + '%'; zb.style.width = (22 - k * 3) + '%'; tl.textContent = `${k + 1}/${g.n} · โดน ${hits}`; }; zone(); lay();
  el.querySelector('.mgBig').addEventListener('pointerdown', e => {
    e.preventDefault(); const w = (22 - k * 3) / 100, hit = pos >= z && pos <= z + w; if (hit) { hits++; FX.play('ding'); } else FX.play('click');
    if (navigator.vibrate) navigator.vibrate(hit ? 20 : 8); k++; sp += .35; if (k >= g.n) return setTimeout(() => done({ hits }), 150); zone(); lay();
  });
  const tick = () => { if (!el.isConnected) return; const ph = (performance.now() - t0) / 1000 * .9 * sp; pos = 1 - Math.abs(ph % 2 - 1); nd.style.left = pos * 100 + '%'; requestAnimationFrame(tick); }; tick();
}
// (a question card waiting in the corner doesn't hold it back: people leave those for minutes)
// ⚡ standing still at the work spot brings the step's mini-game up by itself, once (it used to wait for the action button: whoever just stood there lost a star for a game they never saw)
const MGA = { key: '', xy: '', t: 0 };
function miniAuto() {
  const m = P.get(myId), t = performance.now(); if (me?.mis?.cur?.k !== 'work' || me.mis.kind || !m) return;   // (ICU cases have their own games)
  const key = me.mis.t0 + ':' + me.mis.i, xy = m.x.toFixed(1) + ',' + m.y.toFixed(1);
  if (xy !== MGA.xy || document.hidden || me.down || FG || placing || picking || obBusy(1) || obWalking() || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) { MGA.xy = xy; MGA.t = Math.max(MGA.t, t); return; }
  if (key === MGA.key || t - MGA.t < 500 || near?.type !== 'misboost' || $('#miniG')) return;
  MGA.key = key; send({ t: 'mission', op: 'mini0' });
}
// ⭐ the stars at the end of a job
const ICU_PT_DY = -.6;   // the ICU bed's pillow end, from the ICU station
function starPop(m) {
  const el = document.createElement('div'), n = x => (x || 0).toLocaleString(); el.className = 'starPop';
  const extra = [m.tip ? `💸 ทิป ${n(m.tip)}` : '', m.early ? '⚡ ทำเร็ว +25%' : '', m.fans ? `😍 ลูกค้าประจำ ${m.fans} คน` : ''].filter(Boolean);
  el.innerHTML = `<b class="spT">${m.icu ? '✅ ช่วยชีวิตสำเร็จ!' : `${m.icon || '✅'} ${esc(m.title || 'งานเสร็จแล้ว')}`}</b>${typeof m.icu === 'string' ? `<small>${esc(m.icu)} ปลอดภัยแล้ว</small>` : ''}
    <div class="spS">${[1, 2, 3].map(i => `<span class="${i <= m.n ? 'on' : ''}" style="animation-delay:${i * .18}s">⭐</span>`).join('')}</div>${m.pay ? `<b class="spLC">+${n(m.pay)} LC</b>` : ''}
    ${extra.map(x => `<small>${x}</small>`).join('')}${m.ded ? `<small>หัก${esc(m.ded)} · เข้ากระเป๋า ${n(m.net)} LC</small>` : ''}${m.cap ? `<small>วันนี้ทำงานเกิน ${m.cap[0]} ชม. ได้ค่าจ้าง ${m.cap[1]}%</small>` : ''}${m.why ? `<small class="spW">เสียดาวเพราะ${esc(m.why)}</small>` : ''}`;
  stage(el, 3400, { shapes: ['', 'low', 'flat'], show: () => FX.play(m.n === 3 ? 'levelup' : 'ding') });
}
const MIS_K = { twist: '🔀', go: '🚶', find: '🔍', collect: '🧺', deliver: '🤝', work: '🛠️', chase: '🏃', escort: '👫', talk: '💬' };
function misBox() {
  const m = me.mis, cd = Math.max(0, Math.ceil(((me.misNext || 0) - (Date.now() + clockOff)) / 1000));
  if (me.career === 'none' && !me.admin) return '';
  if (m?.kind === 'icu' && panel?.kind === 'career') return '<div class="jobbox">🚨 กำลังทำเคสฉุกเฉินที่ ICU</div>';
  return (me.career === 'doctor' && AREA[areaOf(P.get(myId)?.x, P.get(myId)?.y)?.id]?.kind === 'map' ? `<div class="jobbox">🚑 อยู่นอกโรงพยาบาล? ${B('🚑 เรียกรถโรงพยาบาลมารับ (ฟรี)', { t: 'docamb' }, 'good')}</div>` : '') + misBox0(m, cd);
}
function misBox0(m, cd) {
  if (!m) {
    const giver = STAFF.find(x => x.career === me.career && !x.keeper), at = giver && STN(giver.st);
    const where = giver ? `คุยกับ <b>${esc(giver.short)}</b> ที่${esc(AREA[at?.area]?.label || AREA[at?.area]?.name || at?.label || '')}` : '';
    return `<div class="jobbox">📋 <b>ภารกิจอาชีพ</b> · งานจริงในเมือง 20 แบบสุ่มของ${esc(G.careers[me.career]?.name || '')} · <b>รับภารกิจได้ที่ NPC ของอาชีพ</b>${where ? `: ${where}` : ''}${cd > 0 ? `<br><small>งานใหม่เข้าในอีก ${cd} วินาที</small>` : ''}${me.admin ? `<div class="grid2">${['office', 'merchant', 'chef', 'doctor', 'police', 'beggar', 'rider'].map(c => B(`${G.careers[c].icon} ${G.careers[c].name}`, { t: 'mission', op: 'start', car: c }, c === me.career ? 'primary' : 'good')).join('')}</div><small>👑 แอดมินเลือกภารกิจของอาชีพไหนก็ได้ จากที่ไหนก็ได้</small>` : ''}</div>`;
  }
  const steps = m.steps.map((s, j) => `<li class="${s.done ? 'done' : j === m.i ? 'cur' : ''}">${s.done ? '✅' : j === m.i ? '👉' : '▫️'} ${MIS_K[s.k] || ''} ${esc(s.label)}</li>`).join('');
  return `<div class="jobbox">${m.exam ? '<b class="tag">🎖️ สอบ: ต้องได้ 2 ดาว</b> ' : ''}${m.icon} <b>${esc(m.title)}</b> · เหลือเวลา <b class="miscd"></b><br><small>${esc(m.story)}</small><ul class="misSteps">${steps}</ul>${B('ยกเลิกภารกิจ', { t: 'mission', op: 'quit' })}</div>`;
}
function paintMisChip() { const c = $('#misChip'), was = c.classList.contains('hidden'); misChipTxt(); if (was && !c.classList.contains('hidden')) { c._put = 0; popMoved(); } }   // a job just came: its chip takes its place at once (it lay on the map for a second)
function misChipTxt() {
  { const g = $('#miniG'); if (g?._mi && g._mi !== (me?.mis ? me.mis.t0 + ':' + me.mis.i : '')) g.remove(); }   // that work step is over: its mini-game goes too
  document.querySelectorAll('.auccd').forEach(el => { const l = Math.max(0, Math.ceil((+el.dataset.t - Date.now() - clockOff) / 1000)); el.textContent = l ? `${l} วินาที` : 'ปิดรับซอง!'; });
  const c = $('#misChip'), m = me?.mis; c.classList.remove('keepEmo', 'ck');   // only the cooking chip keeps its emoji (cookChip adds it back)
  if (!m && !me?.case && me?.sh) {   // 🔐 a Shadow letter: tapping opens it
    const k = me.sh, l = Math.max(0, Math.ceil((k.until - Date.now() - clockOff) / 1000)), tm = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`;
    c.classList.remove('hidden'); c.classList.toggle('late', l < 60);
    const html = `${esc(`🔐 จดหมายจากเงา · ${k.decoded ? (k.ev.length ? 'สรุปคดี' : 'ไป' + k.place) : 'ถอดรหัส'} · ${tm}`)}`; if (c.innerHTML !== html) c.innerHTML = html;
    document.querySelectorAll('.miscd').forEach(el => { el.textContent = tm; }); return;
  }
  if (!m && me?.case) {   // 🕵️ a detective case: title, clues found and the clock; tapping opens the case board
    const k = me.case, l = Math.max(0, Math.ceil((k.until - Date.now() - clockOff) / 1000)), tm = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`;
    c.classList.remove('hidden'); c.classList.toggle('late', l < 45);
    const html = `<span class="mcL">${esc(`🗂️ ${k.title}`)}</span><b class="mcT"><i> · </i>${esc(`เบาะแส ${k.clues.filter(q => q.found).length}/${k.clues.length} · ${tm}`)}</b><span class="chipX">✕</span>`; if (c.innerHTML !== html) c.innerHTML = html;
    document.querySelectorAll('.miscd').forEach(el => { el.textContent = tm; });
    return;
  }
  if (!m) {
    if (cookChip() || almsChip(c)) return;
    const pk = me?.career === 'rider' ? (me.jobs || []).filter(j => j.mine && j.state === 'picked') : [];
    if (pk.length) {
      const j = pk[0];
      c.classList.remove('hidden'); c.classList.remove('late');
      const html = `${esc(`🛵 ส่งให้: ${j.cust}${j.where ? ` (${j.where})` : ''}${pk.length > 1 ? ` +${pk.length - 1}` : ''}`)}<span class="chipX">📍</span>`;
      if (c.innerHTML !== html) c.innerHTML = html;
      return;
    }
    c.classList.add('hidden'); return;
  }
  const left = Math.max(0, Math.ceil((m.until - Date.now() - clockOff) / 1000)), tm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const cur = m.cur; let extra = '';
  if (cur?.k === 'collect') extra = ` (${cur.items.filter(i => i[2]).length}/${cur.items.length})`;
  if (cur?.k === 'work') extra = ` ${Math.floor(((misLive?.k === 'work' ? misLive.prog : cur.prog) || 0) / cur.sec * 100)}%`;
  if (cur?.k === 'escort' && misLive?.wait) extra = ' · รอด้วย!';
  c.classList.remove('hidden'); c.classList.toggle('late', left < 30);
  const html = `<span class="mcL">${esc(`${m.icon} ${cur ? (MIS_K[cur.k] || '') + ' ' + cur.label : m.title}`)}</span><b class="mcT">${esc(extra)}<i> · </i>${esc(tm)}</b><span class="chipX">✕</span>`; if (c.innerHTML !== html) c.innerHTML = html;   // the label shrinks first: % / time / ✕ always stay visible
  document.querySelectorAll('.miscd').forEach(el => { el.textContent = tm; });
}
setInterval(() => { paintMisChip(); miniAuto(); }, 250);
$('#misChip').onclick = () => {
  if (me?.case && !me.mis) return openPanel({ kind: 'detcase' });
  if (me?.sh && !me.mis) return openPanel({ kind: 'shadow' });
  if (me?.cook && !me.mis) return toast('ทำทีละขั้น: 🧺 หยิบวัตถุดิบ → 🔪 สับ / 🍳 ผัด (ยืนทำ) → 🍲 ต้ม / 🔥 ย่าง (ทิ้งไว้ได้ ระวังไหม้) → 🍽️ โต๊ะจัดจาน → เสิร์ฟที่เคาน์เตอร์', '🍳');
  if (me?.mis) return openPanel({ kind: 'career' });
  if (me?.alms) return roundWalk();
  const pk = me?.career === 'rider' ? (me.jobs || []).filter(j => j.mine && j.state === 'picked') : [];
  if (pk.length) {
    const j = pk[0];
    const lst = pk.map((o, k) => `${k + 1}. <b>${esc(o.cust)}</b> · ${esc(o.itemName || o.item || 'อาหาร')}${o.where ? ` · 📍 ${esc(o.where)}` : ''}`).join('<br>');
    popup(`🛵 <b>ออเดอร์ที่ถืออยู่ (${pk.length})</b><br>${lst}`, [
      ['📍 เดินไปส่งคนแรก', 'primary', () => {
        const tgt = j.npc ? { ...j.dest, area: j.area, label: `ส่งให้ ${j.cust}` } : targetOf('p' + j.custId);   // through doors and gates too
        if (tgt) { guide = tgt; autoNav = true; autoPath = null; paintNav(); placeLog(); toast(`📍 กำลังนำทางไปส่งอาหารให้ ${j.cust}`, '🛵'); }
        else toast(`ลูกค้า ${j.cust} อยู่คนละโซน ลองเปิดแผนที่ดูจุดสีเขียว`, '📍');
      }],
      ['📱 เปิดแอพไรเดอร์', '', () => openPanel({ kind: 'phone', tab: 'rider' })],
      ['ปิด', '', () => { }]
    ], 12000);
  }
};
function misAsk(m) {
  MISNPC = misPerson(m.who, 0, 0);
  dialog({ name: m.who.name, npc: 'misnpc', lines: [m.q], choices: m.ans.map((a, i) => ({ label: a, fn: () => { dialogClose(); send({ t: 'mission', op: 'answer', i }); } })) });
}
function misPerson(w, x, y) { return { id: 'misnpc', staff: 1, career: '', c: '', of: '', g: w.g, lk: w.lk, name: w.name, short: w.name, x, y, rx: x, ry: y, f: 6, dz: [], kid: w.kid }; }
const misAnim = {};
// 🕵️ the detective case in town: suspects stand at their spots, unfound clues glow (seen from up close)
const DETP = {};
function detEnts(ents, vis) {
  const k = me?.case, P0 = P.get(myId); if (!k || !P0 || areaOf(P0.x, P0.y)?.id !== 'town') return;
  k.sus.forEach((q, i) => {
    const id = 'dets' + i; let n = DETP[id];
    if (!n || n.name !== q.name) n = DETP[id] = { ...misPerson({ g: q.g, lk: q.lk, name: q.name }, q.x, q.y), id: 'misnpc' };
    n.x = n.rx = q.x; n.y = n.ry = q.y; n.f = (Math.floor(performance.now() / 4000) + i) % 2 ? 6 : 2;
    if (vis(q.x, q.y, 3)) { ents.push([q.y + .3, 4, n]); ents.push([q.y + .31, 7, { k: 'mark', x: q.x, y: q.y, ph: q.said ? 1 : 0 }]); }
  });
  k.clues.forEach(q => { if (!q.found && Math.hypot(P0.rx - q.x, P0.ry - q.y) < 9) ents.push([1e7 + q.y, 7, { k: 'item', x: q.x, y: q.y, icon: q.icon, glow: 1 }]); });
}
function misEnts(ents, vis) {
  if (BIGJ && vis(BIGJ.x, BIGJ.y, 4)) { ents.push([-1e8, 7, { k: 'big', x: BIGJ.x, y: BIGJ.y, icon: BIGJ.icon }]); ents.push([1e9, 7, { k: 'bigtop', x: BIGJ.x, y: BIGJ.y, icon: BIGJ.icon }]); }
  const m = me?.mis, c = m?.cur, P0 = P.get(myId);
  if (!c || !P0 || areaOf(P0.x, P0.y)?.id !== (c.area || 'town')) { MISNPC = null; return; }
  const near = (x, y, r) => Math.hypot(P0.rx - x, P0.ry - y) < r;
  if (c.k === 'deliver' || c.k === 'talk' || (c.k === 'escort')) {
    let x = c.x, y = c.y;
    if (c.k === 'escort') { const L = misLive?.k === 'escort' ? misLive : c; x = L.fx ?? c.fx; y = L.fy ?? c.fy; }
    if (!MISNPC || MISNPC.name !== c.who.name) MISNPC = misPerson(c.who, x, y);
    MISNPC.x = x; MISNPC.y = y; MISNPC.rx += (x - MISNPC.rx) * .2; MISNPC.ry += (y - MISNPC.ry) * .2;
    if (Math.hypot(x - MISNPC.rx, y - MISNPC.ry) > 3) { MISNPC.rx = x; MISNPC.ry = y; }
    const dx = x - (MISNPC.px ?? x), dy = y - (MISNPC.py ?? y); if (Math.hypot(dx, dy) > .01) MISNPC.f = Math.round(((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4))) % 8; MISNPC.px = x; MISNPC.py = y;
    if (vis(MISNPC.rx, MISNPC.ry, 3)) ents.push([MISNPC.ry + .3, 4, MISNPC]);
    if (vis(MISNPC.rx, MISNPC.ry, 3)) ents.push([MISNPC.ry + .31, 7, { k: 'mark', x: MISNPC.rx, y: MISNPC.ry, wait: c.k === 'escort' && misLive?.wait, ph: c.phase }]);
  } else MISNPC = null;
  if (c.k === 'find' && near(c.x, c.y, 9)) ents.push([c.y + .2, 7, { k: 'item', x: c.x, y: c.y, icon: c.icon, glow: 1 }]);
  if (c.k === 'collect') for (const it of c.items) if (!it[2] && near(it[0], it[1], 14)) ents.push([1e7 + it[1], 7, { k: 'item', x: it[0], y: it[1], icon: c.icon }]);
  if (c.k === 'work') ents.push([-1e8, 7, { k: 'spot', x: c.x, y: c.y, icon: c.icon }]);
  if (m.kind === 'icu') { const s = STN('icu'); if (s) ents.push([s.y - .3, 4, npcPatient([m.who || 'คนไข้', 'icu_' + m.who], { x: s.x, y: s.y + ICU_PT_DY })]); }   // 🛏️ the patient lies on the ICU bed
  if (c.k === 'go') ents.push([c.y + .2, 7, { k: 'beacon', x: c.x, y: c.y }]);
  if (c.k === 'chase') {
    const L = misLive?.k === 'chase' ? misLive : c, key = m.t0 + ':' + m.i;
    let q = misAnim[key]; if (!q) { for (const k in misAnim) delete misAnim[k]; q = misAnim[key] = { id: c.animal, x: L.cx, y: L.cy, view: 'down', flip: false, phase: 0, moving: false, hop: 0, big: 1, hopDur: 380, idleAt: 0, shop: 1 }; }
    const dx = L.cx - q.x, dy = L.cy - q.y, d = Math.hypot(dx, dy);
    q.x += dx * .25; q.y += dy * .25; q.moving = d > .02;
    if (q.moving) { q.phase += d * 2.2; if (Math.abs(dx) > Math.abs(dy)) { q.view = 'side'; q.flip = dx < 0; } else q.view = dy < 0 ? 'up' : 'down'; } else if (performance.now() > q.idleAt) { q.idleAt = performance.now() + 1500 + Math.random() * 2000; petPlay(q, false); }
    if (vis(q.x, q.y, 3)) ents.push([q.y + .3, 6, q]);
  }
}
function drawMisThing(e, X, Y, t) {
  const px = e.x * TS + X, py = e.y * TS + Y;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (e.k === 'item') {
    const b = Math.sin(t / 300 + e.x) * 3;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(px, py + TS * .3, TS * .22, TS * .07, 0, 0, 7); ctx.fill();
    // mission pick-ups must stand out on any ground: a pulsing gold disc, a white ring, a bigger icon and a bouncing arrow above
    const pl = .5 + .5 * Math.sin(t / 200);
    ctx.fillStyle = `rgba(255,220,90,${.35 + .25 * pl})`; ctx.beginPath(); ctx.arc(px, py, TS * (.45 + .08 * pl), 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, TS * (.5 + .08 * pl), 0, 7); ctx.stroke();
    ctx.globalAlpha = 1; ctx.font = `${Math.round(TS * .72)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(e.icon, px, py + b);
    ctx.font = `${Math.round(TS * .4)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText('⬇️', px, py - TS * .85 + Math.sin(t / 180) * 5);
  } else if (e.k === 'big') {   // 👥 the big co-op job: a red pulsing ring + its progress
    const pl = .5 + .5 * Math.sin(t / 220), pr = BIGJ ? BIGJ.prog / BIGJ.max : 0;
    ctx.strokeStyle = `rgba(255,90,70,${.6 + .4 * pl})`; ctx.lineWidth = 4; ctx.setLineDash([9, 6]); ctx.lineDashOffset = -t / 50;
    ctx.beginPath(); ctx.ellipse(px, py + TS * .25, TS * 3.2, TS * 1.3, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,90,70,.12)'; ctx.fill();
  } else if (e.k === 'bigtop') {   // icon + progress on top of cars/names so players see it go up
    const pr = BIGJ ? BIGJ.prog / BIGJ.max : 0, by = py - TS * 2.6;
    ctx.font = `${Math.round(TS * 1.2)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(e.icon, px, by + Math.sin(t / 250) * 4);
    ctx.fillStyle = '#2b2b2b'; ctx.fillRect(px - TS * 1.5, by + TS * .45, TS * 3, 14); ctx.fillStyle = '#ff7a5a'; ctx.fillRect(px - TS * 1.5 + 2, by + TS * .45 + 2, (TS * 3 - 4) * pr, 10);
    ctx.font = `bold ${Math.round(TS * .38)}px sans-serif`; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; const pc = `${Math.floor(pr * 100)}%`; ctx.strokeText(pc, px, by + TS * .45 + 30); ctx.fillText(pc, px, by + TS * .45 + 30);
  } else if (e.k === 'spot') {
    const p = (misLive?.k === 'work' ? misLive.prog : me.mis?.cur?.prog) || 0, sec = me.mis?.cur?.sec || 1;
    ctx.strokeStyle = 'rgba(255,214,90,.9)'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]); ctx.lineDashOffset = -t / 60;
    ctx.beginPath(); ctx.ellipse(px, py + TS * .25, TS * 1.5, TS * .6, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,214,90,.15)'; ctx.fill();
    ctx.font = `${Math.round(TS * .5)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(e.icon, px, py - TS * .3 + Math.sin(t / 250) * 3);
    if (p > 0) { ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(px, py - TS * 1.1, TS * .3, 0, 7); ctx.stroke(); ctx.strokeStyle = '#7fe08a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px, py - TS * 1.1, TS * .3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p / sec)); ctx.stroke(); }
  } else if (e.k === 'dcol') {
    const rx = TS * .62, ry = TS * .3, g = ctx.createLinearGradient(0, py - e.hh, 0, py); g.addColorStop(0, 'rgba(255,200,110,0)'); g.addColorStop(.6, `rgba(255,196,110,${e.a * .22})`); g.addColorStop(1, `rgba(240,170,80,${e.a * .5})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(px - rx, py - e.hh); ctx.lineTo(px - rx, py); ctx.ellipse(px, py, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(px + rx, py - e.hh); ctx.fill();
  } else if (e.k === 'beacon') {
    const g = ctx.createLinearGradient(0, py - TS * 3, 0, py); g.addColorStop(0, 'rgba(255,220,90,0)'); g.addColorStop(1, 'rgba(255,220,90,.45)');
    ctx.fillStyle = g; ctx.fillRect(px - TS * .35, py - TS * 3, TS * .7, TS * 3);
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(px, py, TS * .7 + Math.sin(t / 250) * 3, TS * .28, 0, 0, 7); ctx.stroke();
  } else if (e.k === 'cook') { ctx.restore(); return drawCook(X, Y, t);
  } else if (e.k === 'mark') {
    ctx.font = `800 ${Math.round(TS * .5)}px sans-serif`; ctx.fillStyle = e.wait ? '#ff6b5a' : '#ffd34d'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3;
    const s = e.wait ? '⏳' : e.ph === 1 ? '' : '!', y = py - TS * 2.05 + Math.sin(t / 220) * 3;
    if (s) { ctx.strokeText(s, px, y); ctx.fillText(s, px, y); }
    if (e.wait) { ctx.font = `600 ${Math.round(TS * .26)}px 'Kodchasan',sans-serif`; ctx.fillStyle = '#fff'; ctx.strokeText('รอด้วย!', px, y - TS * .45); ctx.fillText('รอด้วย!', px, y - TS * .45); }
  }
  ctx.restore();
}
// where to go now: escort -> the destination once picked up; find/collect -> the hint ring's centre until you are close
function misTarget() {
  if (!me?.mis) {   // no job mission: the rival, the police case, or the rider's order in hand
    if (me?.rival) return { x: me.rival.x, y: me.rival.y };
    const q = me?.dogq; if (q) return q.hc ? { x: q.hc[0], y: q.hc[1], vague: 1 } : { x: q.x, y: q.y };
    const mine = me?.career === 'rider' ? (me.jobs || []).filter(j => j.mine) : [], j = mine.find(j => j.state === 'picked') || mine.find(j => j.state === 'taken'); if (!j) return roundGoal();   // 🙏👻 rounds.js
    if (j.state === 'taken') return STN(j.src === 'market' ? 'market' : 'restaurant');
    if (j.npc) return { ...j.dest, area: j.area };
    const p = P.get(j.custId); return p && { x: p.x, y: p.y, area: areaOf(p.x, p.y)?.id, pid: p.id };
  }
  const c = me?.mis?.cur; if (!c || c.k === 'twist') return null;   // 🔀 no arrow: the choice is made right here
  if (c.k === 'escort') return (misLive?.phase ?? c.phase) === 1 ? c.to : { x: misLive?.fx ?? c.fx, y: misLive?.fy ?? c.fy };
  if (c.k === 'chase') return { x: misLive?.cx ?? c.cx, y: misLive?.cy ?? c.cy };
  if (c.k === 'collect') { const it = c.items.find(i => !i[2]); return it ? { x: it[0], y: it[1], vague: 1 } : null; }
  if (c.k === 'find') return { x: c.hc[0], y: c.hc[1], vague: 1 };
  return { x: c.x, y: c.y };
}
function drawMisGuide(X, Y, t) {
  const s = P.get(myId), goal = misTarget(); if (!s || !goal || (guide && (guide.player ? guide.player === goal.pid : Math.hypot(guide.x - goal.x, guide.y - goal.y) < 3))) return;   // the yellow arrow already goes there
  const tg = nextHop(s, { x: goal.x, y: goal.y, area: goal.area || me.mis?.cur?.area || 'town', label: 'ภารกิจ' }); if (!tg) return;   // in another building or map: the way out / the door first (user 22 Dec: no arrow for a job taken indoors)
  if (!tg.final) return guide ? undefined : wayArrow(s, tg, X, Y, t);
  const vague = goal.vague, dx = tg.x - s.rx, dy = tg.y - s.ry, d = Math.hypot(dx, dy); if (d < (vague ? 7 : 3)) return; wayMark();
  const a = Math.atan2(dy, dx), r = TS * 1.05, cx = s.rx * TS + X + Math.cos(a) * r, cy = s.ry * TS + Y + TS * .2 + Math.sin(a) * r * .6;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
  ctx.fillStyle = vague ? 'rgba(255,190,60,.9)' : 'rgba(90,170,255,.95)'; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(TS * .3, 0); ctx.lineTo(-TS * .12, -TS * .18); ctx.lineTo(-TS * .04, 0); ctx.lineTo(-TS * .12, TS * .18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.font = `700 ${Math.round(TS * .24)}px 'Kodchasan',sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.fillStyle = '#fff';
  const lx = s.rx * TS + X + Math.cos(a) * r * 1.55, ly = s.ry * TS + Y + TS * .2 + Math.sin(a) * r * .95; const txt = `${Math.round(d)} ม.`;
  ctx.strokeText(txt, lx, ly); ctx.fillText(txt, lx, ly);
}
function misMini(g, A, mapId) {
  if (me?.rival && mapId === 'town') { const x = (me.rival.x - A.x) * 2, y = (me.rival.y - A.y) * 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 7.5, 0, 7); g.fill(); g.fillStyle = (performance.now() / 300 | 0) % 2 ? '#ff8a1a' : '#ffb85a'; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); }
  const c = me?.mis?.cur; if (!c || mapId !== 'town' || (c.area || 'town') !== 'town') return;
  const tg = misTarget(); if (!tg) return;
  const blink = (performance.now() / 350 | 0) % 2;
  if (c.hc && (c.k === 'find' || c.k === 'collect')) { g.strokeStyle = blink ? '#5ab0ff' : '#2a7fd0'; g.lineWidth = 3; g.setLineDash([6, 4]); g.beginPath(); g.arc((c.hc[0] - A.x) * 2, (c.hc[1] - A.y) * 2, c.hc[2] * 2, 0, 7); g.stroke(); g.setLineDash([]); }
  else { const x = (tg.x - A.x) * 2, y = (tg.y - A.y) * 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = blink ? '#2a7fd0' : '#5ab0ff'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
}
// the police case's lost dog: sits out in town (only the officer on the case sees it), looks around, hops, barks when you are close
let lostQ = null;
function lostDog() {
  const c = me?.dogq, m = P.get(myId);
  if (!c || c.kind === 'thief' || !m || areaOf(m.x, m.y)?.id !== 'town') { lostQ = null; return null; }
  if (!lostQ || lostQ.key !== c.t0) lostQ = { key: c.t0, id: c.dog, x: c.x, y: c.y, view: 'down', flip: false, phase: 0, moving: false, hop: 0, big: 1, hopDur: 420, idleAt: performance.now() + 1500, shop: 0, lost: 1, barkAt: 0 };
  const now0 = performance.now(), d = Math.hypot(m.rx - c.x, m.ry - c.y);
  if (now0 > lostQ.idleAt) { lostQ.idleAt = now0 + 1800 + Math.random() * 2500; petPlay(lostQ, false); lostQ.big = .8 + Math.random() * .5; lostQ.flip = Math.random() < .5; }
  if (now0 > lostQ.barkAt && d < 16) { lostQ.barkAt = now0 + 2800 + Math.random() * 2500; FX.play('pet', [PET_VOICE[c.dog] || 'dog', Math.max(.12, 1 - d / 16)]); if (d < 9) FX.float(c.x, c.y - 1, '🐕', '#fff', .45); }
  return d < 11 ? lostQ : null;                    // out of sight until you are close
}
// the thief on a police case: a masked figure with a red name, pacing where he was seen (only the officer on the case sees him)
let thiefQ = null;
function thiefNpc() {
  const c = me?.dogq, m = P.get(myId);
  if (!c || c.kind !== 'thief' || !m || areaOf(m.x, m.y)?.id !== 'town') { thiefQ = null; return null; }
  if (!thiefQ || thiefQ.key !== c.t0) thiefQ = { key: c.t0, id: 'thief', npc: 1, red: 1, of: 'thief', g: 'm', name: c.name, lk: { hair: 'black', shirt: 'black', pants: 'black' }, dz: [], x: c.x, y: c.y, rx: c.x, ry: c.y, f: 6 };
  const t = performance.now() / 1000, d = Math.hypot(m.rx - c.x, m.ry - c.y), nx = c.x + Math.sin(t * .7) * .9;
  thiefQ.f = Math.cos(t * .7) > 0 ? 2 : 6; thiefQ.x = nx; thiefQ.rx = nx;
  if (d < 6 && !thiefQ.seen) { thiefQ.seen = 1; FX.float(c.x, c.y - 1.4, '😱', '#fff', .55); FX.play('notice'); }
  return d < 30 ? thiefQ : null;
}
function petPlay(q, love) {
  q.hop = performance.now(); q.big = love ? 1.7 : 1; q.hopDur = love ? 520 : 420;
  // voices: always when tapped; now and then for your own pet and the shop's animals (never other players' pets, to keep it quiet)
  if (love || (q.shop || q.owner === myId) && Math.random() < .3) FX.play('pet', [PET_VOICE[q.id] || 'squeak', love ? 1 : .55]);
  if (love) { FX.play('pop'); FX.float(q.x, q.y - .9, '❤', '#ff6b9a', .55); FX.burst(q.x, q.y - .5, '#ff9ec0', 8); if (navigator.vibrate) navigator.vibrate(12); }
}
// 🚗 how far behind its owner a pet keeps (tiles): 1 on foot, clear of the whole ride when they drive (it stood on the car's door), clear of spread wings
const petRide = p => p.veh && !p.pose && !roomOf(p.x, p.y) ? G.shop?.vehicles?.[p.veh] : null;
const petGap = (p, v) => { const s = v && vehSpr(p.veh, 'side'); return s ? Math.max(1, s[2] / atlas.tile * (VEH_SCALE[p.veh] || 1) / 2 + .55) : p.fl ? 1.5 : 1; };
// 🕊️ how high it flies along (tiles): an admin in the air, a helicopter
const petUp = (p, v) => (p.fl ? .8 : 0) + (v?.fly ? 1.2 : 0);
function stepPets(dt) {
  const now0 = performance.now();
  for (const p of P.values()) {
    if (!p.pt) { PETST.delete(p.id); continue; }
    let q = PETST.get(p.id);
    const head = [p.rx, p.ry], area = areaOf(p.x, p.y)?.id;
    if (!q || q.id !== p.pt) {                                      // just called out: pops up next to the owner with a big hop
      q = { id: p.pt, owner: p.id, x: p.rx - .7, y: p.ry + .1, trail: [head], area, view: 'down', flip: false, phase: 0, moving: false, hop: 0, big: 1, hopDur: 420, idleAt: now0 + 2500 };
      PETST.set(p.id, q); petPlay(q, false); q.big = 1.5; if (p.id === myId) FX.play('pet', [PET_VOICE[q.id] || 'squeak', .8]); if (vis0(q)) { FX.burst(q.x, q.y - .4, '#ffe27a', 10); FX.play('pop'); }
    }
    if (eerPet(q, now0)) { q.moving = false; continue; }   // 🌙 eerie.js: staring at nothing
    if (petOnBike(p)) { q.x = p.rx - .6; q.y = p.ry + .1; q.trail = [head]; q.area = area; q.moving = false; continue; }   // riding on the bike: it hops off beside you
    const v = petRide(p), up = petUp(p, v); q.up = up || (q.up || 0) > .02 ? (q.up || 0) + (up - (q.up || 0)) * Math.min(1, dt * 5) : 0;
    const last = q.trail[q.trail.length - 1];
    const wet = !up && nearPoolW(p.rx, p.ry);                               // owner in the park pool: the pet waits on the deck, never jumps in
    if (area !== q.area || !wet && petDist(head, last) > 3) { q.area = area; q.trail = [head]; q.x = p.rx - .6; q.y = p.ry + .1; if (wet) { q.x = G.pool.x0 - 1; q.y = G.pool.y1 + 1; q.trail = [[q.x, q.y]]; } }   // door / teleport: it comes along
    else if (!wet && petDist(head, last) > .1) q.trail.push(head);
    let tot = 0;                                                     // keep ~3 tiles of trail
    for (let i = q.trail.length - 1; i > 0; i--) { tot += petDist(q.trail[i], q.trail[i - 1]); if (tot > 3) { q.trail.splice(0, i - 1); break; } }
    const D = petGap(p, v); let tgt = null, acc = 0;
    if (petDist(head, q.hd || head) > .004) q.goT = now0; q.hd = head;
    for (let i = q.trail.length - 1; i > 0 && !tgt; i--) {
      const a = q.trail[i], b = q.trail[i - 1], l = petDist(a, b);
      if (acc + l >= D) { const f = (D - acc) / (l || 1); tgt = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
      acc += l;
    }
    const on = (x, y) => v && Math.abs(x - head[0]) < D - .15 && Math.abs(y - head[1]) < 1.5;   // on top of the car / right under its wheels
    if (!tgt || now0 - (q.goT || 0) > 350 && on(tgt[0], tgt[1])) {   // standing still next to you: stay, but never right on top of you
      const d = petDist([q.x, q.y], head);
      if (v) {   // a parked car: beside its nose or tail, the nearer side that is free
        const s = q.x < head[0] ? -1 : 1, k = [s, -s].find(k => up || !blockedAt(head[0] + k * D, head[1] + .1));
        tgt = k && (tgt || on(q.x, q.y)) ? [head[0] + k * D, head[1] + .1] : [q.x, q.y];
      } else tgt = d < .6 ? [head[0] + (q.x - head[0]) / (d || 1) * .85 + (d ? 0 : .8), head[1] + (q.y - head[1]) / (d || 1) * .85] : [q.x, q.y];
    }
    if (!up && nearPoolW(tgt[0], tgt[1])) tgt = [q.x, q.y];
    const dx = tgt[0] - q.x, dy = tgt[1] - q.y, d = Math.hypot(dx, dy);
    // speed eases up and down (no rubber-band jerks); walking starts / stops with a little slack so it does not flicker
    const want = d > .05 ? Math.min(d * (D > 1 ? 7 : 4) + .5, D > 1 ? 10 : 7.5) : 0; q.v = (q.v || 0) + (want - (q.v || 0)) * Math.min(1, dt * 7);
    let step = 0;
    if (d > .02) { step = Math.min(d, q.v * dt); q.x += dx / d * step; q.y += dy / d * step; }
    const spd = step / Math.max(dt, .001); q.moving = q.moving ? spd > .3 : spd > .9;
    if (q.moving) {
      q.spd = spd; q.phase += step * 2; q.idleAt = now0 + 2500 + Math.random() * 3500;
      const side = q.view === 'side' ? Math.abs(dx) > Math.abs(dy) * .7 : Math.abs(dx) > Math.abs(dy) * 1.4;   // turning needs a clear change of direction
      if (side) { if (Math.abs(dx) > .03) q.flip = dx < 0; q.view = 'side'; } else if (Math.abs(dy) > .03) q.view = dy < 0 ? 'up' : 'down';
    } else {
      q.phase = 0;
      if (now0 > q.idleAt) { q.idleAt = now0 + 2500 + Math.random() * 4500; petPlay(q, false); q.big = .7 + Math.random() * .5; if (Math.random() < .25) FX.float(q.x, q.y - .9, '♪', '#ffd9ea', .4); }
      if (now0 - (q.movedAt || 0) > 1800) q.view = 'down';   // stands the way it walked for a moment, then looks at you
    }
    if (q.moving) q.movedAt = now0;
    q.owner = p.id;
  }
  for (const id of [...PETST.keys()]) if (!P.has(id)) PETST.delete(id);
}
const vis0 = q => areaOf(q.x, q.y)?.id === areaOf(P.get(myId)?.x, P.get(myId)?.y)?.id;
const PET_FACE_L = new Set(['rabbit', 'diamondham', 'thunderwolf']);
const PET_HOP = new Set(['rabbit', 'lop', 'chick', 'alienblob', 'frog', 'slime', 'sakurabun']), PET_FLOAT = new Set(['moonjelly', 'robodog', 'ghostcat', 'cloudsheep', 'ufo', 'phoenix']);   // side frames drawn facing left (the rest face right)
function drawPet(q, X, Y, t) {
  if (!PET_AT || !petGet()) return;
  const meta = PET_AT.pets[q.id]; if (!meta) return;
  const C = PET_AT.cell, now0 = performance.now();
  const ow0 = P.get(q.owner);
  const plv = Math.max(1, Math.min(10, ow0?.plv || (q.owner === myId && me?.pet === q.id ? Math.min(10, Math.floor((me.petBond?.[q.id]?.xp || 0) / 100) + 1) : 1)));
  const grow = 0.78 + (plv - 1) * 0.044;   // 🐾 grows visibly from baby (0.78x Lv.1) to full adult (1.18x Lv.10)
  const size = TS * 1.08 * meta.sz * grow;
  let h = 0, sx = 1, sy = 1;
  const u = (now0 - q.hop) / q.hopDur;
  if (u >= 0 && u < 1) {                                       // a hop: stretch going up, squash on landing
    h = Math.sin(u * Math.PI) * TS * .55 * q.big;
    sy = u > .8 ? 1 - .14 * Math.sin((u - .8) / .2 * Math.PI) : 1 + .08 * Math.sin(u * Math.PI); sx = 2 - sy;
  }
  else if (PET_FLOAT.has(q.id) || q.up > .3) h = TS * (.18 + Math.sin(now0 / 380 + q.x) * .05);                // 🪼 floaters drift above the ground
  else if (q.moving && PET_HOP.has(q.id)) { const b = Math.abs(Math.sin(q.phase * Math.PI)); h = b * TS * .16; sy = 1 - .08 * Math.max(0, .25 - b) * 4; sx = 2 - sy; }   // 🐰 hoppers hop
  else if (q.moving) { const b = Math.abs(Math.sin(q.phase * Math.PI)); h = b * TS * .035; }        // walkers: a small bob, legs do the rest
  else { const br = Math.sin(now0 / 420 + q.x * 3); sy = 1 + br * .02; sx = 2 - sy; }                // breathing
  const up = q.up ? TS * (q.up + Math.sin(now0 / 260 + 1.3) * .06 * Math.min(1, q.up)) : 0;   // 🕊️ in the air with its owner: only the shadow stays on the ground
  const px = Math.round(q.x * TS + X), gy = Math.round(q.y * TS + Y + TS * .32), py = Math.round(gy - up);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; const shr = 1 - Math.min(.45, (h + up) / (TS * .9));
  ctx.beginPath(); ctx.ellipse(px, gy, TS * .3 * meta.sz * shr + TS * .06, TS * .1 * shr, 0, 0, 7); ctx.fill();
  const group = q.view === 'up' ? 1 : q.view === 'side' ? 2 : 0, nf = meta.n[group];
  const fr = q.moving ? Math.floor(q.phase * 1.5) % Math.max(1, nf) : 0;   // idle = frame 0
  const sw = size * sx, sh = size * sy;
  const legend = G.pets?.[q.id]?.rar >= 5;
  const aura = G.pets?.[q.id]?.aura;
  if (aura) petAura(px, py, h, sh, size, now0, aura, Math.max(0, 1 - (q.up || 0) * 2));
  const pfx = G.pets?.[q.id]?.fx;
  if (pfx && now0 > (q.fxAt || 0)) { q.fxAt = now0 + (q.moving ? 420 : 1300) + Math.random() * 300; FX.float(q.x + (Math.random() - .5) * .7, q.y - .5 - (h + up) / TS, pfx, '#fff', .26 + Math.random() * .08); }   // 💎 its own particles drift up (more while it walks)
  else if (legend || plv >= 10) petGlow(px, py - h - sh * .45, size, now0);
  const ow = P.get(q.owner);
  if (ow?.pl && !ow.veh && !ow.pose) {                       // 🦮 the lead: from the owner's hand to the pet's collar, sagging a little
    const hx = Math.round(ow.rx * TS + X) + (q.x < ow.rx ? -TS * .18 : TS * .18), hy = Math.round(ow.ry * TS + Y) - TS * .1 - up, nx = px, ny = py - h - sh * .5;
    ctx.save(); ctx.strokeStyle = '#c0392b'; ctx.lineWidth = Math.max(1.5, TS * .035); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + nx) / 2, Math.max(hy, ny) + TS * .22, nx, ny); ctx.stroke();
    ctx.fillStyle = '#e74c3c'; ctx.beginPath(); ctx.arc(nx, ny, Math.max(2, TS * .05), 0, 7); ctx.fill(); ctx.restore();
  }
  ctx.save(); ctx.translate(px, py - h);
  if (q.view === 'side' && q.flip !== PET_FACE_L.has(q.id)) ctx.scale(-1, 1);
  petDraw(ctx, (group * 4 + fr) * C, meta.row * C, C, C, -sw / 2, -sh + size * .03, sw, sh);
  ctx.restore();
  if (plv >= 10) { ctx.save(); ctx.font = `${Math.round(TS * .28)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('👑', px, py - h - sh - TS * .04); ctx.restore(); }
  if (ow?.pn || plv >= 2) sign(`${plv >= 10 ? '👑 ' : ''}${ow?.pn ? ow.pn + ' ' : ''}Lv.${plv}`, px, py - h - sh - TS * (plv >= 10 ? .28 : .08), { size: TS * .15, bg: plv >= 10 ? 'rgba(254,243,199,.95)' : 'rgba(255,248,230,.9)', color: plv >= 10 ? '#92400e' : '#6b3d1e' });
}
// legendary pets (rarity 5) shimmer: a soft halo and four-point stars drifting around them
function petGlow(cx, cy, size, t) {
  ctx.save();
  const hue = (t / 12) % 360, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * .75);
  g.addColorStop(0, `hsla(${hue},100%,80%,.28)`); g.addColorStop(1, `hsla(${hue},100%,80%,0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, size * .75, 0, 7); ctx.fill();
  for (let i = 0; i < 6; i++) {
    const ph = (t / 1100 + i / 6) % 1, a = i * 2.4 + t / 2500, r = size * (.28 + .3 * ((i * 37) % 10) / 10), x = cx + Math.cos(a) * r, y = cy - ph * size * .6 + Math.sin(a) * r * .5, s = size * .09 * Math.sin(ph * Math.PI);
    ctx.fillStyle = `hsla(${(hue + i * 55) % 360},100%,${i % 2 ? 90 : 75}%,${Math.sin(ph * Math.PI)})`;
    ctx.beginPath(); ctx.moveTo(x, y - s * 2); ctx.quadraticCurveTo(x, y, x + s * 2, y); ctx.quadraticCurveTo(x, y, x, y + s * 2); ctx.quadraticCurveTo(x, y, x - s * 2, y); ctx.quadraticCurveTo(x, y, x, y - s * 2); ctx.fill();
  }
  ctx.restore();
}
// 💎 aura pets: a coloured glow ring on the ground, a soft halo around the body and sparks rising in the pet's own colour ('rainbow' cycles)
function petAura(px, py, h, sh, size, t, col, ring = 1) {   // ring: 0 = none (in the air)
  const rb = col === 'rainbow', hue = (t / 8) % 360, c = (a, l = 0) => rb ? `hsla(${(hue + l * 40) % 360},100%,70%,${a})` : col + Math.round(a * 255).toString(16).padStart(2, '0');
  const pulse = .85 + .15 * Math.sin(t / 300), cy = py - h - sh * .45;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  let g = ctx.createRadialGradient(px, cy, 0, px, cy, size * .8 * pulse);
  g.addColorStop(0, c(.5)); g.addColorStop(.6, c(.25)); g.addColorStop(1, c(0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, cy, size * .8 * pulse, 0, 7); ctx.fill();
  if (ring > .02) { ctx.strokeStyle = c(.9 * pulse * ring); ctx.lineWidth = Math.max(2, size * .06);
    ctx.beginPath(); ctx.ellipse(px, py, size * .42 * pulse, size * .14 * pulse, 0, 0, 7); ctx.stroke(); }
  for (let i = 0; i < 9; i++) {
    const ph = (t / 1400 + i / 7) % 1, a = i * 2.1, x = px + Math.cos(a + t / 900) * size * .38, y = py - ph * size * 1.1, s = size * .07 * Math.sin(ph * Math.PI);
    ctx.fillStyle = c(Math.min(1, Math.sin(ph * Math.PI) * 1.2), i); ctx.beginPath(); ctx.arc(x, y, Math.max(.8, s), 0, 7); ctx.fill();
  }
  ctx.restore();
}
// a pet's face for the shop / bag lists
// the drawn part of a pet's first frame (cells have empty margins that differ per animal), so every icon comes out the same size
const PET_BOX = new Map();
function petBox(row) {
  let b = PET_BOX.get(row); if (b) return b;
  const C = PET_AT.cell; b = [0, 0, C, C];
  try {
    const t = document.createElement('canvas'); t.width = t.height = C; const g = t.getContext('2d'); petDraw(g, 0, row * C, C, C, 0, 0, C, C);
    const d = g.getImageData(0, 0, C, C).data; let x0 = C, y0 = C, x1 = -1, y1 = -1;
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) if (d[(y * C + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 >= x0) b = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  } catch { }
  PET_BOX.set(row, b); return b;
}
function drawPetIcon(c, id) {
  if (!PET_AT || !petGet()) return c.isConnected && setTimeout(() => drawPetIcon(c, id), 300);   // pets.webp loads on first use (hatch pop-up may come first)
  const meta = PET_AT.pets[id]; if (!meta) return; const g = c.getContext('2d'), C = PET_AT.cell, [bx, by, bw, bh] = petBox(meta.row);
  g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = true;
  const k = Math.min(c.width * .72 / bw, c.height * .72 / bh);
  petDraw(g, bx, meta.row * C + by, bw, bh, (c.width - bw * k) / 2, c.height - bh * k - c.height * .08, bw * k, bh * k);
}
const SKIN = ['#f3cfa6', '#e2b084', '#c98f60', '#8f5c3c'], HAIR = ['#2b1d14', '#5a3a22', '#b8692a', '#e5c15a', '#1c1c30', '#6d3b8f', '#c9473f', '#ececec'];
