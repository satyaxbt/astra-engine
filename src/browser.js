import { resolution } from './index.js'

/** Browser host for a Canvas, WebGL surface or DOM element. All coordinates are CSS pixels. */
export function mount(game, element, { keys = {}, adaptive = false, resize, maxDpr = 2 } = {}) {
  if (!Number.isFinite(maxDpr) || maxDpr <= 0) throw RangeError('Expected positive maxDpr')
  const controller = new AbortController(),
    signal = controller.signal
  const listen = (target, type, cb) => target.addEventListener(type, cb, { signal })
  const scale = resolution(),
    pressed = new Map()
  let frame = null,
    last = null,
    auto = false,
    stopped = false,
    ratio = 1
  let view = { element, width: 0, height: 0, dpr: 0 }
  const tab = element.getAttribute('tabindex'),
    touch = element.style.touchAction
  if (tab === null) element.tabIndex = 0
  element.style.touchAction = 'none'

  function invalidate() {
    if (!stopped && frame === null) frame = requestAnimationFrame(render)
  }
  function render(now) {
    frame = null
    const elapsed = last === null ? 0 : Math.max(0, (now - last) / 1000)
    last = now
    game.advance(elapsed)
    if (adaptive && !game.paused && game.realtime) ratio = scale(elapsed)
    const width = Math.max(1, element.clientWidth),
      height = Math.max(1, element.clientHeight)
    const dpr = Math.min(maxDpr, window.devicePixelRatio || 1) * ratio
    if (width !== view.width || height !== view.height || dpr !== view.dpr) {
      view = { element, width, height, dpr }
      if (resize) resize(view)
      else if (element instanceof HTMLCanvasElement) {
        element.width = Math.max(1, Math.round(width * dpr))
        element.height = Math.max(1, Math.round(height * dpr))
      }
    }
    game.draw(view)
    if (!game.paused && game.realtime) invalidate()
    else last = null
  }
  function send(type, data) {
    game.send(type, data)
    invalidate()
  }
  function release() {
    const actions = new Set(pressed.values())
    pressed.clear()
    for (const action of actions) game.key(action, false)
    send('cancel')
  }
  function pause(value = true) {
    auto = false
    if (value) release()
    last = null
    game.pause(value)
    invalidate()
  }
  listen(element, 'keydown', (e) => {
    const action = keys[e.code]
    if (!action || e.altKey || e.metaKey || e.ctrlKey) return
    e.preventDefault()
    if (e.repeat || game.paused) return
    pressed.set(e.code, action)
    game.key(action, true)
    invalidate()
  })
  listen(element, 'keyup', (e) => {
    const action = pressed.get(e.code)
    if (!action) return
    pressed.delete(e.code)
    if (![...pressed.values()].includes(action)) game.key(action, false)
    invalidate()
  })
  listen(element, 'blur', release)
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    listen(element, type, (e) => {
      if (type === 'pointerdown') {
        element.focus({ preventScroll: true })
        element.setPointerCapture(e.pointerId)
      }
      const rect = element.getBoundingClientRect()
      send(type, {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        width: rect.width,
        height: rect.height,
        id: e.pointerId,
        button: e.button,
        buttons: e.buttons,
        kind: e.pointerType,
      })
    })
  }
  listen(document, 'visibilitychange', () => {
    if (document.hidden && !game.paused) {
      pause()
      auto = true
    } else if (!document.hidden && auto) pause(false)
  })
  listen(window, 'blur', () => {
    if (document.activeElement === element) release()
  })
  listen(window, 'resize', invalidate)
  const observer = new ResizeObserver(invalidate)
  observer.observe(element)
  invalidate()
  return {
    send,
    pause,
    invalidate,
    dispose() {
      if (stopped) return
      stopped = true
      controller.abort()
      observer.disconnect()
      if (frame !== null) cancelAnimationFrame(frame)
      element.style.touchAction = touch
      if (tab === null) element.removeAttribute('tabindex')
      game.dispose()
    },
  }
}
