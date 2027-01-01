'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ACQ = require('../server/acquisition');
const block = (file, start, end) => {
  const s = fs.readFileSync(require.resolve('../public/' + file), 'utf8');
  const i = s.indexOf(start), j = s.indexOf(end, i + 1);
  assert(i >= 0 && j > i);
  return s.slice(i, j);
};
const src = [
  block('game', 'const campaignChannels', 'const COLORS'),
  block('goddata', 'function campaignUrl(', 'const gdBaht'),
  'const UNZ = 1;\n' + block('network', 'function sendLogin()', '\n'),
  'this.channels = campaignChannels; this.link = inviteLink;',
].join('\n');
function browser(query, blocked = false, sessionStorage, hash) {
  const origin = 'https://example.test', sent = [];
  const ctx = { URL, URLSearchParams, sent, me: {}, creds: { quick: 1 }, DEVID: 'mock',
    sessionStorage, location: { origin, hash, search: query, href: origin + '/' + query + '#start' },
    history: { replaceState: (s, title, url) => { ctx.clean = url; } },
    window: { LT_LANG: 'th' }, B: label => label, esc: String, send: m => sent.push(m) };
  if (!blocked) ctx.localStorage = { getItem: () => null, removeItem() {}, setItem() {} };
  vm.runInNewContext(src, ctx);
  return ctx;
}
const ctx = browser('?ref=ab23cd&paid=5432&utm_source=facebook');
assert.equal(ctx.clean, '/?paid=5432&utm_source=facebook#start');
ctx.sendLogin();
assert.equal(ctx.sent[0].source, 'invite');
ctx.applyInvite({ canUse: 1 });
ctx.applyInvite({ canUse: 1 });
assert.equal(ctx.sent.length, 2);
assert.equal(ctx.sent[1].code, 'AB23CD');
assert.equal(ctx.link('AB23CD'), 'https://example.test/?ref=AB23CD');
const tab = new Map();
const store = { getItem: k => tab.get(k), setItem: (k,v) => tab.set(k,v), removeItem: k => tab.delete(k) };
browser('?utm_source=youtube&utm_medium=paid&extra=ignored', false, store);
assert(!tab.get('ltSignupTag').includes('ignored'));
const back = browser('', false, store, '#gcred=mock');
back.sendLogin();
assert.equal(back.sent[0].source, 'youtube_paid');
assert.equal(tab.size, 0);
const denied = browser('?ref=ab23cd');
denied.applyInvite({ canUse: 0 });
denied.applyInvite({ canUse: 1 });
assert.equal(denied.sent.length, 0);
const blocked = browser('?ref=ab23cd', true);
blocked.applyInvite({ canUse: 1 });
assert.equal(blocked.sent.length, 1);
assert.deepEqual([...ctx.channels], ACQ.channels);
for (const key of ACQ.channels) for (const paid of [false, true]) {
  const url = new URL(ctx.campaignUrl(key, paid));
  const signup = browser(url.search);
  signup.sendLogin();
  assert.equal(ACQ.source(signup.sent[0].source), key + (paid ? '_paid' : ''));
}
assert.equal(ctx.signupLink('?utm_source=somebody%40example.com').source, 'unknown');
assert.equal(ACQ.source(['facebook']), 'unknown');
assert.equal(ACQ.source('legacy'), 'unknown');
const players = [
  { login: 'Alpha', created: 10, seen: [10,11,17], nb: { source: 'line' }, refBy: 'test' },
  { login: 'beta', created: 13, seen: [13,20], nb: { source: 'line' } },
  { login: 'new', created: 19, seen: [19,20], nb: { source: 'line' } },
  { login: 'old', created: 9, seen: [9,17] },
  { login: 'outside', created: -10, nb: { source: 'line' } }
];
const order = (paidT, st = 'paid', l = 'alpha') => ({ paidT, st, l, thb: 99, to: 'old' });
const rows = ACQ.report(players, [order(10), order(16), order(17), order(9), order(13,'void'),
  order(14,'new'), order(19,'paid','new'), order(18,'paid','absent')], x => x, 20);
assert.deepEqual(rows[0], { key: 'line', n: 3, referred: 1, d1: 1, n1: 2, d7: 1, n7: 1,
  eligible: 2, payers: 1, thb: 198 });
assert.equal(rows.length, 2);
assert.equal(rows[1].key, 'legacy');
assert.equal(rows[1].thb, 0);
assert.equal(rows[1].d7, 0);
assert.doesNotMatch(JSON.stringify(rows), /alpha|beta|test/i);
assert.match(ctx.acquisitionHtml(rows), /฿198/);
ctx.window.LT_LANG = 'en';
assert.match(ctx.acquisitionHtml(rows), /First week payers 1\/2/);
console.log('ok   campaign links, one referral attempt, mature cohorts, first-week buyers and private aggregates');
const copy = block('loginevent', '  async copyCampaign(', '  openInvite()');
vm.runInNewContext('this.copy = ({' + copy + '}).copyCampaign', ctx);
(async () => {
  const copied = [];
  ctx.navigator = { clipboard: { writeText: async url => copied.push(url) } };
  ctx.toast = () => {};
  await ctx.copy({ key: 'line' });
  assert.equal(copied.length, 0);
  ctx.me.admin = true;
  await ctx.copy({ key: 'facebook', paid: true });
  assert.equal(copied[0], 'https://example.test/?utm_source=facebook&utm_medium=paid');
  ctx.navigator = {};
  ctx.window.prompt = (_, url) => copied.push(url);
  await ctx.copy({ key: 'line', paid: false });
  assert.equal(copied[1], 'https://example.test/?utm_source=line&utm_medium=organic');
  await ctx.copy({ key: 'line' }, {querySelector: () => ({value:'home'})});
  assert.equal(copied[2], 'https://example.test/?utm_source=line&utm_medium=organic&utm_content=home');
  console.log('ok   admin copy and manual fallback');
})().catch(e => { console.error(e); process.exitCode = 1; });
for (const clip of ['fish','home','chef']) {
  const url = new URL(ctx.campaignUrl('tiktok',true,clip));
  browser(url.search,false,store);
  const redirect = browser('',false,store,'#gcred=mock');
  redirect.sendLogin();
  assert.equal(ACQ.clip(redirect.sent[0].source,redirect.sent[0].clip),clip);
}
assert.equal(ACQ.clip('invite','fish'),undefined);
assert.equal(ACQ.clip('facebook','unlisted'),undefined);
const tagged = players.map((a,i)=>({...a,nb:{...a.nb,clip:['fish','chef','fish'][i]}}));
const clips = ACQ.report(tagged,[order(10)],x=>x,20,true);
assert.deepEqual(clips.map(r=>[r.clip,r.n,r.n7,r.d7,r.thb]),[['fish',2,1,1,99],['chef',1,0,0,0]]);
assert.match(ctx.acquisitionHtml(rows,clips),/LINE · First catch/);
