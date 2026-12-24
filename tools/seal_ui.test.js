// node tools/seal_ui.test.js : 🏅 the seal on the player page (public/founder.js): the words stay on the ribbon, who sees what, names are safe
const vm = require('vm'), fs = require('fs'), assert = require('assert');
const C = { setInterval() {}, window: {}, FKPOP: {}, clockOff: 0, esc: s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`), pcNum: n => Number(n).toLocaleString('en-US'), Date, Math, Number, String, JSON };
C.pcM = m => `data-m="${C.esc(JSON.stringify(m))}"`; vm.createContext(C);
vm.runInContext(fs.readFileSync(__dirname + '/../public/founder.js', 'utf8') + ';this.art = sealArt; this.btn = sealBtn; this.soon = sealSoon;', C);
for (const lang of ['th', 'en']) for (const no of [1, 42, 427, 3852, 12345]) {   // the ribbon runs from x = 48 to 392
  C.window.LT_LANG = lang; const f = +/font-size="([\d.]+)"/.exec(C.art({ no }))[1], w = (lang === 'en' ? 4 : 3.3) + .45 + .64 * String(no).length;
  assert(f * w <= 323 && f >= 40, `${lang} ${no}: ${f}`); assert(C.art({ no }).includes('>' + no + '</text>'));
}
C.window.LT_LANG = 'th';
assert(C.art({ no: 9, g: 1 }).includes('gold.webp') && C.art({ no: 900 }).includes('red.webp') && !C.art({ adm: 1, g: 1 }).includes('undefined'));
assert.strictEqual(C.btn(null, 'x'), ''); assert.strictEqual(C.btn({ left: 2, n: 5 }, 'x', 1), ''); assert.strictEqual(C.soon({ no: 5 }), ''); assert(C.soon({ left: 2, n: 5 }).includes('2 วัน'));
assert(C.btn({ no: 5, v: 1 }, 'x', 1).includes('pcSeal wait') && !C.btn({ no: 5, v: 2 }, 'x', 1).includes('wait') && !C.btn({ no: 5 }, 'x').includes('wait'), 'only your own, only once');
const h = C.FKPOP.seal({ s: { no: 5, g: 1, at: Date.now() - 5 * 864e5 }, n: '<img onerror=1>' }); assert(!h.includes('<img onerror') && h.includes('คนที่ 5') && /[56] วัน/.test(h)); assert(!C.FKPOP.seal({ s: { no: 5, at: 0 }, n: 'x' }).includes('📅'));
for (const k of ['red', 'gold', 'stamp']) assert(fs.existsSync(`${__dirname}/../public/assets/seal/${k}.webp`), k);
console.log('ok seal page');
