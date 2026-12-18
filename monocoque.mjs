import { renderPoint } from './datums.mjs'
export function buildBIW(ctx) {
  const {
    car,
    T,
    group,
    grid,
    box,
    path,
    mat,
    cyl,
    V,
    add,
    steel,
    satin,
    chrome,
    dark,
    seal,
    paint,
    smooth,
  } = ctx
  const { abs, PI, sin, cos, exp } = Math
  const primer = mat('Conversion coat', 0x96a2a1, 0.42, 0.46),
    zinc = mat('Galvanised flanges', 0x8a9291, 0.32, 0.68)
  const name = 'BIW • ',
    floor = group(name + 'Floor pan'),
    front = group(name + 'Front structure'),
    rear = group(name + 'Rear structure'),
    wall = group(name + 'Firewall'),
    roof = group(name + 'Roof structure')
  for (let o of car.children.slice())
    if (
      /^(Floor pan|Cargo floor|Bulkhead|Firewall|Centre tunnel|Turret|Turret crown|Top mount|Stud|Bearing|Nut|Core opening|Tie bar bolt|Crossmember)$/.test(
        o.name,
      )
    )
      car.remove(o)
  function sheet(g, n, f, normal, w, h, mm = 1, m = primer) {
    const o = grid(g, n, m, w, h, f, normal)
    o.geometry.userData.mm = mm
    return o
  }
  const roll = (x, a, b) => smooth(Math.max(0, Math.min(1, (x - a) / (b - a))))
  const rib = (x, c, w) => exp(-Math.pow((x - c) / w, 4))
  // Pressed hat sections in the local normal plane of a spline. Folded edges include the weld land.
  function press(g, n, points, breadth, depth, normal, mm = 1.3) {
    const curve = new T.CatmullRomCurve3(points.map(V))
    const section = [
      [-1, 0],
      [-0.8, 0],
      [-0.73, 0.08],
      [-0.64, 0.8],
      [-0.57, 0.97],
      [-0.43, 1],
      [0.43, 1],
      [0.57, 0.97],
      [0.64, 0.8],
      [0.73, 0.08],
      [0.8, 0],
      [1, 0],
    ]
    sheet(
      g,
      n,
      (u, v) => {
        const p = curve.getPoint(u),
          t = curve.getTangent(u),
          r = t.clone().cross(V(normal)).normalize(),
          d = r.clone().cross(t),
          [a, b] = section[Math.round(v * 11)]
        return p
          .addScaledVector(r, (a * breadth) / 2)
          .addScaledVector(d, b * depth)
          .toArray()
      },
      normal,
      Math.max(points.length * 6, 24),
      11,
      mm,
    )
  }
  const floorY = (x, z) =>
    253 +
    85 * rib(z, 0, 77) * roll(x, -720, -310) * roll(x, 650, 500) +
    7 * (rib(abs(z), 159, 21) + rib(abs(z), 384, 32) + rib(abs(z), 534, 18)) * roll(abs(x), 694, 545) +
    13 * roll(abs(z), 554, 602)
  sheet(
    floor,
    'Front and centre floor stamping',
    (u, v) => {
      let x = u * 1292 - 720,
        z = v * 1210 - 605
      return [x, floorY(x, z), z]
    },
    [0, 1, 0],
    120,
    160,
    1.1,
  )
  sheet(
    floor,
    'Cabin felt',
    (u, v) => {
      let x = u * 1280 - 712,
        z = v * 1160 - 580
      return [x, Math.max(283, floorY(x, z) + 10), z]
    },
    [0, 1, 0],
    72,
    110,
    9,
    dark,
  )
  for (let x of [-127, 308])
    for (let s of [-1, 1])
      press(
        floor,
        'Seat track bridge',
        [
          [x, 255, 104 * s],
          [x, 255, 298 * s],
          [x, 256, 591 * s],
        ],
        85,
        30,
        [0, 1, 0],
        1.6,
      )
  // Kick-up narrows between the rear tubs and opens out behind them.
  const deck = (x, z) =>
    257 +
    252 * roll(x, 568, 795) +
    6 * rib(abs(z) % 97, 47, 17) * roll(x, 903, 975) -
    45 * roll(Math.hypot(x - 1240, z), 270, 212)
  sheet(
    rear,
    'Luggage well and rear kick-up',
    (u, v) => {
      const x = 568 + 982 * u,
        z = (2 * v - 1) * (359 + 240 * roll(x, 860, 717) + 172 * roll(x, 1400, 1480))
      return [x, deck(x, z), z]
    },
    [0, 1, 0],
    146,
    128,
    1.15,
  )
  box(rear, 'Luggage board', dark, [1242, 522, 0], [566, 11, 704], 4)
  press(
    rear,
    'Hatch sill inner',
    [
      [1511, 505, -522],
      [renderPoint('Q')[0], renderPoint('Q')[1] - 65, 0],
      [1511, 505, 522],
    ],
    117,
    65,
    [0, 1, 0],
  )
  press(
    rear,
    'Rear seat cross panel',
    [
      [808, 370, -406],
      [810, 372, 0],
      [808, 370, 406],
    ],
    125,
    38,
    [-1, 0, 0],
  )
  const wallX = (y, z) =>
    -715 -
    86 * roll(y, 288, 468) -
    12 * roll(y, 684, 834) +
    8 * rib(abs(z), 482, 32) +
    9 * rib(abs(z), 180, 28) +
    21 * rib(z, 0, 103) * roll(y, 641, 462)
  // Split the pressing around actual service pass-throughs. The mating coedges share wallX.

  let bottom = 253
  function strip(y0, y1, z0, z1) {
    sheet(
      wall,
      'Toe board and dash panel',
      (u, v) => {
        const z = z0 + (z1 - z0) * u,
          y = y0 + (y1 - y0) * v
        return [wallX(y, z), y, z]
      },
      [-1, 0, 0],
      Math.ceil((z1 - z0) / 7),
      Math.ceil((y1 - y0) / 6),
      1.05,
    )
  }
  // Group overlapping aperture rows into intervals, leaving one common harness and heater boot.
  for (let [y, h, cuts] of [
    [400, 58, [[-337, -278]]],
    [
      566,
      194,
      [
        [-289, -223],
        [-54, 177],
      ],
    ],
  ]) {
    strip(bottom, y, -590, 590)
    let edge = -590
    for (let [lo, hi] of cuts) {
      strip(y, y + h, edge, lo)
      edge = hi
      const z = (lo + hi) / 2
      if (h > 100)
        pierced(
          wall,
          'Bulkhead service insert',
          wallX(y + h / 2, z) + 5,
          y + h / 2,
          z,
          hi - lo + 13,
          h + 12,
          2.2,
          z < 0
            ? [[0, 29, 21]]
            : [
                [25, -20, 15],
                [95, -26, 15],
                [-73, 6, 23],
                [-15, 59, 20],
              ],
          'x',
        )
    }
    strip(y, y + h, edge, 590)
    bottom = y + h
  }
  strip(bottom, 881, -590, 590)
  sheet(
    wall,
    'Plenum trough',
    (u, v) => {
      let z = 1190 * u - 595
      return [
        -897 + 188 * v + 27 * (z / 595) ** 2
          + 51 * (1 - smooth((abs(abs(z)-515)-7)/32)) * (1 - v),
        899 - 60 * Math.sin(v * PI) ** 0.5 + 6 * rib(abs(z), 350, 32),
        z,
      ]
    },
    [0, 1, 0],
    86,
    28,
    1,
  )
  press(
    wall,
    'Dash reinforcement',
    [
      [-791, 592, -572],
      [-785, 580, 0],
      [-791, 592, 572],
    ],
    119,
    32,
    [1, 0, 0],
  )
  // Offset the hat section from the same double-curved stations as the
  // roof skin. Flat chording at the front exposed the flange at both
  // corners and at the crown. The pressure lands follow the roof bow.
  const ribs = [[-1,0],[-.87,0],[-.8,.035],[-.737,.15],[-.69,.74],[-.63,.94],[-.53,.995],[-.4,1],[0,1],[.4,1],[.53,.995],[.63,.94],[.69,.74],[.737,.15],[.8,.035],[.87,0],[1,0]]
  for (const [station, halfWidth, draw] of [[0,41,17],[242,26.5,13],[680,26.5,13]]) {
    sheet(roof,station ? 'Roof bow':'Windscreen header',(u,v)=>{
      const t=.472*(u*2-1)+.5
      const [a,d] = ribs[Math.round(v*(ribs.length-1))]
      const first = ctx.roof(0,t)[0]
      const len = ctx.roof(1,t)[0]-first
      const x = (station || first+56) + a * halfWidth
      const p = ctx.roof((x-first)/len,t)
      p[1] -= 4 + d*draw
      p[2] -= Math.sign(p[2])*20*roll(abs(p[2]),255,507)
      return p
    },[0,-1,0],72,ribs.length-1,station ? .9 : 1.15)
  }
  for (const x of [1137])
    press(
      roof,
      x > 900 ? 'Rear header' : 'Roof bow',
      [
        [x, 1332, -459],
        [x, 1363, -342],
        [x, 1381, 0],
        [x, 1363, 342],
        [x, 1332, 459],
      ],
      x > 900 ? 82 : 53,
      18,
      [0, -1, 0],
      0.9,
    )
  box(front, 'Bonnet catch plate', zinc, [-1459, 691, 0], [55, 12, 92], 4)
  cyl(front, 'Bonnet latch spindle', steel, [-1452, 694, -29], [-1452, 694, 29], 6)
  path(
    ctx.hood,
    'Bonnet striker',
    steel,
    [
      [-1453, 749, -18],
      [-1454, 701, -18],
      [-1454, 701, 18],
      [-1453, 749, 18],
    ],
    4,
    false,
    true,
  )
  box(wall, 'Wiper gearbox support', zinc, [-870, 806, -260], [96, 12, 172], 4)
  for (let [x, z] of [
    [-826, -451],
    [-881, 76],
  ]) {
    cyl(wall, 'Wiper drive post', steel, [x, 874, z], [x, 924, z], 8)
    cyl(wall, 'Wiper transmission link', satin, [-884, 819, -259], [x, 876, z], 5)
  }
  // 73, 74, 76A. Cowl access panel, bonnet latch chain and rear closing pressings.
  box(wall, 'Wiper service aperture cover', zinc, [-798, 836, -269], [6, 71, 167], 3)
  for (let h of [-1, 1])
    for (let k of [-1, 1])
      cyl(
        wall,
        'Access cover screw',
        steel,
        [-802, 836 + h * 26, -269 + k * 69],
        [-789, 836 + h * 26, -269 + k * 69],
        4,
        6,
      )
  path(
    front,
    'Bonnet release sheath',
    seal,
    [
      [-403, 637, -569],
      [-688, 636, -553],
      [-800, 670, -546],
      [-871, 741, -564],
      [-1126, 742, -572],
      [-1402, 669, -570],
      [-1456, 656, -405],
      [-1456, 666, -19],
      [-1459, 688, 0],
    ],
    4.6,
    false,
    true,
  )
  for (let [x, y, z] of [
    [-800, 670, -546],
    [-1126, 742, -572],
    [-1456, 656, -405],
  ]) {
    box(front, 'Release cable clip', zinc, [x, y, z], [16, 14, 15], 4)
    cyl(front, 'Clip fixing', steel, [x, y + 4, z], [x, y + 11, z], 4, 6)
  }
  press(
    front,
    'Latch upright',
    [
      [-1480, 352, 0],
      [-1476, 516, 0],
      [-1459, 681, 0],
    ],
    49,
    16,
    [1, 0, 0],
    1.4,
  )
  box(front, 'Latch casing', zinc, [-1458, 676, 0], [39, 31, 71], 5)
  cyl(front, 'Bonnet latch pawl', steel, [-1459, 686, -14], [-1447, 713, -13], 7)
  path(
    ctx.hood,
    'Rear bonnet dust strip',
    seal,
    [
      [-924, 889, -539],
      [-928, 901, -288],
      [-930, 903, 0],
      [-928, 901, 288],
      [-924, 889, 539],
    ],
    6,
    false,
    true,
  )
  for (let i = -4; i <= 4; i++)
    cyl(
      ctx.hood,
      'Dust strip clip',
      seal,
      [-929, 894 - 10 * (i / 4) ** 2, i * 124],
      [-929, 905 - 10 * (i / 4) ** 2, i * 124],
      4,
    )
  sheet(
    rear,
    'Aft closing panel',
    (u, v) => {
      const y = 371 + 148 * v,
        z = 1060 * u - 530
      return [1513 - 33 * (z / 530) ** 2 - 15 * rib(abs(z), 206, 69) * rib(y, 439, 43), y, z]
    },
    [1, 0, 0],
    92,
    20,
    1.1,
  )
  press(
    rear,
    'Rear lower cross panel',
    [
      [1472, 394, -483],
      [1505, 389, 0],
      [1472, 394, 483],
    ],
    88,
    28,
    [-1, 0, 0],
    1.7,
  )
  for (let s of [-1, 1]) {
    for (let z of [125, 228, 335])
      press(
        rear,
        'Cargo deck reinforcement',
        [
          [879, 502, z * s],
          [979, 502, z * s],
          [1055, 498, z * s],
        ],
        48,
        16,
        [0, -1, 0],
        1.3,
      )
    press(
      rear,
      'Inner longitudinal kick up',
      [
        [638, 245, 326 * s],
        [796, 324, 332 * s],
        [938, 467, 340 * s],
        [1320, 475, 345 * s],
        [1467, 442, 352 * s],
      ],
      92,
      32,
      [0, 0, -s],
      1.55,
    )
    press(
      rear,
      'Seat riser end gusset',
      [
        [662, 248, 454 * s],
        [679, 358, 400 * s],
        [755, 488, 343 * s],
      ],
      82,
      17,
      [1, 0, 0],
    )
    for (let z of [152, 372])
      cyl(rear, 'Rear panel drain plug', seal, [1496, 406, z * s], [1515, 406, z * s], 13)
    box(front, 'Cowl side extension', zinc, [-836, 841, 551 * s], [97, 24, 44], 6)
    cyl(front, 'Bonnet stop cushion', seal, [-1454, 680, 504 * s], [-1454, 723, 504 * s], 13, 32, 9)
    cyl(front, 'Bonnet stop adjuster', zinc, [-1454, 665, 504 * s], [-1454, 687, 504 * s], 6, 6)
    for (let y of [837, 862])
      cyl(front, 'Hinge base bolt', steel, [-878, y, 479 * s], [-878, y, 502 * s], 7, 6)
  }
  // Through-punched radiator support, return flanges and lamp jambs.
  function pierced(g, n, x, y, z, w, h, t, holes, axis = 'y') {
    let sh = new T.Shape()
    sh.moveTo(-w / 2, -h / 2)
    sh.lineTo(w / 2, -h / 2)
    sh.lineTo(w / 2, h / 2)
    sh.lineTo(-w / 2, h / 2)
    sh.closePath()
    for (let [u, v, r] of holes) {
      let hole = new T.Path()
      for (let i = 0; i < 40; i++)
        hole[i ? 'lineTo' : 'moveTo'](u + r * cos((i * PI) / 20), v + r * sin((i * PI) / 20))
      sh.holes.push(hole)
    }
    const geo = new T.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 12 })
    geo.translate(0, 0, -t / 2)
    if (axis == 'y') geo.rotateX(-PI / 2)
    else if (axis == 'x') geo.rotateY(PI / 2)
    return add(g, n, geo, zinc, [x, y, z])
  }
  const [ax, ay, az] = renderPoint('A')
  pierced(front, 'Radiator carrier top flange', ax - 24, ay, 0, 95, 1164, 1.7, [
    ...[az, -az].map((z) => [24, z, 4]),
    ...Array.from({ length: 15 }, (_, i) => [-13, (i - 7) * 68, 12]),
  ])
  press(
    front,
    'Radiator carrier boxed lip',
    [
      [ax - 68, ay, -580],
      [ax - 72, ay, 0],
      [ax - 68, ay, 580],
    ],
    53,
    35,
    [0, -1, 0],
  )
  const [ex, ey] = renderPoint('E')
  press(
    front,
    'Radiator lower saddle',
    [
      [ex + 79, ey, -470],
      [ex, ey, 0],
      [ex + 79, ey, 470],
    ],
    107,
    29,
    [0, -1, 0],
  )
  for (const s of [-1, 1]) {
    const side = group(name + 'Side structure ' + (s > 0 ? 'L' : 'R')),
      pt = (x, y, z) => [x, y, z * s],
      at = (k) => {
        let [x, y, z] = renderPoint(k)
        return pt(x, y, abs(z))
      }
    const [ox, oy, oz] = at('O'),
      [mx, my, mz] = at('M')
    const [bx, by, bz] = at('B')
    pierced(front, 'Cowl to apron tab', bx, by, bz, 82, 43, 1.5, [[0, 0, 5]])
    const [px, py, pz] = at('P')
    pierced(rear, 'Rear lamp pocket flange', px, py, pz, 61, 96, 1.35, [[0, 0, 3.35]], 'x')
    press(
      rear,
      'Rear lamp flange support',
      [pt(1440, 655, 463), pt(1501, 670, 503), at('P')],
      56,
      13,
      [0, -1, 0],
    )
    press(
      side,
      'Rocker inner return',
      [pt(-732, 259, 625), pt(0, 262, 621), pt(724, 259, 625)],
      99,
      32,
      [0, -1, 0],
      1.55,
    )
    press(
      side,
      'A post hinge inner',
      [pt(-693, 247, 599), pt(-702, 612, 600), pt(-688, 915, 599), pt(-447, 1138, 518), pt(-224, 1317, 458)],
      74,
      23,
      [0, 0, -s],
    )
    press(
      side,
      'B post reinforcement',
      [pt(222, 252, 604), pt(213, 680, 605), pt(220, 915, 590), pt(259, 1318, 461)],
      79,
      32,
      [0, 0, -s],
      1.65,
    )
    const [sx, sy, sz] = at('S')
    pierced(side, 'Roof arch bracket', sx, sy, sz, 69, 37, 1.4, [[0, 0, 3.5]], 'z')
    press(side, 'Roof arch bracket web', [at('S'), pt(sx + 7, 1311, 455), pt(sx, 1348, 455)], 64, 15, [
      0,
      0,
      -s,
    ])
    press(
      side,
      'Cantrail inner',
      [pt(-229,1295,438),pt(-138,1316,442),pt(224,1334,451),pt(728,1332,450),pt(1035,1319,441),pt(1151,1300,429)],
      55,
      21,
      [0, 0, -s],
    )
    press(
      side,
      'Quarter glass divider inner',
      [pt(1023, 647, 590), pt(1071, 925, 596), pt(975, 1312, 456)],
      49,
      24,
      [0, 0, -s],
    )
    press(
      side,
      'Rear aperture return',
      [[mx, my, mz], pt(1290, 1154, 476), [ox - 35, oy, oz - s * 22], pt(1518, 741, 451), pt(1520, 524, 433)],
      81,
      32,
      [-1, 0, 0],
    )
    sheet(
      side,
      'Quarter inner closing panel',
      (u, v) => {
        let x = 1058 + 445 * u,
          y = 514 + 400 * v
        return [x, y, s * (423 + 139 * roll(y, 540, 874) - 47 * rib(x, 1330, 84) * rib(y, 765, 98))]
      },
      [0, 0, -s],
      48,
      46,
    )
    press(side, 'D post to wheel tub', [pt(1115, 636, 394), pt(1310, 703, 476), pt(1466, 903, 564)], 93, 23, [
      0,
      0,
      -s,
    ])
    for (let x = -667; x < 724; x += 93)
      cyl(side, 'Sill spot weld', zinc, pt(x, 232, 642), pt(x, 232, 647), 3.2, 12)
    press(
      front,
      'Lamp inner jamb',
      [pt(-1432, 681, 366), pt(-1438, 521, 361), pt(-1440, 351, 364)],
      74,
      23,
      [1, 0, 0],
    )
    press(
      front,
      'Lamp outer jamb',
      [pt(-1412, 673, 573), pt(-1426, 516, 566), pt(-1427, 373, 463)],
      62,
      21,
      [1, 0, 0],
    )
    press(
      front,
      'Upper apron hem',
      [pt(-1423, 676, 571), pt(-1189, 773, 567), at('B'), pt(-751, 868, 588)],
      76,
      21,
      [0, -1, 0],
    )
    press(
      front,
      'Wheel tub to toe panel',
      [pt(-1097, 635, 399), pt(-906, 596, 398), pt(-807, 474, 404), pt(-708, 255, 409)],
      92,
      24,
      [0, 0, -s],
    )
    // Hard points below the inner wheelhouses, tied to the pressed members.
    const [armX, armY] = at('D')
    for (const x of [-1290, armX]) {
      press(
        front,
        'Cradle outrigger',
        [pt(x, 223, 242), pt(x, 255, 324), pt(x, 413, x === -1290 ? 353 : 311)],
        78,
        31,
        [1, 0, 0],
        2,
      )
      pierced(front, 'Subframe captive plate', x, 242, 260 * s, 122, 71, 3, [
        [-39, 0, 4],
        [39, 0, 4],
      ])
    }
    for (let h of [-1, 1]) {
      pierced(rear, 'Trailing arm hanger ear', 754, 221, (414 + h * 39) * s, 67, 56, 4, [[0, -4, 7]], 'z')
      pierced(front, 'Arm pivot ear', armX + h * 31, armY + 5, 262 * s, 68, 59, 4, [[0, -5, 6]], 'x')
    }
    press(
      rear,
      'Coil load bridge',
      [pt(1058, 500, 317), pt(1058, 517, 390), pt(1058, 532, 479)],
      153,
      25,
      [0, 1, 0],
      1.9,
    )
    press(
      rear,
      'Damper cheek',
      [pt(1190, 461, 327), pt(1190, 501, 368), pt(1190, 579, 390)],
      96,
      22,
      [1, 0, 0],
      1.8,
    )
    press(
      rear,
      'Aft apron to impact stay',
      [pt(1431, 466, 355), pt(1496, 477, 364), pt(1523, 516, 404)],
      87,
      27,
      [0, 1, 0],
      1.7,
    )
    press(
      side,
      'A pillar foot gusset',
      [pt(-779, 841, 580), pt(-718, 904, 599), pt(-684, 948, 593)],
      92,
      27,
      [0, 0, -s],
    )
    press(
      side,
      'Scuttle side closing flange',
      [pt(-850, 859, 577), pt(-808, 881, 581), pt(-704, 900, 590)],
      88,
      32,
      [0, -1, 0],
    )
    for (let [x, z] of [
      [-1461, 434],
      [-1448, 588],
    ]) {
      box(front, 'Headlamp attachment tongue', zinc, pt(x, 677, z), [49, 4, 47], 1)
      cyl(front, 'Lamp lock washer', steel, pt(x, 674, z), pt(x, 679, z), 8)
    }
    for (let y of [587, 702]) {
      press(
        rear,
        'Lamp pocket stay',
        [pt(1423, y, 460), pt(1456, y, 567), pt(1476, y, 638)],
        55,
        18,
        [0, 1, 0],
      )
      cyl(rear, 'Rear lamp nut', steel, pt(1476, y, 638), pt(1476, y - 9, 638), 8, 6)
    }
    box(front, 'Bonnet lower hinge', zinc, pt(-897, 881, 499), [62, 33, 19], 6)
    cyl(front, 'Bonnet hinge pin', satin, pt(-915, 901, 481), pt(-915, 901, 522), 7)
    box(ctx.hood, 'Bonnet hinge strap', steel, pt(-945, 895, 499), [82, 8, 35], 3)
    box(rear, 'Hatch anchor plate', zinc, pt(1154, 1343, 345), [77, 10, 60], 3)
    cyl(rear, 'Hatch hinge axle', steel, pt(1184, 1366, 313), pt(1184, 1366, 377), 6)
    for (let y of [495, 799])
      for (let x of [-765, 166]) {
        box(side, 'Hinge captive backing', zinc, pt(x - 7, y, 642), [35, 70, 38], 4)
        for (let h of [-1, 1])
          cyl(
            side,
            'Hinge thread insert',
            steel,
            pt(x - 29, y + h * 23, 642),
            pt(x - 12, y + h * 23, 642),
            7,
            6,
          )
      }
    const [cx, cy] = at('C'),
      tz = 450
    sheet(
      front,
      'Drawn suspension tower',
      (u, v) => {
        let a = u * PI * 2,
          r = 83 + 49 * (1 - v) ** 2
        return pt(cx + r * sin(a), 610 + (cy - 610) * v, tz + r * cos(a))
      },
      [0, 0, -s],
      64,
      24,
      1.6,
    )
    pierced(front, 'Strut tower upper reinforcement', cx, cy, tz * s, 164, 166, 2.2, [
      [0, 0, 38],
      [0, 60 * s, 5],
      [51, -30 * s, 5],
      [-51, -30 * s, 5],
    ])
    for (let [dx, dz] of [
      [0, -60],
      [51, 30],
      [-51, 30],
    ]) {
      cyl(front, 'Tower stud', steel, pt(cx + dx, cy - 14, tz + dz), pt(cx + dx, cy + 16, tz + dz), 4.6)
      cyl(front, 'Tower lock nut', satin, pt(cx + dx, cy + 1, tz + dz), pt(cx + dx, cy + 10, tz + dz), 9, 6)
    }
    press(
      front,
      'Tower apron gusset',
      [pt(cx, cy - 9, 515), pt(cx, cy + 14, 556), at('B')],
      68,
      13,
      [0, -1, 0],
    )
  }
}
