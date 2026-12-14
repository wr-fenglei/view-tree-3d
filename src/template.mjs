import { styles } from './styles.mjs'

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
`

let template
export function cloneTemplate() {
  if (!template) {
    template = document.createElement('template')
    template.innerHTML = markup
  }
  return template.content.cloneNode(true)
}
