// Project the exposed inner flanges into the y/z plane in 1 mm cells.
// A positive gap means the jamb pressing lies behind the moving hatch,
// but conceals the small triangular corners of the fixed P/p brackets.
import assert from 'node:assert/strict'
import { Vector3, Matrix4 } from 'three'
import { car } from '../model.mjs'
import { renderPoint } from '../datums.mjs'
const scale = new Matrix4().makeScale(1000, 1000, 1000)
car.updateMatrixWorld(true)
const layers = {
  'Rear lamp pocket flange': new Map(),
  'Hatch aperture pressing': new Map(),
}
let holes = 0
car.traverse((o) => {
  const out = layers[o.name]
  if (!out || !o.isMesh) return
  const g = o.geometry,
    p = g.attributes.position
  const m = scale.clone().multiply(o.matrixWorld)
  const v = (i) => new Vector3().fromBufferAttribute(p, g.index?.getX(i) ?? i).applyMatrix4(m)
  if (o.name === 'Rear lamp pocket flange') {
    const [x, y, z] = renderPoint('P')
    const pin = new Vector3().setFromMatrixPosition(m)
    assert(pin.distanceTo(new Vector3(x, y, Math.sign(pin.z) * Math.abs(z))) < 0.01)
    const hole = g.parameters.shapes.holes[0]
    assert(hole.getPoints(40).every((q) => Math.abs(q.length() - 3.35) < 0.001))
    holes++
  }
  for (let i = 0; i < (g.index?.count ?? p.count); i += 3) {
    const a = v(i),
      b = v(i + 1),
      c = v(i + 2)
    const det = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y)
    if (Math.abs(det) < 1e-7) continue
    const left = Math.ceil(Math.min(a.z, b.z, c.z)),
      right = Math.floor(Math.max(a.z, b.z, c.z))
    const bottom = Math.ceil(Math.min(a.y, b.y, c.y)),
      top = Math.floor(Math.max(a.y, b.y, c.y))
    for (let y = Math.max(bottom, 672); y <= Math.min(top, 725); y++)
      for (let z = left; z <= right; z++) {
        if (Math.abs(z) < 487 || Math.abs(z) > 530) continue
        const u = ((y - a.y) * (c.z - a.z) - (z - a.z) * (c.y - a.y)) / det
        const t = ((b.y - a.y) * (z - a.z) - (b.z - a.z) * (y - a.y)) / det
        if (u < 0 || t < 0 || t + u > 1) continue
        const key = y * 1e4 + z,
          x = a.x + u * (b.x - a.x) + t * (c.x - a.x)
        out.set(key, Math.max(out.get(key) ?? 0, x))
      }
  }
})
const f = layers['Rear lamp pocket flange'],
  j = layers['Hatch aperture pressing']
let min = Infinity,
  overlap = 0,
  left = 0,
  right = 0
for (const [key, x] of f) {
  if (!j.has(key)) continue
  overlap++
  if (key % 10000 < 5000) left++
  else right++
  min = Math.min(min, j.get(key) - x)
}
console.log({ holes, overlap, left, right, min })
assert.equal(holes, 2)
assert(left > 100 && right > 100)
assert(min > 2)
