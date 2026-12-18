// Independent check of the released binary's paint atlas, including rims.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {size,padding,charts,material,utilisation,pixelsPerMM}=JSON.parse(fs.readFileSync('Paint-UV.json'))
assert(size>=8192 && padding>=8)
const parts=new Map()
for(const [i,c] of charts.entries()) {
  assert(c.x>=padding && c.y>=padding && c.x+c.w+padding<=size && c.y+c.h+padding<=size)
  for(let j=0;j<i;j++){
    const b=charts[j],p=2*padding
    assert(b.x+b.w+p<=c.x||c.x+c.w+p<=b.x||b.y+b.h+p<=c.y||c.y+c.h+p<=b.y,'UV overlap on '+c.name)
  }
  if(!parts.has(c.name))parts.set(c.name,[])
  parts.get(c.name).push(c)
}
const data=fs.readFileSync('Type3.glb'),ln=data.readUInt32LE(12)
const scene=JSON.parse(data.subarray(20,20+ln).toString())
const base=data.byteOffset+28+ln
function access(index){
  const a=scene.accessors[index],b=scene.bufferViews[a.bufferView]
  const Type={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  const width={SCALAR:1,VEC2:2}[a.type]
  assert(Type&&width)
  const stride=b.byteStride||width*Type.BYTES_PER_ELEMENT
  assert.equal(stride,width*Type.BYTES_PER_ELEMENT)
  return new Type(data.buffer,base+(b.byteOffset||0)+(a.byteOffset||0),a.count*width)
}
let vertices=0,triangles=0,objects=0,smallest=Infinity,area=0,collapsed=0
const tol=.002
for (const m of scene.meshes) for(const g of m.primitives){
 if(scene.materials[g.material].name!==material)continue
 const local=parts.get(m.name)
 assert(local,'Missing chart for '+m.name)
 const p=access(g.attributes.TEXCOORD_0)
 const ix=g.indices===undefined?Uint32Array.from({length:p.length/2},(_,i)=>i):access(g.indices)
 const inChart=new Int32Array(p.length/2)
 for(let i=0;i<p.length;i+=2){
  // Both glTF and the SVG guide start in the upper left. Only the
  // OBJ export needs the vertical flip into lower-left coordinates.
  const x=p[i]*size,y=p[i+1]*size
  const n=local.findIndex(c=>x+tol>=c.x&&y+tol>=c.y&&x-tol<=c.x+c.w&&y-tol<=c.y+c.h)
  assert(n>=0,m.name+' outside UV chart at '+x+', '+y)
  inChart[i/2]=n
 }
 for(let k=0;k<ix.length;k+=3){
  const i=ix[k],j=ix[k+1],l=ix[k+2],a=2*i,b=2*j,c=2*l
  assert(inChart[i]===inChart[j]&&inChart[i]===inChart[l],'Cross-chart face '+m.name)
  const d=Math.abs((p[b]-p[a])*(p[c+1]-p[a+1])-(p[b+1]-p[a+1])*(p[c]-p[a]))*size*size/2
  if(d===0){
    if(collapsed<6)console.log('Collapsed face',m.name,inChart[i],k)
    collapsed++
  }
  smallest=Math.min(d,smallest);area+=d
 }
 objects++
 vertices+=p.length/2
 triangles+=ix.length/3
}
assert.equal(objects,parts.size)
const report={size,padding,charts:charts.length,objects,vertices,triangles,collapsed,smallest,
 pixelsPerMM,utilisation,triangleCoverage:area/(size*size)}
console.log(report)
assert.equal(collapsed,0)
fs.writeFileSync('checks/paint-uv.json',JSON.stringify(report,null,2)+'\n')
