import { turned } from './wheel-finish.mjs'
import { renderPoint } from './datums.mjs'
// Body coordinates, mm. Mounts and sections are inferred from the available
// package volume, not factory repair dimensions or a validated crash model.
export function buildChassis(ctx) {
  const {
    T,
    mat,
    box,
    cyl,
    path,
    grid,
    group,
    seq,
    V,
    mix,
    smooth,
    steel,
    satin,
    seal,
    black,
    chrome,
    paint,
    F,
    R,
  } = ctx
  const { cos, sin, PI, abs, sign } = Math
  const [armX, armY] = renderPoint('D'),
    armOffset = armX - F
  const tau = 2 * PI
  const primer = mat('E-coat', 0x525c5d, 0.47, 0.42)
  const forged = mat('Forged arms', 0x353c42, 0.43, 0.61)
  const rubber = mat('Gaiter rubber', 0x17191b, 0.67)
  const wire = mat('Spring steel', 0x49505a, 0.28, 0.62)
  const zinc = mat('Passivated steel', 0xad9863, 0.34, 0.66)
  const base = group('Structure • centre floor')
  const frame = group('Suspension • crossmembers')
  const bolt = (g, p, d, r = 7) => {
    const tip = (l) => V(p).addScaledVector(V(d), l).toArray()
    cyl(g, 'Load washer', satin, tip(-1), tip(2), r * 1.35, 18)
    cyl(g, 'Hex flange bolt', zinc, tip(2), tip(7), r, 6)
  }
  // A continuous hollow section, rolled corners and embossing at the ends.
  function channel(g, name, at, ry, rz, n, beads = false) {
    const wall = grid(
      g,
      name,
      primer,
      32,
      n,
      (u, t) => {
        const [x, y, z] = at(t),
          v = u === 1 ? 0 : 32 * u,
          k = Math.min(3, Math.floor(v / 8)),
          f = (v - 8 * k) / 8
        // Four arcs joined by straight flanks, counterclockwise in section.
        const phi = (k * PI) / 2,
          a = phi + (Math.min(1, (f * 8) / 7) * PI) / 2
        const rib = beads ? 5.4 * Math.pow(0.5 - 0.5 * cos(t * tau * 4), 4) : 0
        const r = 8,
          yy = ry - r - rib,
          zz = rz - r - rib
        const aa = phi + PI / 4
        return [x, y + sign(cos(aa)) * yy + r * cos(a), z + sign(sin(aa)) * zz + r * sin(a)]
      },
      [0, -1, 0],
    )
    wall.geometry.userData.mm = beads ? 1.65 : 2
  }
  for (const s of [1, -1]) {
    const side = s > 0 ? 'L' : 'R'
    channel(base, 'Floor longitudinal', (t) => [-715 + 1430 * t, 218, s * 281], 30, 36, 28)
    for (const h of [-1, 1]) {
      const g = group('Structure • ' + (h < 0 ? 'front ' : 'rear ') + side)
      channel(
        g,
        'Rail kick-up',
        (t) => [h * (715 + 394 * t), 218 + 249 * smooth(t), s * (281 + 75 * smooth(t))],
        38,
        35,
        45,
      )
      channel(g, 'Crush box', (t) => [h * (1109 + 261.5 * t), 467, s * 356], 37, 34, 96, true)
      for (const x of [1109, 1366]) {
        box(g, 'End flange', primer, [x * h, 467, s * 356], [9, 104, 101], 4)
        for (const a of [-1, 1])
          for (const b of [-1, 1]) bolt(g, [(x - 4) * h, 467 + 42 * a, s * 356 + b * 40], [-h, 0, 0], 6)
      }
      // Closing flanges and seam welds following the ramp under the footwell.
      for (const a of [1, -1]) {
        const outer = (t) => [h * (715 + 394 * t), 218 + 249 * smooth(t), s * (281 + 75 * smooth(t)) + a * 40]
        path(g, 'Pinch flange', primer, seq(22, outer), 4.8)
        for (let j = 1; j < 8; j++) {
          const [x, y, z] = outer(j / 8)
          cyl(g, 'Spot weld', satin, [x, y, z + 3 * a], [x, y, z + 5 * a], 3.7, 10)
        }
      }
      const z = 356 * s
      box(g, 'Lower tie plate', primer, [h * 1092, 336, z], [66, 214, 21], 8)
      box(g, 'Tie foot', satin, [h * 1092, 238, z], [94, 11, 69], 4)
      for (let a of [-1, 1]) bolt(g, [h * 1092 + 34 * a, 233, z], [0, -1, 0])
    }
    box(base, 'Inner sill beam', primer, [0, 238, s * 611], [1478, 62, 69], 11)
    box(base, 'Welded sill seam', primer, [0, 204, s * 638], [1472, 18, 3], 1)
    for (let x of [-688, -326, 297, 682]) {
      box(base, 'Outrigger', primer, [x, 227, s * 444], [58, 49, 310], 7)
      for (let z of [330, 555]) bolt(base, [x, 202, z * s], [0, -1, 0])
    }
  }
  for (let x of [-690, 294, 683]) box(base, 'Floor cross rail', primer, [x, 223, 0], [58, 52, 560], 7)
  // Preserve half-shaft and rear beam sweep space under the cross ties.
  box(base, 'Rear deck reinforcement', primer, [1092, 454, 0], [66, 46, 746], 8)
  for (let x of [-1290, armX, 707])
    box(frame, 'Suspension crossmember', forged, [x, 218, 0], [68, 49, 554], 9)
  cyl(frame, 'Rack housing', satin, [-987, 294, -245], [-987, 294, 245], 23)
  for (const s of [1, -1]) {
    // Bridge the inboard pivots, with a pair of rubber rack mounts. The rails
    // hold the rack and suspension subframe at their lower mounting plane.
    box(frame, 'Front cradle side', forged, [-1106, 223, s * 242], [412, 45, 42], 8)
    box(frame, 'Stabilizer bracket plate', satin, [-1290, 245, s * 255], [102, 10, 67], 4)
    box(frame, 'Rear control arm bracket', satin, [armX, 245, s * 255], [102, 10, 67], 4)
    for (let x of [-1290, armX]) {
      for (let h of [-1, 1]) bolt(frame, [x + h * 39, 250, s * 255], [0, 1, 0], 7)
    }
    box(frame, 'Rack pedestal', forged, [-987, 262, 220 * s], [63, 52, 46], 6)
    cyl(frame, 'Rack insulator', rubber, [-987, 294, s * 192], [-987, 294, s * 229], 28)
    cyl(frame, 'Rack retainer', satin, [-987, 294, s * 198], [-987, 294, s * 216], 30)
    for (let x of [1058, 1190]) {
      const z = s * (x === 1058 ? 448 : 379)
      box(frame, 'Rear upper mounting plate', primer, [x, 513, z], [111, 9, x === 1058 ? 132 : 84], 4)
      for (let h of [-1, 1]) bolt(frame, [x + h * 42, 508, z], [0, -1, 0])
    }
    box(frame, 'Upper damper brace', primer, [1190, 493, 365 * s], [98, 36, 74], 6)
    box(frame, 'Spring perch cross tie', primer, [1058, 514, 390 * s], [108, 16, 152], 7)
    box(frame, 'Spring perch web', primer, [1058, 486, 382 * s], [48, 56, 12], 5)
    box(frame, 'Rear pickup stay', forged, [729, 246, s * 337], [94, 16, 208], 6)
    box(frame, 'Trailing arm clevis', primer, [754, 243, s * 414], [88, 11, 96], 4)
    for (let h of [-1, 1]) bolt(frame, [754 + h * 29, 248, s * 414], [0, 1, 0], 7)
  }
  // A ribbed engine splash guard dips below the sump and the shaft line.
  grid(
    base,
    'Sump shield',
    black,
    70,
    44,
    (u, v) => {
      const x = -1378 + 431 * u
      const z = (2 * v - 1) * (209 + 22 * Math.sin(Math.PI * u))
      return [x, 196 + 34 * (2 * u - 1) ** 6 + 18 * (2 * v - 1) ** 10 + 3 * cos(z * 0.114), z]
    },
    [0, -1, 0],
  ).geometry.userData.mm = 2.5
  // Two-point bindings. Each endpoint is anchored to a body or hub.
  // Sleeves stay rigid while the spring changes pitch with hub travel.
  function link(name, a, b, i = -1, j = -1, anchor = '') {
    const g = group('Suspension • ' + name)
    g.userData.link = { a, b, i, j, anchor }
    return g
  }
  function sleeve(g, a, b, name, m, r, t, u, r2 = r) {
    return cyl(g, name, m, mix(a, b, t), mix(a, b, u), r, 28, r2)
  }
  // Revolve an annular steel or elastomer section along an existing link.
  // The axial coordinate is a fraction of the link's unloaded length.
  function journal(g, a, b, name, m, section, n = 32) {
    const axis = V(b).sub(V(a))
    const x = V(abs(axis.z / axis.length()) > 0.92 ? [0, 1, 0] : [0, 0, 1])
      .cross(axis)
      .normalize()
    const z = axis.clone().cross(x).normalize()
    const at = (t, r, h) =>
      V(a)
        .addScaledVector(axis, h)
        .addScaledVector(x, r * cos(t))
        .addScaledVector(z, r * sin(t))
        .toArray()
    return ctx.add(g, name, turned(section, n, at), m)
  }
  function boot(g, a, b, t, u, r, n) {
    const section = [
      [r * 0.714, t],
      [r * 0.818, t],
    ]
    for (let k = 0; k < n; k++) {
      const at = (f) => t + ((u - t) * (k + f)) / n
      section.push(
        [0.804 * r, at(0.12)],
        [0.971 * r, at(0.37)],
        [r, at(0.48)],
        [0.971 * r, at(0.6)],
        [0.796 * r, at(0.91)],
      )
    }
    section.push([r * 0.802, u], [r * 0.714, u])
    journal(g, a, b, 'Bellows outer', rubber, section, 22)
  }
  function spring(g, a, b, lo, hi, r, turns, taper = 0.46) {
    const axis = V(b).sub(V(a)).normalize(),
      x = V([0, 0, 1]).cross(axis).normalize(),
      z = x.clone().cross(axis)
    path(
      g,
      'Helical spring',
      wire,
      seq(Math.round(turns * 40), (t) => {
        const angle = turns * t * tau
        // Ease the end turns onto the seats, keeping a progressive pitch.
        const up = t - (taper * sin(t * tau)) / tau
        const travel = t < 0.5 ? up * smooth(t / 0.033) : 1 - (1 - up) * smooth((1 - t) / 0.033)
        const radius = r * (1 - 0.075 * Math.pow(Math.abs(2 * t - 1), 8))
        return V(mix(a, b, lo + (hi - lo) * travel))
          .addScaledVector(x, radius * cos(angle))
          .addScaledVector(z, radius * sin(angle))
          .toArray()
      }),
      6.6,
    )
    for (let k of [lo, hi]) {
      const dir = k === lo ? -1 : 1
      const length = V(b).distanceTo(V(a))
      const section = (points) => points.map(([rad, depth]) => [rad, k + (dir * depth) / length])
      journal(
        g,
        a,
        b,
        'Isolator',
        rubber,
        section([
          [r - 13, 3],
          [r - 10.5, 2.5],
          [r - 9, 3.6],
          [r - 7.2, 5.4],
          [r - 3, 5.8],
          [r, 4.9],
          [r + 2.5, 2.85],
          [r + 4.9, 3.2],
          [r + 5, 7.6],
          [r + 2.4, 10.1],
          [r - 12.4, 10.1],
        ]),
        40,
      )
      journal(
        g,
        a,
        b,
        'Dished seat',
        forged,
        section([
          [23, 9],
          [r - 12, 8.9],
          [r - 4, 9],
          [r + 2.8, 9.4],
          [r + 4.8, 6.8],
          [r + 5.8, 4],
          [r + 7.3, 3.8],
          [r + 8.6, 5],
          [r + 8.5, 8],
          [r + 7.6, 10.4],
          [r + 4.4, 12.5],
          [r - 12, 15.4],
          [26, 17],
          [23, 17],
        ]),
        48,
      )
    }
  }
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? -1 : 1,
      front = i < 2,
      x = front ? F : R,
      id = (front ? 'F' : 'R') + (s > 0 ? 'L' : 'R')
    const p = (dx, y, z) => [x + dx, y, z * s]
    const hub = p(0, 260, 485),
      spindle = link(id + ' hub', hub, p(0, 260, 575), i, i)
    if (front) cyl(spindle, 'Stub axle', forged, p(0, 260, 451), p(0, 260, 578), 33)
    if (front) cyl(spindle, 'Bearing seat', satin, p(0, 260, 536), p(0, 260, 575), 51)
    if (front)
      for (let z of [513, 550]) {
        cyl(spindle, 'Hub bearing outer race', steel, p(0, 260, z - 9), p(0, 260, z + 9), 47)
        cyl(spindle, 'Hub bearing dust seal', rubber, p(0, 260, z + 9), p(0, 260, z + 12), 43)
      }
    if (front) cyl(spindle, 'Knuckle', forged, p(0, 204, 477), p(0, 304, 477), 24, 24, 31)
    // Locate the strut on the upper pinch boss. Starting its axis in the
    // hub made the inboard tyre sweep through the spring at steering lock.
    const bottom = front ? p(13, 330, 442) : p(85, 246, 386)
    const [cx, cy] = renderPoint('C')
    const top = front ? [cx, cy - 2, s * 450] : p(105, 510, 379)
    const unit = link(id + ' damper tube', bottom, top, i, -1, 'a')
    const piston = link(id + ' piston', bottom, top, i, -1, 'b')
    const pack = link(id + ' strut', bottom, top, i)
    const tube = (n, m, r, t, u, r2) => sleeve(unit, bottom, top, n, m, r, t, u, r2)
    tube('Damper body', forged, front ? 25 : 20, -0.02, front ? 0.41 : 0.52)
    tube('Guide collar', satin, front ? 26 : 21, front ? 0.397 : 0.49, front ? 0.436 : 0.535)
    sleeve(piston, bottom, top, 'Hard chromed rod', chrome, 11, 0.28, 0.994)
    sleeve(piston, bottom, top, 'Top bush', rubber, 31, 0.945, 1.013)
    sleeve(piston, bottom, top, 'Top hat', satin, front ? 57 : 35, 0.97, 0.994)
    const bootStart = front ? 0.644 : 0.535
    boot(pack, bottom, top, bootStart, front ? 0.79 : 0.935, 20, front ? 5 : 10)
    journal(
      pack,
      bottom,
      top,
      'Gaiter clamp',
      satin,
      [
        [14, bootStart - 0.006],
        [17, bootStart - 0.006],
        [18, bootStart - 0.002],
        [18, bootStart + 0.004],
        [17, bootStart + 0.007],
        [14, bootStart + 0.007],
      ],
      24,
    )
    if (front) {
      for (let [n, r, t, u, m] of [
        ['Rebound cup', 39, 0.995, 1.014, forged],
        ['Strut mount rubber', 32, 1.006, 1.052, rubber],
        ['Stem washer', 19, 1.052, 1.058, steel],
        ['Piston end', 8, 1.047, 1.087, chrome],
        ['Upper bearing seal', 49, 0.953, 0.965, rubber],
        ['Thrust race', 44, 0.936, 0.953, satin],
        ['Seat isolator', 55, 0.915, 0.933, rubber],
      ])
        sleeve(piston, bottom, top, n, m, r, t, u)
      journal(piston, bottom, top, 'Jounce stop', rubber, [
        [11, 0.783],
        [19, 0.783],
        [22, 0.79],
        [23, 0.8],
        [21, 0.808],
        [17, 0.812],
        [17, 0.818],
        [22, 0.824],
        [24, 0.832],
        [24, 0.843],
        [22, 0.851],
        [18, 0.855],
        [18, 0.861],
        [24, 0.866],
        [25, 0.874],
        [25, 0.889],
        [24, 0.898],
        [21, 0.902],
        [21, 0.908],
        [11, 0.91],
      ])
      cyl(piston, 'Stem locknut', zinc, mix(bottom, top, 1.057), mix(bottom, top, 1.079), 13, 6)
      // The spring pan clears the shoulder above the tyre. A telescoping
      // sleeve bridges the moving guide to the load-bearing side of the pan.
      journal(pack, bottom, top, 'Spring pan sleeve', forged, [
        [12, 0.29],
        [22, 0.29],
        [22, 0.57],
        [23.5, 0.593],
        [24, 0.60],
        [24, 0.631],
        [21, 0.636],
        [17, 0.644],
        [12, 0.644],
      ])
      spring(pack, bottom, top, 0.64, 0.904, 45, 4.85, 0.24)
      box(unit, 'Pinch bracket', forged, p(13, 310, 480), [63, 81, 55], 7)
      for (let y of [295, 328]) {
        bolt(unit, p(13, y, 452), [0, 0, -s])
        cyl(unit, 'Pinch boss', forged, p(13, y, 505), p(13, y, 511), 11.7, 18)
        cyl(unit, 'Pinch washer', satin, p(13, y, 510), p(13, y, 513), 10.8, 18)
        cyl(unit, 'Pinch nut', zinc, p(13, y, 513), p(13, y, 519), 8.8, 6)
        cyl(unit, 'Pinch thread', steel, p(13, y, 518), p(13, y, 521), 4.8, 14)
      }
      const a = p(13, 300, s === 1 ? 292 : 42),
        b = p(0, 260, 475)
      const shaft = link(id + ' drive shaft', a, b, -1, i)
      sleeve(shaft, a, b, 'Half shaft', satin, 13, 0.014, 0.986)
      for (let d of [0, 1]) {
        const t = (d ? -1 : 1) * Math.min(0.26, 80 / V(a).distanceTo(V(b)))
        boot(shaft, a, b, d + t * 0.4, d + t * 1.4, 32, 5)
        // Round the cast CV flange and bury the axle end in its register.
        // Coplanar end caps previously flickered in the suspension view.
        const profile = [
          [0, -0.075],
          [21, -0.075],
          [23, -0.061],
          [26, -0.035],
          [32, -0.014],
          [35, 0.018],
          [36, 0.055],
          [36, 0.11],
          [35, 0.135],
          [36, 0.18],
          [36, 0.221],
          [34, 0.292],
          [29, 0.386],
          [27, 0.425],
          [0, 0.425],
        ]
        journal(
          shaft,
          a,
          b,
          'CV housing',
          forged,
          profile.map(([r, f]) => [r, d + t * f]),
          32,
        )
        for (const v of [0.4, 1.4]) sleeve(shaft, a, b, 'CV band', steel, 28, d + t * v, d + t * (v + 0.045))
      }
      const c = p(103, 294, 215),
        d = p(91, 257, 478)
      const rack = link(id + ' tie rod', c, d, -1, i)
      sleeve(rack, c, d, 'Tie rod', steel, 9, 0, 1)
      boot(rack, c, d, 0.105, 0.43, 21, 8)
      sleeve(rack, c, d, 'Rod end', forged, 16, 0.86, 1)
      cyl(spindle, 'Steering arm', forged, hub, d, 13)
      const pin = p(armOffset, armY, 262),
        ball = p(0, 216, 477),
        arm = link(id + ' control arm', pin, ball, -1, i)
      sleeve(arm, pin, ball, 'Lower arm spine', forged, 22, 0, 1, 16)
      for (let h of [-1, 1])
        cyl(arm, 'Arm folded rib', satin, p(armOffset + h * 18, armY, 262), p(h * 12, 215, 477), 6)
      cyl(arm, 'Pivot bush', rubber, p(armOffset - 28, armY, 262), p(armOffset + 28, armY, 262), 24)
      bolt(arm, p(armOffset + 34, armY, 262), [1, 0, 0], 9)
      cyl(arm, 'Ball joint cup', satin, ball, p(0, 228, 477), 21)
      journal(
        arm,
        p(0, 228, 477),
        p(0, 246, 477),
        'Lower joint dust seal',
        rubber,
        [
          [10, 0],
          [19, 0],
          [20, 0.09],
          [20, 0.19],
          [16, 0.28],
          [18, 0.49],
          [18, 0.58],
          [15, 0.77],
          [13, 0.88],
          [12, 1],
          [10, 1],
        ],
        24,
      )
      cyl(arm, 'Joint retaining spring', steel, p(0, 230, 477), p(0, 231.4, 477), 20.6, 24)
      cyl(spindle, 'Taper pin', steel, p(0, 216, 477), p(0, 264, 477), 10)
      cyl(spindle, 'Outer tie ball', satin, p(91, 247, 478), p(91, 276, 478), 16)
      const lower = p(14, 216, 412),
        bend = p(-200, 218, 332),
        bar = link(id + ' stabilizer', bend, lower, -1, i)
      path(
        bar,
        'Bar tension leg',
        forged,
        [bend, p(-179, 216, 367), p(-82, 214, 392), lower],
        11,
        false,
        true,
      )
      cyl(arm, 'Tension bush', rubber, p(-7, 216, 412), p(34, 216, 412), 21)
      bolt(arm, p(34, 216, 412), [1, 0, 0], 11)
      cyl(frame, 'Stabilizer D bush', rubber, p(-200, 218, 277), p(-200, 218, 316), 21)
      box(frame, 'Bar saddle', satin, p(-200, 241, 295), [71, 8, 46], 3)
      for (let h of [-1, 1]) bolt(frame, p(-200 + h * 29, 245, 295), [0, 1, 0])
    } else {
      const a = p(-27, 264, 448),
        b = p(-27, 510, 448)
      const springSet = link(id + ' coil', a, b, i)
      spring(springSet, a, b, 0.064, 0.925, 49, 4.8)
      // 57A: two bushed axle journals, one body pivot. 60: straight tube with integral spindles.
      const c = p(-331, 217, 414),
        d = p(25, 208, 414)
      const arm = link(id + ' trailing arm', c, d, -1, i)
      sleeve(arm, c, d, 'Trailing arm tubular web', forged, 18, 0, 1, 22)
      for (let h of [-1, 1])
        cyl(arm, 'Trailing flange', forged, p(-331, 217 + h * 17, 414), p(25, 208 + h * 17, 414), 6)
      for (const [dx, y, g] of [
        [-331, 217, arm],
        [-74, 211, spindle],
        [25, 208, spindle],
      ]) {
        const at = (z) => p(dx, y, z)
        cyl(g, 'Trailing eye outer', forged, at(382), at(446), 26)
        for (let z of [381, 447]) {
          cyl(g, 'Eye bush', rubber, at(z - 4), at(z + 4), 20)
          cyl(g, 'Steel crush sleeve', steel, at(z - 5), at(z + 5), 10)
        }
        cyl(g, '57A pivot bolt', zinc, at(363), at(465), 6)
        cyl(g, 'Pivot nut', zinc, at(456), at(466), 11, 6)
        cyl(g, 'Tab washer', satin, at(453), at(456), 15)
        cyl(g, 'Pivot hex', satin, at(364), at(375), 11, 6)
        cyl(g, 'Eye tab washer', satin, at(375), at(377), 14.8, 20)
        for (const z of [380, 448]) {
          journal(
            g,
            at(z - 3),
            at(z + 3),
            'Trailing bush lip',
            rubber,
            [
              [11.2, 0],
              [17, 0.1],
              [20, 0.34],
              [22.7, 0.59],
              [22.7, 0.84],
              [21, 1],
              [11.2, 1],
            ],
            22,
          )
        }
        if (dx === -331) continue
        for (let z of [376, 452]) {
          cyl(spindle, 'Axle fork ear', forged, p(dx, y, z), p(-16, 257, z), 17, 24, 21)
          cyl(spindle, 'Journal plate', forged, at(z - 4), at(z + 4), 18)
        }
      }
      for (let z of [377, 451]) box(spindle, 'Axle saddle cheek', forged, p(-24, 244, z), [119, 38, 7], 3)
      cyl(spindle, 'Damper pivot', zinc, p(85, 246, 351), p(85, 246, 428), 7)
      cyl(spindle, 'Lower shock eye', satin, p(85, 246, 361), p(85, 246, 409), 22)
      cyl(spindle, 'Shock bushing', rubber, p(85, 246, 359), p(85, 246, 412), 14)
      cyl(spindle, 'Damper lock nut', zinc, p(85, 246, 417), p(85, 246, 427), 11, 6)
      for (let z of [355, 415]) cyl(spindle, 'Shock mounting lug', forged, p(0, 256, z), p(85, 246, z), 14)
      journal(
        frame,
        p(-27, 426, 448),
        p(-27, 507, 448),
        'Rear bump stop',
        rubber,
        [
          [0, 0],
          [15, 0],
          [18, 0.018],
          [20, 0.055],
          [20, 0.145],
          [19, 0.17],
          [22, 0.19],
          [24, 0.213],
          [24, 0.26],
          [21, 0.305],
          [19, 0.324],
          [19, 0.364],
          [24, 0.39],
          [25, 0.42],
          [25, 0.482],
          [21, 0.513],
          [19, 0.54],
          [19, 0.58],
          [24, 0.616],
          [26, 0.65],
          [26, 0.712],
          [23, 0.754],
          [22, 0.804],
          [23, 0.91],
          [26, 0.95],
          [26, 1],
          [0, 1],
        ],
        32,
      )
      cyl(spindle, 'Coil dish pedestal', forged, p(-27, 256, 448), p(-27, 270, 448), 49, 48, 59)
      cyl(spindle, 'Socket to beam', forged, p(-27, 254, 448), hub, 26)
      const hubRing = (n, m, z1, z2, r, t) => {
        const o = grid(
          spindle,
          n,
          m,
          48,
          4,
          (u, v) => p(r * cos(tau * u), 260 + r * sin(tau * u), z1 + (z2 - z1) * v),
          [-1, 0, 0],
        )
        o.geometry.userData.mm = t
      }
      const stub = (n, m, z1, z2, r, k = 40, r2 = r) =>
        cyl(spindle, n, m, p(0, 260, z1), p(0, 260, z2), r, k, r2)
      stub('Spindle forging', forged, 459, 533, 38, 40, 29)
      stub('Backing plate register', satin, 533, 562, 43)
      stub('Stepped pin', steel, 562, 598, 13)
      stub('Thread end', steel, 598, 647, 10)
      for (let z of [567, 607]) {
        hubRing('Hub bearing race', chrome, z, z + 16, 31, 4)
        hubRing('Journal bearing race', chrome, z, z + 16, 18, z === 567 ? 5 : 8)
        for (let j = 0; j < 12; j++) {
          const a = (tau * j) / 12
          ctx.add(
            spindle,
            'Ball bearing',
            new T.SphereGeometry(4.45, 12, 8),
            chrome,
            p(22.5 * cos(a), 260 + 22.5 * sin(a), z + 8),
          )
        }
      }
      hubRing('Bearing spacer', satin, 583, 607, 16, 3)
      hubRing('Hub washer', zinc, 623, 626, 23, 12)
      stub('Spindle nut', zinc, 626, 640, 17, 6)
      cyl(spindle, 'Cotter', steel, p(-21, 260, 642), p(21, 260, 642), 1.7, 12)
      for (let h of [-1, 1])
        for (let k of [-1, 1])
          cyl(
            spindle,
            'Spindle flange screw',
            satin,
            p(h * 24, 260 + k * 24, 548),
            p(h * 24, 260 + k * 24, 574),
            6,
            6,
          )
    }
  }
  cyl(frame, 'Front stabilizer', forged, [-1290, 218, -332], [-1290, 218, 332], 11)
  const steering = group('Steering system')
  const shaft = [
    [-494, 608, -337],
    [-648, 511, -337],
    [-790, 419, -303],
    [-927, 350, -209],
    [-987, 294, -171],
  ]
  for (let i = 1; i < shaft.length; i++) {
    const a = shaft[i - 1],
      b = shaft[i]
    cyl(steering, 'Intermediate column', satin, a, b, 12)
    sleeve(steering, a, b, 'Splined sleeve', forged, 18, 0.08, 0.44)
    if (i < 4) {
      const [x, y, z] = b
      cyl(steering, 'Cardan trunnion', zinc, [x, y, z - 24], [x, y, z + 24], 9)
      for (let h of [-1, 1]) box(steering, 'Yoke cheek', forged, [x, y, z + 17 * h], [33, 29, 8], 4)
    }
  }
  box(steering, 'Column support bridge', forged, [-645, 521, -337], [58, 18, 143], 5)
  for (let s of [-1, 1])
    cyl(steering, 'Column support stay', satin, [-645, 521, -337 + s * 55], [-768, 579, -337 + s * 55], 11)
  cyl(steering, 'Pinion carrier', forged, shaft[4], shaft[3], 29, 32, 19)
  const beam = link('rear axle', [R, 256, 480], [R, 256, -480], 2, 3)
  cyl(beam, 'Tubular axle', forged, [R, 256, -480], [R, 256, 480], 33, 40)
  for (const s of [1, -1]) {
    const a = [R + 39, 275, s * 337],
      b = [R + 92, 330, -s * 324]
    if (s > 0) {
      const locator = link('lateral locator', a, b, 2)
      cyl(locator, 'Lateral rod', satin, a, b, 13)
      cyl(frame, 'Locator bracket', forged, b, [1190, 464, -321], 22)
      cyl(beam, 'Axle lateral pickup', forged, [R, 256, 337], a, 19)
      for (let [x, y, z] of [a, b]) {
        const p = (d) => [x + d, y, z]
        cyl(locator, 'Track rod eye', forged, p(-17), p(17), 24)
        cyl(locator, 'Track rod bush', rubber, p(-20), p(20), 16)
        cyl(locator, 'Track rod bolt', zinc, p(-28), p(34), 6)
        for (let k of [1, -1]) cyl(locator, 'Bush washer', satin, p(k * 21), p(k * 24), 18)
        cyl(locator, 'Track rod nut', zinc, p(24), p(33), 11, 6)
      }
    }
    for (let z of [55, 316, 385]) cyl(beam, 'Beam sleeve', satin, [R, 256, s * z], [R, 256, s * (z + 10)], 36)
  }
}
