// Generated from src/ by npm run build.
'use strict';
{
const table = typeof module !== 'undefined' && typeof module.require === 'function' ? null : document.currentScript.viewTreeParts;
const require = table ? name => table[name] : module.require.bind(module);
const exports = table ? (table['./gestures.js'] = {}) : module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

const camera = require('./camera.js');
const model = require('./model.js');
const projection = require('./projection.js');

function localPoint(pad, e) {
  const rect = pad.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  if (e.pointerType === 'touch') return { x: x - rect.width / 2, y: y - rect.height / 2 }
  return {
    x: x >= 0 && x <= rect.width ? x - rect.width / 2 : 0,
    y: y >= 0 && y <= rect.height ? y - rect.height / 2 : 0,
  }
}

function pinchState(pointers, rect) {
  const [a, b] = pointers.values();
  return {
    x: (a.x + b.x - rect.width) / 2 - rect.left,
    y: (a.y + b.y - rect.height) / 2 - rect.top,
    dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
  }
}

function zoomOffset(state, requested, base, from, to = null) {
  state.lens.pct = projection.clamp(requested, model.minZoom, model.maxZoom);
  const ratio = state.lens.pct / base.pct;
  const end = to || from;
  return !to && state.lens.pct <= model.minZoom
    ? { x: 0, y: 0 }
    : { x: end.x + (base.x - from.x) * ratio, y: end.y + (base.y - from.y) * ratio }
}

function isDoubleTap({ lastTap, node }, key, e, now) {
  return lastTap && key === lastTap.key && key === node &&
    now - lastTap.time < 365 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 9
}

function tap(state, last, e) {
  const now = performance.now();
  if (isDoubleTap(state, last.key, e, now)) {
    state.lastTap = null;
    camera.revealDetail(state);
  } else if (last.key && state.visibility.has(last.key)) {
    state.lastTap = { key: last.key, x: e.clientX, y: e.clientY, time: now };
    state.selectLayer(last.key);
  } else {
    state.lastTap = null;
    if (!last.key && !last.pan && state.node !== null && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 3)
      state.selectLayer(null);
  }
}

class Gestures {
  pointers = new Map()
  frame = null
  pinch = null
  grab = null
  webkitGesture = null

  constructor(state) {
    this.state = state;
    this.pad = state.el('stack');
  }

  wheel(e) {
    const { state } = this;
    if (!state.scene?.planes.length || e.metaKey || e.altKey) return
    e.preventDefault();
    if (this.webkitGesture || this.pinch) return
    camera.stopTween(state);
    state.lastTap = null;
    const { move, W, H } = state.scene;
    const dx = e.deltaX * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? W : 1);
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1);
    // Trackpads deliver two-finger scrolling as wheel deltas, and pinch as Ctrl+wheel.
    const offset = e.ctrlKey
      ? zoomOffset(state, move.pct * Math.exp(-dy * 0.01), move, localPoint(this.pad, e))
      : { x: move.x - dx, y: move.y - dy };
    state.navigate(offset);
  }

  gestureStart(e) {
    e.preventDefault();
    if (this.pointers.size >= 2 || !this.state.scene) return
    camera.stopTween(this.state);
    this.state.lastTap = null;
    this.webkitGesture = { point: localPoint(this.pad, e), move: this.state.scene.move };
  }

  gestureChange(e) {
    e.preventDefault();
    if (!this.webkitGesture || this.pinch || !Number.isFinite(e.scale)) return
    const { point, move } = this.webkitGesture;
    this.state.navigate(zoomOffset(this.state, move.pct * e.scale, move, point));
  }

  gestureEnd(e) {
    e.preventDefault();
    if (!this.webkitGesture) return
    this.webkitGesture = null;
    this.state.save();
  }

  updateTouchPair() {
    const { start, move, rect } = this.pinch;
    const current = pinchState(this.pointers, rect);
    // Sample both contacts together so parallel swipes don't briefly zoom between events.
    const parallel = Math.abs(current.dist - start.dist) < Math.max(3, start.dist * 0.025);
    const ratio = parallel ? 1 : current.dist / start.dist;
    projection.project(this.state, zoomOffset(this.state, move.pct * ratio, move, start, current));
  }

  pointerDown(e) {
    const { state, pointers, pad } = this;
    if (!state.scene || (e.button !== 0 && e.button !== 1) || pointers.size >= 2) return
    camera.stopTween(state);
    // Finish the first contact's pending motion before taking the pinch baseline.
    if (this.frame !== null) {
      this.cancelFrame();
      this.drawDrag();
    }
    pad.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const rect = pad.getBoundingClientRect();
      this.pinch = { start: pinchState(pointers, rect), move: state.scene.move, rect };
      this.webkitGesture = null;
      this.grab = null;
      state.lastTap = null;
      pad.classList.add('ri-drag');
      return
    }
    if (e.button === 1) e.preventDefault();
    this.grab = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      pose: { ...state.camera },
      move: state.scene.move,
      pan: e.shiftKey || e.button === 1,
      key: e.target.closest('[data-pick]')?.dataset.pick,
      drag: false,
    };
  }

  pointerMove(e) {
    const { grab, pinch } = this;
    const point = this.pointers.get(e.pointerId);
    if (!point) return
    point.x = e.clientX;
    point.y = e.clientY;
    if (!pinch && !grab) return
    if (grab && !grab.drag) {
      if (Math.hypot(point.x - grab.x, point.y - grab.y) < 3) return
      grab.drag = true;
      this.state.lastTap = null;
      this.pad.classList.add('ri-drag');
    }
    if (this.frame === null) this.frame = requestAnimationFrame(this.renderFrame);
  }

  renderFrame = () => {
    this.frame = null;
    this.drawDrag();
  }

  cancelFrame() {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
  }

  drawDrag(final = false) {
    if (this.pinch) return this.updateTouchPair()
    const { state, grab } = this;
    const point = this.pointers.get(grab.id);
    // Absolute deltas keep coalescing independent of the input device's sampling rate.
    const dx = point.x - grab.x;
    const dy = point.y - grab.y;
    if (grab.pan) {
      projection.project(state, { x: grab.move.x + dx, y: grab.move.y + dy });
      return
    }
    const sensitivity = 240 / Math.max(300, state.scene.W);
    const wasFlat = !state.camera.yaw && !state.camera.pitch;
    state.camera.yaw = camera.wrapped(grab.pose.yaw + dx * sensitivity);
    state.camera.pitch = projection.clamp(grab.pose.pitch - dy * sensitivity, -90, 90);
    if (final) camera.roundAngles(state);
    if (wasFlat !== (!state.camera.yaw && !state.camera.pitch)) camera.controls(state);
    projection.project(state);
  }

  finishDrag(e) {
    const { pointers, pad, state, grab, pinch } = this;
    if (!pointers.has(e.pointerId)) return
    const dragging = pinch || grab?.drag;
    this.cancelFrame();
    pad.classList.remove('ri-drag');
    if (dragging) {
      // Cancellation and capture loss may report placeholder coordinates.
      if (e.type === 'pointerup') pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.drawDrag(true);
    }
    pointers.delete(e.pointerId);
    this.pinch = null;
    this.grab = null;
    if (pad.hasPointerCapture(e.pointerId)) pad.releasePointerCapture(e.pointerId);
    if (dragging) state.save();
    else if (grab && e.type === 'pointerup') tap(state, grab, e);
  }

  dispose() {
    this.cancelFrame();
    this.pad.classList.remove('ri-drag');
    for (const id of this.pointers.keys()) {
      if (this.pad.hasPointerCapture(id)) this.pad.releasePointerCapture(id);
    }
    this.pointers.clear();
  }
}

function bindGestures(state) {
  const gestures = new Gestures(state);
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: false };
  const listen = (name, handler) => gestures.pad.addEventListener(name, handler.bind(gestures), options);
  listen('wheel', gestures.wheel);
  listen('gesturestart', gestures.gestureStart);
  listen('gesturechange', gestures.gestureChange);
  listen('gestureend', gestures.gestureEnd);
  listen('pointerdown', gestures.pointerDown);
  listen('pointermove', gestures.pointerMove);
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(kind, gestures.finishDrag);
  return () => {
    controller.abort();
    gestures.dispose();
  }
}

exports.bindGestures = bindGestures;
}
