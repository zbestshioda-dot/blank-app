'use strict';
// 🌐 Finds Thai texts with values glued in (`ได้ ${n} LC`) and turns each into a template key: "ได้ {} LC".
// HTML tags split a template into the separate text pieces the page shows. Used by tools/lang_missing.js.
const TH = /[฀-๿]/;
// all template literals in src (nested ones too), as lists of parts: strings = text, null = a ${...} value
function templates(src) {
  const out = [];
  const lit = i => {   // src[i] === '`'; returns index after the closing backtick
    const parts = []; let cur = ''; i++;
    while (i < src.length && src[i] !== '`') {
      if (src[i] === '\\') { cur += src[i + 1] === 'n' ? '\n' : src[i + 1]; i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') { parts.push(cur, null); cur = ''; i = expr(i + 2); continue; }
      cur += src[i++];
    }
    parts.push(cur); out.push(parts); return i + 1;
  };
  const expr = i => {   // inside ${ ... }: skip to the matching }, reading nested strings / templates
    let d = 1;
    while (i < src.length && d) {
      const c = src[i];
      if (c === '`') { i = lit(i); continue; }
      if (c === "'" || c === '"') { const q = c; i++; while (i < src.length && src[i] !== q) i += src[i] === '\\' ? 2 : 1; i++; continue; }
      if (c === '{') d++; else if (c === '}') d--;
      i++;
    }
    return i;
  };
  for (let i = 0; i < src.length;) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 2; if (i < 2) break; continue; }
    if (c === "'" || c === '"') { const q = c; i++; while (i < src.length && src[i] !== q && src[i] !== '\n') i += src[i] === '\\' ? 2 : 1; i++; continue; }
    if (c === '`') { i = lit(i); continue; }
    i++;
  }
  return out;
}
// template parts → the text pieces between HTML tags that hold a value and Thai: "รอบที่ {} · ความจริง {}/5"
function keys(src) {
  const ks = new Set();
  for (const parts of templates(src)) {
    let seg = '';
    const flush = () => { const t = seg.trim(); if (t.includes('{}') && TH.test(t.replace(/\{\}/g, '')) && t.length < 300) ks.add(t); seg = ''; };
    for (const p of parts) {
      if (p === null) { seg += '{}'; continue; }
      const bits = p.split(/<[^>]*>/);   // a tag ends one text piece and starts the next
      bits.forEach((b, j) => { if (j) flush(); seg += b; });
    }
    flush();
  }
  return [...ks].filter(k => !/[<>]/.test(k));   // a cut tag (a ${...} inside a tag) is not page text
}
module.exports = { templates, keys };
