'use strict';
// 📨 the commands of server/cmd_*.js and the buildings of server/act_*.js: what they take from index.js is really given, values index.js replaces are never copied,
// and every message the page sends has somebody who answers it
const A = require('assert'), fs = require('fs'), rd = f => fs.readFileSync(__dirname + '/' + f, 'utf8'), N = require('../tools/names'), { GROUPS } = require('./cmd');
const walk = (n, f) => { if (!n || typeof n !== 'object') return; f(n); for (const k in n) if (k !== 'loc' && k !== 'range') { const v = n[k]; if (Array.isArray(v)) v.forEach(x => walk(x, f)); else if (v && v.type) walk(v, f); } };
const { ast, sm } = N.read(rd('index.js'), 1), mod = sm.scopes.find(s => s.type === 'function' && s.block === ast), lets = new Set(mod.variables.filter(v => v.references.some(r => r.isWrite() && !r.init)).map(v => v.name));
let list; walk(ast, n => { if (n.type === 'VariableDeclarator' && n.id.name === 'TOWN') list = n.init.properties; });
const plain = new Set(list.filter(p => p.kind === 'init').map(p => p.key.name)), get = new Set(list.filter(p => p.kind === 'get').map(p => p.key.name)), set = new Set(list.filter(p => p.kind === 'set').map(p => p.key.name)), used = new Set(), cmds = new Set(), acts = new Set(), AG = require('./act').GROUPS;
for (const n of plain) A(!lets.has(n), `index.js replaces "${n}" (let): give it to the commands as get ${n}() { return ${n}; }`);
for (const [k, G] of [['cmd', GROUPS], ['act', AG]]) A.deepEqual(fs.readdirSync(__dirname).filter(f => f.startsWith(k + '_') && !f.endsWith('.test.js')).map(f => f.slice(4, -3)).sort(), [...G].sort(), `${k}.js reads every ${k}_ file`);
for (const g of [...GROUPS.map(g => 'cmd_' + g), ...AG.map(g => 'act_' + g)]) {
  const a = N.read(rd(g + '.js'), 1).ast, fn = a.body.find(n => n.type === 'ExpressionStatement' && n.expression.type === 'AssignmentExpression').expression.right;
  walk(fn, n => {
    if (n.type === 'VariableDeclarator' && n.init?.name === 'town') for (const p of n.id.properties) { used.add(p.key.name); A(plain.has(p.key.name), `${g}.js takes "${p.key.name}" out of town: ${get.has(p.key.name) ? 'index.js replaces it, write town.' + p.key.name : 'it is not in the list at the end of index.js'}`); }
    if (n.type === 'MemberExpression' && n.object.name === 'town') { used.add(n.property.name); A(plain.has(n.property.name) || get.has(n.property.name), `${g}.js: town.${n.property.name} is not in the list at the end of index.js`); }
    if (n.type === 'AssignmentExpression' && n.left.object?.name === 'town') A(set.has(n.left.property.name), `${g}.js writes town.${n.left.property.name}: it needs a set in the list`);
  });
  for (const p of fn.body.body.at(-1).argument.properties) { const k = p.key.name ?? p.key.value; for (const n of k.split(' ')) { const to = g.startsWith('act_') ? acts : cmds; A(!to.has(n), `"${n}" twice`); to.add(n); } }
}
A.deepEqual([...plain, ...get].filter(n => !used.has(n)), [], 'given but used by no command: take it off the list in index.js');
// the glue: an unknown name stops the start, a get / set pair reaches the real value
let v = 1; const town = new Proxy({}, { has: () => true, get: () => () => 0 }); A(town);
A.throws(() => require('./cmd')({}), /is not in the list/);
const all = require('./cmd')(Object.fromEntries([...plain, ...get].map(k => [k, () => 0]))); A.equal(all.size, cmds.size); A(!all.has('constructor'));
A.throws(() => require('./act')({}), /is not in the list/);
const press = require('./act')(Object.fromEntries([...plain, ...get].map(k => [k, () => 0]))); A.equal(press.size, acts.size); for (const n of acts) A(/^\w+\.\w+$/.test(n), n);
// what act() hands over is all a building asks for
A(/const f = ACTS\.get\(key\);.*\n  return f && f\(a, m, s, \{ key, wb \}\);\n\}/.test(rd('index.js')));
for (const g of AG) for (const p of rd(`act_${g}.js`).matchAll(/^    '[\w. ]+': \((.*?)\) => /gm)) A(/^a, m, s(, \{ (key|wb|key, wb) \})?$/.test(p[1]), `act_${g}.js: ${p[0]}`);
// every { t: 'name' } of the page is answered
const stay = new Set(); walk(ast, n => { if (n.type === 'FunctionDeclaration' && n.id.name === 'onMessage0') walk(n, x => { if (x.type === 'SwitchCase') stay.add(x.test.value); if (x.type === 'BinaryExpression' && x.left.object?.name === 'm' && x.left.property?.name === 't') stay.add(x.right.value); }); });
const page = new Set(); walk(N.read(require('../tools/client_src').src()).ast, n => { if (n.type === 'CallExpression' && n.callee.name === 'send' && n.arguments[0]?.type === 'ObjectExpression') for (const p of n.arguments[0].properties) if (p.key?.name === 't' && typeof p.value.value === 'string') page.add(p.value.value); });
A(page.size > 100); A.deepEqual([...page].filter(t => !cmds.has(t) && !stay.has(t)), [], 'the page sends it, nobody answers');
console.log(`ok   ${cmds.size} commands in ${GROUPS.length} files, ${acts.size} building actions in ${AG.length} files, ${page.size} messages of the page answered`);
