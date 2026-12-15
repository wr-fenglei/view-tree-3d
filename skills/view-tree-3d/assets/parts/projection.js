// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const require = table ? name => table[name] : module.require.bind(module);
const exports = table ? (table['./projection.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

const design = require('./design.js');
const model = require('./model.js');

const clamp = (x, l, r) => Math.min(r, Math.max(l, x));

function focusBox(state, key) {
  const row = state.visibility.get(key);
  if (!row?.frame) return null
  const [x, y, w, h] = row.focus || row.frame;
  return { x, y, w, h, depth: row.layer.depth }
}

function focusPoint(state) {
  const box = focusBox(state, state.lens.pivot);
  return box ? [box.x + box.w / 2, box.y + box.h / 2, box.depth * state.camera.gap] : null
}

function viewVolume({ scene, windowFrame, el }) {
  const { W, H, depth, volume } = scene;
  if (volume) return volume
  // Reserve room for the full depth once. Gap changes only the positions along Z.
  const x = windowFrame[2] / 2;
  const y = windowFrame[3] / 2;
  const z = (depth * Number(el('gap').max)) / 2;
  const radiusX = Math.hypot(x, z);
  const radiusY = Math.hypot(x, y, z);
  // Extra horizontal space should reveal more of the scene without shrinking the planes.
  const margin = Math.max(12, Math.round(Math.min(W, H) * 0.035));
  const base = model.scaleBasis * Math.min((W / 2 - margin) / radiusX, (H / 2 - margin) / radiusY, 1.15);
  scene.volume = { x, y, base };
  return scene.volume
}

// Orthographic projection after Y and X rotation. Input frames stay in window coordinates.
function basis({ yaw, pitch }) {
  const theta = (yaw * Math.PI) / 180;
  const phi = (pitch * Math.PI) / 180;
  const a = Math.cos(theta);
  const b = Math.sin(theta) * Math.sin(phi);
  const c = 0;
  const d = Math.cos(phi);
  const u = Math.sin(theta);
  const v = -a * Math.sin(phi);
  return { a, b, c, d, u, v, normal: a * d }
}

// Hidden planes still count towards pan limits. Bounds never determine zoom or pivot.
function projectedBounds(ref, gap, { a, b, c, d, u, v }) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const item of ref) {
    const z = item.d * gap;
    const [x, y, w, h] = item.box;
    for (const xx of [x, x + w]) {
      for (const yy of [y, y + h]) {
        const px = xx * a + yy * c + z * u;
        const py = xx * b + yy * d + z * v;
        left = Math.min(left, px);
        right = Math.max(right, px);
        top = Math.min(top, py);
        bottom = Math.max(bottom, py);
      }
    }
  }
  return { left, right, top, bottom }
}

function positionView(state, axes, offset) {
  const { camera, scene, lens } = state;
  const { a, b, c, d, u, v } = axes;
  const { W, H, depth, ref } = scene;
  const volume = viewVolume(state);
  const factor = (volume.base * lens.pct) / 100;
  const midZ = (depth * camera.gap) / 2;
  const midX = volume.x * a + volume.y * c + midZ * u;
  const midY = volume.x * b + volume.y * d + midZ * v;
  const { left, right, top, bottom } = projectedBounds(ref, camera.gap, axes);
  const anchor = focusPoint(state);
  const t = clamp((lens.pct - 100) / 100, 0, 1);
  const lock = t * t * (3 - 2 * t);
  const ax = anchor ? factor * lock * (midX - (anchor[0] * a + anchor[1] * c + anchor[2] * u)) : 0;
  const ay = anchor ? factor * lock * (midY - (anchor[0] * b + anchor[1] * d + anchor[2] * v)) : 0;
  const limitX = (x) => clamp(x, (midX - right) * factor, (midX - left) * factor);
  const limitY = (y) => clamp(y, (midY - bottom) * factor, (midY - top) * factor);
  if (offset) {
    lens.px = (limitX(offset.x) - ax) / W;
    lens.py = (limitY(offset.y) - ay) / H;
  }
  const panX = limitX(ax + lens.px * W);
  const panY = limitY(ay + lens.py * H);
  scene.move = { x: panX, y: panY, pct: lens.pct };
  const cx = W / 2 - factor * midX + panX;
  const cy = H / 2 - factor * midY + panY;
  const coord = (x, y, z) => [
    cx + (a * x + c * y + u * z) * factor,
    cy + (b * x + d * y + v * z) * factor,
  ];
  return { factor, coord }
}

function orderPlanes(scene, gap, normal) {
  const sign = gap === 0 ? 0 : normal < 0 ? -1 : 1;
  if (scene.sign === sign) return
  const { planes, assembly } = scene;
  const sorted = sign === 0 ? planes : [...planes].sort((l, r) => sign * (l.d - r.d));
  for (const plane of sorted) assembly.append(plane.g, plane.onEdge);
  scene.sign = sign;
}

function stylePlane(plane, spacer, separation) {
  const { wire, glow, shape, g, strength, selected } = plane;
  wire.setAttribute('opacity', separation);
  const light = (selected ? 1 : separation) * strength;
  if (glow) glow.setAttribute('opacity', light);
  if (plane.keyline) plane.keyline.setAttribute('stroke-opacity', light);
  const idleOpacity = spacer ? design.design.stroke.spacerOpacity : strength;
  shape.setAttribute('stroke-opacity', glow ? light : separation * idleOpacity);
  const transparent = spacer && separation === 0;
  shape.setAttribute('pointer-events', transparent ? 'none' : 'all');
  g.style.pointerEvents = transparent ? 'none' : '';
}

// A plane viewed exactly edge-on has a singular transform. Draw the two outermost points.
function drawEdge({ box, onEdge }, coord, z, axis) {
  const [x, y, w, h] = box;
  const points = [
    coord(x, y, z),
    coord(x + w, y, z),
    coord(x + w, y + h, z),
    coord(x, y + h, z),
  ];
  points.sort((p, q) => p[axis] - q[axis]);
  onEdge.setAttribute('x1', points[0][0]);
  onEdge.setAttribute('y1', points[0][1]);
  onEdge.setAttribute('x2', points[3][0]);
  onEdge.setAttribute('y2', points[3][1]);
}

function project(state, offset) {
  if (!state.scene) return
  stageView(state, offset);
  paintView(state);
}

// Clamp every input sample against the previous one, even when several arrive per frame.
function stageView(state, offset) {
  const axes = basis(state.camera);
  state.scene.pendingView = { axes, ...positionView(state, axes, offset) };
}

function paintView({ scene, camera, visibility }) {
  if (!scene?.pendingView) return
  const { axes, factor, coord } = scene.pendingView;
  scene.pendingView = null;
  const { gap } = camera;
  const { a, b, c, d, u, v, normal } = axes;
  orderPlanes(scene, gap, normal);
  const edgeOn = Math.abs(normal) < 0.00001;
  const edgeAxis = Math.abs(a) > 0.0001 ? 0 : 1;
  const separation = clamp((Math.hypot(u, v) * gap * factor) / 14, 0, 1);
  const matrix = [a * factor, b * factor, c * factor, d * factor];
  for (const plane of scene.planes) {
    const { g, k, onEdge } = plane;
    const z = plane.d * gap;
    const [dx, dy] = coord(0, 0, z);
    g.setAttribute('transform', 'matrix(' + [...matrix, dx, dy].join(' ') + ')');
    if (gap !== scene.gap) g.setAttribute('data-z', z);
    if (separation !== scene.separation) stylePlane(plane, visibility.get(k).kind === 'spacer', separation);
    if (edgeOn !== scene.edgeOn) {
      g.style.display = edgeOn ? 'none' : '';
      onEdge.style.display = edgeOn ? '' : 'none';
    }
    if (edgeOn) drawEdge(plane, coord, z, edgeAxis);
  }
  scene.gap = gap;
  scene.separation = separation;
  scene.edgeOn = edgeOn;
}

exports.clamp = clamp;
exports.focusBox = focusBox;
exports.paintView = paintView;
exports.project = project;
exports.stageView = stageView;
exports.viewVolume = viewVolume;
}
