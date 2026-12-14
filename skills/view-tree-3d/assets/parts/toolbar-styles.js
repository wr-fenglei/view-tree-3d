// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const exports = table ? (table['./toolbar-styles.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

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

exports.toolbarStyles = toolbarStyles;
}
