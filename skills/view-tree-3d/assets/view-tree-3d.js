// Generated from src/index.mjs by npm run build. Edit src/ and rebuild.
;
(function () {
  'use strict';

  // 三段留白 / Framework groups. Shared by the browser, offline export and design lint.
  // Color pairs are [light, dark]. Surface roles are independent of selection.
  const design = {
    ui: {
      paper: ['#ffffff', '#191919'],
      ink: ['#1c1e22', '#eeeef0'],
      muted: ['#85868b', '#adadb4'],
      trail: ['#a17cf0', '#b59bf7'],
      titleBar: ['#ededed', '#2a2a2b'],
      button: ['#f1f1f2', '#262627'],
      shadow: ['#24384d', '#000000'],
    },
    frameworks: {
      AppKit: {
        marker: ['#2865d6', '#80b2ff'],
        haze: ['#9bb8d8', '#40608a'],
        boundary: 2.34,
        surfaces: {
          shell: ['#ffffff', '#191919'],
          layout: ['#f3f8fd', '#1e2731'],
          inset: ['#e9eff6', '#273341'],
          content: ['#f4f8fe', '#202b38'],
        },
      },
      SwiftUI: {
        marker: ['#fa8838', '#ffac6b'],
        haze: ['#deb696', '#885735'],
        boundary: 2.25,
        surfaces: {
          shell: ['#fff2e6', '#35291f'],
          layout: ['#fff9f4', '#2c241f'],
          inset: ['#ffecdb', '#3c2d22'],
          content: ['#fff6ed', '#31271e'],
        },
      },
    },
    // A null surface leaves the component's own pixels visible. Steps are relative Z units.
    faces: {
      window:  { surface: 'shell',   step: 0.50, radius: 13 },
      panel:   { surface: 'layout',  step: 0.52, radius: 0 },
      paper:   { surface: 'inset',   step: 0.52, radius: 0 },
      scroll:  { surface: 'inset',   step: 0.50, radius: 8 },
      clip:    { surface: 'content', step: 0.50, radius: 8 },
      label:   { surface: null, step: 0.47, radius: 0 },
      button:  { surface: null, step: 0.47, radius: 7 },
      spacer:  { surface: null, step: 0.47, radius: 0 },
      image:   { surface: null, step: 1, radius: 0 },
      outline: { surface: null, step: 0.47, radius: 0 },
    },
    bridges: {
      AppKit: { surface: 'layout', step: 0.43 },
      SwiftUI: { surface: 'content', step: 0.47 },
    },
    groupInset: 0.49,
    shadow: {
      minSize: 32,
      soft: { x: -3, y: 4, spread: 0, blur: 5.25, opacity: 0.045, groupOpacity: 0.10 },
      haze: { x: -6, y: 6, spread: 2, blur: 11.5, opacity: 0.20 },
    },
    stroke: {
      normal:   { width: 0.83, opacity: 0.65, edge: 1 },
      ancestor: { width: 1.35, opacity: 0.49, edge: 1.7 },
      parent:   { width: 1.35, opacity: 0.65, edge: 1.7 },
      selected: { width: 1.95, opacity: 0.82, edge: 2.3 },
      spacerOpacity: 0.26,
      halo: [[8, 0.026], [5, 0.052], [3, 0.08]],
    },
  };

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
    if (row.framework !== parent.framework) return design.frameworks[row.framework].boundary
    if (row.kind === 'panel' && !bridge && parent.layer.groupStart) return design.groupInset
    // Keep scroll indicators on the same plane as the viewport they describe.
    if (row.kind === 'spacer' && parent.kind === 'scroll') return design.faces.clip.step
    return role.step
  }

  function layerFor(row, parent) {
    const { kind, framework, frame, children = [] } = row;
    const groupStart = !parent || framework !== parent.framework;
    const face = design.faces[kind];
    const compact = Math.min(frame[2], frame[3]) < design.shadow.minSize;
    const bridge = (kind === 'panel' || kind === 'paper') &&
      children.some((child) => child?.frame && child.framework !== framework);
    const role = bridge ? design.bridges[framework] : face;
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
    need(typeof kind === 'string' && Object.hasOwn(design.faces, kind), 'Invalid kind: ' + id);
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

  const strings = {
    zh: {
      language: 'English',
      switchLanguage: '切换到英文',
      outline: '可选视图层级',
      tools: '视图工具',
      layers: '分层',
      toggle: '切换分层',
      front: '正视',
      angled: '斜视',
      gap: '层间距',
      hint: '拖动旋转 · 双指平移 · 捏合缩放 · 点击空白取消选中',
      legend: '声明与嵌入关系',
      overview: '视图概览',
      inspect: '点击组件查看详情',
      selected: '已选',
      parent: '直接父级',
      allHidden: '所有视图均已隐藏',
      node: (name, framework, level, hidden) =>
        name + '，' + framework + '，第 ' + level + ' 层' + (hidden ? '，已隐藏' : ''),
      inherited: (name) => '随 ' + name + ' 隐藏',
      visibility: (name, hidden, branch) =>
        (hidden ? '显示' : '隐藏') + '「' + name + '」' + (branch ? '及其子视图' : ''),
      scene: (chain) =>
        '窗口的三维层级。' +
        (chain ? '高亮路径为 ' + chain + '。' : '') +
        '拖动旋转，双击查看细节，双指平移或捏合缩放。',
    },
    en: {
      language: '中文',
      switchLanguage: 'Switch to Chinese',
      outline: 'View hierarchy',
      tools: 'View controls',
      layers: 'Layers',
      toggle: 'Toggle layer separation',
      front: 'Front',
      angled: 'Angled',
      gap: 'Spacing',
      hint: 'Drag to rotate · Two-finger pan · Pinch to zoom · Click empty space to clear',
      legend: 'Source hierarchy',
      overview: 'Overview',
      inspect: 'Select a view to see details',
      selected: 'Selected',
      parent: 'Parent',
      allHidden: 'All views are hidden',
      node: (name, framework, level, hidden) =>
        name + ', ' + framework + ', level ' + level + (hidden ? ', hidden' : ''),
      inherited: (name) => 'Hidden with ' + name,
      visibility: (name, hidden, branch) =>
        (hidden ? 'Show ' : 'Hide ') + name + (branch ? ' and its subviews' : ''),
      scene: (chain) =>
        '3D view hierarchy. ' +
        (chain ? 'Highlighted path: ' + chain + '. ' : '') +
        'Drag to rotate, double-click for details, pan with two fingers or pinch to zoom.',
    },
  };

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

  const toolbarStyles = /* CSS */ `
  .ri-tools {
    gap: 5px;
    font-size: 0.9em;
    color: color-mix(in srgb, var(--ink) 72%, var(--paper));
  }
  .ri-action {
    justify-content: center;
    flex: none;
    min-height: 30px;
    padding-inline: 8px;
    gap: 6px;
  }
  .ri-action svg {
    width: 16px;
    height: 16px;
    color: var(--muted-text);
    stroke: currentColor;
    stroke-width: 1.55;
    stroke-linecap: round;
    stroke-linejoin: round;
    fill: none;
  }
  .ri-action:enabled:hover svg,
  .ri-action:focus-visible svg {
    color: inherit;
  }
  #ri-language {
    font-size: 0.9em;
    color: var(--muted-text);
    min-width: 6.3em;
    gap: 5px;
  }
  #ri-expand[aria-pressed='true'] {
    color: var(--ink);
    background: color-mix(in srgb, var(--trail) 11%, var(--paper));
  }
  #ri-expand[aria-pressed='true']:hover {
    background: color-mix(in srgb, var(--trail) 18%, var(--paper));
  }
  #ri-expand[aria-pressed='true'] svg {
    color: color-mix(in srgb, var(--trail) 82%, var(--ink));
  }
  #ri-front[data-flat] .ri-square,
  #ri-front:not([data-flat]) .ri-cube {
    display: none;
  }
  .ri-field {
    flex: 1;
    min-width: 0;
    gap: 10px;
    padding-inline: 12px 6px;
    white-space: nowrap;
    position: relative;
  }
  .ri-field::before {
    content: '';
    position: absolute;
    left: 0;
    height: 14px;
    border-left: 1px solid var(--hair);
  }
  .ri-field output {
    font-variant-numeric: tabular-nums;
    min-width: 3.25em;
    text-align: end;
  }
  #ri-gap {
    --fill: color-mix(in srgb, var(--trail) 74%, var(--paper));
    --track: color-mix(in srgb, var(--ink) 10%, var(--paper));
    --bar: linear-gradient(to right, var(--fill) var(--progress), var(--track) var(--progress));
    --knob: 0 0 0 1.5px var(--trail), 0 1px 4px color-mix(in srgb, var(--ink) 20%, transparent);
    margin: 0;
    flex: 1;
    min-width: 0;
    height: 30px;
    appearance: none;
    background: transparent;
    accent-color: var(--trail);
  }
  #ri-gap::-webkit-slider-runnable-track {
    height: 3px;
    border-radius: 2px;
    background: var(--bar);
  }
  #ri-gap::-moz-range-track {
    height: 3px;
    border-radius: 2px;
    background: var(--bar);
  }
  #ri-gap::-webkit-slider-thumb {
    appearance: none;
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: var(--paper);
    margin-top: -4px;
    box-shadow: var(--knob);
  }
  #ri-gap::-moz-range-thumb {
    width: 11px;
    height: 11px;
    border: 0;
    border-radius: 50%;
    background: var(--paper);
    box-shadow: var(--knob);
  }
`;

  const styles = /* CSS */ `
  :host {
    display: block;
    container-type: inline-size;
    color-scheme: light dark;
    --paper: var(--background, ${theme(design.ui.paper)});
    --ink: var(--foreground, ${theme(design.ui.ink)});
    --muted-text: ${theme(design.ui.muted)};
    --hair: color-mix(in srgb, var(--ink) 22%, var(--paper));
    --outline: color-mix(in srgb, var(--ink) 46%, var(--paper));
    --ghost: color-mix(in srgb, var(--ink) 5%, var(--paper));
    --kit: ${theme(design.frameworks.AppKit.marker)};
    --swift: ${theme(design.frameworks.SwiftUI.marker)};
    --trail: ${theme(design.ui.trail)};
    --u: var(--font-size-base, 14px);
    font:
      400 var(--u) / 1.45 -apple-system,
      BlinkMacSystemFont,
      'Segoe UI',
      sans-serif;
    color: var(--ink);
    background: var(--paper);
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  [hidden] {
    display: none !important;
  }
  button,
  input {
    font: inherit;
    color: inherit;
    cursor: pointer;
  }
  button {
    border: 0;
    border-radius: 8px;
    background: transparent;
    padding: 0;
    white-space: nowrap;
  }
  button:enabled:hover {
    background: var(--ghost);
    color: var(--ink);
  }
  button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  button:focus-visible,
  input:focus-visible {
    outline: 2px solid var(--trail);
    outline-offset: -1px;
  }
  .ri-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 8px;
    margin-bottom: 9px;
  }
  .ri-detail {
    padding-block: 4px;
    overflow-wrap: anywhere;
  }
  .ri-detail span:not(:empty) + span:not(:empty) {
    margin-inline-start: 9px;
  }
  .ri-strong {
    font-weight: 500;
  }
  .text-small,
  .ri-left,
  #ri-hint {
    font-size: 0.9em;
  }
  .text-muted,
  .ri-left,
  #ri-hint {
    color: var(--muted-text);
  }
  .tabular-nums,
  output {
    font-variant-numeric: tabular-nums;
  }
  .ri-split {
    display: grid;
    grid-template-columns: minmax(303px, 40%) minmax(0, 1fr);
    gap: 14px;
  }
  .ri-left,
  .ri-right {
    min-width: 0;
  }
  .ri-right {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .viz-row,
  .ri-key,
  .ri-tools,
  .ri-action,
  .ri-field {
    display: flex;
    align-items: center;
  }
  .viz-row {
    flex-wrap: wrap;
    gap: 9px;
  }
  ${toolbarStyles}
  #ri-outline {
    position: relative;
    margin-top: 7px;
  }
  .ri-lines {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .ri-key {
    gap: 6px;
  }
  .ri-dot {
    width: 9px;
    height: 9px;
    flex: none;
    background: var(--kit);
    border-radius: 2px;
  }
  .ri-dot.SwiftUI {
    background: var(--swift);
    transform: rotate(45deg);
    border-radius: 1px;
  }
  .ri-row {
    display: flex;
    align-items: center;
    position: relative;
    min-height: 30px;
    gap: 3px;
  }
  .ri-row button {
    padding: 5px 7px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ri-row [data-tree] {
    min-width: 0;
    text-align: left;
  }
  .ri-relation {
    color: var(--ink);
    font-weight: 500;
    margin-left: auto;
    padding: 0 6px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex-shrink: 0;
    max-width: 45%;
  }
  .ri-relation[hidden] + .ri-eye {
    margin-left: auto;
  }
  .ri-eye {
    flex: none;
    width: 35px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .ri-eye button {
    display: grid;
    place-items: center;
    width: 100%;
    height: 30px;
    padding: 0;
  }
  .ri-row.ri-off .ri-dot {
    background: var(--outline);
  }
  .ri-row.ri-off [data-tree] {
    text-decoration: line-through;
  }
  .ri-row[data-trail] .ri-dot {
    box-shadow:
      0 0 0 1.5px var(--paper),
      0 0 0 2.7px color-mix(in srgb, var(--trail) 48%, transparent);
  }
  .ri-row[data-trail='parent'] .ri-dot {
    box-shadow:
      0 0 0 1.5px var(--paper),
      0 0 0 3px color-mix(in srgb, var(--trail) 62%, transparent);
  }
  .ri-row[data-trail='selected'] .ri-dot {
    box-shadow:
      0 0 0 1.5px var(--paper),
      0 0 0 3.5px color-mix(in srgb, var(--trail) 80%, transparent),
      0 0 7px 2px color-mix(in srgb, var(--trail) 15%, transparent);
  }
  #ri-stack {
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    cursor: grab;
  }
  #ri-stack.ri-drag {
    cursor: grabbing;
  }
  #ri-stack.ri-drag * {
    pointer-events: none;
  }
  #ri-stack .ri-fig {
    display: block;
    overflow: hidden;
    width: 100%;
    touch-action: none;
  }
  #ri-stack:not(.ri-drag) [data-pick]:not([data-trail]):hover .ri-face {
    stroke: var(--ink);
  }
  .ri-fig .ri-face {
    vector-effect: non-scaling-stroke;
  }
  .ri-fig text {
    fill: var(--ink);
  }
  @container (max-width:690px) {
    .ri-split {
      grid-template-columns: minmax(0, 1fr);
    }
    .ri-right {
      grid-row: 1;
    }
  }
  @container (max-width:375px) {
    .ri-tools {
      flex-wrap: wrap;
      row-gap: 0;
    }
    .ri-field {
      flex-basis: 100%;
      padding: 0;
    }
    .ri-field::before {
      display: none;
    }
  }
  @media (pointer: coarse) {
    .ri-row,
    .ri-row button,
    .ri-action,
    #ri-gap {
      min-height: 44px;
    }
    .ri-eye {
      width: 44px;
    }
  }
`;

  const markup = /* HTML */ `
  <style>${styles}</style>
  <div class="ri-header">
    <div id="ri-detail" class="ri-detail" aria-live="polite"></div>
    <button type="button" class="ri-action" id="ri-language">
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="8" />
        <ellipse cx="10" cy="10" rx="3.5" ry="8" />
        <path d="M2 10h16" />
      </svg>
      <span></span>
    </button>
  </div>
  <div class="ri-split">
    <div class="ri-left">
      <div id="ri-legend" class="viz-row text-muted"></div>
      <div id="ri-outline" role="group"></div>
    </div>
    <div class="ri-right">
      <div class="ri-tools" role="group">
        <button class="ri-action" type="button" id="ri-expand" aria-pressed="true">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M2 6l8-4 8 4-8 4zM2 10l8 4 8-4M2 14l8 4 8-4" />
          </svg>
          <span></span>
        </button>
        <button class="ri-action" type="button" id="ri-front">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <g class="ri-square">
              <rect x="2" y="3.5" width="16" height="13" rx="2" />
              <path d="M2 7h16" />
            </g>
            <path class="ri-cube" d="M10 2l7.5 4v8L10 18l-7.5-4V6zM2.5 6l7.5 4 7.5-4M10 10v8" />
          </svg>
          <span></span>
        </button>
        <div class="ri-field">
          <label for="ri-gap"></label>
          <input type="range" id="ri-gap" min="0" max="160" step="1" value="90" />
          <output id="ri-gap-read" for="ri-gap"></output>
        </div>
      </div>
      <span class="text-muted text-small" id="ri-hint"></span>
      <div id="ri-stack" aria-describedby="ri-hint"></div>
    </div>
  </div>
`;

  let template;
  function cloneTemplate() {
    if (!template) {
      template = document.createElement('template');
      template.innerHTML = markup;
    }
    return template.content.cloneNode(true)
  }

  function mark(p, k) {
    const a = html(p, 'span', 'ri-dot ' + k);
    a.setAttribute('aria-hidden', 'true');
    return a
  }

  function detail(p, tag, desc, ref) {
    p.replaceChildren();
    html(p, 'span', 'ri-strong', tag);
    if (ref) html(p, 'span', 'text-small text-muted tabular-nums', ref);
    html(p, 'span', '', desc);
  }

  function drawLegend({ visibility, el, ui }) {
    const legend = el('legend');
    legend.replaceChildren();
    for (const type of ['AppKit', 'SwiftUI']) {
      if (!Array.from(visibility.values()).some((n) => n.framework === type)) continue
      const item = html(legend, 'span', 'ri-key');
      mark(item, type);
      html(item, 'span', '', type);
    }
    html(legend, 'span', '', ui.legend);
  }

  function drawEye(dock, hidden, title, key, disabled) {
    const eye = html(dock, 'button');
    eye.type = 'button';
    eye.dataset.eye = key;
    eye.disabled = disabled;
    eye.title = title;
    eye.setAttribute('aria-label', title);
    const icon = svg(eye, 'svg', { viewBox: '0 0 20 20', width: 17, height: 17, 'aria-hidden': true });
    const stroke = 'currentColor';
    path(icon, 'M2 10 Q5 4.6 10 4.6 Q15 4.6 18 10 Q15 15.4 10 15.4 Q5 15.4 2 10Z', stroke, 1.35);
    svg(icon, 'circle', { cx: 10, cy: 10, r: 2.45, fill: 'none', stroke, 'stroke-width': 1.35 });
    if (hidden) line(icon, [3, 3, 17, 17], { stroke, 'stroke-width': 1.75 });
  }

  function drawRows(list, { ui, visibility, hidden }) {
    const width = list.clientWidth;
    const depth = Math.max(...Array.from(visibility.values(), (n) => n.d));
    const indent = Math.min(15, Math.max(1, (width - 208) / Math.max(depth, 1)));
    for (const [key, b] of visibility) {
      const { d, frame, name, framework, parent } = b;
      const inherited = visibility.get(parent)?.blockedBy;
      b.blockedBy = inherited || (hidden.has(key) ? key : null);
      const row = html(list, 'div', 'ri-row' + (b.blockedBy ? ' ri-off' : ''));
      row.style.paddingLeft = d * indent + 5 + 'px';
      b.row = row;
      b.dot = mark(row, framework);
      b.button = html(row, 'button', '', name);
      b.button.type = 'button';
      b.button.dataset.tree = key;
      b.button.title = name;
      b.button.setAttribute('aria-label', ui.node(name, framework, d + 1, b.blockedBy));
      b.relation = html(row, 'span', 'ri-relation');
      b.relation.hidden = true;
      const dock = html(row, 'div', 'ri-eye');
      if (!frame) {
        html(dock, 'span', '', 'nil');
        continue
      }
      const title = inherited
        ? ui.inherited(visibility.get(inherited).name)
        : ui.visibility(name, b.blockedBy, b.branch);
      drawEye(dock, b.blockedBy, title, key, !!inherited);
    }
  }

  function connectRows(list, lines, visibility) {
    const trace = group(lines);
    const origin = list.getBoundingClientRect();
    for (const [key, b] of visibility) {
      const a = b.dot.getBoundingClientRect();
      const x = a.left + a.width / 2 - origin.left,
        y = a.top + a.height / 2 - origin.top;
      b.center = [x, y];
      if (!b.parent) continue
      const [px, py] = visibility.get(b.parent).center;
      const bend = `M${px} ${py + 6}V${y - 4}Q${px} ${y} ${px + 4} ${y}H${x - 6}`;
      path(lines, bend, hair, 1.1);
      b.edge = path(trace, bend, glowColor, 1.65, {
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
    const scratch = html(root, 'div');
    scratch.style.cssText =
      'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;height:0;overflow:hidden';
    scratch.style.width = el('detail').clientWidth + 'px';
    const texts = [];
    for (const locale of Object.keys(strings)) {
      for (const row of rows.values()) {
        const b = localizedRow(row, locale);
        const p = html(scratch, 'div', 'ri-detail');
        detail(p, b.role || b.name, b.detail || '', b.source);
        texts.push(p);
      }
    }
    el('detail').style.minHeight = Math.max(...texts.map((i) => i.offsetHeight)) + 'px';
    scratch.style.width = el('hint').clientWidth + 'px';
    const hints = Object.values(strings).map(({ hint }) => html(scratch, 'div', 'text-small', hint));
    el('hint').style.minHeight = Math.max(...hints.map((h) => h.offsetHeight)) + 'px';
    scratch.remove();
  }

  function renderOutline(state) {
    const list = state.el('outline');
    list.replaceChildren();
    drawLegend(state);
    // The connectors must be behind the dots and their selection halos.
    const lines = svg(list, 'svg', { class: 'ri-lines', 'aria-hidden': 'true', width: '100%' });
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
    const margin = Math.max(12, Math.round(W * 0.035));
    const base = scaleBasis * Math.min((W / 2 - margin) / radiusX, (H / 2 - margin) / radiusY, 1.15);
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
    const idleOpacity = spacer ? design.stroke.spacerOpacity : strength;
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
    const { scene, camera, visibility } = state;
    if (!scene) return
    const { gap } = camera;
    const axes = basis(camera);
    const { a, b, c, d, u, v, normal } = axes;
    const { factor, coord } = positionView(state, axes, offset);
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
      g.setAttribute('data-z', z);
      stylePlane(plane, visibility.get(k).kind === 'spacer', separation);
      g.style.display = edgeOn ? 'none' : '';
      onEdge.style.display = edgeOn ? '' : 'none';
      if (edgeOn) drawEdge(plane, coord, z, edgeAxis);
    }
  }

  const wrapped = (angle) =>
    angle >= -180 && angle <= 180 ? angle : ((((angle + 180) % 360) + 360) % 360) - 180;

  function roundAngles({ camera }) {
    camera.yaw = Math.round(wrapped(camera.yaw));
    camera.pitch = Math.round(clamp(camera.pitch, -90, 90));
  }

  function controls({ camera, el, ui }) {
    const gap = Math.round(camera.gap);
    const slider = el('gap');
    slider.value = gap;
    slider.style.setProperty('--progress', (gap / slider.max) * 100 + '%');
    slider.setAttribute('aria-valuetext', gap + ' pt');
    el('gap-read').textContent = gap + ' pt';
    el('expand').setAttribute('aria-pressed', String(camera.gap > 0));
    const flat = !camera.yaw && !camera.pitch;
    el('front').toggleAttribute('data-flat', flat);
    const caption = el('front').querySelector('span');
    const title = flat ? ui.angled : ui.front;
    if (caption.textContent !== title) caption.textContent = title;
  }

  function revealDetail(state) {
    const { node, scene, visibility } = state;
    const box = focusBox(state, node);
    if (!box || !scene || visibility.get(node).blockedBy) return
    const { W, H } = scene;
    const full = viewVolume(state).base;
    const usable = W * (visibility.get(node).focus ? 0.79 : 0.49);
    const pct = clamp(
      Math.round((100 * Math.min(usable / box.w, (H * 0.56) / box.h)) / full),
      box.h <= 32 || box.w <= 32 ? 200 : 125,
      maxZoom,
    );
    animatePose(state, { yaw: 0, pitch: 0 }, pct, node);
  }

  function stopTween(state) {
    if (state.tween) cancelAnimationFrame(state.tween);
    state.tween = 0;
  }

  function animatePose(state, target, pct = null, pivot = state.lens.pivot) {
    stopTween(state);
    const { lens, camera } = state;
    // Preserve the image position when switching the pivot at the start of a zoom.
    if (pivot !== lens.pivot) {
      lens.pivot = pivot;
      project(state, state.scene.move);
    }
    const start = { ...camera };
    const finish = { ...camera, ...target };
    const t0 = performance.now();
    const prev = { ...lens };
    const step = (now) => {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const fraction = reduced ? 1 : clamp((now - t0) / 290, 0, 1);
      const k = 1 - (1 - fraction) ** 3;
      for (const key of Object.keys(target)) camera[key] = start[key] + k * (finish[key] - start[key]);
      if (pct !== null) {
        lens.pct = fraction === 1 ? pct : prev.pct + (pct - prev.pct) * k;
        lens.px = prev.px * (1 - k);
        lens.py = prev.py * (1 - k);
      }
      if (fraction === 1) Object.assign(camera, finish);
      controls(state);
      project(state);
      if (fraction < 1) state.tween = requestAnimationFrame(step);
      else {
        state.tween = 0;
        state.save();
      }
    };
    state.tween = requestAnimationFrame(step);
  }

  function bindToolbar(state) {
    const { camera, el } = state;
    let lastGap = camera.gap || initialPose.gap;
    el('expand').addEventListener('click', () => {
      if (camera.gap > 0) lastGap = Math.round(camera.gap) || lastGap;
      animatePose(state, { gap: camera.gap > 0 ? 0 : lastGap });
    });
    el('front').addEventListener('click', () => {
      const { yaw, pitch } = initialPose;
      animatePose(state, camera.yaw || camera.pitch ? { yaw: 0, pitch: 0 } : { yaw, pitch });
    });
    el('gap').addEventListener('input', (e) => {
      stopTween(state);
      camera.gap = Number(e.target.value);
      if (camera.gap > 0) lastGap = camera.gap;
      controls(state);
      project(state);
    });
    el('gap').addEventListener('change', () => state.save());
  }

  function localPoint(pad, e) {
    const rect = pad.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (e.pointerType === 'touch') return { x: x - rect.width / 2, y: y - rect.height / 2 }
    return {
      x: x >= 0 && x <= rect.width ? x - rect.width / 2 : 0,
      y: y >= 0 && y <= rect.height ? y - rect.height / 2 : 0,
    }
  }

  function pinchState(pointers) {
    const [a, b] = pointers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)) }
  }

  function zoomAt(state, requested, base, from, to = null) {
    stopTween(state);
    state.lens.pct = clamp(requested, minZoom, maxZoom);
    const ratio = state.lens.pct / base.pct;
    const end = to || from;
    const offset = !to && state.lens.pct <= minZoom
      ? { x: 0, y: 0 }
      : { x: end.x + (base.x - from.x) * ratio, y: end.y + (base.y - from.y) * ratio };
    project(state, offset);
    controls(state);
  }

  function isDoubleTap({ lastTap, node }, key, e, now) {
    return lastTap && key === lastTap.key && key === node &&
      now - lastTap.time < 365 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 9
  }

  function tap(state, last, e) {
    const now = performance.now();
    if (isDoubleTap(state, last.key, e, now)) {
      state.lastTap = null;
      revealDetail(state);
    } else if (last.key && state.visibility.has(last.key)) {
      state.lastTap = { key: last.key, x: e.clientX, y: e.clientY, time: now };
      state.selectLayer(last.key);
    } else {
      state.lastTap = null;
      if (!last.key && !last.pan && state.node !== null && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 3)
        state.selectLayer(null);
    }
  }

  class Gestures {
    pointers = new Map()
    pinch = null
    grab = null
    webkitGesture = null

    constructor(state) {
      this.state = state;
      this.pad = state.el('stack');
    }

    wheel(e) {
      const { state } = this;
      if (!state.scene?.planes.length || e.metaKey || e.altKey) return
      e.preventDefault();
      if (this.webkitGesture || this.pinch) return
      stopTween(state);
      state.lastTap = null;
      const { move, W, H } = state.scene;
      const dx = e.deltaX * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? W : 1);
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1);
      // Trackpads deliver two-finger scrolling as wheel deltas, and pinch as Ctrl+wheel.
      if (e.ctrlKey) zoomAt(state, state.lens.pct * Math.exp(-dy * 0.01), move, localPoint(this.pad, e));
      else project(state, { x: move.x - dx, y: move.y - dy });
      state.scheduleSave();
    }

    gestureStart(e) {
      e.preventDefault();
      if (this.pointers.size >= 2 || !this.state.scene) return
      stopTween(this.state);
      this.webkitGesture = { point: localPoint(this.pad, e), move: this.state.scene.move };
    }

    gestureChange(e) {
      e.preventDefault();
      if (!this.webkitGesture || this.pinch || !Number.isFinite(e.scale)) return
      const { point, move } = this.webkitGesture;
      zoomAt(this.state, move.pct * e.scale, move, point);
      this.state.scheduleSave();
    }

    gestureEnd(e) {
      e.preventDefault();
      if (!this.webkitGesture) return
      this.webkitGesture = null;
      this.state.save();
    }

    updateTouchPair() {
      if (!this.pinch || this.pointers.size !== 2) return
      this.pinch.frame = 0;
      const current = pinchState(this.pointers);
      const { start, move } = this.pinch;
      // Sample both contacts together so parallel swipes don't briefly zoom between events.
      const parallel = Math.abs(current.dist - start.dist) < Math.max(3, start.dist * 0.025);
      const ratio = parallel ? 1 : current.dist / start.dist;
      zoomAt(this.state, move.pct * ratio, move, start, current);
    }

    pointerDown(e) {
      const { state, pointers, pad } = this;
      if (!state.scene || (e.button !== 0 && e.button !== 1) || pointers.size >= 2) return
      stopTween(state);
      pad.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, localPoint(pad, e));
      if (pointers.size === 2) {
        this.pinch = { start: pinchState(pointers), move: state.scene.move, frame: 0 };
        this.webkitGesture = null;
        this.grab = null;
        state.lastTap = null;
        pad.classList.add('ri-drag');
        return
      }
      if (e.button === 1) e.preventDefault();
      this.grab = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        pose: { ...state.camera },
        move: state.scene.move,
        pan: e.shiftKey || e.button === 1,
        key: e.target.closest('[data-pick]')?.dataset.pick,
        drag: false,
      };
    }

    pointerMove(e) {
      const { state, pointers, pad, grab, pinch } = this;
      if (!pointers.has(e.pointerId)) return
      pointers.set(e.pointerId, localPoint(pad, e));
      if (pinch && pointers.size === 2) {
        if (!pinch.frame) pinch.frame = requestAnimationFrame(() => this.updateTouchPair());
        return
      }
      if (!grab || grab.id !== e.pointerId) return
      const dx = e.clientX - grab.x;
      const dy = e.clientY - grab.y;
      if (!grab.drag && Math.hypot(dx, dy) < 3) return
      grab.drag = true;
      state.lastTap = null;
      pad.classList.add('ri-drag');
      if (grab.pan) {
        project(state, { x: grab.move.x + dx, y: grab.move.y + dy });
        return
      }
      const sensitivity = 240 / Math.max(300, pad.clientWidth);
      state.camera.yaw = wrapped(grab.pose.yaw + dx * sensitivity);
      state.camera.pitch = clamp(grab.pose.pitch - dy * sensitivity, -90, 90);
      controls(state);
      project(state);
    }

    finishDrag(e) {
      const { pointers, pad, state } = this;
      if (!pointers.has(e.pointerId)) return
      if (this.pinch?.frame) {
        cancelAnimationFrame(this.pinch.frame);
        this.updateTouchPair();
      }
      pointers.delete(e.pointerId);
      if (pad.hasPointerCapture(e.pointerId)) pad.releasePointerCapture(e.pointerId);
      if (this.pinch) {
        this.pinch = null;
        this.grab = null;
        pad.classList.remove('ri-drag');
        state.save();
        return
      }
      const last = this.grab;
      if (!last || last.id !== e.pointerId) return
      this.grab = null;
      pad.classList.remove('ri-drag');
      if (last.drag) {
        if (!last.pan) roundAngles(state);
        controls(state);
        project(state);
        state.save();
      } else if (e.type === 'pointerup') {
        tap(state, last, e);
      }
    }
  }

  function bindGestures(state) {
    const gestures = new Gestures(state);
    const controller = new AbortController();
    const options = { signal: controller.signal, passive: false };
    const listen = (name, handler) => gestures.pad.addEventListener(name, handler.bind(gestures), options);
    listen('wheel', gestures.wheel);
    listen('gesturestart', gestures.gestureStart);
    listen('gesturechange', gestures.gestureChange);
    listen('gestureend', gestures.gestureEnd);
    listen('pointerdown', gestures.pointerDown);
    listen('pointermove', gestures.pointerMove);
    for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(kind, gestures.finishDrag);
    return () => {
      controller.abort();
      if (gestures.pinch?.frame) cancelAnimationFrame(gestures.pinch.frame);
    }
  }

  // Drawing a face never depends on selection. All coordinates are in window points.
  function drawShadow(wire, row, type, color) {
    const [x, y, w, h] = row.frame;
    const spec = design.shadow[type];
    const s = spec.spread;
    const box = [x + spec.x - s, y + spec.y - s, w + 2 * s, h + 2 * s];
    rect(wire, box, {
      fill: theme(color), rx: row.layer.radius + s,
      opacity: row.layer.groupStart ? spec.groupOpacity ?? spec.opacity : spec.opacity,
      filter: 'url(#ri-' + type + ')',
      'pointer-events': 'none',
    });
  }

  function drawSurface(g, wire, row) {
    const { layer, kind, framework, frame } = row;
    const colors = design.frameworks[framework];
    if (layer.shadow) {
      drawShadow(wire, row, 'soft', design.ui.shadow);
      if (layer.groupStart) drawShadow(wire, row, 'haze', colors.haze);
    }
    // In the assembled view only opaque backgrounds remain.
    const target = kind === 'window' || kind === 'paper' || kind === 'scroll' ? g : wire;
    rect(target, frame, {
      fill: theme(colors.surfaces[layer.surface]), rx: layer.radius, 'data-surface': layer.surface,
    });
  }

  function faceText(g, [x, y], str, width, unit) {
    const text = label(g, 0, 0, str);
    const natural = text.getComputedTextLength() || unit * str.length;
    const scale = Math.min(13 / unit, width / natural);
    text.setAttribute('transform', `translate(${x} ${y}) scale(${scale} ${scale})`);
  }

  function drawWindow(g, { frame, layer, text }, unit) {
    const [x, y, w, h] = frame;
    const bar = Math.min(32, h);
    const fill = theme(design.ui.titleBar);
    rect(g, frame, { stroke: edge, rx: layer.radius, class: 'ri-face' });
    rect(g, [x, y, w, bar], { fill, rx: Math.min(bar / 2, layer.radius) });
    rect(g, [x, y + bar / 2, w, bar / 2], { fill });
    line(g, [x, y + bar, x + w, y + bar], { 'stroke-width': 1.2 });
    if (w > 100 && bar > 14) {
      for (let i = 0; i < 3; i++) {
        svg(g, 'circle', {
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
      rect(g, row.frame, { fill: theme(design.ui.button), stroke: hair, rx: row.layer.radius, 'stroke-width': 1 });
    }
    const str = row.text || row.name;
    const width = Math.min(Math.max(1, w - (button ? 16 : 0)), str.length * Math.min(h * 0.85, 13));
    faceText(g, [x + w / 2, y + h / 2], str, width, unit);
  }

  function paintFace(g, wire, row, unit) {
    const { kind, layer, frame } = row;
    if (layer.surface) drawSurface(g, wire, row);
    if (kind === 'window') {
      drawWindow(g, row, unit);
    } else if (kind === 'scroll' || (kind === 'paper' && layer.surface === 'inset')) {
      rect(g, frame, {
        class: 'ri-face', rx: layer.radius, stroke: kind === 'scroll' ? hair : edge,
        'stroke-width': kind === 'scroll' ? 0.8 : 0.9,
      });
    } else if (kind === 'label' || kind === 'button') {
      drawControl(g, row, unit);
    } else if (kind === 'image') {
      const [x, y, width, height] = frame;
      svg(g, 'image', { x, y, width, height, href: row.src, preserveAspectRatio: 'none' });
    }
  }

  function canvas(parent, width, height, description) {
    parent.replaceChildren();
    const out = svg(parent, 'svg', {
      viewBox: [0, 0, width, height].join(' '),
      role: 'img',
      'aria-label': description,
      class: 'ri-fig tabular-nums',
    });
    const defs = svg(out, 'defs');
    for (const type of ['soft', 'haze']) {
      const filter = svg(defs, 'filter', {
        id: 'ri-' + type, x: '-50%', y: '-50%', width: '200%', height: '200%',
      });
      svg(filter, 'feGaussianBlur', { stdDeviation: design.shadow[type].blur });
    }
    return out
  }

  function halo(g, row) {
    const glow = group(g, { 'pointer-events': 'none', 'aria-hidden': 'true', 'data-glow': row.id });
    for (const [width, alpha] of design.stroke.halo) {
      rect(glow, row.frame, {
        stroke: glowColor, rx: row.layer.radius,
        'vector-effect': 'non-scaling-stroke',
        'stroke-width': width,
        'stroke-opacity': alpha,
      });
    }
    return glow
  }

  function drawPlane(assembly, row, kind, unit) {
    const { id: k, frame: box, layer } = row;
    const g = group(assembly, {
      'data-pick': k, 'data-depth': row.d, 'data-xywh': box.join(','),
    });
    svg(g, 'title', {}, row.name);
    if (kind) g.dataset.trail = kind;
    const color = kind ? glowColor : edge;
    const stroke = design.stroke[kind || 'normal'];
    const strength = stroke.opacity;

    // Keep the halo behind this face so foreground planes naturally occlude it.
    const glow = kind ? halo(g, row) : null;
    const wire = group(g);
    paintFace(g, wire, row, unit);
    const shape = rect(g, box, { stroke: color, rx: layer.radius, class: 'ri-face', 'stroke-width': stroke.width });
    const onEdge = line(assembly, [0, 0, 0, 0], {
      stroke: color, 'stroke-width': stroke.edge,
      'data-pick': k, 'stroke-opacity': kind ? strength : 1,
    });
    return { g, wire, shape, k, box, d: layer.depth, onEdge, glow, strength, selected: kind === 'selected' }
  }

  function buildScene(state, lineage) {
    const { el, host, visibility, ui } = state;
    const p = el('stack');
    const W = p.clientWidth;
    if (!W) return
    const H = Math.round(clamp(W * 1.06, 395, 590));
    const chain = [...lineage.keys()]
      .reverse()
      .map((k) => visibility.get(k).name)
      .join(' → ');
    const out = canvas(p, W, H, ui.scene(chain));
    const assembly = group(out, { id: 'ri-model' });
    const unit = parseFloat(getComputedStyle(host).fontSize) || 14;
    const planes = [];
    const ref = [];
    for (const [key, row] of visibility) {
      if (!row.frame) continue
      ref.push({ box: row.frame, d: row.layer.depth });
      if (!row.blockedBy) planes.push(drawPlane(assembly, row, lineage.get(key), unit));
    }
    if (!planes.length) label(out, W / 2, H / 2, ui.allHidden, 'text-small');
    const depth = Math.max(...ref.map((item) => item.d));
    state.scene = { out, assembly, W, H, planes, ref, depth, sign: null };
    controls(state);
    project(state);
  }

  // One controller owns a single mounted inspector, including its camera and transient input state.
  class Controller {
    visibility = new Map()
    hidden = new Set()
    lastTap = null
    el = (id) => this.root.getElementById('ri-' + id)

    constructor(host, model) {
      this.host = host;
      this.root = host.shadowRoot;
      this.root.replaceChildren(cloneTemplate());
      this.rows = model.rows;
      this.windowFrame = model.windowFrame;
      this.camera = { ...model.camera };
      this.node = model.selected;
      this.lens = { pct: model.zoom, px: 0, py: 0, pivot: this.node };

      this.localize();
      this.el('language').addEventListener('click', () => {
        host.lang = this.lang === 'zh' ? 'en' : 'zh';
      });
      this.el('outline').addEventListener('click', (event) => this.clickRow(event));
      this.el('outline').addEventListener('dblclick', (event) => {
        if (event.target.closest('[data-tree]')) revealDetail(this);
      });
      bindToolbar(this);
      this.unbindGestures = bindGestures(this);
      this.observer = new ResizeObserver(() => this.scheduleResize());
      this.observer.observe(host);
      this.resize();
    }

    snapshot() {
      const { lang, node, lens, hidden, camera } = this;
      return {
        lang,
        selected: node,
        hidden: [...hidden],
        zoom: lens.pct,
        ...camera,
        pan: [lens.px, lens.py],
        pivot: lens.pivot,
      }
    }

    save() {
      clearTimeout(this.pendingSave);
      this.host.dispatchEvent(new CustomEvent('view-tree-change', { detail: this.snapshot(), bubbles: true }));
    }

    scheduleSave() {
      clearTimeout(this.pendingSave);
      this.pendingSave = setTimeout(() => this.save(), 180);
    }

    localize() {
      const { host, el, root } = this;
      const lang = /^en(?:[-_]|$)/i.test(host.lang) ? 'en' : 'zh';
      if (lang === this.lang) return
      const initial = !this.lang;
      this.lang = lang;
      this.ui = strings[lang];
      const { ui } = this;
      for (const panel of root.querySelectorAll('.ri-header,.ri-split')) panel.lang = lang;
      const languageLabel = el('language').querySelector('span');
      languageLabel.textContent = ui.language;
      languageLabel.lang = lang === 'zh' ? 'en' : 'zh';
      el('language').title = ui.switchLanguage;
      el('language').setAttribute('aria-label', ui.switchLanguage);
      el('outline').setAttribute('aria-label', ui.outline);
      root.querySelector('.ri-tools').setAttribute('aria-label', ui.tools);
      el('expand').title = ui.toggle;
      el('expand').querySelector('span').textContent = ui.layers;
      root.querySelector('label[for="ri-gap"]').textContent = ui.gap;
      el('hint').textContent = ui.hint;
      if (!initial) {
        this.lastTap = null;
        if (host.clientWidth) this.resize();
        else this.scheduleResize();
        this.save();
      }
    }

    clickRow(event) {
      const eye = event.target.closest('[data-eye]');
      if (eye && !eye.disabled) {
        const key = eye.dataset.eye;
        if (this.hidden.has(key)) this.hidden.delete(key);
        else this.hidden.add(key);
        this.render();
        if (event.detail === 0) this.visibility.get(key).row.querySelector('[data-eye]').focus({ preventScroll: true });
        this.save();
        return
      }
      const target = event.target.closest('[data-tree]');
      if (target) {
        this.lastTap = null;
        this.selectLayer(target.dataset.tree);
      }
    }

    selectLayer(key) {
      stopTween(this);
      this.node = key;
      buildScene(this, updateSelection(this));
      this.save();
    }

    render() {
      renderOutline(this);
      buildScene(this, updateSelection(this));
    }

    scheduleResize() {
      cancelAnimationFrame(this.resizeFrame);
      this.resizeFrame = requestAnimationFrame(() => this.resize());
    }

    resize() {
      const width = this.host.clientWidth;
      if (!width || (this.lastWidth === width && this.renderedLang === this.lang)) return
      if (this.renderedLang !== this.lang) {
        for (const [key, row] of this.rows) this.visibility.set(key, localizedRow(row, this.lang));
        this.renderedLang = this.lang;
      }
      this.lastWidth = width;
      this.render();
    }

    destroy() {
      this.observer.disconnect();
      this.unbindGestures();
      stopTween(this);
      cancelAnimationFrame(this.resizeFrame);
      clearTimeout(this.pendingSave);
    }
  }

  // The same classic script can be required by the standalone Node renderer.
  if (typeof module !== 'undefined' && module.exports) module.exports = { normalize, design };

  const tagName = 'view-tree-3d';
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    class ViewTree3D extends HTMLElement {
      #model
      #controller
      static observedAttributes = ['lang']
      attributeChangedCallback() {
        this.#controller?.localize();
      }
      constructor() {
        super();
        this.attachShadow({ mode: 'open' });
      }
      set data(value) {
        this.#model = normalize(value);
        if (this.isConnected) this.#refresh();
      }
      get state() {
        return this.#controller?.snapshot()
      }
      #refresh() {
        this.#controller?.destroy();
        this.#controller = new Controller(this, this.#model);
      }
      connectedCallback() {
        if (this.#model) this.#refresh();
      }
      disconnectedCallback() {
        this.#controller?.destroy();
        this.#controller = null;
      }
    }
    customElements.define(tagName, ViewTree3D);
  }

})();
