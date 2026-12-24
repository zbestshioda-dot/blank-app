'use strict';
// 🚶 how each townsperson spends the day (24 Dec, user ask: a life of their own, people who know each other visit each other).
// Two different days per person, by turns: [hour, what, where]. what: home · hang (near one of these) · work (inside that building) · stroll · bench · visit (goes to see that person, wherever they are)
// index.js walks them; who knows whom = relations.js (folklife.test.js tells when a visit has no tie). A tie that is a story secret shows nothing of it in the lines.
const D = {
  joe: [[[0, 'home'], [6, 'hang', ['square']], [8, 'work', 'door_office'], [12, 'work', 'door_restaurant'], [13, 'work', 'door_office'], [17, 'visit', 'somjai'], [19, 'stroll'], [22, 'home']],
    [[0, 'home'], [7, 'work', 'door_bakery'], [9, 'work', 'door_office'], [16, 'visit', 'd_pr'], [18, 'work', 'door_restaurant'], [20, 'hang', ['square']], [23, 'home']]],
  may: [[[0, 'home'], [8, 'hang', ['square']], [10, 'work', 'door_fashion'], [15, 'visit', 'd_school'], [17, 'work', 'door_cstore'], [19, 'hang', ['square', 'fishclub']], [23, 'home']],
    [[0, 'home'], [9, 'work', 'door_barber'], [11, 'work', 'door_fashion'], [16, 'work', 'door_bakery'], [18, 'visit', 'dam'], [20, 'stroll'], [22, 'home']]],
  somjai: [[[0, 'home'], [5, 'stroll'], [7, 'work', 'door_flower'], [11, 'visit', 'joe'], [14, 'work', 'door_flower'], [18, 'stroll'], [20, 'home']],
    [[0, 'home'], [5, 'hang', ['square']], [7, 'work', 'door_flower'], [11, 'work', 'door_restaurant'], [13, 'work', 'door_flower'], [16, 'visit', 'joe'], [18, 'stroll'], [21, 'home']]],
  dam: [[[0, 'home'], [8, 'work', 'door_toolshop'], [11, 'visit', 'd_mechanic'], [13, 'work', 'door_dealer'], [16, 'hang', ['fishclub']], [20, 'stroll'], [23, 'home']],
    [[0, 'home'], [6, 'visit', 'd_fishing'], [9, 'work', 'door_dealer'], [14, 'visit', 'nuan'], [17, 'hang', ['fishclub']], [21, 'home']]],
  tonkla: [[[0, 'home'], [9, 'work', 'door_school'], [15, 'visit', 'james'], [17, 'work', 'door_arcade'], [20, 'visit', 'd_cstore2'], [22, 'home']],
    [[0, 'home'], [10, 'work', 'door_arcade'], [13, 'visit', 'd_school'], [15, 'work', 'door_inn'], [18, 'work', 'door_arcade'], [21, 'stroll'], [23, 'home']]],
  mprang: [[[0, 'home'], [8, 'work', 'door_school'], [13, 'visit', 'd_balloon'], [15, 'work', 'door_pet1'], [17, 'visit', 'choei'], [19, 'hang', ['square']], [20, 'home']],
    [[0, 'home'], [8, 'work', 'door_school'], [13, 'visit', 'd_cstore4'], [16, 'visit', 'choei'], [18, 'hang', ['square']], [20, 'home']]],
  nuan: [[[0, 'home'], [6, 'stroll'], [8, 'visit', 'd_plant'], [12, 'bench'], [14, 'stroll'], [21, 'home']],
    [[0, 'home'], [6, 'stroll'], [10, 'visit', 'james'], [12, 'bench'], [15, 'stroll'], [17, 'visit', 'dam'], [20, 'home']]],
  james: [[[0, 'home'], [7, 'stroll'], [9, 'visit', 'nuan'], [12, 'bench'], [14, 'stroll'], [18, 'visit', 'd_beggar'], [20, 'stroll'], [22, 'home']],
    [[0, 'home'], [7, 'stroll'], [13, 'visit', 'tonkla'], [16, 'bench'], [18, 'stroll'], [22, 'home']]],
};
// what the two say when they meet: [visitor, host] · choei answers without a word (quiet.js)
const TALK = {
  'joe>somjai': [['ป้า... ผมซื้อขนมมาฝากครับ', 'มานั่งก่อนลูก กินข้าวหรือยัง'], ['วันนี้งานเยอะ แวะมาพักครับ', 'เหนื่อยก็มาหาป้าได้เสมอ']],
  'joe>d_pr': [['เลิกงานพร้อมกันไหมครับ', 'เมื่อเช้าก็ทักแล้วนะ ลืมอีกแล้ว']],
  'may>d_school': [['ผอ. กินข้าวหรือยังคะ', 'ยังเลย ไปด้วยกันไหม']], 'may>dam': [['พี่ดำ เรื่องจดหมายนั่น... ลืมไปเถอะ', 'กลอนเพราะดีออก ฮ่า ๆ']],
  'somjai>joe': [['ป้าห่อข้าวมาให้ กินเสียก่อน', 'ขอบคุณครับป้า หอมมากเลย'], ['ใส่เสื้อหนา ๆ นะลูก', 'ครับ... ป้าก็เหมือนกันนะ']],
  'dam>d_mechanic': [['คืนประแจก่อน ค่อยคุยกัน', 'ขอยืมอีกวันเดียวน่า']], 'dam>d_fishing': [['วันนี้มาแข่งกันอีกรอบไหมลุง', 'มาเลย! แพ้แล้วอย่าร้อง']], 'dam>nuan': [['ผ่านมาพอดี... เอาปลามาฝากป้า', 'ผ่านมาถึงในหมู่บ้านเลยเหรอ ฮิ ๆ']],
  'tonkla>james': [['เจมส์ เกมใหม่ออกแล้ว!', 'ทำการบ้านเสร็จก่อนนะพี่']], 'tonkla>d_cstore2': [['กะดึกอีกแล้วเหรอ เอากาแฟมาฝาก', 'รอดตายแล้ว ขอบใจเพื่อน']], 'tonkla>d_school': [['ผอ. ครับ... คาบเช้าผมป่วย', 'ป่วยที่เกมเซ็นเตอร์ใช่ไหม']],
  'mprang>d_balloon': [['ลุงโป่ง! วันนี้มีสีชมพูไหมคะ', 'เก็บไว้ให้หนูลูกนึงแล้ว!']], 'mprang>choei': [['ตา ๆ หนูมีสติกเกอร์มาฝาก!', ''], ['หนูมานั่งเป็นเพื่อนนะคะ', '']], 'mprang>d_cstore4': [['ยายขา หนูมาจ่ายค่าขนมเมื่อวานค่ะ', 'เก็บไว้เถอะลูก']],
  'nuan>d_plant': [['มีเมล็ดพริกพันธุ์ใหม่ไหมจ๊ะ', 'มีสิ เก็บไว้ให้โดยเฉพาะเลย']], 'nuan>james': [['ต้นกล้าที่ปลูกไว้เป็นไงบ้างลูก', 'งอกแล้วครับป้า! สองใบ!']], 'nuan>dam': [['แกงเหลือหม้อนึง เอามาแบ่ง', 'โอ้โห เหลือทั้งหม้อเลยเหรอป้า']],
  'james>nuan': [['ป้าครับ วันนี้รดน้ำแปลงไหน', 'แปลงริมรั้วเลยลูก เบา ๆ นะ']], 'james>d_beggar': [['ลุงครับ ยายฝากข้าวมาให้', 'ฝากขอบใจยายด้วยนะไอ้หนู']], 'james>tonkla': [['พี่ต้นกล้า สอนเลขหน่อยครับ', 'ได้! แต่เล่นตานึงก่อน']],
};
const plan = (id, day) => D[id] ? D[id][((day % 2) + 2) % 2] : null;
// where to go next to meet T from n: near (same place) · in (T sits in a room: its id) · out (n sits in a room) · gate (the other side of the village gate)
function way(n, T) {
  if (n.area === T.area) return 'near';
  if (n.room) return 'out';
  if (T.room && T.outArea === n.area) return 'in';
  return 'gate';
}
module.exports = { DAYS: D, TALK, plan, way };
