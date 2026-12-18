// Sweep the prop rod against its fixed and moving neighbours. Work in
// bonnet-local coordinates to reuse the inside pressing's triangle tree.
import assert from 'node:assert/strict'
import * as T from 'three'
import {car,joints as J} from '../model.mjs'
import {poseBonnetStay} from '../bonnet.mjs'
import {detect} from './bay-fit.mjs'
car.updateMatrixWorld(true)
const a=J['Bonnet stay'], bay=new T.Box3(new T.Vector3(-1.315,.704,-.553),new T.Vector3(-.65,1.355,-.394))
const f=[],moving=[],hardware=[],arm=[]
const add=o=>({o,b:new T.Box3().setFromObject(o,true)})
car.traverse(o=>{
  if(!o.isMesh)return
  const item=add(o)
  if(!bay.intersectsBox(item.b))return
  if(o.parent===a)arm.push(item)
  else if(o.parent===J.Bonnet){
    if(/Stay |Bonnet (hinge|strap)/.test(o.name))hardware.push({...item})
    moving.push(item)
  }
  else f.push(item)
})
const events=new Map(), home=J.Bonnet.matrixWorld.clone()
for (const t of moving) t.o={matrixWorld:t.o.matrixWorld.clone(),geometry:t.o.geometry,name:t.o.name}
const test=(a,b,i)=>{
 if(!a.b.intersectsBox(b.b)||!detect(a,b))return
 const name=a.o.name+' | '+b.o.name
 if(!events.has(name))events.set(name,[i,i,0])
 const c=events.get(name)
 c[1]=i;c[2]++
}
const tip=a.getObjectByName('Stay rounded tip')
const steps=80
let worst=0
assert(arm.length>10 && hardware.length>6 && f.length>0)
const data=a.userData
const goal=new T.Vector3(...data.receiver)
for(let i=0;i<=steps;i++){
  J.Bonnet.rotation.z=-1.12*i/steps
  poseBonnetStay(J)
  car.updateMatrixWorld(true)
  const p=tip.getWorldPosition(new T.Vector3()).multiplyScalar(1000)
  worst=Math.max(worst,Math.abs(p.distanceTo(a.position)-data.length-.2))
  if(i===steps)assert(p.distanceTo(goal)<.25)
  assert(a.position.distanceTo(new T.Vector3(...data.socket).applyQuaternion(J.Bonnet.quaternion).add(J.Bonnet.position))<.00001)
  const inv=home.clone().multiply(J.Bonnet.matrixWorld.clone().invert())
  for(const {o} of arm){
    const self=add(o)
    for(let other of f)test(self,other,i)
    const ref={b:self.b.clone().applyMatrix4(inv),o:{matrixWorld:inv.clone().multiply(o.matrixWorld),name:o.name,geometry:o.geometry}}
    for(let other of moving)test(ref,other,i)
  }
  for(const {o} of hardware){
    const self=add(o)
    for(let other of f)test(self,other,i)
  }
}
console.log({poses:steps+1,arm:data.length,maxLengthError:worst,contact:[...events]})
assert(!events.size)
assert(worst<.00001)