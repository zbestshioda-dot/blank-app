'use strict';
// 🏷️ how a player of the town itself (town_mates.js) thinks up a name: the ways people really do it, one script at a time. g = 'f' | 'm'.
const W = s => s.trim().split(/\s+/), TH = {
  f: W('มิ้นท์ พลอย แพร ฟ้า ใบเตย น้ำหวาน ข้าวฟ่าง แนน เฟิร์น มุก เมย์ แพรว จูน อิงฟ้า ขวัญ ฝน ออม น้ำ จ๋า แป้ง กิ๊ฟ บีม อาย ปราง มายด์ เนย ครีม ส้ม หญิง ตาล เจน เบล นุ่น แอน กวาง ลูกแก้ว ใบบัว ปุ้ย หมิว ไอซ์ พิม นิว ดาว เตย ฝ้าย แก้ม แตงกวา ข้าวหอม น้ำฝน มะนาว ชมพู่ ต้นข้าว อุ้ม เอิร์น'),
  m: W('ต้น อาร์ม เก่ง โอ๊ต บอส กอล์ฟ ภูมิ ปอนด์ นัท แบงค์ เจมส์ แม็ก ท็อป บาส เต้ ฟลุ๊ค ตั้ม โจ้ เบียร์ ก้อง เอ็ม ดิว นนท์ ต่อ ป้อง วิน เฟรม พีท อั้ม แชมป์ เจ ปาล์ม กาย มาร์ค ซัน ฟิล์ม เอก หนุ่ม แทน กันต์ ไผ่ ตี๋ โน๊ต อ๊อฟ บิ๊ก มอส ปิง เติ้ล ปลื้ม โอม ไบรท์ ติณ อาท บูม') },
EN = {
  f: W('ploy mint praew fern bam mook fah earn aom cream pim may june jane pang gift beam nene eye prang namwan ice ann belle noon proud view grace baitong kaew'),
  m: W('boss arm nat golf bank top max bas tee fluke tum joe first win pete guy mark sun film ohm bright tong kong nut champ time new jay palm pond phum oat earth james') },
REAL = { f: W('กนกวรรณ ณัฐธิดา สุภาพร ปิยะดา ชลธิชา วรัญญา อารียา พิมพ์ชนก ศิริพร ธัญญา'), m: W('กิตติพงษ์ ธนากร ณัฐพล วรวุฒิ ศุภชัย ปิยะพงษ์ อนุชา ภานุวัฒน์ จิรายุ ชัยวัฒน์') },
SAY = W('หิวข้าว ง่วงนอน แมวส้ม แมวสามสี ชาเย็น กาแฟดำ ข้าวเหนียวไก่ หมูกระทะ ส้มตำปูปลาร้า คนขี้เหงา นอนดึก ตื่นสาย ไข่เจียว หมูสับ ปลาทูนึ่ง เต่าน้อย หมีขาว กระต่ายอ้วน ลูกชิ้น มาม่าต้มยำ น้ำแข็งใส ข้าวมันไก่ ฝนตก ท้องฟ้า ทะเล ขนมปัง เด็กดอย เด็กใต้ เด็กอีสาน ตกปลา พ่อน้องแพรว แม่น้องภู ลุงหนวด ไม่กินผัก ขอนอนก่อน เงินเดือนออก คนเดิม คนเลี้ยงแมว โกโก้ ชาเขียว บราวนี่ เฉาก๊วย เก็กฮวย'),
WORD = W('mochi latte cocoa moonlight sky luna mild panda bunny snow zero shadow nobody potato kuma toto milo leo coco sunday');
const cap = s => s[0].toUpperCase() + s.slice(1);
function naming(g, r = Math.random) {
  const q = L => L[Math.floor(r() * L.length)], x = r(), yr = () => r() < .5 ? q(['98', '99', '00', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10']) : q(['40', '42', '43', '45', '46', '47', '48', '49', '50', '51', '52']); let n;
  if (x < .27) { n = q(TH[g]); const y = r(); if (y < .08) n = 'น้อง' + n; else if (y < .12) n = 'พี่' + n; else if (y < .18) n += ' ' + q(TH[g]); else if (y < .22) n += 'จ้า'; else if (y < .26) n += 'คับ'.replace('คับ', g === 'f' ? 'ค่ะ' : 'คับ'); }
  else if (x < .58) { n = q(EN[g]); const y = r(); if (y < .3) n += yr(); else if (y < .38) n += '_'; else if (y < .46) n += '.' + q(['ng', 'pk', 'sr', 'tn', 'ch', 'wp']); else if (y < .56) n += n.slice(-1).repeat(2); else if (y < .62) n += q(EN[g]); if (r() < .45) n = cap(n); }
  else if (x < .67) n = q(REAL[g]);
  else if (x < .88) { n = q(SAY); if (r() < .07) n += yr(); }
  else { n = q(WORD); const y = r(); if (y < .3) n += yr(); else if (y < .4) n += q(WORD); if (r() < .4) n = cap(n); }
  return n.slice(0, 16);
}
module.exports = { naming };
