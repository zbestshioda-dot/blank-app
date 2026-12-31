'use strict';
// 🚫 No emoji anywhere on screen (user ask 11 Dec): strips emoji from page text, placeholders, titles, pop-up dialogs
// and everything drawn on canvases. Game data/text stays untouched (only what is shown changes). Off = remove this script tag.
(() => {
  // 🖱️ no right-click menu / long-press menu in the game (user ask 12 Dec); text boxes keep theirs for copy / paste
  addEventListener('contextmenu', e => { if (!e.target.closest?.('input,textarea,[contenteditable]')) e.preventDefault(); }, true);
  addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); }, true);
  const RE = /(?:(?![©®™])\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}️‍⃣])+ ?/gu;
  const QUICK = /[←-⯿\u{1F000}-\u{1FAFF}️‍⃣〰〽㊗㊙]/u;   // cheap pre-check
  const KEEP = true;   // 😀 emoji back (user ask 13 Dec): nothing is stripped any more; emoji that have a drawn icon still become that picture
  const strip = s => KEEP ? s : (typeof s === 'string' && QUICK.test(s)) ? s.replace(RE, '').replace(/^\s+$/, '') : s;
  const hard = s => QUICK.test(s) ? s.replace(RE, '').trim() || s : s;   // a hint in a text box and a line of a drop-down can't hold a picture: words only
  window.noEmoji = strip;

  // canvas: what is drawn or measured never has emoji (an emoji-only label draws nothing)
  const C = CanvasRenderingContext2D.prototype;
  for (const k of ['fillText', 'strokeText']) {
    const f = C[k]; C[k] = function (t, ...a) { if (/Emoji/.test(this.font)) return f.call(this, t, ...a); const s = strip(String(t)); if (s) return f.call(this, s, ...a); };   // world icons drawn with the emoji font (kitchen, items, stations) stay: they are the game's pictures (bug 12 Dec)
  }
  const mt = C.measureText; C.measureText = function (t) { return mt.call(this, /Emoji/.test(this.font) ? t : strip(String(t))); };
  if (window.OffscreenCanvasRenderingContext2D) {
    const O = OffscreenCanvasRenderingContext2D.prototype;
    for (const k of ['fillText', 'strokeText']) { const f = O[k]; O[k] = function (t, ...a) { const s = strip(String(t)); if (s) return f.call(this, s, ...a); }; }
    const om = O.measureText; O.measureText = function (t) { return om.call(this, strip(String(t))); };
  }
  // native pop-ups
  for (const k of ['alert', 'confirm', 'prompt']) { const f = window[k]; window[k] = function (m, ...a) { return f.call(this, strip(m), ...a); }; }

  // page: text nodes + the attributes people read
  const ATTR = ['placeholder', 'title', 'aria-label', 'alt'];
  // emoji that have a drawn icon (assets/hud, sheet 11 Dec) become that picture instead of vanishing
  const ICO = { '💎': 'gem', '⚡': 'energy', '❤': 'heart', '🍚': 'rice', '😊': 'smile', '🙂': 'smile', '👽': 'alien', '🥣': 'bowl', '📜': 'scroll',
    '📖': 'book', '📕': 'book', '🙏': 'welcome', '💬': 'chat', '🪽': 'run', '📱': 'phone', '☰': 'menu', '👁': 'eye', '😂': 'laugh', '😆': 'laugh',
    '😄': 'laugh', '😌': 'rest', '🚕': 'taxi', '🎒': 'bag', '🗑': 'trash', '🪙': 'coin', '💰': 'coin',
    '🆕': 'update', '👗': 'wardrobe', '🐾': 'pet', '⚙': 'settings', '💸': 'money', '🐞': 'bug', '🤝': 'shake',
    '🔄': 'update', '♻': 'update', '📞': 'phone', '📦': 'wardrobe', '✖': 'close', '📍': 'where', '🛵': 'taxi', '🚶': 'walk' };   // a value with '/' = any picture under assets/
  const IRE = new RegExp('(' + Object.keys(ICO).join('|') + ')\uFE0F?', 'u'), ISPLIT = new RegExp('(' + Object.keys(ICO).join('|') + ')\uFE0F?', 'gu');
  const NOIMG = /^(OPTION|SELECT|TEXTAREA|TITLE)$/;
  const fixText = n => {
    const v = window.tr ? window.tr(n.nodeValue) : n.nodeValue; if (!v || !QUICK.test(v)) return;   // English: the whole line first, a picture in it would cut it in two
    const p = n.parentNode;
    if (p?.tagName === 'OPTION') { const s = hard(v); if (s !== v) n.nodeValue = s; return; }
    if (p && p.nodeType === 1 && p.closest('.keepEmo')) return;   // an item with no drawing yet keeps its emoji (a blank tile is worse)
    if (p && p.nodeType === 1 && !NOIMG.test(p.tagName) && !p.isContentEditable && IRE.test(v)) {
      const f = document.createDocumentFragment();
      v.split(ISPLIT).forEach((t, i) => {
        if (i % 2) { const im = document.createElement('img'); im.className = 'emi'; im.alt = ''; im.draggable = false; im.src = ICO[t].includes('/') ? 'assets/' + ICO[t] : 'assets/hud/' + ICO[t] + '.webp?v=d3'; f.appendChild(im); }
        else { t = strip(t); if (t) f.appendChild(document.createTextNode(t)); }
      });
      return p.replaceChild(f, n);
    }
    const s = strip(v); if (s !== v) n.nodeValue = s;
  };
  const fixEl = el => { for (const a of ATTR) { const v = el.getAttribute(a); if (v) { const s = (a === 'placeholder' || a === 'title' ? hard : strip)(v); if (s !== v) el.setAttribute(a, s); } }
    if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) { const s = strip(el.value); if (s !== el.value) el.value = s; } };
  const walk = root => {
    if (root.nodeType === 3) return fixText(root);
    if (root.nodeType !== 1) return;
    if (root.tagName === 'SCRIPT' || root.tagName === 'STYLE') return;
    fixEl(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => n.nodeType === 1 && (n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.tagName === 'TEXTAREA') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const texts = [];   // fix after the walk: swapping in an icon detaches the node the walker stands on
    for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? texts.push(n) : fixEl(n);
    texts.forEach(fixText);
  };
  const mo = new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') { const pe = m.target.parentElement; if (pe && pe.tagName !== 'TEXTAREA') fixText(m.target); }
      else if (m.type === 'attributes') fixEl(m.target);
      else for (const n of m.addedNodes) walk(n);
    }
  });
  const start = () => { walk(document.body); document.title = strip(document.title); mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR }); };
  document.body ? start() : document.addEventListener('DOMContentLoaded', start);
})();
