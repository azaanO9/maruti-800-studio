// Radial clearances in the top sector of each wheelhouse. Straight wheels,
// flat ground and neutral body. The spring-travel extremes are additional
// test poses, not vehicle specifications or full collision checks.
import { car, joints } from '../model.mjs'
import { Raycaster, Vector3 } from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
car.updateMatrixWorld(true)
const report = []
for (const [key, name] of [
  ['FL', 'Steer L'],
  ['FR', 'Steer R'],
  ['RL', 'Axle L'],
  ['RR', 'Axle R'],
]) {
  const hub = joints[name],
    liner = car.getObjectByName('Wheelhouse ' + key).getObjectByName('Wheel tub')
  const from = new Vector3(),
    dir = new Vector3(),
    ray = new Raycaster()
  for (const travel of [0, 55, 85]) {
    let tested = 0,
      missing = 0,
      min = Infinity
    for (const dz of [-45, 0, 45]) {
      for (let degrees = -54; degrees <= 54; degrees += 6) {
        const a = (degrees * Math.PI) / 180
        hub.getWorldPosition(from)
        from.z += dz / 1000
        dir.set(Math.sin(a), Math.cos(a), 0)
        ray.set(from, dir)
        const tread = ray.intersectObjects(
          hub.children.filter((o) => /Radial tire|Herringbone/.test(o.name)),
          false,
        )
        from.y += travel / 1000
        ray.set(from, dir)
        const wall = ray.intersectObject(liner, false)
        if (!tread.length || !wall.length) {
          missing++
          continue
        }
        min = Math.min(min, 1000 * (wall[0].distance - tread.at(-1).distance))
        tested++
      }
    }
    assert(tested > 45)
    report.push({ key, travel, tested, missing, minMM: +min.toFixed(2) })
  }
}
console.table(report)
fs.writeFileSync('checks/clearance.json', JSON.stringify(report, null, 2) + '\n')
assert(report.every((r) => r.minMM > 0 || r.travel > 0))
