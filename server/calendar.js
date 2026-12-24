'use strict';
// 📅 what the phone's calendar needs to know ahead of time: festivals of the coming months. Pure; index.js adds who is leading what, the page draws the days
const DAY = 864e5, BKK = 7 * 3600e3;
// festivals that are on now or start within `days`: range(f, year) = server/fest.js. Also takes a one-off with its own { start, end }
function fests(list, range, t, days = 130) {
  const y = new Date(t + BKK).getUTCFullYear(), out = [];
  for (const f of list) for (const r of f.start ? [[f.start, f.end]] : [y - 1, y, y + 1].map(yy => range(f, yy))) if (r && r[1] > t && r[0] < t + days * DAY) out.push({ id: f.id, icon: f.icon, name: f.name, text: f.text || '', from: r[0], to: r[1] });
  return out.sort((a, b) => a.from - b.from);
}
// when the election running now closes: every `weeks` weeks, on Monday 00:00 Thai time (wk = this week's Monday, 'YYYY-MM-DD')
const electEnd = (wk, weeks) => { const w = Math.floor(Date.parse(wk) / (7 * DAY)); return Date.parse(wk + 'T00:00:00+07:00') + (weeks - w % weeks) * 7 * DAY; };
module.exports = { fests, electEnd };
