// node checks/stays.mjs. Test both gas springs in assembled millimetres.
// Sample the actual meshes, including both skins of the moving glass channel
// and the fixed BIW return that receives the mounting plates.
import assert from 'node:assert/strict'
import { Vector3, Matrix4, Triangle, Box3 } from 'three'
import { car, joints } from '../model.mjs'
import { poseHatchStays, hatchStay } from '../hatch-stays.mjs'
const V = (...p) => new Vector3(...p)
const { upper, lower, gland, piston } = hatchStay
const { Tailgate: hatch } = joints
const scale = new Matrix4().makeScale(1000, 1000, 1000)
const asMM = o => scale.clone().multiply(o.matrixWorld)
const meshes = [], plates = [], sides = [[1, 'L'], [-1, 'R']]
car.updateMatrixWorld(true)
car.traverse(o => {
  if (!o.isMesh) return
  if (/^Hatch stay (upper|lower) mount$/.test(o.name)) plates.push(o)
  if (!o.name.startsWith('Hatch stay ')) meshes.push(o)
})
assert.equal(plates.length, 4)
const at = (o, i, m) => V().fromBufferAttribute(o.geometry.attributes.position, i).applyMatrix4(m)
const near = V(), cell = 24
const key = p => Math.floor(p.x / cell) * 1e6 + Math.floor(p.y / cell) * 1e3 + Math.floor(p.z / cell)
function spatialIndex(s) {
  const bins = [new Map(), new Map()]
  const high = s > 0 ? 600 : -380, low = s > 0 ? 380 : -600
  for (const o of meshes) {
    const m = asMM(o), g = o.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    const b = g.boundingBox.clone().applyMatrix4(m)
    if (b.max.x < 1100 || b.min.x > 1590 || b.max.y < 890 ||
        b.min.y > 1470 || b.max.z < low || b.min.z > high) continue
    const map = bins[+(o.parent === hatch)]
    for (let k = 0; k < (g.index?.count || g.attributes.position.count); k += 3) {
      const pt = i => at(o, g.index?.getX(i) ?? i, m)
      const a = pt(k), b = pt(k + 1), c = pt(k + 2)
      const bounds = new Box3().setFromPoints([a,b,c])
      if (bounds.max.z < low || bounds.min.z > high || bounds.max.y < 890 || bounds.max.x < 1100) continue
      const tri = new Triangle(a,b,c)
      const item = { name: o.name, tri }
      bounds.expandByScalar(26)
      const { min, max } = bounds
      for (let x = Math.floor(min.x/cell); x <= Math.floor(max.x/cell); x++)
        for (let y = Math.floor(min.y/cell); y <= Math.floor(max.y/cell); y++)
          for (let z = Math.floor(min.z/cell); z <= Math.floor(max.z/cell); z++) {
            const id = x*1e6 + y*1e3 + z
            let bucket = map.get(id)
            if (!bucket) map.set(id, bucket = [])
            bucket.push(item)
          }
    }
  }
  return (q, moving, name) => {
    let d = 26*26
    for (const t of bins[+moving].get(key(q)) || []) {
      if (name && name !== t.name) continue
      t.tri.closestPointToPoint(q, near)
      d = Math.min(d, near.distanceToSquared(q))
    }
    return Math.sqrt(d)
  }
}
let closestPoint, maxSeating = 0, minSheet = Infinity, minEngagement = Infinity, minHead = Infinity
let maxError = 0, fitCount = 0, pathSamples = 0, shortest = Infinity, longest = 0
for (const [s, id] of sides) {
  const distance = spatialIndex(s)
  const barrel = joints['Hatch stay barrel ' + id], rod = joints['Hatch stay rod ' + id]
  for (const o of plates) {
    const g = o.geometry, n = g.userData.outerVertices, m = asMM(o)
    if (at(o, 0, m).z * s < 0) continue
    const moving = o.parent === hatch
    const member = moving ? 'Hatch window reinforcement' : 'Rear aperture return'
    assert(n > 0)
    let worst=0,pin
    for (let i = n; i < 2*n; i++) {
      fitCount++
      const pt = at(o, i, m), gap=distance(pt, moving, member)
      if(gap>worst){worst=gap;pin=pt.toArray()}
      maxSeating = Math.max(maxSeating, gap)
    }
    console.log(id,member,worst,pin)
  }
  const a = V(upper[0], upper[1], upper[2]*s).sub(hatch.position)
  const b = V(lower[0], lower[1], lower[2]*s)
  const rest = V().fromArray(barrel.userData.direction)
  let previous = 0
  const p = V(), v = V(), axis = V()
  for (let i = 0; i <= 100; i++) {
    hatch.rotation.z = i*1.51/100
    poseHatchStays(joints)
    const tip = a.clone().applyQuaternion(hatch.quaternion).add(hatch.position)
    const length = b.distanceTo(tip)
    assert(length > previous)
    previous = length
    longest = Math.max(longest, length)
    shortest = Math.min(shortest, length)
    minEngagement = Math.min(minEngagement, piston + gland - length)
    minHead = Math.min(minHead, length - piston - 27.5)
    for (const [joint, anchor, socket] of [[barrel, tip, b],[rod, b, tip]]) {
      const origin = joint.getObjectByName('Hatch stay socket').position.clone()
        .applyQuaternion(joint.quaternion).add(joint.position)
      const end = rest.clone().multiplyScalar(joint === barrel ? -length : length)
        .applyQuaternion(joint.quaternion).add(origin)
      maxError = Math.max(maxError, origin.distanceTo(anchor), end.distanceTo(socket))
    }
    if (i % 4) continue
    const inverse = hatch.quaternion.clone().invert()
    axis.subVectors(b, tip).normalize()
    for (let d = 0; d < length + 4; d += 4) {
      const t = Math.min(d, length)
      p.copy(tip).addScaledVector(axis, t)
      v.copy(p).sub(hatch.position).applyQuaternion(inverse).add(hatch.position)
      // Radius envelopes sampled every four mm on the telescoping axis.
      const radius = t < 14 || t > length-14 ? 12 : t < gland ? 10 : t > length-25 ? 7 : 4
      const gap = Math.min(distance(p,false),distance(v,true)) - radius
      if (gap < minSheet) closestPoint = p.toArray()
      minSheet = Math.min(minSheet, gap)
      pathSamples++
    }
  }
  hatch.rotation.z = 0
  poseHatchStays(joints)
}
console.log({ fitCount, maxSeating, pathSamples, minSheet, closestPoint, shortest, longest,
  extension: longest-shortest, minEngagement, minHead, maxError })
assert(maxError < 1e-7, 'Socket or shaft axis left its intended centre')
assert(maxSeating < 1, 'A mounting plate no longer sits on the flange')
assert(minSheet > 4, 'Gas spring approaches the surrounding sheet')
assert(minEngagement > 25 && minHead > 14, 'Piston outside its working stroke')
