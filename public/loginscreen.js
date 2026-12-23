'use strict';
// 🌸 login screen townsfolk (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- login screen: falling petals
(function loginFx() {
  const cv = document.getElementById('petals'), login = document.getElementById('login'); if (!cv || !login) return;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  leafLoop(cv, () => !login.classList.contains('hidden') && login.isConnected && getComputedStyle(login).display !== 'none');
})();
fetch('assets/portraits.json?v=6').then(r => r.json()).then(j => { FACES = j; }).catch(() => { });
fetch('assets/anime.json?v=2').then(r => r.json()).then(j => { ANI = j; }).catch(() => { });
const faceHtml = (type, px = 46, alt) => { const g = QUEST_GIVER[type], pk = picOf(g?.name); if (pk) return dlgFace('pic:' + pk, null, px); const st = faceStyle(alt || g?.f, px) || faceStyle(g?.f, px); return st ? `<i class="qface" style="${st}"></i>` : ''; };
function questPop(type, title, line, reward) {
  const g = QUEST_GIVER[type]; if (!g || !FACES) return false;
  const d = document.createElement('div'); d.className = 'questPop';
  d.innerHTML = `${faceHtml(type, 52, g.thxF)}<div><b>✅ ${esc(title)}</b><small>รางวัล <b>+${money(reward)}</b></small><p>${esc(g.name)}: “${esc(line)}”</p></div>`;
  stage(d, 3600, { shapes: ['', 'low'] }); return true;   // one card says it all (was: this card + a big sign + a notice for the same quest)
}
