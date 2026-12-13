const { chromium } = require('playwright-core')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const errors = []
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    p.on('pageerror', e => errors.push(e.message))
    const url = process.argv[2] || pathToFileURL(process.cwd() + '/Studio.html').href
    await p.goto(url + '#rear')
    await p.waitForFunction(() => window.ready, null, { timeout: 95000 })
    assert.equal(await p.textContent('#views .on'), 'Rear')
    const capture = async name => {
      await p.waitForTimeout(600)
      if (!process.argv[2]) await p.screenshot({ path: 'previews/' + name + '.jpg', quality: 95 })
    }
    await p.evaluate(() => document.getElementById('measure').click())
    await capture('Rear')
    await p.evaluate(() => document.getElementById('measure').click())
    await capture('RearClosed')
    const hatch = () => p.evaluate(() => document.querySelector('#parts').lastElementChild.click())
    for (const open of [true, false]) {
      await hatch()
      await p.waitForFunction(open => {
        const angle = lab.rig.children[0].getObjectByName('Tailgate').rotation.z
        return Math.abs(angle - (open ? 1.51 : 0)) < 0.005
      }, open)
    }
    for (const on of [true, false]) {
      await p.evaluate(() => document.getElementById('lamps').click())
      await p.waitForFunction(on => {
        const red = lab.meshes.filter(b => b.m.name === 'Stop optic')
        return red.length >= 2 && red.every(b => (b.m.emissive.r > 0) === on)
      }, on, {timeout:10000})
    }
    for (const key of ['tailL','tailR']) {
      await p.selectOption('#component', key, {timeout:6000})
      await p.locator('#spread').fill('98')
      assert.equal(await p.evaluate(() => lab.selected), key)
      const parts = await p.evaluate(() => lab.meshes.filter(b => b.mesh.visible).length)
      assert(parts > 5)
      console.log(key, parts)
      if (key === 'tailL') await capture('Taillamp')
    }
    assert.deepEqual(errors, [])
    console.log('Rear view, lamp switch and both exploded assemblies passed')
  } finally {
    await browser.close()
  }
})()
