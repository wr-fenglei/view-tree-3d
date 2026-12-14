import { design } from './design.mjs'
import { edge, glowColor, group, label, line, rect, svg } from './dom.mjs'
import { paintFace } from './faces.mjs'
import { clamp, project } from './projection.mjs'
import { controls } from './camera.mjs'

function canvas(parent, width, height, description) {
  parent.replaceChildren()
  const out = svg(parent, 'svg', {
    viewBox: [0, 0, width, height].join(' '),
    role: 'img',
    'aria-label': description,
    class: 'ri-fig tabular-nums',
  })
  svg(out, 'defs')
  return out
}

function halo(g, row) {
  const glow = group(g, { 'pointer-events': 'none', 'aria-hidden': 'true', 'data-glow': row.id })
  for (const [width, alpha] of design.stroke.halo) {
    rect(glow, row.frame, {
      stroke: glowColor, rx: row.layer.radius,
      'vector-effect': 'non-scaling-stroke',
      'stroke-width': width,
      'stroke-opacity': alpha,
    })
  }
  return glow
}

function drawPlane(assembly, row, kind, unit) {
  const { id: k, frame: box, layer } = row
  const g = group(assembly, {
    'data-pick': k, 'data-depth': row.d, 'data-xywh': box.join(','),
  })
  svg(g, 'title', {}, row.name)
  if (kind) g.dataset.trail = kind
  const color = kind ? glowColor : edge
  const stroke = design.stroke[kind || 'normal']
  const strength = stroke.opacity

  // Keep the halo behind this face so foreground planes naturally occlude it.
  const glow = kind ? halo(g, row) : null
  const wire = group(g)
  paintFace(g, wire, row, unit)
  // Back the trail locally, so a bright face or image cannot wash out its outline.
  const keyline = kind ? rect(g, box, {
    class: 'ri-keyline', stroke: 'var(--keyline)', rx: layer.radius,
    'stroke-width': stroke.width + 1.6, 'vector-effect': 'non-scaling-stroke',
    'pointer-events': 'none', 'aria-hidden': 'true',
  }) : null
  const shape = rect(g, box, { stroke: color, rx: layer.radius, class: 'ri-face', 'stroke-width': stroke.width })
  const onEdge = line(assembly, [0, 0, 0, 0], {
    stroke: color, 'stroke-width': stroke.edge,
    'data-pick': k, 'stroke-opacity': kind ? strength : 1,
  })
  return { g, wire, shape, k, box, d: layer.depth, onEdge, glow, keyline, strength, selected: kind === 'selected' }
}

export function buildScene(state, lineage) {
  const { el, host, visibility, ui } = state
  const p = el('stack')
  const W = p.clientWidth
  if (!W) return
  const H = Math.round(clamp(W * 1.06, 395, 590))
  const chain = [...lineage.keys()]
    .reverse()
    .map((k) => visibility.get(k).name)
    .join(' → ')
  const out = canvas(p, W, H, ui.scene(chain))
  const assembly = group(out, { id: 'ri-model' })
  const unit = parseFloat(getComputedStyle(host).fontSize) || 14
  const planes = []
  const ref = []
  for (const [key, row] of visibility) {
    if (!row.frame) continue
    ref.push({ box: row.frame, d: row.layer.depth })
    if (!row.blockedBy) planes.push(drawPlane(assembly, row, lineage.get(key), unit))
  }
  if (!planes.length) label(out, W / 2, H / 2, ui.allHidden, 'text-small')
  const depth = Math.max(...ref.map((item) => item.d))
  state.scene = { out, assembly, W, H, planes, ref, depth, sign: null }
  controls(state)
  project(state)
}
