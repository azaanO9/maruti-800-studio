import { car, joints as J } from '../model.mjs'
import { datum, spans, residuals } from '../datums.mjs'
import * as T from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const write = (n, s) => fs.writeFileSync('engineering/' + n, s)
const dist = residuals()
write(
  'dimensions.csv',
  'sheet,from,to,nominal_mm,fit_mm,residual_mm\n' +
    spans
      .map(([a, b, d], i) =>
        [i < 17 ? '9-19' : '9-20', a, b, d, (d + dist[i]).toFixed(3), dist[i].toFixed(3)].join(','),
      )
      .join('\n'),
)
write(
  'datums.csv',
  'ID,X_mm,Y_mm,Z_mm\n' +
    [...new Set(spans.flatMap(([a, b]) => [a, b]))]
      .sort()
      .map((k) => [k, ...datum(k).map((v) => v.toFixed(4))].join(','))
      .join('\n'),
)
car.updateMatrixWorld(true)
const nodes = [],
  byName = (n) => car.getObjectByName(n),
  v = new T.Vector3()
car.traverse((o) => {
  if (o.isMesh) nodes.push(o)
})
const mm = (p) => p.toArray().map((v) => +(v * 1000).toFixed(2))
const center = (o) => new T.Box3().setFromObject(o, true).getCenter(new T.Vector3())
const bbox = new T.Box3(),
  log = { meshes: nodes.length }
let low = [],
  bay = [],
  stock = []
for (let o of nodes) {
  const b = new T.Box3().setFromObject(o, true),
    p = o.parent.name
  if (!/Mirror/.test(o.name)) bbox.union(b)
  if (!/^(Steer |Axle )/.test(p)) low.push([o.name, p, mm(b.min)[1]])
  if (
    /^(F8D|5MT|Cooling|Electrical|Accessories|HVAC|Fuel delivery)/.test(p) ||
    /^(Brake reservoir|Brake cap|Master cylinder|Battery|Accumulator|Radiator|Reservoir|Coolant cap)/.test(
      o.name,
    )
  )
    bay.push(o)
  let a = mm(b.min),
    z = mm(b.max)
  stock.push([p, o.name, a[0], -z[2], a[1], z[0], -a[2], z[1], o.geometry.userData.mm || ''].join(','))
}
write('parts.csv', 'assembly,part,minX,minY,minZ,maxX,maxY,maxZ,sheet_mm\n' + stock.join('\n'))
log.size = mm(bbox.getSize(v))
log.low = low.sort((a, b) => a[2] - b[2]).slice(0, 9)
log.hubs = ['Steer L', 'Steer R', 'Axle L', 'Axle R'].map((n) => mm(J[n].getWorldPosition(v)))
log.track = [0, 2].map((i) => log.hubs[i][2] - log.hubs[i + 1][2])
log.base = log.hubs[2][0] - log.hubs[0][0]
const hood = J.Bonnet.children.filter((o) =>
  /^(Bonnet skin|Inner pressing|Pressed reinforcement)/.test(o.name),
)
const ray = new T.Raycaster()
ray.ray.direction.set(0, -1, 0)
for (let o of hood) o.material.side = T.DoubleSide
const hits = {},
  tiles = new Map(),
  tile = (i, j) => i * 8192 + j
for (const o of hood) {
  const g = o.geometry,
    vs = Array.from({ length: g.attributes.position.count }, (_, i) =>
      new T.Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(o.matrixWorld),
    )
  const ix = g.index.array
  for (let k = 0; k < ix.length; k += 3) {
    const a = vs[ix[k]],
      b = vs[ix[k + 1]],
      c = vs[ix[k + 2]]
    for (let i = Math.floor(Math.min(a.x, b.x, c.x) * 50); i <= Math.floor(Math.max(a.x, b.x, c.x) * 50); i++)
      for (
        let j = Math.floor(Math.min(a.z, b.z, c.z) * 50);
        j <= Math.floor(Math.max(a.z, b.z, c.z) * 50);
        j++
      ) {
        const id = tile(i, j)
        if (!tiles.has(id)) tiles.set(id, [])
        tiles.get(id).push([a, b, c, o])
      }
  }
}
const pt = new T.Vector3()
function pick(v) {
  let obj,
    y = 2
  for (const [a, b, c, o] of tiles.get(tile(Math.floor(v.x * 50), Math.floor(v.z * 50))) || []) {
    if (ray.ray.intersectTriangle(a, b, c, false, pt) && pt.y < y) {
      y = pt.y
      obj = o
    }
  }
  return obj && { point: { y }, object: obj }
}
for (let o of bay) {
  const p = o.geometry.attributes.position
  for (let i = 0; i < p.count; i += Math.ceil(p.count / 650)) {
    v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
    if (v.y < 0.6 || v.x > -0.914 || v.x < -1.55) continue
    ray.ray.origin.set(v.x, 1.2, v.z)
    const hit = pick(v)
    if (!hit) continue
    const gap = (hit.point.y - v.y) * 1000
    if (!hits[o.name] || gap < hits[o.name][0]) hits[o.name] = [+gap.toFixed(2), mm(v), hit.object.name]
  }
}
log.bonnet = Object.entries(hits)
  .sort((a, b) => a[1][0] - b[1][0])
  .slice(0, 12)
log.struts = car.children.filter((g) => /F[LR] strut$/.test(g.name)).map((g) => g.userData.link.b)
log.drive = car.children.filter((g) => /drive shaft$/.test(g.name)).map((g) => g.userData.link)
log.pedals = ['Clutch', 'Brake', 'Throttle'].map((n) => mm(center(byName(n))))
log.movement = {}
for (let [key, axis, angle] of [
  ['Front L', 'y', -1],
  ['Front R', 'y', 1],
  ['Rear L', 'y', -1],
  ['Rear R', 'y', 1],
  ['Tailgate', 'z', 1.45],
  ['Bonnet', 'z', -1.04],
]) {
  const g = J[key],
    b = new T.Box3().setFromObject(g, true),
    p = b.getCenter(new T.Vector3())
  g.rotation[axis] = angle
  car.updateMatrixWorld(true)
  log.movement[key] = mm(new T.Box3().setFromObject(g, true).getCenter(v).sub(p))
  g.rotation[axis] = 0
  car.updateMatrixWorld(true)
}
console.log(log.size, log.low.slice(0, 4), log.bonnet.slice(0, 6), log.pedals, log.movement)
write('fit.json', JSON.stringify(log, null, 2))
assert(log.bonnet[0][1][0] > 0)
assert.deepEqual(log.track, [1215, 1200])
assert.equal(log.base, 2175)
assert.deepEqual(log.size.map(Math.round), [3335, 1405, 1440])
assert.equal(dist.filter((n) => Math.abs(n) < 0.5).length, 39)
for (const [x, y, z] of log.struts)
  assert(Math.hypot(x - datum('C')[0], y + 2 - datum('C')[2], Math.abs(z) - 60 - 390) < 0.01)
for (const g of log.drive) assert.equal(Math.abs(g.b[2]), 475)
