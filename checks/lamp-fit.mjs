// Installed dimensions and direct sightline checks for the Type 3 lenses.
// These numbers are model checks in millimetres, not manufacturer tolerances.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Box3, Raycaster, Vector3 } from 'three'
import { car } from '../model.mjs'

car.updateMatrixWorld(true)
const report=[]
const mm=x=>+x.toFixed(3)
for (const s of [1,-1]) {
  const unit=car.getObjectByName('Combination '+s)
  const find=n=>unit.children.filter(o=>o.name===n)
  assert.equal(find('Lens screw').length,2)
  assert.equal(find('Combination captive bolt').length,2)
  assert.equal(find('Tail capsule').length,3)
  assert.equal(find('Socket flange').length,3)
  assert.equal(find('Indicator lens').length,1)
  assert.equal(find('Reverse prismatic cover').length,1)
  assert(unit.children.every(c=>['optics','glass','housing'].includes(c.userData.lampLayer)))
  const shape=name=>{
    const b=new Box3().setFromObject(find(name)[0],true)
    const [x,y,z]=b.getCenter(new Vector3()).multiplyScalar(1000).toArray()
    const [depth,h,w]=b.getSize(new Vector3()).multiplyScalar(1000).toArray()
    return {x:mm(x),y:mm(y),z:mm(s*z),h:mm(h),w:mm(w),depth:mm(depth)}
  }
  const face=shape('Prismatic cover'), indicator=shape('Indicator lens')
  const reverse=shape('Reverse prismatic cover'), reflex=shape('Reflex panel')
  assert.ok(face.depth>30 && Math.abs(face.h-237)<3)
  assert.ok(Math.abs(indicator.h-indicator.w)<1 && Math.abs(indicator.w-86.5)<2)
  assert.ok(Math.abs(indicator.y-663)<1 && Math.abs(indicator.z-606)<1)
  assert.ok(reverse.w>142 && reverse.h>62)
  assert.ok(reflex.h>22 && reflex.y+reflex.h/2<reverse.y-reverse.h/2)
  const ray=new Raycaster()
  const view=(z,y)=> {
    ray.set(new Vector3(2,y*.001,s*z*.001),new Vector3(-1,0,0))
    return ray.intersectObjects(unit.children,false)
  }
  const visible=(z,y)=>{
    const hit=view(z,y).find(h=>!h.object.material.transparent)
    return hit?.object.name
  }
  const centres=[
    [602,739,/Stop optic|Tail pinch|Tail filament|Bulb seat|Tail reflector|Stop boss/],
    [608,662,/Indicator refractor|Lens flute/],
    [537,611,/Clear strip reflector|Reverse prism/],
    [582,563,/Reflex panel/],
  ]
  const surfaces=centres.map(([z,y,material])=>{
    const closest=visible(z,y)
    assert.match(closest||'none',material)
    return closest
  })
  // Every sample here is underneath the broad crystal, including the
  // tapered inside corner. Opaque red plastic must not pierce the silver.
  let count=0
  for (let z=519;z<=638;z+=7)
    for(let y=588;y<=639;y+=5){
      if(Math.hypot(z-606,y-663)<50) continue
      assert.match(visible(z,y)||'none',/^(Clear strip reflector|Reverse prism)/, 'Lens bleed at '+z+', '+y)
      count++
    }
  report.push({side:s>0?'left':'right',face,indicator,reverse,reflex,surfaces,clearSightlines:count})
}
for(const key of ['face','indicator','reverse','reflex'])
  assert.deepEqual(report[0][key],report[1][key])
console.log(report[0])
fs.writeFileSync('checks/lamp-fit.json',JSON.stringify(report,null,2)+'\n')
