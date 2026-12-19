import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  channel: 'chrome',
  args:
    process.platform === 'win32'
      ? ['--enable-gpu', '--use-angle=d3d11']
      : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const gallery = await b.newPage({ offline: true })
  await gallery.goto(pathToFileURL('dist/index.html').href)
  assert.equal(await gallery.locator('article').count(), 3)
  assert(
    await gallery.evaluate(() => Array.from(document.images).every((img) => img.naturalWidth > 0)),
  )
  if (process.env.PREVIEW) await gallery.screenshot({ path: 'test/gallery.png', fullPage: true })
  await gallery.close()
  for (const name of ['puzzle', 'arcade', 'runner']) {
    const p = await b.newPage({
      offline: true,
      viewport: { width: 960, height: 650 },
      hasTouch: true,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(String(e)))
    // Keep the jump timing independent of software WebGL speed on CI.
    if (name === 'runner') {
      await p.addInitScript(() => {
        let now = 0
        const callbacks = new Map()
        let id = 0
        window.requestAnimationFrame = (fn) => {
          callbacks.set(++id, fn)
          return id
        }
        window.cancelAnimationFrame = (id) => callbacks.delete(id)
        window.step = (count) => {
          while (count--) {
            const frame = [...callbacks.values()]
            callbacks.clear()
            for (const fn of frame) fn(now)
            now += 100
          }
        }
      })
    }
    await p.goto(pathToFileURL('dist/' + name + '.html').href)
    const c = p.locator('canvas'),
      label = () => p.locator('output').innerText()
    await p.waitForFunction(() => document.querySelector('output').textContent.length > 0, null, {
      timeout: 10000,
    })
    await p.waitForTimeout(250)
    if (name === 'puzzle') {
      await p.keyboard.press('Enter')
      assert.match(await label(), /Moves 1/)
      await p.keyboard.press('r')
      const { x, y, width: w, height: h } = await c.boundingBox(),
        s = Math.min(w, h) * 0.21
      for (const i of [0, 6, 9, 15])
        await p.touchscreen.tap(
          x + w / 2 + ((i % 4) - 1.5) * s,
          y + h / 2 + (Math.floor(i / 4) - 1.5) * s,
        )
      assert.match(await label(), /Solved in 4/)
      await p.reload()
      assert.match(await label(), /Best 4/)
    } else if (name === 'runner') {
      await p.evaluate(() => window.step(19))
      await p.keyboard.press('Space')
      await p.evaluate(() => window.step(8))
      assert.match(await label(), /Cleared 1/)
    } else {
      const before = await c.screenshot()
      await p.keyboard.down('d')
      await p.waitForTimeout(400)
      await p.keyboard.up('d')
      assert(!before.equals(await c.screenshot()))
      await p.waitForTimeout(1700)
      assert.notEqual(await label(), 'Stars 0  ·  Lives 3')
    }
    await p.click('#pause')
    assert.equal(await p.innerText('#pause'), 'Resume')
    await p.setViewportSize({ width: 390, height: 760 })
    await p.click('#reset')
    if (name === 'runner') await p.evaluate(() => window.step(1))
    await p.waitForTimeout(300)
    assert.equal(await p.innerText('#pause'), 'Pause')
    assert((await c.boundingBox()).width <= 390)
    assert.deepEqual(errors, [])
    await p.screenshot({ path: 'test/' + name + '.png' })
    console.log(name, await label(), 'PASS')
    await p.close()
  }
} finally {
  await b.close()
}
