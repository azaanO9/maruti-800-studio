// Run with node running-check.mjs. This is a geometric fit audit for the
// project's existing wheel coordinates. It does not validate an OE drawing.
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Vector3 } from 'three'
const { car, joints } = await import(pathToFileURL(path.resolve(process.env.SRC || 'model.mjs')))
car.updateMatrixWorld(true)
const rows = []
for (const s of [-1, 1])
  for (const front of [true, false]) {
    const name = (front ? 'Steer ' : 'Axle ') + (s === 1 ? 'L' : 'R')
    const g = joints[name]
    assert.deepEqual(g.position.toArray(), [front ? -1090 : 1085, 260, s * (front ? 607.5 : 600)])
    const c = g.getWorldPosition(new Vector3())
    const dish = g.getObjectByName('Dish')
    const ray = new Raycaster()
    const shoot = (a, r) => {
      ray.set(
        c.clone().add(new Vector3(r * Math.sin(a), r * Math.cos(a), s * 170).multiplyScalar(0.001)),
        new Vector3(0, 0, -s),
      )
      return ray.intersectObject(dish, false).length
    }
    const loop = (n, fn) => Array.from({ length: n }, (_, i) => fn((Math.PI * 2 * i) / n))
    const clear = loop(12, (a) => shoot(a, 120) === 0)
    const webs = loop(12, (a) => shoot(a + Math.PI / 12, 120) > 1)
    const lugs = loop(4, (a) => shoot(a, 57) === 0)
    assert.ok(clear.every(Boolean) && webs.every(Boolean) && lugs.every(Boolean))
    assert.equal(shoot(0, 0), 0)
    const tyre = g.children.filter((m) => /^(Radial tire|Herringbone|Sidewall)/.test(m.name))
    const bounds = new Box3()
    for (const m of tyre) bounds.expandByObject(m, true)
    assert.ok(Math.abs(bounds.min.y * 1000) < 0.01 && Math.abs(bounds.max.y * 1000 - 520) < 0.01)
    const radius = (set, findMax, select) => {
      let v = findMax ? 0 : Infinity
      for (const m of set) {
        const p = new Vector3(),
          pts = m.geometry.attributes.position
        for (let i = 0; i < pts.count; i++) {
          p.fromBufferAttribute(pts, i).applyMatrix4(m.matrixWorld).sub(c).multiplyScalar(1000)
          if (!select(p.z * s)) continue
          v = (findMax ? Math.max : Math.min)(v, Math.hypot(p.x, p.y))
        }
      }
      return v
    }
    const rim = radius([g.getObjectByName('Rim barrel')], false, (h) => h <= 45)
    const drum = radius(
      g.children.filter((o) => /^(Caliper|Drum fixed)/.test(o.name)),
      true,
      (h) => h >= -66 && h <= 45,
    )
    const gap = rim - drum
    assert.ok(gap > 7.5)
    rows.push({
      name,
      vents: clear.length,
      webs: webs.length,
      lugs: lugs.length,
      contactMM: +(bounds.min.y * 1000).toFixed(5),
      radiusMM: +((bounds.max.y - c.y) * 1000).toFixed(5),
      barrelsMM: +rim.toFixed(2),
      staticBrakeMM: +drum.toFixed(2),
      sampledGapMM: +gap.toFixed(2),
    })
  }
console.table(rows)
