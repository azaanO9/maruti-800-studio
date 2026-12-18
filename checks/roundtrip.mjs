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
  const joints = clip.tracks.filter(t=>t.name.endsWith('.quaternion'))
    .map((track) => scene.getObjectByName(track.name.split('.')[0]))
  assert(joints.every(Boolean))
  const neutral = joints.map((j) => j.quaternion.clone())
  mixer.setTime(1.4)
  let travel = joints.map((joint, i) => +((joint.quaternion.angleTo(neutral[i]) * 180) / Math.PI).toFixed(2))
  assert(travel.every((degrees) => degrees > 10))
  if(clip.name==='Bonnet'||clip.name==='Tailgate') {
    const spec=JSON.parse(fs.readFileSync('Type3-Assembly.json'))
    const rest=name=>new Vector3(...spec.pivots[name].at)
    const get=name=>scene.getObjectByName(name.replaceAll(' ','_'))
    const at=name=>get(name).getWorldPosition(new Vector3())
    const stem=clip.name
    const keys=stem==='Bonnet'?['Bonnet stay']:['Hatch stay barrel L','Hatch stay barrel R']
    let worst=0
    for(let n=0;n<=120;n++) {
      mixer.setTime(1.05*n/120)
      for(const key of keys) {
        const goal=rest(key).sub(rest(stem)).applyQuaternion(get(stem).quaternion).add(at(stem))
        worst=Math.max(worst,at(key).distanceTo(goal)*1000)
        if(stem==='Tailgate'){
          const rod=key.replace('barrel','rod')
          const aligned=rest(key).sub(rest(rod)).normalize().applyQuaternion(get(rod).quaternion)
          const shaft=at(key).sub(at(rod))
          assert(shaft.angleTo(aligned)<.001)
          assert(get(rod).quaternion.angleTo(get(key).quaternion)<.001)
          assert(shaft.length()>.329 && shaft.length()<.523)
        }
      }
    }
    assert(worst<.025,'Detached support '+worst+' mm')
    console.log(stem,'maximum socket drift',worst,'mm')
  }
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
