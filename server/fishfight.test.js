'use strict';
// node server/fishfight.test.js — fishing bite window + fight numbers
const assert = require('node:assert/strict');
const { win, fight, loseMsg } = require('./fishfight');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const bamboo = { zone: .2, bar: .25 }, dragon = { zone: .44, bar: .48 };
T('bite window: about 2 s on a bamboo rod', () => assert.equal(win(bamboo, 0, false), 1800));
T('first fish: 3x as long', () => assert.equal(win(bamboo, 0, true), 5400));
T('better rod + level: wider', () => assert.ok(win(dragon, 10, false) > win(bamboo, 0, false)));
T('rare fish swim wilder, drain faster', () => { const a = fight(bamboo, 0, 1, 50, false, 1), b = fight(bamboo, 0, 5, 9000, false, 1); assert.ok(b.pow > a.pow && b.drain > a.drain); assert.ok(b.pow <= .82); });
T('newcomer fish stays easy', () => { const f = fight(bamboo, 0, 5, 9000, true, 1); assert.equal(f.pow, .1); assert.equal(f.min, 300); assert.ok(f.bar > fight(bamboo, 0, 5, 9000, false, 1).bar); });
T('rod = bigger green box', () => assert.ok(fight(dragon, 0, 3, 100, false, 1).bar > fight(bamboo, 0, 3, 100, false, 1).bar));
T('reel = faster fill, slower drain, shorter min', () => { const a = fight(bamboo, 0, 3, 100, false, 1, 0), b = fight(bamboo, 0, 3, 100, false, 1, .9); assert.ok(b.fill > a.fill && b.drain < a.drain && b.min < a.min); assert.equal(b.drain, +(a.drain * .1).toFixed(3)); });
T('junk: weak', () => assert.equal(fight(bamboo, 0, 0, 0, false, 1).pow, .1));
T('lose messages: known, cancel, unknown', () => { assert.match(loseMsg('run'), /หนี/); assert.equal(loseMsg('cancel'), '🎣 เก็บเบ็ดแล้ว'); assert.equal(loseMsg('toString'), 'ปลาหลุดไปแล้ว'); });
