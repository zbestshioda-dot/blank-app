'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:fs').readFileSync(require.resolve('../public/ads.js'), 'utf8');
const handler = src.slice(src.indexOf("if ($('#lhBtn'))"), src.indexOf("if ($('#guestBtn')) $('#guestBtn').onclick"));

async function checkClose(status) {
  let dialog;
  const nodes = { '#lhBtn': {}, '#login': { appendChild(w) { dialog = w; } } };
  const document = { createElement: () => ({
    isConnected: true, fields: {}, querySelectorAll: () => [],
    querySelector() { throw Error('updated closed dialog'); },
    remove() { this.isConnected = false; dialog = null; }
  }) };
  const $ = key => {
    if (key === '#lhBox') return dialog;
    if (nodes[key]) return nodes[key];
    return dialog.fields[key] ??= { value: '' };
  };
  const fetch = async () => {
    if (!status) throw Error('offline');
    return { ok: status === 200, json: async () => ({ err: 'old error' }) };
  };
  vm.runInNewContext(handler, { $, document, fetch, DEVID: 'mock' });
  $('#lhBtn').onclick();
  const pending = $('#lhGo').onclick();
  $('#lhX').onclick();
  $('#lhBtn').onclick();
  $('#lhErr').textContent = 'new dialog';
  await pending;
  assert.equal($('#lhErr').textContent, 'new dialog');
}
Promise.all([200, 400, 0].map(checkClose)).then(() => console.log('ok   closed help dialog ignores delayed responses'));
