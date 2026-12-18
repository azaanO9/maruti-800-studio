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
  const brushed = mat('Brushed metal', 0xb3b4ae, 0.36, 0.68)
  const all = (p, n) => p.children.filter((o) => o.name === n)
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
  for (const o of all(dash, 'Dash pad')) o.material = pvc
  // Grey two-spoke wheel with an inset, padded and embossed horn button.
  const wheel = joints.Steering
  for (let o of all(wheel, 'Steering rim')) o.material = rim
  // A variable section follows the angle of the two spokes out to the rim.
  // The two roots disappear inside the moving horn pad and rubber hub.
  box(wheel, 'Horn return', rim, [-167, 820, -337], [59, 146, 179], 27)
  for (const side of [-1, 1]) {
    const spoke = (u, v) => {
      const a = 2 * PI * u
      const round = (n) => Math.sign(n) * abs(n) ** 0.66
      return [
        -164 - 7 * v + (21 - 7 * v) * round(cos(a)),
        813 - 47 * v - 3 * sin(PI * v) + (31 - 11 * v) * round(sin(a)),
        -337 + side * (47 + 120 * v),
      ]
    }
    grid(wheel, 'Spoke', pvc, 36, 35, spoke, [-1, 0, 0]).geometry.userData.mm = 3
    const base = (t) => spoke(0.25 + 0.5 * t, 0.27)
    path(wheel, 'Spoke mould seam', rim, points(24, base), 0.58)
  }
  path(
    wheel,
    'Rim mould seam',
    coal,
    points(164, (t) => [-161, 824 + 164.45 * sin(t * PI * 2), -337 + 164.45 * cos(t * PI * 2)]),
    0.67,
    true,
  )
  cyl(wheel, 'Steering hub', rim, [-220, 824, -337], [-188, 824, -337], 41, 48, 50)
  cyl(wheel, 'Steering hub collar', seal, [-223, 824, -337], [-216, 824, -337], 43, 48)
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
  box(wheel, 'Recessed script surround', rim, [-101.9, 824, -337], [5, 20, 76], 1.7)
  loop(wheel, 'Horn pad lip', coal, -99.5, 824, -337, 76, 20, 4, 0.86)
  label(wheel, 'MARUTI', [-99.16, 824, -337], 10, 1, satin)
  path(
    wheel,
    'Horn symbol',
    satin,
    [
      [-100.2, 803, -342],
      [-100.2, 803, -339],
      [-100.2, 800, -334],
      [-100.2, 808, -334],
      [-100.2, 805, -339],
      [-100.2, 805, -342],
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
        [-100.2, 802, -332 + j * 2],
        [-100.2, 804, -331.4 + j * 2],
        [-100.2, 806, -332 + j * 2],
      ],
      0.45,
    )
  // The ignition lock stays with the column when the wheel turns.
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
