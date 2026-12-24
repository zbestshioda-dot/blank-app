// 🧰 the tool button of your own yard: one tap swaps what is in your hand, hoe → can → empty hand (part of game.js, see server/static.js)
// it has no fixed corner: toolBtnPlace() puts it at the empty place nearest to the big button (freeSpot, popstage.js), so it never lies on another button, on any screen or for left-handed players
const TOOLS = [['hoe', 'จอบ'], ['wcan', 'บัวรดน้ำ']], TBN = 50;
const toolNext = (cur, have) => { const L = [...TOOLS.map(t => t[0]).filter(have), '']; return L[(L.indexOf(cur) + 1) % L.length]; };
const toolOwn = id => me?.inv?.[id] > 0;
const toolHold = id => { holdSet(id); send({ t: 'hold', item: id, head: 0 }); toolBtnTick(); };
const toolBtnOn = () => { const m = P.get(myId), A = m && areaOf(m.x, m.y); return !!(A?.yard && A.house === me.house && TOOLS.some(t => toolOwn(t[0]))) && !placing && !picking; };
function toolBtnPlace(el) {
  const a = $('#actBtn')?.getBoundingClientRect(); if (!a?.width) return;
  const z = el.currentCSSZoom || 1, w = el.offsetWidth * z, h = el.offsetHeight * z + 8, lefty = document.documentElement.classList.contains('lefty');   // (+8: its name plate hangs below)
  const obs = [...popRects(POP_HUD + ',#nearBtns button,#mapX', el, '.fBed'), ...popSafe(innerWidth, innerHeight)], r = el.getBoundingClientRect(), b = { left: r.left, top: r.top, right: r.left + w, bottom: r.top + h };
  if (el._put === innerWidth + 'x' + innerHeight + lefty && !obs.some(o => popHit(o, b))) return;   // still a free place: it stays where your thumb knows it
  const at = freeSpot(w, h, lefty ? a.right : a.left, a.top, obs, innerWidth, innerHeight, 7, 1); if (!at) return;
  const mv = (k, to, now) => el.style.setProperty(k, Math.round((parseFloat(getComputedStyle(el)[k]) || 0) + (to - now) / z) + 'px', 'important');
  mv('left', at[0] - w / 2, r.left); mv('top', at[1] - h / 2, r.top); el._put = innerWidth + 'x' + innerHeight + lefty;
}
function toolBtnTick() {
  const el = $('#toolBtn'); if (!el || !G || !me) return;
  el.classList.toggle('hidden', !toolBtnOn()); if (el.classList.contains('hidden')) return;
  const t = TOOLS.find(q => q[0] === heldTool), k = t ? t[0] : 'hand'; if (el.dataset.k !== k) { el.dataset.k = k; el.querySelector('span').textContent = t ? G.items[k].icon : '✋'; el.querySelector('small').textContent = tr(t ? t[1] : 'มือเปล่า'); }
  toolBtnPlace(el);
}
$('#toolBtn').onclick = () => { FX.play('click'); toolHold(toolNext(heldTool, toolOwn)); };
// 🌱→🚿 seeds are in the ground: the hoe (or an empty hand) turns into the can by itself, if you own one and something really is dry
let toolSown = 0;
const toolPlanted = () => { toolSown = performance.now(); };
setInterval(() => {
  if (toolSown && me) { const h = wd?.houses?.[me.house]; if (performance.now() - toolSown > 4000 || heldTool && heldTool !== 'hoe' || !toolOwn('wcan')) toolSown = 0; else if (Object.values(h?.[10] || {}).some(c => c?.[2] === 0 && c[1] > Date.now() + clockOff)) { toolSown = 0; toolHold('wcan'); } }
  toolBtnTick();
}, 300);
