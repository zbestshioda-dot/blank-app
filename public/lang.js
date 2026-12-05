// 🌐 Language: Thai (default) / English. The game is written in Thai; in English mode we swap known
// texts on screen (page text, button tips, canvas text) using the EN list below. Add lines to EN to translate more.
// Text not in the list stays Thai, so it's safe to translate bit by bit.
(() => {
  let L = 'th'; try { L = localStorage.getItem('lt_lang') || 'th'; } catch { }
  window.LT_LANG = L;
  window.setLang = l => { try { localStorage.setItem('lt_lang', l); } catch { } location.reload(); };

  const EN = {
    // ── login / start ──
    'Lifetown ชีวิตนี้เลือกได้': 'Lifetown', 'ชีวิตนี้เลือกได้': 'Lifetown', '© Lifetown ชีวิตนี้เลือกได้ · สงวนลิขสิทธิ์': '© Lifetown · All rights reserved',
    'LIFE TOWN · เล่นฟรี ไม่ต้องโหลดแอป': 'LIFE TOWN · Free to play, no app needed',
    'เลือกอาชีพ ตกปลา ทำสวน สร้างบ้าน': 'Pick a job, fish, farm, build a home', 'ในเมืองเดียวกับผู้เล่นตัวจริง': 'in one town with real players',
    'กำลังเชื่อมต่อ...': 'Connecting...', 'แตะเพื่อเปิดเสียง': 'Tap to turn on sound', 'แตะลูกโป่งเล่นระหว่างรอ': 'Pop balloons while you wait',
    'เข้าสู่ระบบ': 'Log in', 'สมัครสมาชิก': 'Sign up', 'เข้าเมือง': 'Enter town', 'เข้าเมือง!': 'Enter town!', 'เข้าเมืองเลย!': 'Enter town now!',
    'ลองเดินชมเมืองก่อน (ไม่ต้องสมัคร)': 'Look around first (no sign-up)', 'ใช้บัญชีอื่น': 'Use another account', '(จำกัด 2 บัญชี/เครื่อง)': '(max 2 accounts per device)',
    'ID ใช้ภาษาอังกฤษและตัวเลข 2–16 ตัว': 'ID: English letters and digits, 2–16 characters',
    'ID ของคุณ เช่น somchai99': 'Your ID, e.g. somchai99', 'PIN 4-8 หลัก': 'PIN, 4-8 digits', 'ยืนยัน PIN อีกครั้ง': 'Type PIN again',
    'ตั้งชื่อตัวละคร (ไทย/อังกฤษ 2-16 ตัว)': 'Character name (2-16 letters)', 'แสดง/ซ่อน PIN': 'Show/hide PIN',
    'พี่ฟ้า: น้องชื่ออะไรจ๊ะ?': 'Fah: What\'s your name, dear?', 'ย้อมผมที่ร้านทำผม เปลี่ยนชุดที่ร้านแฟชั่นได้ทีหลัง': 'You can dye your hair at the salon and change clothes at the fashion shop later',
    'แตะเลือกงานแรก พี่ฟ้าพาไปสมัคร': 'Tap your first job, Fah will take you to apply', 'ยังว่างงาน': 'No job yet',
    'ยอมรับ': 'I accept', 'ข้อตกลง': 'Terms', 'นโยบายความเป็นส่วนตัว': 'Privacy policy', 'นโยบายเพชร': 'Gem policy', 'คืนเงิน': 'Refunds', 'และ': 'and', 'หรือ': 'or',
    'ผู้จัดทำ นาย วราวุฒิ สีเสือ': 'Made by Warawut Seesuea', 'ติดตั้งมือถือ': 'Install on phone', 'ติดตั้งคอม': 'Install on PC', 'แชร์ลิงก์': 'Share link',
    'ใช้รูปนี้': 'Use this picture', 'ปรับรูปโปรไฟล์': 'Adjust profile picture', 'มีอัปเดตเกมใหม่': 'New game update', 'รีเฟรช': 'Refresh',
    // ── HUD ──
    'เมนู': 'Menu', 'กระเป๋า': 'Bag', 'มือถือ': 'Phone', 'โปรไฟล์': 'Profile', 'เพชร': 'Gems', 'ข่าวเมือง': 'Town news', 'หนังสือพิมพ์เมือง': 'Town newspaper',
    'พลัง': 'Energy', 'อิ่ม': 'Food', 'สุข': 'Joy', 'เลือด': 'Health', 'วิ่ง': 'Run', 'พัก': 'Rest', 'อิโมจิ': 'Emoji', 'คุย': 'Talk', 'ใช้งาน': 'Use',
    'ขี่รถ': 'Ride', 'ขอทาน': 'Beg', 'จัดบ้าน': 'Decorate', 'ถูกใจ': 'Like', 'มินิเกม': 'Minigame', 'พาส': 'Pass', 'เติมเงิน': 'Top up', 'เพิ่มเติม': 'More',
    'แก๊ง': 'Gang', 'ระบบ': 'System', 'รวม': 'All', 'ใกล้ๆ': 'Nearby', 'แชท': 'Chat', 'แชทโลก': 'World chat', 'ส่ง': 'Send', 'ลอยกระทง': 'Loy Krathong',
    'ข้าม': 'Skip', 'ถัดไป →': 'Next →', '← กลับ': '← Back', '‹ หุบ': '‹ Hide', 'ยกเลิก': 'Cancel', 'ปิด': 'Off', 'เปิด': 'On', 'ตกลง': 'OK',
    'สาย 99!': 'Line 99!', 'รถเมล์สาย 99': 'Bus line 99', 'แผนที่': 'Map', 'กลับบ้าน': 'Go home', 'ซื้อบ้าน': 'Buy a house', 'เควสต์วันนี้': 'Today\'s quests',
    'ตลาดหุ้น': 'Stock market', 'ทำสวน': 'Farming', 'ตกปลา 79 ชนิด': '79 kinds of fish', 'ไรเดอร์': 'Rider', 'หมอ ICU': 'ICU doctor', 'คุยต่อรอง': 'Negotiate',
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
    'โทรศัพท์': 'Phone', 'จดหมาย': 'Mail', 'เดลิเวอรี': 'Delivery', 'หุ้น': 'Stocks', 'รางวัล': 'Rewards', 'สัตว์เลี้ยง': 'Pets', 'สมุดปลา': 'Fish book',
    'ตลาดกลาง': 'Market', 'แผงลอย': 'Stalls', 'คู่รัก': 'Couple', 'กิจกรรม': 'Events', 'ประมูล': 'Auction', 'กลุ่มเฟสบุ๊ค': 'Facebook group', 'สนับสนุน': 'Support',
    'ตู้เสื้อผ้า': 'Wardrobe', 'โหมดถ่ายรูป': 'Photo mode',
    // ── settings ──
    'ตั้งค่าเกม': 'Game settings', 'ดนตรีประกอบ': 'Music', 'เสียงประกอบ': 'Sound effects', 'ระดับเสียง': 'Volume', 'ประหยัดแบต': 'Battery saver',
    'ขั้นสูงสุด': 'Max', 'เครื่องเย็น แบตอยู่นาน': 'Cooler phone, longer battery', 'จอยอยู่กับที่': 'Fixed joystick', 'ปิด = ลอยตามนิ้ว': 'Off = follows your finger',
    'แจ้งเตือน': 'Notifications', 'ซอมบี้บุก คอมเมนต์ สตรีคใกล้หาย': 'Zombie raids, comments, streak ending', 'iPhone: เพิ่มเกมไปหน้าจอโฮมก่อน': 'iPhone: add the game to your home screen first',
    'ป้ายเหนือหัว': 'Name tags', 'ทั้งหมด': 'All', 'แค่ชื่อ': 'Name only', 'ซ่อน': 'Hidden', 'เต็มจอ': 'Full screen', 'ออกเต็มจอ': 'Exit full screen', 'แนวนอน': 'Landscape',
    'วอลเปเปอร์': 'Wallpaper', 'ชื่อในเกม': 'Name', 'ย้ายเครื่องก็เข้าได้': 'Log in from any device', 'ผูกบัญชี Google': 'Link Google account',
    'คนที่บล็อก': 'Blocked players', 'เลิกบล็อก': 'Unblock', 'แอดมิน': 'Admin', 'เปิด God mode': 'Open God mode', 'รีเซ็ตตัวละคร (เริ่มใหม่)': 'Reset character (start over)',
    'รีเซ็ตตัวละคร': 'Reset character', 'PIN ของคุณ': 'Your PIN', 'ออกจากระบบ': 'Log out', 'ภาษา': 'Language',
  };
  // texts that contain numbers etc.
  const PAT = [
    [/^เลเวล (\d+)$/, 'Level $1'], [/^Lv\.? ?(\d+)$/, 'Lv $1'], [/^(\d+) วัน$/, '$1 days'], [/^(\d+) ชม\.?$/, '$1 h'], [/^(\d+) นาที$/, '$1 min'],
  ];
  const TH = /[฀-๿]/, LEAD = /^([^฀-๿A-Za-z0-9(←‹]*)(.*?)$/su;
  const cache = new Map();
  const tr = s => {
    if (L !== 'en' || !s || !TH.test(s)) return s;
    let r = cache.get(s); if (r !== undefined) return r;
    const m = s.match(/^(\s*)(.*?)(\s*)$/s), core = m[2];
    let t = EN[core];
    if (t === undefined) { const k = core.match(LEAD); if (k && EN[k[2]] !== undefined) t = k[1] + EN[k[2]]; }
    if (t === undefined) for (const [re, to] of PAT) if (re.test(core)) { t = core.replace(re, to); break; }
    r = t === undefined ? s : m[1] + t + m[3];
    if (cache.size > 5000) cache.clear(); cache.set(s, r); return r;
  };
  window.tr = tr; window.LT_EN = EN;
  if (L !== 'en') return;

  document.documentElement.lang = 'en';
  // canvas text (names over heads, signs, buildings)
  const P = CanvasRenderingContext2D.prototype;
  for (const f of ['fillText', 'strokeText', 'measureText']) { const o = P[f]; P[f] = function (s, ...a) { return o.call(this, typeof s === 'string' ? tr(s) : s, ...a); }; }
  // page text: translate text and tips whenever the game changes the page
  const ATTR = ['placeholder', 'title', 'aria-label'];
  const doAttr = e => { for (const a of ATTR) { const v = e.getAttribute(a); if (v) { const t = tr(v); if (t !== v) e.setAttribute(a, t); } } };
  const doText = n => { const v = n.nodeValue, t = tr(v); if (t !== v) n.nodeValue = t; };
  const skip = e => e.closest('script,style,textarea,[contenteditable="true"]');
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
})();
