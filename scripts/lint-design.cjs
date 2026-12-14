const fs = require('node:fs')
const path = require('node:path')
const asset = 'skills/view-tree-3d/assets/view-tree-3d.js'

const between = (n, low, high) => Number.isFinite(n) && n >= low && n <= high
const channels = (hex) => hex.slice(1).match(/../g).map((n) => parseInt(n, 16))
function luminance(rgb) {
  const [r, g, b] = rgb.map((n) => {
    const c = n / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a, b) {
  const x = luminance(a), y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

function invalidGroups(design) {
  const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
  const issue = token => ({ rule: 'tokens/shape', token, message: 'Provide an object for this design group.' })
  if (!isRecord(design)) return [issue('design')]
  const groups = ['ui', 'frameworks', 'faces', 'bridges', 'shadow', 'stroke']
  return groups.filter(key => !isRecord(design[key])).map(issue)
}

function lintDesign(design) {
  const issues = invalidGroups(design)
  if (issues.length) return issues
  const { ui, frameworks, faces, bridges, groupInset, shadow, stroke } = design
  const check = (ok, rule, token, message) => {
    if (!ok) issues.push({ rule, token, message })
    return ok
  }
  function fields(value, allowed, token) {
    for (const key of Object.keys(value ?? {}))
      check(allowed.includes(key), 'tokens/unknown', token + '.' + key, 'Define a rule for this field before using it.')
  }
  function pair(value, token) {
    const valid = Array.isArray(value) && value.length === 2 &&
      [0, 1].every((i) => typeof value[i] === 'string' && /^#[\da-f]{6}$/i.test(value[i]))
    if (check(valid, 'theme/pair', token, 'Provide [light, dark] as two #RRGGBB colors.'))
      return value.map(channels)
  }
  const themes = ['light', 'dark']
  const required = ['ink', 'paper', 'trail', 'muted', 'titleBar', 'button', 'shadow']
  const uiColors = new Map()
  for (const key of new Set([...required, ...Object.keys(ui)]))
    uiColors.set(key, pair(ui[key], 'ui.' + key))
  const readable = (rgb, i, token) => {
    const ink = uiColors.get('ink')?.[i]
    if (ink) check(contrast(ink, rgb) >= 4.5, 'text/contrast', token, 'Main text needs contrast of at least 4.5:1.')
  }
  for (const key of ['paper', 'titleBar', 'button'])
    uiColors.get(key)?.forEach((rgb, i) => readable(rgb, i, 'ui.' + key + '.' + themes[i]))
  uiColors.get('trail')?.forEach(([r, g, b], i) =>
    check(b > r && r > g && b - g >= 40, 'trail/violet', 'ui.trail.' + themes[i], 'Keep one violet selection color.'))

  const names = ['AppKit', 'SwiftUI']
  fields(frameworks, names, 'frameworks')
  fields(bridges, names, 'bridges')
  const roles = new Set(['shell', 'layout', 'inset', 'content'])
  for (const fw of names) for (const role of Object.keys(frameworks[fw]?.surfaces ?? {})) roles.add(role)
  const innerSteps = [Number.isFinite(groupInset) ? groupInset : 0]
  check(between(groupInset, 0.35, 1), 'depth/step', 'groupInset', 'Use 0.35–1 spacing units.')
  function recipe(value, token, transparent) {
    const surface = value?.surface
    check(transparent ? surface === null : roles.has(surface), 'surface/role', token + '.surface',
      transparent ? 'Keep native content transparent.' : 'Declare a surface role available in both frameworks.')
    if (check(between(value?.step, 0.35, 1), 'depth/step', token + '.step', 'Use 0.35–1 spacing units.'))
      innerSteps.push(value.step)
  }
  const native = ['label', 'button', 'spacer', 'image', 'outline']
  for (const kind of new Set(['window', 'panel', 'paper', 'scroll', 'clip', ...native, ...Object.keys(faces)])) {
    const face = faces[kind]
    fields(face, ['surface', 'step', 'radius'], 'faces.' + kind)
    recipe(face, 'faces.' + kind, native.includes(kind))
    check(between(face?.radius, 0, 32), 'surface/radius', 'faces.' + kind + '.radius', 'Use a finite 0–32 pt default radius.')
  }
  for (const fw of names) {
    fields(bridges[fw], ['surface', 'step'], 'bridges.' + fw)
    recipe(bridges[fw], 'bridges.' + fw, false)
  }
  for (const fw of names) {
    const spec = frameworks[fw] ?? {}
    const prefix = 'frameworks.' + fw + '.'
    fields(spec, ['marker', 'haze', 'boundary', 'surfaces'], 'frameworks.' + fw)
    const cool = fw === 'AppKit'
    const tint = ([r, g, b], key) => check(cool ? r < g && g < b : r > g && g > b,
      'framework/tint', key, cool ? 'Use a cool AppKit tint.' : 'Use a warm SwiftUI tint, including paper and clip.')
    check(between(spec.boundary, 2 * Math.max(...innerSteps), 3), 'depth/boundary', prefix + 'boundary',
      'Framework boundaries must be at least twice the largest internal step and at most 3 units.')
    for (const key of ['marker', 'haze'])
      pair(spec[key], prefix + key)?.forEach((rgb, i) => tint(rgb, prefix + key + '.' + themes[i]))
    const levels = [new Map(), new Map()]
    for (const role of roles) {
      const token = prefix + 'surfaces.' + role
      pair(spec.surfaces?.[role], token)?.forEach((rgb, i) => {
        const key = token + '.' + themes[i]
        const range = Math.max(...rgb) - Math.min(...rgb)
        const neutralShell = cool && role === 'shell' && range === 0
        if (!neutralShell) tint(rgb, key)
        check((neutralShell || between(range, 6, 36)) && (i ? luminance(rgb) <= 0.075 : luminance(rgb) >= 0.82),
          'surface/quiet', key, 'Keep surfaces near paper, with a gentle, visible tint.')
        const level = luminance(rgb)
        check(![...levels[i].values()].includes(level), 'surface/levels', key, 'Keep surface roles distinct.')
        levels[i].set(role, level)
        readable(rgb, i, key)
      })
    }
    // The two AppKit whites can be close. It is the inset that separates the planes.
    levels.forEach((values, i) => {
      const delta = values.get('layout') - values.get('inset')
      check(i ? delta <= -0.008 : delta >= 0.05, 'surface/hierarchy', prefix + 'surfaces.inset.' + themes[i],
        'The inset must stand out from the layout in each theme.')
    })
  }

  const { soft, haze } = shadow
  fields(shadow, ['minSize', 'soft', 'haze'], 'shadow')
  check(between(shadow.minSize, 20, 64), 'shadow/size', 'shadow.minSize', 'Keep shadows off small controls.')
  for (const [key, s] of Object.entries({ soft, haze })) {
    const allowed = ['blur', 'spread', 'opacity', 'x', 'y']
    if (key === 'soft') allowed.push('groupOpacity')
    fields(s, allowed, 'shadow.' + key)
    check(between(s?.blur, 3, 18) && between(s?.opacity, 0.01, 0.25) && between(s?.spread, 0, 4) &&
      between(s?.x, -10, 0) && between(s?.y, 0, 10), 'shadow/soft', 'shadow.' + key,
    'Keep a soft, low-opacity shadow with a small offset.')
  }
  check(between(soft?.groupOpacity, 0.01, 0.15) && soft.groupOpacity > soft.opacity && haze?.blur > soft.blur,
    'shadow/group', 'shadow.soft.groupOpacity', 'Group heads need a stronger shadow and a broader haze.')
  const states = ['normal', 'ancestor', 'parent', 'selected']
  fields(stroke, [...states, 'spacerOpacity', 'halo'], 'stroke')
  for (const state of states) {
    const spec = stroke[state]
    check(between(spec?.width, 0.5, 2) && between(spec?.edge, 0.5, 2.5) && between(spec?.opacity, 0.1, 0.9) &&
      Object.keys(spec).every((k) => ['width', 'edge', 'opacity'].includes(k)), 'trail/outline', 'stroke.' + state,
    'Only width, edge and opacity are allowed. Do not recolor or fill selections.')
  }
  check(stroke.ancestor?.opacity < stroke.parent?.opacity && stroke.parent?.opacity < stroke.selected?.opacity &&
    stroke.normal?.width < stroke.ancestor?.width && stroke.ancestor?.width <= stroke.parent?.width &&
    stroke.parent?.width < stroke.selected?.width && between(stroke.spacerOpacity, 0, 0.35),
  'trail/order', 'stroke', 'Emphasis should increase towards the selected node.')
  check(Array.isArray(stroke.halo) && stroke.halo.length > 0 &&
    stroke.halo.every((s) => Array.isArray(s) && s.length === 2 && between(s[0], 1, 10) && between(s[1], 0, 0.1)) &&
    stroke.halo.reduce((n, s) => n + s[1], 0) <= 0.2, 'trail/halo', 'stroke.halo', 'Keep the combined halo opacity at most 0.2.')
  return issues
}

// Guard the component's authored palette, excluding external models, images and the SVG fragment IDs.
function lintSource(source) {
  const block = /^([ \t]*)const design\s*=\s*\{[\s\S]*?^\1\};?\s*$/m
  if (!block.test(source)) return [{ rule: 'tokens/source', token: 'design', message: 'Cannot locate the token block.' }]
  const outside = source.replace(block, (s) => s.replace(/[^\n]/g, ' '))
  const raw = /#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\s*\(/i
  const issues = []
  for (const [i, line] of outside.split('\n').entries()) {
    if (raw.test(line) && !line.trimStart().startsWith('//'))
      issues.push({ rule: 'tokens/no-raw-color', token: 'line ' + (i + 1), message: 'Use a theme pair from design.' })
  }
  return issues
}

module.exports = { lintDesign, lintSource }
if (require.main === module) {
  const file = path.resolve(__dirname, '..', asset)
  const { design } = require(file)
  const issues = [...lintDesign(design), ...lintSource(fs.readFileSync(file, 'utf8'))]
  for (const { rule, token, message } of issues) console.error(asset + ' [' + rule + '] ' + token + ' — ' + message)
  if (issues.length) process.exitCode = 1
  else console.log('Design lint passed · 三段留白 / Framework groups')
}
