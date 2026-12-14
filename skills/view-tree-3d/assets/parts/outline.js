// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const require = table ? name => table[name] : module.require.bind(module);
const exports = table ? (table['./outline.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

const dom = require('./dom.js');
const model = require('./model.js');
const strings = require('./strings.js');

function mark(p, k) {
  const a = dom.html(p, 'span', 'ri-dot ' + k);
  a.setAttribute('aria-hidden', 'true');
  return a
}

function detail(p, tag, desc, ref) {
  p.replaceChildren();
  dom.html(p, 'span', 'ri-strong', tag);
  if (ref) dom.html(p, 'span', 'text-small text-muted tabular-nums', ref);
  dom.html(p, 'span', '', desc);
}

function drawLegend({ visibility, el, ui }) {
  const legend = el('legend');
  legend.replaceChildren();
  for (const type of ['AppKit', 'SwiftUI']) {
    if (!Array.from(visibility.values()).some((n) => n.framework === type)) continue
    const item = dom.html(legend, 'span', 'ri-key');
    mark(item, type);
    dom.html(item, 'span', '', type);
  }
  dom.html(legend, 'span', '', ui.legend);
}

function drawEye(dock, hidden, title, key, disabled) {
  const eye = dom.html(dock, 'button');
  eye.type = 'button';
  eye.dataset.eye = key;
  eye.disabled = disabled;
  eye.title = title;
  eye.setAttribute('aria-label', title);
  const icon = dom.svg(eye, 'svg', { viewBox: '0 0 20 20', width: 17, height: 17, 'aria-hidden': true });
  const stroke = 'currentColor';
  dom.path(icon, 'M2 10 Q5 4.6 10 4.6 Q15 4.6 18 10 Q15 15.4 10 15.4 Q5 15.4 2 10Z', stroke, 1.35);
  dom.svg(icon, 'circle', { cx: 10, cy: 10, r: 2.45, fill: 'none', stroke, 'stroke-width': 1.35 });
  if (hidden) dom.line(icon, [3, 3, 17, 17], { stroke, 'stroke-width': 1.75 });
}

function drawRows(list, { ui, visibility, hidden }) {
  const width = list.clientWidth;
  const depth = Math.max(...Array.from(visibility.values(), (n) => n.d));
  const indent = Math.min(15, Math.max(1, (width - 208) / Math.max(depth, 1)));
  for (const [key, b] of visibility) {
    const { d, frame, name, framework, parent } = b;
    const inherited = visibility.get(parent)?.blockedBy;
    b.blockedBy = inherited || (hidden.has(key) ? key : null);
    const row = dom.html(list, 'div', 'ri-row' + (b.blockedBy ? ' ri-off' : ''));
    row.style.paddingLeft = d * indent + 5 + 'px';
    b.row = row;
    b.dot = mark(row, framework);
    b.button = dom.html(row, 'button', '', name);
    b.button.type = 'button';
    b.button.dataset.tree = key;
    b.button.title = name;
    b.button.setAttribute('aria-label', ui.node(name, framework, d + 1, b.blockedBy));
    b.relation = dom.html(row, 'span', 'ri-relation');
    b.relation.hidden = true;
    const dock = dom.html(row, 'div', 'ri-eye');
    if (!frame) {
      dom.html(dock, 'span', '', 'nil');
      continue
    }
    const title = inherited
      ? ui.inherited(visibility.get(inherited).name)
      : ui.visibility(name, b.blockedBy, b.branch);
    drawEye(dock, b.blockedBy, title, key, !!inherited);
  }
}

function connectRows(list, lines, visibility) {
  const trace = dom.group(lines);
  const origin = list.getBoundingClientRect();
  for (const [key, b] of visibility) {
    const a = b.dot.getBoundingClientRect();
    const x = a.left + a.width / 2 - origin.left,
      y = a.top + a.height / 2 - origin.top;
    b.center = [x, y];
    if (!b.parent) continue
    const [px, py] = visibility.get(b.parent).center;
    const bend = `M${px} ${py + 6}V${y - 4}Q${px} ${y} ${px + 4} ${y}H${x - 6}`;
    dom.path(lines, bend, dom.hair, 1.1);
    b.edge = dom.path(trace, bend, dom.glowColor, 1.65, {
      'stroke-linecap': 'round',
      'stroke-opacity': 0.64,
      'data-branch': key,
    });
  }
  lines.append(trace);
  lines.setAttribute('height', list.offsetHeight);
}

function reserveHeight({ root, el, rows }) {
  // Reserve both translations so changing the selected node or language keeps the canvas in place.
  const scratch = dom.html(root, 'div');
  scratch.style.cssText =
    'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;height:0;overflow:hidden';
  scratch.style.width = el('detail').clientWidth + 'px';
  const texts = [];
  for (const locale of Object.keys(strings.strings)) {
    for (const row of rows.values()) {
      const b = model.localizedRow(row, locale);
      const p = dom.html(scratch, 'div', 'ri-detail');
      detail(p, b.role || b.name, b.detail || '', b.source);
      texts.push(p);
    }
  }
  el('detail').style.minHeight = Math.max(...texts.map((i) => i.offsetHeight)) + 'px';
  scratch.style.width = el('hint').clientWidth + 'px';
  const hints = Object.values(strings.strings).map(({ hint }) => dom.html(scratch, 'div', 'text-small', hint));
  el('hint').style.minHeight = Math.max(...hints.map((h) => h.offsetHeight)) + 'px';
  scratch.remove();
}

function renderOutline(state) {
  const list = state.el('outline');
  list.replaceChildren();
  drawLegend(state);
  // The connectors must be behind the dots and their selection halos.
  const lines = dom.svg(list, 'svg', { class: 'ri-lines', 'aria-hidden': 'true', width: '100%' });
  drawRows(list, state);
  connectRows(list, lines, state.visibility);
  reserveHeight(state);
}

function updateRow(row, selected, kind, ui) {
  row.button.setAttribute('aria-current', String(selected));
  if (kind) row.row.dataset.trail = kind;
  else delete row.row.dataset.trail;
  if (row.edge) row.edge.style.display = kind ? '' : 'none';
  const note = selected ? ui.selected : kind ? row.badge || (kind === 'parent' ? ui.parent : '') : '';
  row.relation.textContent = note;
  row.relation.hidden = !note;
  row.relation.title = note;
}

function updateSelection({ el, ui, visibility, node }) {
  const entry = visibility.get(node);
  if (entry) detail(el('detail'), entry.role || entry.name, entry.detail || '', entry.source);
  else detail(el('detail'), ui.overview, '', ui.inspect);
  const trail = new Map();
  for (let b = entry; b?.frame && !b.blockedBy; b = visibility.get(b.parent)) {
    trail.set(b.id, b === entry ? 'selected' : b.id === entry.parent ? 'parent' : 'ancestor');
  }
  for (const [key, row] of visibility) updateRow(row, key === node, trail.get(key), ui);
  return trail
}

exports.renderOutline = renderOutline;
exports.updateSelection = updateSelection;
}
