// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const require = table ? name => table[name] : module.require.bind(module);
const exports = table ? (table['./styles.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

const design = require('./design.js');
const dom = require('./dom.js');
const toolbarStyles = require('./toolbar-styles.js');

const styles = /* CSS */ `
  :host {
    display: block;
    container-type: inline-size;
    color-scheme: light dark;
    --paper: var(--background, ${dom.theme(design.design.ui.paper)});
    --ink: var(--foreground, ${dom.theme(design.design.ui.ink)});
    --muted-text: ${dom.theme(design.design.ui.muted)};
    --hair: color-mix(in srgb, var(--ink) 22%, var(--paper));
    --outline: color-mix(in srgb, var(--ink) 46%, var(--paper));
    --ghost: color-mix(in srgb, var(--ink) 5%, var(--paper));
    --kit: ${dom.theme(design.design.frameworks.AppKit.marker)};
    --swift: ${dom.theme(design.design.frameworks.SwiftUI.marker)};
    --trail: ${dom.theme(design.design.ui.trail)};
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
    grid-template-columns: clamp(303px, 40%, 410px) minmax(0, 1fr);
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
  ${toolbarStyles.toolbarStyles}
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
    --plane-line: var(--foreground, ${dom.theme(design.design.ui.line)});
    --hair: color-mix(in srgb, var(--plane-line) 22%, light-dark(var(--paper), transparent));
    --outline: light-dark(color-mix(in srgb, var(--ink) 46%, var(--paper)), color-mix(in srgb, var(--plane-line) 44%, transparent));
    --keyline: light-dark(transparent, ${design.design.ui.paper[1]});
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
  .ri-fig text.ri-label {
    fill: var(--foreground, ${dom.theme(design.design.ui.label)});
    stroke: var(--keyline);
    stroke-width: 2px;
    stroke-linejoin: round;
    paint-order: stroke fill;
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

exports.styles = styles;
}
