const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const { evidenceRoot, retainLatest } = require('../.agents/skills/verify-view-tree-3d/scripts/retention.cjs')

function workspace(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'view-tree-retention-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  return root
}

function writeReport(dir, finished, extra = {}) {
  const file = path.join(dir, 'evidence.json')
  const mode = path.basename(dir).split('-')[0]
  fs.writeFileSync(file, JSON.stringify({ mode, steps: [], commands: [], passed: true, closed: true, ...extra }))
  fs.utimesSync(file, finished, finished)
}

function run(root, mode, start, finished, extra) {
  const dir = fs.mkdtempSync(path.join(evidenceRoot(root), mode + '-' + start + '-'))
  writeReport(dir, finished, extra)
  return dir
}

test('a failed run replaces older evidence across modes, including legacy rotation logs', t => {
  const root = workspace(t)
  const old = run(root, 'all', 1797259606897, 100)
  for (const name of ['01-selection-start.png', '01-selection-start.aria.yml', 'trace.zip', 'rotation.json', '.DS_Store'])
    fs.writeFileSync(path.join(old, name), 'sample')
  const latest = run(root, 'camera', 1797259606898, 200, { passed: false, failure: 'WebKit failed' })
  retainLatest(root)
  assert.deepEqual(fs.readdirSync(evidenceRoot(root)), [path.basename(latest)])
  const next = run(root, 'language', 1797259606899, 300)
  retainLatest(root)
  assert.deepEqual(fs.readdirSync(evidenceRoot(root)), [path.basename(next)])
})

test('overlapping runs are pruned by completion time, leaving live reports intact', t => {
  const root = workspace(t)
  const slow = run(root, 'all', 1797259606897, 100, { passed: false, closed: false })
  const fast = run(root, 'selection', 1797259606898, 200)
  retainLatest(root)
  assert(fs.existsSync(slow))
  assert(fs.existsSync(fast))
  writeReport(slow, 300)
  retainLatest(root)
  retainLatest(root)
  assert.deepEqual(fs.readdirSync(evidenceRoot(root)), [path.basename(slow)])
})

test('unrelated files, partial writes and symlinks are preserved', t => {
  const root = workspace(t)
  const parent = evidenceRoot(root)
  const notes = run(root, 'all', 1797259606897, 100)
  fs.writeFileSync(path.join(notes, 'notes.txt'), 'keep')
  const broken = run(root, 'export', 1797259606898, 100)
  fs.writeFileSync(path.join(broken, 'evidence.json'), '{')
  const other = run(root, 'other', 1797259606899, 100)
  const linked = run(root, 'all', 1797259606900, 100)
  fs.symlinkSync(path.join(other, 'evidence.json'), path.join(linked, 'trace.zip'))
  const target = path.join(root, 'all-1797259606901-abcdef')
  fs.mkdirSync(target)
  writeReport(target, 100)
  fs.symlinkSync(target, path.join(parent, path.basename(target)))
  run(root, 'visibility', 1797259606902, 200)
  const before = fs.readdirSync(parent)
  retainLatest(root)
  assert.deepEqual(fs.readdirSync(parent), before)
  for (const dir of [notes, broken, other, linked, target]) assert(fs.existsSync(path.join(dir, 'evidence.json')))
})

test('refuse to create or clean reports through a linked result root', t => {
  const root = workspace(t)
  const target = workspace(t)
  fs.symlinkSync(target, path.join(root, 'test-results'))
  assert.throws(() => evidenceRoot(root), /real evidence directory/)
  assert.throws(() => retainLatest(root), /real evidence directory/)
  assert.deepEqual(fs.readdirSync(target), [])
})
