// Sample assembled engine parts against the underside of the closed bonnet.
// Depth comparison on a 1 mm grid in world XZ, excluding catch and prop hardware.
import { car } from '../model.mjs'
import * as T from 'three'
import assert from 'node:assert/strict'
car.updateMatrixWorld(true)
const n = 1421,
  x0 = -1640,
  z0 = -710,
  f = Float32Array
const world = new T.Matrix4().makeScale(1000, 1000, 1000)
const bottom = new f(n * n).fill(Infinity),
  top = new f(n * n).fill(-Infinity)
const lower = [],
  upper = []
let count = 0
car.traverse((o) => {
  if (!o.isMesh) return
  const name = o.name,
    g = o.parent.name,
    hood = g === 'Bonnet'
  if (hood && !/^(Inner pressing|Pressed reinforcement|Bonnet skin|Rolled edge)/.test(name)) return
  if (
    !hood &&
    !/^(F8D |5MT |Cooling system|Brake hydraulics|Electrical|Accessories|Exhaust system|HVAC • refrigeration|Fuel delivery)/.test(
      g,
    ) &&
    !/^(Accumulator|Battery |Terminal |Warning|Radiator|Cooling fin|Filler neck|Reservoir|Coolant cap|Brake reservoir|Brake cap|Brake servo|Master cylinder|Top mount|Wiper motor|Turret crown)/.test(
      name,
    )
  )
    return
  const p = o.geometry.attributes.position,
    ix = o.geometry.index?.array,
    b = o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox)
  const m = world.clone().multiply(o.matrixWorld),
    bound = b.clone().applyMatrix4(m)
  if (bound.max.y < 690 || bound.min.x > -914 || bound.max.x < -1550) return
  const X = new f(p.count),
    Y = new f(p.count),
    Z = new f(p.count),
    v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(m)
    X[i] = v.x - x0
    Y[i] = v.y
    Z[i] = v.z - z0
  }
  for (let k = 0; k < (ix?.length ?? p.count); k += 3) {
    const a = ix?.[k] ?? k,
      b = ix?.[k + 1] ?? k + 1,
      c = ix?.[k + 2] ?? k + 2
    const x = X[a],
      z = Z[a],
      dx = X[b] - x,
      dz = Z[b] - z,
      ex = X[c] - x,
      ez = Z[c] - z,
      D = dx * ez - dz * ex
    if (Math.abs(D) < 1e-7) continue
    const lowX = Math.max(0, Math.ceil(Math.min(x, X[b], X[c]))),
      highX = Math.min(-914 - x0, Math.floor(Math.max(x, X[b], X[c]))),
      lowZ = Math.max(0, Math.ceil(Math.min(z, Z[b], Z[c]))),
      highZ = Math.min(n - 1, Math.floor(Math.max(z, Z[b], Z[c])))
    for (let j = lowZ; j <= highZ; j++)
      for (let i = lowX; i <= highX; i++) {
        const u = ((i - x) * ez - (j - z) * ex) / D,
          t = ((j - z) * dx - (i - x) * dz) / D
        if (u < 0 || t < 0 || u + t > 1) continue
        const h = Y[a] + (Y[b] - Y[a]) * u + (Y[c] - Y[a]) * t,
          key = i + n * j
        if (hood && h < bottom[key]) {
          bottom[key] = h
          lower[key] = name
        }
        if (!hood && h > top[key]) {
          top[key] = h
          upper[key] = name
        }
      }
  }
})
const worst = new Map()
for (let k = 0; k < n * n; k++) {
  const delta = bottom[k] - top[k]
  if (!Number.isFinite(delta)) continue
  count++
  const name = upper[k]
  if (worst.has(name) && worst.get(name).delta <= delta) continue
  worst.set(name, {
    name,
    delta: +delta.toFixed(3),
    x: x0 + (k % n),
    y: +top[k].toFixed(1),
    z: z0 + Math.floor(k / n),
    bonnet: lower[k],
  })
}
console.log(count, 'sampled mm² of bonnet')
console.table([...worst.values()].sort((a, b) => a.delta - b.delta).slice(0, 25))
assert(count > 220000, 'Unexpectedly small bonnet sample')
assert(
  [...worst.values()].every((row) => row.delta > 0),
  'Bonnet intrusion',
)
if (process.argv.includes('--map')) {
  for (let x = -1450; x <= -920; x += 50) {
    let row = []
    for (let z = -500; z <= 500; z += 100) row.push(Math.floor(bottom[x - x0 + n * (z - z0)]))
    console.log(x, row.join(' '))
  }
}
