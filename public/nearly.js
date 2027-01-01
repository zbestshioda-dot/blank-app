'use strict';
/* 🎯 "nearly there" (1 Jan, user ask, docs/design/sticky_principles.md part 1): one slim line under the story for everybody who is no newcomer any more: the one thing closest to finished, how far it is, a tap = you walk there.
   It only reads what the page knows already (quests, job level, medals, savings for the house, the town's story): nothing is asked or saved. ✕ = not again today, a switch in the settings = never.
   It never counts crops or hens (user-set: the game does not say that something is ripe). (part of game.js: `//#part nearly.js`) Look = public/css/nearly.css, test tools/nearly.test.js */
const NR = { off: 0, day: '', id: '', sig: '', L: [] }; try { NR.off = localStorage.getItem('lt_near') === '0' ? 1 : 0; NR.day = localStorage.getItem('lt_nearX') || ''; } catch { }
const NR_MIN = { quest: .6, week: .6, lv: .7, medal: .75, home: .7, town: .6 };
// everything that is well on its way: { id, t: what is missing, p: 0…1, ic, go }
function nrList() {
  const L = [], add = (k, id, p, t, ic, go) => { if (p >= NR_MIN[k] && p < 1) L.push({ id: k + id, p, t, ic, go }); };
  const quests = (q, k, t) => {   // one of the three left
    const o = q?.list?.filter(x => !x.done) || []; if (o.length !== 1 || q.list.length < 3) return; const x = o[0], tgt = x.type === 'earn' ? workTarget(me.career) : questTgt(x.type);
    add(k, '', (q.list.length - 1 + Math.min(1, x.p / x.n)) / q.list.length, t, 'hud/scroll', () => { tgt && targetOf(tgt) ? nrWalk(ngSpot(tgt)) : openPanel({ kind: 'quests', tab: k === 'week' ? 'week' : 'day' }); });
  };
  quests(me.quests, 'quest', 'อีก 1 ข้อ ครบเควสต์วันนี้'); quests(me.wquests, 'week', 'อีก 1 ข้อ ครบเควสต์สัปดาห์นี้');
  const j = me.jx; if (j && !j.max && me.career !== 'none') add('lv', '', j.cur / j.need, `ใกล้ขึ้นเลเวล ${j.L + 1} แล้ว`, 'hud/work', () => tbWalk('job'));
  for (const a of G.ach || []) { if (a.secret || a.n < 2 || a.c && a.c !== me.career || mdSt(a) !== 'lock') continue; const p = mdVal(a) / a.n; if (p < NR_MIN.medal) continue; const way = mdWay(a); if (way && FN[way.fn]) add('medal', a.id, p, `อีก ${(a.n - mdVal(a)).toLocaleString()} ได้เหรียญ${tr(mdName(a))}`, 'nlt/act/trophy', () => FN[way.fn](way)); }
  const h = me.hown && G.homeLv?.[Math.max(1, me.hown.lv || 1)]; if (h) add('home', '', (me.money || 0) / h.price, `เก็บอีก ${money(Math.ceil(h.price - me.money))} ได้บ้านใหม่`, 'hud/home', () => FN.ldGo({ k: 'home2' }));
  const S = wkS(), w = S && WKV.ph === 'run' && WKV.me, s = w && wkStep(S); if (s) { const [n, of] = wkGot(s, w), N = S.roles[w.r].steps.length; add('town', '', (w.i + Math.min(1, n / of)) / N, 'อีก 1 ขั้น จบบทช่วยเมือง', 'hud/story', () => openPanel({ kind: 'week' })); }
  return L.sort((a, b) => b.p - a.p);
}
const nrWalk = g => { if (!g) return; setGuide(g, false, true); if (guide?.here) ngBlink(); };
// the line stays with its thing until that is done or something else is clearly nearer: it never hops about
const nrPick = (L, id) => { const c = L.find(x => x.id === id); return c && c.p > L[0].p - .1 ? c : L[0] || null; };
const nrQuiet = () => NR.off || NR.day === thaiDay(Date.now() + clockOff) || me.guest || me.nx && !me.nx.off || obOn() || newDay() || !!tgRows() || !!me.mis || document.body.classList.contains('coachOn');
function nrTick() {
  const el = $('#nrLine'); if (!el || !G || !me) return; const c = nrQuiet() ? null : nrPick(nrList(), NR.id); NR.id = c?.id || ''; NR.c = c;
  const pc = c ? Math.floor(c.p * 100) : 0, sig = c ? c.id + c.t + pc : ''; if (sig === NR.sig) return; if (!sig !== !NR.sig) { el.classList.toggle('hidden', !sig); placeLogSoon(); } NR.sig = sig; if (!c) return;
  el.innerHTML = `<button type="button" class="nrGo"><img src="assets/${c.ic}.webp?v=d3" alt=""><b>${esc(tr(c.t))}</b><s><i style="width:${pc}%"></i></s></button><button type="button" class="nrX" aria-label="${esc(tr('ซ่อนวันนี้'))}">✕</button>`;
}
$('#nrLine').onclick = e => {
  e.stopPropagation(); FX.play('click'); if (!e.target.closest('.nrX')) { if (panel) closePanel(); return NR.c?.go(); }
  NR.day = thaiDay(Date.now() + clockOff); try { localStorage.setItem('lt_nearX', NR.day); } catch { } nrTick(); toast('ซ่อนป้ายนี้ถึงพรุ่งนี้ ปิดถาวรได้ในตั้งค่า', '🎯');
};
FN.nrOff = () => { NR.off = NR.off ? 0 : 1; if (!NR.off) NR.day = ''; try { localStorage.setItem('lt_near', NR.off ? '0' : '1'); localStorage.setItem('lt_nearX', NR.day); } catch { } refreshPanel(true); nrTick(); };
setInterval(() => { try { nrTick(); } catch (e) { console.error('nearly', e); } }, 1500);
