// Generated from src/ by npm run build.
'use strict';
{
  const parts = [
    'parts/design.js',
    'parts/model.js',
    'parts/strings.js',
    'parts/dom.js',
    'parts/toolbar-styles.js',
    'parts/styles.js',
    'parts/template.js',
    'parts/outline.js',
    'parts/projection.js',
    'parts/camera.js',
    'parts/gestures.js',
    'parts/shadows.js',
    'parts/faces.js',
    'parts/scene.js',
    'parts/controller.js',
    'parts/index.js',
  ];
  if (typeof module !== 'undefined' && typeof module.require === 'function') {
    module.exports = { ...module.require('./parts/index.js'), parts };
  } else if (!customElements.get('view-tree-3d')) {
    const base = document.currentScript.src;
    const table = Object.create(null);
    for (const path of parts) {
      const script = document.createElement('script');
      script.viewTreeParts = table;
      script.async = false;
      script.src = new URL(path, base).href;
      script.onload = () => script.remove();
      document.head.append(script);
    }
  }
}
