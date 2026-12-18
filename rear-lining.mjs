// Interior trim around the rear apertures. The coordinates are on the
// assembled, transversely corrected shell, including the stamped BIW returns.
// Each station runs from the quarter glass round to the bulb seal.
const rows = [
  [916, 1392, 610, 1368, 591, 1360, 562, 1374, 535, 1403, 521, 1443, 517, 1472, 529],
  [971, 1400, 604, 1374, 583, 1352, 549, 1350, 531, 1369, 521, 1399, 517, 1421, 532],
  [1010, 1393, 597, 1357, 572, 1328, 542, 1322, 519, 1338, 506, 1367, 501, 1390, 529],
  [1080, 1336, 576, 1300, 542, 1274, 509, 1263, 483, 1282, 467, 1310, 462, 1334, 511],
  [1160, 1272, 548, 1239, 504, 1212, 469, 1197, 438, 1216, 424, 1246, 421, 1271, 484],
  [1240, 1208, 519, 1169, 470, 1136, 427, 1120, 397, 1141, 382, 1172, 380, 1200, 455],
  [1273, 1178, 506, 1139, 466, 1104, 425, 1090, 384, 1108, 364, 1138, 363, 1167, 437],
  [1312, 1151, 478, 1114, 454, 1085, 423, 1067, 384, 1083, 360, 1114, 354, 1136, 414],
]
// The blank for the lamp pocket had a square inner corner protruding
// through the hatch jamb. Clip both blanks to the diagonal of that jamb
// while preserving the punched P/p holes, their gauge and the survey datum.
function recessLampFlanges({ car, T }) {
  car.traverse((o) => {
    if (!o.isMesh || o.name !== 'Rear lamp pocket flange') return
    const side = Math.sign(o.position.z)
    const shape = new T.Shape()
    shape.moveTo(-30.5 * side, -48)
    shape.lineTo(30.5 * side, -48)
    shape.lineTo(30.5 * side, 7)
    shape.lineTo(-9 * side, 48)
    shape.lineTo(-30.5 * side, 48)
    shape.closePath()
    const old = o.geometry
    shape.holes = old.parameters.shapes.holes
    const g = new T.ExtrudeGeometry(shape, old.parameters.options)
    g.translate(0, 0, -old.parameters.options.depth / 2)
    g.rotateY(Math.PI / 2)
    o.geometry = g
    old.dispose()
  })
}
// The headliner and hat section must turn in under the closing panel at
// the rear corners. The central hinge axis and the outer roof stay fixed.
function fitHeader({ car, smooth }) {
  car.traverse((o) => {
    if (!o.isMesh) return
    if (o.name === 'Hatch anchor plate') {
      // Preserve the forward edge of the captive plate under the hinge.
      o.position.x -= 18
      o.scale.x *= 41 / 77
      return
    }
    if (!['Rear header', 'Headlining', 'Cantrail inner'].includes(o.name)) return
    const g = o.geometry,
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = Math.abs(p.getZ(i))
      const edge = smooth((z - 286) / 124)
      const tuck =
        o.name === 'Headlining'
          ? (31 + 20 * edge) * smooth((x - 905) / 240)
          : o.name === 'Cantrail inner'
            ? 27 * smooth((x - 1021) / 127)
            : 32 * edge
      p.setX(i, x - tuck)
    }
    g.computeVertexNormals()
  })
}
function quarterCover({ grid, car, cubic, plastic, path, seq }, s) {
  // The rear glass divider sits on the same return as the rear door seal.
  const line = [
    [913, 1071, 598],
    [990, 1065, 582],
    [1056, 1052, 561],
    [1122, 1034, 536],
    [1188, 1013, 508],
    [1254, 982, 470],
    [1314, 959, 442],
  ]
  const profile = [
    [0, -26, 3],
    [0.12, -28, -7],
    [0.24, -25, -24],
    [0.35, -18, -32],
    [0.55, 0, -33],
    [0.75, 18, -32],
    [0.87, 26, -28],
    [1, 28, -3],
  ]
  const span = (a, i) => a.map((q) => [q[0], q[i]])
  const x = span(line, 1),
    z = span(line, 2),
    dx = span(profile, 1),
    dz = span(profile, 2)
  const cap = (u, v) => {
    const h = 914 + 406 * v
    return [cubic(x, h) + cubic(dx, u), h, s * (cubic(z, h) + cubic(dz, u))]
  }
  grid(car, 'Cargo trim quarter post', plastic, 24, 43, cap, [0, 0, -s]).geometry.userData.mm = 1.8
  path(
    car,
    'Cargo trim quarter post lip',
    plastic,
    seq(52, (t) => cap(0.93, t)),
    2,
  )
}
export function rearLining(ctx) {
  fitHeader(ctx)
  recessLampFlanges(ctx)
  const { car, grid, cyl, path, seq, V, cubic, graphite, plastic, L, smooth } = ctx
  const chart = rows[0].slice(1).map((_, i) => rows.map((row) => [row[0], row[i + 1]]))
  const cross = [0, 0.2, 0.4, 0.54, 0.65, 0.81, 1]
  for (const s of [-1, 1]) {
    quarterCover(ctx, s)
    function trim(u, v) {
      const h = L(916 + 57 * smooth((u - 0.29) / 0.31), 1312 + 6 * smooth((u - 0.32) / 0.35), v)
      const coord = (j) =>
        cubic(
          cross.map((t, i) => [t, cubic(chart[2 * i + j], h)]),
          u,
        )
      const setback =
        7 *
        smooth((u - 0.53) / 0.24) *
        (1 - smooth((u - 0.84) / 0.16)) *
        smooth((h - 962) / 72) *
        (1 - smooth((h - 1167) / 100))
      const lip = smooth((u - 0.54) / 0.2) * (1 - smooth((u - 0.83) / 0.17)) * smooth((h - 988) / 76)
      return [coord(0) - setback + 2.6 * lip, h, s * (coord(1) - 4 * lip)]
    }
    const panel = grid(car, 'Cargo trim D post', plastic, 42, 54, trim, [-1, 0, 0])
    panel.geometry.userData.mm = 1.9
    path(
      car,
      'Cargo trim D post reveal',
      graphite,
      seq(64, (v) => trim(0.009, v)),
      2.2,
    )
    for (const v of [0.2, 0.72]) {
      const u = 0.721
      const p = V(trim(u, v))
      const n = V(trim(u + 0.002, v))
        .sub(p)
        .cross(V(trim(u, v + 0.002)).sub(p))
        .normalize()
      if (n.z * s > 0) n.negate()
      const h = (a) => p.clone().addScaledVector(n, a).toArray()
      cyl(car, 'Cargo trim D post fastener', graphite, h(-0.8), h(1.4), 6, 20, 5.3)
      cyl(car, 'Cargo trim D post cap', plastic, h(1.15), h(2), 4.3, 20, 3.8)
    }
    // Separate sill shoe around the exposed section beneath the stay.
    // Its front lip hooks under the flange, leaving the nut and stud free.
    const ends = [
      [891, 1464, 521, 1492],
      [910, 1449, 526, 1478],
      [930, 1431, 532, 1461],
      [950, 1414, 530, 1445],
      [970, 1397, 525, 1427],
      [982, 1386, 520, 1418],
    ]
    const edgeY = (i) => ends.map((row) => [row[0], row[i]])
    const x1 = edgeY(1),
      z1 = edgeY(2),
      x2 = edgeY(3)
    const shoe = (u, v) => {
      const h = 891 + 91 * v,
        a = cubic(x1, h),
        b = cubic(x2, h),
        z = cubic(z1, h)
      const x = cubic(
        [
          [0, a - 8],
          [0.22, a - 7],
          [0.4, a],
          [0.75, b - 10],
          [1, b],
        ],
        u,
      )
      const y = cubic(
        [
          [0, z + 15],
          [0.22, z - 3],
          [0.4, z - 7],
          [0.75, z - 4],
          [1, 535],
        ],
        u,
      )
      return [x, h, s * y]
    }
    grid(car, 'Cargo trim D post shoe', plastic, 22, 27, shoe, [1, 0, -s]).geometry.userData.mm = 2
    // Turn the quarter-window ledge down onto the parcel board, leaving the
    // lower gas spring bracket and both bolt heads free on the steel return.
    const roll = [
      [0, 608, 949],
      [0.13, 599, 944],
      [0.47, 556, 939],
      [0.62, 542, 935],
      [0.76, 536, 924],
      [0.88, 535, 910],
      [1, 531, 892],
    ]
    const yz = (j) => roll.map((r) => [r[0], r[j]])
    const y = yz(2),
      z = yz(1)
    const sill = (u, v) => {
      const x = L(1072 + 14 * v, 1431 - 63 * smooth(v / 0.73), u)
      const edge = smooth((x - 1320) / 111)
      return [
        x,
        cubic(y, v) + 4 * edge - 2 * Math.sin(u * Math.PI),
        s * (cubic(z, v) - 5 * edge + 4 * Math.sin(u * Math.PI)),
      ]
    }
    grid(car, 'Cargo trim quarter ledge', plastic, 42, 17, sill, [0, 1, -s]).geometry.userData.mm = 2.1
    const edge = (u, v) => {
      const p = sill(1, v)
      const w = smooth((v - 0.3) / 0.59)
      return [p[0] + u * (12 + 7 * w), p[1] - u * (24 - 16 * w), s * (Math.abs(p[2]) + u * (23 + 5 * w))]
    }
    grid(car, 'Cargo trim quarter end', plastic, 8, 17, edge, [1, 0, 0]).geometry.userData.mm = 1.8
    path(
      car,
      'Cargo trim quarter bead',
      graphite,
      seq(48, (u) => sill(u, 0.057)),
      2.1,
    )
  }
}
