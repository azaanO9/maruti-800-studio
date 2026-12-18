import { pathToFileURL } from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
import { Vector3 as V, Quaternion } from 'three'
const { car } = await import(pathToFileURL(path.resolve(process.env.SRC || 'model.mjs')))
car.updateMatrixWorld(true)
// Interior half-width at radius r for the inflated exterior surface.
function offset(r, z) {
  const profile = [
    [137, 55],
    [150, 58],
    [166, 66],
    [176, 70],
    [184, 72],
    [199, 74.5],
    [223, 73.5],
    [230, 71.65],
    [243, 69],
    [249.75, 62],
    [253.28, 54],
    [257.8, 40],
    [259.5, 28],
    [260, 19],
  ]
  if (r < 137 || r > 260) return Infinity
  const j = profile.findIndex(([r2]) => r2 >= r)
  if (j < 1) return z - 55
  const [r0, h0] = profile[j - 1],
    [r1, h1] = profile[j]
  return z - (h0 + ((h1 - h0) * (r - r0)) / (r1 - r0))
}
const meshes = []
car.traverse((o) => {
  if (!o.isMesh || !o.parent.userData.link || !/Suspension • [FR][LR]/.test(o.parent.name)) return
  const p = o.geometry.attributes.position
  const vs = Array.from({ length: p.count }, (_, j) =>
    new V().fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld).multiplyScalar(1000),
  )
  meshes.push({ group: o.parent, vs, name: o.name })
})
const headings = [-32.5, -32, ...Array.from({ length: 25 }, (_, i) => (i - 12) * 2.5), 32, 32.5]
const summary = []
for (let i = 0; i < 4; i++) {
  const front = i < 2,
    s = i % 2 ? -1 : 1
  const id = (front ? 'F' : 'R') + (s === 1 ? 'L' : 'R')
  const hub = new V(front ? -1090 : 1085, 260, s * (front ? 607.5 : 600))
  const relevant = meshes.filter((m) => m.group.name.includes('• ' + id + ' '))
  for (let heading of front ? headings : [0])
    for (let travel of [-105, -60, -45, 0, 25, 55, 70, 85, 105, 132]) {
      const d = (heading * Math.PI) / 180
      const angle = Math.atan(Math.tan(d) / (1 - (s * 0.6075 * Math.tan(d)) / 2.175))
      const q = new Quaternion().setFromAxisAngle(new V(0, 1, 0), angle)
      const origin = hub.clone().add(new V(0, travel, 0))
      const map = (a, link) => (link === i ? a.clone().sub(hub).applyQuaternion(q).add(origin) : a.clone())
      const qWheel = q.clone().invert()
      const best = {}
      for (const o of relevant) {
        const l = o.group.userData.link,
          a = new V(...l.a),
          b = new V(...l.b),
          A = map(a, l.i),
          B = map(b, l.j)
        const dir = b.clone().sub(a).normalize(),
          to = B.clone().sub(A).normalize()
        const m = new Quaternion().setFromUnitVectors(dir, to)
        const shift = l.anchor === 'b' ? B : A,
          base = l.anchor === 'b' ? b : a
        const k = l.anchor ? 0 : B.distanceTo(A) / b.distanceTo(a) - 1
        const p = new V()
        let gap = 1e8
        for (const v of o.vs) {
          p.copy(v).sub(base)
          p.addScaledVector(dir, p.dot(dir) * k)
            .applyQuaternion(m)
            .add(shift)
            .sub(origin)
            .applyQuaternion(qWheel)
          const dist = offset(Math.hypot(p.x, p.y), Math.abs(p.z))
          gap = Math.min(gap, dist)
        }
        best[o.name] = Math.min(best[o.name] ?? Infinity, gap)
      }
      const hits = Object.entries(best).sort((a, b) => a[1] - b[1])
      summary.push({
        id,
        heading,
        travel,
        gap: +hits[0][1].toFixed(1),
        part: hits[0][0],
        below: hits
          .filter((v) => v[1] < 0)
          .map((v) => v[0])
          .join(','),
      })
    }
}
const closest = summary.sort((a, b) => a.gap - b.gap)
console.log('Suspension poses checked', closest.length)
console.table(closest.slice(0, 10))
assert.ok(closest[0].gap > 0)
