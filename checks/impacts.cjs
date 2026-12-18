const { chromium } = require('playwright-core')
const assert = require('node:assert/strict'),
  fs = require('node:fs')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message.slice(0, 400))
    })
    p.on('console', (e) => {
      if (e.type() === 'error') console.error(e.text().slice(0, 400))
    })
    p.setDefaultNavigationTimeout(150000)
    p.setDefaultTimeout(75000)
    await p.goto(require('node:url').pathToFileURL(process.cwd() + '/Studio.html').href)
    const wait = (fn) => p.waitForFunction(fn, null, { timeout: 75000 })
    const click = (id) => p.locator('#' + id).click()
    const camera = (label) => p.getByRole('button', { name: label, exact: true }).click()
    const photo = async (n) => {
      await p.waitForTimeout(320)
      await p.screenshot({ path: 'checks/' + n + '.jpg', quality: 94 })
    }
    await wait(() => window.ready)
    console.log(
      'surface grids',
      await p.evaluate(() => lab.meshes.filter((b) => b.columns).map((b) => [b.part, b.columns, b.rows])),
    )
    await click('track')
    for (let course of process.argv.slice(2)) {
      await p.selectOption('#course', course)
      await camera(course === 'Bumps' ? 'Chase' : 'Orbit')
      if (course === 'Bumps') {
        await p.locator('#scale').fill('125')
        await photo('Lane')
        await camera('Wheelcam')
      }
      await click('go')
      if (course === 'Bumps') {
        await wait(() => lab.vehicle.x < -7)
        await photo('Travel')
        await wait(() => lab.vehicle.x < -13)
        await click('pause')
        let stats = await p.evaluate(() => [lab.vehicle.peakG, lab.vehicle.travelPeak])
        console.log('Suspension', stats)
        assert(stats[0] > 0.04 && stats[1] > 0.01)
      } else {
        await wait(() => lab.vehicle.clock > 2.6)
        await click('inspect')
        await photo(course + '-result')
        const [parts, damage, details] = await p.evaluate(() => [
          [...lab.effects.failed],
          lab.vehicle.cage.damage,
          lab.effects.notes,
        ])
        console.log(course, parts, damage, details)
        if (course === 'Mirror') {
          assert(parts.includes('mirrorL') && parts.includes('mirrorR') && damage === 0)
        } else {
          await camera('Nose')
          await photo(course + '-glass')
          for (let a of parts) assert(!a.startsWith('mirror'))
          assert(parts.includes('lensR'))
          assert.equal(parts.includes('lensL'), course === 'Barrier')
          if (course === 'Barrier') {
            assert(parts.includes('wind'))
            const actual = await p.evaluate(() =>
              lab.meshes
                .filter((b) => b.part.startsWith('lens'))
                .map((b) => [b.mesh.geometry.index.count, b.rows, b.columns]),
            )
            console.log('Broken lenses', actual)
            assert(actual.length === 2)
            await click('rails')
            await camera('Orbit')
            assert(
              await p.evaluate(() =>
                lab.meshes
                  .filter((b) => b.unit === 'structure')
                  .every((b) => b.mesh.layers.test(lab.cam.layers)),
              ),
            )
            assert(
              await p.evaluate(() =>
                lab.meshes
                  .filter((b) => b.unit === 'shell')
                  .every((b) => !b.mesh.layers.test(lab.cam.layers)),
              ),
            )
            await photo('Crash-rails')
            await click('rails')
          }
        }
        await click('repair')
        assert(
          await p.evaluate(
            () =>
              lab.effects.failed.size === 0 &&
              lab.effects.extras.length === 0 &&
              lab.meshes.filter((b) => b.part.startsWith('mirror')).every((b) => b.mesh.visible),
          ),
        )
      }
    }
    assert(!errors.length)
  } finally {
    await browser.close()
  }
})()
