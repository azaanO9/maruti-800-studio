import { form } from './relief.mjs'
import { finishMotor } from './motor-finish.mjs'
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
  }
  // Brake and clutch controls
  cyl(hyd, 'Pedal pushrod', steel, [-597, 668, -336], [-858, 697, -256], 9)
  cyl(hyd, 'Servo standoff', graphite, [-843, 698, -256], [-794, 698, -256], 49)

  box(hyd, 'Pedal carrier', graphite, [-602, 665, -335], [51, 86, 334], 6)
  cyl(hyd, 'Pedal spindle', satin, [-600, 666, -495], [-600, 666, -181], 10)
  for (let s of [-1, 1]) {
    cyl(hyd, 'Carrier brace', steel, [-604, 674, -337 + s * 118], [-761, 587, -337 + s * 118], 13)
    const x = s > 0 ? -924 : -973
    const tee = [-820, 490, 296 * s]
    if (s > 0)
      hose(
        hyd,
        'Master to union',
        zinc,
        3,
        [x, 670, -240],
        [-865, 644, -141],
        [-839, 564, 13],
        [-833, 513, 118],
        tee,
      )
    else
      hose(hyd, 'Master to union', zinc, 3, [x, 670, -240], [-863, 615, -168], [-828, 598, -193], tee)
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
  hose(
    aux,
    'Clutch cable',
    rub,
    6,
    [-605, 694, -211],
    [-799, 698, -172],
    [-874, 681, -125],
    [-886, 589, -66],
    [-897, 562, 6],
    [-937, 556, 79],
    [-993, 546, 122],
    [-1070, 547, 134],
  )
  fitTank(c, fuel, zinc, hose)
  hose(
    ex,
    'Front exhaust',
    satin,
    20,
    [-1275, 335, -105],
    [-1246, 291, -105],
    [-1205, 267, -103],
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
  for (let x of [1251, 1400])
    cyl(ex, 'Rolled silencer end', chrome, [x, 269, -337], [x + 6, 269, -337], 71)
  // Cooling, charging, starter and auxiliary drive
  for (let [g, n, x, y, z, r] of [
    [ac, 'AC compressor', -970, 524, -210, 43],
    [aux, 'Starter motor', -1295, 481, 90, 33],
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
    if (z < 0) {
      cyl(g, 'Accessory bracket', graphite, [x, y, z], [-1055, 495, z], 15)
      cyl(g, 'Accessory spindle', chrome, [x, y, z], [x, y, -292], 12)
    } else {
      cyl(g, 'Starter bracket', satin, [x, y, 57], [-1253, 461, 57], 16, 20, 12)
      cyl(g, 'Starter lug bolt', steel, [-1254, 461, 49], [-1254, 461, 73], 6, 6)
    }
  }
  cyl(aux, 'Starter solenoid', black, [-1284, 526, 44], [-1284, 526, 119], 18)
  for (let [x, y, r] of [
    [-1300, 476, 25],
    [-1150, 404, 44],
    [-970, 524, 34],
  ])
    cyl(aux, 'Belt pulley', graphite, [x, y, -299], [x, y, -285], r, 48)
  box(ac, 'Condenser', graphite, [-1460, 505, 97], [16, 242, 512], 6)
  for (let y = 398; y <= 610; y += 13)
    cyl(ac, 'Refrigerant tube', steel, [-1471, y, -149], [-1471, y, 342], 3, 12)
  cyl(ac, 'Receiver drier', satin, [-1414, 396, -237], [-1414, 569, -237], 29)
  hose(
    ac,
    'High side',
    satin,
    7,
    [-970, 549, -246],
    [-985, 600, -276],
    [-1138, 607, -316],
    [-1311, 562, -284],
    [-1414, 570, -237],
    [-1462, 585, -145],
  )
  hose(
    ac,
    'Liquid line',
    satin,
    6,
    [-1461, 606, 270],
    [-1450, 644, 270],
    [-1394, 670, 319],
    [-1295, 565, 317],
    [-1072, 558, 298],
    [-887, 570, 231],
    [-834, 637, 161],
    [-805, 670, 145],
    [-745, 697, 145],
    [-602, 724, 150],
  )
  hose(
    ac,
    'Suction line',
    seal,
    11,
    [-602, 724, 121],
    [-745, 691, 119],
    [-804, 661, 123],
    [-859, 559, 112],
    [-912, 524, 59],
    [-906, 535, -206],
    [-930, 531, -226],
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
    [-863, 832, 472],
    [-841, 881, 473],
    [-841, 894, 473],
  )
  cyl(aux, 'Disc horn', graphite, [-1472, 466, -315], [-1498, 466, -315], 43)
  const relay = [-863, 782, 215]
  box(wire, 'Main fuse box', black, relay, [82, 59, 138], 7)
  const line = (n, r, ...pts) => {
    hose(wire, n, seal, r, ...pts)
    box(wire, n + ' connector', graphite, pts.at(-1), [19, 14, 22], 3)
  }
  line(
    'Alternator lead',
    6,
    [-1284, 526, 119],
    [-1308, 530, 88],
    [-1321, 522, 47],
    [-1322, 491, 19],
    [-1318, 421, 25],
    [-1346, 360, -51],
    [-1362, 345, -135],
    [-1370, 386, -171],
    [-1327, 454, -184],
  )
  line(
    'Fan feed',
    5,
    relay,
    [-924, 627, 200],
    [-1018, 588, 215],
    [-1226, 576, 204],
    [-1303, 511, 209],
    [-1329, 509, 208],
  )
  line(
    'Washer feed',
    4,
    relay,
    [-928, 640, 215],
    [-1169, 579, 203],
    [-1225, 613, 240],
    [-1243, 657, 273],
    [-1243, 672, 355],
    [-1252, 686, 428],
  )
  line('Wiper feed', 5, relay, [-852, 794, 23], [-849, 784, -144], [-875, 781, -181])
  line(
    'Horn lead',
    4,
    [-1226, 576, 204],
    [-1241, 537, 171],
    [-1312, 362, 180],
    [-1387, 337, 65],
    [-1383, 345, -168],
    [-1373, 380, -264],
    [-1432, 423, -299],
    [-1478, 466, -315],
  )
  line('Cluster harness', 10, relay, [-799, 722, 76], [-566, 788, -288], [-442, 847, -337])
  line('Cabin feed', 8, [-566, 788, -288], [-547, 647, -371], [-490, 601, -496])
  for (let s of [-1, 1]) {
    line(
      'Headlight branch',
      7,
      relay,
      ...(s < 0
        ? [
            [-845, 817, 22],
            [-845, 824, -288],
            [-833, 823, -354],
          ]
        : [[-849, 777, 289]]),
      [-827, 787, 429 * s],
      [-824, 718, 541 * s],
      [-951, 693, 564 * s],
      [-1266, 688, 528 * s],
      [-1440, 611, 493 * s],
    )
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
  finishMotor(c, { aux, wire, hyd, ac, ex, fuel, relay, zinc, red, ochre })
}

// Two pressed shells and a trapped weld flange fit around the rear bench
// crossmember, exhaust sweep and forward pivot of the trailing arm.
function fitTank(c, fuel, zinc, hose) {
  const { T, V, grid, box, cyl, graphite, steel, satin, seal, rub } = c
  const ease = (t) => {
    const u = Math.max(0, Math.min(1, t))
    return u * u * (3 - 2 * u)
  }
  const { sin, cos, PI } = Math
  const cx = 859,
    X = 280,
    Z = 466
  const shape = (p) => {
    const neg = ease((p.x - 741) / 178),
      pos = ease((p.x - 763) / 97)
    p.z *= p.z < 0 ? 0.654 + 0.338 * neg : 0.794 + 0.206 * pos
    const bead = 1 - ease((Math.abs(Math.abs(p.z) - 59) - 7) / 17)
    p.y +=
      4.6 * bead * (1 - ease((p.y - 194) / 14)) * ease((p.x - 804) / 18) * (1 - ease((p.x - 945) / 19))
    if (p.y > 269) p.y -= 61 * (1 - ease((p.x - 813) / 51)) * ((p.y - 269) / 79)
    if (p.y < 269) p.y += 57 * (1 - ease((p.x - 748) / 45)) * ((269 - p.y) / 75)
  }
  const press = (name, m, center, dims, r, rows, round = 4) => {
    const part = box(fuel, name, m, center, dims, r)
    form(part, dims, r, rows, shape, round)
  }
  press('Pressed petrol tank', graphite, [cx, 232, 0], [X, 76, Z], 18, [29, 3, 35])
  press('Tank upper pressing', graphite, [cx, 308, 0], [X, 80, Z], 22, [31, 6, 15])
  // Draw the flange with the same generous plan radii as the shells,
  // then coin it to thickness. It cannot use the tiny 2 mm edge radius
  // as its plan radius without leaving sharp ears at all four corners.
  const rim = box(fuel, 'Seam weld rim', satin, [cx, 269, 0], [X + 12, 4, Z + 12], 1.7)
  form(
    rim,
    [X + 12, 60, Z + 12],
    26,
    [26, 1, 11],
    (p) => {
      p.y = 269 + (p.y - 269) / 15
      shape(p)
    },
    6,
  )
  for (let s of [-1, 1]) {
    const z = s * 122
    const curve = new T.CatmullRomCurve3(
      [
        [720, 241, z],
        [720, 245, z],
        [735, 247, z],
        [749, 245, z],
        [763, 230, z],
        [777, 203, z],
        [792, 194, z],
        [812, 192, z],
        [965, 192, z],
        [986, 193, z],
        [1000, 206, z],
        [1004, 234, z],
        [1010, 283, z],
        [1017, 312, z],
        [1030, 356, z],
        [1045, 388, z],
        [1053.5, 411, z],
        [1062, 426, z],
        [1070, 430, z],
        [1082, 430, z],
      ].map(V),
    )
    const strap = grid(
      fuel,
      'Tank strap',
      satin,
      3,
      90,
      (u, v) => {
        const p = curve.getPoint(v)
        p.z += 22 * (u - 0.5)
        return p.toArray()
      },
      [0, -1, 0],
    )
    strap.geometry.userData.mm = 3.1
    box(fuel, 'Tank insulator', rub, [884, 194.4, z], [182, 3.5, 24], 1.6)
    cyl(fuel, 'Tank stay bolt', steel, [731, 239, z], [731, 252, z], 6, 6)
    cyl(fuel, 'Tank stay bolt', steel, [1072, 426, z], [1072, 437, z], 6, 6)
  }
  cyl(fuel, 'Sender seal', rub, [907, 346, 0], [907, 350, 0], 45, 36)
  cyl(fuel, 'Sender module', satin, [907, 349, 0], [907, 355, 0], 44, 36)
  cyl(fuel, 'Sender cover', graphite, [907, 354, 0], [907, 362, 0], 31, 32, 28)
  for (let i = 0; i < 6; i++) {
    const x = 907 + 38 * cos((i * PI) / 3),
      z = 38 * sin((i * PI) / 3)
    cyl(fuel, 'Sender bolt', steel, [x, 353, z], [x, 358, z], 4.25, 6)
  }
  box(fuel, 'Sender socket', rub, [905, 363, 0], [29, 9, 18], 2)
  box(fuel, 'Tank outlet plate', satin, [718, 271, 92], [9, 28, 45], 4)
  for (let z of [75.5, 108.5]) {
    cyl(fuel, 'Tank outlet washer', graphite, [712.2, 278, z], [714, 278, z], 3.9, 16)
    cyl(fuel, 'Tank outlet screw', steel, [710.4, 278, z], [712.7, 278, z], 3.1, 6)
  }
  for (let d of [0, 14])
    cyl(fuel, 'Tank banjo union', zinc, [704, 271, 85 + d], [716, 271, 85 + d], 6.5, 6)
  // The rear crossmember has a local wheel-side pressing over the
  // filler passage. It keeps the lower face clear of the rising rear beam.
  const cross = c.car.getObjectByName('Rear deck reinforcement')
  form(cross, [66, 46, 746], 8, [3, 2, 154], (p) => {
    const h = 1 - ease((Math.abs(p.z - 281) - 19) / 13)
    const eye = ease((p.z - 296) / 23) * ease((p.x - 1088) / 23)
    p.y += h * (19 + (20 * (477 - p.y)) / 46) + ((1 - h) * eye * 18 * (477 - p.y)) / 46
  })
  const line = hose(
    fuel,
    'Filler hose',
    rub,
    16,
    [972, 328, 192],
    [1001, 347, 219],
    [1021, 371, 259],
    [1038, 407, 276],
    [1051, 434, 281],
    [1069, 446, 281],
    [1115, 446, 281],
    [1152, 443, 278],
    [1202, 422, 261],
    [1231, 464, 244],
    [1242, 497, 265],
    [1251, 515, 281],
    [1264, 530, 309],
  ).geometry.parameters.path
  const collar = (name, metal, t, a, b, r, r2 = r) => {
    const p = line.getPoint(t),
      d = line.getTangent(t)
    cyl(
      fuel,
      name,
      metal,
      p.clone().addScaledVector(d, a).toArray(),
      p.clone().addScaledVector(d, b).toArray(),
      r,
      28,
      r2,
    )
  }
  collar('Filler sleeve spigot', satin, 0.047, -11, 11, 23, 17.1)
  collar('Filler sleeve clamp', steel, 0.105, -4.5, 4.5, 17.3)
  collar('Filler sleeve clamp', steel, 0.744, -4.5, 4.5, 17.3)
  // The hose passes through the luggage floor to the existing upper tube.
  collar('Filler sleeve boot', seal, 0.831, -12, 5, 18, 23)
  collar('Filler sleeve bead', rub, 0.831, 3, 6, 24)

  const pipes = []
  for (let d of [0, 14]) {
    const route = [
      [718, 271, 85 + d],
      [692, 269, 85 + d],
      [681, 269, 85 + d],
      [665, 268, 85 + d],
      [630, 253, 85 + d],
      [601, 227, 90 + d],
      [561, 211, 133 + d],
      [426, 222, 188 + d],
      [350, 196, 194 + d],
      [317, 184, 194 + d],
      [268, 184, 194 + d],
      [198, 221, 194 + d],
      [112, 227, 194 + d],
      [-308, 227, 194 + 2 * d],
      [-406, 227, 194 + 2 * d],
      [-525, 227, 194 + 2 * d],
      [-586, 226, 194 + 2 * d],
      [-658, 185, 194 + 2 * d],
      [-693, 184, 194 + 2 * d],
      [-736, 195, 194 + 2 * d],
      [-789, 291, 195 + 2 * d],
      [-850, 484, 189 + d],
      [-885, 570, 155 + d],
      [-976, 589, 85 + d],
      [-1026 + d, 640, 93 + d],
      [-1031 + d, 695, 76 + d],
    ]
    const line = new T.CatmullRomCurve3(route.map(V))
    pipes.push(line)
    c.add(fuel, d ? 'Fuel return' : 'Supply pipe', new T.TubeGeometry(line, 298, 4, 12, false), zinc)
  }
  // Retain the pair just underneath each floor cross tie. Interpolate
  // the actual points on the tubes rather than assuming a flat road bed.
  for (const x of [-690, 294]) {
    const row = pipes.map((pipe) => {
      let lo = 0,
        hi = 1
      for (let k = 0; k < 16; k++) {
        const t = (lo + hi) * 0.5
        if (pipe.getPoint(t).x > x) lo = t
        else hi = t
      }
      const p = pipe.getPoint(lo),
        dir = pipe.getTangent(lo)
      cyl(
        fuel,
        'Fuel pipe saddle',
        rub,
        p.clone().addScaledVector(dir, -5).toArray(),
        p.clone().addScaledVector(dir, 5).toArray(),
        6,
        16,
      )
      return p
    })
    box(
      fuel,
      'Fuel line clip',
      graphite,
      [x, 192, (row[0].z + row[1].z) * 0.5],
      [11, 8, row[1].z - row[0].z + 19],
      2,
    )
    cyl(fuel, 'Fuel line clip stud', steel, [x, 194, row[0].z - 6], [x, 201, row[0].z - 6], 3.8, 6)
  }
  cyl(fuel, 'In-line filter', steel, [-525, 227, 194], [-406, 227, 194], 19)
  // Cradle the filter from the floor pan without fouling the return pipe.
  cyl(fuel, 'Fuel filter band', graphite, [-477, 227, 194], [-461, 227, 194], 20)
  box(fuel, 'Fuel filter seat', graphite, [-469, 250, 191], [15, 13, 18], 2)
  box(fuel, 'Fuel filter mounting ear', satin, [-469, 254, 178], [19, 4.5, 42], 1.9)
  cyl(fuel, 'Fuel filter screw', steel, [-469, 248, 166], [-469, 258, 166], 5, 6)
  for (let x of [-524, -407])
    cyl(fuel, 'Fuel filter lip', satin, [x - 1.6, 227, 194], [x + 1.6, 227, 194], 20)
}
