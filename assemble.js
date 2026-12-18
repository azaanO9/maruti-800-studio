import { installSkin, streamSkin } from './crash-skin.js'
import { figure } from './figures.js'
import { classify } from './parts.js'
import shade from './shade.bin'
import * as T from 'three'
import { car, joints as J } from './model.mjs'
import { Cage } from './physics.mjs'
// Batch stationary hardware by material and moving parent, retaining quad edges.
// The export path uses the original individual objects.
const template = new Cage(),
  parts = [],
  spinners = [],
  batches = new Map()
export const tires = ['Steer L', 'Steer R', 'Axle L', 'Axle R'].map((k) => J[k])
car.traverse((o) => {
  if (o.isMesh) parts.push(o)
})
for (let t of tires) {
  let spin = new T.Group()
  t.add(spin)
  spinners.push(spin)
}
car.updateMatrixWorld(true)
const links = car.children.filter((g) => g.userData.link)
const relative = new T.Matrix4(),
  toCar = car.matrixWorld.clone().invert(),
  list = new Set([...Object.values(J), ...links])
let aoIndex = 0,
  gridNo = 0
for (let o of parts) {
  const [unit, layer] = classify(o)
  let parent = o.parent,
    area = parent.name
  while (parent != car && !list.has(parent)) parent = parent.parent
  if (tires.includes(parent) && !/^(Caliper|Drum fixed)/.test(o.name))
    parent = spinners[tires.indexOf(parent)]
  let tag =
    area == 'F8D MPFI'
      ? 'engine'
      : area == 'Instrument panel'
        ? 'dash'
        : o.name == 'Rub strip'
          ? 'rub'
          : o.name == 'Safety glass'
            ? 'window'
            : 'all'
  let part = ''
  if (/^Mirror /.test(o.name) && /^Front /.test(parent.name))
    part = (o.name == 'Mirror base' ? 'foot' : 'mirror') + parent.name.at(-1)
  if (o.name === 'Mirror pane') part = 'rearview'
  if (area.startsWith('Headlamp ')) part = (o.name == 'Lens' ? 'lens' : 'front') + area.at(-1)
  if (area.startsWith('Combination '))
    part = (o.name == 'Prismatic cover' ? 'tail' : 'back') + (area.endsWith('-1') ? 'R' : 'L')
  if (tag == 'window') {
    part =
      parent == car
        ? o.geometry.attributes.position.getX(0) < 0
          ? 'wind'
          : 'quarter' + gridNo++
        : parent == J.Tailgate
          ? 'hatch'
          : 'side' + parent.name
  }
  if (area.endsWith('apron') && /^Plate( backing| holder| screw| stay)?$|^KL /.test(o.name))
    part =
      'plate' + area[0] + (o.name === 'Plate stay' ? '-mount' : o.name.startsWith('KL ') ? '-number' : '')
  let isSheet = part.startsWith('lens') || part.startsWith('tail') || tag == 'window'
  const fig = figure(area, o.name, unit)
  let id =
    (fig?.join(',') || '') +
    '_' +
    unit +
    '_' +
    layer +
    '_' +
    part +
    '_' +
    (isSheet ? ++gridNo : '') +
    '_' +
    parent.id +
    '_' +
    o.material.id +
    '_' +
    tag
  if (!batches.has(id))
    batches.set(id, {
      fig,
      parent,
      part,
      name: o.name,
      mat: o.material,
      tag,
      unit,
      layer,
      rows: o.geometry.userData.gridRows,
      columns: isSheet ? o.geometry.userData.gridCols : 0,
      source: [],
      size: 0,
      faces: 0,
      edges: 0,
      members: [],
    })
  const b = batches.get(id), g = o.geometry
  const size = g.attributes.position.count, faces = g.index?.count || size
  const grid = !!g.userData.quad
  const quads = grid || g.type === 'BoxGeometry' || g.type === 'RoundedBoxGeometry' || g.type === 'TubeGeometry'
  const quadEnd = quads ? faces : g.type === 'CylinderGeometry' ? g.groups[0].count : 0
  const closedGrid = grid && g.userData.outerVertices && !g.userData.periodicU && !g.userData.periodicV
  const edges = quadEnd / 6 * (closedGrid ? 4 : 8) + (faces - quadEnd) * 2
  b.source.push({o, area, shadeAt:aoIndex, grid, closedGrid, quadEnd, size, faces, edges})
  b.size += size
  b.faces += faces
  b.edges += edges
  aoIndex += size
}
parts.length = 0
if (aoIndex !== shade.length) throw Error('Bake shade.bin again')

// Allocate each final GPU buffer once. Keeping the intermediate values
// in growable JS arrays used to duplicate the car in memory at startup.
// The ambient occlusion bake is already eight bits, so upload it directly.
export const batches3D = []
const v = new T.Vector3(), nm = new T.Matrix3(), m = new T.Matrix4()
const faceQuad = [0, 1, 2, 5], boxQuad = [0, 1, 4, 2], triangle = [0, 1, 2]
for (const b of batches.values()) {
  const geo = new T.BufferGeometry(), p = new Float32Array(3 * b.size)
  const n = new Float32Array(p.length), color = new Uint8Array(p.length)
  const Index = b.size >= 65535 ? Uint32Array : Uint16Array
  const tri = new Index(b.faces), edges = new Index(b.edges)
  let start = 0, face = 0, line = 0
  for (const {o, area, shadeAt, grid, closedGrid, quadEnd, size, faces} of b.source) {
    const g = o.geometry, a=g.index?.array, box=new T.Box3()
    m.copy(b.parent.matrixWorld).invert().multiply(o.matrixWorld)
    nm.getNormalMatrix(m)
    for(let j=0,k=start*3;j<size;j++,k+=3){
      color[k] = color[k+1] = color[k+2] = shade[shadeAt+j]
      v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m).toArray(p,k)
      box.expandByPoint(v.fromArray(p,k))
      v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(nm).toArray(n,k)
    }
    const member = {
      start: face, count: faces, line, label: area+' / '+o.name, box,
      first: start, length: size, rows: g.userData.gridRows, cols: g.userData.gridCols,
    }
    for(let i=0;i<faces;i++) tri[face+i]=start+(a ? a[i] : i)
    // Both directions occur exactly once for every edge on these closed
    // grids. Draw one of them. Keep both on aliased UV and cap seams.
    for(let i=0;i<faces;){
      const order=i<quadEnd ? (grid ? faceQuad:boxQuad) : triangle
      for(let k=0;k<order.length;k++){
        const from=tri[face+i+order[k]], to=tri[face+i+order[(k+1)%order.length]]
        if(!closedGrid || from<to){edges[line++]=from; edges[line++]=to}
      }
      i+=i<quadEnd?6:3
    }
    member.lineCount=line-member.line
    b.members.push(member)
    start+=size
    face+=faces
    o.removeFromParent()
    g.dispose()
  }
  b.source.length=0
  if(line!==edges.length || face!==tri.length || start!==b.size) throw Error('Incomplete batch '+b.name)
  geo.setAttribute('position', new T.BufferAttribute(p, 3))
  geo.setAttribute('normal', new T.BufferAttribute(n, 3))
  geo.setAttribute('color', new T.BufferAttribute(color, 3, true))
  b.mat.vertexColors = true
  geo.setIndex(new T.BufferAttribute(tri, 1))
  geo.computeBoundingBox()
  let mesh = new T.Mesh(geo, b.mat)
  b.parent.add(mesh)
  mesh.name = b.part || b.tag
  if (b.mat.name === 'Clear acrylic') mesh.renderOrder = 4
  if (b.mat.name === 'Ruby acrylic') mesh.renderOrder = 3
  if (b.mat.name === 'Combination clear coat') mesh.renderOrder = 5
  mesh.castShadow = !b.mat.transparent
  mesh.receiveShadow = true
  let lineGeo = new T.BufferGeometry()
  lineGeo.setAttribute('position', geo.attributes.position)
  lineGeo.setIndex(new T.BufferAttribute(edges, 1))
  let wire = new T.LineSegments(
    lineGeo,
    new T.LineBasicMaterial({ color: 0x15212b, opacity: 0.46, transparent: true }),
  )
  mesh.add(wire)
  wire.visible = false
  let data = {
    mesh,
    wire,
    tag: b.tag,
    part: b.part,
    columns: b.columns,
    rows: b.rows,
    members: b.members,
    fig: b.fig,
    unit: b.unit,
    layer: b.layer,
    name: b.name,
    m: b.mat,
    originalMaterial: b.mat,
    originalIndex: geo.index,
    base: geo.attributes.position.array.slice(),
    norm: geo.attributes.normal.array.slice(),
  }
  if (![...tires, ...spinners, ...links, J.Steering, J.Speedometer].includes(b.parent)) {
    let p = data.base,
      weights = (data.weights = new Float32Array((p.length / 3) * 4)),
      t = b.parent.position
    for (let i = 0, k = 0; i < p.length; i += 3, k += 4)
      weights.set(
        template.bind(
          b.part.startsWith('plate') && !b.part.endsWith('-mount')
            ? b.part.startsWith('plateF')
              ? -1.657
              : 1.633
            : (p[i] + t.x) * 0.001,
          (p[i + 1] + t.y) * 0.001,
          (p[i + 2] + t.z) * 0.001,
        ),
        k,
      )
  }
  batches3D.push(data)
}
batches.clear()
const delta = new Float32Array(template.p.length)
let last = -1, installed = false, streaming = false
export function installCrashSkin() {
  installSkin(batches3D)
  installed = true
}
export function deform(cage, reset = false, snapshot = false) {
  if (!reset && last === cage.version && !(snapshot && streaming)) return
  const wasStreaming = streaming
  streaming = installed && !reset && !snapshot && cage.version > 0
  last = cage.version
  for (let i = 0; i < delta.length; i++) delta[i] = (cage.p[i] - cage.rest[i]) * 1000
  streamSkin(delta, streaming)
  for (const b of batches3D) {
    const { mesh, base, norm, weights: w, part, unit } = b
    if (!w) continue
    const onGPU = streaming && b.gpu
    if (b.gpu) mesh.frustumCulled = !onGPU
    if (onGPU && (wasStreaming || !b.baked)) continue
    let g = mesh.geometry,
      p = g.attributes.position
    if (reset || onGPU) {
      b.baked = false
      p.array.set(base)
      g.attributes.normal.array.set(norm)
      g.attributes.normal.needsUpdate = true
    } else {
      for (let i = 0, j = 0; i < base.length; i += 3, j += 4) {
        let k = w[j],
          x = w[j + 1],
          y = w[j + 2],
          z = w[j + 3],
          q = (1 - x) * (1 - y),
          r = x * (1 - y),
          s = (1 - x) * y,
          t = x * y
        for (let n = 0; n < 3; n++, k++) {
          let d =
            (1 - z) * (q * delta[k] + r * delta[k + 147] + s * delta[k + 21] + t * delta[k + 168]) +
            z * (q * delta[k + 3] + r * delta[k + 150] + s * delta[k + 24] + t * delta[k + 171])
          p.array[i + n] = base[i + n] + d
        }
        const ox = base[i] + mesh.parent.position.x,
          oy = base[i + 1] + mesh.parent.position.y
        if (Math.abs(ox) < 855) continue
        // Use the local rail's shortening, interpolated left to right. A
        // compressed bonnet folds up between its nose and fixed hinge.
        const front = ox < 0,
          h = front ? -1 : 1,
          edge = (front ? 0 : 13) * 147 + 21 + (w[j] % 21)
        const compression = Math.min(580, Math.max(0, -h * ((1 - z) * delta[edge] + z * delta[edge + 3])))
        const oz = base[i + 2] + mesh.parent.position.z
        if (compression > 7) {
          const severity = Math.min(1, (compression - 7) / 258)
          if (unit === 'structure' && Math.abs(ox) > 1109 && Math.abs(ox) < 1371) {
            // Amplify the pressed triggers as the beam-to-rail span shortens.
            const t = (Math.abs(ox) - 1109) / 261.5
            const wave = Math.sin(Math.PI * t) * Math.sin(8 * Math.PI * t) * severity
            p.array[i + 1] += 27 * wave
            p.array[i + 2] += 16 * Math.sign(oz) * wave
          } else if (part.startsWith('plate')) {
            // The plate is a thin stamping on two screws. Its centre can
            // curl out relative to the plastic in the recess behind it.
            const t = Math.max(0, 1 - (oz / 238) ** 2)
            const returnLip = part.endsWith('-mount') ? 32 : 68
            p.array[i] += h * severity * (returnLip + (0.38 * (362 - oy) + 56) * t)
            p.array[i + 1] -= severity * (11 + 15 * t)
          } else if (oy > 407) {
            const u = Math.max(0, Math.min(1, (Math.abs(ox) - 910) / 637))
            const upper = Math.max(0, Math.min(1, (oy - 460) / 217))
            const rise = Math.max(0, Math.min(1, (oy - 603) / 101))
            const displacement = Math.abs(p.array[i] - base[i])
            const buckle = Math.min(1, displacement / 106)
            const wing = Math.max(0, Math.min(1, (Math.abs(oz) - 501) / 112))
            if (front) {
              p.array[i] += compression * 0.244 * u * u * upper
              const skew = u - 0.675 - 0.00015 * oz - 0.074 * Math.sin(oz * 0.0101)
              const phase = Math.min(1, Math.max(0, 1 - Math.abs(skew) * (skew > 0 ? 3.5 : 1.87)))
              const fold = Math.pow(phase, 1.3) * Math.min(1, u * 4) * Math.min(1, (1 - u) * 8)
              const shortened = Math.max(0, compression * 0.365 - 8)
              const loft = 0.53 * Math.sqrt(540 * shortened) * rise
              p.array[i + 1] += loft * (fold + 0.08 * u) * (1 - 0.53 * wing)
              p.array[i + 2] +=
                Math.sign(oz) *
                wing *
                severity *
                (22 * Math.sin(9 * u) + 24 * phase + 7 * Math.sin(33 * u + oy * 0.014)) *
                rise
            }
            // Short secondary ridges local to the loaded panels.
            p.array[i + 1] +=
              buckle *
              (0.38 + 0.62 * upper) *
              (17 * Math.sin(0.029 * ox + 0.009 * oz) + 8 * Math.sin(0.059 * ox + 0.014 * oz))
            if (oy < 530)
              p.array[i] += h * buckle * (5 * Math.sin(0.022 * oz + 0.028 * oy) + 0.068 * (oy - 448))
          }
        }
      }
      b.baked = true
      if (!streaming || !cage.activity) g.computeVertexNormals()
    }
    p.needsUpdate = true
    g.boundingSphere = null
    g.boundingBox = null
  }
}
// The loaded hub and the body are independent reference frames. Sample the
// deformation field at the body hard point and rotate the other end with the
// knuckle, without rotating the suspension with the tyre.
const hubs = tires.map((t) => t.position.clone())
function bindPoint(xyz, i) {
  const rest = new T.Vector3(...xyz),
    out = new T.Vector3()
  if (i >= 0)
    return () => out.copy(rest).sub(hubs[i]).applyQuaternion(tires[i].quaternion).add(tires[i].position)
  const [id, x, y, z] = template.bind(...xyz.map((x) => x * 0.001))
  const corners = []
  for (let a of [0, 1])
    for (let b of [0, 1])
      for (let c of [0, 1])
        corners.push([id + a * 147 + b * 21 + c * 3, (a ? x : 1 - x) * (b ? y : 1 - y) * (c ? z : 1 - z)])
  return () => {
    out.copy(rest)
    for (const [k, w] of corners) {
      out.x += delta[k] * w
      out.y += delta[k + 1] * w
      out.z += delta[k + 2] * w
    }
    return out
  }
}
const moveLinks = links.map((g) => {
  const { a, b, i, j, anchor } = g.userData.link
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    len = A.distanceTo(B)
  const axis = B.clone().sub(A).normalize(),
    { x, y, z } = axis
  const start = bindPoint(a, i),
    end = bindPoint(b, j)
  const stretch = new T.Matrix4(),
    dir = new T.Vector3(),
    offset = new T.Vector3()
  const q = new T.Quaternion()
  g.matrixAutoUpdate = false
  return () => {
    const u = start(),
      v = end()
    dir.subVectors(v, u)
    const k = Math.max(0.025, dir.length() / len) - 1
    g.matrix.makeRotationFromQuaternion(q.setFromUnitVectors(axis, dir.normalize()))
    if (!anchor)
      g.matrix.multiply(
        stretch.set(
          1 + k * x * x,
          k * x * y,
          k * x * z,
          0,
          k * y * x,
          1 + k * y * y,
          k * y * z,
          0,
          k * z * x,
          k * z * y,
          1 + k * z * z,
          0,
          0,
          0,
          0,
          1,
        ),
      )
    const far = anchor === 'b'
    offset
      .copy(far ? B : A)
      .applyMatrix4(g.matrix)
      .negate()
      .add(far ? v : u)
    g.matrix.setPosition(offset)
    g.matrixWorldNeedsUpdate = true
  }
})
export function runningGear(v, angle) {
  for (let i = 0; i < 4; i++) {
    let t = tires[i],
      x = i < 2 ? -1.09 : 1.085,
      z = (i % 2 ? -1 : 1) * (i < 2 ? 0.6075 : 0.6)
    let point = template.bind(x, 0.38, z)[0] + (z > 0 ? 3 : 0)
    t.rotation.y = i < 2 ? Math.atan(Math.tan(angle) / (1 - (z * Math.tan(angle)) / 2.175)) : 0
    let dx = delta[point] * 0.72,
      dz = delta[point + 2] * 0.72
    t.position.x = (i < 2 ? -1090 : 1085) + dx
    t.position.z = (i % 2 ? -1 : 1) * (i < 2 ? 607.5 : 600) + dz
    t.position.y = 260 + Math.min(0.132, Math.max(-0.105, v.compressions[i])) * 1000
    t.rotation.x = -v.roll + dz * 0.001 + (i % 2 ? -1 : 1) * (v.wheelDamage?.[i] || 0) * 0.23
    t.rotation.y += dx * 0.0018 + (i % 2 ? -1 : 1) * (v.wheelDamage?.[i] || 0) * 0.15
    spinners[i].rotation.z = v.spins?.[i] ?? v.spin
  }
  for (const move of moveLinks) move()
  J.Steering.rotation.order = 'ZXY'
  J.Steering.rotation.x = -angle * 13.6
  J.Speedometer.rotation.x = 2.22 - Math.min(1, (Math.abs(v.u) * 3.6) / 140) * 3.79
}
export function beamView() {
  let g = new T.BufferGeometry(),
    array = new Float32Array(template.beams.length * 6),
    colors = array.slice()
  g.setAttribute('position', new T.BufferAttribute(array, 3))
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  let lines = new T.LineSegments(
    g,
    new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.74 }),
  )
  lines.frustumCulled = false
  lines.update = (cage) => {
    let j = 0
    for (let { a, b, l, base } of cage.beams) {
      let s = Math.min(1, Math.abs(l / base - 1) * 4)
      for (let i of [a, b]) {
        array[j] = cage.p[i]
        array[j + 1] = cage.p[i + 1]
        array[j + 2] = cage.p[i + 2]
        colors[j] = 0.003 + s * 3
        colors[j + 1] = 0.19 * (1 - s)
        colors[j + 2] = 0.29 * (1 - s)
        j += 3
      }
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true
  }
  return lines
}
