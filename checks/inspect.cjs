const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = []
    fs.mkdirSync('previews', { recursive: true })
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message.slice(0, 240))
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.log(m.text().slice(0, 240))
      }
    })
    await p.goto(pathToFileURL(process.cwd() + '/Studio.html').href)
    await p.waitForFunction(() => window.ready, null, { timeout: 70000 })
    const click = (name) => p.getByRole('button', { name, exact: true }).click()
    const shoot = async (name) => {
      await p.waitForTimeout(900)
      await p.mouse.move(2, 3)
      await p.screenshot({ path: 'previews/' + name + '.jpg', quality: 97 })
    }
    const clean = async (name) => {
      await click('Hide UI')
      await p.mouse.move(2, 3)
      await p.evaluate(() => (document.getElementById('hide').style.visibility = 'hidden'))
      await shoot(name)
      await p.evaluate(() => (document.getElementById('hide').style.visibility = ''))
      await click('Show UI')
    }
    await shoot('Studio')
    await click('Dimensions')
    assert(await p.evaluate(() => lab.cam.isOrthographicCamera))
    await shoot('Side')
    await p.mouse.click(496, 420)
    await p.mouse.click(808, 438)
    await p.waitForFunction(() => document.getElementById('probe').innerText.includes('Straight-line'))
    await shoot('Measure')
    console.log(await p.locator('#probe').innerText())
    await p.keyboard.press('Escape')
    await p.waitForFunction(() => document.getElementById('probe').hidden)
    for (let name of ['Front', 'Rear', 'Top']) {
      await click(name)
      await shoot(name)
      assert(await p.evaluate(() => lab.cam.isOrthographicCamera))
    }
    await click('Hero')
    assert(await p.evaluate(() => lab.cam.isPerspectiveCamera))
    for (let name of ['Grid', 'Normal', 'Depth', 'Clay', 'Paint']) {
      await click(name)
      await shoot(name)
    }
    await click('Cabin')
    await clean('Interior')
    await click('Engine')
    await p.waitForTimeout(1000)
    await clean('Engine')
    await click('Reset')
    await click('Quarter')
    await clean('RearQuarter')
    await click('Hero')
    await clean('Type3')
    await click('Quarter')
    for (let name of ['Front R', 'Rear R', 'Tailgate', 'Bonnet']) await click(name)
    await p.waitForTimeout(900)
    await clean('Open')
    await click('Reset')
    await p.getByRole('button', { name: 'Icy blue', exact: true }).click()
    await click('Trim')
    await click('Sunset')
    await clean('Sunset')
    await click('Reset')
    await click('Test track')
    await p.selectOption('#course', 'Mirror')
    await click('Orbit')
    await click('Launch')
    await p.waitForFunction(() => lab.effects.failed.has('mirrorL'), null, { timeout: 50000 })
    await click('Pause')
    await shoot('Mirror')
    await click('Reset')
    await click('Showroom')
    assert(!errors.length)
    console.log('Viewer inspection passed')
  } finally {
    await b.close()
  }
})()
