'use strict';
/* 👥 what the phone's windows share (23 Dec, user-set: pretty and fun to use): faces of other players, a picture of several characters standing together, and the closer look that slides up over a window.
   (part of game.js: the server puts this file back at its `//#part people.js` line, inside game.js's wrapper) Look = public/css/phone_windows.css */
// somebody's face: f = { g, lk, of } as the server sends it (CTC.face in server/contacts.js) · 'me' · a friend's phone number
const pplFace = (f, n, dot = '') => ctcFace(f && typeof f === 'object' ? JSON.stringify(f) : f || '', n, dot + (f?.ai ? ' aib' : ''));
const pplMe = () => ({ g: me.gender, lk: me.look || {}, of: P.get(myId)?.of || '', pic: myPic || 0, avp: myAvp });
// another player's face from the town list: with their profile picture (photo or picked character), which the small round faces show first (ctcPaint in contacts.js)
const pplOf = o => ({ g: o.g, lk: o.lk || {}, of: o.of || '', pic: o.pic || 0, avp: o.avp || '', ...o.ai ? { ai: 1 } : {} });   // ai: only an admin's page ever gets it (red dot)
// a player who is in town right now, by name (chat lines and ranks only carry the name)
const pplIn = n => { for (const o of P.values()) if (!o.npc && o.name === n) return pplOf(o); return null; };
// several characters side by side: o = { bg: a backdrop of scenes.js, L: [{ f: face, n: name, m: what a tap does }], h: how tall they stand (share of the picture), d: how far their feet are below it }
const pplPic = o => { const n = o.L.length, x = i => o.L[i].x ?? (n === 1 ? 50 : 50 + (i - (n - 1) / 2) * Math.min(24, 84 / n));
  return `<div class="ppl ${o.c || ''}"><canvas data-ppl="${esc(JSON.stringify({ bg: o.bg, h: o.h, d: o.d, L: o.L.map((p, i) => ({ ...p.f, x: x(i), k: p.k })) }))}"></canvas>${o.L.map((p, i) => p.n ? `<${p.m ? `button data-m="${svJ(p.m)}"` : 'span'} class="pplN" style="left:${x(i)}%;--w:${Math.min(30, 92 / n)}%"><b data-raw>${esc(p.n)}</b></${p.m ? 'button' : 'span'}>` : '').join('')}</div>`; };
function pplDraw(c) {
  if (!c.isConnected) return; const o = JSON.parse(c.dataset.ppl), w = c.clientWidth, h = c.clientHeight, sh = p => OUTFIT_SHEET[G.outfitDefs?.[p.of]?.base || p.of];
  const ready = w && h && chImg && CH_ATLAS && o.L.every(p => !p.lk || !sh(p) || chStill(() => svChar(sh(p), p.g)));
  if (!ready && (c._n = (c._n || 0) + 1) < 160) { setTimeout(() => pplDraw(c), 90); if (c._n > 1 || !w || !h) return; }
  const R = Math.min(3, Math.max(1, devicePixelRatio || 1)), W = c.width = Math.round(w * R), H = c.height = Math.round(h * R), g = c.getContext('2d');
  if (o.bg !== undefined) { const a = sceneArt(o.bg), k = Math.max(W / SC_W, H / SC_H); g.imageSmoothingEnabled = false; g.drawImage(a, (W - SC_W * k) / 2, H - SC_H * k, SC_W * k, SC_H * k); }
  if (!ready) return;
  const y = H * (1 + (o.d || 0)) - 7 * R, t = H * (o.h || .7);
  for (const p of o.L) if (p.lk) { const x = W * p.x / 100, q = t * (p.k || 1); svShade(g, x, y, q * .22); chStill(() => drawCharTo(g, { g: p.g, lk: p.lk, of: p.of }, x, y, q / CH_REF, 'front', 0)); }
}
const PPL_IO = window.IntersectionObserver ? new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { PPL_IO.unobserve(e.target); pplDraw(e.target); } }, { rootMargin: '240px' }) : null;   // a long feed: a picture is drawn when it is about to be seen
const qcdTxt = t => { const s = Math.max(0, Math.floor((t - (Date.now() + clockOff)) / 1000)); return s >= 86400 ? `${Math.floor(s / 86400)} วัน ${Math.floor(s % 86400 / 3600)} ชม.` : s >= 3600 ? `${Math.floor(s / 3600)} ชม. ${Math.floor(s % 3600 / 60)} นาที` : `${Math.max(1, Math.floor(s / 60))} นาที`; };   // (music.js keeps it going)
function pplBind(root) {   // (called by bindPanel)
  dgBind(root); aqBind(root); gxBind(root);   // 🗝️ cave.js · 🐠 aquarium.js
  root.querySelectorAll('canvas[data-ppl]').forEach(c => { if (PPL_IO && c.closest('.lzP,.sfP')) PPL_IO.observe(c); else pplDraw(c); });
  root.querySelectorAll('.qcd:empty').forEach(e => { e.textContent = qcdTxt(+e.dataset.t); });
}
// the bar on top of a window that has no tabs
const fkName = t => `<div class="fkTop ttl"><b>${t}</b></div>`;
const fkTabBar = (L, on) => `<div class="fkTabs" role="tablist">${L.map(([k, ic, t, m, dot]) => `<button role="tab" aria-selected="${k === on}" class="${k === on ? 'on' : ''}" data-m="${svJ(m)}">${ic ? `<i>${ic}</i>` : ''}<span>${t}</span>${dot ? '<u></u>' : ''}</button>`).join('')}</div>`;
const fkCoin = n => `<span class="fkCo"><img src="assets/hud/coin.webp?v=d3" alt="LC">${Number(n || 0).toLocaleString('en-US')}</span>`, fkGem = n => `<span class="fkCo gem"><img src="assets/hud/gem.webp?v=d3" alt="">${Number(n || 0).toLocaleString('en-US')}</span>`;
const fkRow = (ic, t, s, m, c = '') => `<button class="fkRow ${c}" data-m="${svJ(m)}">${ic[0] === '<' ? ic : `<i>${ic}</i>`}<span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span><u></u></button>`;
// ------------------------------------------------------------------ the closer look: panel.pop = { k: which one, … }; FKPOP[k](pop) draws it, nothing = shut
const FKPOP = {}; let FKP_SIG = '';
function fkPopDraw() {
  let el = $('#fkPop'); const q = panel?.pop, h = q && FKPOP[q.k] ? FKPOP[q.k](q) : '';
  if (!h) { if (panel) panel.pop = null; FKP_SIG = ''; return void el?.remove(); }
  if (el && h === FKP_SIG) return; const y = el?.querySelector('.fkPc')?.scrollTop || 0, ae = document.activeElement, typed = el ? [...el.querySelectorAll('input[id],textarea[id]')].map(e => [e.id, e.value, e.defaultValue, e === ae, e === ae ? e.selectionStart : null]) : [];
  if (!el) { el = document.createElement('div'); el.id = 'fkPop'; $('#panel').append(el); el.addEventListener('click', e => { if (e.target === el && performance.now() - panelOpenT > 300) FN.fkPop({}); }); }
  const same = el._k === q.k; el._k = q.k;   // the same window with new numbers in it does not slide in again (it shook with every digit typed)
  FKP_SIG = h; el.innerHTML = `<div class="fkPc fk ${q.c || ''}"${same ? ' style="animation:none"' : ''} role="dialog"><button class="fkPx" data-m="${svJ({ fn: 'fkPop' })}" aria-label="ปิด"></button>${h}</div>`; bindPanel(el); el.firstChild.scrollTop = y;
  for (const [id, v, d, f, at] of typed) { const n = el.querySelector('#' + id); if (!n) continue; if (n.defaultValue === d) n.value = v;
    if (f) { const x = n.value; n.focus({ preventScroll: true }); n.value = ''; n.value = x; if (at != null) n.setSelectionRange(at, at); } }   // still typing: the box may never lose the cursor (a number box can't tell where it was: the end)
}
Object.assign(FN, {
  fkPop(m) { if (!panel) return; panel.pop = m.k ? { ...m } : null; panelOpenT = performance.now(); FX.play('click'); fkPopDraw(); },
  fkPopSet(m) { if (!panel?.pop) return; Object.assign(panel.pop, m.set); fkPopDraw(); },
});
