// 🔮 ผูกดวง in แม่หมอจันทรา's tent: the owner's fortune website (rerkdee/, its own code and page) opened over the game as /rerkdee/?game=1.
// Birth data stays inside that page. All the game hears is the birth weekday, which the tarot asks for too. The page is kept (hidden) until the game is closed: no typing twice.
function duangCard() {
  return `<div class="dgC"><img src="assets/ms/s/t_fortune_15.webp" width="720" height="402" alt="" draggable="false"><div><b>ผูกดวงจากวันเวลาเกิด</b><p>แม่หมอเปิดผังดวงไทยให้ อ่านงาน เงิน ความรัก ครอบครัว รายได้เสริม และสุขภาพ</p>${window.LT_LANG === 'en' ? '<p>The reading itself is in Thai.</p>' : ''}${B('ผูกดวง ฟรี', { fn: 'duang' }, 'primary big')}</div></div>`;
}
function duangOpen() {
  let el = $('#duangBox'); FX.play('click');
  if (!el) {
    el = document.createElement('div'); el.id = 'duangBox';
    el.innerHTML = `<header><img src="assets/folk/chantra_h.webp?v=${FK_V}" alt=""><b>แม่หมอจันทรา</b><button type="button" aria-label="ปิด">กลับเต็นท์</button></header><iframe src="/rerkdee/?game=1" title="ผูกดวง"></iframe>`;
    el.querySelector('button').onclick = duangShut;
    const f = el.querySelector('iframe'); f.onload = () => { for (const ev of ['pointerdown', 'scroll', 'keydown']) f.contentWindow.addEventListener(ev, poke, { passive: true }); };   // reading is not being away
    document.body.appendChild(el);
  }
  el.classList.add('on'); el.querySelector('button').focus();
}
function duangShut() { $('#duangBox')?.classList.remove('on'); window.focus(); if (panel?.kind === 'fortune') refreshPanel(true); }
addEventListener('message', e => {
  const d = e.origin === location.origin && e.data?.duang; if (!d) return;
  if (d === 'close') return duangShut();
  if (d.wd >= 0 && d.wd <= 6) { if (panel) panel.bd = d.wd; try { localStorage.lt_bd = d.wd; } catch {} }
});
FN.duang = () => duangOpen();
