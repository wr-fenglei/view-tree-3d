const assert = require('node:assert/strict')
const { readdirSync } = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const { ESLint } = require('eslint')

const entry = require.resolve('../skills/view-tree-3d/assets/view-tree-3d.js')
const assets = path.dirname(entry)
const { design, normalize, parts } = require(entry)

test('CommonJS exposes the model, design and complete ordered script list', () => {
  const root = { id: 'win', name: 'NSWindow', framework: 'AppKit', frame: [0, 0, 300, 200] }
  assert.equal(normalize({ root }).selected, root.id)
  assert.ok(design.frameworks[root.framework])
  assert.ok(Array.isArray(parts))
  assert.equal(parts.at(-1), 'parts/index.js')
  const scripts = readdirSync(path.join(assets, 'parts')).filter(name => name.endsWith('.js'))
  assert.deepEqual([...parts].sort(), scripts.map(name => 'parts/' + name).sort())
})

test('ESLint checks the loader and every distributed part with the source limits', async () => {
  const lint = new ESLint({ cwd: path.resolve(__dirname, '..') })
  const files = [entry, ...parts.map(name => path.join(assets, name))]
  // Each limit is exceeded by one: 61 lines in the IIFE, 13 paths, 301 lines total.
  const probe = '(() => {\n' + '  if (Math.random()) Math.random()\n'.repeat(12)
    + '  Math.random()\n'.repeat(47) + '})()\n' + 'Math.random()\n'.repeat(240)
  for (const filePath of files) {
    assert.equal(await lint.isPathIgnored(filePath), false, filePath)
    const [result] = await lint.lintText(probe, { filePath })
    const errors = result.messages.filter(message => message.severity === 2)
    assert.deepEqual(errors.map(message => message.ruleId).sort(),
      ['complexity', 'max-lines', 'max-lines-per-function'], filePath)
  }
})
