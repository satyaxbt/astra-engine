import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'

const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] })
try {
  for (const name of ['puzzle', 'arcade', 'runner']) {
    const page = await b.newPage({ viewport: { width: 980, height: 920 }, offline: true })
    await page.goto(pathToFileURL('dist/' + name + '.html').href)
    await page.waitForFunction(() => document.querySelector('output').textContent.length)
    await page.waitForTimeout(name === 'arcade' ? 1020 : 580)
    const data = await page
      .locator('canvas')
      .evaluate(
        (canvas) =>
          new Promise((resolve) =>
            requestAnimationFrame(() =>
              resolve(canvas.toDataURL('image/webp', 0.89).split(',')[1]),
            ),
          ),
      )
    fs.writeFileSync('docs/' + name + '.webp', Buffer.from(data, 'base64'))
    await page.close()
  }
} finally {
  await b.close()
}
