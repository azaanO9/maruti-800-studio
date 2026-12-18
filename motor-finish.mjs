// Late Type 3 F8D bay. All coordinates here are assembled millimetres.
// The block, pulley and accessory centres are shared with powertrain and
// services. Surface profiles, routed pipes and brackets are an interpretation
// of the installation, not dimensions to use for replacement parts.
const { cos, sin, PI } = Math,
  tau = PI * 2

function tooling(c) {
  const { T, V, add, cyl, steel, satin, up } = c

  // A ruled skin through equal-count stations. Keep the flat cap normals
  // split at each rim. Pair cap sectors as real quad faces for the OBJ.
  function skin(g, name, finish, rows) {
    const w = rows[0].length,
      h = rows.length,
      p = [],
      norm = [],
      uv = [],
      ix = []
    const tangent = (a, b, d) =>
      b.clone().sub(a).normalize().add(d.clone().sub(b).normalize()).normalize()
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const q = rows[j][i],
          s = tangent(rows[j][(i + w - 1) % w], q, rows[j][(i + 1) % w])
        const t = tangent(rows[Math.max(0, j - 1)][i], q, rows[Math.min(h - 1, j + 1)][i])
        p.push(...q.toArray())
        norm.push(...t.cross(s).normalize().toArray())
        uv.push(i / w, j / (h - 1))
        if (j === h - 1) continue
        const a = j * w + i,
          b = j * w + ((i + 1) % w)
        ix.push(a, a + w, b + w, a, b + w, b)
      }
    for (let end of [0, 1]) {
      const row = rows[end * (h - 1)],
        base = p.length / 3,
        mid = base + w
      const center = row.reduce((a, b) => a.add(b), new T.Vector3()).multiplyScalar(1 / w)
      const normal = row[0].clone().sub(center).cross(row[1].clone().sub(center)).normalize()
      if (end) normal.negate()
      for (let i = 0; i <= w; i++) {
        p.push(...(i === w ? center : row[i]).toArray())
        norm.push(...normal.toArray())
        uv.push(
          i === w ? 0.5 : 0.5 + 0.5 * cos((i * tau) / w),
          i === w ? 0.5 : 0.5 + 0.5 * sin((i * tau) / w),
        )
      }
      for (let i = 0; i < w; i += 2) {
        let a = base + i,
          b = a + 1,
          d = base + ((i + 2) % w)
        if (end) [a, d] = [d, a]
        ix.push(b, d, mid, b, mid, a)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setIndex(ix)
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.userData.closed = true
    geo.userData.quad = true
    return add(g, name, geo, finish)
  }

  // [height, width, depth, corner radius, x shift, z shift]
  function mould(g, name, finish, x, z, sections, n = 6) {
    return skin(
      g,
      name,
      finish,
      sections.map(([y, w, l, r, dx = 0, dz = 0]) => {
        const row = []
        for (let i = 0; i < 4; i++)
          for (let j = 0; j <= n; j++) {
            const angle = ((i + j / n) * PI) / 2
            row.push(
              V([
                x + dx + (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r) + r * cos(angle),
                y,
                z + dz + (i < 2 ? 1 : -1) * (l / 2 - r) + r * sin(angle),
              ]),
            )
          }
        return row
      }),
    )
  }

  const axis = (p, u, t) => V(p).addScaledVector(V(u), t).toArray()
  function turn(g, name, finish, p, u, profile, n = 32) {
    const q = new T.Quaternion().setFromUnitVectors(V(up), V(u).normalize())
    return skin(
      g,
      name,
      finish,
      profile.map(([y, r, knurl = 0]) =>
        Array.from({ length: n }, (_, i) => {
          const a = (i * tau) / n,
            rad = r + (i % 2) * knurl
          return V([rad * cos(a), y, rad * sin(a)])
            .applyQuaternion(q)
            .add(V(p))
        }),
      ),
    )
  }
  function hose(g, name, finish, r, pts, k = pts.length * 6, cross = r >= 16 ? 26 : r >= 10 ? 18 : 12) {
    const curve = new T.CatmullRomCurve3(pts.map(V))
    return add(g, name, new T.TubeGeometry(curve, k, r, cross, false), finish)
  }
  function bolt(g, name, p, u = up, r = 5.5, m = steel) {
    cyl(g, name + ' washer', satin, axis(p, u, -0.7), axis(p, u, 1.3), r * 1.42, 18)
    turn(
      g,
      name,
      m,
      p,
      u,
      [
        [1.15, r * 0.84],
        [1.75, r],
        [r, r],
        [r + 0.6, r * 0.82],
      ],
      6,
    )
  }
  function band(g, name, p, u, r, width = 10, face = up) {
    const k = V(u).normalize(),
      s = V(face).cross(k).normalize(),
      v = k.clone().cross(s)
    const shift = (du, dv, dw) =>
      V(p).addScaledVector(k, du).addScaledVector(v, dv).addScaledVector(s, dw).toArray()
    turn(
      g,
      name + ' band',
      satin,
      p,
      u,
      [
        [-width / 2, r - 0.25],
        [0.5 - width / 2, r + 1.06],
        [width / 2 - 0.5, r + 1.06],
        [width / 2, r - 0.25],
      ],
      32,
    )
    cyl(g, name + ' barrel', satin, shift(0, r + 2, -8), shift(0, r + 2, 8), 4.6, 14)
    cyl(g, name + ' screw', steel, shift(0, r + 2, 7), shift(0, r + 2, 12), 3.75, 6)
    cyl(g, name + ' tail', steel, shift(0, r + 1, -14), shift(0, r + 1, -7), 2.35, 10)
  }
  function marking(g, name, text, p, size, m) {
    const t = c.label(g, text, p, size, 1, m)
    t.name = name
    t.rotation.set(-PI / 2, 0, -PI / 2)
  }
  return { mould, axis, turn, hose, bolt, band, marking }
}

export function finishMotor(c, svc) {
  const {
    T,
    V,
    motor,
    car,
    mat,
    box,
    cyl,
    path,
    grid,
    black,
    seal,
    steel,
    satin,
    ivory,
    graphite,
    front,
    rear,
    up,
  } = c
  const { hyd, aux, wire, ac, ex, fuel, zinc, red, ochre, relay } = svc
  const { mould, axis, turn, hose, bolt, band, marking } = tooling(c)
  const casting = car.getObjectByName('F8D • casting'),
    timing = car.getObjectByName('F8D • timing')
  const cool = car.getObjectByName('Cooling system')
  const left = [0, 0, 1],
    right = [0, 0, -1]
  const alloy = casting.getObjectByName('Cylinder head deck').material
  const iron = casting.getObjectByName('Bored cylinder block').material
  const service = mat('Service', 0xe9b638, 0.48),
    poly = mat('Moulded HDPE', 0xe9debb, 0.55)
  const nylon = mat('Intake nylon', 0x303234, 0.47),
    epdm = mat('Engine hose', 0x232628, 0.64)
  const zincCast = mat('Pressure casting', 0xbabcb7, 0.41, 0.58)
  const trans = car.getObjectByName('5MT • case')
  const stations = [-203, -109, -15]

  fitCylinderHead()
  fitIgnitionAndIntake()
  fitCooling()
  fitDrives()
  fitExhaustAndDipsticks()
  fitPowerAndBrakes()
  fitAccessories()

  function fitCylinderHead() {
    // Cylinder head closure. A separate gasket strip, drafted skirt, crown
    // and long cast rails leave room to turn the oil cap with the duct fitted.
    mould(motor, 'Valve cover gasket', seal, -1150, -97, [
      [685, 202, 320, 14],
      [689, 202, 320, 14],
    ])
    mould(
      motor,
      'Valve cover',
      zincCast,
      -1150,
      -97,
      [
        [688.5, 202, 319, 14],
        [689, 205, 322, 15],
        [693, 205, 322, 15],
        [694, 201, 318, 14],
        [694.5, 189, 307, 17],
        [697, 184, 303, 18],
        [722, 174, 299, 20],
        [730, 169, 296, 21],
        [735, 160, 292, 23],
        [738, 149, 286, 24],
        [739, 139, 274, 22],
      ],
      8,
    )
    for (let x of [-1233, -1067])
      for (let z of [-228, -109, 26]) {
        turn(
          motor,
          'Cover fastener seat',
          zincCast,
          [x, 693, z],
          up,
          [
            [0, 13],
            [2, 13],
            [29, 11.75],
            [31, 10.5],
          ],
          20,
        )
        cyl(motor, 'Cover fastener bush', seal, [x, 723.6, z], [x, 726, z], 8.6, 20)
        bolt(motor, 'Cover fastener', [x, 725.8, z], up, 5.6)
      }
    for (let i = 0; i < 6; i++) {
      const x = -1214 + i * 11,
        a = i < 5 ? -163 : -225
      if (i > 0 && i < 4) continue
      box(motor, 'Rocker rib', zincCast, [x, 739, (a + 25) / 2], [4, 6, 25 - a], 1.9)
    }
    for (let i = 0; i < 3; i++)
      box(motor, 'Rocker rib', zincCast, [-1137 + i * 15, 739, -97], [4, 6, 230], 1.9)
    marking(motor, 'Rocker relief', 'MARUTI', [-1193, 739.17, -69], 15, zincCast)
    const oil = [-1190, 735, -201]
    turn(motor, 'Oil filler neck', zincCast, oil, up, [
      [0, 30],
      [5, 29],
      [8, 26],
      [12, 26],
      [13, 28],
      [16, 28],
      [17, 26],
    ])
    turn(
      motor,
      'Oil filler',
      black,
      oil,
      up,
      [
        [16.5, 24],
        [18, 28],
        [19, 29],
        [21, 29],
        [22, 25, 2],
        [32, 25, 2],
        [34, 25],
        [35, 23],
      ],
      48,
    )
    box(motor, 'Oil cap grip', black, [-1190, 771, -201], [9, 7, 45], 3)
    marking(motor, 'Oil cap legend', 'OIL', [-1189.6, 774.5, -201], 6, service)
    // Short PCV hose, valve and breather return.
    turn(
      motor,
      'Valve cover breather',
      satin,
      [-1176, 735, 12],
      up,
      [
        [0, 11],
        [9, 10],
        [11, 8],
        [25, 8],
      ],
      20,
    )
    hose(motor, 'Intake breather', epdm, 7.7, [
      [-1176, 752, 12],
      [-1178, 768, 16],
      [-1174, 779, 37],
      [-1152, 780, 49],
      [-1138, 780, 49],
    ])
    turn(
      motor,
      'Intake breather nipple',
      nylon,
      [-1132, 780, 49],
      front,
      [
        [0, 10],
        [12, 10],
        [14, 8],
        [21, 8],
      ],
      18,
    )
    band(motor, 'Intake breather clamp', [-1176, 756, 13], [0, 0.992, 0.126], 7.7, 5, front)
  }

  function fitIgnitionAndIntake() {
    // Distributor drives from the camshaft end. The lead boots follow the
    // same 110:57 rake as the three ceramic plugs, then bend into a comb.
    const rotor = [-1150, 667, 61]
    turn(
      motor,
      'Distributor',
      alloy,
      rotor,
      left,
      [
        [0, 18],
        [4, 18],
        [6, 32],
        [9, 37],
        [14, 36],
        [18, 30],
        [31, 30],
        [38, 42],
        [43, 44],
        [67, 44],
        [68, 45],
        [71, 45],
      ],
      40,
    )
    turn(
      motor,
      'Distributor cap',
      nylon,
      rotor,
      left,
      [
        [70, 43],
        [72, 47],
        [76, 47],
        [77, 45],
        [99, 44],
        [103, 42],
        [105, 38],
      ],
      40,
    )
    for (let s of [-1, 1]) {
      box(motor, 'Distributor retainer', satin, [-1150 + s * 44.5, 667, 135], [4, 12, 42], 2)
      box(motor, 'Distributor lug', alloy, [-1150 + s * 39, 667, 111], [18, 18, 13], 4)
      bolt(motor, 'Distributor clip screw', [-1150 + s * 46, 667, 115], [s, 0, 0], 4.8)
    }
    const spark = V([-110, 57, 0]).normalize()
    const bootAxis = spark.toArray()
    for (let [i, z] of stations.entries()) {
      const socket = [-1246, 655.75, z]
      turn(
        motor,
        'Plug well',
        zincCast,
        socket,
        bootAxis,
        [
          [-6, 20],
          [4, 20],
          [11, 17],
          [12, 15],
        ],
        24,
      )
      turn(
        motor,
        'Plug boot',
        epdm,
        socket,
        bootAxis,
        [
          [10, 14],
          [13, 16],
          [17, 16],
          [18, 13.5],
          [27, 13],
          [28, 14],
          [31, 14],
          [33, 12],
          [38, 12],
          [39, 13],
          [42, 13],
          [43, 11],
          [48, 10],
          [51, 7],
          [52, 6.3],
        ],
        24,
      )
      const [x, y] = [
        [-1179, 683],
        [-1150, 696],
        [-1121, 683],
      ][i]
      turn(
        motor,
        'Distributor outlet',
        nylon,
        [x, y, 155],
        left,
        [
          [0, 13],
          [14, 12],
          [20, 9],
          [25, 9],
        ],
        18,
      )
      turn(
        motor,
        'HT terminal',
        epdm,
        [x, y, 172],
        left,
        [
          [0, 11.8],
          [3, 12.4],
          [5, 10.7],
          [14, 10.6],
          [17, 9.8],
          [22, 7],
          [24, 6],
        ],
        20,
      )
      const level = 747 - i * 12.5,
        lane = -1293 + 13 * i
      hose(
        motor,
        'HT lead',
        epdm,
        4.25,
        [
          axis(socket, bootAxis, 49),
          axis(socket, bootAxis, 60),
          [-1311, level - 21, z + 10],
          [lane, level - 1, z + 39],
          [lane, level, 43],
          [lane + 19, level, 111],
          [x - 61, level - 3, [201, 188, 164][i]],
          [x - 22, level - 10, [223, 205, 194][i]],
          [x, y + 13, [222, 208, 204][i]],
          [x, y, 195],
        ],
        72,
      )
      cyl(motor, 'HT lead guide', nylon, [lane, level, 38], [lane, level, 49], 6.8, 14)
    }
    const comb = box(motor, 'HT lead comb', nylon, [-1280, 734.5, 43], [49, 9, 10], 3)
    comb.rotation.z = -0.766
    hose(motor, 'HT lead clip arm', satin, 3.8, [
      [-1240, 695, 28],
      [-1256, 696, 36],
      [-1263, 710, 43],
      [-1262, 715, 43],
    ])
    // The centre coil post routes along the back of the distributor cap.
    turn(
      motor,
      'Distributor coil port',
      nylon,
      [-1150, 657, 159],
      left,
      [
        [0, 12],
        [18, 11],
        [22, 9],
      ],
      20,
    )
    turn(
      motor,
      'HT coil socket',
      epdm,
      [-1150, 657, 177],
      left,
      [
        [0, 12],
        [13, 11],
        [20, 7],
      ],
      20,
    )
    hose(motor, 'HT coil lead', epdm, 4.6, [
      [-1150, 657, 195],
      [-1138, 648, 212],
      [-1101, 627, 201],
      [-1034, 610, 140],
      [-963, 629, 113],
      [-934, 661, 99],
    ])
    box(motor, 'Distributor coil', nylon, [-930, 658, 84], [44, 47, 46], 8)
    box(motor, 'Distributor coil stay', satin, [-936, 695, 48], [17, 12, 16], 2)
    box(motor, 'Distributor coil flange', satin, [-932, 660, 58], [26, 78, 12], 4)
    for (let y of [628, 691]) bolt(motor, 'Distributor coil bolt', [-932, y, 63], left, 5)

    // Intake runners and a bolted plenum, trimmed clear of the tandem
    // master cylinder and injector plugs. The fuel rail has a real seat.
    for (let [i, z] of stations.entries()) {
      turn(
        motor,
        'Intake flange',
        alloy,
        [-1041, 610, z],
        rear,
        [
          [0, 33],
          [4, 34],
          [9, 34],
          [12, 31],
        ],
        24,
      )
      hose(
        motor,
        'Intake runner',
        alloy,
        24,
        [
          [-1034, 610, z],
          [-1007, 614, z],
          [-979, 655, z + 2],
          [-979, 700, z + 3],
          [-973, 731, z + 2],
        ],
        30,
      )
      const base = [-1005, 655, z],
        aim = V([-0.292, 1, 0]).normalize().toArray()
      turn(
        motor,
        'Injector seat',
        alloy,
        base,
        aim,
        [
          [-13, 13],
          [4, 14],
          [14, 11.5],
          [16, 10.5],
        ],
        18,
      )
      turn(
        motor,
        'Injector',
        nylon,
        base,
        aim,
        [
          [15, 9.5],
          [22, 10.2],
          [26, 8.5],
          [39, 9],
          [42, 10],
          [57, 10],
        ],
        18,
      )
      turn(
        motor,
        'Fuel rail socket',
        zinc,
        base,
        aim,
        [
          [52, 11],
          [60, 11],
          [61, 9],
          [82, 9],
        ],
        16,
      )
      box(motor, 'Injector plug', nylon, [-1030, 689, z], [22, 19, 18], 3)
      box(motor, 'Injector lock', ochre, [-1032, 698, z], [11, 4, 13], 1.2)
      hose(wire, 'Injector pigtail', epdm, 3.5, [
        [-1036, 693, z],
        [-1047, 702, z + 5],
        [-1045, 734, z + 4],
        [-1040, 756, z],
      ])
      if (i < 2) {
        box(motor, 'Fuel rail support', alloy, [-1024, 725, z + 47], [22, 30, 18], 4)
        bolt(motor, 'Fuel rail screw', [-1024, 740, z + 47])
      }
    }
    mould(motor, 'Plenum', alloy, -972, -97, [
      [708, 61, 254, 21],
      [712, 71, 260, 24],
      [718, 78, 268, 26],
      [726, 80, 271, 27],
      [748, 80, 271, 27],
      [760, 78, 268, 26],
      [767, 73, 264, 24],
      [771, 68, 259, 22],
      [773, 61, 252, 21],
    ])
    for (let z = -211; z <= 12; z += 31)
      box(motor, 'Plenum rib', zincCast, [-972, 772, z], [64, 5.8, 3.2], 1.5)
    turn(
      motor,
      'Fuel rail',
      satin,
      [-1028, 733, -244],
      left,
      [
        [0, 9],
        [2, 10],
        [10, 10],
        [12, 8.4],
        [278, 8.4],
        [280, 11],
        [286, 11],
        [289, 9],
      ],
      24,
    )
    for (let z of [-236, 33])
      cyl(motor, 'Fuel rail plug', zinc, [-1028, 733, z - 7], [-1028, 733, z + 7], 11, 6)
    hose(
      wire,
      'Engine loom',
      epdm,
      7.2,
      [
        relay,
        [-860, 721, 149],
        [-877, 649, 131],
        [-959, 618, 64],
        [-1010, 650, 58],
        [-1053, 704, 80],
        [-1050, 749, 66],
        [-1040, 756, 22],
        [-1040, 756, -155],
        [-1040, 756, -220],
      ],
      48,
    )
    for (let z of [-195, -93, 10]) {
      cyl(wire, 'Engine loom clip', nylon, [-1040, 756, z - 4], [-1040, 756, z + 4], 9, 16)
      box(motor, 'Fuel rail clip', nylon, [-1035, 745, z], [32, 5, 7], 2).rotation.z = -0.81
    }
    const throttle = [-975, 737, 21]
    turn(motor, 'Throttle body', zincCast, throttle, left, [
      [0, 34],
      [6, 38],
      [15, 38],
      [16, 35],
      [50, 35],
      [58, 32],
      [64, 31],
      [66, 32],
      [72, 32],
      [75, 30],
    ])
    box(motor, 'Throttle flange', alloy, [-975, 737, 45], [82, 81, 9], 7)
    for (let x of [-1007, -943])
      for (let y of [705, 769]) bolt(motor, 'Throttle flange bolt', [x, y, 49], left, 5)
    turn(
      motor,
      'Throttle spindle',
      satin,
      [-947, 738, 62],
      rear,
      [
        [0, 13],
        [17, 14],
        [20, 9],
        [27, 9],
      ],
      18,
    )
    cyl(motor, 'Throttle quadrant', steel, [-927, 738, 62], [-920, 738, 62], 23, 28)
    bolt(motor, 'Throttle nut', [-920, 738, 62], rear, 6)
    hose(motor, 'Throttle cable', epdm, 3.8, [
      [-923, 761, 62],
      [-914, 761, 14],
      [-871, 739, -56],
      [-796, 677, -111],
    ])
    // Connect both 8 mm fuel pipes to the supply and return ports.
    turn(
      motor,
      'Fuel regulator',
      zinc,
      [-1028, 733, 39],
      left,
      [
        [0, 11],
        [7, 12],
        [10, 14],
        [19, 14],
        [21, 13],
        [26, 13],
        [28, 10],
      ],
      20,
    )
    for (let e of [0, 14]) {
      hose(fuel, e ? 'Fuel return union' : 'Fuel supply union', epdm, 5.5, [
        [-1031 + e, 695, 76 + e],
        [-1031 + e, 710, 76 + e],
        [-1031 + e, 724, 71 + e],
        [-1034 + e, 733, 61],
      ])
      band(fuel, 'Fuel union clamp', [-1031 + e, 705, 76 + e], up, 5.5, 5, e ? rear : front)
    }

    // Filter lid and lower moulding have opposing returns around the seal.
    // The snorkel faces into the cold side of the bay, below the side outlet.
    const ax = -1148,
      az = -381
    mould(motor, 'Filter housing', nylon, ax, az, [
      [668, 110, 72, 16, 0, 13],
      [680, 121, 84, 17, 0, 14],
      [690, 148, 108, 18, 0, 10],
      [703, 159, 122, 16, 0, 5],
      [705, 173, 134, 17],
      [709, 173, 134, 17],
      [710, 169, 132, 16],
    ])
    mould(motor, 'Airbox gasket', seal, ax, az, [
      [709.5, 169, 132, 17],
      [713, 169, 132, 17],
    ])
    mould(motor, 'Airbox lid', nylon, ax, az, [
      [712, 171, 134, 17],
      [713, 175, 138, 17],
      [716, 175, 138, 17],
      [718, 165, 132, 16],
      [761, 163, 141, 17],
      [779, 157, 139, 17],
      [787, 149, 133, 19],
      [791, 140, 123, 21],
      [792, 130, 114, 19],
    ])
    for (let i = -3; i <= 3; i++)
      box(motor, 'Airbox rib', nylon, [ax + 17 * i, 792, az], [4.8, 7.5, 107], 2.3)
    for (let s of [-1, 1])
      for (let t of [-1, 1]) {
        const x = ax + 84 * s,
          z = az + 46 * t
        box(motor, 'Airbox clip saddle', nylon, [x, 707, z], [14, 34, 27], 3)
        cyl(
          motor,
          'Airbox clip pivot',
          satin,
          [x + 7 * s, 699, z - 12],
          [x + 7 * s, 699, z + 12],
          3,
          12,
        )
        hose(
          motor,
          'Airbox spring clip',
          steel,
          1.8,
          [
            [x + 6 * s, 699, z - 8],
            [x + 15 * s, 706, z - 8],
            [x + 12 * s, 721, z - 8],
            [x + 6 * s, 728, z - 6],
            [x - 3 * s, 726, z - 6],
            [x - 3 * s, 726, z + 6],
            [x + 6 * s, 728, z + 6],
            [x + 12 * s, 721, z + 8],
            [x + 15 * s, 706, z + 8],
            [x + 6 * s, 699, z + 8],
          ],
          42,
          8,
        )
      }
    for (let [x, y] of [
      [-1195, 645],
      [-1119, 656],
    ]) {
      box(motor, 'Airbox support', graphite, [x, 666, -376], [16, 8, 90], 3)
      turn(
        motor,
        'Airbox isolation bush',
        epdm,
        [x, y, -375],
        up,
        [
          [0, 9],
          [1, 11],
          [664 - y, 11],
        ],
        20,
      )
      box(motor, 'Airbox stay', graphite, [x, 674, -418], [17, 21, 8], 3)
      box(motor, 'Airbox foot', graphite, [x, 684, -425], [18, 6, 18], 3)
      bolt(motor, 'Airbox screw', [x, 686, -426], up, 4.6)
    }
    turn(
      motor,
      'Airbox outlet',
      nylon,
      [-1115, 757, -343],
      left,
      [
        [0, 30],
        [26, 31],
        [34, 29],
        [40, 27],
        [49, 26],
      ],
      28,
    )
    hose(
      motor,
      'Intake duct',
      epdm,
      27,
      [
        [-1115, 757, -300],
        [-1115, 759, -283],
        [-1115, 772, -254],
        [-1115, 778, -228],
        [-1115, 778, -192],
      ],
      34,
      32,
    )
    band(motor, 'Intake airbox clamp', [-1115, 758, -290], left, 27)
    const folds = [
      [0, 26.3],
      [1, 27.5],
      [7, 27.5],
    ]
    for (let i = 0; i < 11; i++) {
      const z = 8 + 10 * i
      folds.push([z, 28], [z + 2, 31], [z + 4, 32], [z + 6, 31.4], [z + 8, 28.4], [z + 9, 28])
    }
    folds.push([118, 27.5], [127, 27.5], [128, 26.4])
    turn(motor, 'Bellows', epdm, [-1115, 778, -195], left, folds, 32)
    hose(
      motor,
      'Intake duct',
      epdm,
      27,
      [
        [-1115, 778, -69],
        [-1115, 778, -32],
        [-1115, 778, 71],
        [-1112, 777, 107],
        [-1092, 772, 138],
        [-1050, 761, 151],
        [-1009, 747, 145],
        [-982, 738, 127],
        [-975, 737, 105],
        [-975, 737, 92],
      ],
      75,
      32,
    )
    turn(motor, 'Intake cuff', epdm, [-975, 737, 82], left, [
      [0, 31],
      [1, 33],
      [15, 33],
      [24, 29],
      [25, 27],
    ])
    band(motor, 'Intake throttle clamp', [-975, 737, 90], left, 33)
    band(motor, 'Intake support strap', [-1115, 778, -12], left, 27, 8, front)
    box(motor, 'Intake foot', nylon, [-1115, 745, -12], [24, 14, 12], 4)
  }

  function fitCooling() {
    // The cooler sits behind the condenser with a deep fan ring and an
    // actual twisted blade chord. Its return tank leaves room for the catch.
    box(cool, 'Radiator', iron, [-1414, 501, 78], [40, 225, 476], 4)
    for (let z = -144; z <= 313; z += 9)
      box(cool, 'Cooling fin', satin, [-1393, 501, z], [3.6, 219, 1.7], 0)
    for (let s of [-1, 1]) {
      const y = 501 + 118 * s
      mould(cool, 'Radiator header', nylon, -1414, 78, [
        [y - 14, 47, 474, 9],
        [y - 12, 54, 482, 11],
        [y - 9, 54, 484, 11],
        [y + 18, 54, 484, 10],
        [y + 22, 45, 483, 11],
        [y + 24, 37, 472, 10],
      ])
      box(cool, 'Radiator crimp', satin, [-1414, 501 + 108 * s, 78], [55, 4, 490], 2)
      for (let i = -5; i <= 5; i++)
        box(cool, 'Radiator header tab', satin, [-1387, 501 + 114 * s, 78 + i * 43], [3, 13, 14], 1)
      box(cool, 'Radiator channel', graphite, [-1413, 501, 78 + s * 238], [51, 229, 10], 4)
    }
    for (let z of [-133, 301]) {
      box(cool, 'Radiator saddle', graphite, [-1433, 642, z], [64, 9, 31], 4)
      turn(
        cool,
        'Radiator cushion',
        epdm,
        [-1414, 637, z],
        up,
        [
          [0, 10],
          [9, 14],
          [14, 14],
          [15, 12],
        ],
        18,
      )
      bolt(cool, 'Radiator mount', [-1414, 652, z])
    }
    const fan = [-1363, 501, 181]
    const shroud = grid(
      cool,
      'Fan shroud',
      nylon,
      64,
      6,
      (u, v) => {
        const p = [
          [-1394, 128],
          [-1389, 128],
          [-1386, 125],
          [-1382, 124],
          [-1336, 124],
          [-1334, 125],
          [-1333, 127],
        ][Math.round(6 * v)]
        return [p[0], 501 + p[1] * cos(tau * u), 181 + p[1] * sin(tau * u)]
      },
      [0, -1, 0],
    )
    shroud.geometry.userData.mm = 1.6
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7
      const blade = grid(
        cool,
        'Fan blade',
        nylon,
        13,
        8,
        (u, v) => {
          const f = v - 0.5,
            r = 34 + 82 * u - 11 * f * f,
            ang = a - 0.22 * u * u + f * (0.63 - 0.26 * u)
          return [-1362 + f * (13 + 13 * u) + 5 * f * f, 501 + r * cos(ang), 181 + r * sin(ang)]
        },
        rear,
      )
      blade.geometry.userData.mm = 2.1
    }
    turn(
      cool,
      'Fan motor',
      graphite,
      fan,
      rear,
      [
        [-22, 31],
        [-19, 37],
        [16, 38],
        [22, 36],
        [30, 35],
        [31, 39],
        [35, 39],
        [37, 35],
        [48, 31],
        [49, 27],
      ],
      36,
    )
    bolt(cool, 'Fan rotor nut', [-1314, 501, 181], rear, 7)
    for (let i = 0; i < 4; i++) {
      const a = PI * (0.25 + 0.5 * i)
      const p = [-1337, 501 + 126 * cos(a), 181 + 126 * sin(a)]
      box(
        cool,
        'Shroud strut',
        nylon,
        [-1336, 501 + 78 * cos(a), 181 + 78 * sin(a)],
        [7, 98, 11],
        3,
      ).rotation.x = a
      box(cool, 'Shroud ear', nylon, [-1365, p[1], p[2]], [59, 14, 16], 3)
      bolt(cool, 'Shroud screw', [-1336, p[1], p[2]], rear, 4.3)
    }
    const port = [-1391, 628, 282]
    turn(
      cool,
      'Radiator outlet',
      nylon,
      port,
      rear,
      [
        [-14, 20],
        [4, 20],
        [9, 18],
        [33, 18],
      ],
      26,
    )
    const upper = [
      [-1366, 628, 282],
      [-1347, 628, 282],
      [-1320, 638, 267],
      [-1301, 654, 220],
      [-1286, 661, 142],
      [-1260, 649, 100],
      [-1231, 635, 98],
      [-1214, 635, 98],
    ]
    hose(cool, 'Upper radiator hose', epdm, 18, upper, 64, 26)
    band(cool, 'Radiator hose clamp', [-1355, 628, 282], rear, 18)
    band(cool, 'Thermostat hose clamp', [-1223, 635, 98], rear, 18)
    turn(
      cool,
      'Thermostat elbow',
      alloy,
      [-1168, 635, 98],
      front,
      [
        [0, 19],
        [22, 22],
        [26, 24],
        [36, 24],
        [38, 20],
        [54, 18],
      ],
      24,
    )
    turn(
      cool,
      'Thermostat housing',
      alloy,
      [-1178, 625, 49],
      left,
      [
        [0, 28],
        [8, 31],
        [13, 31],
        [15, 26],
        [43, 26],
        [60, 22],
        [63, 17],
      ],
      28,
    )
    for (let x of [-1207, -1149]) bolt(cool, 'Thermostat screw', [x, 625, 62], left, 5)
    turn(
      cool,
      'Water pump outlet',
      alloy,
      [-1052, 542, -234],
      [0, -0.745, -0.667],
      [
        [0, 18],
        [14, 18],
        [16, 16],
        [33, 14],
      ],
      20,
    )
    turn(
      cool,
      'Lower radiator outlet',
      nylon,
      [-1401, 392, -112],
      rear,
      [
        [0, 17],
        [14, 17],
        [17, 15],
        [32, 14],
      ],
      18,
    )
    hose(
      cool,
      'Lower coolant hose',
      epdm,
      13,
      [
        [-1373, 392, -112],
        [-1348, 392, -112],
        [-1339, 362, -181],
        [-1310, 341, -251],
        [-1243, 322, -275],
        [-1152, 317, -276],
        [-1086, 338, -273],
        [-1064, 390, -271],
        [-1063, 447, -270],
        [-1055, 499, -266],
        [-1052, 516, -259],
        [-1052, 524, -253],
      ],
      78,
      18,
    )
    band(cool, 'Water pump clamp', [-1053, 507, -263], [0.15, 0.91, 0.39], 13, 7, front)
    band(cool, 'Coolant return clamp', [-1362, 392, -112], rear, 14)
    // Filler with a locking crossbar, turned lips and a small relief tube.
    const neck = [-1352, 654, 228]
    hose(cool, 'Filler neck riser', nylon, 17, [
      [-1410, 632, 225],
      [-1394, 645, 225],
      [-1363, 648, 227],
      [-1352, 659, 228],
    ])
    turn(cool, 'Filler neck', satin, neck, up, [
      [0, 25],
      [6, 25],
      [9, 19],
      [36, 19],
      [37, 22],
      [40, 22],
      [42, 20],
    ])
    turn(cool, 'Radiator cap gasket', epdm, neck, up, [
      [41, 22],
      [45, 23],
    ])
    turn(
      cool,
      'Radiator cap',
      steel,
      neck,
      up,
      [
        [44, 24],
        [45, 25],
        [50, 25],
        [52, 23],
        [54, 21],
        [55, 19],
      ],
      36,
    )
    box(cool, 'Radiator cap tabs', satin, [-1352, 703, 228], [24, 8, 66], 3.7)
    turn(
      cool,
      'Radiator cap warning',
      service,
      neck,
      up,
      [
        [54.5, 16],
        [55.5, 16],
      ],
      30,
    )
    marking(cool, 'Radiator cap legend', '0.9', [-1352, 709.82, 228], 5.7, black)
    const tank = [-1318, 689, -479]
    mould(
      cool,
      'Reservoir',
      poly,
      tank[0],
      tank[2],
      [
        [689, 90, 41, 12, 0, 54],
        [692, 99, 48, 14, 0, 52],
        [700, 108, 60, 16, 0, 48],
        [709, 115, 81, 19, 0, 39],
        [729, 115, 105, 19, 0, 24],
        [738, 111, 100, 18, 0, 14],
        [742, 104, 97, 19, 0, 11],
        [745, 92, 94, 20, 0, 6],
        [746, 81, 79, 18, 0, 4],
      ],
      8,
    )
    mould(cool, 'Reservoir weld', poly, tank[0], tank[2], [
      [710, 117, 83, 18, 0, 39],
      [711, 121, 88, 20, 0, 38],
      [714, 121, 92, 20, 0, 36],
      [715, 117, 90, 19, 0, 35],
    ])
    for (let y of [695, 724])
      box(cool, 'Reservoir level rib', poly, [-1318, y, y === 695 ? -401 : -402], [68, 3, 4], 1)
    turn(
      cool,
      'Reservoir neck',
      poly,
      [-1327, 742, -479],
      up,
      [
        [0, 26],
        [5, 24],
        [8, 20],
        [20, 20],
      ],
      28,
    )
    turn(
      cool,
      'Coolant cap',
      service,
      [-1327, 755, -479],
      up,
      [
        [0, 22],
        [2, 25],
        [3, 24, 1],
        [13, 24, 1],
        [15, 23],
        [16, 20],
      ],
      48,
    )
    box(cool, 'Coolant cap pull', service, [-1327, 760, -455], [18, 8, 15], 3)
    marking(cool, 'Reservoir cap legend', 'COOLANT', [-1327, 771.27, -479], 4.1, black)
    for (let x of [-1356, -1280]) {
      box(cool, 'Reservoir foot', poly, [x, 686, -432], [19, 12, 33], 4)
      bolt(cool, 'Reservoir stay', [x, 691, -437], up, 4.4)
    }
    turn(
      cool,
      'Reservoir inlet',
      poly,
      [-1356, 706, -415],
      left,
      [
        [0, 8],
        [20, 8],
        [21, 5.6],
        [34, 5.6],
        [35, 4.4],
        [38, 4.4],
      ],
      16,
    )
    turn(
      cool,
      'Radiator overflow nipple',
      satin,
      [-1352, 678, 215],
      right,
      [
        [0, 7],
        [11, 7],
        [12, 5.6],
        [26, 5.6],
        [27, 4],
        [30, 4],
      ],
      16,
    )
    hose(
      cool,
      'Expansion line',
      epdm,
      5,
      [
        [-1352, 678, 190],
        [-1354, 678, 164],
        [-1401, 665, 135],
        [-1410, 660, 23],
        [-1402, 657, -94],
        [-1386, 659, -154],
        [-1382, 660, -265],
        [-1359, 673, -309],
        [-1356, 704, -349],
        [-1356, 706, -381],
      ],
      72,
    )
    turn(
      cool,
      'Overflow clip',
      satin,
      [-1356, 706, -377],
      left,
      [
        [0, 5.9],
        [1, 6.5],
        [5, 6.5],
        [6, 5.9],
      ],
      18,
    )
    for (let [x, y, z] of [
      [-1410, 661, 47],
      [-1406, 658, -63],
    ]) {
      cyl(cool, 'Radiator pipe clip', nylon, [x, y, z - 4], [x, y, z + 4], 7.2, 14)
      box(cool, 'Radiator clip tab', nylon, [x, 650, z], [6, 18, 8], 2)
    }
    // Open airbox inlet and rolled lip, with a recessed mesh screen.
    turn(
      motor,
      'Airbox snorkel base',
      nylon,
      [-1215, 693, -372],
      front,
      [
        [0, 20],
        [7, 21],
        [11, 17],
        [22, 16],
      ],
      26,
    )
    const duct = grid(
      motor,
      'Airbox snorkel',
      nylon,
      32,
      6,
      (u, v) => {
        const [x, r] = [
          [-1236, 17],
          [-1260, 17],
          [-1297, 18],
          [-1303, 19],
          [-1311, 20],
          [-1315, 21],
          [-1318, 21],
        ][Math.round(v * 6)]
        return [x, 693 + r * cos(tau * u), -372 + r * sin(tau * u)]
      },
      [0, -1, 0],
    )
    duct.geometry.userData.mm = 2
    cyl(motor, 'Airbox inlet screen', seal, [-1269, 693, -372], [-1267, 693, -372], 16.6, 32)
    for (let i = -3; i <= 3; i++) {
      const len = Math.sqrt(16.5 ** 2 - (4 * i) ** 2)
      cyl(
        motor,
        'Airbox intake grille',
        iron,
        [-1270, 693 + 4 * i, -372 - len],
        [-1270, 693 + 4 * i, -372 + len],
        0.87,
        8,
      )
    }
  }

  function fitDrives() {
    // External common tangents. Vary each wrap by the neighbouring pulley
    // radii so that the two straight runs land on the actual pitch circles.
    function belt(g, name, m, discs, z, width, stock, extra = stock - 0.12) {
      const normals = discs.map(([x, y, r], i) => {
        const [xx, yy, rr] = discs[(i + 1) % discs.length]
        return Math.atan2(yy - y, xx - x) - Math.acos((r - rr) / Math.hypot(xx - x, yy - y))
      })
      const row = []
      discs.forEach(([x, y, r], i) => {
        const a = normals[(i + discs.length - 1) % discs.length]
        const da = (normals[i] - a + tau) % tau,
          n = Math.max(6, Math.ceil(da * 13))
        for (let j = 0; j <= n; j++) {
          const t = a + (da * j) / n
          row.push([x + (r + extra) * cos(t), y + (r + extra) * sin(t), cos(t), sin(t)])
        }
      })
      const mid = row[Math.floor(row.length / 2)]
      const o = grid(
        g,
        name,
        m,
        row.length,
        3,
        (u, v) => {
          const [x, y] = row[Math.round(u * row.length) % row.length]
          return [x, y, z + width * (v - 0.5)]
        },
        [mid[2], mid[3], 0],
      )
      o.geometry.userData.mm = stock
      return row
    }
    const timingCentres = [
      [-1150, 667, 48],
      [-1150, 404, 24],
    ]
    belt(timing, 'Timing belt', seal, timingCentres, -269, 12, 3.8)
    const guard = belt(casting, 'Belt guard return', nylon, timingCentres, -270, 22, 2.7, 12)
    const face = new T.Shape(guard.map(([x, y]) => new T.Vector2(x, y)))
    const bore = new T.Path()
    bore.absarc(-1150, 404, 22, 0, tau, true)
    face.holes.push(bore)
    const cap = new T.ExtrudeGeometry(face, {
      depth: 2,
      steps: 1,
      bevelSegments: 2,
      bevelThickness: 1,
      bevelSize: 1,
      curveSegments: 16,
    })
    c.add(casting, 'Belt guard', cap, nylon, [0, 0, -282])
    turn(
      casting,
      'Belt guard inspection cap',
      epdm,
      [-1150, 667, -282],
      right,
      [
        [0, 23],
        [2, 24],
        [4, 23],
        [5, 21],
      ],
      24,
    )
    for (let [x, y] of [
      [-1198, 697],
      [-1102, 697],
      [-1197, 573],
      [-1103, 573],
    ]) {
      bolt(casting, 'Guard fixing', [x, y, -283], right, 4.4)
      cyl(casting, 'Guard spacer', nylon, [x, y, -281], [x, y, -253], 3.15, 16)
    }
    turn(
      casting,
      'Guard boss',
      iron,
      [-1150, 482, -247],
      right,
      [
        [0, 14],
        [11, 12],
        [15, 10],
        [35, 10],
      ],
      22,
    )
    bolt(casting, 'Guard screw', [-1150, 482, -282.8], right, 4)
    const ancillaries = [
      [-1300, 476, 25],
      [-1150, 404, 44],
      [-970, 524, 34],
    ]
    belt(aux, 'Accessory belt', epdm, ancillaries, -292, 9, 3.4)
    for (let [x, y, r] of ancillaries) {
      for (let z of [-286, -298])
        cyl(aux, 'Belt pulley flange', iron, [x, y, z - 1.35], [x, y, z + 1.35], r + 2, 44)
      turn(
        aux,
        'Belt pulley hub',
        satin,
        [x, y, -299],
        right,
        [
          [0, r * 0.56],
          [2, r * 0.58],
          [5, r * 0.48],
          [7, 12],
        ],
        26,
      )
      bolt(aux, 'Pulley retaining bolt', [x, y, -306], right, 7.5)
    }
    // Rounded casting webs and accessible service points.

    for (let a of [0.32, 0.84, 1.35, 1.95, 2.6]) {
      const x = cos(a),
        y = sin(a)
      hose(
        trans,
        'Clutch bell web',
        alloy,
        4.6,
        [
          [-1150 + x * 122, 404 + y * 122, 59],
          [-1150 + x * 111, 404 + y * 111, 89],
          [-1143 + x * 103, 404 + y * 103, 116],
          [-1119 + x * 92, 404 + y * 92, 145],
        ],
        18,
      )
      // At the last web the starter mounting lug shares this fixing.
      if (a < 2.6) bolt(trans, 'Clutch flange stud', [-1150 + x * 119, 404 + y * 119, 62], left, 5)
    }
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7
      bolt(trans, 'Transmission cover bolt', [-1119 + 64 * cos(a), 404 + 64 * sin(a), 371], left, 5)
    }
    turn(
      trans,
      'Gearbox fill plug',
      satin,
      [-1118, 423, 367],
      left,
      [
        [0, 14],
        [5, 14],
        [8, 12],
        [11, 12],
      ],
      6,
    )
    for (let s of [-1, 1]) {
      for (let i = -3; i <= 3; i++) {
        const z = -109 + i * 44
        cyl(
          casting,
          'Water jacket boss',
          iron,
          [-1150 + 80 * s, 514, z],
          [-1150 + 87 * s, 514, z],
          9,
          16,
        )
        box(casting, 'Head bridge', alloy, [-1150 + 94 * s, 655, z], [15, 47, 6], 2.5)
      }
      for (let y of [373, 421]) {
        const x = -1150 + s * 89
        box(casting, 'Crankcase rib', iron, [x, y, -96], [6, 7, 273], 3)
      }
      for (let z of [-248, -154, -60, 34])
        bolt(casting, 'Deck plug', [-1150 + 105 * s, 590, z], [s, 0, 0], 5.3)
    }
    for (let z of [-246, -151, -57, 25]) {
      box(casting, 'Head bolt land', alloy, [-1248, 662, z], [14, 51, 17], 6)
      bolt(casting, 'Gallery side plug', [-1255, 670, z], front, 5.4)
    }
  }

  function fitExhaustAndDipsticks() {
    // Three separate exhaust runners enter the same tapered collector.
    box(ex, 'Exhaust manifold gasket', iron, [-1257, 598, -109], [5.2, 52, 273], 2)
    box(ex, 'Exhaust flange', iron, [-1266, 598, -109], [14, 55, 273], 5.5)
    for (let [i, z] of stations.entries()) {
      const lane = i - 1
      turn(
        ex,
        'Exhaust seat',
        iron,
        [-1266, 598, z],
        front,
        [
          [0, 25],
          [8, 26],
          [13, 23],
          [17, 21],
        ],
        24,
      )
      hose(
        ex,
        'Exhaust branch',
        iron,
        19,
        [
          [-1278, 598, z],
          [-1295, 598, z],
          [-1319, 583, z - 3 * lane],
          [-1331, 548, -109 + 68 * lane],
          [-1328, 510, -109 + 51 * lane],
          [-1317, 475, -109 + 40 * lane],
        ],
        45,
        22,
      )
    }
    for (let z of [-238, -156, -62, 20])
      for (let y of [584, 610]) bolt(ex, 'Exhaust stud', [-1272, y, z], front, 5.2)
    mould(ex, 'Exhaust collector', iron, -1314, -109, [
      [421, 42, 45, 18, 9, 3],
      [426, 47, 55, 21, 7, 2],
      [456, 54, 116, 24],
      [478, 56, 128, 25, -3],
      [483, 54, 124, 24, -4],
    ])
    hose(
      ex,
      'Exhaust outlet',
      iron,
      21,
      [
        [-1306, 427, -105],
        [-1295, 393, -105],
        [-1284, 355, -105],
        [-1275, 335, -105],
      ],
      29,
    )
    const downpipe = V([1, -1.75, 0]).normalize().toArray()
    turn(
      ex,
      'Exhaust union',
      satin,
      [-1275, 335, -105],
      downpipe,
      [
        [-9, 23],
        [-6, 31],
        [-5, 33],
        [6, 33],
        [7, 31],
        [8, 23],
      ],
      26,
    )
    for (let s of [-1, 1]) bolt(ex, 'Exhaust union nut', [-1272, 329, -105 + 27 * s], downpipe, 4.6)

    // Formed heat shield. The channels and the rolled sides are part of the
    // pressed mid-surface and retain their depth on the isolated assembly.
    const shieldCurve = new T.CatmullRomCurve3(
      [
        [-1284, 630, 126],
        [-1309, 626, 126],
        [-1336, 611, 121],
        [-1352, 589, 111],
        [-1361, 555, 94],
        [-1359, 511, 77],
        [-1350, 469, 60],
      ].map(V),
    )
    const shield = (u, v) => {
      const p = shieldCurve.getPoint(v),
        d = shieldCurve.getTangent(v),
        a = 2 * u - 1
      const roll = 8 * Math.pow(Math.abs(a), 16)
      const lip = 3 * Math.exp(-(((Math.abs(a) - 0.88) / 0.055) ** 2))
      const field = c.smooth((v - 0.07) / 0.14) * c.smooth((0.92 - v) / 0.18)
      const rib =
        field * [-0.62, 0, 0.62].reduce((acc, b) => acc + 4.3 * Math.exp(-(((a - b) / 0.144) ** 4)), 0)
      const off = (lip + rib - roll) / Math.hypot(d.x, d.y)
      return [p.x + d.y * off, p.y - d.x * off, -109 + a * p.z]
    }
    const sh = grid(ex, 'Exhaust heat shield', satin, 48, 40, shield, front)
    sh.geometry.userData.mm = 1.05
    for (let s of [-1, 1]) {
      const p = shield(0.5 + s * 0.325, 0.1)
      cyl(ex, 'Heat shield support', iron, [p[0] + 17, 609, p[2]], p, 5.3, 16)
      bolt(ex, 'Shield bolt', p, [-0.261, 0.965, 0], 5.8)
    }
    const anchor = shield(0.5, 0.888)
    cyl(ex, 'Heat shield lower support', iron, [-1315, 478, -109], anchor, 6.2, 16)
    bolt(ex, 'Shield bolt', anchor, front, 5.7)

    for (let [g, p, route] of [
      [
        motor,
        [-1294, 659, -264],
        [
          [-1227, 538, -245],
          [-1259, 548, -259],
          [-1285, 604, -264],
        ],
      ],
      [
        trans,
        [-1220, 623, 180],
        [
          [-1188, 453, 206],
          [-1200, 485, 197],
          [-1215, 555, 180],
        ],
      ],
    ]) {
      const [x, y, z] = p
      hose(g, 'Dipstick guide', satin, 5.6, [...route, p])
      turn(
        g,
        'Dipstick seal',
        epdm,
        p,
        up,
        [
          [-8, 7],
          [-5, 9],
          [4, 9],
          [8, 6],
        ],
        18,
      )
      cyl(g, 'Dipstick', zinc, p, [x, y + 15, z], 3.5, 12)
      const loop = Array.from({ length: 32 }, (_, i) => [
        x,
        y + 26 + sin((i * tau) / 32) * 13,
        z + cos((i * tau) / 32) * 10,
      ])
      path(g, 'Dipstick loop', service, loop, 3.6, true)
      turn(
        g,
        'Dipstick grip',
        service,
        p,
        up,
        [
          [7, 5],
          [10, 6],
          [16, 6],
        ],
        16,
      )
    }
  }

  function fitPowerAndBrakes() {
    // B20 donor top, terminals and harness share the same modelled post
    // centres. Terminate the positive feed at the solenoid and bolt the
    // negative strap to the inner edge of the tower, outside the tub.
    for (const o of car.children) {
      if (o.name === 'Battery rating') o.position.y -= 0.12
      if (o.name === 'Battery case marking') o.position.z -= 0.21
    }
    const leads = car.children.filter((o) => o.name === 'Battery lead')
    const ground = leads.find((o) => o.geometry.parameters.path.points[0].x > -1080)
    const positive = leads.find((o) => o !== ground)
    const postZ = 256.93
    if (ground && positive) {
      const p = ground.geometry.parameters.path.points[0].toArray()
      const reroute = [
        p,
        [-976, 828, postZ],
        [-953, 806, 266],
        [-951, 785, 310],
        [-965, 770, 348],
        [-972, 756, 375],
      ]
      const groundCurve = new T.CatmullRomCurve3(reroute.map(V))
      ground.geometry.dispose()
      ground.geometry = new T.TubeGeometry(groundCurve, 37, 6.1, 12, false)
      box(car, 'Battery ground lug', satin, [-972, 752.1, 379], [19, 5, 22], 2.3)
      bolt(car, 'Battery ground clamp', [-972, 754.3, 384], up, 5.7)
      const z0 = positive.geometry.parameters.path.points.at(-1).toArray()
      const redLead = positive.material
      hose(car, 'Battery lead to starter', redLead, 6.1, [
        z0,
        [-1253, 524, 245],
        [-1255, 516, 204],
        [-1278, 526, 162],
        [-1284, 526, 134],
      ])
      turn(
        car,
        'Battery cable joint',
        epdm,
        z0,
        [0.39, -0.63, -0.67],
        [
          [-9, 7.8],
          [-7, 8.7],
          [14, 8.7],
          [16, 7.8],
        ],
        16,
      )
      turn(
        aux,
        'Starter feed stud',
        zinc,
        [-1284, 526, 117],
        left,
        [
          [0, 9],
          [6, 9],
          [8, 6],
          [21, 6],
        ],
        16,
      )
      turn(
        aux,
        'Starter feed boot',
        redLead,
        [-1284, 526, 126],
        left,
        [
          [0, 11],
          [1, 12],
          [12, 11],
          [17, 8],
        ],
        18,
      )
      hose(wire, 'Battery positive', redLead, 4.2, [
        [-1167, 825, 245],
        [-1176, 815, 227],
        [-1160, 804, 208],
        [-1098, 799, 202],
        [-985, 796, 199],
        [-928, 796, 198],
        [-907, 796, 198],
      ])
      turn(
        wire,
        'Battery positive lug',
        zinc,
        [-900, 796, 198],
        front,
        [
          [0, 9],
          [6, 9],
          [8, 7],
          [15, 7],
        ],
        16,
      )
      for (let s of [-1, 1]) {
        const x = -1087 + 77.69 * s
        turn(
          car,
          'Battery terminal collar',
          satin,
          [x, 811, postZ],
          up,
          [
            [0, 15],
            [1, 16],
            [6, 16],
            [7, 14],
          ],
          24,
        )
        box(car, 'Battery clamp ear', satin, [x, 815, postZ + 15], [19, 8, 10], 2.5)
        cyl(
          car,
          'Battery clamp stud',
          zinc,
          [x - 12, 815, postZ + 17],
          [x + 12, 815, postZ + 17],
          2.4,
          12,
        )
        bolt(car, 'Battery clamp screw', [x + s * 9, 815, postZ + 17], [s, 0, 0], 4.5)
        const bx = x + s * 31
        turn(
          car,
          'Battery cable sleeve',
          s < 0 ? redLead : seal,
          [bx, 828, postZ],
          [s, -0.07, 0],
          [
            [-5, 7],
            [-4, 7.5],
            [-1, 7.5],
            [0, 7],
            [3, 7],
            [4, 6.5],
          ],
          16,
        )
      }
      for (let x of [-1189, -984]) box(car, 'Battery tray stop', seal, [x, 617, 299], [7, 11, 107], 3)
    }
    // The service box has a real holder for each of its six blade fuses.
    box(wire, 'Fuse surround', nylon, [-863, 811, 215], [76, 8, 129], 4)
    for (let i = 0; i < 6; i++) {
      const z = 175 + i * 16
      box(wire, 'Fuse holder', seal, [-866, 815, z], [28, 7, 14], 1.6)
      box(wire, 'Fuse cap', i % 2 ? ochre : red, [-866, 819, z], [21, 5, 10], 1.8)
      for (let sign of [-1, 1])
        box(wire, 'Fuse test tab', zinc, [-866 + sign * 6.6, 821.4, z], [3, 1, 3], 0.4)
    }
    for (let z of [160, 270]) {
      box(wire, 'Fuse box bracket', satin, [-814, 776, z], [28, 9, 19], 3)
      bolt(wire, 'Fuse box mounting screw', [-817, 780, z])
    }

    // RHD tandem cylinder and remote-height reservoir. A step in the feed
    // hoses keeps the plenum, servo case and reservoir on separate stations.
    const push = [-836, 692, -256]
    turn(
      hyd,
      'Brake servo',
      nylon,
      push,
      front,
      [
        [0, 52],
        [3, 65],
        [9, 67],
        [18, 67],
        [23, 67],
        [25, 68],
        [28, 68],
        [30, 67],
        [38, 67],
        [44, 64],
        [49, 60],
        [51, 55],
        [53, 41],
      ],
      44,
    )
    turn(
      hyd,
      'Brake servo collar',
      iron,
      push,
      front,
      [
        [52, 34],
        [54, 35],
        [59, 35],
        [60, 31],
      ],
      28,
    )
    turn(
      hyd,
      'Master cylinder',
      alloy,
      push,
      front,
      [
        [59, 27],
        [64, 29],
        [70, 29],
        [73, 22],
        [89, 21],
        [112, 21],
        [115, 23],
        [123, 23],
        [125, 20],
        [157, 20],
        [163, 17],
        [169, 17],
        [171, 13],
      ],
      32,
    )
    for (let s of [-1, 1]) bolt(hyd, 'Master cylinder nut', [-896, 692, -256 + s * 27], front, 5.4)
    for (let x of [-924, -973]) {
      turn(
        hyd,
        'Outlet union',
        zinc,
        [x, 680, -240],
        up,
        [
          [-13, 8],
          [-9, 8],
          [-8, 5],
          [2, 6],
          [6, 8],
        ],
        6,
      )
      turn(
        hyd,
        'Reservoir feed boss',
        satin,
        [x, 710, -256],
        up,
        [
          [0, 12],
          [8, 12],
          [12, 10],
        ],
        16,
      )
      hose(hyd, 'Reservoir feed', epdm, 8, [
        [x, 718, -256],
        [x - 5, 725, -274],
        [x - 15, 741, -301],
        [x - 20, 760, -310],
        [x - 20, 768, -310],
      ])
    }
    for (let x of [-944, -993])
      turn(
        hyd,
        'Brake reservoir boss',
        poly,
        [x, 753, -310],
        up,
        [
          [0, 10],
          [3, 11],
          [8, 11],
          [16, 14],
        ],
        18,
      )
    mould(hyd, 'Brake reservoir', poly, -978, -314, [
      [762, 78, 40, 10],
      [765, 90, 54, 11],
      [770, 102, 66, 12],
      [807, 105, 69, 14],
      [814, 100, 66, 14],
      [820, 86, 60, 16],
      [822, 69, 53, 17],
    ])
    mould(hyd, 'Brake reservoir weld', poly, -978, -314, [
      [792, 108, 72, 14],
      [793, 113, 76, 15],
      [796, 113, 76, 15],
      [797, 108, 72, 14],
    ])
    turn(hyd, 'Brake reservoir neck', poly, [-978, 818, -314], up, [
      [0, 27],
      [6, 24],
      [13, 23],
    ])
    turn(
      hyd,
      'Brake cap',
      nylon,
      [-978, 827, -314],
      up,
      [
        [0, 25],
        [2, 28],
        [4, 27, 1.5],
        [16, 27, 1.5],
        [18, 26],
        [19, 23],
      ],
      48,
    )
    marking(hyd, 'Brake cap legend', 'DOT 3', [-978, 846.26, -314], 6.2, ivory)
    // The wiper drive sits in the saddle beneath the cowl.
    turn(
      wire,
      'Wiper motor',
      nylon,
      [-875, 780, -180],
      right,
      [
        [0, 16],
        [4, 19],
        [93, 19],
        [96, 19.8],
        [105, 19.8],
        [112, 16],
      ],
      24,
    )
    turn(
      wire,
      'Wiper motor ring',
      satin,
      [-875, 780, -217],
      right,
      [
        [0, 20],
        [6, 20],
      ],
      24,
    )
    box(wire, 'Wiper gearbox', alloy, [-865, 782, -312], [48, 36, 54], 9)
    cyl(wire, 'Wiper spindle', satin, [-884, 782, -260], [-884, 819, -260], 8, 16)
  }

  function fitAccessories() {
    // Ventilated alternator. The open windows in the two end frames expose
    // the stator winding. The pulley is on the same shaft as the front bearing.
    const copper = mat('Lacquered copper', 0x995230, 0.39, 0.62)
    const gen = [-1300, 476, -237]
    turn(
      aux,
      'Alternator rotor',
      iron,
      gen,
      left,
      [
        [-38, 36],
        [-32, 37],
        [32, 37],
        [40, 35],
      ],
      36,
    )
    const winding = [[-40, 26]]
    for (let i = -6; i < 7; i++) {
      const z = 6 * i
      winding.push([z - 2.7, 37], [z - 1.5, 39], [z + 1, 39], [z + 2.6, 37])
    }
    winding.push([40, 28])
    turn(aux, 'Alternator windings', copper, gen, left, winding, 32)
    turn(
      aux,
      'Alternator',
      alloy,
      gen,
      left,
      [
        [-15, 42],
        [-14, 45],
        [-10, 46],
        [-9, 43],
        [10, 43],
        [11, 46],
        [15, 46],
        [16, 42],
      ],
      40,
    )
    const frame = new T.Shape()
    for (let i = 0; i < 60; i++)
      frame[i ? 'lineTo' : 'moveTo'](44 * cos((i * tau) / 60), 44 * sin((i * tau) / 60))
    for (let i = 0; i < 10; i++) {
      const a = (tau * i) / 10,
        h = new T.Path()
      h.moveTo(24 * cos(a - 0.19), 24 * sin(a - 0.19))
      for (let j = 0; j <= 6; j++) {
        const t = a - 0.21 + (0.42 * j) / 6
        h.lineTo(38 * cos(t), 38 * sin(t))
      }
      for (let j = 0; j < 6; j++) {
        const t = a + 0.19 - (0.38 * j) / 6
        h.lineTo(24 * cos(t), 24 * sin(t))
      }
      frame.holes.push(h)
      const b = a + PI / 10
      const [x, y] = [-1300 + 42 * cos(b), 476 + 42 * sin(b)]
      box(aux, 'Alternator bridge', alloy, [x, y, -237], [5, 8, 87], 2).rotation.z = b
      if (i % 2) {
        cyl(aux, 'Alternator tie rod', satin, [x, y, -282], [x, y, -188], 2.3, 12)
        bolt(aux, 'Alternator nut', [x, y, -189], left, 3.5)
      }
    }
    for (let z of [-282, -195]) {
      const cast = new T.ExtrudeGeometry(frame, {
        depth: 5,
        bevelEnabled: true,
        bevelThickness: 0.45,
        bevelSize: 0.45,
        bevelSegments: 1,
        curveSegments: 4,
      })
      c.add(aux, 'Alternator vented end frame', cast, alloy, [-1300, 476, z])
    }
    cyl(aux, 'Accessory spindle', steel, [-1300, 476, -293], [-1300, 476, -269], 10)
    cyl(aux, 'Accessory bracket', graphite, gen, [-1220, 486, -219], 12, 20, 15)
    turn(
      aux,
      'Alternator rectifier',
      nylon,
      [-1300, 476, -192],
      left,
      [
        [0, 20],
        [3, 21],
        [13, 19],
        [16, 16],
      ],
      18,
    )
    turn(
      aux,
      'Alternator output post',
      zinc,
      [-1327, 454, -193],
      left,
      [
        [0, 9],
        [5, 9],
        [8, 6],
        [13, 6],
      ],
      16,
    )
    bolt(aux, 'Alternator output nut', [-1327, 454, -181], left, 4.3)
    for (let [g, name, x, y, z, r] of [
      [ac, 'AC compressor', -970, 524, -210, 43],
      [aux, 'Starter', -1295, 481, 90, 33],
    ]) {
      turn(
        g,
        name + ' drive end',
        alloy,
        [x, y, z - 44],
        right,
        [
          [0, r - 0.3],
          [1, r + 1.3],
          [5, r + 1.3],
          [7, r - 1.5],
          [12, r - 7],
          [15, r - 13],
        ],
        28,
      )
      turn(
        g,
        name + ' back plate',
        iron,
        [x, y, z + 44],
        left,
        [
          [0, r + 0.6],
          [1, r + 1],
          [8, r + 1],
          [10, r - 1],
          [13, r - 7],
        ],
        28,
      )
      for (let i = 0; i < 4; i++) {
        const a = PI * (i / 2 + 0.25)
        bolt(g, name + ' stud', [x + (r - 12) * cos(a), y + (r - 12) * sin(a), z + 56], left, 4)
      }
    }

    // Collar the cable and heater pass-throughs to the body service insert.
    for (const [group, name, y, z, r] of [
      [wire, 'Cluster harness grommet', 722, 76, 20],
      [aux, 'Clutch cable grommet', 698, -172, 10],
      [motor, 'Throttle cable grommet', 677, -111, 8],
      [ac, 'Refrigerant boot', 669, 134, 23],
      [cool, 'Heater hose boot', 643, 36, 15],
      [cool, 'Heater hose boot', 637, -34, 15],
    ]) {
      const x = z < -58 ? -798 : -794
      turn(
        group,
        name,
        epdm,
        [x, y, z],
        front,
        [
          [0, r],
          [5, r + 3],
          [8, r + 4],
          [10, r + 3],
          [12, r - 1],
          [19, r - 3],
        ],
        22,
      )
    }
    for (let s of [-1, 1]) {
      const p = [-830, 645, s * 35]
      turn(
        cool,
        'Heater pipe ferrule',
        satin,
        p,
        [0.89, 0.455, 0],
        [
          [-8, 11.5],
          [-7, 12.7],
          [7, 12.7],
          [8, 11.5],
        ],
        18,
      )
    }
    // Vacuum take-off and check valve on the assisted-brake installation.
    turn(
      hyd,
      'Servo check valve',
      epdm,
      [-879, 724, -224],
      front,
      [
        [0, 9],
        [6, 12],
        [11, 11],
        [17, 9],
      ],
      20,
    )
    turn(
      motor,
      'Plenum vacuum union',
      satin,
      [-940, 745, -178],
      rear,
      [
        [0, 9],
        [5, 9],
        [9, 7],
        [20, 7],
      ],
      20,
    )
    hose(hyd, 'Vacuum hose', epdm, 7, [
      [-891, 724, -224],
      [-901, 726, -220],
      [-899, 741, -197],
      [-907, 745, -180],
      [-925, 745, -178],
    ])
    turn(
      wire,
      'Battery cable guide',
      epdm,
      [-1087, 798.5, 201],
      rear,
      [
        [-5, 6],
        [-4, 7],
        [4, 7],
        [5, 6],
      ],
      16,
    )
    hose(wire, 'Battery clip support', nylon, 3, [
      [-1087, 798, 201],
      [-1087, 801, 212],
      [-1087, 806, 222],
    ])
    // Trim collars wrap the insulation as it leaves each electrical socket.
    for (let o of wire.children.slice()) {
      if (!['Fan feed', 'Wiper feed', 'Alternator lead', 'Washer feed', 'Horn lead'].includes(o.name))
        continue
      const { path, radius } = o.geometry.parameters,
        q = path.getPointAt(1),
        u = path.getTangentAt(1).negate().toArray()
      turn(
        wire,
        o.name + ' boot',
        epdm,
        q.toArray(),
        u,
        [
          [5, radius + 2],
          [11, radius + 2.5],
          [14, radius + 1],
          [18, radius + 1],
          [19, radius - 0.4],
        ],
        16,
      )
    }
    // The return strap is a distinct crimp and elbow, not a hanging lead.
    turn(
      car,
      'Battery ground ferrule',
      satin,
      [-972, 758, 372],
      [0.2, 0.47, -0.86],
      [
        [0, 7.7],
        [2, 8],
        [10, 8],
        [12, 7],
      ],
      16,
    )
  }
}
