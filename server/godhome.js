'use strict';
// 👑 the first page of God mode: what waits for an admin, and today in numbers. Plain counting, no names or logins leave it.
const DAY = 864e5, BKK = 7 * 36e5, dayOf = t => new Date(t + BKK).toISOString().slice(0, 10);
// people: all accounts · bugs: reports (rep = about a player) · pay: orders · errs: server errors · sus(a): cheat-watch score · admin(a)
function home({ people, bugs, pay, errs, sus, admin, now }) {
  const d = dayOf(now), S = { on: 0, today: 0, fresh: 0, thb: 0 }, todo = { pay: 0, rep: 0, bug: 0, sus: 0, err: errs };
  for (const a of people) {
    if (!a.login || a.login === '__meta' || admin(a)) continue;
    if (a.ws) S.on++; if (a.lastLogin === d) S.today++; if (a.created && dayOf(a.created) === d) S.fresh++;
    if (sus(a) >= 20 && !(a.ban && (!a.ban.until || a.ban.until > now))) todo.sus++;
  }
  for (const b of bugs) if (!b.done) todo[b.rep ? 'rep' : 'bug']++;
  for (const o of pay) if (o.st === 'review') todo.pay++; else if (o.st === 'paid' && o.paidT && dayOf(o.paidT) === d) S.thb += o.thb || 0;
  return { ...S, todo };
}
// 🎯 a goal of the week (v 0 = back to the suggested one): true = kept
const GOALS = { active: 1e6, newN: 1e6, d1: 100, d7: 100, thb: 1e8 };
function goal(G, k, v) {
  if (!Object.hasOwn(GOALS, k) || !Number.isFinite(v = +v) || v < 0 || v > GOALS[k]) return false;
  if (v) G[k] = Math.round(v * 10) / 10 || 1; else delete G[k];
  return true;
}
module.exports = { home, goal, dayOf, DAY };
