import * as T from 'three'
import { car, joints } from '../model.mjs'
car.updateMatrixWorld(true)
let ext = new T.Box3(),
  nn = 0,
  nzero = 0,
  cnt = 0,
  tr = 0,
  q = 0,
  num = 0
let wheelX = new Set()
const p = new T.Vector3(),
  bad = new Set(),
  matrix = new T.Matrix4()
car.traverse((o) => {
  if (!o.isMesh) return
  let g = o.geometry,
    a = g.attributes.position,
    n = g.attributes.normal
  cnt++
  num += a.count
  tr += (g.index?.count || a.count) / 3
  if (g.userData.quad) q += g.index.count / 6
  if (/^Mirror/.test(o.name)) return
  const dim = new T.Box3()
  matrix.makeScale(1000, 1000, 1000).multiply(o.matrixWorld)
  for (let i = 0; i < a.count; i++) {
    p.fromBufferAttribute(a, i).applyMatrix4(matrix)
    if (!Number.isFinite(p.lengthSq())) {
      nn++
      bad.add(o.name)
    }
    dim.expandByPoint(p)
    p.fromBufferAttribute(n, i)
    if (!Number.isFinite(p.lengthSq())) {
      nn++
      bad.add(o.name)
    }
    if (p.lengthSq() < 0.99) {
      nzero++
      bad.add(o.name)
    }
  }
  ext.union(dim)
  let size = dim.getSize(p).toArray()
  if (dim.max.z > 720.01 || dim.min.z < -720.01 || dim.max.y > 1405 || dim.min.y < -0.1)
    console.log('Out', o.name, dim.min.toArray(), dim.max.toArray())
})
console.log({
  nn,
  nzero,
  cnt,
  tr,
  q,
  num,
  bad: [...bad],
  dims: ext.getSize(p).toArray(),
  min: ext.min.toArray(),
  max: ext.max.toArray(),
  joints: Object.entries(joints).map(([k, v]) => [k, v.position.x]),
})
