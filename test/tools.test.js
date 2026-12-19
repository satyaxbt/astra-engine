import { buildSync } from 'esbuild'
import test from 'node:test'
import assert from 'node:assert/strict'
import { pool, circlesTouch, overlaps, createGame } from '../src/index.js'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('pool capacity, identity and safe release during iteration', () => {
  const p = pool(2, (id) => ({ id }))
  const a = p.acquire(),
    b = p.acquire()
  assert.notEqual(a, b)
  assert.equal(p.acquire(), null)
  for (const obj of p) assert.ok(p.release(obj))
  assert.equal(p.size, 0)
  assert.equal(p.release(b), false)
  assert.equal(p.acquire(), b)
  p.clear()
  assert.equal(p.size, 0)
  assert.throws(() => pool(0, () => ({})))
  assert.throws(() => pool(2, () => a))
})

test('geometry boundary conventions', () => {
  const a = { x: 0, y: 0, radius: 1, width: 2, height: 2 }
  const b = { ...a, x: 2 }
  assert.ok(circlesTouch(a, b))
  assert.ok(!overlaps(a, b))
  assert.ok(overlaps(a, { ...b, x: 1.99 }))
  assert.ok(!circlesTouch(a, { ...b, x: 3 }))
  assert.ok(!overlaps(a, { ...a, width: 0 }))
})

test('disposing in update stops queued changes and catch-up', () => {
  const game = createGame({
    initial: 'a',
    scenes: {
      a: (ctx) => ({
        update() {
          ctx.go('missing')
          game.dispose()
        },
      }),
    },
  })
  assert.equal(game.advance(1), 1)
  assert.equal(game.advance(1), 0)
})

test('each generator makes an independent project and refuses overwrites', () => {
  const root = mkdtempSync(join(tmpdir(), 'astra-test-'))
  try {
    for (const type of ['puzzle', 'arcade', 'runner']) {
      const dir = join(root, 'test project', type)
      const run = () => spawnSync(process.execPath, ['new.js', type, dir], { encoding: 'utf8' })
      assert.equal(run().status, 0)
      const file = join(dir, 'game.js')
      const source = readFileSync(file, 'utf8')
      const bundle = buildSync({
        entryPoints: [file],
        bundle: true,
        write: false,
        nodePaths: [join(process.cwd(), 'node_modules')],
      })
      assert.ok(bundle.outputFiles[0].contents.length > 0)
      assert.ok(source.includes(JSON.stringify(type)))
      assert.notEqual(run().status, 0)
      assert.equal(readFileSync(file, 'utf8'), source)
      const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
      assert.equal(Boolean(pkg.devDependencies.three), type === 'runner')
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
