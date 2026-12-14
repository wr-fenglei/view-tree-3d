const assert = require('node:assert/strict')

// Inspect the actual projected planes and computed SVG colors, independently of the design tokens.
function checkGroups(snapshot) {
  const z = Object.fromEntries(snapshot.map(([id, depth]) => [id, depth]))
  const internal = [z.host - z.win, z.v - z.root, z.trim - z.v, z.bridge - z.trim, z.clip - z.scroll]
  const boundaries = [z.root - z.host, z.scroll - z.bridge]
  assert(Math.min(...internal) > 0)
  assert(Math.min(...boundaries) > Math.max(...internal), 'Both framework boundaries need extra space')
}

async function checkSpacing({ query, state, composition }, original) {
  const beforeGap = await state()
  await query('#ri-gap').evaluate((e) => {
    e.value = 120
    e.dispatchEvent(new Event('input'))
  })
  assert.deepEqual(await state(), { ...beforeGap, gap: 120 })
  const expanded = await composition()
  checkGroups(expanded)
  const initialDepths = Object.fromEntries(original.map(([id, z]) => [id, z]))
  for (const [id, z] of expanded)
    assert(Math.abs(z - (initialDepths[id] * 120) / beforeGap.gap) < 1e-8, 'Spacing did not scale for ' + id)
}

async function checkPresets({ query, state, delay, composition }) {
  await query('#ri-front').click()
  await delay()
  assert.equal((await state()).yaw, 0)
  await query('#ri-front').click()
  await delay()
  assert.equal((await state()).yaw, 27)
  await query('#ri-expand').click()
  await delay()
  assert.equal((await state()).gap, 0)
  assert((await composition()).every(([, z]) => z === 0))
  assert.equal(await query('#ri-expand').getAttribute('aria-pressed'), 'false')
}

async function checkRotation({ page, pad, state, delay, query, transform }) {
  const box = await pad.boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  async function drag() {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 70, y - 44, { steps: 7 })
    await page.mouse.up()
  }
  const base = await transform('win')
  await page.mouse.move(box.x + 10, box.y + 10)
  await page.mouse.down()
  await page.mouse.move(box.x + 30, box.y + 10, { steps: 5 })
  await page.mouse.up()
  assert.equal((await state()).selected, 'img')
  assert.notEqual(await transform('win'), base)
  await drag()
  assert.notEqual(await transform('win'), base)
  await query('#ri-expand').click()
  await delay()
  assert.equal((await state()).gap, 120)
  assert.equal(await query('#ri-expand').getAttribute('aria-pressed'), 'true')
  const scale = async () => {
    const [a, b, c, d] = (await transform('win')).slice(7, -1).split(' ').map(Number)
    const p = a * a + b * b,
      q = c * c + d * d,
      r = a * c + b * d
    return Math.sqrt((p + q + Math.hypot(p - q, 2 * r)) / 2)
  }
  const prior = await scale()
  await drag()
  assert(Math.abs(prior - (await scale())) < 1e-8)
}

async function checkWheel({ pad, state, transform }) {
  const wheel = (withControl) =>
    pad.evaluate(
      (el, ctrl) =>
        el.dispatchEvent(
          new WheelEvent('wheel', {
            ctrlKey: ctrl,
            deltaX: ctrl ? 0 : 12,
            deltaY: -40,
            bubbles: true,
            cancelable: true,
          }),
        ),
      withControl,
    )
  const before = await transform('win')
  await wheel(false)
  assert.notEqual(await transform('win'), before)
  assert.equal((await state()).zoom, 73)
  await wheel(true)
  assert((await state()).zoom > 73)
}

async function checkZoomedScene({ eye, state, composition, language, clickBlank, overview, delay, tree, layer }) {
  await eye('h').click()
  const zoomed = await state()
  const projected = await composition()
  await language.click()
  assert.deepEqual(await state(), { ...zoomed, lang: 'en' })
  assert.deepEqual(await composition(), projected)
  assert.equal(await eye('fit').getAttribute('title'), 'Hidden with HStack')
  await language.click()
  await clickBlank()
  await overview()
  assert.deepEqual(await state(), { ...zoomed, selected: null })
  assert.deepEqual(await composition(), projected)
  await eye('h').click()
  await tree('fit').dblclick()
  await delay()
  assert((await state()).zoom >= 200)
  const detail = await composition()
  await tree('bridge').click()
  assert.deepEqual(await composition(), detail)
  await layer('fit').locator('rect.ri-face').click()
  assert.equal((await state()).selected, 'fit')
  assert.deepEqual(await composition(), detail)
  assert.equal((await state()).yaw, 0)
}

async function checkCamera(app, original) {
  await checkSpacing(app, original)
  await checkPresets(app)
  await checkRotation(app)
  await checkWheel(app)
  await checkZoomedScene(app)
}

async function checkPinch({ host, pad, state, query, overview }) {
  await host.evaluate((c) => {
    c.data = {
      root: { id: 'demo', framework: 'AppKit', name: 'View', frame: [0, 0, 400, 300] },
      selected: null,
    }
  })
  await overview()
  await host.evaluate((c) => (c.lang = 'zh-Hans'))
  assert.equal((await state()).lang, 'zh')
  assert.equal(await query('#ri-expand').innerText(), '分层')
  // Safari sends gesture events for a trackpad pinch.
  const pinch = (factor) =>
    pad.evaluate((el, scale) => {
      const box = el.getBoundingClientRect()
      const clientX = box.left + box.width / 2
      const clientY = box.top + box.height / 2
      for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
        el.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { clientX, clientY, scale }))
      }
    }, factor)
  await pinch(2)
  assert.equal((await state()).zoom, 200)
  await pinch(0.5)
  assert.equal((await state()).zoom, 100)
  await overview()
}

module.exports = { checkGroups, checkCamera, checkPinch }
