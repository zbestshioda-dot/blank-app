'use strict';
/* 💞 the couple window, in the phone and at the wedding arch (23 Dec, user-set: pretty and fun to use): a photo of the two of you in the frame of your ring, days together, the road of hearts to the next rank,
   what to do together today, your story of the old cart, the week's race of couples. Not married yet = three steps to the wedding, with the friend you are closest to.
   (part of game.js: the server puts this file back at its `//#part coupleview.js` line, inside game.js's wrapper) Look = the "👥 Phone windows" block at the end of style.css · rules = server/marry.js */
let WEDI = null;
const CP_STORY = [
  ['เราเจอรถเข็นไม้เก่าหลังบ้าน จะซ่อมเป็นอะไรดี?', [['ร้านขนม', '🍡'], ['ร้านดอกไม้', '💐']],
    ['กลิ่นขนมครกลอยไปถึงปากซอยตั้งแต่เช้า', 'ลูกค้าคนแรกได้ขนมครกกับดอกมะลิหนึ่งช่อ', 'รถเข็นบานสะพรั่งจนผีเสื้อมาเกาะ']],
  ['ยายข้างบ้านเอารูปเก่าของรถเข็นมาให้ จะเก็บเรื่องราวนี้อย่างไร?', [['ทำอัลบั้ม', '📖'], ['วาดป้ายร้าน', '🎨']],
    ['เราแปะรูปคู่หน้าแรก เว้นหน้าถัดไปให้ลูกค้า', 'เราเปิดอัลบั้มให้เด็ก ๆ ช่วยวาดป้ายจากรูปเก่า', 'ยายเห็นป้ายแล้วจำลายมือของตาได้']],
  ['คืนงานวัด ฝนตกจนไฟดับ เราจะทำอย่างไร?', [['จุดโคม', '🏮'], ['ร้องเพลง', '🎤']],
    ['แสงโคมเรียงจากรถเข็นถึงบ้าน คืนนี้เราไม่หลงทางแล้ว', 'เราร้องเพลงใต้โคม ยายฮัมท่อนที่เราลืมไป', 'เสียงเพลงนำเพื่อนบ้านมารวมกันจนไฟกลับมา']],
];
function familyBookHtml(s) {   // the story of the old cart: both choose, then the page opens
  const book = s.book; if (!book) return '';
  let h = `<div class="fkHd"><span><b>${tr('รถเข็นของเรา')}</b><small>${tr('เรื่องของเราสองคน ต่างคนต่างเลือก แล้วเปิดหน้าใหม่ด้วยกัน')}</small></span><em>${book.chapter}/3</em></div><div class="cpBk">`;
  book.results.forEach((r, i) => { h += `<p class="pg"><i>${i + 1}</i>${tr(CP_STORY[i][2][r])}</p>`; });
  if (book.chapter < CP_STORY.length) {
    const [ask, L] = CP_STORY[book.chapter];
    h += `<div class="q"><b>${tr(ask)}</b>` + (book.waiting ? `<p class="w">${tr('รอคู่ของคุณเลือกในแอปคู่รัก')}</p>`
      : `<div class="elG">${L.map(([t, ic], pick) => `<button data-m="${svJ({ t: 'familyPage', since: s.since, chapter: book.chapter, pick })}"><i>${ic}</i><b>${tr(t)}</b></button>`).join('')}</div><small>${tr('เลือกได้ครั้งเดียวต่อบท เปิดผลเมื่อทั้งสองคนเลือกแล้ว')}</small>`) + '</div>';
  }
  return h + '</div>';
}
function familyDayHtml(s) {   // the two meals of the day: [I ate at theirs, they ate at mine]
  const m = s.book?.meals; if (!m) return ''; const n = Number(m[0]) + Number(m[1]), row = (ok, t) => `<div class="cpDo ${ok ? 'ok' : ''}"><u></u><span><b>${tr(t)}</b></span></div>`;
  const notes = ['วันนี้บ้านทั้งสองหลังหอมกลิ่นขนมครก', 'กล่องข้าวที่ส่งคืนมีดอกมะลิอยู่ข้างใน', 'เราเก็บดอกไม้จากรถเข็นมาประดับโต๊ะอาหาร'];
  return row(m[0], 'กินข้าวที่บ้านคู่') + row(m[1], 'คู่มากินข้าวที่บ้านเรา') + `<p class="cpNt">${n < 2 ? `${tr('ผลัดกันเลี้ยงข้าววันนี้')} ${n}/2` : tr(s.book.chapter ? notes[s.book.results[0]] : 'มื้อแรกที่บ้านเธอ มื้อถัดไปที่บ้านเรา')}</p>`;
}
const cpRing = (k, n = 44) => `<canvas class="cpR" data-spr="ring_${k}" width="${n}" height="${n}"></canvas>`;
const cpBar = (v, need) => `<div class="fkBar"><s style="width:${Math.min(100, v / need * 100).toFixed(1)}%"></s><b>${Math.min(v, need)}/${need}</b></div>`;
function cpTop(W, mine) {   // this week's race
  const pz = [['ฉายาคู่รักแห่งเมือง', 30], ['', 20], ['', 10]], L = W.top.slice(0, 3);
  return `<div class="fkHd"><span><b>คู่รักประจำสัปดาห์</b><small>นับถึงคืนวันอาทิตย์${W.end ? ` อีก <span class="qcd" data-t="${W.end}"></span>` : ''}</small></span></div>${mine ? `<p class="cpMe">สัปดาห์นี้คุณสองคนได้ <b>${mine.wn}</b> 💗</p>` : ''}<div class="cpW">${[0, 1, 2].map(i => { const c = L[i], me1 = c && (c.an === me.name && c.bn === mine?.name || c.bn === me.name && c.an === mine?.name);
    return `<div class="r${i + 1} ${me1 ? 'me' : ''} ${c ? '' : 'no'}">${pplPic({ bg: [11, 10, 1][i], L: c ? [{ f: c.fa || {}, x: 31 }, { f: c.fb || {}, x: 69 }] : [], h: .9, d: .14 })}<u>${i + 1}</u><b data-raw>${c ? `${esc(c.an)}<br>${esc(c.bn)}` : '<span>ยังว่าง</span>'}</b><small>${c ? `${c.n} 💗` : ''}</small><em>${fkGem(pz[i][1])}${pz[i][0] ? `<span>${pz[i][0]}</span>` : ''}</em></div>`; }).join('')}</div>`;
}
const cpFriends = (W, st) => { const free = !W.spouse, L = W.list.slice(0, free ? 20 : 5); return `<div class="fkHd"><span><b>ความสนิทกับเพื่อน</b><small>อยู่ใกล้กันทุก 2 นาที ได้ 1 ❤️ วันละไม่เกิน ${W.day}</small></span></div>${L.length ? `<div class="cpL">${L.map(x => `<div>${pplFace(x.f, x.n, x.id ? 'on' : 'off')}<span><b data-raw>${esc(x.n)}</b>${x.sp ? '<small>แต่งงานแล้ว</small>' : ''}${cpBar(x.v, W.need)}</span>${free && !x.sp && x.v >= W.need ? st && W.ring ? `<button data-m="${svJ({ t: 'act', st, a: 'propose', id: x.id })}" ${x.id ? '' : 'disabled'}>${x.id ? 'ขอแต่งงาน' : 'ออฟไลน์'}</button>` : '<em>สนิทกันแล้ว</em>' : ''}</div>`).join('')}</div>` : `<div class="stGo"><p>ยังไม่มีเพื่อนที่บันทึกเบอร์กันทั้งสองฝ่าย</p><div class="fkBt"><button class="primary" data-m="${svJ({ fn: 'open', kind: 'friends' })}">หาเพื่อน</button></div></div>`}`; };
function wedHtml(st, phone) {
  const W = WEDI, name = phone ? 'คู่รัก' : 'ซุ้มแต่งงาน'; if (!W || Date.now() - W._t > 3000) send({ t: 'wedinfo' }); if (!W) return `<h2>${name}</h2><div class="fk n5">${fkName(name)}<p class="fkNo">กำลังเปิดอัลบั้ม…</p></div>`;
  G.rings = W.rings; const S = W.spouse, q = W.wed; let h = '';
  if (q) h += `<div class="cpInv">${pplPic({ bg: 10, L: [{ f: q.fa || {}, x: 36 }, { f: q.fb || {}, x: 64 }], h: .84, d: .05 })}<div><small>การ์ดเชิญงานแต่ง</small><b><span data-raw>${esc(q.an)}</span> กับ <span data-raw>${esc(q.bn)}</span></b><p>${q.began ? 'กำลังทำพิธีอยู่ที่ซุ้มในวัด' : 'กำลังจะแต่งงาน รอทั้งคู่มาที่ซุ้ม'}</p>${q.began ? '' : `<p>เหลือเวลา <span class="qcd" data-t="${q.until}"></span></p>`}${!q.began || q.me ? '' : phone ? `<div class="fkBt"><button class="primary" data-m="${svJ({ fn: 'guide', key: 'wedding' })}">ไปร่วมงาน</button></div>` : `<div class="fkBt"><button class="primary" data-m="${svJ({ t: 'act', st, a: 'bless' })}">อวยพร รับขนมแต่งงาน</button></div>`}</div></div>`;
  if (S) {
    const R = W.rings[S.ring], lp = S.lp || 0, T = W.tiers || [], i = S.tier.i, dn = Math.floor((Date.now() + clockOff - S.since) / 864e5) + 1, dt = new Date(S.since), a = T[i]?.[0] || 0, b = T[i + 1]?.[0];
    h += `<div class="cpPh k-${esc(S.ring)}">${pplPic({ bg: frBg(), L: [{ f: pplMe(), n: me.name, x: 32 }, { f: S.f || {}, n: S.name, x: 68, m: S.id ? { fn: 'modProf', pid: S.id } : null }], h: .76, d: .02 })}<span class="cpHt"><b>${dn.toLocaleString('en-US')}</b><small>วัน</small></span></div>
      <div class="cpT">${R ? cpRing(S.ring) : ''}<span><b>${esc(S.tier.name)}</b><small>แต่งงาน ${dt.toLocaleDateString(window.LT_LANG === 'en' ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}</small></span><em class="${S.on ? 'on' : ''}">${S.on ? 'ออนไลน์อยู่' : 'ออฟไลน์'}</em></div>
      <div class="fkBt cpBt">${S.on ? `<button class="primary" data-m="${svJ({ fn: 'spGo' })}">ไปหาคู่</button><button data-m="${svJ({ fn: 'spHome' })}">ไปบ้านคู่</button>` : `<button class="primary" data-m="${svJ({ fn: 'open', kind: 'mail', set: { to: S.name } })}">เขียนจดหมายถึงคู่</button>`}</div>
      <div class="cpRd"><div class="ln"><s style="width:${((i + (b ? Math.min(1, (lp - a) / (b - a)) : 0)) / Math.max(1, T.length - 1) * 100).toFixed(1)}%"></s>${T.map(([n, t], k) => `<i class="${lp >= n ? 'ok' : ''}" style="left:${k / Math.max(1, T.length - 1) * 100}%"><small>${esc(t)}</small></i>`).join('')}</div><p><b>${lp.toLocaleString('en-US')} 💗</b> ${b ? `อีก ${b - lp} ถึงขั้นถัดไป` : 'ขั้นสูงสุดแล้ว'}</p></div>
      <div class="fkHd"><span><b>วันนี้ทำด้วยกัน</b></span></div><div class="cpDs"><div class="cpDo ${S.today >= W.loveDay ? 'ok' : ''}"><u></u><span><b>อยู่ใกล้กัน</b><small>${S.near ? 'ตอนนี้อยู่ใกล้กัน ได้ 💗 ทุก 2 นาที และทำงานได้เงิน +10%' : 'ยืนห่างกันไม่เกิน 6 ช่อง ได้ 💗 ทุก 2 นาที ทำงานได้เงิน +10%'}</small>${cpBar(S.today, W.loveDay)}</span></div>${familyDayHtml(S)}</div>
      ${familyBookHtml(S)}`;
  } else if (me.fam?.id) h += fmWedCard(st, phone);   // 💍 a townsperson: family.js
  else if (q?.me) {   // the bride or groom of the wedding above: nothing else to do but be at the arch
    if (!q.began && phone) h += `<div class="stGo"><div class="fkBt"><button class="primary" data-m="${svJ({ fn: 'guide', key: 'wedding' })}">พาไปซุ้มแต่งงาน</button></div></div>`;
  } else {
    const best = W.list.find(x => !x.sp), s1 = best && best.v >= W.need, s2 = !!W.ring, step = (n, ok, on, t, s, x = '') => `<div class="cpS ${ok ? 'ok' : on ? 'on' : ''}"><u>${ok ? '' : n}</u><span><b>${t}</b><small>${s}</small>${x}</span></div>`;
    h += `<div class="cpPh one">${pplPic({ bg: 10, L: [{ f: pplMe(), x: 35 }], h: .78, d: .02 })}<span class="cpQ">?</span></div><div class="cpT1"><b>ข้างๆ คุณยังว่างอยู่</b><p>แต่งงานแล้วทำงานใกล้กันได้เงิน +10% และมีฉายาคู่เหนือหัว</p></div>
      <div class="cpSs">${step(1, s1, !s1, 'สนิทกับใครสักคน', best ? `สนิทที่สุดตอนนี้ <span data-raw>${esc(best.n)}</span>` : 'บันทึกเบอร์กันทั้งสองฝ่ายก่อน แล้วอยู่ด้วยกันบ่อยๆ', best && !s1 ? cpBar(best.v, W.need) : '')}
        ${step(2, s2, s1 && !s2, s2 ? `มี${esc(W.rings[W.ring].name)}แล้ว` : 'ซื้อแหวน', s2 ? 'เก็บไว้ให้คนที่ใช่' : 'มีขายที่ซุ้มแต่งงานในวัด', !s2 && !phone ? '' : s2 ? '' : `<div class="cpRs">${Object.entries(W.rings).map(([k, r]) => `<i>${cpRing(k, 34)}<small>${r.gems ? fkGem(r.gems) : fkCoin(r.price)}</small></i>`).join('')}</div>`)}
        ${step(3, 0, s1 && s2, 'ขอแต่งงานที่ซุ้มในวัด', 'ทั้งคู่ต้องออนไลน์ แล้วมาที่ซุ้มภายใน 15 นาที', phone ? `<div class="fkBt"><button class="${s1 && s2 ? 'primary' : ''}" data-m="${svJ({ fn: 'guide', key: 'wedding' })}">พาไปซุ้มแต่งงาน</button></div>` : '')}</div>`;
    if (!phone && !W.ring) h += `<div class="fkHd"><span><b>เลือกแหวน</b></span></div><div class="cpRg">${Object.entries(W.rings).map(([k, r]) => `<div class="k-${k}">${cpRing(k, 72)}<b>${esc(r.name)}</b><small>${k === 'diamond' ? 'ชื่อคู่เรืองแสงระดับตำนาน พลุชุดใหญ่ตอนแต่ง' : k === 'gold' ? 'ชื่อคู่สีทอง' : 'แหวนคู่เรียบหรู'}</small><button class="primary" data-m="${svJ({ t: 'act', st, a: 'buy', tier: k })}">${r.gems ? `💎${r.gems}` : money(r.price)}</button></div>`).join('')}</div>`;
  }
  if (!S && !q?.me && !me.fam?.id) h += cpFriends(W, phone ? '' : st);
  if (phone) h += cpTop(W, S);
  if (S) h += cpFriends(W, '') + `<button class="cpDv" data-m="${svJ({ fn: 'fkPop', k: 'cpDiv' })}">หย่า</button>`;
  return `<h2>${name}</h2><div class="fk n5">${fkName(name)}${h}</div>`;
}
FKPOP.cpDiv = () => WEDI?.spouse ? `<div class="mdX"><b>จะหย่าจริงไหม</b><p>แหวนไม่คืน ความรักที่สะสมไว้หายหมด และต้องรอ 7 วันถึงแต่งใหม่ได้</p></div><div class="mkBox"><div class="fkBt"><button data-m="${svJ({ fn: 'fkPop' })}">ไม่หย่าแล้ว</button><button class="warn" data-m="${svJ({ fn: 'spDiv' })}">ยืนยันหย่า</button></div></div>` : '';
