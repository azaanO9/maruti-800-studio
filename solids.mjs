import * as T from 'three'

// Nominal wall stock in mm, estimated by material and purpose. The outer
// surface remains at the measured styling stations. All offsets run inward.
const stock = {
  'Safety glass': 3.9,
  Lens: 3.3,
  'Prismatic cover': 2.7,
  'Reverse prismatic cover': 2.2,
  'Indicator lens': 2,
  'Amber lens': 2.65,
  'Corner prism': 0.9,
  'Bulb cap': 0.55,
  'Scalloped reflector': 1.1,
  'Reflector housing': 2.6,
  Gasket: 2.1,
  'Front skin': 0.85,
  'Rear skin': 0.85,
  'Hatch lining': 2.6,
  'Bonnet skin': 0.85,
  'Inner pressing': 0.82,
  Wing: 0.9,
  Quarter: 0.9,
  'Fender crown': 0.9,
  'Arch fold': 1.1,
  'Arch flare': 1,
  'Window surround': 1.1,
  Roof: 0.84,
  Pillar: 1.15,
  'Door return': 1.1,
  'Door card': 2.8,
  'Door card inset': 1.8,
  'Rub strip': 1.35,
  'Sail panel': 3.2,
  'Wheel tub': 1.2,
  Rocker: 1.6,
  'Sill cap': 1.2,
  'Fuel door': 1.15,
  Plate: 1.2,
  'Radial tire': 6.8,
  'Rim barrel': 2.35,
  'Rolled rim': 1.4,
  Dish: 2,
  'Pierced vent': 1.9,
  'Drawn flange': 1.2,
  'Injection moulded wrap': 3.5,
  'Moulding return': 3,
  'Bumper end': 3,
  'Duct backing': 2.8,
  Headlining: 3,
  Webbing: 1.5,
  'B pillar pressing': 1.45,
  'Wheel house liner': 2.2,
}
const { min, max } = Math
const V = T.Vector3
function finish(g, p, n, uv, indices) {
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  g.setAttribute('normal', new T.BufferAttribute(n, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.boundingBox = g.boundingSphere = null
  g.userData.closed = true
}

// Three's tube has a circular seam and, unless it loops, two open ends.
// Close each of those with a quad fan, preserving split cap normals.
function closeTube(g) {
  const { closed, radialSegments: ns, tubularSegments: nt } = g.parameters
  if (closed || ns % 2) return
  const count = g.attributes.position.count
  const size = count + 2 * (ns + 1)
  const p = new Float32Array(size * 3),
    n = p.slice(),
    uv = new Float32Array(size * 2)
  p.set(g.attributes.position.array)
  n.set(g.attributes.normal.array)
  uv.set(g.attributes.uv.array)
  const ix = Array.from(g.index.array)
  for (let end = 0; end <= 1; end++) {
    let row = end * nt * (ns + 1),
      base = count + end * (ns + 1),
      center = base + ns
    const radial = (j) => new V().fromArray(p, 3 * (row + j))
    const mid = new V()
    for (let j = 0; j < ns; j++) mid.add(radial(j))
    mid.divideScalar(ns)
    const norm = radial(0)
      .sub(mid)
      .cross(radial(1).sub(mid))
      .normalize()
      .multiplyScalar(end ? -1 : 1)
    for (let j = 0; j <= ns; j++) {
      const id = base + j
      if (j === ns) {
        mid.toArray(p, 3 * id)
        uv.set([0.5, 0.5], 2 * id)
      } else {
        radial(j).toArray(p, 3 * id)
        let a = (j * 2 * Math.PI) / ns
        uv.set([0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)], id * 2)
      }
      norm.toArray(n, 3 * id)
    }
    for (let j = 0; j < ns; j += 2) {
      let a = base + j,
        b = a + 1,
        c = base + ((j + 2) % ns)
      if (end) [a, c] = [c, a]
      ix.push(a, b, center, b, c, center)
    }
  }
  finish(g, p, n, uv, ix)
}

// A normal offset larger than the local radius of curvature can invert
// a triangle in the inner sheet. Relax only the three offset directions
// incident on a compressed face. The outer patch, gauge and indices stay
// fixed. Resolve the two copies of each periodic seam through one node.
function fairOffset(p, n, ix, cols, rows, wrapU, wrapV, gauge) {
  const N = cols * rows
  const a = new V(),
    b = new V(),
    c = new V(),
    u = new V(),
    v = new V(),
    w = new V()
  const original = new V(),
    offset = new V(),
    average = new V()
  let directions = null
  // Keep the displacement on the inward side of the original vertex
  // tangent plane, including regions with nearly opposing face normals.
  const minimumProjection = 0.43
  const exterior = new V(),
    ga = new V(),
    gb = new V(),
    gc = new V()
  const project = (id, g) => {
    u.fromArray(directions, 3 * id)
    g.addScaledVector(u, -u.dot(g))
    return g.lengthSq()
  }
  const canonical = (i) => {
    if (wrapU && i % cols === cols - 1) i -= cols - 1
    if (wrapV && i >= N - cols) i -= N - cols
    return i
  }
  const turn = (i, gradient, step) => {
    u.fromArray(directions, 3 * i)
    if (step) u.addScaledVector(gradient, -step)
    else u.lerp(average, 0.55)
    u.normalize()
    exterior.fromArray(n, 3 * i)
    const c = u.dot(exterior)
    if (c < minimumProjection) {
      u.addScaledVector(exterior, -c).normalize()
      u.multiplyScalar(Math.sqrt(1 - minimumProjection ** 2))
        .addScaledVector(exterior, minimumProjection)
        .normalize()
    }
    if (u.lengthSq() < 0.5) return
    u.toArray(directions, 3 * i)
    b.fromArray(p, 3 * i)
      .addScaledVector(u, -gauge)
      .toArray(p, 3 * (i + N))
  }
  let changed = 0,
    pass = 0
  for (; pass < 72; pass++) {
    let edited = 0
    for (let j = 0; j < ix.length; j += 3) {
      const A = canonical(ix[j]),
        B = canonical(ix[j + 1]),
        C = canonical(ix[j + 2])
      a.fromArray(p, A * 3)
      b.fromArray(p, B * 3).sub(a)
      c.fromArray(p, C * 3).sub(a)
      original.crossVectors(b, c)
      u.fromArray(p, 3 * (A + N))
      v.fromArray(p, 3 * (B + N)).sub(u)
      w.fromArray(p, 3 * (C + N)).sub(u)
      offset.crossVectors(v, w)
      // Ratios compare projected inner area and edge lengths with the
      // matching triangle on the first layer. No offset is changed where
      // both tests have a positive safety margin.
      const area = original.lengthSq()
      if (area < 1e-16) continue
      if (
        original.dot(offset) >= 0.19 * area &&
        b.dot(v) >= 0.09 * b.lengthSq() &&
        c.dot(w) >= 0.09 * c.lengthSq()
      )
        continue
      directions ??= n.slice(0, 3 * N)
      average
        .fromArray(directions, 3 * A)
        .add(u.fromArray(directions, 3 * B))
        .add(a.fromArray(directions, 3 * C))
        .normalize()
      if (average.lengthSq() < 0.5) average.fromArray(n, 3 * A)
      // Near a tight turn, repeated averaging can stall. Project the
      // signed area gradient onto each unit direction's tangent plane
      // and take a first-order correction without changing wall stock.
      const signed = original.dot(offset)
      ga.subVectors(v, w).cross(original)
      gb.crossVectors(w, original)
      gc.crossVectors(original, v)
      const sum = project(A, ga) + project(B, gb) + project(C, gc)
      const step =
        pass > 24 && signed < 0.19 * area && sum > 1e-16 ? (0.32 * area - signed) / (gauge * sum) : 0
      turn(A, ga, step)
      turn(B, gb, step)
      turn(C, gc, step)
      edited++
    }
    if (!edited) break
    changed += edited
  }
  if (!changed) return false
  for (let i = 0; i < N; i++) {
    const id = canonical(i)
    if (i !== id) a.fromArray(p, 3 * (N + id)).toArray(p, 3 * (N + i))
  }
  // The render normal follows the corrected inner face. Average across
  // periodic seams while retaining the original outside shading.
  const sums = new Float64Array(3 * N)
  for (let j = 0; j < ix.length; j += 3) {
    const A = ix[j],
      B = ix[j + 1],
      C = ix[j + 2]
    a.fromArray(p, 3 * (A + N))
    b.fromArray(p, 3 * (B + N)).sub(a)
    c.fromArray(p, 3 * (C + N)).sub(a)
    original.crossVectors(c, b)
    for (let k = 0; k < 3; k++) {
      const t = 3 * canonical(ix[j + k])
      sums[t] += original.x
      sums[t + 1] += original.y
      sums[t + 2] += original.z
    }
  }
  for (let i = 0; i < N; i++) {
    a.fromArray(sums, 3 * canonical(i)).normalize()
    if (a.lengthSq() > 0.5) a.toArray(n, 3 * (N + i))
  }
  return true
}

// Keep the original indexed patch as layer zero, then a reversed inner
// patch and rolled edge loops. Periodic inputs have no cut at their seam.
function press(o) {
  const g = o.geometry,
    { position: src, normal: sn, uv } = g.attributes
  const trimmed = g.userData.trimLoops
  const cols = trimmed ? src.count : g.userData.gridCols,
    rows = trimmed ? 1 : g.userData.gridRows,
    N = src.count
  if (!cols || !rows || N !== cols * rows) throw Error('Grid dimensions missing on ' + o.name)
  const same = (a, b) =>
    Math.abs(src.getX(a) - src.getX(b)) +
      Math.abs(src.getY(a) - src.getY(b)) +
      Math.abs(src.getZ(a) - src.getZ(b)) <
    0.001
  let wrapU = !trimmed,
    wrapV = !trimmed
  for (let j = 0; j < rows; j++) wrapU &&= same(j * cols, (j + 1) * cols - 1)
  for (let i = 0; i < cols; i++) wrapV &&= same(i, (rows - 1) * cols + i)
  const gauge = g.userData.mm ?? stock[o.name] ?? 1.05
  const rev = g.index.array[1] === cols
  const loops = []
  const line = (count, fn) => Array.from({ length: count }, (_, i) => fn(i))
  if (trimmed) {
    // The cutting die supplied ordered outer and inner boundaries. An
    // aperture is wound opposite the outer contour and rolled identically.
    loops.push(...trimmed)
    delete g.userData.trimLoops
  } else if (wrapU && !wrapV) {
    loops.push(
      line(cols - 1, (i) => i),
      line(cols - 1, (i) => N - 1 - i),
    )
  } else if (wrapV && !wrapU) {
    loops.push(
      line(rows - 1, (j) => (j + 1) * cols - 1),
      line(rows - 1, (j) => N - (j + 1) * cols),
    )
  } else if (!wrapU && !wrapV) {
    loops.push([
      ...line(cols - 1, (i) => i),
      ...line(rows - 1, (j) => (j + 1) * cols - 1),
      ...line(cols - 1, (i) => N - 1 - i),
      ...line(rows - 1, (j) => N - (j + 1) * cols),
    ])
  }
  // A lanced slot spans one quad across, retaining every vertex in
  // the sheet. Its border runs opposite the outside hem. A continuous
  // rolled edge carries that cut through the full wall thickness.
  if (g.userData.slot) {
    const {column, bottom, top} = g.userData.slot
    if (column < 1 || column > cols-3 || bottom < 1 || top > rows-2 ||
        top <= bottom || wrapU || wrapV) throw Error('Invalid slot in '+o.name)
    const border = [
      ...line(top-bottom+1, j => (bottom+j)*cols+column),
      ...line(top-bottom+1, j => (top-j)*cols+column+1),
    ]
    loops.push(border)
    const old = g.index.array, filtered = []
    for (let i=0;i<old.length;i+=6) {
      const cell=i/6, j=Math.floor(cell/(cols-1))
      if (cell%(cols-1)===column && j>=bottom && j<top) continue
      for (let k=0;k<6;k++) filtered.push(old[i+k])
    }
    g.setIndex(filtered)
    g.userData.outerIndices=filtered.length
  }
  if (rev) for (let loop of loops) loop.reverse()
  const border = loops.reduce((a, t) => a + t.length, 0)
  // The exposed edges get two samples per quarter-circle. The original
  // outer and inner edges are both tangents to the roll. Concealed ribs
  // keep a single step so the extra vertices go to visible contours.
  const fine = o.material.name === 'Pearl ivory' ||
    /^(Safety glass|Lens|Prismatic cover|Reverse prismatic cover|Indicator|Amber lens|Rub strip|Injection moulded wrap|Moulding return|Bumper end|Intake throat|Wrap corner|Plate well|Mirror|Door card|Rim barrel|Rolled rim|Dish|Gasket|Plate$)/.test(o.name)
  const rings = fine && gauge > 0.48 ? 4 : 2
  const count = N * 2 + border * rings
  const p = new Float32Array(count * 3),
    n = p.slice(),
    tex = new Float32Array(2 * count)
  const ix = Array.from(g.index.array)
  p.set(src.array)
  n.set(sn.array)
  tex.set(uv.array)
  tex.set(uv.array, N * 2)
  const P = (i) => new V().fromArray(p, 3 * i),
    M = (i) => new V().fromArray(n, 3 * i)
  const stitch = (a, b) => {
    const v = M(a).add(M(b)).normalize()
    if (v.lengthSq() < 0.9) v.copy(M(a))
    v.toArray(n, 3 * a)
    v.toArray(n, 3 * b)
    P(a).toArray(p, 3 * b)
  }
  if (wrapU) for (let j = 0; j < rows; j++) stitch(j * cols, (j + 1) * cols - 1)
  if (wrapV) for (let i = 0; i < cols; i++) stitch(i, N - cols + i)
  const inner = new V(),
    v = new V()
  for (let i = 0; i < N; i++) {
    const k = i * 3
    inner.fromArray(p, k)
    v.fromArray(n, k)
    // Glass, steel and plastics keep independent inner and outer skins.
    inner.addScaledVector(v, -gauge).toArray(p, (i + N) * 3)
    v.negate().toArray(n, (i + N) * 3)
  }
  const fair = fairOffset(p, n, ix, cols, rows, wrapU, wrapV, gauge)
  function quad(a, b, c, d) {
    ix.push(a, b, c, a, c, d)
  }
  for (let j = 0; j < g.index.count; j += 6) {
    quad(ix[j] + N, ix[j + 5] + N, ix[j + 2] + N, ix[j + 1] + N)
  }
  // Sweep the lip in the plane normal to its edge. Both halves meet a
  // straight web, with a locally limited radius around tight bends.
  let start = 2 * N
  for (let loop of loops) {
    const l = loop.length
    for (let j = 0; j < l; j++) {
      const index = loop[j],
        before = loop[(j + l - 1) % l],
        after = loop[(j + 1) % l]
      const u = P(index),
        axis = fair
          ? u
              .clone()
              .sub(P(index + N))
              .normalize()
          : M(index)
      const a = u.clone().sub(P(before)),
        b = P(after).sub(u)
      const r = min(rings === 4 ? 0.82 : 0.38, (rings === 4 ? 0.32 : 0.21) * gauge, 0.21 * a.length(), 0.21 * b.length())
      const rim = a.normalize().add(b.normalize()).normalize().cross(axis).normalize()
      if (rim.lengthSq() < 0.5) rim.copy(b).cross(axis).normalize()
      if (rim.lengthSq() < 0.5) rim.copy(axis)
      const m = (j + 1) % l
      let last = index, next = after
      for (let k = 0; k < rings; k++) {
        const id = start + j + k * l, peer = start + m + k * l
        const back = k >= rings / 2
        const theta = Math.PI * (back ? rings - k : k + 1) / rings
        const lift = Math.sin(theta), tangent = Math.cos(theta)
        const depth = r * (1 - tangent)
        u.clone().addScaledVector(axis, back ? depth - gauge : -depth)
          .addScaledVector(rim, r * lift).toArray(p, 3 * id)
        rim.clone().multiplyScalar(lift)
          .addScaledVector(axis, (back ? -1 : 1) * (rings === 4 ? tangent : 0.22))
          .normalize().toArray(n, 3 * id)
        tex.set([j / l, back ? 1 - depth / gauge : depth / gauge], 2 * id)
        quad(next, last, id, peer)
        last = id
        next = peer
      }
      quad(next, last, N + index, N + after)
    }
    start += l * rings
  }
  finish(g, p, n, tex, ix)
  Object.assign(g.userData, { mm: gauge, outerVertices: N, periodicU: wrapU, periodicV: wrapV, rimSegments: rings + 1 })
}
export function giveThickness(root) {
  root.traverse((o) => {
    if (!o.isMesh) return
    const g = o.geometry
    if (g.userData.closed) return
    if (g.userData.gridCols || g.userData.trimLoops) press(o)
    else if (g.type === 'TubeGeometry') closeTube(g)
  })
}
