// กรองคำหยาบในสิ่งที่เพื่อนเห็น: แชต โน้ต ชื่อ · ระวังคำดีที่มีคำหยาบซ่อนอยู่ (หีบ เหี้ยม ควาย สัตว์เลี้ยง สัดส่วน กระดอง) เพิ่มคำแล้วรัน test/words.test.js
const BAD = /ควย|เหี้ย(?!ม)|สัส|เย็ด|(?<!เ)หี(?![บ่้๊๋])|แตด|ระยำ|จัญไร|ตอแหล|อีดอก|ส้นตีน|ชาติหมา|(ไอ้|อี)สัตว์|หำ|หรรม|(?<!ส่วน|ติด|เป็น|ว)สัด(?!ส่วน|จอง|เป็น)|เย้?ด|กระดอ(?![งนม])|ดอกทอง|(ไอ้|อี)กะหรี่|เฮี้ย(?![นบว])|\bdick|pussy|n[i1]gg|f+u+c+k+|f[*.]ck|sh[i1]t|b[i1]tch|\bcunt|asshole/giu;
const ONE = new RegExp(BAD.source, 'iu'), mask = s => String(s).replace(BAD, w => '*'.repeat(w.match(/\P{M}/gu).length));
// ชื่อ: ซ่อนคำด้วยช่องว่างหรือจุดก็ไม่ให้ผ่าน
const rude = s => ONE.test(String(s)) || ONE.test(String(s).replace(/[^\p{L}\p{M}]/gu, ''));
module.exports = { mask, rude };
