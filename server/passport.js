'use strict';

const activities = new Set(['fish', 'pray', 'harvest', 'cooked', 'jobDone', 'crafted', 'trash']);
const minute = 60000;
const localDay = t => Math.floor((t + 420 * minute) / (1440 * minute));
const evening = t => Math.floor(t / (60 * minute) + 7) % 24 === 20;

function record(a, key, time, online, areaId, mark, notify) {
  if (!activities.has(key) || a.guest || !a.login || !a.ws) return;
  const day = localDay(time);
  const book = a.passport ||= { days: 0, pairs: 0 };
  if (book.last !== day) {
    book.last = day;
    book.days++;
    if (book.days > 1) notify(a, `สะสมตราชาวเมืองครบ ${book.days} วันแล้ว ดูสมุดได้ในหน้ารางวัล`, "📒");
    mark(a);
  }
  if (key !== 'fish' || !evening(time)) return;
  const area = areaId(a);
  if (!area) return;
  // Keep catch locations in memory only. A player can help another even after earning a star.
  a._eveningCatch = { time, area, x: a.x, y: a.y };
  for (const other of online.values()) {
    const c = other._eveningCatch;
    if (!c || other === a || !other.ws || other.guest || !other.passport || c.area !== area ||
        time < c.time || time - c.time > 5 * minute || Math.hypot(a.x - c.x, a.y - c.y) > 12) continue;
    for (const player of [a, other]) {
      const p = player.passport;
      if (p.pairDay === day) continue;
      p.pairDay = day;
      p.pairs++;
      notify(player, "ตกปลาคู่สำเร็จ ได้ดาวชาวเมืองเพิ่ม 1 ดวง", "⭐");
      mark(player);
    }
  }
}

function view(a, time) {
  if (a.guest || !a.login) return null;
  const p = a.passport, day = localDay(time);
  return { days: p?.days || 0, today: p?.last === day, pairs: p?.pairs || 0,
    paired: p?.pairDay === day, evening: evening(time) };
}
module.exports = { record, view };
