// Paint atlas shared by the game-ready GLB and both editable OBJs.
// The press builder records two grids per sheet and an ordered family of
// rolled edge strips. Unroll each without cutting through a visible skin.
import * as T from 'three'
import fs from 'node:fs'

const size=8192, pad=8
const {min,max,round,abs,ceil,PI}=Math
const seq=(count,fn)=>Array.from({length:count},(_,i)=>fn(i))
function arclength(count,fn) {
  const t=new Float64Array(count)
  for(let i=1;i<count;i++)t[i]=t[i-1]+max(.003,fn(i))
  return t
}
function scaleAxes(g,cols,rows) {
  const p=g.attributes.position, u=new T.Vector3(),v=new T.Vector3()
  const d=(i,j)=>u.fromBufferAttribute(p,i).distanceTo(v.fromBufferAttribute(p,j))
  const span=(n,index,stride)=>{
    let total=0
    for(let i=0;i<n;i++){
      const a=index(i)
      total+=d(a,a-stride)
    }
    return total/n
  }
  return [arclength(cols,i=>span(rows,j=>j*cols+i,1)),arclength(rows,j=>span(cols,i=>j*cols+i,cols))]
}
function fit(charts,ppm) {
  const rows=[]
  let bottom=0
  for(const c of charts){
    c.w=max(10,ceil(c.width*ppm))
    c.h=max(10,ceil(c.height*ppm))
    const cw=c.w+2*pad,ch=c.h+2*pad
    if(cw>size)return false
    let row=rows.find(r=>r.h>=ch && r.x+cw<=size)
    if(!row){
      if(bottom+ch>size)return false
      row={x:0,y:bottom,h:ch}
      bottom+=ch
      rows.unshift(row)
    }
    c.x=row.x+pad
    c.y=row.y+pad
    row.x+=cw
  }
  return true
}

function allocate(g,indices,source) {
  // Duplicate only the attributes crossing a UV seam. The indexed
  // positions are welded again in the OBJ writer, including the rims.
  for(const [key,old] of Object.entries(g.attributes)){
    if(key==='uv')continue
    const k=old.itemSize, arr=new old.array.constructor(k*source.length)
    for(let i=0;i<source.length;i++)
      for(let j=0;j<k;j++)arr[k*i+j]=old.array[k*source[i]+j]
    g.setAttribute(key,new T.BufferAttribute(arr,k,old.normalized))
  }
  g.setIndex(indices)
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*source.length),2))
}

function sheet(o,chart) {
  const g=o.geometry, {outerVertices:N,gridCols:cols,gridRows:rows,rimSegments:steps}=g.userData
  const p=g.attributes.position,ix=g.index.array
  const trim=g.userData.trimSize, flat=g.attributes.uv
  const [X,Y]=trim ? [null,null] : scaleAxes(g,cols,rows)
  const [width,height]=trim ?? [X.at(-1),Y.at(-1)]
  for(let side=0;side<2;side++){
    chart(side?'inner':'outer',width,height,side?.32:1,(set)=>{
      if(trim) {
        for(let k=0;k<N;k++)set(side*N+k,flat.getX(k),flat.getY(k))
        return
      }
      for(let j=0;j<rows;j++)
        for(let i=0;i<cols;i++)set(side*N+j*cols+i,X[i]/X.at(-1),Y[j]/Y.at(-1))
    })
  }
  const first=2*(g.userData.outerIndices ?? (cols-1)*(rows-1)*6)
  const indices=Array.from(ix.subarray(0,first)), source=seq(2*N,i=>i)
  let r=first, loop=0
  const a=new T.Vector3(),b=new T.Vector3()
  while(r<ix.length){
    const start=source.length,initial=ix[r+1],xs=[0],stride=steps+1
    let stop=false
    do{
      const current=ix[r+1],next=ix[r]
      if(current===undefined||next===undefined)throw Error('Open border on '+o.name)
      source.push(current)
      for(let k=0;k<steps;k++)source.push(ix[r+k*6+2])
      const left=source.length-stride
      for(let k=0;k<steps;k++){
        const u=left+k,v=u+stride
        indices.push(v,u,u+1,v,u+1,v+1)
      }
      xs.push(xs.at(-1)+a.fromBufferAttribute(p,current).distanceTo(b.fromBufferAttribute(p,next)))
      stop=next===initial
      if(stop){
        source.push(next)
        for(let k=0;k<steps;k++)source.push(ix[r+k*6+5])
      }
      r+=steps*6
    }while(!stop)
    const y=arclength(stride,k=>a.fromBufferAttribute(p,source[start+k]).distanceTo(b.fromBufferAttribute(p,source[start+k-1])))
    chart('hem '+(++loop),xs.at(-1),y.at(-1),.22,(set)=>{
      for(let j=0;j<xs.length;j++)for(let k=0;k<stride;k++)
        set(start+j*stride+k,xs[j]/xs.at(-1),y[k]/y.at(-1))
    })
  }
  if(indices.length!==ix.length||source.some(i=>!(i>=0&&i<p.count)))throw Error('Invalid rim mapping on '+o.name)
  allocate(g,indices,source)
}
// The slotted scuttle has true through holes. Lift the two planar charts
// from the die coordinates and unroll all the slot walls into a welt.
function apertures(o,chart){
  const g=o.geometry,ix=g.index.array
  const {uv,position:p}=g.attributes
  const indices=[],source=[],faces=[new Map(),new Map()],walls=[]
  const a=new T.Vector3(),b=new T.Vector3()
  const dist=(i,j)=>a.fromBufferAttribute(p,i).distanceTo(b.fromBufferAttribute(p,j))
  let run=0
  for(let i=0;i<ix.length;i+=6){
    const ids=[0,1,2,5].map(k=>ix[i+k])
    const x=ids.map(k=>uv.getX(k)),y=ids.map(k=>uv.getY(k))
    let area=0
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      area+=x[j]*y[k]-y[j]*x[k]
    }
    let map
    if(abs(area)>1.e-12){
      const plane=faces[area>0?1:0]
      map=ids.map(id=>{
        if(!plane.has(id)){plane.set(id,source.length);source.push(id)}
        return plane.get(id)
      })
    }else{
      // The die coordinates of each pair coincide across the gauge.
      const along=abs(x[0]-x[1])+abs(y[0]-y[1])>0
      const length=dist(ids[0],ids[along?1:3])
      const off=source.length
      walls.push({off,along,left:run,right:run+length})
      run+=length
      map=ids.map(id=>{source.push(id);return source.length-1})
    }
    indices.push(map[0],map[1],map[2],map[0],map[2],map[3])
  }
  allocate(g,indices,source)
  for(const [i,m] of faces.entries()){
    chart(i?'underside':'outer',116,1220,i?.36:1,(set)=>{
      for(const [key,id] of m)set(id,uv.getX(key),uv.getY(key))
    })
  }
  chart('slot walls',run,3,.17,(set)=>{
    for(const {off,along,left,right} of walls){
      set(off,left/run,0)
      set(off+1,along?right/run:left/run,along?0:1)
      set(off+2,right/run,1)
      set(off+3,along?left/run:right/run,along?1:0)
    }
  })
}
function fittings(o,chart){
  const g=o.geometry,src=g.attributes.uv
  const p=g.attributes.position,idx=g.index?.array
  const range=(name,w,h,start,n,weight=.5)=>{
    const ids=new Set()
    for(let j=start;j<start+n;j++)ids.add(idx?idx[j]:j)
    chart(name,w,h,weight,(set)=>{for(const i of ids)set(i,src.getX(i),1-src.getY(i))})
  }
  g.computeBoundingBox()
  const d=g.boundingBox.getSize(new T.Vector3()).toArray()
  if(g.type==='TubeGeometry'){
    const {tubularSegments:nt,radialSegments:ns,radius:r,path}=g.parameters
    const n=nt*ns*6
    range('sweep',path.getLength(),2*PI*r,0,n,.64)
    if(idx.length>n){
      range('start cap',r*2,r*2,n,ns*3,.28)
      range('end cap',r*2,r*2,n+ns*3,ns*3,.28)
    }
  }else if(g.type==='BoxGeometry'||g.type==='RoundedBoxGeometry'){
    for(const [k,{start,count}] of g.groups.entries()){
      const [u,v]=[[2,1],[0,2],[0,1]][k>>1]
      range('face '+(k+1),d[u],d[v],start,count)
    }
  }else if(g.type==='CylinderGeometry'){
    const {height,radiusTop,radiusBottom}=g.parameters
    for(const [k,{start,count}] of g.groups.entries()){
      const dia=2*max(radiusTop,radiusBottom)
      range(k?'cap '+k:'barrel',k?dia:PI*dia,k?dia:height,start,count)
    }
  }else{
    throw Error('Paint UVs missing on '+o.name+' ('+g.type+')')
  }
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*p.count),2))
}
function writeGuide(charts,ppm,folder) {
  const rnd=x=>+x.toFixed(3)
  const entries=charts.map(({name,part,w,h,x,y,turned,weight})=>({name,part,x,y,w,h,turned,weight}))
  const area=charts.reduce((s,c)=>s+c.w*c.h,0)
  const atlas={size,padding:pad,origin:'top left',material:'Pearl ivory',pixelsPerMM:rnd(ppm),utilisation:rnd(area/size**2),charts:entries}
  const guide=entries.map(({name,part,w,h,x,y})=>{
    const ink=part==='outer'?'#bcfca4':part==='inner'?'#b9d1e8':'#949ea8'
    const label=name.replace(/_0(\d)$/,' $1').replaceAll('_',' ')+' / '+part
    const font=min(24,h*.37,(w-13)/(.65*label.length))
    return '<g><title>'+label+'</title><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" stroke="'+ink+'" stroke-width="2" fill="none"/>'+
      (font>=8?'<text x="'+(x+6)+'" y="'+rnd(y+font+5)+'" font-size="'+rnd(font)+'" fill="'+ink+'">'+label+'</text>':'')+'</g>'
  }).join('\n')
  fs.writeFileSync(folder+'Paint-UV.json',JSON.stringify(atlas,null,2)+'\n')
  fs.writeFileSync(folder+'Paint-UV.svg','<svg xmlns="http://www.w3.org/2000/svg" width="8192" height="8192" viewBox="0 0 8192 8192" font-family="sans-serif"><title>Type 3 paint charts</title><rect width="8192" height="8192" fill="#15212b"/>\n'+guide+'\n</svg>\n')
  console.log('Paint UV',entries.length,'charts,',atlas.pixelsPerMM,'px/mm,',atlas.utilisation,'coverage')
}

export function paintAtlas(car,paint,folder=''){
  const charts=[], parts=[]
  car.traverse(o=>{
    if(!o.isMesh||o.material!==paint)return
    const g=o.geometry
    parts.push(o)
    const chart=(part,w,h,weight,write)=>{
      if(!Number.isFinite(w+h)||min(w,h)<=0)throw Error('Empty chart '+o.name)
      charts.push({name:o.name,part,weight,width:max(w,h)*weight,height:min(w,h)*weight,turned:h>w,g,write})
    }
    if(g.userData.outerVertices)sheet(o,chart)
    else if(/Vent[_ ]plenum/.test(o.name))apertures(o,chart)
    else fittings(o,chart)
  })
  charts.sort((a,b)=>b.height-a.height||b.width-a.width)
  let lo=0,hi=8
  for(let i=0;i<18;i++){
    const mid=(lo+hi)/2
    if(fit(charts,mid))lo=mid
    else hi=mid
  }
  if(!fit(charts,lo))throw Error('UV atlas overflow')
  for(const c of charts){
    const uv=c.g.attributes.uv
    c.write((k,u,v)=>{
      if(c.turned)[u,v]=[1-v,u]
      if(!Number.isFinite(u+v)||min(u,v)<-.001||max(u,v)>1.001)throw Error('Unexpected local UV '+c.name+' '+u+' '+v)
      uv.setXY(k,(c.x+c.w*u)/size,(c.y+c.h*v)/size)
    })
  }
  for(const o of parts){
    const g=o.geometry,a=g.attributes.uv
    for(let i=0;i<a.count;i++){
      if(!(a.getX(i)>0&&a.getX(i)<1&&a.getY(i)>0&&a.getY(i)<1))throw Error('Missing UV on '+o.name+' #'+i)
    }
    o.userData.paintUV='Paint-UV'
  }
  writeGuide(charts,lo,folder)
}

// Use local coordinates on the remaining sheets. Leave supplied UVs on
// tyres, text and hardware intact. The few untextured metal inserts get
// a local projection along the two largest dimensions.
export function localCoordinates(car,paint) {
  car.traverse(o=>{
    if(!o.isMesh||o.material===paint)return
    const g=o.geometry
    if(g.userData.outerVertices){
      const islands=[]
      sheet(o,(name,w,h,density,write)=>islands.push({name,write}))
      const uv=g.attributes.uv
      for(const [i,c] of islands.entries()) {
        const start=[0,.69,.94,.974][i],span=[.675,.235,.021,.021][i]
        c.write((k,u,v)=>uv.setXY(k,.005+.99*u,start+.002+span*v))
      }
    }
    if(g.attributes.uv)return
    g.computeBoundingBox()
    const b=g.boundingBox,s=b.getSize(new T.Vector3()).toArray(),m=b.min.toArray()
    const [u,v]=[0,1,2].sort((a,b)=>s[b]-s[a])
    const p=g.attributes.position,attr=new T.BufferAttribute(new Float32Array(p.count*2),2)
    for(let i=0;i<p.count;i++)attr.setXY(i,(p.getComponent(i,u)-m[u])/max(s[u],.001),(p.getComponent(i,v)-m[v])/max(s[v],.001))
    g.setAttribute('uv',attr)
  })
}
