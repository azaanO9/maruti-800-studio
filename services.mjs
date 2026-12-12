export function services(c) {
  const { car, box, cyl, mat, path, group, black, rub, satin, seal, steel, chrome, ivory, graphite } = c
  const hyd = group('Brake hydraulics'),
    wire = group('Electrical'),
    fuel = group('Fuel delivery'),
    aux = group('Accessories'),
    ex = group('Exhaust system'),
    ac = group('HVAC • refrigeration')
  const zinc = mat('Zinc pipe', 0xb19b76, 0.48, 0.62),
    red = mat('Insulation red', 0x973a30, 0.57),
    ochre = mat('Connector PA', 0xe0af42, 0.47)
  const hose = (g, n, m, r, ...pts) => path(g, n, m, pts, r, false, true)
  for (let o of car.children.slice()) {
    if (/^(Hard line|Loom|Silencer|Exhaust downpipe)$/.test(o.name)) car.remove(o)
    if (/^(Brake servo|Master cylinder|Brake reservoir|Brake cap)$/.test(o.name)) o.position.z += 88
  }
  // Brake and clutch controls
  for (let x of [-924, -973]) {
    cyl(hyd, 'Reservoir feed', seal, [x, 714, -248], [x, 767, -254], 10)
    cyl(hyd, 'Outlet union', zinc, [x, 676, -240], [x, 666, -240], 8, 6)
  }
  cyl(hyd, 'Pedal pushrod', steel, [-597, 668, -336], [-858, 697, -239], 9)
  cyl(hyd, 'Servo standoff', graphite, [-855, 698, -239], [-794, 698, -239], 55)

  box(hyd, 'Pedal carrier', graphite, [-602, 665, -335], [51, 86, 334], 6)
  cyl(hyd, 'Pedal spindle', satin, [-600, 666, -495], [-600, 666, -181], 10)
  for (let s of [-1, 1]) {
    cyl(hyd, 'Carrier brace', steel, [-604, 674, -337 + s * 118], [-761, 587, -337 + s * 118], 13)
    const x = s > 0 ? -924 : -973
    const tee = [-820, 490, 296 * s]
    hose(hyd, 'Master to union', zinc, 3, [x, 670, -240], [-863, 615, -168], [-828, 598, 193 * s], tee)
    box(hyd, 'Brake tee', zinc, tee, [27, 22, 22], 3)
    for (let front of [true, false]) {
      const start = front ? [-877, 428, s * 369] : [800, 387, s * 333],
        end = front ? [-1003, 279, s * 552] : [1085, 333, s * 590]
      if (front) hose(hyd, 'Front hard pipe', zinc, 3, tee, [-844, 474, 332 * s], start)
      else
        hose(
          hyd,
          'Rear underfloor pipe',
          zinc,
          3,
          tee,
          [-683, 244, s * 354],
          [-595, 217, s * 365],
          [22, 216, s * 365],
          [655, 216, s * 365],
          start,
        )
      const g = group('Brake hose ' + (front ? 'F' : 'R') + (s > 0 ? 'L' : 'R'))
      g.userData.link = { a: start, b: end, i: -1, j: (front ? 0 : 2) + (s > 0 ? 0 : 1) }
      hose(
        g,
        'Flexible brake line',
        seal,
        6,
        start,
        [start[0] + (front ? -36 : 91), start[1] + 45, s * 405],
        [end[0] + (front ? 46 : -100), end[1] + 69, 491 * s],
        end,
      )
      for (let p of [start, end])
        cyl(g, 'Hose ferrule', zinc, [p[0], p[1], p[2] - 10], [p[0], p[1], p[2] + 10], 9, 6)
    }
    hose(
      hyd,
      'Parking Bowden cable',
      rub,
      5,
      [280, 321, 24 * s],
      [452, 244, 64 * s],
      [691, 237, 198 * s],
      [888, 283, 361 * s],
      [1042, 239, 574 * s],
    )
  }
  box(hyd, 'Parking equaliser', satin, [282, 324, 0], [44, 12, 91], 3)
  hose(aux, 'Clutch cable', rub, 6, [-605, 694, -211], [-886, 683, -130], [-881, 543, 62], [-1070, 547, 134])
  // Tank ahead of beam, between sills
  box(fuel, 'Pressed petrol tank', graphite, [840, 338, 0], [253, 139, 544], 53)
  box(fuel, 'Seam weld rim', steel, [840, 350, 0], [261, 5, 554], 2)
  for (let s of [-1, 1])
    hose(
      fuel,
      'Tank strap',
      satin,
      8,
      [699, 376, s * 177],
      [708, 279, s * 177],
      [802, 271, s * 177],
      [944, 284, s * 177],
      [952, 463, s * 177],
    )
  cyl(fuel, 'Sender module', steel, [825, 399, 0], [825, 423, 0], 53)
  hose(
    fuel,
    'Filler hose',
    rub,
    19,
    [908, 366, 211],
    [978, 420, 305],
    [1174, 481, 314],
    [1218, 562, 327],
    [1296, 591, 354],
  )
  for (let d of [0, 14])
    hose(
      fuel,
      d ? 'Fuel return' : 'Supply pipe',
      zinc,
      4,
      [825, 424, d],
      [622, 227, 234 + d],
      [-535, 229, 232 + d],
      [-406, 229, 232 + d],
      [-668, 230, 233 + d],
      [-850, 484, 189 + d],
      [-880, 693, 72 + d],
      [-1000, 748, 44 + d],
    )
  cyl(fuel, 'In-line filter', steel, [-525, 229, 232], [-406, 229, 232], 19)
  hose(
    ex,
    'Front exhaust',
    satin,
    20,
    [-1234, 338, -105],
    [-1158, 246, -100],
    [-802, 216, -100],
    [-613, 215, -89],
    [-384, 217, -39],
    [95, 214, -30],
    [460, 212, -76],
    [650, 210, -130],
    [899, 219, -268],
    [1004, 381, -264],
    [1111, 399, -250],
    [1224, 350, -310],
    [1269, 275, -337],
  )
  cyl(ex, 'Catalyst shell', zinc, [-295, 218, -35], [16, 218, -31], 47, 40)
  cyl(ex, 'Rear silencer', satin, [1240, 269, -337], [1412, 269, -337], 69, 48)
  for (let x of [1251, 1400]) cyl(ex, 'Rolled silencer end', chrome, [x, 269, -337], [x + 6, 269, -337], 71)
  // Cooling, charging, starter and auxiliary drive
  for (let [g, n, x, y, z, r] of [
    [aux, 'Alternator', -1283, 441, -236, 58],
    [ac, 'AC compressor', -1022, 445, -247, 51],
    [aux, 'Starter motor', -1263, 480, 76, 38],
  ]) {
    cyl(g, n, satin, [x, y, z - 45], [x, y, z + 53], r)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      cyl(
        g,
        n + ' fin',
        steel,
        [x + r * Math.cos(a), y + r * Math.sin(a), z - 36],
        [x + r * Math.cos(a), y + r * Math.sin(a), z + 44],
        3,
      )
    }
    cyl(g, 'Accessory bracket', graphite, [x, y, z], [-1150, 475, z], 19)
    if (z < 0) cyl(g, 'Accessory spindle', chrome, [x, y, z], [x, y, -337], 12)
  }
  cyl(aux, 'Starter solenoid', black, [-1284, 526, 14], [-1284, 526, 119], 18)
  for (let [x, y, r] of [
    [-1283, 441, 27],
    [-1150, 404, 55],
    [-1022, 445, 40],
  ])
    cyl(aux, 'Belt pulley', graphite, [x, y, -345], [x, y, -326], r, 48)
  path(
    aux,
    'Accessory belt',
    seal,
    [
      [-1310, 441, -336],
      [-1283, 469, -336],
      [-1022, 486, -336],
      [-981, 445, -336],
      [-1022, 404, -336],
      [-1150, 348, -336],
      [-1284, 413, -336],
    ],
    4,
    true,
    true,
  )
  box(ac, 'Condenser', graphite, [-1460, 505, 97], [16, 242, 512], 6)
  for (let y = 398; y <= 610; y += 13)
    cyl(ac, 'Refrigerant tube', steel, [-1471, y, -149], [-1471, y, 342], 3, 12)
  cyl(ac, 'Receiver drier', satin, [-1414, 396, -237], [-1414, 569, -237], 29)
  hose(
    ac,
    'High side',
    satin,
    7,
    [-1022, 458, -274],
    [-1086, 540, -351],
    [-1370, 508, -279],
    [-1414, 570, -237],
    [-1462, 585, -145],
  )
  hose(ac, 'Liquid line', satin, 6, [-1461, 469, 344], [-1275, 442, 380], [-880, 544, 352], [-602, 724, 145])
  hose(
    ac,
    'Suction line',
    seal,
    11,
    [-602, 724, 127],
    [-851, 596, 122],
    [-885, 514, -295],
    [-1022, 477, -246],
  )
  box(aux, 'Washer bottle', ivory, [-1311, 624, 440], [108, 149, 85], 25)
  cyl(aux, 'Washer cap', ochre, [-1311, 697, 442], [-1311, 712, 442], 23)
  cyl(aux, 'Washer pump', black, [-1252, 569, 438], [-1252, 627, 438], 16)
  hose(
    aux,
    'Washer pipe',
    rub,
    3,
    [-1252, 610, 442],
    [-1097, 601, 488],
    [-863, 798, 542],
    [-880, 904, 286],
    [-882, 904, -289],
  )
  cyl(aux, 'Disc horn', graphite, [-1472, 466, -315], [-1498, 466, -315], 43)
  const relay = [-863, 782, 215]
  box(wire, 'Main fuse box', black, relay, [82, 59, 138], 7)
  for (let i = 0; i < 6; i++) box(wire, 'Fuse', i % 2 ? ochre : red, [-866, 813, 175 + 16 * i], [19, 9, 9], 1)
  const line = (n, r, ...pts) => {
    hose(wire, n, seal, r, ...pts)
    box(wire, n + ' connector', graphite, pts.at(-1), [19, 14, 22], 3)
  }
  line('Battery positive', 7, [-1120, 790, 289], [-967, 805, 231], relay)
  line('Starter feed', 7, relay, [-937, 598, 256], [-1215, 562, 165], [-1284, 526, 119])
  line('Alternator lead', 6, [-1284, 526, 119], [-1356, 515, -152], [-1283, 441, -192])
  line('Fan feed', 5, relay, [-1219, 588, 246], [-1315, 501, 213])
  line('Washer feed', 4, relay, [-1042, 651, 211], [-1252, 609, 438])
  line('Wiper feed', 5, relay, [-855, 815, -20], [-884, 800, -217])
  line('Horn lead', 4, relay, [-1280, 547, 308], [-1430, 397, -136], [-1478, 466, -315])
  line('Cluster harness', 10, relay, [-781, 764, 55], [-566, 788, -288], [-442, 847, -337])
  line('Cabin feed', 8, [-566, 788, -288], [-547, 647, -371], [-490, 601, -496])
  line('Engine loom', 10, relay, [-859, 652, 120], [-985, 763, 36], [-990, 761, -242])
  for (let i = -1; i <= 1; i++)
    line(
      'Injector pigtail',
      4,
      [-988, 763, -109 + 94 * i],
      [-960, 759, -109 + 94 * i],
      [-980, 746, -109 + 94 * i],
    )
  for (let s of [-1, 1]) {
    line('Headlight branch', 7, relay, [-841, 719, 513 * s], [-1266, 688, 528 * s], [-1440, 611, 493 * s])
    line('Indicator spur', 4, [-1440, 611, 493 * s], [-1438, 488, 484 * s], [-1552, 385, 499 * s])
    line(
      'Rear combination loom',
      7,
      [-566, 788, -288],
      [-659, 708, 532 * s],
      [-673, 291, 559 * s],
      [602, 285, 561 * s],
      [901, 690, 542 * s],
      [1243, 702, 541 * s],
      [1510, 664, 549 * s],
    )
  }
}
