'use strict';
/* 🐚 friends on the water (rules: server/seabond.js, runs in server/town_seabond.js): the window of one of the four (how near you are, a present a day, what they let you take home, what they tell),
   and the window of their things at your own home (once a day each). (part of game.js: `//#part seabond.js`; looks = css/seaboat.css) */
let SBN = null, SBH = null;   // what the server says: of one person · of the things at home
const SB_USE = { sea_meal: ['กินสำรับ', 'วันละมื้อ อิ่ม +40', 'กินแล้ววันนี้'], sea_dry: ['ตากปลา', 'ใส่ปลาธรรมดา 3 ตัว พรุ่งนี้ได้ปลาแห้ง กินแล้วทำงานไม่ง่วง', 'กำลังตาก พรุ่งนี้มาเก็บ'], sea_pen: ['ตักปลา', 'ได้ปลาทะเลวันละ 2 ตัว', 'ปลายังไม่เข้า พรุ่งนี้มาใหม่'], sea_tide: ['หยิบของ', 'ทะเลซัดของมาให้วันละชิ้น', 'หยิบไปแล้ว พรุ่งนี้มาใหม่'] };
const SB_LVS = [['คนแปลกหน้า', 'แวะมาคุยทุกวัน'], ['คนรู้จัก', 'เริ่มจำหน้าได้แล้ว'], ['เพื่อน', 'เริ่มเล่าเรื่องให้ฟัง'], ['เพื่อนสนิท', 'ให้แลกของช่วยงานที่บ้าน'], ['เหมือนครอบครัว', 'เล่าเรื่องที่ไม่เคยบอกใคร']];
const sbPic = f => `<img src="assets/bld/${G.shop.furniture[f].spr}.webp" alt="">`, sbIn = m => Object.entries(m).map(([id, n]) => `${G.items[id].name} x${n}`).join(' ');
const sbGifts = () => Object.keys(me.inv || {}).filter(id => { const i = G.items[id]; return me.inv[id] > 0 && i?.base > 0 && !i.nosell && !i.egg && ['crop', 'fish', 'meal', 'goods', 'mat'].includes(i.kind) && !ckKept(id); }).sort((a, b) => sbLike(b) - sbLike(a) || G.items[a].base - G.items[b].base).slice(0, 18);
const sbLike = id => id === SBN.love ? 6 : SBN.likes.includes(id) ? 3 : 1;
function seabondPanel() {
  if (!panel.sb) { panel.sb = 1; if (SBN?.id !== panel.who) SBN = null; send({ t: 'sea', op: 'bond', id: panel.who }); } const V = SBN; if (!V) return '<h2>ชาวเล</h2><div class="fk sb"><p class="wkN">กำลังโหลด...</p></div>';
  const face = sbtFace(P.get(V.npc)), f = G.shop.furniture[V.tool], [lvn, lvt] = SB_LVS[V.lv], L = sbGifts(), nx = SB_LVS[V.lv + 1];
  const give = id => `<div class="sbI${sbLike(id) > 1 ? ' w' : ''}"><button data-m="${svJ({ fn: 'sbGive', id })}">${sbLike(id) > 1 ? `<u>${sbLike(id) > 3 ? 'โปรด' : 'ชอบ'}</u>` : ''}${itemIco(id, 46, 46)}<b>${esc(G.items[id].name)}</b><small>มี ${me.inv[id]}</small></button></div>`;
  const tool = V.own ? '<small>อยู่ที่บ้านคุณแล้ว</small>' : V.lv < V.at ? `<small>ต้องเป็น${SB_LVS[V.at][0]}ก่อน</small>` : `<div class="fkBt">${B(sbtCo(V.c), { fn: 'sbTool' }, 'primary', V.cow < V.c)}</div>`;
  return `<h2>${esc(V.name)}</h2><div class="fk sb"><div class="sbH sbP">${face ? `<img class="sbF" src="${face}" alt="">` : ''}<p><b>${esc(V.name)}</b>${esc(V.who)}</p></div>
    <div class="sbL"><b>${lvn}</b><small>${lvt}</small>${nx ? `<span class="fkBar"><s style="width:${Math.min(100, (V.p - V.from) / (V.next - V.from) * 100)}%"></s><b>${V.p}/${V.next}</b></span><small>ขั้นต่อไป ${nx[0]} · ${nx[1]}</small>` : ''}</div>
    <div class="fkHd"><b>ของจาก${esc(V.name)}</b><small>คุณมี ${V.cow.toLocaleString()} เบี้ย</small></div><div class="sbT${V.own ? ' ok' : V.lv < V.at ? ' no' : ''}"><span>${sbPic(V.tool)}</span><div><b>${esc(f.name)}</b><small>${SB_USE[V.tool][1]}</small></div>${tool}</div>
    <div class="fkHd"><b>ให้ของ</b><small>${V.gift ? 'วันนี้ให้ไปแล้ว' : 'วันละชิ้น'}</small></div><p class="sbK">ชอบ ${[V.love, ...V.likes].map(i => `<span>${itemIco(i, 26, 26)}${esc(G.items[i].name)}</span>`).join('')}</p>${V.gift ? '' : L.length ? `<div class="sbG">${L.map(give).join('')}</div>` : '<p class="wkN">ยังไม่มีของในกระเป๋าที่ให้ได้</p>'}
    <div class="fkHd"><b>เรื่องที่เล่าให้ฟัง</b></div><div class="sbY">${V.tales.map((t, i) => t ? `<p>${esc(t)}</p>` : `<p class="no">เล่าเมื่อเป็น${SB_LVS[i + 2][0]}</p>`).join('')}</div></div>`;
}
function seahomePanel() {
  if (!panel.sb) { panel.sb = 1; send({ t: 'sea', op: 'home' }); } if (!SBH) return '<h2>ของชาวเล</h2><div class="fk sb"><p class="wkN">กำลังโหลด...</p></div>';
  return `<h2>ของชาวเล</h2><div class="fk sb"><div class="sbL sbTop"><b>ของชาวเล</b><small>เก็บได้วันละครั้ง</small></div><div class="sbU">${SBH.L.map(([f, s]) => { const [verb, what, wait] = SB_USE[f]; return `<div class="sbT${s === 'wait' ? ' ok' : ''}"><span>${sbPic(f)}</span><div><b>${esc(G.shop.furniture[f].name)}</b><small>${s === 'wait' ? wait : s === 'ready' && f === 'sea_dry' ? 'ปลาแห้งได้ที่แล้ว' : what}</small></div>${s === 'wait' ? '' : `<div class="fkBt">${B(s === 'ready' && f === 'sea_dry' ? 'เก็บปลา' : verb, { fn: 'sbUse', f }, 'primary')}</div>`}</div>`; }).join('')}</div>${SBH.L.length ? '' : '<p class="wkN">ยังไม่มีของชาวเลที่บ้าน</p>'}</div>`;
}
Object.assign(FN, {
  sbGive(m) { const go = () => send({ t: 'sea', op: 'present', id: SBN.id, item: m.id }); if (G.items[m.id].base < 500) return go(); popup(`<b>ให้${esc(G.items[m.id].name)}กับ${esc(SBN.name)} แน่นะ</b>`, [['ให้เลย', 'primary', go], ['ยกเลิก', '', () => { }]], 20000); },
  sbTool() { const f = G.shop.furniture[SBN.tool]; popup(`<b>แลก ${esc(f.name)}</b><div class="sbPop">${sbPic(SBN.tool)}</div><small>ใช้ ${SBN.c} เบี้ย ของจะไปอยู่ในคลังของบ้าน</small>`, [['แลกเลย', 'primary', () => send({ t: 'sea', op: 'tool', id: SBN.id })], ['ยกเลิก', '', () => { }]], 20000); },
  sbUse(m) { send({ t: 'sea', op: 'use', f: m.f, no: m.f === 'sea_dry' ? Object.keys(me.inv || {}).filter(ckKept) : undefined }); },
});
function sbNew(m) {
  if (m.t === 'seahome') { SBH = m; if (m.put) { FX.play('splash'); toast('วางปลาตากแล้ว พรุ่งนี้มาเก็บ', '🐟'); } if (m.f) { FX.play(m.ate ? 'levelup' : 'quest'); toast(m.ate ? 'อิ่มแล้ว ขอบคุณป้าสมอ' : `ได้ ${sbIn(m.got)}`, m.ate ? '🍲' : '🐚'); } return panel?.kind === 'seahome' && refreshPanel(true); }
  SBN = m; if (m.got) { FX.play('quest'); toast(`${m.name}รับไปแล้ว สนิทขึ้น +${m.got}`, '🎁'); } if (m.bought) { FX.play('prize'); toast(`ได้${G.shop.furniture[m.tool].name}แล้ว เอาไปวางที่บ้านได้เลย`, '🐚'); } if (panel?.kind === 'seabond') refreshPanel(true);
}
// ---- their things where they stand at my home, in the garden or in a room
const SB_AT = f => SB_USE[fbase(f)], SB_SEE = f => SB_AT(f) || fbase(f) === 'sea_photo';
function sbSpots() {
  const m = P.get(myId), A = m && areaOf(m.x, m.y), h = A && (A.yard || A.rk === 'house') && A.house === me?.house && wd?.houses?.[A.house]; if (!h || placing) return [];
  return (h[2] || []).filter(SB_SEE).map(k => { const p = furnPos(h, k); return p && p[0] === (A.yard ? 9 : A.floor || 1) ? { x: (A.yard ? yX(A) : A.x) + p[1], y: (A.yard ? yY(A) : A.y) + p[2], k } : null; }).filter(Boolean);
}
function sbNear(m, bd) { let b = null, d0 = bd; for (const q of sbSpots()) { const d = Math.hypot(q.x - m.x, q.y + .3 - m.y); if (d < 1.7 && d < d0) { d0 = d; b = q; } } return b && { d: d0, b: { id: 'seahome', type: SB_AT(b.k) ? 'seahome' : 'seaphoto', icon: SB_AT(b.k) ? '🐚' : '🖼️', label: G.shop.furniture[fbase(b.k)].name, x: b.x, y: b.y, r: 1.7 } }; }
const sbRow = () => (me.furniture || []).some(SB_AT) ? fkRow('🐚', 'ของชาวเล', 'เก็บได้วันละครั้ง', { fn: 'open', kind: 'seahome' }) : '';
