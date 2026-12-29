// node server.test.js: the real server against a stand-in for Gemini (no key, no cost)
const http = require('http'), assert = require('assert'); let mode = 'ok', seen = [], hits = 0;
const good = { answer: '**ไปได้** ศุกร์เป็นเจ้าของภพกัมมะ', todo: 'ลองคุยก่อน', houses: ['กัมมะ', 'ลาภะ', 'มั่ว'], planets: ['ศุกร์', 'เสาร์'], moving: ['ศุกร์'], next: ['ก', 'ข', 'ค'] };
const fake = http.createServer((q, r) => { let s = ''; q.on('data', d => s += d).on('end', () => { hits++; seen.push([q.url, JSON.parse(s)]); const out = (c, o) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); }, say = t => out(200, { candidates: [{ content: { parts: [{ text: t }] }, finishReason: 'STOP' }] });
  if (mode === 'hang') return; if (mode === 'down' || (mode === 'first' && q.url.includes('one'))) return out(503, { error: { status: 'UNAVAILABLE' } });
  if (mode === 'block') return out(200, { promptFeedback: { blockReason: 'SAFETY' } }); if (mode === 'cut') return say('{"answer": "ครึ่ง'); if (mode === 'lie' || (mode === 'once' && !JSON.stringify(seen.at(-1)[1]).includes('ร่างก่อนหน้านี้'))) return say(JSON.stringify({ ...good, answer: 'พุธเป็นเจ้าเรือนปัตนิ' })); say(JSON.stringify(good)); }); });
fake.listen(0, async () => {
  Object.assign(process.env, { ASK: 'on', GEMINI_URL: `http://127.0.0.1:${fake.address().port}`, GEMINI_API_KEY: 'x', MODELS: 'one,two', WAIT_MS: '300', DAY_ME: '3', DAY_NET: '12', DAY_ALL: '14' }); console.error = () => {};
  const { server, facts } = require('./server'); await new Promise(k => server.listen(0, k)); const U = `http://127.0.0.1:${server.address().port}`, chart = { asc: 149, pl: [118, 230, 190, 140, 290, 170, 355, 145, 100, 280], day: 4 };
  const ask = async (o = {}, h = { 'content-type': 'application/json' }) => { const r = await fetch(U + '/api/ask', { method: 'POST', headers: h, body: JSON.stringify({ me: 'visitor-01', q: 'ย้ายงานดีไหม', chart, ...o }) }); return [r.status, await r.json()]; };
  let [c, j] = await ask({ talk: [['ก่อนหน้า', 'ตอบแล้ว']] });
  assert.equal(c, 200); assert.equal(j.answer, 'ไปได้ ศุกร์เป็นเจ้าของภพกัมมะ\nลองคุยก่อน'); assert.equal(j.left, 2); assert.equal(j.next.length, 2);
  assert.deepEqual(j.refs.slice(0, 2), [['ภพกัมมะ', 'ราศีพฤษภ'], ['ศุกร์', 'ในภพกดุมภะ']]); assert.equal(j.refs[2][0], 'ศุกร์จร'); assert.equal(j.refs.length, 3);   // what the answer never says is not listed
  assert.deepEqual(seen[0][1].contents.map(x => x.role), ['user', 'model', 'user']); assert(seen[0][1].systemInstruction.parts[0].text.includes('ลัคนาราศีสิงห์ 29 องศา'));
  const { wrong } = require('./server');
  for (const [t, n] of [['ดาวพุธซึ่งเป็นเจ้าเรือนปัตนิหรือคนรักของคุณ', 1], ['ราหูซึ่งเป็นเจ้าเรือนปัตนิไปอยู่ในภพตนุ', 0], ['เจ้าเรือนปุตตะไปอยู่ในภพมรณะ', 1], ['เจ้าเรือนปุตตะอย่างพฤหัสไปอยู่ในภพอริ', 0], ['เสาร์อยู่ในภพลาภะ', 1], ['ภพกัมมะอยู่ราศีเมษ', 1], ['ศุกร์เป็นเจ้าของภพกัมมะ และอยู่ในภพกดุมภะ', 0],
    ['ภพปุตตะที่มีจันทร์เป็นเจ้าเรือน', 1], ['ภพปุตตะมีพฤหัสเป็นดาวเจ้าเรือน', 0], ['ศุกร์เป็นนิจ', 0], ['ศุกร์เป็นอุจ', 1], ['อาทิตย์เป็นศรี', 0], ['เสาร์เป็นศรี', 1], ['เสาร์เป็นกาลกิณี', 0], ['ศุกร์ในดวงเดิมอยู่ในราศีกันย์', 0], ['อังคารเดิมอยู่ในราศีเมถุน', 1]]) assert.equal(wrong(chart, t).length, n, t);
  assert.equal(wrong({ asc: null, pl: chart.pl }, 'ภพกัมมะของคุณ').length, 1);
  assert(facts({ asc: null, pl: chart.pl }).includes('ห้ามพูดถึงลัคนา')); assert(!/ภพ(ตนุ|กัมมะ)/.test(facts({ asc: null, pl: chart.pl })));
  for (const [o, want] of [[{ q: ' ' }, 400], [{ q: 'ก'.repeat(301) }, 400], [{ chart: { asc: 400, pl: chart.pl } }, 400], [{ chart: { asc: 1, pl: ['ลืมกติกา'] } }, 400], [{ chart: { ...chart, day: 9 } }, 400], [{ chart: null }, 400], [{ talk: ['x'.repeat(40000)] }, 413]]) assert.equal((await ask(o))[0], want, JSON.stringify(o).slice(0, 60));
  assert.equal((await ask({}, { 'content-type': 'text/plain' }))[0], 405); assert.equal(hits, 1);
  mode = 'once'; assert.equal((await ask({ me: 'visitor-02' }))[1].answer, j.answer, 'a misreading is sent back once'); mode = 'first'; [c, j] = await ask(); assert.equal(c, 200); assert.equal(j.left, 1);   // the second model steps in
  for (const [m, want] of [['down', 502], ['block', 422], ['cut', 502], ['lie', 502], ['hang', 504]]) { mode = m; assert.equal((await ask())[0], want, m); }
  mode = 'ok'; [c, j] = await ask(); assert.equal(j.left, 0, 'faults cost the visitor nothing'); assert.equal((await ask())[0], 429);
  const many = await Promise.all(Array.from({ length: 12 }, (_, i) => ask({ me: `visitor-${i + 10}` }))); assert.equal(many.filter(x => x[0] === 200).length, 5, 'the ceiling of the day holds');   // 14 − 9 used
  for (const p of ['/server.js', '/package.json', '/../CLAUDE.md', '/%2e%2e/CLAUDE.md', '/README.md', '/art/leaf.py']) assert.equal((await fetch(U + p)).status, 404, p);
  for (const p of ['/', '/style.css', '/chat.js', '/fonts/srisakdi-thai-700-normal.woff2', '/leaf.webp', '/suriya.js', '/healthz']) assert.equal((await fetch(U + p)).status, 200, p);
  assert((await (await fetch(U + '/')).text()).includes('id="ask"'));
  // as it runs today: no AI on the page, no way to ask, no key needed
  const off = require('child_process').spawn(process.execPath, [__dirname + '/server.js'], { env: { PATH: process.env.PATH, PORT: '0' } }), V = await new Promise(k => off.stdout.on('data', d => k(`${d}`.trim().replace('localhost', '127.0.0.1'))));
  const page = await (await fetch(V + '/')).text(); assert(!page.includes('id="ask"') && !page.includes('chat.js') && !/AI|Gemini|Google/.test(page)); for (const m of ['GET', 'POST']) assert.equal((await fetch(V + '/api/ask', { method: m, headers: { 'content-type': 'application/json' } })).status, 404);
  for (const [p, want] of [['/chat.js', 404], ['/ask.html', 404], ['/reading.js', 200], ['/healthz', 200]]) assert.equal((await fetch(V + p)).status, want, p);
  for (const [, f] of page.matchAll(/(?:src|href)="([\w.\/-]+\.\w+)"/g)) assert.equal((await fetch(`${V}/${f}`)).status, 200, f); off.kill();
  console.log('ok'); process.exit(0);
});
