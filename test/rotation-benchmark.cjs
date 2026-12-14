// node test/rotation-benchmark.cjs — headless WebKit rAF intervals, not display FPS.
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { webkit } = require('playwright')

async function prepare(pad) {
  await document.fonts.ready
  pad.addEventListener('pointerdown', ({ pointerId, clientX, clientY }) => {
    pad.dragOrigin = { pointerId, clientX, clientY }
  }, { once: true })
  const box = pad.getBoundingClientRect()
  return { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) }
}

// Real pointer capture with in-page moves to keep Playwright round trips out of each frame.
async function rotate(pad, frames) {
  const { pointerId, clientX, clientY } = pad.dragOrigin
  const host = pad.getRootNode().host
  const plane = pad.querySelector('g[data-pick]')
  const transforms = new Set()
  const yaw = []
  const intervals = []
  const tick = () => new Promise((resolve) => requestAnimationFrame(() => resolve(performance.now())))
  let start = await tick()
  for (let i = -8; i < frames; i++) {
    const angle = 2 * Math.PI * (i + 1) / frames
    pad.dispatchEvent(new PointerEvent('pointermove', {
      pointerId, pointerType: 'mouse', buttons: 1, bubbles: true, cancelable: true, composed: true,
      clientX: clientX + 44 * Math.sin(angle),
      clientY: clientY + 19 * Math.cos(angle),
    }))
    const end = await tick()
    if (i >= 0) {
      intervals.push(end - start)
      yaw.push(host.state.yaw)
      transforms.add(plane.getAttribute('transform'))
    }
    start = end
  }
  return { intervals, yawRange: Math.max(...yaw) - Math.min(...yaw), transforms: transforms.size }
}

async function benchmark(browser) {
  const page = await browser.newPage({
    viewport: { width: 1163, height: 760 }, deviceScaleFactor: 2, colorScheme: 'dark',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href)
  const pad = page.locator('#ri-stack')
  await pad.locator('svg').waitFor()
  const shadows = pad.locator('[data-shadow]')
  const visible = () => shadows.evaluateAll((nodes) =>
    nodes.filter((node) => getComputedStyle(node).display !== 'none').length,
  )
  const count = await shadows.count()
  assert(count > 0, 'The example must include soft shadows')
  assert.equal(await pad.locator('[filter]').count(), 0, 'Do not repaint large blur filters')
  assert.equal(await visible(), count)
  const { x, y } = await pad.evaluate(prepare)
  await page.mouse.move(x, y)
  await page.mouse.down()
  const { intervals, yawRange, transforms } = await pad.evaluate(rotate, 60)
  const during = await visible()
  await page.mouse.up()
  const after = await visible()
  intervals.sort((a, b) => a - b)
  const percentile = (p) => intervals[Math.ceil(p * intervals.length) - 1].toFixed(1)
  console.log(`WebKit ${browser.version()} dark DPR 2 · ${intervals.length} rAF intervals`,
    `p50 ${percentile(0.5)} ms · p95 ${percentile(0.95)} ms · shadows ${count} → ${during} → ${after}`)
  assert.deepEqual(errors, [])
  assert(yawRange > 15 && transforms > 1, 'The drag must rotate the rendered planes')
  assert.equal(during, count, 'Keep all gradient shadows visible while dragging')
  assert.equal(after, count, 'Keep all shadows on release')
}

async function main() {
  const browser = await webkit.launch()
  try {
    await benchmark(browser)
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
