export { circlesTouch, overlaps, pool } from './tools.js'

/** Pure simulation. Scene factories own their state, with no global clock or DOM. */
export function createGame({ scenes, initial, hz = 60, maxSteps = 8, seed = 1, services = {} }) {
  if (!(hz > 0 && Number.isFinite(hz)) || !Number.isSafeInteger(maxSteps) || maxSteps < 1)
    throw new RangeError('Invalid simulation rate')
  const dt = 1 / hz,
    held = new Set(),
    queue = []
  let scene,
    name,
    paused = false,
    disposed = false,
    busy = false,
    accumulator = 0,
    tick = 0
  const ctx = {
    services,
    random: random(seed),
    down: (key) => held.has(key),
    get tick() {
      return tick
    },
    go: (id, data) => enqueue({ id, data }),
  }

  function enqueue(job) {
    if (disposed) throw Error('Game disposed')
    queue.push(job)
    if (busy) return
    busy = true
    try {
      let n = 0
      while (!disposed && queue.length) {
        if (++n > 256) throw Error('Recursive scene or event loop')
        const item = queue.shift()
        if (item.run) {
          item.run()
          continue
        }
        const { id, data } = item
        if (!Object.hasOwn(scenes, id) || typeof scenes[id] !== 'function')
          throw Error('Unknown scene ' + id)
        const next = scenes[id](ctx, data)
        if (!next || typeof next !== 'object') throw TypeError('Expected a scene object')
        scene?.exit?.()
        if (disposed) break
        held.clear()
        name = id
        scene = next
        scene.enter?.()
      }
    } finally {
      queue.length = 0
      busy = false
    }
  }

  ctx.go(initial)
  return {
    get scene() {
      return name
    },
    get paused() {
      return paused
    },
    get tick() {
      return tick
    },
    get state() {
      return scene?.state
    },
    get realtime() {
      return !!scene?.update
    },
    go: ctx.go,
    send(type, data) {
      if (!paused && !disposed) enqueue({ run: () => scene.action?.(type, data) })
    },
    key(key, active) {
      if (paused || disposed || held.has(key) === active) return
      if (active) held.add(key)
      else held.delete(key)
      this.send(active ? 'press' : 'release', key)
    },
    pause(value = true) {
      if (disposed || paused === Boolean(value)) return
      paused = Boolean(value)
      held.clear()
      accumulator = 0
      enqueue({ run: () => scene.pause?.(paused) })
    },
    advance(seconds) {
      if (!Number.isFinite(seconds) || seconds < 0) throw RangeError('Expected elapsed seconds')
      if (disposed || paused || !scene.update) return 0
      accumulator += Math.min(seconds, dt * maxSteps)
      let steps = 0
      while (
        !disposed &&
        !paused &&
        scene.update &&
        accumulator + 1e-12 >= dt &&
        steps < maxSteps
      ) {
        accumulator = Math.max(0, accumulator - dt)
        tick++
        steps++
        enqueue({ run: () => scene.update(dt) })
      }
      if (!scene.update) accumulator = 0
      return steps
    },
    draw(view) {
      if (!disposed) enqueue({ run: () => scene.draw?.(view, accumulator / dt) })
    },
    dispose() {
      if (disposed) return
      disposed = true
      held.clear()
      scene.exit?.()
    },
  }
}

export function random(seed) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

/** JSON saves with explicit migrations. Persistent failures are observable. */
export function saves(namespace, { storage, version = 1, migrate } = {}) {
  if (!namespace || !Number.isInteger(version) || version < 1)
    throw Error('Invalid save configuration')
  const cache = new Map()
  if (storage === undefined) {
    try {
      storage = globalThis.localStorage
    } catch {}
  }
  const key = (slot) => JSON.stringify(['astra', namespace, slot])
  return {
    write(slot, data) {
      if (data === undefined) throw TypeError('Use JSON data')
      const k = key(slot),
        raw = JSON.stringify({ version, data })
      cache.set(k, raw)
      try {
        storage.setItem(k, raw)
        return true
      } catch {
        return false
      }
    },
    read(slot, fallback = null) {
      const k = key(slot)
      let raw = cache.get(k)
      if (!cache.has(k)) {
        try {
          raw = storage.getItem(k)
        } catch {}
      }
      try {
        const entry = JSON.parse(raw)
        if (!entry || !Object.hasOwn(entry, 'data')) return fallback
        if (entry.version === version) return entry.data
        if (Number.isInteger(entry.version) && entry.version < version && migrate)
          return migrate(entry.data, entry.version, version)
      } catch {}
      return fallback
    },
    remove(slot) {
      const k = key(slot)
      cache.set(k, null)
      try {
        storage.removeItem(k)
        return true
      } catch {
        return false
      }
    },
  }
}

// Adapt render density only. Simulation runs at a fixed rate.
export function resolution({ target = 60, min = 0.65 } = {}) {
  if (!(Number.isFinite(target) && target > 0 && min > 0 && min <= 1))
    throw RangeError('Invalid resolution settings')
  let scale = 1,
    frames = 0,
    seconds = 0,
    worst = 0,
    stable = 0
  return (elapsed) => {
    if (!(elapsed > 0 && elapsed < 1)) return scale
    frames++
    seconds += elapsed
    worst = Math.max(worst, elapsed)
    if (seconds >= 1 && frames > 2) {
      const fps = (frames - 1) / (seconds - worst)
      if (fps < target * 0.88) {
        scale = Math.max(min, scale * 0.88)
        stable = 0
      } else if (fps < target * 0.96) stable = 0
      else if (++stable >= 5) {
        scale = Math.min(1, scale + 0.05)
        stable = 0
      }
      seconds = frames = worst = 0
    }
    return scale
  }
}
