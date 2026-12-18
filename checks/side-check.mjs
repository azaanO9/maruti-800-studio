// Run in the project directory with node side-check.mjs. SRC may point
// at another integration build. Probes check the as-rendered model in mm.
import {PerspectiveCamera, Raycaster, Vector2} from 'three'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
const {car,joints}=await import(pathToFileURL(path.resolve(process.env.SRC||'model.mjs')))
car.updateMatrixWorld(true)
function probe(id,pose,points,unexpected) {
  const [x,y,z,X,Y,Z,f]=pose
  const camera=new PerspectiveCamera(f,1440/850,.01,10)
  camera.position.set(x,y,z)
  camera.lookAt(X,Y,Z)
  camera.updateMatrixWorld()
  const ray=new Raycaster()
  for (const [u,v] of points) {
    ray.setFromCamera(new Vector2(2*u/1440-1,1-2*v/850),camera)
    const contact=ray.intersectObject(car,true)[0]
    assert.ok(contact,id+' ray missed at '+[u,v])
    const hit=contact.object.name
    console.log(id,[u,v].join('/'),hit,contact.point.toArray().map(k=>Math.round(k*1000)).join('/'))
    assert.doesNotMatch(hit,unexpected)
  }
}
probe('Front wheelhouse',[-1.2,.33,1.69,-1.068,.374,.58,41],
  [[516,247],[892,327],[957,375],[1023,449],[397,427],[1042,573]],
  /Washer|Toe board|Wheel tub to toe|Cooling fin|Radiator lower saddle/)
probe('Rear wheelhouse',[.852,.42,1.673,1.07,.363,.58,42],
  [[710,238],[770,230],[861,230],[674,246],[712,244],[805,251]],
  /Rear insert|Rear backrest|Quarter inner|Damper cheek|Coil load/)
probe('Rear door lower hem',[1.67,.231,-1.39,1.08,.315,-.519,45],
  [[581,149],[772,123],[945,184],[985,211],[941,290]],
  /D post|Luggage well|Quarter inner|Door lower|Door card|Door return|Shut face/)
probe('Front pull',[.042,.854,1.082,.118,.757,.688,34],
  [[851,275],[846,259],[848,363],[849,399]],/Hinge/)
for (const id of ['L','R']) {
  const s=id==='L'?1:-1
  const front=joints['Front '+id],rear=joints['Rear '+id]
  for(const name of ['Mirror base','Mirror bezel','Mirror shell','Mirror rim','Mirror glass'])
    assert.ok(front.getObjectByName(name),name+' missing on '+id)
  for(const leaf of [front,rear])for(const name of ['Safety glass','Handle pocket','Pull','Rub strip'])
    assert.ok(leaf.getObjectByName(name),name+' missing on '+leaf.name)
  for(const [g,n] of [['Front','Front skin'],['Rear','Rear skin'],['Wing','Wing'],['Quarter','Quarter']]){
    const geo=car.getObjectByName(g+' '+id).getObjectByName(n).geometry
    const p=geo.attributes.position
    const {gridCols:w,gridRows:h}=geo.userData
    let minJac=Infinity, bad=0
    for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
      const a=i+w*j
      for(const [k,u,v] of [[a,1,w],[a+w+1,-1,-w]]) {
        const area=(p.getX(k+u)-p.getX(k))*(p.getY(k+v)-p.getY(k))
          -(p.getY(k+u)-p.getY(k))*(p.getX(k+v)-p.getX(k))
        minJac=Math.min(minJac,area)
        if(area<=0)bad++
      }
    }
    console.log(n,id,'minimum signed double area (mm^2)',minJac.toFixed(5),'reversed',bad)
    assert.equal(bad,0,n+' projected triangles have reversed orientation')
  }
}
