// Left rear filler pocket. Distances are millimetres relative to the
// rounded opening, with positive values outside the folded return.
export function lipDistance(x,y) {
  const a=Math.abs(x-1331.5)-54.5, b=Math.abs(y-754)-50
  return Math.hypot(Math.max(0,a),Math.max(0,b))+Math.min(0,Math.max(a,b))-21
}

export function fitFiller(ctx) {
  const {car,grid,box,cyl,path,roundUV,paint,seal,black,graphite,satin,steel,voids,width,smooth,seq,ring}=ctx
  const group=car.getObjectByName('Quarter L')
  const at=(x,y,d=0)=>[x,y,width(x,y)+d]
  const z=[0,0,1],axis=[1331.5,754]
  const outline=(u,v,t=0)=>[1256+t+(151-2*t)*u,683+t+(142-2*t)*v]
  const skin=(u,v)=>{
    const [x,y]=outline(...roundUV(u,v,18.9/146.8,18.9/137.8),2.1)
    const crown=Math.sin(Math.PI*u)*Math.sin(Math.PI*v)
    const roll=1.57*(1-smooth((-lipDistance(x,y)-2.1)/3.3))
    return at(x,y,-.27+.54*crown-roll)
  }
  grid(group,'Fuel door',paint,70,68,skin,z).geometry.userData.mm=1.06
  const perimeter = ring((u,v)=>outline(u,v,2.1),.133)
  const atRim=t=>{
    const n=(t%1)*perimeter.length,j=Math.floor(n)
    const p=perimeter[j],q=perimeter[(j+1)%perimeter.length]
    return [p[0]+(q[0]-p[0])*(n-j),p[1]+(q[1]-p[1])*(n-j)]
  }
  grid(group,'Fuel return flange',paint,200,10,(u,v)=>{
    const [x,y]=atRim(u)
    const bend=v*Math.PI*.5
    return at(x+(axis[0]-x)*(.013+.094*(1-Math.cos(bend))),
      y+(axis[1]-y)*(.013+.094*(1-Math.cos(bend))),-2.36-6.55*Math.sin(bend))
  },[-1,0,0]).geometry.userData.mm=.69
  path(group,'Filler aperture seal',seal,ring((u,v)=>outline(u,v,.35),.137,10,28)
    .map(([x,y])=>at(x,y,-5.4)),.98,true,true)
  const centre=[1325,751,width(1325,751)]
  const p=(x,y,d)=>[centre[0]+x,centre[1]+y,centre[2]+d]
  const disc=(label,m,r,from,to,r2=r,n=64)=>cyl(group,label,m,p(0,0,from),p(0,0,to),r,n,r2)
  disc('Filler cup seat',seal,48,-62,-56,45)
  disc('Filler neck flange',steel,43,-56,-53,42)
  disc('Filler neck',satin,32,-54,-41)
  disc('Filler cap gasket',seal,34,-43,-40,34)
  disc('Filler cap body',black,36.45,-41,-26,35.1)
  disc('Filler cap recess',graphite,31,-26,-25.2)
  disc('Filler cap crown',black,28,-25.2,-24,26)
  for(const r of [36.7,40]){
    path(group,'Filler bead',satin,seq(80,t=>p(r*Math.cos(2*Math.PI*t),r*Math.sin(2*Math.PI*t),-52.85)).slice(0,-1),.69,true)
  }
  for(let j=0;j<32;j++){
    const t=j*Math.PI/16,c=Math.cos(t),s=Math.sin(t)
    box(group,'Filler cap rib',graphite,p(35.28*c,35.28*s,-33.7),[2.82,2.65,11.8],1.2).rotation.z=t
    if(j%8===4){
      const v=p(39*c,39*s,0)
      cyl(group,'Filler retainer',satin,[v[0],v[1],v[2]-53],[v[0],v[1],v[2]-50.5],3.75,6)
    }
  }
  box(group,'Filler cap grip',black,p(0,0,-20.3),[65,14,16],5.5).rotation.z=-.51
  for(const t of [-1,1]){
    cyl(group,'Filler door stop',seal,at(1390,754+40*t,-58),at(1390,754+40*t,-2.4),5.65,24,3.25)
  }
  // Inner lid, lock pawl and a concealed return strap. The hinge is
  // mounted between the door skin and the flange of the filler cup.
  // Both reinforcements are pressed against the inner skin. A flat
  // plate here can break through the changing shoulder section.
  const plate=(name,x0,y0,w,h)=>{
    const o=grid(group,name,steel,24,22,(u,v)=>{
      const [a,b]=roundUV(u,v,.09,.09)
      return at(x0+w*(a-.5),y0+h*(b-.5),-1.36)
    },z)
    o.geometry.userData.mm=3.8
  }
  plate('Fuel lock backing',1373,776,31,33)
  cyl(group,'Fuel latch cylinder',satin,at(1373,776,-4),at(1373,776,-26),8.2,36)
  box(group,'Fuel lock pawl',steel,at(1381,776,-26),[21,6,4],1.1)
  plate('Fuel hinge web',1276,754,22,34)
  for(const h of [-10,10]){
    cyl(group,'Fuel hinge fastening',satin,at(1281,754+h,-8.1),at(1281,754+h,-4.7),3.82,6)
  }
}

// Concealed fixed pin and a bent hinge leaf. The leaf sweeps a circle
// through the pierced sidewall. Locate that slot in the final, warped
// panel, so that the lid can open without an exposed external hinge.
export function hangFiller({car,joints,group,grid,box,cyl,steel,satin,graphite}) {
  const panel=car.getObjectByName('Quarter L')
  const door=joints['Fuel flap']=group('Fuel flap',[1240,754,679])
  car.updateMatrixWorld(true)
  for(const o of panel.children.slice())if(/^Fuel /.test(o.name))door.attach(o)
  const wall=panel.getObjectByName('Quarter').geometry,p=wall.attributes.position
  const w=wall.userData.gridCols
  const R=31.1
  let slot
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(x<1258||x>1270||y<738||y>771||z>672)continue
    const a=Math.hypot(x-1240,z-679),b=Math.hypot(p.getX(i+1)-1240,p.getZ(i+1)-679)
    if(a<R && b>R){
      const column=i%w,j=Math.floor(i/w)
      if(!slot)slot={column,bottom:j,top:j}
      if(slot.column!==column)throw Error('Check hinge gate against the pocket')
      slot.top=j
    }
  }
  if(!slot||slot.top-slot.bottom<8)throw Error('Filler hinge gate missing')
  wall.userData.slot=slot

  const pivot=h=>[1240,754+h,679]
  for(const s of [-1,1]){
    cyl(panel,'Filler hinge lug',steel,pivot(12*s),pivot(22*s),3.82,26)
    box(panel,'Filler hinge seat',graphite,[1238,754+s*17,679],[14,12,6.25],1.78)
  }
  cyl(panel,'Filler hinge pin',satin,pivot(-23),pivot(23),1.66,24)
  cyl(door,'Fuel hinge barrel',steel,pivot(-11.5),pivot(11.5),3.56,28)
  const gooseneck=(ang,h,r=R)=>[1240+r*Math.cos(ang),754+h,679+r*Math.sin(ang)]
  const stock=(name,steps,where,normal)=>{
    const o=grid(door,name,satin,steps,8,(u,v)=>where(u,19.6*(v-.5)),normal)
    o.geometry.userData.mm=1.32
  }
  stock('Fuel hinge bend',50,(u,h)=>gooseneck(-2.29*(1-u),h),[0,0,-1])
  stock('Fuel hinge arm',16,(u,h)=>gooseneck(-2.29,h,2+u*(R-2)),[1,0,0])
  stock('Fuel hinge toe',8,(u,h)=>[1240+R,754+h,678.3+u*(4.79-.098*h)],[1,0,0])
}
