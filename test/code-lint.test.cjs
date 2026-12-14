const assert = require('node:assert/strict')
const path = require('node:path')
const test = require('node:test')
const { ESLint } = require('eslint')

const lint = new ESLint({ cwd: path.resolve(__dirname, '..') })

async function violations(code, filePath = 'src/probe.mjs') {
  const [result] = await lint.lintText(code, { filePath })
  assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages))
  return result.messages.map(message => {
    assert.equal(message.severity, 2, message.message)
    return message.ruleId
  })
}

test('file limit counts code lines, including in examples, tests and skill scripts', async () => {
  const code = 'Math.random()\n'.repeat(300)
  assert.deepEqual(await violations(code + '// comment\n\n'), [])
  for (const file of [
    'src/probe.mjs', 'examples/probe.js', 'test/probe.cjs', 'scripts/probe.mjs',
    'skills/view-tree-3d/scripts/probe.mjs', '.agents/skills/probe/scripts/probe.cjs',
  ]) {
    assert.deepEqual(await violations(code + 'Math.random()', file), ['max-lines'])
  }
})

test('function limit covers declarations and immediately invoked functions', async () => {
  const body = '\n// comment\n\n' + '  Math.random()\n'.repeat(58)
  assert.deepEqual(await violations('export function run() {' + body + '}'), [])
  for (const code of [
    'export function run() {' + body + '  Math.random()\n}',
    '(() => {' + body + '  Math.random()\n})()',
  ]) {
    assert.deepEqual(await violations(code), ['max-lines-per-function'])
  }
})

test('complexity counts the entry path and each branch', async () => {
  const choose = count => [
    'export function choose(x) {',
    ...Array.from({ length: count }, (_, i) => '  if (x === ' + i + ') return true'),
    '  return false',
    '}',
  ].join('\n')
  assert.deepEqual(await violations(choose(11)), [])
  assert.deepEqual(await violations(choose(12)), ['complexity'])
})

test('deep nesting, large signatures and common mistakes are errors', async () => {
  const cases = [
    ['if (1) { if (2) { if (3) { if (4) { if (5) { Math.random() } } } } }', 'max-depth'],
    ['export function sum(a,b,c,d,e,f) { return a+b+c+d+e+f }', 'max-params'],
    ['missing()', 'no-undef'],
    ['const unused = 1', 'no-unused-vars'],
    ['export const equal = (a, b) => a == b', 'eqeqeq'],
    ['eval("1")', 'no-eval'],
    ['export function f() { return 1; return 2 }', 'no-unreachable'],
  ]
  for (const [code, rule] of cases) assert.ok((await violations(code)).includes(rule), rule)
})
