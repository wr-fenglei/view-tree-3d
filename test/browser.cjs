// Optional regression suite. Run with Playwright and its WebKit browser installed.
const { webkit } = require('playwright')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')

async function checkHiddenLanguage({ host, state, tree, eye, layer }) {
  await eye('sx').click()
  const before = await state()
  for (const [lang, name, text] of [['en', 'Button · Fit', 'Close'], ['zh', 'Button · 适配', '关闭']]) {
    await host.evaluate(async (el, next) => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      el.style.display = 'none'
      el.lang = next
      if (next === 'en') {
        await frame()
        await frame()
      }
      el.style.display = ''
    }, lang)
    await tree('fit').filter({ hasText: name }).waitFor()
    assert.deepEqual(await state(), { ...before, lang })
    assert.equal(await tree('fit').textContent(), name)
    assert.equal(await layer('close').locator('text').textContent(), text)
    assert.equal(await layer('sx').count(), 0)
    await tree('fit').click()
    assert.equal(await tree('fit').getAttribute('aria-current'), 'true')
    await layer('img').locator('rect.ri-face').click()
    assert.equal((await state()).selected, 'img')
  }
  await eye('sx').click()
}

async function run() {
  const browser = await webkit.launch()
  try {
    const page = await browser.newPage({
      viewport: { width: 1029, height: 810 },
      colorScheme: 'light',
      reducedMotion: 'reduce',
      locale: 'zh-CN',
    })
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
          Number(g.dataset.z),
          g.getAttribute('transform'),
          Array.from(g.querySelectorAll('rect'), (n) => getComputedStyle(n).fill).filter((s) => s !== 'none'),
        ]),
      )
    // Inspect the actual projected planes and computed SVG colors, independently of the design tokens.
    const checkGroups = (snapshot) => {
      const z = Object.fromEntries(snapshot.map(([id, depth]) => [id, depth]))
      const internal = [z.host - z.win, z.v - z.root, z.trim - z.v, z.bridge - z.trim, z.clip - z.scroll]
      const boundaries = [z.root - z.host, z.scroll - z.bridge]
      assert(Math.min(...internal) > 0)
      assert(Math.min(...boundaries) > Math.max(...internal), 'Both framework boundaries need extra space')
    }
    const delay = () => page.waitForTimeout(90)
    assert.equal(await query('[data-tree]').count(), 18)
    assert.equal(await query('input[type=range]').count(), 1)
    assert.equal(await query('#ri-minus,#ri-plus,#ri-scale-read,#ri-clear,#ri-reset').count(), 0)
    assert(!/[%％]/.test(await query('.ri-tools').textContent()))
    assert.equal(await query('[role=tab]').count(), 0)
    assert.equal((await state()).selected, 'img')
    assert.equal((await state()).zoom, 73)
    assert.equal((await state()).gap, 93)
    assert.equal(await layer('img').getAttribute('data-xywh'), '216,88,240,360')
    const original = await composition()
    checkGroups(original)
    const inspectSurfaces = () => query('g[data-pick] [data-surface]').evaluateAll((rects) => {
      const ctx = document.createElement('canvas').getContext('2d')
      return Object.fromEntries(
        rects.map((rect) => {
          ctx.clearRect(0, 0, 1, 1)
          ctx.fillStyle = getComputedStyle(rect).fill
          ctx.fillRect(0, 0, 1, 1)
          return [rect.closest('g[data-pick]').dataset.pick, [...ctx.getImageData(0, 0, 1, 1).data]]
        }),
      )
    })
    for (const colorScheme of ['dark', 'light']) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      const surfaces = await inspectSurfaces()
      for (const id of ['host', 'scroll', 'clip', 'root', 'v', 'trim', 'bridge']) {
        const [r, g, b] = surfaces[id]
        const appKit = ['host', 'scroll', 'clip'].includes(id)
        assert(appKit ? r < g && g < b : r > g && g > b, id + ' has the wrong framework tint')
        assert(colorScheme === 'light' ? Math.min(r, g, b) > 210 : Math.max(r, g, b) < 80)
      }
      const strokes = await query('g[data-trail] > rect.ri-face:last-child').evaluateAll((rects) =>
        rects.map((rect) => getComputedStyle(rect).stroke),
      )
      assert.equal(strokes.length, 9)
      assert.equal(new Set(strokes).size, 1, 'All selected-path outlines share the same color')
      assert.equal(strokes[0], await query('path[data-branch=img]').evaluate((p) => getComputedStyle(p).stroke))
    }
    const groups = await query('g[data-pick] [filter="url(#ri-haze)"]').evaluateAll((rects) =>
      rects.map((rect) => rect.closest('g[data-pick]').dataset.pick),
    )
    assert.deepEqual(groups, ['win', 'root', 'scroll'])
    const language = query('#ri-language')
    const stackBox = await query('#ri-stack').boundingBox()
    assert.equal((await state()).lang, 'zh')
    assert.equal(await language.innerText(), 'English')
    assert.equal(await tree('fit').textContent(), 'Button · 适配')
    await language.click()
    assert.equal((await state()).lang, 'en')
    assert.equal(await language.innerText(), '中文')
    assert.equal(await tree('fit').textContent(), 'Button · Fit')
    assert.equal(await layer('close').locator('text').textContent(), 'Close')
    assert.equal(await eye('bridge').getAttribute('title'), 'Hide ReaderMagnifyingImage and its subviews')
    assert.match(await query('#ri-detail').innerText(), /image.size/)
    assert.match(await query('#ri-stack svg').getAttribute('aria-label'), /Highlighted path/)
    assert.deepEqual(await composition(), original)
    assert.deepEqual(await query('#ri-stack').boundingBox(), stackBox)
    await language.click()
    assert.equal(await layer('close').locator('text').textContent(), '关闭')
    await checkHiddenLanguage({ host, state, tree, eye, layer })
    for (const id of ['bridge', 'fit', 'clip', 'trim', 'notice', 'win', 'img']) {
      await tree(id).click()
      assert.deepEqual(await composition(), original)
      assert.equal((await state()).selected, id)
    }
    const trail = await query('#ri-model g[data-trail]').evaluateAll((gs) => gs.map((g) => g.dataset.pick))
    assert.deepEqual(trail, ['win', 'host', 'root', 'v', 'trim', 'bridge', 'scroll', 'clip', 'img'])
    assert.equal(await query('#ri-model [data-glow] rect:not([fill=none])').count(), 0)
    const pad = query('#ri-stack')
    const clickBlank = () => pad.click({ position: { x: 16, y: 12 } })
    const overview = async () => {
      assert.equal((await state()).selected, null)
      assert.equal(await query('[data-trail], [data-glow], [aria-current=true]').count(), 0)
      assert.equal(await query('[data-branch]:visible').count(), 0)
    }
    const startBox = await pad.boundingBox()
    await clickBlank()
    await overview()
    assert.deepEqual(await pad.boundingBox(), startBox)
    assert.deepEqual(await composition(), original)
    await layer('img').locator('rect.ri-face').click()
    assert.equal((await state()).selected, 'img')
    await eye('img').click()
    await eye('bridge').click()
    assert.equal(await layer('scroll').count(), 0)
    const subtree = new Set(['bridge', 'scroll', 'clip', 'img', 'sx', 'sy'])
    assert.deepEqual(await composition(), original.filter(([id]) => !subtree.has(id)))
    assert(await eye('img').isDisabled())
    await eye('bridge').click()
    assert.equal(await layer('scroll').count(), 1)
    assert.equal(await layer('img').count(), 0)
    await eye('img').click()
    await eye('win').click()
    assert.equal(await query('g[data-pick]').count(), 0)
    await eye('win').click()
    assert.deepEqual(await composition(), original)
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
    await page.setViewportSize({ width: 320, height: 1200 })
    await delay()
    await language.click()
    assert.equal((await state()).lang, 'en')
    assert(await host.evaluate((c) => c.scrollWidth <= c.clientWidth + 1))
    assert(await query('.ri-tools').evaluate((bar) => bar.scrollWidth <= bar.clientWidth + 1))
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
    const pinch = (scale) =>
      pad.evaluate((el, scale) => {
        const box = el.getBoundingClientRect()
        const clientX = box.left + box.width / 2
        const clientY = box.top + box.height / 2
        for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
          el.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { clientX, clientY, scale }))
        }
      }, scale)
    await pinch(2)
    assert.equal((await state()).zoom, 200)
    await pinch(0.5)
    assert.equal((await state()).zoom, 100)
    await overview()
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
    const english = await browser.newPage({ locale: 'en-GB' })
    await english.goto(page.url())
    const instance = english.locator('view-tree-3d')
    assert.equal(await instance.evaluate((c) => c.state.lang), 'zh')
    assert.equal(await instance.locator('#ri-expand').innerText(), '分层')
    await instance.evaluate((c) => {
      document.documentElement.lang = 'en'
      c.lang = 'en-GB'
    })
    assert.equal(await instance.evaluate((c) => c.state.lang), 'en')
    await instance.evaluate((c) => c.removeAttribute('lang'))
    assert.equal(await instance.evaluate((c) => c.state.lang), 'zh')
    await instance.locator('#ri-language').click()
    await instance.evaluate((c) => {
      c.data = {
        root: {
          id: 'one',
          name: { zh: '标题', en: 'Title' },
          role: { zh: '共用' },
          framework: 'SwiftUI',
          frame: [0, 0, 500, 300],
        },
      }
    })
    assert.equal(await instance.locator('[data-tree=one]').innerText(), 'Title')
    assert.match(await instance.locator('#ri-detail').innerText(), /共用/)
    await instance.locator('#ri-language').click()
    assert.equal(await instance.locator('[data-tree=one]').innerText(), '标题')
    await english.close()
    console.log('Offline WebKit interaction tests passed.')
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
