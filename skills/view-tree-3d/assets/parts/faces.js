// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const require = table ? name => table[name] : module.require.bind(module);
const exports = table ? (table['./faces.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

const design = require('./design.js');
const dom = require('./dom.js');
const shadows = require('./shadows.js');

// Drawing a face never depends on selection. All coordinates are in window points.
function drawSurface(g, wire, row) {
  const { layer, kind, framework, frame } = row;
  const colors = design.design.frameworks[framework];
  if (layer.shadow) {
    shadows.drawShadow(wire, row, 'soft', design.design.ui.shadow);
    if (layer.groupStart) shadows.drawShadow(wire, row, 'haze', colors.haze);
  }
  // In the assembled view only opaque backgrounds remain.
  const target = kind === 'window' || kind === 'paper' || kind === 'scroll' ? g : wire;
  dom.rect(target, frame, {
    fill: dom.theme(colors.surfaces[layer.surface]), rx: layer.radius, 'data-surface': layer.surface,
  });
}

function faceText(g, [x, y], str, width, unit) {
  const text = dom.label(g, 0, 0, str);
  const natural = text.getComputedTextLength() || unit * str.length;
  const scale = Math.min(13 / unit, width / natural);
  text.setAttribute('transform', `translate(${x} ${y}) scale(${scale} ${scale})`);
  return text
}

function drawWindow(g, { frame, layer, text }, unit) {
  const [x, y, w, h] = frame;
  const bar = Math.min(32, h);
  const fill = dom.theme(design.design.ui.titleBar);
  dom.rect(g, frame, { stroke: dom.edge, rx: layer.radius, class: 'ri-face' });
  dom.rect(g, [x, y, w, bar], { fill, rx: Math.min(bar / 2, layer.radius) });
  dom.rect(g, [x, y + bar / 2, w, bar / 2], { fill });
  dom.line(g, [x, y + bar, x + w, y + bar], { 'stroke-width': 1.2 });
  if (w > 100 && bar > 14) {
    for (let i = 0; i < 3; i++) {
      dom.svg(g, 'circle', {
        cx: x + 21 + i * 22, cy: y + bar / 2, r: 6.5,
        fill: `color-mix(in srgb,var(--ink) ${27 + 9 * i}%,var(--paper))`,
      });
    }
  }
  if (text) faceText(g, [x + w / 2, y + bar / 2], text, Math.min(w * 0.57, text.length * 13), unit);
}

function drawControl(g, row, unit) {
  const [x, y, w, h] = row.frame;
  const button = row.kind === 'button';
  if (button) {
    dom.rect(g, row.frame, { fill: dom.theme(design.design.ui.button), stroke: dom.hair, rx: row.layer.radius, 'stroke-width': 1 });
  }
  const str = row.text || row.name;
  const width = Math.min(Math.max(1, w - (button ? 16 : 0)), str.length * Math.min(h * 0.85, 13));
  const text = faceText(g, [x + w / 2, y + h / 2], str, width, unit);
  if (!button) text.classList.add('ri-label');
}

function paintFace(g, wire, row, unit) {
  const { kind, layer, frame } = row;
  if (layer.surface) drawSurface(g, wire, row);
  if (kind === 'window') {
    drawWindow(g, row, unit);
  } else if (kind === 'scroll' || (kind === 'paper' && layer.surface === 'inset')) {
    dom.rect(g, frame, {
      class: 'ri-face', rx: layer.radius, stroke: kind === 'scroll' ? dom.hair : dom.edge,
      'stroke-width': kind === 'scroll' ? 0.8 : 0.9,
    });
  } else if (kind === 'label' || kind === 'button') {
    drawControl(g, row, unit);
  } else if (kind === 'image') {
    const [x, y, width, height] = frame;
    dom.svg(g, 'image', { x, y, width, height, href: row.src, preserveAspectRatio: 'none' });
  }
}

exports.paintFace = paintFace;
}
