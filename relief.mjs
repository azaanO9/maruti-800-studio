import * as T from 'three'

// Rounded solid with optional extra rows between the fillets. Subdividing
// the centres lets the foam and tank follow the wheel wells. Keep the
// six face UV charts and smooth the normals across their split seams.
export function form(o, dimensions, radius, centres, deform, round = 5) {
  const steps = centres.map((n) => n + round * 2)
  const g = new T.BoxGeometry(2, 2, 2, ...steps)
  const {position, normal} = g.attributes
  const p = new T.Vector3(), n = new T.Vector3(), q = new T.Vector3()
  const base = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3()
  const t = new T.Vector3(), u = new T.Vector3()
  o.updateMatrix()
  const m = o.matrix, inv = m.clone().invert()
  const local = (input, output) => {
    output.copy(input).applyMatrix4(m)
    deform(output)
    return output.applyMatrix4(inv)
  }
  for(let i=0;i<position.count;i++){
    q.fromBufferAttribute(position, i)
    for(let j=0;j<3;j++){
      const cell = Math.round((q.getComponent(j) + 1) * steps[j] * 0.5) - round
      const c = Math.max(0, Math.min(centres[j], cell))
      base.setComponent(j,(2*c / centres[j] - 1) * (dimensions[j]*0.5-radius))
      n.setComponent(j,(cell - c)/round)
    }
    n.normalize()
    p.copy(base).addScaledVector(n,radius)
    local(p,q)
    position.setXYZ(i, q.x, q.y, q.z)
    // Transport tangent vectors in the local frame of the part.
    if(Math.abs(n.x)<0.75) t.set(1,0,0)
    else t.set(0,0,1)
    t.cross(n).normalize().multiplyScalar(0.01)
    u.crossVectors(n,t)
    local(a.copy(p).add(t), a)
    local(b.copy(p).add(u), b)
    n.crossVectors(a.sub(q),b.sub(q)).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  o.geometry.dispose()
  o.geometry=g
}

const ease=(v)=> v<=0 ? 0 : v>=1 ? 1 : v*v*(3-2*v)

// Use the same envelope on the insert and its welts. The tub and its
// raised beads occupy the space below the rear shoulder of the cushion.
export function easeBackrest(p) {
  p.z *= 0.64 + 0.36*ease((p.y-659)/112)
}

export function seatRelief(car){
  for(const o of car.children){
    if(!o.isMesh)continue
    if(o.name==='Rear backrest') {
      o.scale.set(1,1,1)
      form(o,[159,543,1060],67,[3,36,10],easeBackrest,7)
    } else if(o.name==='Rear insert'){
      o.position.z=Math.sign(o.position.z)*275
      form(o,[32,434,386],14,[1,36,8],easeBackrest)
    } else if(o.name==='Rear stripe'){
      o.position.z-=Math.sign(o.position.z)*35
      form(o,[2,389,3],0.53,[1,30,1],easeBackrest,1)
    }
  }
}

export function tankRelief(car) {
  const tank=car.getObjectByName('Washer bottle')
  if(!tank)return
  form(tank,[108,149,85],20,[16,10,4],p=>{
    // Raised heel against the strut tower. Retain the filler seating plane.
    p.y += (0.06+0.52*ease((p.x+1374)/132))*Math.max(0,698.5-p.y)
  })
  const pump=car.getObjectByName('Washer pump')
  if(pump)pump.position.y+=64
  const line=car.getObjectByName('Washer pipe')
  if(line) {
    const g=line.geometry, p=g.attributes.position
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i)+line.position.x
      const y=p.getY(i)+line.position.y
      const lift=64+10*ease((x+1220)/105)
      p.setY(i,p.getY(i)+lift*ease((-939-x)/107)*ease((762-y)/104))
    }
    g.computeVertexNormals()
  }
}
