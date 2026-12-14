const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const os = require('node:os')
const { spawnSync } = require('node:child_process')
const { normalize } = require('../skills/view-tree-3d/assets/view-tree-3d.js')

const child = {
  id: 'title',
  name: 'Text',
  framework: 'SwiftUI',
  frame: [25, 40, 95, 24],
  kind: 'label',
  text: '</script><script>bad()</script>',
}
const root = {
  id: 'host',
  name: 'NSHostingView',
  framework: 'AppKit',
  frame: [0, 0, 380, 300],
  children: [child],
}
test('frames stay in window coordinates and nil nodes have no surface', () => {
  const model = normalize({
    root: { ...root, children: [child, { ...child, id: 'optional', frame: null }] },
    selected: 'title',
    gap: 0,
  })
  const text = model.rows.get('title')
  assert.deepEqual(text.frame, child.frame)
  assert.equal(text.parent, 'host')
  assert.equal(text.d, 1)
  assert.equal(model.rows.get('optional').frame, null)
  assert.equal(model.camera.gap, 0)
})
test('explicit null opens the overview while an omitted selection keeps the default', () => {
  assert.equal(normalize({ root, selected: null }).selected, null)
  assert.equal(normalize({ root }).selected, root.id)
})
test('localized fields accept shared strings, translation pairs and a single fallback', () => {
  const title = { ...child, name: { zh: '标题', en: 'Title' }, text: { zh: '欢迎' }, detail: 'Shared' }
  const model = normalize({ root: { ...root, children: [title] } })
  assert.deepEqual(model.rows.get('title').name, title.name)
  for (const name of [{}, { fr: 'Titre' }, { zh: '标题', en: 0 }, { en: '   ' }, []]) {
    assert.throws(() => normalize({ root: { ...root, name } }), /Invalid name/)
  }
})
for (const [field, index] of [['frame', 0], ['focus', 1]]) {
  test(`rejects a sparse ${field} with a missing coordinate`, () => {
    const box = child.frame.slice()
    delete box[index]
    const node = { ...child, [field]: box }
    assert.throws(() => normalize({ root: { ...root, children: [node] } }), new RegExp(field + ': title'))
  })
}
test('invalid frames, references and network images fail before rendering', () => {
  for (const change of [
    { id: 'host' },
    { frame: [0, 0, -1, 20] },
    { frame: [0, 0, NaN, 20] },
    { kind: 'image', src: 'https://example.com/image.png' },
    { framework: 'other' },
    { kind: 'invalid' },
  ]) {
    assert.throws(() => normalize({ root: { ...root, children: [{ ...child, ...change }] } }), TypeError)
  }
  assert.throws(() => normalize({ root, selected: 'unknown' }), /Unknown selected/)
  assert.throws(() => normalize({ root, gap: 161 }), /Invalid gap/)
  assert.throws(
    () =>
      normalize({
        root: { ...root, children: [{ ...child, frame: null, children: [{ ...child, id: 'visible' }] }] },
      }),
    /nil branch/,
  )
})
test('embedded images reject invalid base64 lengths and padding before rendering', () => {
  const image = src => ({ root: { ...root, kind: 'image', src } })
  for (const src of [
    'data:image/png;base64,A',
    'data:image/svg+xml;base64,AAAA====',
    'data:image/webp;base64,AA=',
    'data:image/jpeg;base64,AAA==',
  ]) {
    assert.throws(() => normalize(image(src)), /embedded base64 image: host/, src)
  }
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"/>'
  for (const suffix of ['', ' ', '  ']) {
    const data = 'data:image/svg+xml;base64,' + btoa(svg + suffix)
    normalize(image(data))
    normalize(image(data.replace(/=+$/, '')))
  }
})
test('offline renderer escapes embedded data and protects an existing output', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vt3d-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const file = path.join(dir, 'test.json'),
    out = path.join(dir, 'out.html')
  fs.writeFileSync(file, JSON.stringify({ root }))
  const render = (...args) =>
    spawnSync(
      process.execPath,
      [path.resolve(__dirname, '../skills/view-tree-3d/scripts/render.mjs'), file, out, ...args],
      { encoding: 'utf8' },
    )
  assert.equal(render().status, 0)
  const source = fs.readFileSync(out, 'utf8')
  assert.match(source, /^<!doctype html>/)
  assert.match(source, /<html lang="zh">/)
  assert.match(source, /<view-tree-3d [^>]*lang="zh">/)
  assert(!source.includes(child.text))
  const encoded = source.match(/<script type="application\/json"[^>]*>(.*?)<\/script>/s)[1]
  assert.deepEqual(JSON.parse(encoded), { root })
  assert.equal(render().status, 1)
  assert.equal(render('--force', '--fragment').status, 0)
  assert.match(fs.readFileSync(out, 'utf8'), /^<view-tree-3d [^>]*lang="zh">/)
  assert.equal(render('--force', '--lang', 'en').status, 0)
  assert.match(fs.readFileSync(out, 'utf8'), /<view-tree-3d [^>]*lang="en">/)
  assert.equal(render('--fragment', '--lang=zh', '--force').status, 0)
  const fragment = fs.readFileSync(out, 'utf8')
  assert.match(fragment, /^<view-tree-3d [^>]*lang="zh">/)
  assert.equal(render('--lang', 'bogus', '--force').status, 1)
  const invalid = { ...root, kind: 'image', src: 'data:image/svg+xml;base64,AAAA====' }
  fs.writeFileSync(file, JSON.stringify({ root: invalid }))
  const rejected = render('--force')
  assert.equal(rejected.status, 1)
  assert.match(rejected.stderr, /embedded base64 image: host/)
  assert.equal(fs.readFileSync(out, 'utf8'), fragment)
})
