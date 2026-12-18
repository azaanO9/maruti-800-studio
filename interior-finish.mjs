import { form, easeBackrest } from './relief.mjs'
// Formed interior parts use millimetres in the same body frame as model.mjs.
// Positive X faces the seated driver. Local left is positive Z.
const { PI, cos, sin, abs, min, max, sqrt } = Math
const turn = 2 * PI

// Sweep an asymmetric lip around a rounded rectangular opening. The inner
// and outer returns share the parameterisation so they remain continuous.
function reveal(ctx, group, name, material, y, z, radius, sections, taper = 0, gauge = 1.25) {
  const { grid, rear, cubic } = ctx
  const span = sections.length - 1
  const data = [0, 1, 2].map((i) => sections.map((row, j) => [j, row[i]]))
  const section = (u, v) => {
    const [x, w, h] = data.map((curve) => cubic(curve, v * span))
    const k = Math.min(3, Math.floor(u * 4))
    const t = u * 4 - k
    const a = (k * PI) / 2,
      angle = a + (min(t * 2, 1) * PI) / 2
    const slide = max(0, t * 2 - 1)
    const r = min(radius, h * 0.43, w * 0.43)
    const l = w / 2 - r,
      b = h / 2 - r
    const zz = (k === 0 || k === 3 ? l : -l) + r * cos(angle) - 2 * l * slide * cos(a)
    const yy = (k < 2 ? b : -b) + r * sin(angle) - 2 * b * slide * sin(a)
    return [x, y + yy, z + zz * (1 - (taper * yy) / h)]
  }
  const part = grid(group, name, material, 96, span * 3, section, rear)
  part.geometry.userData.mm = gauge
  return section
}

// Combination meter corresponding to the owner's manual section 5-1.
// The 70 intervals and pivot use exactly the same sweep as runningGear().
export function buildInstrument(ctx, meter, palette) {
  const {
    dash,
    joints,
    seal,
    graphite,
    black,
    satin,
    coal,
    voids,
    ivory,
    grid,
    path,
    cyl,
    mat,
    seq,
    L,
    rear,
    up,
    roundUV,
  } = ctx
  const { red, blue, green, grey, mark, bar, face, ax, text } = palette
  const dial = joints.Speedometer
  const ink = mat('Meter charcoal', 0x151a1e, 0.65, 0.015)
  const amber = mat('Amber telltale', 0xf5a034, 0.39, 0.04)
  const Y = 875,
    Z = -329
  const dashCover = dash.getObjectByName('Dash pad').material
  // The shroud rises gradually from the dashboard. Its outer lip turns
  // down on either side of the gauge and heater control column.
  const hood = (u, v) => {
    const t = u * 2 - 1,
      side = Math.sign(t)
    const roll = max(0, (abs(t) - 0.845) / 0.155)
    const angle = roll * PI * 0.5
    const rise = 1 - (1 - v) ** 2.8
    const w = 178 + 18 * rise
    return [
      -610 + 310 * v - 24 * t * t * v ** 4,
      891 + 87 * rise - 3.8 * t * t - 32 * (1 - cos(angle)) - 3.5 * v ** 12,
      -316 + side * (w * min(abs(t) / 0.845, 1) + 25 * sin(angle)),
    ]
  }
  grid(dash, 'Binnacle brow', dashCover, 90, 42, hood, up).geometry.userData.mm = 8
  for (const s of [-1, 1]) {
    grid(
      dash,
      'Binnacle cheek',
      dashCover,
      42,
      19,
      (u, v) => {
        const [x, y, z] = hood((s + 1) / 2, u)
        return [x - 17 * v * u, L(y, 806, v), z + s * (v * 4 + 2.8 * sin(PI * v))]
      },
      [0, 0, s],
    ).geometry.userData.mm = 7
  }
  path(
    dash,
    'Binnacle brow piping',
    grey,
    seq(109, (u) => {
      const [x, y, z] = hood(u, 1)
      return [x - 1.8, y - 3.2, z]
    }),
    3.6,
  )
  face(dash, 'Binnacle base', coal, -432, 860, -315, 404, 154, 130, 19)
  face(dash, 'Binnacle lower lip', grey, -370, 806, -315, 437, 35, 80, 10)
  face(meter, 'Cluster shell', graphite, -367, 887, Z, 348, 152, 41, 14)
  reveal(
    ctx,
    meter,
    'Gauge bezel',
    graphite,
    887,
    Z,
    12,
    [
      [-362, 355, 157],
      [-338, 355, 157],
      [-328, 352, 154],
      [-324, 345, 148],
      [-324, 338, 142],
      [-327, 333, 137],
      [-340, 328, 132],
    ],
    0.032,
    1.45,
  )
  face(meter, 'Printed gauge plate', ink, -343.2, 887, Z, 344, 144, 5, 2.3)
  reveal(
    ctx,
    meter,
    'Gauge bezel inner edge',
    grey,
    887,
    Z,
    10,
    [
      [-336, 332, 136],
      [-327, 334, 137],
      [-326, 331, 135],
      [-331, 329, 133],
    ],
    0.032,
    0.76,
  )
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const y = 887 + 65 * s,
        z = Z + t * (163 - s * 2)
      ax(meter, 'Bezel screw recess', voids, -331, y, z, 4.3, 6.5)
      ax(meter, 'Bezel screw', satin, -325.3, y, z, 3, 1.2)
      for (const k of [-1, 1])
        face(meter, 'Bezel cross slot', seal, -323.96, y, z, 4.1, 0.72, 0.36, 0.1).rotation.x = k * 0.78
    }
  for (let i = 0; i <= 70; i++) {
    const theta = 2.22 - (i * 3.79) / 70
    const major = i % 10 === 0,
      mid = i % 5 === 0
    const length = major ? 7.8 : mid ? 5.6 : 3.2
    bar(
      meter,
      'Scale graduation',
      mark,
      -339.96,
      Y,
      Z,
      theta,
      66 - length,
      length,
      major ? 1.65 : mid ? 1.12 : 0.72,
    )
    if (major) {
      const a = theta + (i === 0 ? 0.175 : 0)
      const r = i < 50 ? 47.2 : 47.8
      text(meter, String(i * 2), -339.95, Y + r * cos(a), Z + r * sin(a), i < 50 ? 7.9 : 7.3)
    }
  }
  // The counters are separate cylindrical number drums behind a deep mask.
  face(meter, 'Odometer well', voids, -339.4, 895, Z, 57, 14, 3, 1.4)
  for (const [i, n] of [...'058742'].entries()) {
    const z = Z + (2.5 - i) * 8.5
    cyl(meter, 'Number wheel', ivory, [-343.3, 895, z - 3.96], [-343.3, 895, z + 3.96], 7.7, 40)
    text(meter, n, -335.4, 895, z, 6.1, ink)
  }
  text(meter, 'km', -337.8, 910, Z, 4.7)
  text(meter, 'km/h', -339.9, 858, Z - 40, 5.9)
  dial.position.set(-332, Y, Z)
  dial.rotation.x = 2.22
  grid(
    dial,
    'Speed needle',
    red,
    6,
    36,
    (u, v) => {
      const t = u * 2 - 1
      return [-330.5 - 0.46 * t * t, Y - 10 + 73 * v, Z + t * (1.88 - 1.16 * v)]
    },
    rear,
  ).geometry.userData.mm = 1.32
  ax(dial, 'Pointer spindle', black, -339, Y, Z, 5.6, 9)
  ax(dial, 'Pointer hub', satin, -330.6, Y, Z, 4.5, 1.2)
  ax(dial, 'Pointer cap', graphite, -329.7, Y, Z, 3.8, 1.3)

  // Small moulded pictograms, with a dim lens when the circuit is off.
  const draw = (x, y, z, m) => {
    const at = ([a, b]) => [x, y + b, z - a]
    const stroke = (p, r = 0.64, loop = false) =>
      path(meter, 'Telltale relief', m, p.map(at), r, loop, p.length > 2)
    const circle = (u, v, r, w = 0.6) =>
      stroke(seq(24, (t) => [u + r * cos(turn * t), v + r * sin(turn * t)]).slice(1), w, true)
    const line = (u, v, a, b, w = 0.58) =>
      stroke(
        [
          [u, v],
          [a, b],
        ],
        w,
      )
    const rect = (u, v, w, h) => {
      line(u, v, u + w, v)
      line(u, v, u, v + h)
      line(u + w, v, u + w, v + h)
      line(u, v + h, u + w, v + h)
    }
    return { stroke, circle, line, rect }
  }
  for (let i = 0; i < 2; i++) {
    const y = 916 - 60 * i,
      z = Z + 111
    face(meter, 'Gauge recess', grey, -339.3, y, z, 70, 42, 3, 1.4)
    face(meter, 'Auxiliary scale', black, -337.2, y, z, 66, 38, 2, 1)
    for (let j = -5; j <= 5; j++)
      face(
        meter,
        'Auxiliary graduation',
        (i && j === 5) || (!i && j === -5) ? red : mark,
        -335.7,
        y + 10,
        z - j * 5,
        4.1,
        Math.abs(j) === 5 ? 4.8 : 3.5,
        1,
        0.3,
      )
    text(meter, i ? 'C' : 'E', -335.4, y - 1, z + 25, 6.8)
    text(meter, i ? 'H' : 'F', -335.4, y - 1, z - 25, 6.8)
    const { circle, line, rect, stroke } = draw(-335.65, y - 5, z + (i ? -9 : 9), mark)
    if (i) {
      circle(-2, -1, 1.7)
      line(-2, 0, -2, 6)
      for (let j = 0; j < 3; j++) line(-1.8, 2 + j * 1.85, 0.4, 2 + j * 1.85, 0.36)
      for (const v of [-4, -6])
        stroke(
          [
            [-5, v],
            [-2, v + 0.7],
            [1, v],
            [4, v + 0.7],
          ],
          0.42,
        )
    } else {
      rect(-4, -4, 6, 9)
      line(-5, -5, 3, -5)
      line(-3, 1, 1, 1)
      stroke(
        [
          [2, -0.5],
          [3, -1],
          [3.7, -3],
          [5, -2],
          [5, 3],
          [3, 5],
        ],
        0.5,
      )
    }
    bar(meter, 'Gauge pointer', mark, -332.3, y - 14, z, i ? 0.24 : -0.41, 0, 26.5, 1.12)
    ax(meter, 'Gauge pivot', satin, -335, y - 14, z, 1.8, 3.4)
  }
  for (let i = 0; i < 6; i++) {
    const y = 929 - 21.5 * Math.floor(i / 2),
      z = Z - 98 - 31 * (i % 2)
    face(meter, 'Annunciator pocket', grey, -339.1, y, z, 30.5, 21.2, 3.3, 1.1)
    face(meter, 'Warning lens', ink, -337, y, z, 27.9, 18.7, 2.1, 0.97)
    const m = i === 0 ? blue : i === 5 ? amber : red
    const { circle, stroke, line, rect } = draw(-335.6, y, z, m)
    if (i === 0) {
      stroke(
        [
          [-2, 5],
          [3, 5],
          [7, 2],
          [7, -2],
          [3, -5],
          [-2, -5],
        ],
        0.78,
        true,
      )
      for (const j of [-3, 0, 3]) line(-5, j, -9, j, 0.61)
    } else if (i === 1) {
      rect(-7, -4.6, 14, 8)
      for (const d of [-1, 1]) {
        line(4 * d, 5, 5 * d, 5, 0.9)
        line(4 * d - 1.5, -0.4, 4 * d + 1.5, -0.4)
      }
      line(4, -2, 4, 1)
    } else if (i === 2) {
      stroke(
        [
          [-7, 0],
          [-4, 2],
          [0, 2],
          [3, 0.8],
          [8, 4],
          [9, 2],
          [4, -1],
          [2, -4],
          [-4, -4],
          [-6, -2],
        ],
        0.69,
        true,
      )
      line(-2, 2, -2, 5)
      line(-5, 5, 1, 5)
      line(9, -1, 9, -2.5, 0.86)
    } else if (i === 3 || i === 4) {
      circle(0, 0, 5.5, 0.62)
      for (const d of [-1, 1])
        stroke(
          [
            [6.4 * d, 5.1],
            [8.3 * d, 0],
            [6.4 * d, -5.1],
          ],
          0.68,
        )
      text(meter, i === 3 ? 'P' : '!', -335.36, y, z, 6.6, m)
    } else {
      stroke(
        [
          [-7, 2],
          [-4, 2],
          [-2, 4],
          [3, 4],
          [4, 2],
          [7, 2],
          [8, -3],
          [5, -3],
          [3, -5],
          [-3, -5],
          [-6, -3],
          [-7, -2],
        ],
        0.66,
        true,
      )
      line(-9, 2, -9, -2)
      line(9, 2, 9, -3)
      line(-2, 6, 3, 6)
    }
  }
  for (const s of [-1, 1]) {
    const z = Z + 65 * s
    face(meter, 'Indicator bar', green, -338.4, 935, z, 12, 4.5, 2)
    for (const d of [-1, 1])
      face(meter, 'Indicator head', green, -338.1, 935 + 3 * d, z + s * 5.5, 9, 3.8, 2).rotation.x =
        s * d * 0.8
  }
  const clear = mat('Gauge acrylic', 0x9aa9ac, 0.175, 0.08, 0.075)
  clear.side = ctx.T.FrontSide
  grid(
    meter,
    'Cluster lens',
    clear,
    64,
    30,
    (u, v) => {
      const [a, b] = roundUV(u, v, 0.042, 0.106)
      return [-322.6 + 1.3 * sin(PI * a) * sin(PI * b), 819 + 136 * b, Z + (a - 0.5) * (334 - 8 * b)]
    },
    rear,
  ).geometry.userData.mm = 1.68
}

// The shelf, glovebox and radio stack sit behind the same moulded carrier.
// Each opening has separate returns, a rear wall and a rounded leading lip.
export function finishDashboard(c, palette) {
  const {
    T,
    cubic,
    dash,
    car,
    ivory,
    box,
    cyl,
    path,
    mat,
    grid,
    seq,
    rear,
    up,
    black,
    graphite,
    seal,
    dark,
    voids,
    satin,
    coal,
    L,
    smooth,
    bump,
  } = c
  const { text, ax, face, grey, mark, red, green } = palette
  const vinyl = dash.getObjectByName('Dash pad').material
  const felt = mat('Carpet pile', 0x282c30, 0.96, 0.01)
  const rubber = mat('Mat rubber', 0x212529, 0.74, 0.02)
  const d = (n, m, x, y, z, w, h, t, r) => face(dash, n, m, x, y, z, w, h, t, r)
  const hole = (n, m, y, z, r, s) => reveal(c, dash, n, m, y, z, r, s)
  const slot = (n, x, y, z, w = 17) => d(n, seal, x, y, z, w, 3, 2, 1)
  // Shelf tapers towards the windscreen with a pressed lip around the front.
  d('Passenger shelf', felt, -417, 834, 319, 374, 111, 10, 4)
  hole('Passenger tray', vinyl, 833, 319, 16, [
    [-425, 395, 131],
    [-396, 393, 129],
    [-388, 383, 123],
    [-388, 364, 105],
    [-394, 358, 101],
    [-417, 350, 94],
  ])
  d('Passenger tray floor', dark, -390, 787, 319, 357, 7, 60, 3)
  d('Bin lip', vinyl, -362, 787, 319, 387, 26, 25, 11)
  for (let j = -3; j <= 3; j++)
    box(dash, 'Passenger shelf rib', graphite, [-386, 791, 319 + j * 43], [41, 2, 3], 0.9)
  // Glovebox liner, shadow gap, recessed catch and spring lever.
  d('Glovebox receiver', coal, -419, 685, 319, 390, 161, 44, 11)
  hole('Glovebox reveal', seal, 684, 319, 9, [
    [-417, 386, 156],
    [-393, 385, 156],
    [-391, 379, 151],
    [-394, 369, 142],
  ])
  d('Glovebox', vinyl, -402, 684, 319, 377, 147, 27, 10)
  d('Catch', seal, -387, 714, 319, 70, 36, 7, 3)
  d('Latch', graphite, -381, 716, 319, 63, 23, 8, 3)
  d('Latch tab', vinyl, -378, 712, 319, 58, 10, 10, 3)
  for (let j = -1; j <= 1; j++) d('Latch rib', black, -372.9, 712 + j * 2.6, 319, 47, 0.86, 1, 0.35)
  for (const s of [-1, 1]) {
    box(dash, 'Defroster seat', vinyl, [-533, 885, 518 * s], [106, 20, 73], 9)
    d('Lid hinge cover', graphite, -415, 607, 319 + s * 137, 57, 16, 25, 6)
    const end = box(dash, 'Dash end finisher', vinyl, [-597, 749, s * 548], [350, 260, 69], 24)
    form(end, [350, 260, 69], 24, [15, 16, 4], (p) => {
      const k = (p.y - 749) / 130
      p.x += (-602 - p.x) * (0.12 * k ** 4 + 0.12 * smooth((-k - 0.4) / 0.61))
      p.z -= s * (5 * k ** 4 + 5 * bump((p.x + 465) / 34))
    })
    for (const y of [670, 801]) {
      cyl(dash, 'Dash end plug', graphite, [-665, y, 578 * s], [-665, y, 585 * s], 8, 22, 6.6)
      cyl(dash, 'Dash end clip', vinyl, [-665, y, 585 * s], [-665, y, 586 * s], 4.6, 22)
    }
    d('Kick panel', coal, -424, 677, s * 539, 77, 107, 44, 10)
    for (let j = 0; j < 9; j++)
      for (const v of [-1, 1])
        d('Kick grille', seal, -401, 663 + v * 10, s * (524 + j * 5.1), 2.7, 16, 2, 0.9).rotation.x = 0.19
  }
  // Hide the exposed scuttle edge and toe panel using formed trim, without
  // covering the defrost louvers. The carpet turns up behind the pedal box.
  grid(
    dash,
    'Scuttle trim',
    coal,
    92,
    18,
    (u, v) => {
      const t = u * 2 - 1
      return [
        L(-831 + 94 * t * t, -742 + 58 * t * t, v),
        L(916 - 13 * t * t + 4.8 * t ** 8, 893.5 - 8 * t * t, v) - 3 * sin(PI * v),
        t * 582,
      ]
    },
    up,
  ).geometry.userData.mm = 6
  grid(
    car,
    'Floor mat toe board',
    felt,
    86,
    37,
    (u, v) => {
      const z = 1180 * (u - 0.5)
      return [
        -554 - 88 * smooth(v / 0.49) - 11 * v + 21 * bump(z / 108) + 22 * smooth((abs(z) - 488) / 95),
        278 + 383 * v,
        z,
      ]
    },
    rear,
  ).geometry.userData.mm = 7
  for (const s of [-1, 1]) {
    grid(
      car,
      'Floor mat kick trim',
      felt,
      19,
      22,
      (u, v) => {
        const x = L(-686, -554 + 18 * v, u)
        return [x, 279 + 391 * v, s * (566 - 9 * sin(PI * v) + 12 * u * u)]
      },
      [0, 0, -s],
    ).geometry.userData.mm = 5.2
    path(
      car,
      'Floor mat binding',
      rubber,
      seq(58, (t) => [-554 + 462 * t, 297, 543 * s]),
      3.9,
    )
    path(
      car,
      'Floor mat binding',
      rubber,
      seq(58, (t) => [-554 + 462 * t, 297, 99 * s]),
      3.9,
    )
    for (const x of [-550, -110])
      path(
        car,
        'Floor mat binding',
        rubber,
        seq(32, (t) => [x, 297, (99 + 444 * t) * s]),
        3.9,
      )
    for (const z of [124, 516]) {
      cyl(car, 'Floor mat ferrule', rubber, [-526, 298, s * z], [-526, 302, s * z], 8, 20)
      cyl(car, 'Floor mat pin', graphite, [-526, 302, s * z], [-526, 303.7, s * z], 4.8, 20)
    }
    box(car, 'Floor mat rear', felt, [446, 288, s * 324], [257, 10, 441], 4.6)
    for (let i = -8; i <= 8; i++)
      box(car, 'Carpet rib heel', rubber, [452, 293.8, s * 324 + i * 21], [197, 2.7, 4.8], 1.2)
  }
  box(car, 'Floor mat driver heel', rubber, [-415, 303, -346], [133, 3.8, 268], 1.8)
  for (let j = -5; j <= 5; j++)
    box(car, 'Floor mat heel groove', seal, [-415 + 10 * j, 305, -346], [4.6, 2.3, 246], 1)
  // The hinge-inner stamping and the screen return diverge above the cowl.
  // Fit a tapered interior cover to measured transverse sections, leaving
  // the moving door glass and the weatherstrip outside its edge.
  const rail = [
    [884, -781, 551, -645, 578],
    [916, -748, 548, -615, 577],
    [944, -716, 543, -588, 571],
    [993, -649, 526, -538, 564],
    [1043, -603, 505, -478, 550],
    [1093, -542, 484, -411, 532],
    [1143, -474, 466, -349, 515],
    [1193, -412, 448, -287, 498],
    [1243, -347, 427, -219, 480],
    [1275, -302, 410, -179, 459],
    [1298, -268, 404, -169, 445],
    [1321, -240, 418, -178, 444],
  ]
  const section = [1, 2, 3, 4].map((i) => rail.map((row) => [row[0], row[i]]))
  const garnish = mat('Pillar interior', 0x9ca09f, 0.69, 0.03)
  for (const sign of [-1, 1]) {
    grid(
      car,
      'Headlining pillar garnish',
      garnish,
      28,
      79,
      (u, v) => {
        const y = 884 + 437 * v
        const [x1, z1, x2, z2] = section.map((s) => cubic(s, y))
        return [
          L(x1 + 22, x2 + 11, u + 0.13 * sin(PI * u)),
          y,
          sign *
            (L(z1 - 5.8, z2 - 8, smooth((u - 0.8) / 0.2)) + 21 * (1 - smooth(u / 0.18)) - 2.6 * sin(PI * u)),
        ]
      },
      [0, 0, -sign],
    ).geometry.userData.mm = 3
  }
  // The rear electrical branch comes up from the sill and passes over the
  // arch. A separate moulded carpet return sits over the harness and the
  // lip of the wheelhouse, inside the fixed edge of each door aperture.
  const stations = [
    [772, 584, 554],
    [816, 650, 604],
    [848, 676, 631],
    [887, 706, 648],
    [915, 721, 657],
    [958, 735, 669],
    [1003, 741, 678],
    [1046, 742, 683],
    [1077, 741, 684],
  ]
  const upper = stations.map((row) => [row[0], row[1]])
  const lower = stations.map((row) => [row[0], row[2]])
  for (const sign of [-1, 1]) {
    const wing = box(car, 'Cargo trim bench channel', felt, [924.5, 670, sign * 529], [305, 68, 94], 18)
    const cover = (p) => {
      const t = (p.y - 636) / 68
      p.y = L(cubic(lower, p.x) + 1.7, cubic(upper, p.x), t)
      p.z += sign * (20 * t - 15 - 5 * smooth((p.x - 955) / 92))
    }
    form(wing, [305, 68, 94], 18, [27, 5, 9], cover)
    path(
      car,
      'Cargo trim binding',
      coal,
      seq(54, (t) => {
        const q = new T.Vector3(795 + 257 * t, 704, sign * 546)
        cover(q)
        return q.toArray()
      }),
      1.48,
    )
    const trim = box(car, 'Cargo trim quarter finisher', coal, [1055, 809, sign * 532], [48, 175, 74], 20)
    form(trim, [48, 175, 74], 20, [4, 15, 6], (p) => {
      const v = (p.y - 721.5) / 175
      p.x -= 8 * sin(PI * v)
      p.z += sign * (5 * v - 26 * sin(PI * v))
    })
  }
  // Centre register surround, deep vents and recessed storage bays.
  hole('Centre upper cubby surround', graphite, 871, 14, 6, [
    [-382, 201, 55],
    [-367, 201, 54],
    [-364, 194, 50],
    [-364, 184, 41],
    [-374, 180, 38],
  ])
  hole('Lower cubby surround', graphite, 550, 0, 7, [
    [-363, 170, 80],
    [-343, 169, 78],
    [-339, 161, 70],
    [-339, 148, 57],
    [-353, 146, 55],
  ])
  for (const s of [-1, 1]) {
    d('Lower cubby side stay', coal, -362, 496, 91 * s, 16, 44, 44, 4)
    d('Console pocket side fillet', coal, -367, 446, 95 * s, 17, 113, 40, 7)
  }
  for (let i = -3; i <= 3; i++) box(dash, 'Console pocket rib', black, [-280, 368, 22 * i], [121, 3, 4], 1.4)
  d('Console pocket rim', graphite, -343, 486, 0, 201, 11, 20, 5)
  for (const [z, y, x, w] of [
    [543, 834, -429, 66],
    [-543, 834, -429, 66],
    [65, 804, -385, 91],
    [-37, 804, -385, 91],
  ]) {
    hole('Vent bezel', black, y, z, 6, [
      [x + 19, w + 6, 75],
      [x + 33, w + 7, 75],
      [x + 35, w + 3, 71],
      [x + 35, w - 2, 65],
      [x + 30, w - 4, 63],
    ])
    for (const side of [-1, 1]) d('Vent vane carrier', graphite, x + 31, y, z + side * 24, 3.5, 61, 5, 1)
    d('Vent tab housing', grey, x + 40, y, z, 23, 8, 8, 2.8)
    for (let j = -1; j <= 1; j++) d('Vent thumb rib', black, x + 44, y + j * 1.8, z, 18, 0.8, 1.2, 0.34)
  }
  // Trim the A/C and heater controls, the switch blanks and hazard knob.
  hole('Heater bezel', grey, 877, -123, 7, [
    [-346, 57, 156],
    [-329, 57, 157],
    [-326, 53, 153],
    [-326, 46, 143],
    [-331, 43, 141],
  ])
  for (let j = 0; j < 2; j++) {
    const z = -112 - j * 20,
      y = 851 + 33 * j
    for (let k = -1; k <= 1; k++) d('Heater grip rib', black, -311.3, y + 1.85 * k, z, 13, 0.92, 1.5, 0.4)
  }
  ax(dash, 'AC pilot bezel', seal, -327, 915, -123, 4.1, 3)
  ax(dash, 'AC pilot', green, -324, 915, -123, 2.6, 1)
  for (let j = 0; j < 2; j++) {
    const y = 913 - 52 * j
    d('Column rocker seat', seal, -345, y, -519, 33, 49, 24, 5)
    d('Column rocker blank', grey, -331, y, -519, 26, 40, 10, 3).rotation.z = 0.11
    for (let i = 0; i < 3; i++) slot('Column rocker rib', -324.2, y - 12 + 3 * i, -519)
  }
  for (let i = 0; i < 2; i++) {
    const z = -456 - 46 * i
    d('Column switch recess', graphite, -377, 706, z, 41, 57, 21, 5)
    d('Column switch cap', grey, -363, 706, z, 31, 43, 10, 3)
    for (let j = 0; j < 3; j++) slot('Column switch groove', -357.5, 693 + j * 3, z)
  }
  d('Hazard socket', seal, -348, 791, -176, 42, 25, 16, 5)
  d('Hazard cap', red, -327, 791, -176, 31, 17, 6, 2.5)
  const hazard = [
    [5.8, 0],
    [-4.3, -6.6],
    [-4.3, 6.6],
  ]
  for (let k = 0; k < 3; k++) {
    const [a, b] = hazard[k],
      [x, z] = hazard[(k + 1) % 3]
    cyl(dash, 'Hazard symbol', mark, [-323.6, 791 + a, -176 + b], [-323.6, 791 + x, -176 + z], 0.87, 10)
  }
  // The manual's blank DIN plate has an inset centre, two end stampings
  // and screw recesses. Keep the unmodified, factory radio-delete format.
  hole('Radio delete trim', black, 709, 14, 4, [
    [-365, 195, 63],
    [-351, 195, 63],
    [-349, 190, 59],
    [-349, 179, 49],
    [-354, 178, 47],
  ])
  for (const s of [-1, 1]) {
    const z = 14 + 80 * s
    d('Radio side pressing', seal, -352.5, 709, z, 17, 40, 4, 1.9)
    ax(dash, 'Radio screw washer', black, -351, 709, z, 5, 3)
    ax(dash, 'Radio screw', satin, -349, 709, z, 3.4, 2)
    for (const d of [-1, 1])
      face(dash, 'Radio screw slot', voids, -346.9, 709, z, 5.3, 0.8, 0.4, 0.15).rotation.x = d * 0.76
  }
  for (let j = -1; j <= 1; j++) d('Ashtray thumb rib', graphite, -346.4, 648 + 2 * j, 43, 77, 1.1, 2, 0.51)
  ax(dash, '12 V collar', graphite, -347, 648, -52, 16.3, 4)
  ax(dash, '12 V push head', black, -344, 648, -52, 14.2, 4)
  text(dash, '12V', -339.5, 648, -52, 5.1, ivory)
}

export function finishControls(c) {
  const {
    car,
    dash,
    graphite,
    black,
    satin,
    seal,
    ivory,
    coal,
    dark,
    steel,
    box,
    path,
    seq,
    cyl,
    grid,
    mat,
  } = c
  const grip = mat('Pedal rubber', 0x25292d, 0.72, 0.02)
  // Concentric barrels and moulded switch graphics. Marks follow the
  // curved grip in its own local frame, including the two angled shoulders.
  for (const s of [-1, 1]) {
    const pt = (t, a = 0, r = 0) => {
      const x = r * cos(a),
        y = r * sin(a)
      return [-244 + 13 * t + x, 813 + 9 * t + y, -337 + s * (143 + 73 * t - (13 * x + 9 * y) / 73)]
    }
    const rod = (n, m, t0, t1, r0, r1 = r0) => cyl(car, n, m, pt(t0), pt(t1), r0, 30, r1)
    cyl(car, 'Switch stalk', graphite, [-277, 762, -337 + s * 38], pt(0.081), 10.7, 30, 8.1)
    cyl(car, 'Stalk boot', seal, [-277, 762, -337 + s * 38], [-265, 780, -337 + s * 80], 20.5, 30, 12)
    rod('Stalk shoulder', black, 0, 0.067, 10, 15)
    rod('Stalk barrel', black, 0.067, 0.66, 15, 16.5)
    rod('Stalk selector', graphite, 0.66, 0.704, 15.5, 15.3)
    rod('Stalk click ring', black, 0.704, 0.955, 16.7, 16.7)
    rod('Stalk end', black, 0.955, 1, 16.7, 13.6)
    rod('Stalk collar', seal, 0.063, 0.084, 15.3)
    for (let i = 0; i < 4; i++) rod('Stalk ring knurl', coal, 0.73 + 0.06 * i, 0.759 + 0.06 * i, 16.97)
    const mark = (points, loop = false) =>
      path(
        car,
        'Stalk marking',
        ivory,
        points.map(([t, a]) => pt(t, a, 15 + 2.5 * (t - 0.067) + 0.16)),
        0.54,
        loop,
        points.length > 2,
      )
    for (let i = -1; i <= 1; i++)
      mark([
        [0.53, 0.4 + i * 0.33],
        [0.607, 0.4 + i * 0.33],
      ])
    path(car, 'Stalk selector index', ivory, [pt(0.72, 0.44, 17.1), pt(0.86, 0.44, 17.1)], 0.65)
    if (s > 0) {
      mark([
        [0.15, 0.66],
        [0.235, 0.83],
        [0.32, 0.89],
        [0.412, 0.81],
        [0.464, 0.66],
      ])
      mark([
        [0.15, 0.66],
        [0.305, 0.07],
        [0.464, 0.66],
      ])
      mark([
        [0.305, 0.07],
        [0.37, 0.69],
      ])
    } else {
      mark(
        [
          [0.282, 0.8],
          [0.206, 0.8],
          [0.15, 0.44],
          [0.194, 0.14],
          [0.282, 0.11],
        ],
        true,
      )
      for (let j = 0; j < 3; j++)
        mark([
          [0.33, 0.17 + 0.24 * j],
          [0.439, 0.05 + 0.24 * j],
        ])
    }
  }
  // Steel pedal boxes with a torsion return, rounded backing plates and
  // moulded pads. The throttle has a narrow ribbed tread of its own.
  for (let i = 0; i < 3; i++) {
    const z = -215 - 123 * i,
      throttle = i === 2
    const x = throttle ? -509 : -478,
      y = throttle ? 392 : 405,
      alpha = throttle ? 0.43 : 0.32
    const width = throttle ? 43 : 74,
      length = throttle ? 105 : 61
    const pad = (n, m, dx, dy, dz, t, h, w, r) => {
      const p = [x + dx * cos(alpha) - dy * sin(alpha), y + dx * sin(alpha) + dy * cos(alpha), z + dz]
      const o = box(car, n, m, p, [t, h, w], r)
      o.rotation.z = alpha
      return o
    }
    const pivot = [-592, 609, z]
    box(car, 'Pedal mount', dark, [-601, 634, z], [59, 77, 45], 6)
    cyl(car, 'Pedal pivot', satin, [-592, 609, z - 29], [-592, 609, z + 29], 12, 22)
    for (const s of [-1, 1])
      cyl(car, 'Pedal lock nut', steel, [-592, 609, z + s * 29], [-592, 609, z + s * 34], 8, 6)
    path(
      car,
      'Pedal return spring',
      graphite,
      seq(64, (t) => [-592 + 15 * sin(turn * t * 4), 609 + 15 * cos(turn * t * 4), z - 24 + 13 * t]),
      1.37,
    )
    path(
      car,
      'Pedal arm',
      dark,
      [pivot, [-585, 561, z], [-558, 492, z + 7], [x - 18, y + 11, z], [x - 7, y, z]],
      8.6,
      false,
      true,
    )
    pad('Pedal backing plate', graphite, -9, 0, 0, 8, length - 5, width - 5, 3)
    pad(['Clutch', 'Brake', 'Throttle'][i], grip, 0, 0, 0, 15, length, width, 7)
    if (throttle) {
      for (let j = -2; j <= 2; j++) pad('Pedal grip', seal, 8.9, 0, j * 6.5, 3.3, 91, 3.6, 1.45)
    } else {
      for (let j = -2; j <= 2; j++)
        for (const s of [-1, 1]) {
          const o = pad('Pedal grip', seal, 8.7, 9.7 * j, 16.1 * s, 3.4, 3.6, 31.7, 1.5)
          o.rotateX(s * 0.09)
        }
    }
  }
  // The outlet grille closes the lower heater ducts against the floor trim.
  for (const s of [-1, 1]) {
    const z = s * 140
    box(dash, 'Heater outlet', black, [-494, 563, z], [61, 55, 62], 17)
    box(dash, 'Heater outlet opening', seal, [-464, 559, z], [8, 34, 48], 3)
    for (let j = -1; j <= 1; j++)
      box(dash, 'Heater outlet fin', coal, [-458, 558 + j * 8, z], [10, 2.7, 46], 1.2).rotation.z = -0.43
  }
  // Longitudinal console cover, handbrake hinge gaiter and folded cuff.
  box(car, 'Centre tunnel trim', graphite, [139, 319, 0], [797, 83, 166], 32)
  box(car, 'Handbrake gaiter seat', seal, [241, 360, 0], [213, 16, 108], 7.8)
  grid(
    car,
    'Handbrake gaiter',
    grip,
    52,
    30,
    (u, v) => {
      const theta = turn * u,
        j = 1 + 0.068 * cos(6 * PI * v)
      return [
        241 - 52 * v + (96 - 74 * v) * cos(theta) * j,
        364 + 22 * v - 8 * v * cos(theta),
        (47 - 26 * v) * sin(theta) * j,
      ]
    },
    [-1, 0, 0],
  ).geometry.userData.mm = 1.6
  cyl(car, 'Handbrake ferrule', seal, [200, 380, 0], [195, 382, 0], 21.6, 28)
  for (let i = 0; i < 3; i++)
    cyl(
      car,
      'Gear knob cuff',
      seal,
      [-72 + i * 0.59, 554 + i * 4.5, 0],
      [-71.7 + i * 0.59, 556.3 + i * 4.5, 0],
      14.3 + i * 0.98,
      32,
    )
  cyl(car, 'Shifter collar', graphite, [-87, 445, 0], [-86.6, 449, 0], 12.3, 28, 10.7)
  path(
    car,
    'Gaiter plate lip',
    coal,
    seq(72, (t) => {
      const a = turn * t
      const s = (n) => Math.sign(n) * abs(n) ** 0.37
      return [-97 + 76 * s(cos(a)), 371.1, 64.6 * s(sin(a))]
    }).slice(1),
    1.46,
    true,
  )
}

// Convert the seam guide tube to a single mesh of short, closed stitches.
// All eight vertices of each ring are carried into the pair of end caps.
function sew(T, o, spacing) {
  const src = o.geometry
  const { tubularSegments: rows, radialSegments: n } = src.parameters
  const pos = src.attributes.position
  const v = new T.Vector3(),
    mid = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3()
  const centres = []
  for (let j = 0; j <= rows; j++) {
    mid.set(0, 0, 0)
    for (let k = 0; k < n; k++) mid.add(v.fromBufferAttribute(pos, j * (n + 1) + k))
    centres.push(mid.clone().multiplyScalar(1 / n))
  }
  let length = 0
  for (let j = 1; j <= rows; j++) length += centres[j].distanceTo(centres[j - 1])
  const count = Math.max(2, Math.round(length / spacing)),
    points = [],
    uv = [],
    index = []
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d)
  for (let j = 0; j < count; j++) {
    const base = points.length / 3
    for (const [phase, r] of [
      [0.13, 0.69],
      [0.5, 1],
      [0.87, 0.69],
    ]) {
      const row = ((j + phase) * rows) / count,
        i = Math.floor(row),
        h = row - i
      mid.copy(centres[i]).lerp(centres[i + 1], h)
      for (let k = 0; k < n; k++) {
        a.fromBufferAttribute(pos, i * (n + 1) + k)
        b.fromBufferAttribute(pos, (i + 1) * (n + 1) + k)
        v.copy(mid).lerp(a.lerp(b, h), r)
        points.push(v.x, v.y, v.z)
        uv.push(row / rows, k / n)
      }
    }
    for (let k = 0; k < n; k++)
      for (let h = 0; h < 2; h++) {
        const a = base + h * n + k,
          b = base + h * n + ((k + 1) % n)
        quad(a, a + n, b + n, b)
      }
    const end = base + 2 * n
    for (let k = 1; k < n - 1; k += 2) {
      quad(base, base + k, base + k + 1, base + k + 2)
      quad(end, end + k + 2, end + k + 1, end + k)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.userData.quad = true
  g.computeVertexNormals()
  o.geometry = g
  src.dispose()
}

// Upholstery follows one foam profile per row, including the woven panels,
// welts and stitches. Changing the bolster curve moves the stitching too.
export function upholster(c) {
  const { car, T, grid, path, mat, box, cubic, bump, smooth, L, cloth, coal, seal, black, front } = c
  const seam = mat('Velour welt', 0x383e47, 0.93, 0.01)
  const felt = mat('Velour carpet', 0x282c30, 0.95, 0.01)
  const find = (name) => car.children.filter((o) => o.name === name)
  const p = new T.Vector3()
  const warp = (o, fn) => {
    const g = o.geometry
    const { position: a, normal: n } = g.attributes
    const q = new T.Vector3(),
      t = new T.Vector3(),
      v = new T.Vector3()
    const a1 = new T.Vector3(),
      b1 = new T.Vector3()
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).add(o.position)
      q.fromBufferAttribute(n, i)
      t.set(0, 1, 0)
      if (abs(q.y) > 0.8) t.set(1, 0, 0)
      t.cross(q).normalize().multiplyScalar(0.013)
      v.crossVectors(q, t)
      fn(a1.copy(p).add(t))
      fn(b1.copy(p).add(v))
      fn(p)
      q.crossVectors(a1.sub(p), b1.sub(p)).normalize()
      n.setXYZ(i, q.x, q.y, q.z)
      p.sub(o.position)
      a.setXYZ(i, p.x, p.y, p.z)
    }
  }

  // An actual rounded, closed seam traces the transition from face to
  // boxing. Trace the same fillet radius as the foam, in its local frame.
  function perimeter(o, name, back, dims, r, deform, m, depth, gauge) {
    o.updateMatrix()
    const angle = Math.atan(depth)
    const change = r * sin(angle)
    const l = dims[back ? 1 : 0] / 2 - r,
      w = dims[2] / 2 - r
    const side = dims[back ? 0 : 1] / 2 - r + r * cos(angle)
    const pts = []
    for (let k = 0; k < 4; k++) {
      const push = (a, b) => {
        const q = back ? new T.Vector3(-side, a, b) : new T.Vector3(a, side, b)
        q.applyMatrix4(o.matrix)
        deform(q)
        pts.push(q.toArray())
      }
      const s = k < 2 ? 1 : -1,
        d = k === 0 || k === 3 ? 1 : -1
      const angle = (k * PI) / 2
      for (let j = 0; j < 8; j++) {
        const a = angle + (j * PI) / 16
        push(s * l + change * sin(a), d * w + change * cos(a))
      }
      const count = Math.ceil((k % 2 ? l : w) / 4.5)
      for (let j = 0; j < count; j++) {
        const t = 1 - (2 * j) / count
        push(k % 2 ? s * l * t : s * (l + change), k % 2 ? d * (w + change) : d * w * t)
      }
    }
    path(car, name, m, pts, gauge, true)
  }

  function frontForm(b, s, p) {
    const t = abs(p.z - s * 310)
    const roll = 0.5 + 0.5 * cos(PI * min(1, abs(t - 180) / 85))
    if (b) {
      const frontX = 304 - 73 / cos(0.18) + Math.tan(0.18) * (p.y - 758)
      const face = 1 - smooth((p.x - frontX - 45) / 77)
      const edge = smooth((p.y - 468) / 118) * smooth((1057 - p.y) / 145)
      const lumbar = 7 * bump((p.y - 644) / 101) - 4 * bump((p.y - 822) / 89)
      const shoulder = smooth((p.y - 847) / 212)
      p.x -= face * edge * (roll * (39 - 8 * shoulder) + lumbar - 5)
      p.z = s * 310 + (p.z - s * 310) * (1 - 0.095 * shoulder - 0.026 * bump((p.y - 659) / 132))
    } else {
      const face = smooth((p.y - 399) / 84)
      const edge = smooth((p.x + 149) / 116) * smooth((340 - p.x) / 108)
      const dish = 11 * bump((p.x - 111) / 154)
      p.y += edge * face * (roll * 27 - dish + 3.7 * bump((p.x + 46) / 78))
      p.z = s * 310 + (p.z - s * 310) * (1 - 0.042 * smooth((-p.x - 24) / 143))
    }
  }

  const benchProfile = [
    [573, 382.5, 543.5],
    [613, 382.5, 543.5],
    [670, 407, 544],
    [713, 441, 553],
    [750, 510, 570],
    [785, 571, 612],
    [827, 613, 653],
    [875, 642, 675],
    [934, 661, 692],
    [997, 677, 704],
    [1057, 681, 710],
  ]
  const underside = benchProfile.map((r) => [r[0], r[1]]),
    crown = benchProfile.map((r) => [r[0], r[2]])
  function benchFoam(p) {
    const side = smooth((abs(p.z) - 311) / 99)
    const low = cubic(underside, p.x),
      top = cubic(crown, p.x)
    const relief = L(low, top, (p.y - 382.5) / 161)
    p.y = L(p.y, relief, side)
    p.z *= 1 - 0.037 * smooth((p.x - 656) / 319)
    // Leave a passage for the filler above the beam. Ease only the lower foam.
    const channel = smooth((p.x - 966) / 64) * smooth((p.z - 221) / 37) * (1 - smooth((p.z - 306) / 40))
    p.y += 0.325 * Math.max(0, 540 - p.y) * channel
  }
  function headFoam(p, s) {
    const edge = abs(p.z - s * 310) / 135
    p.x -= 5.8 * (1 - edge * edge) * bump((p.y - 1136) / 66)
    p.z = s * 310 + (p.z - s * 310) * (1 - 0.092 * smooth((p.y - 1122) / 95))
  }

  // Shape the original named solids instead of leaving separate rolls
  // intersecting the cushions. Keep the original pivots and runner positions.
  for (const name of ['Backrest', 'Cushion', 'Headrest', 'Rear bench']) {
    for (const o of find(name)) {
      const s = Math.sign(o.position.z)
      const head = name === 'Headrest',
        back = name === 'Backrest',
        bench = name === 'Rear bench'
      if (bench) o.scale.set(1, 1, 1)
      if (head) o.position.y = 1138
      const shape = head ? (p) => headFoam(p, s) : bench ? benchFoam : (p) => frontForm(back, s, p)
      const dims = head
        ? [129, 154, 269]
        : bench
          ? [484, 161, 1046]
          : back
            ? [146, 605, 483]
            : [496, 145, 484]
      const r = head ? 52 : bench ? 63 : back ? 67 : 66
      const steps = head ? [4, 8, 14] : bench ? [42, 4, 96] : back ? [3, 32, 33] : [32, 3, 33]
      form(o, dims, r, steps, shape, 8)
      const n = head ? 'Headrest' : back ? 'Side bolster' : bench ? 'Rear bench' : 'Outer bolster'
      perimeter(o, n + ' piping', head || back, dims, r, shape, seam, 0.75, 1.63)
      if (!bench) perimeter(o, n + ' seam', head || back, dims, r, shape, cloth, 0.625, 0.71)
    }
  }

  // Rear lap-belt receivers nest in the cushion/backrest joint. The
  // webbing, slot and release key stay with the bench assembly.
  const scarlet = car.getObjectByName('Release key').material
  for (const sign of [-1, 1]) {
    const z = sign * 37
    box(car, 'Rear bench buckle web', seal, [938, 530, z], [20, 59, 28], 6).rotation.z = 0.36
    box(car, 'Rear bench buckle', black, [927, 562, z], [44, 47, 35], 9).rotation.z = 0.36
    box(car, 'Rear bench release key', scarlet, [913, 582, z], [22, 8, 26], 3).rotation.z = 0.36
    box(car, 'Rear bench buckle slot', seal, [928, 587, z], [6, 5, 24], 2).rotation.z = 0.36
    box(car, 'Rear bench release rib', coal, [912, 586.1, z], [2, 1.3, 20], 0.55).rotation.z = 0.36
    const wing = box(car, 'Rear bench shoulder return', cloth, [1043, 725, sign * 411], [62, 76, 188], 18)
    form(wing, [62, 76, 188], 18, [6, 9, 34], (p) => {
      p.y -= 107 * (1 - smooth((abs(p.z) - 344) / 48))
      p.x += 2.5 * bump((p.z - sign * 425) / 47)
    })
  }
  // Lower the puff of the woven inserts so the welt sits within the
  // bolster. The easing of the rear panels follows the backrest tooling.
  for (const o of car.children.slice()) {
    if (
      !/^(Rear bench |Seat )(back insert|cushion insert|woven stripe|tucked seam|bolster welt|welt stitching)$/.test(
        o.name,
      )
    )
      continue
    const a = o.geometry.attributes.position
    const bench = o.name.startsWith('Rear bench ')
    let top = 0
    for (let i = 0; i < a.count; i += 7) top = max(top, a.getY(i))
    const back = top > (bench ? 575 : 558)
    let right = 0
    for (let i = 0; i < a.count; i += 9) right += a.getZ(i)
    const s = Math.sign(right)
    warp(o, (p) => {
      if (back) {
        const reference = bench
          ? 1068 - 79.5 / cos(0.19) + Math.tan(0.19) * (p.y - 739)
          : 304 - 73 / cos(0.18) + Math.tan(0.18) * (p.y - 758)
        p.x = L(reference, p.x, bench ? 0.65 : 0.53)
        if (bench) {
          // Re-cut the full-height insert on the newly tapered shoulder.
          // Keep the woven stripes vertical as the lower edge narrows.
          const y0 = 550 + 102 * smooth((abs(p.z) - 295) / 80)
          const y = 550 + (399 * (p.y - y0)) / (949 - y0)
          const limit = { y, z: 464 }
          easeBackrest(limit)
          p.x += Math.tan(0.19) * (y - p.y)
          p.z = Math.sign(p.z) * min(limit.z, abs(p.z) * (0.691 + 0.246 * smooth((y - 612) / 331)))
          p.y = y
        } else frontForm(true, s, p)
      } else {
        const radius = bench ? 63 : 66,
          dx = max(0, (bench ? 636 : -84) - p.x)
        const reference =
          (bench ? 543.5 : 444 + 72.5 / cos(0.07) - Math.tan(0.07) * (p.x - 98)) -
          radius +
          sqrt(max(0, radius * radius - dx * dx))
        p.y = L(reference, p.y, bench ? 0.75 : 0.62)
        if (bench) benchFoam(p)
        else frontForm(false, s, p)
      }
    })
    if (o.name.endsWith('welt stitching')) sew(T, o, 6.1)
  }
  grid(
    car,
    'Rear bench riser carpet',
    felt,
    72,
    22,
    (u, v) => {
      const z = 1128 * (u - 0.5),
        side = smooth((abs(z) - 353) / 153)
      return [558 + 49 * v * v + 13 * side * v, 274 + 166 * v - 23 * side, z]
    },
    front,
  ).geometry.userData.mm = 6
  for (const o of find('Seat pouch seam')) sew(T, o, 6.4)
}

// These pieces are fitted before the roof taper, so the two visor clips,
// support rods and grab handles follow the same shoulders as the lining.
export function overhead(c) {
  const { car, box, cyl, mat, path, seq, coal, graphite, satin, black } = c
  const lining = car.getObjectByName('Headlining').material
  const edge = mat('Headlining edge', 0x9c9991, 0.79, 0.02)
  const pearl = mat('Dome opal', 0xe2dfd5, 0.42, 0.05)
  const rib = mat('Dome moulded ridge', 0xcac7be, 0.27, 0.08)
  const mounting = (n, x, y, z) => {
    cyl(car, n + ' washer', edge, [x, y + 1, z], [x, y - 1, z], 5.6, 18)
    cyl(car, n + ' screw', satin, [x, y, z], [x, y - 1.9, z], 3.4, 18)
    for (const a of [-1, 1])
      box(car, n + ' cross', coal, [x, y - 2, z], [5.5, 0.4, 0.94], 0.15).rotation.y = a * 0.78
  }

  // Keep the reflective member and its UV footprint free for the live
  // rear-view feed. The rubber lip, pivot socket and tab stay outside it.
  reveal(
    c,
    car,
    'Interior mirror lip',
    graphite,
    1231,
    0,
    8,
    [
      [-207, 222, 63],
      [-196, 222, 63],
      [-193.2, 220, 61],
      [-193, 212, 54],
      [-196.7, 208, 51],
    ],
    0.025,
    1,
  )
  box(car, 'Mirror mounting shoe', coal, [-211, 1343, 0], [70, 22, 83], 10).rotation.z = 0.22
  for (const s of [-1, 1]) mounting('Mirror mount', -211, 1331.5, s * 27)
  cyl(car, 'Mirror collar', black, [-216, 1337, 0], [-217, 1322, 0], 20, 28, 15)
  cyl(car, 'Mirror pivot', coal, [-222, 1275, 0], [-224, 1250, 0], 13, 30, 19)
  box(car, 'Interior mirror switch', black, [-207, 1193, 0], [21, 10, 31], 4).rotation.z = 0.37
  for (const x of [-212, -208, -204])
    box(
      car,
      'Interior mirror switch rib',
      graphite,
      [x, 1187 + (x + 208) * 0.36, 0],
      [1.8, 2, 24],
      0.86,
    ).rotation.z = 0.37

  const dome = car.getObjectByName('Dome light')
  dome.material = edge
  box(car, 'Dome light flange', edge, [82, 1364, 0], [93, 18, 177], 8)
  box(car, 'Dome light seal', coal, [82, 1356, 7], [69, 6, 124], 2.8)
  box(car, 'Dome light diffuser', pearl, [82, 1353, 7], [63, 8, 117], 3.6)
  for (let i = -10; i <= 10; i++)
    box(car, 'Dome light prism', rib, [82, 1349.3, 7 + 5 * i], [54, 1.8, 2], 0.8)
  box(car, 'Dome light switch slide', graphite, [82, 1353, -65], [43, 6, 14], 2.5)
  box(car, 'Dome light switch', lining, [82, 1349, -65], [14, 8, 12], 3)
  for (let i = -1; i <= 1; i++) box(car, 'Dome light grip', edge, [82 + 3 * i, 1345, -65], [1.4, 1.8, 9], 0.6)
  for (const s of [-1, 1]) {
    const visor = car.children.find((o) => o.name === 'Sun visor' && o.position.z * s > 0)
    visor.updateMatrix()
    const seam = seq(96, (t) => {
      const a = 2 * PI * t
      const rect = (n) => Math.sign(n) * abs(n) ** 0.18
      const q = new c.T.Vector3(15.18, 70 * rect(sin(a)), 179 * rect(cos(a)))
      return q.applyMatrix4(visor.matrix).toArray()
    })
    path(car, 'Sun visor piping', edge, seam.slice(1), 0.97, true)
    box(car, 'Sun visor hinge', lining, [-205, 1313, s * 453], [43, 37, 43], 10)
    box(car, 'Sun visor clip', lining, [-205, 1316, s * 92], [22, 33, 17], 6)
    cyl(car, 'Sun visor shaft', edge, [-205, 1308, s * 88], [-205, 1308, s * 119], 5.6, 22)
    cyl(car, 'Sun visor clip end', lining, [-205, 1308, s * 86], [-205, 1308, s * 91], 7.6, 22)
    mounting('Sun visor hinge', -205, 1294, s * 453)
    for (const x of [33, 191, 689, 847]) {
      box(car, 'Assist grip mount', lining, [x, 1304, s * 484], [44, 34, 35], 13)
      cyl(car, 'Assist grip rosette', edge, [x, 1304, s * 474], [x, 1304, s * 465], 10, 24)
      cyl(car, 'Assist grip plug', lining, [x, 1304, s * 468], [x, 1304, s * 463], 8, 24)
    }
  }
}
