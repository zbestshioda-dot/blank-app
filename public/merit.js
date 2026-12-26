// 📕 the developer's story (public/story.html), a flip book shown over the game; it posts {story:'close'} to close
function storyOpen() {
  if ($('#storyBox')) return; closePanel(); FX.play('click');
  const el = document.createElement('div'); el.id = 'storyBox';
  el.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#2a1d16';
  el.innerHTML = '<iframe src="story.html?game=1" title="เรื่องเล่าคนทำเกม" style="border:0;width:100%;height:100%;display:block"></iframe>';
  document.body.appendChild(el);
  const close = e => { if (e.data?.story === 'close') { el.remove(); removeEventListener('message', close); } };
  addEventListener('message', close);
}
// 📖 collection goals under the fish book: tick off species counts and full sets for gems
const fbDone = (g, all, dex) => { const L = g.n ? all : all.filter(([, it]) => g.set ? it.set === g.set : g.temple ? it.temple : it.rar === g.rar && !it.set), n = L.filter(([id]) => dex[id]).length; return n >= (g.n || L.length); };
function fishGoals(all, dex) {
  const got = all.filter(([id]) => dex[id]).length, claimed = me.fcol || [];
  const w = g => claimed.includes(g.id) ? 2 : fbDone(g, all, dex) ? 0 : 1;   // what waits for you first, what you have last
  return [...(G.fishCol || [])].sort((a, b) => w(a) - w(b)).map(g => {
    const set = g.n ? null : all.filter(([, it]) => g.set ? it.set === g.set : g.temple ? it.temple : it.rar === g.rar && !it.set), have = g.n ? got : set.filter(([id]) => dex[id]).length, need = g.n || set.length, done = have >= need, own = claimed.includes(g.id);
    return itemRowRaw(own ? '✅' : done ? '🎁' : '📖', esc(g.name), `${Math.min(have, need)}/${need} · รางวัล 💎${g.gems}`, own ? '<span class="tag">รับแล้ว</span>' : B(done ? `รับ 💎${g.gems}` : 'ยังไม่ครบ', { t: 'fishcol', id: g.id }, done ? 'primary' : '', !done));
  }).join('');
}
// 🙏 merit: at the temple pond, let fish go for luck; anywhere else just show how long the blessing lasts
function meritBox(s, st, open) {
  const left = Math.max(0, Math.ceil(((me.merit || 0) - (Date.now() + clockOff)) / 60e3));
  const on = left ? `<div class="jobbox">🙏 <b>บุญหนุนนำ</b> โชคปลาหายาก x1.3 · ขยะน้อยลง · เหลืออีก ${left} นาที</div>` : '';
  if (s.pool !== 'temple') return on;
  const fish = Object.entries(me.inv).filter(([id, q]) => q > 0 && G.items[id]?.kind === 'fish').sort((a, b) => G.items[a[0]].base - G.items[b[0]].base);
  const rows = fish.map(([id, q]) => { const mins = Math.min(60, Math.max(2, Math.round(G.items[id].base / 10))); return itemRow(id, B(`🙏 ปล่อย (+${mins} น.)`, { fn: 'fishAsk', q: 'free', item: id, m: { t: 'act', st, a: 'release', item: id } }, 'good'), `มี ${q}`); }).join('');
  return `${on}<details class="sub" style="margin:8px 0" ${open ? 'open' : ''}><summary><b>🙏 ปล่อยปลาทำบุญ</b> · ปลายิ่งแพงยิ่งได้บุญนาน (สูงสุด 3 ชม.)</summary>${rows ? `<div class="list">${rows}</div>` : 'ยังไม่มีปลาในกระเป๋า'}</details>`;
}
// rods: the shop list at the fishing club (st) or the bag list (no st): stats, buy, hold
function rodRows(st) {
  const have = me.rods || [];
  return G.rodOrder.filter(k => st || have.includes(k)).map(k => {
    const r = G.rods[k], own = have.includes(k), on = me.rodEq === k;
    const stats = `กรอบเขียว ${Math.round((r.bar || .25) * 100)}% · โชคปลาหายาก x${r.luck} · ขยะ ${Math.round(r.junk * 100)}%`;
    const btn = own ? B(on ? 'ถืออยู่ ✓' : 'ถือเบ็ดนี้', { t: 'rod', id: k }, on ? 'primary' : 'good', on) : B(money(r.price), { t: 'act', st, a: 'rod', rod: k }, 'good', me.money < r.price);
    return itemRowRaw(rodIco(k, 44), `${!own && !have.length && k === G.rodOrder[0] ? '<i class="rib">แนะนำ</i>' : ''}${esc(r.name)}${on ? ' <span class="tag">ในมือ</span>' : ''}`, `${esc(r.desc)} · ${stats}`, btn);
  }).join('') || '<div class="sub">ยังไม่มีเบ็ด · ซื้อได้กับน้าเล็กที่สมาคมประมง</div>';
}
// fishing anywhere: standing at the water's edge with a rod makes a fishing spot right where you are
function waterPoolAt(x, y) {
  let best = null, bd = 1.7;
  for (let j = Math.floor(y) - 2; j <= Math.floor(y) + 2; j++) for (let i = Math.floor(x) - 2; i <= Math.floor(x) + 2; i++) {
    if (tileAt(i, j) !== 'w') continue;
    const d = Math.hypot(Math.max(i - x, 0, x - i - 1), Math.max(j - y, 0, y - j - 1));
    if (d < bd) { bd = d; best = [i, j]; }
  }
  if (!best) return null;
  const a = areaOf(best[0] + .5, best[1] + .5); if (!a || a.kind !== 'map') return null;
  return a.id === 'temple' ? 'temple' : a.id === 'town' && best[0] >= 100 ? 'sea' : 'lake';
}
let waterNear = null;
const POOL_NAME = { sea: '🌊 ทะเล', lake: '🏞️ น้ำจืด (ทะเลสาบ/บ่อ)', temple: '🪷 สระบัววัด' };