'use strict';
// 💥 the view gives a little jolt when something of mine lands, and the moment holds for a blink (part of game.js: the server puts it back at its `//#part juice.js` line)
// Where it is used, how strong, and where it is left out on purpose: docs/design/feel.md. Only the drawn town moves: never the buttons, the words or an open window.
// Off: ⚙️ → จอ → จอสั่น, "reduce motion" of the phone, a window open. Test: server/juice.test.js
const JU = { tr: 0, t: 0, max: .75, px: 9, fall: 1.9 };   // tr: how shaken (0–1, falls by `fall` a second) · the jolt = tr² × px
const juStill = matchMedia('(prefers-reduced-motion:reduce)'), juOff = () => FX.opts.shake === false || juStill.matches;
const juNow = t => Math.max(0, JU.tr - (t - JU.t) / 1000 * JU.fall);
function juHit(w) { if (juOff()) return; const t = performance.now(); JU.tr = Math.min(JU.max, Math.max(juNow(t), w) + Math.min(juNow(t), w) * .25); JU.t = t; }   // (two at once: the bigger one and a bit, never a sum)
function juShake(t = performance.now()) {
  const k = juNow(t); if (k <= .02 || panel || juOff()) return { x: 0, y: 0 };
  const a = k * k * JU.px; return { x: Math.round(a * (Math.sin(t * .061) + Math.sin(t * .037 + 2)) / 2), y: Math.round(a * (Math.sin(t * .053 + 1) + Math.sin(t * .029)) / 2) };
}
const juStop = ms => juOff() ? 0 : ms;   // how long my own moment holds (the fishing bar): only what I see, the town goes on
