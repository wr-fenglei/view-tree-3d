// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const require = table ? name => table[name] : module.require.bind(module);
const exports = table ? (table['./camera.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

const projection = require('./projection.js');
const model = require('./model.js');

const wrapped = (angle) =>
  angle >= -180 && angle <= 180 ? angle : ((((angle + 180) % 360) + 360) % 360) - 180;

function roundAngles({ camera }) {
  camera.yaw = Math.round(wrapped(camera.yaw));
  camera.pitch = Math.round(projection.clamp(camera.pitch, -90, 90));
}

function controls({ camera, el, ui }) {
  const gap = Math.round(camera.gap);
  const slider = el('gap');
  slider.value = gap;
  slider.style.setProperty('--progress', (gap / slider.max) * 100 + '%');
  slider.setAttribute('aria-valuetext', gap + ' pt');
  el('gap-read').textContent = gap + ' pt';
  el('expand').setAttribute('aria-pressed', String(camera.gap > 0));
  const flat = !camera.yaw && !camera.pitch;
  el('front').toggleAttribute('data-flat', flat);
  const caption = el('front').querySelector('span');
  const title = flat ? ui.angled : ui.front;
  if (caption.textContent !== title) caption.textContent = title;
}

function revealDetail(state) {
  const { node, scene, visibility } = state;
  const box = projection.focusBox(state, node);
  if (!box || !scene || visibility.get(node).blockedBy) return
  const { W, H } = scene;
  const full = projection.viewVolume(state).base;
  const usable = W * (visibility.get(node).focus ? 0.79 : 0.49);
  const pct = projection.clamp(
    Math.round((100 * Math.min(usable / box.w, (H * 0.56) / box.h)) / full),
    box.h <= 32 || box.w <= 32 ? 200 : 125,
    model.maxZoom,
  );
  animatePose(state, { yaw: 0, pitch: 0 }, pct, node);
}

function stopTween(state) {
  if (state.tween) cancelAnimationFrame(state.tween);
  state.tween = 0;
}

function animatePose(state, target, pct = null, pivot = state.lens.pivot) {
  stopTween(state);
  const { lens, camera } = state;
  // Preserve the image position when switching the pivot at the start of a zoom.
  if (pivot !== lens.pivot) {
    lens.pivot = pivot;
    projection.project(state, state.scene.move);
  }
  const start = { ...camera };
  const finish = { ...camera, ...target };
  const t0 = performance.now();
  const prev = { ...lens };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step = (now) => {
    const fraction = reduced ? 1 : projection.clamp((now - t0) / 290, 0, 1);
    const k = 1 - (1 - fraction) ** 3;
    for (const key of Object.keys(target)) camera[key] = start[key] + k * (finish[key] - start[key]);
    if (pct !== null) {
      lens.pct = fraction === 1 ? pct : prev.pct + (pct - prev.pct) * k;
      lens.px = prev.px * (1 - k);
      lens.py = prev.py * (1 - k);
    }
    if (fraction === 1) Object.assign(camera, finish);
    controls(state);
    projection.project(state);
    if (fraction < 1) state.tween = requestAnimationFrame(step);
    else {
      state.tween = 0;
      state.save();
    }
  };
  state.tween = requestAnimationFrame(step);
}

function bindToolbar(state) {
  const { camera, el } = state;
  let lastGap = camera.gap || model.initialPose.gap;
  el('expand').addEventListener('click', () => {
    if (camera.gap > 0) lastGap = Math.round(camera.gap) || lastGap;
    animatePose(state, { gap: camera.gap > 0 ? 0 : lastGap });
  });
  el('front').addEventListener('click', () => {
    const { yaw, pitch } = model.initialPose;
    animatePose(state, camera.yaw || camera.pitch ? { yaw: 0, pitch: 0 } : { yaw, pitch });
  });
  el('gap').addEventListener('input', (e) => {
    stopTween(state);
    camera.gap = Number(e.target.value);
    if (camera.gap > 0) lastGap = camera.gap;
    controls(state);
    projection.project(state);
  });
  el('gap').addEventListener('change', () => state.save());
}

exports.bindToolbar = bindToolbar;
exports.controls = controls;
exports.revealDetail = revealDetail;
exports.roundAngles = roundAngles;
exports.stopTween = stopTween;
exports.wrapped = wrapped;
}
