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
  b.firstElementChild.textContent = on ? 'กำลังกลับบ้าน...' : lgGo();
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
  creds = { google: cred }; lgErr(''); loginBusy(true); wantLogin = true; connect();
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
fetch('api/gcfg').then(r => r.json()).then(j => { TTS_ON = j.tts; return j.gid && gLoad(j.gid); }).catch(() => 0).then(ok => {
  const w = $('#gWrap'); w.classList.remove('wait'); if (!ok) return w.classList.add('hidden');   // (its place is kept from the start, dimmed: nothing jumps when Google arrives)
  gMode = 'login'; try { sessionStorage.removeItem('lt_glink'); } catch { } gButton($('#gBtn'), $('#gFace').clientWidth || $('#loginForm').clientWidth - 40);
});
function gLinkOpen() {
  if (!G.gid) return toast('ยังไม่เปิดใช้การผูกบัญชี Google', '🔑', false);
  gLoad(G.gid).then(ok => {
    if (!ok) return toast('โหลดระบบ Google ไม่ได้ ลองใหม่อีกครั้ง', '🔑', false);
    gMode = 'link'; try { sessionStorage.setItem('lt_glink', '1'); } catch { } closePanel(); mgStop(); $('#mg').classList.remove('hidden');
    $('#mgBody').innerHTML = `<h2>🔑 ผูกบัญชี Google</h2><div class="sub" style="margin:8px 0 12px">กดปุ่มด้านล่างแล้วเลือกบัญชี Google ของคุณ · ครั้งหน้าที่หน้าเข้าเกม กด "ลงชื่อเข้าใช้ด้วย Google" ได้เลย ไม่ต้องจำ ID/PIN</div><div class="gLinkBtn" id="gLinkBtn"></div>`;
    gButton($('#gLinkBtn'), 300);
  });
}
