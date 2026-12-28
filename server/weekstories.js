'use strict';
// 🎬 the stories of the week, in order (docs/design/town_week.md). Text + numbers only; how a week runs = townweek.js, who does it in town = town_week.js.
// need = what one helper's share is (× 35% of last week's players = what the town must bring) · min = never less than this · steps: q = a thing done in town (the quest types), eat / gift / ask, give = brought to the cart
module.exports = [
  { id: 'late', name: 'ครัวดึกของป้าแดง', who: 'd_restaurant', art: 'daeng', st: 'latecart', gift: 'latecart', gems: 5,
    need: { fish: 5, dish: 2, wood: 3 }, min: { fish: 40, dish: 15, wood: 25 },
    ask: 'ร้านป้าปิดห้าทุ่ม แต่คนออกกะดึกยังหิวกันทั้งซอย ช่วยป้าเปิดรถเข็นหน่อยสิ',
    mid: 'กลิ่นเริ่มมาแล้วเห็นไหม ขาดอีกนิดเดียว ป้านอนไม่หลับเลย ตื่นเต้น',
    full: 'ของครบแล้วลูก วันเสาร์ทุ่มนึงมากินกันให้หมดหม้อเลยนะ',
    done: ['เปิดแล้วจ้า! ข้าวต้มปลาร้อน ๆ หม้อแรก ป้าตักให้คนที่ช่วยก่อนเลย', 'เปิดแล้วจ้า! ลูกชิ้นปลาทอดกระทะแรก กรอบ ๆ ป้าให้คนที่ช่วยก่อนเลย'],
    vote: { t: 'รถเข็นจะขายอะไรเป็นจานเด่น', o: [['fish_congee', 'อุ่นท้อง กันหวัด'], ['fish_ball', 'กินแล้ววิ่งเร็ว']] },
    roles: {
      find: { name: 'คนหาของ', p: 'ตกปลาและหาไม้มาต่อรถเข็น', steps: [
        { k: 'q', q: 'fish', n: 6, t: 'ตกปลา 6 ตัว', h: 'ปลาอะไรก็ได้ ที่ไหนก็ได้', go: 'pier_l1' },
        { k: 'give', give: { fish: 5, wood: 3 }, t: 'ส่งปลา 5 ตัวกับไม้ 3 ท่อน', h: 'ที่รถเข็นข้างลานน้ำพุ', go: 'latecart' },
        { k: 'eat', n: 1, t: 'กินอาหารจากครัวใหญ่ 1 จาน', h: 'ซื้อจากคนทำครัวที่ตลาดกลาง หรือทำเอง', buy: 'fish_congee' }] },
      cook: { name: 'คนทำครัว', p: 'เอาของที่หามาได้ไปทำอาหาร', steps: [
        { k: 'q', q: 'cook', n: 2, t: 'ทำอาหาร 2 จาน', h: 'ที่ครัวใหญ่ ปลาซื้อจากคนหาของได้', go: 'kitchen' },
        { k: 'give', give: { dish: 2 }, t: 'ส่งอาหาร 2 จาน', h: 'ที่รถเข็นข้างลานน้ำพุ', go: 'latecart' },
        { k: 'gift', n: 1, t: 'ให้ชาวเมืองชิมฝีมือ 1 จาน', h: 'ให้เป็นของขวัญกับใครก็ได้ในเมือง', open: 'folks' }] },
      care: { name: 'คนดูแล', p: 'ส่งข้าวให้ชาวเมือง แล้วชวนมางาน', steps: [
        { k: 'q', q: 'folk', n: 4, t: 'ทักหรือช่วยชาวเมือง 4 ครั้ง', h: 'คนละครั้งต่อวัน', open: 'folks' },
        { k: 'gift', n: 2, t: 'ให้อาหารชาวเมือง 2 จาน', h: 'อาหารจากครัวใหญ่ ซื้อจากคนทำครัวได้', open: 'folks', buy: 'fish_congee' },
        { k: 'ask', n: 3, t: 'ชวนชาวเมือง 3 คนมางาน', h: 'แค่คุยกับเขา คนที่ถูกชวนจะเดินมาคืนวันเสาร์', open: 'folks' }] },
    },
    // sold at the cart, 23:00–06:00 on the town's clock: the dish that won first, then these · x = its price against the usual one (never a bargain to sell on)
    shop: { from: 23, to: 6, max: 6, star: 1.1, x: 1.35, also: ['coffee', 'noodle', 'water'] },
    say: ['หอมมาตั้งแต่หัวมุมเลย', 'ป้าแดงตักให้พูนจานอีกแล้ว', 'ต่อไปออกกะดึกไม่ต้องกินมาม่าแล้ว', 'ใครเป็นคนหาปลามาเนี่ย สดมาก', 'รถเข็นคันนี้พวกเราช่วยกันทำนะ', 'ขออีกชามได้ไหมป้า'] },
];
