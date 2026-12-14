// Optional regression suite. Run with Playwright and its WebKit browser installed.
const { webkit } = require('playwright')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const { checkGroups, checkCamera, checkPinch } = require('./browser-camera.cjs')

async function openExample(browser, locale, failures) {
  const page = await browser.newPage({
    viewport: { width: 1029, height: 810 },
    colorScheme: 'light',
    reducedMotion: 'reduce',
    locale,
  })
  page.setDefaultTimeout(4000)
  page.on('pageerror', (e) => failures.push(e.message))
  await page.route(/^https?:/, (route) => {
    failures.push(route.request().url())
    return route.abort()
  })
  await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href)
  return page
}

function inspector(page) {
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
  const delay = () => page.waitForTimeout(90)
  const language = query('#ri-language')
  const pad = query('#ri-stack')
  const clickBlank = () => pad.click({ position: { x: 16, y: 12 } })
  const overview = async () => {
    assert.equal((await state()).selected, null)
    assert.equal(await query('[data-trail], [data-glow], .ri-keyline, [aria-current=true]').count(), 0)
    assert.equal(await query('[data-branch]:visible').count(), 0)
  }
  return {
    page, host, state, query, tree, eye, layer, transform, composition,
    delay, language, pad, clickBlank, overview,
  }
}

async function checkInitialScene({ query, state, layer, composition }) {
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
  return original
}

async function checkThemes({ page, query, tree, layer }) {
  const inspectSurfaces = () => query('g[data-pick] [data-surface]').evaluateAll((rects) => {
    const ctx = document.createElement('canvas').getContext('2d')
    return Object.fromEntries(
      rects.map((rect) => {
        ctx.fillStyle = getComputedStyle(rect).fill
        return [rect.closest('g[data-pick]').dataset.pick, ctx.fillStyle]
      }),
    )
  })
  for (const colorScheme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    const surfaces = await inspectSurfaces()
    const dark = colorScheme === 'dark'
    assert.deepEqual(surfaces, dark ? {
      win: '#22304d', host: '#35476a', scroll: '#3a5983', clip: '#2c3a55',
      root: '#307976', v: '#23494d', h: '#23494d', trim: '#59a999', bridge: '#8bc5b4',
    } : {
      win: '#ffffff', host: '#f3f8fd', scroll: '#e9eff6', clip: '#f4f8fe',
      root: '#fff2e6', v: '#fff9f4', h: '#fff9f4', trim: '#ffecdb', bridge: '#fff6ed',
    })
    const strokes = await query('g[data-trail] > rect.ri-face:last-child').evaluateAll((rects) =>
      rects.map((rect) => getComputedStyle(rect).stroke),
    )
    assert.equal(strokes.length, 9)
    assert.equal(strokes[0], dark ? 'rgb(255, 219, 120)' : 'rgb(161, 124, 240)')
    assert.equal(new Set(strokes).size, 1, 'All selected-path outlines share the same color')
    assert.equal(strokes[0], await query('path[data-branch=img]').evaluate((p) => getComputedStyle(p).stroke))
    await tree('bridge').click()
    const backing = await layer('bridge').locator('.ri-keyline').evaluate((line) => [
      getComputedStyle(line).stroke, getComputedStyle(line).fill, getComputedStyle(line).pointerEvents,
      getComputedStyle(line.nextElementSibling).stroke,
      line.getAttribute('stroke-opacity') === line.nextElementSibling.getAttribute('stroke-opacity'),
    ])
    assert.deepEqual(backing, [dark ? 'rgb(25, 25, 25)' : 'rgba(0, 0, 0, 0)', 'none', 'none', strokes[0], true])
    assert.equal(await query('g[data-pick=bridge] ~ g[data-pick=scroll]').count(), 1)
    assert.equal(await layer('scroll').locator('.ri-keyline').count(), 0)
    assert.deepEqual(await inspectSurfaces(), surfaces)
    await tree('img').click()
  }
  const groups = await query('g[data-pick] [data-shadow=haze]').evaluateAll((shadows) =>
    shadows.map((g) => g.closest('g[data-pick]').dataset.pick),
  )
  assert.deepEqual(groups, ['win', 'root', 'scroll'])
  assert.equal(await query('#ri-stack [filter]').count(), 0)
  const stops = await query('#ri-stack defs stop').evaluateAll((all) => all.map(s => getComputedStyle(s).stopColor))
  assert(stops.length && !stops.includes('rgb(0, 0, 0)'), 'Each gradient must return to its daylight color')
}

async function checkTranslations({ query, language, tree, layer, state, eye, composition }, original) {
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
}

async function checkSelection({ query, tree, layer, state, composition, pad, clickBlank, overview }, original) {
  for (const id of ['bridge', 'fit', 'clip', 'trim', 'notice', 'win', 'img']) {
    await tree(id).click()
    assert.deepEqual(await composition(), original)
    assert.equal((await state()).selected, id)
  }
  const trail = await query('#ri-model g[data-trail]').evaluateAll((gs) => gs.map((g) => g.dataset.pick))
  assert.deepEqual(trail, ['win', 'host', 'root', 'v', 'trim', 'bridge', 'scroll', 'clip', 'img'])
  assert.equal(await query('#ri-model [data-glow] rect:not([fill=none])').count(), 0)
  const startBox = await pad.boundingBox()
  await clickBlank()
  await overview()
  assert.deepEqual(await pad.boundingBox(), startBox)
  assert.deepEqual(await composition(), original)
  await layer('img').locator('rect.ri-face').click()
  assert.equal((await state()).selected, 'img')
}

async function checkVisibility({ eye, layer, query, composition }, original) {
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
}

async function checkNarrowLayout({ page, delay, language, state, host, query }) {
  await page.setViewportSize({ width: 320, height: 1200 })
  await delay()
  await language.click()
  assert.equal((await state()).lang, 'en')
  assert(await host.evaluate((c) => c.scrollWidth <= c.clientWidth + 1))
  assert(await query('.ri-tools').evaluate((bar) => bar.scrollWidth <= bar.clientWidth + 1))
}

async function checkSideView({ host, query }) {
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
}

async function checkEnglishLocale(browser, failures) {
  const english = await openExample(browser, 'en-GB', failures)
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
}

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

async function checkClassicScripts(browser, failures) {
  const { standalone } = await import('../skills/view-tree-3d/scripts/standalone.mjs')
  const page = await browser.newPage()
  page.on('pageerror', error => failures.push(error.message))
  await page.setContent('<view-tree-3d></view-tree-3d><view-tree-3d></view-tree-3d>')
  await page.evaluate(() => {
    window.module = {}
    for (const [i, host] of document.querySelectorAll('view-tree-3d').entries())
      host.data = { root: { id: 'item' + i, name: 'View', framework: 'AppKit', frame: [0, 0, 300, 200] } }
  })
  const content = await standalone()
  await page.addScriptTag({ content })
  await page.addScriptTag({ content })
  const selections = await page.locator('view-tree-3d').evaluateAll(hosts => hosts.map(host => host.state.selected))
  assert.deepEqual(selections, ['item0', 'item1'])
  await page.close()
}

async function run() {
  const browser = await webkit.launch()
  try {
    const failures = []
    const page = await openExample(browser, 'zh-CN', failures)
    const app = inspector(page)
    const original = await checkInitialScene(app)
    await checkThemes(app)
    await checkTranslations(app, original)
    await checkHiddenLanguage(app)
    await checkSelection(app, original)
    await checkVisibility(app, original)
    await checkCamera(app, original)
    await checkNarrowLayout(app)
    await checkPinch(app)
    await checkSideView(app)
    await checkEnglishLocale(browser, failures)
    await checkClassicScripts(browser, failures)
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
