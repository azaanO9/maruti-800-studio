// Bake static proximity shading for cavities and seams. A summed volume table
// lets each vertex query the occupied fraction in three tangent volumes.
import * as T from 'three'
import { bonnetCavity } from './bonnet.mjs'
import { car } from './model.mjs'
import fs from 'node:fs'
// Five millimetre cells. Margins accommodate the longest probe even at the
// tips of the bumpers and on the ground plane. Bake time only, never a
// dependency of the real-time scene.
const cells = 200,
  nx = 760,
  ny = 378,
  nz = 426,
  sz = nx * ny,
  field = new Int32Array(nx * ny * nz)
car.updateMatrixWorld(true)
const objects = [],
  points = new T.Vector3(),
  norm = new T.Vector3()
let count = 0
car.traverse((o) => {
  if (o.isMesh) {
    objects.push(o)
    count += o.geometry.attributes.position.count
  }
})
const output = new Uint8Array(count)
function voxel(a, b, c) {
  field[(a | 0) + nx * (b | 0) + sz * (c | 0)] = 1
}
function integrate(objects) {
  field.fill(0)
  for (let o of objects) {
    if (o.material.transparent) continue
    let g = o.geometry,
      v = g.attributes.position,
      p = new Float32Array(v.count * 3),
      index = g.index?.array
    for (let i = 0; i < v.count; i++) {
      points.fromBufferAttribute(v, i).applyMatrix4(o.matrixWorld)
      let x = points.x * cells + nx/2,
        y = points.y * cells + 47,
        z = points.z * cells + nz/2
      p[i * 3] = x
      p[i * 3 + 1] = y
      p[i * 3 + 2] = z
      voxel(x, y, z)
    }
    for (let j = 0; j < (index?.length || v.count); j += 3) {
      let a = 3 * (index ? index[j] : j),
        b = 3 * (index ? index[j + 1] : j + 1),
        c = 3 * (index ? index[j + 2] : j + 2)
      let x = p[a],
        y = p[a + 1],
        z = p[a + 2],
        dx = p[b] - x,
        dy = p[b + 1] - y,
        dz = p[b + 2] - z,
        ex = p[c] - x,
        ey = p[c + 1] - y,
        ez = p[c + 2] - z
      let n = Math.ceil(
        Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz), Math.abs(ex), Math.abs(ey), Math.abs(ez)) * 1.5,
      )
      if (n < 2) continue
      for (let i = 0; i <= n; i++)
        for (let k = 0; k <= n - i; k++)
          voxel(x + (dx * i + ex * k) / n, y + (dy * i + ey * k) / n, z + (dz * i + ez * k) / n)
    }
  }
  for (let z = 1; z < nz; z++)
    for (let y = 1; y < ny; y++) {
      let sum = 0
      for (let x = 1, i = sz * z + nx * y + 1; x < nx; x++, i++) {
        sum += field[i]
        field[i] = sum + field[i - sz] + field[i - nx] - field[i - sz - nx]
      }
    }
}
// The integrated occupancy field is sampled with fractional bounds to
// avoid the square dark speckles of a nearest-cell bake on oblique glass
// channels, reflectors, handles and tyre shoulders.
function integral(i,a,b,c) {
  const j=i+nx,k=i+sz,l=j+sz
  return (1-c)*((1-b)*((1-a)*field[i]+a*field[i+1])+b*((1-a)*field[j]+a*field[j+1]))
       + c*((1-b)*((1-a)*field[k]+a*field[k+1])+b*((1-a)*field[l]+a*field[l+1]))
}
function proximity(x, y, z, r) {
  const a=x-(x|0), b=y-(y|0), c=z-(z|0)
  const i=(x|0)+(y|0)*nx+(z|0)*sz-(r+1)*(1+nx+sz)
  const u=2*r,v=u*nx,w=u*sz
  const cover=integral(i+u+v+w,a,b,c)-integral(i+u+v,a,b,c)
     -integral(i+u+w,a,b,c)-integral(i+v+w,a,b,c)
     +integral(i+u,a,b,c)+integral(i+v,a,b,c)+integral(i+w,a,b,c)-integral(i,a,b,c)
  if(!Number.isFinite(cover))throw Error('Ambient sample out of range')
  return Math.min(1, Math.max(0, cover / (10*r*r)))
}
const moving = o => /^(Bonnet|Bonnet stay|Tailgate|Fuel flap)$/.test(o.parent.name)
function sample(isLid) {
  let offset = 0
  for (let o of objects) {
    let g = o.geometry,
      v = g.attributes.position,
      n = g.attributes.normal,
      normal = new T.Matrix3().getNormalMatrix(o.matrixWorld)
    if(moving(o) !== isLid) {
      offset+=v.count
      continue
    }
    for (let i = 0; i < v.count; i++) {
      points.fromBufferAttribute(v, i).applyMatrix4(o.matrixWorld)
      norm.fromBufferAttribute(n, i).applyMatrix3(normal).normalize()
      let x = points.x * cells + nx/2,
        y = points.y * cells + 47,
        z = points.z * cells + nz/2
      let shade = 0
      if (!o.material.transparent) {
        const support=Math.abs(norm.x)+Math.abs(norm.y)+Math.abs(norm.z)
        const scale=.76+.43*support
        for (let k=0;k<3;k++) {
          const r=k===0?3:k===1?6:14, d=r*scale+1.04
          const q=proximity(x+d*norm.x,y+d*norm.y,z+d*norm.z,r)
          shade+=q*(k===0?.19:k===1?.30:.29)
        }
      }
      if (o.name==='Bonnet skin' && i>=g.userData.outerVertices && i<g.userData.outerVertices*2) {
        const uv=g.attributes.uv
        shade=Math.max(shade,bonnetCavity(uv.getX(i),uv.getY(i)))
      }
      output[offset++] = Math.round(255 * (1 - shade))
    }
  }
}
integrate(objects)
sample(false)
// Open the lids without bringing impressions of engine terminals,
// luggage or the filler cap along with them. The two ends of the car
// are far apart so all three can share a single local occupancy pass.
integrate(objects.filter(moving))
sample(true)
fs.writeFileSync('shade.bin', output)
console.log('AO samples', output.length)