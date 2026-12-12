const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  validator = require('gltf-validator')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    let page = await b.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() == 'error') errors.push(msg.text())
    })
    page.setDefaultNavigationTimeout(100000)
    await page.goto('file:///' + process.cwd().replaceAll('\\', '/') + '/Studio.html')
    await page.waitForFunction(() => window.ready, null, { timeout: 80000 })
    let click = (k) => page.locator('#' + k).click(),
      snap = async (n) => {
        await page.waitForTimeout(520)
        await page.screenshot({ path: 'checks/' + n + '.jpg', quality: 93 })
      }
    let wait = (fn) => page.waitForFunction(fn, null, { timeout: 80000 })
    await click('windows')
    await page.waitForTimeout(1750)
    for (let b of await page.locator('#parts button').all()) await b.click()
    await wait(() => Math.abs(lab.rig.children[0].getObjectByName('Tailgate').rotation.z) > 1.49)
    await snap('Opened')
    await click('reset')
    await click('track')
    const problems = await page.evaluate(() =>
      [...document.querySelectorAll('#drivepanel button')]
        .filter((b) => b.offsetWidth && b.scrollWidth > b.clientWidth + 1)
        .map((b) => b.textContent),
    )
    assert.deepEqual(problems, [])
    await snap('Track')
    await page.selectOption('#course', 'Offset')
    await click('go')
    await wait(() => lab.vehicle.clock > 2.5)
    await click('inspect')
    let val = await page.evaluate(() => [lab.vehicle.cage.damage, lab.vehicle.impact, lab.vehicle.yaw])
    console.log('Offset impact', val)
    assert(val[0] > 0.05 && Math.abs(val[2]) > 0.05)
    await snap('Offset')
    const promise = page.waitForEvent('download', { timeout: 80000 })
    await click('save')
    let d = await promise
    let data = fs.readFileSync(await d.path()),
      result = await validator.validateBytes(data)
    console.log(
      'Crash GLB',
      data.length,
      result.issues.numErrors,
      result.issues.numWarnings,
      result.issues.messages.filter((e) => e.severity < 2).slice(0, 2),
    )
    assert.equal(result.issues.numErrors, 0)
    await click('repair')
    assert.equal(await page.evaluate(() => lab.vehicle.cage.damage), 0)
    await click('reset')
    await click('dent')
    await page.waitForFunction(() => lab.vehicle.clock > 0.21)
    // Target the lower section of the left rear door in vehicle coordinates.
    const point = await page.evaluate(() => {
      const p = lab.cam.position.clone().set(0.71, 0.615, 0.697)
      lab.rig.localToWorld(p).project(lab.cam)
      return [(p.x + 1) * innerWidth * 0.5, (1 - p.y) * innerHeight * 0.5]
    })
    await page.mouse.click(...point)
    await wait(() => lab.vehicle.clock > 1.1)
    await page.waitForTimeout(750)
    console.log(
      'Push',
      errors,
      await page.evaluate(() => [
        lab.vehicle.cage.damage,
        lab.vehicle.clock,
        document.getElementById('dent').className,
      ]),
    )
    await wait(() => lab.vehicle.cage.damage > 0.01)
    await click('dent')
    await page.selectOption('#course', 'Course')
    await page.keyboard.down('w')
    await page.keyboard.down('a')
    await page.waitForTimeout(750)
    console.log(
      'Drive',
      await page.evaluate(() => [lab.vehicle.u, lab.vehicle.yaw, lab.vehicle.clock, [...lab.keys]]),
    )
    await wait(() => lab.vehicle.u > 1.7 && lab.vehicle.yaw > 0.02)
    await page.keyboard.up('w')
    await page.keyboard.up('a')
    await click('showroom')
    await page.getByRole('button', { name: 'Driver', exact: true }).click()
    await click('hide')
    await page.locator('#hide').evaluate((b) => (b.style.visibility = 'hidden'))
    await snap('Driver')
    await page.locator('#hide').evaluate((b) => (b.style.visibility = ''))
    await click('hide')
    await page.getByRole('button', { name: 'F8D', exact: true }).click()
    await click('cycle')
    await page.locator('#rev').fill('3000')
    assert.equal(await page.locator('#revval').innerText(), '3000 rpm')
    await snap('MotorSection')
    await click('reset')
    await page.setViewportSize({ width: 390, height: 844 })
    await snap('Phone')
    console.log('Errors', errors)
    assert(!errors.length)
  } finally {
    await b.close()
  }
})()
