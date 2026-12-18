import { Raycaster,Vector3,Box3 } from 'three'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
const {car}=await import(pathToFileURL(path.resolve(process.env.SRC||'model.mjs')))
car.updateMatrixWorld(true)
for(let s of [-1,1]) {
 const targets=[]
 car.traverse(o=>{
  if(!o.isMesh|| !['Wheel tub to toe panel','Wheel tub','Inner arch','Lower liner return','Rocker end return','Wing','Mud flap'].includes(o.name))return
  const p=new Box3().setFromObject(o,true).getCenter(new Vector3())
  if(p.z*s>0 && p.x<0)targets.push(o)
 })
 const ray=new Raycaster()
 let count=0,exposed=[]
 for(let x=-890;x<=-746;x+=4)for(let y=224;y<372;y+=4) {
  ray.set(new Vector3(x/1000,y/1000,s),new Vector3(0,0,-s))
  const results=ray.intersectObjects(targets,false)
  if(!results.some(h=>h.object.name==='Wheel tub to toe panel'))continue
  ++count
  if(results[0].object.name==='Wheel tub to toe panel')exposed.push([x,y,Math.round(results[0].point.z*1000)])
 }
 console.log('toe tub '+s,count,'rays hit,',exposed.length,'bare metal in arch,',exposed.slice(0,8))
 if(exposed.length)process.exitCode=1
}