// Read-only JS extraction. Install acorn@8 locally or in the Cloud tools folder.
const fs = require('node:fs')
const acorn = require(require.resolve('acorn', {paths: [__dirname + '/token', __dirname, '/workspace/.tools/token-js']}))
const [, , file, name] = process.argv
if (!name) throw Error('Usage: node tools/function.cjs file.js name')
const src = fs.readFileSync(file, 'utf8')
const tree = acorn.parse(src, {ecmaVersion:'latest', sourceType:'module', allowHashBang:true})
const matches = []
function visit(n) {
  if (!n || !n.type) return
  if (n.type === 'FunctionDeclaration' && n.id?.name === name) matches.push(n)
  if (n.type === 'VariableDeclarator' && n.id.name === name &&
      ['FunctionExpression','ArrowFunctionExpression'].includes(n.init?.type)) matches.push(n)
  for (const child of Object.values(n)) {
    if (Array.isArray(child)) child.forEach(visit)
    else if (child?.type) visit(child)
  }
}
visit(tree)
if (matches.length !== 1) throw Error('Expected one match, found ' + matches.length + '. Use rg for context.')
console.log(src.slice(matches[0].start, matches[0].end))
