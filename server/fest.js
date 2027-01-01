'use strict';
// 🎉 festivals: which one is on (FESTS in server/data.js comes back every year by itself, Bangkok dates) and when New Year's midnight falls
const BKK = 7 * 3600e3, DAY = 86400e3;
const yearOf = t => new Date(t + BKK).getUTCFullYear(), midnight = y => Date.parse(`${y}-01-01T00:00:00+07:00`);
function range(f, year) {
  const md = f.lunar ? f.lunar[year] : f.from; if (!md) return null;
  const start = Date.parse(`${year}-${md}T00:00:00+07:00`); return [start, start + f.days * DAY];
}
// force = the admin's preview { id, until, ny }: it comes before the calendar
function current(FESTS, t, force) {
  if (force && t < force.until) { const f = FESTS.find(x => x.id === force.id); if (f) return { f, start: t - 1, end: force.until, test: 1, ny: force.ny }; }
  const y = yearOf(t);
  for (const f of FESTS) for (const yy of [y, y - 1]) { const r = range(f, yy); if (r && t >= r[0] && t < r[1]) return { f, start: r[0], end: r[1] }; }
  return null;
}
// what the page gets; ny = the moment the countdown ends (New Year's Eve, or 13 s into a preview)
function view(F, t) {
  if (!F) return null;
  const v = { id: F.f.id, icon: F.f.icon, name: F.f.name, text: F.f.text, end: F.end };
  if (F.f.id === 'newyear') { const mid = F.ny || midnight(yearOf(t) + 1); if (t < mid && mid - t < DAY * 1.05) v.ny = mid; else if (F.f.after) v.text = F.f.after; }
  return v;
}
// 🎆 the midnight show, asked for every `step` ms: { mid, year, wait } when it is due before the next look (so it starts on the second), or
// at once when the town was down at midnight and came back within 10 minutes
function show(t, step) {
  const y = yearOf(t), next = midnight(y + 1), last = midnight(y);
  return next - t <= step ? { mid: next, year: y + 1, wait: next - t } : t - last < 10 * 60e3 ? { mid: last, year: y, wait: 0 } : null;
}
module.exports = { BKK, range, current, view, show, yearOf };
