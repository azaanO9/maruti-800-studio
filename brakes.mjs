// Surface dimensions from the Maruti 800 0.8 Brembo application listing:
// https://www.bremboparts.com/europe/en/catalogue/maruti-800-0-8/000008562-1
// Carrier castings and brackets are an illustrative fit to the model's wheels.
export function buildBrakes({ car, mat, grid, box, cyl, path, seq, satin, steel, graphite, seal, black }) {
  const { sin, cos, PI } = Math,
    tau = 2 * PI
  const cast = mat('Brake iron', 0x555353, 0.62, 0.52)
  const cal = mat('Zinc plated casting', 0x89877c, 0.55, 0.56)
  const face = mat('Turned steel', 0xa5a39f, 0.33, 0.8)
  const lining = mat('Friction lining', 0x39332e, 0.9, 0.03)
  const spring = mat('Tempered wire', 0x57514a, 0.42, 0.57)
  for (const s of [-1, 1])
    for (const fr of [true, false]) {
      const g = car.getObjectByName((fr ? 'Steer ' : 'Axle ') + (s > 0 ? 'L' : 'R'))
      for (const o of [...g.children])
        if (/^(Caliper|Drum|Rotor|Carrier)$/.test(o.name)) {
          g.remove(o)
          o.geometry.dispose()
        }
      const { x, y, z } = g.position
      const p = (a, r, h) => [x + r * sin(a), y + r * cos(a), z + s * h]
      const local = (u, v, h) => [x + u, y + v, z + s * h]
      const bolt = (n, m, a, r, h, k, d, N = 20) => cyl(g, n, m, p(a, r, h), p(a, r, k), d, N)
      // Revolve a closed section. Both seams are coincident, so this geometry is
      // already volumetric and must not pass through the sheet thickness routine.
      function turn(n, m, section, N = 88) {
        const pts = section.concat([section[0]]),
          k = Math.floor(section.length / 2)
        const signed = section.reduce((v, [r, h], i) => v + r * pts[i + 1][1] - h * pts[i + 1][0], 0)
        const dh = pts[k + 1][1] - pts[k][1],
          dr = pts[k + 1][0] - pts[k][0]
        const out = grid(
          g,
          n,
          m,
          N,
          section.length,
          (u, v) => {
            const [r, h] = pts[Math.round(v * section.length)]
            return p(tau * u, r, h)
          },
          [0, -dh * signed, -s * dr * signed],
        )
        const geo = out.geometry
        geo.userData.closed = true
        const A = geo.attributes.normal
        for (let i = 0; i < pts.length; i++) {
          const a = i * (N + 1),
            b = a + N
          const dy = A.getY(a) + A.getY(b),
            dz = A.getZ(a) + A.getZ(b),
            mag = Math.hypot(dy, dz) || 1
          for (const q of [a, b]) A.setXYZ(q, 0, dy / mag, dz / mag)
        }
      }
      function arc(n, m, a, b, r, R, h, t, N = 24) {
        const part = grid(g, n, m, N, 3, (u, v) => p(a + (b - a) * u, r + (R - r) * v, h), [0, 0, s])
        part.geometry.userData.mm = t
      }
      const lead = fr ? 'Rotor ' : 'Drum '
      turn(
        'Carrier',
        cast,
        [
          [21, -34],
          [34, -34],
          [37, -31],
          [37, 29],
          [39, 31],
          [62, 32],
          [65, 35],
          [65, 47],
          [64, 51],
          [61, 53],
          [38, 53],
          [35, 55],
          [21, 55],
        ],
        64,
      )
      if (fr) bolt(lead + 'spindle', satin, 0, 0, -34, 55, 21, 40)
      turn(
        lead + 'hub seat',
        face,
        [
          [35, 53],
          [65, 53],
          [65, 55],
          [64, 56],
          [35, 56],
        ],
        64,
      )
      for (let i = 0; i < 4; i++) {
        const a = (tau * i) / 4
        bolt(lead + 'stud', steel, a, 57, fr ? 1 : 20, 62, 5.5, 12)
        bolt(lead + 'stud shoulder', cast, a, 57, 28, 34, 8, 12)
      }
      if (fr) {
        // Solid disc, 215 mm OD and 10 mm section, 86 mm centre bore.
        turn(
          'Rotor',
          face,
          [
            [67, -11],
            [70, -11],
            [106.6, -11],
            [107.5, -10.1],
            [107.5, -1.9],
            [106.6, -1],
            [70, -1],
            [67, -1],
          ],
          112,
        )
        turn(
          'Rotor hub flange',
          cast,
          [
            [36.8, 22],
            [58, 22],
            [60, 24],
            [60, 30],
            [58, 32],
            [36.8, 32],
          ],
          72,
        )
        turn('Rotor hat', cast, [
          [43, 15],
          [60, 15],
          [61, 13],
          [61, -8],
          [63, -11],
          [67, -11],
          [67, -1],
          [66, 1],
          [66, 17],
          [64, 21],
          [61, 22],
          [43, 22],
        ])
        for (const r of [70, 104.9])
          turn('Rotor wear edge', satin, [
            [r, -1],
            [r + 0.52, -1],
            [r + 0.52, -0.88],
            [r, -0.88],
          ])
        for (let j = 0; j < 4; j++) {
          const a = (j * PI) / 2 + 0.38
          bolt('Rotor fixing', satin, a, 51, 21.6, 23.3, 6, 16)
          bolt('Rotor recess', seal, a, 51, 23.1, 23.5, 2.8, 6)
        }
        const A = 1.36
        arc('Caliper splash shield', graphite, A + 0.82, A + tau - 0.82, 45, 113, -15, 1.3, 78)
        path(
          g,
          'Caliper shield lip',
          black,
          seq(72, (u) => p(A + 0.82 + (tau - 1.64) * u, 113, -14)),
          1.65,
        )
        for (const h of [-11.32, 9.25]) {
          arc('Caliper pad', lining, A - 0.6, A + 0.6, 70, 105, h, h < 0 ? 9.7 : 9.95)
          arc('Caliper pad backing', cast, A - 0.64, A + 0.64, 68, 106, h < 0 ? -21 : 14.15, 5)
        }
        // The two arched bridges pass over the disc edge, leaving an inspection slot.
        arc('Caliper', cal, A - 0.48, A + 0.48, 77, 118, 22, 7.8)
        arc('Caliper carrier', cast, A - 0.73, A + 0.73, 75, 117, -26.2, 9)
        for (const d of [-1, 1]) {
          const angle = A + 0.32 * d
          arc('Caliper bridge', cal, angle - 0.15, angle + 0.15, 110, 126, 21.8, 56.2, 10)
          arc('Caliper casting rib', cal, angle - 0.08, angle + 0.08, 85, 118, 24, 3.4, 7)
          const a = A + 0.69 * d
          arc('Caliper anchor', cast, a - 0.075, a + 0.075, 73, 116, -14, 14, 7)
          arc('Caliper ear', cast, a - 0.065, a + 0.065, 110, 118, 14, 40, 7)
          bolt('Caliper slider', steel, a, 94, -43, -24, 6.5)
          bolt('Caliper pin head', satin, a, 94, -48, -42, 8, 6)
          for (let i = 0; i < 3; i++) bolt('Caliper boot', seal, a, 94, -41 + i * 4, -38 + i * 4, 8.5, 14)
        }
        bolt('Caliper piston housing', cal, A, 89, -55, -26, 24, 36)
        bolt('Caliper piston cap', cast, A, 89, -57, -54, 17, 28)
        bolt('Caliper bleed nipple', satin, A - 0.24, 102, -50, -33, 4, 6)
        bolt('Caliper dust cap', seal, A - 0.24, 102, -54, -49, 4.4, 12)
        path(
          g,
          'Caliper pad clip',
          steel,
          [p(A - 0.5, 95, 21), p(A - 0.39, 93, 24), p(A, 87, 24), p(A + 0.39, 93, 24), p(A + 0.5, 95, 21)],
          1.3,
          false,
          true,
        )
      } else {
        // Open-backed drum with a machined 180 mm internal braking surface.
        turn('Drum', cast, [
          [90, -30],
          [96, -30],
          [99, -28],
          [99, -24],
          [97, -22],
          [97, 6],
          [101, 9],
          [101, 15],
          [98, 18],
          [81, 19],
          [74, 23],
          [70, 30],
          [67, 34],
          [65.5, 34],
          [65.5, 30],
          [70, 21],
          [78, 14],
          [87, 12],
          [90, 10],
        ])
        turn(
          'Drum hub flange',
          cast,
          [
            [37, 22],
            [68, 22],
            [70.5, 25],
            [68, 33],
            [62, 33],
            [37, 31],
          ],
          72,
        )
        turn('Drum friction track', face, [
          [89.95, -29],
          [90.15, -29],
          [90.15, 10],
          [89.95, 10],
        ])
        turn('Drum fixed backplate', graphite, [
          [39, -32],
          [101, -32],
          [102, -30],
          [102, -24],
          [100, -24],
          [100, -30],
          [39, -30],
        ])
        for (let d of [-1, 1]) {
          const a = (d * PI) / 2
          arc('Drum fixed shoe', lining, a - 1.13, a + 1.13, 84, 89.6, 5.5, 31, 36)
          arc('Drum fixed shoe table', satin, a - 1.19, a + 1.19, 81, 84, 5.5, 31, 36)
          arc('Drum fixed shoe web', cal, a - 1.22, a + 1.22, 61, 82, -8, 4, 36)
          bolt('Drum fixed retaining pin', steel, a, 71, -33, 1, 3)
          bolt('Drum fixed shoe cup', cast, a, 71, -5, 1, 8)
          const h = d * 61
          path(
            g,
            'Drum fixed return spring',
            spring,
            seq(86, (u) => local(73 * (u - 0.5), h + 3 * cos(tau * u * 12), -3 + 3 * sin(tau * u * 12))),
            0.86,
          )
          cyl(g, 'Drum fixed piston', steel, local(21 * d, 73, -10), local(36 * d, 73, -10), 7, 16)
          cyl(g, 'Drum fixed boot', seal, local(19 * d, 73, -10), local(26 * d, 73, -10), 9, 16)
        }
        cyl(g, 'Drum fixed cylinder', cast, local(-21, 73, -10), local(21, 73, -10), 12, 24)
        box(g, 'Drum fixed anchor', cast, local(0, -72, -11), [63, 14, 18], 3)
        for (let j = 0; j < 2; j++) bolt('Drum balance screw', satin, j * PI + 0.45, 81, 18.5, 20.5, 5, 12)
      }
    }
}
