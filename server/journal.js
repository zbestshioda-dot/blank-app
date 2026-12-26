'use strict';
// 📓 the quick notebook between two big saves. The whole town is written to players.json once a minute; in between, the players who are in
// town are noted here every few seconds, all of them in ONE line (both sides of a trade are in it or neither is). A sudden death of the server
// then costs seconds, not a minute. File = players.journal beside players.json: first line = which players.json it belongs to, then one
// line per note: checksum + the records. A note cut off half way (power gone) fails its checksum and is skipped.
// A notebook that belongs to another players.json (a newer save, a restored backup) is never used.
const fs = require('fs'), crypto = require('crypto');
const MAX = 64e6;   // bytes: saves that keep failing must not fill the disk with notes
const sum = s => crypto.createHash('md5').update(s).digest('hex').slice(0, 12);
const keyOf = r => String(r.login || r.name).toLowerCase();

module.exports = function journal(file, base) {
  let good = false, last = new Map(), size = 0;   // good = the notebook on disk belongs to the players.json on disk · last = what was noted or saved last
  const id = () => { const s = fs.statSync(base); return `${s.size}:${s.mtimeMs}:${s.ino}`; };
  const lines = () => { try { return fs.readFileSync(file, 'utf8').split('\n'); } catch (e) { if (e.code !== 'ENOENT') console.error('[journal] unreadable:', e.message); return null; } };
  return {
    // the notes laid over the players just read; → how many records came from them
    replay(rows) {
      const L = lines(); good = false; if (!L || L[0] !== id()) return 0;
      const at = new Map(), over = new Set(); rows.forEach((r, i) => { if (r) at.set(keyOf(r), i); });
      for (const s of L.slice(1)) {
        if (!s) continue; const txt = s.slice(13); let R; if (sum(txt) !== s.slice(0, 12)) { console.error('[journal] a note cut off half way was skipped'); continue; }
        try { R = JSON.parse(txt); } catch { continue; }
        for (const r of R) { const k = keyOf(r), i = at.get(k); if (i === undefined) { at.set(k, rows.length); rows.push(r); } else rows[i] = r; over.add(k); }
      }
      good = true; size = fs.statSync(file).size; return over.size;
    },
    // records → one line; only those that changed since they were last written. text(r) = its JSON, or nothing when it can't be written
    async note(records, text) {
      if (size > MAX) return 0;
      const put = []; for (const r of records) { const k = keyOf(r), s = text(r); if (s && last.get(k) !== s) put.push([k, s]); }
      if (!put.length) return 0;
      if (!good) { const head = id(); await fs.promises.writeFile(file, head + '\n'); good = true; size = head.length; }
      const txt = '[' + put.map(p => p[1]).join(',') + ']', line = `\n${sum(txt)} ${txt}\n`, fh = await fs.promises.open(file, 'a');   // (starts on a line of its own, also after a torn one)
      try { await fh.write(line); await fh.sync(); } finally { await fh.close(); }
      size += Buffer.byteLength(line); for (const [k, s] of put) last.set(k, s); return put.length;
    },
    // players.json was just written: the old notes are in it, an empty page starts
    async fresh(saved) { good = false; last = new Map(saved); const head = id(); await fs.promises.writeFile(file, head + '\n'); size = head.length; good = true; }
  };
};
