// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const require = table ? name => table[name] : module.require.bind(module);
const exports = table ? (table['./model.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

const design = require('./design.js');

const initialPose = { yaw: 27, pitch: -9, gap: 90 };
const scaleBasis = 2.2;
const minZoom = 100 / scaleBasis;
const maxZoom = 1200;

const textFields = ['name', 'role', 'source', 'detail', 'badge', 'text'];

function isText(value, required) {
  const valid = (s) => typeof s === 'string' && (!required || s.trim().length > 0);
  if (valid(value)) return true
  if (value == null) return !required
  if (typeof value !== 'object' || Array.isArray(value)) return false
  const entries = Object.entries(value);
  return entries.length > 0 && entries.every(([key, s]) => (key === 'zh' || key === 'en') && valid(s))
}

function localizedRow(row, lang) {
  const result = { ...row };
  for (const field of textFields) {
    const value = row[field];
    if (value && typeof value === 'object') result[field] = value[lang] ?? value.en ?? value.zh;
  }
  return result
}

function layerStep(row, parent, bridge, role) {
  if (row.framework !== parent.framework) return design.design.frameworks[row.framework].boundary
  if (row.kind === 'panel' && !bridge && parent.layer.groupStart) return design.design.groupInset
  // Keep scroll indicators on the same plane as the viewport they describe.
  if (row.kind === 'spacer' && parent.kind === 'scroll') return design.design.faces.clip.step
  return role.step
}

function layerFor(row, parent) {
  const { kind, framework, frame, children = [] } = row;
  const groupStart = !parent || framework !== parent.framework;
  const face = design.design.faces[kind];
  const compact = Math.min(frame[2], frame[3]) < design.design.shadow.minSize;
  const bridge = (kind === 'panel' || kind === 'paper') &&
    children.some((child) => child?.frame && child.framework !== framework);
  const role = bridge ? design.design.bridges[framework] : face;
  const surface = groupStart && kind === 'panel' ? 'shell' : role.surface;
  return {
    depth: parent ? parent.layer.depth + layerStep(row, parent, bridge, role) : 0,
    groupStart,
    surface,
    shadow: surface !== null && !compact,
    radius: row.radius ?? face.radius,
  }
}

function need(test, message) {
  if (!test) throw new TypeError(message)
}

const validBox = (f) =>
  Array.isArray(f) && f.length === 4 && [...f].every(Number.isFinite) && f[2] > 0 && f[3] > 0;

function validateGeometry(item, parent) {
  const { frame, id } = item;
  need(
    validBox(frame) || (parent && frame === null),
    'Invalid [x,y,width,height] or missing frame: ' + id,
  );
  need(!parent || parent.frame || !frame, 'Visible node inside a nil branch: ' + id);
  if (!parent) need(frame[0] === 0 && frame[1] === 0, 'Root must start at [0,0]');
  if (item.focus != null) need(validBox(item.focus), 'Invalid focus: ' + id);
  if (item.radius != null) need(Number.isFinite(item.radius) && item.radius >= 0, 'Invalid radius: ' + id);
}

function isEmbeddedImage(src) {
  if (typeof src !== 'string') return false
  const match = /^data:image\/(?:png|jpeg|webp|svg\+xml);base64,([\da-z+/]+)(={0,2})$/i.exec(src);
  if (!match) return false
  const [, data, padding] = match;
  return padding ? (data.length + padding.length) % 4 === 0 : data.length % 4 !== 1
}

function validateContent(item, kind) {
  const { id } = item;
  for (const field of textFields) {
    need(isText(item[field], field === 'name'), 'Invalid ' + field + ': ' + id);
  }
  if (kind === 'image') need(isEmbeddedImage(item.src), 'Image needs an embedded base64 image: ' + id);
}

function validateNode(item, parent, rows) {
  need(item && typeof item === 'object', 'Each node must be an object');
  const { id, frame, framework, children = [], kind = 'panel' } = item;
  need(typeof id === 'string' && id.trim() && !rows.has(id), 'Expected a unique node id: ' + id);
  need(['AppKit', 'SwiftUI'].includes(framework), 'Invalid framework: ' + id);
  need(typeof kind === 'string' && Object.hasOwn(design.design.faces, kind), 'Invalid kind: ' + id);
  validateGeometry(item, parent);
  validateContent(item, kind);
  need(Array.isArray(children), 'Expected children array: ' + id);
  return { id, frame, kind, children }
}

function collectRows(root) {
  const rows = new Map();
  function visit(item, parent, d) {
    const { id, frame, kind, children } = validateNode(item, parent, rows);
    const row = {
      ...item,
      kind,
      d,
      parent: parent?.id,
      frame: frame?.slice() ?? null,
      focus: item.focus?.slice(),
      branch: children.length > 0,
    };
    row.layer = frame ? layerFor(row, parent) : null;
    rows.set(id, row);
    for (const child of children) visit(child, row, d + 1);
  }
  visit(root, null, 0);
  return rows
}

// Normalize ONCE across the entire tree. Never re-fit branches after hiding or picking.
function normalizeDepths(rows) {
  let maxLevel = 0, maxDepth = 0;
  for (const { d, layer } of rows.values()) {
    if (!layer) continue
    maxLevel = Math.max(maxLevel, d);
    maxDepth = Math.max(maxDepth, layer.depth);
  }
  if (maxDepth) {
    const scale = maxLevel / maxDepth;
    for (const { layer } of rows.values()) if (layer) layer.depth *= scale;
  }
}

function initialCamera(input) {
  const camera = { ...initialPose };
  for (const [key, limit] of [
    ['yaw', 180],
    ['pitch', 90],
    ['gap', 160],
  ]) {
    const n = input[key] ?? initialPose[key];
    need(Number.isFinite(n) && n >= (key === 'gap' ? 0 : -limit) && n <= limit, 'Invalid ' + key);
    camera[key] = n;
  }
  return camera
}

function normalize(input) {
  const rows = collectRows(input?.root);
  normalizeDepths(rows);
  const selected = input.selected === undefined ? input.root.id : input.selected;
  need(selected === null || rows.has(selected), 'Unknown selected id: ' + selected);
  const camera = initialCamera(input);
  const zoom = input.zoom ?? 100;
  need(Number.isFinite(zoom) && zoom >= minZoom && zoom <= maxZoom, 'Invalid zoom');
  return { rows, selected, zoom, camera, windowFrame: input.root.frame.slice() }
}

exports.initialPose = initialPose;
exports.localizedRow = localizedRow;
exports.maxZoom = maxZoom;
exports.minZoom = minZoom;
exports.normalize = normalize;
exports.scaleBasis = scaleBasis;
}
