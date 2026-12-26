'use strict';
// 📮 a chat line typed while the connection is down waits, goes out once on coming back, and an old one returns to the box (the real functions of chatbox.js, a made-up connection)
const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../public/chatbox.js'), 'utf8'), a = src.indexOf('// 📮 a chat line'), b = src.indexOf('setInterval(choSend'); assert(a > 0 && b > a);
const sent = [], said = [], box = { cbIn: { value: '' }, chatIn: null }; let t = 1e6;
const X = { ws: { readyState: 3, send: s => sent.push(JSON.parse(s)) }, G: {}, me: {}, $: q => box[q.slice(1)], toast: s => said.push(s), paintChatBox() { }, crLive() { }, Date: { now: () => t }, Math, JSON };
vm.createContext(X); vm.runInContext(src.slice(a, b) + ';this.S = chatSay; this.N = choSend; this.K = choGot; this.Q = CHOUT;', X);
X.S({ t: 'chat', text: 'hello', ch: 'world' }); assert.strictEqual(sent.length, 0); assert.strictEqual(said.length, 1, 'the player is told'); assert.strictEqual(X.Q.length, 1);
X.ws.readyState = 1; X.N(1); assert.strictEqual(sent.length, 1); assert.strictEqual(sent[0].text, 'hello'); t += 3000; X.N(); assert.strictEqual(sent.length, 1, 'waits for the answer first');
t += 4000; X.N(); assert.strictEqual(sent.length, 2, 'no answer: once more'); assert.strictEqual(sent[1].cid, sent[0].cid, 'with the same number: the server says it once');
X.K(sent[0].cid); assert.strictEqual(X.Q.length, 0); t += 9000; X.N(); assert.strictEqual(sent.length, 2);
X.ws.readyState = 3; X.S({ t: 'chat', text: 'late', ch: 'near' }); t += 121e3; X.N(); assert.strictEqual(box.cbIn.value, 'late', 'too old: back in the box'); assert.strictEqual(X.Q.length, 0);
console.log('ok   chat lines are never lost');
