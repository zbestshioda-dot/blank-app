'use strict';
// 🛵 rider rival + battle screen (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- riders: the orange rival in town, and the battle screen (Pokemon style, turn by turn)
let RIVAL = null;
function rivalEnts(ents, vis) {
  const r = me?.rival, P0 = P.get(myId);
  if (!r || !P0 || areaOf(P0.x, P0.y)?.id !== 'town') { RIVAL = null; return; }
  if (!RIVAL || RIVAL.name !== r.name) RIVAL = { id: 'rival', staff: 1, career: 'rider', c: 'rider', of: 'rider', dye: 'orange', g: 'm', lk: { hair: 'black' }, name: r.name, short: r.name, x: r.x, y: r.y, rx: r.x, ry: r.y, f: 6, dz: [] };
  const t = performance.now(); RIVAL.f = (t / 900 | 0) % 2 ? 6 : 2;
  if (vis(r.x, r.y, 3)) { ents.push([r.y + .3, 4, RIVAL]); ents.push([r.y + .31, 7, { k: 'mark', x: r.x, y: r.y }]); }
}
const RBM = [['dash', '🛵 บิดคันเร่ง', 'พลัง 22 · แม่น 95%'], ['cut', '📍 มุดทางลัด', 'พลัง 34 · แม่น 72%'], ['honk', '📣 บีบแตรข่ม', 'ลดพลังโจมตีศัตรู 3 เทิร์น'], ['smile', '😊 ยิ้มหวานให้ลูกค้า', 'ฟื้นแรงใจ 28% (พัก 2 เทิร์น)']];
let RB = null;
function rbOpen(st) {
  RB = { st, busy: true, shown: { me: st.me.hp, foe: st.foe.hp } };
  let w = $('#rbWin'); if (!w) { w = document.createElement('div'); w.id = 'rbWin'; document.body.appendChild(w); }
  w.innerHTML = `<div class="rbField"><div class="rbFoeBox rbBox"><b>${esc(st.foe.name)}</b><span>Lv.${st.foe.lv}</span><div class="rbHp"><i id="rbFoeHp"></i></div></div>
    <div class="rbFoeSpot"><canvas id="rbFoeCv" width="180" height="150"></canvas></div><div class="rbMeSpot"><canvas id="rbMeCv" width="200" height="170"></canvas></div>
    <div class="rbMeBox rbBox"><b>${esc(st.me.name)}</b><span>Lv.${st.me.lv}</span><div class="rbHp"><i id="rbMeHp"></i></div><small id="rbMeNum"></small></div></div>
    <div class="rbBottom"><div class="rbText" id="rbText"></div><div class="rbMenu hidden" id="rbMenu"></div></div>`;
  w.classList.remove('hidden'); closePanel();
  whenChars(() => {
    const f = $('#rbFoeCv').getContext('2d'); f.clearRect(0, 0, 180, 150); drawCharTo(f, { of: 'rider', dye: 'orange', g: 'm', lk: { hair: 'black' } }, 90, 140, 130 / CH_ATLAS.h, 'front', 0);
    const m = $('#rbMeCv').getContext('2d'); m.clearRect(0, 0, 200, 170); drawCharTo(m, { of: 'rider', g: me.gender, lk: me.look || {} }, 100, 165, 160 / CH_ATLAS.h, 'back', 0);
  });
  rbBars(); FX.play('notice');
  rbSay([`${st.foe.name} ต้องการแย่งลูกค้า (${st.cust})!`, `ไปเลย ${st.me.name}!`], () => rbMenu());
}
function rbBars() {
  if (!RB) return; const s = RB.st, sh = RB.shown;
  const set = (id, hp, max) => { const e = $(id); if (!e) return; const f = Math.max(0, hp / max); e.style.width = f * 100 + '%'; e.style.background = f > .5 ? '#4cd964' : f > .2 ? '#ffcc00' : '#ff3b30'; };
  set('#rbFoeHp', sh.foe, s.foe.max); set('#rbMeHp', sh.me, s.me.max); const n = $('#rbMeNum'); if (n) n.textContent = `${Math.round(sh.me)}/${s.me.max}`;
}
function rbSay(lines, done) {
  const el = $('#rbText'); let i = 0;
  const next = () => {
    if (i >= lines.length) return done && done();
    const L = lines[i++], txt = typeof L === 'string' ? L : L.text; el.textContent = '';
    if (typeof L === 'object' && L.fx) L.fx();
    let k = 0; const ty = setInterval(() => { el.textContent = txt.slice(0, ++k); if (k >= txt.length) { clearInterval(ty); setTimeout(next, 650); } }, 22);
  };
  next();
}
function rbMenu() {
  if (!RB) return; RB.busy = false; const mn = $('#rbMenu'), m = RB.st.me;
  $('#rbText').textContent = `${m.name} จะทำอะไร?`;
  mn.innerHTML = RBM.map(([k, l, d]) => `<button data-rb="${k}" ${k === 'smile' && m.cd > 0 ? 'disabled' : ''}><b>${l}</b><small>${d}</small></button>`).join('') + `<button data-rb="drink" ${m.drinks ? '' : 'disabled'}><b>🧃 เครื่องดื่มชูกำลัง</b><small>ฟื้นแรงใจ 35 · เหลือ ${m.drinks}</small></button><button data-rb="run" class="warn"><b>🏳️ ยอมถอย</b><small>ปล่อยลูกค้าไป</small></button>`;
  mn.classList.remove('hidden');
  mn.querySelectorAll('[data-rb]').forEach(b => b.onclick = () => { if (RB.busy) return; RB.busy = true; mn.classList.add('hidden'); FX.play('click'); send({ t: 'rb', mv: b.dataset.rb }); });
}
function rbShake(who, kind) {
  const c = $(who === 'me' ? '#rbMeCv' : '#rbFoeCv'); if (!c) return;
  c.classList.remove('rbHit', 'rbHeal', 'rbAtk'); void c.offsetWidth; c.classList.add(kind);
}
function rbResult(m) {
  if (m.start) return rbOpen(m.st);
  if (!RB) return;
  const lines = (m.ev || []).map(e => ({ text: e.text, fx: () => {
    if (e.mv) { rbShake(e.who, 'rbAtk'); FX.play(e.mv === 'honk' || e.mv === 'shout' ? 'notice' : e.mv === 'smile' || e.mv === 'call' ? 'heal' : 'whoosh'); }
    if (e.dmg) { RB.shown[e.tgt] = Math.max(0, RB.shown[e.tgt] - e.dmg); rbShake(e.tgt, 'rbHit'); FX.play(e.crit ? 'bite' : 'fail'); if (navigator.vibrate) navigator.vibrate(e.crit ? 80 : 40); rbBars(); }
    if (e.heal) { RB.shown[e.tgt] += e.heal; rbShake(e.tgt, 'rbHeal'); rbBars(); }
    if (e.miss) FX.play('click');
    if (e.win) FX.play('levelup'); if (e.lose) FX.play('lose');
  } }));
  if (m.st) RB.st = { ...RB.st, ...m.st };
  rbSay(lines, () => { if (m.end) setTimeout(() => { $('#rbWin')?.classList.add('hidden'); RB = null; }, 900); else rbMenu(); });
}
