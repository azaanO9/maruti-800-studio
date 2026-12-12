// Project the assembled model onto the three registered reference planes.
// Run from the project root after producing the two source tables.
import fs from 'node:fs'
import * as T from 'three'
const read = (name) =>
  fs
    .readFileSync(new URL(name, import.meta.url), 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(','))
const ends = read('end-sections.csv').slice(1)
const bounds = ends
  .slice(0, ends.length / 2)
  .map((row, i) => {
    const y = +row[1]
    return [y, (+row[2] + +ends[i + ends.length / 2][2]) / 2]
  })
  .filter(([y]) => y >= 460 && (y <= 900 || y >= 1110))
const seams = read('side-features.csv').map((row) => row.map(Number))
const { car } = await import(process.argv[2] || '../model.mjs')
car.updateMatrixWorld(true)
let skins = {},
  widths = Array.from({ length: 1500 }, () => 0),
  p = new T.Vector3(),
  m = new T.Matrix4()
car.traverse((o) => {
  if (!o.isMesh || /mirror/i.test(o.name)) return
  const pos = o.geometry.attributes.position
  m.makeScale(1000, 1000, 1000).multiply(o.matrixWorld)
  if (['Rear skin', 'Front skin', 'Wing', 'Quarter'].includes(o.name)) {
    const half = { left: [], right: [] },
      uv = o.geometry.attributes.uv
    for (let i = 0; i < (o.geometry.userData.outerVertices ?? pos.count); i++) {
      const u = uv.getX(i)
      if (u !== 0 && u !== 1) continue
      p.fromBufferAttribute(pos, i).applyMatrix4(m)
      half[u === 0 ? 'left' : 'right'].push([p.y, p.x])
    }
    skins[o.name] = half
  }
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(m)
    const y = Math.round(p.y)
    widths[y] = Math.max(widths[y], Math.abs(p.z))
  }
})
function at(points, y) {
  const i = points.findIndex((q) => q[0] >= y)
  if (i < 1) return null
  let [a, b] = points[i - 1],
    [c, d] = points[i]
  return b + ((d - b) * (y - a)) / (c - a)
}
const rows = []
function measure(name, y, target, found) {
  const m = Math.round(found * 10) / 10,
    d = Math.round((m - target) * 10) / 10
  rows.push([name, y, target, m, d])
}
for (let [y, x] of bounds) measure('Half width', y, x, Math.max(...widths.slice(y - 2, y + 3)))
for (let [y, ...edges] of seams) {
  if (y < 470) continue
  for (let [lo, hi, x] of [
    ['Wing', 'Front skin', -715],
    ['Front skin', 'Rear skin', 211],
    ['Rear skin', 'Quarter', 1090],
  ]) {
    let a = at(skins[lo].right, y),
      b = at(skins[hi].left, y)
    if (a == null || b == null) continue
    const target = edges.find((t) => Math.abs(t - x) < 42)
    if (target != null) measure(lo + ' to ' + hi, y, target, (a + b) / 2)
  }
}
for (const name of new Set(rows.map((r) => r[0]))) {
  const subset = rows.filter((r) => r[0] === name)
  console.log(name, subset.length, subset.reduce((s, r) => s + Math.abs(r[4]), 0) / subset.length)
}
fs.writeFileSync(
  new URL(process.argv[3] || 'fit.csv', import.meta.url),
  'section,height_mm,reference_mm,model_mm,difference_mm\n' + rows.map((r) => r.join(',')).join('\n') + '\n',
)
