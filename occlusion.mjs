// Bake static proximity shading for cavities and seams. A summed volume table
// lets each vertex query the occupied fraction in two tangent volumes.
import * as T from 'three'
import { car } from './model.mjs'
import fs from 'node:fs'
const nx = 370,
  ny = 181,
  nz = 211,
  sz = nx * ny,
  field = new Int32Array(nx * ny * nz)
car.updateMatrixWorld(true)
const objects = [],
  points = new T.Vector3(),
  norm = new T.Vector3()
let count = 0
car.traverse((o) => {
  if (o.isMesh) {
    objects.push(o)
    count += o.geometry.attributes.position.count
  }
})
const output = new Uint8Array(count)
function voxel(a, b, c) {
  field[(a | 0) + nx * (b | 0) + sz * (c | 0)] = 1
}
for (let o of objects) {
  if (o.material.transparent) continue
  let g = o.geometry,
    v = g.attributes.position,
    p = new Float32Array(v.count * 3),
    index = g.index?.array
  for (let i = 0; i < v.count; i++) {
    points.fromBufferAttribute(v, i).applyMatrix4(o.matrixWorld)
    let x = points.x * 100 + 185,
      y = points.y * 100 + 18,
      z = points.z * 100 + 105
    p[i * 3] = x
    p[i * 3 + 1] = y
    p[i * 3 + 2] = z
    voxel(x, y, z)
  }
  for (let j = 0; j < (index?.length || v.count); j += 3) {
    let a = 3 * (index ? index[j] : j),
      b = 3 * (index ? index[j + 1] : j + 1),
      c = 3 * (index ? index[j + 2] : j + 2)
    let x = p[a],
      y = p[a + 1],
      z = p[a + 2],
      dx = p[b] - x,
      dy = p[b + 1] - y,
      dz = p[b + 2] - z,
      ex = p[c] - x,
      ey = p[c + 1] - y,
      ez = p[c + 2] - z
    let n = Math.ceil(
      Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz), Math.abs(ex), Math.abs(ey), Math.abs(ez)) * 1.5,
    )
    if (n < 2) continue
    for (let i = 0; i <= n; i++)
      for (let k = 0; k <= n - i; k++)
        voxel(x + (dx * i + ex * k) / n, y + (dy * i + ey * k) / n, z + (dz * i + ez * k) / n)
  }
}
for (let z = 1; z < nz; z++)
  for (let y = 1; y < ny; y++) {
    let sum = 0
    for (let x = 1, i = sz * z + nx * y + 1; x < nx; x++, i++) {
      sum += field[i]
      field[i] = sum + field[i - sz] + field[i - nx] - field[i - sz - nx]
    }
  }
function proximity(x, y, z, r) {
  let i = (x | 0) + (y | 0) * nx + (z | 0) * sz - r * (1 + nx + sz),
    u = r * 2,
    v = u * nx,
    w = u * sz
  return (
    (field[i + u + v + w] -
      field[i + u + v] -
      field[i + u + w] -
      field[i + v + w] +
      field[i + u] +
      field[i + v] +
      field[i + w] -
      field[i]) /
    (8 * r * r)
  )
}
let offset = 0
for (let o of objects) {
  let g = o.geometry,
    v = g.attributes.position,
    n = g.attributes.normal,
    normal = new T.Matrix3().getNormalMatrix(o.matrixWorld)
  for (let i = 0; i < v.count; i++) {
    points.fromBufferAttribute(v, i).applyMatrix4(o.matrixWorld)
    norm.fromBufferAttribute(n, i).applyMatrix3(normal).normalize()
    let x = points.x * 100 + 185,
      y = points.y * 100 + 18,
      z = points.z * 100 + 105
    let shade = 0
    if (!o.material.transparent) {
      for (let r of [3, 7]) {
        let d = r * 1.48 + 0.5
        let q = proximity(x + d * norm.x, y + d * norm.y, z + d * norm.z, r)
        shade += Math.min(1, q * 0.8) * (r == 3 ? 0.43 : 0.35)
      }
    }
    output[offset++] = Math.round(255 * (1 - shade))
  }
}
fs.writeFileSync('shade.bin', output)
console.log('AO samples', output.length)
