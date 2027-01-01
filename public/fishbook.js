'use strict';
// 📖 the phone's fish book (part of game.js, see server/static.js): first the kinds as cards, then one kind at a time (30 fish a page), a tap = the
// closer look. What is known about a fish = fishFacts() in lbook.js. panel.fs = which kind ('goal' = the 💎 goals), panel.fp = page, panel.ff = 1 only the missing ones.
// Look = public/css/fishbook.css, test tools/fishbook.test.js
const FB_PER = 30;
function fbAll() { return Object.entries(G.items).filter(([, it]) => it.kind === 'fish' && it.rar && it.spr).sort((a, b) => a[1].rar - b[1].rar || a[1].base - b[1].base); }
function fbKinds(all) {
  return [...[1, 2, 3, 4, 5, 6].map(r => ({ k: 'r' + r, n: G.fishRarity[r], r, L: all.filter(([, it]) => !it.set && it.rar === r) })), ...Object.entries(G.fishSets).map(([k, S]) => ({ k, n: S.name, r: 0, how: S.how, L: all.filter(([, it]) => it.set === k) }))].filter(K => K.L.length);
}
const fbGo = (fs, fp = 0, ff = 0) => svJ({ fn: 'open', kind: 'phone', set: { tab: 'fish', fs, fp, ff } });
const fbBar = (n, of) => `<span class="fbBar"><i style="width:${Math.round(n / of * 100)}%"></i></span>`;
function fbCell([id, it]) {
  const n = me.fishdex?.[id], now = !n && fcNow(it) && fcKnown(id);
  return `<button class="fbF r${it.rar}${n ? ' got' : ''}" data-m="${svJ({ fn: 'fkPop', k: 'fish', id })}"><img src="${lbFishSrc(id)}" alt="" loading="lazy"><b>${n ? esc(it.name) : '???'}</b><small>${n ? `x${n.toLocaleString()}` : now ? '<u>ออกมาตอนนี้</u>' : ''}</small></button>`;
}
function fishBook() {
  const all = fbAll(), dex = me.fishdex || {}, have = L => L.filter(([id]) => dex[id]).length, got = have(all), KS = fbKinds(all), K = KS.find(x => x.k === panel.fs);
  const gift = (G.fishCol || []).filter(g => !(me.fcol || []).includes(g.id) && fbDone(g, all, dex)).length;
  if (panel.fs === 'goal') return `<div class="fbk">${fbHead('เป้าสะสมปลา')}<div class="list">${fishGoals(all, dex)}</div></div>`;
  if (K) {
    const L = panel.ff ? K.L.filter(([id]) => !dex[id]) : K.L, P = Math.ceil(L.length / FB_PER), p = Math.min(panel.fp || 0, Math.max(0, P - 1)), i = KS.indexOf(K), nx = KS[(i + 1) % KS.length];
    return `<div class="fbk">${fbHead(K.n, `${have(K.L)}/${K.L.length}`)}
      <div class="fbSw"><button class="${panel.ff ? '' : 'on'}" data-m="${fbGo(K.k)}">ทั้งหมด</button><button class="${panel.ff ? 'on' : ''}" data-m="${fbGo(K.k, 0, 1)}">ยังไม่มี ${K.L.length - have(K.L)}</button></div>
      ${K.how ? `<p>${esc(K.how)}</p>` : ''}${L.length ? `<div class="fbG">${L.slice(p * FB_PER, (p + 1) * FB_PER).map(fbCell).join('')}</div>` : '<p class="fbNo">ครบทุกชนิดแล้ว เก่งมาก!</p>'}
      ${P > 1 ? `<div class="fbSw fbPg">${Array.from({ length: P }, (_, x) => `<button class="${x === p ? 'on' : ''}" data-m="${fbGo(K.k, x, panel.ff)}">หน้า ${x + 1}</button>`).join('')}</div>` : ''}
      <button class="fbNx" data-m="${fbGo(nx.k)}">หมวดถัดไป: ${esc(nx.n)}</button></div>`;
  }
  return `<div class="fbk"><div class="fbTop"><b>เจอแล้ว ${got} จาก ${all.length} ชนิด</b>${fbBar(got, all.length)}</div>
    <button class="fbGoal${gift ? ' on' : ''}" data-m="${fbGo('goal')}"><i>${gift ? '🎁' : '🏆'}</i><span><b>เป้าสะสมปลา</b><small>${gift ? `มีรางวัลรอรับ ${gift} อย่าง` : 'เก็บครบได้เพชร'}</small></span></button>
    <div class="fbK">${KS.map(x => { const n = have(x.L), pic = x.L.find(([id]) => dex[id]) || x.L[0]; return `<button class="r${x.r}${n ? ' got' : ''}" data-m="${fbGo(x.k)}"><img src="${lbFishSrc(pic[0])}" alt=""><b>${esc(x.n)}</b><small>${n}/${x.L.length}</small>${fbBar(n, x.L.length)}</button>`; }).join('')}</div>
    <div class="fbSw fbLk">${BSF.on ? `<button data-m="${svJ({ fn: 'openShelf' })}">ชั้นหนังสือ</button>` : ''}<button data-m="${svJ({ fn: 'fishRecs' })}">สถิติเมือง</button><button data-m="${svJ({ fn: 'open', kind: 'fishcomp' })}">แข่งตกปลา</button><button data-m="${svJ({ fn: 'open', kind: 'phone', set: { tab: 'aq' } })}">ตู้ปลา</button></div></div>`;
}
const fbHead = (n, c = '') => `<div class="fbHd"><button data-m="${fbGo('')}" aria-label="กลับไปทุกหมวด">‹ ทุกหมวด</button><b>${esc(n)}</b><small>${c}</small></div>`;
FKPOP.fish = q => { const it = G.items[q.id]; if (!it) return ''; const on = !!me.fishdex?.[q.id];
  return `<div class="fbSee r${it.rar}${on ? ' got' : ''}"><img src="${lbFishSrc(q.id)}" alt=""><h3>${on ? esc(it.name) : 'ยังไม่เคยเจอ'}</h3><span class="rtag r${it.rar}">${G.fishRarity[it.rar]}</span>${fishFacts(q.id).map(f => `<p>${f}</p>`).join('')}</div>`; };
