// Survey the closed neutral model in assembled millimetres. A row measures
// the outward normal component of the bow relative to the endpoint chord.
// These are dimensions of the derived surface, not photographic depth units.
import * as T from 'three'
import fs from 'node:fs'
import { car } from '../model.mjs'
car.updateMatrixWorld(true)
const rows = ['component,section,station,x_mm,y_mm,z_mm,axis,bow_from_chord_mm']
const axes = {
  'Bonnet skin': ['y', 1],
  Wing: ['z', 1],
  'Front skin': ['z', 1],
  'Rear skin': ['z', 1],
  'Fender crown': ['y', 1],
  Roof: ['y', 1],
  Quarter: ['z', 1],
  Pillar: ['z', 1],
  Liftgate: ['x', 1],
  'Injection moulded wrap': ['x', 1],
  Lens: ['x', -1],
  'Prismatic cover': ['x', 1],
}
const round = (x) => Math.round(x * 100) / 100
car.traverse((o) => {
  if (!o.isMesh || !axes[o.name] || !o.geometry.userData.quad) return
  const p = o.geometry.attributes.position,
    uv = o.geometry.attributes.uv
  const cols = Math.round(1 / uv.getX(1)) + 1
  const height = o.geometry.userData.gridRows ?? p.count / cols
  const at = (i, j) =>
    new T.Vector3()
      .fromBufferAttribute(p, j * cols + i)
      .applyMatrix4(o.matrixWorld)
      .multiplyScalar(1000)
  const mid = at(Math.floor(cols / 2), Math.floor(height / 2))
  if (mid.z < -60) return
  let [axis, sign] = axes[o.name],
    name = o.name
  if (name === 'Pillar') name = mid.x < 0 ? 'A pillar' : 'C pillar'
  if (name === 'Injection moulded wrap') {
    name = o.parent.name + (cols > 120 ? (mid.y < 365 ? ' lower' : ' upper') : ' side')
    sign = Math.sign(mid.x)
  }
  const across = ['Roof', 'Bonnet skin', 'Fender crown'].includes(name)
  const n = (across ? cols : height) - 1,
    m = (across ? height : cols) - 1
  for (let line of [0.12, 0.3, 0.5, 0.7, 0.88]) {
    const loc = Math.round(n * line)
    const point = (i) => (across ? at(loc, i) : at(i, loc))
    const start = point(0),
      end = point(m)
    for (let j = 0; j <= 20; j++) {
      const i = Math.round((m * j) / 20),
        v = point(i),
        chord = start.clone().lerp(end, i / m)
      rows.push(
        [
          name,
          round(loc / n),
          round(i / m),
          ...v.toArray().map(round),
          axis,
          round(sign * (v[axis] - chord[axis])),
        ].join(','),
      )
    }
  }
})
fs.writeFileSync(new URL('model-sections.csv', import.meta.url), rows.join('\n') + '\n')
console.log('Samples', rows.length - 1)
