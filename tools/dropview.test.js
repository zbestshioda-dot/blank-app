'use strict';
// 👗 node tools/dropview.test.js: the page's side of the Friday outfits: what is on the shelf, the update list, the row on "วันนี้", a phone with a wrong clock
const fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert'), DROP = require('../server/outfitdrop'), D = require('../server/data');
let T = 0; class Dt extends Date { static now() { return T; } }
const defs = JSON.parse(JSON.stringify(D.OUTFITS)), ctx = vm.createContext({ Date: Dt, G: { drop: DROP.LIST, outfitDefs: defs }, me: {}, panel: null, clockOff: 0, NEWS: [{ v: '2027-01-05x', items: [''] }, { v: '2027-01-01y', items: [''] }, { v: '2026-12-29z', items: [''] }], CAL_M: ['มกราคม', 'กุมภาพันธ์', 'มีนาคม'], FN: {}, esc: String, fkRow: (i, t, s) => t + '|' + s, setInterval: f => { ctx.tick = f; }, dropCardN: 0, nbQuiet: () => true, refreshPanel() { } });
vm.runInContext(fs.readFileSync(path.join(__dirname, '../public/dropview.js'), 'utf8') + ';this.X={dropInit,dropBox,dropRow,dropNew,dropIds}', ctx); const X = ctx.X, at = DROP.LIST.map(r => r.at), open = () => Object.keys(defs).filter(k => /^island/.test(k) && !defs[k].nosale).length, ids = () => ctx.NEWS.map(n => n.v).join();
T = at[0] - 3600e3; X.dropInit(); A.equal(open(), 0); A.equal(ids(), '2027-01-05x,2027-01-01y,2026-12-29z'); A(!X.dropNew()); A(/กำลังมา/.test(X.dropBox()) && /ศุกร์ 1 มกราคม/.test(X.dropBox())); A(/^วันนี้ 18:00/.test(X.dropRow()));
T = at[0] + 1000; ctx.tick(); A.equal(open(), 12); A.equal(ids(), '2027-01-05x,drop-2027-01-01,2027-01-01y,2026-12-29z'); A(/^👗 วันนี้/.test(ctx.NEWS[1].items[0])); A.equal(X.dropNew().nm, DROP.LIST[0].nm); A(/รอบหน้า/.test(X.dropBox()) && /ศุกร์ 8 มกราคม/.test(X.dropBox())); A(/เข้าร้านแล้ว/.test(X.dropRow()));
T = at[0] + 3 * 864e5; X.dropInit(); A.equal(ids().split('drop').length, 2, 'one line a round'); A(!/วันนี้/.test(ctx.NEWS[1].items[0])); A.equal(X.dropRow(), '');
T = at[9] + 8 * 864e5; ctx.tick(); A.equal(open(), 120); A.equal(X.dropBox(), '', 'after the last round the shop is as before'); A.equal(ctx.NEWS.filter(n => /^drop/.test(n.v)).length, 10);
ctx.clockOff = at[0] - 5000 - T; ctx.tick(); A.equal(open(), 0, "the server's clock counts, not the phone's"); A(!/drop/.test(ids()));
console.log('ok   friday outfits: shelf, update list, today, clock');
