// Run with node checks/solids.mjs. This audit reads only the assembled model.
// Test edge incidence after welding split render vertices, independently of
// the builder's 'closed' flag. Parts remain independent at assembly seams.
import fs from 'node:fs'
import * as T from 'three'
import { car } from '../model.mjs'
const eps = 0.0003,
  volEps = 1e-6
const round = (x, d = 5) => Number(x.toFixed(d))
const vec = () => new T.Vector3()
const fixtures = new Set([
  'Bonnet skin',
  'Roof',
  'Front skin',
  'Rear skin',
  'Wing',
  'Quarter',
  'Fender crown',
  'Arch flare',
  'Arch fold',
  'Wheel tub',
  'Liftgate',
  'Door return',
  'Safety glass',
  'Lens',
  'Prismatic cover',
  'Amber lens',
  'Reflector housing',
  'Scalloped reflector',
  'Injection moulded wrap',
  'Intake throat',
  'Plate well',
  'Wrap corner',
  'Bumper end',
  'Moulding return',
  'Repeater cover',
  'Indicator',
  'Radial tire',
  'Plate',
  'Battery case',
])
const totals = {
  meshes: 0,
  renderVertices: 0,
  triangles: 0,
  weldedVertices: 0,
  edges: 0,
  gridShells: 0,
  boundaryEdges: 0,
  nonmanifoldEdges: 0,
  windingEdges: 0,
  collapsedTriangles: 0,
  flatTriangles: 0,
  openMeshes: 0,
  zeroVolumeMeshes: 0,
  negativeVolumeMeshes: 0,
  nonfiniteVertices: 0,
  shells: 0,
  zeroVolumeShells: 0,
  negativeVolumeShells: 0,
}
const report = {
  method: {
    positionWeldMM: eps,
    zeroVolumeMM3: volEps,
    scope:
      'Each named mesh separately, in assembled millimetres. Boundary edges have one incident face. Nonmanifold edges have more than two. Winding edges have two faces running the same way.',
    volume:
      'Signed tetrahedron sum per mesh and per connected shell. For open surfaces this is diagnostic only. Collapsed welded triangles are excluded. A negative sum can indicate inverted orientation.',
    sections:
      'Paired outer and inner grid node distances in the assembled mesh. Each sample ray starts on the first triangle of a sampled grid cell and follows its inward face normal to the first intersection with the inner layer of that part.',
    projection:
      'Projection is the length of the paired displacement resolved along the exterior vertex normal. This is distinct from a ray thickness. Small projections indicate oblique offsets on tight radii.',
    curvature:
      'Flags non-positive projected triangle area during the full linear sweep from the original to the offset layers. Minimum area ratio is evaluated analytically. Possible tight-radius folds are separate from boundary and connectivity tests.',
    limits:
      'Does not test inter-part gaps, collisions, vertex-only contacts, self-intersection, manufacturing tolerances or physical gauge.',
  },
  totals,
  gauge: {
    nodes: 0,
    nominalMinMM: Infinity,
    nominalMaxMM: 0,
    pairedMinMM: Infinity,
    pairedMaxMM: 0,
    largestGaugeErrorMM: 0,
    minimumProjectedRatio: 1,
    projectionBelow75pct: 0,
    outwardOffsets: 0,
    oblique: [],
  },
  curvature: { triangles: 0, flagged: 0, areaMM2: 0, flaggedAreaMM2: 0, parts: [] },
  issues: [],
  fixtures: [],
  thicknessOutliers: [],
  groups: {},
}
const gridCount = new Map()
const readPosition = (a, i, p) => p.fromArray(a, 3 * i)
const matrix = new T.Matrix4()
function transformed(o) {
  const src = o.geometry.attributes.position,
    out = new Float64Array(src.count * 3)
  matrix.makeScale(1000, 1000, 1000).multiply(o.matrixWorld)
  const p = vec()
  for (let i = 0; i < src.count; i++) {
    p.fromBufferAttribute(src, i)
      .applyMatrix4(matrix)
      .toArray(out, 3 * i)
    if (!Number.isFinite(p.lengthSq())) totals.nonfiniteVertices++
  }
  return out
}
// Coarse bins and a metric test on candidate neighbours avoid rounding a
// point to opposite sides of a cell boundary. Hash collisions use chains.
function weld(xyz) {
  const n = xyz.length / 3,
    heads = new Map(),
    links = new Uint32Array(n),
    ids = new Uint32Array(n)
  const hash = (x, y, z) => Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)
  const pitch = 0.05,
    limit = eps * eps
  let count = 0
  for (let i = 0; i < n; i++) {
    const a = i * 3,
      x = xyz[a],
      y = xyz[a + 1],
      z = xyz[a + 2]
    if (!Number.isFinite(x + y + z)) throw new Error('Non-finite mesh coordinate found before welding')
    let found = -1
    const X = Math.floor((x + eps) / pitch),
      Y = Math.floor((y + eps) / pitch),
      Z = Math.floor((z + eps) / pitch)
    find: for (let j = Math.floor((x - eps) / pitch); j <= X; j++)
      for (let k = Math.floor((y - eps) / pitch); k <= Y; k++)
        for (let l = Math.floor((z - eps) / pitch); l <= Z; l++) {
          for (let r = (heads.get(hash(j, k, l)) || 0) - 1; r >= 0; r = links[r] - 1) {
            const b = 3 * r
            if ((xyz[b] - x) ** 2 + (xyz[b + 1] - y) ** 2 + (xyz[b + 2] - z) ** 2 <= limit) {
              found = r
              break find
            }
          }
        }
    ids[i] = found < 0 ? i : found
    if (found < 0) {
      count++
      const h = hash(Math.floor(x / pitch), Math.floor(y / pitch), Math.floor(z / pitch))
      links[i] = heads.get(h) || 0
      heads.set(h, i + 1)
    }
  }
  return { ids, count }
}
function examine(o, p, id) {
  const g = o.geometry,
    ix = g.index?.array,
    n = p.length / 3,
    num = ix?.length ?? n
  const { ids, count } = weld(p)
  const edges = new Map(),
    parents = new Int32Array(n).fill(-1),
    seen = new Uint8Array(n),
    shellVolume = new Float64Array(n)
  let shells = 0
  const root = (i) => {
    while (parents[i] >= 0) {
      let j = parents[i]
      if (parents[j] >= 0) parents[i] = parents[j]
      i = j
    }
    return i
  }
  function pair(i, j) {
    const a = i < j,
      key = a ? i * n + j : j * n + i
    edges.set(key, (edges.get(key) || 0) + (a ? 1 : 65536))
    if (!seen[i]) {
      seen[i] = 1
      shells++
    }
    if (!seen[j]) {
      seen[j] = 1
      shells++
    }
    let r = root(i),
      s = root(j)
    if (r !== s) {
      if (parents[r] > parents[s]) [r, s] = [s, r]
      parents[r] += parents[s]
      parents[s] = r
      shellVolume[r] += shellVolume[s]
      shells--
    }
  }
  const origin = vec().fromArray(p)
  const a = vec(),
    b = vec(),
    c = vec(),
    normal = vec()
  const at = (i) => ids[ix ? ix[i] : i]
  let collapsed = 0,
    flat = 0,
    volume = 0,
    area = 0
  for (let t = 0; t < num; t += 3) {
    const i = at(t),
      j = at(t + 1),
      k = at(t + 2)
    if (i === j || j === k || i === k) {
      collapsed++
      continue
    }
    pair(i, j)
    pair(j, k)
    pair(k, i)
    readPosition(p, i, a).sub(origin)
    readPosition(p, j, b).sub(origin)
    readPosition(p, k, c).sub(origin)
    const tetrahedron = a.dot(normal.crossVectors(b, c)) / 6
    volume += tetrahedron
    shellVolume[root(i)] += tetrahedron
    const ar = normal.crossVectors(b.sub(a), c.sub(a)).length() / 2
    area += ar
    if (ar < 1e-10) flat++
  }
  let boundary = 0,
    winding = 0,
    nonmanifold = 0,
    length = 0,
    longest = 0,
    example
  for (const [key, e] of edges) {
    const f = e & 65535,
      r = e >>> 16
    if (f + r === 1) {
      boundary++
      const i = Math.floor(key / n),
        j = key - i * n
      const d = readPosition(p, i, a).distanceTo(readPosition(p, j, b))
      if (d > longest) {
        longest = d
        example = [a.toArray().map((x) => round(x, 3)), b.toArray().map((x) => round(x, 3))]
      }
      length += d
    } else if (f + r > 2) nonmanifold++
    else if (f !== r) winding++
  }
  let zeroVolumeShells = 0,
    negativeVolumeShells = 0
  for (let k = 0; k < n; k++) {
    if (!seen[k] || parents[k] >= 0) continue
    if (Math.abs(shellVolume[k]) <= volEps) zeroVolumeShells++
    if (shellVolume[k] < -volEps) negativeVolumeShells++
  }
  const zero = Math.abs(volume) <= volEps,
    negative = volume < -volEps
  const stats = {
    meshes: 1,
    renderVertices: n,
    triangles: num / 3,
    weldedVertices: count,
    edges: edges.size,
    gridShells: g.userData.outerVertices ? 1 : 0,
    boundaryEdges: boundary,
    nonmanifoldEdges: nonmanifold,
    windingEdges: winding,
    collapsedTriangles: collapsed,
    flatTriangles: flat,
    openMeshes: +!!boundary,
    zeroVolumeMeshes: +zero,
    negativeVolumeMeshes: +negative,
    zeroVolumeShells,
    negativeVolumeShells,
    shells,
  }
  const group = (report.groups[o.parent.name] ??= {})
  for (const [key, value] of Object.entries(stats)) {
    totals[key] += value
    group[key] = (group[key] || 0) + value
  }
  const size = { areaMM2: round(area, 3), signedVolumeMM3: round(volume), shells }
  if (
    boundary ||
    nonmanifold ||
    winding ||
    zero ||
    negative ||
    collapsed ||
    flat ||
    zeroVolumeShells ||
    negativeVolumeShells
  ) {
    report.issues.push({
      id,
      type: g.type,
      zeroVolumeShells,
      negativeVolumeShells,
      boundary,
      nonmanifold,
      winding,
      collapsed,
      flat,
      ...size,
      boundaryLengthMM: round(length),
      longestBoundaryMM: round(longest),
      example,
    })
  }
  return size
}

function gauge(o, p, id, size) {
  const g = o.geometry,
    { outerVertices: n, gridCols: w, gridRows: h, mm } = g.userData
  if (!n) return
  let lo = Infinity,
    hi = 0,
    sum = 0
  const a = vec(),
    b = vec(),
    c = vec()
  const summary = report.gauge,
    normalMatrix = new T.Matrix3().getNormalMatrix(o.matrixWorld)
  let minRatio = 1,
    small = 0
  for (let i = 0; i < n; i++) {
    const d = readPosition(p, i, a).distanceTo(readPosition(p, i + n, b))
    const projection = a
      .sub(b)
      .dot(c.fromBufferAttribute(g.attributes.normal, i).applyNormalMatrix(normalMatrix))
    if (projection <= 0) summary.outwardOffsets++
    if (projection < 0.75 * mm) small++
    minRatio = Math.min(minRatio, projection / mm)
    lo = Math.min(lo, d)
    hi = Math.max(hi, d)
    sum += d
  }
  const s = {
    id,
    nominalMM: mm,
    pairedMinMM: round(lo),
    pairedMeanMM: round(sum / n),
    pairedMaxMM: round(hi),
    projectedMinimumMM: round(mm * minRatio),
    projectionBelow75pct: small,
  }
  summary.nodes += n
  summary.nominalMinMM = Math.min(summary.nominalMinMM, mm)
  summary.nominalMaxMM = Math.max(summary.nominalMaxMM, mm)
  summary.pairedMinMM = Math.min(summary.pairedMinMM, lo)
  summary.pairedMaxMM = Math.max(summary.pairedMaxMM, hi)
  summary.largestGaugeErrorMM = Math.max(summary.largestGaugeErrorMM, Math.abs(mm - lo), Math.abs(mm - hi))
  summary.minimumProjectedRatio = Math.min(summary.minimumProjectedRatio, minRatio)
  summary.projectionBelow75pct += small
  if (small) summary.oblique.push(s)
  if (Math.max(Math.abs(mm - lo), Math.abs(mm - hi)) > 0.002) report.thicknessOutliers.push(s)
  const nix = g.userData.outerIndices ?? (w - 1) * (h - 1) * 6,
    ix = g.index.array
  const normal = vec(),
    curvature = report.curvature,
    D = vec(),
    E = vec(),
    F = vec(),
    crossTerm = vec(),
    end = vec()
  let changed = 0,
    cover = 0,
    total = 0
  let minArea = 1
  for (let t = 0; t < nix; t += 3) {
    readPosition(p, ix[t], a)
    readPosition(p, ix[t + 1], b).sub(a)
    readPosition(p, ix[t + 2], c).sub(a)
    readPosition(p, ix[t] + n, D)
    readPosition(p, ix[t + 1] + n, E).sub(D)
    readPosition(p, ix[t + 2] + n, F).sub(D)
    normal.crossVectors(b, c)
    const area = normal.length() / 2
    total += area
    if (area < 1e-10) continue
    // Interpolate edges with t. Their cross product projected onto the
    // exterior face is quadratic, so check both endpoints and its minimum.
    const r1 = end.crossVectors(E, F).dot(normal) / normal.lengthSq()
    const mixed = crossTerm.crossVectors(b, F).add(end.crossVectors(E, c)).dot(normal) / normal.lengthSq()
    const q = 1 + r1 - mixed,
      l = mixed - 2
    const lowest = q > 0 && l < 0 && -l < 2 * q ? 1 - (l * l) / (4 * q) : Math.min(1, r1)
    minArea = Math.min(minArea, lowest)
    if (lowest <= 0) {
      changed++
      cover += area
    }
  }
  curvature.minimumAreaRatio = Math.min(curvature.minimumAreaRatio ?? 1, minArea)
  curvature.triangles += nix / 3
  curvature.areaMM2 += total
  curvature.flagged += changed
  curvature.flaggedAreaMM2 += cover
  if (changed)
    curvature.parts.push({
      id,
      triangles: changed,
      outerAreaMM2: round(cover, 3),
      percentOfPart: round((100 * cover) / total, 4),
    })
  if (!fixtures.has(o.name)) return
  const probes = [],
    ray = new T.Ray(),
    point = vec()
  for (const [u, v] of [
    [0.22, 0.36],
    [0.5, 0.5],
    [0.78, 0.64],
  ]) {
    const cell = Math.floor(v * (h - 1)) * (w - 1) + Math.floor(u * (w - 1))
    const i = 6 * cell
    readPosition(p, ix[i], a)
    readPosition(p, ix[i + 1], b)
    readPosition(p, ix[i + 2], c)
    ray.origin
      .copy(a)
      .add(b)
      .add(c)
      .multiplyScalar(1 / 3)
    ray.direction.crossVectors(c.sub(a), b.sub(a)).normalize()
    let distance = Infinity
    for (let t = nix; t < 2 * nix; t += 3) {
      readPosition(p, ix[t], a)
      readPosition(p, ix[t + 1], b)
      readPosition(p, ix[t + 2], c)
      if (ray.intersectTriangle(a, b, c, false, point))
        distance = Math.min(distance, point.distanceTo(ray.origin))
    }
    probes.push({
      xyzMM: ray.origin.toArray().map((x) => round(x, 2)),
      depthMM: Number.isFinite(distance) ? round(distance) : null,
    })
  }
  report.fixtures.push({ ...s, ...size, probes })
}
car.updateMatrixWorld(true)
car.traverse((o) => {
  if (!o.isMesh) return
  const base = o.parent.name + '/' + o.name,
    num = (gridCount.get(base) || 0) + 1
  gridCount.set(base, num)
  const id = base + ' #' + num,
    p = transformed(o),
    size = examine(o, p, id)
  gauge(o, p, id, size)
})
report.gauge.oblique.sort((a, b) => b.projectionBelow75pct - a.projectionBelow75pct)
const curvature = report.curvature
curvature.parts.sort((a, b) => b.outerAreaMM2 - a.outerAreaMM2)
curvature.percentOfGridArea = round((100 * curvature.flaggedAreaMM2) / curvature.areaMM2, 5)
console.log('Offset curvature warnings', curvature.flagged, curvature.percentOfGridArea, '% of pressed area')
report.probeMisses = report.fixtures.reduce(
  (s, f) => s + f.probes.filter((p) => p.depthMM === null).length,
  0,
)
fs.writeFileSync(new URL('solids.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
console.log(totals)
console.log(
  'Fixture meshes',
  report.fixtures.length,
  'Missed rays',
  report.probeMisses,
  'Gauge outliers',
  report.thicknessOutliers.length,
)
for (const row of report.issues
  .filter((s) => s.boundary || s.winding || s.nonmanifold || Math.abs(s.signedVolumeMM3) < volEps)
  .slice(0, 16))
  console.log(row.id, row.boundary, row.nonmanifold, row.winding, row.signedVolumeMM3)
