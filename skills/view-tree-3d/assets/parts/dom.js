// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const exports = table ? (table['./dom.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

// Shadow DOM and SVG primitives. All geometric boxes are in window coordinates.
const theme = ([light, dark]) => 'light-dark(' + light + ', ' + dark + ')';
function html(p, tag, cls, txt) {
  const a = document.createElement(tag);
  if (cls) a.className = cls;
  if (txt !== undefined) a.textContent = txt;
  p.append(a);
  return a
}

function svg(p, tag, attrs = {}, txt) {
  const a = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) if (value !== undefined) a.setAttribute(key, value);
  if (txt !== undefined) a.textContent = txt;
  p.append(a);
  return a
}

const hair = 'var(--hair)';
const edge = 'var(--outline)';
const glowColor = 'var(--trail)';

const group = (parent, attrs) => svg(parent, 'g', attrs);
const rect = (parent, [x, y, width, height], attrs) =>
  svg(parent, 'rect', { x, y, width, height, fill: 'none', stroke: 'none', rx: 0, ...attrs });
const line = (parent, [x1, y1, x2, y2], attrs) =>
  svg(parent, 'line', { x1, y1, x2, y2, stroke: hair, ...attrs });
const path = (parent, d, stroke, width, attrs) =>
  svg(parent, 'path', { d, fill: 'none', stroke, 'stroke-width': width, ...attrs });
const label = (parent, x, y, text, cls = '') =>
  svg(parent, 'text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: cls }, text);

exports.edge = edge;
exports.glowColor = glowColor;
exports.group = group;
exports.hair = hair;
exports.html = html;
exports.label = label;
exports.line = line;
exports.path = path;
exports.rect = rect;
exports.svg = svg;
exports.theme = theme;
}
