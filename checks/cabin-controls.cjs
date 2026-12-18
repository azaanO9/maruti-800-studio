// Run after node occlusion.mjs. Exercise assembled joints in the real batching path.
const esbuild = require('esbuild')
const bundle = esbuild.buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `import assert from 'node:assert/strict'
import { batches3D, runningGear } from './assemble.js'
import { car, joints } from './model.mjs'
import { Vector3 } from 'three'
const count = (name) =>
  batches3D.reduce((n, b) => n + b.members.filter((m) => m.label.endsWith(' / ' + name)).length, 0)
for (const [name, n] of [
  ['Scale graduation', 71],
  ['Warning lens', 6],
  ['Number wheel', 6],
  ['Speed needle', 1],
  ['Horn pad', 1],
  ['Spoke', 2],
  ['Steering rim', 1],
  ['Stalk barrel', 2],
  ['Vent bezel', 4],
  ['Cushion', 2],
  ['Rear bench', 1],
  ['Headrest', 2],
  ['Seat welt stitching', 8],
  ['Rear bench welt stitching', 8],
])
  assert.equal(count(name), n, name)
const byName = (name) => batches3D.find((b) => b.members.some((m) => m.label.endsWith(' / ' + name)))
const needle = byName('Speed needle'),
  rim = byName('Steering rim')
assert.equal(needle.mesh.parent, joints.Speedometer)
assert.equal(rim.mesh.parent, joints.Steering)
assert.equal(needle.unit, 'cluster')
assert.equal(byName('Pedal grip').unit, 'controls')
assert.equal(byName('Horn return').unit, 'controls')
assert.equal(byName('Seat welt stitching').unit, 'seats')
assert.equal(byName('Floor mat toe board').unit, 'interior')
assert.equal(byName('Shifter collar').unit, 'controls')
const n = needle.members.find((m) => m.label.endsWith(' / Speed needle'))
const pos = needle.mesh.geometry.attributes.position
const tip = new Vector3().fromBufferAttribute(pos, n.first + 36 * 7 + 3)
const origin = new Vector3(),
  p = new Vector3()
let worst = 0
for (const kph of [-55, 0, 20, 40, 60, 80, 100, 120, 140, 155]) {
  const turn = kph / 300
  runningGear({ u: kph / 3.6, compressions: [0, 0, 0, 0], roll: 0, spin: 0 }, turn)
  car.updateMatrixWorld(true)
  origin.setFromMatrixPosition(joints.Speedometer.matrixWorld)
  p.copy(tip).applyMatrix4(needle.mesh.matrixWorld).sub(origin)
  const expected = 2.22 - Math.min(1, Math.abs(kph) / 140) * 3.79
  const err = Math.abs(Math.atan2(p.z, p.y) - expected)
  worst = Math.max(worst, err)
  assert.ok(err < 0.0000001)
  assert.ok(Math.abs(joints.Steering.rotation.x + turn * 13.6) < 0.0000001)
  assert.ok(Math.abs(Math.hypot(p.y, p.z) - 0.063) < 0.0000001)
}
console.log(
  'Gauge angle max error degrees',
  (worst * 180) / Math.PI,
  'with reverse and overspeed. Steering linked. All group and assembly counts pass.',
)
`,
  },
  loader: { '.bin': 'binary' },
  bundle: true,
  platform: 'node',
  write: false,
})
const check = require('node:vm').compileFunction(bundle.outputFiles[0].text, ['require'])
check(require)
