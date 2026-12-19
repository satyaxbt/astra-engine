import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, random, resolution, saves } from '../src/index.js'
const setup = (fn) => createGame({ initial: 'a', scenes: { a: fn } })
test('fixed timestep, catchup bound and pause', () => {
  let t = 0
  const g = setup(() => ({
    update(dt) {
      t += dt
    },
  }))
  for (let i = 0; i < 120; i++) g.advance(1 / 120)
  assert.equal(g.tick, 60)
  assert.ok(Math.abs(t - 1) < 1e-9)
  assert.equal(g.advance(30), 8)
  g.pause()
  assert.equal(g.advance(1), 0)
  g.pause(false)
  assert.equal(g.advance(1 / 60), 1)
  assert.throws(() => g.advance(-1))
})
test('transition at update boundary to turn mode', () => {
  const log = []
  const g = createGame({
    initial: 'a',
    scenes: {
      a: (c) => ({
        update() {
          c.go('b', 4)
          log.push('tick')
        },
        exit() {
          log.push('exit')
        },
      }),
      b: (c, n) => ({
        state: { n },
        enter() {
          log.push('enter')
        },
        action(t) {
          if (t === 'buy') this.state.n--
        },
      }),
    },
  })
  assert.equal(g.advance(0.1), 1)
  assert.deepEqual(log, ['tick', 'exit', 'enter'])
  assert.equal(g.realtime, false)
  g.send('buy')
  assert.equal(g.state.n, 3)
  assert.throws(() => g.go('missing'))
  assert.equal(g.scene, 'b')
})
test('held keys, pause and disposal', () => {
  let count = 0,
    exit = 0
  const g = setup((c) => ({
    action(t) {
      if (t === 'press') count++
    },
    state: c,
    exit() {
      exit++
    },
  }))
  g.key('a', true)
  g.key('a', true)
  assert.equal(count, 1)
  assert(g.state.down('a'))
  g.pause()
  assert(!g.state.down('a'))
  g.dispose()
  g.dispose()
  assert.equal(exit, 1)
})
test('save isolation, migration and fallback', () => {
  const m = new Map(),
    storage = {
      getItem: (k) => m.get(k),
      setItem: (k, v) => m.set(k, v),
      removeItem: (k) => m.delete(k),
    }
  assert(saves('a', { storage }).write('best', 5))
  assert.equal(saves('b', { storage }).read('best'), null)
  assert.equal(saves('a', { storage, version: 2, migrate: (n) => n + 2 }).read('best'), 7)
  const temp = saves('a', { storage: null })
  assert.equal(temp.write('q', 1), false)
  assert.equal(temp.read('q'), 1)
  temp.remove('q')
  assert.equal(temp.read('q'), null)
})
test('random reproducibility and density recovery', () => {
  const a = random(5),
    b = random(5)
  for (let i = 0; i < 50; i++) assert.equal(a(), b())
  const q = resolution()
  for (let i = 0; i < 60; i++) q(1 / 30)
  assert(q(0) < 1)
  for (let i = 0; i < 2000; i++) q(1 / 60)
  assert.equal(q(0), 1)
})
