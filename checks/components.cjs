const { chromium } = require('playwright-core')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const fs = require('node:fs')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const errors = []
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log('Error', e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 170))
    })
    p.setDefaultNavigationTimeout(150000)
    p.setDefaultTimeout(75000)
    await p.goto(pathToFileURL(process.cwd() + '/Studio.html').href)
    await p.waitForFunction(() => window.ready, null, { timeout: 85000 })
    fs.mkdirSync('previews', { recursive: true })
    const shoot = async (name, clean = false) => {
      if (clean)
        await p.evaluate(() => {
          document.querySelector('#hide').click()
          document.querySelector('#hide').style.visibility = 'hidden'
        })
      await p.waitForTimeout(390)
      await p.mouse.move(3, 3)
      await p.screenshot({ path: 'previews/' + name + '.jpg', quality: 95 })
      if (clean)
        await p.evaluate(() => {
          document.querySelector('#hide').click()
          document.querySelector('#hide').style.visibility = ''
        })
    }
    const look = async (key, spread = 0) => {
      await p.selectOption('#component', key)
      if (spread) await p.locator('#spread').fill(String(spread))
      const result = await p.evaluate(() => ({
        selected: lab.selected,
        count: lab.meshes.filter((b) => b.mesh.visible).length,
      }))
      assert.equal(result.selected, key)
      assert(result.count > 0)
      console.log(key, result.count)
    }
    await look('biw')
    await p.selectOption('#datum', '22')
    assert.match(await p.innerText('#reading'), /780.00/)
    await shoot('Datums')
    await p.selectOption('#datum', '18')
    assert.match(await p.innerText('#reading'), /12.06/)
    await p.selectOption('#datum', '')
    await shoot('Monocoque')
    await shoot('Shell', true)
    await p.mouse.click(720, 455)
    if (await p.locator('#memberbox').isHidden()) await p.mouse.click(660, 559)
    await p.locator('#single').click({ timeout: 5000 })
    assert.equal(await p.evaluate(() => lab.meshes.filter((b) => b.mesh.visible).length), 1)
    await p.locator('#single').click()
    await look('headL', 96)
    await shoot('Headlamp')
    await p.evaluate(() => {
      let c = lab.controls
      c.object.position.sub(c.target).multiplyScalar(-1).add(c.target)
      c.update()
    })
    await shoot('Sockets')
    await look('assembly')
    await shoot('Exploded', true)
    await p.click('#loose')
    await shoot('Individual')
    await p.click('#loose')
    assert(await p.evaluate(() => lab.meshes.every((b) => !b.saved)))
    await look('frontAxle')
    const strut = () =>
      p.evaluate(() => {
        let group = lab.rig.children[0].children.find((g) => g.name.endsWith('FL strut'))
        let { a, b } = group.userData.link
        let point = (p) => lab.cam.position.clone().fromArray(p).applyMatrix4(group.matrix)
        return { length: point(a).distanceTo(point(b)), upper: point(b).toArray() }
      })
    let neutral = await strut()
    await p.locator('#travel').fill('70')
    await shoot('Suspension')
    let loaded = await strut()
    console.log('FL strut', neutral, loaded)
    assert(neutral.length - loaded.length > 55)
    for (let i = 0; i < 3; i++) assert(Math.abs(loaded.upper[i] - neutral.upper[i]) < 0.01)
    for (const [key, percent, name] of [
      ['fig56', 65, 'Fig56'],
      ['fig57', 65, 'Fig57A'],
      ['fig60', 65, 'Fig60'],
      ['fig73', 65, 'Fig73'],
      ['fig74', 65, 'Fig74'],
      ['fig75', 65, 'Fig75'],
      ['fig76', 65, 'Fig76A'],
      ['fig80', 65, 'Fig80A'],
      ['cluster', 0, 'Cluster'],
      ['transmission', 74, 'Transmission'],
      ['power', 0, 'Power'],
      ['internals', 47, 'Internals'],
      ['underside', 0, 'Underbody'],
      ['xray', 0, 'Xray'],
      ['air', 0, 'HVAC'],
      ['lines', 0, 'Lines'],
      ['electric', 0, 'Wiring'],
      ['structure', 0, 'Structure'],
      ['frontBrakeL', 12, 'Disc'],
      ['rearBrakeL', 100, 'Drum'],
      ['tailL', 98, 'Taillamp'],
      ['nose', 80, 'Bumper'],
      ['wingL', 94, 'Fender'],
      ['frontDoorL', 86, 'Door'],
      ['frontWheelL', 92, 'FrontWheel'],
      ['cabin', 0, 'CabinParts'],
      ['controls', 0, 'Dashboard'],
      ['rearAxle', 0, 'RearAxle'],
      ['battery', 36, 'Battery'],
    ]) {
      await look(key, percent)
      await shoot(name)
    }
    const list = await p.locator('#component option').evaluateAll((opts) => opts.map((o) => o.value))
    const results = await p.evaluate((list) => {
      const counts = {},
        sel = document.querySelector('#component')
      for (const key of list) {
        sel.value = key
        sel.onchange()
        counts[key || 'car'] = lab.meshes.filter((b) => b.mesh.visible).length
      }
      return counts
    }, list)
    assert(Object.values(results).every((v) => v > 0))
    console.log(results)
    assert(
      await p.evaluate(
        () =>
          lab.meshes.every((b) => !b.mesh.position.lengthSq()) && lab.vehicle.compressions.every((v) => !v),
      ),
    )
    assert.deepEqual(errors, [])
    fs.writeFileSync(
      'checks/component-results.json',
      JSON.stringify({ batches: results, strut: { neutral, loaded } }, null, 2),
    )
  } finally {
    await browser.close()
  }
})()
