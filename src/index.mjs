import { design } from './design.mjs'
import { normalize } from './model.mjs'
import { Controller } from './controller.mjs'

export { normalize, design }

const tagName = 'view-tree-3d'
if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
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
      // The host may receive data while the classic scripts are still loading.
      if (Object.hasOwn(this, 'data')) {
        this.#model = normalize(this.data)
        delete this.data
      }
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
      this.#controller = new Controller(this, this.#model)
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
}
