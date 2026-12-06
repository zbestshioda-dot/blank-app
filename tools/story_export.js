'use strict';
// node tools/story_export.js [outDir]  → every story line in the game as plain text, one file per story, each line numbered
// (for making a picture per line). Speaker names come from the townsfolk list. Player answers ({q1}…) and {n} stay as placeholders.
const fs = require('fs'), path = require('path'), R = p => path.join(__dirname, '..', p);
const OUT = process.argv[2] || R('story_export');
const D = require(R('server/data.js'));
const NAME = Object.fromEntries([...D.FOLK.town, ...D.FOLK.housing, ...require(R('server/deskfolk'))].map(p => [p.id, String(p.name).replace(/\s*\(.*$/, '')]));
NAME.choei = NAME.choei || 'ตาเฉย';
const TH = /[฀-๿]/, SKIP = new Set(['title', 'icon', 'bg', 'id', 'at', 'area', 'item', 'stat', 'mg', 'if', 'f', 'k', 'tone', 'img', 'spr', 'ph']);
const clean = s => String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function dump(name, src) {
  const out = []; let n = 0;
  const walk = (o, npc, key, depth) => {
    if (typeof o === 'string') {
      if (!TH.test(o) || SKIP.has(key)) return;
      const m = o.match(/^@([a-z0-9_]+):(.*)$/i), who = m ? m[1] : (['lines', 'endLines', 'L', 'r', 'rs', 'none', 'win', 'lose'].includes(key) ? npc : null);
      const tag = ['t', 'name'].includes(key) ? '## ' : key === 'label' ? '(ภารกิจ) ' : key === 'q' ? '(คำถาม) ' : key === 'hint' ? '(คำใบ้) ' : '';
      if (tag === '## ') return out.push('', `## ${clean(o)}`);
      out.push(`${String(++n).padStart(4, '0')} | ${who ? (NAME[who] || who) : 'บรรยาย'} | ${tag}${clean(m ? m[2] : o).replace(/^@[^:]+:/, '')}`);
      return;
    }
    if (Array.isArray(o)) {
      if (o.length === 2 && typeof o[1] === 'string' && (typeof o[0] === 'string' && !TH.test(o[0]) || o[0] === 0)) return walk(o[0] ? `@${o[0]}:${o[1]}` : o[1], npc, 'lines', depth);   // [speaker, line] pairs
      return o.forEach(x => walk(x, npc, key, depth + 1));
    }
    if (o && typeof o === 'object') {
      const who = o.npc || o.who || o.o || npc;
      for (const [k, v] of Object.entries(o)) if (typeof v !== 'function') walk(v, who, k, depth + 1);
    }
  };
  walk(src, null, '', 0);
  if (!n) return 0;
  fs.writeFileSync(path.join(OUT, name + '.txt'), `# ${name}\n# เลขบรรทัด | ผู้พูด | ข้อความ   ({n} = ชื่อผู้เล่น · {q1}…{q7} = คำตอบของผู้เล่นในซีซัน 3)\n${out.join('\n')}\n`);
  return n;
}

fs.mkdirSync(OUT, { recursive: true });
const MS = require(R('server/mainstory')), S3 = require(R('server/season3'));
const files = [
  ['01_season1_main', { CH: MS.CH, ENDS: MS.ENDS }], ['02_season1_epilogue', MS.EPILOGUE], ['03_season2', MS.S2], ['04_season2_daily_letters', MS.S2_DAILY],
  ['05_season3', { QUESTIONS: { npc: 'choei', q: S3.Q }, CARE: { npc: 'somjai', lines: S3.CARE }, CH: S3.CH, LETTER: S3.LETTER }]
];
const ST = require(R('server/stories'));
for (const [id, arc] of Object.entries(ST)) if (arc && typeof arc === 'object') files.push([`10_townsfolk_${id}`, arc]);
for (const f of ['misstory', 'moments']) { try { files.push([`20_${f}`, require(R('server/' + f))]); } catch { } }
let total = 0; const idx = [];
for (const [name, src] of files) { const n = dump(name, src); if (n) { total += n; idx.push(`${name}.txt — ${n} บรรทัด`); } }
fs.writeFileSync(path.join(OUT, '00_README.txt'), `เนื้อเรื่องทั้งหมดของ Lifetown (ชีวิตนี้เลือกได้)
ทุกไฟล์: เลขบรรทัด | ผู้พูด | ข้อความ  · "บรรยาย" = ฉากเล่าเรื่อง ไม่มีคนพูด · (ภารกิจ)/(คำถาม)/(คำใบ้) = ข้อความหน้าภารกิจ ไม่ต้องทำรูป
ตั้งชื่อรูปตามไฟล์ + เลขบรรทัด เช่น 05_season3_0012.png แล้วส่งกลับมา จะได้ใส่ตรงบรรทัดได้

ตัวอย่างพรอมต์ (ภาพประกอบฉาก ไม่มีตัวหนังสือในภาพ):
"Warm anime-style illustration of a small Thai seaside town, cozy and slightly melancholic, soft golden light.
 Scene: <แปลข้อความบรรทัดนั้นเป็นภาษาอังกฤษ>. Character: <ผู้พูด>. 16:9, no text, no logos."

รวม ${total} บรรทัด
${idx.join('\n')}
`);
console.log(`ok ${total} lines in ${idx.length} files → ${OUT}`);
