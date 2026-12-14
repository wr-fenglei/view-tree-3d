import { localizedRow } from './model.mjs'
import { strings } from './strings.mjs'
import { cloneTemplate } from './template.mjs'
import { renderOutline, updateSelection } from './outline.mjs'
import { bindToolbar, revealDetail, stopTween } from './camera.mjs'
import { bindGestures } from './gestures.mjs'
import { buildScene } from './scene.mjs'
import { paintView, stageView } from './projection.mjs'

// One controller owns a single mounted inspector, including its camera and transient input state.
export class Controller {
  visibility = new Map()
  hidden = new Set()
  lastTap = null
  el = (id) => this.root.getElementById('ri-' + id)

  constructor(host, model) {
    this.host = host
    this.root = host.shadowRoot
    this.root.replaceChildren(cloneTemplate())
    this.rows = model.rows
    this.windowFrame = model.windowFrame
    this.camera = { ...model.camera }
    this.node = model.selected
    this.lens = { pct: model.zoom, px: 0, py: 0, pivot: this.node }

    this.localize()
    this.el('language').addEventListener('click', () => {
      host.lang = this.lang === 'zh' ? 'en' : 'zh'
    })
    this.el('outline').addEventListener('click', (event) => this.clickRow(event))
    this.el('outline').addEventListener('dblclick', (event) => {
      if (event.target.closest('[data-tree]')) revealDetail(this)
    })
    bindToolbar(this)
    this.unbindGestures = bindGestures(this)
    this.observer = new ResizeObserver(() => this.scheduleResize())
    this.observer.observe(host)
    this.resize()
  }

  snapshot() {
    const { lang, node, lens, hidden, camera } = this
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
    this.cancelNavigation()
    paintView(this)
    this.host.dispatchEvent(new CustomEvent('view-tree-change', { detail: this.snapshot(), bubbles: true }))
  }

  // Trackpad scrolling has no end event. Emit the final state after momentum stops.
  navigate(offset) {
    stageView(this, offset)
    if (this.navigationFrame == null) {
      this.navigationFrame = requestAnimationFrame(() => {
        this.navigationFrame = null
        paintView(this)
      })
    }
    clearTimeout(this.pendingSave)
    this.pendingSave = setTimeout(() => this.save(), 180)
  }

  cancelNavigation() {
    clearTimeout(this.pendingSave)
    this.pendingSave = null
    if (this.navigationFrame != null) cancelAnimationFrame(this.navigationFrame)
    this.navigationFrame = null
  }

  localize() {
    const { host, el, root } = this
    const lang = /^en(?:[-_]|$)/i.test(host.lang) ? 'en' : 'zh'
    if (lang === this.lang) return
    const initial = !this.lang
    this.lang = lang
    this.ui = strings[lang]
    const { ui } = this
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
      this.lastTap = null
      if (host.clientWidth) this.resize()
      else this.scheduleResize()
      this.save()
    }
  }

  clickRow(event) {
    const eye = event.target.closest('[data-eye]')
    if (eye && !eye.disabled) {
      const key = eye.dataset.eye
      if (this.hidden.has(key)) this.hidden.delete(key)
      else this.hidden.add(key)
      this.render()
      if (event.detail === 0) this.visibility.get(key).row.querySelector('[data-eye]').focus({ preventScroll: true })
      this.save()
      return
    }
    const target = event.target.closest('[data-tree]')
    if (target) {
      this.lastTap = null
      this.selectLayer(target.dataset.tree)
    }
  }

  selectLayer(key) {
    stopTween(this)
    this.node = key
    buildScene(this, updateSelection(this))
    this.save()
  }

  render() {
    renderOutline(this)
    buildScene(this, updateSelection(this))
  }

  scheduleResize() {
    cancelAnimationFrame(this.resizeFrame)
    this.resizeFrame = requestAnimationFrame(() => this.resize())
  }

  resize() {
    const width = this.host.clientWidth
    if (!width || (this.lastWidth === width && this.renderedLang === this.lang)) return
    if (this.renderedLang !== this.lang) {
      for (const [key, row] of this.rows) this.visibility.set(key, localizedRow(row, this.lang))
      this.renderedLang = this.lang
    }
    this.lastWidth = width
    this.render()
  }

  destroy() {
    this.cancelNavigation()
    this.observer.disconnect()
    this.unbindGestures()
    stopTween(this)
    cancelAnimationFrame(this.resizeFrame)
  }
}
