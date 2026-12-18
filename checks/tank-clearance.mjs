// Test rear link poses in assembled millimetres, using the same endpoint stretch
// as runningGear. Triangle contact is separate from sampled axle tube clearance.
import { car } from '../model.mjs'
import * as T from 'three'
import { detect } from './bay-fit.mjs'
import assert from 'node:assert/strict'
car.updateMatrixWorld(true)
const V = (p) => new T.Vector3(...p)
const staticParts = [],
  groups = []
const bay = new T.Box3(V([0.66, 0.014, -0.29]), V([1.34, 0.775, 0.353]))
const check =
  /^(Pressed petrol|Tank |Seam weld rim|Sender |Filler hose|Filler sleeve|Rear deck reinforcement|Fuel return$|Supply pipe)/
const block =
  /^(Rear bench$|Luggage well and rear kick-up|Rear seat cross panel|Rail kick-up|Front exhaust|Wheel tub|Wheelhouse cap|Pinch flange|Spot weld|Floor cross rail|Floor longitudinal|Cargo deck reinforcement)/
const body = []
car.traverse((o) => {
  if (o.userData.link && [o.userData.link.i, o.userData.link.j].some((i) => i >= 2)) groups.push(o)
  if (!o.isMesh) return
  if (check.test(o.name)) staticParts.push({ o, b: new T.Box3().setFromObject(o) })
  if (block.test(o.name)) body.push({ o, b: new T.Box3().setFromObject(o) })
})
assert.ok(groups.length > 0 && staticParts.some(({o})=>o.name==='Pressed petrol tank'))
assert.ok(staticParts.some(({o})=>o.name==='Filler hose'))
const staticHits = []
for (const a of staticParts) {
  for (const b of body) {
    // The upper filler enters the cargo deck through its sealing boot.
    if (
      /^Filler (hose|sleeve boot|sleeve bead)$/.test(a.o.name) &&
      b.o.name === 'Luggage well and rear kick-up'
    )
      continue
    if (
      a.o.name === 'Rear deck reinforcement' &&
      /^(Rail kick-up|Pinch flange|Spot weld|Luggage well and rear kick-up)/.test(b.o.name)
    )
      continue
    if (!a.b.intersectsBox(b.b) || !detect(a, b)) continue
    staticHits.push([a.o.name, b.o.name])
  }
}
let best = Infinity,
  nearest,
  poses = 0
const clashes = new Set(),
  store = new Map()
const travels = [-105, -60, -20, 0, 30, 60, 85, 105, 120, 132]
for (let l of travels)
  for (let r of travels) {
    poses++
    const ends = [0, 0, l, r]
    const axle = new T.Line3(V([1085, 256 + l, 480]), V([1085, 256 + r, -480]))
    const p = new T.Vector3(),
      q = new T.Vector3()
    for (const a of staticParts) {
      if (a.b.max.x < 1.01) continue
      const pts = a.o.geometry.attributes.position
      for (let i = 0; i < pts.count; i++) {
        p.fromBufferAttribute(pts, i).applyMatrix4(a.o.matrixWorld).multiplyScalar(1000)
        const gap = axle.closestPointToPoint(p, true, q).distanceTo(p) - 33
        if (gap < best) {
          best = gap
          nearest = [a.o.name, p.toArray().map((x) => +x.toFixed(1)), l, r]
        }
      }
    }
    for (const g of groups) {
      const { a, b, i, j, anchor } = g.userData.link
      const code = g.id + ' ' + (ends[i] || 0) + ' ' + (ends[j] || 0)
      if (store.has(code)) continue
      store.set(code, true)
      const A = V(a),
        B = V(b),
        u = V(a),
        v = V(b)
      u.y += ends[i] || 0
      v.y += ends[j] || 0
      const axis = B.clone().sub(A).normalize(),
        dir = v.clone().sub(u)
      const { x, y, z } = axis,
        k = dir.length() / A.distanceTo(B) - 1
      const m = new T.Matrix4().makeRotationFromQuaternion(
        new T.Quaternion().setFromUnitVectors(axis, dir.normalize()),
      )
      if (!anchor)
        m.multiply(
          new T.Matrix4().set(
            1 + k * x * x,
            k * x * y,
            k * x * z,
            0,
            k * x * y,
            1 + k * y * y,
            k * y * z,
            0,
            k * x * z,
            k * y * z,
            1 + k * z * z,
            0,
            0,
            0,
            0,
            1,
          ),
        )
      m.setPosition(
        (anchor === 'b' ? B : A)
          .clone()
          .applyMatrix4(m)
          .negate()
          .add(anchor === 'b' ? v : u),
      )
      g.matrixAutoUpdate = false
      g.matrix.copy(m)
      g.updateMatrixWorld(true)
      for (let o of g.children) {
        if (!o.isMesh) continue
        const item = { o, b: new T.Box3().setFromObject(o) }
        if (!item.b.intersectsBox(bay)) continue
        for (const a of staticParts) {
          if (!item.b.intersectsBox(a.b) || !detect(item, a)) continue
          clashes.add(a.o.name + ' / ' + o.name + ' @ ' + l + ' ' + r)
        }
      }
    }
  }
for (const group of groups) {
  group.matrixAutoUpdate = true
  group.updateMatrix()
}
car.updateMatrixWorld(true)
console.log({ poses, nearest, best: best.toFixed(2), clashes: [...clashes], staticHits })
assert(!clashes.size && !staticHits.length && best > 0)
