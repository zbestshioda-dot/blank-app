'use strict';
/* 🐚 the boat market of the village on the water (rules: server/seamarket.js, runs in server/town_sea.js): one window for every boat. Above the boat with who keeps it, then what they ask for today,
   then your own goods to tap, and the shelf. What you get is cowries, never LC. (part of game.js: `//#part seaboat.js`; looks = css/seaboat.css) */
let SBT = null, SBP = {};   // what the server says: { boat, want, left, cap, p, shelf, mats, who, own } · what is picked: { item: how many }
const SBT_B = { phai: ['เรือน้าพาย', 'phaiboat', 'fish', 'ปลา'], veg: ['เรือผัก', 'boat1', 'veg', 'ผักจากสวน'], fish: ['เรือปลา', 'boat2', 'fish', 'ปลา'], ore: ['เรือแร่', 'boat3', 'ore', 'แร่'], meal: ['เรืออาหาร', 'boat4', 'meal', 'อาหารจากครัว'] };
const sbtKind = id => { const i = G.items[id]; return !i || !(i.base > 0) ? '' : i.kind === 'crop' ? i.ranch ? '' : 'veg' : i.kind === 'fish' ? 'fish' : i.kind === 'meal' ? 'meal' : /^(or|in)_/.test(id) ? 'ore' : ''; };
const sbtWorth = id => Math.max(1, Math.floor(G.items[id].base * (SBT.want.includes(id) ? 1.25 : 1)));   // the same sum as the server's
const sbtCare = id => ckKept(id) || G.items[id].kind === 'fish' && G.items[id].rar > 3;   // never picked by itself, and asked about before it goes
const sbtSum = () => Object.entries(SBP).reduce((t, [id, n]) => t + n * sbtWorth(id), 0);
const sbtMine = () => Object.keys(me.inv || {}).filter(id => me.inv[id] > 0 && sbtKind(id) === SBT_B[SBT.boat][2]).sort((a, b) => SBT.want.includes(b) - SBT.want.includes(a) || sbtCare(a) - sbtCare(b) || G.items[a].base - G.items[b].base);
const sbtMax = id => { const v = sbtWorth(id); return v > SBT.cap ? 0 : Math.min(me.inv?.[id] || 0, Math.max(0, Math.ceil((SBT.left - sbtSum() + (SBP[id] || 0) * v) / v))); };   // (the last piece of the day may go over, like the server)
const sbtCo = n => `<span class="sbC"><img src="assets/bld/sv_cowrie.webp?v=2" alt="">${n.toLocaleString()}</span>`;
function sbtPic(n, w, h) {   // a piece of the village's own sheet, as big as it fits
  svLoad(); const s = SVJ?.s[n]; if (!s || !SVI?.naturalWidth) return ''; const k = Math.min(w / s[2], h / s[3]); return `<i class="sbB" style="width:${s[2] * k}px;height:${s[3] * k}px;background:url(${SVI.src}) -${s[0] * k}px -${s[1] * k}px/${SVI.naturalWidth * k}px auto"></i>`;
}
function sbtFace(p) {   // whoever keeps the boat, from the knees up
  if (!p?.lk || !chImg) return ''; const c = document.createElement('canvas'); c.width = 130; c.height = 150; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; drawCharTo(g, { of: p.of, g: p.g, lk: p.lk, dye: p.dye }, 65, 172, 156 / CH_REF, 'front', 0); return c.toDataURL();
}
function sbtPanel() {
  const st = G.stations.find(s => s.id === panel.st); if (!panel.sb) { panel.sb = 1; SBP = {}; SBT = null; send({ t: 'sea', op: 'boat', boat: st?.boat }); }
  const [nm, pic, , what] = SBT_B[st?.boat] || SBT_B.phai; if (!SBT) return `<h2>${nm}</h2><div class="fk sb"><p class="wkN">กำลังโหลด...</p></div>`;
  const who = SBT.who && P.get(SBT.who), face = sbtFace(who), L = sbtMine(), sum = sbtSum(), want = SBT.want.map(i => `<b>${esc(G.items[i].name)}</b>`).join(' ');
  const say = who ? SBT.got ? `ขอบใจนะ นี่ ${SBT.got.toLocaleString()} เบี้ย เอาไปเลือกของบนชั้นได้เลย` : SBT.bought ? 'เลือกเก่งนี่ ชิ้นนี้ทำเองกับมือ' : L.length ? 'มีอะไรมาแลกบ้าง เลือกดูได้เลย' : `ยังไม่มี${what}มาเลยนะ ได้มาแล้วค่อยแวะมาใหม่` : 'คนขายนอนอยู่ วางของไว้ในตะกร้าแล้วหยิบเบี้ยไปได้เลย';
  const tile = id => { const n = SBP[id] || 0, v = sbtWorth(id), mx = sbtMax(id), w = SBT.want.includes(id), no = !n && !mx; return `<div class="sbI${n ? ' on' : ''}${no ? ' no' : ''}${w ? ' w' : ''}"><button data-m="${svJ({ fn: 'sbtTap', id })}" ${no ? 'disabled' : ''}>${w ? '<u>+25%</u>' : ''}${itemIco(id, 46, 46)}<b>${esc(G.items[id].name)}</b><small>${ckKept(id) ? 'เก็บไว้ · ' : ''}มี ${me.inv[id]}</small>${sbtCo(v)}</button>${n ? `<p>${B('<s>−</s>', { fn: 'sbtN', id, d: -1 })}<em>${n}</em>${B('<s>+</s>', { fn: 'sbtN', id, d: 1 }, '', n >= mx)}</p>` : ''}</div>`; };
  const deco = ([id, c]) => { const f = G.shop.furniture[id], own = SBT.own.includes(id); return `<div class="sbD"><span><img src="assets/bld/${f.spr}.webp" alt=""></span><b>${esc(f.name)}</b>${own ? '<small>มีแล้ว</small>' : `<div class="fkBt">${B(sbtCo(c), { fn: 'sbtBuy', id, c }, 'primary', SBT.p < c)}</div>`}</div>`; };
  const mat = ([id, c]) => `<div class="sbD m"><span>${itemIco(id, 40, 40)}</span><b>${esc(G.items[id].name)}</b><div class="fkBt">${B(sbtCo(c), { fn: 'sbtBuy', id, c }, '', SBT.p < c)}</div></div>`;
  return `<h2>${nm}</h2><div class="fk sb"><div class="sbH${who ? '' : ' z'}">${sbtPic(pic, innerWidth < 600 ? 222 : 250, 168)}${face ? `<img class="sbF" src="${face}" alt="">` : ''}<p>${say}</p></div>
    <div class="sbW"><span><small>เบี้ยของคุณ</small>${sbtCo(SBT.p)}</span><span><small>วันนี้รับได้อีก</small>${sbtCo(SBT.left)}</span></div>
    <div class="fkHd"><b>วันนี้อยากได้</b><small>ให้เพิ่ม 25%</small></div><div class="sbQ">${SBT.want.map(i => `<span>${itemIco(i, 40, 40)}<b>${esc(G.items[i].name)}</b></span>`).join('')}</div>
    <div class="fkHd"><b>ของในกระเป๋าที่แลกได้</b>${L.length && SBT.left ? B('เลือกให้', { fn: 'sbtAll' }, 'sbAll') : ''}</div>${!SBT.left ? '<p class="wkN">วันนี้ได้เบี้ยครบแล้ว พรุ่งนี้มาใหม่</p>' : L.length ? `<div class="sbG">${L.map(tile).join('')}</div>` : `<p class="wkN">เรือลำนี้รับเฉพาะ${what}</p>`}
    ${sum ? `<div class="fkBt sbGo">${B(`แลกเป็น ${sbtCo(sum)}`, { fn: 'sbtSwap' }, 'primary')}</div>` : ''}
    <div class="fkHd"><b>ของแต่งบ้านชาวเล</b><small>เปลี่ยนทุกวันจันทร์</small></div><div class="sbS">${SBT.shelf.map(deco).join('')}</div>
    <div class="fkHd"><b>ของใช้</b></div><div class="sbS m">${SBT.mats.map(mat).join('')}</div></div>`;
}
Object.assign(FN, {
  sbtTap(m) { if (SBP[m.id]) delete SBP[m.id]; else { const n = sbtMax(m.id); if (n > 0) SBP[m.id] = n; } refreshPanel(true); },
  sbtN(m) { const n = Math.min(sbtMax(m.id), (SBP[m.id] || 0) + m.d); if (n > 0) SBP[m.id] = n; else delete SBP[m.id]; refreshPanel(true); },
  sbtAll() { SBP = {}; for (const id of sbtMine()) if (!sbtCare(id)) { const n = sbtMax(id); if (n > 0) SBP[id] = n; } if (!sbtSum()) toast('เหลือแต่ของที่คุณเก็บไว้หรือปลาหายาก แตะเลือกเองได้', '🐚', false); refreshPanel(true); },
  sbtSwap() {
    const L = Object.entries(SBP), C = L.filter(([id]) => sbtCare(id)), go = () => send({ t: 'sea', op: 'swap', boat: SBT.boat, L }); if (!C.length) return go();
    popup(`<b>ของเหล่านี้หายากหรือคุณเก็บไว้ แลกแน่นะ</b><div class="wkPk">${C.map(([id, q]) => `<span>${itemIco(id, 32, 26)}<b>${esc(G.items[id].name)}</b><i>x${q}</i></span>`).join('')}</div>`, [['แลกเลย', 'primary', go], ['ยกเลิก', '', () => { }]], 20000);
  },
  sbtBuy(m) {
    const f = G.shop.furniture[m.id], go = () => send({ t: 'sea', op: 'buy', boat: SBT.boat, id: m.id }); if (!f) return go();
    popup(`<b>แลก ${esc(f.name)}</b><div class="sbPop"><img src="assets/bld/${f.spr}.webp" alt=""></div><small>ใช้ ${m.c.toLocaleString()} เบี้ย ของจะไปอยู่ในคลังของบ้าน</small>`, [['แลกเลย', 'primary', go], ['ยกเลิก', '', () => { }]], 20000);
  },
});
function sbtNew(m) {
  if (panel?.kind === 'seaboat' && panel.st !== 'sea_boat_' + m.boat) return; SBT = m; if (m.got) { SBP = {}; FX.play('coin'); toast(`ได้ ${m.got.toLocaleString()} เบี้ย`, '🐚'); } if (m.bought) { FX.play('quest'); toast(`ได้${(G.shop.furniture[m.bought] || G.items[m.bought]).name}แล้ว`, '🐚'); }
  for (const id in SBP) { const n = Math.min(SBP[id], me.inv?.[id] || 0); if (n > 0) SBP[id] = n; else delete SBP[id]; } if (panel?.kind === 'seaboat') refreshPanel(true);
}
