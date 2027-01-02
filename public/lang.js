// 🌐 Language: Thai (default) / English. The game is written in Thai; in English mode we swap known
// texts on screen (page text, button tips, canvas text) using the EN list below. Add lines to EN to translate more.
// Text not in the list stays Thai, so it's safe to translate bit by bit.
(() => {
  let L = 'th'; try { L = localStorage.getItem('lt_lang') || 'th'; } catch { }
  window.LT_LANG = L;
  window.setLang = l => { try { localStorage.setItem('lt_lang', l); } catch { } location.reload(); };

  const EN = {
    'บัพ': 'Buffs', 'ภารกิจ': 'Quests', 'เงินจากงานเพิ่ม': 'More job pay', 'ปาร์ตี้หมูกระทะ': 'BBQ party', 'ดีบัพ': 'Debuffs',
    'EXP อาชีพ ·': 'Job EXP ·', 'EXP อาชีพ': 'Job EXP',
    'บิน (แอดมิน)': 'Fly (admin)', 'บิน': 'Fly',
    'ซ้อนท้าย': 'Hop on', 'ขึ้นรถ': 'Get in',
    '🎨 ทำสี': '🎨 Paint', 'สีเดิม': 'Original', '🎨 ทำสีนี้': '🎨 Paint this',
    // ── login / start ──
    'Lifetown ชีวิตนี้ปั้นได้': 'Lifetown', 'ชีวิตนี้ปั้นได้': 'Lifetown', '© Lifetown ชีวิตนี้ปั้นได้ · สงวนลิขสิทธิ์': '© Lifetown · All rights reserved',
    'LIFE TOWN · เล่นฟรี ไม่ต้องโหลดแอป': 'LIFE TOWN · Free to play, no app needed',
    'เลือกอาชีพ ตกปลา ทำสวน สร้างบ้าน': 'Pick a job, fish, farm, build a home', 'ในเมืองเดียวกับผู้เล่นตัวจริง': 'in one town with real players',
    'กำลังเชื่อมต่อ...': 'Connecting...', 'แตะเพื่อเปิดเสียง': 'Tap to turn on sound', 'แตะลูกโป่งเล่นระหว่างรอ': 'Pop balloons while you wait',
    'เลือกเกม': 'Games', 'เข้าเล่น': 'Play', 'เร็วๆ นี้': 'Coming soon', 'ทดลองเล่น': 'Try it', 'กำลังสร้างอยู่ เปิดเมื่อไหร่จะบอกที่นี่': 'Still being made. We will tell you here when it opens', 'เข้าไม่ได้ / ลืม PIN': "Can't get in / Forgot PIN", 'เล่นเลย ไม่ต้องสมัคร': 'Play now, no sign-up', 'กลับ': 'Back', 'คู่มือ': 'Guide', 'กลับบ้าน': 'Go home', 'กลับบ้านเลย!': 'Go home!', 'เริ่มชีวิตใหม่!': 'Start my life!',
    'เข้าสู่ระบบ': 'Log in', 'สมัครสมาชิก': 'Sign up', 'เข้าเมือง': 'Enter town', 'เข้าเมือง!': 'Enter town!', 'เข้าเมืองเลย!': 'Enter town now!',
    'เล่นเลย ไม่ต้องสมัคร (ผูกบัญชีทีหลังได้)': 'Play now, no sign-up (bind later)', 'ใช้บัญชีอื่น': 'Use another account', '(จำกัด 2 บัญชี/เครื่อง)': '(max 2 accounts per device)',
    'ID 2–16 ตัว ใช้ A–Z, a–z, 0–9 และ _ - .': 'ID: 2–16 characters (A–Z, a–z, 0–9, _ - .)',
    'ID ของคุณ เช่น somchai99': 'Your ID, e.g. somchai99', 'PIN 4-8 หลัก': '4-8 digit PIN', 'ยืนยัน PIN อีกครั้ง': 'Type PIN again',
    'ตั้งชื่อตัวละคร (ไทย/อังกฤษ 2-16 ตัว)': 'Character name (2-16 letters)', 'แสดง/ซ่อน PIN': 'Show/hide PIN',
    'พี่ฟ้า: น้องชื่ออะไรจ๊ะ?': 'Fah: What\'s your name?', 'เล่นได้เลย ผูกบัญชีทีหลังในตั้งค่า': 'Play now, link an account later', 'ย้อมผมที่ร้านทำผม เปลี่ยนชุดที่ร้านแฟชั่นได้ทีหลัง': 'You can dye your hair at the salon and change clothes at the fashion shop later',
    'แตะเลือกงานแรก พี่ฟ้าพาไปสมัคร': 'Tap your first job, Fah will take you to apply', 'ยังว่างงาน': 'No job yet',
    'ยอมรับ': 'I accept', 'ข้อตกลง': 'Terms', 'นโยบายความเป็นส่วนตัว': 'Privacy policy', 'นโยบายเพชร': 'Gem policy', '📖 คู่มือ': '📖 Guide', 'คืนเงิน': 'Refunds', 'และ': 'and', 'หรือ': 'or',
    'ผู้จัดทำ นาย วราวุฒิ สีเสือ': 'Made by Warawut Seesuea', 'ทะเบียนพาณิชย์เลขที่': 'Commercial registration no.', 'ติดตั้งมือถือ': 'Install on phone', 'ความเป็นส่วนตัว': 'Privacy', 'ขอความช่วยเหลือ': 'Get help', 'ลืม PIN': 'Forgot PIN', 'เข้าเกมไม่ได้': "Can't get in", 'หรือทักทีมงานในกลุ่ม Facebook': 'Or ask in our Facebook group', 'ส่งให้ทีมงาน': 'Send to us', 'ส่งแล้ว': 'Sent', 'ชาย': 'Boy', 'หญิง': 'Girl', 'ชื่อตัวละคร 2-16 ตัว': 'Name, 2-16 letters', 'กำลังกลับบ้าน...': 'Going home...', 'กำลังพากลับบ้าน...': 'Taking you home...', 'ถึงบ้านแล้ว!': 'Home at last!', 'กำลังโหลด': 'Loading', 'ติดตั้งคอม': 'Install on PC', 'แชร์ลิงก์': 'Share link',
    'ใช้รูปนี้': 'Use this picture', 'ปรับรูปโปรไฟล์': 'Adjust profile picture', 'มีอัปเดตเกมใหม่': 'New game update', 'รีเฟรช': 'Refresh',
    // loading screen (23 Dec, game.js + loadscr.js)
    'กำลังเรียกรถเมล์สาย 99...': 'Calling bus line 99...', 'น้องแมวกำลังหาทางกลับบ้าน...': 'The cat is finding the way home...', 'กำลังเปิดไฟทั้งเมือง...': 'Turning on the town lights...', 'ชาวเมืองกำลังแต่งตัว...': 'The townsfolk are getting dressed...',
    'กำลังจัดของเข้าร้าน...': 'Stocking the shops...', 'กำลังปูถนนกลับบ้าน...': 'Paving the road home...', 'ปั้นได้!': 'be anyone!',
    // login + sign-up page (23 Dec): "You can" + "be a doctor" + "!" = the headline over the townsfolk (loginfolk.js)
    'ชีวิตนี้': 'You can', 'ก็ได้': '!', 'เป็นหมอ': 'be a doctor', 'เป็นตำรวจ': 'be a cop', 'เป็นเชฟ': 'be a chef', 'เลี้ยงวัว': 'raise cows', 'เป็นนักสืบ': 'be a detective', 'ขายของจนรวย': 'get rich', 'ตกปลาทั้งวัน': 'fish all day', 'ซิ่งส่งอาหาร': 'race food orders', 'เป็นอะไร': 'be anyone',
    'พิมพ์ PIN ได้เลย': 'Type your PIN,', 'พวกเราไม่แอบดู': "we won't look", 'บ้านฟรี': 'Free home', 'เครื่องมือครบ': 'Free tools', 'เล่นเลย': 'Play now,', 'ไม่ต้องสมัคร': 'no sign-up', 'หรือ มี ID อยู่แล้ว': 'or use your ID', 'ติดตั้งเกม': 'Install game', 'ราคา': 'Prices',
    'PIN อีกครั้ง': 'PIN again', 'ตั้ง ID ภาษาอังกฤษ': 'Pick an ID', 'ตั้ง PIN': 'PIN', 'สมัครด้วย Google': 'Sign up with Google', 'เข้าสู่ระบบด้วย Google': 'Log in with Google',
    'ID 2–16 ตัว: A–Z, 0–9 และ _ - .': 'ID: 2–16 of A–Z, 0–9 and _ - .', 'PIN เป็นตัวเลข 4–8 ตัว จำไว้ใช้เข้าเกม': 'PIN: 4–8 digits. Remember it!', 'พิมพ์ PIN เดิมอีกครั้ง': 'Type the same PIN again',
    'ID ใช้ได้แค่ภาษาอังกฤษกับตัวเลข': 'English letters and numbers only', 'ID เป็นภาษาอังกฤษ (ID ไทยรุ่นเก่ายังเข้าได้)': 'IDs are in English (old Thai IDs still work)', 'ID ห้ามมีเว้นวรรค': 'No spaces in an ID', 'PIN สองช่องไม่ตรงกัน': "The two PINs don't match", 'ติ๊กยอมรับข้อตกลงก่อนสมัครนะ': 'Tick to accept the terms first',
    'ไม่พบ ID นี้': 'No such ID', 'สมัครด้วย ID นี้': 'Sign up with it', 'ID นี้มีคนใช้แล้ว': 'This ID is taken', 'ของฉันเอง': "It's mine", 'PIN ไม่ถูกต้อง': 'Wrong PIN', 'ลืม PIN?': 'Forgot PIN?',
    // ── HUD ──
    'เมนู': 'Menu', 'กระเป๋า': 'Bag', 'มือถือ': 'Phone', 'ปิดมือถือ': 'Close phone', 'โปรไฟล์': 'Profile', 'เพชร': 'Gems', 'ข่าวเมือง': 'Town news', 'หนังสือพิมพ์เมือง': 'Town newspaper',
    'พลัง': 'Energy', 'อิ่ม': 'Food', 'สุข': 'Joy', 'เลือด': 'Health', 'วิ่ง': 'Run', 'พัก': 'Rest', 'อิโมจิ': 'Emoji', 'คุย': 'Talk', 'ใช้งาน': 'Use',
    'ขี่รถ': 'Ride', 'ขอทาน': 'Beg', 'จัดบ้าน': 'Decorate', 'ถูกใจ': 'Like', 'มินิเกม': 'Minigame', 'พาส': 'Pass', 'เติมเงิน': 'Top up', 'เพิ่มเติม': 'More',
    'แก๊ง': 'Gang', 'ระบบ': 'System', 'รวม': 'All', 'ใกล้ๆ': 'Nearby', 'แชท': 'Chat', 'แชทโลก': 'World chat', 'ส่ง': 'Send', 'ลอยกระทง': 'Loy Krathong',
    'ข้าม': 'Skip', 'ถัดไป →': 'Next →', '← กลับ': '← Back', '‹ หุบ': '‹ Hide', 'ยกเลิก': 'Cancel', 'ปิด': 'Off', 'เปิด': 'On', 'ตกลง': 'OK',
    'สาย 99!': 'Line 99!', 'รถเมล์สาย 99': 'Bus line 99', 'แผนที่': 'Map', 'กลับบ้าน': 'Go home', 'ซื้อบ้าน': 'Buy a house', 'เควสต์วันนี้': 'Today\'s quests',
    'ตลาดการ์ด': 'Stock market', 'ทำสวน': 'Farming', 'ตกปลา 79 ชนิด': '79 kinds of fish', 'ไรเดอร์': 'Rider', 'หมอ ICU': 'ICU doctor', 'คุยต่อรอง': 'Negotiate',
    'กลับไปรับงานที่ออฟฟิศ': 'Go back to the office for work', 'คีย์ลัด': 'Shortcuts',
    'แตะสถานที่เพื่อนำทาง · ซูม: ปุ่ม / ล้อเมาส์ / สองนิ้ว': 'Tap a place to get directions · Zoom: buttons / mouse wheel / two fingers',
    'แตะเพื่อพิมพ์ · แชทโลก (ทุกคนในเมืองเห็น)': 'Tap to type · World chat (everyone sees it)', 'พิมพ์คุยกับอีกฝ่าย...': 'Type to talk...',
    'God mode (แอดมิน)': 'God mode (admin)', 'กิจกรรมล็อกอิน 7 วัน': '7-day login event', '7 วัน': '7 days', 'ขึ้น/ลงรถ': 'Get on/off',
    'ความสุข (แตะดูวิธีเพิ่ม)': 'Joy (tap to see how to raise it)', 'ความอิ่ม (แตะดูวิธีเพิ่ม)': 'Food (tap to see how to raise it)',
    'พลังงาน (แตะดูวิธีเพิ่ม)': 'Energy (tap to see how to raise it)', 'สุขภาพ (แตะดูวิธีเพิ่ม)': 'Health (tap to see how to raise it)',
    'ค่าความดี (-1000 ถึง 1000)': 'Virtue (-1000 to 1000)', 'จัดวางเฟอร์นิเจอร์ในบ้าน': 'Arrange furniture at home', 'ซ่อนปุ่มทั้งหมด (โหมดถ่ายรูป)': 'Hide all buttons (photo mode)',
    'ถูกใจบ้านนี้ (ประกวดบ้านสวย)': 'Like this house (house contest)', 'นั่งขอทานตรงนี้': 'Sit and beg here', 'นั่งพักหลับตา (R)': 'Sit and rest (R)',
    'ปุ่มเพิ่มเติม (วิ่ง · พัก · อิโมจิ)': 'More buttons (run · rest · emoji)', 'ผู้เล่นออนไลน์ตอนนี้ · แตะดูรายชื่อ': 'Players online · tap for the list',
    'พาสเมือง · รางวัลรายเดือน': 'Town pass · monthly rewards', 'พูดคุยกับคนใกล้ๆ (F)': 'Talk to someone nearby (F)', 'มินิเกมฆ่าเวลาตอนนั่งทำงาน': 'Minigames for while you work',
    'มีจดหมายใหม่ · แตะเพื่ออ่าน': 'New mail · tap to read', 'ย่อ/ขยาย': 'Shrink/grow', 'ลากขยายกล่องแชท': 'Drag to resize chat',
    'ลากเพื่อย้ายหน้าต่างแชท · แตะสองครั้งเพื่อคืนที่เดิม': 'Drag to move chat · double-tap to reset', 'วาร์ปกลับบ้านทันที': 'Warp home now',
    'วิ่ง (Shift) · กดค้างปุ่มใหญ่ก็วิ่งได้': 'Run (Shift) · or hold the big button', 'หมุน': 'Rotate', 'หุบ/ขยายแชท': 'Hide/show chat', 'อิโมจิบนหัว': 'Emoji above head',
    'เติมเงิน · ของพิเศษ': 'Top up · specials', 'เทศกาลลอยกระทง': 'Loy Krathong festival', 'เปิด/ปิดเสียง': 'Sound on/off',
    'แตะ = ใช้งาน / เข้าอาคาร (E) · กดค้าง = วิ่ง (Shift)': 'Tap = use / enter (E) · hold = run (Shift)',
    // ── menu / phone ──
    'เพื่อน': 'Friends', 'ใครออนไลน์อยู่': 'Who\'s online', 'อันดับ': 'Ranking', 'เศรษฐีของเมือง': 'Richest in town', 'วิธีเล่น': 'How to play', 'ปุ่มและระบบต่างๆ': 'Buttons and systems',
    'ตั้งค่า': 'Settings', 'เสียง · จอ · รีเซ็ต': 'Sound · screen · reset', 'แจ้งบัค': 'Report a bug', 'แจ้งบั๊ก': 'Report a bug', 'ส่งถึงทีมงาน': 'Send to the team',
    'ผู้ช่วยดูแล': 'Moderator', 'แอดมินเท่านั้น': 'Admins only', 'รูป · ฉายา · สถิติ': 'Picture · title · stats', 'รายงานผู้เล่น · ปิดเสียง · เตะ': 'Report · mute · kick',
    'โทรศัพท์': 'Phone', 'จดหมาย': 'Mail', 'เดลิเวอรี': 'Delivery', 'การ์ดบริษัท': 'Stocks', 'รางวัล': 'Rewards', 'สัตว์เลี้ยง': 'Pets', 'สมุดปลา': 'Fish book',
    'ตลาดกลาง': 'Market', 'เฟอร์นิเจอร์': 'Furniture', 'แผงลอย': 'Stalls', 'คู่รัก': 'Couple', 'อีเวนต์': 'Events', 'แสดงสเตตัส': 'Show status', 'ซ่อนสเตตัส': 'Hide status', 'กิจกรรม': 'Events', 'ประมูล': 'Auction', 'กลุ่มเฟสบุ๊ค': 'Facebook group', 'สนับสนุน': 'Support',
    'ตู้เสื้อผ้า': 'Wardrobe', 'โหมดถ่ายรูป': 'Photo mode',
    // ── settings ──
    'ตั้งค่าเกม': 'Game settings', 'ดนตรีประกอบ': 'Music', 'เสียงประกอบ': 'Sound effects', 'ระดับเสียง': 'Volume', 'ประหยัดแบต': 'Battery saver',
    'ขั้นสูงสุด': 'Max', 'เครื่องเย็น แบตอยู่นาน': 'Cooler phone, longer battery', 'จอยอยู่กับที่': 'Fixed joystick', 'ปิด = ลอยตามนิ้ว': 'Off = follows your finger',
    'แจ้งเตือน': 'Notifications', 'ซอมบี้บุก คอมเมนต์ สตรีคใกล้หาย': 'Zombie raids, comments, streak ending', 'iPhone: เพิ่มเกมไปหน้าจอโฮมก่อน': 'iPhone: add the game to your home screen first',
    'ป้ายเหนือหัว': 'Name tags', 'ทั้งหมด': 'All', 'แค่ชื่อ': 'Name only', 'ซ่อน': 'Hidden', 'เต็มจอ': 'Full screen', 'ออกเต็มจอ': 'Exit full screen', 'แนวนอน': 'Landscape',
    'วอลเปเปอร์': 'Wallpaper', 'ชื่อในเกม': 'Name', 'ย้ายเครื่องก็เข้าได้': 'Log in from any device', 'ผูกบัญชี Google': 'Link Google account',
    'คนที่บล็อก': 'Blocked players', 'เลิกบล็อก': 'Unblock', 'แอดมิน': 'Admin', 'เปิด God mode': 'Open God mode', 'รีเซ็ตตัวละคร (เริ่มใหม่)': 'Reset character (start over)',
    'รีเซ็ตตัวละคร': 'Reset character', 'PIN ของคุณ': 'Your PIN', 'ออกจากระบบ': 'Log out', 'ภาษา': 'Language',
    // ── tutorial / opening story / button tour ──
    'ยินดีต้อนรับสู่เมือง!': 'Welcome to town!', 'วิธีเดิน': 'How to walk', 'ภารกิจมือใหม่ 10 นาที': '10-minute starter quests', 'หลงทาง?': 'Lost?',
    'ตัวคุณคือตัวละครที่มีป้ายชื่อ<b>สีเหลือง</b> คนอื่นในเมืองเป็นผู้เล่นจริงทั้งนั้น ทักทายกันได้เลย!': 'You are the character with the <b>yellow</b> name tag. Everyone else in town is a real player, so say hi!',
    'มือถือ: <b>แตะจอยสติ๊กมุมซ้ายล่างแล้วลากนิ้ว</b> (หรือแตะพื้นที่อยากไป)<br>คอม: ปุ่ม <b>W A S D</b> หรือลูกศร · ใช้งาน/เข้าประตู: <b>ปุ่มกลมสีแดง</b> (คอม: E)': 'Phone: <b>touch the joystick at the bottom left and drag</b> (or tap where you want to go)<br>PC: <b>W A S D</b> or arrow keys · Use/enter doors: <b>the round red button</b> (PC: E)',
    'ทำตามรายการ<b>ภารกิจมือใหม่</b>มุมซ้ายบน: ซื้อเบ็ด → ตกปลา → ขาย = <b>เงินก้อนแรก</b> → ซื้อของ → ทักทายเพื่อน<br>ทุกข้อได้รางวัลทันที ครบได้ 🥚 <b>ไข่สัตว์เลี้ยง</b> · แตะแต่ละข้อ ตัวละครจะเดินไปเอง': 'Follow the <b>starter quests</b> at the top left: buy a rod → fish → sell = <b>your first money</b> → buy something → greet a friend<br>Every step gives a reward right away; finish them all for a 🥚 <b>pet egg</b> · Tap a step and your character walks there',
    'แตะ<b>แผนที่เล็ก</b>มุมขวาบน แล้วแตะสถานที่ จะมี<b>ลูกศรสีเหลือง</b>พาไป · หางานทำได้กับ NPC เจ้าหน้าที่ 💬 ตามร้านต่างๆ': 'Tap the <b>small map</b> at the top right, then tap a place and a <b>yellow arrow</b> will lead you · Get jobs from staff NPCs 💬 in the shops',
    'ตัวคุณคือคนที่มีป้ายชื่อ<b>สีเหลือง</b><br>มี<b>เบ็ดในมือ</b>แล้ว! เห็น<b>เงาปลาเรืองแสง</b>ในน้ำตรงหน้าไหม?<br>กดปุ่มใหญ่ <b>🎣 เหวี่ยงเบ็ด</b> ได้เลย': 'You are the one with the <b>yellow</b> name tag<br>You have a <b>fishing rod</b>! See the <b>glowing fish shadow</b> in the water?<br>Press the big <b>🎣 Cast</b> button',
    'รอทุ่นจม': 'Wait', 'แตะเลย!': 'Tap now!',
    'เริ่มตกปลาเลย!': 'Start fishing!', 'เริ่มเลย! (พาไปซื้อเบ็ด)': 'Let\'s go! (to buy a rod)', 'ไปกันเลย! →': 'Let\'s go! →', 'ต่อ →': 'Next →', 'ข้ามเรื่อง': 'Skip story',
    'พี่ฟ้า': 'Fah', 'คุณ': 'you',
    '"{n} ชื่อเพราะจัง! ยินดีต้อนรับสู่<b>Lifetown ชีวิตนี้ปั้นได้</b>นะ<br>ใครหลงมาที่นี่ได้เริ่มชีวิตใหม่ทุกคน"': '"{n}, what a lovely name! Welcome to <b>Lifetown</b><br>Everyone who ends up here gets a new life"',
    '"หมอบอกว่าน้องกระแทกหัว เลย<b>จำอะไรไม่ค่อยได้</b> ไม่ต้องห่วงนะ<br>ในกระเป๋ามีเงิน <b>{m}</b> พอตั้งตัวได้"': '"The doctor says you hit your head, so you <b>can\'t remember much</b>. Don\'t worry<br>You have <b>{m}</b> in your bag, enough to get started"',
    '"เขาลือกันว่าใครเจอ<b>ที่ลับ 5 แห่ง</b>ในเมือง<br>จะรู้ความจริงว่าตัวเองมาที่นี่ได้ยังไง..."': '"They say whoever finds the <b>5 secret places</b> in town<br>will learn the truth about how they got here..."',
    '"ก่อนอื่นต้องมีเงินกินข้าว! พี่พามาส่ง<b>ริมทะเลสาบ</b> แล้วนะ นี่<b>เบ็ด</b>ให้ยืม 🎣<br>เห็น<b>เงาปลาเรืองแสง</b>ตรงหน้าไหม? กดปุ่มใหญ่เหวี่ยงเบ็ดเลย!<br>สงสัยอะไร พี่ยืน<b>ข้างน้ำพุกลางเมือง</b> มาถามได้ตลอดเลย!"': '"First you need money for food! I brought you to the <b>lake</b>, here\'s a <b>rod</b> you can borrow 🎣<br>See the <b>glowing fish shadow</b>? Press the big button to cast!<br>Any questions, I\'m by the <b>fountain in the town center</b>, ask me anytime!"',
    'แตะดูทั้งเมือง แตะสถานที่ = มีลูกศรพาไป': 'See the whole town; tap a place = an arrow leads you', 'ของที่มี · กินอาหาร · ใช้ยา': 'Your items · eat · use medicine',
    'หางาน · เพื่อน · ร้านค้า · แอปต่างๆ': 'Jobs · friends · shops · apps', 'วิ่ง · พัก · อิโมจิ': 'Run · rest · emoji', 'ตั้งค่า · ข่าวอัปเดต · ดูวิธีเล่นซ้ำ': 'Settings · update news · how to play',
    // ── common notices ──
    'ลูกศรสีเหลืองจะพาไปหาน้าเล็ก ซื้อเบ็ดแล้วตกปลาหาเงินก้อนแรก!': 'The yellow arrow leads you to Uncle Lek. Buy a rod and fish for your first money!',
    'เหวี่ยงแล้ว! รอทุ่นจม… แล้วกดปุ่มใหญ่': 'Cast! Wait for the float to sink… then press the big button', 'ไปต่อไม่ได้ มีอะไรขวางทางอยู่': 'Can\'t go on, something is in the way',
    'ไม่มีใครอยู่ใกล้ๆ เดินเข้าไปใกล้คนที่อยากคุยก่อน': 'Nobody is nearby. Walk up to the person you want to talk to',
    'รถเข้าไปไม่ถึง ลงรถแล้วเดินต่อนะ': 'Your ride can\'t get any closer. Get off and walk from here', 'เดินเข้าไปใกล้สถานที่ต่างๆ (ไอคอนลอย) เพื่อใช้งาน': 'Walk up to places (floating icons) to use them', 'เดินไปเองไม่ได้ ลองเดินเองตามลูกศร': 'Can\'t walk there automatically, follow the arrow',
    'เหนื่อยเกินไป วิ่งไม่ไหว พักหรือกินอะไรก่อน': 'Too tired to run. Rest or eat something first', 'ยกเลิกการนำทางแล้ว': 'Directions cancelled',
    'หิวมาก หิวนานๆ เลือดจะลด ถ้าหมดหลอดจะล้มนอนเป็นผัก รีบหาอะไรกิน': 'Very hungry! Staying hungry drains health, and at zero you collapse. Eat something soon',
    'ไม่ได้นอนนานแล้ว นั่งพักหลับตา (😌) หรือนอนที่บ้าน ไม่งั้นจะป่วยเป็นอดนอน': 'You haven\'t slept in a while. Rest (😌) or sleep at home, or you\'ll get sick from lack of sleep',
    'มีภารกิจใหม่แล้ว! ไปรับได้ที่ NPC อาชีพของคุณ': 'New mission! Get it from your job\'s NPC', '💬 มีข้อความใหม่ในมือถือ': '💬 New message on your phone',
    'อัปเดตเสร็จแล้ว เล่นต่อได้เลย': 'Update done, keep playing', 'เปิดแจ้งเตือนแล้ว 🔔': 'Notifications on 🔔', 'เปิดแจ้งเตือนไม่สำเร็จ ลองใหม่อีกครั้ง': 'Couldn\'t turn on notifications, try again',
    'โหมดถ่ายรูป: แตะ 🙈 มุมจอเพื่อแสดงปุ่มกลับมา': 'Photo mode: tap 🙈 in the corner to show buttons again', 'ล็อกจอแนวนอนแล้ว': 'Locked to landscape',
    'อุปกรณ์นี้ล็อกแนวนอนไม่ได้ หมุนเครื่องเองได้เลย': 'This device can\'t lock landscape, just rotate it', 'เบราว์เซอร์นี้เปิดเต็มจอไม่ได้ (iPhone: แชร์ → เพิ่มไปยังหน้าจอโฮม)': 'This browser can\'t go full screen (iPhone: Share → Add to Home Screen)',
    'พิมพ์ชื่อก่อนนะ': 'Type a name first', 'ใส่จำนวนเงินก่อน': 'Enter an amount first', 'ใส่จำนวนเงิน': 'Enter an amount', 'เลือกเพื่อนออนไลน์ก่อน': 'Pick an online friend first',
    'พิมพ์คำว่า "รีเซ็ต" ในช่องยืนยันก่อน': 'Type "รีเซ็ต" in the confirm box first', 'เข้าไปในบ้านหรือสวนของคุณก่อน แล้วค่อยจัดวาง': 'Go into your house or garden first',
    'แตะที่ตัวเฟอร์นิเจอร์ที่ต้องการย้าย': 'Tap the furniture you want to move', '📋 คัดลอกข้อความแชร์เรียบร้อย!': '📋 Share text copied!',
    'โหลดระบบ Google ไม่ได้ ลองใหม่อีกครั้ง': 'Couldn\'t load Google, try again', '↩️ เลิกลองชุด กลับไปชุดเดิม': '↩️ Stopped trying on, back to your outfit',
    '🎁 กิจกรรมล็อกอิน 7 วัน: มีรางวัลรอรับ! กด ☰ เมนู แล้วเลือก 🎁 7 วัน': '🎁 7-day login event: a reward is waiting! Open ☰ Menu and pick 🎁 7 days',
    'ไม่ทราบ': 'Unknown', 'ไทย': 'Thai',
    // ── starter quests ──
    'รับเบ็ดคู่ใจ (อยู่ในมือแล้ว!)': 'Get your fishing rod (it\'s in your hand!)', 'ตกปลาตัวแรก (ยืนริมน้ำ กดปุ่มใหญ่)': 'Catch your first fish (stand by the water, tap the big button)',
    'คุยกับชาวเมืองหรือทักในแชท': 'Talk to a local or say hi in chat',
    'พิมพ์ทักทาย หรือปิดแชทแล้วคุยกับชาวเมือง': 'Say hi or close chat and talk to a local',
    'ทักทาย (แชทหรือชาวเมือง)': 'Greeting (chat or local)',
    'แตะไปหาลุงจุก คุยรับ 100 LC': 'Tap to visit Uncle Juk · Talk for 100 LC',
    'เปิดกระเป๋า กินขนมปัง': 'Open your bag and eat bread',
    'แตะไปท่าตกปลา': 'Tap to walk to the pier',
    'ไปท่าตกปลาใกล้สมาคมประมง': 'Go to the pier near the Fishing Club',
    'กดปุ่มใหญ่ เหวี่ยงเบ็ด': 'Tap the action button to cast',
    'แตะไปริมน้ำ ตกปลา 1 ตัว': 'Tap to reach the lake · Catch a fish',
    'แตะไปขายปลาที่สมาคมประมง': 'Tap to sell fish at the Fishing Club',
    'แวะร้านอุปกรณ์': 'Visit the tool shop',
    'ขายปลาที่สมาคมประมง = เงินก้อนแรก!': 'Sell fish at the Fishing Club = your first money!', 'ทักทายเพื่อนในแชท': 'Say hi in the chat',
    'ซื้อของกิน/ของใช้ชิ้นแรก (ร้านสะดวกซื้อ)': 'Buy your first food or item (convenience store)', 'ตั้งชื่อไข่สัตว์เลี้ยง (ปลดล็อกหลังขายปลาครั้งแรก)': 'Name your pet egg (unlocks after your first fish sale)',
    'สมัครงานแรก ตามอุปกรณ์ที่ซื้อมา (กดแล้วพาเดินไปหาเจ้าหน้าที่)': 'Apply for your first job with the tool you bought (tap to walk to the staff)',
    'เลือกอาชีพ: ซื้ออุปกรณ์อาชีพที่อยากทำ 1 ชิ้น ที่ 🛠️ ร้านอุปกรณ์ช่างเปี๊ยก (300 LC · รอกเบ็ดไม่นับ)': 'Pick a job: buy 1 job tool at 🛠️ Pieak\'s Tool Shop (300 LC · fishing reels don\'t count)',
    'กดตามจังหวะ': 'Tap on the beat',
    'ภารกิจมือใหม่': 'Starter quests', 'ดูทั้งหมด': 'See all',
  };
  // texts that contain numbers etc.
  const PAT = [
    [/^เลเวล (\d+)$/, 'Level $1'], [/^Lv\.? ?(\d+)$/, 'Lv $1'], [/^(\d+) วัน$/, '$1 days'], [/^(\d+) ชม\.?$/, '$1 h'], [/^(\d+) นาที$/, '$1 min'], [/^(\d+\/\d+) · แตะเพื่อไปต่อ$/, '$1 · tap to continue'], [/^(.+?) (\+\d+.*)$/, (_, a, b) => tr(a) + ' ' + tr(b)],
    // server notices with numbers / names in them
    [/^เงินไม่พอ \(ต้องใช้ (.+)\)$/, 'Not enough money (need $1)'], [/^เพชรไม่พอ \(ต้องใช้ (.+)\)$/, 'Not enough gems (need $1)'],
    [/^เพชรไม่พอ ต้องใช้ (.+) \(มี (.+)\)$/, 'Not enough gems: need $1 (you have $2)'], [/^เหรียญโบราณไม่พอ \(ต้องใช้ (.+)\)$/, 'Not enough ancient coins (need $1)'],
    [/^(?:คุณ)?มี(.+)แล้ว$/, (_, n) => { const t = tr(n); return t === n ? _ : 'You already have ' + t; }], [/^ต้องอยู่ใกล้(.+)ก่อน$/, (_, n) => 'Get closer to ' + tr(n) + ' first'],
    [/^ต้องจบ(.+)ก่อน$/, (_, n) => 'Finish ' + tr(n) + ' first'], [/^ปลูก(.+)แล้ว$/, (_, n) => 'Planted ' + tr(n)],
    [/^เก็บเกี่ยว (.+) ได้ (\d+) หน่วย$/, (_, n, k) => 'Harvested ' + tr(n) + ': ' + k], [/^ส่งข้อความถึง (.+) แล้ว$/, 'Message sent to $1'],
    [/^เลิกบล็อก (.+) แล้ว$/, 'Unblocked $1'], [/^ยังมี (.+) ไม่ครบ \((\d+\/\d+)\)$/, (_, n, k) => 'Not enough ' + tr(n) + ' (' + k + ')'],
    [/^ยังไม่ถึง(.+) · กด 📍 นำทางได้$/, (_, n) => 'Not at ' + tr(n) + ' yet · tap 📍 for directions'], [/^ต้องมาช่วง (.+) \(เวลาในเกม\)$/, 'Come between $1 (game time)'],
    [/^(.+) ปิดแล้ว \(เปิด (.+)\)$/, (_, n, h) => tr(n) + ' is closed (open ' + h + ')'], [/^ได้ ?(\S*?)([฀-๿].*?)(!)?$/, (_, i, n, x) => { const t = tr(n); return t === n ? _ : 'Got ' + i + t + (x || ''); }],
    [/^1 ลูก$/, '1 hit'], [/^(\d+) ลูก$/, '$1 hits'], [/^1 วง$/, '1 ring'], [/^1 วัน (\d+) ชม\.$/, '1 day $1 h'], [/^ถึง ([\d.,]+)$/, 'up to $1'], [/^([\d.,]+) ถึง ([\d.,]+) LC$/, '$1 to $2 LC'], [/^([\d.,]+) ล้าน( LC)?$/, '$1 million$2'], [/^จาก ([\d.,]+) ล้าน LC$/, 'From $1 million LC'], [/^([\d.,]+) ?ม\.$/, '$1 m'], [/^(.*\d+ (?:ม\.ค|ก\.พ|มี\.ค|เม\.ย|พ\.ค|มิ\.ย|ก\.ค|ส\.ค|ก\.ย|ต\.ค|พ\.ย|ธ\.ค)\.) (25\d\d)$/, (_, d, y) => tr(d) + ' ' + (y - 543)],
    [/^(\D*?)(\d+) (ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)$/, (_, p, d, m) => p.replace(/[฀-๿](.*[฀-๿])?/, s => tr(s)) + d + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')['ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.'.split(' ').indexOf(m)]],
    [/^(\D*?)(\d+) (มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม)$/, (_, p, d, m) => p.replace(/[฀-๿](.*[฀-๿])?/, s => tr(s)) + d + ' ' + 'January February March April May June July August September October November December'.split(' ')['มกราคม กุมภาพันธ์ มีนาคม เมษายน พฤษภาคม มิถุนายน กรกฎาคม สิงหาคม กันยายน ตุลาคม พฤศจิกายน ธันวาคม'.split(' ').indexOf(m)]],
    [/^(\d+\/\d+) ▾ ดูทั้งหมด$/, '$1 ▾ See all'], [/^«(.+)»$/, (_, n) => '«' + tr(n) + '»'], [/^บท (\d+)$/, 'Ch. $1'],
    // gear bonuses ("ค่าแรง +10%"), gear parts, office ladder pay
    [/^ผลผลิต \+(\d+), โตเร็วขึ้น (\d+)%$/, 'Yield +$1, grows $2% faster'], [/^ผู้ประเมินแม่นขึ้น \(±(\d+)%\)$/, 'Appraiser closer to the real price (±$1%)'], [/^([^\d+]+?) \+?(\d+)%$/, (_, a, n) => { const t = tr(a); return t === a ? _ : t + ' +' + n + '%'; }],
    [/^ใช้อัปเกรด (\S*?)([฀-๿].*?) ของอาชีพ(.+?) \(ที่ 🛠️ ร้านอุปกรณ์\)$/, (_, i, n, c) => 'Used to upgrade ' + i + tr(n) + ' for ' + tr(c) + ' (at the 🛠️ Equipment Shop)'], [/^(\d+) \((.+)\/วัน\)$/, '$1 ($2/day)'], [/^เข้า ?([A-Z][\x20-\x7e]+)$/, 'Enter $1'],
    [/^คำใบ้: (.+)$/s, (_, n) => 'Hint: ' + tr(n)], [/^บท (\d+): (.+)$/s, (_, c, n) => 'Ch ' + c + ': ' + tr(n)], [/^(.+) · รอบ (\d+)$/, (_, n, r) => tr(n) + ' · run ' + r], [/^เข้า (.+)$/s, (_, n) => { const t = tr(n); return t === n ? _ : 'Enter ' + t; }],
    [/^🔥 คอมโบ (\d+) · เร็ว x2$/, '🔥 Combo $1 · speed x2'], [/^⚡ (\d+) · เร็ว x1\.5$/, '⚡ $1 · speed x1.5'], [/^💪 ตรงจังหวะ (\d+) ครั้งติด! เยี่ยมมาก$/, '💪 $1 on the beat in a row! Great'],
    [/^ซื้อ ?(\S*?)([฀-๿].*?) ?แล้ว(.*)$/, (_, i, n, r) => { const t = tr(n); return t === n ? _ : 'Bought ' + i + t + tr(r); }],
    [/^"([^"]+)"$/, (_, a) => '"' + tr(a) + '"'],   // a name in quotes: "เพิ่มไปยังหน้าจอโฮม"
    // last: a text with a trailing ·, a quest name + its count (only when the name has English)
    [/^(.+?) ·$/, (_, a) => tr(a) + ' ·'], [/^(\D+?) (\d[\d,]*(?:\/\d+)?)( .*)?$/, (_, a, n, r) => { const t = tr(a); return t === a || a.includes(' · ') ? _ : t + ' ' + n + (r ? ' ' + tr(r.trim()) : ''); }],
  ];
  const TH = /[฀-๿]/, LEAD = /^([^฀-๿A-Za-z0-9(←‹]*)(.*?)$/su;
  const cache = new Map();
  // templates: EN keys with {} = a value glued in ("ได้ {} LC" → "Got {0} LC"); each value is translated too
  let TPL = null;
  const tplOf = (core, min = 0) => {
    if (!TPL) { TPL = []; for (const k0 in EN) if (/\{n?\}/.test(k0)) { const k = k0.replace(/\{n\}/g, '{}'), p = k.split('{}'); TPL.push([p.reduce((a, b) => b.trim().length > a.length ? b.trim() : a, ''), new RegExp('^' + p.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.*?)') + '$', 's'), EN[k0].replace(/\{n\}/g, '{0}'), k.length, k.replace(/\{\}|\s/g, '').length]); }   // {n} = the quest texts of server/quests.js
      TPL.sort((a, b) => b[3] - a[3]); }
    for (const [key, re, to, , fix] of TPL) { if (fix < min || key && !core.includes(key)) continue; const m = core.match(re); if (m && fix < 5 && m.slice(1).some(v => v.includes(' · ') || v.replace(/[^฀-๿]/g, '').length > 2 && tr(v) === v)) continue; if (m) return to.replace(/\{(\d+)\}/g, (_, i) => tr(m[+i + 1] ?? '')); }
  };
  // a window's title is shown without the picture its text has in front: "🏮 ตลาดนัดกลางคืน" also answers for "ตลาดนัดกลางคืน"
  let BARE = null;
  const bareOf = core => { if (!BARE) { BARE = {}; for (const k in EN) { const m = k.match(LEAD); if (m && m[1] && m[2] && !k.includes('{') && !(m[2] in EN)) BARE[m[2]] = EN[k].replace(/^[^A-Za-z0-9"'(«]+/, ''); } } return Object.hasOwn(BARE, core) && BARE[core] || undefined; };
  window.LT_RESET = () => { TPL = null; BARE = null; cache.clear(); };   // lang_en.js calls this after adding its list
  const tr = s => {
    if (L !== 'en' || !s || !TH.test(s)) return s;
    let r = cache.get(s); if (r !== undefined) return r;
    const m = s.match(/^(\s*)(.*?)(\s*)$/s), core = m[2];
    let t = EN[core];
    if (t === undefined) { const k = core.match(LEAD); if (k && EN[k[2]] !== undefined) t = k[1] + EN[k[2]]; }
    if (t === undefined) t = bareOf(core);
    if (t === undefined && (t = tplOf(core, 6)) === core) t = undefined;   // a template written for this very text (6 or more fixed letters) beats the general patterns below
    if (t === undefined) for (const [re, to] of PAT) if (re.test(core)) { t = core.replace(re, to); break; }
    if (t === undefined || t === core) { t = tplOf(core); if (t === core) t = undefined; }   // (a pattern that changed nothing counts as "not found": the parts between · get their turn below)
    if (t === undefined && core.includes(' · ')) { const ps = core.split(' · '), q = ps.map(x => tr(x)); if (q.some((x, i) => x !== ps[i])) t = q.join(' · '); }   // "ร้านอาหาร · 🎂 3 กุมภาพันธ์": each part on its own
    r = t === undefined ? s : m[1] + t + m[3];
    if (r === s && window.LT_MISS) window.LT_MISS.add(core);   // tools/lang_probe.js collects what is still Thai
    if (cache.size > 5000) cache.clear(); cache.set(s, r); return r;
  };
  window.tr = tr; window.LT_EN = EN;
  const langBtn = () => { const b = document.getElementById('langBtn'); if (b) { b.textContent = L === 'en' ? 'ภาษาไทย' : 'English'; b.onclick = () => window.setLang(L === 'en' ? 'th' : 'en'); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', langBtn); else langBtn();
  if (L !== 'en') return;

  document.documentElement.lang = 'en';
  document.write('<script src="lang_en.js"><\/script>');   // item / place / job names (runs before game.js)
  const KEYS = new Set(['name', 'label', 'title', 'text', 'desc', 'sub', 'unit']);
  window.trDeep = (o, d = 0) => { if (!o || typeof o !== 'object' || d > 8) return o; for (const k in o) { const v = o[k]; if (typeof v === 'string') { if (KEYS.has(k)) o[k] = tr(v); } else if (v && typeof v === 'object') window.trDeep(v, d + 1); } return o; };
  for (const f of ['alert', 'confirm', 'prompt']) { const o = window[f]; window[f] = (m, ...a) => o.call(window, typeof m === 'string' ? tr(m) : m, ...a); }
  // canvas text (names over heads, signs, buildings)
  const P = CanvasRenderingContext2D.prototype;
  for (const f of ['fillText', 'strokeText', 'measureText']) { const o = P[f]; P[f] = function (s, ...a) { return o.call(this, typeof s === 'string' ? tr(s) : s, ...a); }; }
  // page text: translate text and tips whenever the game changes the page
  const ATTR = ['placeholder', 'title', 'aria-label'];
  const doAttr = e => { for (const a of ATTR) { const v = e.getAttribute(a); if (v) { const t = a === 'title' && v === 'ปิด' ? 'Close' : tr(v); if (t !== v) e.setAttribute(a, t); } } };
  const doText = n => { const v = n.nodeValue, t = v === 'ปิด' && n.parentElement?.closest('.howTo,.ppv,#lhBox,.sftGo') ? 'Close' : tr(v); if (t !== v) n.nodeValue = t; };
  const skip = e => e.closest('script,style,textarea,.nsText,[data-raw],[contenteditable="true"]');
  const doNode = n => {
    if (n.nodeType === 3) { if (!n.parentElement || !skip(n.parentElement)) doText(n); return; }
    if (n.nodeType !== 1 || skip(n)) return;
    doAttr(n);
    const w = document.createTreeWalker(n, 5); let c;
    while ((c = w.nextNode())) { if (c.nodeType === 3) { if (!skip(c.parentElement)) doText(c); } else doAttr(c); }
  };
  const start = () => {
    doNode(document.body); document.title = tr(document.title);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'attributes') doAttr(m.target); else if (m.type === 'characterData') doNode(m.target); else m.addedNodes.forEach(doNode); } })
      .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  document.addEventListener('DOMContentLoaded', () => { window.LT_RESET(); doNode(document.body); document.title = tr(document.title); });   // start() can run before lang_en.js is in: the fixed texts of index.html (login page, map search, update bar) get their English here
})();
