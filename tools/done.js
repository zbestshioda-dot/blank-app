'use strict';
// 📝 every program runs this when a piece of work is finished (user-set 25 Dec): it writes the update for the next one to read.
//   node tools/done.js --by claude "what was done, in Thai" ["what comes next"] [--live]     (--live = it is on the real site already)
//   --game lastlife = work on Last life (ngiap/): its line goes to ngiap/STATUS.md with the id of ngiap/public/js/town/news.js
//   --game origins = work on the second game (LifeTown Origins): its line goes to origins/STATUS.md
// Writes: a line under "งานล่าสุด" in docs/CURRENT_STATUS.md (newest first, 40 kept) + a line in .fluctlight/handoffs.jsonl. Then commit both.
const fs = require('fs'), path = require('path'), cp = require('child_process'), R = path.join(__dirname, '..'), P = f => path.join(R, f), HEAD = '## งานล่าสุด\n', KEEP = 40;
const newsId = () => (/\bv: '([^']+)'/.exec(fs.readFileSync(P('public/news.js'), 'utf8').split('const NEWS')[1]) || [])[1];
const lifeId = () => require('../ngiap/public/js/town/news.js').LIST[0].v;
function addLine(text, line) {   // the status file with the new line on top of the list
  const i = text.indexOf(HEAD); if (i < 0) throw Error('no "งานล่าสุด" in the status file');
  const a = i + HEAD.length, e = text.indexOf('\n\n', a), L = text.slice(a, e).split('\n').filter(Boolean);
  return text.slice(0, a) + [line, ...L].slice(0, KEEP).join('\n') + text.slice(e);
}
if (require.main === module) {
  const v0 = process.argv.slice(2), v = v0.filter((x, i) => x !== '--game' && v0[i - 1] !== '--game'), by = v.includes('--by') ? v.splice(v.indexOf('--by'), 2)[1] : '', live = v.includes('--live') && !!v.splice(v.indexOf('--live'), 1), [what, next] = v.map(x => x.replace(/\s+/g, ' ').trim());
  const game = v0.includes('--game') ? v0[v0.indexOf('--game') + 1] : 'lifetown', F = { lifetown: 'docs/CURRENT_STATUS.md', lastlife: 'ngiap/STATUS.md', origins: 'origins/STATUS.md' }[game]; if (!F) { console.log('--game lifetown | lastlife | origins'); process.exit(1); }
  if (!by || !what) { console.log('node tools/done.js --by <claude|codex|gemini|…> "ทำอะไรไป" ["ต่อไปทำอะไร"] [--live]'); process.exit(1); }
  const git = c => { try { return cp.execSync('git ' + c, { cwd: R }).toString().trim(); } catch { return ''; } }, t = new Date(), files = git('status --porcelain').split('\n').map(l => l.trim().split(/\s+/).pop()).filter(Boolean).slice(0, 15);
  fs.writeFileSync(P(F), addLine(fs.readFileSync(P(F), 'utf8'), `- ${t.toISOString().slice(0, 10)} · ${by} · ${live ? 'ขึ้นเว็บแล้ว' : 'ยังไม่ขึ้นเว็บ'} · ${what}${next ? ` · ต่อไป: ${next}` : ''} ${game === 'lifetown' ? `(ข่าว ${newsId()})` : game === 'lastlife' ? `(ข่าว ${lifeId()})` : ''}`.trim()));
  fs.appendFileSync(P('.fluctlight/handoffs.jsonl'), JSON.stringify({ handoff_id: t.getTime().toString(36), game, agent: by, to: 'all', status: live ? 'live' : 'paused', summary: what, next_steps: next ? [next] : [], branch: git('branch --show-current'), files, created_at: t.toISOString() }) + '\n');
  if (game === 'lifetown') require('./news_split').split();   // the update list of the page stays short
  console.log('ok   written: ' + F + ' + .fluctlight/handoffs.jsonl (commit them with the work)');
}
module.exports = { addLine, newsId, lifeId, HEAD, KEEP };
