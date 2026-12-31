'use strict';
// 🔑 login + sign-up form, help form (part of game.js, split out of ads.js 22 Dec: the server puts it back in place, see server/static.js)
// One box, two tabs: form[data-mode] says which rows show (css/loginform.css). #loginErr always keeps one line of room:
// the rule for the field being typed in, or what went wrong + one button that puts it right.
let authMode = 'login';
const lgForm = $('#loginForm');
const LG_FIX = { noid: ['สมัครด้วย ID นี้', () => { setAuthMode('register'); $('#inPin2').focus(); }], taken: ['ของฉันเอง', () => { setAuthMode('login'); $('#inPin').focus(); }],   // (what was typed stays)
  pin: ['ลืม PIN?', () => { $('#lhBtn').onclick(); $('#lhId').value = $('#inName').value.trim(); }] };
function lgErr(text, why) {   // why comes from the server: no such ID / someone has it / wrong PIN
  const e = $('#loginErr'), fix = text && LG_FIX[why];
  e.classList.remove('tip'); e.innerHTML = text ? `<span>${esc(text)}</span>${fix ? `<button type="button">${fix[0]}</button>` : ''}` : '';
  if (fix) e.lastChild.onclick = fix[1];
}
const lgTip = t => { const e = $('#loginErr'); if (!e.classList.contains('tip') && e.textContent) return; e.textContent = t; e.classList.toggle('tip', !!t); };   // (never over an error)
const lgOk = { inName: v => /^[A-Za-z0-9_.-]{2,16}$/.test(v), inPin: v => /^\d{4,8}$/.test(v), inPin2: v => /^\d{4,8}$/.test(v) && v === $('#inPin').value.trim() };
const lgMarks = () => ['inName', 'inPin2'].forEach(id => $('#' + id).closest('.fld').classList.toggle('ok', lgOk[id]($('#' + id).value.trim())));   // ticks on the sign-up tab: a good ID, both PINs the same
const lgGo = () => authMode === 'register' ? 'สมัครสมาชิก' : LT_LANG === 'en' ? 'Log in' : 'เข้าเมือง';
function setAuthMode(m) {
  authMode = m === 'register' ? 'register' : 'login'; const reg = authMode === 'register';
  lgForm.dataset.mode = authMode;
  document.querySelectorAll('#authTabs button').forEach(b => b.classList.toggle('on', b.dataset.auth === authMode));
  $('#loginGo').firstElementChild.textContent = lgGo();
  $('#gFace span').textContent = reg ? 'สมัครด้วย Google' : 'เข้าสู่ระบบด้วย Google';   // (a Google account nobody linked yet makes a new character: googleLogin in server/index.js)
  $('#inName').placeholder = reg ? 'ตั้ง ID ภาษาอังกฤษ' : 'ID ของคุณ'; $('#inPin').placeholder = reg ? 'ตั้ง PIN' : 'PIN 4-8 หลัก';
  lgErr(''); lgMarks();
}
document.querySelectorAll('#authTabs button').forEach(b => b.onclick = () => setAuthMode(b.dataset.auth));
if (LT_LANG === 'en') setAuthMode('login');
const LG_TIPS = { inName: 'ID 2–16 ตัว: A–Z, 0–9 และ _ - .', inPin: 'PIN เป็นตัวเลข 4–8 ตัว จำไว้ใช้เข้าเกม', inPin2: 'พิมพ์ PIN เดิมอีกครั้ง' };
for (const id of Object.keys(LG_TIPS)) {
  const i = $('#' + id);
  const tip = () => { if (authMode === 'register') lgTip(lgOk[id](i.value.trim()) ? '' : LG_TIPS[id]); };   // (a field that is right already needs no rule)
  i.addEventListener('focus', tip); i.addEventListener('blur', () => lgTip(''));
  i.addEventListener('input', () => {   // typing clears the last error
    const thai = id === 'inName' && /[^\x20-\x7e]/.test(i.value), gap = id === 'inName' && /\s/.test(i.value);
    lgErr(thai ? authMode === 'register' ? 'ID ใช้ได้แค่ภาษาอังกฤษกับตัวเลข' : 'ID เป็นภาษาอังกฤษ (ID ไทยรุ่นเก่ายังเข้าได้)' : gap ? 'ID ห้ามมีเว้นวรรค' : '');
    tip(); lgMarks();
  });
}
$('#regAgree').onchange = () => lgErr('');
lgForm.onsubmit = e => {
  e.preventDefault();
  const nm = $('#inName').value.trim(), pn = $('#inPin').value.trim(), no = (t, id) => { lgErr(t); $(id).focus(); };
  if (nm.length < 2) return no('กรอก ID อย่างน้อย 2 ตัวก่อนครับ', '#inName');
  if (!lgOk.inPin(pn)) return no('PIN ต้องเป็นตัวเลข 4–8 หลัก (0-9)', '#inPin');
  if (authMode === 'register') {
    if ($('#inPin2').value.trim() !== pn) return no('PIN สองช่องไม่ตรงกัน', '#inPin2');
    if (!$('#regAgree').checked) return no('ติ๊กยอมรับข้อตกลงก่อนสมัครนะ', '#regAgree');
  }
  creds = { name: nm, pin: pn, mode: authMode };
  lgErr(''); loginBusy(true); wantLogin = true; connect();
};
// 🔄 the game on its side, from the first page (31 Dec): full screen + landscape, the same as ⚙️. Phones only; there while the phone stands up, or to go back
if ($('#rotBtn')) {
  const b = $('#rotBtn'), flat = matchMedia('(orientation:landscape)'), paint = () => { const on = !!document.fullscreenElement; b.textContent = tr(on && flat.matches ? 'แนวตั้ง' : 'แนวนอน'); b.classList.toggle('hidden', !matchMedia('(pointer:coarse)').matches || flat.matches && !on); };
  b.onclick = async () => {
    if (document.fullscreenElement && flat.matches) return screenMode('exit');
    await screenMode('landscape'); setTimeout(() => { if (flat.matches || $('#rotSay')) return; const s = document.createElement('div'); s.id = 'rotSay'; s.setAttribute('role', 'status'); s.textContent = tr('เครื่องนี้ต้องหมุนเอง ปิดล็อกการหมุนจอ แล้วหมุนเครื่องได้เลย'); $('#login').append(s); setTimeout(() => s.remove(), 6000); }, 700);   // (iPhone: no page may turn the screen; notices do not show on this page)
  }; flat.addEventListener('change', paint); document.addEventListener('fullscreenchange', paint); paint();
}
// 🆘 can't get in / forgot PIN: a small form on the login page that reaches the admins' bug list (server/loginhelp.js)
if ($('#lhBtn')) $('#lhBtn').onclick = () => {
  if ($('#lhBox')) return;
  const w = document.createElement('div'); w.id = 'lhBox';
  w.innerHTML = `<div class="lhCard box"><h3>ขอความช่วยเหลือ</h3>
    <div class="lhKinds authTabs"><button type="button" data-k="pin" class="on">ลืม PIN</button><button type="button" data-k="login">เข้าเกมไม่ได้</button></div>
    <small class="lhTip" id="lhTip"></small>
    <label class="fld"><i></i><input id="lhId" maxlength="16" placeholder="ID ของคุณ" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
    <label class="fld lhC"><i></i><input id="lhContact" maxlength="80" placeholder="LINE / เฟซ / อีเมล"></label>
    <textarea id="lhText" maxlength="500" rows="3"></textarea>
    <div id="lhErr"></div>
    <a class="lhFb" href="https://www.facebook.com/share/g/197qjw65nT/" target="_blank" rel="noopener">หรือทักทีมงานในกลุ่ม Facebook</a>
    <div class="rowf"><button type="button" id="lhX" style="flex:1">ปิด</button><button type="button" class="primary" id="lhGo" style="flex:2">ส่งให้ทีมงาน</button></div></div>`;
  $('#login').appendChild(w);
  const tips = { pin: 'ถ้าเคยผูก Google ไว้ กดปุ่ม Google เข้าเกมได้เลย ถ้าไม่ได้ผูก ทีมงานจะตั้ง PIN ใหม่ให้แล้วติดต่อกลับ', login: 'ลองรีเฟรชหน้าเว็บหรือเปลี่ยนเน็ตก่อน ถ้ายังเข้าไม่ได้ เล่าอาการให้ทีมงานฟัง' };
  const say = { pin: '(ไม่ใส่ก็ได้) ชื่อตัวละคร อาชีพ หรือเลเวลที่จำได้', login: 'เล่าอาการ เช่น กดเข้าเมืองแล้วค้าง, ขึ้นข้อความอะไร' };
  let kind = 'pin'; const setK = k => { kind = k; $('#lhText').placeholder = say[k]; w.querySelectorAll('.lhKinds button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); $('#lhTip').textContent = tips[k]; };
  w.querySelectorAll('.lhKinds button').forEach(b => b.onclick = () => setK(b.dataset.k)); setK('pin');
  $('#lhId').value = ($('#inName')?.value || '').trim();
  $('#lhX').onclick = () => w.remove(); w.onclick = e => { if (e.target === w) w.remove(); };
  $('#lhGo').onclick = async () => {
    const go = $('#lhGo'); if (go.disabled) return; go.disabled = true; $('#lhErr').textContent = '';
    try {
      const r = await fetch('api/loginhelp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, dev: DEVID, id: $('#lhId').value, contact: $('#lhContact').value, text: $('#lhText').value }) });
      const j = await r.json().catch(() => ({}));
      if (!w.isConnected) return;
      if (!r.ok) { $('#lhErr').textContent = j.err || 'ส่งไม่สำเร็จ ลองใหม่อีกครั้ง'; go.disabled = false; return; }
      w.querySelector('.lhCard').innerHTML = '<i class="lhOk"></i><h3>ส่งแล้ว</h3><p>ทีมงานจะติดต่อกลับทางช่องทางที่ให้ไว้ เร็วๆ นี้</p><button type="button" class="primary" id="lhX2">ตกลง</button>';
      $('#lhX2').onclick = () => w.remove();
    } catch { if (!w.isConnected) return; $('#lhErr').textContent = 'ส่งไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองใหม่'; go.disabled = false; }
  };
};
$('#guestBtn').onclick = () => { creds = { quick: 1 };   // 🎮 play now: a real character, bound to an ID + PIN / Google later in ⚙️
  lgErr(''); loginBusy(true); wantLogin = true; connect(); };
function guestBar(on) {
  let b = $('#guestBar'); if (!on) { b?.remove(); return; }
  if (!b) {
    b = document.createElement('div'); b.id = 'guestBar';
    b.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 14px);transform:translateX(-50%);z-index:55;display:flex;align-items:center;gap:8px;background:rgba(42,26,14,.92);color:#fff3d6;border:2px solid #ffc94d;border-radius:999px;padding:6px 8px 6px 14px;font:700 13px Kodchasan,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.45);white-space:nowrap';
    b.innerHTML = '<span>👀 โหมดชมเมือง</span><button type="button" style="background:#ffc94d;color:#3a2410;border:0;border-radius:999px;padding:4px 12px;font:700 13px Kodchasan,sans-serif;cursor:pointer">🚪 สมัคร / เข้าเล่นจริง</button>';
    b.querySelector('button').onclick = () => { wantLogin = false; creds = null; try { ws?.close(); } catch { } G = null; me = null; guestBar(false); $('#login').classList.remove('hidden'); loginBusy(false); };
    document.body.appendChild(b);
  }
}
['#pinEye', '#pin2Eye'].forEach((b, _, all) => $(b).onclick = () => {   // one eye shows / hides both PIN fields
  const show = $('#inPin').type === 'password'; for (const f of ['#inPin', '#inPin2']) $(f).type = show ? 'text' : 'password'; all.forEach(x => $(x).classList.toggle('off', !show)); });
if (!TOUCH_UI && !$('#inName').value && !$('#login').classList.contains('fresh')) setTimeout(() => $('#inName').focus(), 300);   // (a keyboard at hand and an account to type in)
