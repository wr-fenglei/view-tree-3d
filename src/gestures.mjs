import { controls, revealDetail, roundAngles, stopTween, wrapped } from './camera.mjs'
import { maxZoom, minZoom } from './model.mjs'
import { clamp, project } from './projection.mjs'

function localPoint(pad, e) {
  const rect = pad.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  if (e.pointerType === 'touch') return { x: x - rect.width / 2, y: y - rect.height / 2 }
  return {
    x: x >= 0 && x <= rect.width ? x - rect.width / 2 : 0,
    y: y >= 0 && y <= rect.height ? y - rect.height / 2 : 0,
  }
}

function pinchState(pointers) {
  const [a, b] = pointers.values()
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)) }
}

function zoomAt(state, requested, base, from, to = null) {
  stopTween(state)
  state.lens.pct = clamp(requested, minZoom, maxZoom)
  const ratio = state.lens.pct / base.pct
  const end = to || from
  const offset = !to && state.lens.pct <= minZoom
    ? { x: 0, y: 0 }
    : { x: end.x + (base.x - from.x) * ratio, y: end.y + (base.y - from.y) * ratio }
  project(state, offset)
  controls(state)
}

function isDoubleTap({ lastTap, node }, key, e, now) {
  return lastTap && key === lastTap.key && key === node &&
    now - lastTap.time < 365 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 9
}

function tap(state, last, e) {
  const now = performance.now()
  if (isDoubleTap(state, last.key, e, now)) {
    state.lastTap = null
    revealDetail(state)
  } else if (last.key && state.visibility.has(last.key)) {
    state.lastTap = { key: last.key, x: e.clientX, y: e.clientY, time: now }
    state.selectLayer(last.key)
  } else {
    state.lastTap = null
    if (!last.key && !last.pan && state.node !== null && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 3)
      state.selectLayer(null)
  }
}

class Gestures {
  pointers = new Map()
  pinch = null
  grab = null
  webkitGesture = null

  constructor(state) {
    this.state = state
    this.pad = state.el('stack')
  }

  wheel(e) {
    const { state } = this
    if (!state.scene?.planes.length || e.metaKey || e.altKey) return
    e.preventDefault()
    if (this.webkitGesture || this.pinch) return
    stopTween(state)
    state.lastTap = null
    const { move, W, H } = state.scene
    const dx = e.deltaX * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? W : 1)
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1)
    // Trackpads deliver two-finger scrolling as wheel deltas, and pinch as Ctrl+wheel.
    if (e.ctrlKey) zoomAt(state, state.lens.pct * Math.exp(-dy * 0.01), move, localPoint(this.pad, e))
    else project(state, { x: move.x - dx, y: move.y - dy })
    state.scheduleSave()
  }

  gestureStart(e) {
    e.preventDefault()
    if (this.pointers.size >= 2 || !this.state.scene) return
    stopTween(this.state)
    this.webkitGesture = { point: localPoint(this.pad, e), move: this.state.scene.move }
  }

  gestureChange(e) {
    e.preventDefault()
    if (!this.webkitGesture || this.pinch || !Number.isFinite(e.scale)) return
    const { point, move } = this.webkitGesture
    zoomAt(this.state, move.pct * e.scale, move, point)
    this.state.scheduleSave()
  }

  gestureEnd(e) {
    e.preventDefault()
    if (!this.webkitGesture) return
    this.webkitGesture = null
    this.state.save()
  }

  updateTouchPair() {
    if (!this.pinch || this.pointers.size !== 2) return
    this.pinch.frame = 0
    const current = pinchState(this.pointers)
    const { start, move } = this.pinch
    // Sample both contacts together so parallel swipes don't briefly zoom between events.
    const parallel = Math.abs(current.dist - start.dist) < Math.max(3, start.dist * 0.025)
    const ratio = parallel ? 1 : current.dist / start.dist
    zoomAt(this.state, move.pct * ratio, move, start, current)
  }

  pointerDown(e) {
    const { state, pointers, pad } = this
    if (!state.scene || (e.button !== 0 && e.button !== 1) || pointers.size >= 2) return
    stopTween(state)
    pad.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, localPoint(pad, e))
    if (pointers.size === 2) {
      this.pinch = { start: pinchState(pointers), move: state.scene.move, frame: 0 }
      this.webkitGesture = null
      this.grab = null
      state.lastTap = null
      pad.classList.add('ri-drag')
      return
    }
    if (e.button === 1) e.preventDefault()
    this.grab = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      pose: { ...state.camera },
      move: state.scene.move,
      pan: e.shiftKey || e.button === 1,
      key: e.target.closest('[data-pick]')?.dataset.pick,
      drag: false,
    }
  }

  pointerMove(e) {
    const { state, pointers, pad, grab, pinch } = this
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, localPoint(pad, e))
    if (pinch && pointers.size === 2) {
      if (!pinch.frame) pinch.frame = requestAnimationFrame(() => this.updateTouchPair())
      return
    }
    if (!grab || grab.id !== e.pointerId) return
    const dx = e.clientX - grab.x
    const dy = e.clientY - grab.y
    if (!grab.drag && Math.hypot(dx, dy) < 3) return
    grab.drag = true
    state.lastTap = null
    pad.classList.add('ri-drag')
    if (grab.pan) {
      project(state, { x: grab.move.x + dx, y: grab.move.y + dy })
      return
    }
    const sensitivity = 240 / Math.max(300, pad.clientWidth)
    state.camera.yaw = wrapped(grab.pose.yaw + dx * sensitivity)
    state.camera.pitch = clamp(grab.pose.pitch - dy * sensitivity, -90, 90)
    controls(state)
    project(state)
  }

  finishDrag(e) {
    const { pointers, pad, state } = this
    if (!pointers.has(e.pointerId)) return
    if (this.pinch?.frame) {
      cancelAnimationFrame(this.pinch.frame)
      this.updateTouchPair()
    }
    pointers.delete(e.pointerId)
    if (pad.hasPointerCapture(e.pointerId)) pad.releasePointerCapture(e.pointerId)
    if (this.pinch) {
      this.pinch = null
      this.grab = null
      pad.classList.remove('ri-drag')
      state.save()
      return
    }
    const last = this.grab
    if (!last || last.id !== e.pointerId) return
    this.grab = null
    pad.classList.remove('ri-drag')
    if (last.drag) {
      if (!last.pan) roundAngles(state)
      controls(state)
      project(state)
      state.save()
    } else if (e.type === 'pointerup') {
      tap(state, last, e)
    }
  }
}

export function bindGestures(state) {
  const gestures = new Gestures(state)
  const controller = new AbortController()
  const options = { signal: controller.signal, passive: false }
  const listen = (name, handler) => gestures.pad.addEventListener(name, handler.bind(gestures), options)
  listen('wheel', gestures.wheel)
  listen('gesturestart', gestures.gestureStart)
  listen('gesturechange', gestures.gestureChange)
  listen('gestureend', gestures.gestureEnd)
  listen('pointerdown', gestures.pointerDown)
  listen('pointermove', gestures.pointerMove)
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(kind, gestures.finishDrag)
  return () => {
    controller.abort()
    if (gestures.pinch?.frame) cancelAnimationFrame(gestures.pinch.frame)
  }
}
