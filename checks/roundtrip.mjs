// Reopen the distributed GLB independently and animate the exported pivots.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { AnimationMixer, Box3, Vector3 } from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const data = fs.readFileSync('Type3.glb')
const { scene, animations } = await new GLTFLoader().parseAsync(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
  '',
)
const mixer = new AnimationMixer(scene)
const extent = new Box3()
let objects = 0
scene.updateMatrixWorld(true)
scene.traverse((o) => {
  if (!o.isMesh) return
  objects++
  if (!o.name.includes('Mirror')) extent.expandByObject(o, true)
})
const mm = extent.getSize(new Vector3()).multiplyScalar(1000).toArray().map(Math.round)
assert.deepEqual(mm, [3335, 1405, 1440])
assert.equal(objects, JSON.parse(fs.readFileSync('checks/asset-results.json')).glb.meshes)
const motions = []
for (const clip of animations) {
  const action = mixer.clipAction(clip).play()
  mixer.setTime(0)
  const joints = clip.tracks.map((track) => scene.getObjectByName(track.name.split('.')[0]))
  assert(joints.every(Boolean))
  const neutral = joints.map((j) => j.quaternion.clone())
  mixer.setTime(1.4)
  let travel = joints.map((joint, i) => +((joint.quaternion.angleTo(neutral[i]) * 180) / Math.PI).toFixed(2))
  assert(travel.every((degrees) => degrees > 10))
  mixer.setTime(3.4)
  assert(joints.every((j, i) => j.quaternion.angleTo(neutral[i]) < 0.001))
  motions.push({ clip: clip.name, travelDegrees: travel })
  action.stop()
}
console.log({ objects, mm, motions })
fs.writeFileSync(
  'checks/roundtrip.json',
  JSON.stringify({ objects, xyzMillimetres: mm, motions }, null, 2) + '\n',
)
