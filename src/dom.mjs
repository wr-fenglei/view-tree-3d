// Shadow DOM and SVG primitives. All geometric boxes are in window coordinates.
export const theme = ([light, dark]) => 'light-dark(' + light + ', ' + dark + ')'
export function html(p, tag, cls, txt) {
  const a = document.createElement(tag)
  if (cls) a.className = cls
  if (txt !== undefined) a.textContent = txt
  p.append(a)
  return a
}

export function svg(p, tag, attrs = {}, txt) {
  const a = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key, value] of Object.entries(attrs)) if (value !== undefined) a.setAttribute(key, value)
  if (txt !== undefined) a.textContent = txt
  p.append(a)
  return a
}

export const hair = 'var(--hair)'
export const edge = 'var(--outline)'
export const glowColor = 'var(--trail)'

export const group = (parent, attrs) => svg(parent, 'g', attrs)
export const rect = (parent, [x, y, width, height], attrs) =>
  svg(parent, 'rect', { x, y, width, height, fill: 'none', stroke: 'none', rx: 0, ...attrs })
export const line = (parent, [x1, y1, x2, y2], attrs) =>
  svg(parent, 'line', { x1, y1, x2, y2, stroke: hair, ...attrs })
export const path = (parent, d, stroke, width, attrs) =>
  svg(parent, 'path', { d, fill: 'none', stroke, 'stroke-width': width, ...attrs })
export const label = (parent, x, y, text, cls = '') =>
  svg(parent, 'text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: cls }, text)
