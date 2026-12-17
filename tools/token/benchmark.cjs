const enc = require('js-tiktoken').getEncoding('o200k_base')
const read = path => require('node:fs').readFileSync(path,'utf8')
const count = text => enc.encode(text, [], []).length
for (const path of ['AGENTS.md','HANDOFF.md','.agents/skills/token-saver/SKILL.md','public/hud.js'])
  console.log(path,count(read(path)))
console.log('paintCardClock',count(read(0)))
