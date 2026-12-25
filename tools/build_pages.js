'use strict';
// 📖 the pages anybody can read without logging in: /jobs.html /fish.html /people.html /seasons.html (search engines and AdSense read these).
// The words are written by hand here; names, prices, hours and counts come from the game's own data, so they never go stale.
//   node tools/build_pages.js     write them into public/ (tools/pages.test.js fails when the data changed and nobody ran it)
// Never give away a secret here: no hidden job by name, no epic fish list, no riddle's answer, no story's ending.
const fs = require('fs'), path = require('path'), R = f => path.join(__dirname, '..', f);
const D = require(R('server/data.js')), DESK = require(R('server/deskfolk.js'));
const SITE = 'https://lifetown.asia/', n = v => Number(v).toLocaleString('en-US'), short = s => s.replace(/\s*\(.*$/, ''), role = s => (s.match(/\(([^)]*)/) || [])[1] || '';
const PAGES = [['guide', 'คู่มือเริ่มเล่น'], ['jobs', 'อาชีพ'], ['fish', 'ปลา'], ['people', 'ชาวเมือง'], ['seasons', 'ฤดูกาล']];
const face = (id, alt) => `<img src="assets/folk/${id}_n.webp" alt="${alt}" width="240" height="270" loading="lazy">`;
const shot = (f, alt, cap) => `<figure><img src="assets/guide/${f}.webp" alt="${alt}" width="1280" height="720" loading="lazy"><figcaption>${cap}</figcaption></figure>`;
const nav = me => `<nav class="toc" aria-label="หน้าอื่นๆ">${PAGES.map(([k, t]) => k === me ? `<b aria-current="page">${t}</b>` : `<a href="/${k}.html">${t}</a>`).join('')}<a class="go" href="/">เข้าเมือง</a></nav>`;

const page = (key, { title, desc, h1, lead, pic, body }) => `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta property="og:type" content="article">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${SITE}${key}.html">
<meta property="og:image" content="${SITE}og.jpg?v=3">
<link rel="canonical" href="${SITE}${key}.html">
<link rel="icon" type="image/png" sizes="192x192" href="assets/ui/icon192.png?v=6">
<link rel="stylesheet" href="assets/fonts.css?v=4">
<link rel="stylesheet" href="pages.css?v=1">
</head>
<body>
<!-- written by tools/build_pages.js: change it there -->
${nav(key)}
<header class="top"><img src="assets/guide/${pic}.webp" alt="" width="1280" height="720"><div><h1>${h1}</h1><p>${lead}</p></div></header>
<main>
${body.trim()}
<section class="end">
  <h2>อยากลองดูเองไหม</h2>
  <p>เล่นฟรีบนเบราว์เซอร์ มือถือหรือคอมก็ได้ กด "เล่นเลย" แล้วเดินเข้าเมืองได้ทันที ยังไม่ต้องสมัคร</p>
  <a class="cta" href="/">เข้าเมือง Lifetown</a>
</section>
</main>
<footer>
  © Lifetown ชีวิตนี้ปั้นได้ · สงวนลิขสิทธิ์<br>
  <a href="https://www.facebook.com/share/g/197qjw65nT/" target="_blank" rel="noopener">ติดต่อทีมงาน (กลุ่ม Facebook)</a>·<a href="/story.html">เรื่องเล่าคนทำเกม</a>·<a href="/terms.html">ข้อตกลง</a>·<a href="/privacy.html">ความเป็นส่วนตัว</a>
</footer>
</body>
</html>
`;

// ------------------------------------------------------------------ 💼 jobs: [career, whose face, where, what a day is like, who it suits]
const JOBS = [
  ['งานบริการและร้านค้า', 'เริ่มง่าย เข้าใจได้ในครั้งแรก เหมาะเป็นงานแรกของคนเพิ่งมาถึงเมือง', [
    ['cashier', 'nan', 'ร้านสะดวกซื้อทุกสาขา', 'ยืนหลังเคาน์เตอร์ คิดเงิน แล้วทอนให้ถูก ลูกค้าบางคนรีบ บางคนให้แบงก์ใหญ่มาทั้งที่ซื้อของนิดเดียว ยิ่งทอนถูกติดกันยิ่งได้มาก', 'คนคิดเลขไว'],
    ['chef', 'mee', 'ครัวใหญ่', 'ซื้อวัตถุดิบ หั่น ผัด ต้ม ย่าง แล้วจัดจาน เมนูที่ขั้นตอนเยอะได้ค่าแรงมากกว่า และร้านอาหารรับซื้อจานของเชฟแพงกว่าคนทั่วไป', 'คนชอบทำอะไรเป็นขั้นตอน'],
    ['bartender', 'ann', 'บาร์ชิลล์ราตรี', 'ดูออเดอร์ หยิบส่วนผสมให้ถูกสูตรและถูกลำดับ บาร์เปิดตลอดวัน ลูกค้าที่เป็นผู้เล่นจริงให้ทิปได้ด้วย', 'คนความจำดี มือไว'],
    ['merchant', 'chai', 'โรงประมูล', 'ดูลังสินค้า เดาว่าข้างในมีค่าเท่าไร แล้วประมูลแข่งกับพ่อค้าคนอื่น ได้มาถูกกว่ามูลค่าจริงคือกำไร แพงกว่าคือขาดทุน ของที่ได้ยังเอาไปตั้งราคาขายเองที่ตลาดกลางได้', 'คนใจเย็น ชอบวัดดวงแบบมีเหตุผล'],
  ]],
  ['งานที่ได้เดินทั่วเมือง', 'ได้รู้จักทุกซอยไปในตัว ยิ่งจำทางได้ยิ่งทำเงินได้ไว', [
    ['rider', 'tor', 'ศูนย์ไรเดอร์', 'รับออเดอร์ในมือถือ ไปรับอาหารที่ร้าน แล้วขี่ไปส่งให้ถึงมือ ได้ทั้งค่าส่งและทิป ต้องมีใบขับขี่ สอบครั้งเดียวที่โชว์รูมรถ', 'คนชอบขี่รถเล่น'],
    ['courier', 'duan', 'หน้าคลังสินค้า', 'เดินส่งพัสดุตามบ้าน ไม่ต้องมีใบขับขี่ ส่งครบเร็วมีโบนัส ช่วงพักมีเกมเรียงกล่องให้เล่นแก้มือ', 'คนเพิ่งเริ่ม ยังไม่มีรถ'],
    ['office', 'napa', 'ตึกบริษัทไทยเทค', 'เข้างาน 08:00 เลิก 17:00 ตามเวลาในเกม รับซองเอกสารไปส่งตามอาคารต่างๆ ยิ่งไกลยิ่งได้มาก ทำโอทีต่อได้ถึง 21:00 แต่มาสายโดนหักเงิน และขยันขึ้นเรื่อยๆ จะได้เลื่อนตำแหน่ง', 'คนชอบมีตารางชัดเจน'],
    ['photographer', 'focus', 'จัตุรัสกลางเมือง', 'รับจ้างถ่ายสถานที่ งานแต่ง และสัตว์ที่ไม่ค่อยโผล่มาให้เห็น ต้องจัดเฟรมเองจริงๆ รูปที่ดีได้ขึ้นอัลบั้มของเมือง', 'คนชอบเดินดูวิว'],
  ]],
  ['งานช่วยเหลือผู้คน', 'งานที่คนทั้งเมืองพึ่งพา มีทั้งเรื่องเร่งด่วนและเรื่องที่ต้องใช้หัวคิด', [
    ['doctor', 'prae', 'โรงพยาบาล', 'รับเคสฉุกเฉินในห้อง ICU หยิบยากับเครื่องมือให้ถูกแล้วรักษาให้ทันเวลา หรือค่อยๆ วินิจฉัยคนไข้บนเตียงจากอาการที่เขาเล่า', 'คนชอบความตื่นเต้น'],
    ['police', 'ek', 'สถานีตำรวจ', 'ลาดตระเวน ตามหาหมาหลงทาง และไล่ตามคนทำผิดในเมือง ซึ่งบางครั้งก็เป็นผู้เล่นคนอื่น', 'คนชอบไล่ตาม'],
    ['detective', 'det', 'หอสมุดเมือง', 'รับคดีของหาย คนหาย เก็บเบาะแส สอบปากคำพยาน แล้วชี้ตัวคนร้าย ถ้าชี้ผิดก็ต้องเริ่มคิดใหม่ คดีที่ปิดได้ถูกเก็บไว้ในสมุดคดีของคุณ', 'คนชอบไขปริศนา'],
    ['teacher', 'prasert', 'มหาวิทยาลัย', 'ช่วยสอนผู้เล่นที่กำลังเรียน ให้ได้ EXP คาบนั้นเพิ่ม ตรวจการบ้าน และตามเด็กที่โดดเรียนกลับมา', 'คนชอบช่วยผู้เล่นใหม่'],
    ['mechanic', 'piak', 'อู่หน้าโชว์รูมรถ', 'ตระเวนซ่อมรถเสียทั่วเมือง ปะยาง เปลี่ยนแบต ตรวจรถก่อนส่งมอบ มีเกมซ่อมรถด่วนให้ฝึกมือ', 'คนชอบงานช่าง'],
  ]],
  ['งานวัดและงานบ้านๆ', 'จังหวะช้ากว่า ใกล้ชิดกับชาวเมือง และมีเรื่องเล่าเยอะกว่าที่คิด', [
    ['monk', 'yen', 'วัด', 'ตื่นเช้าออกบิณฑบาตรอบเมืองช่วง 05:00–10:00 ฉันได้ถึงเที่ยงวันเท่านั้น หิวช้ากว่าคนทั่วไป และได้คุยกับคนที่มาทำบุญทุกวัน', 'คนอยากเล่นแบบสงบ'],
    ['templeboy', 'tui', 'หน้าประตูวัด', 'ตามหลวงพ่อออกบิณฑบาต กวาดลานวัด ซื้อของไหว้พระ เดินบอกบุญ', 'คนชอบงานเล็กๆ ทำเพลินๆ'],
    ['undertaker', 'sap', 'หน้าประตูวัด', 'เตรียมพิธี ปลอบญาติ ลอยอังคาร ฟังดูน่ากลัวแต่จริงๆ เป็นงานที่อบอุ่นที่สุดงานหนึ่งในเมือง', 'คนไม่กลัวความมืด'],
    ['rancher', 'thung', 'ฟาร์มปศุสัตว์ข้างวัด', 'ให้อาหารไก่ หมู วัว แล้วกลับมาเก็บไข่กับนมไปขาย เชฟในเมืองรอซื้ออยู่', 'คนชอบเลี้ยงสัตว์'],
    ['thug', 'suea', 'ตลาด', 'นักเลงใจดีที่ใช้ปากมากกว่ามือ ไกล่เกลี่ยวัยรุ่น ตามหนี้ คุ้มกันเสี่ย และงัดข้อโชว์พลัง', 'คนชอบบทบาทแปลกๆ'],
    ['beggar', 'juk', 'จัตุรัสกลางเมือง', 'นั่งขอทาน หรือวิ่งเก็บขยะหลบสิ่งกีดขวางไปให้ไกลที่สุด เป็นทางตั้งตัวของคนที่เงินหมดกระเป๋า', 'คนเริ่มใหม่จากศูนย์'],
  ]],
];
function jobs() {
  const listed = JOBS.flatMap(g => g[2]), open = Object.entries(D.CAREERS).filter(([k, c]) => k !== 'none' && !c.secret), secret = Object.values(D.CAREERS).filter(c => c.secret).length;
  const miss = open.filter(([k]) => !listed.some(j => j[0] === k)); if (miss.length) throw new Error('jobs page: write about ' + miss.map(m => m[0]).join(', '));
  const need = open.filter(([, c]) => c.need.length); if (need.length) throw new Error('jobs page says no diploma is needed, but: ' + need.map(m => m[0]).join(', '));
  return page('jobs', { pic: 'market_r', title: `อาชีพทั้งหมดในเกม Lifetown ชีวิตนี้ปั้นได้ · ${open.length} อาชีพ`, desc: `รวม ${open.length} อาชีพในเกมจำลองชีวิต Lifetown แต่ละงานทำอะไร สมัครที่ไหน เหมาะกับใคร พร้อมวิธีเลือกงานแรกและเพิ่มรายได้`,
    h1: 'อาชีพในเมือง', lead: `มี ${open.length} อาชีพให้สมัครได้ตั้งแต่วันแรก ไม่ต้องมีวุฒิ เปลี่ยนใจย้ายงานเมื่อไรก็ได้`, body: `
<section>
  <h2>เลือกงานแรกยังไงดี</h2>
  <p>ทุกอาชีพใน Lifetown มีงานให้ลงมือทำจริง ไม่ใช่กดแล้วนั่งรอเงิน หมอต้องหยิบยาให้ถูก แคชเชียร์ต้องทอนเงินให้ครบ นักสืบต้องชี้ตัวคนร้ายเอง เพราะฉะนั้นวิธีเลือกที่ดีที่สุดคือถามตัวเองว่าอยากทำอะไรซ้ำๆ แล้วไม่เบื่อ</p>
  <p>ถ้ายังนึกไม่ออก ลองเริ่มที่พนักงานส่งของหรือแคชเชียร์ สองงานนี้ไม่ต้องมีรถ ไม่ต้องจำสูตร และทำให้รู้จักเมืองเร็ว จากนั้นค่อยย้ายไปงานที่ชอบจริงๆ</p>
  <ul class="ticks">
    <li><b>ไม่ต้องสอบก่อนสมัคร</b> เดินไปคุยกับคนประจำที่ทำงานแล้วเริ่มได้เลย มีแค่ไรเดอร์ที่ต้องมีใบขับขี่</li>
    <li><b>ยิ่งทำยิ่งเก่ง</b> แต่ละอาชีพมีเลเวลของตัวเอง เลเวลสูงขึ้นได้เงินต่อครั้งมากขึ้น</li>
    <li><b>ไปเรียนเพิ่มได้</b> คาบเรียนที่มหาวิทยาลัยให้ประสบการณ์กับอาชีพที่ทำอยู่ ถ้ายังว่างงาน เมืองจะเก็บไว้ให้จนกว่าจะได้งานแรก</li>
    <li><b>เข้ากะได้</b> ตำรวจ เชฟ ช่างซ่อมรถ และแพทย์ คุยกับหัวหน้างานแล้วกดเข้ากะ 90 วินาที ลูกค้าจะเดินมาหาเอง ทำแต้มดีได้ถึงเกรด S</li>
    <li><b>ทำต่อเนื่องได้โบนัส</b> ทำงานติดกันโดยไม่ทิ้งช่วงจะได้ค่าจ้างเพิ่ม</li>
  </ul>
</section>
${JOBS.map(([t, d, L]) => `<section>
  <h2>${t}</h2>
  <p>${d}</p>
  <div class="who">
${L.map(([k, f, w, x, s]) => { const c = D.CAREERS[k]; if (!c) throw new Error('no career ' + k); return `    <article>${face(f, 'คนที่รับสมัครงาน' + c.name)}<div><h3>${c.name}</h3><p>${x}</p><p class="by">สมัครที่ <b>${w}</b> · เหมาะกับ${s}</p></div></article>`; }).join('\n')}
  </div>
</section>`).join('\n')}
<section>
  <h2>อาชีพลับ</h2>
  <p>นอกจากที่เล่ามา เมืองนี้ยังมีอีก ${secret} อาชีพที่ไม่มีป้ายรับสมัคร ไม่มีใครบอกชื่อให้ก่อน สิ่งเดียวที่บอกได้คือมันขึ้นกับว่าคุณใช้ชีวิตแบบไหนในเมือง ทั้งทางดีสุดๆ และอีกทางหนึ่ง</p>
</section>` });
}

// ------------------------------------------------------------------ 🐟 fish
const NAMES = ['', 'ทั่วไป', 'ไม่ธรรมดา', 'หายาก', 'มหากาพย์', 'ตำนาน'];
const hr = h => String(h).padStart(2, '0') + ':00', when = it => it.hr ? `${hr(it.hr[0])}–${hr(it.hr[1])}` : it.tod === 'n' ? 'กลางคืน' : it.tod === 'd' ? 'กลางวัน' : 'ทั้งวัน';
function fish() {
  const pools = [['lake', 'น้ำจืด', 'ทะเลสาบฝั่งซ้าย บ่อขวาเมือง และบ่อทั่วไป'], ['sea', 'ทะเล', 'หาดและสะพานปลาทางขวาสุดของเมือง'], ['temple', 'สระบัววัด', 'ในเขตวัด บรรยากาศเงียบ มีปลาที่ไม่อยู่ที่อื่น']];
  const ids = p => D.FISH[p].map(f => f[0]).filter(i => i && D.ITEMS[i].kind === 'fish' && !/หีบ/.test(D.ITEMS[i].name)), all = new Set(pools.flatMap(p => ids(p[0]))), rare = Object.values(D.RAREFISH.ITEMS).filter(i => i.set).length, total = all.size + rare, cnt = r => [...all].filter(i => D.ITEMS[i].rar === r).length;
  const seen = new Set(), sets = D.RAREFISH.SETS;
  const card = i => { const it = D.ITEMS[i]; return `<li><img src="assets/fish/s/${it.spr.slice(5)}.webp?v=1" alt="${it.name}" width="100" height="73" loading="lazy"><b>${it.name}</b><small>${when(it)} · ${n(it.base)} LC</small></li>`; };
  return page('fish', { pic: 'lake_r', title: `ปลาในเกม Lifetown ${total} ชนิด ตกที่ไหน เวลาไหน ใช้เบ็ดอะไร`, desc: `วิธีตกปลาในเกม Lifetown ปลา ${total} ชนิดอยู่บ่อไหน ออกช่วงไหน ราคาเท่าไร เลือกเบ็ดยังไง พร้อมเคล็ดลับชนะปลาตัวใหญ่`,
    h1: 'ตกปลาใน Lifetown', lead: `ปลา ${total} ชนิด 3 แหล่งน้ำ ตั้งแต่ปลาซิวตัวละไม่กี่สิบ ไปจนถึงตัวที่คนทั้งเมืองยังไม่เคยเห็น`, body: `
<section>
  <h2>วิธีตกปลา</h2>
  <ol class="steps">
    <li><h3>ซื้อเบ็ดคันแรก</h3>${D.RODS.bamboo.name}ราคา ${n(D.RODS.bamboo.price)} LC ก็เริ่มได้แล้ว เดินไปริมน้ำที่ไหนก็ได้แล้วกดปุ่มใหญ่เพื่อเหวี่ยงเบ็ด</li>
    <li><h3>รอทุ่นจม</h3>พอทุ่นจมจะมีเครื่องหมายตกใจขึ้น ให้กดทันที ช้าไปปลาจะหลุด เบ็ดดีขึ้นหรือชำนาญขึ้นจะมีเวลากดนานขึ้น</li>
    <li><h3>สู้กับปลา</h3>กดค้างให้กรอบเขียวลอยขึ้น ปล่อยให้ตกลง คุมให้ปลาอยู่ในกรอบจนเกจเต็ม ปลาตัวเล็กว่ายนิ่ง ปลาตำนานว่ายเหมือนโกรธใครมา</li>
    <li><h3>ขาย ทำอาหาร หรือเก็บ</h3>ขายให้ร้านปลา เอาไปทำกับข้าว วางแผงขายเอง หรือปล่อยที่วัดเพื่อทำบุญ ปลาชนิดใหม่ทุกตัวถูกติดลงสมุดชีวิตให้อัตโนมัติ</li>
  </ol>
</section>
<section>
  <h2>เลือกเบ็ดคันไหนดี</h2>
  <p>เบ็ดมีผลสามอย่าง คือเวลาที่ให้กด ขนาดกรอบตอนสู้ และโอกาสเจอปลาหายาก ถ้าเพิ่งเริ่มยังไม่ต้องรีบซื้อแพง ตกด้วยเบ็ดไม้ไผ่จนมีเงินสำรอง แล้วค่อยขยับไปไฟเบอร์กลาส จะรู้สึกว่าง่ายขึ้นทันที</p>
  <div class="tb nw"><table><thead><tr><th>เบ็ด</th><th>ราคา</th><th>เหมาะกับ</th></tr></thead><tbody>
${Object.values(D.RODS).map(r => `    <tr><td>${r.name}</td><td>${n(r.price)} LC</td><td>${r.desc}</td></tr>`).join('\n')}
  </tbody></table></div>
</section>
<section>
  <h2>ระดับความหายาก</h2>
  <p>ในปลา ${all.size} ชนิดที่ตกได้ตลอดปี แบ่งเป็น 5 ระดับ ยิ่งสูงยิ่งเจอยาก สู้ยาก และขายได้แพง</p>
  <div class="tb nw"><table><thead><tr><th>ระดับ</th><th>จำนวน</th><th>เล่าให้ฟัง</th></tr></thead><tbody>
    <tr><td>${NAMES[1]}</td><td>${cnt(1)} ชนิด</td><td>เจอบ่อย ใช้ทำอาหารและส่งเควสต์</td></tr>
    <tr><td>${NAMES[2]}</td><td>${cnt(2)} ชนิด</td><td>รายได้หลักของคนตกปลา</td></tr>
    <tr><td>${NAMES[3]}</td><td>${cnt(3)} ชนิด</td><td>เริ่มสู้แรง เบ็ดคาร์บอนช่วยได้มาก</td></tr>
    <tr><td>${NAMES[4]}</td><td>${cnt(4)} ชนิด</td><td>ตัวเดียวอาจจ่ายค่าเบ็ดคันใหม่ได้ทั้งคัน</td></tr>
    <tr><td>${NAMES[5]}</td><td>${cnt(5)} ชนิด</td><td>ตกได้เมื่อไร เพื่อนของคุณจะได้ข่าว ไม่เฉลยชื่อตรงนี้ ไปเจอเองสนุกกว่า</td></tr>
  </tbody></table></div>
</section>
${pools.map(([p, t, w]) => { const L = ids(p).filter(i => D.ITEMS[i].rar <= 2 && !seen.has(i)).sort((a, b) => D.ITEMS[a].base - D.ITEMS[b].base); L.forEach(i => seen.add(i)); const r3 = ids(p).filter(i => D.ITEMS[i].rar === 3).length; return `<section>
  <h2>${t}</h2>
  <p>${w} ตารางนี้คือปลาที่มือใหม่เจอได้ เรียงจากราคาน้อยไปมาก${r3 ? ` ที่นี่ยังมีปลาหายากอีก ${r3} ชนิด และตัวที่หายากกว่านั้นรออยู่` : ''}</p>
  <ul class="fishes">
${L.map(i => '    ' + card(i)).join('\n')}
  </ul>
</section>`; }).join('\n')}
<section>
  <h2>ปลาพิเศษ ${rare} ชนิดที่เบ็ดแพงอย่างเดียวช่วยไม่ได้</h2>
  <p>ปลากลุ่มนี้ต้องไปให้ถูกที่ ถูกฤดู บางตัวต้องถูกชั่วโมงด้วย ในสมุดชีวิตจะขึ้นเป็นคำใบ้แทนชื่อจนกว่าจะตกได้</p>
  <div class="tb"><table><thead><tr><th>กลุ่ม</th><th>เงื่อนไข</th></tr></thead><tbody>
${Object.values(sets).map(s => `    <tr><td>${s.name}</td><td>${s.how}</td></tr>`).join('\n')}
  </tbody></table></div>
  <p>เรื่องฤดูในเมืองเปลี่ยนเมื่อไร อ่านต่อได้ที่หน้า <a href="/seasons.html">ฤดูกาล</a></p>
</section>
<section>
  <h2>เคล็ดลับจากริมน้ำ</h2>
  <ul class="ticks">
    <li><b>แตะปุ่มเบาๆ ถี่ๆ</b> คุมกรอบได้นิ่งกว่ากดค้างยาว โดยเฉพาะปลาที่ว่ายสลับทิศเร็ว</li>
    <li><b>ไปทั้งกลางวันและกลางคืน</b> หนึ่งวันในเกมเท่ากับ 24 นาทีจริง ปลาหลายชนิดออกเฉพาะตอนมืด รอไม่นาน</li>
    <li><b>ดูป้ายรับซื้อที่สมาคมประมง</b> บางวันมีคนตามหาปลาบางชนิดในราคาสูงกว่าร้านหลายเท่า</li>
    <li><b>ตกปลาแล้วเมื่อย</b> พลังงานลดลงทุกครั้งที่เหวี่ยงเบ็ด พกของกินติดกระเป๋าไว้เสมอ</li>
  </ul>
</section>` });
}

// ------------------------------------------------------------------ 💞 townsfolk: their own line from the game + what a day with them is like, written here
const HOME = {
  somjai: 'ตื่นก่อนใครในเมือง เช้าอยู่แถวจัตุรัส สายๆ ไปร้านดอกไม้ ใครมาใหม่แล้วยังไม่รู้จะคุยกับใคร ป้าคือคนที่ชวนคุยง่ายที่สุด',
  joe: 'หลังแปดโมงเจอได้หน้าบริษัท ตกเย็นย้ายไปอยู่ร้านอาหาร ซื้อกาแฟไปฝากสักแก้วเขาจะจำคุณได้',
  may: 'กลางวันอยู่ร้านแฟชั่น ค่ำๆ มาเดินเล่นแถวจัตุรัสกับสมาคมประมง ชอบเล่าเรื่องคนอื่นเก่งกว่าเรื่องตัวเอง',
  dam: 'เช้าอยู่ร้านอุปกรณ์ บ่ายอยู่โชว์รูมรถ แต่ถ้าหาไม่เจอให้ไปดูที่ริมน้ำตอนเย็น แกมีเรื่องปลาตัวหนึ่งที่ยังค้างคาใจ',
  tonkla: 'เรียนตอนเช้า เล่นเกมตอนเย็น มีทฤษฎีแปลกๆ เกี่ยวกับเมืองนี้เยอะมาก และบางข้อก็ฟังดูมีเหตุผลจนน่าขนลุก',
  mprang: 'เลิกเรียนแล้ววิ่งไปร้านสัตว์เลี้ยงทุกวัน ช่างสังเกตกว่าผู้ใหญ่หลายคน',
  nuan: 'ปลูกผักเก่งแต่ผักหายบ่อย ถ้าคุณมีผักสดจากสวนตัวเอง แกรับไว้ด้วยความดีใจเสมอ',
  choei: 'นั่งมองน้ำอยู่ที่สมาคมประมงแทบทั้งวัน พูดน้อยมาก แต่คนที่อดทนนั่งเป็นเพื่อนจะได้รู้อะไรบางอย่าง',
  james: 'อยากดังในโลกออนไลน์ มีไอเดียคลิปใหม่ทุกวันและต้องการคนช่วยถ่ายเสมอ',
};
const GROUPS = [
  ['คนที่ต้องแวะหาบ่อย', ['d_guide', 'd_doctor', 'd_chef', 'd_market', 'd_bank', 'd_estate', 'd_furn', 'd_fashion', 'd_barber', 'd_restaurant', 'd_dealer', 'd_workshop']],
  ['หัวหน้างานของแต่ละอาชีพ', ['d_police', 'd_policedesk', 'd_detective', 'd_photographer', 'd_courier', 'd_rider', 'd_riderdesk', 'd_office', 'd_pr', 'd_merchant', 'd_mechanic', 'd_thug', 'd_bartender', 'd_cashier', 'd_school', 'd_fishing']],
  ['คนวัด คนสวน และคนที่มีเรื่องเล่า', ['d_monk', 'd_templeboy', 'd_undertaker', 'd_beggar', 'd_fortune', 'd_balloon', 'd_plant', 'd_pet1', 'd_pet2', 'd_condo', 'd_cstore1', 'd_cstore2', 'd_cstore3', 'd_cstore4']],
];
const FACE = { d_monk: 'yen', d_templeboy: 'tui', d_undertaker: 'sap', d_mechanic: 'piak', d_thug: 'suea', d_detective: 'det', d_photographer: 'focus', d_courier: 'duan', d_office: 'napa', d_fishing: 'lek', d_merchant: 'chai', d_doctor: 'prae', d_chef: 'mee', d_rider: 'tor', d_police: 'ek', d_bartender: 'ann', d_cashier: 'nan', d_beggar: 'juk', d_guide: 'fah', d_workshop: 'to', d_balloon: 'pong', d_fortune: 'chantra', d_pet1: 'mali', d_pet2: 'phupha', d_restaurant: 'daeng', d_barber: 'oh', d_plant: 'saijai', d_furn: 'keng', d_policedesk: 'somsri', d_school: 'prasert', d_cstore1: 'fon', d_cstore2: 'poom', d_cstore3: 'praeshop', d_cstore4: 'boon', d_market: 'sri', d_estate: 'jim', d_pr: 'praew', d_condo: 'praewcondo', d_fashion: 'muk', d_riderdesk: 'bank', d_dealer: 'om', d_bank: 'nid' };
function people() {
  const town = [...D.FOLK.town, ...D.FOLK.housing], desk = Object.fromEntries(Object.values(DESK).filter(r => r?.id).map(r => [r.id, r])), item = i => D.ITEMS[i]?.name || '';
  const count = town.length + Object.keys(FACE).length, lv = D.FOLK_LVN;
  return page('people', { pic: 'wat_h', title: `ชาวเมือง Lifetown รู้จักเพื่อนบ้าน ${count} คน เนื้อเรื่อง ความสนิท และการแต่งงาน`, desc: `แนะนำชาวเมืองในเกม Lifetown ใครอยู่ที่ไหน ชอบของขวัญอะไร สนิทแล้วได้อ่านเรื่องของเขา ไปจนถึงแต่งงานและมีลูกด้วยกัน`,
    h1: 'ชาวเมือง', lead: `เพื่อนบ้าน ${count} คนที่มีตารางชีวิต ของโปรด วันเกิด และเรื่องที่ยังไม่เคยเล่าให้ใครฟัง`, body: `
<section>
  <h2>สนิทกับชาวเมืองยังไง</h2>
  <p>ชาวเมืองใน Lifetown ไม่ใช่แค่ร้านค้าที่พูดได้ เขาจำได้ว่าคุณเคยให้อะไร พูดกับคุณต่างไปเมื่อสนิทขึ้น และบางคนรู้จักกันเองจนถ้าคุณดีกับคนหนึ่ง อีกคนก็ได้ยินเรื่องของคุณ</p>
  <ol class="steps">
    <li><h3>แวะทักทาย</h3>เดินเข้าไปใกล้แล้วกดคุย คนที่ไม่ได้ประจำร้านจะเดินไปมาตามเวลา เช้าอยู่ที่หนึ่ง เย็นอยู่อีกที่</li>
    <li><h3>ให้ของที่เขาชอบ</h3>ของโปรดได้ใจมากที่สุด ของที่ชอบรองลงมา ให้ในวันเกิดของเขาได้ผลสองเท่า</li>
    <li><h3>ช่วยเรื่องที่เขาขอ</h3>แต่ละวันจะมีคนขอให้ช่วยหาของหรือวิ่งธุระ ช่วยบ่อยๆ จะเลื่อนขั้นจาก${lv[0]} เป็น${lv[1]} ${lv[2]} ${lv[3]} จนถึง${lv[4]}</li>
    <li><h3>ฟังเรื่องของเขา</h3>คนที่มีเรื่องเล่าจะเปิดให้ฟังทีละบท วันละบท ยิ่งสนิทยิ่งได้ฟังลึกขึ้น บางเรื่องโยงไปถึงความลับของเมือง</li>
  </ol>
</section>
<section>
  <h2>เพื่อนบ้านที่เดินอยู่ในเมือง</h2>
  <p>เก้าคนนี้ไม่ได้ยืนประจำที่ ต้องรู้ตารางของเขาถึงจะเจอ</p>
  <div class="who">
${town.map(f => { if (!HOME[f.id]) throw new Error('people page: write about ' + f.id); return `    <article>${face(f.id, short(f.name))}<div><h3>${short(f.name)}</h3><p>${f.about}</p><p>${HOME[f.id]}</p><p class="by">ชอบ <b>${f.likes.slice(0, 3).map(item).join(' ')}</b></p></div></article>`; }).join('\n')}
  </div>
</section>
${GROUPS.map(([t, L]) => `<section>
  <h2>${t}</h2>
  <div class="who small">
${L.map(id => { const r = desk[id]; if (!r) throw new Error('people page: nobody called ' + id); return `    <article>${face(FACE[id], short(r.name))}<div><h3>${short(r.name)}</h3><p class="by">${role(r.name)}</p><p>${r.about}</p></div></article>`; }).join('\n')}
  </div>
</section>`).join('\n')}
<section>
  <h2>จากเพื่อน เป็นคนในครอบครัว</h2>
  <div class="split"><img src="assets/ms/fam_wedding.webp" alt="ภาพงานแต่งงานที่ซุ้มวัดในเกม" loading="lazy"><div>
  <p>ถ้าสนิทกันมากพอ คุณชวนชาวเมืองไปเดต ขอแต่งงาน และจัดงานที่ซุ้มวัดได้ แต่งกับเพศไหนก็ได้ หลังแต่งเขาจะย้ายมาอยู่บ้านคุณ เดินไปมาในบ้านตามเวลา ทำกับข้าวหรือรดน้ำสวนให้ และชวนคุยเรื่องที่คุณเคยเล่าให้ฟัง</p>
  <p>จากนั้นทั้งคู่ไปขอพรมีลูกที่วัดได้ ลูกเริ่มจากนอนเปล ค่อยๆ คลาน แล้ววิ่งเล่นในบ้าน ลูกโตเฉพาะวันที่คุณดูแล ถ้าไม่ได้เข้าเกมหลายวันก็แค่หยุดโต ไม่ป่วยและไม่หายไปไหน</p></div></div>
</section>` });
}

// ------------------------------------------------------------------ 🍂 seasons
const LOOK = [
  ['wat_h', 'หน้าร้อน', 'ก.พ. – พ.ค.', '2 วัน', 'ราชพฤกษ์กับชมพูพันธุ์ทิพย์บานทั้งเมือง หญ้าออกเหลือง กลีบดอกร่วงเป็นวงใต้ต้น เป็นช่วงที่เดินถ่ายรูปได้ทั้งวัน', 'h'],
  ['wat_r', 'หน้าฝน', 'มิ.ย. – ก.ย.', '2 วัน', 'หญ้าเขียวเข้ม มีแอ่งน้ำ เห็ดกับเฟิร์นขึ้นตามโคนต้นไม้ ฝนปรอยเป็นช่วงๆ แล้วหยุด', 'r'],
  ['wat_a', 'ใบไม้เปลี่ยนสี', 'ต.ค.', '12 ชั่วโมง', 'สั้นที่สุดในรอบปี ต้นไม้เป็นสีส้มทั้งเมือง ใบไม้ปลิวผ่านหน้าไป ใครอยากเห็นต้องมาให้ทัน', 'a'],
  ['wat_w', 'หน้าหนาว', 'พ.ย. – ม.ค.', 'วันครึ่ง', 'หิมะคลุมสนามหญ้า หลังคา ม้านั่ง และยอดเจดีย์วัด หน้าต่างบ้านเปิดไฟสีอุ่น มีตุ๊กตาหิมะโผล่ตามสวน', 'w'],
];
function seasons() {
  const of = se => D.RAREFISH.SEASONS[se][0], sea = [0, 1, 2].map(s => Object.values(D.RAREFISH.ITEMS).filter(i => i.set === 'ss' && i.se === s).length), suit = k => Object.values(D.OUTFITS).find(o => o.sea === k);
  return page('seasons', { pic: 'wat_w', title: 'ฤดูกาลในเกม Lifetown เมืองเปลี่ยนหน้าตา 4 แบบ เปลี่ยนเมื่อไร มีอะไรเฉพาะฤดู', desc: 'ปฏิทินฤดูกาลในเกม Lifetown หน้าร้อน หน้าฝน ใบไม้เปลี่ยนสี และหิมะ แต่ละฤดูนานกี่วันจริง มีปลา ชุด และเทศกาลอะไรให้เก็บ',
    h1: 'ฤดูกาล', lead: 'หนึ่งปีในเมืองเท่ากับ 6 วันจริง เข้ามาคนละวันก็เห็นเมืองคนละแบบ', body: `
<section>
  <h2>เมืองเปลี่ยนยังไง</h2>
  <p>ปฏิทินของเมืองเดินเร็วกว่าปฏิทินจริง หนึ่งวันในเกมยาว 24 นาที หนึ่งเดือนมี 30 วัน ปีหนึ่งจึงใช้เวลาราว 6 วันจริง ทุกคนในเมืองอยู่ในฤดูเดียวกันเสมอ เพราะนับจากนาฬิกาเรือนเดียวกัน</p>
  <p>พอฤดูเปลี่ยน สิ่งที่เห็นเปลี่ยนตามทั้งเมือง ทั้งสีหญ้า ต้นไม้ ของบนพื้น หลังคาตึก ไปจนถึงภาพในแผนที่ แตะไอคอนเล็กๆ ข้างนาฬิกาในเกมจะบอกว่าฤดูนี้เหลืออีกกี่ชั่วโมง</p>
</section>
${LOOK.map(([f, t, m, d, x, k]) => `<section>
  <h2>${t}</h2>
  <div class="wide">${shot(f, 'วัดในเมือง Lifetown ช่วง' + t, 'วัดช่วง' + t)}</div>
  <p>${x}</p>
  <p class="by">เดือนในเกม <b>${m}</b> · นานจริงราว <b>${d}</b> · ชุดที่ขายเฉพาะช่วงนี้ <b>${suit(k).name}</b></p>
</section>`).join('\n')}
<section>
  <h2>ของที่มีเฉพาะฤดู</h2>
  <div class="tb"><table><thead><tr><th>อะไร</th><th>รายละเอียด</th></tr></thead><tbody>
    <tr><td>ปลาประจำฤดู</td><td>${of(0)} ${sea[0]} ชนิด ${of(1)} ${sea[1]} ชนิด ${of(2)} ${sea[2]} ชนิด (สำหรับปลา เดือนตุลาคมนับเป็นหน้าหนาว) อ่านวิธีตกได้ที่หน้า <a href="/fish.html">ปลา</a></td></tr>
    <tr><td>ชุดประจำฤดู</td><td>มี 4 ชุด ชุดละ ${n(suit('h').price)} LC ซื้อด้วยเงินในเกม ร้านแฟชั่นวางขายเฉพาะตอนถึงฤดู ซื้อแล้วใส่ได้ตลอดปี</td></tr>
    <tr><td>ปลาหิมพานต์</td><td>ตกได้ตัวละครั้งต่อฤดู พลาดแล้วต้องรอรอบหน้า</td></tr>
  </tbody></table></div>
</section>
<section>
  <h2>เทศกาลตามวันจริง</h2>
  <p>นอกจากฤดูในเกม เมืองยังฉลองตามปฏิทินของโลกจริงด้วย ช่วงคริสต์มาส (24–26 ธ.ค.) และข้ามปี (31 ธ.ค.–1 ม.ค.) หิมะตกทั้งเมืองไม่ว่าในเกมจะเป็นเดือนอะไร</p>
  <div class="tb"><table><thead><tr><th>เทศกาล</th><th>เกิดอะไรขึ้น</th></tr></thead><tbody>
    <tr><td>ปีใหม่</td><td>จัตุรัสแต่งไฟ มีป้ายนับถอยหลัง เที่ยงคืนจุดพลุพร้อมกันทั้งเมือง</td></tr>
    <tr><td>ตรุษจีน</td><td>รับอั่งเปาได้ทุกวันตลอดช่วงเทศกาล</td></tr>
    <tr><td>วาเลนไทน์</td><td>ความสนิทกับเพื่อนและคู่รักขึ้นเร็วสองเท่า</td></tr>
    <tr><td>ลอยกระทง</td><td>ทำกระทงแล้วลอยด้วยกันริมน้ำ เลือกลอยคู่กับเพื่อนได้</td></tr>
  </tbody></table></div>
</section>
<section>
  <h2>ถ้าเครื่องช้าหรือไม่ชอบฝน</h2>
  <p>เม็ดฝน เกล็ดหิมะ และใบไม้ที่ปลิวเป็นของเบาๆ ไม่คลุมหน้าจอ ถ้าอยากปิด ไปที่ตั้งค่า แท็บจอ แล้วปิด "ฝน หิมะ และใบไม้ที่ตกจากฟ้า" เมืองยังเปลี่ยนสีตามฤดูเหมือนเดิม</p>
</section>` });
}

const build = () => ({ 'jobs.html': jobs(), 'fish.html': fish(), 'people.html': people(), 'seasons.html': seasons() });
module.exports = { build, PAGES };
if (require.main === module) for (const [f, s] of Object.entries(build())) { fs.writeFileSync(R('public/' + f), s); console.log(f, (s.length / 1024).toFixed(0) + ' KB', s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').length + ' letters'); }
