// Offline adapter. Rebuild with node accessory-source/convert.mjs.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const file = (name) => new URL(name, import.meta.url)
const b = readFileSync(file('car-battery.glb'))
if (
  createHash('sha256').update(b).digest('hex') !==
  '422b41bbfdfb8f133bbc11c1d617de17564f410c3fdb01dc3d5e4c48f88321e3'
)
  throw new Error('Expected the original vinish.dev car battery GLB')
const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))),
  start = 28 + b.readUInt32LE(12)
function read(i) {
  const a = j.accessors[i],
    v = j.bufferViews[a.bufferView],
    data = [],
    offset = start + (v.byteOffset || 0) + (a.byteOffset || 0)
  for (let k = 0; k < a.count; k++) {
    if (a.componentType === 5123) data.push(b.readUInt16LE(offset + 2 * k))
    else for (let c = 0; c < 3; c++) data.push(b.readFloatLE(offset + v.byteStride * k + 4 * c))
  }
  return data
}
const source = {
  credit: j.asset.copyright,
  licence: j.asset.extras.licenseUrl,
  changes:
    'Converted to millimetres, resized to a 38B20R envelope, strap removed, posts relocated. The viewer adds colours, tray, hold-down, terminals, cables and labels.',
  parts: [],
}
for (const p of j.meshes[0].primitives) {
  const name = j.materials[p.material].name
  if (name === 'Black_Plastic') continue // standing carry strap
  const position = read(p.attributes.POSITION),
    normal = read(p.attributes.NORMAL),
    index = read(p.indices)
  // The original exposed lead posts are on the opposite side of the lid.
  // Align them below the boots, retaining the negative-Z terminal row.
  const scale = [197 / 0.284, 227 / 0.207, 129 / 0.184]
  for (let i = 0; i < position.length; i += 3) {
    if (name === 'Lead') position[i + 2] -= 0.12
    for (let k = 0; k < 3; k++) {
      position[i + k] = Math.round(position[i + k] * scale[k] * 1e4) / 1e4
      normal[i + k] /= scale[k]
    }
    const len = Math.hypot(normal[i], normal[i + 1], normal[i + 2])
    for (let k = 0; k < 3; k++) normal[i + k] = Math.round((normal[i + k] / len) * 1e6) / 1e6
  }
  const edges = new Map()
  const key = (n) => position.slice(n * 3, n * 3 + 3).join(',')
  for (let i = 0; i < index.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = key(index[i + k]),
        b = key(index[i + ((k + 1) % 3)]),
        edge = [a, b].sort().join('/')
      const [count, directed] = edges.get(edge) || [0, 0]
      edges.set(edge, [count + 1, directed + (a > b ? 1 : -1)])
    }
  const bad = [...edges.values()].filter(([n, d]) => n !== 2 || d !== 0)
  console.log(name, index.length / 3, 'triangles, edge errors:', bad.length)
  source.parts.push({ name, position, normal, index, closed: !bad.length })
}
writeFileSync(file('battery.json'), JSON.stringify(source) + '\n')
