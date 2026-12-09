'use strict';
// 🌱 newcomers (v2, from the "first ten minutes" update): who counts, what they did first, the funnel for the admin stats.
// Pure (no sockets/DB) so newbie.test.js can run it. State lives in a.nb = { p, t0, v, ev, egg, g2, f1, done } (saved with nb).
const NBV = 2;
const CLIENT_EV = ['tut', 'talk', 'card'];                                     // only the phone knows these (sent as 'nbev')
const SERVER_EV = ['move', 'fish1', 'egg', 'day2', 'job', 's0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'];
const STEP_NAMES = ['ได้เบ็ด', 'ตกปลาตัวแรก', 'ขายปลา', 'ทักทายในแชท', 'ซื้อของชิ้นแรก', 'ตั้งชื่อไข่', 'ซื้ออุปกรณ์อาชีพ'];   // step 6 (was 'pat the egg') is now the first job: counted by its own 'job' mark

const start = t => ({ p: [], t0: t, v: NBV, ev: {} });
const isV2 = a => !!a?.nb && a.nb.v === NBV;

function mark(a, key, t) {
  if (!isV2(a) || !(CLIENT_EV.includes(key) || SERVER_EV.includes(key))) return false;
  const ev = a.nb.ev || (a.nb.ev = {});
  if (ev[key]) return false;
  ev[key] = t; return true;
}

const realMove = (a, t) => t - (a.loginAt || 0) >= 3000;   // the first moves after login are the spawn being placed, not the player

// 🥚 the egg that hatches tomorrow: earned with the first three steps (rod, first fish, sell), in any order
const eggDue = a => isV2(a) && !a.nb.egg && (a.nb.p?.[0] || 0) >= 1 && (a.nb.p?.[1] || 0) >= 1 && (a.nb.p?.[2] || 0) >= 1;
// 🥚 hatches 30 min – 2 h after it is earned (old eggs without `at`: the next day)
const EGG_WAIT = [30 * 60e3, 120 * 60e3];
const eggAt = t => t + EGG_WAIT[0] + Math.floor(Math.random() * (EGG_WAIT[1] - EGG_WAIT[0]));
const eggReady = (a, day, t = Date.now()) => isV2(a) && !!a.nb.egg && !a.nb.egg.h && (a.nb.egg.at ? t >= a.nb.egg.at : day > a.nb.egg.d);
// 🎁 the day-2 gift: the first login on any Thai day after signing up (no gems: not worth farming accounts)
const GIFT2 = { money: 500, items: { bento: 2 }, vehicle: 'escoot' };
const giftDue = (a, day, signupDay) => isV2(a) && !a.nb.g2 && day > signupDay;
// what the phone gets: v2 all through the signup day and until the egg hatches; older newcomers keep the old { p } while unfinished
function view(a, day, signupDay) {
  const S = a?.nb; if (!S) return null;
  if (!isV2(a)) return S.done ? null : { p: S.p };
  if (S.done && day !== signupDay && !(S.egg && !S.egg.h)) return null;
  return { p: S.p, t0: S.t0, v: S.v, done: S.done || 0, egg: S.egg || null, g2: S.g2 || null, f1: S.f1 ? 1 : 0 };
}

// 🎣 a v2 newcomer's very first fish is sure to come home: a rare (rarity 3) fish when the pool has one, never lost to timing
const firstFish = a => isV2(a) && !a.nb.f1;
// 🎣 the first 3 fish (the '3 fish' step) are on easy mode: quick bite, long window, weak fish that never gets away
const easyFish = a => isV2(a) && (!a.nb.f1 || (a.nb.p?.[1] || 0) < 1);
function pickFirst(table, items) {
  const fish = table.filter(([id]) => id), rar = id => items[id]?.rar || 1;
  const top = Math.max(0, ...fish.map(([id]) => rar(id)).filter(r => r <= 3)), pick = fish.filter(([id]) => rar(id) === top);
  return (pick.length ? pick : fish).sort((x, y) => y[1] - x[1])[0]?.[0] || null;
}

// the admin funnel: of the v2 newcomers, how many reached each moment; back = came again on a later day
function funnel(list, dayNumOf) {
  const L = list.filter(isV2), has = k => L.filter(a => a.nb.ev?.[k] || k === 's0' && (a.nb.p?.[0] || 0) >= 1).length;   // the rod comes at signup (older accounts were never marked)
  const rows = [['สมัคร', L.length], ['ปิดบทสอน', has('tut')], ['เดินครั้งแรก', has('move')], ['คุย NPC', has('talk')],
    ...STEP_NAMES.map((n, i) => [n, has('s' + i)]), ['ได้ไข่', has('egg')], ['สมัครงานแรก', has('job')], ['เห็นการ์ดพรุ่งนี้', has('card')]];
  const back = L.filter(a => (a.seen || []).some(d => d > dayNumOf(a.nb.t0))).length;
  return { n: L.length, rows, back };
}

module.exports = { NBV, CLIENT_EV, SERVER_EV, start, isV2, mark, funnel, realMove, eggDue, eggReady, eggAt, GIFT2, giftDue, view, firstFish, easyFish, pickFirst };
