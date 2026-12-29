// 💁 พี่ฟ้า, the town guide: what to do next, how things work, and a walk-you-there arrow
const GUIDE_NEW = 'สงสัยอะไร ถามพี่ได้นะ';   // while the first goals are still open
const GUIDE_HI = ['สวัสดีจ้า! มาใหม่ใช่ไหม ถามพี่ฟ้าได้ทุกเรื่อง ...ยกเว้นเรื่องแฟน อันนั้นพี่ก็ยังไม่มี', 'งงตรงไหน ถามพี่ฟ้าได้นะ ☀️', 'อยากรู้วิธีหาเงิน หางาน หรือที่เที่ยว ถามพี่ได้เลย พี่ตอบช้าแต่ตอบแน่!'];
const GUIDE_TOPICS = [
  ['💰 หาเงินยังไงดี', ['เริ่มง่ายสุดคือตกปลาจ้า ซื้อเบ็ด 150 LC ที่สมาคมประมงกับน้าเล็ก แล้วไปตกที่ท่าน้ำ', 'ได้ปลาแล้วเอาไปขายที่สมาคมประมง ปลาหายากราคาดีมาก', 'มีเงิน 300 LC ก็ซื้ออุปกรณ์อาชีพที่ร้านช่างเปี๊ยก แล้วสมัครงานได้เลย ทำภารกิจได้เงินไวกว่าตกปลาอีก']],
  ['💼 มีอาชีพอะไรบ้าง', ['มีกว่า 20 อาชีพเลยจ้า ตำรวจ หมอ เชฟ ช่างภาพ นักสืบ ไรเดอร์...', 'ใช้อุปกรณ์แค่ชิ้นเดียว 300 LC ซื้อที่ร้านช่างเปี๊ยก แล้วคุยกับเจ้าหน้าที่ของที่ทำงานนั้นได้เลย', 'เปลี่ยนงานบ่อยๆ ต้องรอคูลดาวน์นะ เลือกให้ดีล่ะ']],
  ['⚡ พลังงาน / เลือด', ['ทำงาน ทำเควส ตกปลา ล้วนใช้พลังงาน ⚡ ถ้าหมดจะทำอะไรไม่ได้', 'นอนพักที่บ้านหรือนั่งม้านั่งก็ได้พลังคืน', 'ที่ฟื้นไวสุดคือสวนสนุก! เล่นเครื่องเล่นแล้วได้พลังงานและเลือดทุกวินาที']],
  ['🎡 ที่เที่ยว / เดินทาง', ['สวนสนุกอยู่สุดถนนเส้นหลักด้านใต้ หมู่บ้านจัดสรรอยู่สุดถนนด้านเหนือ', 'ขี้เกียจเดิน? โทรเรียกแท็กซี่ 888-888 หรือกดแอพแท็กซี่ในมือถือ ไปส่งถึงหน้าประตู', 'มีเงินแล้วซื้อมอไซค์หรือรถที่โชว์รูมรถ ให้เพื่อนซ้อนท้ายได้ด้วยนะ']],
  ['📱 มือถือทำอะไรได้', ['มือถือมีทุกอย่าง: โทรหาเพื่อน แชท สั่งอาหาร ซื้อการ์ดบริษัท จ่ายบิล ดูเควส', 'ขอเบอร์เพื่อนได้โดยแตะที่ตัวเพื่อนแล้วกด "ขอเบอร์"', 'เควสประจำวันทำครบได้รางวัลด้วยนะ ดูได้มุมซ้ายบน']],
];
const GUIDE_GO = [['🎣 น้าเล็ก (ซื้อเบ็ด)', 'staff_fishing'], ['🎓 มหาวิทยาลัย', 'door_school'], ['🍜 ร้านอาหาร', 'door_restaurant'], ['🏦 ธนาคาร', 'door_bank'], ['🚗 โชว์รูมรถ', 'door_dealer'], ['🎡 สวนสนุก', 'ride_carousel'], ['⚽ สนามฟุตบอล', 'seat_fb8_0']];
// 🧓 ลุงสมชาย (server/stories_desk5.js): woke after 30 years, a folded paper in his pocket
const SOM_HI = ['มือถือสมัยนี้ไม่มีปุ่มเลยนะ ลุงกดไม่ถูก 😅', 'ข้าวต้มโรงพยาบาลอร่อยกว่าน้ำเกลือเยอะเลย', 'ลุงยังเก็บกระดาษพับไว้ในกระเป๋านะ รอเจ้าของมาเอาคืน'];
// 🌙 who is asleep: a counter in the open goes home with its shop; indoors the people go through the door in the back wall (jobstaff.js npcStep).
// (newcomers on their first day are still served; a mission you already have can still be handed in)
const shutOf = s => { if (!s || me?.np) return ''; const r = roomOf(s.x, s.y); if (r && s.type !== 'staff') return ''; const k = s.type === 'staff' ? G.deskOf?.[s.career] || r?.rk : s.type; return k && k !== 'door' && !isOpen(k) ? k : ''; };   // -> its hours' key
const somOff = n => { if (n.som) return !FOLKS?.some(f => f.id === 'somchai'); const s = STN(n.st), r = n.keeper && s && roomOf(s.x, s.y), o = r && G.hours[r.rk]; return r ? !me?.np && !isOpen(o && o[1] - o[0] < 24 ? r.rk : 'desk') : !!shutOf(s); };
NPC_FACE.somchai = 'pic:somchai';
function somTalk(n) {
  const fd = staffFolk(n); if (fd) send({ t: 'folktalk', fid: fd.id });
  dialog({ name: n.name, face: NPC_FACE[n.id], npc: n.id, instant: true, lines: [SOM_HI[Math.floor(Math.random() * SOM_HI.length)]], choices: [...(fd ? staffFolkChoices(n, fd) : []), { label: '👋 ไว้คุยกันใหม่นะลุง', fn: dialogClose, cls: 'primary' }] });
}
function guideTalk(n) {
  const base = { name: n.name, npc: n.id };
  const fd = staffFolk(n), sf = fd ? staffFolkChoices(n, fd) : []; if (fd) send({ t: 'folktalk', fid: fd.id });   // 💞 พี่ฟ้า can be befriended too
  const back = { label: '↩️ กลับ', fn: () => menu(['มีอะไรอยากถามอีกไหมจ๊ะ']) };
  const menu = lines => dialog({ ...base, lines, instant: true, main: 1, choices: [
    { label: '🧭 พาไปที่...', cls: 'big primary', fn: () => dialog({ ...base, instant: true, lines: ['อยากไปไหนจ๊ะ เดี๋ยวพี่ชี้ทางให้ เดินตามลูกศรสีเหลืองไปได้เลย'], choices: [...GUIDE_GO.map(([l, k]) => ({ label: l, fn: () => { dialogClose(); setGuide(k); } })), back] }) },
    ...goalsOf(sf).map(g => ({ ...g, cls: 'goal' })), { label: '🌱 อยากลองใช้ชีวิตแบบไหนดี', fn: () => { dialogClose(); nsWays(1); } }, { label: '📔 ในเมืองมีอะไรเล่นบ้าง', fn: () => { dialogClose(); FN.openTour(); } }, { label: '🎬 สอนเล่นหน่อย', fn: () => { dialogClose(); nsHow(true); } }, ...GUIDE_TOPICS.map(([l, ls]) => ({ label: l, fn: () => menu(ls) })),
    ...(chatOf(sf).length ? [{ label: '💞 คุยเล่นกับพี่ฟ้า', fn: () => dialog({ ...base, instant: true, lines: [GUIDE_HI[Math.floor(Math.random() * GUIDE_HI.length)]], choices: [...chatOf(sf), back] }) }] : []),
    { label: '👋 ขอบคุณนะ', fn: dialogClose }] });
  const tip = !me.vehicles?.length && (me.money || 0) < 2000 ? 'ยังไม่มีเงินใช่ไหม ลองไปตกปลาก่อนเลย พี่พาไปหาน้าเล็กได้นะ' : me.career === 'none' ? 'ยังไม่มีงานทำเหรอ ลองดูว่ามีอาชีพอะไรบ้างสิ' : 'วันนี้อยากรู้อะไรจ๊ะ';
  menu([`สวัสดีจ้า ${me.name || ''}! พี่ฟ้าประจำจุดแนะนำเมืองจ้า`, tip]);
}
// job missions: seconds until the next one can be taken, and a heads-up when it is ready
const misWait = () => Math.max(0, Math.ceil(((me?.misAt || 0) - (Date.now() + clockOff)) / 1000));
let misReadyT = 0;
function misReadyWatch() {
  clearTimeout(misReadyT); const w = misWait(); if (!w || me.mis) return;
  misReadyT = setTimeout(() => { if (me && !me.mis && !misWait()) { FX.play('chime'); if (!misOnward()) toast('มีภารกิจใหม่แล้ว! ไปรับได้ที่ NPC อาชีพของคุณ', '📋'); if (panel?.kind === 'career') refreshPanel(true); } }, w * 1000 + 300);
}
const MAYOR_HI = ['สวัสดีท่านนายก! 🙇', 'ท่านนายกมาแล้ว! ยินดีต้อนรับ 🏛️', 'ขอบคุณที่ดูแลเมืองนะท่านนายก 🙏', 'ท่านนายกแวะมาเยี่ยม ดีใจจัง ✨'];
// 💁 a desk: ONE big button for what the place is for, the goals waiting here beside it, everything else under 💬 (it was 9–10 equal buttons, 2–3 taps deep)
const goalsOf = L => L.filter(c => c.hot), chatOf = L => L.filter(c => !c.hot);
function deskMenu(base, lines, main, goals, chat, talk) {   // chat: the quiet choices · talk() → a few lines of small talk
  const top = () => dialog({ ...base, instant: true, main: 1, lines, choices: [{ ...main, cls: `big ${main.cls || 'primary'}` }, ...goals.map(g => ({ ...g, cls: g.cls === 'good' ? 'goal' : g.cls })), ...(chat.length || talk ? [{ label: '💬 คุย / อื่นๆ', fn: sub }] : []), { label: '👋 ลาก่อน', fn: dialogClose }] });
  const sub = () => dialog({ ...base, instant: true, lines: talk ? talk() : lines, choices: [...chat, ...(talk ? [{ label: '💬 คุยต่อ', fn: sub }] : []), { label: '↩️ กลับ', fn: top }] });
  top();
}
function talkTo(n, st, tapped) {   // tapped: a tap on the person (the big button skips the talk when you were just here)
  if (obOn()) send({ t: 'ob.talk', st });   // 🎓 onboarding goal 1 (the server checks you stand at the desk)
  if (me?.nb?.v === 2) send({ t: 'nbev', k: 'talk' });
  const now = performance.now(), quick = !tapped && now - (talkedAt[n.id] || -1e9) < 90000; talkedAt[n.id] = now;
  const openIt = () => { dialogClose(); openPanel({ kind: STN(st)?.type || 'staff', st }); };
  if (coachOn() && n.keeper) return openIt();   // 🧭 the starter coach goes straight to the shop
  const fd = staffFolk(n), sf = fd ? staffFolkChoices(n, fd) : [], mine = !n.keeper && !!n.career && me.career === n.career, misOk = !n.keeper && MIS_CAREERS.includes(n.career) && job(n.career);
  const shop = n.keeper || mine || n.career === 'fishing', hot = goalsOf(sf);
  const kl = n.career === 'bartender' && klunHere();   // 🌊 you followed the stranger in: she says her one line about him, the buttons stay (bug 25 Dec: nothing could be handed over while he was around)
  if (!kl && quick && shop && !sf.some(c => c.ready) && !misOk && !(n.career === 'rancher' && brReady())) return openIt();   // back within 90 s with nothing to hand over: straight to the counter (mission givers always ask, so 📋 รับภารกิจ shows again right after a mission). Never at the desk of a job that isn't yours: that showed only the application form, and the quest waiting there was gone (bug 23 Dec)
  if (fd) send({ t: 'folktalk', fid: fd.id });   // 💞 staff and shopkeepers can be befriended too
  const key = TALK[n.id] ? n.id : n.id.startsWith('keep_cstore') ? 'cstore' : n.id, topics = TALK[key] || TALK.town;
  const base = { name: n.name, face: NPC_FACE[n.id], npc: n.id }, talk = () => [...topics[Math.floor(Math.random() * topics.length)]];
  const shd = n.career === 'detective' ? [me.sh ? { label: '🔐 เปิดจดหมายจากเงา', fn: () => { dialogClose(); openPanel({ kind: 'shadow' }); }, cls: 'good' } : { label: `🔐 จดหมายจากเงา (⚡6)${(me.shNext || 0) > Date.now() + clockOff ? ' · ยังไม่มา' : ''}`, fn: () => { dialogClose(); send({ t: 'shadow', op: 'start' }); } }] : [];
  const det = n.career === 'detective' && job('detective') ? [me.case ? { label: '🗂️ กระดานสืบสวน', fn: () => { dialogClose(); openPanel({ kind: 'detcase' }); }, cls: 'good' } : { label: '🕵️ รับคดี "ใครคือคนร้าย?" (⚡8)', fn: () => { dialogClose(); send({ t: 'det', op: 'start' }); }, cls: 'good' }] : [];
  const start = mode => () => { dialogClose(); send({ t: 'mission', op: 'start', car: n.career, st, ...(mode ? { mode } : {}) }); };
  const take = me.career === n.career ? { label: '📋 เลือกภารกิจ', fn: openIt } : { label: '📋 รับภารกิจ (⚡5)', fn: start() }, rk = me.rank;
  const exam = misOk && !me.mis && rk?.exam && rk.next ? [{ label: `🎖️ สอบเลื่อนขั้นเป็น${rk.next.t} (⚡5)`, fn: start('exam'), cls: 'good' }] : [];
  const arc = misOk && !me.mis && (me.arcEp || 0) < 3 && misWait() <= 0 ? [{ label: `📖 เนื้อเรื่องอาชีพ ตอนที่ ${(me.arcEp || 0) + 1} (⚡5)`, fn: start('arc'), cls: 'good' }] : [];
  const desk = { label: n.keeper ? '🛒 ดูร้าน / ใช้บริการ' : n.career === 'fishing' ? '🎣 ดูเบ็ด' : me.career === n.career ? '📋 ดูงาน' : '📝 สมัครงาน', fn: openIt };
  const wait = { label: `⏳ งานใหม่ในอีก ${misWait()} วินาที`, tick: () => misWait() > 0 ? `⏳ งานใหม่ในอีก ${misWait()} วินาที` : null, next: { ...take, cls: 'primary' }, fn: () => toast(`ยังไม่มีงานใหม่ รออีก ${misWait()} วินาที (จะแจ้งเตือนเมื่อพร้อม)`, '⏳', false) };
  let main = desk, goals = [];
  const shift = misOk && !me.mis && sftGo(n.career);   // 🕒 a work shift comes first, the walking missions stay beside it
  if (misOk) { main = me.mis ? { label: '📋 ภารกิจที่ทำอยู่', fn: () => { dialogClose(); openPanel({ kind: 'career' }); } } : misWait() > 0 ? desk : take; goals = [...(me.mis ? [] : ownGo(n.career)), ...(main === desk ? [] : [desk]), ...(!me.mis && misWait() > 0 ? [wait] : []), ...exam, ...arc]; if (shift) { goals = [...(main === take ? [take] : []), ...goals]; if (main === desk) goals.push(desk); main = shift; } }   // 🧹 the job's own game is there while the next mission is on its way
  else if (!shop && me.career !== 'none' && hot.length) { main = { ...hot.shift(), cls: 'primary' }; goals = [desk]; }   // 📖 you have a job already: your quest here is the big button, not the application
  if (n.career === 'rancher') { const br = brTalk(); if (brReady()) { goals.unshift(main); main = br; } else goals.unshift(br); }   // 🥚 the nest at the ranch
  if (n.career === 'fishing' && nbDay1() && !me.rod && !(me.rods || []).length) main = { label: `🎣 ซื้อเบ็ดแรก ${money(G.rods?.bamboo?.price || 150)}`, fn: () => { dialogClose(); send({ t: 'act', st, a: 'rod', rod: 'bamboo' }); } };   // 🌱 a newcomer's first rod: one tap
  const quit = mine ? [{ label: '📦 ลาออก', fn: () => { dialogClose(); resignAsk(); }, cls: 'warn' }] : [];
  const hi = kl ? KLUN_OWNER : String((n.lineRaw ? n.lineRaw(me) : n.line ? n.line(me) : '') || '').trim() || 'สวัสดี';   // never crash on a missing line
  deskMenu(base, [hi], main, [...hot, ...goals, ...(mine ? [...det, ...shd] : [])], [...chatOf(sf), ...(mine ? [] : [...det, ...shd]), ...quit], talk);
}
// 💘 dating a townsperson (server: folkLove): confess at lv 4+, one date a day, break up any time
let LOVEV = { id: '', dated: 0 };
const loveOkC = fd => !['mprang', 'james', 'd_templeboy', 'd_monk'].includes(fd.id);   // same as the server's loveOk
function loveChoices(o, fd) {
  if (!fd) return [];
  if (LOVEV.id === fd.id) return [
    { label: LOVEV.dated ? '💕 เดทแล้ววันนี้' : '💘 ไปเดทกัน', cls: LOVEV.dated ? '' : 'primary', fn: () => { dialogClose(); if (!LOVEV.dated) send({ t: 'folklove', op: 'date', fid: fd.id }); } }, ...fmAsk(o, fd),
    { label: me.fam?.since ? '💔 หย่า' : '💔 เลิกกัน', fn: () => { dialogClose(); if (confirm(`เลิกกับ${msNm(fd.id) || fd.name}?\n${me.fam?.since ? 'แหวนไม่คืน ลูกอยู่กับคุณ แต่งใหม่ได้หลังครบ 7 วัน' : 'ความสนิทยังอยู่ แต่ความสุขลดนิดหน่อย'}`)) send({ t: 'folklove', op: 'end', fid: fd.id }); } }];
  if (!LOVEV.id && fd.lv >= 4 && loveOkC(fd)) return [{ label: '💘 สารภาพรัก', cls: 'good', fn: () => { dialogClose(); if (confirm(`สารภาพรักกับ${msNm(fd.id) || fd.name} จริงไหม?\nถ้าเขาตอบตกลงจะเป็นแฟนกัน (มีแฟนได้ทีละคน)`)) send({ t: 'folklove', op: 'ask', fid: fd.id }); } }];   // ask first: an accidental tap made unwanted couples
  return [];
}
const LOVE_DATES = [['☕ คาเฟ่ริมทะเลสาบ', 'นั่งจิบกาแฟดูพระอาทิตย์ตก ลมเย็นสบาย'], ['🎡 สวนสนุก', 'ขึ้นชิงช้าสวรรค์ด้วยกัน มองเห็นทั้งเมืองจากข้างบน'], ['🍜 ร้านอาหาร', 'แบ่งกันกินคนละคำ ป้าแดงแอบยิ้มให้'], ['🌙 ริมน้ำตอนกลางคืน', 'นอนดูดาวด้วยกัน ไม่ต้องพูดอะไรก็สบายใจ'], ['🎤 คาราโอเกะ', 'ร้องเพลงคู่กันเสียงเพี้ยนทั้งคู่ แต่หัวเราะไม่หยุด']];
function loveScene(m) {
  const id = m.fid, nm = msNm(id);
  if (m.op === 'ask') { FX.play('affection'); msShow({ title: `💘 สารภาพรักกับ${nm}`, side: 1, lines: [{ x: 'หัวใจเต้นแรง... มือเย็นเฉียบ' }, { x: 'สิ่งที่อยากพูดมานาน... ในที่สุดก็พูดออกไป' }, { s: id, x: '...' }, { s: id, x: 'จริงเหรอ... ฉันก็แอบคิดแบบเดียวกันมานานแล้ว' }, { s: id, x: 'งั้น... เราลองคบกันดูนะ {n} 💕' }, { x: `💘 คุณกับ${nm}เป็นแฟนกันแล้ว! คุยกันทุกวันแล้วชวนไปเดทได้วันละครั้ง` }] }); }
  else if (m.op === 'date') { const [where, what] = LOVE_DATES[Math.floor(Math.random() * LOVE_DATES.length)]; FX.play('chime'); msShow({ title: `💕 เดทกับ${nm} · ${where}`, side: 1, lines: [{ x: what }, { s: id, x: 'วันนี้มีความสุขจัง ขอบคุณที่ชวนออกมานะ' }, { x: '😊 ความสุข +12 · 💞 สนิทกันมากขึ้น' }] }); }
}
