import * as T from 'three'

// Late AC / MPFI interior. Dimensions here are reconstructed in mm from
// the relative positions of the cluster, centre stack and steering column.
export function trimCabin({
  car,
  joints,
  dash,
  mat,
  box,
  cyl,
  grid,
  path,
  label,
  plastic,
  black,
  graphite,
  coal,
  seal,
  voids,
  satin,
  ivory,
  denim,
  cloth,
  paint,
  glass,
  lens,
  optical,
  chrome,
}) {
  const { sin, cos, PI, abs } = Math
  const pvc = mat('Warm grey textured vinyl', 0x525555, 0.65)
  const rim = mat('Rim grain', 0x383b3b, 0.6)
  const insert = mat('Door insert', 0x34484e, 0.86)
  const needleWhite = mat('Screen print', 0xd2d5ce, 0.44)
  const smoked = mat('Instrument glazing', 0x343935, 0.13, 0.14, 0.12)
  const brushed = mat('Brushed metal', 0xb3b4ae, 0.36, 0.68)
  const ac = mat('Switch filter', 0x13412f, 0.29)
  const all = (p, n) => p.children.filter((o) => o.name === n)
  const remove = (p, n) =>
    all(p, n).forEach((o) => {
      p.remove(o)
      o.geometry.dispose()
    })
  const points = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n))
  function loop(p, name, m, x, y, z, w, h, r, t) {
    let ls = []
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= 12; j++) {
        let a = PI * 0.5 * (i + j / 12)
        ls.push([
          x,
          y + (i < 2 ? 1 : -1) * (h / 2 - r) + r * sin(a),
          z + (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r) + r * cos(a),
        ])
      }
    path(p, name, m, ls, t, true)
  }
  // Moulded bin walls and overhanging hood. The central gauge is set
  // behind the binnacle and the two smaller dials rather than on its rim.
  for (let n of ['Binnacle', 'Cluster face']) remove(dash, n)
  box(dash, 'Cluster backing', seal, [-350, 886, -337], [13, 171, 408], 6)
  for (let i = 0; i < 7; i++)
    loop(dash, 'Binnacle wall', i < 2 ? seal : graphite, -345 + 5 * i, 886, -337, 396 + i, 161 + i, 28, 5.4)
  loop(dash, 'Binnacle raised edge', coal, -312, 886, -337, 405, 170, 32, 5.3)
  box(dash, 'Cluster hood', coal, [-342, 969, -337], [94, 21, 349], 10)
  box(dash, 'Cluster glazing', smoked, [-316, 886, -337], [3, 144, 368], 1.4)
  for (let sign of [-1, 1]) {
    let z = -337 + sign * 140
    for (let [r, x, material] of [
      [34, -339, black],
      [31, -335, graphite],
    ]) {
      path(
        dash,
        'Auxiliary rim',
        material,
        points(64, (t) => [x, 869 + r * sin(t * 2 * PI), z + r * cos(t * 2 * PI)]),
        2,
        true,
      )
    }
    for (let i of [-1, 1]) {
      let text = sign > 0 ? (i > 0 ? 'C' : 'H') : i > 0 ? 'E' : 'F'
      label(dash, text, [-331, 875, z + i * 20], 4, 1, needleWhite).name = 'Auxiliary ' + text
    }
    cyl(dash, 'Auxiliary centre', black, [-333, 862, z], [-328, 862, z], 4, 18)
    cyl(dash, 'Cluster fastener', seal, [-315, 950, z], [-311, 950, z], 4, 16)
    box(dash, 'Cluster screw slot', plastic, [-310.5, 950, z], [0.8, 0.8, 6], 0)
  }
  box(dash, 'Cluster reset', seal, [-326, 848, -410], [32, 5, 5], 2)
  cyl(dash, 'Cluster reset tip', graphite, [-313, 848, -410], [-301, 848, -410], 4, 12)
  for (let n of ['Pod', 'Dash pad', 'Passenger tray', 'Glovebox', 'Centre stack', 'Bin lip', 'Blanks']) {
    for (let o of all(dash, n)) o.material = pvc
  }
  for (let o of all(dash, 'AC button')) o.material = ac
  // Grey two-spoke wheel with an inset, padded and embossed horn button.
  const wheel = joints.Steering
  for (let n of ['Horn pad', 'Inset', 'MARUTI']) remove(wheel, n)
  for (let o of all(wheel, 'Steering rim')) o.material = rim
  for (let o of all(wheel, 'Spoke')) o.material = pvc
  const pad = box(wheel, 'Horn pad', pvc, [-146, 820, -337], [92, 141, 173], 43)
  // Roll the corners of the cushion continuously into the top and side edge.
  let p = pad.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    let y = p.getY(i),
      z = p.getZ(i)
    p.setXYZ(
      i,
      p.getX(i) - 3.2 * (z / 85) ** 2 - 4 * (y / 68) ** 2,
      y * (1 - 0.054 * (z / 85) ** 2),
      z * (1 - 0.084 * (y / 69) ** 2),
    )
  }
  // Keep the analytical normals of the non-indexed rounded box at its seams.
  const normals = pad.geometry.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const n = new T.Vector3().fromBufferAttribute(normals, i)
    n.y += (8 * p.getY(i) * n.x) / (68 * 68)
    n.z += (6.4 * p.getZ(i) * n.x) / (85 * 85)
    n.normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
  }
  box(wheel, 'Recessed script surround', rim, [-100, 824, -337], [4, 20, 76], 1.7)
  loop(wheel, 'Horn pad lip', coal, -98, 824, -337, 76, 20, 4, 0.86)
  label(wheel, 'MARUTI', [-97, 824, -337], 10, 1, pvc)
  path(
    wheel,
    'Horn symbol',
    satin,
    [
      [-98, 803, -342],
      [-98, 803, -339],
      [-98, 800, -334],
      [-98, 808, -334],
      [-98, 805, -339],
      [-98, 805, -342],
    ],
    0.56,
    true,
  )
  for (let j = 0; j < 2; j++)
    path(
      wheel,
      'Horn symbol',
      satin,
      [
        [-98, 802, -332 + j * 2],
        [-98, 804, -331.4 + j * 2],
        [-98, 806, -332 + j * 2],
      ],
      0.45,
    )
  // Stalk collars, keyed ignition and a split ring under the steering column.
  for (let s of [-1, 1])
    for (let i = 0; i < 4; i++)
      cyl(
        car,
        'Stalk collar',
        i === 0 ? seal : coal,
        [-239 + i, 816 + i, -337 + s * (194 + i * 4)],
        [-238 + i, 817 + i, -337 + s * (196 + i * 4)],
        16.4,
        24,
      )
  cyl(car, 'Column lock', graphite, [-249, 757, -387], [-239, 757, -423], 21, 36)
  cyl(car, 'Column key cylinder', satin, [-239, 757, -423], [-238, 757, -428], 16, 40)
  box(car, 'Column key blade', brushed, [-236, 757, -434], [4, 10, 14], 1)
  box(car, 'Column key', black, [-234, 755, -454], [10, 27, 31], 4)
  path(
    car,
    'Column key ring',
    chrome,
    points(52, (t) => [-234 + 13.5 * cos(2 * PI * t), 743 + 13.5 * sin(2 * PI * t), -465]),
    1.1,
    true,
  )
  // Insets follow the door cards and remain attached to their respective hinges.
  for (let s of [-1, 1])
    for (let front of [true, false]) {
      const g = joints[(front ? 'Front ' : 'Rear ') + (s > 0 ? 'L' : 'R')]
      const x = front ? -237 : 634,
        a = front ? 390 : 331
      for (let o of all(g, 'Door card')) o.material = pvc
      grid(
        g,
        'Door card inset',
        insert,
        52,
        21,
        (u, v) => {
          const t = 2 * u - 1,
            k = 2 * v - 1
          return [
            x + t * (a - 16 * k ** 8),
            712 + k * (127 - 18 * t ** 12),
            s * (607 + 5 * cos(PI * v) - 4 * (1 - t * t)),
          ]
        },
        [0, 0, -s],
      )
      path(
        g,
        'Door card welt',
        graphite,
        points(55, (t) => [x + (2 * t - 1) * (a - 17), 585 + 17 * (2 * t - 1) ** 12, s * 611]),
        2,
      )
      for (let n of ['Winder hub', 'Winder', 'Crank']) {
        for (let o of all(g, n)) {
          o.position.x += front ? 173 : 20
          o.position.y += 74
        }
      }
      for (let o of all(g, 'Release bezel')) o.position.z -= s * 9
      for (let o of all(g, 'Release')) {
        o.material = coal
        o.position.z -= s * 4
      }
      box(g, 'Release recess', voids, [x - 56, 762, s * 595], [131, 46, 8], 4)
      box(g, 'Release finger grip', plastic, [x - 84, 754, s * 585], [64, 11, 8], 3)
      cyl(g, 'Lock pin collar', seal, [front ? 92 : 927, 899, s * 632], [front ? 92 : 927, 910, s * 632], 10)
      let z = 310 * s
      if (!front) continue
      for (let h of [-1, 1]) {
        path(
          car,
          'Seat piping',
          cloth,
          points(44, (t) => [213 + 79 * (t - 0.5), 557 + 400 * t, z + h * 132]),
          1.6,
        )
        path(
          car,
          'Seat lower piping',
          cloth,
          points(45, (t) => [-108 + 351 * t, 535 - 24 * t, z + h * 134]),
          1.5,
        )
        box(car, 'Seat track slider', seal, [22, 310, z + h * 159], [132, 18, 30], 5)
      }
      cyl(car, 'Seat recline pivot', graphite, [235, 497, z + s * 218], [235, 497, z + s * 250], 42)
      cyl(car, 'Seat recline cap', plastic, [235, 497, z + s * 250], [235, 497, z + s * 255], 27)
    }
  // Fixed jamb structure stays on the body when both doors swing out.
  for (let s of [-1, 1]) {
    let side = s > 0 ? 'L' : 'R'
    const post = (u, v) => {
      const a = u * 2 * PI
      const r = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.56)
      return [
        214 + 63 * v + (32 - 11 * v) * r(cos(a)),
        862 + 463 * v,
        s * (603 - 145 * v + 13 * sin(PI * v) + (25 - 9 * v) * r(sin(a))),
      ]
    }
    grid(car, 'B pillar pressing', paint, 48, 46, post, [0, 0, s])
    let jamb = (v) => [180 + 72 * v, 867 + 444 * v, s * (603 - 147 * v + 13 * sin(v * PI))]
    path(car, 'B pillar pinch weld', seal, points(52, jamb), 4)
    for (let f of [true, false]) {
      let a = f ? 183 : 1071,
        y = f ? 698 : 716,
        z = s * 633
      let g = joints[(f ? 'Front ' : 'Rear ') + side]
      let off = f ? 33 : 24
      // The U striker is fixed to the jamb, the latch moves with the door.
      box(car, 'Post striker plate', brushed, [a + 4, y, z], [8, 61, 39], 3)
      for (let j of [-1, 1]) {
        cyl(car, 'Post striker bolt', satin, [a, y + j * 20, z], [a - 4, y + j * 20, z], 5, 6)
        cyl(
          g,
          'Door return fastener',
          satin,
          [a + off - 4, y + j * 23, z + s * 15],
          [a + off + 2, y + j * 23, z + s * 15],
          4,
          6,
        )
      }
      path(
        car,
        'Post striker',
        satin,
        [
          [a, y + 11, z],
          [a - 15, y + 11, z],
          [a - 20, y + 6, z],
          [a - 20, y - 6, z],
          [a - 15, y - 11, z],
          [a, y - 11, z],
        ],
        4,
      )
      box(g, 'Door return catch', graphite, [a + off, y, z + s * 21], [7, 36, 48], 3)
      box(g, 'Door return slot', voids, [a + off + 4, y, z + s * 19], [4, 16, 31], 1.8)
      for (let j of [-1, 1])
        box(
          g,
          'Door return buffer',
          black,
          [f ? 202 : 1048, f ? 550 + j * 155 : 753 + j * 89, s * 630],
          [13, 18, 13],
          6,
        )
    }
    // Strut ball joints. The matching telescopic bodies are posed in the viewer.
    const hatch = joints.Tailgate
    box(car, 'Hatch lower bracket', graphite, [1413, 985, s * 564], [29, 52, 18], 6).rotation.z = 0.67
    cyl(car, 'Hatch lower pin', satin, [1413, 985, s * 572], [1413, 985, s * 544], 6, 16)
    box(hatch, 'Hatch stay plate', paint, [1321, 1134, s * 556], [29, 62, 18], 6).rotation.z = 0.71
    cyl(hatch, 'Hatch upper pin', satin, [1321, 1134, s * 558], [1321, 1134, s * 538], 6, 16)
    for (let j = 0; j < 7; j++)
      box(car, 'Tailgate threshold rib', coal, [1510, 542, s * (89 + j * 51)], [77, 3, 8], 1.2)
  }
  box(joints.Tailgate, 'Hatch pull recess', seal, [1522, 600, 271], [23, 55, 146], 10)
  box(joints.Tailgate, 'Hatch pull lip', graphite, [1509, 610, 271], [12, 16, 135], 7)
  box(joints.Tailgate, 'Hatch latch body', graphite, [1544, 558, 0], [58, 46, 81], 10)
  box(joints.Tailgate, 'Hatch latch jaw', satin, [1523, 539, 0], [26, 14, 46], 4)
  // Preserve PBR values in both static and animated exports.
  paint.clearcoat = 0.68
  paint.clearcoatRoughness = 0.139
  paint.roughness = 0.248
  paint.metalness = 0.09
  glass.color.setHex(0x36494c)
  glass.opacity = 0.39
  glass.metalness = 0.3
  glass.roughness = 0.078
  optical.roughness = 0.104
  optical.color.setHex(0xc6cbd1)
  optical.metalness = 0.96
  optical.envMapIntensity = 1.2
  lens.opacity = 0.145
  denim.color.setHex(0x707779)
  cloth.color.setHex(0x494e54)
}
