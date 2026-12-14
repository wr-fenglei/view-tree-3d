// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const require = table ? name => table[name] : module.require.bind(module);
const exports = table ? (table['./shadows.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

const design = require('./design.js');
const dom = require('./dom.js');

// Samples of the Gaussian edge profile at half-sigma intervals, from -2.5σ to +3σ.
// Only the edges and corners need gradients, even at the maximum zoom.
const coverage = [0.994, 0.977, 0.933, 0.841, 0.691, 0.5, 0.309, 0.159, 0.067, 0.023, 0.006, 0];

function gradients(defs, colors, radius, blur) {
  const [day, night] = colors;
  const id = 'ri-shadow-' + [day.slice(1), night.slice(1), radius, blur].join('-');
  const size = radius + 3 * blur;
  if (!defs.ownerSVGElement.getElementById(id)) {
    const edge = dom.svg(defs, 'linearGradient', { id });
    const corner = dom.svg(defs, 'radialGradient', { id: id + '-corner', cx: 0, cy: 0, r: 1 });
    // WebKit can cache stale stop colors on href-linked gradients when switching themes.
    coverage.forEach((alpha, i) => {
      const offset = (radius + (i - 5) * blur / 2) / size;
      if (offset < 0) return
      const stop = { offset, 'stop-color': dom.theme(colors), 'stop-opacity': alpha };
      dom.svg(edge, 'stop', stop);
      dom.svg(corner, 'stop', stop);
    });
  }
  return { edge: 'url(#' + id + ')', corner: 'url(#' + id + '-corner)', size }
}

// Each strip and quarter circle starts at the inner box and fades outwards.
function surround(g, [x, y, w, h], { edge, corner, size }) {
  for (const dx of [-1, 1]) {
    const left = dx < 0 ? x : x + w;
    dom.rect(g, [0, 0, size, h], { fill: edge, transform: `translate(${left} ${y}) scale(${dx} 1)` });
    for (const dy of [-1, 1]) {
      const top = dy < 0 ? y : y + h;
      dom.rect(g, [0, 0, size, size], { fill: corner, transform: `translate(${left} ${top}) scale(${dx} ${dy})` });
    }
  }
  for (const dy of [-1, 1]) {
    const top = dy < 0 ? y : y + h;
    dom.rect(g, [0, 0, size, w], { fill: edge, transform: `matrix(0 ${dy} 1 0 ${x} ${top})` });
  }
}

function drawShadow(wire, row, type, colors) {
  const [x, y, w, h] = row.frame;
  const { spread, blur, x: dx, y: dy, opacity, groupOpacity } = design.design.shadow[type];
  const radius = Math.min(w / 2 + spread, h / 2 + spread, Math.hypot(row.layer.radius + spread, 1.5 * blur));
  const inset = radius - spread;
  const inner = [x + dx + inset, y + dy + inset, w - 2 * inset, h - 2 * inset];
  const color = dom.theme(colors);
  const shadow = dom.group(wire, {
    'data-shadow': type, 'pointer-events': 'none', 'aria-hidden': 'true',
    'fill-opacity': row.layer.groupStart ? groupOpacity ?? opacity : opacity,
  });
  dom.rect(shadow, inner, { fill: color });
  surround(shadow, inner, gradients(wire.ownerSVGElement.querySelector('defs'), colors, radius, blur));
}

exports.drawShadow = drawShadow;
}
