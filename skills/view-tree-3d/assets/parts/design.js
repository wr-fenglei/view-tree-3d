// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const exports = table ? (table['./design.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

// 三段留白 / Framework groups. Shared by the browser, offline export and design lint.
// Color pairs are [light, dark]. Surface roles are independent of selection.
const design = {
  ui: {
    paper: ['#ffffff', '#14151c'],
    ink: ['#1c1e22', '#eef0f6'],
    muted: ['#82858c', '#a8adba'],
    trail: ['#956ef5', '#f29eff'],
    label: ['#1c1e22', '#ffffff'],
    line: ['#1c1e22', '#dce6ff'],
    titleBar: ['#ededed', '#242730'],
    button: ['#f1f1f2', '#21242d'],
    shadow: ['#24384d', '#000000'],
  },
  frameworks: {
    AppKit: {
      marker: ['#2566e8', '#aeb2ff'],
      haze: ['#94b9e6', '#000000'],
      boundary: 2.34,
      surfaces: {
        shell: ['#ffffff', '#22234c'],
        layout: ['#f1f7ff', '#353673'],
        inset: ['#e2edfb', '#454799'],
        content: ['#f6faff', '#2d2e61'],
      },
    },
    SwiftUI: {
      marker: ['#ff7f38', '#9ce8f0'],
      haze: ['#e8b496', '#000000'],
      boundary: 2.25,
      surfaces: {
        shell: ['#ffefe3', '#267385'],
        layout: ['#fffaf5', '#1b4857'],
        inset: ['#ffe6d4', '#46a6b8'],
        content: ['#fff5ec', '#7fd0db'],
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

exports.design = design;
}
