const test = require('node:test')
const assert = require('node:assert/strict')

function manualFrames(t) {
  let id = 0
  const frames = new Map()
  globalThis.requestAnimationFrame = (callback) => {
    frames.set(id, callback)
    return id++
  }
  globalThis.cancelAnimationFrame = (key) => frames.delete(key)
  t.after(() => {
    delete globalThis.requestAnimationFrame
    delete globalThis.cancelAnimationFrame
  })
  return {
    frames,
    tick() {
      const batch = [...frames.values()]
      frames.clear()
      for (const callback of batch) callback()
    },
  }
}

function makePad(stats) {
  const pad = new EventTarget()
  const captures = new Set()
  const classes = new Set()
  return Object.assign(pad, {
    classList: {
      add: (key) => classes.add(key),
      remove: (key) => classes.delete(key),
      contains: (key) => classes.has(key),
    },
    setPointerCapture: (id) => captures.add(id),
    hasPointerCapture: (id) => captures.has(id),
    releasePointerCapture: (id) => captures.delete(id),
    getBoundingClientRect() {
      stats.reads++
      return { left: 70, top: 40, width: 600, height: 400 }
    },
    closest: () => null,
  })
}

async function setup(t) {
  const { bindGestures } = await import('../src/gestures.mjs')
  const { frames, tick } = manualFrames(t)
  const stats = { draws: 0, saves: 0, reads: 0, controls: 0, taps: [] }
  const pad = makePad(stats)
  Object.defineProperty(pad, 'clientWidth', {
    get() {
      stats.reads++
      return 600
    },
  })
  const control = {
    max: 150,
    style: { setProperty() {} },
    setAttribute() {},
    toggleAttribute() { stats.controls++ },
    querySelector: () => control,
  }
  let move = { x: 0, y: 0, pct: 100 }
  const scene = {
    W: 600, H: 400, depth: 0, planes: [], ref: [{ box: [0, 0, 600, 400], d: 0 }],
    volume: { x: 300, y: 200, base: 1 },
    get move() { return move },
    set move(value) {
      stats.draws++
      move = value
    },
  }
  const state = {
    scene,
    el: (id) => id === 'stack' ? pad : control,
    ui: { angled: 'Angle', front: 'Front' },
    visibility: new Map(),
    node: 'win',
    camera: { yaw: 27, pitch: 5, gap: 90 },
    lens: { pct: 100, px: 0, py: 0 },
    save() { stats.saves++ },
    selectLayer(key) { stats.taps.push(key) },
  }
  const unbind = bindGestures(state)
  t.after(unbind)
  function send(type, clientX, clientY, pointerId = 1, extra = {}) {
    pad.dispatchEvent(Object.assign(new Event(type), {
      pointerId, clientX, clientY, button: 0, pointerType: 'touch', ...extra,
    }))
  }
  return { frames, tick, stats, state, scene, pad, send, unbind }
}

test('rotation coalesces samples without re-reading layout or repainting controls', async (t) => {
  const { frames, tick, send, stats, state, pad } = await setup(t)
  send('pointerdown', 100, 150)
  const reads = stats.reads
  for (let i = 1; i <= 50; i++) send('pointermove', 100 + i, 150 - i)
  assert.equal(stats.reads, reads)
  assert.equal(stats.draws, 0)
  assert.equal(frames.size, 1)
  assert(pad.classList.contains('ri-drag'))
  tick()
  assert.equal(stats.draws, 1)
  assert.equal(stats.controls, 0)
  assert.deepEqual(state.camera, { yaw: 47, pitch: 25, gap: 90 })
  send('pointermove', 165, 100)
  send('pointerup', 173, 96)
  assert.deepEqual(state.camera, { yaw: 56, pitch: 27, gap: 90 })
  assert.equal(stats.saves, 1)
  assert.equal(stats.draws, 2)
  assert.equal(frames.size, 0)
  assert(!pad.classList.contains('ri-drag'))
})

test('the front-view control tracks transitions through flat and rotation stays bounded', async (t) => {
  const { send, tick, state, stats } = await setup(t)
  Object.assign(state.camera, { yaw: 0, pitch: 0 })
  send('pointerdown', 100, 150)
  send('pointermove', 600, 450)
  tick()
  assert.deepEqual(state.camera, { yaw: -160, pitch: -90, gap: 90 })
  assert.equal(stats.controls, 1)
  send('pointermove', 125, 120)
  tick()
  assert.equal(stats.controls, 1)
  send('pointerup', 100, 150)
  assert.deepEqual(state.camera, { yaw: 0, pitch: 0, gap: 90 })
  assert.equal(stats.controls, 2)
})

test('shift drag pans from the original offset and flushes the last position before a frame', async (t) => {
  const { frames, send, scene, stats, state } = await setup(t)
  scene.move.x = 14
  send('pointerdown', 100, 150, 1, { shiftKey: true, pointerType: 'mouse' })
  send('pointermove', 125, 100)
  send('pointermove', 130, 110)
  assert.equal(stats.draws, 0)
  send('pointerup', 130, 110)
  assert.deepEqual(scene.move, { x: 44, y: -40, pct: 100 })
  assert.equal(state.camera.yaw, 27)
  assert.equal(stats.draws, 1)
  assert.equal(frames.size, 0)
})

test('middle drag preserves the exact fractional displacement supplied by WebKit', async (t) => {
  const { send, tick, scene } = await setup(t)
  send('pointerdown', 100.25, 150, 1, { button: 1 })
  send('pointermove', 132.75, 129.75)
  tick()
  send('pointerup', 132.75, 129.75)
  assert.deepEqual(scene.move, { x: 32.5, y: -20.25, pct: 100 })
})

test('a second contact preserves pending rotation, then samples the pair together', async (t) => {
  const { send, tick, scene, stats, frames, state } = await setup(t)
  send('pointerdown', 310, 240)
  send('pointermove', 320, 240)
  send('pointerdown', 420, 240, 2)
  assert.equal(state.camera.yaw, 31)
  const reads = stats.reads
  send('pointermove', 335, 250)
  send('pointermove', 435, 250, 2)
  assert.equal(stats.reads, reads)
  assert.equal(frames.size, 1)
  tick()
  assert.deepEqual(scene.move, { x: 15, y: 10, pct: 100 })
  send('pointermove', 285, 250)
  send('pointermove', 480, 250, 2)
  send('pointerup', 485, 250, 2)
  assert.deepEqual(scene.move, { x: 15, y: 10, pct: 200 })
  send('pointerup', 285, 250)
  assert.equal(stats.saves, 1)
  assert.equal(frames.size, 0)
  assert.deepEqual(stats.taps, [])
})

for (const kind of ['pointercancel', 'lostpointercapture']) {
  test(kind + ' flushes only the last known drag position and never taps', async (t) => {
    const { send, frames, state, stats, pad } = await setup(t)
    send('pointerdown', 100, 150)
    send('pointermove', 115, 160)
    send(kind, 0, 0)
    send('pointerup', 100, 150)
    assert.equal(state.camera.yaw, 33)
    assert.equal(stats.draws, 1)
    assert.equal(stats.saves, 1)
    assert.equal(frames.size, 0)
    assert.deepEqual(stats.taps, [])
    assert(!pad.classList.contains('ri-drag'))
  })
}

test('teardown drops pending frames and releases capture for both contacts', async (t) => {
  const { frames, send, stats, pad, unbind } = await setup(t)
  send('pointerdown', 100, 150)
  send('pointerdown', 150, 150, 2)
  send('pointermove', 90, 160)
  unbind()
  send('pointerup', 90, 160)
  assert.equal(frames.size, 0)
  assert.equal(stats.draws, 0)
  assert.equal(stats.saves, 0)
  assert(!pad.classList.contains('ri-drag'))
  assert(!pad.hasPointerCapture(1) && !pad.hasPointerCapture(2))
})

test('a small pointer wobble still clears the selected view on a blank tap', async (t) => {
  const { frames, send, stats } = await setup(t)
  send('pointerdown', 100, 150)
  send('pointermove', 101, 151)
  send('pointerup', 101, 151)
  assert.deepEqual(stats.taps, [null])
  assert.equal(frames.size, 0)
  assert.equal(stats.draws, 0)
})
