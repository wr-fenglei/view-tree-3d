// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const require = table ? name => table[name] : module.require.bind(module);
const exports = table ? (table['./scene.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

const design = require('./design.js');
const dom = require('./dom.js');
const faces = require('./faces.js');
const projection = require('./projection.js');
const camera = require('./camera.js');

function canvas(parent, width, height, description) {
  parent.replaceChildren();
  const out = dom.svg(parent, 'svg', {
    viewBox: [0, 0, width, height].join(' '),
    role: 'img',
    'aria-label': description,
    class: 'ri-fig tabular-nums',
  });
  dom.svg(out, 'defs');
  return out
}

function halo(g, row) {
  const glow = dom.group(g, { 'pointer-events': 'none', 'aria-hidden': 'true', 'data-glow': row.id });
  for (const [width, alpha] of design.design.stroke.halo) {
    dom.rect(glow, row.frame, {
      stroke: dom.glowColor, rx: row.layer.radius,
      'vector-effect': 'non-scaling-stroke',
      'stroke-width': width,
      'stroke-opacity': alpha,
    });
  }
  return glow
}

function drawPlane(assembly, row, kind, unit) {
  const { id: k, frame: box, layer } = row;
  const g = dom.group(assembly, {
    'data-pick': k, 'data-depth': row.d, 'data-xywh': box.join(','),
  });
  dom.svg(g, 'title', {}, row.name);
  if (kind) g.dataset.trail = kind;
  const color = kind ? dom.glowColor : dom.edge;
  const stroke = design.design.stroke[kind || 'normal'];
  const strength = stroke.opacity;

  // Keep the halo behind this face so foreground planes naturally occlude it.
  const glow = kind ? halo(g, row) : null;
  const wire = dom.group(g);
  faces.paintFace(g, wire, row, unit);
  // Back the trail locally, so a bright face or image cannot wash out its outline.
  const keyline = kind ? dom.rect(g, box, {
    class: 'ri-keyline', stroke: 'var(--keyline)', rx: layer.radius,
    'stroke-width': stroke.width + 1.6, 'vector-effect': 'non-scaling-stroke',
    'pointer-events': 'none', 'aria-hidden': 'true',
  }) : null;
  const shape = dom.rect(g, box, { stroke: color, rx: layer.radius, class: 'ri-face', 'stroke-width': stroke.width });
  const onEdge = dom.line(assembly, [0, 0, 0, 0], {
    stroke: color, 'stroke-width': stroke.edge,
    'data-pick': k, 'stroke-opacity': kind ? strength : 1,
  });
  return { g, wire, shape, k, box, d: layer.depth, onEdge, glow, keyline, strength, selected: kind === 'selected' }
}

function buildScene(state, lineage) {
  const { el, host, visibility, ui } = state;
  const p = el('stack');
  const W = p.clientWidth;
  if (!W) return
  const H = Math.round(projection.clamp(W * 1.06, 395, 590));
  const chain = [...lineage.keys()]
    .reverse()
    .map((k) => visibility.get(k).name)
    .join(' → ');
  const out = canvas(p, W, H, ui.scene(chain));
  const assembly = dom.group(out, { id: 'ri-model' });
  const unit = parseFloat(getComputedStyle(host).fontSize) || 14;
  const planes = [];
  const ref = [];
  for (const [key, row] of visibility) {
    if (!row.frame) continue
    ref.push({ box: row.frame, d: row.layer.depth });
    if (!row.blockedBy) planes.push(drawPlane(assembly, row, lineage.get(key), unit));
  }
  if (!planes.length) dom.label(out, W / 2, H / 2, ui.allHidden, 'text-small');
  const depth = Math.max(...ref.map((item) => item.d));
  state.scene = { out, assembly, W, H, planes, ref, depth, sign: null };
  camera.controls(state);
  projection.project(state);
}

exports.buildScene = buildScene;
}
