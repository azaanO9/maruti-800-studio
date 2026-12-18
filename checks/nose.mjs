// Run with node checks/nose.mjs. Orthographic samples on a 1 mm lattice
// projected to the front plane x = -1552 mm. Rays count only opaque
// material on the front assemblies ahead of x = -1390 mm. Deliberately
// omit paint colour, lamps' transparent lenses, the engine, floor and sky.
// This is a visibility regression test for central nose apertures, not a
// physical seal test. Off-axis samples cover a narrower common silhouette.
import assert from 'node:assert/strict'
import { car } from '../model.mjs'
import * as T from 'three'
import { writeFileSync } from 'node:fs'
car.updateMatrixWorld(true)
const meshes = []
const P = new T.Vector3()
car.traverse((o) => {
  if (!o.isMesh || !/^(Front apron|Grille assembly|Headlamp|Bonnet|Wing [LR])/.test(o.parent.name))
    return
  const { position: p } = o.geometry.attributes
  const points = new Float32Array(p.count * 3)
  for (let j = 0; j < p.count; j++)
    P.fromBufferAttribute(p, j)
      .applyMatrix4(o.matrixWorld)
      .multiplyScalar(1000)
      .toArray(points, j * 3)
  meshes.push({
    points,
    ix: o.geometry.index?.array,
    name: o.name,
    group: o.parent.name,
    transparent: o.material.transparent,
  })
})
function check(angle, pitch, zmax) {
  const sw = zmax * 2 + 1,
    ymin = 298,
    ymax = 704,
    h = ymax - ymin + 1
  const depth = new Float32Array(sw * h).fill(Infinity)
  const k = Math.tan((Math.PI * angle) / 180),
    l = Math.tan((Math.PI * pitch) / 180)
  for (const { points: p, ix, transparent } of meshes) {
    if (transparent) continue
    const count = ix ? ix.length : p.length / 3
    for (let i = 0; i < count; i += 3) {
      const a = 3 * (ix ? ix[i] : i),
        b = 3 * (ix ? ix[i + 1] : i + 1),
        c = 3 * (ix ? ix[i + 2] : i + 2)
      const x0 = p[a],
        x1 = p[b],
        x2 = p[c]
      if (Math.min(x0, x1, x2) > -1390) continue
      const z0 = p[a + 2] + (x0 + 1552) * k,
        z1 = p[b + 2] + (x1 + 1552) * k,
        z2 = p[c + 2] + (x2 + 1552) * k
      const y0 = p[a + 1] + (x0 + 1552) * l,
        y1 = p[b + 1] + (x1 + 1552) * l,
        y2 = p[c + 1] + (x2 + 1552) * l
      const d = (y1 - y2) * (z0 - z2) + (z2 - z1) * (y0 - y2)
      if (Math.abs(d) < 1e-7) continue
      const first = Math.max(-zmax, Math.ceil(Math.min(z0, z1, z2)))
      const last = Math.min(zmax, Math.floor(Math.max(z0, z1, z2)))
      const low = Math.max(ymin, Math.ceil(Math.min(y0, y1, y2)))
      const high = Math.min(ymax, Math.floor(Math.max(y0, y1, y2)))
      for (let z = first; z <= last; z++)
        for (let y = low; y <= high; y++) {
          const u = ((y1 - y2) * (z - z2) + (z2 - z1) * (y - y2)) / d
          const v = ((y2 - y0) * (z - z2) + (z0 - z2) * (y - y2)) / d
          if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001) {
            const x = x2 + (x0 - x2) * u + (x1 - x2) * v
            const id = (y - ymin) * sw + z + zmax
            if (x <= -1390 && x < depth[id]) depth[id] = x
          }
        }
    }
  }
  const misses = []
  for (let y = ymin; y <= ymax; y++) {
    for (let z = -zmax; z <= zmax; z++) {
      const id = (y - ymin) * sw + z + zmax
      if (!Number.isFinite(depth[id])) misses.push([y, z])
    }
  }
  return {
    yawDeg: angle,
    elevationDeg: pitch,
    zmaxMM: zmax,
    samples: depth.length,
    missed: misses.length,
    firstMissesYZ: misses.slice(0, 8),
  }
}
// Compare corresponding skin nodes across the longitudinal centre plane.
// Exclude non-symmetric items such as lettering, badges, washer pipes,
// wipers and the rear offset faces of independently thickened patches.
function mirror(group, name) {
  const get = (id) => meshes.find((o) => o.group === group + ' ' + id && o.name === name)
  const left = get('L'),
    right = get('R')
  const first = car.getObjectByName(group + ' L').getObjectByName(name).geometry.userData
  const count = first.gridCols * first.gridRows
  assert(Number.isFinite(count) && count > 0, name + ' requires the source grid')
  let worst = 0
  for (let i = 0; i < 3 * count; i += 3) {
    const a = left.points,
      b = right.points
    worst = Math.max(worst, Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] + b[i + 2]))
  }
  return { group, name, count, worstMM: +worst.toFixed(5) }
}
const projections = [check(0, 0, 637), check(21, 6, 602), check(-21, 6, 602), check(0, -8, 625)]
const symmetry = [
  ...[
    'Lens',
    'Scalloped reflector',
    'Outer return',
    'Headlamp brow',
    'Lamp ledge',
    'Brow return',
    'Lamp lower return',
  ].map((name) => mirror('Headlamp', name)),
  ...['Wing', 'Fender crown'].map((name) => mirror('Wing', name)),
]
const report = { projections, symmetry }
console.table(projections)
console.table(symmetry)
writeFileSync(new URL('./nose.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
assert(
  projections.every((o) => o.missed === 0),
  'Front coverage regression',
)
assert(
  symmetry.every((o) => o.worstMM < 0.1),
  'Front symmetry regression',
)
