'use strict';
// 🎁 what you just got, as short lines on the left of the screen (part of game.js: the server puts it back in place, see server/static.js)
// EXP +3.2 · ได้รับ ชิ้นส่วน… · +350 LC. One line fades, the next slides up into its place. Taps go through it; it looks for a spot free of buttons.
// gain(key, icon, label, n, unit, r)   the same key still on screen (or waiting) just counts up
// gainText(msg, icon)                  a whole notice about something you got ("ส่งเอกสาร… ได้ 350 LC")
const GF = { q: [], on: [], said: [], t: 0, last: 0, gone: 0, box: null, h: 0, chk: 0, no: 0 };
// a notice that tells an amount you received (not one you paid, bought, or could still get)
const GAIN_YES = /(?:ได้(?:รับ)?|รับ|รางวัล|โบนัส|ปัจจัย|ค่าจ้าง|ทิป)\s*(?:💎\s*)?\d[\d,.]*(?:\s*(?:LC|💎|หน่วย|EXP)|(?=\s*(?:$|[·!+(])))|(?:ได้(?:รับ)?|รับ)\s*💎\s*\d|\+\s*(?:💎\s*\d|\d[\d,.]*\s*(?:LC|EXP|💎))|EXP[^·]{0,8}\+\s*\d|💞\s*\+\d|ได้[^·]{1,40}\sx\d/;
const GAIN_NO = /จ่าย|ซื้อ|เลเวล|กดรับ|ภาษี|กู้|ไม่ได้|พรุ่งนี้|ยังไม่|ไปรับ(?!งาน)|สูงสุด|คะแนน|ถ้า|จะได้|ต้อง|ราคา|อัปเดต|วันนี้ได้เงิน|อัปเป็น|เลื่อน|ปลดล็อก/;
const isGain = msg => GAIN_YES.test(msg) && !GAIN_NO.test(msg);
const gainSay = txt => { const t = performance.now(); GF.said = GF.said.filter(s => t - s[0] < 4000); GF.said.push([t, String(txt)]); };   // already told elsewhere (a card, a notice): no second line for it
const gainNum = n => n < 1 ? n.toFixed(2) : n < 100 && n % 1 ? n.toFixed(1) : Math.round(n).toLocaleString('en-US');
const gainHtml = g => `<i>${g.icon}</i><span>${g.msg !== undefined ? esc(g.msg) : `${esc(g.label)} <b>${g.unit === 'x' ? (g.n > 1 ? 'x' + gainNum(g.n) : '') : `+${gainNum(g.n)}${g.unit}`}</b>`}</span>`;
function gain(key, icon, label, n, unit = '', r = 0) {
  if (fsOn() && key.startsWith('i_')) return;   // 🗣️ first steps: the money line is enough (firststeps.js)
  const t = performance.now(), on = GF.on.find(g => g.key === key && !g.out), g = on || GF.q.find(x => x.key === key);
  if (g) { g.n += n; if (on) { g.el.innerHTML = gainHtml(g); bindSpr(g.el); g.until = Math.max(g.until, t + 1500); if (!FX_LOW) g.el.animate([{ transform: 'scale(1.06)' }, { transform: 'none' }], 180); } return; }
  GF.q.push({ key, icon, label, n, unit, r, at: t }); if (GF.q.length > 12) GF.q.shift(); gainTick();
}
function gainText(msg, icon) { if (fsMute(msg)) return; const t = performance.now(); GF.q.push({ key: 'm' + icon + msg, msg, icon: esc(icon), n: 1, at: t - 200 }); if (GF.q.length > 12) GF.q.shift(); gainTick(); }
// where: left edge, just under the left column, off every button, card and your character. false: no empty place for them (late: then over your own bars)
function gainPlace(late, need = GF.on.length ? $('#gainFeed').offsetHeight : 0) {
  const b = $('#gainFeed'), W = innerWidth, H = innerHeight, o = GF.box, same = o && GF.on.length && o.W === W && o.H === H && need <= GF.h, hs = (H < 480 ? [62, 30] : [96, 62, 30]).filter(h => h >= need); late ||= !!(same && o.late);
  const me1 = popSelf(), fc = popRects('#fcChip', b), obs = [...popSafe(W, H), ...popRects(POP_HUD + ',#meMoney', b, late ? '#card' : ''), ...popRects(POP_CARDS + ',#notices>.notice', b, '#fcChip')]; if (me1) obs.push(me1);
  if (same && !obs.some(q => q.left < o.right && q.right > o.left && q.top < o.bottom && q.bottom > o.top)) return true;   // still free: don't jump
  const w = Math.max(132, Math.min(250, W / 2 - 24)), y0 = Math.min(H * .5, Math.max(...popRects('#card,#mailFab,#cbOpen', b).filter(q => q.left < W / 3).map(q => q.bottom), H * .2) + 8);
  let at = null, h = 0; const find = o => { for (h of hs.length ? hs : [need]) if ((at = freeSpot(w, h, w / 2 + 6, y0 + h / 2, o, W, H, 4)) && at[0] < W * .55) return true; return at = null; };
  if (fc.length ? !find([...obs, ...fc]) && find(obs) : find(obs)) if (fc.length) setTimeout(() => chipSync(1));   // (the fishing contest's chip makes way)
  if (!at) { if (!late) return false; at = [w / 2 + 6, y0 + h / 2]; }
  GF.h = h; GF.box = { W, H, late, left: at[0] - w / 2, right: at[0] + w / 2, top: at[1] - h / 2, bottom: at[1] + h / 2 };
  b.style.cssText = `left:${Math.round(GF.box.left)}px;top:${Math.round(GF.box.top)}px;width:${Math.round(w)}px`; return true;
}
// a card or a notice took their place and there is no other (a small phone): the lines wait, hidden, 12 s at most. Looks 3 times a second, only while there are lines
function gainWait(t) { if (t - GF.chk >= 300) { GF.chk = t; GF.no = gainPlace(GF.no && t - GF.no > 12e3) ? 0 : GF.no || t; } return !!GF.no; }
const gainLook = () => { if (GF.on.length || GF.q.length) { GF.chk = 0; gainTick(); } };   // something moved: look at once
function gainTick() {
  clearTimeout(GF.t); GF.t = 0; const t = performance.now(), b = $('#gainFeed'), stop = stgBlocked() || gainWait(t);
  b.classList.toggle('hold', stop);
  if (stop) { for (const g of GF.on) g.until += 250; }   // a window / map / talk is open: time stands still, the lines come back after
  else {
    const top = GF.on[0];
    if (top && !top.out && t >= top.until && t - GF.gone > 650) {   // the oldest one fades, then the rest slide up into its place
      top.out = 1; top.el.classList.add('out');
      setTimeout(() => {
        const rest = GF.on.filter(g => g !== top), y = rest.map(g => g.el.offsetTop); top.el.remove(); GF.on = rest; GF.gone = performance.now();
        if (!FX_LOW) rest.forEach((g, i) => g.el.animate([{ transform: `translateY(${y[i] - g.el.offsetTop}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }));
        gainTick();
      }, 420);
    }
    const g = GF.q[0];
    if (g && t - g.at >= 180 && t - GF.last >= 320) {   // (a short wait: the card or notice about the same thing comes first)
      if (g.said === undefined) g.said = g.msg === undefined && GF.said.some(s => t - s[0] < 4000 && s[1].includes(g.unit === 'x' ? g.label : gainNum(g.n) + g.unit));
      if (g.said) GF.q.shift();
      else {
        const el = g.el = document.createElement('div'); el.className = 'gf r' + (g.r || 0); el.innerHTML = gainHtml(g); b.appendChild(el);
        if (b.offsetHeight > GF.h && (GF.on.length || !gainPlace(t - g.at > 12e3, b.offsetHeight))) el.remove();   // no room yet: waits until the top one is gone (a long first line: until there is a place that high)
        else { chipSync(1); GF.q.shift(); GF.on.push(g); GF.last = t; g.until = Math.max(t + 2200 + Math.min(2600, (g.msg || '').length * 40), 0); bindSpr(el); }
      }
    }
  }
  if (GF.q.length || GF.on.length) GF.t = setTimeout(gainTick, stop ? 250 : 120);
}
function gainClear() { GF.q = []; GF.on = []; GF.said = []; $('#gainFeed').replaceChildren(); }
