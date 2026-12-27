'use strict';
// 🎮 which game? The three banners on the login page (own script; the class `pick` on #login is set in index.html before the first paint).
// Lifetown = the login box as always. บางระจัน (bangrachan/) and LifeTown Origins (origins/) are not open yet: a tap says so.
// Nobody is asked who comes back with a saved login, from Google, from a payment or from a friend's invitation.
(() => {
  const login = document.getElementById('login'), box = document.getElementById('lgPick'), back = document.getElementById('pickBtn'); if (!box) return;
  const show = on => { login.classList.toggle('pick', on); login.scrollTop = 0; dispatchEvent(new Event('resize')); };   // (the box, the people and the cat find their places again)
  box.querySelector('[data-game=town]').onclick = () => { show(false); if (matchMedia('(pointer:fine)').matches && !login.classList.contains('fresh')) document.getElementById('inName').focus(); };
  for (const g of box.querySelectorAll('.lpG:not([data-game=town])')) g.onclick = e => { const b = e.currentTarget; box.classList.add('soon'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); };
  back.onclick = () => show(true);
})();
