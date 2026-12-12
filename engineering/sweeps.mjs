import { car, joints as J } from '../model.mjs'
import * as T from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
car.updateMatrixWorld(true)
const find = (g, n) => car.getObjectByName(g).getObjectByName(n)
const pt = (g, n) =>
  new T.Box3().setFromObject(find(g, n), true).getCenter(new T.Vector3()).multiplyScalar(1000)
const rows = [],
  radial = []
function vertices(o) {
  const p = o.geometry.attributes.position
  return Array.from({ length: p.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).multiplyScalar(1000),
  )
}
// Minimum sampled moving vertex to fixed triangle in a 15 mm search band.
function sweep(a, moving, b, fixed, axis, angle) {
  const o = find(a, moving),
    target = find(b, fixed),
    vs = vertices(target),
    ix = target.geometry.index.array
  const key = (x, y, z) => x * 1e6 + y * 1e3 + z,
    hash = new Map(),
    size = 25,
    bin = (n) => Math.floor(n / size)
  for (let j = 0; j < ix.length; j += 3) {
    const tri = new T.Triangle(vs[ix[j]], vs[ix[j + 1]], vs[ix[j + 2]])
    const { min, max } = new T.Box3().setFromPoints([tri.a, tri.b, tri.c]).expandByScalar(15)
    for (let x = bin(min.x); x <= bin(max.x); x++)
      for (let y = bin(min.y); y <= bin(max.y); y++)
        for (let z = bin(min.z); z <= bin(max.z); z++) {
          const id = key(x, y, z)
          if (!hash.has(id)) hash.set(id, [])
          hash.get(id).push(tri)
        }
  }
  let gaps = []
  for (let step of [0, 0.03, 0.1, 0.25, 0.5, 0.75, 1]) {
    J[a].rotation[axis] = angle * step
    J[a].updateMatrixWorld(true)
    let min = 225,
      v = new T.Vector3()
    for (let p of vertices(o)) {
      const bucket = hash.get(key(bin(p.x), bin(p.y), bin(p.z)))
      if (bucket) for (let t of bucket) min = Math.min(min, p.distanceToSquared(t.closestPointToPoint(p, v)))
    }
    gaps.push(min === 225 ? '>=15' : +Math.sqrt(min).toFixed(3))
  }
  J[a].rotation[axis] = 0
  J[a].updateMatrixWorld(true)
  rows.push({ moving: a + ' ' + moving, against: b + ' ' + fixed, gaps })
}
for (let id of ['L', 'R']) {
  const s = id === 'L' ? 1 : -1
  sweep('Front ' + id, 'Front skin', 'Wing ' + id, 'Wing', 'y', -1.06 * s)
  sweep('Rear ' + id, 'Rear skin', 'Front ' + id, 'Front skin', 'y', -1.06 * s)
  sweep('Rear ' + id, 'Rear skin', 'Quarter ' + id, 'Quarter', 'y', -1.06 * s)
  sweep('Tailgate', 'Liftgate', 'Quarter ' + id, 'Quarter', 'z', 1.51)
  sweep('Bonnet', 'Bonnet skin', 'Wing ' + id, 'Fender crown', 'z', -1.12)
  for (const [g, n] of [
    ['Steer ', 'Rotor hat'],
    ['Axle ', 'Drum friction track'],
  ]) {
    const p = pt(g + id, n),
      q = J[g + id].position,
      error = Math.hypot(p.x - q.x, p.y - q.y)
    assert(error < 0.01)
    radial.push({ corner: g + id, part: n, offsetMM: error })
  }
}
const reach = pt('Maruti Suzuki 800 Type 3', 'Cushion').x - pt('Maruti Suzuki 800 Type 3', 'Brake').x
fs.writeFileSync(
  'engineering/sweeps.json',
  JSON.stringify(
    {
      method:
        'Skin vertices to adjacent triangles in mm. Open fractions 0, .03, .1, .25, .5, .75, 1. Each panel moves alone. Unsigned sampling cannot exclude intersections.',
      rows,
      radial,
      seatToBrakeX: reach,
    },
    null,
    2,
  ),
)
console.log(rows.map((r) => [r.moving, r.gaps.join(' ')]))
