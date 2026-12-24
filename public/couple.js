'use strict';
// 🏆 weekly auction, person check, house contest, away-from-keyboard check (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// 🏆 weekly auction: one-of-a-kind furniture, bid in baht (money is held while you lead, handed back if outbid)
let AUC = null;
function aucWHtml() {
  const A = AUC; if (!A) return '<h2>🏆 ประมูลประจำสัปดาห์</h2><div class="sub">กำลังโหลด...</div>';
  if (!A.lot) return '<h2>🏆 ประมูลประจำสัปดาห์</h2><div class="sub">ของประมูลชุดนี้ขายหมดแล้ว รอชุดใหม่นะ</div>';
  const end = new Date(A.ends).toLocaleString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return `<h2>🏆 ประมูลประจำสัปดาห์</h2><div class="sub">ของชิ้นนี้มี<b>ชิ้นเดียวในเมือง</b> เรืองแสง ✨ · ปิดประมูล ${end} · เงินถูกหักตอนเสนอราคา ถ้ามีคนแซงได้เงินคืนทันที</div>
    <div class="look fcard on" style="margin:8px auto;max-width:200px"><canvas data-spr="${A.spr}" width="96" height="80"></canvas><small>${esc(A.name)}</small><em>ความสบาย +${A.comfort}</em></div>
    <div class="sub">ราคาตอนนี้ <b>${A.bid ? money(A.bid) : 'ยังไม่มีคนเสนอ'}</b>${A.by ? ` โดย <b>${esc(A.by)}</b>${A.mine ? ' (คุณ)' : ''}` : ''}</div>
    ${A.mine ? '<div class="jobbox">👑 คุณนำการประมูลอยู่</div>' : `<div class="grid2"><input id="aucWAmt" type="number" inputmode="numeric" min="${A.min}" step="100" value="${A.min}">${B('🏆 เสนอราคา', { fn: 'aucWBid' }, 'primary', me.money < A.min)}</div><div class="sub">ขั้นต่ำ ${money(A.min)} · มีเงิน ${money(me.money)}</div>`}`;
}
// 🤖 person-check: a button at a random spot; tapping it with a real finger lets work go on
function hcShow(m) {
  document.getElementById('hcBox')?.remove();
  const d = document.createElement('div'); d.id = 'hcBox';
  d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(20,10,30,.55);touch-action:none';
  d.innerHTML = `<div style="position:absolute;left:50%;top:10%;transform:translateX(-50%);color:#fff;font-weight:bold;text-align:center;font-size:15px;text-shadow:0 2px 3px #000">🤖 ป้องกันโปรแกรมช่วยเล่น<br>แตะปุ่มด้านล่างเพื่อยืนยันว่าเป็นคนจริง${m.sec ? ` (${m.sec} วิ)` : ''}</div>
    <button style="position:absolute;left:${(m.x * 100).toFixed(1)}%;top:${(m.y * 100).toFixed(1)}%;transform:translate(-50%,-50%);padding:14px 22px;border-radius:18px;border:3px solid #fff;background:#3ecf6a;color:#fff;font-size:18px;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,.4)">🙋 ฉันเป็นคนจริง</button>`;
  d.querySelector('button').onclick = e => { if (!e.isTrusted) return; send({ t: 'hc', tok: m.tok }); d.remove(); };
  document.body.appendChild(d);
}
// clicks and taps made by a script (not a finger) are dropped; the code's own .click() calls happen inside a real tap, so they pass
let lastReal = 0, untrSent = 0;
for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'keydown', 'keyup']) addEventListener(ev, e => { if (e.isTrusted) lastReal = Date.now(); }, { capture: true, passive: true });
for (const ev of ['click', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'keydown']) addEventListener(ev, e => {
  if (e.isTrusted || Date.now() - lastReal < 800) return;
  e.stopImmediatePropagation(); e.preventDefault?.();
  if (Date.now() - untrSent > 60000) { untrSent = Date.now(); send({ t: 'untr' }); }
}, { capture: true });
// 🏡 house contest: the ❤️ button shows while you stand in someone else's home or yard
let HOMES = null;
// World snapshots carry yard crops at index 10 and the owner ID at index 13.
const dryPlots = house => Object.values(house?.[10] || {}).filter(c => c?.[2] === 0).length;
// Owner-only history. Visitors can send one preset with their existing daily heart.
function homeBookHtml(H) {
  if (!H.book) return '';
  const en = window.LT_LANG === 'en';
  const compliments = en
    ? { heart: 'Loved your home', cozy: 'So cozy!', style: 'Love the decor!', garden: 'Beautiful garden!' }
    : { heart: 'ถูกใจบ้านนี้', cozy: 'บ้านอบอุ่นจัง', style: 'แต่งบ้านสวยมาก', garden: 'สวนสวยจัง' };
  const actions = H.host ? `<div class="homePraise"><b>❤️ ${en ? 'Send a heart with a compliment to' : 'ส่งหัวใจพร้อมคำชมให้'} ${esc(H.host.name)}</b>
    <small>${en ? 'Uses your daily like for this home.' : 'ใช้สิทธิ์ถูกใจบ้านนี้ของวันนี้'}</small>
    <div>${Object.entries(compliments).slice(1).map(([note, text]) => B(text, { t: 'homelike', host: H.host.id, note })).join('')}</div></div>` : '';
  const groups = [
    ['visits', en ? 'Guestbook' : 'สมุดเยี่ยม', '❤️'],
    ['neighbors', en ? 'Town friendships' : 'มิตรภาพกับชาวเมือง', '💞'],
    ['pets', en ? 'Pet milestones' : 'การเติบโตของคู่หู', '🐾']
  ];
  const levels = en ? ['Stranger', 'Acquaintance', 'Friend', 'Close friend', 'Like family', 'Special someone', 'Dearest friend']
    : ['คนแปลกหน้า', 'คนรู้จัก', 'เพื่อน', 'เพื่อนสนิท', 'เหมือนครอบครัว', 'คนพิเศษ', 'คนสำคัญที่สุด'];
  const sections = groups.map(([key, title, icon]) => {
    const entries = H.book[key];
    if (!entries?.length) return '';
    const rows = entries.map(e => {
      const text = key === 'visits' ? compliments[e.label] + (e.count > 1 ? ' ×' + e.count : '')
        : key === 'neighbors' ? tr(e.label) + ' · ' + levels[e.level] : e.label + ' · Lv.' + e.level;
      return `<li><time>${esc(e.day)}</time><span>${esc(text)}</span></li>`;
    }).join('');
    return `<strong>${icon} ${title}</strong><ul>${rows}</ul>`;
  }).join('');
  return `${actions}<details class="homeBook"><summary>📔 ${en ? 'My home memories' : 'ความทรงจำที่บ้านของฉัน'}</summary>
    <p>${en ? 'Only you can see these entries. The latest six per category are saved.' : 'คุณเห็นบันทึกนี้คนเดียว เก็บ 6 รายการล่าสุดต่อหมวด'}</p>
    ${sections || (en ? 'Collect hearts from guests, grow closer to locals or level up a pet to start your collection.' : 'รับหัวใจจากผู้มาเยือน เพิ่มระดับมิตรภาพกับชาวเมือง หรือเลื่อนระดับคู่หูเพื่อเริ่มบันทึก')}
    <div class="homeLinks">${B(en ? 'Meet locals' : 'พบชาวเมือง', { fn: 'openFolks' })}${B(en ? 'Care for pets' : 'ดูแลคู่หู', { fn: 'openPets' })}</div></details>`;
}
function homesPanel() {
  const H = HOMES; if (!H) return '<h2>🏡 บ้านสวย</h2><div class="sub">กำลังโหลด...</div>';
  const pz = H.prizes.map((p, i) => `${['🥇', '🥈', '🥉'][i]} ${money(p.money)} + 💎x${p.gshard}`).join(' · ');
  const gardens = new Map();
  if (!me.guest && me.waterLeft !== 0) {
    for (const house of wd?.houses || []) if (house?.[13]) gardens.set(house[13], dryPlots(house));
  }
  const open = H.open.length ? H.open.map(o => `<div class="item"><div class="em">🏠</div><div class="nm"><b>${esc(o.n)}</b><small>❤️ ${o.h} สัปดาห์นี้ · ความสบาย ${o.c}</small>${!o.me && gardens.get(o.id) ? `<small>${tr('💧 ต้องการน้ำ')} ×${gardens.get(o.id)}</small>` : ''}</div>${o.me ? '<small>บ้านฉัน</small>' : B('ไปเยี่ยม', { fn: 'homeVisit', id: o.id }, 'primary')}</div>`).join('') : '<div class="sub">ตอนนี้ยังไม่มีบ้านเปิดอยู่</div>';
  const top = H.board.length ? H.board.map((x, i) => `<div class="item"><div class="em">${['🥇', '🥈', '🥉'][i] || i + 1}</div><div class="nm"><b>${esc(x.n)}</b></div><small>❤️ ${x.hearts}</small></div>`).join('') : '<div class="sub">ยังไม่มีใครได้หัวใจสัปดาห์นี้</div>';
  return `<h2>🏡 ประกวดบ้านสวย</h2><div class="sub">เข้าไปเยี่ยมบ้านคนอื่นแล้วกด ❤️ ได้บ้านละ 1 ครั้งต่อวัน (ไอดีอายุ 3 วันขึ้นไปถึงนับคะแนน) · รีเซ็ตทุกวันจันทร์ · รางวัล ${pz} · อันดับ 1 ได้ฉายา 🏡 บ้านสวยที่สุดในเมือง 7 วัน · บ้านคุณสัปดาห์นี้ ❤️ ${H.mine}</div>
    ${homeBookHtml(H)}
    <div class="secT">🏆 อันดับสัปดาห์นี้</div><div class="list">${top}</div><div class="secT" style="margin-top:10px">🏠 บ้านที่เปิดอยู่ตอนนี้</div><div class="list">${open}</div>`;
}
let homeActionUntil = 0;
function updateHomeActions(i) {
  const water = $('#hWaterBtn'), meal = $('#hDineBtn');
  const dry = dryPlots(wd.houses[i]);
  const wait = performance.now() < homeActionUntil;
  const done = me.dinedAt === i;
  water.disabled = wait || !dry || me.waterLeft === 0;
  meal.disabled = wait || done;
  const label = me.waterLeft === 0 ? tr('💧 วันนี้ช่วยครบแล้ว') : dry
    ? tr('💧 รดน้ำสวนเพื่อน') + ' ×' + dry : tr('💧 ไม่มีแปลงแห้ง');
  if (water.textContent !== label) water.textContent = label;
  const mealLabel = tr(done ? '🍽️ วันนี้กินแล้ว' : '🍽️ กินข้าวบ้านเพื่อน');
  if (meal.textContent !== mealLabel) meal.textContent = mealLabel;
}
const homeHere = () => { const A = me && areaOf(me.x, me.y); if (!A) return null; const y = /^yard(\d+)$/.exec(A.id || ''); return y ? +y[1] : A.house ?? null; };
setInterval(() => {
  const i = homeHere(), host = i != null && wd?.houses?.[i]?.[0];
  const vis = !!host && i !== me?.house;
  $('#likeBtn')?.classList.toggle('hidden', !vis);
  let sb = $('#homeSocBar');
  if (!sb && $('#likeBtn')) {
    sb = document.createElement('div'); sb.id = 'homeSocBar'; sb.className = 'hidden';
    sb.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:25;display:flex;gap:6px;pointer-events:auto';
    sb.innerHTML = '<button type="button" id="hWaterBtn" style="padding:6px 11px;border-radius:999px;border:2px solid #3a8ad8;background:#e8f4ff;color:#154a80;font:700 12px Kodchasan,sans-serif;box-shadow:0 3px 8px rgba(0,0,0,.25);cursor:pointer">💧 รดน้ำสวนเพื่อน</button><button type="button" id="hDineBtn" style="padding:6px 11px;border-radius:999px;border:2px solid #d4892a;background:#fff4df;color:#6b3c08;font:700 12px Kodchasan,sans-serif;box-shadow:0 3px 8px rgba(0,0,0,.25);cursor:pointer">🍽️ กินข้าวบ้านเพื่อน</button>';
    document.body.appendChild(sb);
    for (const [id, op] of [['#hWaterBtn', 'water'], ['#hDineBtn', 'dine']]) {
      $(id).onclick = () => {
        if (performance.now() < homeActionUntil) return;
        homeActionUntil = performance.now() + 3000;
        $('#hWaterBtn').disabled = $('#hDineBtn').disabled = true;
        FX.play('click');
        send({ t: 'homeact', op });
      };
    }
  }
  sb?.classList.toggle('hidden', !vis || !!me?.guest);
  if (sb && vis && !me.guest) updateHomeActions(i);
}, 1000);
$('#likeBtn').onclick = () => { FX.play('click'); send({ t: 'homelike' }); };
$('#restBtn').onclick = () => { if (!me || me.down) return; FX.play('click'); send({ t: 'rest', on: me.pose !== 'rest' }); };
// running: toggle with the 🏃 button, or hold Shift on a keyboard
let running = false, shiftRun = false, runSetT = 0;
const canRun = () => !!me && me.energy > G.run.minEnergy && !me.down;
function setRun(on) { if (on && wwIsWolf()) on = false; if (on && !canRun()) { if (me) toast('เหนื่อยเกินไป วิ่งไม่ไหว พักหรือกินอะไรก่อน', '🥵', false); on = false; } if (on === running) return; running = on; runSetT = performance.now(); send({ t: 'run', on }); $('#actBtn').classList.toggle('run', on); $('#runBtn').classList.toggle('on', on); }
$('#runBtn').onclick = () => { FX.play('click'); setRun(!running); };
$('#bagBtn').onclick = () => { FX.play('click'); panel?.kind === 'bag' ? closePanel() : openPanel({ kind: 'bag' }); };
$('#begBtn').onclick = () => { if (!me || me.down) return; FX.play('click'); send({ t: 'beg', on: me.pose !== 'beg' }); };
$('#talkBtn').onclick = () => talk();
$('#updBtn').onclick = () => location.reload();
$('#updLater').onclick = () => { $('#updBar').classList.add('hidden'); window._updLater = 1; setTimeout(() => { window._updLater = 0; $('#updBar').classList.remove('hidden'); }, 15 * 60e3); };   // ⏰ later: ask again in 15 minutes
// emoji over your head
// 😊 painted emotes (tools/cut_emotes.py -> assets/emotes.webp, 6 x 4 cells of 96px); the key is still an emoji so old messages / AI players keep working
const EMO_KEYS = ['😊', '😂', '😜', '😍', '😘', '☺️', '😢', '😭', '😱', '😵', '😠', '😡', '😴', '🤩', '🤔', '💡', '😅', '😎', '👍', '🙏', '👋', '✌️', '🫰', '👏'];
const EMO_ALIAS = { '😀': '😊', '💤': '😴', '❤️': '🫰', '🎉': '👏', '❓': '🤔', '🔥': '😡' };
const EMOJIS = EMO_KEYS;
const EMO_SHEET = new Image(); EMO_SHEET.src = 'assets/emotes.webp?v=1';
function drawEmo(e, x, y, sz) {   // a painted emote centred on x, y (falls back to the emoji when it has no picture)
  const i = EMO_KEYS.indexOf(EMO_ALIAS[e] || e);
  if (i >= 0 && EMO_SHEET.complete && EMO_SHEET.naturalWidth) { ctx.drawImage(EMO_SHEET, (i % 6) * 96, (i / 6 | 0) * 96, 96, 96, x - sz / 2, y - sz / 2, sz, sz); return; }
  ctx.font = `${Math.round(sz * .8)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y);
}
$('#emoPick').innerHTML = EMO_KEYS.map((e, i) => `<button data-e="${e}" aria-label="emote ${i + 1}"><i class="emoI" style="background-position:${(i % 6) * 20}% ${(i / 6 | 0) * 100 / 3}%"></i></button>`).join('');
$('#emoPick').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { send({ t: 'emo', e: b.dataset.e }); $('#emoPick').classList.add('hidden'); });
$('#emoBtn').onclick = () => { FX.play('click'); $('#emoPick').classList.toggle('hidden'); };
// the admin's announcement scrolls across the top now and then (nothing to show = no ticker)
const TICKER_DEFAULT = '';
let tickerAnn = '';
function setTicker(text) { text = String(text || '').replace(/^\s*(?:📢|📣)\s*/u, ''); if (text !== tickerAnn) showTicker.n = 0; tickerAnn = text; const t = [...tickerAnn]; $('#ticker').firstElementChild.textContent = tickerAnn ? (t.length > 40 ? t.slice(0, 38).join('') + '… แตะอ่าน' : tickerAnn) : TICKER_DEFAULT; }   // short: a long line was cut mid-sentence
$('#ticker').onclick = () => { if (tickerAnn) popup(`📢 ${esc(tickerAnn)}`, [['👌 โอเค', 'primary', () => { }]]); };
function showTicker() { const t = $('#ticker'); if (!G || !tickerAnn || (showTicker.n = (showTicker.n || 0) + 1) > 2) return; /* each announcement runs twice, then stays quiet */ t.classList.remove('hidden'); const sp = t.firstElementChild; sp.style.animation = 'none'; void sp.offsetWidth; sp.style.animation = ''; setTimeout(() => t.classList.add('hidden'), 16500); }
setTimeout(showTicker, 8000); setInterval(showTicker, 180000);
// away from the keyboard: no touch / key for 2 minutes = "ไม่อยู่"
let lastInput = performance.now(), afkSent = false;
const poke = () => { lastInput = performance.now(); if (afkSent) { afkSent = false; send({ t: 'afk', on: false }); } };
['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(e => addEventListener(e, poke, { passive: true, capture: true }));
setInterval(() => { if (G && me && !afkSent && performance.now() - lastInput > 120000) { afkSent = true; send({ t: 'afk', on: true }); } }, 5000);

