'use strict';
// 🌸 login screen townsfolk (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- login screen: townsfolk to meet, falling petals, live online count
function buildCast() {
  const box = document.getElementById('heroCast'); if (!box || !FACES) return;
  const cast = [['office_f', 'นภา', 'napa'], ['fisher_m', 'น้าเล็ก', 'lek'], ['doctor_f', 'หมอแพร', 'prae'], ['chef_m', 'เชฟหมี', 'mee'], ['mprang_happy', 'มะปราง', 'mprang'], ['rider_m', 'พี่ต่อ', 'tor'], ['farmer_f', 'ข้าวหอม', 'khaohom'], ['police_f', 'ดาบสมศรี', 'somsri']], n = Object.keys(FACES.faces).length, px = innerWidth <= 860 ? 42 : 58;
  box.innerHTML = cast.map(([f, nm, k]) => { const st = faceStyle(f, px); return PICS_ORDER.includes(k) ? `<div class="cm">${dlgFace('pic:' + k, null, px)}${nm}</div>` : st ? `<div class="cm"><i class="qface" style="${st}"></i>${nm}</div>` : ''; }).join('');
}
(function loginFx() {
  const cv = document.getElementById('petals'), login = document.getElementById('login'); if (!cv || !login) return;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  leafLoop(cv, () => !login.classList.contains('hidden') && login.isConnected && getComputedStyle(login).display !== 'none');
  const online = () => fetch('/api/status').then(r => r.json()).then(j => { for (const id of ['heroOnline', 'promoOnline']) { const e = document.getElementById(id); if (e) e.innerHTML = j.online > 0 ? `<i></i>ตอนนี้มีคนออนไลน์ ${j.online} คน` : '<i></i>🌸 เมืองกำลังรอคุณอยู่'; } }).catch(() => { });
  online(); setInterval(() => { if (!login.classList.contains('hidden')) online(); }, 20000);
})();
fetch('assets/portraits.json?v=6').then(r => r.json()).then(j => { FACES = j; buildCast(); }).catch(() => { });
fetch('assets/anime.json?v=2').then(r => r.json()).then(j => { ANI = j; buildCast(); }).catch(() => { });
const faceHtml = (type, px = 46, alt) => { const g = QUEST_GIVER[type], pk = picOf(g?.name); if (pk) return dlgFace('pic:' + pk, null, px); const st = faceStyle(alt || g?.f, px) || faceStyle(g?.f, px); return st ? `<i class="qface" style="${st}"></i>` : ''; };
function questPop(type, title, line, reward) {
  const g = QUEST_GIVER[type]; if (!g || !FACES) return;
  document.querySelector('.questPop')?.remove();
  const d = document.createElement('div'); d.className = 'questPop';
  d.innerHTML = `${faceHtml(type, 64, g.thxF)}<div><b>${esc(g.name)}</b><span>“${esc(line)}”</span><small>${esc(title)} · <b style="color:var(--acc)">+${money(reward)}</b></small></div>`;
  document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 3800); setTimeout(() => d.remove(), 4400);
}
