'use strict';
// 🚫 No emoji anywhere on screen (user ask 11 Dec): strips emoji from page text, placeholders, titles, pop-up dialogs
// and everything drawn on canvases. Game data/text stays untouched (only what is shown changes). Off = remove this script tag.
(() => {
  const RE = /(?:(?![©®™])\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}️‍⃣])+ ?/gu;
  const QUICK = /[←-⯿\u{1F000}-\u{1FAFF}️‍⃣〰〽㊗㊙]/u;   // cheap pre-check
  const strip = s => (typeof s === 'string' && QUICK.test(s)) ? s.replace(RE, '').replace(/^\s+$/, '') : s;
  window.noEmoji = strip;

  // canvas: what is drawn or measured never has emoji (an emoji-only label draws nothing)
  const C = CanvasRenderingContext2D.prototype;
  for (const k of ['fillText', 'strokeText']) {
    const f = C[k]; C[k] = function (t, ...a) { const s = strip(String(t)); if (s) return f.call(this, s, ...a); };
  }
  const mt = C.measureText; C.measureText = function (t) { return mt.call(this, strip(String(t))); };
  if (window.OffscreenCanvasRenderingContext2D) {
    const O = OffscreenCanvasRenderingContext2D.prototype;
    for (const k of ['fillText', 'strokeText']) { const f = O[k]; O[k] = function (t, ...a) { const s = strip(String(t)); if (s) return f.call(this, s, ...a); }; }
    const om = O.measureText; O.measureText = function (t) { return om.call(this, strip(String(t))); };
  }
  // native pop-ups
  for (const k of ['alert', 'confirm', 'prompt']) { const f = window[k]; window[k] = function (m, ...a) { return f.call(this, strip(m), ...a); }; }

  // page: text nodes + the attributes people read
  const ATTR = ['placeholder', 'title', 'aria-label', 'alt'];
  const fixText = n => { const v = n.nodeValue, s = strip(v); if (s !== v) n.nodeValue = s; };
  const fixEl = el => { for (const a of ATTR) { const v = el.getAttribute(a); if (v) { const s = strip(v); if (s !== v) el.setAttribute(a, s); } }
    if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) { const s = strip(el.value); if (s !== el.value) el.value = s; } };
  const walk = root => {
    if (root.nodeType === 3) return fixText(root);
    if (root.nodeType !== 1) return;
    if (root.tagName === 'SCRIPT' || root.tagName === 'STYLE') return;
    fixEl(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => n.nodeType === 1 && (n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.tagName === 'TEXTAREA') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? fixText(n) : fixEl(n);
  };
  const mo = new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') { if (!m.target.parentElement || m.target.parentElement.tagName !== 'TEXTAREA') fixText(m.target); }
      else if (m.type === 'attributes') fixEl(m.target);
      else for (const n of m.addedNodes) walk(n);
    }
  });
  const start = () => { walk(document.body); document.title = strip(document.title); mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR }); };
  document.body ? start() : document.addEventListener('DOMContentLoaded', start);
})();
