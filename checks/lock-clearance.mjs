// Sampled liner vertices against a conservative nominal section of this
// model's 145/70 R12 tyre. This is an approximation, not a contact solver.
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
const {car}=await import(pathToFileURL(path.resolve(process.env.SRC||'model.mjs')))
import {Vector3} from 'three'
car.updateMatrixWorld(true)
const p=new Vector3()
function distance(r,z){
 const profile=[[135,57],[150,57],[165,66],[198,74],[224,73],[243,69],[252,62],[257,54],[260,36],[260,0]]
 let min=Infinity,inside=false
 for(let i=1;i<profile.length;i++){
  let [a,b]=profile[i-1],[c,d]=profile[i],dx=c-a,dy=d-b
  const t=Math.max(0,Math.min(1,((r-a)*dx+(z-b)*dy)/(dx*dx+dy*dy)))
  min=Math.min(min,(r-a-dx*t)**2+(z-b-dy*t)**2)
  if(z<=b&&z>d&&r<=(a+(z-b)*dx/dy))inside=true
 }
 return (inside?-1:1)*Math.sqrt(min)
}
const summary=[]
for (const side of [-1,1]) {
const front = side===1?'FL':'FR'
const f=car.getObjectByName('Wheelhouse '+front)
for(let d of [-32.5,-20,0,20,32.5]){
 let angle=Math.atan(Math.tan(d*Math.PI/180)/(1-side*.6075*Math.tan(d*Math.PI/180)/2.175))
 for(let y of [0,55,85]){
  let results={}
  for(let o of f.children){
   if(!o.isMesh|| !/(Wheel tub|Inner arch|Lower liner return|Tub crimp|Mud flap|Splash shield lip)/.test(o.name)) continue
   const a=o.geometry.attributes.position
   let best={dist:10000}
   for(let i=0;i<a.count;i++){
    p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).multiplyScalar(1000)
    let x=p.x+1090,z=p.z-side*607.5
    const r=Math.hypot(x*Math.cos(angle)-z*Math.sin(angle),p.y-260-y)
    let m=x*Math.sin(angle)+z*Math.cos(angle)
    const dist=distance(r,Math.abs(m))
    if(dist<best.dist)best={dist,pt:p.toArray().map(Math.round).join('/')}
   }
   results[o.name]=best
  }
  const [part,point] = Object.entries(results).sort((a,b)=>a[1].dist-b[1].dist)[0]
  assert.ok(point.dist>0, front+' intrusion at '+point.pt)
  summary.push({front,steer:d,travel:y,innerMM:+results['Inner arch'].dist.toFixed(2),
    minMM:+point.dist.toFixed(2),closest:part,mm:point.pt})
 }
}
}
console.table(summary)
console.log('Minimum sampled gaps, inner / all (mm)',
  Math.min(...summary.map(r=>r.innerMM)), Math.min(...summary.map(r=>r.minMM)))
