'use strict';
// 📰 the town paper (out of index.js, 23 Dec): the news as they happen, which of yesterday's leads the front page, who stands in its picture.
// logs = { day: [text, …] }, who = { day: { text: [login, …] } } (the people of a story; 'npc:<id>' = one of the townsfolk)
const KEEP = 3, MAX = 40, SHOW = 12, ADS = 8, LEN = 140;
const dayDiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5), dayBefore = d => new Date(Date.parse(d) - 864e5).toISOString().slice(0, 10);
function add(logs, who, today, text, { d = today, by = [] } = {}) {
  const t = String(text).slice(0, LEN), L = logs[d] || (logs[d] = []); L.push(t); if (L.length > MAX) L.shift();
  if (by.length) (who[d] || (who[d] = {}))[t] = by.slice(0, 2);
  for (const M of [logs, who]) for (const k of Object.keys(M)) if (dayDiff(today, k) > KEEP) delete M[k];
}
// the front page goes to the first of these that happened yesterday (the newest, when there are two); a goal the town missed leads only when nothing else did
const LEAD = ['💍', '👶', '🔱', '🏗️', '🗺️', '🌅', '🤝', '🚌', '💘', '🏮', '🏢', '🪑'];
function lead(items) {
  let at = -1, best = 99;
  items.forEach((x, i) => { const k = LEAD.findIndex(e => x.startsWith(e)), r = /ไม่ทันครบ|ไม่มีเจ้าถิ่น/.test(x) ? 50 : k < 0 ? 40 : k; if (r <= best) { best = r; at = i; } });
  return at;
}
// what everybody is sent. seen(login) = what others see of a person ({ n, g, lk, of }) or null: a login itself never leaves the server
function view({ logs, who, ads, today, rich, bday, seen }) {
  const y = dayBefore(today), all = logs[y] || [], L = lead(all), items = all.slice(-SHOW), out = all.length - items.length;
  if (L >= 0 && L < out) items[0] = all[L];   // the story of the day is never cut off by a busy evening
  const top = L < 0 ? -1 : Math.max(0, L - out);
  return { t: 'paper', d: today, y, items, top, who: (who[y]?.[items[top]] || []).map(seen).filter(Boolean), ads: (ads || []).slice(-ADS).map(a => ({ by: a.by, text: a.text, gold: a.gold ? 1 : 0, t: a.t, ch: a.l ? seen(a.l) : null })), rich: rich.map(([n, m, l]) => [n, m, l ? seen(l) : null]), bday };
}
module.exports = { add, lead, view, dayDiff, KEEP, MAX, SHOW };
