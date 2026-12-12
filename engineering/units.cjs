const fs=require('node:fs'),assert=require('node:assert/strict'),readline=require('node:readline')
const stream=name=>readline.createInterface({input:fs.createReadStream(name),crlfDelay:Infinity})[Symbol.asyncIterator]()
;(async()=>{
const a=stream('Type3.obj'),b=stream('Type3-mm.obj')
let vertices=0,normals=0,objects=0,faces=0,errMM=0
for(;;){
 let x=await a.next(),y=await b.next()
 while(x.value?.startsWith('#'))x=await a.next()
 while(y.value?.startsWith('#'))y=await b.next()
 if(x.done||y.done){assert(x.done&&y.done);break}
 const row=x.value
 if(/^v[n]? /.test(row)){
  const [kind,X,Y,Z]=row.split(' '),v=y.value.split(' '),scale=kind==='v'?1000:1
  const d=Math.max(Math.abs(X*scale-v[1]),Math.abs(-Z*scale-v[2]),Math.abs(Y*scale-v[3]))
  if(kind==='v'){vertices++;errMM=Math.max(errMM,d)}else normals++
  assert(d<1e-6)
 }else{assert.equal(row,y.value);objects+=row.startsWith('o ');faces+=row.startsWith('f ')}
}
const report={vertices,normals,objects,faces,errMM}
console.log(report);fs.writeFileSync('engineering/units.json',JSON.stringify(report,null,2))
})()
