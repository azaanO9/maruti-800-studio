// Engine packaging. Bore and throw from 844-74E-I. Remaining internal sizes inferred.
export function powertrain(c) {
  const {
    T,
    group,
    box,
    grid,
    add,
    path,
    cyl,
    mat,
    motor,
    car,
    satin,
    steel,
    chrome,
    black,
    graphite,
    rub,
    seal,
  } = c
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
  function tube(g, n, m, x, y, a, b, r, t = 3, R = r) {
    let o = grid(
      g,
      n,
      m,
      64,
      12,
      (u, v) => [x + cos(tau * u) * (r + (R - r) * v), y + sin(tau * u) * (r + (R - r) * v), a + (b - a) * v],
      [-1, 0, 0],
    )
    o.geometry.userData.mm = t
  }
  function casting(n, w, l, y, h, r, m) {
    const sh = new T.Shape()
    sh.moveTo(-w / 2, -l / 2)
    sh.lineTo(w / 2, -l / 2)
    sh.lineTo(w / 2, l / 2)
    sh.lineTo(-w / 2, l / 2)
    sh.closePath()
    for (let z of [-94, 0, 94]) {
      const hole = new T.Path()
      for (let i = 0; i < 64; i++)
        hole[i ? 'lineTo' : 'moveTo'](r * cos((tau * i) / 64), z + r * sin((tau * i) / 64))
      sh.holes.push(hole)
    }
    const geo = new T.ExtrudeGeometry(sh, { depth: h, curveSegments: 32, bevelEnabled: false })
    geo.rotateX(-PI / 2)
    add(caseG, n, geo, m, [-1150, y, -109])
  }
  for (let o of motor.children.slice())
    if (/^(Crankcase|Cylinder head|Transaxle|Gearbox rib|Timing cover|Sump)$/.test(o.name)) motor.remove(o)
  casting('Bored cylinder block', 152, 325, 474, 101, 34.25, iron)
  casting('Head gasket', 193, 332, 575, 1.4, 35, brass)
  casting('Cylinder head deck', 212, 336, 576.4, 30, 34.6, alloy)
  box(caseG, 'Cam gallery base', alloy, [-1150, 615, -109], [230, 42, 339], 6)
  box(caseG, 'Pressed sump', black, [-1150, 322, -109], [155, 38, 318], 14)
  for (let s of [-1, 1]) {
    box(caseG, 'Crankcase skirt', iron, [-1150 + 84 * s, 406, -109], [10, 143, 329], 4)
    box(caseG, 'Pan rail', satin, [-1150 + 81 * s, 341, -109], [17, 8, 333], 3)
    box(caseG, 'Cam gallery side', alloy, [-1150 + 94 * s, 663, -109], [12, 71, 342], 5)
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
  disc(head, 'SOHC camshaft', steel, -1150, 667, -313, 71, 11)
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
      cyl(crank, 'Crank cheek', iron, [px, py, zz], [-2300 - px, 808 - py, zz], 19, 24, 28)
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
          Array.from({ length: 55 }, (_, j) => [x + 6 * cos(j * 0.7), 619 + j * 0.53, b + 6 * sin(j * 0.7)]),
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
  spool(timing, 'Crank extension', steel, -334, -250, 20)
  for (let [y, r] of [
    [404, 24],
    [667, 48],
  ]) {
    disc(timing, 'Timing pulley', satin, -1150, y, -311, -285, r)
    disc(timing, 'Pulley bolt', chrome, -1150, y, -319, -311, 11, 6)
  }
  const loop = []
  for (let j = 0; j <= 24; j++) {
    let a = (PI * j) / 24
    loop.push([-1150 + 50 * cos(a), 667 + 50 * sin(a), -299])
  }
  for (let j = 0; j <= 24; j++) {
    let a = PI + (PI * j) / 24
    loop.push([-1150 + 26 * cos(a), 404 + 26 * sin(a), -299])
  }
  for (let i = 0; i < loop.length; i++)
    cyl(timing, 'Timing belt cord', seal, loop[i], loop[(i + 1) % loop.length], 3)
  box(caseG, 'Belt guard', graphite, [-1150, 542, -321], [135, 382, 9], 4)
  // Transverse single dry plate, fork, input, countershaft and differential.
  tube(boxG, 'Clutch bell', alloy, -1150, 404, 56, 149, 122, 5, 91)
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
  disc(final, 'Differential carrier', iron, -1077, 300, 152, 267, 48)
  tube(final, 'Final gear envelope', steel, -1077, 300, 286, 304, 79, 32)
  disc(final, 'Ring gear flange', satin, -1077, 300, 258, 286, 52)
  disc(final, 'RH output', steel, -1077, 300, -42, 197, 20)
  disc(final, 'LH output', steel, -1077, 300, 219, 292, 20)
  for (let z of [189, 228]) disc(final, 'Side gear envelope', brass, -1077, 300, z, z + 17, 31, 32, 17)
  for (let z of [81, 276]) disc(final, 'Differential bearing', satin, -1077, 300, z, z + 12, 32)
  for (let [x, y, z, dx, dy, dz] of [
    [-1170, 511, 332, -1180, 476, 378],
    [-1160, 462, -303, -1177, 469, -356],
    [-998, 388, 168, -847, 325, 264],
  ]) {
    cyl(mount, 'Power unit stay', alloy, [x, y, z], [dx, dy, dz], 23, 28, 34)
    cyl(mount, 'Rubber mount', rub, [dx, dy - 24, dz], [dx, dy + 24, dz], 36)
    cyl(mount, 'Mount through bolt', chrome, [dx, dy - 32, dz], [dx, dy + 31, dz], 8, 6)
  }
  const fan = [-1347, 501, 213]
  cyl(cool, 'Fan motor', black, [-1377, 501, 213], [-1315, 501, 213], 41)
  for (let i = 0; i < 7; i++) {
    let a = (tau * i) / 7
    let blade = box(
      cool,
      'Fan blade',
      graphite,
      [fan[0], 501 + 72 * cos(a), 213 + 72 * sin(a)],
      [9, 87, 44],
      4,
    )
    blade.rotation.order = 'XYZ'
    blade.rotation.x = a
    blade.rotateY(0.49)
  }
  let rim = Array.from({ length: 40 }, (_, j) => [
    -1347,
    501 + 123 * cos((tau * j) / 40),
    213 + 123 * sin((tau * j) / 40),
  ])
  path(cool, 'Fan shroud lip', black, rim, 6, true)
  for (let i = 0; i < 4; i++) cyl(cool, 'Shroud strut', black, [-1372, 501, 213], rim[i * 10], 6)
  disc(cool, 'Water pump', alloy, -1070, 524, -291, -244, 34)
  cyl(cool, 'Thermostat elbow', satin, [-1163, 616, 45], [-1178, 648, 118], 21)
  path(
    cool,
    'Lower coolant hose',
    rub,
    [
      [-1390, 397, -128],
      [-1362, 356, -262],
      [-1220, 295, -317],
      [-1040, 406, -317],
      [-1070, 524, -275],
    ],
    15,
    false,
    true,
  )
  path(
    cool,
    'Expansion line',
    rub,
    [
      [-1390, 663, 273],
      [-1401, 660, 43],
      [-1377, 650, -300],
      [-1296, 707, -500],
    ],
    5,
    false,
    true,
  )
}
