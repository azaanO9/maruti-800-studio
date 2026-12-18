// Sweep all moving surfaces across the pressed cup, including the thickness
// of its lanced slot. Samples use the actual indexed, fitted meshes in mm.
import * as T from 'three'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {car,joints} from '../model.mjs'
const pivot=joints['Fuel flap'], cup=car.getObjectByName('Quarter L').getObjectByName('Quarter')
car.updateMatrixWorld(true)
const mm = new T.Matrix4().makeScale(1000,1000,1000)
const point = new T.Vector3(), near = point.clone(), A=point.clone(), B=point.clone()
const band=4, side=7
const key=(x,y,z)=>x*1e6+y*1e3+z
const bin=x=>Math.floor(x/side)
const bins=new Map()
const area=new T.Box3(new T.Vector3(1190,675,621),new T.Vector3(1425,835,713))
const wp=mm.clone().multiply(cup.matrixWorld)
const pp=cup.geometry.attributes.position, ii=cup.geometry.index.array
for(let i=0;i<ii.length;i+=3){
  const t=new T.Triangle()
  for(const [j,p] of [t.a,t.b,t.c].entries())p.fromBufferAttribute(pp,ii[i+j]).applyMatrix4(wp)
  const box=new T.Box3().setFromPoints([t.a,t.b,t.c]).expandByScalar(band)
  if(!box.intersectsBox(area))continue
  const {min,max}=box
  for(let x=bin(min.x); x<=bin(max.x); x++)
    for(let y=bin(min.y); y<=bin(max.y); y++)
      for(let z=bin(min.z); z<=bin(max.z); z++){
        const id=key(x,y,z)
        if(!bins.has(id))bins.set(id,[])
        bins.get(id).push(t)
      }
}
const ray=new T.Ray(), poses=51
const stats=new Map()
for(let step=0;step<poses;step++){
  pivot.rotation.y=-1.23*step/(poses-1)
  pivot.updateMatrixWorld(true)
  for(const o of pivot.children) {
    if(!o.isMesh)continue
    const m=mm.clone().multiply(o.matrixWorld)
    const p=o.geometry.attributes.position, index=o.geometry.index?.array
    let stat=stats.get(o.name)
    if(!stat){
      stat={part:o.name,minimumMM:band,step:0,intersections:0}
      stats.set(o.name,stat)
    }
    for(let j=0;j<p.count;j++){
      point.fromBufferAttribute(p,j).applyMatrix4(m)
      const bucket=bins.get(key(bin(point.x),bin(point.y),bin(point.z)))
      if(!bucket)continue
      for(const t of bucket){
        t.closestPointToPoint(point,near)
        const gap=point.distanceToSquared(near)
        if(gap>=stat.minimumMM**2)continue
        stat.minimumMM=Math.sqrt(gap)
        stat.step=step
        stat.point=point.toArray().map(x=>+x.toFixed(3))
      }
    }
    if(!/^Fuel hinge (bend|arm|toe)$/.test(o.name))continue
    for(let i=0;i<index.length;i+=3)for(let k=0;k<3;k++){
      A.fromBufferAttribute(p,index[i+k]).applyMatrix4(m)
      B.fromBufferAttribute(p,index[i+(k+1)%3]).applyMatrix4(m)
      ray.origin.copy(A)
      ray.direction.subVectors(B,A)
      const length=ray.direction.length()
      assert(length<band)
      ray.direction.normalize()
      const bucket=bins.get(key(bin(A.x),bin(A.y),bin(A.z)))
      if(!bucket)continue
      for(const t of bucket)if(ray.intersectTriangle(t.a,t.b,t.c,false,near)&&near.distanceTo(A)<length)
        stat.intersections++
    }
  }
}
const rows=[...stats.values()]
for(const r of rows)r.minimumMM=+r.minimumMM.toFixed(3)
console.log(rows)
fs.writeFileSync('checks/filler-fit.json',JSON.stringify({poses,band,method:
  'Moving vertices to cup triangles. Distances capped at the search band. Link edges also checked for intersections with the slot wall.',rows},null,2)+'\n')
for(const r of rows) {
  assert.equal(r.intersections,0,r.part+' crosses the hinge slot')
  assert(r.minimumMM>.12,r.part+' has insufficient clearance')
}
