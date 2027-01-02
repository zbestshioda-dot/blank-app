'use strict';
// 🌱 newcomers (v2, from the "first ten minutes" update): who counts, what they did first, the funnel for the admin stats.
// Pure (no sockets/DB) so newbie.test.js can run it. State lives in a.nb = { p, t0, v, ev, egg, g2, f1, done } (saved with nb).
const NBV = 2;
const CLIENT_EV = ['tut', 'talk', 'card'];                                     // only the phone knows these (sent as 'nbev')
const SERVER_EV = ['move', 'cast', 'early', 'bite', 'hook', 'fish1', 'fishSale', 'egg', 'day2', 'job', 's0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'];
const STEP_NAMES = ['ได้เบ็ด', 'ตกปลาตัวแรก', 'ขายปลา', 'ทักทาย (แชทหรือชาวเมือง)', 'ซื้อของชิ้นแรก', 'ตั้งชื่อไข่', 'แวะร้านอุปกรณ์'];   // step 6 (was 'pat the egg') is now the first job: counted by its own 'job' mark

const start = t => ({ p: [], t0: t, v: NBV, ev: {} });
const isV2 = a => !!a?.nb && a.nb.v === NBV;

function mark(a, key, t) {
  if (!isV2(a) || !(CLIENT_EV.includes(key) || SERVER_EV.includes(key))) return false;
  const ev = a.nb.ev || (a.nb.ev = {});
  if (ev[key]) return false;
  ev[key] = t; return true;
}

// 🧭 where a newcomer got lost during the first steps (public/stuck.js saw it): each goal + reason once, kept in nb.sk
const SK_GOALS = ['pier', 'fish', 'sell', 'veg', 'job', 'work1', 'furn', 'egg', 'chat', 'story'], SK_WHY = ['tap', 'away', 'long'];
function stuckAt(a, g, w) {
  if (!isV2(a) || !SK_GOALS.includes(g) || !SK_WHY.includes(w)) return false;
  const k = g + ':' + w, L = a.nb.sk || (a.nb.sk = []); if (L.includes(k)) return false;
  L.push(k); return true;   // (30 at most: the two lists above)
}
// 📊 of the newcomers of the last 30 days: who was lost at which goal, and at which goal those stopped who have been away for a day with their first steps unfinished
function stuckView(list, t, dayNumOf) {
  const L = list.filter(a => isV2(a) && a.ob?.v === 2 && t - a.nb.t0 < 30 * 86400e3), rows = {}, row = g => rows[g] || (rows[g] = { lost: 0, tap: 0, away: 0, long: 0, left: 0 });
  let left = 0;
  for (const a of L) {
    const gs = new Set(); for (const k of a.nb.sk || []) { const [g, w] = k.split(':'); if (!SK_GOALS.includes(g) || !SK_WHY.includes(w)) continue; row(g)[w]++; gs.add(g); }
    for (const g of gs) row(g).lost++;
    const on = !a.ob.done, g = on ? ['pier', 'fish', 'sell'][a.ob.s || 0] : a.nx?.w ? a.nx.g : ''; if (!a.ws && dayNumOf(t) - Math.max(dayNumOf(a.nb.t0), ...(a.seen || [])) > 1 && SK_GOALS.includes(g)) { row(g).left++; left++; }
  }
  return { n: L.length, left, rows: SK_GOALS.filter(g => rows[g]).map(g => [g, rows[g]]) };
}

const realMove = (a, t) => t - (a.loginAt || 0) >= 3000;   // the first moves after login are the spawn being placed, not the player

// 🥚 the egg that hatches tomorrow: earned with the first three steps (rod, first fish, sell), in any order
const eggDue = a => isV2(a) && !a.nb.egg && (a.nb.p?.[0] || 0) >= 1 && (a.nb.p?.[1] || 0) >= 1 && (a.nb.p?.[2] || 0) >= 1;
// 🥚 hatches 30 min – 2 h after it is earned (old eggs without `at`: the next day)
const EGG_WAIT = [30 * 60e3, 120 * 60e3];
const eggAt = t => t + EGG_WAIT[0] + Math.floor(Math.random() * (EGG_WAIT[1] - EGG_WAIT[0]));
const eggReady = (a, day, t = Date.now()) => isV2(a) && !!a.nb.egg && !a.nb.egg.h && (a.nb.egg.at ? t >= a.nb.egg.at : day > a.nb.egg.d);
// 🔔 hatched while its owner is away: said once (`s`); it comes out at the next login as always
const eggCall = (a, day, t) => eggReady(a, day, t) && t - a.nb.egg.at < 864e5 && !a.nb.egg.s && !a.ws && !!a.push?.length;   // (not eggs from long ago)
// 🎁 the day-2 gift: the first login on any Thai day after signing up (no gems: not worth farming accounts)
const GIFT2 = { money: 500, items: { bento: 2 }, vehicle: 'escoot' };
const giftDue = (a, day, signupDay) => isV2(a) && !a.nb.g2 && day > signupDay;
// what the phone gets: v2 all through the signup day and until the egg hatches; older newcomers keep the old { p } while unfinished
function view(a, day, signupDay) {
  const S = a?.nb; if (!S) return null;
  if (!isV2(a)) return S.done ? null : { p: S.p };
  if (S.done && day !== signupDay && !(S.egg && !S.egg.h) && !(S.cs > 0)) return null;
  return { p: S.p, t0: S.t0, v: S.v, done: S.done || 0, egg: S.egg || null, g2: S.g2 || null, f1: S.f1 ? 1 : 0, cs: S.cs || 0 };   // cs: 🧭 coach step (coach.js)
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

// Only completed Thai calendar days. Weight cohorts by people, not by calendar date.
function retention(newN, returns, delay) {
  let eligible = 0, returned = 0;
  const daily = newN.map((n, i) => {
    if (!n || i + delay >= newN.length - 1) return null;
    eligible += n;
    returned += returns[i];
    return Math.round(100 * returns[i] / n);
  });
  return { daily, eligible, returned, pct: eligible ? Math.round(100 * returned / eligible) : null };
}

// One furthest milestone per player. Historical accounts lack cast telemetry.
function firstTen(list, t) {
  // s2 can also be earned by selling crops. Use confirmed fish sales for the new cohort.
  const stages = ['cast', 'bite', 'hook', 's1', 'fishSale'];
  const counts = Array(stages.length + 1).fill(0);
  let n = 0, early = 0;
  for (const { nb } of list) {
    if (nb?.trackFish !== 2 || t - nb.t0 < 600000 || t - nb.t0 >= 30 * 86400000) continue;
    const reached = key => nb.ev?.[key] >= nb.t0 && nb.ev[key] < nb.t0 + 600000;
    n++;
    if (reached('early')) early++;
    let stage = stages.length;
    while (stage && !reached(stages[stage - 1])) stage--;
    counts[stage]++;
  }
  return { n, counts, early };
}

module.exports = { retention, firstTen, NBV, CLIENT_EV, SERVER_EV, start, isV2, mark, stuckAt, stuckView, funnel, realMove, eggDue, eggCall, eggReady, eggAt, GIFT2, giftDue, view, firstFish, easyFish, pickFirst };
