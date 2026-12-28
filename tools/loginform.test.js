'use strict';
// login page: every reason the server gives for a refused login has its one-tap fix, and the townsfolk's lines match their picture + English
const fs = require('fs'), path = require('path'), assert = require('assert/strict'), rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const why = new Set([...require('./server_src').src().matchAll(/fail\(ws, .+?, '([a-z]+)'\);/g)].map(m => m[1])), form = rd('public/loginform.js'), fix = form.match(/const LG_FIX = \{([\s\S]*?)\};\n/)[1];
assert.deepEqual([...why].sort(), ['noid', 'pin', 'taken']); for (const w of why) assert.match(fix, new RegExp(`\\b${w}: \\[`), 'no fix button for ' + w);
const src = rd('public/loadscr.js'), folk = [...src.match(/says: \[(.*?)\]/)[1].matchAll(/'(.*?)'/g)].map(m => m[1]), h = +src.match(/ h: (\d+)/)[1], b = fs.readFileSync(path.join(__dirname, '../public/assets/login/folk.webp'));
const x = b.indexOf('VP8X'), l = b.indexOf('VP8L'), tall = 1 + (x > 0 ? b.readUIntLE(x + 15, 3) : b.readUInt32LE(l + 9) >>> 14 & 0x3fff);   // the picture's height, from the file's head
assert.equal(tall, folk.length * h, 'folk.webp: one row per person');
const en = rd('public/lang.js'); for (const t of [...folk, 'ชีวิตนี้', 'ก็ได้', 'ปั้นได้!', 'พิมพ์ PIN ได้เลย', 'พวกเราไม่แอบดู', 'บ้านฟรี', 'เครื่องมือครบ', 'เล่นเลย', 'ไม่ต้องสมัคร', 'หรือ มี ID อยู่แล้ว']) assert.ok(en.includes(`'${t}': `), 'no English for ' + t);
console.log('ok   login page: fixes, townsfolk, English');
{   // 28 Dec: held sideways, the strip of townsfolk lay over "เริ่มชีวิตใหม่!" and nobody could make a character: it goes before the page shows
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../public/newscene.js'), 'utf8'), L = src.split('\n').filter(l => l.includes("$('#createBox').classList.remove('hidden')"));
  if (!L.length || L.some(l => !(l.indexOf('folkOff()') >= 0 && l.indexOf('folkOff()') < l.indexOf('#createBox')))) { console.error('FAIL the create page opens with the townsfolk strip on top'); process.exit(1); }
  console.log('ok   the create page: nothing lies on its buttons');
}
