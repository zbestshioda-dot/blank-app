'use strict';
// Run the phone event handlers against disposable elements without starting a browser.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:fs').readFileSync(require.resolve('../public/wallpaper.js'), 'utf8');
const events = {}, motion = { matches: false };
const apps = ['แผนที่', 'Quest'].map(textContent => ({ textContent, style: {} }));
const page = { scrollHeight: 200, clientHeight: 100, scrollTop: 50 };
let search, empty, scroll, rotate;
const pages = {
  children: apps, clientWidth: 240, scrollLeft: 0, matches: () => false,
  closest: () => true, scrollTo: opts => { scroll = opts; },
  classList: { contains: () => search, toggle: (_, on) => { search = on; } },
  parentNode: { classList: { toggle() {} } },
  querySelectorAll: () => apps, querySelector: () => empty, appendChild: node => { empty = node; }
};
const document = {
  addEventListener: (type, fn) => { events[type] = fn; }, querySelector: () => pages,
  createElement: () => ({ remove() { empty = null; } })
};
vm.runInNewContext(src.slice(src.indexOf('let phPg ='), src.indexOf('// 📱 drawn app icons')), {
  document, matchMedia: () => motion, performance: { now: () => 1000 },
  setInterval: fn => { rotate = fn; }, tr: key => key === 'ไม่พบแอปชื่อ' ? 'No app named' : key
});
function wheel(deltaX, deltaY) {
  scroll = null;
  pages._wT = 0;
  events.wheel({ target: { closest: selector => selector === '.phPages' ? pages : page },
    deltaX, deltaY, preventDefault() {} });
  return scroll;
}
const find = value => events.input({ target: { value, classList: { contains: () => true } } });
assert.equal(wheel(0, 1), null);
page.scrollTop = 100;
assert.equal(wheel(0, 1).left, 240);
find(' QUEst ');
assert.deepEqual(apps.map(app => app.style.display), ['none', '']);
assert.equal(wheel(0, 1), null);
find('missing');
assert.equal(empty.textContent, 'No app named "missing"');
find('แผน');
assert.equal(empty, null);
assert.deepEqual(apps.map(app => app.style.display), ['', 'none']);
find('');
assert.deepEqual(apps.map(app => app.style.display), ['', '']);
assert.equal(wheel(1, 0).behavior, 'smooth');
motion.matches = true;
assert.equal(wheel(1, 0).behavior, 'instant');
scroll = null;
rotate();
assert.equal(scroll, null);
motion.matches = false;
rotate();
assert.equal(scroll.left, 240);
console.log('ok   phone search, scroll boundaries and reduced motion');
