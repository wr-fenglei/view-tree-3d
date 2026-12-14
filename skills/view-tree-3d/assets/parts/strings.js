// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const exports = table ? (table['./strings.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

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

exports.strings = strings;
}
