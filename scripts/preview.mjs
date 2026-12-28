import { serve } from './serve.mjs'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
const server = await serve()
const browser = await chromium.launch({ args: ['--no-sandbox'] })
try {
  const p = await browser.newPage()
  await p.goto('http://127.0.0.1:' + server.address().port)
  await p.waitForSelector('[data-state="ready"]', { timeout: 16000 })
  await p.evaluate(() => document.fonts.ready)
  for (const [width, height, name] of [
    [1366, 850, 'desk'],
    [390, 844, 'phone'],
    [1024, 768, 'small'],
  ]) {
    await p.setViewportSize({ width, height })
    const size = await p.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight])
    console.log('Layout', width, height, 'document', ...size)
    assert.equal(size[0], width)
    if (name !== 'small') await p.screenshot({ path: 'docs/' + name + '.png', fullPage: true })
  }
  await p.getByRole('button', { name: 'Inspect storage divergence' }).click()
  await p.locator('dialog').screenshot({ path: 'docs/divergence.png' })
} finally {
  await browser.close()
  server.close()
}
