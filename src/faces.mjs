import { design } from './design.mjs'
import { edge, hair, label, line, rect, svg, theme } from './dom.mjs'

// Drawing a face never depends on selection. All coordinates are in window points.
function drawShadow(wire, row, type, color) {
  const [x, y, w, h] = row.frame
  const spec = design.shadow[type]
  const s = spec.spread
  const box = [x + spec.x - s, y + spec.y - s, w + 2 * s, h + 2 * s]
  rect(wire, box, {
    fill: theme(color), rx: row.layer.radius + s,
    opacity: row.layer.groupStart ? spec.groupOpacity ?? spec.opacity : spec.opacity,
    filter: 'url(#ri-' + type + ')',
    'pointer-events': 'none',
  })
}

function drawSurface(g, wire, row) {
  const { layer, kind, framework, frame } = row
  const colors = design.frameworks[framework]
  if (layer.shadow) {
    drawShadow(wire, row, 'soft', design.ui.shadow)
    if (layer.groupStart) drawShadow(wire, row, 'haze', colors.haze)
  }
  // In the assembled view only opaque backgrounds remain.
  const target = kind === 'window' || kind === 'paper' || kind === 'scroll' ? g : wire
  rect(target, frame, {
    fill: theme(colors.surfaces[layer.surface]), rx: layer.radius, 'data-surface': layer.surface,
  })
}

function faceText(g, [x, y], str, width, unit) {
  const text = label(g, 0, 0, str)
  const natural = text.getComputedTextLength() || unit * str.length
  const scale = Math.min(13 / unit, width / natural)
  text.setAttribute('transform', `translate(${x} ${y}) scale(${scale} ${scale})`)
}

function drawWindow(g, { frame, layer, text }, unit) {
  const [x, y, w, h] = frame
  const bar = Math.min(32, h)
  const fill = theme(design.ui.titleBar)
  rect(g, frame, { stroke: edge, rx: layer.radius, class: 'ri-face' })
  rect(g, [x, y, w, bar], { fill, rx: Math.min(bar / 2, layer.radius) })
  rect(g, [x, y + bar / 2, w, bar / 2], { fill })
  line(g, [x, y + bar, x + w, y + bar], { 'stroke-width': 1.2 })
  if (w > 100 && bar > 14) {
    for (let i = 0; i < 3; i++) {
      svg(g, 'circle', {
        cx: x + 21 + i * 22, cy: y + bar / 2, r: 6.5,
        fill: `color-mix(in srgb,var(--ink) ${27 + 9 * i}%,var(--paper))`,
      })
    }
  }
  if (text) faceText(g, [x + w / 2, y + bar / 2], text, Math.min(w * 0.57, text.length * 13), unit)
}

function drawControl(g, row, unit) {
  const [x, y, w, h] = row.frame
  const button = row.kind === 'button'
  if (button) {
    rect(g, row.frame, { fill: theme(design.ui.button), stroke: hair, rx: row.layer.radius, 'stroke-width': 1 })
  }
  const str = row.text || row.name
  const width = Math.min(Math.max(1, w - (button ? 16 : 0)), str.length * Math.min(h * 0.85, 13))
  faceText(g, [x + w / 2, y + h / 2], str, width, unit)
}

export function paintFace(g, wire, row, unit) {
  const { kind, layer, frame } = row
  if (layer.surface) drawSurface(g, wire, row)
  if (kind === 'window') {
    drawWindow(g, row, unit)
  } else if (kind === 'scroll' || (kind === 'paper' && layer.surface === 'inset')) {
    rect(g, frame, {
      class: 'ri-face', rx: layer.radius, stroke: kind === 'scroll' ? hair : edge,
      'stroke-width': kind === 'scroll' ? 0.8 : 0.9,
    })
  } else if (kind === 'label' || kind === 'button') {
    drawControl(g, row, unit)
  } else if (kind === 'image') {
    const [x, y, width, height] = frame
    svg(g, 'image', { x, y, width, height, href: row.src, preserveAspectRatio: 'none' })
  }
}
