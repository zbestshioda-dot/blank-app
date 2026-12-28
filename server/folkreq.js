'use strict';
// 📋 the small favour each townsperson asks of you today (the same all day, different for each player) + where a desk person stands

// 🎣🧩 28 Dec (user-set): some days they ask for a common fish or a part of a job's tool instead, so a catch and a spare part have somewhere to go.
// fish: only everyday ones (★1–2, no special hour or place); part = the job whose tool part they need (grey, now and then yellow); say = [title, story] in their own words
const WANT = {
  d_monk: { fish: ['carp', 'tilapia', 'roach', 'catfish', 'goby'], say: ['ปล่อยปลาวันพระ', 'หลวงพ่อเย็นจะพาญาติโยมปล่อย{item}ลงสระบัว ขอแบบที่ยังดิ้นอยู่นะโยม'], part: 'monk' },
  d_fortune: { fish: ['roach', 'rudd', 'sunfish', 'moonjelly'], say: ['ปลาสะเดาะเคราะห์', 'ไพ่บอกแม่หมอว่าคืนนี้ต้องมี{item}วางข้างอ่างน้ำ จะเอาไปปล่อยตอนตีห้า'] },
  d_fishing: { fish: ['chub', 'barbel', 'tench', 'grayling', 'whitefish', 'cod', 'hake', 'haddock', 'saithe', 'sole'], say: ['ชั่งปลาเทียบสถิติ', 'น้าเล็กกำลังจดสมุดปลาของสมาคม ขาด{item}ไว้ชั่งเทียบขนาด'], part: 'fish' },
  d_chef: { fish: ['seabass', 'shrimp', 'crab', 'squid', 'snapper', 'trout', 'cuttlefish'], say: ['จานเด่นวันนี้', 'เชฟหมีเขียน{item}ไว้บนกระดานเมนูแล้ว แต่ในครัวยังไม่มีสักตัว'], part: 'chef' },
  d_restaurant: { fish: ['tilapia', 'catfish', 'snakehead', 'mackerel', 'carp', 'mullet'], say: ['ลูกค้าสั่งปลา', 'ลูกค้าโต๊ะริมหน้าต่างสั่ง{item} ป้าแดงรับไปแล้ว แต่ปลาหมดตู้'] },
  d_market: { fish: ['mullet', 'sardine', 'bream', 'shad', 'threadfin', 'whiting'], say: ['แผงปลายังว่าง', 'เรือส่งปลามาช้า เจ๊ศรีขอ{item}ไปวางหน้าแผงก่อนลูกค้าเดินผ่าน'] },
  d_cstore4: { fish: ['mackerel', 'catfish', 'tilapia', 'mullet'], say: ['ปลาย่างของยาย', 'ยายบุญติดเตาถ่านไว้แล้ว อยากได้{item}มาย่างให้เด็ก ๆ กินกับข้าวเหนียว'] },
  d_pet1: { fish: ['sfish', 'anchovy', 'sardine', 'dace'], say: ['มื้อเย็นของแมว', 'แมวที่ร้านไม่ยอมกินอาหารเม็ด น้องมะลิขอ{item}ไปต้มให้หน่อย'] },
  d_pet2: { fish: ['sfish', 'anchovy', 'herring', 'perch'], say: ['นากตัวใหม่', 'มีคนฝากนากไว้ที่ร้าน กินเก่งมาก พี่ภูผาขอ{item}ไปป้อนมื้อนี้'] },
  d_school: { fish: ['guppy', 'bluegill', 'starfish', 'fiddler'], say: ['คาบวิทยาศาสตร์', 'พรุ่งนี้เด็ก ๆ เรียนเรื่องสัตว์น้ำ ผอ.ประเสริฐขอ{item}ไปใส่ตู้ให้ดูของจริง'], part: 'teacher' },
  d_photographer: { fish: ['sunfish', 'seabream', 'starfish', 'redcrab'], say: ['นายแบบใต้น้ำ', 'พี่โฟกัสจัดไฟรอถ่ายภาพเกล็ดปลา ขอ{item}มาเป็นแบบ'], part: 'photographer' },
  dam: { fish: ['tilapia', 'carp', 'catfish', 'bream'], say: ['วงปิ้งย่างหลังเลิกงาน', 'พี่ดำนั่งตกตั้งแต่บ่ายยังไม่ได้สักตัว ขอ{item}ไปย่างก่อน เดี๋ยวเพื่อนมาแล้ว'], part: 'mechanic' },
  nuan: { fish: ['snakehead', 'catfish', 'tilapia', 'carp'], say: ['แกงส้มหม้อใหญ่', 'ป้านวลเก็บผักไว้ครบแล้ว ขาดแต่{item}จะแกงส้มเลี้ยงลูกหลาน'] },
  choei: { fish: ['carp', 'roach', 'goby', 'tench'], say: ['ปลาในความทรงจำ', 'ตาเฉยนั่งมองทะเลสาบอยู่นาน แล้วชี้ในน้ำ อยากได้{item}'] },
  d_mechanic: { part: 'mechanic' }, d_doctor: { part: 'doctor' }, d_police: { part: 'police' }, d_detective: { part: 'detective' }, d_courier: { part: 'courier' }, d_office: { part: 'office' }, d_merchant: { part: 'merchant' },
  d_rider: { part: 'rider' }, d_bartender: { part: 'bartender' }, d_cashier: { part: 'cashier' }, d_beggar: { part: 'beggar' }, d_thug: { part: 'thug' }, d_templeboy: { part: 'templeboy' }, d_undertaker: { part: 'undertaker' },
};
const PART_SAY = ['ของใช้พังกลางงาน', '{nm}ใช้อยู่ดี ๆ ก็พังคามือ ขอ{item}ไปซ่อมหน่อย วันนี้ยังต้องใช้อีก'];
// what today is about: a fish on 4 days of 10, a part on 3 of 10 (for those who want them), else what they always liked
function want(def, h, ITEMS) {
  const w = WANT[def.id], r = (h >>> 11) % 10; if (!w) return null;
  if (w.fish && r < 4) return [w.fish[(h >>> 15) % w.fish.length], w.say];
  const id = w.part && r > 6 && `pt_${w.part}_${(h >>> 15) % 5 ? 'g' : 'y'}`; return id && ITEMS[id] ? [id, PART_SAY] : null;
}

// key = day + who asks + who plays; same key = same favour. { item, n, pay, title, story }
function make(def, key, ITEMS) {
  let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const w = want(def, h, ITEMS), pool = (def.asks || def.likes).filter(id => ITEMS[id]), item = w ? w[0] : pool[h % pool.length], it = ITEMS[item], base = it.base || 50;
  const n = base >= 200 ? 1 : base >= 80 ? 2 : 3 - (h >>> 4) % 2;
  const nm = def.name.replace(/\s*\(.*$/, ''), tale = w ? w[1] : def.tales?.[(h >>> 7) % def.tales.length] || (it.kind === 'crop' ? ['ผักสดจากสวน', `${nm}อยากได้{item}สดๆ จากสวนของคนในเมือง ให้ราคาดีกว่าตลาด`] : ['คำขอวันนี้', `${nm}อยากได้{item}`]);   // 📜 a little story for the journal
  return { item, n, pay: Math.round(base * n * 1.8 + 120), title: tale[0], story: tale[1].replace('{nm}', nm).replace('{item}', it.name) };
}
// staff and shopkeepers never walk: their first counter that exists on the map
const spot = (def, ST) => (def.desk && def.sts?.map(id => ST[id]).find(s => s && s.x != null && s.area)) || null;
module.exports = { make, spot, WANT };
