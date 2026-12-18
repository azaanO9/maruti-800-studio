const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  const errors = []
  try {
    const p = await b.newPage({ viewport: { width: 1140, height: 720 } })
    p.on('pageerror', (e) => errors.push(e.stack))
    p.setDefaultNavigationTimeout(150000)
    p.setDefaultTimeout(75000)
    await p.goto(pathToFileURL(process.cwd() + '/Studio.html').href, { waitUntil: 'commit' })
    await p.waitForFunction(() => window.ready, null, { timeout: 150000 })
    const report = await p.evaluate(async () => {
      const car = lab.rig.children[0]
      const find = (n) => car.getObjectByName(n)
      const batches = lab.meshes.filter((b) => /^(front|rear)Wheel/.test(b.unit))
      let fixed = 0,
        rolling = 0
      for (const b of batches) {
        const base = b.mesh.parent
        for (const m of b.members) {
          const [area, name] = m.label.split(' / ')
          const mount = find(area)
          if (!mount) throw Error('Unknown parent ' + m.label)
          const isFixed = /^(Caliper|Drum fixed)/.test(name)
          if (isFixed) fixed++
          else rolling++
          if (isFixed ? base !== mount : base.parent !== mount) throw Error('Motion mismatch ' + m.label)
        }
      }
      const samples = []
      for (const [turn, travel] of [
        [0, 0],
        [32, 0],
        [-32, 0],
        [25, 70],
        [0, 70],
        [0, 0],
      ]) {
        for (const [k, v] of [
          ['steer', turn],
          ['travel', travel],
        ]) {
          const item = document.getElementById(k)
          item.value = v
          item.dispatchEvent(new Event('input', { bubbles: true }))
        }
        const spin = turn * 0.0314 + travel * 0.01
        lab.vehicle.spins?.fill(spin)
        lab.vehicle.spin = spin
        window.dispatchEvent(new Event('input'))
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
        const hub = find('Steer L')
        const pack = find('Suspension • FL strut')
        const vector = (a) => lab.cam.position.clone().fromArray(a).applyMatrix4(pack.matrix)
        const { a, b } = pack.userData.link
        const left = hub.rotation.y,
          right = find('Steer R').rotation.y
        const spinner = hub.children.find((b) => b.isGroup)
        samples.push({
          turn,
          travel,
          left,
          right,
          y: hub.position.y,
          r: find('Axle L').rotation.y,
          strutLength: vector(a).distanceTo(vector(b)),
          upper: vector(b).toArray(),
          fixedRoll: hub.rotation.z,
          spin,
          running: spinner.rotation.z,
        })
      }
      const modes = {}
      for (const mode of [
        'frontWheelL',
        'frontBrakeL',
        'rearBrakeL',
        'frontAxle',
        'rearAxle',
        'fig56',
        'fig57',
        'fig60',
        '',
      ]) {
        const select = document.getElementById('component')
        select.value = mode
        select.onchange()
        modes[mode || 'car'] = lab.meshes.filter((m) => m.mesh.visible).length
      }
      return { fixed, rolling, samples, modes }
    })
    console.table(report.samples)
    console.log({ fixed: report.fixed, rolling: report.rolling, modes: report.modes })
    assert.deepStrictEqual(errors, [])
    assert.ok(report.fixed > 10 && report.rolling > 20)
    assert.ok(Object.values(report.modes).every((n) => n > 0))
    const base = report.samples[0]
    for (const q of report.samples) {
      assert.equal(q.r, 0)
      assert.ok(Math.abs(q.fixedRoll) < 1e-6)
      assert.ok(Math.abs(q.running - q.spin) < 1e-5)
      if (q.turn) {
        assert.equal(Math.sign(q.left), Math.sign(q.turn))
        assert(q.left > q.right)
      }
      const lower = [
        -1090 + 13 * Math.cos(q.left) - 165.5 * Math.sin(q.left),
        330 + q.travel,
        607.5 - 13 * Math.sin(q.left) - 165.5 * Math.cos(q.left),
      ]
      const expected = Math.hypot(...base.upper.map((value, i) => value - lower[i]))
      assert.ok(Math.abs(q.strutLength - expected) < 0.01)
      if (q.travel > 0) {
        if (!q.turn) assert(q.strutLength < base.strutLength - 55)
        assert(q.y > base.y + 55)
      }
      q.upper.forEach((n, i) => assert.ok(Math.abs(n - base.upper[i]) < 0.01))
    }
    fs.writeFileSync('previews/running-motion.json', JSON.stringify(report, null, 2))
  } finally {
    await b.close()
  }
})()
