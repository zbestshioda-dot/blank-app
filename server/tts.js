'use strict';
// 🔊 NPC voice via ElevenLabs: GET /api/tts?t=<text> → audio/mpeg.
// Key = env ELEVENLABS_API_KEY (fly secret); no key → 404. Voice by ?g=m|f|mo|fo|my|fy (gender + old/young): ELEVENLABS_VOICE_M, _F, _MO, _FO, _MY, _FY (missing age → gender voice);
// one voice per character: ELEVENLABS_VOICES="monk=<id>,beggar=<id>" (?c=<career>) wins over gender/age, model: ELEVENLABS_MODEL.
// Each text is made once and kept on disk (<DATA_DIR>/tts), so a repeat costs nothing.
// Money guard: ≤200 chars, 20 new clips per IP per minute, TTS_DAILY chars per day (default 20000) for new clips.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const MAX = 200, PER_MIN = 20;
const clean = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, MAX);
const key = (text, voice, model) => crypto.createHash('sha1').update(voice + '|' + model + '|' + text).digest('hex');
// lim = { ip: Map, day: '', used: 0 }
function allow(lim, ip, t, n, cap) {
  const d = new Date(t + 7 * 3600e3).toISOString().slice(0, 10);   // Thai day
  if (lim.day !== d) { lim.day = d; lim.used = 0; }
  if (lim.used + n > cap) return 'day';
  const a = (lim.ip.get(ip) || []).filter(x => t - x < 60e3);
  if (a.length >= PER_MIN) return 'ip';
  a.push(t); lim.ip.set(ip, a); lim.used += n;
  if (lim.ip.size > 5000) lim.ip.clear();
  return '';
}
async function make(text, o) {
  const r = await o.fetch(`https://api.elevenlabs.io/v1/text-to-speech/${o.voice}?output_format=mp3_44100_64`, {
    method: 'POST', headers: { 'xi-api-key': o.apiKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: o.model }),
  });
  if (!r.ok) { let d = ''; try { const j = await r.json(); d = String(j?.detail?.status || j?.detail?.code || '').slice(0, 40); } catch { } throw new Error('elevenlabs ' + r.status + (d ? ' ' + d : '')); }   // e.g. 401 invalid_api_key, voice_not_found
  return Buffer.from(await r.arrayBuffer());
}
const busy = new Map();   // same text asked twice at once → one API call
// handle(req, res, url, { apiKey, voices: { m, f, mo, … }, model, dir, cap, lim, ip, now, fetch }) → true when the request was ours
function handle(req, res, url, o) {
  if (url !== '/api/tts') return false;
  const out = (code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': code === 200 ? 'public, max-age=604800' : 'no-store' }); res.end(body); };
  if (!o.apiKey || req.method !== 'GET') { out(404, '{"err":"off"}'); return true; }
  const q = new URL(req.url, 'http://x').searchParams, text = clean(q.get('t'));
  const g = /^[mf][oy]?$/.test(q.get('g') || '') ? q.get('g') : 'm';   // m/f + o (old) / y (young)
  const c = /^[a-z0-9]{1,20}$/.test(q.get('c') || '') ? q.get('c') : '';   // 🔒 the character's own voice first
  const pool = [].concat(o.voices[g] || o.voices[g[0]]), n = Math.min(99, Math.max(0, parseInt(q.get('n'), 10) || 0));   // n = the character's place in its group → own voice from the pool
  o = { ...o, voice: (c && o.voices['c_' + c]) || pool[n % pool.length] };   // 👩/👨 the NPC's gender + age picks the voice
  if (!text) { out(400, '{"err":"no text"}'); return true; }
  const k = key(text, o.voice, o.model), file = path.join(o.dir, k + '.mp3');
  fs.readFile(file, (err, buf) => {
    if (!err) return out(200, buf, 'audio/mpeg');
    let p = busy.get(k);
    if (!p) {
      const why = allow(o.lim, o.ip, o.now(), text.length, o.cap);
      if (why) return out(429, JSON.stringify({ err: why }));
      p = make(text, o).then(b => { fs.mkdirSync(o.dir, { recursive: true }); fs.writeFileSync(file, b); return b; }).finally(() => busy.delete(k));
      busy.set(k, p);
    }
    p.then(b => out(200, b, 'audio/mpeg'), e => { console.log('[tts]', e.message); out(502, JSON.stringify({ err: 'tts', why: e.message.slice(0, 60) })); });
  });
  return true;
}
module.exports = { clean, key, allow, handle, MAX };
