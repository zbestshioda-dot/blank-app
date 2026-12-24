// node tools/popinput.test.js : a pop-up that redraws while you type keeps your text and the cursor (player report, 24 Dec: the shares box lost it after every digit)
const vm = require('vm'), fs = require('fs'), assert = require('assert');
const doc = { activeElement: null }; let pop = null;
const input = (id, value) => ({ id, value, defaultValue: value, selectionStart: null, focus() { doc.activeElement = this; }, setSelectionRange(a) { this.selectionStart = a; } });
const el = () => { const e = { id: '', _h: '', kids: [], firstChild: {}, addEventListener() {}, remove() { pop = null; }, querySelector: q => q[0] === '#' ? e.kids.find(k => k.id === q.slice(1)) || null : null, querySelectorAll: () => e.kids };
  Object.defineProperty(e, 'innerHTML', { set(h) { doc.activeElement = null; e._h = h; e.kids = [...h.matchAll(/<input id="(\w+)" value="([^"]*)"/g)].map(m => input(m[1], m[2])); } }); return e; };
doc.createElement = el;
const C = { document: doc, performance: { now: () => 0 }, panelOpenT: 0, FN: {}, FX: { play() {} }, svJ: JSON.stringify, bindPanel() {}, console, panel: { pop: { k: 'x' } }, $: q => q === '#fkPop' ? pop : q === '#panel' ? { append(e) { pop = e; } } : null };
vm.createContext(C); const src = fs.readFileSync(__dirname + '/../public/people.js', 'utf8'), a = src.indexOf('const FKPOP = {}'), b = src.indexOf('Object.assign(FN, {', a); assert(a > 0 && b > a);
vm.runInContext(src.slice(a, b) + ';this.draw = fkPopDraw; this.POP = FKPOP;', C);
let price = 1; C.POP.x = () => `<input id="q" value="${C.panel.q ?? 10}"><p>${price}</p>`; C.draw();
const q = () => pop.kids[0], type = v => { q().value = C.panel.q = v; };
q().focus(); for (const v of ['1', '12', '125', '12', '']) { type(v); price++; C.draw(); assert.strictEqual(q().value, v); assert.strictEqual(doc.activeElement, q(), `the cursor is gone after "${v}"`); }
C.POP.x = () => `<input id="q" value="old"><p>${price}</p>`; delete C.panel.q; C.draw(); q().focus(); q().value = 'my words'; q().selectionStart = 2; price++; C.draw();
assert.strictEqual(q().value, 'my words'); assert.strictEqual(q().selectionStart, 2); assert.strictEqual(doc.activeElement, q());
doc.activeElement = null; price++; C.draw(); assert.strictEqual(q().value, 'my words'); assert.strictEqual(doc.activeElement, null, 'nobody was typing: no keyboard pops up');
assert(pop._h.includes('animation:none'), 'a redraw must not slide in again (24 Dec: the window shook while typing)'); C.panel.pop = { k: 'y' }; C.POP.y = () => 'other'; C.draw(); assert(!pop._h.includes('animation:none'), 'another window does');
console.log('ok pop-up inputs');
