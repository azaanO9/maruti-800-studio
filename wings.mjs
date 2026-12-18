import { lipDistance } from './filler.mjs'

// Body-in-white side assemblies. Surfaces and fixings are made in the
// same assembled millimetres as the jambs, before final transverse fitting.
export function buildWings(ctx) {
  const {
    car,
    joints,
    mat,
    box,
    cyl,
    path,
    grid,
    group,
    seq,
    ring,
    roundUV,
    L,
    mix,
    smooth,
    bump,
    up,
    front,
    rear,
    paint,
    steel,
    seal,
    black,
    graphite,
    satin,
    plastic,
    amber,
    width,
    bonnet,
    belt,
    cubic,
    cutX,
    archSpec,
    F,
    R,
  } = ctx
  const { sin, cos, abs, PI, max, pow } = Math
  const liner = mat('Wheelhouse underseal', 0x202124, 0.87, 0.02)
  const mud = mat('Flap rubber', 0x191b1c, 0.84, 0.02)
  const primer = mat('Electrocoat', 0x595e59, 0.57, 0.23)
  const sideOptic = mat('Amber prism', 0xff7a14, 0.19, 0.19, 0.48)
  const panel = (g, name, m, n, k, f, norm, t = 1) => {
    const o = grid(g, name, m, n, k, f, norm)
    o.geometry.userData.mm = t
    return o
  }
  const replace = new Set([
    'Arch flare',
    'Arch fold',
    'Wheel tub',
    'Wheel house liner',
    'Wheel house',
    'Dark liner',
    'Inner arch',
    'Mud flap',
    'Apron',
    'Upper rail',
    'Repeater',
    'Indicator',
    'Fender crown',
  ])
  const discarded = []
  car.traverse((o) => {
    if (o.isMesh && replace.has(o.name) && (o.parent === car || /^Rear [LR]$/.test(o.parent.name)))
      discarded.push(o)
  })
  for (const o of discarded) {
    o.removeFromParent()
    o.geometry.dispose()
  }
  // Trim the rear seat and trim pieces to the inner wall of each wheelhouse.
  for (const o of car.children) {
    if (!o.isMesh) continue
    const half = {
      'Rear bench': 356,
      'Rear backrest': 502,
      'Cargo trim': null,
    }[o.name]
    if (half === undefined) continue
    if (half === null) {
      o.position.z = Math.sign(o.position.z) * 549
      o.position.y = 782
      o.scale.y = 0.61
    } else {
      const p = o.geometry.attributes.position
      let size = 0
      for (let i = 0; i < p.count; i++) size = max(size, abs(p.getZ(i)))
      o.scale.z = half / size
    }
  }
  function rework(o, fn) {
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = fn(p.getX(i), p.getY(i), p.getZ(i))
      p.setXYZ(i, x, y, z)
    }
    o.geometry.computeVertexNormals()
  }
  function archPoint(axle, t, r = 0) {
    const [a, b, e] = archSpec(axle)
    const h = cos(t * PI),
      k = sin(t * PI),
      scale = pow(abs(h) ** e + abs(k) ** e, -1 / e)
    return [axle + (a + r) * h * scale, 266 + (b + r) * k * scale]
  }
  // The outside of the pressed reveal meets a smaller, recessed hem.
  // Find the radiating coordinate of the old arch nodes and move the
  // boundary out to the rim of the pressing, including the rear door lower
  // fold. This lets the fixed rear wheelhouse remain behind an open door.
  function expandCut(axle, x, y, z, door) {
    const [a, b, e] = archSpec(axle),
      dx = x - axle,
      dy = y - 266
    if (dy < -0.1 || abs(dx) > a + 117 || dy > b + 121) return [x, y, z]
    const rho = pow(abs(dx / a) ** e + abs(dy / b) ** e, 1 / e)
    const dist = (rho - 1) * b
    if (dist < -2 || dist > 113) return [x, y, z]
    const tail = axle === F ? dx < 0 : dx > 0
    const r = (door ? 28 : 26) * (1 - smooth(dist / 112))
    const q = tail ? smooth((y - 527) / 28) : 1
    let nextY = y + (q * r * dy) / (b * rho)
    const nextX = x + (r * dx) / (a * rho)
    // The lower end of each pressing runs into its bumper horizontally.
    let X = tail ? L(x, nextX, q) : nextX
    if(tail && y>=527){
      // Keep the bumper junction horizontal while spreading the lip along
      // the superellipse. The same cut angle is used by the flare below.
      const tilt=1-smooth((y-527)/45)
      const reach=(a+r)*pow(max(0,1-((y-266)/(b+r))**e),1/e)
      const weight=tilt*(1-smooth(dist/45))
      X=L(X,axle+(axle===F ? -1 : 1)*(reach+dist),weight)
      nextY=L(nextY,y,weight)
    }
    if (axle === R) {
      const corner = 1 - smooth(abs(x - cutX(2, y)) / 98)
      X = L(X, cutX(2, nextY) + (door ? -2.4 : 2.4) + (x - cutX(2, y) - (door ? -2.4 : 2.4)), corner)
    }
    if (axle === F && !tail) {
      // Blend out the wheel-arch flare before the fixed door shut line.
      const k = smooth(Math.max(0, Math.min(1, (cutX(0, y) - 2.4 - x) / 48)))
      X = L(x, X, k)
      nextY = L(y, nextY, k)
    }
    const shoulder = width(X, nextY) - width(x, y)
    const stamp = door ? 0 : 2.65 * bump(dist / 7)
    return [X, nextY, z + Math.sign(z) * (shoulder + stamp)]
  }
  for (const s of [-1, 1]) {
    const suffix = s > 0 ? 'L' : 'R',
      side = [0, 0, s],
      inward = [0, 0, -s]
    const wing = group('Wing ' + suffix),
      quarter = group('Quarter ' + suffix)
    const frontWell = group('Wheelhouse F' + suffix),
      rearWell = group('Wheelhouse R' + suffix)
    const repeater = group('Repeater ' + suffix)
    const at = (x, y, d = 0) => [x, y, s * (width(x, y) + d)]
    for (const o of [...car.children]) {
      if (!o.isMesh) continue
      const p = o.geometry.attributes.position
      if (o.name === 'Wing' || o.name === 'Quarter') {
        if (p.getZ(0) * s < 0) continue
        const f = o.name === 'Wing'
        ;(f ? wing : quarter).add(o)
        rework(o, (x, y, z) => {
          let [X, Y, Z] = expandCut(f ? F : R, x, y, z, false)
          // Die radii at the upper break soften the highlight. Shallow
          // pockets hold the side indicator cup and left filler flap.
          if (f) {
            const d = Math.hypot((X + 939) / 36, (Y - 686) / 23)
            Z -= s * (6.5 * (1 - smooth((d - 0.83) / 0.25)) + 9 * smooth((-687.4-X)/62)*bump((belt(X) - Y) / 12))
          } else if (s > 0) {
            const d = lipDistance(X, Y)
            Z -= 5.6 * smooth((3 - d) / 4.7) + 53 * smooth((1.8 - d) / 22)
          }
          return [X, Y, Z]
        })
        o.geometry.userData.mm = 0.85
      }
    }
    for (const o of joints['Rear ' + suffix].children) {
      if (['Rear skin', 'Door lower fold', 'Door card', 'Door return'].includes(o.name)) {
        rework(o, (x, y, z) => expandCut(R, x, y, z, true))
      }
    }
    const crown = (u, v) => {
      const p = bonnet(u, (s + 1) / 2)
      const x = L(p[0], L(-1570, -915, u), v)
      const top = belt(x),
        span = width(x, top) - abs(p[2]) - 14.7
      const z = abs(p[2]) + 2.7 + span * v + 4 * sin(PI * v) - .3 * smooth((u-.7)/.3)*v
      const y = L(p[1], top, v ** 3) + 4.6 * sin(PI * v)
      return [x, y, s * z]
    }
    panel(wing, 'Fender crown', paint, 110, 24, crown, up, 0.85)
    // The shut flange rolls away from the bonnet and back over a box rail.
    const rail = (u, t) => {
      let [x, y, z] = crown(u, 0)
      return [
        x,
        y -
          cubic(
            [
              [0, 0],
              [0.12, 4],
              [0.28, 17],
              [0.36, 20],
              [0.85, 21],
              [1, 27],
            ],
            t,
          ),
        z +
          s *
            cubic(
              [
                [0, 0],
                [0.13, -1.8],
                [0.28, -3],
                [0.36, -6],
                [0.85, -35],
                [1, -38],
              ],
              t,
            ),
      ]
    }
    panel(wing, 'Wing mounting flange', paint, 86, 16, rail, up, 0.9)
    path(
      wing,
      'Bonnet edge seal',
      seal,
      seq(64, (u) => rail(u, 0.21)),
      2.2,
    )
    const beam = (u, v) => {
      const [x, y, z] = rail(0.053 + 0.94 * u, 0.66)
      return [
        x,
        y -
          2 -
          cubic(
            [
              [0, 0],
              [0.32, 0],
              [0.44, 6],
              [0.79, 46],
              [0.89, 50],
              [1, 50],
            ],
            v,
          ),
        z +
          s *
            cubic(
              [
                [0, 28],
                [0.32, -11],
                [0.44, -15],
                [0.79, -15],
                [0.89, -8],
                [1, 25],
              ],
              v,
            ),
      ]
    }
    panel(frontWell, 'Upper rail', paint, 60, 18, beam, inward, 1.8)
    panel(frontWell, 'Rail closing web', primer, 60, 5, (u, v) => mix(beam(u, 0), beam(u, 1), v), side, 1.55)
    for (const t of [0.095, 0.31, 0.553, 0.787, 0.946]) {
      const [x, y, z] = rail(t, 0.66)
      cyl(wing, 'Wing bolt washer', satin, [x, y - 1, z], [x, y + 1.1, z], 9.5, 16)
      cyl(wing, 'M6 flange bolt', steel, [x, y + 0.8, z], [x, y + 6, z], 6.1, 6)
      cyl(wing, 'Bolt head stamping', satin, [x, y + 6, z], [x, y + 6.45, z], 3.8, 12)
    }
    // Nested pressing bridges the wheelhouse to the bonnet flange.
    panel(
      frontWell,
      'Apron',
      paint,
      84,
      19,
      (u, v) => {
        const p = beam(u, 1),
          x = p[0]
        let y = 662 + 10 * sin(PI * u) - 8 * bump((u - 0.14) / 0.08)
        const q = [x, y, s * 433]
        const out = mix(q, p, v)
        out[1] += 4 * sin(PI * v) - 4.5 * sin(PI * v) * (bump((u - 0.25) / 0.033) + bump((u - 0.6) / 0.034))
        return out
      },
      up,
      1.2,
    )
    for (const [g, edge, from, to, n] of [
      [wing, 0, 269, 908, rear],
      [quarter, 2, 599, 927, front],
    ]) {
      const jamb = (u, v) => {
        const y = L(from + (edge ? 28*smooth(v/.81) : 0), to, u),
          x = cutX(edge, y) + (edge ? 2.4 : -2.4)
        return at(x + (edge ? 1 : -1) * (2.7 * sin(PI * v) + 6 * v ** 6), y, -3.1 - 82 * v)
      }
      panel(g, 'Shut face', paint, 68, 11, jamb, n, 0.95)
      path(
        g,
        'Jamb weld seam',
        primer,
        seq(42, (u) => jamb(u, 0.857)),
        1.7,
      )
      for (const j of [0.13, 0.51, 0.89]) {
        const [x, y, z] = jamb(j, 0.64),
          d = edge ? -1 : 1
        cyl(g, 'Shut face fastener', satin, [x - 2 * d, y, z], [x + 3 * d, y, z], 6, 6)
      }
    }
    panel(
      quarter,
      'Quarter window ledge',
      paint,
      52,
      9,
      (u, v) => {
        const x = L(1087, 1490, u),
          y = belt(x)
        return at(x, y - 1 - 5 * v - 3 * v ** 7, -4 - 75 * v)
      },
      up,
      1.15,
    )
    panel(
      rearWell,
      'Quarter pressing',
      primer,
      74,
      36,
      (u, v) => {
        let x = L(1118, 1517, u),
          y = L(625 + 44 * bump((u - 0.15) / 0.61), belt(x) - 13, v)
        const inset =
          77 - 13 * sin(PI * v) + 5 * (bump((u - 0.37) / 0.05) + bump((u - 0.74) / 0.05)) * sin(PI * v)
        return at(x, y, -inset)
      },
      inward,
      1.1,
    )

    for (const axle of [F, R]) {
      const isFront = axle === F,
        outer = isFront ? wing : quarter,
        well = isFront ? frontWell : rearWell
      const [A, B, e] = archSpec(axle)
      const end = Math.atan2((527 - 266) / B, pow(1 - pow((527 - 266) / B, e), 1 / e)) / PI
      const a = isFront ? 0 : end,
        b = isFront ? 1 - end : 1
      // Rounded reveal with a curled lower hem. The flare is pressed into
      // the outer sheet. Its inner flange turns back into the wheel tub.
      const archEdge = (u, v) => {
        const t = L(a, b, u)
        const r = cubic(
          [
            [0, 26],
            [0.28, 16],
            [0.49, 4],
            [0.61, 0.25],
            [0.7, 0],
            [0.88, 1.8],
            [1, 6],
          ],
          v,
        )
        const cut = (527-266)/(B+r)
        const lower = Math.atan2(cut,pow(1-cut**e,1/e))/PI
        const [x, y] = archPoint(axle, isFront?L(a,1-lower,u):L(lower,b,u), r)
        const height = cubic(
          [
            [0, 0.35],
            [0.26, 2.7],
            [0.45, 4.65],
            [0.55, 4.2],
            [0.64, 2.4],
            [0.75, -1.7],
            [0.92, -10],
            [1, -11],
          ],
          v,
        )
        return at(x, y, height)
      }
      panel(outer, 'Arch flare', paint, 112, 19, archEdge, side, 0.88)
      const flange = (u, v) => {
        const p = archEdge(u, 1)
        const edge = isFront ? 1 - Math.atan2(261/(B+10),pow(1-(261/(B+10))**e,1/e))/PI : b
        const q = archPoint(axle, L(a, edge, u), 10)
        return mix(p, [q[0], q[1], s * (width(q[0], q[1]) - 16)], v)
      }
      panel(outer, 'Arch fold', primer, 82, 4, flange, [0, -1, 0], 1.1)
      // Side transition where the wing terminates over the plastic bumper.
      panel(
        outer,
        'Lower wing mounting shelf',
        paint,
        38,
        9,
        (u, v) => {
          const x = L(isFront ? -1570 : 1536, archEdge(isFront ? 1 : 0, 0.6)[0], u)
          return at(x, 528 - 2 * sin(PI * v), -3 - 65 * v)
        },
        up,
        1.25,
      )
      const tub = (u, v) => {
        // Move rapidly up and inboard above the outer lip. The inner tread
        // track has more clearance under bump than the visible aperture.
        const rho = 10 + 13 * smooth(v / 0.18) + 5 * sin(PI * v)
        const [x0, y0] = archPoint(axle, u, rho)
        const shoulder = sin(PI * u)
        const rib = 2.6 * (bump((v - 0.43) / 0.035) + bump((v - 0.814) / 0.038)) * shoulder
        const lift = (isFront ? 40 : 63) * smooth(v / 0.16) * shoulder
        const y = y0 + lift + rib
        const taper = isFront ? 32 * smooth((.23 - (1 - u))/.21) : 0
        const z = L(width(x0, y0) - 16, isFront ? 348 : 358, v) + (64+taper) * smooth((v - .53) / .47)
        return [x0, y, s * z]
      }
      panel(well, 'Wheel tub', liner, 112, 33, tub, [0, -1, 0], 2)
      if (!isFront) {
        // Interior cargo trim over the raised wheel tub and the fixed
        // weatherstrip seat exposed when a rear door is opened.
        panel(
          well,
          'Wheelhouse cap',
          graphite,
          52,
          12,
          (u, v) => {
            const t = 0.18 + 0.666 * u
            const p = tub(t, 0.19 + 0.81 * v)
            p[1] += 9 + 6 * sin(PI * v)
            return p
          },
          up,
          2.8,
        )
        panel(
          well,
          'Door aperture return',
          liner,
          58,
          12,
          (u, v) => {
            let t = 0.509 + 0.491 * u
            let p = archEdge((t - a) / (b - a), 0),
              q = tub(t, 0.19)
            return mix([p[0], p[1] - 2, p[2] - s], q, v)
          },
          up,
          1.1,
        )
        path(
          well,
          'Arch weatherstrip',
          seal,
          seq(64, (u) => tub(0.517 + 0.482 * u, 0.177)),
          4,
        )
      }
      panel(
        well,
        'Inner arch',
        liner,
        92,
        24,
        (u, v) => {
          const [x, y, z] = tub(u, 1)
          const q = L(220, y, v)
          // A shallow step behind the hub keeps the lower strut, CV and
          // brake hardware accessible under the inboard return.
          const lock = isFront ? 27*bump((x+935)/140)*(1-smooth((q-390)/135)) : 0
          const draw = (isFront ? 38 : 21) * (1 - smooth((q - 257) / 147)) + lock
          // A swage around the saddle and the rear suspension turret carries
          // the underseal over the load bridge without exposing its bare edge.
          const pad = isFront
            ? 80*smooth((-x-1310)/62)*bump((q-358)/80)
            : 81*smooth((x-820)/156)*(1-smooth((x-1138)/139))*smooth((q-410)/91)
          const relief = pad * (1-smooth((v-.807)/.183))
          const press = sin(PI * v) * (7 + 4 * bump((u - 0.3) / 0.042) + 4 * bump((u - 0.71) / 0.04))
          return [x, q, z + s * (press - draw + relief)]
        },
        side,
        1.35,
      )
      path(
        well,
        'Tub crimp',
        liner,
        seq(72, (t) => tub(t, 0.978)),
        3.5,
      )
      path(
        well,
        'Splash shield lip',
        black,
        seq(87, (t) => tub(t, 0.017)),
        2.9,
      )
      for (const t of [0.089, 0.21, 0.354, 0.502, 0.648, 0.79, 0.911]) {
        const [x, y, z] = tub(t, 0.064)
        const point = (d) => [x - cos(t * PI) * d, y - sin(t * PI) * d, z]
        cyl(well, 'Liner retainer', black, point(-1.8), point(1.8), 8, 14, 7)
        cyl(well, 'Push pin', plastic, point(1.8), point(3.2), 4.1, 12)
      }
      // Free lower ends have a crease and a thick rounded lip at the
      // road-facing edge. The backing plate carries three rubber bushes.
      const flap = (u, v) => {
        const [i, j] = roundUV(u, v, 0.077, 0.092),
          x = axle + A + (isFront ? 0 : 10)
        return [
          x +
            11 * (1 - j) ** 2 -
            4 * sin(PI * i) +
            2.1 * bump((i - 0.075) / 0.033) +
            2.1 * bump((i - 0.922) / 0.033),
          154 + 170 * j + 4 * (1 - i) ** 3,
          s * (519 + 149 * i + 9 * j),
        ]
      }
      panel(well, 'Mud flap', mud, 29, 16, flap, rear, 4)
      // Continue the tub past the arch tangency into the lower return. This
      // ties the mudguard to the sill rather than leaving a free-standing fin.
      const skirt = (u,v) => {
        const [x,y,z] = tub(isFront ? 0 : 1,u)
        const depth = 47 + 8*(1 - u)
        return [
          x + (isFront ? 1 : -1) * (2*v + 1.8*sin(PI*v) + 2*bump((u-.23)/.042)*v),
          y - depth*v,
          z - s*(28*v*(1-u) + 4*sin(PI*v)),
        ]
      }
      panel(well, 'Lower liner return', liner, 33, 9, skirt, isFront ? front : rear, 1.8)
      panel(well, 'Rocker end return', liner, 20, 20, (u,v) => {
        const y = 210 + 56*v, x = isFront ? -762 : 752
        const dx = cubic([[0,-3], [.13,0], [.3,2], [.46,2.6], [1,2.1]], u)
        const inset = cubic([[0,.25], [.13,.65], [.3,3], [.46,8], [.88,90], [1,145]], u)
        return [x + (isFront ? -1 : 1)*dx, y, s*(width(x,y)+2*bump((v-.23)/.118)-inset)]
      }, isFront ? front : rear, 1.3)
      panel(
        well,
        'Flap backing',
        graphite,
        20,
        4,
        (u, v) => {
          let [x, y, z] = flap(u, 0.746 + 0.19 * v)
          return [x - 4.5, y, z]
        },
        front,
        1.6,
      )
      for (const t of [0.135, 0.496, 0.861]) {
        const [x, y, z] = flap(t, 0.85)
        cyl(well, 'Mudguard washer', satin, [x - 1, y, z], [x + 1.4, y, z], 6.4, 16)
        cyl(well, 'Mudguard bolt', graphite, [x + 1.4, y, z], [x + 4, y, z], 4.7, 6)
      }
    }
    // Oval repeater. The socket sits behind the pressed mounting pocket,
    // while the amber cover curves over a ribbed, silvered optical backing.
    const oval = (r, a, d) => {
      const x = -939 + 33 * r * cos(a),
        y = 686 + 21 * r * sin(a)
      return at(x, y, d)
    }
    const rim = (name, m, r, d, t) =>
      path(repeater, name, m, seq(48, (u) => oval(r, 2 * PI * u, d)).slice(1), t, true)
    cyl(repeater, 'Repeater socket', graphite, at(-939, 686, -24), at(-939, 686, -4), 12, 24)
    path(
      repeater,
      'Repeater lead',
      black,
      [at(-939, 686, -24), at(-946, 679, -38), at(-964, 666, -66), at(-997, 659, -88)],
      2.9,
      false,
      true,
    )
    rim('Repeater', seal, 0.968, 1.7, 3)
    rim('Lens retaining lip', black, 0.851, 3.35, 1.45)
    panel(
      repeater,
      'Socket cup',
      satin,
      44,
      6,
      (u, v) => oval(0.25 + 0.693 * v, 2 * PI * u, -7 + 9 * v),
      side,
      0.9,
    )
    cyl(repeater, 'Side bulb', amber, at(-939, 686, -7), at(-939, 686, 5), 8.5, 20)
    // Elliptical dome on a nonsingular grid. Two layers follow the same
    // gasket, with the prism behind the optically smooth outside.
    const dome = (u, v, inside) => {
      const a = 2 * u - 1,
        b = 2 * v - 1
      const x = a * Math.sqrt(1 - 0.5 * b * b),
        y = b * Math.sqrt(1 - 0.5 * a * a)
      const sq = x * x + y * y
      const sag = 5.8 * Math.sqrt(max(0.018, 1 - sq))
      const d = 3 + sag - (inside ? 1.85 + 0.56 * cos(PI * 9 * x) * cos(PI * 2 * y) : 0)
      return at(-939 + x * 27.7, 686 + y * 17.6, d)
    }
    panel(repeater, 'Indicator', amber, 44, 22, (u, v) => dome(u, v, true), side, 1.05)
    panel(repeater, 'Repeater cover', sideOptic, 32, 16, (u, v) => dome(u, v, false), side, 0.7)
    if (s > 0) {
      path(
        rearWell,
        'Filler tube',
        graphite,
        [at(1325, 751, -57), at(1333, 748, -89), at(1334, 686, -184), [1315, 636, 378], [1264, 530, 309]],
        19,
        false,
        true,
      )
    }
  }
}
