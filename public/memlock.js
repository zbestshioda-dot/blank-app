'use strict';
/* 🔐 the memory box (25 Dec): a fogged photograph over four dials. Every dial you get right clears its quarter of the picture and stays; a symbol that is ruled out goes dark on the stones.
   Rules + pay: server/memlock.js, `case 'memlock'` in server/index.js. Look = the "🔐 Memory box" block at the end of style.css
   (part of game.js: the server puts this file back at its `//#part memlock.js` line) */
const MLK = { m: null, pick: [], at: 0, sel: 0, pic: 0, ask: -9e3 };
const MLK_SYM = [
  ['คลื่น', '#2f8fd0', '<path d="M4 27c5 0 5-6 10-6s5 6 10 6 5-6 10-6 5 6 10 6M4 37c5 0 5-6 10-6s5 6 10 6 5-6 10-6 5 6 10 6M9 17c3-9 14-12 20-5 3 4 0 8-4 6" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/>'],
  ['รถเมล์', '#e0862a', '<rect x="7" y="11" width="34" height="24" rx="5" fill="#fff"/><path d="M11 16h7v8h-7zM21 16h7v8h-7zM31 16h6v8h-6z" fill="#e0862a"/><path d="M8 29h32" stroke="#e0862a" stroke-width="2.4"/><circle cx="16" cy="36" r="4.4" fill="#fff" stroke="#e0862a" stroke-width="2.4"/><circle cx="32" cy="36" r="4.4" fill="#fff" stroke="#e0862a" stroke-width="2.4"/>'],
  ['เทียน', '#c9485b', '<path d="M24 5c5 6 7 9 7 12a7 7 0 0 1-14 0c0-3 2-6 7-12z" fill="#ffe08a"/><path d="M24 11c2 3 3 5 3 6a3 3 0 0 1-6 0c0-1 1-3 3-6z" fill="#fff"/><rect x="17" y="25" width="14" height="14" rx="2.5" fill="#fff"/><path d="M12 40h24" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/>'],
  ['กุญแจ', '#b58a12', '<circle cx="16" cy="17" r="8" fill="none" stroke="#fff" stroke-width="5"/><path d="M22 23l16 16M32 33l5-5M27 28l4-4" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'],
  ['ปลา', '#279a86', '<path d="M5 24c6-11 20-13 28-3l9-7c-2 7-2 13 0 20l-9-7c-8 10-22 8-28-3z" fill="#fff"/><circle cx="14" cy="22" r="2.4" fill="#279a86"/><path d="M22 17c3 4 3 10 0 14" stroke="#279a86" stroke-width="2.4" fill="none" stroke-linecap="round"/>'],
  ['ดอกไม้', '#c05aa6', '<g fill="#fff"><ellipse cx="24" cy="12" rx="6" ry="8"/><ellipse cx="24" cy="12" rx="6" ry="8" transform="rotate(72 24 24)"/><ellipse cx="24" cy="12" rx="6" ry="8" transform="rotate(144 24 24)"/><ellipse cx="24" cy="12" rx="6" ry="8" transform="rotate(216 24 24)"/><ellipse cx="24" cy="12" rx="6" ry="8" transform="rotate(288 24 24)"/></g><circle cx="24" cy="24" r="5.4" fill="#ffd45c"/>'],
];
const MLK_PIC = [['n_town', 'เมืองเล็กริมทะเล ที่ใครๆ ก็เริ่มใหม่ได้'], ['n_pier_dawn', 'เช้าวันนั้นที่ท่าเรือ ฟ้าสวยจนลืมหายใจ'], ['n_welcome', 'วันแรกที่มีคนโบกมือเรียกเราว่าเพื่อน'], ['n_bbq', 'หมูกระทะคืนนั้น หัวเราะจนปวดท้อง'],
  ['n_fair_star', 'ดาวดวงเล็กในงานวัด ที่เด็กคนหนึ่งยื่นให้'], ['n_joe_cafe', 'กาแฟสองแก้ว กับเรื่องที่ไม่เคยเล่าให้ใครฟัง'], ['n_stars', 'คืนที่ดาวทั้งฟ้าไหลลงมาที่เมืองของเรา'], ['n_bakery_star', 'กลิ่นขนมปังอุ่นๆ กับรอยยิ้มแรกของวัน']];
const mlkSym = i => `<svg viewBox="0 0 48 48" aria-hidden="true">${MLK_SYM[i][2]}</svg>`;
const mlkGot = () => { const g = [null, null, null, null]; for (const t of MLK.m?.tries || []) t.m.forEach((v, i) => { if (v === 2) g[i] = t.g[i]; }); return g; };   // dials already right: they stay
const mlkNext = () => { const i = [0, 1, 2, 3].find(i => MLK.pick[i] == null); MLK.sel = i ?? MLK.sel; };
function mlkMsg(m) {
  const old = MLK.m; MLK.m = m; const news = old && m.tries.length > old.tries.length, open = panel?.kind === 'memlock';
  if (!m.tries.length && (!old || old.tries.length || old.won)) { let n; do n = Math.random() * MLK_PIC.length | 0; while (n === MLK.pic); MLK.pic = n; }
  MLK.pick = mlkGot(); mlkNext(); MLK.at = news ? performance.now() : 0; if (!open) return;
  refreshPanel(true); if (!news) return;
  m.tries.at(-1).m.forEach((v, i) => setTimeout(() => { if (panel?.kind === 'memlock') FX.play(v === 2 ? 'ding' : v ? 'pop' : 'click'); }, 200 + i * 280));
  setTimeout(() => { if (panel?.kind !== 'memlock' || MLK.m !== m) return; if (m.won) FX.play('legend'); refreshPanel(true); }, 1750);
}
function memLockPanel() {
  const M = MLK.m, H = '<h2>กล่องรหัสความทรงจำ</h2>'; if (!M) { if (!(performance.now() - MLK.ask < 2500)) { MLK.ask = performance.now(); send({ t: 'memlock', op: 'start' }); } } if (!M) return `${H}<div class="fk mlk">${fkName('กล่องรหัสความทรงจำ')}<p class="fkNo">กำลังหมุนกลไก</p></div>`;
  const el = performance.now() - MLK.at, news = MLK.at && el < 1700, last = M.tries.at(-1), end = M.won || !M.left, got = mlkGot(), prev = news ? (() => { const t = M.tries; M.tries = t.slice(0, -1); const g = mlkGot(); M.tries = t; return g; })() : got;
  const d = i => `animation-delay:${Math.round(200 + i * 280 - (news ? el : 9e3))}ms`, know = {}; for (const t of M.tries) t.m.forEach((v, i) => { know[t.g[i]] = Math.max(know[t.g[i]] ?? -1, v); });
  const show = news || M.won ? last.g : end ? M.ans : MLK.pick, cls = i => news || M.won ? 'k' + last.m[i] : end ? 'ans' : got[i] != null ? 'k2' : i === MLK.sel ? 'sel' : '';
  const pic = MLK_PIC[MLK.pic], full = MLK.pick.every(x => x != null);
  const dial = i => { const s = show[i], in1 = s != null ? `<span style="--k:${MLK_SYM[s][1]}">${mlkSym(s)}</span>` : '<span class="no"></span>', lock = end || news || got[i] != null; return `<button class="mlkD ${cls(i)}${news ? ' flip' : ''}" style="${d(i)}" ${lock ? 'disabled' : `data-m="${svJ({ fn: 'mlSel', i })}"`} aria-label="ช่องที่ ${i + 1}${s != null ? ` ${MLK_SYM[s][0]}` : ''}">${in1}<i style="${d(i)}"></i></button>`; };
  const row = t => `<div class="mlkT">${t.g.map((s, i) => `<span class="k${t.m[i]}" style="--k:${MLK_SYM[s][1]}">${mlkSym(s)}</span>`).join('')}</div>`;
  const old = (news ? M.tries.slice(0, -1) : M.tries).slice().reverse();
  return `${H}<div class="fk mlk${M.won && !news ? ' won' : ''}">${fkName('กล่องรหัสความทรงจำ')}
    <div class="mlkL"><div class="mlkP"><img src="assets/ms/${pic[0]}.webp" alt="" draggable="false">${[0, 1, 2, 3].map(i => `<s class="${prev[i] != null ? 'clr' : got[i] != null || M.won ? 'go' : ''}" style="${d(i)}"></s>`).join('')}${M.won && !news ? `<p>${tr(pic[1])}</p>` : ''}</div>
      <div class="mlkR">${[0, 1, 2, 3].map(dial).join('')}</div></div>
    <div class="mlkB"><div class="mlkS"><p>${news ? 'กลไกกำลังหมุน' : M.won ? 'จำได้แล้ว!' : end ? 'รหัสที่ถูกคือแบบนี้' : M.tries.length ? 'เปลี่ยนช่องที่ยังไม่เขียว' : 'หมุนให้ครบ 4 ช่อง ภาพจะค่อยๆ ชัด'}</p><span class="mlkF" role="img" aria-label="เหลือ ${M.left} ครั้ง">${Array.from({ length: M.max }, (_, i) => `<i class="${i < M.left ? 'on' : ''}"></i>`).join('')}</span></div>
      ${end && !news ? `<div class="fkBt">${B(M.won ? 'ดูภาพต่อไป' : 'ลองกล่องใหม่', { fn: 'mlReset' }, 'primary')}</div>` : `<div class="mlkK">${MLK_SYM.map((s, i) => `<button class="${know[i] === 0 && !news ? 'dim' : ''}" style="--k:${s[1]}" data-m="${svJ({ fn: 'mlTap', i })}" ${news ? 'disabled' : ''} aria-label="${s[0]}">${mlkSym(i)}</button>`).join('')}</div>
      <div class="fkBt">${B('ไขกล่อง', { fn: 'mlSubmit' }, 'primary', !full || news)}</div>`}
      ${old.length ? `<div class="mlkH">${old.map(row).join('')}</div>` : ''}
      <div class="mlkG"><span><i class="k2"></i>ถูกช่อง</span><span><i class="k1"></i>มี แต่คนละช่อง</span><span><i class="k0"></i>ไม่มี</span></div>
      <p class="fkTip">${M.n < 0 ? `เปิดกล่องแรกของวัน ได้ ${money(1500)} กับเพชร 5` : M.n ? `วันนี้เปิดได้เงินอีก ${M.n} กล่อง กล่องละ ${money(300)}` : 'วันนี้รับเงินครบแล้ว เล่นต่อได้เรื่อยๆ'}</p></div></div>`;
}
Object.assign(FN, {
  openMemLock() { if (MLK.m?.won || !MLK.m?.left) MLK.m = null; openPanel({ kind: 'memlock' }); },
  mlSel(m) { MLK.sel = +m.i; FX.play('click'); refreshPanel(true); },
  mlTap(m) { MLK.pick[MLK.sel] = +m.i; FX.play('click'); mlkNext(); refreshPanel(true); },
  mlReset() { send({ t: 'memlock', op: 'start' }); },
  mlSubmit() { if (MLK.pick.every(x => x != null)) send({ t: 'memlock', op: 'guess', g: MLK.pick.slice() }); },
});
