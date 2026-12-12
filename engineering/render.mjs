import fs from 'node:fs'
fs.mkdirSync('study05',{recursive:true})
import { car } from '../model.mjs'
import * as T from 'three'
import sharp from 'sharp'
const [file, pattern, eye = '-1,0.85,1.5'] = process.argv.slice(2)
car.updateMatrixWorld(true)
const nodes = [],
  bb = new T.Box3(),
  re = new RegExp(pattern)
car.traverse((o) => {
  if (o.isMesh && re.test(o.parent.name + '|' + o.name)) {
    nodes.push(o)
    bb.expandByObject(o, true)
  }
})
const W = 840,
  H = 500,
  buf = Buffer.alloc(W * H * 3, 233),
  zbuf = new Float32Array(W * H).fill(-1e9)
const z = new T.Vector3(...eye.split(',').map(Number)).normalize(),
  x = new T.Vector3(0, 1, 0).cross(z).normalize(),
  y = x.clone().cross(z),
  ctr = bb.getCenter(new T.Vector3())
let max = 0
function project(o) {
  const v = new T.Vector3(),
    p = o.geometry.attributes.position,
    pts = []
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).sub(ctr)
    const a = x.dot(v),
      b = y.dot(v)
    max = Math.max(max, Math.abs(a) / W, Math.abs(b) / H)
    pts.push(new T.Vector3(a, b, z.dot(v)))
  }
  return pts
}
const rows = nodes.map(project),
  k = 0.47 / max,
  light = new T.Vector3(-0.42, -0.77, 0.49)
for (let [j, o] of nodes.entries()) {
  const pts = rows[j],
    color = o.material.color.clone().convertLinearToSRGB().toArray(),
    ind = o.geometry.index?.array
  for (const v of pts) v.multiplyScalar(k).add(new T.Vector3(W / 2, H / 2, 0))
  for (let i = 0; i < (ind?.length || pts.length); i += 3) {
    let a = pts[ind ? ind[i] : i],
      b = pts[ind ? ind[i + 1] : i + 1],
      c = pts[ind ? ind[i + 2] : i + 2],
      n = b.clone().sub(a).cross(c.clone().sub(a)),
      d = n.z
    if (!d) continue
    let f = 0.39 + 0.86 * Math.abs(n.normalize().dot(light))
    for (let v = Math.floor(Math.min(a.y, b.y, c.y)); v <= Math.max(a.y, b.y, c.y); v++)
      for (let u = Math.floor(Math.min(a.x, b.x, c.x)); u <= Math.max(a.x, b.x, c.x); u++) {
        let l = ((u - a.x) * (c.y - a.y) - (v - a.y) * (c.x - a.x)) / d,
          r = ((v - a.y) * (b.x - a.x) - (u - a.x) * (b.y - a.y)) / d
        if (l < 0 || r < 0 || r + l > 1) continue
        let t = a.z + (b.z - a.z) * l + (c.z - a.z) * r,
          h = u + W * v
        if (t <= zbuf[h]) continue
        zbuf[h] = t
        for (let j = 0; j < 3; j++) buf[h * 3 + j] = Math.min(255, 13 + color[j] * 230 * f)
      }
  }
}
await sharp(buf, { raw: { width: W, height: H, channels: 3 } })
  .resize(640)
  .png()
  .toFile('study05/' + file + '.png')
