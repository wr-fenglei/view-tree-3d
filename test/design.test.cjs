const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { createContext, runInContext } = require('node:vm')
const { lintDesign, lintSource } = require('../scripts/lint-design.cjs')
const { design, normalize } = require('../skills/view-tree-3d/assets/view-tree-3d.js')
const source = readFileSync(require.resolve('../src/model.mjs'), 'utf8')

test('the shipped tokens and component satisfy design lint', () => {
  assert.deepEqual(lintDesign(design), [])
  assert.deepEqual(lintSource(source), [])
  const tokens = readFileSync(require.resolve('../src/design.mjs'), 'utf8')
  assert.deepEqual(lintSource(tokens, 'src/design.mjs'), [])
})

test('lint accepts paired extensions and checks new surfaces, kinds and both themes', () => {
  const next = structuredClone(design)
  next.faces.sheet = { surface: 'sheet', step: 0.55, radius: 4 }
  next.frameworks.AppKit.surfaces.sheet = ['#eef5fe', '#192433']
  next.frameworks.SwiftUI.surfaces.sheet = ['#fff4ec', '#264b48']
  assert.deepEqual(lintDesign(next), [])
  delete next.frameworks.SwiftUI.surfaces.sheet
  assert(lintDesign(next).some((i) => i.rule === 'theme/pair' && i.token === 'frameworks.SwiftUI.surfaces.sheet'))
})

for (const token of ['ui', 'frameworks', 'faces', 'bridges', 'shadow', 'stroke']) {
  test('lint reports the exact path of an invalid ' + token + ' group', () => {
    for (const value of [null, [], 42, undefined]) {
      const issues = lintDesign({ ...design, [token]: value })
      assert.deepEqual(issues.map(i => [i.rule, i.token]), [['tokens/shape', token]])
      assert.match(issues[0].message, /object/i)
    }
  })
}

test('lint reports malformed design roots and all invalid groups together', () => {
  assert.deepEqual(lintDesign(null).map(i => i.token), ['design'])
  const issues = lintDesign({ ...design, ui: null, stroke: null })
  assert.deepEqual(issues.map(i => i.token), ['ui', 'stroke'])
})

test('lint identifies regressions by rule and token path', () => {
  for (const [rule, key, value, token = key] of [
    ['framework/tint', 'frameworks.SwiftUI.surfaces.inset.0', '#ffffff', 'frameworks.SwiftUI.surfaces.inset.light'],
    ['framework/tint', 'frameworks.SwiftUI.surfaces.inset.1', '#3c2d22', 'frameworks.SwiftUI.surfaces.inset.dark'],
    ['surface/quiet', 'frameworks.SwiftUI.surfaces.content.1', '#b0f8ef', 'frameworks.SwiftUI.surfaces.content.dark'],
    ['shadow/night', 'frameworks.AppKit.haze.1', '#40608a', 'frameworks.AppKit.haze.dark'],
    ['surface/quiet', 'frameworks.AppKit.surfaces.layout.0', '#2865d6', 'frameworks.AppKit.surfaces.layout.light'],
    ['surface/levels', 'frameworks.SwiftUI.surfaces.content.0', '#fffaf5', 'frameworks.SwiftUI.surfaces.content.light'],
    ['surface/hierarchy', 'frameworks.AppKit.surfaces.inset.1', '#19202a', 'frameworks.AppKit.surfaces.inset.dark'],
    ['text/contrast', 'ui.ink.1', '#14151c', 'ui.paper.dark'],
    ['text/contrast', 'ui.label.1', '#666666', 'frameworks.SwiftUI.surfaces.content.dark'],
    ['depth/boundary', 'frameworks.SwiftUI.boundary', 0.5],
    ['depth/step', 'faces.panel.step', NaN],
    ['surface/role', 'faces.paper.surface', null],
    ['surface/role', 'faces.image.surface', 'layout'],
    ['tokens/unknown', 'faces.panel.fill', '#fefefe'],
    ['shadow/group', 'shadow.soft.groupOpacity', 0.02],
    ['shadow/soft', 'shadow.haze.opacity', 0.8, 'shadow.haze'],
    ['trail/outline', 'stroke.selected.fill', 'layout', 'stroke.selected'],
    ['trail/violet', 'ui.trail.0', '#fa8838', 'ui.trail.light'],
    ['trail/orchid', 'ui.trail.1', '#ffdb78', 'ui.trail.dark'],
    ['trail/contrast', 'ui.trail.1', '#7a3d85', 'ui.trail.dark'],
    ['trail/order', 'stroke.parent.opacity', 0.32, 'stroke'],
    ['trail/halo', 'stroke.halo.1.1', 0.8, 'stroke.halo'],
  ]) {
    const copy = structuredClone(design)
    const keys = key.split('.')
    const field = keys.pop()
    keys.reduce((obj, name) => obj[name], copy)[field] = value
    const issues = lintDesign(copy)
    assert(issues.some((i) => i.rule === rule && i.token === token), key + ' should trigger ' + rule + ' at ' + token)
  }
  for (const raw of ['#fff', 'rgb(1 2 3)', 'oklch(88% 0.1 23)']) {
    const [issue] = lintSource(source + '\nconst bypass = "' + raw + '"')
    assert.equal(issue.rule, 'tokens/no-raw-color')
    assert.match(issue.token, /^line \d+$/)
  }
})

test('the approved three groups survive arbitrary renaming, nil branches and selection', () => {
  const el = {}
  const context = createContext({
    btoa,
    document: { querySelector: () => el },
  })
  for (const file of ['../examples/landscape.js', '../examples/reader.js']) {
    const filename = require.resolve(file)
    runInContext(readFileSync(filename, 'utf8'), context, { filename })
  }
  const sample = structuredClone(el.data)
  const ids = new Map()
  function rename(n) {
    const id = 'node-' + ids.size
    ids.set(n.id, id)
    n.id = n.name = id
    n.children?.forEach(rename)
  }
  rename(sample.root)
  const { rows } = normalize({ ...sample, selected: null })
  const get = (key) => rows.get(ids.get(key))
  const path = ['win', 'host', 'root', 'v', 'trim', 'bridge', 'scroll', 'clip', 'img']
  assert.deepEqual(path.map((k) => get(k).layer.depth), [0, 0.43, 2.68, 3.17, 3.69, 4.16, 6.5, 7, 8])
  assert.deepEqual(path.filter((k) => get(k).layer.groupStart), ['win', 'root', 'scroll'])
  assert.deepEqual(path.map((k) => get(k).layer.surface), [
    'shell', 'layout', 'shell', 'layout', 'inset', 'content', 'inset', 'content', null,
  ])
  assert.equal(get('notice').layer, null)
  assert.equal(get('h').layer.shadow, false)
  assert.equal(get('h').layer.depth, get('trim').layer.depth)
  assert.equal(get('sx').layer.depth, get('clip').layer.depth)
  assert.deepEqual(normalize({ ...sample, selected: ids.get('trim'), gap: 0 }).rows, rows)
})

test('depth uses each parent edge and a single scale, including repeated crossings and unequal branches', () => {
  const node = (id, framework, ...children) =>
    ({ id, name: id, framework, children, frame: [0, 0, 180, 120] })
  const a = 'AppKit', s = 'SwiftUI'
  const root = node('r', s, node('local', s, { ...node('absent', a), frame: null }),
    node('cross', a, node('again', s, node('back', a, node('end', a)))))
  const { rows } = normalize({ root })
  const z = (id) => rows.get(id).layer.depth
  assert.equal(rows.get('local').layer.surface, 'layout')
  assert.equal(rows.get('cross').d, rows.get('local').d)
  assert(z('cross') > 2 * z('local'))
  assert(z('cross') < z('again') && z('again') < z('back') && z('back') < z('end'))
  assert(Math.abs(z('end') - 4) < 1e-9)
  assert.equal(normalize({ root: node('only', a) }).rows.get('only').layer.depth, 0)
})
