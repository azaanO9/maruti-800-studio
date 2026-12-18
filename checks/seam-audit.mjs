// Run with node seam-audit.mjs, or SRC=.../model.mjs in an integration tree.
// Sample the actual stamped outer rows in millimetres and ray-test the reveal.
import { Raycaster, Vector3, Triangle, Box3 } from 'three'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
const {car,joints}=await import(pathToFileURL(path.resolve(process.env.SRC||'model.mjs')))
car.updateMatrixWorld(true)
const point = (o,i) => new Vector3().fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld).multiplyScalar(1000)
const band=(a)=>[Math.min(...a),Math.max(...a)].map(x=>+x.toFixed(3))
const sweep=(moving,against,sign)=>{
  const cells = new Map()
  const hash = (x,y,z) => x*1000000+y*1000+z
  const b=x=>Math.floor(x/18)
  for(const o of against) {
    const vs=Array.from({length:o.geometry.attributes.position.count},(_,i)=>point(o,i))
    const idx=o.geometry.index.array
    for(let i=0;i<idx.length;i+=3) {
      const t=new Triangle(vs[idx[i]],vs[idx[i+1]],vs[idx[i+2]])
      const {min,max}=new Box3().setFromPoints([t.a,t.b,t.c]).expandByScalar(6)
      for(let x=b(min.x);x<=b(max.x);x++) for(let y=b(min.y);y<=b(max.y);y++)
      for(let z=b(min.z);z<=b(max.z);z++){
        const k=hash(x,y,z)
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(t)
      }
    }
  }
  const gaps=[]
  const contact=new Vector3()
  for(let r of [0,.004,.01,.03,.08,.2,.44,.79,1]){
    moving.parent.rotation.y=-1.06*r*sign
    moving.parent.updateMatrixWorld(true)
    let min=36
    for(let j=0;j<moving.geometry.attributes.position.count;j++){
      const p=point(moving,j)
      const tris=cells.get(hash(b(p.x),b(p.y),b(p.z)))
      if(tris)for(const tri of tris)min=Math.min(min,p.distanceToSquared(tri.closestPointToPoint(p,contact)))
    }
    gaps.push(+Math.sqrt(min).toFixed(3))
  }
  moving.parent.rotation.y=0; moving.parent.updateMatrixWorld(true)
  return gaps
}
let failures=[]
for(const sign of [+1,-1]) {
  const id=sign>0?'L':'R', ray=new Raycaster()
  const fixed=['Pillar','Cant rail','Opening seal upper return'].map(n=>car.children.find(o=>o.name===n&&sign*point(o,0).z>0&&point(o,0).x<0))
  const [post,rail,seal]=fixed
  const [front,rear]=['Front ','Rear '].map(n=>joints[n+id].getObjectByName('Window surround'))
  const all=[...fixed,front,rear]
  const line=(o,offset,n,step)=>Array.from({length:n},(_,i)=>point(o,offset+i*step))
  const {gridCols:c,gridRows:r}=post.geometry.userData
  const edges=[line(post,c-1,r,c),line(rail,0,rail.geometry.userData.gridCols,1)]
  let misses=0, clipping=0, total=0
  for(const [name,o,first,last,k,axis] of [
    ['A',front,127,191,0,'y'], ['Front',front,31,95,1,'x'], ['Rear',rear,31,95,1,'x']
  ]) {
    const gaps=[]
    for(let i=first;i<=last;i++) {
      const p=point(o,i), edge=edges[k]
      const j=edge.findIndex(e=>e[axis]>p[axis])
      if(j<=0)continue
      const q=edge[j-1].clone().lerp(edge[j],(p[axis]-edge[j-1][axis])/(edge[j][axis]-edge[j-1][axis]))
      const delta=k===0?p.x-q.x:q.y-p.y
      gaps.push(delta)
      for(const t of [.39,.5,.61,-.7,1.7]) {
        const w=q.clone().lerp(p,t)
        ray.set(new Vector3(w.x/1000,w.y/1000,sign), new Vector3(0,0,-sign))
        const contact=ray.intersectObjects(all,false)[0]
        total++
        if(t>0&&t<1&&contact?.object!==seal) {
          if(misses<10) console.log('miss',id,name,i,t,contact?.object.name)
          misses++
        } else if((t<0||t>1)&&contact?.object===seal) {
          if(clipping<3)console.log('clip',id,name,i,t)
          clipping++
        }
      }
    }
    console.log(id,name,'projected X or Y span mm',band(gaps))
    if(Math.min(...gaps)<3||Math.max(...gaps)>9)failures.push(id+' '+name+' projected span')
  }
  console.log(id,{total,misses,clipping})
  if(misses||clipping)failures.push(id+' seat')
  for(const o of [front,rear]) {
    const gaps=sweep(o,[post,rail],sign)
    console.log(o.parent.name,'header or post geometric spacing mm (cap at 6)',gaps.join(' '))
    if(Math.min(...gaps)<.3)failures.push(o.parent.name+' interference')
  }
}
assert.deepEqual(failures,[])