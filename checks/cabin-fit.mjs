// Project the actual assembled triangles onto 2 mm X-Z samples. Compare the
// bottom of the cushion and harness cover to the top of each wheelhouse.
// This only tests sampled surfaces in static assembled pose.
import { car } from '../model.mjs'
import { Vector3 } from 'three'
import assert from 'node:assert/strict'

car.updateMatrixWorld(true)
const step = 2,
  loX = 712,
  loZ = 350,
  cols = 192,
  rows = 125
const sample = (side, ids, top) => {
  const values = new Float64Array(rows * cols).fill(top ? -Infinity : Infinity)
  const update = top ? Math.max : Math.min
  car.traverse((o) => {
    if (!o.isMesh || !ids.includes(o.name)) return
    const {
      index,
      attributes: { position },
    } = o.geometry
    const pts = Array.from({ length: position.count }, (_, i) => {
      const p = new Vector3()
        .fromBufferAttribute(position, i)
        .applyMatrix4(o.matrixWorld)
        .multiplyScalar(1000)
      p.x = (p.x - loX) / step
      p.z = (side * p.z - loZ) / step
      return p
    })
    const iq = index?.array
    const at = (i) => pts[iq ? iq[i] : i]
    for (let i = 0; i < (iq ? iq.length : position.count); i += 3) {
      const a = at(i),
        b = at(i + 1),
        c = at(i + 2)
      const dx = b.x - a.x,
        dz = b.z - a.z,
        ex = c.x - a.x,
        ez = c.z - a.z
      const area = dx * ez - ex * dz
      if (Math.abs(area) < 1e-12) continue
      const i0 = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x)))
      const i1 = Math.min(cols - 1, Math.floor(Math.max(a.x, b.x, c.x)))
      const j0 = Math.max(0, Math.ceil(Math.min(a.z, b.z, c.z)))
      const j1 = Math.min(rows - 1, Math.floor(Math.max(a.z, b.z, c.z)))
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const u = ((i - a.x) * ez - (j - a.z) * ex) / area
          const v = (dx * (j - a.z) - dz * (i - a.x)) / area
          if (u < 0 || v < 0 || u + v > 1) continue
          const n = i + cols * j
          values[n] = update(values[n], a.y + u * (b.y - a.y) + v * (c.y - a.y))
        }
    }
  })
  return values
}
const report = []
for (const side of [1, -1]) {
  const arch = sample(side, ['Wheel tub', 'Wheelhouse cap'], true)
  for (const part of ['Rear bench', 'Cargo trim bench channel', 'Rear bench shoulder return']) {
    const seat = sample(side, [part], false)
    let min = Infinity,
      matches = 0,
      clashes = 0,
      point = -1
    for (let i = 0; i < seat.length; i++) {
      const d = seat[i] - arch[i]
      if (!Number.isFinite(d)) continue
      matches++
      if (d < 0) clashes++
      if (d < min) {
        min = d
        point = i
      }
    }
    report.push({
      side: side > 0 ? 'L' : 'R',
      part,
      matches,
      clashes,
      minMM: +min.toFixed(3),
      x: loX + (point % cols) * step,
      z: side * (loZ + Math.floor(point / cols) * step),
    })
  }
}
console.table(report)
assert(report.every((r) => r.matches > (r.part.endsWith('return') ? 500 : 2000) && r.clashes === 0))
