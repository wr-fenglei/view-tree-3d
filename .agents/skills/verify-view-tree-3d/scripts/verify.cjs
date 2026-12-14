#!/usr/bin/env node
// One disposable WebKit per invocation. Use real inputs, public events and the shipped CLI.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { spawnSync } = require('node:child_process')
const { pathToFileURL } = require('node:url')
const { webkit } = require('playwright')
const uiJourneys = require('./ui-journeys.cjs')
const { evidenceRoot, retainLatest } = require('./retention.cjs')

const root = path.resolve(__dirname, '../../../..')
const file = (name) => path.join(root, name)
const digest = (name) => createHash('sha256').update(fs.readFileSync(name)).digest('hex')
function distributionDigest() {
  const assets = file('skills/view-tree-3d/assets')
  const entry = 'view-tree-3d.js'
  const { parts } = require(path.join(assets, entry))
  const hash = createHash('sha256')
  for (const name of [entry, ...parts]) hash.update(fs.readFileSync(path.join(assets, name)))
  return hash.digest('hex')
}
const journeys = { ...uiJourneys, export: exportsJourney }
const mode = process.argv[2] ?? 'all'
const report = { mode, steps: [], commands: [], external: [], errors: [], passed: false }
let dir

function save() {
  if (!dir) return
  fs.writeFileSync(path.join(dir, 'evidence.json'), JSON.stringify(report, null, 2) + '\n')
  if (!report.passed && !report.failure) return
  try {
    retainLatest(root)
  } catch (err) {
    console.warn('Could not clean up old verification evidence:', err.message)
  }
}

// Serialized into the page by Playwright. Only read browser state here.
function snapshotView(host) {
  const get = (s) => host.shadowRoot.querySelector(s)
  const all = (s) => [...host.shadowRoot.querySelectorAll(s)]
  const layers = all('g[data-pick]')
  return {
    state: host.state,
    events: window.observedChanges.length,
    lastEvent: window.observedChanges.at(-1),
    detail: get('#ri-detail').innerText,
    active: get('[data-tree][aria-current=true]')?.dataset.tree ?? null,
    trail: all('g[data-trail]').map((el) => el.dataset.pick),
    transforms: Object.fromEntries(layers.map((el) => [el.dataset.pick, el.getAttribute('transform')])),
    depths: Object.fromEntries(layers.map((el) => [el.dataset.pick, Number(el.dataset.z)])),
    fills: all('[data-surface]').map((n) => getComputedStyle(n).fill),
  }
}

async function capture(page, host, action) {
  const data = await host.evaluate(snapshotView)
  if (dir) {
    const id = String(report.steps.length + 1).padStart(2, '0') + '-' + action
    const step = { action, page: path.basename(page.url()), ...data, png: id + '.png', aria: id + '.aria.yml' }
    report.steps.push(step)
    await page.screenshot({ path: path.join(dir, step.png), fullPage: true })
    fs.writeFileSync(path.join(dir, step.aria), await host.ariaSnapshot())
    save()
  }
  return data
}

function driver(page) {
  const host = page.locator('view-tree-3d')
  const control = (s) => host.locator(s)
  const tree = (key) => control('[data-tree="' + key + '"]')
  const eye = (key) => control('[data-eye="' + key + '"]')
  const pad = control('#ri-stack')
  const image = control('g[data-pick="img"] rect.ri-face')
  async function open(name, action, count, selected, lang) {
    report.current = action
    const url = pathToFileURL(name).href
    await page.goto(url)
    assert.equal(page.url(), url)
    await tree(selected).waitFor()
    await control('g[data-pick="' + selected + '"]').first().waitFor()
    assert.equal(await control('[data-tree]').count(), count)
    const start = await capture(page, host, action)
    assert.equal(start.state.lang, lang)
    assert.equal(start.active, selected)
    assert.equal(start.state.selected, selected)
    return start
  }
  async function demo(action) {
    const start = await open(file('index.html'), action, 18, 'img', 'zh')
    assert.equal(await page.title(), 'View Tree 3D · ReaderImagePreview')
    assert.equal(await control('#ri-gap').inputValue(), '93')
    assert.equal(start.state.zoom, 73)
    assert.equal(Object.keys(start.depths).length, 17)
    assert.equal(await tree('img').innerText(), 'NSImageView')
    assert.equal(await control('g[data-pick=img] image').isVisible(), true)
    assert.match(start.detail, /image\.size/)
    console.log('READY', page.url(), '18 rows, 17 planes, NSImageView, 93 pt, 73%')
    return start
  }
  async function act(action, invoke, focusedId = null) {
    report.current = action
    const previous = await host.evaluate(snapshotView)
    await invoke()
    await page.waitForFunction(({ count, focusedId: id }) => {
      const last = window.observedChanges.at(-1)
      return window.observedChanges.length > count &&
        (!id || (last.pivot === id && last.yaw === 0 && last.zoom > 100))
    }, { count: previous.events, focusedId })
    const result = await capture(page, host, action)
    assert.deepEqual(result.lastEvent, result.state, action + ' did not publish the visible state')
    return result
  }
  return { page, control, tree, eye, pad, image, open, demo, act }
}

function render(output, args = [], status = 0) {
  const cli = file('skills/view-tree-3d/scripts/render.mjs')
  const argv = [cli, 'tree.json', output, ...args]
  const dest = path.join(dir, output)
  const before = fs.existsSync(dest) ? digest(dest) : null
  report.current = 'render ' + output
  const result = spawnSync(process.execPath, argv, { encoding: 'utf8', cwd: dir, timeout: 10000 })
  const after = fs.existsSync(dest) ? digest(dest) : null
  report.commands.push({ argv, status: result.status, stdout: result.stdout, stderr: result.stderr, before, after })
  save()
  assert.equal(result.status, status, result.stderr)
  if (status) {
    assert.match(result.stderr, /EEXIST/)
    assert.equal(before, after)
  } else {
    assert(after && before !== after)
    assert.equal(result.stdout.trim(), dest)
  }
  return dest
}

async function exportsJourney({ open, act, tree, control }) {
  const sample = fs.readFileSync(file('skills/view-tree-3d/SKILL.md'), 'utf8').match(/```json\s*([\s\S]+?)```/)
  assert(sample, 'Missing documented tree.json sample')
  fs.writeFileSync(path.join(dir, 'tree.json'), sample[1])
  const full = render('viewer.html')
  const testOutput = async (outputPath, name, lang) => {
    await open(outputPath, name + '-open', 4, 'title', lang)
    const stack = await act(name + '-select', () => tree('stack').click())
    assert.deepEqual(stack.trail, ['window', 'host', 'stack'])
    assert.match(stack.detail, lang === 'zh' ? /四周留/ : /16 pt of padding/)
    const changed = await act(name + '-language', () => control('#ri-language').click())
    assert.deepEqual(changed.state, { ...stack.state, lang: lang === 'zh' ? 'en' : 'zh' })
    assert.match(changed.detail, lang === 'en' ? /四周留/ : /16 pt of padding/)
  }
  await testOutput(full, 'standalone', 'zh')
  render('viewer.html', ['--lang', 'en'], 1)
  fs.copyFileSync(full, path.join(dir, 'viewer-zh.html'))
  render('viewer.html', ['--force', '--lang', 'en'])
  await testOutput(full, 'forced', 'en')
  const fragment = render('part.html', ['--fragment', '--lang', 'en'])
  const markup = fs.readFileSync(fragment, 'utf8')
  assert.match(markup, /^<view-tree-3d /)
  const wrapper = path.join(dir, 'embedded.html')
  fs.writeFileSync(wrapper, '<!doctype html><meta charset="utf-8"><title>Embedded view</title><main>' + markup + '</main>')
  await testOutput(wrapper, 'embedded', 'en')
}

async function observeContext(context) {
  // WebKit's offline switch also prevents file: navigation. Block remote traffic explicitly.
  await context.route(/^https?:/i, (route) => {
    report.external.push(route.request().url())
    return route.abort()
  })
  await context.routeWebSocket(/^wss?:/i, (socket) => {
    report.external.push(socket.url())
    return socket.close()
  })
  context.on('weberror', (event) => report.errors.push(event.error().message))
  await context.addInitScript(() => {
    window.observedChanges = []
    document.addEventListener('view-tree-change', (e) => window.observedChanges.push(e.detail))
  })
}

async function drive(context) {
  await observeContext(context)
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  const app = driver(page)
  if (dir) await context.tracing.start({ screenshots: true, snapshots: true })
  try {
    if (mode === 'doctor') await app.demo('doctor')
    else {
      for (const name of mode === 'all' ? Object.keys(journeys) : [mode]) {
        await journeys[name](app)
        console.log('PASS', name)
      }
    }
    assert.deepEqual(report.external, [], 'Unexpected network requests')
    assert.deepEqual(report.errors, [], 'Page errors')
  } catch (err) {
    if (dir) await page.screenshot({ path: path.join(dir, 'failure.png'), timeout: 3000 }).catch(() => {})
    throw err
  } finally {
    if (dir) await context.tracing.stop({ path: path.join(dir, 'trace.zip') })
  }
}

function finishReport() {
  if (dir) {
    const artifacts = ['trace.zip', ...report.steps.flatMap((s) => [s.png, s.aria])]
    for (const name of artifacts) assert(fs.statSync(path.join(dir, name)).size > 0, name)
  }
  assert(report.closed, 'WebKit is still connected')
  if (dir) {
    const overview = [
      '# View Tree 3D · ' + mode,
      '',
      'WebKit ' + report.build.webkit + ' · [JSON](evidence.json) · [Playwright trace](trace.zip)',
      '',
      '| 操作 / Action | 页面 / Page | 选中 / Selection | 间距 / Gap | 缩放 / Zoom | 证据 / Evidence |',
      '| --- | --- | --- | --- | --- | --- |',
      ...report.steps.map(({ action, page, state: s, png, aria }) =>
        '| ' + [action, page, s.selected ?? '—', s.gap + ' pt', Math.round(s.zoom) + '%',
          '[PNG](' + png + ') · [ARIA](' + aria + ')'].join(' | ') + ' |'),
      '',
    ]
    fs.writeFileSync(path.join(dir, 'README.md'), overview.join('\n'))
  }
  report.passed = true
  save()
  console.log('PASS', mode, '· WebKit closed ·', report.steps.length, 'snapshots')
}

async function run() {
  assert(['doctor', 'all', ...Object.keys(journeys)].includes(mode), 'Use doctor, all, ' + Object.keys(journeys).join(', '))
  if (mode !== 'doctor') {
    const parent = evidenceRoot(root)
    dir = fs.mkdtempSync(path.join(parent, mode + '-' + Date.now() + '-'))
    console.log('EVIDENCE', dir)
  }
  const pkg = require('playwright/package.json')
  assert.equal(pkg.version, require(file('package-lock.json')).packages['node_modules/playwright'].version)
  const browser = await webkit.launch()
  try {
    const ref = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' })
    report.build = {
      revision: ref.stdout?.trim(), node: process.version, playwright: pkg.version, webkit: browser.version(),
      component: distributionDigest(),
    }
    console.log(report.build)
    const context = await browser.newContext({
      viewport: { width: 1060, height: 820 }, locale: 'en-GB', colorScheme: 'light',
      reducedMotion: 'reduce', serviceWorkers: 'block',
    })
    try {
      await drive(context)
    } finally {
      await context.close()
    }
  } finally {
    await browser.close()
    report.closed = !browser.isConnected()
  }
  finishReport()
}

run().catch((err) => {
  report.passed = false
  report.failure = err.stack || String(err)
  save()
  console.error(report.current ?? mode, err)
  process.exitCode = 1
})
