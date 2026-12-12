// All dimensions are in the pre-fit body frame (mm). Nothing is parented
// under a new transform: the four doors retain their individual hinges.
import { BufferGeometry, Float32BufferAttribute } from 'three'

export function buildFittings(ctx) {
  const {
    car,
    joints,
    dash,
    mat,
    add,
    box,
    cyl,
    path,
    grid,
    seq,
    ring,
    mix,
    L,
    clamp,
    smooth,
    bump,
    up,
    front,
    rear,
    paint,
    steel,
    seal,
    black,
    voids,
    graphite,
    satin,
    plastic,
    cloth,
    denim,
    rub,
    ivory,
    coal,
    label,
  } = ctx
  const { cos, sin, PI, abs, min, max, sqrt, pow, sign } = Math,
    tau = 2 * PI
  const all = (g, n) => g.children.filter((o) => o.name === n)
  function remove(g, names) {
    for (const o of [...g.children])
      if (names.includes(o.name)) {
        o.removeFromParent()
        o.geometry.dispose()
      }
  }
  const piping = mat('Velour edge binding', 0x404648, 0.86, 0.02)
  const thread = mat('Seat inserts stitching', 0x8e9492, 0.87, 0.01)
  const painted = mat('Seat frame enamel', 0x25292b, 0.41, 0.34)
  const vinyl = all(joints['Front L'], 'Door card')[0].material

  // A hollow injection-moulded armrest. Sweep an asymmetric section
  // around the finger opening. Each longitudinal rail meets its mate
  // under the armrest, so the grip has a continuous underside as well.
  function moulding(g, name, m, x, z, s, profile) {
    const p = [],
      uv = [],
      ix = [],
      n = 84,
      h = profile.length
    const root = (t) => sign(t) * abs(t) ** 0.55
    for (let j = 0; j < h; j++) {
      let [w, d, y] = profile[j]
      for (let i = 0; i < n; i++) {
        let a = (tau * i) / n,
          q = root(cos(a)),
          r = root(sin(a))
        p.push(x + w * q, y - 4.5 * q * q, s * (z + d * r))
        uv.push(i / n, j / h)
        let a0 = j * n + i,
          a1 = j * n + ((i + 1) % n),
          b0 = (a0 + n) % (n * h),
          b1 = (a1 + n) % (n * h)
        if (s === 1) ix.push(a0, b0, b1, a0, b1, a1)
        else ix.push(a0, a1, b1, a0, b1, b0)
      }
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(p, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    geo.setIndex(ix)
    geo.computeVertexNormals()
    geo.userData = { closed: true, quad: true }
    return add(g, name, geo, m)
  }

  function door(g, s, f) {
    const x = f ? -237 : 634,
      h = f ? 92 : 927
    const pos = (x, y, z) => [x, y, s * z]
    const screw = (name, x, y, z, d = 1) => {
      cyl(g, name + ' collar', seal, pos(x, y, z + 1.4 * d), pos(x, y, z - 0.4 * d), 5.8, 16)
      cyl(g, name + ' head', satin, pos(x, y, z), pos(x, y, z - 1.64 * d), 4.4, 20, 3.4)
      for (let a of [-1, 1])
        box(g, name + ' slot', voids, pos(x, y, z - 1.66 * d), [5.1, 0.82, 0.26], 0).rotation.z = a * 0.72
    }
    remove(g, ['Armrest', 'Pocket liner'])
    // Recess floor is below the opening. The deep grip can be seen from
    // the upper front corner without a false shadow painted onto a block.
    moulding(g, 'Armrest', black, x, 585, s, [
      [143, 27, 605],
      [153, 30, 607],
      [160, 32, 614],
      [162, 33, 623],
      [162, 33, 640],
      [160, 32, 648],
      [154, 30.5, 654],
      [144, 29, 657],
      [112, 26, 657],
      [91, 20, 657],
      [87, 17.5, 654],
      [85, 16, 650],
      [80, 15, 622],
      [77, 13, 617],
      [76, 13, 608],
      [80, 14, 605],
      [94, 19, 604],
    ])
    box(g, 'Pocket liner', seal, pos(x, 606, 585), [172, 12, 35], 5)
    for (const h of [-1, 1]) {
      box(g, 'Armrest pedestal', coal, pos(x + 116 * h, 618, 607), [68, 58, 22], 9)
      screw('Armrest mounting', x + 120 * h, 629, 557)
    }

    // Fold the door end flanges onto the inside panel. Their old straight
    // 85 mm return left a varying gap alongside the curved interior face.
    const card = g.getObjectByName('Door card').geometry
    if (!f) {
      // The rear card narrows round the wheel housing. Move the interior
      // columns inboard of the arch tangent, retaining every hem vertex.
      const p = card.attributes.position,
        w = card.userData.gridCols,
        h = card.userData.gridRows
      for (let j = 1; j < h - 1; j++)
        for (let i = 1; i < w - 1; i++) {
          const k = j * w + i,
            u = i / (w - 1),
            v = j / (h - 1)
          p.setX(k, p.getX(k) - 14 * bump((u - 0.51) / 0.1) * sin(PI * v))
          p.setZ(k, s * (610 + 10 * sin(PI * v)))
        }
      card.computeVertexNormals()
    }
    const sampleCard = (u, v) => {
      const w = card.userData.gridCols,
        h = card.userData.gridRows,
        p = card.attributes.position
      const a = clamp(u) * (w - 1),
        b = clamp(v) * (h - 1),
        i = min(w - 2, Math.floor(a)),
        j = min(h - 2, Math.floor(b))
      const at = (k) => [p.getX(k), p.getY(k), p.getZ(k)]
      const k = j * w + i
      return mix(mix(at(k), at(k + 1), a - i), mix(at(k + w), at(k + w + 1), a - i), b - j)
    }
    for (const [edge, m] of all(g, 'Door return').entries()) {
      let geom = m.geometry,
        col = geom.userData.gridCols,
        row = geom.userData.gridRows,
        p = geom.attributes.position
      for (let j = 0; j < row; j++) {
        const end = sampleCard(edge, j / (row - 1)),
          k = j * col
        const src = [p.getX(k), p.getY(k), p.getZ(k)]
        for (let i = 1; i < col; i++) {
          const u = i / (col - 1)
          let q = mix(src, end, u)
          q[0] += (2 * edge - 1) * (1.4 * sin(PI * u) - 2.3 * smooth((u - 0.82) / 0.18))
          p.setXYZ(k + i, ...q)
        }
      }
      geom.computeVertexNormals()
    }
    path(
      g,
      'Door card edge welt',
      graphite,
      ring((u, v) => {
        const p = sampleCard(0.014 + 0.972 * u, 0.026 + 0.945 * v)
        p[2] -= 3 * s
        return p
      }, 0.047),
      2.6,
      true,
    )
    for (const [u, v] of [
      [0.07, 0.15],
      [0.92, 0.13],
      [0.052, 0.68],
      [0.95, 0.7],
    ]) {
      const p = sampleCard(u, v)
      screw('Door card clip', p[0], p[1], abs(p[2]) - 3.1)
    }
    // The shallow map bin projects into the front footwell, below the
    // crank sweep and forward of the cushion.
    if (f) {
      const bin = (u, v) => {
        const t = 2 * u - 1,
          end = abs(t) ** 7
        return pos(
          -389 + t * (184 + 13 * v),
          344 + 126 * v - 6 * cos(t * PI) + end * 7,
          618 - (13 + 39 * smooth(v / 0.84)) * (1 - end),
        )
      }
      grid(g, 'Door card map bin', vinyl, 48, 14, bin, [0, 0, -s]).geometry.userData.mm = 3.8
      path(
        g,
        'Door card bin trim',
        coal,
        seq(61, (u) => bin(u, 1)),
        3.2,
      )
      box(g, 'Door card bin base', graphite, pos(-389, 344, 612), [356, 12, 15], 4)
      for (let a of [-1, 1]) screw('Door card bin anchor', -389 + 176 * a, 455, 591)
    }

    const a = f ? -388 : 377
    cyl(g, 'Winder escutcheon', graphite, pos(a, 758, 611), pos(a, 758, 595), 30, 32, 28)
    cyl(g, 'Winder cap', plastic, pos(a, 758, 583), pos(a, 758, 578), 17, 24, 15)
    cyl(g, 'Winder pin', black, pos(a, 758, 579), pos(a, 758, 577), 6, 16)
    for (let k = 0; k < 3; k++)
      cyl(
        g,
        'Crank finger rib',
        graphite,
        pos(a + 61, 702, 545 + k * 6),
        pos(a + 61, 702, 547 + k * 6),
        16.8,
        24,
      )
    cyl(g, 'Crank end cap', plastic, pos(a + 61, 702, 542), pos(a + 61, 702, 540), 12, 24, 10)
    cyl(g, 'Lock pin cap', graphite, pos(h, 941, 632), pos(h, 948, 632), 7.7, 20, 6)
    for (let n of [933, 937]) cyl(g, 'Lock pin rib', black, pos(h, n, 632), pos(h, n + 1.5, 632), 6.6, 16)
    box(g, 'Release latch boss', graphite, pos(x - 16, 762, 588), [19, 35, 12], 4)
    screw('Release pivot', x - 16, 762, 582)
    path(
      g,
      'Release bezel edge',
      coal,
      ring((a, b) => pos(x - 127 + 142 * a, 731 + 59 * b, 591), 0.12),
      1.66,
      true,
    )
    const y0 = f ? 698 : 716,
      x0 = f ? 216 : 1095
    // Stamped claw and pivot on the end plate, facing the trailing shut.
    const yz = (dx, dy, dz) => pos(x0 + dx, y0 + dy, 652 + dz)
    for (let q of [-1, 1]) {
      box(g, 'Handle latch jaw', satin, yz(6, 9 * q, 0), [6, 4, 25], 1.65)
      cyl(g, 'Handle latch rivet', steel, yz(5, 12 * q, 17), yz(9, 12 * q, 17), 3.2, 16)
    }
    cyl(g, 'Handle pawl pivot', graphite, yz(4, 0, 13), yz(9, 0, 13), 5.8, 18)
    path(
      g,
      'Handle latch throat',
      black,
      [yz(8, -5, -13), yz(8, -6, 5), yz(8, -4, 12), yz(8, 4, 12), yz(8, 6, 5), yz(8, 5, -13)],
      2.3,
      false,
      true,
    )
    for (const hinge of all(g, 'Hinge')) {
      const p = hinge.position.clone().add(g.position)
      const c = (t) => [p.x, p.y + t, p.z]
      for (const t of [-1, 1]) {
        cyl(g, 'Hinge knuckle', paint, c(t * 11), c(t * 25), 16, 24)
        cyl(g, 'Hinge thrust washer', satin, c(t * 25), c(t * 27), 16, 24)
        cyl(g, 'Hinge cap', steel, c(t * 29), c(t * 34), 8, 16, 6.5)
      }
      const plate = (d, dy) => [p.x + d, p.y + dy, p.z - 9 * s]
      box(g, 'Hinge backing plate', paint, plate(14, -3), [8, 72, 35], 3)
      for (const dy of [-23, 18]) {
        cyl(g, 'Hinge bolt seat', satin, plate(10, dy), plate(8, dy), 8, 18)
        cyl(g, 'Hinge bolt', steel, plate(8, dy), plate(3, dy), 5.7, 6)
      }
    }
  }

  // Replace the flat upholstery panels and straight strips by independent,
  // padded panels. All seams and woven stripes use the same local surface.
  remove(car, [
    'Seat insert',
    'Centre insert',
    'Rear insert',
    'Woven stripe',
    'Rear stripe',
    'Seat piping',
    'Seat lower piping',
  ])
  function seatPanel(s, back, bench) {
    const z = (bench ? (back ? 246 : 171) : 310) * s
    const main = bench ? 'Rear bench ' : 'Seat '
    const w = bench ? (back ? 172 : 135) : back ? 137 : 141
    const surface = (a, b, offset = 0) => {
      const u = a,
        v = b
      let t = u * 2 - 1,
        k = v * 2 - 1
      const border = (1 - smooth((abs(t) - 0.842) / 0.158)) * (1 - smooth((abs(k) - 0.862) / 0.138))
      const tuck = 2.8 * (bump((v - 0.26) / 0.024) + bump((v - 0.712) / 0.024))
      const crown = (back ? 16 : 13) + 4 * t * t + 2.2 * sin(PI * v) - tuck
      const lift = L(-2, crown, border) + offset
      const lateral = z + t * w * (1 - 0.052 * k * k)
      if (back) {
        let y = bench ? L(550 + 102 * smooth((abs(lateral) - 295) / 80), 949, v) : L(527, 1006, v)
        const x = bench
          ? 1068 - 79.5 / cos(0.19) + Math.tan(0.19) * (y - 739)
          : 304 - 73 / cos(0.18) + Math.tan(0.18) * (y - 758)
        return [x - lift, y, lateral]
      }
      const x = bench ? L(604, 924, v) : L(-117, 229, v)
      const r = bench ? 63 : 66
      const turn = max(0, (bench ? 636 : -84) - x)
      const y =
        (bench ? 543.5 : 444 + 72.5 / cos(0.07) - Math.tan(0.07) * (x - 98)) -
        (r - sqrt(max(0, r * r - turn * turn)))
      return [x, y + lift, lateral]
    }
    const part = grid(
      car,
      main + (back ? 'back insert' : 'cushion insert'),
      denim,
      46,
      64,
      surface,
      back ? front : up,
    )
    part.geometry.userData.mm = 1.58
    for (let i = -6; i <= 6; i++) {
      const x = 0.5 + 0.059 * i
      const m = i % 3 === 0 ? piping : cloth
      path(
        car,
        main + 'woven stripe',
        m,
        seq(40, (t) => surface(x, 0.057 + 0.886 * t, 0.13)),
        i % 3 === 0 ? 1.04 : 0.68,
      )
    }
    for (let k of [0.26, 0.712])
      path(
        car,
        main + 'tucked seam',
        piping,
        seq(33, (t) => surface(0.057 + 0.886 * t, k, 0.17)),
        0.77,
      )
    for (let j of [-1, 1]) {
      let u = 0.5 + 0.437 * j
      path(
        car,
        main + 'bolster welt',
        piping,
        seq(48, (t) => surface(u, 0.05 + 0.9 * t, 0.16)),
        1.65,
      )
      path(
        car,
        main + 'welt stitching',
        thread,
        seq(48, (t) => surface(u - 0.017 * j, 0.06 + 0.88 * t, 0.24)),
        0.48,
      )
    }
  }

  function seatHardware(s) {
    const z = s * 310
    for (let sign of [-1, 1]) {
      const a = z + 159 * sign
      // C-section tracks, retainers and through-floor fasteners.
      box(car, 'Runner lip', painted, [93, 309, a + sign * 12], [472, 7, 6], 1.9)
      for (let x of [-127, 308]) {
        box(car, 'Runner foot', painted, [x, 291, a], [58, 11, 47], 4)
        cyl(car, 'Runner washer', satin, [x, 312, a], [x, 316, a], 11, 16)
        cyl(car, 'Runner bolt', painted, [x, 316, a], [x, 323, a], 7, 6)
      }
      for (let j = 0; j < 5; j++)
        box(car, 'Runner lock slot', seal, [212 + j * 13, 303, a + sign * 13.7], [7, 6, 1.5], 0)
      const head = z + 78 * sign
      cyl(car, 'Headrest guide', black, [354, 1046, head], [358, 1066, head], 15, 24, 14)
      cyl(car, 'Headrest bezel', plastic, [357, 1063, head], [358, 1068, head], 18, 24, 16)
      if (sign === s) box(car, 'Headrest release', graphite, [357, 1061, head + 20 * s], [16, 7, 16], 2)
    }

    path(
      car,
      'Seat slide lever',
      painted,
      [
        [-74, 321, z - 80],
        [-114, 325, z - 80],
        [-149, 334, z - 64],
        [-155, 335, z - 42],
        [-155, 335, z + 42],
        [-149, 334, z + 64],
        [-114, 325, z + 80],
        [-74, 321, z + 80],
      ],
      5,
      false,
      true,
    )
    cyl(car, 'Seat slide handle', black, [-155, 335, z - 46], [-155, 335, z + 46], 10, 24)
    for (const t of [-1, 1])
      cyl(car, 'Seat slide grip', graphite, [-155, 335, z + t * 42], [-155, 335, z + t * 46], 11, 18)
    // Outboard recliner dial and pivot dress plate.
    const at = (u, v, d) => [235 + u, 497 + v, z + s * d]
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16
      cyl(
        car,
        'Seat recliner grip',
        plastic,
        at(31 * cos(a), 31 * sin(a), 246),
        at(31 * cos(a), 31 * sin(a), 253),
        3,
        9,
      )
    }
    cyl(car, 'Seat recliner centre', coal, at(0, 0, 254), at(0, 0, 256), 16, 24)
    box(car, 'Seat recliner index', satin, at(-6, 0, 256), [6, 1.9, 1], 0.45)
    box(car, 'Buckle receiver', seal, [151, 534, s * 54], [29, 7, 6], 2).rotation.z = 0.25

    // A shallow stitched map pouch on each front backrest. The centre
    // bows towards the rear passengers while the two sides tuck under.
    const pocket = (u, v) => {
      let t = u * 2 - 1
      const y = 556 + 222 * v - 11 * (1 - t * t) * v
      const back = 304 + 73 / cos(0.18) + Math.tan(0.18) * (y - 758)
      return [back - 2 + (8 + 17 * v) * smooth(v / 0.12) * (1 - t ** 8), y, z + t * (164 + 7 * v)]
    }
    grid(car, 'Seat map pouch', cloth, 38, 27, pocket, rear).geometry.userData.mm = 2.1
    path(
      car,
      'Seat pouch lip',
      piping,
      seq(40, (t) => pocket(t, 1)),
      3.1,
    )
    path(
      car,
      'Seat pouch seam',
      thread,
      seq(40, (t) => pocket(t, 0.962)),
      0.7,
    )
    // Guide and lower anchor align with the existing belt strap.
    box(car, 'Shoulder guide slot', seal, [268, 1188, s * 489], [45, 8, 9], 3)
    cyl(car, 'Shoulder guide pin', graphite, [268, 1214, s * 490], [268, 1214, s * 485], 12, 24)
    path(
      car,
      'Shoulder guide loop',
      steel,
      [
        [247, 1191, s * 488],
        [243, 1182, s * 486],
        [249, 1178, s * 486],
        [287, 1178, s * 486],
        [294, 1184, s * 486],
        [289, 1193, s * 488],
      ],
      2.5,
      false,
      true,
    )
    box(car, 'Seat belt anchor', black, [335, 335, s * 578], [56, 41, 15], 6)
    cyl(car, 'Seat belt bolt', satin, [335, 332, s * 571], [335, 332, s * 565], 8, 6)
    const strap = (t) => [268 + 68 * t, 1192 - 851 * t, s * (498 + 83 * sin(t * 1.78))]
    const [x, y, bz] = strap(0.41)
    box(car, 'Seat belt slider', painted, [x, y, bz - s * 3], [57, 32, 8], 4).rotation.z = 0.075
    box(car, 'Seat belt tongue', satin, [x, y - 28, bz - s * 4], [30, 32, 4], 2).rotation.z = 0.075
    box(car, 'Seat belt aperture', black, [x, y - 32, bz - s * 4], [16, 8, 5], 2)
  }
  for (const s of [-1, 1]) {
    const suffix = s === 1 ? 'L' : 'R'
    door(joints['Front ' + suffix], s, true)
    door(joints['Rear ' + suffix], s, false)
    for (const rearSeat of [false, true]) for (const back of [false, true]) seatPanel(s, back, rearSeat)
    seatHardware(s)
    // Sill fasteners and load-spreading plates stay fixed when doors open.
    for (let x of [-580, -271, 93, 348, 624]) {
      cyl(car, 'Sill screw seat', black, [x, 288, s * 575], [x, 290, s * 575], 6.5, 16)
      cyl(car, 'Sill screw head', satin, [x, 290, s * 575], [x, 291, s * 575], 4, 16)
    }
    box(car, 'Post rear lock support', paint, [1098, 732, s * 598], [44, 180, 60], 15)
    box(car, 'Post rear striker backing', paint, [1093, 716, s * 632], [34, 81, 46], 7)
    for (const [x, y] of [
      [183, 698],
      [1071, 716],
    ]) {
      for (const a of [-1, 1]) {
        cyl(
          car,
          'Post striker washer',
          satin,
          [x, y + 20 * a, s * 633],
          [x - 1.5, y + 20 * a, s * 633],
          7.7,
          18,
        )
        box(
          car,
          'Post striker screw recess',
          black,
          [x - 4, y + 20 * a, s * 633],
          [0.3, 1.5, 6],
          0,
        ).rotation.x = 0.65
      }
      cyl(car, 'Post striker sleeve', graphite, [x - 20, y - 6, s * 633], [x - 20, y + 6, s * 633], 5.4, 18)
    }
  }

  // Pleated rubber bellows from the console flange to the shifter shaft.
  remove(car, ['Gaiter fold', '1 3', '2 4 R'])
  const boot = (u, v) => {
    const a = tau * u,
      r = 1 + 0.075 * cos(10 * PI * v)
    const k = 1 / pow(abs(cos(a)) ** 3.3 + abs(sin(a)) ** 3.3, 1 / 3.3)
    return [-97 + 10 * v + L(63, 14, v) * r * cos(a) * k, 370 + 69 * v, L(55, 14, v) * r * sin(a) * k]
  }
  grid(car, 'Gaiter fold', rub, 56, 51, boot, front).geometry.userData.mm = 1.15
  path(car, 'Gaiter boot lip', graphite, seq(56, (t) => boot(t, 0)).slice(1), 2.2, true)
  cyl(car, 'Gaiter neck', seal, [-88, 434, 0], [-87, 446, 0], 14, 28, 12)
  for (let d of [-1, 1])
    for (let e of [-1, 1]) {
      const x = -97 + 69 * d,
        z = 58 * e
      cyl(car, 'Gaiter plate fastener', satin, [x, 370, z], [x, 373, z], 4.3, 18)
      box(car, 'Gaiter screw recess', seal, [x, 373, z], [4.8, 0.4, 1.2], 0)
    }
  cyl(car, 'Gear knob ferrule', graphite, [-72, 551, 0], [-69, 579, 0], 13, 28, 19)
  cyl(car, 'Gear knob gate rim', black, [-65, 630, 0], [-65, 639.6, 0], 22, 40, 18.4)
  cyl(car, 'Gear knob medallion', graphite, [-65, 639.6, 0], [-65, 640.1, 0], 16.8, 40)
  for (let [x, z, n] of [
    [-74, 10, '1'],
    [-74, 0, '3'],
    [-74, -10, '5'],
    [-56, 10, '2'],
    [-56, 0, '4'],
    [-56, -10, 'R'],
  ]) {
    const mark = label(car, n, [x, 640.32, z], 4.6, 1, ivory)
    mark.name = 'Gear knob ' + n
    mark.rotation.set(0, 0, 0)
    mark.rotateY(PI / 2)
    mark.rotateX(-PI / 2)
  }
  for (const z of [-10, 0, 10]) box(car, 'Gear knob gate line', ivory, [-65, 640.34, z], [10, 0.53, 0.79], 0)
  box(car, 'Gear knob gate line', ivory, [-65, 640.34, 0], [0.79, 0.53, 20], 0)
  const handle = (t) => [296 - 230 * t, 352 + 67 * t, 0]
  cyl(car, 'Handbrake grip', black, handle(0.41), handle(0.988), 20, 26, 18.5)
  for (let i = 0; i < 6; i++) {
    const t = 0.51 + i * 0.083
    cyl(car, 'Handbrake rib', graphite, handle(t), handle(t + 0.009), 20.1 - i * 0.18, 24)
  }
  box(car, 'Handbrake pivot cover', graphite, [276, 352, 0], [112, 49, 67], 17)
  cyl(car, 'Handbrake fulcrum', painted, [292, 356, -36], [292, 356, 36], 12, 24)
  for (let s of [-1, 1]) cyl(car, 'Handbrake nut', satin, [292, 356, 36 * s], [292, 356, 39 * s], 7.5, 6)

  // The small switch blanking caps and compressor indicator retain the
  // position and footprint of the original dashboard and heater controls.
  for (let j = -2; j <= 2; j++) {
    const z = j * 39
    box(dash, 'Vent switch recess', seal, [-338, 640, z], [4, 34, 34], 2)
    box(dash, 'Vent blanking plate', coal, [-335, 640, z], [5, 31, 31], 2)
  }
  cyl(dash, 'AC pilot bezel', black, [-342, 704, 14], [-340, 704, 14], 3.2, 16)
  cyl(
    dash,
    'AC pilot',
    mat('Compressor indicator', 0x449663, 0.27, 0.14),
    [-340, 704, 14],
    [-339, 704, 14],
    2.1,
    16,
  )
  for (let j = -3; j <= 3; j++)
    label(dash, String(j + 4), [-275, 519, j * 17], 4.9, 1, ivory).name = 'Preset number'
  for (let z of [-87, 83]) {
    cyl(dash, 'Volume dial', black, [-275, 538, z], [-270, 538, z], 14.3, 24)
    box(dash, 'Volume index', ivory, [-269.8, 547, z], [0.8, 5, 1.4], 0)
  }
}
