// Surface dimensions from the Maruti 800 0.8 Brembo application listing:
// https://www.bremboparts.com/europe/en/catalogue/maruti-800-0-8/000008562-1
// Carrier castings and brackets are an illustrative fit to the model's wheels.
import { arcBody, turned } from './wheel-finish.mjs'
export function buildBrakes({
  car,
  add,
  mat,
  grid,
  box,
  cyl,
  path,
  seq,
  satin,
  steel,
  graphite,
  seal,
  black,
}) {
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
      const { x, y, z } = g.position
      const p = (a, r, h) => [x + r * sin(a), y + r * cos(a), z + s * h]
      const local = (u, v, h) => [x + u, y + v, z + s * h]
      const bolt = (n, m, a, r, h, k, d, N = 20) => cyl(g, n, m, p(a, r, h), p(a, r, k), d, N)
      const turn = (n, m, section, N = 88, frame = p) => add(g, n, turned(section, N, frame), m)
      const offset = (a, r) => (t, rad, h) => local(r * sin(a) + rad * sin(t), r * cos(a) + rad * cos(t), h)
      const forging = (n, m, a, b, r, R, h, t, N = 15, f = 2) =>
        add(g, n, arcBody(p, a, b, r, R, h, t, N, f), m)
      function arc(n, m, a, b, r, R, h, t, N = 24) {
        const part = grid(g, n, m, N, 3, (u, v) => p(a + (b - a) * u, r + (R - r) * v, h), [0, 0, s])
        part.geometry.userData.mm = t
      }
      const lead = fr ? 'Rotor ' : 'Drum '
      turn(
        'Carrier',
        cast,
        [
          [21, -33.5],
          [21.8, -34],
          [33, -34],
          [34, -33.8],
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
          [34.3, 55],
          [22.2, 55],
          [21.5, 54.85],
          [21, 54.45],
        ],
        64,
      )
      if (fr) {
        bolt(lead + 'spindle', satin, 0, 0, -34.2, 55, 21, 48)
        bolt('Rotor nose washer', steel, 0, 0, 54.95, 57.2, 22.5, 48)
        bolt('Rotor spindle nut', cal, 0, 0, 57.1, 68.6, 17.2, 6)
        bolt('Rotor stub end', cast, 0, 0, 68.5, 73.2, 10.7, 24)
        turn(
          'Rotor spindle retainer',
          satin,
          [
            [10.4, 68],
            [13.5, 68],
            [13.4, 69.6],
            [13, 70.3],
            [10.4, 70.3],
          ],
          24,
        )
        cyl(g, 'Rotor cotter bar', steel, local(-15, 0, 71.4), local(15, 0, 71.4), 1.15, 10)
      }
      turn(
        lead + 'hub seat',
        face,
        [
          [35, 53],
          [65, 53],
          [65, 55],
          [64, 56],
          [63.5, 56],
          [36, 56],
          [35.2, 55.65],
          [35, 55.3],
        ],
        64,
      )
      for (let i = 0; i < 4; i++) {
        const a = (tau * i) / 4
        const h = fr ? 1 : 20
        turn(
          lead + 'stud',
          steel,
          [
            [0, h],
            [5.5, h],
            [5.5, 57.6],
            [5.15, 58.1],
            [5.5, 58.7],
            [5.5, 59.3],
            [5.15, 59.8],
            [5.5, 60.3],
            [5.5, 61.5],
            [5, 61.9],
            [4.6, 62],
            [3.9, 62],
            [0, 62],
          ],
          18,
          offset(a, 57),
        )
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
            [105.5, -11],
            [106.6, -11],
            [107.5, -10.1],
            [107.5, -1.9],
            [106.6, -1],
            [105.5, -1],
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
        forging('Caliper', cal, A - 0.48, A + 0.48, 77, 118, 22, 7.8)
        forging('Caliper carrier', cast, A - 0.73, A + 0.73, 75, 117, -26.2, 9)
        for (const d of [-1, 1]) {
          const angle = A + 0.32 * d
          forging('Caliper bridge', cal, angle - 0.15, angle + 0.15, 110, 126, 21.8, 56.2, 10)
          forging('Caliper casting rib', cal, angle - 0.08, angle + 0.08, 85, 118, 24, 3.4, 7)
          const a = A + 0.69 * d
          forging('Caliper anchor', cast, a - 0.075, a + 0.075, 73, 116, -14, 14, 7)
          forging('Caliper ear', cast, a - 0.065, a + 0.065, 110, 118, 14, 40, 7)
          bolt('Caliper slider', steel, a, 94, -43, -24, 6.5)
          bolt('Caliper pin head', satin, a, 94, -48, -42, 8, 6)
          // One folded sleeve over each guide pin, clamped at both ends.
          turn(
            'Caliper boot',
            seal,
            [
              [6.2, -42],
              [7.8, -42],
              [8.6, -41.6],
              [8.7, -40],
              [7.4, -39],
              [7.4, -38.1],
              [8.7, -37.5],
              [8.7, -36],
              [7.5, -35.5],
              [7.5, -34.8],
              [8.5, -34],
              [8.4, -32],
              [6.2, -31.7],
            ],
            18,
            offset(a, 94),
          )
          bolt('Caliper guide washer', steel, a, 94, -43.5, -41.8, 9.3, 18)
        }
        turn(
          'Caliper piston housing',
          cal,
          [
            [0, -55],
            [18, -55],
            [21, -54.7],
            [22.6, -53.3],
            [23.6, -51.8],
            [24, -48],
            [24, -39],
            [25, -36],
            [26, -35],
            [26, -30],
            [0, -30],
          ],
          40,
          offset(A, 89),
        )
        bolt('Caliper piston cap', cast, A, 89, -57, -54, 17, 28)
        bolt('Caliper bleed nipple', satin, A - 0.24, 102, -50, -33, 4, 6)
        turn(
          'Caliper dust cap',
          seal,
          [
            [0, -55.3],
            [3.5, -55.2],
            [4.5, -54.4],
            [4.8, -50],
            [5.1, -49.7],
            [5, -48.8],
            [4.6, -48.2],
            [0, -48.2],
          ],
          16,
          offset(A - 0.24, 102),
        )
        path(
          g,
          'Caliper bleeder tether',
          seal,
          [
            p(A - 0.24, 98, -50),
            p(A - 0.29, 94, -53),
            p(A - 0.34, 94, -48),
            p(A - 0.29, 98, -42),
            p(A - 0.24, 99, -42),
          ],
          0.88,
          false,
          true,
        )
        bolt('Caliper hose boss', cal, A + 0.2, 83, -53, -32, 9.5, 20)
        bolt('Caliper banjo', satin, A + 0.2, 83, -61, -52, 9, 24)
        bolt('Caliper union hex', steel, A + 0.2, 83, -66, -60, 7.8, 6)
        path(
          g,
          'Caliper feed elbow',
          satin,
          [
            p(A + 0.2, 83, -56),
            p(A + 0.31, 83, -56),
            p(A + 0.48, 77, -58),
            p(A + 0.52, 70, -61),
            p(A + 0.52, 59, -66),
          ],
          3.1,
          false,
          true,
        )
        cyl(g, 'Caliper pipe union', steel, p(A + 0.52, 63, -64), p(A + 0.52, 56, -67), 5.7, 6)
        path(
          g,
          'Caliper flex hose',
          seal,
          [
            p(A + 0.52, 57, -66),
            local(48, -17, -74),
            local(51, 5, -88),
            local(60, 28, -107),
            local(55, 40, -119),
            local(35, 44, -123),
          ],
          4.4,
          false,
          true,
        )
        cyl(g, 'Caliper hose ferrule', satin, local(28, 44, -124), local(43, 44, -121.5), 6.4, 18)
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
        for (const h of [-17, -9, -1])
          turn(
            'Drum casting rib',
            cast,
            [
              [96.7, h - 1.9],
              [98.5, h - 1.4],
              [99.4, h - 0.7],
              [99.4, h + 0.7],
              [98.5, h + 1.4],
              [96.7, h + 1.9],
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
        // Deep-drawn backplate ribs, shoe retainers and cylinder hardware.
        // These stay with the axle when the drum rotates.
        for (const r of [55, 92])
          turn(
            'Drum fixed press rib',
            graphite,
            [
              [r - 3, -31.8],
              [r - 2.2, -33],
              [r - 1, -34],
              [r + 1, -34],
              [r + 2.2, -33],
              [r + 3, -31.8],
            ],
            72,
          )
        for (let i = 0; i < 4; i++) {
          const a = PI / 4 + (i * PI) / 2
          bolt('Drum fixed plate washer', cast, a, 47.5, -34.8, -31.7, 6.5, 16)
          bolt('Drum fixed plate fixing', satin, a, 47.5, -39.5, -34.5, 5.1, 6)
        }
        box(g, 'Drum fixed cylinder saddle', cast, local(0, 73, -28), [44, 21, 19], 4)
        for (const j of [-1, 1])
          cyl(g, 'Drum fixed cylinder bolt', satin, local(j * 16, 73, -42), local(j * 16, 73, -36), 5, 6)
        bolt('Drum fixed inlet', steel, 0, 73, -44, -37, 6.5, 6)
        bolt('Drum fixed bleeder', satin, 0.09, 78, -48, -36, 3.7, 6)
        bolt('Drum fixed bleed cover', seal, 0.09, 78, -51, -46, 4.3, 14)
        box(g, 'Drum fixed inspection lip', cast, local(0, -72, -33), [27, 14, 3], 1.4)
        box(g, 'Drum fixed inspection bung', seal, local(0, -72, -35), [23, 11, 4], 1.8)
        for (let d of [-1, 1]) {
          const a = (d * PI) / 2
          arc('Drum fixed shoe', lining, a - 1.13, a + 1.13, 84, 89.6, 5.5, 31, 36)
          arc('Drum fixed shoe table', satin, a - 1.19, a + 1.19, 81, 84, 5.5, 31, 36)
          forging('Drum fixed shoe web', cal, a - 1.22, a + 1.22, 61, 82, -8, 4, 32, 0.92)
          bolt('Drum fixed retaining pin', steel, a, 71, -36, 1, 3)
          bolt('Drum fixed shoe anchor', cast, a, 71, -35.4, -31.7, 6.6, 16)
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
