// 🤐 ตาเฉย says nothing until you have heard his first words in the story: he nods, points and writes notes
const QUIET_HI = [['(ตาเฉยเงยหน้ามองคุณ แล้วพยักหน้าช้า ๆ)', '(ตาเฉยขยับที่ให้นั่ง โดยไม่พูดอะไร)'], ['(ตาเฉยจำคุณได้ ยกมือทักเบา ๆ)', '(ตาเฉยยิ้มมุมปาก แล้วตบที่ว่างข้าง ๆ)'], ['(ตาเฉยเขียนลงกระดาษ: "{n} มาแล้ว")', '(ตาเฉยยิ้มกว้าง แล้วเลื่อนถ้วยขนมมาให้)']];
const QUIET_ACT = ['(เขียนลงกระดาษ: "วันนี้น้ำนิ่งดี")', '(มองนาฬิกาข้อมือที่หยุดเดิน แล้วเอามือปิดไว้)', '(ชี้ให้ดูปลากระโดดกลางทะเลสาบ)', '(เขียนลงกระดาษ: "กินข้าวหรือยัง")', '(หลับตาฟังเสียงลม... นั่งเงียบด้วยกันสักพัก)', '(เขียนลงกระดาษ: "ยายบุญคุยเก่ง ตาฟังเก่ง")'];
function talkToTown(o, resume = false) {
  { const j = custJob(o); if (j?.state === 'picked') return send({ t: 'order_deliver', id: j.id });   // 🥡 tapping the one who waits for the food hands it over (it only chatted · bug 25 Dec)
    if (j) return dialog({ name: o.name, npc: o.id, instant: true, lines: ['หิวแล้ว อาหารมาหรือยัง?'], choices: [{ label: '🥡 ไปรับอาหารก่อน', cls: 'primary', fn: () => { dialogClose(); FN.guide({ key: 'restaurant' }); } }, { label: '👋 ลาก่อน', fn: dialogClose }] }); }
  if (o.umb) {   // ☂️ the umbrella man in the square (only while it rains)
    const has = (me?.inv?.umbrella || 0) > 0;
    return dialog({ name: o.name, face: null, npc: o.id, lines: has ? ['ฝนตกหนักเลยนะ', 'อ้าว มีร่มแล้วนี่! ร่มลุงใช่ไหม สีสวยใช่ไหมล่ะ', 'ไม่เปียกไม่เป็นหวัด ลุงชัยดีใจ ☂️'] : ['ร่มจ้า ร่ม! ฝนมาแล้ว ลุงชัยก็มา! ☂️', 'ลุงขายร่มมาสามสิบปี ไม่เคยเปียกสักวัน... เพราะลุงมีร่มไง ฮ่าๆ', `คันละ ${money(o.umb)} ซื้อครั้งเดียวใช้ได้ตลอด`, 'เก็บไว้ในกระเป๋า ฝนตกตอนอยู่ข้างนอกจะกางให้เอง'],
      choices: [...['🔴 แดง', '🔵 น้ำเงิน', '🟡 เหลือง', '🟢 เขียว', '🟣 ม่วง', '🟠 ส้ม'].map((l, c) => has ? { label: `🎨 เปลี่ยนเป็น${l.slice(2)}${me.umbc === c ? ' ✓' : ''}`, cls: me.umbc === c ? 'primary' : '', fn: () => { send({ t: 'umbcol', c }); dialogClose(); } } : { label: `☂️ ร่ม${l} ${money(o.umb)}`, cls: 'primary', fn: () => { send({ t: 'umbbuy', c }); dialogClose(); } }), { label: '👋 ลาก่อน', fn: dialogClose }] });   // 🎨 pick the umbrella's colour (change it free later)
  }
  if (o.sf) return send({ t: 'sea', op: 'talk', id: o.id });   // 🐚 the four on the water (seafolk.js)
  if (o.kl) {   // 🌊 the stranger from another town: one word and he is off (server/klun.js)
    send({ t: 'npctalk', id: o.id }); const say = ['[s]เอ่อ... ขอโทษที ผมรีบ!', '[s]หา? คุณจำคนผิดแล้วละ!', '[n]ไว้วันหลังนะครับ ไปก่อน!'];
    return dialog({ name: o.name, npc: o.id, instant: true, lines: [say[Math.floor(Math.random() * say.length)]], choices: [{ label: '👀 วิ่งหนีไปแล้ว!', cls: 'primary', fn: dialogClose }] });
  }
  if (!resume) send({ t: 'npctalk', id: o.id });
  const info = { label: '👤 ดูข้อมูล', fn: () => { dialogClose(); openPanel({ kind: 'player', pid: o.id }); } }, bye = { label: '👋 ลาก่อน', fn: dialogClose };
  const fd = o.fid && FOLKS?.find(f => f.id === o.fid);
  if (o.fid) {   // 💞 the townsfolk remember you: the greeting warms up with your friendship, a gift once a day
    const lv = fd?.lv || 0, nm = me.name;
    const hi = (FOLK_HI[o.face] || [`สวัสดีจ้า`, `อ้าว สวัสดีคุณ{n}`, `{n} มาแล้ว! สบายดีไหม`, `{n}~ คิดถึงพอดีเลย`, `{n}! วันนี้เป็นไงบ้าง เล่าให้ฟังหน่อย`])[Math.min(lv, 4)].replaceAll('{n}', nm || 'เธอ');
    const pool = FOLK_TALK[o.face] || TALK.town, t = pool[Math.floor(Math.random() * pool.length)];
    const mgIt = fd?.mg && G.items[fd.mg[0]], mgD = fd?.mg?.[1], party = (() => { try { return localStorage.getItem('nevbd_' + o.fid); } catch { return null; } })();   // 💭 they remember you
    const mem = party && fd && !fd.today ? `ขอบคุณที่มาร่วมปาร์ตี้วันเกิดฉันนะ ยังจำได้อยู่เลย 🎂` : mgIt ? `${mgD < 1 ? 'เมื่อวาน' : mgD < 2 ? 'เมื่อวาน' : mgD + ' วันก่อน'}เธอให้${mgIt.icon}${mgIt.name}มา ${fd.love === fd.mg[0] ? 'ของโปรดฉันเลย ยังดีใจไม่หาย!' : 'ยังจำได้นะ ขอบใจจ้า'}` : null;
    const extra = [fd?.today ? '🎂 วันนี้วันเกิดฉันเองนะ!' : null, mem, fd?.doing && lv >= 1 ? `ตอนนี้${fd.doing}` : null].filter(Boolean);
    const rq = fd?.req, have = rq ? (me.inv?.[rq.item] || 0) : 0;
    if (rq && !rq.done) extra.push(`[n]ขอให้ช่วยหน่อยได้ไหม... อยากได้ ${G.items[rq.item]?.icon || ''}${G.items[rq.item]?.name || ''} ${rq.n} ชิ้น (${whereGet(rq.item)}) เดี๋ยวให้ค่าเหนื่อย ${money(rq.pay)}`);
    const req = rq && !rq.done ? [{ label: have >= rq.n ? `📦 ส่ง ${G.items[rq.item]?.icon || ''} x${rq.n} (${money(rq.pay)})` : `📋 ขอ ${G.items[rq.item]?.icon || ''}${G.items[rq.item]?.name || ''} ${have}/${rq.n}`, cls: have >= rq.n ? 'good' : '', fn: () => { if (have >= rq.n) { send({ t: 'folkdo', id: o.id, fid: o.fid }); dialogClose(); } else toast(`หา${G.items[rq.item]?.name || ''}ได้ที่${whereGet(rq.item)}`, '📋', false); } }] : [];
    const gift = { label: fd?.gave ? '🎁 ให้ของแล้ววันนี้' : '🎁 ให้ของขวัญ', cls: fd?.gave ? '' : 'primary', fn: () => { dialogClose(); if (!fd?.gave) openPanel({ kind: 'folkgift', npc: o.id, fid: o.fid }); } };
    if (LOVEV.id === o.fid) extra.unshift(LOVEV.dated ? 'วันนี้สนุกมากเลย คิดถึงนะ 💕' : 'มาหาแล้ว! วันนี้ว่างไหม ไปเที่ยวกันเถอะ 💕');
    const pk = L => L[Math.floor(Math.random() * L.length)], wish = rq && !rq.done && `(ยื่นกระดาษโน้ต: "อยากได้ ${G.items[rq.item]?.name || ''} ${rq.n} ชิ้น ให้ค่าเหนื่อย ${money(rq.pay)}")`;
    const say = fd?.mute ? [pk(QUIET_HI[Math.min(lv, 2)]).replaceAll('{n}', nm || 'หลาน'), ...(fd.today ? ['(ชี้ที่ปฏิทิน วันนี้มีวงกลมสีแดง... วันเกิดของตา)'] : mgIt ? [`(ตบกระเป๋าเสื้อเบา ๆ ยังเก็บ${mgIt.name}ที่คุณให้ไว้)`] : []), ...(wish ? [wish] : []), pk(QUIET_ACT)] : [hi, ...extra, ...t];   // 🤐 ตาเฉย before his first words (server/quiet.js)
    return dialog({ name: o.name, face: o.face || null, npc: o.id, instant: true, lines: say, choices: [...storyChoices(o), ...req, gift, ...loveChoices(o, fd), { label: tr('เรื่องเล่าลานเมือง'), fn: () => townNote(o, fd) }, { label: '💞 ชาวเมือง', fn: () => { dialogClose(); FN.openFolks(); } }, { label: '💬 คุยต่อ', fn: () => talkToTown(o) }, bye] });
  }
  if (/^mprang/.test(o.face)) {   // น้องมะปราง changes expression as she talks
    const q = me.quests?.list.find(x => x.type === 'trade');
    const lines = q && !q.done ? ['สวัสดีค่ะ! หนูชื่อมะปราง', 'อยากลองแลกของกับคนอื่นจัง... ช่วยหนูหน่อยได้ไหมคะ', 'ถ้าพี่แลกของสำเร็จ หนูจะดีใจมากเลย! ว้าว!', 'ไว้เจอกันใหม่นะคะ บ๊ายบาย!']
      : ['สวัสดีค่ะ! หนูชื่อมะปราง', 'วันนี้หนูได้แลกสติกเกอร์กับพี่ข้างบ้านด้วย... เขินจัง', 'รู้ไหมคะ ที่ทะเลมีคนตกโลมาได้ด้วยนะ! ว้าว!', 'ไว้เจอกันใหม่นะคะ บ๊ายบาย!'];
    return dialog({ name: o.name, face: 'mprang_happy', faces: ['mprang_happy', 'mprang_shy', 'mprang_wow', 'mprang_wave'], npc: o.id, lines, choices: [info, bye] });
  }
  if (o.c === 'beggar') {   // 🥣 ตาผล: alms from the talk window (server/town_mood.js donate)
    const say = ['ขอบใจที่หยุดคุยกับตานะ คนส่วนใหญ่เดินผ่านไปเฉยๆ', 'ให้เท่าไหร่ก็ได้ ไม่ให้ก็ไม่เป็นไร แค่ทักกันตาก็ดีใจแล้ว', 'เมื่อก่อนตาก็มีบ้าน มีงานทำ ชีวิตคนเรามันไม่แน่หรอกหลาน'];
    return dialog({ name: o.name, face: null, npc: o.id, instant: true, lines: [say[Math.floor(Math.random() * say.length)]],
      choices: [...[20, 100, 500].map(n => ({ label: `🙏 ให้ทาน ${money(n)}`, cls: 'primary', fn: () => { send({ t: 'donate', to: o.id, amt: n }); dialogClose(); } })), { label: '💬 คุยต่อ', fn: () => talkToTown(o) }, bye] });
  }
  const pool = FOLK_TALK[o.face] || TALK.town, t = pool[Math.floor(Math.random() * pool.length)];
  dialog({ name: o.name, face: o.face || null, npc: o.id, lines: ['สวัสดีจ้า', ...t], choices: [info, { label: '💬 คุยต่อ', fn: () => talkToTown(o) }, bye] });
}
// quest givers talk too (tap their portrait in the quest list)
function talkQuest(type) {
  const g = QUEST_GIVER[type], x = me.quests?.list.find(q => q.type === type) || me.wquests?.list.find(q => q.type === type); if (!g) return;
  const lines = x?.done ? [g.thx, 'มีอะไรให้ช่วยอีกก็มาบอกนะ'] : [g.ask, x ? `ฝากด้วยนะ: ${x.text} (ตอนนี้ ${x.p.toLocaleString()}/${x.n.toLocaleString()})` : 'ฝากด้วยนะ', `ทำสำเร็จ ได้รางวัล ${money(x?.reward || 0)}`];
  dialog({ name: g.name, face: g.f, lines, choices: [{ label: '📜 กลับไปหน้าเควสต์', fn: () => { dialogClose(); openPanel({ kind: 'quests', tab: 'day' }); }, cls: 'primary' }, { label: '👋 ลาก่อน', fn: dialogClose }] });
}