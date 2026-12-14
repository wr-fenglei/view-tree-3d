// Optional regression suite. Run with Playwright and its WebKit browser installed.
const { webkit } = require('playwright')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')

async function run() {
  const browser = await webkit.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1029, height: 810 }, reducedMotion: 'reduce' })
    const failures = []
    page.setDefaultTimeout(4000)
    page.on('pageerror', (e) => failures.push(e.message))
    await page.route(/^https?:/, (route) => {
      failures.push(route.request().url())
      return route.abort()
    })
    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href)
    const host = page.locator('view-tree-3d')
    const state = () => host.evaluate((e) => e.state)
    const query = (s) => host.locator(s)
    const tree = (id) => query('[data-tree="' + id + '"]')
    const eye = (id) => query('[data-eye="' + id + '"]')
    const layer = (id) => query('g[data-pick="' + id + '"]')
    const transform = (id) => layer(id).getAttribute('transform')
    const composition = () =>
      query('#ri-model g[data-pick]').evaluateAll((gs) =>
        gs.map((g) => [
          g.dataset.pick,
          g.getAttribute('transform'),
          Array.from(g.querySelectorAll('rect'), (n) => getComputedStyle(n).fill).filter((s) => s !== 'none'),
        ]),
      )
    const delay = () => page.waitForTimeout(90)
    assert.equal(await query('[data-tree]').count(), 18)
    assert.equal(await query('input[type=range]').count(), 1)
    assert.equal(await query('[role=tab]').count(), 0)
    assert.equal((await state()).selected, 'img')
    assert.equal((await state()).zoom, 73)
    assert.equal((await state()).gap, 93)
    assert.equal(await layer('img').getAttribute('data-xywh'), '216,88,240,360')
    const original = await composition()
    for (const id of ['bridge', 'fit', 'clip', 'notice', 'win', 'img']) {
      await tree(id).click()
      assert.deepEqual(await composition(), original)
      assert.equal((await state()).selected, id)
    }
    const trail = await query('#ri-model g[data-trail]').evaluateAll((gs) => gs.map((g) => g.dataset.pick))
    assert.deepEqual(trail, ['win', 'host', 'root', 'v', 'trim', 'bridge', 'scroll', 'clip', 'img'])
    assert.equal(await query('#ri-model [data-glow] rect:not([fill=none])').count(), 0)
    await eye('img').click()
    await eye('bridge').click()
    assert.equal(await layer('scroll').count(), 0)
    assert(await eye('img').isDisabled())
    await eye('bridge').click()
    assert.equal(await layer('scroll').count(), 1)
    assert.equal(await layer('img').count(), 0)
    await eye('img').click()
    await eye('win').click()
    assert.equal(await query('g[data-pick]').count(), 0)
    await eye('win').click()
    assert.deepEqual(await composition(), original)
    await query('#ri-gap').evaluate((e) => {
      e.value = 120
      e.dispatchEvent(new Event('input'))
    })
    assert.equal((await state()).yaw, 33)
    assert.equal((await state()).pitch, -7)
    assert.equal((await state()).zoom, 73)
    await query('#ri-front').click()
    await delay()
    assert.equal((await state()).yaw, 0)
    await query('#ri-front').click()
    await delay()
    assert.equal((await state()).yaw, 27)
    await query('#ri-expand').click()
    await delay()
    assert.equal((await state()).gap, 0)
    const pad = query('#ri-stack')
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
    await drag()
    assert.notEqual(await transform('win'), base)
    await query('#ri-expand').click()
    await delay()
    assert.equal((await state()).gap, 120)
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
    await query('#ri-plus').click()
    assert.equal((await state()).zoom, 91)
    await query('#ri-minus').click()
    assert.equal((await state()).zoom, 73)
    const wheel = (ctrl) =>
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
        ctrl,
      )
    const before = await transform('win')
    await wheel(false)
    assert.notEqual(await transform('win'), before)
    assert.equal((await state()).zoom, 73)
    await wheel(true)
    assert((await state()).zoom > 73)
    await tree('fit').dblclick()
    await delay()
    assert((await state()).zoom >= 200)
    const detail = await composition()
    await tree('bridge').click()
    assert.deepEqual(await composition(), detail)
    await layer('fit').locator('rect.ri-face').click()
    assert.equal((await state()).selected, 'fit')
    await page.setViewportSize({ width: 320, height: 1200 })
    await delay()
    assert(await host.evaluate((c) => c.scrollWidth <= c.clientWidth + 1))
    // Exercise the degenerate side view, when planes collapse to lines.
    await host.evaluate((c) => {
      c.data = {
        root: { id: 'different', framework: 'SwiftUI', name: 'Text', frame: [0, 0, 100, 50] },
        yaw: 90,
      }
    })
    const edge = query('line[data-pick=different]')
    assert(
      await edge.evaluate((line) => getComputedStyle(line).display !== 'none' && line.getTotalLength() > 10),
    )
    assert.deepEqual(failures, [])
    console.log('Offline WebKit interaction tests passed.')
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
