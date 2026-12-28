// node ngiap/test/words.test.js · คำหยาบถูกปิด คำดีไม่โดน
const assert = require('assert'), { mask, rude } = require('../server/words.js');
for (const t of ['ไอ้สัตว์', 'ควย', 'เหี้ยเอ๊ย', 'fuck you', 'หีบหี', 'shit']) assert.notEqual(mask(t), t, t);
for (const t of ['ในหีบมีน้ำ', 'ผู้หญิงโหดเหี้ยม', 'ควายหลังวัด', 'สัตว์เลี้ยง', 'กระดองเต่า', 'สัดส่วน', 'มีข้าวสารอยู่ร้านชำ', 'ร้านยาไม่มีใคร', 'ผีเฮี้ยน', 'ระวังหมา', 'เราติดเชื้อแล้ว ตัดแขนให้หน่อย', 'ตีหัวมัน', 'หนีไปท่าน้ำ', 'หิวแล้ว', 'ตะปู 8 ตัว', 'Dixon', 'Benedick']) { assert.equal(mask(t), t, t); }
assert.equal(mask('ไป ควย ไป'), 'ไป *** ไป'); assert(rude('ค.ว.ย') && rude('f u c k') && !rude('ฟ้า') && !rude('ควายเผือก')); console.log('ok คำหยาบ');
