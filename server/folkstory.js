'use strict';
// 📖 townsfolk stories (server/stories*.js): where a player stands in each one and what their window shows.
// Rules only: saving, toasts and pay stay in index.js. S = the story { name, tone, ch: [{ t, need, pay, steps }] } · s = progress { ch, st, day } · p = friendship points · today = dayKey()
function now(S, s, p, today) {
  const ch = S.ch[s.ch];
  if (!ch) return { state: 'done' };
  if ((p || 0) < ch.need) return { state: 'locked', ch };
  if (s.day === today && s.st === 0) return { state: 'wait', ch };   // one chapter a day: the next one opens tomorrow
  return { state: 'on', ch, step: ch.steps[s.st] };
}
// the cover: the last scene picture the player has already seen, never one still ahead; nothing seen yet = the picture of the opening scene
function cover(S, s) {
  let first = '', seen = '';
  for (let c = 0; c < S.ch.length && (c <= s.ch || !first); c++) S.ch[c].steps.forEach((x, i) => { if (!x.bg) return; first = first || x.bg; if (c < s.ch || c === s.ch && i < s.st) seen = x.bg; });
  return seen || first;
}
// one story as the townsfolk window needs it; prog(st) = how far a "do it N times" step is
function view(o, S, s, p, today, prog) {
  const r = now(S, s, p, today), st = r.step;
  return { o, name: S.name, tone: S.tone, n: s.ch, total: S.ch.length, t: r.ch?.t || '', state: r.state, need: r.ch?.need || 0, p: p || 0, si: s.st, sn: r.ch?.steps.length || 0, pay: r.ch?.pay || 0, bg: cover(S, s),
    step: st ? { k: st.k, npc: st.npc || null, item: st.item, items: st.items, n: st.n, at: st.at, label: st.label, h: st.h, q: st.q, opts: st.opts, hard: st.hard ? 1 : 0, cost: st.cost, prog: st.k === 'do' ? prog(st) : undefined } : null };
}
module.exports = { now, cover, view };
