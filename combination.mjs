// M800 Type 3 rear combination units. The coordinate charts describe the
// fitted lens. z is distance from the centreline *after* transverse fitting.
// See engineering/LAMPS.md for the sources and limits of this reconstruction.
import { FrontSide } from 'three'

const { min, max, sin, cos, PI, abs, hypot, sqrt, asin } = Math
const tau = 2 * PI
const start = 538, height = 390 * .628
const centre = 606, level = 663, radius = 43.25
const stopZ = 602, stopY = 739
const revZ = 550, revY = 611
const smax = (a,b,r) => max(a,b)+max(0,r-abs(a-b))**2/(4*r)
const keep = (o,layer='glass',stock=0) => {
  o.userData.lampLayer=layer
  if(stock)o.geometry.userData.mm=stock
  return o
}

export function combinationUnits(ctx, tools) {
  const {car, group, mat, box, cyl, grid, path, roundUV, ring, seq, L,
    smooth, tailLamp, shellInset, rear, up, seal, black, graphite, red, signal,
    satin, steel, chrome, voids} = ctx
  const {casing,connector,tab,reflector,bulb} = tools
  const ruby = mat('Ruby acrylic', 0xa0060e,.161,.13,.49)
  const lacquer = mat('Combination clear coat',0xc9ced5,.095,.13,.079)
  const scarlet = mat('Stop optic',0xe4181e,.173,.36)
  const garnet = mat('Reflector red',0x730412,.21,.54)
  const die = mat('Fluted ruby return',0x880510,.185,.32)
  const retro = mat('Catadioptric ruby',0xd60c16,.195,.43)
  const clear = mat('Clear acrylic',0xf9fcff,.126,.16,.26)
  const frost = mat('Silvered prisms',0xaeaaa1,.146,.86)
  const spun = mat('Turn reflector',0xbcbbb5,.112,.948)
  const orange = mat('PY21W amber',0xf78819,.21,.23,.61)
  const smoke = mat('Lamp edge adhesive',0x30090e,.35,.29)
  const reverse = mat('Reversing parabola',0xc0beba,.126,.946)
  const fastener = mat('Lens screws',0x5d6161,.275,.72)
  scarlet.emissive = signal.emissive
  // Both the clear and tinted mouldings are solids with an outer face,
  // inner surface and rolled edges. Sort their optical layers explicitly.
  for (const m of [lacquer,ruby,clear,orange]) m.side=FrontSide

  // Measured outline of the top reflector relative to its bulb boss.
  // The lower edge runs back around the circular clear aperture.
  const upperBoundary = (z,y) => {
    const dz=z-centre,dy=y-level
    const arch=smax(680-y,48.5-hypot(dz,dy),4.5)
    const edge=531+.601*(y-680)-z
    return smax(smax(smax(arch,edge,13),y-770,15),z-646.4,12)
  }
  function spoke(t) {
    const dx=cos(t*tau),dy=sin(t*tau)
    let a=0,b=105
    for(let i=0;i<22;i++){
      const r=(a+b)*.5
      if(upperBoundary(stopZ+r*dx,stopY+r*dy)<=0)a=r
      else b=r
    }
    return [dx,dy,a]
  }
  const rays=Array.from({length:137},(_,i)=>spoke(i/136))
  const angle = (u,radius) => {
    const [dx,dy,maxR]=rays[Math.round(136*u)]
    const r=radius(maxR)
    return [stopZ+r*dx,stopY+r*dy]
  }

  for(const s of [-1,1]){
    const g=group('Combination '+s)
    const tf=(u,v,d=0)=>tailLamp(s,u,v,d)
    // Cache section ends since the front and rear surfaces share the die.
    const sections=new Map()
    const row=y=>{
      if (!sections.has(y)){
        const v=(y-start)/height
        const i=tf(0,v),o=tf(1,v)
        sections.set(y,{v,left:s*i[2],right:s*o[2],delta:shellInset(y),x:i[0]})
      }
      return sections.get(y)
    }
    const cap=v=>7.6+1.65*sin(PI*v)
    // Face offsets are relative to the polished exterior, in millimetres.
    // Work in physical YZ coordinates so that a round optic stays round
    // even though each side of the shell has a different arc length.
    const at=(z,y,depth=0)=>{
      const {v,left,right,delta,x}=row(y),d=cap(v)
      const q=(z+delta-left)/(right+d-left)
      if(q<-.00001 || q>=1)throw Error('Lens chart out of range '+[z,y,q].join(' '))
      const roll=1+.31*q*q*(1-smooth((v-.78)/.22))
      return [1536+((x-1536)*roll+d)*sqrt(1-q*q)-depth,y,s*(z+delta)]
    }
    const rearCast=(u,v)=>{
      const y=start+v*height,{left,right}=row(y)
      return [1486+11*(2*u-1)**2+2*cos(tau*v),L(y,657,.058),s*L(left+10,right-17,u)]
    }
    const taper=(u,v)=>smooth(min(u/.065,(1-u)/.125,v/.059,(1-v)/.045))
    const inward=(u,v,depth)=>{
      const p=tf(u,v)
      p[0]-=depth*(1-smooth((u-.76)/.24))
      p[2]-=s*depth*smooth((u-.7)/.3)
      return p
    }
    const cast=grid(g,'Gasket',graphite,112,108,(u,v)=>{
      const f=tf(u,v), y=f[1],z=abs(f[2])-row(y).delta
      const a=1-smooth((upperBoundary(z,y)+7)/16)
      const b=1-smooth((hypot(z-centre,y-level)-36)/16)
      const c=1-smooth((hypot(z-revZ,y-revY)-24)/13)
      return inward(u,v,taper(u,v)*(10+31*max(a,b,c)))
    },rear)
    casing(cast,112,108,rearCast,(p,u,v,t)=>{
      const w=sqrt(1-(2*t-1)**8)
      p[1]+=(v===1?1.4:3.9)*(2*v-1)*w
      p[2]+=s*(3.3*(2*u-1)-4.2*u**3)*w
      return p
    })
    path(g,'Outer seal',seal,ring((u,v)=>tf(u,v,.32),.04,9,42),2.1,true)
    path(g,'Rear case moulding',black,ring((u,v)=>rearCast(u,v),.03,8,35),2.9,true)
    // The backing returns into the bumper. These two shelves remain
    // attached to the housing in the parts view.
    grid(g,'Lower mounting lip',graphite,80,9,(u,v)=>{
      const [x,y,z]=tf(u,0,-1.4)
      return [x+5*v*cos(u*PI/2),y-16*v,z+s*4*v*sin(u*PI/2)]
    },rear)
    grid(g,'Lower mounting shelf',graphite,80,8,(u,v)=>{
      const [x,y,z]=tf(u,0,-1.4)
      return [x+5*cos(u*PI/2)+18*v,y-12+3*v,z+s*4*sin(u*PI/2)]
    },up)
    const screwCentres=[495.3,653.5]
    const socket=(p)=>{
      const y=p[1],z=s*p[2]-row(y).delta
      return 1-smooth((hypot(min(abs(z-screwCentres[0]),abs(z-screwCentres[1])),y-560.4)-7)/6.6)
    }
    const acrylic=(u,v)=>{
      const [a,b]=roundUV(u,v,.036,.039)
      const roll=1.75*(1-smooth(min(a,1-a)/.051))+1.94*(1-smooth(min(b,1-b)/.045))
      const t=.014+.969*b
      const p=tf(.011+.973*a,t,cap(t)-roll)
      p[0]-=3.36*socket(p)
      return p
    }
    keep(grid(g,'Prismatic cover',lacquer,104,112,acrylic,rear),'glass',1.35)
    const bead=ring((u,v)=>tf(.011+.973*u,.014+.969*v,4.8),.037,12,56)
    keep(path(g,'Lens weld',smoke,bead,1.13,true))
    keep(path(g,'Lens weld return',red,ring((u,v)=>tf(.019+.95*u,.023+.95*v,5.1),.04,10,48),1.28,true))
    // The inner moulding carries three recessed optical cells. A toothed
    // edge and the square return prisms are visible around the corner.
    const web=(u,v)=>{
      const a=.013+.963*u, b=.016+.961*v
      const p=tf(a,b,cap(b)-2.66)
      const z=abs(p[2])-row(p[1]).delta,y=p[1]
      const well=max(1-smooth((upperBoundary(z,y)+5)/11),
        1-smooth((hypot(z-centre,y-level)-38)/11),
        1-smooth((hypot(z-revZ,y-revY)-21)/13))
      const recess=smooth((y-568)/10)*(1-smooth((y-648)/12))
        *(1-smooth((z-649)/12))*smooth((z-482-(y-570)*.186)/10)
      const t=smooth((a-.49)/.08)
      const ripple=.31*cos(tau*31*v)+t*.34*sin(19*tau*u)
      const roll=1.35*(1-taper(u,v))
      const depth=1.65*taper(u,v)+roll+ripple
      p[0]-=depth*cos(a*PI/2)+max(6*recess,well*31)*taper(u,v)+4.8*socket(p)
      p[2]-=s*depth*sin(a*PI/2)*t
      return p
    }
    keep(grid(g,'Moulded ruby return',die,126,149,web,rear),'glass',.67)
    for(let k=0;k<3;k++) {
      const u=[.027,.054,.659][k]
      keep(path(g,'Prism boundary',k?red:garnet,seq(98,t=>{
        const v=.163+.772*t
        return tf(u,v,cap(v)-2.9)
      }),.65))
    }
    const trace=(label,m,points,r,layer='glass')=>keep(path(g,label,m,points,r,true),layer)
    const serial=(n,fn)=>seq(n,fn).slice(0,-1)
    const ringYZ=(name,mat,z,y,r,d,w,layer='glass')=>
      trace(name,mat,serial(96,t=>at(z+r*cos(tau*t),y+r*sin(tau*t),d)),w,layer)
    const arc=(x,y,d,w,n,m)=>{
      const p=t=>at(x,y,t)
      return keep(cyl(g,n,m,p(d+2),p(d),w,40),'optics')
    }
    // The top chamber is a rounded wedge with a crescent cut away
    // around the indicator. Its Fresnel ribs grow out from the socket.
    const upper=(u,v)=>{
      const [z,y]=angle(u,R=>L(9.1,R,v))
      const d=25-19.6*v**1.72+.96*cos(20*PI*v)+1.19*sin(22*tau*u)*v
      return at(z,y,d)
    }
    keep(grid(g,'Tail reflector',signal,136,48,upper,rear),'optics',.51)
    for(const v of [.12,.27,.45,.62,.78,.928])
      trace('Stepped reflector bead',v===.78?garnet:scarlet,
        serial(136,u=>{const [z,y]=angle(u,R=>L(9.1,R,v));return at(z,y,19-14.8*v**1.25)}),.64,'optics')
    for (const [r,d,thick,m] of [[.915,4.45,.95,scarlet],[.984,3.8,1.42,garnet],[1.016,3.25,.79,red]]){
      trace('Stop lens perimeter',m,serial(136,u=>at(...angle(u,R=>R*r),d)),thick)
    }
    ringYZ('Stop boss',garnet,stopZ,stopY,14.7,4.22,1.08)
    ringYZ('Stop boss bead',scarlet,stopZ,stopY,17.1,4.43,.83)
    keep(grid(g,'Stop fresnel lens',ruby,136,34,(u,v)=>{
      const [z,y]=angle(u,R=>L(9.5,R,v))
      const r=hypot(z-stopZ,y-stopY)
      return at(z,y,3.08+.235*sin(tau*r/4.9))
    },rear),'glass',.55)
    // Two smaller chambers behind the colourless lens. A stepped spun
    // bowl, bright collar and lamp capsule are separate editable pieces.
    for (const [z,y,r,m] of [[centre,level,radius,spun],[revZ,revY,26,reverse]]){
      keep(grid(g,'Tail reflector',m,100,25,(u,v)=>{
        const k=L(8.2,r,v)
        const d=25.5-20.2*v*v+.48*cos(19*tau*u)*v
        return at(z+k*cos(tau*u),y+k*sin(tau*u),d)
      },rear),'optics',.69)
      for(const v of [.28,.54,.8,.91])
        ringYZ('Stepped reflector bead',m,z,y,L(8.2,r,v),22.8-17.3*v*v,.59,'optics')
    }

    // The three bulb sockets, locking lugs and connectors sit on the
    // rear of the casting. Offset all three by the same shell fit as
    // their lenses to avoid the older up-slope drift.
    for(const [idx,[z,y,material,bulbSkin]] of [
      [stopZ,stopY,scarlet,ruby],[centre,level,satin,orange],[revZ,revY,frost,bulb]
    ].entries()){
      const {v,left,right,delta}=row(y)
      const u=(z+delta-left-10)/(right-17-left-10)
      const x=rearCast(u,v)[0]
      connector(g,s,[x,y,s*(z+delta)],-1,idx?15:18.8)
      const p=d=>at(z,y,d)
      const seat=[x-1,y,s*(z+delta)]
      keep(cyl(g,'Bulb barrel',graphite,seat,p(30),10.4,32,9.5),'optics')
      keep(cyl(g,'Bulb ferrule',satin,p(31),p(17),8.1,32,7.85),'optics')
      arc(z,y,16.2,8.5,'Bulb seat',material)
      // Filament posts and the curved glass envelope are visible on
      // disassembly even where the external prisms obscure the filament.
      for(const h of [-1,1])
        keep(cyl(g,'Tail filament post',steel,at(z+2*h,y,16.5),at(z+2*h,y,10.3),.37,8),'optics')
      keep(cyl(g,'Tail filament',material,at(z-2,y,10.3),at(z+2,y,10.3),.41,10),'optics')
      keep(grid(g,'Tail capsule',bulbSkin,42,16,(u,v)=>{
        const a=L(-.94,1.49,v),r=9.43*cos(a)
        return at(z+r*cos(u*tau),y+r*sin(u*tau),15.5-7.8*sin(a))
      },rear),'optics',.49)
      arc(z,y,7.55,.93,'Tail pinch',material)
    }
    // Lower crystal. Its sloped inner edge and the crescent at the
    // upper right follow the two mating pieces of the original mould.
    const low=(u,v)=>{
      const [a,b]=roundUV(u,v,.084,.173)
      const z=L(498.5+15.2*b**1.46,644.6+.77*b,a)
      const top=smax(0,sqrt(max(0,46.45**2-(z-centre)**2))-17.2,3.6)
      const y=L(581.1-.9*a,level-17.2-top,b)
      return [z,y]
    }
    const outside=(u,v)=>{
      const [z,y]=low(u,v)
      const center=1-smooth((abs(z-revZ)-7)/15)
      const facet=.65*cos(tau*z/6.6)*(1-center)+(.46+.27*center)*sin(tau*y/6.25)
      return at(z,y,4.55+facet+.091*cos((y+z)*tau/6.25))
    }
    keep(grid(g,'Clear strip reflector',reverse,143,61,outside,rear),'optics',.49)
    const lower=(u,v)=>{
      const [z,y]=low(u,v)
      const lens=.24*cos(tau*y/6.25)+.126*cos(tau*z/6.6)
      return at(z,y,2.42+lens)
    }
    keep(grid(g,'Reverse prismatic cover',clear,143,61,lower,rear),'glass',.53)
    const outline=(fx,n,m)=>{
      const a=[]
      for(let i=0;i<n;i++)a.push(fx(i/n,0))
      for(let j=0;j<m;j++)a.push(fx(1,j/m))
      for(let i=n;i>0;i--)a.push(fx(i/n,1))
      for(let j=m;j>0;j--)a.push(fx(0,j/m))
      return a
    }
    trace('Reverse lamp rim',garnet,outline((u,v)=>at(...low(u,v),3.23),84,36),1.56)
    trace('Reverse crystal rim',frost,outline((u,v)=>at(...low(u,v),2.37),84,36),.82)
    // Level optical flutes stop at the circular aperture, even as the
    // surrounding chart curves around the lower edge of the indicator.
    for(let j=0;j<10;j++){
      const y=584.375+6.25*j
      const a=500.6+15.2*((y-581.1)/64.7)**1.46
      const b=y<level-47.75?642.8:centre-sqrt(47.75**2-(level-y)**2)-1.2
      keep(path(g,'Reverse prism row',frost,seq(86,t=>{
        const z=L(a,b,t)
        return at(z,y,3.14+.153*sin(tau*z/6.6)**2)
      }),.218))
    }

    // Large single circular clear insert. Model the flutes on the
    // individual optical faces, leaving the polished outside continuous.
    const disc=(u,v,r)=>{
      const a=2*u-1,b=2*v-1
      return [a*sqrt(1-b*b*.5)*r,b*sqrt(1-a*a*.5)*r]
    }
    const sculpt=(u,v,behind)=>{
      const [x,y]=disc(u,v,radius)
      const mask=1-smooth((hypot(x,y)-37.1)/5.45)
      const band=cos(tau*y/5.65+.28*sin(.13*x)+.013*x)
      const bevel=sin(tau*x/9.4)*(.13+1.24*smooth((abs(x)-11)/9))
      const relief=.12*bevel+.23*band
      const d=behind?4.79+.88*band+.58*bevel+.46*mask:2.54+relief*mask
      return at(centre+x,level+y,d)
    }
    keep(grid(g,'Indicator refractor',spun,74,106,(u,v)=>sculpt(u,v,true),rear),'optics',.51)
    keep(grid(g,'Indicator lens',clear,74,106,(u,v)=>sculpt(u,v,false),rear),'glass',.68)
    for(const [m,r,d,w] of [[garnet,46.48,3.32,1.57],[frost,44.82,2.86,1.44],
      [chrome,43.42,2.98,.78],[clear,42.06,2.36,.71],[frost,41.11,3.48,.56]])
      ringYZ('Round optic',m,centre,level,r,d,w)
    for(let k=-7;k<=7;k++){
      const y=k*5.65+.36,len=sqrt(41.38**2-y*y)
      keep(path(g,'Lens flute',frost,seq(38,t=>{
        const x=L(-len,len,t)
        return at(centre+x,level+y-.23*cos(x*.17),3.58+.21*sin(x*.5))
      }),.31))
    }
    // Lower retroreflector with real crossed microprisms.
    const reflex=(u,v)=>{
      const [a,b]=roundUV(u,v,.027,.16)
      return [508.4+133.2*a,550.2+24.7*b-1.5*a]
    }
    keep(grid(g,'Reflex panel',retro,198,38,(u,v)=>{
      const [z,y]=reflex(u,v)
      const micro=cos((z+y)*tau/4.5)*sin((z-y)*tau/4.5)
      return at(z,y,2.9+.247*micro)
    },rear),'glass',.34)
    trace('Reflex panel bead',garnet,outline((u,v)=>at(...reflex(u,v),3.12),85,25),1.14)

    // Two recessed lower fasteners and the two hidden upper mounting
    // tabs. Nothing is painted on the body or drawn as a flat decal.
    for(const z of screwCentres){
      const y=560.4
      const p=d=>at(z,y,d)
      const axis=(n,m,r,d0,d1,r1=r)=>keep(cyl(g,n,m,p(d0),p(d1),r,36,r1))
      keep(grid(g,'Lens grommet',garnet,54,12,(u,v)=>{
        const r=L(4.5,10.1,v)
        return at(z+r*cos(u*tau),y+r*sin(u*tau),5.74-2.5*v*v)
      },rear),'glass',.71)
      axis('Lens grommet seat',smoke,5.81,7.48,5.6)
      axis('Lens screw',fastener,4.24,6,4.73,3.88)
      axis('Lens screw crown',satin,3.86,4.78,4.24,3.41)
      ringYZ('Lens screw recess',red,z,y,10.1,3.43,.68)
      for(const j of [-1,1]){
        const a=keep(box(g,'Screw recess',voids,p(4.21),[.29,.91,4.9],.11))
        a.rotation.x=j*PI/4
      }
    }
    for (const z of [566,630]){
      const seat=(x,y)=>[x,y,s*(z+shellInset(y))]
      box(g,'Upper mounting flange',graphite,seat(1518,777),[32,33,30],6)
      cyl(g,'Combination captive bolt',satin,seat(1532,786),seat(1539,786),5.24,6)
      cyl(g,'Combination captive washer',steel,seat(1534,786),seat(1535,786),8.33,28)
    }
    for(const v of [.22,.72]){
      const p=rearCast(.88,v)
      tab(g,[p[0]-9,p[1],p[2]],-1)
    }
    for(const m of g.children) m.userData.lampLayer ||= 'housing'
  }
}
