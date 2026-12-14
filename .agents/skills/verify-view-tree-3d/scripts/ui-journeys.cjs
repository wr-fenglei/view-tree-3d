// Public UI paths shared by focused verification and full runs.
const assert = require('node:assert/strict')

async function selection({ demo, act, tree, image, pad, control }) {
  const baseline = await demo('selection-start')
  const select = async (name, click, selected, trail) => {
    const after = await act(name, click)
    assert.deepEqual(after.state, { ...baseline.state, selected })
    assert.equal(after.active, selected)
    assert.deepEqual(after.trail, trail)
    assert.deepEqual(after.fills, baseline.fills)
    assert.deepEqual(after.transforms, baseline.transforms)
    return after
  }
  const path = ['win', 'host', 'root', 'v', 'trim']
  const trim = await select('tree-trim', () => tree('trim').click(), 'trim', path)
  assert.match(trim.detail, /clipShape/)
  await select('canvas-image', () => image.click(), 'img', [...path, 'bridge', 'scroll', 'clip', 'img'])
  await select('canvas-blank', () => pad.click({ position: { x: 12, y: 12 } }), null, [])
  assert.equal(await control('[data-trail], [data-glow], [data-branch]:visible').count(), 0)
}

async function visibility({ demo, act, eye, control }) {
  const start = await demo('visibility-start')
  const toggle = (id, action) => act(action, () => eye(id).click())
  const leaf = await toggle('img', 'hide-image')
  assert(!('img' in leaf.depths))
  const branch = await toggle('bridge', 'hide-bridge')
  const hidden = ['bridge', 'scroll', 'clip', 'img', 'sx', 'sy']
  assert.deepEqual(branch.transforms, Object.fromEntries(
    Object.entries(start.transforms).filter(([key]) => !hidden.includes(key))))
  assert(await eye('img').isDisabled())
  const restored = await toggle('bridge', 'show-bridge')
  assert.deepEqual(restored.transforms, leaf.transforms)
  assert.deepEqual(restored.state.hidden, ['img'])
  await toggle('img', 'show-image')
  const empty = await toggle('win', 'hide-window')
  assert.deepEqual(empty.depths, {})
  assert.match(await control('#ri-stack').innerText(), /所有视图均已隐藏/)
  const end = await toggle('win', 'show-window')
  assert.deepEqual(end.transforms, start.transforms)
  assert.deepEqual(end.state, start.state)
}

async function adjustLayers({ act, control }, start) {
  const adjusted = await act('gap-right', () => control('#ri-gap').press('ArrowRight'))
  assert.deepEqual(adjusted.state, { ...start.state, gap: 94 })
  assert.equal(await control('#ri-gap-read').innerText(), '94 pt')
  for (const [id, z] of Object.entries(start.depths))
    assert(Math.abs(adjusted.depths[id] - z * 94 / 93) < 1e-7, id)
  const layers = () => control('#ri-expand').click()
  const flat = await act('layers-off', layers)
  assert(Object.values(flat.depths).every((z) => z === 0))
  const split = await act('layers-on', layers)
  assert.deepEqual(split.transforms, adjusted.transforms)
  const pose = () => control('#ri-front').click()
  const front = await act('front', pose)
  assert.deepEqual(front.state, { ...adjusted.state, yaw: 0, pitch: 0 })
  const angled = await act('angled', pose)
  assert.deepEqual(angled.state, { ...adjusted.state, yaw: 27, pitch: -9 })
  return angled
}

async function moveCamera({ act, page, pad }, angled) {
  const box = await pad.boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  async function drag(button = 'left') {
    await page.mouse.move(x, y)
    await page.mouse.down({ button })
    await page.mouse.move(x + 32, y - 20, { steps: 6 })
    await page.mouse.up({ button })
  }
  let prev = await act('rotate', () => drag())
  assert.notEqual(prev.state.yaw, angled.state.yaw)
  assert.equal(prev.state.zoom, angled.state.zoom)
  const pan = async (name, input) => {
    const moved = await act(name, input)
    assert.notDeepEqual(moved.state.pan, prev.state.pan)
    assert.deepEqual(moved.state, { ...prev.state, pan: moved.state.pan })
    assert.notDeepEqual(moved.transforms, prev.transforms)
    prev = moved
  }
  await pan('shift-pan', async () => {
    await page.keyboard.down('Shift')
    try { await drag() } finally { await page.keyboard.up('Shift') }
  })
  await pan('middle-pan', () => drag('middle'))
  await pan('wheel-pan', () => page.mouse.wheel(12, -20))
  const zoomed = await act('ctrl-wheel', async () => {
    await page.keyboard.down('Control')
    try { await page.mouse.wheel(0, -30) } finally { await page.keyboard.up('Control') }
  })
  assert(zoomed.state.zoom > prev.state.zoom)
}

async function camera(app) {
  const { demo, act, tree, image } = app
  const start = await demo('camera-start')
  const angled = await adjustLayers(app, start)
  await moveCamera(app, angled)
  await demo('camera-new-page')
  // Wait for the final camera event after the initial click selection(s).
  const focused = await act('double-canvas', () => image.dblclick(), 'img')
  assert.equal(focused.state.pivot, 'img')
  assert.equal(focused.state.yaw, 0)
  assert(focused.state.zoom > start.state.zoom)
  const detail = await act('double-tree', () => tree('fit').dblclick(), 'fit')
  assert.equal(detail.state.pivot, 'fit')
  assert(detail.state.zoom >= 200)
}

async function language({ demo, act, control, tree, eye }) {
  await demo('language-start')
  const before = await act('hide-toolbar', () => eye('h').click())
  const toggle = () => control('#ri-language').click()
  const en = await act('switch-en', toggle)
  assert.deepEqual(en.state, { ...before.state, lang: 'en' })
  assert.deepEqual(en.transforms, before.transforms)
  assert.equal(await eye('fit').getAttribute('aria-label'), 'Hidden with HStack')
  assert.equal(await tree('fit').innerText(), 'Button · Fit')
  assert.match(en.detail, /image\.size/)
  const zh = await act('switch-zh', toggle)
  assert.deepEqual(zh.state, before.state)
  assert.equal(await tree('fit').innerText(), 'Button · 适配')
  assert.equal(zh.detail, before.detail)
}

module.exports = { selection, visibility, camera, language }
