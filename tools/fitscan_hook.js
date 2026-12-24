'use strict';
// 📐 play.js hook: open every menu (and every phone tab) on this screen size and measure how it fits.
// Used by tools/fitscan.js; prints one JSON line "FIT <json>" per menu. Problems:
//   out  = the window sticks out of the screen (top/bottom/left/right)
//   side = something inside spills sideways past the window (not inside a sideways-scrolling row)
//   hud  = a HUD button sits on top of the window (tap would hit the button, not the window)
//   tiny = text smaller than 10 px
const PANELS = process.env.FIT_ONLY ? process.env.FIT_ONLY.split(',') : 'phone quests homedeco career rank mail bag topup rewards paper news gang pets market ledger keys gems garage friends folks achv tpass tguide storylog stalls settings profile persona n3 journal invite ideas homes lbook cal bus99 tour breed bug bank auras auc eggbook fishrecs furnshop lotto mayor nightmkt couple ev7 pass outfit barber starter'.split(' ');
const TABS = 'home contacts jobs taxi bills chat rank story mkt stock sell buy items style wall music support week gem'.split(' ');
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async p => {
  const list = [...PANELS.map(k => ({ kind: k })), ...TABS.map(t => ({ kind: 'phone', tab: t }))];
  for (const o of list) {
    await p.evaluate(o => { try { window.__lt.openPanel(o); } catch (e) { window.__fitErr = e.message; } }, o); await sleep(450);
    const v = await p.evaluate(() => {
      document.getElementById('hcBox')?.remove();   // the anti-bot check pops up during a scripted scan: not part of the layout
      const pn = document.querySelector('#panel'), sh = pn && pn.querySelector('.sheet'), b = document.querySelector('#panelBody');
      if (!pn || pn.classList.contains('hidden') || !sh) return { open: 0, err: window.__fitErr || '' };
      const W = innerWidth, H = innerHeight, r = sh.getBoundingClientRect(), out = [];
      if (r.top < -1) out.push('top'); if (r.bottom > H + 1) out.push('bottom'); if (r.left < -1) out.push('left'); if (r.right > W + 1) out.push('right');
      const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].slice(0, 2).join('.') : '');
      const side = [], tiny = new Set();
      for (const e of b.querySelectorAll('*')) {
        const q = e.getBoundingClientRect(); if (!q.width || !q.height) continue;
        if (q.right > r.right + 2 || q.left < r.left - 2) {
          let sc = false; for (let a = e.parentElement; a && a !== sh; a = a.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)) { sc = true; break; }
          if (!sc && side.length < 4) side.push(name(e) + ' +' + Math.round(Math.max(q.right - r.right, r.left - q.left)) + 'px');
        }
        if (e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) { const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 10 && tiny.size < 3) tiny.add(name(e) + ' ' + fs + 'px'); }
      }
      const hud = [];
      for (const e of document.querySelectorAll('#hud button, #hud .round, #stick, #topRight, #card, #chatBox, #feed > *')) {
        const q = e.getBoundingClientRect(); if (!q.width || !e.getClientRects().length) continue;
        const cx = q.left + q.width / 2, cy = q.top + q.height / 2; if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom || cx < 0 || cy < 0 || cx > W || cy > H) continue;
        const top = document.elementFromPoint(cx, cy); if (top && !pn.contains(top) && hud.length < 4) hud.push(name(e) + '>' + name(top));
      }
      return { open: 1, h: Math.round(r.height), out, side, hud, tiny: [...tiny], scrollX: sh.scrollWidth > sh.clientWidth + 2 };
    });
    console.log('FIT ' + JSON.stringify({ k: o.kind + (o.tab ? ':' + o.tab : ''), ...v }));
    await p.evaluate(() => { try { window.__lt.closePanel ? window.__lt.closePanel() : document.querySelector('#panelX')?.click(); } catch { } window.__fitErr = ''; });
    await sleep(150);
  }
};
