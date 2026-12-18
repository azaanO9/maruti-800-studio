// Wheel coordinates use millimetres, +h outboard, a=0 at twelve o'clock.
// A single welded quad sheet can carry both the four hub fasteners and the
// twelve rounded ventilation piercings without cutting the circular pressings.
import * as T from 'three'

const { sin, cos, PI, abs, max, hypot } = Math
const tau = PI * 2
const cycle = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i / n))
const lerp = (a, b, t) => a + t * (b - a)

function shell() {
  const positions = [],
    faces = [],
    shared = new Map()
  function node(p) {
    const i = positions.length / 3
    positions.push(...p)
    return i
  }
  // A sector edge is also used by its two neighbours and the lathed rows.
  function weld(p) {
    const key = p.map((x) => Math.round(x * 1e5)).join('/')
    if (!shared.has(key)) shared.set(key, node(p))
    return shared.get(key)
  }
  function quad(a, b, c, d) {
    faces.push(a, b, c, a, c, d)
  }
  function join(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      quad(a[i], a[j], b[j], b[i])
    }
  }
  function connect(rows, close = false) {
    for (let i = 1; i < rows.length; i++) join(rows[i - 1], rows[i])
    if (close) join(rows.at(-1), rows[0])
  }
  function finish() {
    const geo = new T.BufferGeometry()
    const delta = (v, i) => v.fromArray(positions, i * 3).sub(origin)
    const a = new T.Vector3(),
      b = new T.Vector3(),
      c = new T.Vector3()
    const origin = new T.Vector3().fromArray(positions)
    let vol = 0
    for (let i = 0; i < faces.length; i += 3)
      vol += delta(a, faces[i]).dot(delta(b, faces[i + 1]).cross(delta(c, faces[i + 2])))
    // The left and right wheel coordinates have opposite handedness.
    if (vol < 0)
      for (let i = 0; i < faces.length; i += 6) [faces[i + 1], faces[i + 5]] = [faces[i + 5], faces[i + 1]]
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setIndex(faces)
    // Weight the two triangles of each quad together. Independent triangle
    // normals gave the rounded edges a diagonal bias at the narrow highlights.
    const normals = new Float32Array(positions.length)
    for (let i = 0; i < faces.length; i += 6) {
      const d1 = a.fromArray(positions, 3 * faces[i + 2]).sub(b.fromArray(positions, 3 * faces[i]))
      const d2 = b.fromArray(positions, 3 * faces[i + 5]).sub(c.fromArray(positions, 3 * faces[i + 1]))
      const n = d1.cross(d2)
      n.multiplyScalar((n.length() || 1) ** -0.72)
      for (const j of [i, i + 1, i + 2, i + 5]) {
        const k = faces[j] * 3
        normals[k] += n.x
        normals[k + 1] += n.y
        normals[k + 2] += n.z
      }
    }
    geo.setAttribute('normal', new T.BufferAttribute(normals, 3))
    geo.normalizeNormals()
    Object.assign(geo.userData, { quad: true, closed: true })
    return geo
  }
  return { node, weld, quad, join, connect, finish }
}

// Revolve a closed, annular section. An optional third value per station
// controls a non-circular surface such as the flats of a wheel nut.
export function turned(section, n, frame, shape = (r) => r) {
  const mesh = shell()
  const capped = section[0][0] === 0 && section.at(-1)[0] === 0
  const rows = (capped ? section.slice(1, -1) : section).map(([r, h, f = 0]) =>
    cycle(n, (i, t) => mesh.node(frame(tau * t, shape(r, tau * t, f, i), h))),
  )
  mesh.connect(rows, !capped)
  if (capped) {
    const lower = mesh.node(frame(0, 0, section[0][1]))
    const upper = mesh.node(frame(0, 0, section.at(-1)[1]))
    const lo = rows[0],
      hi = rows.at(-1)
    for (let i = 0; i < n; i += 2) {
      mesh.quad(lower, lo[(i + 2) % n], lo[i + 1], lo[i])
      mesh.quad(upper, hi[i], hi[i + 1], hi[(i + 2) % n])
    }
  }
  return mesh.finish()
}

// Closed radiused castings follow the wheel axis. Keep the axial and angular
// sections tangent through the bends, independent of wheel handedness.
export function arcBody(p, a, b, inner, outer, h, depth, n, fillet) {
  const mesh = shell()
  const r = (inner + outer) * 0.5
  const half = [(b - a) * r * 0.5, (outer - inner) * 0.5, depth * 0.5]
  const radius = Math.min(fillet, Math.min(...half) * 0.89)
  const core = half.map((v) => v - radius)
  const stations = half.map((v, k) => {
    const end = core[k]
    const divisions = k === 0 ? n : 1
    return [
      -v,
      -v + 0.57 * radius,
      ...cycle(divisions + 1, (i) => lerp(-end, end, i / divisions)),
      v - 0.57 * radius,
      v,
    ]
  })
  function point(xyz) {
    const base = xyz.map((v, i) => Math.sign(v) * Math.min(abs(v), core[i]))
    const d = xyz.map((v, i) => v - base[i]),
      scale = radius / hypot(...d)
    const [x, y, z] = base.map((v, i) => v + d[i] * scale)
    return mesh.weld(p((a + b) * 0.5 + x / r, r + y, h - depth * 0.5 + z))
  }
  for (let k = 0; k < 3; k++)
    for (let sign of [-1, 1]) {
      const i = (k + 1) % 3,
        j = (k + 2) % 3
      const table = stations[j].map((v) =>
        stations[i].map((u) => {
          const xyz = []
          xyz[k] = sign * half[k]
          xyz[i] = u
          xyz[j] = v
          return point(xyz)
        }),
      )
      for (let v = 1; v < table.length; v++)
        for (let u = 1; u < table[v].length; u++) {
          const next = table[v],
            last = table[v - 1]
          if (sign === 1) mesh.quad(last[u - 1], last[u], next[u], next[u - 1])
          else mesh.quad(last[u - 1], next[u - 1], next[u], last[u])
        }
    }
  return mesh.finish()
}

function pressedCentre(p) {
  const mesh = shell()
  const n = 120
  const circle = (r, h) => cycle(n, (_, t) => mesh.weld(p(tau * t, r, h)))
  const band = (rows) => mesh.connect(rows.map(([r, h]) => circle(r, h)))
  // Map the inside of each square cell onto the pierced edge. At the cell
  // boundary, the angular spacing exactly matches the lathed rings.
  function pierced(count, rings, bore) {
    const m = n / count
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count
      const rows = rings.map(([size, depth, blend]) =>
        cycle(m * 4, (j) => {
          const t = -1 + (2 * (j % m)) / m
          const [u, v] = [
            [t, -1],
            [1, t],
            [-t, 1],
            [-1, -t],
          ][Math.floor(j / m)]
          const [angle, r, h] = bore(u, v, size, depth, blend)
          const xyz = p(a + angle, r, h)
          return blend === 1 ? mesh.weld(xyz) : mesh.node(xyz)
        }),
      )
      mesh.connect(rows)
    }
  }
  // Lug holes, raised register, conical nut sockets and a flat mounting land.
  pierced(
    4,
    [
      [21, 0, 1],
      [21, 0, 0.49],
      [20, 0, 0.18],
      [18.9, 0, 0.03],
      [17.2, 62.5],
      [15, 60.7],
      [12, 60.1],
      [10.4, 60],
      [9.7, 59.7],
      [6.3, 57.2],
      [6.3, 56],
      [11, 56],
      [17, 56],
      [20, 56, 0.21],
      [20, 56, 0.65],
      [20, 56, 1],
    ],
    (u, v, size, depth, blend = 0) => {
      const scale = size / hypot(u, v)
      const r = lerp(hypot(u * scale, 57 + v * scale), 56.5 + 26.5 * v, blend)
      const angle = lerp(Math.atan2(u * scale, 57 + v * scale), (u * PI) / 4, blend)
      const h =
        depth || 63.2 + 2.7 * Math.exp(-((r - 76) ** 2) / 170) - 1.65 * Math.exp(-((r - 36) ** 2) / 90)
      return [angle, r, h]
    },
  )
  const front = (r) => 63.2 + 2.7 * Math.exp(-((r - 76) ** 2) / 170) - 1.65 * Math.exp(-((r - 36) ** 2) / 90)
  band([
    [30, 56],
    [28.7, 56.6],
    [28.7, 61.1],
    [29.1, 61.8],
    [30, front(30)],
  ])
  band([
    [83, front(83)],
    [86, 63.4],
    [90, 60.4],
    [94, 55.2],
    [97.5, 49.2],
    [100, 46.2],
    [102, 44.7],
  ])
  band([
    [102, 41.7],
    [99, 43.5],
    [95, 47.9],
    [91, 53.9],
    [87, 55.5],
    [83, 56],
  ])

  // The drawn edge curls toward the brakes. Both faces share continuous
  // edge loops around each return lip.
  pierced(
    12,
    [
      [1, 43, 1],
      [1.22, 43, 0.45],
      [1.17, 42.9, 0.09],
      [1.07, 42.3, 0],
      [1, 41, 0],
      [0.968, 39, 0],
      [0.97, 35.4, 0],
      [1, 35, 0],
      [1.1, 35, 0],
      [1.118, 38.5, 0],
      [1.16, 39.8, 0],
      [1.22, 40, 0.16],
      [1.2, 40, 0.58],
      [1, 40, 1],
    ],
    (u, v, size, depth, blend) => {
      const f = size / (abs(u) ** 2.6 + abs(v) ** 2.6) ** (1 / 2.6)
      const r = lerp(120 + v * 11.2 * f, 120 + 18 * v, blend)
      const angle = lerp(0.136 * u * f, (u * PI) / 12, blend)
      const h = depth + 1.7 * max(0, 1 - (r - 102) / 5) ** 2 + 1.2 * max(0, 1 - (138 - r) / 4) ** 2
      return [angle, r, h]
    },
  )
  band([
    [138, 44.2],
    [139.5, 46.2],
    [141, 46.7],
    [141.5, 43.1],
    [138, 41.2],
  ])
  return mesh.finish()
}

function wheelSteel({ g, p, add, satin, steel, seal, graphite, dark, cyl, oxided }) {
  const turn = (n, m, section, k = 120, frame = p, shape) => add(g, n, turned(section, k, frame, shape), m)
  // Rolled 12 inch bead seats and the offset drop centre. The steel
  // pressing is welded to the inboard wall and nests behind the lip.
  turn('Rim barrel', satin, [
    [156, -63],
    [158, -63.8],
    [158.8, -62.6],
    [158.4, -61],
    [155, -60],
    [153.25, -58],
    [152.4, -54],
    [151.8, -42],
    [152.5, -39],
    [152, -36],
    [143, -28],
    [139.7, -24],
    [138.6, -19],
    [138.6, 20],
    [140.2, 27],
    [145, 33],
    [149.5, 36],
    [151.8, 40],
    [152.6, 44],
    [152.4, 54],
    [153.6, 58],
    [156, 60.2],
    [158, 61.2],
    [158.6, 63.1],
    [157.4, 64.4],
    [155.6, 64.4],
    [153, 63.6],
    [150.9, 61.9],
    [149.4, 59.3],
    [148.3, 52],
    [146, 48.8],
    [143, 46.9],
    [139.5, 46.3],
    [138.7, 44.6],
    [138.3, 37.4],
    [136, 31],
    [135.1, 27],
    [135.1, -21],
    [136.6, -26],
    [140.4, -30.7],
    [148.7, -38.4],
    [149.4, -53],
    [150.2, -57],
    [151.6, -60],
    [154.5, -62.6],
  ])
  turn('Rolled rim', steel, [
    [153, 63.5],
    [154.8, 62.8],
    [158, 62],
    [158.9, 63.1],
    [158.3, 64.6],
    [157, 65.3],
    [155.4, 65.5],
    [154, 65.1],
    [153.2, 64.5],
  ])
  add(g, 'Dish', pressedCentre(p), satin)

  // Register and domed grease shield, spun from thin metal over a press lip.
  turn(
    'Grease cap',
    oxided,
    [
      [25, 56],
      [28.3, 56],
      [28.7, 59],
      [28.7, 61],
      [32, 61.7],
      [33.3, 62.5],
      [33.6, 63.7],
      [33, 64.6],
      [30, 64.7],
      [25, 62.2],
    ],
    72,
  )
  turn(
    'Grease cap lip',
    steel,
    [
      [26, 59],
      [27.5, 59],
      [28.2, 62.9],
      [31.2, 63.5],
      [31.8, 64.2],
      [31.8, 65.4],
      [31.4, 66],
      [30.5, 66.3],
      [27, 66.6],
      [26.3, 66.4],
      [26, 65.5],
    ],
    72,
  )
  turn(
    'Cap crown',
    satin,
    [
      [0, 78.8],
      [4.3, 78.75],
      [13, 78.2],
      [21.3, 76.8],
      [24.5, 75.6],
      [25.3, 74.3],
      [25.4, 69],
      [24.1, 67.5],
      [25.1, 65.4],
      [27.6, 65.2],
      [28.6, 66],
      [28.6, 67],
      [27.5, 68.4],
      [27.2, 69.7],
      [27.2, 74.2],
      [26.7, 75.8],
      [25.5, 77],
      [23.6, 78.2],
      [19.2, 79.3],
      [12, 80.2],
      [5, 80.6],
      [0, 80.68],
    ],
    72,
  )

  for (let i = 0; i < 4; i++) {
    const a = (tau * i) / 4
    const at = (t, r, h) => {
      const center = p(a, 57, h)
      return [center[0] + r * sin(a + t), center[1] + r * cos(a + t), center[2]]
    }
    turn(
      'Seat',
      oxided,
      [
        [5.9, 57.7],
        [6.27, 57.2],
        [7, 57.5],
        [10.8, 59.8],
        [11.9, 60],
        [12, 60.5],
        [11.6, 61],
        [6, 61],
      ],
      28,
      at,
    )
    // Hexagon flats roll into a circular chamfer at both ends. The inner
    // diameter stays round for the stud shank, which is a separate part.
    const hexAngle = (i) => ((Math.floor(i / 6) + [0.021, 0.11, 0.355, 0.645, 0.89, 0.979][i % 6]) * PI) / 3
    turn(
      'Lug',
      steel,
      [
        [5.6, 58.2],
        [7.1, 58.2],
        [10.7, 61],
        [11, 61.6],
        [11, 62.7],
        [10.7, 63.1],
        [10.3, 63.5, 1],
        [10.95, 64.3, 1],
        [10.95, 74.7, 1],
        [10.6, 75.4, 1],
        [9.3, 76.2],
        [6.7, 76.2],
        [5.7, 75.6],
      ],
      36,
      (t, r, h) => at(hexAngle(Math.round((t * 36) / tau)), r, h),
      (r, t, f, i) => (f ? (r * cos(PI / 6)) / cos((hexAngle(i) % (PI / 3)) - PI / 6) : r),
    )
    turn(
      'Thread',
      oxided,
      [
        [3.9, 61.5],
        [5.4, 61.5],
        [5.4, 75.7],
        [5.1, 76],
        [5.4, 76.5],
        [5.4, 77.1],
        [5.1, 77.35],
        [5.35, 77.7],
        [4.83, 78.3],
        [3.9, 78.3],
      ],
      18,
      at,
    )
    cyl(g, 'Thread end', dark, at(0, 0, 61.4), at(0, 0, 78.2), 4.05, 18)
  }

  // A snap-in stem between adjacent cooling ports, with a flared rubber
  // grommet and a small knurled cover. It follows the rim's spin pivot.
  const a = PI / 12,
    tilt = -0.18
  const valve = (t, r, h) => {
    const origin = p(
      a,
      137 + h * sin(tilt) + r * cos(t) * cos(tilt),
      42 + h * cos(tilt) - r * cos(t) * sin(tilt),
    )
    return [origin[0] + r * sin(t) * cos(a), origin[1] - r * sin(t) * sin(a), origin[2]]
  }
  turn(
    'Valve',
    seal,
    [
      [1, 0],
      [6, 0],
      [7.8, 1.3],
      [8, 2.8],
      [7.2, 4.2],
      [6, 5],
      [4.7, 7.3],
      [4, 9.5],
      [3.6, 22.2],
      [3.32, 23],
      [1, 23],
    ],
    24,
    valve,
  )
  turn(
    'Valve collar',
    steel,
    [
      [0.9, 22],
      [3.42, 22],
      [3.55, 22.6],
      [3.55, 24.4],
      [3.24, 24.8],
      [0.9, 24.8],
    ],
    20,
    valve,
  )
  turn(
    'Valve dust cover',
    graphite,
    [
      [0.9, 24.2],
      [4.2, 24.2],
      [4.55, 24.8],
      [4.3, 25.7],
      [4.8, 26.4, 1],
      [4.8, 33.9, 1],
      [4.15, 34.5],
      [3.6, 34.8],
      [0.9, 34.8],
    ],
    32,
    valve,
    (r, t, f, i) => (f && i % 2 ? r - 0.55 : r),
  )
  cyl(g, 'Valve stem core', graphite, valve(0, 0, 0), valve(0, 0, 34.8), 1.1, 12)
}

// Crown radius and the groove floor, with a gentle round-off toward each
// shoulder. Keep the centre at the original 260 mm static rolling radius.
function crown(h) {
  return 260 - 10.25 * (max(0, abs(h) - 20) / 42) ** 2
}
function groove(h) {
  return crown(h) - 6.1 + 2.45 * (abs(h) / 62) ** 5
}

function tread(p, lane) {
  const mesh = shell()
  const pitch = 78
  const side = Math.sign(lane)
  const [middle, half] = [
    [0, 10.6],
    [23.5, 9.9],
    [49.25, 12.75],
  ][abs(lane)]
  const at = side * middle
  // Rails round each tread block. Two intermediate edge rows roll the
  // rubber into the deep channels and terminate each shallow lateral sipe.
  const count = 4
  const edge = cycle(count * 4, (j) => {
    const k = j % count
    return [
      [k, 0],
      [count, k],
      [count - k, count],
      [0, count - k],
    ][Math.floor(j / count)]
  })
  const absX = [-9.35, -0.93, 0, 0.93, 9.35]
  const along = abs(lane) === 2 ? [-1, -0.49, 0.12, 0.66, 1] : [-1, -0.5, 0, 0.5, 1]
  for (let i = 0; i < pitch; i++) {
    const a = (tau * (i + 0.34 * abs(lane))) / pitch
    function point(x, y, layer) {
      const rounding = (x === 0 || x === count) && (y === 0 || y === count)
      const inset = [0, 0.26, 0.59, 1.1][layer]
      const h = at + along[y] * (half - inset - (rounding ? 1.12 : 0))
      const skew = side ? (h - at) * side * 0.274 : -abs(h) * 0.31
      const arc = absX[x] * (1 - (inset + (rounding ? 1.06 : 0)) / 9.35)
      const sipe = x === 2 && layer >= 2 ? (layer === 2 ? 0.7 : 1.45) : 0
      const r = layer === 0 ? groove(h) - 1.9 : crown(h) - [0, 1.33, 0.48, 0][layer] - sipe
      return mesh.node(p(a + (arc + skew + 0.93 * (1 - 1.1 / 9.35)) / 260, r, h))
    }
    const rings = cycle(4, (layer) => edge.map(([x, y]) => point(x, y, layer)))
    mesh.connect(rings)
    for (const layer of [0, 3]) {
      const idx = cycle(5, () => Array(5))
      for (const [j, [x, y]] of edge.entries()) idx[y][x] = rings[layer][j]
      for (let y = 1; y < count; y++) for (let x = 1; x < count; x++) idx[y][x] = point(x, y, layer)
      for (let y = 0; y < count; y++)
        for (let x = 0; x < count; x++) {
          const A = idx[y][x],
            B = idx[y][x + 1],
            C = idx[y + 1][x + 1],
            D = idx[y + 1][x]
          if (layer === 0) mesh.quad(A, D, C, B)
          else mesh.quad(A, B, C, D)
        }
    }
  }
  return mesh.finish()
}

function shoulder(p) {
  const mesh = shell()
  for (let j = 0; j < 78; j++) {
    const a = (tau * (j + 0.68)) / 78 + 0.016
    const ridge = (height, d) =>
      [
        [-0.016 - d, 230.1, 71.4],
        [-0.009 + d, 230.1, 71.4],
        [0.007 + d, 242, 69],
        [-d, 242, 69],
      ].map(([angle, r, h]) => mesh.node(p(a + angle, r, h + height)))
    const lower = ridge(-0.88, 0.00038),
      upper = ridge(0.44, -0.00013)
    mesh.join(lower, upper)
    mesh.quad(...lower.slice().reverse())
    mesh.quad(...upper)
  }
  // Moulded wear index arrows at each thirteenth shoulder block.
  for (let i = 0; i < 6; i++) {
    const a = (tau * (i + 0.5)) / 6
    const edge = (thickness, scale) =>
      [
        [-4, -3],
        [4, -3],
        [0.46, 3.8],
        [-0.46, 3.8],
      ].map(([x, y]) => mesh.node(p(a + (x * scale) / 215, 216 + y * scale, 73.44 - y * 0.104 + thickness)))
    const base = edge(-0.61, 1),
      face = edge(0.68, 0.94)
    mesh.join(base, face)
    mesh.quad(...base.slice().reverse())
    mesh.quad(...face)
  }
  return mesh.finish()
}

function tyre({ g, p, s, add, rub, label, emboss }) {
  const side = [
    [152.25, 43],
    [152.3, 54],
    [154.5, 58.8],
    [159.7, 61],
    [161.5, 63],
    [164, 64.8],
    [166, 65.9],
    [169, 67],
    [172, 68],
    [177, 69.6],
    [183, 71.4],
    [189, 72.8],
    [196, 73.8],
    [201, 74],
    [208, 73.95],
    [216, 73.45],
    [223, 72.6],
    [230, 71.4],
    [237, 70.2],
    [242, 69],
    [245, 67.3],
    [246.3, 65.6],
    [246.7, 63.3],
    ...[62, 59, 56, 52, 48, 42, 36, 30, 20].map((h) => [groove(h), h]),
  ]
  const inside = [
    [152.25, 39],
    [154.5, 36],
    [158.5, 36],
    [164, 50],
    [169, 57],
    [195, 65.5],
    [218, 65],
    [234, 61],
    [244, 48],
    [247.4, 20],
  ]
  const mirror = (pts) =>
    pts
      .slice()
      .reverse()
      .map(([r, h]) => [r, -h])
  const section = [
    ...side,
    [groove(0), 0],
    ...mirror(side),
    ...inside.map(([r, h]) => [r, -h]),
    [247.4, 0],
    ...inside.slice().reverse(),
  ]
  add(g, 'Radial tire', turned(section, 144, p), rub)
  for (let lane = -2; lane <= 2; lane++) add(g, 'Herringbone', tread(p, lane), rub)
  // The bead profiles meet the outer rubber across the entire tyre width.
  for (const [r, h, slope] of [
    [171, 67.65, 0.32],
    [176, 69.3, 0.32],
    [224, 72.45, -0.16],
    [228, 71.75, -0.16],
  ]) {
    const section = [
      [-1.35, -0.35],
      [-0.95, 0.4],
      [-0.42, 0.92],
      [0.39, 0.92],
      [0.94, 0.46],
      [1.36, -0.33],
    ].map(([dr, dh]) => [r + dr, h + dh + dr * slope])
    add(g, 'Sidewall bead', turned(section, 120, p), emboss)
  }
  add(g, 'Sidewall shoulder ribs', shoulder(p), emboss)
  // When photographed from the right the lettering must still read forward.
  for (const [msg, flip] of [
    ['145/70 R12', 1],
    ['RADIAL', -1],
  ]) {
    for (let [j, ch] of [...msg].entries())
      if (ch !== ' ') {
        const a = (flip < 0 ? PI : 0) + s * flip * (j - (msg.length - 1) / 2) * (flip < 0 ? 0.065 : 0.06)
        const letter = label(g, ch, p(a, 202, 74.04), 11.4, 1, emboss)
        letter.rotation.order = 'ZXY'
        letter.rotation.y = s > 0 ? 0 : PI
        letter.rotation.z = (flip < 0 ? PI : 0) - a
      }
  }
}

export function buildWheels(ctx) {
  const { F, R, joint, mat } = ctx
  const oxided = mat('Parkerised steel', 0x595958, 0.42, 0.68)
  const emboss = mat('Moulded sidewall', 0x27292d, 0.67, 0.025)
  for (const s of [-1, 1])
    for (const x of [F, R]) {
      const z = s * (x === F ? 607.5 : 600)
      const g = joint((x === F ? 'Steer ' : 'Axle ') + (s > 0 ? 'L' : 'R'), [x, 260, z])
      const p = (a, r, h) => [x + r * sin(a), 260 + r * cos(a), z + s * h]
      const wheel = { ...ctx, g, p, s, oxided, emboss }
      tyre(wheel)
      wheelSteel(wheel)
    }
}
