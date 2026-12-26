'use strict';
// 💾 is the town still able to write its players down? A failed save used to be one quiet line in the log while everybody played on, and the next restart lost it all.
// Pure rules: index.js saves, tells the admins and answers /healthz/save.
const RETRY = 15e3;            // a failed save is tried again after this (normally every 60 s)
const TELL = 2;                // so many failures in a row = the alarm (one alone may be a hiccup)
const AGAIN = 10 * 60e3;       // still failing: say it again this often
const STUCK = 5 * 60e3;        // something to save, yet nothing written for this long = a save that hangs
const make = t => ({ fails: 0, okAt: t, toldAt: 0, low: 0 });

function alarm(s, t) { if (s.toldAt && t - s.toldAt < AGAIN) return null; s.toldAt = t; return 'bad'; }
// after every save → 'bad' = tell the admins, 'back' = it works again, null = nothing to say
function result(s, ok, t) {
  if (!ok) { s.fails++; return s.fails >= TELL ? alarm(s, t) : null; }
  const told = s.toldAt; s.fails = 0; s.okAt = t; s.toldAt = 0; s.stuck = 0; return told ? 'back' : null;
}
// once a second; pending = there is something to save or a save is running
function beat(s, pending, t) {
  if (!pending) { s.okAt = t; s.stuck = 0; return null; }
  s.stuck = t - s.okAt > STUCK ? 1 : 0; return s.stuck ? alarm(s, t) : null;
}
const bad = s => s.fails >= TELL || !!s.stuck;
// free space: a save writes a second copy beside the old one, and a backup is added every day. true = tell the admins (once, until there is room again)
function disk(s, free, total, file) {
  const low = free < Math.max(total * .1, file * 3) ? 1 : 0, say = low && !s.low; s.low = low; return !!say;
}
module.exports = { RETRY, TELL, AGAIN, STUCK, make, result, beat, bad, disk };
