# ASTRA 0.2 API

Import from `./src/index.js` in a generated project. Time is in seconds. Rendering is optional.

## createGame(options)

| Option | Meaning |
| --- | --- |
| scenes | Object mapping names to synchronous scene factories |
| initial | Name of the first scene |
| hz | Simulation frequency, default 60 |
| maxSteps | Maximum updates in one advance call, default 8 |
| seed | Initial 32-bit random state, default 1 |
| services | Your shared objects, for example a canvas, audio bus or save store |

A factory receives `(ctx, data)` and returns an object. Create fresh state inside it. The next factory runs before the previous scene exits. Acquire exclusive resources in enter. Dispose GPU resources, listeners and timers in exit.

~~~js
const scenes = {
  menu: ctx => ({
    action(type) {
      if (type === 'press') ctx.go('level', { lives: 3 })
    }
  }),
  level: (ctx, data) => ({
    state: { x: 0, lives: data.lives },
    update(dt) {
      if (ctx.down('right')) this.state.x += 120 * dt
    },
    draw(view, alpha) {
      // Draw using view.width and view.height in CSS pixels.
    }
  })
}
~~~

All hooks are optional. Omit update to sleep between events in the browser host.

| Hook | Called when |
| --- | --- |
| enter() | Scene becomes active |
| action(type, data) | Game receives an event |
| update(dt) | A fixed step runs |
| draw(view, alpha) | Render requested, with fractional leftover time for interpolation |
| pause(paused) | Pause state changes |
| exit() | Scene is replaced or the game is disposed |

The context exposes `ctx.go(name, data)`, `ctx.random()` in [0, 1), `ctx.tick`, `ctx.down(action)` and `ctx.services`. Transitions requested during a callback are queued until it returns. Held keys clear on transition or pause. Use simulation time and the seeded generator instead of wall time for reproducible game logic.

| Game member | Meaning |
| --- | --- |
| go(name, data) | Switch scene, including when paused |
| send(type, data) | Deliver an action unless paused or disposed |
| key(action, boolean) | Change held state and send press or release |
| advance(seconds) | Run zero or more fixed steps and return the count. Excess time above maxSteps / hz is dropped. |
| draw(view) | Render the current scene |
| pause(value = true) | Pause or resume with false |
| dispose() | End the current scene and stop simulation |
| scene, state, tick, paused, realtime | Current name, scene state, total ticks, pause flag and whether update exists |

## Browser host

~~~js
import { mount } from './src/browser.js'
const host = mount(game, document.querySelector('canvas'), {
  keys: { ArrowRight: 'right', KeyD: 'right' },
  adaptive: true,
  maxDpr: 2
})
~~~

Set explicit CSS dimensions on the element. Key mappings use KeyboardEvent.code while the element has focus. Two keys can map to one action. Mouse, touch and pen produce pointerdown, pointermove, pointerup and pointercancel with x, y, width, height, id, button, buttons and kind. Coordinates are CSS pixels relative to the surface. Clear transient controls on cancel. The host releases input on focus loss and pauses on hidden tabs.

The view has element, width, height and dpr. Canvas 2D games should set their drawing transform from dpr each frame. Set a custom `resize(view)` for WebGL, as in [Sunstep](../examples/runner.js). Adaptive sizing changes render density while keeping simulation speed independent.

Use `host.send(type, data)` for UI events, `host.invalidate()` after external changes, `host.pause(true/false)` for manual pause and `host.dispose()` to detach listeners and dispose the game.

## Helpers

- `random(seed)` returns a repeatable non-cryptographic generator.
- `resolution({ target: 60, min: .65 })` returns a function taking elapsed seconds each frame and returning a density multiplier.
- `overlaps(a, b)` uses top-left x, y, width and height. Edge contact alone returns false.
- `circlesTouch(a, b)` uses center x, y and radius. Tangency returns true.
- `pool(capacity, factory)` preallocates distinct objects. acquire returns an object or null. Reset its fields on each use. Iterate active objects with for…of, release an object with release(item) or return all with clear(). size counts active objects.

## Saves

~~~js
import { saves } from './src/index.js'
const store = saves('orbit', {
  version: 2,
  migrate: (old, from) => from === 1 ? { points: old } : { points: 0 }
})
const best = store.read('best', { points: 0 })
const persistent = store.write('best', { points: best.points + 1 })
~~~

Use JSON-compatible data and unique string namespaces. A migration runs on read. Write the returned value to persist it. Missing, incompatible and malformed records return the fallback. write and remove(slot) return false on storage failure, with an in-memory fallback for that instance. Browser policies for local HTML files vary. Pass a storage object implementing getItem, setItem and removeItem for tests. Pass null for memory only.
