const { chromium } = require('playwright-core')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const errors = []
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    await p.goto(pathToFileURL(process.cwd() + '/Studio.html').href)
    await p.waitForFunction(() => window.ready, null, { timeout: 90000 })
    const click = (id) => p.locator('#' + id).click()
    const shot = async (n) => {
      await p.mouse.move(2, 2)
      await p.waitForTimeout(390)
      await p.screenshot({ path: 'previews/' + n + '.jpg', quality: 96 })
    }
    await shot('Panel')
    await click('openall')
    assert.equal(await p.locator('#parts button.on').count(), 6)
    assert.equal(await p.locator('#diagram path.active').count(), 6)
    await click('openall')
    await click('collapse')
    assert(!(await p.locator('#toolbody').isVisible()))
    await click('collapse')
    for (const on of [true, false]) {
      await p.locator('#d4').click()
      assert.equal(await p.locator('#d4').evaluate((n) => n.classList.contains('active')), on)
    }
    await click('explode')
    assert.equal(await p.evaluate(() => lab.selected), 'assembly')
    await shot('PartsPanel')
    await click('restore')
    const pos = () => p.evaluate(() => lab.cam.position.toArray())
    const start = await pos()
    await click('turn')
    await p.waitForTimeout(670)
    await click('turn')
    assert.notDeepEqual(start, await pos())
    await click('present')
    assert(await p.locator('#story').isVisible())
    await shot('Presentation')
    await p.keyboard.press('Space')
    assert.equal(await p.locator('#play').getAttribute('aria-label'), 'Resume presentation')
    await p.keyboard.press('ArrowRight')
    await p.keyboard.press('Space')
    await p.waitForFunction(() => +document.querySelector('#spread').value > 80, null, { timeout: 50000 })
    await click('play')
    await shot('TourBody')
    const chapters = []
    for (let i = 2; i < 9; i++) {
      await click('next')
      chapters.push(await p.locator('#headline').innerText())
      if (i === 4) {
        await click('play')
        await p.waitForFunction(() => Math.abs(+document.querySelector('#travel').value) > 20)
        await click('play')
      }
    }
    console.log('Tour', chapters)
    await p.keyboard.press('Escape')
    assert(!(await p.locator('#story').isVisible()))
    await p.setViewportSize({ width: 1280, height: 720 })
    await shot('Laptop')
    await p.setViewportSize({ width: 390, height: 844 })
    await shot('MobilePanel')
    await click('present')
    await shot('MobileTour')
    await click('leave')
    await click('track')
    await shot('MobileTrack')
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})()
