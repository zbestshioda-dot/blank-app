// usage: node tools/css_dedupe.js public/css/<file>.css public/css/<file>.css   (needs postcss: npm i --no-save postcss)
// Safe CSS clean-up: in the SAME context (same @media/@supports/parent chain) and the SAME selector,
// an earlier declaration of a property is dropped when a later one sets the same property with
// equal-or-stronger importance (it can never win). Skips fallbacks (dvh/svh/lvh, color-mix, vendor
// prefixes, @supports) so old browsers keep their backup value. Then drops rules left empty.
const postcss = require('postcss'), fs = require('fs');
const f = process.argv[2], css = fs.readFileSync(f, 'utf8'), root = postcss.parse(css);
const ctx = n => { const c = []; for (let p = n.parent; p && p.type !== 'root'; p = p.parent) c.unshift(p.type === 'atrule' ? '@' + p.name + ' ' + p.params.replace(/\s+/g, '') : p.selector.replace(/\s+/g, ' ')); return c.join(' > '); };
const risky = d => /^-/.test(d.prop) || /dvh|svh|lvh|color-mix|-webkit-|-moz-|\bvar\(--[a-z0-9-]+,/.test(d.value) || /@supports/.test(ctx(d.parent) + ' ' + ctx(d));
const groups = new Map();
root.walkRules(r => { if (r.parent.type === 'atrule' && /keyframes/.test(r.parent.name)) return; const k = ctx(r) + ' || ' + r.selector.replace(/\s+/g, ' ').trim(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
let removed = 0, emptied = 0;
for (const rules of groups.values()) {
  const decls = []; for (const r of rules) r.each(n => { if (n.type === 'decl') decls.push(n); });
  // walk from the end: remember the strongest later setting per property
  const later = new Map();
  for (let i = decls.length - 1; i >= 0; i--) { const d = decls[i], p = d.prop.toLowerCase(), L = later.get(p);
    if (L && (L.important || !d.important) && !risky(d) && !risky(L)) { d.remove(); removed++; continue; }
    if (!L || (d.important && !L.important)) later.set(p, d); }
}
root.walkRules(r => { if (!r.nodes.length) { r.remove(); emptied++; } });
root.walkAtRules(a => { if (a.nodes && !a.nodes.length && !/font-face|import/.test(a.name)) a.remove(); });
fs.writeFileSync(process.argv[3], root.toString());
console.log('removed decls', removed, 'empty rules', emptied);
