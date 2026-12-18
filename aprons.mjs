// Millimetres in the uncorrected shell frame. The outboard mould line comes
// directly from the wheel-house wrap, so its end caps still meet each arch.
export function buildAprons(ctx) {
  const {
    car,
    mat,
    box,
    cyl,
    path,
    grid,
    seq,
    roundUV,
    mix,
    L,
    smooth,
    bump,
    cubic,
    front,
    paint,
    steel,
    chrome,
    seal,
    black,
    voids,
    graphite,
    satin,
    amber,
    optical,
  } = ctx
  const { sin, cos, PI, abs } = Math
  const skin = (g, name, m, w, h, f, n, mm = 3.5) => {
    const part = grid(g, name, m, w, h, f, n)
    part.geometry.userData.mm = mm
    return part
  }
  const remove = (g, test) => {
    for (const o of [...g.children])
      if (test(o.name)) {
        g.remove(o)
        o.geometry.dispose()
      }
  }
  const curve = (a, b, c, d, t) =>
    mix(mix(mix(a, b, t), mix(b, c, t), t), mix(mix(b, c, t), mix(c, d, t), t), t)
  const stops = [
    [225, 57],
    [239, 40],
    [257, 34],
    [275, 35],
    [308, 40],
    [363, 28],
    [424, 12],
    [438, 10],
    [444, 7],
    [468, 0],
    [490, 1],
    [511, 7],
    [525, 18],
    [530, 32],
  ]
  const tunnel = mat('Blackened intake baffle', 0x17181a, 0.85, 0.69)
  const fin = mat('E-coated cooling fin', 0x272932, 0.62, 0.59)
  const amberCover = mat('Prismatic indicator', 0xff7310, 0.17, 0.18, 0.49)
  const reflector = mat('Amber return prisms', 0xdb5108, 0.19, 0.41)
  const eCoat = mat('Pressed steel carrier', 0x353939, 0.48, 0.37)
  for (const e of [-1, 1]) {
    const fr = e < 0,
      g = car.getObjectByName(fr ? 'Front apron' : 'Rear apron'),
      normal = [e, 0, 0]
    const p = g.getObjectByName('Injection moulded wrap').geometry.attributes.position.array
    function skirt(w, v) {
      const i = Math.min(379, Math.floor((w + 950) / 5)),
        j = Math.min(97, Math.floor(v * 98)),
        a = (w + 950) / 5 - i,
        b = v * 98 - j
      const idx = 3 * (i + j * 381)
      return [0, 1, 2].map((k) => {
        const n = idx + k
        return L(L(p[n], p[n + 3], a), L(p[n + 1143], p[n + 1146], a), b)
      })
    }
    remove(g, (n) => !/^(Plate|KL )/.test(n))
    const x = (z, y) => 1667.5 - 24 * (z / 585) ** 2 - cubic(stops, y)
    const edge = (z) => 233 + 8 * bump(z / 380)
    const lo = fr ? 300 : 259,
      hi = 443,
      za = fr ? 392 : 238,
      zb = fr ? 498 : 280
    function cheek(t) {
      if (fr)
        return t < 0.69
          ? curve([za, lo], [485, lo], [532, 344], [540, 403], t / 0.69)
          : curve([540, 403], [545, 433], [537, hi], [zb, hi], (t - 0.69) / 0.31)
      return t < 0.23
        ? curve([za, lo], [266, lo], [272, 267], [278, 293], t / 0.23)
        : t < 0.78
          ? curve([278, 293], [288, 336], [303, 371], [309, 407], (t - 0.23) / 0.55)
          : curve([309, 407], [312, 434], [304, hi], [zb, hi], (t - 0.78) / 0.22)
    }
    // Each band goes from the opening to the perimeter. Carry the rolled edge
    // around the aperture, then return to either the duct or the number-plate well.
    for (const side of [-1, 1])
      for (const across of [true, false]) {
        const n = across ? 176 : 98,
          base = side === -1
        function rim(t) {
          if (across) return [(2 * t - 1) * (base ? za : zb), base ? lo : hi]
          const [z, y] = cheek(t)
          return [side * z, y]
        }
        function face(t, v) {
          const [z0, y0] = rim(t)
          const z = L(z0, (across ? 2 * t - 1 : side) * 560, v)
          const y = L(y0, across ? (base ? edge(z) : 530) : L(edge(560), 530, t), v)
          const d = Math.hypot(z - z0, y - y0)
          return [e * (x(z, y) - 5.5 * (1 - smooth(d / 10))), y, z]
        }
        skin(g, 'Injection moulded wrap', graphite, n, across ? 32 : 36, face, normal)
        function inside(t, v) {
          const [z, y] = rim(t)
          const a = 1 - (1 - v) ** 3
          return [
            e * L(x(z, y) - 5.5, fr ? 1500 : 1594, v),
            L(y, (hi + lo) / 2, 0.115 * a),
            z * (1 - (fr ? 0.028 : 0.04) * a),
          ]
        }
        skin(
          g,
          fr ? 'Intake throat' : 'Plate well',
          fr ? tunnel : graphite,
          n,
          14,
          inside,
          across ? [0, -side, 0] : [0, 0, -side],
        )
      }
    for (const s of [-1, 1]) {
      skin(g, 'Wrap corner', graphite, 78, 98, (u, v) => skirt(s * (560 + 390 * u), v), [0, 0, s])
      skin(
        g,
        'Bumper end',
        graphite,
        14,
        56,
        (t, v) => {
          const [x, y, z] = skirt(s * 950, v)
          return [x - e * 8 * (1 - Math.exp(-10 * t)), y, z * (1 - 0.228 * t)]
        },
        [-e, 0, 0],
      )
      const top = s > 0
      skin(
        g,
        'Moulding return',
        graphite,
        fr && top ? 380 : 244,
        fr && top ? 16 : 9,
        (u, t) => {
          const w = 1900 * u - 950,
            [x, y, z] = skirt(w, top ? 1 : 0)
          if (fr && top) {
            // The upper mounting shelf turns in under the lamps, then
            // wraps round the wing. Keep the turning radius clear of the arch.
            const turn = smooth((abs(w) - 562) / 208)
            return [
              x + (116 - 116 * turn) * t,
              y + sin(PI * t) * 2.1 - 5.8 * t ** 2,
              z * (1 - (.027 + .098 * turn) * t),
            ]
          }
          return [
            x - e * 65 * t * (1 - smooth((abs(w) - 541) / 186)),
            y + s * sin(PI * t) * 3,
            z * (1 - 0.063 * t),
          ]
        },
        [0, s, 0],
      )
      for (const y of [310, 392, 465]) {
        const a = skirt(950 * s, (y - 264) / 266)
        cyl(g, 'Stay rivet', black, [a[0], y, s * 637], [a[0] - e * 13, y, s * 637], 6, 12)
      }
    }
    // Pressed carrier, spot-welded flange, rail stand-offs and captive bolts.
    box(g, 'Crash rail', eCoat, [e * 1516, 473, 0], [54, 72, 1145], 8)
    for (const y of [453, 492]) box(g, 'Beam bead', black, [e * 1544, y, 0], [9, 12, 1107], 4)
    for (const s of [-1, 1]) {
      const z = s * 356
      box(g, 'Stay box', eCoat, [e * 1430, 467, z], [119, 64, 71], 5)
      box(g, 'Stay flange', eCoat, [e * 1489, 470, z], [7, 91, 114], 3)
      for (const dz of [-36, 36]) {
        cyl(g, 'Beam washer', satin, [e * 1543, 473, z + dz], [e * 1545, 473, z + dz], 11, 16)
        cyl(g, 'Beam bolt', steel, [e * 1545, 473, z + dz], [e * 1552, 473, z + dz], 7, 6)
      }
      box(g, 'Beam pad', seal, [e * 1587, 476, s * 471], [89, 48, 126], 6)
      box(g, 'Plate stay', fr ? tunnel : black, [e * (fr ? 1587 : 1578), 375, s * 179], [fr ? 88 : 60, fr ? 90 : 118, 25], 5)
    }
    const board = fr ? 1641 : 1617
    grid(g, 'Plate backing', black, 70, 20, (u, v) => [e * (board + 7.3), 303 + 118 * v, 476 * (u - 0.5)], [
      e,
      0,
      0,
    ]).geometry.userData.mm = 4
    if (!fr) {
      // Roll the edge of the rear number plate and close the gap back
      // to the rubber frame. Stay with the plate when it comes loose.
      const plate = g.getObjectByName('Plate').geometry
      const pos = plate.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const [a,b] = roundUV((1 - cos(PI * (i % 61) / 60)) / 2,
          (1 - cos(PI * Math.floor(i / 61) / 18)) / 2, .018, .075)
        pos.setXYZ(i, 1633, 306 + 112 * b, 469 * (a - .5))
      }
      plate.computeVertexNormals()
      const lip = []
      for (let i = 0; i < 4; i++) {
        const x = i < 2 ? 1 : -1, z = i === 1 || i === 2 ? -1 : 1
        for (let j = 0; j <= 7; j++) {
          const a = .5 * PI * (i + j / 7)
          lip.push([1632,362 + x * 48 + 9.5 * sin(a), z * 226 + 9.5 * cos(a)])
        }
      }
      path(g, 'Plate backing', graphite, lip, 1.27, true, true)
      box(g, 'Plate backing', seal, [1630.3,362,0], [4.4,119,474], 2)
      for (const s of [-1,1]) {
        // Bridge the stay to the backing. A shielded pair of lamps
        // above the plate shares the parking light's powered material.
        box(g, 'Plate stay', black, [1614,369,s * 179], [16,89,21], 3)
        const at = s * 139
        box(g, 'Lamp number plate housing', black, [1633,440,at], [31,10,69], 4)
        box(g, 'Lamp number plate lens', ctx.lamp, [1633,435,at], [14,4,50], 1.7)
        for (const dz of [-29,29])
          cyl(g, 'Lamp number plate fastener', satin, [1633,436,at+dz], [1633,434,at+dz], 2.6, 12)
        const z = s * 222
        cyl(g, 'Plate screw', black, [1632,389,z], [1634.4,389,z], 6.8, 28, 6.15)
        cyl(g, 'Plate screw', steel, [1634,389,z], [1636.6,389,z], 4.6, 28, 3.85)
        for (const n of [-1,1])
          box(g, 'Plate screw', voids, [1636.55,389,z], [.52,.93,5.45], .19).rotation.x = n * PI / 4
      }
      // Follow the outline at the far end of the recess, including the radiused bottom.
      skin(
        g,
        'Plate recess floor',
        graphite,
        74,
        60,
        (u, v) => {
          const [z, y] = cheek(v)
          return [1594, L(y, (lo + hi) / 2, 0.115), (2 * u - 1) * 0.96 * z]
        },
        normal,
      )
      continue
    }
    // Radius the front plate blank before turning the narrow perimeter bead.
    // It stays in its own damage group together with the two fixings.
    remove(g, n => n === 'Plate')
    skin(g, 'Plate', ctx.ivory, 104, 28, (u, v) => {
      const [a, b] = roundUV(u, v, .012, .05)
      const margin = Math.min(a * 469, (1 - a) * 469, b * 112, (1 - b) * 112)
      return [-1657 - .64 * bump((margin - 4.2) / 2.25), 306 + 112 * b, 469 * (a - .5)]
    }, front, 1.2)
    for (const s of [-1, 1]) {
      const z = 222 * s
      cyl(g, 'Plate screw', seal, [-1656,389,z], [-1658.4,389,z], 6, 28, 5.5)
      cyl(g, 'Plate screw', steel, [-1658,389,z], [-1659.6,389,z], 5.2, 28, 4.7)
      for (const a of [.38, .38 + PI / 2])
        cyl(g, 'Plate screw', seal, [-1660,389 + 2.35 * cos(a),z + 2.35 * sin(a)],
          [-1660,389 - 2.35 * cos(a),z - 2.35 * sin(a)], .55, 8)
    }
    box(g, 'Duct shroud', voids, [-1492, 361, 0], [20, 171, 1100], 6)
    for (let i = 0; i < 21; i++) box(g, 'Radiator fin', fin, [-1506, 311 + i * 6, 0], [12, 1.65, 810], 0)
    for (let i = -6; i <= 6; i++) {
      const bottom = abs(i) === 6 ? 305 : 300
      const top = abs(i) > 4 ? 365 : 442
      box(g, 'Intake rib', seal, [-1582, (top + bottom) / 2, 75 * i], [64, top - bottom, 9], 3.8)
    }
    path(
      g,
      'Slat',
      graphite,
      seq(65, (t) => [-1636 + 22 * (t * 2 - 1) ** 2, 365, 1060 * t - 530]),
      8.4,
    )
    // Two return faces give the transverse slat a moulded box section.
    for (const s of [-1, 1]) {
      skin(
        g,
        'Slat return',
        tunnel,
        90,
        7,
        (u, v) => [
          L(-1636 + 22 * (2 * u - 1) ** 2, -1575, v),
          365 + s * (7.5 - 2 * v),
          (2 * u - 1) * (530 - 8 * v),
        ],
        [0, s, 0],
      )
    }
    for (const s of [-1, 1]) {
      const map = (u, v, off = 0) => {
        const [a, b] = roundUV(u, v, 0.091, 0.27)
        return [-1631 + 13 * a - 5 * sin(PI * b) + off, 375 + 53 * b, s * (358 + 151 * a)]
      }
      box(g, 'Lamp bucket', seal, [-1584, 401, s * 434], [64, 70, 174], 12)
      cyl(g, 'Lamp socket', black, [-1557, 401, s * 434], [-1520, 401, s * 434], 17, 24)
      box(g, 'Lamp silvering', optical, [-1612, 401, s * 434], [3, 44, 136], 2)
      const borders = [
        [(t) => [t, 0], [0, -1, 0]],
        [(t) => [t, 1], [0, 1, 0]],
        [(t) => [0, t], [0, 0, -s]],
        [(t) => [1, t], [0, 0, s]],
      ]
      const around = []
      for (const [uv, dir] of borders) {
        skin(
          g,
          'Lamp wall',
          black,
          36,
          6,
          (u, v) => {
            const p = map(...uv(u))
            return [L(p[0], -1602, v), p[1], p[2]]
          },
          dir,
          2,
        )
      }
      for (const uv of [(t) => [t, 0], (t) => [1, t], (t) => [1 - t, 1], (t) => [0, 1 - t]])
        for (let i = 0; i < 30; i++) around.push(map(...uv(i / 30)))
      path(g, 'Lamp surround', seal, around, 4.3, true, true)
      // Keep an uninterrupted flat land around the fluted cover and the
      // two screw bosses. This prevents the teeth breaching the rubber.
      const field = (u, v) => {
        const rim = smooth(Math.min(u, 1 - u) * 16) * smooth(Math.min(v, 1 - v) * 6)
        const hole = Math.hypot((Math.min(u, 1 - u) - .08) * 151, (v - .5) * 53)
        return rim * smooth((hole - 5.1) / 3.5)
      }
      skin(g, 'Amber reflector', reflector, 132, 30, (u, v) => {
        const flute = .62 * cos(44 * PI * u) * cos(10 * PI * v) + .23 * sin(20 * PI * v)
        return map(u, v, 4.25 + flute * field(u,v))
      }, front, 1.5)
      skin(
        g,
        'Amber lens',
        amberCover,
        132,
        30,
        (u, v) => map(u, v, -.62 - field(u, v) * (.43 * sin(PI * u * 44) + .23 * cos(10 * PI * v))),
        front,
        2,
      )
      for (const u of [0.08, 0.92]) {
        const [x, y, z] = map(u, 0.5)
        cyl(g, 'Lamp gasket', seal, [x + 2, y, z], [x - 1.7, y, z], 5.2, 28, 4.86)
        cyl(g, 'Lamp ferrule', satin, [x - 1.5, y, z], [x - 2.65, y, z], 4.48, 28, 4.05)
        cyl(g, 'Lamp screw', steel, [x + 2, y, z], [x - 3.5, y, z], 3.46, 28, 3.1)
        for (const angle of [0, PI / 2])
          cyl(
            g,
            'Lamp slot',
            seal,
            [x - 3.4, y - 2 * cos(angle), z - 2 * sin(angle)],
            [x - 3.4, y + 2 * cos(angle), z + 2 * sin(angle)],
            0.46,
            6,
          )
      }
    }
  }

  // Only retain the outer nose supports. The grille now looks through the
  // rhombus mesh and folded collar to a recessed, finned radiator.
  const nose = car.getObjectByName('Grille assembly')
  remove(nose, (n) => n === 'Grille opening' || n === 'Nose support')
  const grille = (u, v, t) => {
    const a = 2 * u - 1
    return [
      L(ctx.grille(u, v)[0], -1515, t),
      551 + 110 * v + (1 - 2 * v) * 6 * t,
      (357 + 39 * v - 17 * t) * a,
    ]
  }
  for (const s of [-1, 1]) {
    const side = s > 0 ? 1 : 0
    skin(
      nose,
      'Nose support',
      paint,
      44,
      24,
      (u, v) => {
        const t = s * L((357 + 39 * v) / 667, 1, u)
        const recess = 54 * smooth((abs(t) - 0.495) / 0.148) * smooth(v * 7) * smooth((1 - v) * 8)
        return [-1593 + 36 * t * t + recess, 530 + v * (155 + 20 * t * t), t * 667]
      },
      front,
      1,
    )
    skin(nose, 'Grille collar', tunnel, 38, 13, (u, v) => grille(side, u, v), [0, 0, -s], 2.7)
    skin(nose, 'Grille return', tunnel, 88, 15, (u, v) => grille(u, side, v), [0, -s, 0], 2.7)
    box(nose, 'Grille support lug', tunnel, [-1564, 600, s * 357], [54, 28, 22], 4)
    cyl(nose, 'Grille support stud', steel, [-1590, 600, s * 353], [-1599, 600, s * 353], 5, 6)
  }
  box(nose, 'Radiator end panel', voids, [-1531, 605, 0], [19, 128, 794], 6)
  for (let j = -8; j <= 8; j++) box(nose, 'Radiator tube', fin, [-1544, 606 + 6 * j, 0], [10, 1.65, 756], 0)
  for (let j = -3; j <= 3; j++) box(nose, 'Grille support rib', tunnel, [-1586, 605, 104 * j], [54, 107, 5], 2)
  skin(
    nose,
    'Blade return',
    graphite,
    72,
    8,
    (u, v) => [-1629 + 8 * (u * 2 - 1) ** 2 + 11 * (u * 2 - 1) ** 24 + 38 * v, 604 + 9 * (1 - v), u * 748 - 374],
    [0, 1, 0],
    2.5,
  )
  // Separate black retention pad under the chrome S emblem.
  const badge = nose.getObjectByName('S badge')
  const pad = badge.clone()
  pad.name = 'Badge plinth'
  pad.position.x += 3.4
  pad.geometry = badge.geometry.clone()
  pad.geometry.scale(1.086, 1.078, 1)
  // The thickness pass marks its own userData. Keep the paired metal
  // and rubber shells independent, even with shared source stations.
  pad.geometry.userData = { ...badge.geometry.userData, mm: 3.35 }
  pad.material = seal
  nose.add(pad)
  for (const d of [-1, 1])
    cyl(nose, 'Badge retainer', tunnel, [-1639, 605 + 27 * d, 0], [-1600, 605 + 27 * d, 0], 3.75, 18)
}
