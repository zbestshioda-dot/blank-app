'use strict';
// 📐 hook for tools/uifit_check.js (run by tools/play.js --hook): resizes through RS_SIZES, measures the HUD, writes RS_OUT/measure.json + one screenshot per size
const fs = require('fs'), path = require('path');
const OUT = process.env.RS_OUT, SIZES = process.env.RS_SIZES.split(',');
const MEASURE = () => {
  const vw = innerWidth, vh = innerHeight, res = { vw, vh, hscroll: document.documentElement.scrollWidth > vw + 1, off: [], small: [], over: [] };
  const vis = el => { if (!el.isConnected) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const name = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '')) + (el.id ? '' : '<' + (el.closest('[id]')?.id || '') );
  const ctrls = [...document.querySelectorAll('button,a[href],[onclick],input,select,.fab,#stick')].filter(e => !e.closest('#panel,#login,#loading,#cv') && vis(e));
  for (const e of ctrls) {
    const r = e.getBoundingClientRect();
    if (r.right > vw + 1 || r.bottom > vh + 1 || r.left < -1 || r.top < -1) res.off.push(name(e) + ` [${r.left|0},${r.top|0},${r.right|0},${r.bottom|0}]`);
    if (r.width < 40 || r.height < 40) res.small.push(name(e) + ` ${r.width|0}x${r.height|0}`);
  }
  for (let i = 0; i < ctrls.length; i++) for (let j = i + 1; j < ctrls.length; j++) {
    const a = ctrls[i], b = ctrls[j]; if (a.contains(b) || b.contains(a)) continue;
    const r = a.getBoundingClientRect(), s = b.getBoundingClientRect();
    const ox = Math.min(r.right, s.right) - Math.max(r.left, s.left), oy = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top);
    if (ox > 4 && oy > 4) res.over.push(`${name(a)} × ${name(b)} (${ox|0}x${oy|0})`);
  }
  const st = document.querySelector('#stick'); if (st && vis(st)) { const r = st.getBoundingClientRect(); res.stick = `${r.width|0}px @${r.left|0},${r.top|0}`; }
  // player area: centre 30% box vs blocking HUD boxes (non-transparent elements of #hud and fixed siblings)
  const cx = vw / 2, cy = vh / 2, P = { l: cx - 40, r: cx + 40, t: cy - 70, b: cy + 30 };
  res.coverPlayer = [...document.querySelectorAll('body > *, #hud > *, #feed > *')].filter(e => e.id !== 'feed').filter(e => e.id !== 'cv' && !e.closest('#panel') && vis(e) && getComputedStyle(e).position.match(/fixed|absolute/)).filter(e => { const r = e.getBoundingClientRect(); return r.left < P.r && r.right > P.l && r.top < P.b && r.bottom > P.t && r.width < vw * .95; }).map(name);
  return res;
};
module.exports = async page => {
  const all = {}; if (process.env.RS_PICK) await page.evaluate(v => uiSize(v), process.env.RS_PICK); if (process.env.RS_EVAL) await page.evaluate(process.env.RS_EVAL);
  for (const s of SIZES) {
    const [w, h] = s.split('x').map(Number);
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(700);
    all[s] = await page.evaluate(MEASURE);
    await page.screenshot({ path: path.join(OUT, `${s}.png`) });
  }
  fs.writeFileSync(path.join(OUT, 'measure.json'), JSON.stringify(all, null, 1));
};
