// Dependency-free Web Component. The offline renderer shares this validator.
;(() => {
  const tagName = 'view-tree-3d'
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
  }

  function layerFor(row, parent) {
    const { kind, framework, frame, children = [] } = row
    const groupStart = !parent || framework !== parent.framework
    const face = design.faces[kind]
    const compact = Math.min(frame[2], frame[3]) < design.shadow.minSize
    const bridge = (kind === 'panel' || kind === 'paper') &&
      children.some((child) => child?.frame && child.framework !== framework)
    const role = bridge ? design.bridges[framework] : face
    const surface = groupStart && kind === 'panel' ? 'shell' : role.surface
    // Keep scroll indicators on the same plane as the viewport they describe.
    let step = role.step
    if (groupStart) step = design.frameworks[framework].boundary
    else if (kind === 'panel' && !bridge && parent.layer.groupStart) step = design.groupInset
    else if (kind === 'spacer' && parent.kind === 'scroll') step = design.faces.clip.step
    return {
      depth: parent ? parent.layer.depth + step : 0,
      groupStart,
      surface,
      shadow: surface !== null && !compact,
      radius: row.radius ?? face.radius,
    }
  }
  const initialPose = { yaw: 27, pitch: -9, gap: 90 }
  const scaleBasis = 2.2,
    minZoom = 100 / scaleBasis,
    maxZoom = 1200
  const textFields = ['name', 'role', 'source', 'detail', 'badge', 'text']
  function isText(value, required) {
    const valid = (s) => typeof s === 'string' && (!required || s.trim().length > 0)
    if (valid(value)) return true
    if (value == null) return !required
    if (typeof value !== 'object' || Array.isArray(value)) return false
    const entries = Object.entries(value)
    return entries.length > 0 && entries.every(([key, s]) => (key === 'zh' || key === 'en') && valid(s))
  }
  function localizedRow(row, lang) {
    const result = { ...row }
    for (const field of textFields) {
      const value = row[field]
      if (value && typeof value === 'object') result[field] = value[lang] ?? value.en ?? value.zh
    }
    return result
  }
  function isEmbeddedImage(src) {
    if (typeof src !== 'string') return false
    const match = /^data:image\/(?:png|jpeg|webp|svg\+xml);base64,([\da-z+/]+)(={0,2})$/i.exec(src)
    if (!match) return false
    const [, data, padding] = match
    return padding ? (data.length + padding.length) % 4 === 0 : data.length % 4 !== 1
  }

  function languageOf(host) {
    return /^en(?:[-_]|$)/i.test(host.lang) ? 'en' : 'zh'
  }
  function normalize(input) {
    function need(test, message) {
      if (!test) throw new TypeError(message)
    }
    const validBox = (f) =>
      Array.isArray(f) && f.length === 4 && [...f].every(Number.isFinite) && f[2] > 0 && f[3] > 0
    const rows = new Map()
    function visit(item, parent, d) {
      need(item && typeof item === 'object', 'Each node must be an object')
      const { id, frame, framework, children = [], kind = 'panel' } = item
      need(typeof id === 'string' && id.trim() && !rows.has(id), 'Expected a unique node id: ' + id)
      need(['AppKit', 'SwiftUI'].includes(framework), 'Invalid framework: ' + id)
      need(typeof kind === 'string' && Object.hasOwn(design.faces, kind), 'Invalid kind: ' + id)
      need(
        validBox(frame) || (parent && frame === null),
        'Invalid [x,y,width,height] or missing frame: ' + id,
      )
      need(!parent || parent.frame || !frame, 'Visible node inside a nil branch: ' + id)
      if (!parent) need(frame[0] === 0 && frame[1] === 0, 'Root must start at [0,0]')
      if (item.focus != null) need(validBox(item.focus), 'Invalid focus: ' + id)
      if (item.radius != null) need(Number.isFinite(item.radius) && item.radius >= 0, 'Invalid radius: ' + id)
      for (const field of textFields) {
        need(isText(item[field], field === 'name'), 'Invalid ' + field + ': ' + id)
      }
      if (kind === 'image') need(isEmbeddedImage(item.src), 'Image needs an embedded base64 image: ' + id)
      need(Array.isArray(children), 'Expected children array: ' + id)
      const row = {
        ...item,
        kind,
        d,
        parent: parent?.id,
        frame: frame?.slice() ?? null,
        focus: item.focus?.slice(),
        branch: children.length > 0,
      }
      row.layer = frame ? layerFor(row, parent) : null
      rows.set(id, row)
      for (const child of children) visit(child, row, d + 1)
    }
    visit(input?.root, null, 0)
    // Normalize ONCE across the entire tree. Never re-fit branches after hiding or picking.
    let maxLevel = 0, maxDepth = 0
    for (const { d, layer } of rows.values()) {
      if (!layer) continue
      maxLevel = Math.max(maxLevel, d)
      maxDepth = Math.max(maxDepth, layer.depth)
    }
    if (maxDepth) {
      const scale = maxLevel / maxDepth
      for (const { layer } of rows.values()) if (layer) layer.depth *= scale
    }
    const selected = input.selected === undefined ? input.root.id : input.selected
    need(selected === null || rows.has(selected), 'Unknown selected id: ' + selected)
    const camera = { ...initialPose }
    for (const [key, limit] of [
      ['yaw', 180],
      ['pitch', 90],
      ['gap', 160],
    ]) {
      const n = input[key] ?? initialPose[key]
      need(Number.isFinite(n) && n >= (key === 'gap' ? 0 : -limit) && n <= limit, 'Invalid ' + key)
      camera[key] = n
    }
    const zoom = input.zoom ?? 100
    need(Number.isFinite(zoom) && zoom >= minZoom && zoom <= maxZoom, 'Invalid zoom')
    return { rows, selected, zoom, camera, windowFrame: input.root.frame.slice() }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { normalize, design }
  if (typeof customElements === 'undefined' || customElements.get(tagName)) return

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
  }

  const theme = ([light, dark]) => 'light-dark(' + light + ', ' + dark + ')'
  const template = document.createElement('template')
  template.innerHTML = /* HTML */ `
    <style>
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
    </style>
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
  `

  function mount(host, model) {
    const root = host.shadowRoot
    root.replaceChildren(template.content.cloneNode(true))
    const el = (id) => root.getElementById('ri-' + id)
    const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches
    const { rows, windowFrame } = model
    const visibility = new Map()
    let lang, ui
    const hidden = new Set()
    let camera = { ...model.camera },
      lastGap = camera.gap || initialPose.gap
    let node = model.selected,
      lens = { pct: model.zoom, px: 0, py: 0, pivot: node }
    let scene,
      grab = null,
      tween = 0,
      pendingSave = 0
    const pointers = new Map()
    let pinch = null,
      webkitGesture = null,
      lastTap = null

    function snapshot() {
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
    function save() {
      clearTimeout(pendingSave)
      host.dispatchEvent(new CustomEvent('view-tree-change', { detail: snapshot(), bubbles: true }))
    }
    function localize() {
      const next = languageOf(host)
      if (lang === next) return
      const initial = !lang
      lang = next
      ui = strings[lang]
      for (const panel of root.querySelectorAll('.ri-header,.ri-split')) panel.lang = lang
      const languageLabel = el('language').querySelector('span')
      languageLabel.textContent = ui.language
      languageLabel.lang = lang === 'zh' ? 'en' : 'zh'
      el('language').title = ui.switchLanguage
      el('language').setAttribute('aria-label', ui.switchLanguage)
      el('outline').setAttribute('aria-label', ui.outline)
      root.querySelector('.ri-tools').setAttribute('aria-label', ui.tools)
      el('expand').title = ui.toggle
      el('expand').querySelector('span').textContent = ui.layers
      root.querySelector('label[for="ri-gap"]').textContent = ui.gap
      el('hint').textContent = ui.hint
      if (!initial) {
        lastTap = null
        if (host.clientWidth) resize()
        else scheduleResize()
        save()
      }
    }
    el('language').addEventListener('click', () => {
      host.lang = lang === 'zh' ? 'en' : 'zh'
    })
    localize()
    function html(p, tag, cls, txt) {
      const a = document.createElement(tag)
      if (cls) a.className = cls
      if (txt !== undefined) a.textContent = txt
      p.append(a)
      return a
    }
    function mark(p, k) {
      let a = html(p, 'span', 'ri-dot ' + k)
      a.setAttribute('aria-hidden', 'true')
      return a
    }
    function svg(p, tag, attrs = {}, txt) {
      const a = document.createElementNS('http://www.w3.org/2000/svg', tag)
      for (const [key, value] of Object.entries(attrs)) if (value !== undefined) a.setAttribute(key, value)
      if (txt !== undefined) a.textContent = txt
      p.append(a)
      return a
    }
    const bg = 'var(--paper)',
      ink = 'var(--ink)',
      hair = 'var(--hair)',
      edge = 'var(--outline)'
    const glowColor = 'var(--trail)'
    const mix = (c, p, base = bg) => 'color-mix(in srgb,' + c + ' ' + p + '%,' + base + ')'
    function fig(p, w, h, desc) {
      p.replaceChildren()
      return svg(p, 'svg', {
        viewBox: [0, 0, w, h].join(' '),
        role: 'img',
        'aria-label': desc,
        class: 'ri-fig tabular-nums',
      })
    }
    const group = (p, transform, attrs) => svg(p, 'g', { transform, ...attrs })
    const rect = (p, x, y, w, h, fill = bg, stroke = 'none', rx = 0, other) =>
      svg(p, 'rect', { x, y, width: w, height: h, fill, stroke, rx, ...other })
    const line = (p, x1, y1, x2, y2, stroke = hair, sw = 1, extra) =>
      svg(p, 'line', { x1, y1, x2, y2, stroke, 'stroke-width': sw, ...extra })
    const path = (p, d, fill = 'none', stroke = 'none', sw = 1, extra) =>
      svg(p, 'path', { d, fill, stroke, 'stroke-width': sw, ...extra })
    const circ = (p, cx, cy, r, fill, stroke = 'none', sw = 1) =>
      svg(p, 'circle', { cx, cy, r, fill, stroke, 'stroke-width': sw })
    const label = (p, x, y, text, cls = '', align = 'start') =>
      svg(p, 'text', { x, y, 'text-anchor': align, 'dominant-baseline': 'central', class: cls }, text)
    const scale = (x, y, w, h = w) => 'translate(' + x + ' ' + y + ') scale(' + w + ' ' + h + ')'
    const sec = 'text-small'
    const unit = () => parseFloat(getComputedStyle(host).fontSize) || 14
    const fmt = (x) => (Math.abs(x) < 0.00001 ? '0' : String(Math.round(10 * x) / 10).replace('-', '−'))
    function detail(p, tag, desc, ref) {
      p.replaceChildren()
      html(p, 'span', 'ri-strong', tag)
      if (ref) html(p, 'span', 'text-small text-muted tabular-nums', ref)
      html(p, 'span', '', desc)
    }
    function faceText(g, x, y, str, width) {
      const text = label(g, 0, 0, str, '', 'middle')
      const natural = text.getComputedTextLength() || unit() * str.length
      text.setAttribute('transform', scale(x, y, Math.min(13 / unit(), width / natural)))
    }
    function tree() {
      const list = el('outline'),
        legend = el('legend')
      list.replaceChildren()
      legend.replaceChildren()
      for (const type of ['AppKit', 'SwiftUI']) {
        if (!Array.from(visibility.values()).some((n) => n.framework === type)) continue
        const item = html(legend, 'span', 'ri-key')
        mark(item, type)
        html(item, 'span', '', type)
      }
      html(legend, 'span', '', ui.legend)
      const width = list.clientWidth
      const depth = Math.max(...Array.from(visibility.values(), (n) => n.d))
      const indent = Math.min(15, Math.max(1, (width - 208) / Math.max(depth, 1)))
      const lines = svg(list, 'svg', { class: 'ri-lines', 'aria-hidden': 'true', width: '100%' })
      const trace = group(lines)
      for (const [key, b] of visibility) {
        const { d, frame, name, framework, parent } = b
        const inherited = visibility.get(parent)?.blockedBy
        b.blockedBy = inherited || (hidden.has(key) ? key : null)
        const row = html(list, 'div', 'ri-row' + (b.blockedBy ? ' ri-off' : ''))
        row.style.paddingLeft = d * indent + 5 + 'px'
        b.row = row
        b.dot = mark(row, framework)
        b.button = html(row, 'button', '', name)
        b.button.type = 'button'
        b.button.dataset.tree = key
        b.button.title = name
        b.button.setAttribute('aria-label', ui.node(name, framework, d + 1, b.blockedBy))
        b.relation = html(row, 'span', 'ri-relation')
        b.relation.hidden = true
        const dock = html(row, 'div', 'ri-eye')
        if (!frame) {
          html(dock, 'span', '', 'nil')
        } else {
          const eye = html(dock, 'button')
          eye.type = 'button'
          eye.dataset.eye = key
          eye.disabled = !!inherited
          eye.title = inherited
            ? ui.inherited(visibility.get(inherited).name)
            : ui.visibility(name, b.blockedBy, b.branch)
          eye.setAttribute('aria-label', eye.title)
          const icon = svg(eye, 'svg', { viewBox: '0 0 20 20', width: 17, height: 17, 'aria-hidden': true })
          path(
            icon,
            'M2 10 Q5 4.6 10 4.6 Q15 4.6 18 10 Q15 15.4 10 15.4 Q5 15.4 2 10Z',
            'none',
            'currentColor',
            1.35,
          )
          circ(icon, 10, 10, 2.45, 'none', 'currentColor', 1.35)
          if (b.blockedBy) line(icon, 3, 3, 17, 17, 'currentColor', 1.75)
        }
      }
      const origin = list.getBoundingClientRect()
      for (const [key, b] of visibility) {
        const a = b.dot.getBoundingClientRect()
        const x = a.left + a.width / 2 - origin.left,
          y = a.top + a.height / 2 - origin.top
        b.center = [x, y]
        if (!b.parent) continue
        const [px, py] = visibility.get(b.parent).center
        const bend =
          'M' +
          px +
          ' ' +
          (py + 6) +
          'V' +
          (y - 4) +
          'Q' +
          px +
          ' ' +
          y +
          ' ' +
          (px + 4) +
          ' ' +
          y +
          'H' +
          (x - 6)
        path(lines, bend, 'none', hair, 1.1)
        b.edge = path(trace, bend, 'none', glowColor, 1.65, {
          'stroke-linecap': 'round',
          'stroke-opacity': 0.64,
          'data-branch': key,
        })
      }
      lines.append(trace)
      lines.setAttribute('height', list.offsetHeight)
      // Reserve both translations so changing the selected node or language keeps the canvas in place.
      const scratch = html(root, 'div')
      scratch.style.cssText =
        'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;height:0;overflow:hidden'
      scratch.style.width = el('detail').clientWidth + 'px'
      const texts = []
      for (const locale of Object.keys(strings)) {
        for (const row of rows.values()) {
          const b = localizedRow(row, locale)
          const p = html(scratch, 'div', 'ri-detail')
          detail(p, b.role || b.name, b.detail || '', b.source)
          texts.push(p)
        }
      }
      el('detail').style.minHeight = Math.max(...texts.map((i) => i.offsetHeight)) + 'px'
      scratch.style.width = el('hint').clientWidth + 'px'
      const hints = Object.values(strings).map(({ hint }) => html(scratch, 'div', 'text-small', hint))
      el('hint').style.minHeight = Math.max(...hints.map((h) => h.offsetHeight)) + 'px'
      scratch.remove()
      showNode()
    }

    function showNode() {
      const entry = visibility.get(node)
      if (entry) detail(el('detail'), entry.role || entry.name, entry.detail || '', entry.source)
      else detail(el('detail'), ui.overview, '', ui.inspect)
      const trail = new Map()
      for (let b = entry; b?.frame && !b.blockedBy; b = visibility.get(b.parent)) {
        trail.set(b.id, b === entry ? 'selected' : b.id === entry.parent ? 'parent' : 'ancestor')
      }
      for (const [key, b] of visibility) {
        const kind = trail.get(key)
        b.button.setAttribute('aria-current', String(key === node))
        if (kind) b.row.dataset.trail = kind
        else delete b.row.dataset.trail
        if (b.edge) b.edge.style.display = kind ? '' : 'none'
        const note = key === node ? ui.selected : kind ? b.badge || (kind === 'parent' ? ui.parent : '') : ''
        b.relation.textContent = note
        b.relation.hidden = !note
        b.relation.title = note
      }
      buildScene(trail)
    }

    // A face is always painted in window coordinates. The foreground owns its own pixels.
    function paintFace(g, wire, b, radius) {
      const f = b.frame
      const [x, y, w, h] = f
      const { kind, text, layer } = b
      const colors = design.frameworks[b.framework]
      if (layer.shadow) {
        const shade = (type, color) => {
          const spec = design.shadow[type]
          const s = spec.spread
          rect(wire, x + spec.x - s, y + spec.y - s, w + 2 * s, h + 2 * s, theme(color), 'none', radius + s, {
            opacity: layer.groupStart ? spec.groupOpacity ?? spec.opacity : spec.opacity,
            filter: 'url(#ri-' + type + ')',
            'pointer-events': 'none',
          })
        }
        shade('soft', design.ui.shadow)
        if (layer.groupStart) shade('haze', colors.haze)
      }
      if (layer.surface) {
        // In the assembled view only real, opaque backgrounds remain.
        const target = kind === 'window' || kind === 'paper' || kind === 'scroll' ? g : wire
        rect(target, ...f, theme(colors.surfaces[layer.surface]), 'none', radius, {
          'data-surface': layer.surface,
        })
      }
      if (kind === 'window') {
        rect(g, ...f, 'none', edge, radius, { class: 'ri-face' })
        const bar = Math.min(32, h)
        const barFill = theme(design.ui.titleBar)
        rect(g, x, y, w, bar, barFill, 'none', Math.min(bar / 2, radius))
        rect(g, x, y + bar / 2, w, bar / 2, barFill)
        line(g, x, y + bar, x + w, y + bar, hair, 1.2)
        if (w > 100 && bar > 14)
          for (let i = 0; i < 3; i++) circ(g, x + 21 + i * 22, y + bar / 2, 6.5, mix(ink, 27 + 9 * i))
        if (text) faceText(g, x + w / 2, y + bar / 2, text, Math.min(w * 0.57, text.length * 13))
      } else if (kind === 'scroll' || (kind === 'paper' && layer.surface === 'inset')) {
        rect(g, ...f, 'none', kind === 'scroll' ? hair : edge, radius, {
          class: 'ri-face',
          'stroke-width': kind === 'scroll' ? 0.8 : 0.9,
        })
      } else if (kind === 'label' || kind === 'button') {
        const button = kind === 'button'
        if (button) rect(g, ...f, theme(design.ui.button), hair, radius, { 'stroke-width': 1 })
        const str = text || b.name
        faceText(
          g,
          x + w / 2,
          y + h / 2,
          str,
          Math.min(Math.max(1, w - (button ? 16 : 0)), str.length * Math.min(h * 0.85, 13)),
        )
      } else if (kind === 'image') {
        svg(g, 'image', { x, y, width: w, height: h, href: b.src, preserveAspectRatio: 'none' })
      }
    }

    function focusBox(key) {
      const b = visibility.get(key)
      if (!b?.frame) return null
      const [x, y, w, h] = b.focus || b.frame
      return { x, y, w, h, depth: b.layer.depth }
    }
    const clamp = (x, l, r) => Math.min(r, Math.max(l, x))
    const wrapped = (angle) =>
      angle >= -180 && angle <= 180 ? angle : ((((angle + 180) % 360) + 360) % 360) - 180
    const roundAngles = () => {
      camera.yaw = Math.round(wrapped(camera.yaw))
      camera.pitch = Math.round(clamp(camera.pitch, -90, 90))
    }
    function controls() {
      const gap = Math.round(camera.gap)
      const slider = el('gap')
      slider.value = gap
      slider.style.setProperty('--progress', (gap / slider.max) * 100 + '%')
      slider.setAttribute('aria-valuetext', fmt(gap) + ' pt')
      el('gap-read').textContent = fmt(gap) + ' pt'
      el('expand').setAttribute('aria-pressed', String(camera.gap > 0))
      const flat = !camera.yaw && !camera.pitch
      el('front').toggleAttribute('data-flat', flat)
      const caption = el('front').querySelector('span')
      const title = flat ? ui.angled : ui.front
      if (caption.textContent !== title) caption.textContent = title
    }
    function focusPoint() {
      const box = focusBox(lens.pivot)
      return box ? [box.x + box.w / 2, box.y + box.h / 2, box.depth * camera.gap] : null
    }
    function viewVolume() {
      const { W, H, depth, volume } = scene
      if (volume) return volume
      // Reserve room for the full depth once. Gap changes only the positions along Z.
      const x = windowFrame[2] / 2,
        y = windowFrame[3] / 2,
        z = (depth * Number(el('gap').max)) / 2
      const radiusX = Math.hypot(x, z),
        radiusY = Math.hypot(x, y, z)
      const margin = Math.max(12, Math.round(W * 0.035))
      const base = scaleBasis * Math.min((W / 2 - margin) / radiusX, (H / 2 - margin) / radiusY, 1.15)
      return (scene.volume = { x, y, base })
    }
    function revealDetail() {
      const box = focusBox(node)
      if (!box || !scene || visibility.get(node).blockedBy) return
      const { W, H } = scene
      const full = viewVolume().base
      const usable = W * (visibility.get(node).focus ? 0.79 : 0.49)
      const pct = clamp(
        Math.round((100 * Math.min(usable / box.w, (H * 0.56) / box.h)) / full),
        box.h <= 32 || box.w <= 32 ? 200 : 125,
        maxZoom,
      )
      animatePose({ yaw: 0, pitch: 0 }, pct, node)
    }
    function buildScene(lineage) {
      const p = el('stack'),
        W = p.clientWidth
      if (!W) return
      const H = Math.round(clamp(W * 1.06, 395, 590))
      const chain = [...lineage.keys()]
        .reverse()
        .map((k) => visibility.get(k).name)
        .join(' → ')
      const out = fig(p, W, H, ui.scene(chain))
      const defs = svg(out, 'defs')
      for (const type of ['soft', 'haze']) {
        const filter = svg(defs, 'filter', {
          id: 'ri-' + type, x: '-50%', y: '-50%', width: '200%', height: '200%',
        })
        svg(filter, 'feGaussianBlur', { stdDeviation: design.shadow[type].blur })
      }
      const assembly = group(out, undefined, { id: 'ri-model' })
      const planes = []
      const ref = []
      for (const [k, r] of visibility) {
        if (!r.frame) continue
        const box = r.frame
        ref.push({ box, d: r.layer.depth })
        if (r.blockedBy) continue
        const g = group(assembly, undefined, {
          'data-pick': k,
          'data-depth': r.d,
          'data-xywh': r.frame.join(','),
        })
        svg(g, 'title', {}, r.name)
        const { radius } = r.layer
        const kind = lineage.get(k),
          selected = kind === 'selected'
        if (kind) g.dataset.trail = kind
        // The halo sits behind the face. Only the perimeter changes with selection.
        const color = kind ? glowColor : edge
        const stroke = design.stroke[kind || 'normal']
        const strength = stroke.opacity
        const glow = kind
          ? group(g, undefined, { 'pointer-events': 'none', 'aria-hidden': 'true', 'data-glow': k })
          : null
        if (glow) {
          for (const [width, alpha] of design.stroke.halo) {
            rect(glow, ...box, 'none', glowColor, radius, {
              'vector-effect': 'non-scaling-stroke',
              'stroke-width': width,
              'stroke-opacity': alpha,
            })
          }
        }
        const wire = group(g)
        paintFace(g, wire, r, radius)
        const shape = rect(g, ...box, 'none', color, radius, { class: 'ri-face', 'stroke-width': stroke.width })
        const onEdge = line(assembly, 0, 0, 0, 0, color, stroke.edge, {
          'data-pick': k,
          'stroke-opacity': kind ? strength : 1,
        })
        planes.push({ g, wire, shape, k, box, d: r.layer.depth, onEdge, glow, strength, selected })
      }
      if (!planes.length) label(out, W / 2, H / 2, ui.allHidden, sec, 'middle')
      const depth = Math.max(...ref.map((item) => item.d))
      scene = { out, assembly, W, H, planes, ref, depth, sign: null }
      controls()
      project()
    }
    function project(offset) {
      if (!scene) return
      const { W, H, assembly, planes, ref } = scene
      const { yaw, pitch, gap } = camera
      const theta = (yaw * Math.PI) / 180,
        phi = (pitch * Math.PI) / 180
      // Orthographic camera after Y and X rotation. Keep every frame in window coordinates.
      const a = Math.cos(theta),
        b = Math.sin(theta) * Math.sin(phi),
        c = 0,
        d = Math.cos(phi)
      const u = Math.sin(theta),
        v = -a * Math.sin(phi),
        normal = a * d
      const volume = viewVolume()
      const factor = (volume.base * lens.pct) / 100
      const midZ = (scene.depth * gap) / 2
      const midX = volume.x * a + volume.y * c + midZ * u
      const midY = volume.x * b + volume.y * d + midZ * v
      let left = Infinity,
        right = -Infinity,
        top = Infinity,
        bottom = -Infinity
      // Projected bounds only restrict panning. Never feed them back into zoom or pivot.
      for (const item of ref) {
        const z = item.d * gap
        const [x, y, w, h] = item.box
        for (const xx of [x, x + w])
          for (const yy of [y, y + h]) {
            const px = xx * a + yy * c + z * u,
              py = xx * b + yy * d + z * v
            left = Math.min(left, px)
            right = Math.max(right, px)
            top = Math.min(top, py)
            bottom = Math.max(bottom, py)
          }
      }
      const anchor = focusPoint()
      const t = clamp((lens.pct - 100) / 100, 0, 1),
        lock = t * t * (3 - 2 * t)
      const ax = anchor ? factor * lock * (midX - (anchor[0] * a + anchor[1] * c + anchor[2] * u)) : 0
      const ay = anchor ? factor * lock * (midY - (anchor[0] * b + anchor[1] * d + anchor[2] * v)) : 0
      const limitX = (x) => clamp(x, (midX - right) * factor, (midX - left) * factor)
      const limitY = (y) => clamp(y, (midY - bottom) * factor, (midY - top) * factor)
      if (offset) {
        lens.px = (limitX(offset.x) - ax) / W
        lens.py = (limitY(offset.y) - ay) / H
      }
      const panX = limitX(ax + lens.px * W),
        panY = limitY(ay + lens.py * H)
      scene.move = { x: panX, y: panY, pct: lens.pct }
      const cx = W / 2 - factor * midX + panX,
        cy = H / 2 - factor * midY + panY
      const sign = gap === 0 ? 0 : normal < 0 ? -1 : 1
      if (scene.sign !== sign) {
        const sorted = sign === 0 ? planes : [...planes].sort((l, r) => sign * (l.d - r.d))
        for (const pl of sorted) assembly.append(pl.g, pl.onEdge)
        scene.sign = sign
      }
      const axisHead = Math.abs(normal) < 0.00001
      const separation = clamp((Math.hypot(u, v) * gap * factor) / 14, 0, 1)
      const coord = (x, y, z) => [
        cx + (a * x + c * y + u * z) * factor,
        cy + (b * x + d * y + v * z) * factor,
      ]
      const endpoints = (line, start, end) => {
        line.setAttribute('x1', start[0])
        line.setAttribute('y1', start[1])
        line.setAttribute('x2', end[0])
        line.setAttribute('y2', end[1])
      }
      for (const pl of planes) {
        const { g, k, wire, shape, d: depth, box, onEdge, glow, selected, strength } = pl
        const spacer = visibility.get(k).kind === 'spacer'
        const z = depth * gap
        const [dx, dy] = coord(0, 0, z)
        g.setAttribute(
          'transform',
          'matrix(' + [a * factor, b * factor, c * factor, d * factor, dx, dy].join(' ') + ')',
        )
        g.setAttribute('data-z', z)
        wire.setAttribute('opacity', separation)
        const light = (selected ? 1 : separation) * strength
        if (glow) glow.setAttribute('opacity', light)
        const idleOpacity = spacer ? design.stroke.spacerOpacity : strength
        shape.setAttribute('stroke-opacity', glow ? light : separation * idleOpacity)
        shape.setAttribute('pointer-events', spacer && separation === 0 ? 'none' : 'all')
        g.style.pointerEvents = separation === 0 && spacer ? 'none' : ''
        g.style.display = axisHead ? 'none' : ''
        onEdge.style.display = axisHead ? '' : 'none'
        if (axisHead) {
          const [x, y, w, h] = box
          const pts = [
            [x, y],
            [x + w, y],
            [x + w, y + h],
            [x, y + h],
          ].map((pt) => coord(...pt, z))
          const idx = Math.abs(a) > 0.0001 ? 0 : 1
          pts.sort((pt, other) => pt[idx] - other[idx])
          endpoints(onEdge, pts[0], pts[3])
        }
      }
    }
    function stopTween() {
      if (tween) cancelAnimationFrame(tween)
      tween = 0
    }
    function animatePose(target, pct = null, pivot = lens.pivot) {
      stopTween()
      // A new pivot must not move the image at the start of the zoom animation.
      if (pivot !== lens.pivot) {
        lens.pivot = pivot
        project(scene.move)
      }
      const start = { ...camera },
        finish = { ...camera, ...target },
        t0 = performance.now()
      const prev = { ...lens }
      const step = (now) => {
        const fraction = motion() ? clamp((now - t0) / 290, 0, 1) : 1
        const k = 1 - (1 - fraction) ** 3
        for (const key of Object.keys(target)) camera[key] = start[key] + k * (finish[key] - start[key])
        if (pct !== null)
          lens = {
            ...prev,
            pct: fraction === 1 ? pct : prev.pct + (pct - prev.pct) * k,
            px: prev.px * (1 - k),
            py: prev.py * (1 - k),
          }
        if (fraction === 1) camera = finish
        controls()
        project()
        if (fraction < 1) tween = requestAnimationFrame(step)
        else {
          tween = 0
          save()
        }
      }
      tween = requestAnimationFrame(step)
    }
    el('expand').addEventListener('click', () => {
      if (camera.gap > 0) lastGap = Math.round(camera.gap) || lastGap
      animatePose({ gap: camera.gap > 0 ? 0 : lastGap })
    })
    el('front').addEventListener('click', () => {
      animatePose(
        camera.yaw || camera.pitch
          ? { yaw: 0, pitch: 0 }
          : { yaw: initialPose.yaw, pitch: initialPose.pitch },
      )
    })
    el('gap').addEventListener('input', (e) => {
      stopTween()
      camera.gap = Number(e.target.value)
      if (camera.gap > 0) lastGap = camera.gap
      controls()
      project()
    })
    el('gap').addEventListener('change', save)
    el('outline').addEventListener('click', (e) => {
      const eye = e.target.closest('[data-eye]')
      if (eye && !eye.disabled) {
        const k = eye.dataset.eye
        if (hidden.has(k)) hidden.delete(k)
        else hidden.add(k)
        tree()
        if (e.detail === 0) visibility.get(k).row.querySelector('[data-eye]').focus({ preventScroll: true })
        save()
        return
      }
      const target = e.target.closest('[data-tree]')
      if (target) {
        lastTap = null
        selectLayer(target.dataset.tree)
      }
    })
    el('outline').addEventListener('dblclick', (e) => {
      if (e.target.closest('[data-tree]')) revealDetail()
    })
    function selectLayer(key) {
      stopTween()
      node = key
      showNode()
      save()
    }
    const pad = el('stack')
    function localPoint(e) {
      const rect = pad.getBoundingClientRect()
      const x = e.clientX - rect.left,
        y = e.clientY - rect.top
      if (e.pointerType === 'touch') return { x: x - rect.width / 2, y: y - rect.height / 2 }
      return {
        x: x >= 0 && x <= rect.width ? x - rect.width / 2 : 0,
        y: y >= 0 && y <= rect.height ? y - rect.height / 2 : 0,
      }
    }
    function pinchState() {
      const [a, b] = [...pointers.values()]
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)) }
    }
    function zoomAt(requested, base, from, to = null) {
      stopTween()
      lens.pct = clamp(requested, minZoom, maxZoom)
      const ratio = lens.pct / base.pct
      const end = to || from
      project(
        !to && lens.pct <= minZoom
          ? { x: 0, y: 0 }
          : { x: end.x + (base.x - from.x) * ratio, y: end.y + (base.y - from.y) * ratio },
      )
      controls()
    }
    function updateTouchPair() {
      if (!pinch || pointers.size !== 2) return
      pinch.frame = 0
      const current = pinchState(),
        { start, move } = pinch
      // Sample both contacts together so parallel swipes don't briefly zoom between events.
      const parallel = Math.abs(current.dist - start.dist) < Math.max(3, start.dist * 0.025)
      const ratio = parallel ? 1 : current.dist / start.dist
      zoomAt(move.pct * ratio, move, start, current)
    }
    function scheduleSave() {
      clearTimeout(pendingSave)
      pendingSave = setTimeout(save, 180)
    }
    pad.addEventListener(
      'wheel',
      (e) => {
        if (!scene?.planes.length || e.metaKey || e.altKey) return
        e.preventDefault()
        if (webkitGesture || pinch) return
        stopTween()
        lastTap = null
        const { move, W, H } = scene
        const dx = e.deltaX * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? W : 1)
        const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1)
        // Trackpads deliver two-finger scrolling as wheel deltas, and pinch as Ctrl+wheel.
        if (e.ctrlKey) zoomAt(lens.pct * Math.exp(-dy * 0.01), move, localPoint(e))
        else project({ x: move.x - dx, y: move.y - dy })
        scheduleSave()
      },
      { passive: false },
    )
    pad.addEventListener(
      'gesturestart',
      (e) => {
        e.preventDefault()
        if (pointers.size >= 2 || !scene) return
        stopTween()
        webkitGesture = { point: localPoint(e), move: scene.move }
      },
      { passive: false },
    )
    pad.addEventListener(
      'gesturechange',
      (e) => {
        e.preventDefault()
        if (!webkitGesture || pinch || !Number.isFinite(e.scale)) return
        const { point, move } = webkitGesture
        zoomAt(move.pct * e.scale, move, point)
        scheduleSave()
      },
      { passive: false },
    )
    pad.addEventListener(
      'gestureend',
      (e) => {
        e.preventDefault()
        if (webkitGesture) {
          webkitGesture = null
          save()
        }
      },
      { passive: false },
    )
    pad.addEventListener('pointerdown', (e) => {
      if (!scene || (e.button !== 0 && e.button !== 1) || pointers.size >= 2) return
      stopTween()
      pad.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, localPoint(e))
      if (pointers.size === 2) {
        pinch = { start: pinchState(), move: scene.move, frame: 0 }
        webkitGesture = null
        grab = null
        lastTap = null
        pad.classList.add('ri-drag')
        return
      }
      if (e.button === 1) e.preventDefault()
      grab = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        pose: { ...camera },
        move: scene.move,
        pan: e.shiftKey || e.button === 1,
        key: e.target.closest('[data-pick]')?.dataset.pick,
        drag: false,
      }
    })
    pad.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return
      pointers.set(e.pointerId, localPoint(e))
      if (pinch && pointers.size === 2) {
        if (!pinch.frame) pinch.frame = requestAnimationFrame(updateTouchPair)
        return
      }
      if (!grab || grab.id !== e.pointerId) return
      const dx = e.clientX - grab.x,
        dy = e.clientY - grab.y
      if (!grab.drag && Math.hypot(dx, dy) < 3) return
      grab.drag = true
      lastTap = null
      pad.classList.add('ri-drag')
      if (grab.pan) {
        project({ x: grab.move.x + dx, y: grab.move.y + dy })
        return
      }
      const sensitivity = 240 / Math.max(300, pad.clientWidth)
      camera.yaw = wrapped(grab.pose.yaw + dx * sensitivity)
      camera.pitch = clamp(grab.pose.pitch - dy * sensitivity, -90, 90)
      controls()
      project()
    })
    function finishDrag(e) {
      if (!pointers.has(e.pointerId)) return
      if (pinch?.frame) {
        cancelAnimationFrame(pinch.frame)
        updateTouchPair()
      }
      pointers.delete(e.pointerId)
      if (pad.hasPointerCapture(e.pointerId)) pad.releasePointerCapture(e.pointerId)
      if (pinch) {
        pinch = null
        grab = null
        pad.classList.remove('ri-drag')
        save()
        return
      }
      if (!grab || grab.id !== e.pointerId) return
      const last = grab
      grab = null
      pad.classList.remove('ri-drag')
      if (last.drag) {
        if (!last.pan) roundAngles()
        controls()
        project()
        save()
      } else if (e.type === 'pointerup') {
        const now = performance.now()
        if (
          lastTap &&
          last.key === lastTap.key &&
          last.key === node &&
          now - lastTap.time < 365 &&
          Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 9
        ) {
          lastTap = null
          revealDetail()
        } else if (last.key && visibility.has(last.key)) {
          lastTap = { key: last.key, x: e.clientX, y: e.clientY, time: now }
          selectLayer(last.key)
        } else {
          lastTap = null
          if (
            !last.key &&
            !last.pan &&
            node !== null &&
            Math.hypot(e.clientX - last.x, e.clientY - last.y) < 3
          )
            selectLayer(null)
        }
      }
    }
    for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'])
      pad.addEventListener(kind, finishDrag)
    let lastWidth, renderedLang, resizeFrame
    function resize() {
      const width = host.clientWidth
      if (!width || (lastWidth === width && renderedLang === lang)) return
      if (renderedLang !== lang) {
        for (const [key, row] of rows) visibility.set(key, localizedRow(row, lang))
        renderedLang = lang
      }
      lastWidth = width
      tree()
    }
    function scheduleResize() {
      cancelAnimationFrame(resizeFrame)
      resizeFrame = requestAnimationFrame(resize)
    }
    const observer = new ResizeObserver(scheduleResize)
    observer.observe(host)
    resize()
    return {
      snapshot,
      localize,
      destroy() {
        observer.disconnect()
        stopTween()
        cancelAnimationFrame(resizeFrame)
        if (pinch?.frame) cancelAnimationFrame(pinch.frame)
        clearTimeout(pendingSave)
      },
    }
  }

  class ViewTree3D extends HTMLElement {
    #model
    #controller
    static observedAttributes = ['lang']
    attributeChangedCallback() {
      this.#controller?.localize()
    }
    constructor() {
      super()
      this.attachShadow({ mode: 'open' })
    }
    set data(value) {
      this.#model = normalize(value)
      if (this.isConnected) this.#refresh()
    }
    get state() {
      return this.#controller?.snapshot()
    }
    #refresh() {
      this.#controller?.destroy()
      this.#controller = mount(this, this.#model)
    }
    connectedCallback() {
      if (this.#model) this.#refresh()
    }
    disconnectedCallback() {
      this.#controller?.destroy()
      this.#controller = null
    }
  }
  customElements.define(tagName, ViewTree3D)
})()
