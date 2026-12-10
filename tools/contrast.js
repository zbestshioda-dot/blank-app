// node tools/contrast.js <fg> <bg> [<fg> <bg> …] — WCAG contrast ratio for each pair (HEX like #5b3a1f), ok if ≥ 4.5
const L = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0); };
const a = process.argv.slice(2); if (a.length < 2 || a.length % 2) { console.log('usage: node tools/contrast.js #fg #bg [...]'); process.exit(1); }
let bad = 0;
for (let i = 0; i < a.length; i += 2) { const [x, y] = [L(a[i]), L(a[i + 1])]; const r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); const ok = r >= 4.5 ? 'ok  ' : r >= 3 ? 'big ' : 'FAIL'; if (r < 4.5) bad++; console.log(`${ok} ${r.toFixed(2)}:1  ${a[i]} on ${a[i + 1]}`); }
process.exit(bad ? 1 : 0);
