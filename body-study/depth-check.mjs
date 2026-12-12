// Orthographic depth of the assembled neutral mesh in millimetres.
// The first optical surface counts as a hit even for transparent lenses.
import * as T from 'three'
import fs from 'node:fs'
import { car } from '../model.mjs'
const file = (name) => new URL(name, import.meta.url)
const [header, ...source] = fs
  .readFileSync(file('end-sections.csv'), 'utf8')
  .trim()
  .split(/\r?\n/)
  .map((r) => r.split(','))
const offsets = header.slice(3).map((token) => Number(token.replace('z_code_', '')))
const origin = 1667.5
const rays = source.flatMap(([end, y, , ...codes]) =>
  offsets.flatMap((z, k) =>
    (z ? [-z, z] : [0]).map((side) => {
      const sign = end === 'front' ? 1 : -1
      return {
        end,
        y: +y,
        z: side,
        code: codes[k],
        fromX: -sign * origin,
        sign,
        d: Infinity,
        name: '',
        group: '',
      }
    }),
  ),
)
const byY = new Map()
for (const ray of rays) {
  if (!byY.has(ray.y)) byY.set(ray.y, [])
  byY.get(ray.y).push(ray)
}
const rows = [...byY].sort((a, b) => a[0] - b[0])
const eps = 1e-7
function lowerBound(y) {
  let lo = 0,
    hi = rows.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (rows[mid][0] < y) lo = mid + 1
    else hi = mid
  }
  return lo
}
// For a ray parallel to x, solve the triangle's (y,z) barycentrics at
// the requested station, then recover x. Edge-on triangles have zero
// projected area. A small tolerance includes hits exactly on a shared edge.
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  m = new T.Matrix4()
car.updateMatrixWorld(true)
car.traverseVisible((o) => {
  if (!o.isMesh) return
  const g = o.geometry,
    pos = g.attributes.position,
    idx = g.index
  m.makeScale(1000, 1000, 1000).multiply(o.matrixWorld)
  for (let i = 0, n = idx ? idx.count : pos.count; i < n; i += 3) {
    a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m)
    b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(m)
    c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(m)
    const dy = b.y - a.y,
      dz = b.z - a.z,
      ey = c.y - a.y,
      ez = c.z - a.z
    const det = dy * ez - ey * dz
    if (Math.abs(det) < 1e-11) continue
    const maxY = Math.max(a.y, b.y, c.y) + eps,
      minZ = Math.min(a.z, b.z, c.z) - eps,
      maxZ = Math.max(a.z, b.z, c.z) + eps
    for (let j = lowerBound(Math.min(a.y, b.y, c.y) - eps); j < rows.length && rows[j][0] <= maxY; j++) {
      for (const r of rows[j][1]) {
        if (r.z < minZ || r.z > maxZ) continue
        const u = ((r.y - a.y) * ez - (r.z - a.z) * ey) / det
        const v = ((r.z - a.z) * dy - (r.y - a.y) * dz) / det
        if (u < -eps || v < -eps || u + v > 1 + eps) continue
        const x = a.x + u * (b.x - a.x) + v * (c.x - a.x),
          d = (x - r.fromX) * r.sign
        if (d < -eps || d >= r.d) continue
        r.d = Math.max(0, d)
        r.name = o.name
        r.group = o.parent.name
      }
    }
  }
})
const escape = (s) => (/[",\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s)
const out = ['end,height_mm,lateral_z_mm,paired_intensity_code,model_depth_mm,surface,assembly']
for (const r of rays) {
  out.push(
    [
      r.end,
      r.y,
      r.z,
      r.code,
      Number.isFinite(r.d) ? r.d.toFixed(2) : '',
      escape(r.name),
      escape(r.group),
    ].join(','),
  )
}
fs.writeFileSync(file('depth-check.csv'), out.join('\n') + '\n')
for (const name of ['front', 'rear']) {
  const samples = rays.filter((r) => r.end === name)
  console.log(
    name,
    samples.length,
    'rays,',
    samples.filter((r) => Number.isFinite(r.d)).length,
    'surface hits',
  )
  console.log(
    'Code present and mesh missed',
    samples.filter((r) => r.code !== '' && !Number.isFinite(r.d)).map((r) => [r.y, r.z, r.code]),
  )
}
