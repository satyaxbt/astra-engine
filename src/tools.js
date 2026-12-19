/** Rectangles use top-left x/y and positive width/height. Touching edges don't overlap. */
export function overlaps(a, b) {
  return (
    a.width > 0 &&
    b.width > 0 &&
    a.height > 0 &&
    b.height > 0 &&
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  )
}

export function circlesTouch(a, b) {
  return (
    a.radius >= 0 &&
    b.radius >= 0 &&
    (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= (a.radius + b.radius) ** 2
  )
}

/** Reuse short-lived objects. Exhaustion returns null instead of allocating mid-frame. */
export function pool(capacity, factory) {
  if (!Number.isSafeInteger(capacity) || capacity < 1) throw RangeError('Invalid pool size')
  const free = Array.from({ length: capacity }, (_, i) => factory(i))
  if (new Set(free).size !== capacity || free.some((x) => !x || typeof x !== 'object'))
    throw TypeError('Pool needs distinct objects')
  const active = new Set()
  return {
    get size() {
      return active.size
    },
    acquire() {
      if (!free.length) return null
      const item = free.pop()
      active.add(item)
      return item
    },
    release(item) {
      if (!active.delete(item)) return false
      free.push(item)
      return true
    },
    clear() {
      for (const item of active) free.push(item)
      active.clear()
    },
    [Symbol.iterator]() {
      return active.values()
    },
  }
}
