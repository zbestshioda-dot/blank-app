'use strict';
// 📖 Walks every way through the story: can each ending be reached, is there always a choice, do the words fit? node jiw/tools/story.js
const { STORY: S, endsOf } = require('../story/story'), bad = [], len = s => s.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, '').length, WHO = ['-', 'ยาย', 'ตา', 'แตงโม', 'ฝ้าย', 'ต้น', 'เรา'];
const flags = new Set(), text = (l, id) => { const m = l.match(/^(?:(\w+)\?)?([^|]+)\|(.+)$/); if (!m || !WHO.includes(m[2])) bad.push(`${id}: แถวผิดรูป ${l}`); else { if (m[1] && !flags.has(m[1])) bad.push(`${id}: ไม่มีใครเลือก ${m[1]} มาก่อน`); if (len(m[3]) > 62) bad.push(`${id}: ยาวไป ${m[3]}`); } };
for (const c of S.ch) { c.l.forEach(l => text(l, c.id)); if (c.c.map(x => x.m).sort().join('') !== 'gkt') bad.push(`${c.id}: ต้องมีครบสามใจ`); for (const o of c.c) { text(o.r, c.id); if (len(o.t) > 18) bad.push(`${c.id}: ปุ่มยาว ${o.t}`); if (flags.has(o.f)) bad.push(`ธงซ้ำ ${o.f}`); flags.add(o.f); } }
S.last.l.forEach(l => text(l, 'last')); S.end.forEach(e => { e.l.forEach(l => text(l, e.id)); if (len(e.card) > 18) bad.push(`${e.id}: ปุ่มยาว`); });
const n = {}, sizes = {}, pick = {}; let ways = 0;
(function go(i, g, k, t, f) { if (i === S.ch.length) { ways++; const o = endsOf(g, k, t, f); if (new Set(o).size !== o.length) bad.push('ซ้ำ'); sizes[o.length] = (sizes[o.length] || 0) + 1; o.forEach(e => { n[e.id] = (n[e.id] || 0) + 1; pick[e.id] = (pick[e.id] || 0) + 1 / o.length; }); return; } for (const c of S.ch[i].c) go(i + 1, g + (c.m === 'g'), k + (c.m === 'k'), t + (c.m === 't'), { ...f, [c.f]: 1 }); })(0, 0, 0, 0, {});
console.log(`ทุกเส้นทาง ${ways} แบบ · จำนวนทางเลือกคืนสุดท้าย ${JSON.stringify(sizes)}`); console.log('ฉากจบ | มีให้เลือกในกี่เส้นทาง | ถ้าเลือกมั่วทั้งเรื่อง');
for (const e of S.end) { if (!n[e.id]) bad.push(`ไปไม่ถึง ${e.id}`); console.log(`${e.t} | ${(100 * (n[e.id] || 0) / ways).toFixed(0)}% | ${(100 * (pick[e.id] || 0) / ways).toFixed(0)}%`); }
if (sizes[1] || sizes[0]) bad.push('บางเส้นทางไม่มีทางเลือก');
console.log(bad.length ? bad.join('\n') : 'ok  ทุกฉากจบไปถึงได้ และทุกเส้นทางมีทางเลือก'); process.exitCode = bad.length ? 1 : 0;
