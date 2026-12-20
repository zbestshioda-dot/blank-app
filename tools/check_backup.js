'use strict';
const fs = require('node:fs');

// Match server/store.js JSON semantics, including escaped lone UTF-16 surrogates.
// Never log parse errors: Node can include fragments of the private save.
function checkBackup(bytes) {
  const rows = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes));
  if (!Array.isArray(rows)) throw Error('Expected an array');
  let players = 0, meta = 0, total = 0;
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw Error('Invalid record');
    if (row.login === '__meta') { meta++; continue; }
    if (!row.name) continue;
    if (typeof row.name !== 'string') throw Error('Invalid player name');
    const cash = row.money ?? 0, bank = row.bank ?? 0;
    if (!Number.isFinite(cash) || !Number.isFinite(bank)) throw Error('Invalid balance');
    total += cash + bank;
    players++;
  }
  if (players <= 100 || meta !== 1 || !Number.isFinite(total)) throw Error('Incomplete town');
  return { players, meta, money: Math.floor(total) };
}
module.exports = checkBackup;
if (require.main === module) {
  try {
    const { players, meta, money } = checkBackup(fs.readFileSync(process.argv[2]));
    console.log(`players: ${players} · town record: ${meta} · money in town: ${money}`);
  } catch {
    console.error('::error::Save validation failed. Check UTF-8, JSON, player count (>100), town record and balances.');
    process.exitCode = 1;
  }
}
