// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const require = table ? name => table[name] : module.require.bind(module);
const exports = table ? (table['./index.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

const design = require('./design.js');
const model = require('./model.js');
const controller = require('./controller.js');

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
      // The host may receive data while the classic scripts are still loading.
      if (Object.hasOwn(this, 'data')) {
        this.#model = model.normalize(this.data);
        delete this.data;
      }
    }
    set data(value) {
      this.#model = model.normalize(value);
      if (this.isConnected) this.#refresh();
    }
    get state() {
      return this.#controller?.snapshot()
    }
    #refresh() {
      this.#controller?.destroy();
      this.#controller = new controller.Controller(this, this.#model);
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

exports.design = design.design;
exports.normalize = model.normalize;
}
