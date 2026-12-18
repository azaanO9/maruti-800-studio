import {Vector3} from 'three'
// The front glass, painted reveal and rubber channel share the same
// continuous surface. Independent horizontal and vertical radii keep
// the corners round in millimetres on a raked, tapering aperture.
export function windscreen({ car, grid, wind, path, paint, glass, seal, graphite, front }) {
  const {sin,cos,PI,abs,max,sign,hypot}=Math
  const mix=(a,b,t)=>a+(b-a)*t
  const arc=16, side=76, length=4*(arc+side)
  const boundary=(u,rx,ry)=>{
    const s=u===1?0:u*4, k=Math.floor(s), i=(s-k)*(arc+side)
    const cx = k===0||k===3 ? 1-rx:rx, cy = k<2?1-ry:ry
    if(i<=arc){
      const a=(k+i/arc)*PI/2
      return [cx+rx*cos(a),cy+ry*sin(a)]
    }
    const t=(i-arc)/side
    switch(k) {
      case 0: return [mix(1-rx,rx,t),1]
      case 1: return [0,mix(1-ry,ry,t)]
      case 2: return [mix(rx,1-rx,t),0]
      default:return [1,mix(ry,1-ry,t)]
    }
  }
  const padX=.034, padY=.044, rx=.042, ry=.072
  const inner=(u,v)=>wind(mix(padX,1-padX,u),mix(padY,1-padY,v))
  const edge=(u)=>inner(...boundary(u,rx,ry))
  // The reveal rolls gently into the weatherstrip. Leave the final
  // part of the crown tangent to the roof at the common station.
  grid(car,'Window surround',paint,length,16,(u,v)=>{
    const [a,b]=boundary(u,.0023,.0038),[c,d]=boundary(u,rx,ry)
    const p=wind(mix(a,mix(padX,1-padX,c),v),mix(b,mix(padY,1-padY,d),v))
    const curl=sin(PI*v)**2*(1.9-.86*b)
    p[0]-=curl
    p[1]+=.55*curl
    return p
  }, front)
  const ring=Array.from({length},(_,i)=>edge(i/length))
  // The return bead sits proud of the main bulb. A second, smaller lip
  // inside the passenger compartment holds the inner edge of the glass.
  path(car,'Weatherstrip',seal,ring,7.95,true)
  path(car,'Rubber bead',graphite,ring.map(([x,y,z])=>[x-5.03,y+5.3,z]),2.25,true)
  path(car,'Weatherstrip return',seal,ring.map(([x,y,z])=>[x+5.5,y-4.6,z]),3.5,true)
  const glassPanel=grid(car,'Safety glass',glass,104,64,(u,v)=>{
    const a=u-.5,b=v-.5
    const x=max(0,(abs(a)-.5+rx)/rx), y=max(0,(abs(b)-.5+ry)/ry)
    if(x*y>0){
      const amt=1-max(x,y)/hypot(x,y)
      u-=sign(a)*amt*x*rx
      v-=sign(b)*amt*y*ry
    }
    const p=inner(u,v)
    p[0]+=1.8
    p[1]-=1.6
    return p
  },front)
  glassPanel.geometry.userData.mm=4.55
}

// Four matching edges form a Coons patch between the scuttle, A post,
// wing and fender crown. Derive the flanks from the finished stampings,
// including their actual creases, instead of bridging with a plane.
export function formCowlCorners(ctx){
  const {car,cowlEdge,grid,paint,up,mix,L}=ctx
  const joins=[]
  const sample=(g,k)=>new Vector3().fromBufferAttribute(g.attributes.position,k).toArray()
  for(const s of [-1,1]){
    const wing=car.getObjectByName('Wing '+(s===1?'L':'R'))
    const top=wing.getObjectByName('Wing')
    const crown=wing.getObjectByName('Fender crown')
    const post=car.children.find(o=>o.name==='Pillar'&&o.geometry.attributes.position.getX(0)<0&&o.geometry.attributes.position.getZ(0)*s>0)
    const geom=crown.geometry,{gridRows:h,gridCols:w}=geom.userData
    const edge=(i)=>sample(geom,(i+1)*w-1)
    const end=(i)=>sample(post.geometry,i)
    const first=edge(h-1),last=end(h-1)
    const body=top.geometry,{gridCols:cols,gridRows:rows}=body.userData
    let start=cols*(rows-1)
    while(body.attributes.position.getX(start+1)<first[0]) start++
    const line=(u)=>{
      const x=L(first[0],last[0],u)
      let k=start
      while(k+2<cols*rows&&body.attributes.position.getX(k+1)<x) k++
      const a=sample(body,k),b=sample(body,k+1)
      return mix(a,b,(x-a[0])/(b[0]-a[0]))
    }
    const patch=grid(car,'Cowl corner',paint,54,h-1,(u,v)=>{
      const i=Math.round(v*(h-1))
      const a=mix(cowlEdge(s,u),line(u),v)
      const f=edge(i),b=end(i)
      const c=mix(edge(0),first,v),d=mix(end(0),last,v)
      return a.map((n,k)=>n+L(f[k]-c[k],b[k]-d[k],u))
    },up)
    patch.geometry.userData.mm=.9
    const rail=car.children.find(o=>o.name==='Cant rail' && o.geometry.attributes.position.getZ(0)*s>0)
    joins.push({patch,crown,post,rail})
  }
  return joins
}
export function blendCowlCorners(joins, flush){
  for(const {patch,crown,post,rail} of joins){
    const [pWidth,fWidth,aWidth,rWidth]=[patch,crown,post,rail].map(o=>o.geometry.userData.gridCols)
    const last=aWidth*(post.geometry.userData.gridRows-1)
    const match=(a,b,i,j,di,dj)=>{
      const A=a.geometry.attributes.normal,B=b.geometry.attributes.normal
      const v=new Vector3().fromBufferAttribute(A,i),w=new Vector3().fromBufferAttribute(B,j)
      if(v.dot(w)<-.2)return
      const n=v.add(w).normalize()
      for(let k=0;k<=4;k++){
        const r=(1-k/5)**2
        const blend=(attr,index)=>{
          const q=w.fromBufferAttribute(attr,index).lerp(n,r).normalize()
          attr.setXYZ(index,q.x,q.y,q.z)
        }
        blend(A,i+k*di)
        blend(B,j+k*dj)
      }
    }
    for(let k=0;k<aWidth;k++){
      match(crown,patch,(k+1)*fWidth-1,k*pWidth,-1,1)
      match(patch,post,(k+1)*pWidth-1,k,-1,aWidth)
      match(post,rail,last+k,(aWidth-1-k)*rWidth,-aWidth,1)
    }
    flush(crown,(id,cols)=>id%cols===cols-1)
    flush(patch,(id,cols)=>id%cols===0||id%cols===cols-1)
    flush(post,(id,cols)=>id<cols||id>=last)
    flush(rail,(id,cols)=>id%cols===0)
  }
}

// One rolled rain channel from the toe of the A pillar to the rear
// corner. Bending the section through the tangent intersection avoids
// the exposed flat ends of separate windscreen and roof strips.
export function rainGutter({car,path,paint,wind,roof,mix,smooth},s) {
  const edge=(s+1)/2
  const pts=[]
  for(let k=0;k<160;k++){
    const t=.966*k/160
    const p=wind(edge,t)
    const toe=1-smooth(t/.065)
    p[0]+=4.1*toe
    p[1]-=7.8*toe
    p[2]-=s*3.1*toe
    pts.push(p)
  }
  const a=wind(edge,.966),b=roof(0,edge),c=roof(.021,edge)
  for(let k=0;k<20;k++) {
    const t=k/20
    pts.push(mix(mix(a,b,t),mix(b,c,t),t))
  }
  for(let k=0;k<=240;k++){
    const t=.021+.977*k/240
    const p=roof(t,edge)
    const tail=smooth((t-.976)/.022)
    p[1]-=7.5*tail
    p[2]-=5*tail*s
    pts.push(p)
  }
  const channel=path(car,'Rain channel',paint,pts,7)
  const g=channel.geometry
  const {path:rail,tubularSegments:nt,radialSegments:ns}=g.parameters
  const {position,normal}=g.attributes
  const v=new Vector3()
  for(let i=0;i<=nt;i++){
    const t=i/nt, center=rail.getPointAt(t)
    const scale=.78+.21*smooth((t-.30)/.073)
    const end=.37+.63*smooth(Math.min(t,1-t)/.018)
    for(let j=0;j<=ns;j++){
      const k=i*(ns+1)+j
      v.fromBufferAttribute(normal,k).multiplyScalar(7*scale*end).add(center)
      position.setXYZ(k,v.x,v.y,v.z)
    }
  }
}
