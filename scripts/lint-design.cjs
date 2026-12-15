const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const tokenFile = 'src/design.mjs'
const frameworks = ['AppKit', 'SwiftUI']
const themes = ['light', 'dark']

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

function reporter() {
  const issues = []
  function check(ok, rule, token, message) {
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
  return { issues, check, fields, pair }
}

function checkTrail(check, colors) {
  const trail = colors.get('trail')
  if (!trail) return
  const [[r, g, b], [red, green, blue]] = trail
  check(b > r && r > g && b - g >= 40, 'trail/violet', 'ui.trail.light', 'Use violet for light selection.')
  check(blue >= red && red > green && red - green >= 55, 'trail/orchid', 'ui.trail.dark',
    'Use luminous orchid violet for dark selection.')
  const paper = colors.get('paper')?.[1]
  if (paper) check(contrast(trail[1], paper) >= 7, 'trail/contrast', 'ui.trail.dark',
    'Keep the night outline distinct from the background.')
}

function checkUI({ check, pair }, ui) {
  const required = ['ink', 'paper', 'trail', 'muted', 'titleBar', 'button', 'shadow', 'label', 'line']
  const colors = new Map()
  for (const key of new Set([...required, ...Object.keys(ui)]))
    colors.set(key, pair(ui[key], 'ui.' + key))
  function readable(rgb, i, token) {
    const ink = colors.get('ink')?.[i]
    if (ink) check(contrast(ink, rgb) >= 4.5, 'text/contrast', token, 'Main text needs contrast of at least 4.5:1.')
  }
  for (const key of ['paper', 'titleBar', 'button'])
    colors.get(key)?.forEach((rgb, i) => readable(rgb, i, 'ui.' + key + '.' + themes[i]))
  checkTrail(check, colors)
  return (rgb, i, token) => {
    const label = colors.get('label')?.[i]
    const paper = colors.get('paper')?.[i]
    if (!label || !paper) return
    // Floating labels get a paper-colored stroke at night, including over light jade.
    const backed = i === 1 && contrast(paper, rgb) >= 4.5 && contrast(label, paper) >= 4.5
    check(contrast(label, rgb) >= 4.5 || backed, 'text/contrast', token,
      'Labels need 4.5:1 contrast against the surface or a contrasting keyline.')
  }
}

function checkRecipes({ check, fields }, { faces, groupInset }, bridges, roles) {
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
  for (const fw of frameworks) {
    fields(bridges[fw], ['surface', 'step'], 'bridges.' + fw)
    recipe(bridges[fw], 'bridges.' + fw, false)
  }
  return Math.max(...innerSteps)
}

function tinted(fw, [r, g, b], i) {
  if (fw === 'AppKit') return r < g && g < b
  if (i === 0) return r > g && g > b
  return Math.min(g, b) - r >= 25 && Math.abs(g - b) <= 22
}

function quiet(fw, rgb, i, role) {
  const range = Math.max(...rgb) - Math.min(...rgb)
  const level = luminance(rgb)
  if (i === 0) {
    const neutral = fw === 'AppKit' && role === 'shell' && range === 0
    return (neutral || between(range, 6, 48)) && level >= 0.82
  }
  const jade = fw === 'SwiftUI' && ['inset', 'content'].includes(role)
  const limit = fw === 'AppKit' ? 0.11 : 0.18
  return between(range, 20, 116) && between(level, 0.015, jade ? 0.58 : limit)
}

function checkFramework({ check, fields, pair }, fw, spec, { roles, maxStep, readable }) {
  const prefix = 'frameworks.' + fw + '.'
  fields(spec, ['marker', 'haze', 'boundary', 'surfaces'], 'frameworks.' + fw)
  const tint = (rgb, i, key) => check(tinted(fw, rgb, i), 'framework/tint', key,
    'Use blue for AppKit, warm SwiftUI in daylight and teal SwiftUI at night.')
  check(between(spec.boundary, 2 * maxStep, 3), 'depth/boundary', prefix + 'boundary',
    'Framework boundaries must be at least twice the largest internal step and at most 3 units.')
  pair(spec.marker, prefix + 'marker')?.forEach((rgb, i) => tint(rgb, i, prefix + 'marker.' + themes[i]))
  const haze = pair(spec.haze, prefix + 'haze')
  if (haze) {
    tint(haze[0], 0, prefix + 'haze.light')
    check(haze[1].every(c => c === 0), 'shadow/night', prefix + 'haze.dark', 'Use black group shadows at night.')
  }
  const levels = [new Map(), new Map()]
  for (const role of roles) {
    const token = prefix + 'surfaces.' + role
    pair(spec.surfaces?.[role], token)?.forEach((rgb, i) => {
      const key = token + '.' + themes[i]
      const neutralShell = i === 0 && fw === 'AppKit' && role === 'shell' && new Set(rgb).size === 1
      if (!neutralShell) tint(rgb, i, key)
      const level = luminance(rgb)
      check(quiet(fw, rgb, i, role), 'surface/quiet', key, 'Keep bright night tones for SwiftUI insets and content.')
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

function softShadow(spec) {
  return between(spec?.blur, 3, 18) && between(spec?.opacity, 0.01, 0.25) &&
    between(spec?.spread, 0, 4) && between(spec?.x, -10, 0) && between(spec?.y, 0, 10)
}

function checkShadow({ check, fields }, shadow) {
  const { soft, haze } = shadow
  fields(shadow, ['minSize', 'soft', 'haze'], 'shadow')
  check(between(shadow.minSize, 20, 64), 'shadow/size', 'shadow.minSize', 'Keep shadows off small controls.')
  for (const [key, spec] of Object.entries({ soft, haze })) {
    const allowed = ['blur', 'spread', 'opacity', 'x', 'y']
    if (key === 'soft') allowed.push('groupOpacity')
    fields(spec, allowed, 'shadow.' + key)
    check(softShadow(spec), 'shadow/soft', 'shadow.' + key, 'Keep a soft, low-opacity shadow with a small offset.')
  }
  check(between(soft?.groupOpacity, 0.01, 0.15) && soft.groupOpacity > soft.opacity && haze?.blur > soft.blur,
    'shadow/group', 'shadow.soft.groupOpacity', 'Group heads need a stronger shadow and a broader haze.')
}

function orderedStroke({ normal, ancestor, parent, selected, spacerOpacity }) {
  if (!normal || !ancestor || !parent || !selected) return false
  return ancestor.opacity < parent.opacity && parent.opacity < selected.opacity &&
    normal.width < ancestor.width && ancestor.width <= parent.width && parent.width < selected.width &&
    between(spacerOpacity, 0, 0.35)
}

function validHalo(halo) {
  return Array.isArray(halo) && halo.length > 0 &&
    halo.every((s) => Array.isArray(s) && s.length === 2 && between(s[0], 1, 10) && between(s[1], 0, 0.1)) &&
    halo.reduce((n, s) => n + s[1], 0) <= 0.2
}

function checkStroke({ check, fields }, stroke) {
  const states = ['normal', 'ancestor', 'parent', 'selected']
  fields(stroke, [...states, 'spacerOpacity', 'halo'], 'stroke')
  for (const state of states) {
    const spec = stroke[state]
    check(between(spec?.width, 0.5, 2) && between(spec?.edge, 0.5, 2.5) && between(spec?.opacity, 0.1, 0.9) &&
      Object.keys(spec).every((k) => ['width', 'edge', 'opacity'].includes(k)), 'trail/outline', 'stroke.' + state,
      'Only width, edge and opacity are allowed. Do not recolor or fill selections.')
  }
  check(orderedStroke(stroke), 'trail/order', 'stroke', 'Emphasis should increase towards the selected node.')
  check(validHalo(stroke.halo), 'trail/halo', 'stroke.halo', 'Keep the combined halo opacity at most 0.2.')
}

function surfaceRoles(palettes) {
  const roles = new Set(['shell', 'layout', 'inset', 'content'])
  for (const fw of frameworks) {
    for (const role of Object.keys(palettes[fw]?.surfaces ?? {})) roles.add(role)
  }
  return roles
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
  const { ui, frameworks: palettes, bridges, shadow, stroke } = design
  const audit = reporter()
  const readable = checkUI(audit, ui)
  audit.fields(palettes, frameworks, 'frameworks')
  audit.fields(bridges, frameworks, 'bridges')
  const roles = surfaceRoles(palettes)
  const maxStep = checkRecipes(audit, design, bridges, roles)
  for (const fw of frameworks)
    checkFramework(audit, fw, palettes[fw] ?? {}, { roles, maxStep, readable })
  checkShadow(audit, shadow)
  checkStroke(audit, stroke)
  return audit.issues
}

// Only the exported token object in the designated module may declare raw colors.
function lintSource(source, filename = '') {
  const block = /^([ \t]*)export const design\s*=\s*\{[\s\S]*?^\1\};?\s*$/m
  if (filename === tokenFile && !block.test(source)) {
    return [{ rule: 'tokens/source', token: 'design', message: 'Cannot locate the token block.' }]
  }
  const outside = filename === tokenFile ? source.replace(block, (s) => s.replace(/[^\n]/g, ' ')) : source
  const raw = /#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\s*\(/i
  const issues = []
  for (const [i, line] of outside.split('\n').entries()) {
    if (raw.test(line) && !line.trimStart().startsWith('//'))
      issues.push({ rule: 'tokens/no-raw-color', token: 'line ' + (i + 1), message: 'Use a theme pair from design.' })
  }
  return issues
}

function* sourceFiles(dir) {
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const filename = dir + '/' + entry.name
    if (entry.isDirectory()) yield* sourceFiles(filename)
    else if (entry.isFile() && /\.(?:[cm]?js|css)$/i.test(entry.name)) yield filename
  }
}

async function main() {
  const { design } = await import('../src/design.mjs')
  const issues = lintDesign(design).map((issue) => ({ ...issue, file: tokenFile }))
  for (const file of sourceFiles('src')) {
    const source = fs.readFileSync(path.join(root, file), 'utf8')
    for (const issue of lintSource(source, file)) issues.push({ ...issue, file })
  }
  for (const { file, rule, token, message } of issues) console.error(file + ' [' + rule + '] ' + token + ' — ' + message)
  if (issues.length) process.exitCode = 1
  else console.log('Design lint passed · 三段留白 / Framework groups')
}

module.exports = { lintDesign, lintSource }
if (require.main === module) {
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
