// WebKit input simulation. Measure rAF callback intervals, not display refresh rate.
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { webkit } = require('playwright')

async function sample(pad, { kind, base, frames }) {
  const host = pad.getRootNode().host
  const plane = pad.querySelector('g[data-pick=img]')
  const box = pad.getBoundingClientRect()
  const point = { clientX: box.x + box.width * 0.55, clientY: box.y + box.height * 0.48 }
  const gesture = (type, scale) => pad.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), point, { scale }))
  const tick = () => new Promise(resolve => requestAnimationFrame(() => resolve(performance.now())))
  function burst(angle) {
    for (let i = 0; i < 3; i++) {
      if (kind === 'pinch') gesture('gesturechange', 1.22 + 0.22 * Math.sin(angle + i * 0.018))
      else pad.dispatchEvent(new WheelEvent('wheel', {
        ...point, cancelable: true, bubbles: true, ctrlKey: kind === 'ctrl-wheel',
        deltaX: kind === 'pan' ? 1.7 * Math.cos(angle) : 0,
        deltaY: kind === 'pan' ? 1.5 * Math.sin(angle) : -1.35 * Math.cos(angle),
      }))
    }
  }
  await document.fonts.ready
  const scale = base / host.state.zoom
  gesture('gesturestart', 1)
  gesture('gesturechange', scale)
  gesture('gestureend', scale)
  await tick()
  const values = [], intervals = [], release = []
  let writes = 0
  const observer = new MutationObserver(records => { writes += records.length })
  observer.observe(plane, { attributeFilter: ['transform'] })
  if (kind === 'pinch') gesture('gesturestart', 1)
  let previous = await tick()
  for (let i = -6; i < frames; i++) {
    burst(2 * Math.PI * i / frames)
    const now = await tick()
    if (i >= 0) {
      intervals.push(now - previous)
      values.push(kind === 'pan' ? host.state.pan[0] : host.state.zoom)
    }
    previous = now
  }
  if (kind === 'pinch') gesture('gestureend', 1)
  // Include the wheel idle timeout so a delayed paint on release cannot go unnoticed.
  for (let i = 0; i < 18; i++) {
    const now = await tick()
    release.push(now - previous)
    previous = now
  }
  observer.disconnect()
  return { intervals, release, writes, span: Math.max(...values) - Math.min(...values), zoom: host.state.zoom }
}

async function measure(page, kind, base) {
  const file = process.argv[2] || path.resolve(__dirname, '../index.html')
  await page.goto(pathToFileURL(file).href)
  const pad = page.locator('#ri-stack')
  await pad.locator('g[data-pick=img]').waitFor()
  const frames = 60
  const { intervals, release, writes, span, zoom } = await pad.evaluate(sample, { kind, base, frames })
  intervals.sort((a, b) => a - b)
  const ms = p => intervals[Math.ceil(p * frames) - 1].toFixed(1)
  console.log(`${kind} ${base}% · p50 ${ms(0.5)} ms · p95 ${ms(0.95)} ms · release max ${Math.max(...release).toFixed(1)} ms`)
  assert(span > 0.001, 'The requested camera axis must change')
  assert(writes >= frames && writes <= frames + 6, 'Paint one transform per frame including warmup')
  if (kind === 'pan') assert(Math.abs(zoom - base) < 1e-6, 'Pan must not change zoom')
  assert.equal(await pad.locator('[filter]').count(), 0)
}

async function main() {
  const browser = await webkit.launch()
  try {
    const page = await browser.newPage({
      viewport: { width: 1163, height: 760 }, deviceScaleFactor: 2, colorScheme: 'dark',
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    console.log(`WebKit ${browser.version()} dark DPR 2 · 60 rAF intervals per path · 3 input samples per frame`)
    for (const base of [73, 200, 350]) {
      for (const kind of ['pan', 'pinch', 'ctrl-wheel']) await measure(page, kind, base)
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
