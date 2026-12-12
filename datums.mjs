// Chassis coordinates in mm, rearward X, right Y and up Z. Origin at ground on the length centreline.
// Priors register the undetermined rigid transforms and missing degrees of freedom to the skin.
const start = {
  M: [1155, -402, 1304],
  O: [1500, -594.5, 916],
  P: [1550, -525, 673],
  Q: [1530, 0, 586],
  R: [1530, 320, 586],
  S: [718, -465, 1328],
  T: [228, -588, 387],
  U: [1020, -588, 665],
  V: [715, -586, 379],
  A: [-1440, 420, 680],
  B: [-854, 581, 850],
  C: [-981, 390, 780],
  D: [-1040, 262, 320],
  E: [-1490, 0, 325],
  F: [-825, 0, 691],
  G: [-215, 458, 1310],
  H: [-732, -579, 930],
  I: [-676, 588, 934],
  J: [216, 587, 302],
  K: [260, 467.5, 1313],
  L: [-675, 589.5, 872],
}
export const spans = (
  'Mm804 MQ910 Om1123 MO552 Oo1189 Pp1050 Rm790 Ss930 Tt1176 Uu1176 Vv1172 ST987 SU725 SV891 TU818 TV487 UV387 ' +
  'Aa840 Ab1148 AC472 AB608 Bb1162 Cc780 Cb970 Cd853 CE790 DE544 Dd524 DF666 EF759 GH1195 Ii1176 IJ718 IK1260 IL643 Jj1174 JL852 JK875 Kk935 KL826 Ll1179'
)
  .split(' ')
  .map((s) => [s[0], s[1], +s.slice(2)])
// On 9-20 L is the upper jamb point and I the lower forward point.
start.I = [-611, 588, 310]
start.L = [-650, 589.5, 915]
start.J = [109, 587, 300]
start.K = [160, 467.5, 1250]
const points = structuredClone(start)
export function datum(k) {
  const [x, y, z] = points[k.toUpperCase()]
  return [x, k === k.toUpperCase() ? y : -y, z]
}
export const renderPoint = (k) => {
  let [x, y, z] = datum(k)
  return [x, z, -y]
}
export function residuals() {
  return spans.map(([a, b, d]) => Math.hypot(...datum(a).map((v, i) => v - datum(b)[i])) - d)
}
// Alternating distance projections, anneal prior weight. Mirror partners share one variable.
for (let step = 0; step < 2400; step++) {
  for (const [a, b, d] of spans) {
    if ((a === 'A' && b === 'b') || (a === 'C' && b === 'b')) continue // redundant diagonals checked separately
    const v = datum(a).map((x, i) => x - datum(b)[i]),
      l = Math.hypot(...v)
    for (const k of [a, b]) {
      let key = k.toUpperCase(),
        p = points[key]
      for (let i = 0; i < 3; i++) {
        if (i === 1 && 'QEF'.includes(key)) continue
        p[i] += v[i] * (d / l - 1) * (a === k ? 0.5 : -0.5) * (i === 1 && k !== key ? -1 : 1)
      }
    }
  }
  if (step < 900)
    for (const k in points)
      for (let i = 0; i < 3; i++) points[k][i] += (start[k][i] - points[k][i]) * 0.015 * (1 - step / 900)
}
