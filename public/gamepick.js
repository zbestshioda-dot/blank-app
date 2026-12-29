'use strict';
// 🎮 which game? The banners on the login page (own script; the class `pick` on #login is set in index.html before the first paint).
// Lifetown = the login box as always. บางระจัน (bangrachan/) = a trial, its own page at /bangrachan/ (server/bangrachan.js). LifeTown Origins (origins/) is not open yet: a tap says so.
// ฤกษ์ดี (rerkdee/) = not a game, the owner's fortune website, its own page at /rerkdee/ (server/rerkdee.js).
// Nobody is asked who comes back with a saved login, from Google, from a payment or from a friend's invitation.
(() => {
  const login = document.getElementById('login'), box = document.getElementById('lgPick'), back = document.getElementById('pickBtn'); if (!box) return;
  const show = on => { login.classList.toggle('pick', on); login.scrollTop = 0; dispatchEvent(new Event('resize')); };   // (the box, the people and the cat find their places again)
  box.querySelector('[data-game=town]').onclick = () => { show(false); if (matchMedia('(pointer:fine)').matches && !login.classList.contains('fresh')) document.getElementById('inName').focus(); };
  box.querySelector('[data-game=bangrachan]').onclick = () => { location.href = '/bangrachan/'; };
  box.querySelector('[data-game=rerkdee]').onclick = () => { location.href = '/rerkdee/'; };
  box.querySelector('[data-game=origins]').onclick = e => { const b = e.currentTarget; box.classList.add('soon'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); };
  back.onclick = () => show(true);
})();
