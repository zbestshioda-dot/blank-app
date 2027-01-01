'use strict';
// 🎮 which game? The banners on the login page (own script; the class `pick` on #login is set in index.html before the first paint).
// Lifetown = the login box as always. Last life (ngiap/) = zombie survival played alone, its own page at /ngiap/town.html (server/ngiap.js); it took the place of บางระจัน on 30 Dec (that page stays at /bangrachan/). LifeTown Origins (origins/) is not open yet: a tap says so.
// ฤกษ์ดี (rerkdee/) = not a game, the owner's fortune website, its own page at /rerkdee/ (server/rerkdee.js).
// A shared /?pick=1 link opens the picker for returning players too.
(() => {
  const login = document.getElementById('login'), box = document.getElementById('lgPick'), back = document.getElementById('pickBtn'); if (!box) return;
  const show = on => { login.classList.toggle('pick', on); login.scrollTop = 0; dispatchEvent(new Event('resize')); };   // (the box, the people and the cat find their places again)
  const en = () => { try { return localStorage.getItem('lt_lang') === 'en'; } catch { return false; } };   // (lang.js comes later)
  let ready = false, kept = null, word = '';
  const enter = () => { show(false); if (matchMedia('(pointer:fine)').matches && !login.classList.contains('fresh')) document.getElementById('inName').focus(); };
  box.querySelector('[data-game=town]').onclick = e => {
    if (ready) return enter(); if (kept) return;
    window.lgKept = 1; kept = e.currentTarget; const t = kept.querySelector('.lpT'); word = t.textContent; t.textContent = en() ? 'Loading...' : 'กำลังโหลด...'; kept.classList.add('wait');
  };
  box.querySelector('[data-game=lastlife]').onclick = () => { location.href = '/ngiap/town.html'; };
  box.querySelector('[data-game=rerkdee]').onclick = () => { location.href = '/rerkdee/'; };
  box.querySelector('[data-game=origins]').onclick = e => { const b = e.currentTarget; box.classList.add('soon'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); };
  back.onclick = () => show(true);
  // This file comes before game.js (1.3 MB): the banners answer from the first moment (2 Jan: taps on "เข้าเล่น" were lost for 3–4 s on a phone).
  // While game.js is still on its way the login box has no look yet: the tap is kept, the button says so, and the box opens by itself (lgReady, called in index.html).
  window.lgReady = () => { ready = true; if (!kept) return; kept.classList.remove('wait'); kept.querySelector('.lpT').textContent = word; kept = null; enter(); };
})();
