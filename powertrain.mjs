// Engine packaging. Bore and throw from 844-74E-I. Remaining internal sizes inferred.
export function powertrain(c) {
  const { T, group, box, grid, add, path, cyl, mat, car, satin, steel, chrome, black, rub, seal } = c
  const { sin, cos, PI } = Math,
    tau = PI * 2,
    alloy = mat('Sand cast Al', 0x909596, 0.52, 0.69),
    iron = mat('Cast iron', 0x484947, 0.58, 0.56),
    brass = mat('Synchro brass', 0xbc9757, 0.34, 0.69),
    oil = mat('Oiled steel', 0x554937, 0.31, 0.67)
  const crank = group('F8D • rotating group'),
    head = group('F8D • valve train'),
    caseG = group('F8D • casting'),
    clutch = group('5MT • clutch'),
    boxG = group('5MT • case'),
    trans = group('5MT • shafts'),
    final = group('5MT • final drive'),
    timing = group('F8D • timing'),
    mount = group('F8D • mounts'),
    cool = group('Cooling system')
  const disc = (g, n, m, x, y, a, b, r, k = 40, R = r) => cyl(g, n, m, [x, y, a], [x, y, b], r, k, R)
  const spool = (g, n, m, a, b, r, k, R) => disc(g, n, m, -1150, 404, a, b, r, k, R)
  function tube(g, n, m, x, y, a, b, r, t = 3, R = r, shift = 0) {
    let o = grid(
      g,
      n,
      m,
      64,
      12,
      (u, v) => [
        x + shift * c.smooth((v - 0.45) / 0.55) + cos(tau * u) * (r + (R - r) * v),
        y + sin(tau * u) * (r + (R - r) * v),
        a + (b - a) * v,
      ],
      [-1, 0, 0],
    )
    o.geometry.userData.mm = t
  }
  function casting(n, w, l, y, h, r, m) {
    const sh = new T.Shape()
    // Radius the sand-cast perimeter only. The three bores retain their
    // nominal radii and common centres through the gasket and deck.
    const a = w / 2,
      b = l / 2,
      end = b - 19,
      fillet = h > 50 ? 11 : 16
    sh.moveTo(-a + fillet, -b)
    sh.lineTo(a - fillet, -b)
    sh.quadraticCurveTo(a, -b, a, -b + fillet)
    sh.lineTo(a, end - fillet)
    sh.quadraticCurveTo(a, end, a - fillet, end)
    sh.lineTo(-a + fillet, end)
    sh.quadraticCurveTo(-a, end, -a, end - fillet)
    sh.lineTo(-a, -b + fillet)
    sh.quadraticCurveTo(-a, -b, -a + fillet, -b)
    sh.closePath()
    for (let z of [-94, 0, 94]) {
      const hole = new T.Path()
      for (let i = 0; i < 64; i++)
        hole[i ? 'lineTo' : 'moveTo'](r * cos((tau * i) / 64), z + r * sin((tau * i) / 64))
      sh.holes.push(hole)
    }
    const geo = new T.ExtrudeGeometry(sh, { depth: h, curveSegments: 8, bevelEnabled: false })
    geo.rotateX(-PI / 2)
    add(caseG, n, geo, m, [-1150, y, -109])
  }
  casting('Bored cylinder block', 152, 325, 474, 101, 34.25, iron)
  casting('Head gasket', 193, 332, 575, 1.4, 35, brass)
  casting('Cylinder head deck', 212, 336, 576.4, 30, 34.6, alloy)
  box(caseG, 'Cam gallery base', alloy, [-1150, 615, -99], [230, 42, 319], 6)
  box(caseG, 'Pressed sump', black, [-1150, 322, -103], [161, 38, 300], 14)
  // Perforated end webs close the two galleries without solid plates
  // across the rotating shafts. The countershaft end clears the flywheel.
  function web(name, metal, y, z, w, h, length, holeY, radius) {
    const a = w / 2,
      b = h / 2,
      r = 4
    const sh = new T.Shape()
    sh.moveTo(-a + r, -b)
    sh.lineTo(a - r, -b)
    sh.quadraticCurveTo(a, -b, a, -b + r)
    sh.lineTo(a, b - r)
    sh.quadraticCurveTo(a, b, a - r, b)
    sh.lineTo(-a + r, b)
    sh.quadraticCurveTo(-a, b, -a, b - r)
    sh.lineTo(-a, -b + r)
    sh.quadraticCurveTo(-a, -b, -a + r, -b)
    const bore = new T.Path()
    for (let i = 0; i < 48; i++) {
      const a = (tau * i) / 48
      bore[i ? 'lineTo' : 'moveTo'](radius * cos(a), holeY - y - radius * sin(a))
    }
    sh.holes.push(bore)
    const geo = new T.ExtrudeGeometry(sh, {
      depth: length - 1.2,
      curveSegments: 6,
      bevelSize: 0.6,
      bevelThickness: 0.6,
      bevelSegments: 2,
    })
    add(caseG, name, geo, metal, [-1150, y, z + 0.6])
  }
  for (let s of [-1, 1]) {
    box(caseG, 'Crankcase skirt', iron, [-1150 + 84 * s, 406, -99], [10, 143, 309], 4)
    box(caseG, 'Pan rail', satin, [-1150 + 81 * s, 341, -99], [17, 8, 313], 3)
    box(caseG, 'Cam gallery side', alloy, [-1150 + 94 * s, 659, -98], [12, 56, 320], 4)
    // End walls sit inside the side rails, behind the timing drive and distributor.
    const camZ = s < 0 ? -258 : 51,
      crankZ = s < 0 ? -254 : 42
    web('Cam gallery end', alloy, 658, camZ, 183, 58, s < 0 ? 6.5 : 11, 667, 12.5)
    web('Crankcase end', iron, 408, crankZ, 164, 137, s < 0 ? 12 : 11, 404, s < 0 ? 21 : 36)
    endPlate('Cam seal carrier', steel, -1150, 667, camZ - 1, camZ + 8, 17, 12, caseG)
    endPlate(
      'Crank seal carrier',
      iron,
      -1150,
      404,
      crankZ - 4,
      crankZ + 6,
      s < 0 ? 32 : 43,
      s < 0 ? 21 : 36,
      caseG,
    )
    for (let i = -3; i <= 3; i++) {
      box(caseG, 'Water jacket buttress', iron, [-1150 + 78 * s, 526, -109 + 44 * i], [13, 103, 12], 4)
      cyl(
        caseG,
        'Sump flange screw',
        satin,
        [-1150 + 81 * s, 329, -109 + 44 * i],
        [-1150 + 81 * s, 338, -109 + 44 * i],
        6,
        6,
      )
    }
  }
  disc(head, 'SOHC camshaft', steel, -1150, 667, -278, 71, 11)
  for (let s of [-1, 1]) disc(head, 'Follower shaft', steel, -1150 + s * 33, 664, -251, 33, 5)
  for (let i = -1; i <= 1; i++) {
    const z = -109 + i * 94,
      a = ((i + 1) * tau) / 3,
      px = -1150 + 36 * sin(a),
      py = 404 + 36 * cos(a),
      pin = py + Math.sqrt(109 ** 2 - (px + 1150) ** 2)
    disc(crank, 'Connecting rod journal', chrome, px, py, z - 17, z + 17, 16)
    cyl(crank, 'Forged rod', steel, [px, py, z], [-1150, pin, z], 10, 16, 7)
    disc(crank, 'Big end', alloy, px, py, z - 12, z + 12, 22)
    disc(crank, 'Gudgeon pin', chrome, -1150, pin, z - 30, z + 30, 9)
    cyl(crank, 'Piston ' + (i + 2), alloy, [-1150, pin - 21, z], [-1150, pin + 21, z], 34.08, 56)
    for (let d of [8, 13, 17])
      cyl(crank, 'Piston ring', oil, [-1150, pin + d, z], [-1150, pin + d + 1.3, z], 34.2, 56)
    for (let s of [-1, 1]) {
      const zz = z + 23 * s
      disc(crank, 'Crank web', iron, -1150, 404, zz - 7, zz + 7, 34)
      // Axially thin counterweights leave the neighbouring rod journals clear.
      const weight = new T.Shape()
      for (let j = 0; j <= 16; j++) {
        const t = (PI * j) / 16
        weight[j ? 'lineTo' : 'moveTo'](17 * cos(t), 36 + 17 * sin(t))
      }
      for (let j = 0; j <= 22; j++) {
        const t = PI + (PI * j) / 22
        weight.lineTo(27 * cos(t), -33 + 27 * sin(t))
      }
      const web = new T.ExtrudeGeometry(weight, {
        depth: 11.2,
        bevelThickness: 1,
        bevelSize: 1,
        bevelSegments: 2,
      })
      add(crank, 'Crank cheek', web, iron, [-1150, 404, zz - 5.6]).rotation.z = -a
      spool(crank, 'Main journal', chrome, z + 30 * s, z + 47 * s, 20)
      for (let h of [-1, 1]) {
        let x = -1150 + s * 16,
          b = z + h * 14
        const valve = s < 0 ? 'Exhaust' : 'Intake'
        cyl(head, valve + ' stem', chrome, [x, 578, b], [x, 653, b], 3)
        cyl(head, valve + ' poppet', steel, [x, 577, b], [x, 582, b], 11, 32, 6)
        cyl(head, 'Spring retainer', satin, [x, 647, b], [x, 651, b], 9)
        path(
          head,
          'Valve spring',
          oil,
          Array.from({ length: 55 }, (_, j) => [
            x + 6 * cos(j * 0.7),
            619 + j * 0.53,
            b + 6 * sin(j * 0.7),
          ]),
          1.25,
        )
        disc(head, 'Cam lobe', steel, -1150 + 3 * s, 666, b + s * 5 - 4, b + s * 5 + 4, 14)
        cyl(head, 'Rocker finger', satin, [x, 651, b], [-1150 + s * 33, 664, b], 5)
        cyl(head, 'Follower', alloy, [-1150 + s * 33, 664, b], [-1150 + s * 10, 675, b + s * 5], 5)
      }
    }
    cyl(head, 'Plug insulator', c.ivory, [-1150, 606, z], [-1260, 663, z], 6)
    cyl(head, 'Plug hex', steel, [-1224, 644, z], [-1239, 652, z], 10, 6)
  }
  spool(crank, 'Flywheel flange', steel, 32, 62, 35)
  spool(timing, 'Crank extension', steel, -293, -242, 19)
  for (let [y, r] of [
    [404, 24],
    [667, 48],
  ]) {
    disc(timing, 'Timing pulley', satin, -1150, y, -276, -261, r)
    disc(timing, 'Pulley bolt', chrome, -1150, y, -278.5, -276, 10, 6)
  }
  // Transverse single dry plate, fork, input, countershaft and differential.
  // Blend into the transaxle centre after clearing the clutch face.
  tube(boxG, 'Clutch bell', alloy, -1150, 404, 56, 149, 122, 5, 91, 31)
  // Broad end plates use radial faces, avoiding a thick inward normal
  // offset on the short axial end of a shallow sleeve.
  function endPlate(name, metal, x, y, a, b, r, hole, parent = boxG) {
    const sh = new T.Shape(),
      inner = new T.Path()
    for (let i = 0; i < 64; i++) {
      const a = (tau * i) / 64
      sh[i ? 'lineTo' : 'moveTo'](r * cos(a), r * sin(a))
      inner[i ? 'lineTo' : 'moveTo'](hole * cos(a), -hole * sin(a))
    }
    sh.holes.push(inner)
    const face = new T.ExtrudeGeometry(sh, {
      depth: b - a - 1,
      curveSegments: 28,
      bevelSegments: 2,
      bevelThickness: 0.5,
      bevelSize: 0.5,
    })
    add(parent, name, face, metal, [x, y, a + 0.5])
  }
  endPlate('Clutch backing plate', iron, -1150, 404, 51, 56.5, 122, 36)
  tube(boxG, 'Clutch flange', satin, -1150, 404, 55, 62, 128, 9)
  tube(boxG, 'Transaxle flange', alloy, -1119, 404, 144, 151, 99, 11)
  for (let i = 0; i < 8; i++) {
    const a = (tau * (i + 0.5)) / 8,
      x = -1119 + 94 * cos(a),
      y = 404 + 94 * sin(a)
    disc(boxG, 'Transaxle bolt', steel, x, y, 150, 156, 5, 6)
  }
  spool(clutch, 'Flywheel', steel, 57, 74, 109, 72)
  spool(clutch, 'Friction lining', oil, 74, 81, 83)
  spool(clutch, 'Driven hub', iron, 73, 106, 29)
  tube(clutch, 'Pressure ring', satin, -1150, 404, 81, 94, 87, 32)
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16,
      x = Math.cos(a),
      y = Math.sin(a)
    cyl(
      clutch,
      'Diaphragm finger',
      steel,
      [-1150 + 76 * x, 404 + 76 * y, 94],
      [-1150 + 29 * x, 404 + 29 * y, 110],
      4,
    )
    if (j % 2 === 0) spoolAt(j)
    function spoolAt(i) {
      disc(clutch, 'Cover screw', satin, -1150 + 95 * x, 404 + 95 * y, 74, 89, 6, 6)
    }
  }
  tube(clutch, 'Release bearing', iron, -1150, 404, 109, 126, 31, 13)
  cyl(clutch, 'Clutch release lever', steel, [-1150, 425, 119], [-1070, 547, 134], 11)
  tube(boxG, 'Transaxle shell', alloy, -1119, 404, 149, 358, 91, 5, 78)
  for (let j = 0; j <= 5; j++)
    tube(boxG, 'Casting rib', satin, -1119, 404, 154 + j * 37, 159 + j * 37, 96 - j * 2, 9)
  disc(boxG, 'Fifth gear end cap', iron, -1119, 404, 358, 371, 78, 56, 70)
  spool(trans, 'Input shaft', chrome, 71, 359, 13)
  disc(trans, 'Countershaft', steel, -1080, 404, 144, 358, 14)
  // Pitch envelopes only. Tooth counts and synchronizer cut angles unknown.
  for (let i = 0; i < 5; i++) {
    const a = 163 + i * 37
    spool(trans, 'Input gear blank ' + (i + 1), steel, a, a + 17, 34)
    disc(trans, 'Driven gear blank ' + (i + 1), oil, -1080, 404, a, a + 17, 35)
    for (let x of [-1150, -1080]) disc(trans, 'Gear shoulder', satin, x, 404, a + 17, a + 21, 25)
  }
  for (let [x, a] of [
    [-1080, 184],
    [-1150, 258],
    [-1150, 334],
  ]) {
    disc(trans, 'Synchronizer sleeve', steel, x, 404, a, a + 13, 29)
    for (let z of [a, a + 11]) disc(trans, 'Baulk ring', brass, x, 404, z, z + 3, 30)
    cyl(trans, 'Selector fork', iron, [x, 429, a + 6], [x, 469, a + 6], 6)
  }
  disc(trans, 'Selector rail', steel, -1110, 472, 158, 352, 8)
  for (let z of [190, 264, 340])
    cyl(trans, 'Fork boss', satin, [-1110, 471, z], [z === 190 ? -1080 : -1150, 467, z], 8)
  path(
    trans,
    'Selector linkage',
    satin,
    [
      [-1110, 470, 192],
      [-977, 404, 178],
      [-845, 312, 86],
      [-651, 262, 0],
      [-322, 293, 0],
      [-70, 344, 0],
    ],
    9,
    false,
    true,
  )
  cyl(trans, 'Selector pivot', iron, [-70, 338, 0], [-70, 442, 0], 13)
  for (let x of [-1150, -1080])
    for (let z of [149, 347]) disc(trans, 'Shaft bearing', chrome, x, 404, z, z + 10, 22)
  disc(trans, 'Final drive pinion envelope', steel, -1080, 404, 286, 304, 24)
  tube(boxG, 'Differential housing', alloy, -1077, 300, 74, 309, 88, 4)
  for (let [a, b] of [
    [71, 79],
    [304, 312],
  ]) {
    endPlate('Bearing end plate', alloy, -1077, 300, a, b, 87, 20)
    tube(boxG, 'Output seal', seal, -1077, 300, a - 2, b + 2, 33, 13)
  }
  disc(final, 'Differential carrier', iron, -1077, 300, 152, 267, 48)
  tube(final, 'Final gear envelope', steel, -1077, 300, 286, 304, 79, 32)
  disc(final, 'Ring gear flange', satin, -1077, 300, 258, 286, 52)
  disc(final, 'RH output', steel, -1077, 300, -42, 197, 20)
  disc(final, 'LH output', steel, -1077, 300, 219, 292, 20)
  for (let z of [189, 228]) disc(final, 'Side gear envelope', brass, -1077, 300, z, z + 17, 31, 32, 17)
  for (let z of [81, 276]) disc(final, 'Differential bearing', satin, -1077, 300, z, z + 12, 32)
  for (let [x, y, z, dx, dy, dz] of [
    [-1177, 462, 228, -1181, 524, 320],
    [-1214, 574, -232, -1221, 524, -321],
    [-1009, 349, 188, -865, 330, 267],
  ]) {
    cyl(mount, 'Power unit stay', alloy, [x, y, z], [dx, dy, dz], 14, 20, 17)
    cyl(mount, 'Rubber mount', rub, [dx, dy - 17, dz], [dx, dy + 17, dz], 19)
    cyl(mount, 'Mount through bolt', chrome, [dx, dy - 25, dz], [dx, dy + 22, dz], 7, 6)
    box(mount, 'Engine mount saddle', satin, [dx, dy - 20, dz], [54, 7, 36], 3)
  }
  disc(cool, 'Water pump', alloy, -1060, 542, -250, -212, 28)
  // Belts, upper engine, cooling and electrics fit to these hard points once
  // the starter, charging pulley and hydraulic groups are present in services().
}
