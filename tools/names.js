'use strict';
// 🔎 reads code as code (not as text): which names a file uses but nobody declares, which functions are written twice.
// Moving code between files can leave a name behind; the game then breaks only when a player taps that button. tools/names.test.js looks at all of it.
const acorn = require('acorn'), scopes = require('eslint-scope'), V = 2024;
function read(src, node) {
  const ast = acorn.parse(src, { ecmaVersion: V, sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true, locations: true, ranges: true });
  return { ast, sm: scopes.analyze(ast, { ecmaVersion: V, sourceType: 'script', nodejsScope: !!node, ignoreEval: true }) };
}
// { name: first line } of every name that is used and not declared in this text (a `typeof x` may ask for a missing name)
function free(src, node) {
  const { ast, sm } = read(src, node), asked = new Set(), out = {};
  (function walk(n) { if (!n || typeof n !== 'object') return; if (n.type === 'UnaryExpression' && n.operator === 'typeof' && n.argument.type === 'Identifier') asked.add(n.argument.start); for (const k in n) if (k !== 'loc' && k !== 'range') { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && v.type) walk(v); } })(ast);
  for (const r of sm.globalScope.through) if (!asked.has(r.identifier.start)) out[r.identifier.name] ??= r.identifier.loc.start.line;
  return out;
}
// a function written twice in one place: the later one silently wins
function twice(src, node) {
  const out = []; for (const s of read(src, node).sm.scopes) for (const v of s.variables) if (v.defs.length > 1 && v.defs.some(d => d.type === 'FunctionName')) out.push(`${v.name} (lines ${v.defs.map(d => d.name.loc.start.line).join(', ')})`);
  return out;
}
module.exports = { read, free, twice };
