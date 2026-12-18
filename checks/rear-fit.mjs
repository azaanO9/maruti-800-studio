// Run against assembled model in its closed, uncrashed state.
import { car, joints } from '../model.mjs'
import { Vector3, Raycaster } from 'three'
import assert from 'node:assert/strict'
const boot = joints.Tailgate
const frame = boot.getObjectByName('Window surround')
const lid = boot.getObjectByName('Liftgate')
car.updateMatrixWorld(true)
const point = (o, i) =>
  new Vector3()
    .fromBufferAttribute(o.geometry.attributes.position, i)
    .applyMatrix4(o.matrixWorld)
    .multiplyScalar(1000)
const normal = (o, i) =>
  new Vector3().fromBufferAttribute(o.geometry.attributes.normal, i).transformDirection(o.matrixWorld)
let worst = 0,
  angle = 0,
  count = 0
function edge(a, ia, b, ib) {
  worst = Math.max(worst, point(a, ia).distanceTo(point(b, ib)))
  angle = Math.max(angle, (normal(a, ia).angleTo(normal(b, ib)) * 180) / Math.PI)
  count++
}
// The first 123 rows of the 196-row tailgate end at the lamp. The rear
// glass outline has 140 transverse and 72 vertical intervals per side.
// Test both edges of each 36-column fixed cap against its neighbours.
for (let i = 0; i <= 140; i++) edge(lid, 196 * 141 + i, frame, 212 + i)
for (const s of [-1, 1]) {
  const k = (s + 1) / 2
  const get = (name) =>
    car.children.find((o) => o.name === name && point(o, 0).x > 0 && point(o, 0).z * s > 0)
  const cap = get('Corner cap'),
    pillar = get('Pillar')
  for (let j = 0; j <= 73; j++) edge(lid, (123 + j) * 141 + k * 140, cap, j * 37)
  for (let j = 0; j <= 72; j++) edge(frame, 212 + k * 140 + s * j, pillar, j * 37)
  for (let i = 0; i <= 36; i++) edge(pillar, i, cap, 73 * 37 + i)
}
console.log({ count, maxGapMM: worst, maxNormalErrorDegrees: angle })
assert.ok(worst < 0.001 && angle < 0.001)
// Probe locations where earlier renders showed through the shell. Include
// the hidden stampings so the first intersection has to be the finish.
const candidates = []
car.traverse((o) => {
  if (
    o.isMesh &&
    /^(Roof|Rear header|Corner cap|Quarter|Hatch shoulder hem|Hatch aperture pressing|Rear aperture return|Quarter inner closing panel|Quarter pressing|Quarter window ledge|D post to wheel tub)$/.test(
      o.name,
    )
  )
    candidates.push(o)
})
const probe = (from, through, expected) => {
  const a = new Vector3(...from).multiplyScalar(0.001)
  const dir = new Vector3(...through).multiplyScalar(0.001).sub(a).normalize()
  const hit = new Raycaster(a, dir).intersectObjects(candidates, false)[0]
  assert.match(hit?.object.name || 'open', expected, 'Unexpected surface at ' + through.join(','))
}
probe([1178, 1600, 0], [1178, 1310, 0], /^Roof$/)
for (const s of [-1, 1])
  for (const [x, y, z] of [
    [1509.9, 903.2, 638],
    [1515.1, 898.6, 639.6],
  ]) {
    probe([2170, 843, 1044 * s], [x, y, z * s], /^(Corner cap|Quarter|Hatch shoulder hem)$/)
  }
const before = point(lid, 70)
boot.rotation.z = 1.51
car.updateMatrixWorld(true)
const raised = point(lid, 70)
assert.ok(raised.y - before.y > 1000)
console.log({ sillHeightMM: before.y, raisedHeightMM: raised.y })

for (const s of [-1, 1])
  for (const [x, y, z] of [
    [1500, 908, 562],
    [1503, 906, 562],
    [1510, 890, 570],
  ]) {
    probe([1966, 1301, 365 * s], [x, y, z * s], /^Hatch aperture pressing$/)
  }
console.log('11 roof, quarter and open aperture rays passed')
