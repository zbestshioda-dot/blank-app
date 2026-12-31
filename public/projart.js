// 🏆 fishing contest: a chip at the top while it runs (time left, my rank); tap for the leaderboard
let FCS = { on: 0 }, FRECS = null, FOLKS = null;
// 📖 townsfolk stories: the current step of each arc (from the server's 'folks' message)
let STORIES = [], STORYLOG = null, PROJ = null;
const projHides = p => PROJ?.done?.some(d => { const h = G.projPlace?.[d.id]?.hide; return h && p.x >= h[0] && p.x <= h[2] && p.y >= h[1] && p.y <= h[3]; });   // a built project replaced what stood there
// 🏗️ art for the finished town projects (tools/add_projects.py): parts + anchors measured from the art
// 📦 only a project that is finished loads its pictures, the first time it is near (all of them cost ~1.5 MB at every start)
const PART = { img: {}, m: null, ok: {} };
fetch('assets/proj/proj.json?v=2').then(r => r.json()).then(m => { PART.m = m; }).catch(() => { });
const projFile = n => `assets/proj/${n}.webp?v=${n === 'memorial_main' ? 2 : 1}`;
function projArt(id) {   // true once every piece of this project's art is in
  if (PART.ok[id] === true) return true; const parts = PART.m?.[id]; if (!parts) return false;
  if (!PART.ok[id]) { PART.ok[id] = 1; const ks = Object.keys(parts); let n = 0; for (const k of ks) { const im = new Image(); im.onload = () => { if (++n === ks.length) PART.ok[id] = true; }; im.src = id === 'memorial' && seaSrc('memorial') || projFile(id + '_' + k); PART.img[id + '_' + k] = im; } }
  return false;
}
function drawProj(e, X, Y, t) {
  const { id, L } = e, M = PART.m[id], I = k => PART.img[id + '_' + k];
  const main = id === 'bridge13' ? 'deck' : id === 'clock' ? 'tower' : id === 'wheel' ? 'stand' : 'main', sc = L.w * TS / M[main].w;   // px per art pixel
  const draw = (k, x, y) => ctx.drawImage(I(k), x, y, M[k].w * sc, M[k].h * sc);
  const left = L.cx * TS + X - M[main].w * sc / 2, top = L.by * TS + Y - M[main].h * sc;
  if (id === 'memorial') { draw('main', left, top); return; }   // stored sharp like the shops beside it (tools/cut_memorial.py); in the snow its picture is season/w/memorial.webp (SEA_SHEET)
  ctx.imageSmoothingEnabled = false;
  if (id === 'bridge13') { if (e.part === 'deck') draw('deck', left, top); else draw('rail', L.cx * TS + X - M.rail.w * sc / 2, L.by * TS + Y - M.rail.h * sc - TS * .35); return; }
  if (id === 'wheel') {   // the ring turns slowly; the cabins hang straight down from its hooks; the stand is drawn last (in front)
    const hx = left + M.stand.hub[0] * M.stand.w * sc, hy = top + M.stand.hub[1] * M.stand.h * sc, rs = sc * .8, R = M.ring.w * rs / 2, a0 = t / 9000;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(a0); ctx.drawImage(I('ring'), -R, -M.ring.h * rs / 2, M.ring.w * rs, M.ring.h * rs); ctx.restore();
    const cw = M.cabin.w * rs, ch = M.cabin.h * rs;
    for (let i = 0; i < 12; i++) { const a = a0 + i * Math.PI / 6 - Math.PI / 2, x = hx + Math.cos(a) * R * .93, y = hy + Math.sin(a) * R * .93; ctx.drawImage(I('cabin'), x - cw / 2, y - ch * .12, cw, ch); }
    draw('stand', left, top); return;
  }
  if (id === 'clock') {   // the hands follow the town clock (game time)
    const m0 = P.get(myId), w0 = M.tower.w * sc / TS, h0 = M.tower.h * sc / TS;   // see-through while you stand behind it
    const behind = L.fade && m0 && m0.x > L.cx - w0 / 2 && m0.x < L.cx + w0 / 2 && m0.y < L.by - .4 && m0.y > L.by - h0;
    ctx.save(); if (behind) ctx.globalAlpha = .4;
    draw('tower', left, top);
    const f = M.tower.face, cx = left + f[0] * M.tower.w * sc, cy = top + f[1] * M.tower.h * sc, r = f[2] * M.tower.w * sc, h = hourNow();
    for (const [k, ang, len] of [['hour', (h % 12) / 12, .55], ['min', h % 1, .85]]) {
      const hh = r * len * 1.15, ww = M[k].w * hh / M[k].h;   // the hand art: pivot ring at the bottom
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang * Math.PI * 2); ctx.drawImage(I(k), -ww / 2, -hh + ww / 2, ww, hh); ctx.restore();
    }
    ctx.restore(); return;
  }
}
function projSign(X, Y) {   // the memorial's name over its spire, always there: what it is, where the garland is given
  const L = G.projPlace?.memorial, m = PART.m?.memorial?.main; if (!L || !m || PART.ok.memorial !== true || !PROJ?.done?.some(d => d.id === 'memorial')) return;
  signWhat('อนุสรณ์รถเมล์สาย 99', 'วางพวงมาลัยได้ที่กล่องระดมทุน หน้าลานน้ำพุ', L.cx * TS + X, (L.by - L.w * m.h / m.w - .75) * TS + Y, 'rgba(24,84,74,.95)');
}
const PROJ_DOES = { memorial: 'วางพวงมาลัยวันละครั้ง ได้รับพร 30 นาที + ผู้โดยสารสาย 99 สนิทขึ้น', bridge13: 'ทั้งเมืองตกปลาหายากง่ายขึ้นตลอดไป + เดินเล่นวันละครั้ง พลังงาน +25',
  wheel: 'ขึ้นชิงช้าสวรรค์ได้ทุกเมื่อ (500 LC) ความสุข +30 ขึ้นกับเพื่อนได้เพิ่ม', clock: 'ตีระฆังวันละครั้ง ได้ 💎2 และทั้งเมืองอารมณ์ดีขึ้น' };
const stTxt = l => String(l).replace(/<\/?b>/g, '').replace(/\{n\}/g, me?.name || '');
const folkById = id => FOLKS?.find(f => f.id === id);
const folkFace = (f, px = 66) => dlgFace((picOf(f.name) ? 'pic:' + picOf(f.name) : f.face) || (NPC_FACE[STAFF.find(n => n.name.replace(/\s*\(.*$/, '') === f.name.replace(/\s*\(.*$/, ''))?.id]), null, px);   // a whole face in a list cell
function itemWhere(id) {
  const it = G?.items?.[id]; if (!it) return 'ตลาดกลาง / แผงลอย';
  if ((G.cstore?.items || []).includes(id)) return 'ร้านสะดวกซื้อ 24 ชม. / ตลาดกลาง';
  if (it.kind === 'fish') return it.set ? `${G.fishSets[it.set].name} ดูที่กับเวลาในสมุดปลา` : it.temple ? 'ตกปลาสระวัด / ตลาดกลาง' : 'ตกปลาทะเลสาบ / ตลาดกลาง';
  if (G.crops?.[id] || it.kind === 'crop') return 'ปลูกในสวน / ตลาดกลาง';
  if (it.kind === 'meal' || it.menu || (Array.isArray(G.recipes) ? G.recipes.some(r => r.out === id || r.id === id) : !!G.recipes?.[id])) return 'ครัวใหญ่ / ร้านอาหาร / ตลาดกลาง';
  if (Array.isArray(G.crafts) ? G.crafts.some(c => c.out === id || c.id === id) : !!G.crafts?.[id]) return 'โรงช่างคราฟต์ / ตลาดกลาง';
  if (it.temple || ['offering', 'malai', 'khaotom', 'kanomthai', 'amulet', 'namlamyai'].includes(id)) return 'ร้านของไหว้ในวัด / ตลาดกลาง';
  if (/^(lc_|kanomchan|tongyib|foithong|tongyod|mango_rice|bualoy|kanomtan|sweet_box)/.test(id)) return 'ร้านขนมไทยป้าละมุน (ริมบึง)';
  if (['luukchup', 'kanomkrok', 'coconutice', 'thaitea'].includes(id)) return 'ร้านขนมไทยป้าละมุน (ริมบึง) / ร้านขนมสวนสนุก';
  if (it.plush) return 'ตู้คีบและเคาน์เตอร์แลกตั๋วที่เกมเซ็นเตอร์';
  if (it.park || ['popcorn', 'meatball', 'sausage', 'quaileggs', 'cottoncandy', 'soda', 'hotdog', 'balloon', 'parkplush', 'icecream'].includes(id)) return 'ร้านขนมสวนสนุก / ตลาดกลาง';
  return 'ตลาดกลาง / แผงลอย';
}
function storyHint(s) {
  const st = s.step; if (s.state === 'done') return '✅ จบเรื่องแล้ว';
  if (s.state === 'locked') return `🔒 บทต่อไปเปิดเมื่อความสนิท ${s.p}/${s.need}`;
  if (s.state === 'wait') return '🌙 บทต่อไปเปิดพรุ่งนี้';
  if (!st) return '';
  const who = folkById(st.npc)?.name || '', it = st.item && G.items[st.item];
  const hr = st.h ? ` (ช่วง ${String(st.h[0]).padStart(2, '0')}:00–${String(st.h[1] % 24).padStart(2, '0')}:00 · ${waitTxt(st.h)})` : '';
  const need = st.items || (st.item ? [[st.item, st.n]] : []), list = need.map(([id, n]) => `${G.items[id]?.icon || ''}${G.items[id]?.name || id} ${Math.min(me.inv?.[id] || 0, n)}/${n}`).join(', ');
  const wh = st.k === 'give' && need.length ? ` · 🛒 หาที่: ${[...new Set(need.map(([id]) => itemWhere(id)))].join(', ')}` : '';
  if (folkById(st.npc)?.gone) return `🕯️ ความทรงจำกับ${who}${list ? ` · ${list}${wh}` : st.k === 'do' ? ` · ${st.label} ${st.prog || 0}/${st.n}` : ''}`;
  return st.k === 'talk' ? `💬 ไปคุยกับ${who}` : st.k === 'give' ? `🎁 เอา ${list} ไปให้${who}${wh}` : st.k === 'pay' ? `💰 จ่าย ${money(st.cost)} ให้${who}`
    : st.k === 'do' ? `🎯 ${st.label} ${st.prog || 0}/${st.n}${who ? ` แล้วไปบอก${who}` : ''}`
    : st.k === 'go' ? `📍 ไปที่${st.label}${hr}` : `❓ ไปตอบคำถามของ${who}${st.hard ? ' (⚠️ ตอบผิดเริ่มบทใหม่)' : ''}`;
}
function storyChoices(o) {   // buttons for the story steps that happen with this townsperson
  const ms = MSV?.step, main = ms && !MSV.end && ms.npc === o.fid && ms.k !== 'scene' ? [{ label: `📕 เรื่องหลัก: ${{ choice: '❓ ตัดสินใจ', give: '🎁 ให้ของ', do: '✅ รายงานผล' }[ms.k] || '💬 คุย'}`, cls: 'good', hot: 1, fn: () => { dialogClose(); ms.k === 'choice' ? FN.msAsk() : FN.msAdv(); } }] : [];
  return [...main, ...STORIES.filter(s => s.state === 'on' && s.step?.npc === o.fid).map(s => {
    const st = s.step, need = st.items || (st.item ? [[st.item, st.n]] : []), miss = need.find(([id, n]) => (me.inv?.[id] || 0) < n);
    const label = st.k === 'give' ? `📖 ${s.name}: ให้ ${need.map(([id, n]) => `${G.items[id]?.icon || ''}x${n}`).join(' ')}${miss ? ' (ยังไม่ครบ)' : ''}` : st.k === 'choice' ? `📖 ${s.name}: ❓ ตอบคำถาม${st.hard ? ' ⚠️' : ''}`
      : st.k === 'pay' ? `📖 ${s.name}: 💰 จ่าย ${money(st.cost)}` : st.k === 'do' ? `📖 ${s.name}: 🎯 ${st.prog || 0}/${st.n}` : `📖 ${s.name} · บท ${s.n + 1}`;
    return { so: s.o, label, cls: 'good', hot: 1, ready: need.length > 0 && !miss, fn: () => {
      if (st.k === 'give' && miss) return toast(`ยังมี ${G.items[miss[0]]?.name || ''} ไม่ครบ (${me.inv?.[miss[0]] || 0}/${miss[1]}) · ${whereGet(miss[0])}`, '📖', false);
      if (st.k === 'choice') return dialog({ name: o.name, face: o.face || null, npc: o.id, lines: [stTxt(st.q)], choices: st.opts.map((t, c) => ({ label: t, fn: () => { dialogClose(); send({ t: 'story', o: s.o, c }); } })) });
      dialogClose(); send({ t: 'story', o: s.o });
    } };
  })];
}
function storySay(m) {
  const f = m.npc && folkById(m.npc), lines = (m.lines || []).map(stTxt);
  if (m.end) lines.push(`📖 จบบท "${m.end.t}" · ได้ ${money(m.end.pay)}${m.end.last ? ' · 🏅 จบเรื่องนี้แล้ว!' : ' · บทต่อไปเปิดพรุ่งนี้'}`);
  if (!lines.length) return;
  FX.play(m.end ? 'chime' : 'click');
  dialog({ name: f?.name || m.label || '📖 เรื่องราว', face: f?.face || null, npc: f?.npc, bg: m.bg, lines, choices: [{ label: '👌 ต่อ', fn: dialogClose }, { label: '📖 ดูเนื้อเรื่อง', fn: () => { dialogClose(); FN.openStories(); } }] });
}
// 📕 main story "สาย 99 ไม่เคยถึงปลายทาง" (server/mainstory.js): panel, full-screen cutscenes, ending collection
let MSV = null;
const msNm = id => (folkById(id)?.name || '').replace(/\s*\(.*$/, '');