const { chromium } = require('playwright-core')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const errors = []
  try {
    const p = await browser.newPage({ viewport: { width: 1340, height: 820 } })
    p.on('pageerror', (e) => {
      console.error(e.stack.slice(0, 550))
      errors.push(e.message)
    })
    p.on('console', (e) => {
      if (e.type() === 'error') {
        console.error(e.text().slice(0, 850))
        errors.push(e.text().slice(0, 80))
      }
    })
    const wait = (fn) => p.waitForFunction(fn, null, { timeout: 100000 })
    p.setDefaultNavigationTimeout(150000)
    p.setDefaultTimeout(75000)
    await p.goto(process.argv[2] || pathToFileURL(process.cwd() + '/Studio.html').href)
    await wait(() => window.ready)
    const click = (id) => p.locator('#' + id).click({ timeout: 12500 })
    const shot = async (name) => {
      if (process.argv[2]) return
      await p.waitForTimeout(500)
      await p.screenshot({ path: 'checks/review-' + name + '.jpg', quality: 95 })
    }
    if (process.argv[2]?.endsWith('#impact')) assert(await p.locator('body.driving').count())
    else await click('track')
    for (const course of ['Barrier', 'Offset', 'Mirror']) {
      await p.selectOption('#course', course)
      await p.evaluate(() => document.querySelector('#cameras').children[1].click())
      await click('go')
      await wait(() => lab.vehicle.clock > 2.6)
      if (course === 'Barrier') await shot('live')
      await click('checkParts')
      await wait(() => !document.getElementById('partReview').hidden)
      const keys = await p.locator('#damagedPart option').evaluateAll((a) => a.map((x) => x.value))
      console.log(course, keys.join(','))
      const key = course === 'Mirror' ? 'mirrorL' : 'headR'
      assert(keys.includes(key))
      await p.selectOption('#damagedPart', key)
      if (course === 'Barrier') {
        assert(
          await p.evaluate(() =>
            lab.effects.extras.some(
              (a) => a.mesh.parent.name === 'lensR' && !a.mesh.layers.test(lab.cam.layers),
            ),
          ),
        )
        await shot('pulled')
      }
      await click('isolateDamage')
      const stopped = await p.evaluate(() => lab.vehicle.clock)
      await shot(course)
      await click('compareDamage')
      assert.equal(await p.innerText('#partState'), 'Original mesh')
      if (course === 'Barrier') await shot('original')
      await click('compareDamage')
      assert.equal(stopped, await p.evaluate(() => lab.vehicle.clock))
      await p.locator('#pullDistance').fill('810')
      await click('refitPart')
      assert(await p.locator('#partReview').isHidden())
      if (course !== 'Mirror') {
        assert(keys.includes('hood'))
        await p.selectOption('#damagedPart', 'hood')
        console.log('peak', await p.innerText('#shiftValue'))
        await shot(course + '-hood')
        await click('resumeDrive')
        await wait(() => !document.body.classList.contains('reviewing') && lab.rig.visible)
        await wait(() => lab.vehicle.clock > 3)
        await click('inspect')
        await p.selectOption('#damagedPart', 'hood')
      }
      await click('repair')
      assert(
        await p.evaluate(
          () =>
            lab.rig.visible &&
            !lab.effects.failed.size &&
            !lab.vehicle.cage.damage &&
            lab.meshes.every((b) => b.mesh.layers.mask === 1),
        ),
      )
    }
    await click('showroom')
    await wait(() => lab.rig.visible && !document.body.classList.contains('driving'))
    assert.deepEqual(errors, [])
    console.log('Inspection, comparison, restoration and repair passed')
  } finally {
    await browser.close()
  }
})()
