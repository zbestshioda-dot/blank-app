'use strict';
// 🤖 AI readers get nothing but robots.txt (user-set 30 Dec: nobody should paste the address into an AI and get the code). They say who they are in
// User-Agent; one that hides it still gets through. Never list search engines or link previews (Googlebot, facebookexternalhit, LINE …).
// The same names stand in public/robots.txt (test: pack_site.test.js).
const NAMES = ['GPTBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'anthropic-ai', 'CCBot', 'PerplexityBot', 'Perplexity-User', 'meta-externalagent', 'meta-externalfetcher', 'Bytespider', 'Amazonbot', 'cohere-ai', 'Diffbot', 'DeepSeekBot', 'MistralAI-User'];
const RE = new RegExp(NAMES.join('|'), 'i'), is = ua => RE.test(ua || '');
// true = answered here
const stop = (req, res, url) => { if (url === '/robots.txt' || !is(req.headers['user-agent'])) return false; res.writeHead(403, { 'Content-Type': 'text/plain' }); res.end('no AI readers'); return true; };
module.exports = { NAMES, is, stop };
