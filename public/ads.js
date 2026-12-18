'use strict';
// 💰 AdSense H5 game ads (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- 💰 Google AdSense H5 Games Ads: off unless the server sends G.ads (the owner sets the Fly secret ADSENSE_CLIENT)
// Rewarded: the player opens it from the phone, sees the reward first and chooses to watch. Full screen: only between places
// (going into the temple or the park), never in the first 3 minutes, at most once every 6 minutes.
const ADS = { ready: false, lastFull: 0, t0: 0 };
function adsInit() {
  if (ADS.ready || !G?.ads?.client) return; ADS.ready = true; ADS.t0 = Date.now();
  window.adsbygoogle = window.adsbygoogle || []; window.adBreak = window.adConfig = o => window.adsbygoogle.push(o);
  if (document.querySelector('script[src*="adsbygoogle.js"]')) { adConfig({ preloadAdBreaks: 'on', sound: 'on' }); return; }   // the server already put it in the page head
  const sc = document.createElement('script'); sc.async = true; sc.crossOrigin = 'anonymous';
  sc.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(G.ads.client);
  sc.setAttribute('data-ad-client', G.ads.client); sc.setAttribute('data-ad-frequency-hint', '360s'); if (G.ads.test) sc.setAttribute('data-adbreak-test', 'on');
  document.head.appendChild(sc);
  adConfig({ preloadAdBreaks: 'on', sound: 'on' });
}
const adPause = () => { try { FX.ctx()?.suspend(); } catch { } }, adResume = () => { try { FX.ctx()?.resume(); } catch { } };
function adReward() {
  if (!G?.ads || !window.adBreak) return toast('ยังไม่เปิดระบบโฆษณา', '🎁', false);
  if (!(me?.adLeft > 0)) return toast(`วันนี้ดูโฆษณารับรางวัลครบ ${G.ads.daily} ครั้งแล้ว พรุ่งนี้มาใหม่นะ`, '🎁', false);
  let asked = false;
  adBreak({ type: 'reward', name: 'reward_gems', beforeAd: () => { adPause(); send({ t: 'adstart' }); }, afterAd: adResume,
    beforeReward: showAdFn => { asked = true; popup(`🎁 <b>ดูโฆษณาสั้นๆ จนจบ</b> รับ 💎${G.ads.gems} และพลังงาน +${G.ads.energy}<br><small>วันนี้เหลือ ${me.adLeft}/${G.ads.daily} ครั้ง · ปิดก่อนจบจะไม่ได้รางวัล</small>`, [['▶️ ดูโฆษณา', 'good', () => showAdFn()], ['ไม่ดู', '', () => { }]], 30000); },
    adDismissed: () => toast('ปิดโฆษณาก่อนจบ เลยยังไม่ได้รางวัลนะ', '🎁', false),
    adViewed: () => send({ t: 'adreward' }),
    adBreakDone: () => { if (!asked) toast('ตอนนี้ยังไม่มีโฆษณาให้ดู ลองใหม่อีกสักพักนะ', '🎁', false); } });
  closePanel();
}
function adFull(name) {
  if (!G?.ads || !ADS.ready || !window.adBreak || Date.now() - ADS.t0 < 180000 || Date.now() - ADS.lastFull < 360000) return;
  ADS.lastFull = Date.now();
  adBreak({ type: 'next', name, beforeAd: adPause, afterAd: adResume });
}
function loginBusy(on) {
  if (on) loadScr(true); else if (!G) loadScr(false);
  const b = $('#loginGo'), c = $('#createOk'); clearTimeout(busyT);
  b.disabled = c.disabled = !!on; b.classList.toggle('busy', !!on);
  b.firstElementChild.textContent = on ? 'กำลังกลับบ้าน...' : (typeof authMode !== 'undefined' && authMode === 'register' ? 'สมัครสมาชิก' : 'กลับบ้าน');
  if (on) busyT = setTimeout(() => loginBusy(false), 9000);
}
function loginShake() { const f = $('#createBox').classList.contains('hidden') ? $('#loginForm') : $('#createBox'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
// 🔑 Google sign-in (only when the server has a Google client ID): log in with a Google account linked in the settings
let gMode = 'login', gReady = null;
function gLoad(gid) {
  if (gReady || !gid) return gReady;
  return gReady = new Promise(ok => { const sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
    // redirect mode: the account picker opens in this same tab and Google posts back to /gauth (a popup on phones closed onto another tab)
    sc.onload = () => { try { google.accounts.id.initialize({ client_id: gid, ux_mode: 'redirect', login_uri: location.origin + '/gauth', callback: r => gGot(r.credential) }); ok(true); } catch { ok(false); } }; sc.onerror = () => ok(false); document.head.appendChild(sc); });
}
function gGot(cred) {
  if (!cred) return;
  if (gMode === 'link') { send({ t: 'glink', google: cred }); mgClose(); return; }
  creds = { google: cred }; $('#loginErr').textContent = ''; loginBusy(true); wantLogin = true; connect();
}
function gButton(el, w) { try { google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'th', width: Math.min(300, w || 280) }); } catch { } }
let TTS_ON = 0, ttsAu = null; const TTS_AGE = { rancher: 'o', undertaker: 'o', monk: 'o', beggar: 'o', teacher: 'o', templeboy: 'y' };   // voice age: o = old, y = young
// 🔊 who speaks with which voice: every named NPC gets its own slot in a voice pool, in a fixed order (shop staff first, so their
// saved clips keep their voice); women/girls past the pool's end or old/young sound different by playback pitch (free: same clip).
const TTS_LEN = { m: 10, f: 8, mo: 4, my: 2 };   // = TTS_POOL sizes in server/index.js
const ttsAge = (nm, kid) => kid || /^(น้อง|เด็ก)/.test(nm) ? 'y' : /^(ลุง|ตา|ยาย|ป้า|หลวง|แม่หมอ|ผอ\.|อาจารย์ใหญ่|คุณยาย|คุณตา)/.test(nm) ? 'o' : '';
const TTS_PITCH = { monk: .86 };   // 🔊 lower + slower = older (playback pitch, same saved clip)
const ttsGrp = (g, age) => g === 'f' ? 'f' : 'm' + age;
const ttsRate = (g, age, wrap) => (g === 'f' ? (age === 'o' ? .9 : age === 'y' ? 1.12 : 1) : 1) * (1 + .07 * wrap);
let TTS_REG = null;
function ttsVoice(who, name) {   // → { g, c, n, r }
  if (!TTS_REG) {
    TTS_REG = new Map(); const cnt = {}, byName = new Map();   // the same person at two counters keeps one voice
    const add = (id, g, age, c, nm) => { const old = byName.get(nm); if (old) return TTS_REG.set(id, old); const grp = ttsGrp(g, age), i = cnt[grp] = (cnt[grp] ?? -1) + 1, v = { g: grp, c, n: i % 100, r: ttsRate(g, age, Math.floor(i / TTS_LEN[grp])) * (TTS_PITCH[c] || 1) }; TTS_REG.set(id, v); byName.set(nm, v); };
    for (const k of Object.keys(STAFF_DEF)) add('staff_' + k, STAFF_DEF[k].g || 'm', TTS_AGE[k] || '', k, STAFF_DEF[k].short);
    for (const d of KEEPERS) add('keep_' + d.st, d.g || 'm', ttsAge(d.short), d.st, d.short);
    add('guide', 'f', '', 'guide', 'พี่ฟ้า'); add('somchai', 'm', 'o', 'somchai', 'ลุงสมชาย');
  }
  const r = who && TTS_REG.get(who.id); if (r) return r;
  const nm = String(who?.short || who?.name || name || ''), g = who?.g === 'f' ? 'f' : 'm', age = ttsAge(nm, who?.kid);
  let h = 0; for (const ch of nm) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return { g: ttsGrp(g, age), c: '', n: h % 100, r: ttsRate(g, age, 0) };
}
fetch('api/gcfg').then(r => r.json()).then(j => { TTS_ON = j.tts; if (!j.gid) return; gLoad(j.gid).then(ok => { if (!ok) return; $('#gWrap').classList.remove('hidden'); gMode = 'login'; try { sessionStorage.removeItem('lt_glink'); } catch { } gButton($('#gBtn'), $('#gFace').clientWidth || $('#loginForm').clientWidth - 40); }); }).catch(() => { });
function gLinkOpen() {
  if (!G.gid) return toast('ยังไม่เปิดใช้การผูกบัญชี Google', '🔑', false);
  gLoad(G.gid).then(ok => {
    if (!ok) return toast('โหลดระบบ Google ไม่ได้ ลองใหม่อีกครั้ง', '🔑', false);
    gMode = 'link'; try { sessionStorage.setItem('lt_glink', '1'); } catch { } closePanel(); mgStop(); $('#mg').classList.remove('hidden');
    $('#mgBody').innerHTML = `<h2>🔑 ผูกบัญชี Google</h2><div class="sub" style="margin:8px 0 12px">กดปุ่มด้านล่างแล้วเลือกบัญชี Google ของคุณ · ครั้งหน้าที่หน้าเข้าเกม กด "ลงชื่อเข้าใช้ด้วย Google" ได้เลย ไม่ต้องจำ ID/PIN</div><div class="gLinkBtn" id="gLinkBtn"></div>`;
    gButton($('#gLinkBtn'), 300);
  });
}
let authMode = 'login';
function setAuthMode(m) {
  authMode = m === 'register' ? 'register' : 'login';
  document.querySelectorAll('#authTabs button').forEach(b => b.classList.toggle('on', b.dataset.auth === authMode));
  $('#pin2Wrap')?.classList.toggle('hidden', authMode !== 'register');
  $('#regAgreeWrap')?.classList.toggle('hidden', authMode !== 'register');
  $('#guestBtn')?.classList.toggle('hidden', authMode === 'register');   // play-now belongs to the login tab only
  const go = $('#loginGo'); if (go?.firstElementChild) go.firstElementChild.textContent = authMode === 'register' ? 'สมัครสมาชิก' : 'กลับบ้าน';
  $('#loginErr').textContent = '';
}
document.querySelectorAll('#authTabs button').forEach(b => b.onclick = () => setAuthMode(b.dataset.auth));
$('#loginForm').onsubmit = e => {
  e.preventDefault();
  const nm = $('#inName').value.trim(), pn = $('#inPin').value.trim();
  if (nm.length < 2) { $('#loginErr').textContent = 'กรอก ID อย่างน้อย 2 ตัวก่อนครับ'; $('#inName').focus(); return; }
  if (!/^\d{4,8}$/.test(pn)) { $('#loginErr').textContent = 'PIN ต้องเป็นตัวเลข 4–8 หลัก (0-9)'; $('#inPin').focus(); return; }
  if (authMode === 'register') {
    if ($('#inPin2') && $('#inPin2').value.trim() !== pn) { $('#loginErr').textContent = 'PIN ยืนยันไม่ตรงกัน กรุณากรอกให้เหมือนกัน'; $('#inPin2').focus(); return; }
    if ($('#regAgree') && !$('#regAgree').checked) { $('#loginErr').textContent = 'กรุณาติ๊กยอมรับข้อตกลงและนโยบายความเป็นส่วนตัวก่อนสมัคร'; return; }
  }
  creds = { name: nm, pin: pn, mode: authMode };
  $('#loginErr').textContent = '';
  loginBusy(true); wantLogin = true; connect();
};
// 🆘 can't get in / forgot PIN: a small form on the login page that reaches the admins' bug list (server/loginhelp.js)
if ($('#lhBtn')) $('#lhBtn').onclick = () => {
  if ($('#lhBox')) return;
  const w = document.createElement('div'); w.id = 'lhBox';
  w.innerHTML = `<div class="lhCard box"><h3>ขอความช่วยเหลือ</h3>
    <div class="lhKinds"><button type="button" data-k="pin" class="on">ลืม PIN</button><button type="button" data-k="login">เข้าเกมไม่ได้</button></div>
    <small class="lhTip" id="lhTip"></small>
    <label class="fld"><i></i><input id="lhId" maxlength="16" placeholder="ID ของคุณ" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
    <label class="fld lhC"><i></i><input id="lhContact" maxlength="80" placeholder="ติดต่อกลับทาง LINE / Facebook / อีเมล"></label>
    <textarea id="lhText" maxlength="500" rows="3" placeholder="เล่าอาการ เช่น กดเข้าเมืองแล้วค้าง, ขึ้นข้อความอะไร"></textarea>
    <div id="lhErr"></div>
    <a class="lhFb" href="https://www.facebook.com/share/g/197qjw65nT/" target="_blank" rel="noopener">หรือทักทีมงานในกลุ่ม Facebook</a>
    <div class="rowf"><button type="button" id="lhX" style="flex:1">ปิด</button><button type="button" class="primary" id="lhGo" style="flex:2">ส่งให้ทีมงาน</button></div></div>`;
  $('#login').appendChild(w);
  const tips = { pin: 'ถ้าเคยผูก Google ไว้ กดปุ่ม Google เข้าเกมได้เลย ถ้าไม่ได้ผูก ทีมงานจะตั้ง PIN ใหม่ให้แล้วติดต่อกลับ', login: 'ลองรีเฟรชหน้าเว็บหรือเปลี่ยนเน็ตก่อน ถ้ายังเข้าไม่ได้ เล่าอาการให้ทีมงานฟัง' };
  let kind = 'pin'; const setK = k => { kind = k; w.querySelectorAll('.lhKinds button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); $('#lhTip').textContent = tips[k]; };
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
      w.querySelector('.lhCard').innerHTML = '<h3>ส่งแล้ว</h3><p>ทีมงานจะติดต่อกลับทางช่องทางที่ให้ไว้ เร็วๆ นี้</p><button type="button" class="primary" id="lhX2">ตกลง</button>';
      $('#lhX2').onclick = () => w.remove();
    } catch { if (!w.isConnected) return; $('#lhErr').textContent = 'ส่งไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองใหม่'; go.disabled = false; }
  };
};
if ($('#guestBtn')) $('#guestBtn').onclick = () => { creds = { quick: 1 };   // 🎮 play now: a real character, bound to an ID + PIN / Google later in ⚙️
  $('#loginErr').textContent = ''; loginBusy(true); wantLogin = true; connect(); };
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
[['#pinEye', '#inPin'], ['#pin2Eye', '#inPin2']].forEach(([b, f]) => { const e = $(b); if (e) e.onclick = () => { const i = $(f), show = i.type === 'password'; i.type = show ? 'text' : 'password'; e.classList.toggle('off', !show); }; });
{ // one tip at a time under the button
  const tips = ['🎣 ตกปลาได้ทุกที่ที่มีน้ำ ปลาทองคำราคา 5,000 LC', '🩺 หมอรับเคส ICU: ปั๊มหัวใจ ผ่าตัด ให้ตรงจังหวะ', '🏠 บ้านฟรีในหมู่บ้านจัดสรร ปลูกผักในลานบ้านของตัวเองได้', '🛵 เป็นไรเดอร์ ส่งอาหารให้ผู้เล่นตัวจริง', '📈 เล่นการ์ดบริษัทที่ธนาคาร ซื้อถูก ขายแพง', '🤝 แลกของ คุยโทรศัพท์ กับเพื่อนในเมืองได้'];
  let k = Math.floor(Math.random() * tips.length); const el = $('#loginTip');
  const show = () => { el.classList.remove('in'); setTimeout(() => { el.textContent = '💡 ' + tips[k++ % tips.length]; el.classList.add('in'); }, 250); };
  show(); setInterval(() => { if (!$('#login').classList.contains('hidden')) show(); }, 5000);
}
if (!$('#inName').value) setTimeout(() => $('#inName').focus(), 300);

