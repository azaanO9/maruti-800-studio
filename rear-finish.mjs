// The hatch and body share edge samples in assembled millimetres. They
// remain independently solid parts, with the joint behind the visible skin.
const { PI, sin, cos, min, max, sign } = Math
const across = 140,
  high = 72,
  shoulder = 36
const lampRows = 123,
  capRows = 73,
  tailRows = lampRows + capRows
const lampTop = 0.628
const station = (t) =>
  t * tailRows <= lampRows
    ? (t * tailRows * lampTop) / lampRows
    : lampTop + ((t * tailRows - lampRows) * (1 - lampTop)) / capRows
const length = 2 * (across + high)

// Go from the top right to the left, down, then back up on the right.
// Matching the actual glass and rubber at the same UV corner radii keeps
// their spacing constant through the compound curvature of the window.
function perimeter(t) {
  const i = Math.round(t * length)
  if (i <= across) return [1 - i / across, 1]
  if (i <= across + high) return [0, 1 - (i - across) / high]
  if (i <= 2 * across + high) return [(i - across - high) / across, 0]
  return [1, (i - 2 * across - high) / high]
}
function rounded(u, v, rx, ry) {
  const x = max(0, 1 - min(u, 1 - u) / rx)
  const y = max(0, 1 - min(v, 1 - v) / ry)
  if (!x || !y) return [u, v]
  const k = 1 - max(x, y) / Math.hypot(x, y)
  return [u - sign(u - 0.5) * x * k * rx, v - sign(v - 0.5) * y * k * ry]
}
function windowUV(u, v) {
  const [a, b] = rounded(u, v, 0.067, 0.125)
  return [0.071 + 0.858 * a, 0.071 + 0.858 * b]
}
export function rearWindow({ grid, path, seq, back, boot, paint, rear, graphite, seal, glass, L }) {
  const rim = (t) => windowUV(...perimeter(t))
  grid(
    boot,
    'Window surround',
    paint,
    length,
    16,
    (u, v) => {
      const [a, b] = perimeter(u),
        [c, d] = rim(u)
      const p = back(L(a, c, v), L(b, d, v))
      const tuck = v ** 4 * 3.5
      return [p[0] - tuck, p[1] - 0.55 * tuck, p[2]]
    },
    rear,
  )
  const edge = seq(length, (t) => back(...rim(t))).slice(0, -1)
  path(boot, 'Weatherstrip', seal, edge, 8.2, true)
  path(
    boot,
    'Rubber bead',
    graphite,
    edge.map(([x, y, z]) => [x + 5.9, y + 4.5, z]),
    2.25,
    true,
  )
  grid(boot, 'Safety glass', glass, 84, 42, (u, v) => back(...windowUV(u, v)), rear)
}

// The rear pillar starts along the moving window surround and ends at
// the fixed quarter window. Its top follows the crown of the drip rail.
function pillarSurface({ L, mix, smooth, back, sideEdge }, s, u, v) {
  const a = back((s + 1) / 2, v),
    b = sideEdge(1, v)
  const top = smooth((v - 0.84) / 0.16)
  const arc = sin(PI * u)
  const shape = mix(a, b, u)
  shape[0] += L(2.35, 0, top) * arc
  // Roll the quarter glass weatherstrip behind the post in rear elevation.
  const crown = 4.9 * smooth((v - 0.32) / 0.38) * (1 - smooth((v - 0.864) / 0.127))
  shape[2] += s * (L(5.1, 2.5, top) + crown) * arc
  return shape
}
export function buildPillar(ctx, s) {
  ctx.grid(ctx.car, 'Pillar', ctx.paint, shoulder, high, (u, v) => pillarSurface(ctx, s, u, v), [0, 0, s])
}
export function buildShoulder(ctx, s) {
  const { car, grid, tail, tailLamp, back, paint, rear, smooth, bump, mix, L, belt, sideCrease, width } = ctx
  const k = (s + 1) / 2
  // Place stations along the actual upper edge of the rear quarter,
  // including the point where it turns down towards the lamp.
  const rows = Array.from({ length: capRows + 1 }, (_, j) => {
    const v = j / capRows
    const a = tail(k, L(lampTop, 1, v))
    const y = a[1] - (back(k, 0)[1] - belt(1490)) * v ** 6
    let x = 1536
    if (y > belt(1536)) {
      let lo = 1490,
        hi = 1536
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2
        if (belt(mid) > y) lo = mid
        else hi = mid
      }
      x = (lo + hi) / 2
    }
    const d = y - sideCrease(x)
    const stamp = 1.8 * bump(d / 5) - 2.1 * bump((d - 7) / 10) - 3.3 * smooth(d / 44)
    const z = width(x, y) + stamp - 2.4 * bump((1536 - x) / 7)
    return [a, [x, y, s * z]]
  })
  const sideTurn = rows[capRows][1][2] - ctx.sideEdge(1, 0)[2]
  const surface = (u, v) => {
    const [a, b] = rows[Math.round(v * capRows)]
    const angle = (u * PI) / 2
    const corner = [L(a[0], b[0], 1 - cos(angle)), L(a[1], b[1], u), L(a[2], b[2], sin(angle))]
    // The two boundaries meet the same paint patch from different angles.
    // Carry the shoulder crown up into the rear pillar without a hard fold.
    const target = pillarSurface(ctx, s, u, 0)
    const ta = rows[capRows][0],
      tb = rows[capRows][1]
    const sweep = target.map((n, i) => n + L(a[i] - ta[i], b[i] - tb[i], u))
    const skin = mix(corner, sweep, smooth((v - 0.52) / 0.48))
    const lamp = tailLamp(s, u, 1)
    const foot = rows[0]
    const seal = L(foot[0][2], foot[1][2], sin(angle))
    skin[2] += (lamp[2] - seal) * smooth(u / 0.2) * (1 - smooth(v / 0.17))
    // Meet the quarter's crown along the belt, then roll into the
    // inset corner of the quarter window over the last 13 mm.
    skin[2] += sideTurn * smooth((v - 0.52) / 0.48) * (1 - smooth((v - 0.88) / 0.12)) * u ** 4
    skin[1] -= 1.1 * u ** 5 * smooth((v - 0.56) / 0.18) * (1 - smooth((v - 0.88) / 0.12))
    return skin
  }
  grid(car, 'Corner cap', paint, shoulder, capRows, surface, rear)
  grid(
    car,
    'Hatch shoulder hem',
    paint,
    5,
    10,
    (u, v) => {
      const j = capRows - 10 + Math.round(v * 10)
      const a = surface(1, j / capRows),
        b = rows[j][1]
      return mix(a, [b[0] - 1.3, b[1] - 2.1, b[2] - s * 0.12], u)
    },
    [0, 0, s],
  ).geometry.userData.mm = 0.81
}

export function buildHatch(ctx) {
  const { grid, boot, paint, tail, rear } = ctx
  grid(boot, 'Liftgate', paint, across, tailRows, (u, v) => tail(u, station(v)), rear)
}

// Share the paint tangent across contacting panels without welding moving
// meshes. Normals of the rolled support rings on the hidden side stay intact.
function flushLip(panel, include) {
  const { index, attributes, userData } = panel.geometry
  const { gridCols, gridRows, rimSegments = 3 } = userData
  const first = (gridCols - 1) * (gridRows - 1) * 12
  for (let t = first; t < index.count; t += 6 * rimSegments) {
    const face = index.getX(t + 1)
    if (!include(face, gridCols)) continue
    for (let i = 0; i < Math.floor(rimSegments / 2); i++)
      attributes.normal.copyAt(index.getX(t + 6 * i + 2), attributes.normal, face)
  }
}
function smoothPair(T, a, ia, b, ib, w = 0.5) {
  const an = a.geometry.attributes.normal,
    bn = b.geometry.attributes.normal
  const n = new T.Vector3().fromBufferAttribute(an, ia)
  const m = new T.Vector3().fromBufferAttribute(bn, ib)
  n.lerp(m, w).normalize()
  an.setXYZ(ia, n.x, n.y, n.z)
  bn.setXYZ(ib, n.x, n.y, n.z)
}
export function finishSeams({ car, boot, T, smooth }) {
  const lid = boot.getObjectByName('Liftgate'),
    frame = boot.getObjectByName('Window surround')
  const at = across + high
  for (let i = 0; i <= across; i++) smoothPair(T, lid, tailRows * (across + 1) + i, frame, at + i)
  for (const s of [-1, 1]) {
    const k = (s + 1) / 2
    const panel = (name) =>
      car.children.find(
        (o) =>
          o.name === name &&
          o.geometry.attributes.position.getX(0) > 0 &&
          o.geometry.attributes.position.getZ(0) * s > 0,
      )
    const cap = panel('Corner cap'),
      pillar = panel('Pillar')
    const outer = shoulder + 1
    for (let i = 1; i <= shoulder; i++) smoothPair(T, cap, capRows * outer + i, pillar, i)
    const blend = (strip, rows, source, index) => {
      const dst = strip.geometry.attributes.normal,
        src = source.geometry.attributes.normal
      const a = new T.Vector3(),
        n = new T.Vector3()
      for (let j = 0; j <= rows; j++) {
        a.fromBufferAttribute(src, index(j))
        for (let i = 0; i <= 8; i++) {
          const pos = j * outer + i
          n.fromBufferAttribute(dst, pos)
            .lerp(a, 1 - smooth(i / 8))
            .normalize()
          dst.setXYZ(pos, n.x, n.y, n.z)
        }
      }
    }
    blend(cap, capRows, lid, (j) => (lampRows + j) * (across + 1) + k * across)
    blend(pillar, high, frame, (j) => at + k * across + s * j)
    flushLip(cap, (i, cols) => i % cols === 0 || i % cols === cols - 1 || i >= capRows * cols)
    flushLip(panel('Hatch shoulder hem'), () => true)
    flushLip(pillar, (i, cols) => i % cols === 0 || i < cols)
  }
  flushLip(frame, (i, cols) => i < cols)
  flushLip(lid, (i, cols) => i >= lampRows * cols)
}

// The skeleton is authored on nominal body datums. Seat the rear header,
// hinge plates and sill below the visible outer skin and threshold trim.
// These are rigid placements so the body gauge and weld pattern survive.
export function seatRearFrame({ car }) {
  const seat = {
    'Rear header': [-16, -13],
    'Hatch anchor plate': [-9, -6],
    'Hatch sill inner': [-39, -46],
    'Rear aperture return': [-27, 0],
  }
  car.traverse((o) => {
    const offset = seat[o.name]
    if (offset && o.isMesh) {
      o.position.x += offset[0]
      o.position.y += offset[1]
    }
  })
}

// Concealed drop returns, inner stampings and the removable trim panel all
// share the same stations as the exterior. All of these move with the hatch.
function buildInner({
  boot,
  grid,
  path,
  seq,
  box,
  cyl,
  tail,
  back,
  paint,
  dark,
  graphite,
  front,
  L,
  smooth,
  satin,
  steel,
  up,
}) {
  const depth = (v) => 31 + 17 * smooth(v / 0.14) - 22 * smooth((v - 0.69) / 0.31)
  const inside = (u, v) => {
    const [x, y, z] = tail(u, v)
    return [x - depth(v), y, z]
  }
  grid(boot, 'Hatch inner pressing', paint, 86, tailRows, (u, v) => inside(u, station(v)), front)
  for (const k of [0, 1]) {
    const s = 2 * k - 1
    grid(
      boot,
      'Hatch return',
      paint,
      12,
      tailRows,
      (u, v) => {
        const t = station(v)
        const [x, y, z] = tail(k, t)
        return [x - u * depth(t) - 1.85 * (1 - u), y, z - s * 1.7 * sin(PI * u)]
      },
      [0, 0, s],
    )
  }
  const card = (u, v) => {
    const [a, b] = rounded(u, v, 0.028, 0.072)
    const y = 565 + 315 * b
    const edge = 0.462 - 0.059 * smooth((b - 0.22) / 0.48)
    const w = 0.5 + edge * (2 * a - 1)
    const t = (y - 538) / (381 + 9 * (2 * w - 1) ** 2)
    const p = inside(w, t)
    p[0] -= 3.5 + 2 * sin(PI * b)
    return p
  }
  const trim = grid(boot, 'Hatch lining', dark, 68, 52, card, front)
  trim.geometry.userData.mm = 5.75
  const welt = seq(length, (t) => card(...perimeter(t))).slice(0, -1)
  path(boot, 'Hatch lining welt', graphite, welt, 2.65, true)
  for (const u of [0.032, 0.252, 0.5, 0.748, 0.968])
    for (const v of [0.062, 0.933]) {
      const [x, y, z] = card(u, v)
      cyl(boot, 'Hatch lining clip', graphite, [x + 1, y, z], [x - 1.8, y, z], 6, 16, 5.5)
      cyl(boot, 'Hatch lining clip pin', dark, [x - 1.5, y, z], [x - 2.4, y, z], 2.9, 14)
    }
  for (const s of [-1, 1]) {
    box(boot, 'Hatch latch strap', satin, [1516, 557, 25 * s], [6, 21, 16], 2)
    cyl(boot, 'Hatch latch screw', steel, [1515, 557, 25 * s], [1511, 557, 25 * s], 4.5, 6)
  }
  // Recessed second pressing around the glass. The return tapers
  // onto the rubber seat on all four sides of the opening.
  const channel = (t, v) => {
    const [a, b] = perimeter(t)
    const [c, d] = windowUV(a, b)
    const [x, y, z] = back(L(a, c, v), L(b, d, v))
    const crown = 26 + 10 * sin(PI * b) - 9 * b
    const gauge = L(crown, 5.8, smooth((v - 0.37) / 0.63))
    return [x - gauge, y - b * 11 * (1 - v), z]
  }
  grid(boot, 'Hatch window reinforcement', paint, length, 12, channel, front)
  grid(
    boot,
    'Hatch window fold',
    paint,
    length,
    9,
    (u, v) => {
      const rim = back(...perimeter(u)),
        inner = channel(u, 0)
      rim[0] -= 1.85
      return rim.map((p, i) => L(p, inner[i], v))
    },
    up,
  )
}

function buildHinges({ car, boot, box, cyl, graphite, seal, satin, steel }) {
  for (const s of [-1, 1]) {
    // Account for the shell's transverse correction. The visible knuckles
    // sit around the actual BIW pin at [1184,1366,345] in the assembled pose.
    const z = 353 * s
    box(car, 'Hatch hinge', graphite, [1162.5, 1364.3, z], [45, 14, 63], 6).rotation.z = -0.16
    box(car, 'Hatch hinge gasket', seal, [1159.4, 1360, z], [43, 9, 64], 4).rotation.z = -0.16
    box(boot, 'Tailgate hinge shoe', graphite, [1191, 1352.5, z], [17, 34, 35], 6).rotation.z = 0.42
    const knuckle = (g, a, b) =>
      cyl(
        g,
        g === boot ? 'Tailgate hinge knuckle' : 'Hatch hinge knuckle',
        graphite,
        [1184, 1366, z + s * a],
        [1184, 1366, z + s * b],
        9.3,
        36,
      )
    knuckle(car, -37, -18.5)
    knuckle(boot, -17.4, 17.4)
    knuckle(car, 18.5, 37)
    for (const k of [-1, 1]) {
      cyl(
        car,
        'Hatch hinge washer',
        seal,
        [1184, 1366, z + s * k * 37],
        [1184, 1366, z + s * k * 39],
        7.7,
        24,
      )
      cyl(
        car,
        'Hatch hinge pin cap',
        satin,
        [1184, 1366, z + s * k * 38],
        [1184, 1366, z + s * k * 40.5],
        5,
        24,
        3.8,
      )
      const at = z + 17 * k
      cyl(car, 'Hatch hinge bolt seat', seal, [1154, 1370, at], [1154.4, 1373.1, at], 5.6, 24)
      cyl(car, 'Hatch hinge bolt', steel, [1154.4, 1372.4, at], [1154.8, 1374.5, at], 3.9, 6)
    }
  }
}

export function buildRearHardware({
  box,
  cyl,
  grid,
  boot,
  black,
  graphite,
  chrome,
  satin,
  seal,
  voids,
  rear,
  ring,
  path,
}) {
  // Round the four corners in parameter space before tapering the casting.
  const bezel = (u, v) => {
    const [a, b] = rounded(u, v, 0.084, 0.112)
    const t = 2 * a - 1
    return [1605.5 + 1.4 * sin(PI * b) - 1.1 * t * t - b, 709 + 60 * b, t * (32 + 11 * b)]
  }
  const cover = grid(boot, 'Lock escutcheon', graphite, 46, 36, bezel, rear)
  cover.geometry.userData.mm = 10
  box(boot, 'Latch', black, [1599, 741, 0], [9, 53, 60], 6)
  path(
    boot,
    'Lock bead',
    black,
    ring((u, v) => bezel(0.048 + 0.904 * u, 0.06 + 0.88 * v), 0.097),
    0.94,
    true,
  )
  const barrel = (name, material, a, b, r, r2 = r) =>
    cyl(boot, name, material, [a, 743, 0], [b, 743, 0], r, 48, r2)
  barrel('Lock gasket', seal, 1604, 1608, 16.8, 16)
  barrel('Lock collar', chrome, 1607, 1610.1, 14.8, 14.2)
  barrel('Lock dust lip', voids, 1610, 1610.4, 12.4)
  barrel('Cylinder', satin, 1610.1, 1611.1, 11.2, 10.7)
  box(boot, 'Keyway rim', chrome, [1611.1, 743, 0], [1.3, 16.9, 5.2], 0.59)
  box(boot, 'Keyway', voids, [1611.8, 743, 0], [0.65, 14.6, 2.95], 0.25)
  box(boot, 'Keyway shutter', satin, [1612.1, 744.2, 0.64], [0.54, 10.6, 0.85], 0.21)
}

export function finishRear(ctx) {
  // Set the original quarter trim beneath its new curved end return.
  for (const o of ctx.car.children)
    if (o.name === 'Cargo trim') {
      o.scale.x *= 0.771
      o.position.x -= 26
    }
  buildInner(ctx)
  buildHinges(ctx)
  buildAperture(ctx)
}

// Section through the aperture and trim at the boot. The seal follows a
// continuous seat on the fixed body instead of ending above the threshold.
function buildAperture(ctx) {
  const {
    car,
    grid,
    tail,
    back,
    box,
    cyl,
    path,
    seq,
    mix,
    L,
    paint,
    graphite,
    seal,
    black,
    dark,
    plastic,
    satin,
    rear,
    cubic,
    bump,
    smooth,
  } = ctx
  const x = [
    [538, 1512],
    [609, 1514],
    [733, 1501],
    [807, 1506],
    [868, 1501],
    [928, 1462],
    [986, 1414],
    [1176, 1263],
    [1287, 1161],
    [1310, 1134],
  ]
  const z = [
    [538, 399],
    [606, 415],
    [733, 469],
    [807, 516],
    [868, 548],
    [928, 554],
    [986, 552],
    [1176, 496],
    [1287, 449],
    [1310, 425],
  ]
  const seat = (s, y) => [cubic(x, y), y, s * cubic(z, y)]
  const header = (t) => [1134 + 24 * (1 - t * t), 1310 + 28 * (1 - t * t), t * 425]
  const base = (t) => [1512 + 8 * (1 - t * t), 538, t * 399]
  const weather = [
    ...seq(56, (t) => seat(1, 538 + t * 772)),
    ...seq(28, (t) => header(1 - 2 * t)).slice(1),
    ...seq(56, (t) => seat(-1, 1310 - t * 772)).slice(1),
    ...seq(28, (t) => base(2 * t - 1)).slice(1, -1),
  ]
  path(car, 'Hatch gasket', seal, weather, 11.25, true, true)
  // Bridge the leading edge of the roof and headlining with a relieved
  // paint return. It is hidden under the hinge end when the lid is shut.
  grid(
    car,
    'Hatch header return',
    paint,
    across,
    16,
    (u, v) => {
      const [x, y, z] = mix(back(u, 1), header(2 * u - 1), v)
      return [x - 4 * sin(PI * v), y - 1.6 * (1 - v) - 2 * sin(PI * v), z]
    },
    rear,
  )
  grid(
    car,
    'Hatch header trim',
    plastic,
    across,
    8,
    (u, v) => {
      const [x, y, z] = header(2 * u - 1)
      return [x - 52 * v, y - 4 + 8 * v, z]
    },
    [0, -1, 0],
  )
  for (const s of [-1, 1]) {
    const k = (s + 1) / 2
    const opening = (u, j) => {
      const a = j < tailRows ? tail(k, station(j / tailRows)) : back(k, (j - tailRows) / high)
      const h = a[1] - 24 * smooth((a[1] - 1240) / 94)
      const inner = seat(s, h)
      const pocket = 1 - smooth((a[1] - 775) / 11)
      a[0] -= 2 + 7 * pocket
      a[2] += 7 * s * pocket
      const p = mix(a, inner, u)
      // Sweep over the fixed pressings at the top of the wheelhouse.
      p[0] += sin(PI * u) * (19.5 * bump((h - 905) / 28) - 4.8 + 4.3 * smooth((h - 755) / 56))
      p[2] += s * sin(PI * u) * 2.7
      return p
    }
    const count = tailRows + high
    grid(car, 'Hatch aperture pressing', paint, 16, count, (u, v) => opening(u, v * count), rear)

    // The wheelhouse liner covers the fuel pipe and rounded damper towers.
    // It turns into a separate trim return at the rear lamp access panel.
    const wall = (u, v) => {
      const px = 1079 + (434 - 20 * smooth((v - 0.48) / 0.52)) * u,
        y = 516 + 378 * v
      const z =
        325 +
        23 * smooth((y - 524) / 128) +
        150 * smooth((y - 660) / 217) -
        51 * bump((px - 1280) / 81) * (1 - smooth((y - 589) / 117)) -
        11 * sin(PI * u) * sin(PI * v)
      return [px, y, s * z]
    }
    grid(car, 'Cargo trim wheelhouse', dark, 52, 32, wall, [0, 0, -s]).geometry.userData.mm = 3.2
    const jamb = (u, v) => {
      const a = wall(1, v),
        b = seat(s, max(a[1], 538))
      b[1] = a[1]
      const p = mix(a, b, u)
      p[0] += 7.6 * sin(PI * u)
      return p
    }
    grid(car, 'Cargo trim aperture', graphite, 12, 36, jamb, rear).geometry.userData.mm = 2.4
    path(
      car,
      'Cargo trim welt',
      graphite,
      seq(32, (t) => wall(1, t)),
      3.3,
    )
    path(
      car,
      'Cargo trim lower welt',
      graphite,
      seq(45, (t) => wall(t, 0.045)),
      3.2,
    )
    for (const v of [0.18, 0.52, 0.8]) {
      const [a, b, c] = jamb(0.45, v)
      cyl(car, 'Cargo trim plug', black, [a - 3, b, c], [a + 2.8, b, c], 5.5, 16, 4.7)
    }
    for (let i = 0; i < 5; i++) {
      const [a, b, c] = wall(0.805, 0.48 + i * 0.036)
      box(car, 'Cargo trim vent', seal, [a, b, c - 2 * s], [97, 5, 8], 2.3)
    }
    cyl(car, 'Lock receiver screw', satin, [1511, 550, 25 * s], [1511, 553, 25 * s], 5.3, 6)
    box(car, 'Tailgate threshold end', graphite, [1518, 538, 409 * s], [72, 14, 56], 6)
  }
  path(
    car,
    'Lock receiver pin',
    satin,
    [
      [1512, 549, -13],
      [1512, 565, -12],
      [1512, 566, 12],
      [1512, 549, 13],
    ],
    4,
    false,
    true,
  )
}
