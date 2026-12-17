'use strict';
// 🎬 login promo video (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- login promo video: plays muted behind the login (full screen on phones, in a phone frame beside the form on desktop)
const promo = (() => {
  const login = $('#login'), v = $('#promoV'), snd = $('#promoSnd'), form = $('#loginForm'); if (!v) return { open() { form?.classList.add('open'); }, stop() { } };   // no video any more: still open the login form on a failed login
  const lite = (navigator.connection && navigator.connection.saveData) || matchMedia('(prefers-reduced-motion:reduce)').matches;
  let wantSound = false; try { wantSound = localStorage.getItem('lt_snd') === '1'; } catch { }
  const off = () => login.classList.remove('hasVid');
  const label = () => { snd.textContent = v.muted ? '🔇' : '🔊'; $('#sndHint')?.classList.toggle('hidden', !v.muted); };
  const EVBAN = Date.now() < Date.parse('2026-11-30T00:00:00+07:00') ? 'assets/lkbanner_tall.webp?v=1' : 'assets/ui/load_v.webp?v=2';   // 🏮 festival weeks: the event poster; otherwise the town picture (a still loads far faster than the video for a first visit)
  if (EVBAN) { v.removeAttribute('autoplay'); v.removeAttribute('poster'); v.style.display = 'none'; login.classList.add('posterOnly', 'evBan'); $('#promoPhone').style.background = `#0b1230 url(${EVBAN}) center/cover`; if (/login_town|load_v/.test(EVBAN)) { login.classList.add('townPic'); $('#promoPhone').insertAdjacentHTML('beforeend', '<div class="tpDepth" aria-hidden="true"><i class="ldCloud" style="top:3%;animation-delay:-6s;--s:.9"></i><i class="ldCloud" style="top:10%;animation-delay:-22s;--s:.7"></i><b></b></div><div class="ldLogo nl lgTown"><img src="assets/ui/logo.webp?v=1" alt="Lifetown"><div class="ldName">ชีวิตนี้เลือกได้</div></div>'); } snd.style.display = 'none'; $('#sndHint')?.classList.add('hidden'); }
  else if (lite) { v.removeAttribute('autoplay'); login.classList.add('posterOnly'); }
  else {
    v.src = 'assets/ui/login_promo.mp4?v=3'; v.addEventListener('error', off); v.play().catch(() => { });
    v.addEventListener('playing', () => login.classList.add('vidOn'), { once: true });
  }
  snd.onclick = e => { e.stopPropagation(); v.muted = !v.muted; if (!v.muted) v.play().catch(() => { }); try { localStorage.setItem('lt_snd', v.muted ? '0' : '1'); } catch { } label(); };
  // browsers only allow sound after a tap: if the player liked sound last time, turn it on at their first tap
  if (wantSound) login.addEventListener('pointerdown', () => { v.muted = false; v.play().catch(() => { }); label(); }, { once: true });
  if (!EVBAN) label();
  // phone: the form is a bottom dock, closed to a single big button until tapped (a saved account just plays on)
  const saved = !!(creds && creds.name && (creds.pin || creds.tok)), start = $('#startBtn');
  const open = () => { form.classList.add('open'); setTimeout(() => $(saved && $('#inName').value ? '#inPin' : '#inName').focus(), 120); };
  if (saved) { start.innerHTML = `<b>แตะเพื่อเล่น</b><small>${esc(creds.name)}</small>`; login.classList.add('saved'); }   // phone: a returning player just taps the poster
  start.onclick = () => { if (saved && !form.classList.contains('open')) { loginBusy(true); creds = { name: creds.name, pin: creds.pin, tok: creds.tok }; wantLogin = true; connect(); } else open(); };
  $('#otherAcct').onclick = () => { $('#inName').value = ''; $('#inPin').value = ''; open(); };
  $('#promoPhone').onclick = () => { if (matchMedia('(max-width:860px)').matches) { if (saved && !form.classList.contains('open')) start.onclick(); return; } $('#inName').focus(); };   // desktop: the "enter the city" button in the video focuses the form
  return { open, stop() { v.pause(); v.removeAttribute('src'); v.load(); } };
})();
// back from Google's sign-in page (redirect mode): the server put the credential in the address fragment
let gPendLink = null;
{
  const mm = location.hash.match(/gcred=([\w.-]+)/), ge = location.hash.match(/gerr=(\w+)/);
  if (mm || ge) history.replaceState(null, '', location.pathname + location.search);
  let link = false; try { link = sessionStorage.getItem('lt_glink') === '1'; sessionStorage.removeItem('lt_glink'); } catch { }
  if (ge) setTimeout(() => { $('#loginErr').textContent = 'เข้าสู่ระบบด้วย Google ไม่สำเร็จ ลองใหม่อีกครั้ง'; promo.open(); }, 0);
  else if (mm && link) { gPendLink = mm[1]; if (creds && creds.name && (creds.pin || creds.tok)) setTimeout(() => { loginBusy(true); wantLogin = true; connect(); }, 0); }   // linking: log back in, then link
  else if (mm) setTimeout(() => { creds = { google: mm[1] }; $('#loginErr').textContent = ''; loginBusy(true); wantLogin = true; connect(); }, 0);
  else if (creds && creds.name && (creds.tok || creds.pin)) setTimeout(() => { loginBusy(true); wantLogin = true; connect(); }, 120);
}
