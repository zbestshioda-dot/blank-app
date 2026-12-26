// 🎨 painted manhwa portraits, one picture per character (assets/pic_<key>.webp), found by the name before the brackets
const PICS = { 'พี่โจ้': 'joe', 'คุณเมย์': 'may', 'ป้าสมใจ': 'somjai', 'พี่ดำ': 'dam', 'ต้นกล้า': 'tonkla', 'น้องมะปราง': 'mprang', 'ป้านวล': 'nuan', 'ตาเฉย': 'choei', 'น้องเจมส์': 'james',
  'คุณนภา': 'napa', 'คุณแพรว': 'praew', 'คุณนิด': 'nid', 'ผอ.ประเสริฐ': 'prasert', 'คุณจิ๋ม': 'jim', 'คุณโอม': 'om', 'พี่ฟ้า': 'fah',
  'ผู้กองเอก': 'ek', 'ดาบหญิงสมศรี': 'somsri', 'ผู้กองเดช': 'det', 'หมอแพร': 'prae', 'หลวงพ่อเย็น': 'yen', 'พี่ตุ๋ย': 'tui', 'ลุงสัป': 'sap', 'แม่หมอจันทรา': 'chantra', 'พี่แนน': 'nan', 'น้องฝน': 'fon',
  'น้องภูมิ': 'poom', 'น้องแพร': 'praeshop', 'ยายบุญ': 'boon', 'เจ๊ศรี': 'sri', 'เสี่ยเสือ': 'suea', 'เฮียชัย': 'chai', 'น้องมุก': 'muk', 'ช่างโอ๋': 'oh', 'ป้าสายใจ': 'saijai', 'น้องเก่ง': 'keng',
  'ป้าแดง': 'daeng', 'ป้าละมุน': 'lamun', 'เชฟหมี': 'mee', 'พี่ต่อ': 'tor', 'พี่แบงค์': 'bank', 'พี่ด่วน': 'duan', 'พี่ข้าวหอม': 'khaohom', 'น้าเล็ก': 'lek', 'น้าน้อย': 'lek', 'พี่โฟกัส': 'focus', 'ลุงจุก': 'juk', 'ลุงชัย': 'umbrella',
  'น้องมะลิ': 'mali', 'พี่ภูผา': 'phupha', 'ลุงโป่ง': 'pong', 'ช่างเปี๊ยก': 'piak', 'คุณแพรว (นิติบุคคลคอนโด)': 'praewcondo', 'ลุงสมชาย': 'somchai', 'เจ๊แอน': 'ann', 'ช่างโต': 'to', 'ลุงทุ่ง': 'thung', 'อาจารย์ใหญ่สมศรี': 'deansomsri', 'โค้ชบิ๊ก': 'big',
  '👩‍⚕️ พยาบาลแก้ว': 'kaew', 'คุณเก่ง': 'kengoff', 'พี่บอย': 'boy', 'ตาผล': 'phon', 'ดาบชัย': 'chaicop', 'จ่าแดง': 'daengcop', 'จ่าต้น': 'toncop', 'พี่คลื่น': 'klun', 'น้องฝน (เด็กเสิร์ฟ)': 'fonserve', 'คนขายลอตเตอรี่': 'lotto', 'หมอผีสายดำ': 'shaman', '❓ ไม่ระบุชื่อ': 'hooded' };
const PICS_V = 37;
// 🧍 half-body pictures, 4 moods each, no frame (assets/tachie/<key>_<n|h|s|a>.webp, tools/build_tachie.py)
const TC_V = 29, TACHIE = new Set(['joe', 'may', 'somjai', 'dam', 'tonkla', 'mprang', 'nuan', 'choei', 'james', 'yen', 'tui', 'sap', 'piak', 'suea', 'det', 'focus', 'duan', 'napa', 'lek', 'chai',
  'prae', 'mee', 'tor', 'ek', 'ann', 'nan', 'juk', 'fah', 'to', 'pong', 'chantra', 'mali', 'phupha', 'daeng', 'oh', 'saijai', 'keng', 'somsri', 'prasert', 'fon', 'poom', 'praeshop', 'boon', 'sri',
  'jim', 'praew', 'praewcondo', 'muk', 'bank', 'om', 'nid', 'khaohom', 'umbrella', 'somchai', 'thung', 'deansomsri', 'big',
  'kaew', 'kengoff', 'boy', 'phon', 'chaicop', 'daengcop', 'fonserve', 'lotto', 'shaman', 'hooded', 'toncop', 'klun', 'lamun']);
// 📏 same head size for everyone (user 17 Dec): each picture is zoomed by its measured head width, the extra hides behind the box (1 = smallest crop)
const TC_FIT = {ann:1.13,bank:1.29,big:1.35,chai:1.47,chantra:1.12,choei:1.27,daeng:1.08,dam:1.32,deansomsri:1.14,det:1.41,duan:1.41,ek:1.53,fah:1.12,focus:1.4,fon:1.13,jim:1.15,juk:1.27,keng:1.15,khaohom:1.13,lek:1.44,mali:1.12,mee:1.41,muk:1.13,nan:1.26,napa:1.15,nid:1.12,nuan:1.14,om:1.33,phupha:1.31,piak:1.42,pong:1.34,poom:1.4,prae:1.16,praeshop:1.15,praew:1.15,praewcondo:1.18,prasert:1.2,saijai:1.13,sap:1.39,somchai:1.15,somsri:1.18,sri:1.02,suea:1.53,thung:1.38,to:1.33,tonkla:1.41,tor:1.38,tui:1.53,umbrella:1.21,yen:1.04,
  kaew:1.3,kengoff:1.4,boy:1.3,phon:1.25,chaicop:1.5,daengcop:1.45,fonserve:1.35,lotto:1.2,shaman:1.4,hooded:1.15,toncop:1.4,klun:1.45,lamun:1.13};
const tcFit = k => `--tcK:${TC_FIT[k] || 1}`;
const tcSrc = (k, m) => `assets/tachie/${k}_${m}.webp?v=${TC_V}`;
// a line's mood: its [n|h|s|a] tag, else a guess from the words (laugh → happy, shock → surprised)
const TC_H = /ฮ่า|555|หึๆ|เย้|ดีใจ|ขอบใจ|ขอบคุณ|ยินดี|แหม|ล้อเล่น|อิอิ|คิคิ|หุหุ|ไม่มีอยู่จริง|~|😄|😆|😂|😉|😊|😁|😳/;
const TC_S = /[!?]{2}|เอ๊ะ|ห๊ะ|หา[?!]|ตายแล้ว|อุ๊ย|ว้าย|จริงเหรอ|หืม|😱|😲/;
const TC_A = /หึ!|ชิ!|เฮ้อ|โธ่|โมโห|อย่ามา|ไม่ได้นะ|งอน|😠|😤|💢/;
const tcMood = l => (String(l).match(MOOD) || [])[1] || (TC_H.test(l) ? 'h' : TC_S.test(l) ? 's' : TC_A.test(l) ? 'a' : 'n');
const PICS_ORDER = ['joe', 'may', 'somjai', 'dam', 'tonkla', 'mprang', 'nuan', 'choei', 'james', 'napa', 'praew', 'nid', 'prasert', 'jim', 'om', 'fah', 'ek', 'somsri', 'det', 'prae', 'yen', 'tui', 'sap', 'chantra', 'nan', 'fon', 'poom', 'praeshop', 'boon', 'sri', 'suea', 'chai', 'muk', 'oh', 'saijai', 'keng', 'daeng', 'mee', 'tor', 'bank', 'duan', 'khaohom', 'lek', 'focus', 'juk', 'umbrella', 'mali', 'phupha', 'pong', 'piak', 'praewcondo', 'somchai', 'ann', 'to', 'thung', 'deansomsri', 'big',
  'kaew', 'kengoff', 'boy', 'phon', 'chaicop', 'daengcop', 'fonserve', 'lotto', 'shaman', 'hooded', 'toncop', 'klun', 'lamun'];
const PICS_COLS = 10, PICS_ROWS = 7;

const picPos = (k, b) => { const i = Math.max(0, PICS_ORDER.indexOf(k)); return `background-size:${PICS_COLS * b}px ${PICS_ROWS * b}px;background-position:-${(i % PICS_COLS) * b}px -${Math.floor(i / PICS_COLS) * b}px`; };
const picOf = name => PICS[String(name || '').trim()] || PICS[String(name || '').replace(/\s*\(.*$/, '').trim()];
// 🦹 a crook (red name): every townsperson talks down to them for the whole conversation
const SARC_OPEN = ['[a]อ้าว... โจรประจำเมืองมาแล้ว กระเป๋าตังค์ใครหายอีกล่ะวันนี้?', '[a]ยืนห่างๆ หน่อยนะ ไม่อยากให้มือไวมาแถวนี้', '[a]หน้าแบบนี้ทั้งเมืองจำได้หมดแล้วนะ คนชื่อแดง', '[a]มีธุระอะไร? เร็วๆ หน่อย ฉันต้องเฝ้ากระเป๋าตัวเอง'];
const SARC_TAIL = ['...ว่าแต่เอามือออกจากกระเป๋าฉันก่อนได้ไหม', '(พูดไปก็จับกระเป๋าแน่น)', '...ทำความดีบ้างเถอะนะ สถานีตำรวจมีงานให้ทำ', '(มองด้วยสายตาไม่ไว้ใจ)', '...แต่อย่าคิดว่าฉันลืมนะว่าเธอทำอะไรไว้'];