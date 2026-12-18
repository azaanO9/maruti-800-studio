// Maruti 800 five-speed bonnet, inner skin. Dimensions below are in the
// developed sheet. The same bonnet() surface locates the outer skin, hem,
// latch seat, hinge lands, and washer-feed holes before the final shell fit.
import * as T from 'three'
const D=624, Z=560, NX=208, NZ=376
export const bonnetRows=[NX,NZ]
const {abs, max, min, hypot, sin, PI}=Math
const band=d=>192+.463*d
const clamp=x=>min(1,max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const fillet=(a,b,r)=>hypot(max(0,a+r),max(0,b+r))+min(0,max(a,b)+r)-r
const relief=(d,z)=>{
  const side=band(d)
  const top=max(57-d,d-315), lower=max(362-d,d-501)
  const near=max(23-z,.907*(z-side)+25)
  const far=max(z-506,.907*(side-z)+25)
  return min(fillet(top,near,31),fillet(lower,near,27),
    fillet(top,far,29),fillet(lower,far,23))
}
const row=(v,start,pitch,n)=>v-start-pitch*min(n-1,max(0,Math.round((v-start)/pitch)))
function opening(d,z){
  z=abs(z)
  const cell=relief(d,z)
  // Flanged openings follow the two diagonals; the smaller passages at
  // the scuttle end carry the feed tube and its push-in nylon retainers.
  if (cell < 0) return cell
  const offset=z-band(d)
  const along=d+.3816*offset
  const diagonal=hypot(max(0,abs(row(along,103,108,5))*1.102-22),offset*.907)-7.45
  const outside=hypot(max(0,abs(row(d,121,104,4))-24),z-534)-7.55
  const aft=hypot(d-542,max(0,abs(row(z,48,86,5))-22))-7.2
  const forward=hypot(d-28,max(0,abs(row(z,152,111,4))-22))-7.64
  const service=hypot(d-543,z-477)-13.4
  const pin=hypot(d-27.5,z-78)-9.6
  return min(cell,diagonal,outside,aft,forward,service,pin)
}

// Retain an all-quad patch around each hole. The initial grid locates
// the cut, then the rim nodes are projected onto the die profile. A
// narrow band of relaxed quads carries the turn into the surrounding web.
function blank(){
  const w=NX+1, n=w*(NZ+1), X=new Float64Array(n),Y=X.slice()
  const valid=new Uint8Array(NX*NZ), used=new Uint8Array(n)
  const id=(i,j)=>i+j*w
  for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){
    const k=id(i,j)
    X[k]=i/NX*D
    Y[k]=(2*j/NZ-1)*Z
    if(i<NX&&j<NZ) valid[i+j*NX]=opening(X[k]+D/NX*.5,Y[k]+Z/NZ)>=0
  }
  const boundary=new Map(), indices=[]
  const edge=(a,b)=>{
    if(boundary.has(a)) throw Error('Touching bonnet apertures at '+[X[a],Y[a]])
    boundary.set(a,b)
  }
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
    const k=i+j*NX
    if(!valid[k])continue
    const a=id(i,j),b=a+1,c=b+w,d=a+w
    indices.push(a,b,c,a,c,d)
    used[a]=used[b]=used[c]=used[d]=1
    if(j===0||!valid[k-NX])edge(a,b)
    if(i===NX-1||!valid[k+1])edge(b,c)
    if(j===NZ-1||!valid[k+NX])edge(c,d)
    if(i===0||!valid[k-1])edge(d,a)
  }
  const loops=[],pinned=new Uint8Array(n)
  while(boundary.size){
    const a=boundary.keys().next().value, loop=[]
    let k=a
    do {
      loop.push(k)
      pinned[k]=1
      const next=boundary.get(k)
      if(next===undefined)throw Error('Open junction in bonnet pressing')
      boundary.delete(k)
      k=next
    }while(k!==a)
    loops.push(loop)
  }
  const t=X.slice(),s=Y.slice()
  for(let pass=0;pass<12;pass++){
    for(let r=1;r<loops.length;r++){
      const L=loops[r],n=L.length
      for(let j=0;j<n;j++){
        const a=L[(j+n-1)%n], k=L[j], b=L[(j+1)%n]
        let x=.53*X[k]+.235*(X[a]+X[b]), y=.53*Y[k]+.235*(Y[a]+Y[b])
        const d=opening(x,y)
        let u=opening(x+.01,y)-opening(x-.01,y),v=opening(x,y+.01)-opening(x,y-.01)
        const l=max(1e-12,hypot(u,v))
        t[k]=x-u*d/l
        s[k]=y-v*d/l
      }
    }
    for(let j=1;j<NZ;j++)for(let i=1;i<NX;i++){
      const k=id(i,j)
      if(!used[k]||pinned[k])continue
      t[k]=.25*(X[k-1]+X[k+1]+X[k-w]+X[k+w])
      s[k]=.25*(Y[k-1]+Y[k+1]+Y[k-w]+Y[k+w])
    }
    X.set(t); Y.set(s)
  }
  // Three nodes at an inside turn can become collinear once fitted to
  // the cutting die. Keep both triangulations of the quad convex so the
  // surface also imports correctly into applications that retessellate.
  const turns=[]
  for(let i=0;i<indices.length;i+=6){
    const ids=[indices[i],indices[i+1],indices[i+2],indices[i+5]]
    if(ids.some(k=>pinned[k]))turns.push(ids)
  }
  for(let pass=0;pass<24;pass++){
    let done=true
    for(const q of turns)for(let i=0;i<4;i++){
      const a=q[(i+3)%4],b=q[i],c=q[(i+1)%4]
      const dx=X[c]-X[a],dy=Y[c]-Y[a]
      const area=dy*(X[b]-X[a])-dx*(Y[b]-Y[a])
      if(area>.56)continue
      const f=(.61-area)/(dx*dx+dy*dy)
      X[b]+=dy*f
      Y[b]-=dx*f
      done=false
    }
    if(done)break
  }
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j],b=indices[j+1],c=indices[j+2]
    const area=(X[b]-X[a])*(Y[c]-Y[a])-(Y[b]-Y[a])*(X[c]-X[a])
    if(area<.001)throw Error('Folded bonnet pressing at '+[X[a],Y[a],area])
  }
  const map=new Uint32Array(n),uv=[]
  for(let i=0;i<n;i++)if(used[i]){
    map[i]=uv.length/2
    uv.push(X[i]/D,Y[i]/(2*Z)+.5)
  }
  return {uv,indices:indices.map(i=>map[i]),loops:loops.map(loop=>loop.map(i=>map[i]))}
}
export function pressBonnet({hood,paint,bonnet,add}){
  const {uv,indices,loops}=blank(),p=[]
  for(let i=0;i<uv.length;i+=2){
    const u=uv[i],v=uv[i+1],d=D*u,z=abs(2*v-1)*Z
    const q=bonnet(.046+.94*u,.016+.968*v)
    const depth=12+7*sin(PI*v)
    const angle=min(1,max(0,relief(d,z)/16))
    const rolled=smooth(angle)
    // The short flange behind the cut edge returns towards the back
    // of the skin, leaving a bedding gap for adhesive.
    const edge=min(d,D-d,Z-z)
    const bead=smooth((18-abs(z-band(d)))/8)*smooth(edge/16)
    const base=depth+bead*2.6+smooth((8-abs(d-536))/5)*.85
    q[1]-=2.88+(base-2.88)*rolled
    p.push(...q)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  // A compacted lattice has no orphan vertices inside the cut-outs.
  Object.assign(g.userData,{quad:true,
    trimLoops:loops,trimSize:[D,2*Z],outerIndices:indices.length,apertures:loops.length-1})
  add(hood,'Inner pressing',g,paint)
}
// Light loss between the back of the outer skin and the pierced web.
// The eight wide openings admit much more light than the small slots.
export function bonnetCavity(u,v) {
  const d=D*(u-.046)/.94,z=Z*abs(2*((v-.016)/.968)-1)
  const cover=smooth(min(d,D-d,Z-z)/12)
  return cover*(.08+.29*smooth((relief(d,z)+19)/24)+.56*smooth((relief(d,z)-4)/11))
}

// Driver's side support beside the swan-neck hinge (manual 6-7).
// The upper pin travels with the lid. The stationary ferrule is carried by
// a small shelf on the inner wing. There is only one rigid length of stock.
const pin=[-984,856,-471], receiver=[-1050,801,-471], folded=.204
const vec=p=>new T.Vector3(...p)
export function stayMotion(hinge) {
  const up=vec(pin).sub(hinge.position)
  const high=up.clone().applyAxisAngle(new T.Vector3(0,0,1),-1.12).add(hinge.position)
  const delta=high.clone().sub(vec(receiver))
  return {pin,receiver,folded,lock:Math.atan2(delta.y,delta.x)-folded+1.12,
    length:delta.length(),socket:up.toArray(),bearing:delta.normalize().toArray()}
}
export function poseBonnetStay(J) {
  const arm=J['Bonnet stay'],hood=J.Bonnet
  const {socket,lock}=arm.userData
  arm.position.fromArray(socket).applyQuaternion(hood.quaternion).add(hood.position)
  const t=-hood.rotation.z/1.12
  arm.rotation.z=hood.rotation.z+lock*smooth((t-.58)/.42)
}
export function buildBonnetStay(ctx) {
  const {car,hood,joints,group,box,cyl,path,grid,steel,satin,graphite,seal}=ctx
  const arm=joints['Bonnet stay']=group('Bonnet stay',pin)
  const data=arm.userData=stayMotion(hood)
  const {length:L,bearing}=data
  const p=(x,h=0,z=0)=>[pin[0]-x*Math.cos(folded)+h*sin(folded),
    pin[1]-x*sin(folded)-h*Math.cos(folded),pin[2]+z]
  const at=(x,z=0)=>vec(receiver).addScaledVector(vec(bearing),x).add(new T.Vector3(0,0,z)).toArray()
  const cheek=box(hood,'Stay pivot cheek',steel,[-985,863,-479.8],[22,22,4.4],2)
  cheek.rotation.z=.16
  box(hood,'Stay pivot flange',satin,[-985,872,-486],[25,4,17],1.8).rotation.z=.16
  cyl(hood,'Stay shoulder rivet',steel,p(0,0,-12),p(0,0,6.4),3.3,24)
  cyl(hood,'Stay keeper',graphite,p(0,0,5.1),p(0,0,6.7),6.05,24)
  cyl(hood,'Stay rivet head',satin,p(0,0,6.4),p(0,0,8.7),4.5,24,3.7)
  const eye=grid(arm,'Stay rotating eye',steel,36,8,(u,v)=>{
    const a=2*PI*u
    return p(6.72*Math.cos(a),6.72*sin(a),v*8-4)
  },[1,0,0])
  eye.geometry.userData.mm=3
  cyl(arm,'Stay swage',steel,p(4),p(17),4,24,2.9)
  cyl(arm,'Stay shaft',satin,p(16.9),p(L),2.93,20)
  cyl(arm,'Stay rounded tip',steel,p(L-.6),p(L+1),2.93,20,1.9)
  cyl(arm,'Stay hand grip',graphite,p(L*.56),p(L*.56+40),4.47,28)
  for(let j=0;j<=6;j++)cyl(arm,'Stay grip rib',seal,p(L*.56+3+5.5*j),p(L*.56+4.4+5.5*j),4.84,20)
  // Nylon retainer facing the cabin. The two tangs open towards the
  // downward swing of the shaft.
  const k=L*.77
  const [cx,cy,cz]=p(k)
  box(hood,'Stay retainer stem',graphite,[cx,cy+11,cz],[11,12.7,14],2.6).rotation.z=.204
  for(const s of [-1,1])
    path(hood,'Stay retainer clip',graphite,[p(k,-9,4.4*s),p(k,-3,5.5*s),
      p(k,3,5.4*s),p(k,5,4.9*s)],1.66,false,true)
  const mount=car.getObjectByName('BIW • Front structure')
  box(mount,'Bonnet support foot',satin,[-1051,792,-533],[33,42,5],2.4).rotation.z=.18
  box(mount,'Bonnet support shelf',satin,[-1051,796.8,-505],[32,4,54],1.9).rotation.z=.18
  for(const x of [-1063,-1039]){
    const web=grid(mount,'Bonnet support gusset',steel,18,9,(u,v)=>
      [x,769+u*24+v*(26-22.7*u)+.17*(x+1051),-532+u*53],[1,0,0])
    web.geometry.userData.mm=2.1
  }
  const seat=(z)=>[receiver[0]+10.46*bearing[1],receiver[1]-10.46*bearing[0],receiver[2]+z]
  cyl(mount,'Bonnet support boss',steel,seat(-13),seat(0),4.7,28,4.07)
  cyl(mount,'Bonnet support seat',seal,at(-13.1),at(-11.35),6.32,28,5.9)
  // The open side lets the tip approach tangentially before seating.
  const guide=grid(mount,'Bonnet support ferrule',graphite,40,10,(u,v)=>{
    const a=3.21*(u-.5), p=at(-12+23*v),r=7.41+.6*smooth((v-.75)/.25)
    return [p[0]+bearing[1]*r*Math.cos(a),p[1]-bearing[0]*r*Math.cos(a),p[2]+r*sin(a)]
  },[1,-1,0])
  guide.geometry.userData.mm=2.47
}

// The two washer outlets are plumbed on the moving inner skin. Feed
// through the hinge axis so the feed and moving hose never drift apart.
export function washerBranches(ctx) {
  const {hood,car,cyl,box,path,graphite,seal,satin}=ctx
  const y=(x,z)=>889+(x+989)*.145-.000046*z*z
  const tee=[-990,874,263]
  const anchors=hood.children.filter(o=>o.name==='Washer seat')
  for(const o of anchors){
    const world=o.position.clone().add(hood.position)
    const x=world.x,z=world.z
    const root=[x,world.y-1.42,z], port=[x,world.y-11,z]
    cyl(hood,'Washer union',seal,root,port,5.15,26,3.81)
    path(hood,'Washer branch',graphite,[port,[x+8,port[1]-3,z],[x+42,y(x+42,z)-13,z],
      [-1014,y(-1014,z)-14,z],[-990,874,z]],2.36,false,true)
  }
  const points=[]
  for(let j=0;j<=14;j++){
    const z=263*(1-j/7)
    points.push([-990+1.13*sin(j*.94),y(-990,z)-12,z])
  }
  path(hood,'Washer crossover',graphite,points,2.32,false,true)
  for(const z of [-176,0,176]){
    const h=y(-990,z)
    cyl(hood,'Washer hose snap',seal,[-990,h,z],[-990,h-12,z],3.95,20)
    box(hood,'Washer hose saddle',graphite,[-990,h-13,z],[8.7,4.5,6.1],1.9)
  }
  cyl(hood,'Washer tee',satin,[-990,874,253],[-990,874,274],4.3,24)
  path(hood,'Washer hinge feed',graphite,[tee,[-979,871,355],[-966,865,433],[-946,865,451],
    [-909,821,454],[-871,823,457],[-841,853,459],[-841,889,459],[-841,894,467]],2.49,false,true)
  cyl(car,'Washer coupling',graphite,[-841,894,465],[-841,894,480],4.9,26)
}
