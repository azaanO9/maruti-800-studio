import { upholster, overhead } from './interior-finish.mjs'
import { buildWheels } from './wheel-finish.mjs'
import { rearWindow, buildPillar, buildShoulder, buildHatch, finishSeams, finishRear, seatRearFrame, buildRearHardware } from './rear-finish.mjs'
import { fascia } from './fascia.mjs'
import { fitFiller, hangFiller } from './filler.mjs'
import { seatRelief, tankRelief } from './relief.mjs'
import { windscreen, formCowlCorners, blendCowlCorners, rainGutter } from './screen.mjs'
import { services } from './services.mjs'
import { powertrain } from './powertrain.mjs'
import { buildBIW } from './monocoque.mjs'
import { buildFittings } from './fittings.mjs'
import { buildBrakes } from './brakes.mjs'
import { buildChassis } from './chassis.mjs'
import { buildLamps } from './lamps.mjs'
import { sideHardware, fitWheelhouseReturns, sideNormals, coverPostToe } from './side-finish.mjs'
import { buildWings } from './wings.mjs'
import { buildAprons } from './aprons.mjs'
import { formNose, formScuttle, fitBonnetHinges } from './front-finish.mjs'
import { pressBonnet, buildBonnetStay, washerBranches } from './bonnet.mjs'
import { buildHatchStays } from './hatch-stays.mjs'
import { rearLining } from './rear-lining.mjs'
import { buildAccessory } from './accessory.mjs'
import { giveThickness } from './solids.mjs'
import { trimCabin } from './cabin.mjs'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export const car = new T.Group(),
  joints = {}
car.name = 'Maruti Suzuki 800 Type 3'
car.scale.setScalar(0.001)
const { sin, cos, PI, sqrt, abs, min, max, pow } = Math,
  tau = PI * 2,
  L = (a, b, t) => a + (b - a) * t,
  V = (p) => new T.Vector3(...p)
function mat(name, color, roughness = 0.4, metalness = 0.08, opacity = 1) {
  const Material = name === 'Pearl ivory' ? T.MeshPhysicalMaterial : T.MeshStandardMaterial
  return new Material({
    name,
    color,
    roughness,
    metalness,
    side: T.DoubleSide,
    opacity,
    transparent: opacity < 1,
    depthWrite: opacity == 1,
  })
}
export const paint = mat('Pearl ivory', 0xe5e6df, 0.19, 0.18),
  lamp = mat('Reflector', 0xdce2e6, 0.18, 0.76)
paint.clearcoat = 0.68
paint.clearcoatRoughness = 0.139
const black = mat('ABS', 0x24272a, 0.39),
  seal = mat('Seal', 0x101114, 0.68),
  voids = mat('Cavity', 0x050608, 0.9),
  rub = mat('Tire', 0x191a1c, 0.74),
  steel = mat('Stamped alloy', 0xb3b6b8, 0.31, 0.72),
  chrome = mat('Chrome', 0xdfe2e4, 0.13, 0.94),
  glass = mat('Tint', 0x445951, 0.085, 0.4, 0.46),
  lens = mat('Crystal', 0xe1ebee, 0.09, 0.45, 0.17),
  red = mat('Ruby', 0xb4090e, 0.23, 0.24),
  amber = mat('Amber', 0xff6808, 0.23, 0.24),
  cloth = mat('Velour', 0x555963, 0.97),
  dark = mat('Graphite', 0x30333a, 0.69)
function group(name, p = [0, 0, 0], parent = car) {
  let g = new T.Group()
  parent.add(g)
  g.name = name
  g.position.set(...p)
  return g
}
function joint(name, p) {
  return (joints[name] = group(name, p))
}
function add(g, n, geo, m, p = [0, 0, 0]) {
  let o = new T.Mesh(geo, m)
  o.name = n
  o.position.copy(V(p).sub(g.position))
  g.add(o)
  o.castShadow = !m.transparent
  o.receiveShadow = true
  return o
}
function box(g, n, m, p, d, r = 3) {
  return add(
    g,
    n,
    r
      ? new RoundedBoxGeometry(...d, r > 25 ? 4 : r > 7 ? 2 : 1, Math.min(r, 0.47 * Math.min(...d)))
      : new T.BoxGeometry(...d),
    m,
    p,
  )
}
function cyl(g, n, m, a, b, r, k = 32, r2 = r) {
  let v = V(b).sub(V(a)),
    o = add(g, n, new T.CylinderGeometry(r2, r, v.length(), k), m, V(a).lerp(V(b), 0.5).toArray())
  o.quaternion.setFromUnitVectors(V([0, 1, 0]), v.normalize())
  return o
}
function path(g, n, m, pts, r, loop = false, smooth = false) {
  let curve
  curve = new T.CatmullRomCurve3(pts.map(V), loop)
  // Resolve the circumference of weatherstrips, handles and plumbing
  // by their physical size. Use an even ring for paired quad end caps.
  const radial = r >= 19 ? 20 : r >= 8 ? 16 : r >= 3.8 ? 12 : r >= 2.4 ? 10 : 8
  return add(g, n, new T.TubeGeometry(curve, smooth ? pts.length * 5 : pts.length, r, radial, loop), m)
}
function grid(g, n, m, w, h, f, dir) {
  let a = [],
    ix = [],
    uv = [],
    geo = new T.BufferGeometry()
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      a.push(...f(i / w, j / h))
      uv.push(i / w, j / h)
    }
  let point = (i) => new T.Vector3().fromArray(a, i * 3),
    i = Math.floor(h / 2) * (w + 1) + Math.floor(w / 2),
    p = point(i)
  let rev =
    point(i + 1)
      .sub(p)
      .cross(point(i + w + 1).sub(p))
      .dot(V(dir)) < 0
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let b = j * (w + 1) + i,
        c = b + w + 1
      ix.push(...(rev ? [b, c, c + 1, b, c + 1, b + 1] : [b, b + 1, c + 1, b, c + 1, c]))
    }
  geo.setIndex(ix)
  geo.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  geo.userData.quad = true
  geo.userData.gridCols = w + 1
  geo.userData.gridRows = h + 1
  return add(g, n, geo, m)
}
const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)),
  up = [0, 1, 0],
  front = [-1, 0, 0],
  rear = [1, 0, 0]
function profile(a, x) {
  for (let i = 1; i < a.length; i++)
    if (x <= a[i][0]) return L(a[i - 1][1], a[i][1], max(0, (x - a[i - 1][0]) / (a[i][0] - a[i - 1][0])))
  return a.at(-1)[1]
}
const F = -1090,
  R = 1085
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import fontdata from 'three/examples/fonts/helvetiker_regular.typeface.json' with { type: 'json' }
const font = new FontLoader().parse(fontdata)
function label(g, str, p, size, sign, m) {
  let geo = new TextGeometry(str, {
    font,
    size,
    depth: size < 14 ? 0.52 : 1.6,
    curveSegments: 5,
    bevelEnabled: true,
    bevelThickness: size < 14 ? 0.1 : 0.6,
    bevelSize: size < 14 ? 0.09 : 0.6,
    bevelSegments: 2,
  })
  geo.center()
  let mesh = add(g, str, geo, m, p)
  mesh.rotation.y = (sign * PI) / 2
  return mesh
}

// Cubic Hermite interpolation with a monotone slope at each measured station.
function cubic(a, x) {
  let i = 0
  while (i < a.length - 2 && x > a[i + 1][0]) i++
  const slope = (j) => (a[j + 1][1] - a[j][1]) / (a[j + 1][0] - a[j][0]),
    m = (j) => {
      if (!j) return slope(0)
      if (j == a.length - 1) return slope(j - 1)
      let p = slope(j - 1),
        q = slope(j)
      return p * q > 0 ? (2 * p * q) / (p + q) : 0
    }
  let h = a[i + 1][0] - a[i][0],
    t = clamp((x - a[i][0]) / h)
  return L(a[i][1], a[i + 1][1], t * t * (3 - 2 * t)) + h * t * (1 - t) * ((1 - t) * m(i) - t * m(i + 1))
}
const clamp = (x) => min(1, max(0, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  bump = (x) => Math.exp(-x * x),
  mix = (a, b, t) => a.map((v, i) => L(v, b[i], t))
const graphite = mat('Charcoal moulding', 0x222428, 0.45),
  warm = mat('Dove', 0x898780, 0.78),
  plastic = mat('Basalt', 0x414548, 0.56),
  satin = mat('Zinc', 0x909393, 0.39, 0.68),
  ivory = mat('Dial', 0xe9e1cc, 0.47),
  signal = mat('Rear stop', 0x9c0408, 0.19, 0.25)
export const optical = mat('Reflector facets', 0x989a9e, 0.18, 0.84)
export { signal, amber, glass }
// Half-breadths from paired front and rear wireframe stations. The stock
// side panels retain a soft tumblehome above the stamped shoulder crease.
const widths = [
  [205, 646],
  [238, 663],
  [265, 678],
  [327, 689],
  [384, 696],
  [453, 700],
  [467, 700],
  [481, 705],
  [487, 708],
  [500, 709],
  [593, 714],
  [687, 716],
  [755, 714],
  [797, 710],
  [809, 708],
  [824, 703],
  [853, 693],
  [895, 678],
  [931, 661],
  [1050, 616],
  [1150, 577],
  [1200, 558],
  [1260, 535],
  [1300, 516],
  [1338, 493],
  [1365, 469],
  [1390, 425],
]
function width(x, y) {
  // Short front overhang has more taper than the rear, below the glass.
  const frontTaper = smooth((-790 - x) / 929)
  const rearTaper = smooth((x - 1100) / 526)
  return cubic(widths, y) - (41 * frontTaper + 22 * rearTaper) * (1 - 0.55 * smooth((y - 770) / 160))
}
const archSpec = (x) => (x === F ? [320, 327, 2.09] : [332, 304, 2.91])
function bottom(x) {
  const centre = x < 0 ? F : R
  const [a, b, e] = archSpec(centre),
    d = abs(x - centre)
  return d < a ? 266 + b * pow(1 - pow(d / a, e), 1 / e) : 266
}
const shutlines = [
  [
    [266, -690],
    [305, -698],
    [411, -713],
    [542, -724],
    [657, -726],
    [726, -724],
    [804, -717],
    [854, -707],
    [910, -685],
  ],
  [
    [266, 204],
    [480, 206],
    [620, 211],
    [700, 217],
    [805, 223],
    [920, 232],
  ],
  [
    [266, 1055],
    [570, 1059],
    [596, 1075],
    [606, 1082],
    [625, 1087],
    [699, 1098],
    [751, 1101],
    [815, 1100],
    [931, 1084],
  ],
]
const cutX = (i, y) => cubic(shutlines[i], y)
function sideCrease(x) {
  return cubic(
    [
      [-1570, 712],
      [-1300, 741],
      [-1110, 764],
      [-723, 800],
      [222, 812],
      [985, 823],
      [1430, 833],
      [1540, 829],
    ],
    x,
  )
}
const topLine = [
  [-1600, 688],
  [-1583, 719],
  [-1555, 743],
  [-1470, 775],
  [-1300, 821],
  [-1080, 870],
  [-877, 901],
  [-754, 908],
  [-695, 910],
  [220, 923],
  [1060, 931],
  [1440, 932],
  [1490, 916],
  [1540, 873],
  [1570, 824],
  [1580, 790],
]
function belt(x) {
  return cubic(topLine, x)
}
let hood = joint('Bonnet', [-841, 894, 0]),
  boot = joint('Tailgate', [1184, 1366, 0])
function bonnet(u, v) {
  let t = v * 2 - 1,
    z = t * L(578, 610, u),
    x = L(-1601 + 37 * t * t, -915, u)
  // The outer fold is continuous from the lamp top to the scuttle.
  const leading = 1 - smooth(u / 0.11)
  const crown = (1 - t * t) * (19 + 3.2 * sin(u * PI))
  const rolledNose = 710 + 7 * t * t + 27 * pow(u / 0.11, 0.68)
  const rib = (3.2 * bump((abs(t) - 0.923) / 0.048) - 2 * bump((abs(t) - 0.854) / 0.059)) * smooth(u / 0.13)
  const y = L(belt(x) + crown + rib, rolledNose, leading)
  return [x, y, z]
}
grid(hood, 'Bonnet skin', paint, 124, 126, bonnet, up)
// A folded lip keeps the outer surface continuous. Recess the rubber under
// the sheet, leaving one crisp gap between the lid and each wing flange.
for (let i = 0; i < 4; i++) {
  const long = i > 1, s = i % 2 ? 1 : -1
  const rim = (u) => long ? bonnet(u, i - 2) : bonnet(i, u)
  grid(hood, 'Rolled edge', paint, long ? 124 : 126, 8, (u, v) => {
    const p = rim(u)
    p[1] -= (i === 0 ? 2.15 : 4.3) * (1 - (1 - v) ** 4)
    p[long ? 2 : 0] -= s * ((long ? 7.4 : 11) * v ** 2 - 0.68 * sin(2 * PI * v))
    return p
  }, long ? [0, 0, s] : [s, 0, 0]).geometry.userData.mm = .84
  if (long) path(hood, 'Shut line', seal, seq(124, u => {
    const [x, y, z] = rim(u)
    return [x, y - 4.8, z + 1.25 * s]
  }), 1.95)
}
pressBonnet({hood,paint,bonnet,add})
for (let z of [-263, 263]) {
  let [x, y] = bonnet(0.76, (1 + z / 605) / 2)
  box(hood, 'Washer seat', seal, [x, y + .15, z], [23, 3.5, 14], 1.6).rotation.z = .164
  box(hood, 'Washer nozzle', black, [x, y + 3.5, z], [21, 8.25, 12.7], 4).rotation.z = .164
  cyl(hood, 'Washer jet', satin, [x + 8.3, y + 5.8, z], [x + 10.65, y + 6.62, z], 1.95, 16)
  cyl(hood, 'Washer bore', voids, [x + 10.48, y + 6.55, z], [x + 10.97, y + 6.72, z], .82, 12)
}
function roof(u, v) {
  let t = 2 * v - 1
  return [
    L(-293 + 46 * t * t, 1194 - 32 * t * t, u),
    1405 -
      16 * t * t -
      15 * t ** 8 -
      5 * t ** 14 -
      cubic(
        [
          [0, 49],
          [0.065, 21],
          [0.22, 6],
          [0.47, 0],
          [0.78, 7],
          [0.94, 18],
          [1, 35],
        ],
        u,
      ),
    t * (469 + 13 * sin(PI * u)),
  ]
}
grid(car, 'Roof', paint, 160, 120, roof, up)
// Rounded perimeter in surface coordinates
function ring(f, r = 0.08, arc = 5, run = 20) {
  let pts = []
  for (let k = 0; k < 4; k++) {
    let a = (k * tau) / 4,
      x = k == 0 || k == 3 ? 1 - r : r,
      y = k < 2 ? 1 - r : r
    for (let j = 0; j <= arc; j++) {
      let b = a + (j * PI) / (2 * arc)
      pts.push(f(x + r * cos(b), y + r * sin(b)))
    }
    let p = [x + r * cos(a + PI / 2), y + r * sin(a + PI / 2)]
    for (let j = 1; j < run; j++)
      pts.push(f(p[0] + ((1 - 2 * r) * -cos(a) * j) / run, p[1] - ((1 - 2 * r) * sin(a) * j) / run))
  }
  return pts
}
// Shared shut face of the fixed A post and the sliding-glass door frame.
// The frame used to share the pillar's X coordinates, crossing its skin
// as the belt rises. Measure the reveal at equal heights instead.
function postEdge(v) {
  const low = 1 - smooth(v/.18), high = smooth((v-.85)/.15)
  return [-682 + 464*v + 17*v**8 - 5.4*low,
    L(belt(-682),1339,v) + (belt(-687.4)-belt(-682))*low - high]
}
const headerY = x => 1338 + (x + 201)/1320
// Round the change in slope where the raked post meets the roof.
// The same bend belongs to the fixed steel, rubber and moving flange.
function turnHeader(p) {
  const q = 1 - abs(p[0] + 201) / 57
  if (q > 0 && p[1] > 1200) {
    const y = p[1] - 10.2*q*q
    p[2] += Math.sign(p[2]) * (width(p[0],y) - width(p[0],p[1]))
    p[1] = y
  }
  return p
}
function openingY(x) {
  if (x >= -201) return headerY(x)
  let t = 1
  for (let i = 0; i < 4; i++) t += (x-postEdge(t)[0])/(464+136*t**7)
  return postEdge(t)[1]
}
function doorRim(f, front, u, v) {
  const [x] = f(u,v)
  const h = v - (1339 - headerY(x) + 3.65)*v**7/(1339 - belt(x))
  const p = f(u,h)
  if (front && u < .064) {
    const [a,y] = f(0,h)
    let t = h
    for (let k = 0; k < 2; k++) t += (y - postEdge(t)[1])/(1339 - belt(-682))
    p[0] += (postEdge(t)[0] + 5.4 - a) * (1 - smooth(u/.064))
  }
  // Fair the leading frame's corner through the same tangent as the
  // header. Its outer parameter arc is too tight for the rolled shoulder.
  if (front && abs(p[0] + 201) < 48 && p[1] > 1250) {
    const y = openingY(p[0]) - 3.65
    const target = L(p[1],y,1-smooth((abs(p[0]+201)-21)/27))
    p[2] += Math.sign(p[2])*(width(p[0],target)-width(p[0],p[1]))
    p[1] = target
  }
  return front ? turnHeader(p) : p
}
function pane(g, f, dir, pad = 0.065) {
  // Evaluate the perimeter in parameter space. Interpolating across the
  // curved belt in XYZ left small triangular openings between stations.
  const flank = dir[2] !== 0 && dir[0] === 0 && dir[1] === 0
  const door = flank && g !== car
  const frameRing = flank ? ((f,r) => ring(f, r, 10, 22)) : ring
  const uvRing = frameRing((u,v)=>[u,v], g===boot ? 0.002 : 0.006)
  const inner = frameRing((u, v) => f(L(pad, 1 - pad, u), L(pad, 1 - pad, v)), 0.085)
  function sample(a, u) {
    let i = (u * a.length) | 0
    return a[i % a.length].map((x, k) => L(x, a[(i + 1) % a.length][k], u * a.length - i))
  }
  grid(
    g,
    'Window surround',
    paint,
    g===boot ? 500 : flank ? 384 : 200,
    12,
    (u,v)=>{
      const coords = sample(uvRing,u)
      const rim = door ? doorRim(f, g.name.startsWith('Front '), ...coords) : f(...coords)
      const inside=sample(inner,u)
      const p=rim.map((x,i)=>L(x,inside[i],v)+dir[i]*(g===boot ? 1.45 : 2.4)*sin(v*PI))
      if (door && g.name.startsWith('Front ') && rim[1] > 1210) {
        const ease = bump((rim[0]+201)/81)
        const crown = width(p[0],p[1]) + L(abs(rim[2])-width(rim[0],rim[1]),
          abs(inside[2])-width(inside[0],inside[1]),v) + 1.5*sin(v*PI)
        p[2] = L(p[2],dir[2]*crown,ease)
      }
      // Roll the door glass frame behind the lower pressing. The small lap
      // closes the line between their differently spaced boundary samples.
      if (flank && g!==car) {
        const overlap = (1-smooth(coords[1]/.022))*(1-v)**5
        p[1] -= 1.4*overlap
        p[2] -= dir[2]*.28*overlap
      }
      return p
    },
    dir,
  )
  path(g, 'Weatherstrip', seal, inner, flank ? 7.1 : 8, true, flank)
  path(
    g,
    'Rubber bead',
    graphite,
    inner.map((p) => p.map((x, i) => x + dir[i] * 7)),
    flank ? 2.25 : 2.7,
    true,
    flank,
  )
  grid(
    g,
    'Safety glass',
    glass,
    flank ? 64 : 44,
    flank ? 38 : 26,
    (u, v) => {
      let a = u - 0.5,
        b = v - 0.5,
        r = 0.085,
        x = max(0, abs(a) - 0.5 + r),
        y = max(0, abs(b) - 0.5 + r)
      if (x * y > 0) {
        let t = 1 - max(x, y) / Math.hypot(x, y)
        u -= Math.sign(a) * t * x
        v -= Math.sign(b) * t * y
      }
      return f(L(pad, 1 - pad, u), L(pad, 1 - pad, v))
    },
    dir,
  )
}
const wind = (u, v) => {
  let t = 2 * u - 1,
    p = mix([-874 + 105 * t * t, 918 - 14 * t * t, t * 641], roof(0, u), v)
  p[0] -= (23 - 9 * t * t) * sin(PI * v)
  p[2] += 17 * t * sin(PI * v)
  // Blend the rolled edge into the crown over the upper reveal only.
  p[1] += 222 * (1-v) * bump((1-v)/.033)
  return p
}
windscreen({ car, grid, wind, path, paint, glass, seal, graphite, front })
const back = (u, v) => {
  let t = u * 2 - 1,
    p = mix([1553 - 49 * t * t, 919 + 9 * t * t, t * 626], roof(1, u), v)
  p[0] += (32 - 11 * t * t) * sin(PI * v)
  p[2] += 18 * t * sin(PI * v)
  return p
}
rearWindow({ grid, path, seq, back, boot, paint, rear, graphite, seal, glass, L })
const transverseResidual = [
  [524, 0],
  [557, 5.8],
  [639, 15],
  [718, 21],
  [791, 24.2],
  [875, 23.4],
  [947, 20],
  [1125, 13.8],
  [1214, 13.6],
  [1300, 16.4],
  [1340, 17.8],
  [1380, 23],
  [1405, 23],
]
const shellInset = y => cubic(transverseResidual, y)
function tail(u, v) {
  const t = 2 * u - 1,
    y = L(538, 919 + 9 * t * t, v)
  // Re-entrant lens corners, lock ledge and the lower turned edge are part
  // of the skin, preserving the silhouette as the hatch rotates.
  const z = cubic(
    [
      [538, 479],
      [551, 477.5],
      [577, 479.8],
      [604, 488.3],
      [642, 502],
      [685, 522],
      [719, 541.8],
      [746, 560.3],
      [761, 571.5],
      [771, 581.8],
      [778, 594.6],
      [783, 613],
      [789, 626.5],
      [801, 633],
      [818, 635],
      [871, 632],
      [928, 626],
    ],
    y,
  )
  const x = cubic(
    [
      [538, 1573],
      [544, 1580],
      [560, 1586],
      [620, 1598],
      [692, 1600],
      [756, 1597],
      [770, 1595],
      [777, 1592.5],
      [782, 1593],
      [789, 1596],
      [810, 1596],
      [868, 1586],
      [900, 1567],
      [919, 1553],
      [928, 1545],
    ],
    y,
  )
  // Fit the rear pane and liftgate to one quadratic cross section at
  // the belt. Use the physical half breadth for crown across the lock ledge.
  const reach = x-(z*t/626)**2 * L(25,41,v)
  // Continue the window's section through the waist. The liftgate and
  // glazing then meet at the same position and with the same tangent.
  const base = 919 + 9 * t * t
  const rim = back(u, (y - base) / (roof(1, u)[1] - base))
  const blend = smooth((y - 869) / 48)
  return [L(reach, rim[0], blend), y, L(t * z, rim[2], blend)]
}
function tailLamp(s,u,v,offset=0){
  const p=tail((s+1)/2,v*.628), angle=u*PI/2
  const edge=abs(p[2])+4.6
  const wrap=width(1536,p[1])-3.8
  const q=sin(angle)
  // Flatter through the optics, then turn sharply onto the quarter.
  // Fade the change out where the casting meets the fixed shoulder.
  const roll=1+.31*q*q*(1-smooth((v-.78)/.22))
  return [1536+((p[0]-1536)*roll+offset)*cos(angle), p[1], s*L(edge,wrap+offset,q)]
}
buildHatch({ grid, boot, paint, tail, rear })
const rearEdges = {}
for(let k of [0,1]){
  // Keep the lower edge seal beside the lamp, then turn it inside the
  // hatch above the lens. The painted edge meets the fixed corner cap.
  const sign=2*k-1
  path(boot,'Tailgate gap',seal,seq(152,t=>{
    const [x,y,z]=tail(k,t)
    return [x-1.55-9*smooth((t-.611)/.018),y, z+sign*1.65]
  }),2.36)
}
grid(boot,'Lower hem',paint,140,9,(u,v)=>{
  const [x,y,z]=tail(u,0)
  return [x-31*v, y-2.5*sin(v*PI),z]
},[0,-1,0])
grid(car,'Tailgate sill seal',seal,112,7,(u,v)=>{
  const [x,,z]=tail(u,0)
  return [x-4+13*v,518+19*v,z*1.032]
},rear)
// The lettering ledge is stamped into the liftgate surface above.
buildRearHardware({ box, cyl, grid, boot, black, graphite, chrome, satin, seal, voids, rear, ring, path })
for (let s of [-1, 1]) {
  let d = [0, 0, s],
    side = (x, y, o = 0) => [x, y, s * (width(x, y) + o)],
    id = s > 0 ? 'L' : 'R'
  let a = joint('Front ' + id, [-765, 815, s * 661]),
    b = joint('Rear ' + id, [166, 815, s * 661])
  for (let [g, x0, x1, n] of [
    [car, -1570, -689, 'Wing'],
    [a, -683, 229, 'Front skin'],
    [b, 235, 1081, 'Rear skin'],
    [car, 1087, 1536, 'Quarter'],
  ]) {
    const limits = (y) =>
      g === a
        ? [cutX(0, y) + 2.4, cutX(1, y) - 2.4]
        : g === b
          ? [cutX(1, y) + 2.4, cutX(2, y) - 2.4]
          : x0 < 0
            ? [x0, cutX(0, y) - 2.4]
            : [cutX(2, y) + 2.4, x1]
    const low = (x) => max(bottom(x), x < -1280 || x > 1270 ? 527 : 266)
    // Space the columns by arc length near the two vertical arch tangents.
    // With a uniform x grid, an isolated cell ran 80 mm up the rear door.
    const stretch = (l, r, u) => {
      const tip = g === b ? R - 332 : F + 320
      if (tip <= l || tip >= r) return L(l, r, u)
      const q = g === b ? 0.548 : 0.891
      if (u < q === (g === b)) return u < q ? L(l, tip, u / q) : L(tip, r, (u - q) / (1 - q))
      const t = u < q ? (q - u) / q : (u - q) / (1 - q)
      const d = u < q ? l - tip : r - tip
      const spacing = ((1 - Math.exp(-t * 4)) / (1 - Math.exp(-4))) ** (g === b ? 1.94 : 1.15)
      return tip + d * t * spacing
    }
    let surf = (u, v) => {
      let x = L(x0, x1, u), foot = x, y
      // Three fixed-point passes keep the arch intersection on both the
      // measured shutline and the curved lower edge of the door.
      for (let k = 0; k < 3; k++) {
        y = L(low(foot), belt(x), v)
        let [l, r] = limits(y)
        // A column leaving the arch tangent must head across the panel.
        // Route it towards the belt, then fan out across the flat sheet.
        foot = stretch(l, r, u)
        if (g === b)
          x = L(foot, L(l,r,u-.128*sin(PI*u)), 1-(1-v)**1.83)
        else if (x0 < -1000) {
          const top = u < .891 ? .97*u/.891 : .97 + .03*(u-.891)/.109
          x = L(foot, L(l,r,top), 1-(1-v)**4.1)
        } else x = foot
      }
      y = L(low(foot), belt(x), v)
      const handleX = g === a ? 76 : 927,
        handleY = g === a ? 774 : 784
      const pocket =
        g == a || g == b
          ? 14 * Math.exp(-pow((x - handleX) / 85, 6) - pow((y - handleY) / 41, 4)) +
            9.5 * bump((x - handleX) / 70) * bump((y - handleY + 25) / 29)
          : 0
      const d = y - sideCrease(x),
        edge = min(u, 1 - u) * (x1 - x0)
      const pressed = 1.5 * bump(d / 7.5) - 1.85 * bump((d - 8) / 11.5) - 3.3 * smooth(d / 44)
      const barrel = 0.9 * sin(PI * u) * sin(PI * v)
      return side(x, y, pressed + barrel - pocket - 2.4 * bump(edge / 7) - 2.3 * bump((y - low(foot)) / 6))
    }
    const pocket = n === 'Quarter' && s > 0
    grid(g, n, paint, Math.ceil((x1 - x0) / (pocket ? 2 : 4)), pocket ? 176 : 112, surf, d)
    for (let i of [0, 1]) {
      let pts = seq(58, (t) => surf(i, t))
      if (g === b && i === 1) {
        pts = seq(68,t=>{
          const y=L(621,931,t)
          return side(cutX(2,y),y,-2.9-3.1*smooth((y-818)/38))
        })
      }
      if (g != car) {
        path(
          g,
          'Gap',
          seal,
          g===b && i===1 ? pts : pts.map(([x, y, z]) => [x + (i ? 2 : -2), y, z - s * 2]),
          g===b && i===1 ? 2.6 : 2.84,
        )
        grid(
          g,
          'Door return',
          paint,
          12,
          54,
          (u, v) => {
            let [x, y, z] = surf(i, v)
            return [x + (2 * i - 1) * 1.5 * sin(PI * u), y, z - s * u * 85]
          },
          [2 * i - 1, 0, 0],
        )
      }
    }
    if (g != car) {
      let x = g === a ? 76 : 927
      // The inboard lower hem also defines the edge of the card. Both go
      // through the same final arch expansion, including the trailing jamb.
      const hem = (u, v) => {
        const [X, Y, Z] = surf(u, 0)
        const lip = g===b ? smooth((X-667)/62)*v : 0
        return [X-33*lip*clamp((1085-X)/310), Y+56*lip*clamp((Y-266)/270), L(Z,s*610,v)]
      }
      grid(
        g,
        'Door card',
        plastic,
        54,
        40,
        (u, v) => {
          let [x, y, z] = surf(u, v)
          if (g===b) {
            const from = hem(u,0), to = hem(u,1)
            const weight = (1-v)**2
            x += (to[0]-from[0])*weight
            y += (to[1]-from[1])*weight
          }
          return [x, y, s * (610 + 10 * sin(PI * v))]
        },
        d,
      )
      grid(
        g,
        'Sill cap',
        paint,
        64,
        8,
        (u, v) => {
          let [x, y, z] = surf(u, 1)
          return [x, y - 1.6, L(z - s*1.2, s * 610, v)]
        },
        up,
      )
      grid(
        g,
        'Door lower fold',
        paint,
        g===b ? 254 : 96,
        12,
        hem,
        up,
      )
      const centre = (x0 + x1) / 2
      box(g, 'Armrest', black, [centre, 631, s * 590], [321, 48, 73], 22)
      box(g, 'Pocket liner', voids, [centre, 655, s * 583], [164, 3, 31], 1)
      box(g, 'Release bezel', seal, [centre - 60, 760, s * 611], [147, 64, 21], 10)
      box(g, 'Release', dark, [centre - 61, 762, s * 594], [114, 28, 14], 6)
      cyl(g, 'Winder hub', black, [x0 + 122, 684, s * 623], [x0 + 122, 684, s * 581], 22)
      cyl(g, 'Winder', graphite, [x0 + 122, 684, s * 580], [x0 + 183, 628, s * 572], 12)
      cyl(g, 'Crank', black, [x0 + 183, 628, s * 576], [x0 + 183, 628, s * 541], 16)
      cyl(g, 'Lock pin', black, [x, 877, s * 632], [x, 944, s * 632], 6)
      for (let y of [470, 754]) {
        const pin = g.position.x,
          leaf = limits(y)[0] + 12
        cyl(g, 'Hinge', steel, [pin, y, s * 661], [pin, y + 58, s * 661], 12).userData.rigidBay = true
        box(
          g,
          'Hinge leaf',
          paint,
          [(leaf + pin) / 2, y + 24, s * 653],
          [leaf - pin + 14, 65, 19],
          5,
        ).userData.rigidBay = true
      }
    }
  }
  for (let x of [F, R]) {
    let arch = (t, o) => {
      let [a, b, e] = archSpec(x)
      let ang = PI * t,
        cs = cos(ang),
        sn = sin(ang),
        d = pow(abs(cs) ** e + abs(sn) ** e, -1 / e)
      return side(x + (a + o) * cs * d, 266 + (b + o) * sn * d, 0.9 + 3.6 * (1 - smooth(o / 26)))
    }
    for (let h of [0, 1]) {
      let g = x == R && h == 1 ? b : car,
        end = (x == F && h == 1) || (x == R && h == 0)
      let f = (u, o) => {
        let a = h === 0 ? (end ? 0.263 : 0) : 0.5
        let b = h === 1 ? (end ? 0.696 : 1) : 0.5
        if (x === R) {
          if (h === 0) b = 0.514
          else a = 0.514
        }
        return arch(L(a, b, u), o)
      }
      grid(g, 'Arch flare', paint, 82, 16, (u, v) => f(u, 26 * v), d)
      if (x === R && h === 1) {
        const seam = seq(104,(t)=>{
          const [x,y]=f(.024+.976*t,27)
          return side(x,y,-.75)
        })
        const [xx,yy]=seam[0]
        const curve=seq(20,(t)=>{
          const a=PI*t*.5
          return side(xx+(cutX(2,621)-xx)*cos(a),621+(yy-621)*sin(a),L(-2.9,-.75,t))
        })
        path(g,'Rear wheel opening seam',seal,[...curve.slice(0,-1),...seam],2.45)
      }
      grid(
        g,
        'Arch fold',
        paint,
        68,
        6,
        (u, v) => {
          let p = f(u, 0)
          p[2] -= s * 42 * v
          return p
        },
        up,
      )
    }
    grid(
      car,
      'Wheel tub',
      voids,
      90,
      16,
      (u, v) => {
        let p = arch(u, -0.72)
        p[2] = s * L(675, 390, v)
        return p
      },
      up,
    )
    box(car, 'Mud flap', rub, [x + 331, 236, s * 608], [12, 166, 155], 5)
  }
  grid(
    car,
    'Rocker',
    paint,
    132,
    19,
    (u, v) => side(L(-762, 752, u), 210 + 56 * v, 2 * bump((v - 0.23) / 0.118)),
    d,
  )
  grid(
    car,
    'Pinch weld',
    paint,
    120,
    7,
    (u, v) => [L(-762, 752, u), 210 - 4 * sin(PI * v), s * L(648, 597, v)],
    up,
  )
  path(
    car,
    'Sill reveal',
    seal,
    seq(34, (u) => side(L(-746, 756, u), 266, -3)),
    2.7,
  )
  box(car, 'Post', paint, [-715, 569, s * 601], [58, 637, 80], 19)
  box(car, 'Post', paint, [ 214, 577, s * 601], [58, 653, 80], 19)
  let line = (p, q, r, t) => (u, v) => {
    let x = L(L(p, q, u), L(r, t, u), v)
    if (p < 0) x += 17 * v ** 8 * (1 - u)
    if (q == 1490) x -= 21 * v ** 9 * u
    const roll=2.4*bump(min(u,1-u)*(q-p)/7)
    return side(x,L(belt(x),1339,v),-3.3-roll-(2.7-roll)*smooth(v/.12)+2.8*sin(PI*u)*sin(PI*v))
  }
  pane(a, line(-682, 229, -218, 288), d, 0.052)
  pane(b, line(235, 1081, 294, 955), d, 0.054)
  pane(car, line(1087, 1490, 961, 1140), d, 0.105)
  for (let edge of [line(-682, 229, -218, 288), line(235, 1081, 294, 955)])
    path(
      edge(0.5, 0)[0] < 0 ? a : b,
      'B pillar joint',
      seal,
      seq(64,t=>{
        const [x,y,z]=doorRim(edge,false,1,t)
        return [x+2.9,y,z-s*2]
      }),
      2.64,
    )
  // A single stationary seal rolls under the post, across the top of
  // both apertures and into the existing quarter packing. The curved bend
  // and the turned-in lip remain visible when the doors are opened.
  const entry = postEdge(.975)
  const exit = [-183,headerY(-183)]
  grid(car, 'Opening seal upper return', seal, 12, 236, (u,v) => {
    const station = 236*v
    const k = clamp((station-90)/10)
    const bendX = L(entry[0],exit[0],k)
    const [x,y] = station < 90 ? postEdge(.975*station/90)
      : station > 100 ? mix(exit, [963,headerY(963)], (station-100)/136)
      : [bendX, openingY(bendX)]
    const turn = bump((x+201)/103)
    const across = L(-6 + 6.45*turn, 10.8, u)
    return turnHeader(side(x + across*(1-k), y - across*k,
      -10.1 + 1.5*bump((u-.54)/.235) - 7*u**6))
  },d).geometry.userData.mm = 1.55
  // Separate pressed channel and rubber lips where the fixed rear vent
  // pane meets the main glass. The section follows the door's taper.
  const rearGlass = line(235, 1081, 294, 955)
  const divider = (u,v) => {
    const h = .054 + .892*v
    const p = rearGlass(.754 + 18*(u-.5)/L(846,661,h),h)
    const edge = min(u,1-u)
    p[2] += s*cubic([[0,-3],[.04,1.5],[.12,3.5],[.21,4.25],[.37,4.55],[.5,4.6]], edge)
    return p
  }
  grid(b, 'Divider', black, 14, 37, divider, d).geometry.userData.mm = 1.25
  for (let edge of [.09,.91])
    path(b,'Divider lip', seal, seq(40,t => divider(edge,t)), 1.44)
  rainGutter({car, path, paint, wind, roof, mix, smooth},s)
  path(
    car,
    'Drip seam',
    graphite,
    seq(92, (t) => {
      let p = roof(t, (s + 1) / 2)
      p[2] -= s * 8
      return p
    }),
    2,
  )
  for (let [f, x1, x2] of [
    [wind, -682, -218],
    [back, 1490, 1140],
  ]) {
    if (f === back) {
      rearEdges[s] = line(1087, 1490, 961, 1140)
      buildPillar({ car, grid, L, mix, smooth, back, paint, sideEdge: rearEdges[s] }, s)
    } else grid(
      car,
      'Pillar',
      paint,
      24,
      84,
      (u, v) => {
        // Meet the actual wing shut face at the base and the cant rail
        // at the roof. Thin out the crown as it turns onto the scuttle.
        const p = f((s + 1) / 2, v)
        const lower = 1 - smooth(v / .18), upper = smooth((v-.85)/.15)
        const q = side(L(x1, x2, v)+17*v**8,L(belt(x1),1339,v),-6)
        const foot=side(-687.4,belt(-687.4),-5.7)
        const lowRef=side(x1,belt(x1),-6)
        const highRef=side(-201,1339,-6)
        for(let i=0;i<3;i++) q[i]+=(foot[i]-lowRef[i])*lower+([-201,1338,486*s][i]-highRef[i])*upper
        const rise=10.55 - 7.35*lower - 8.05*upper
        const a = mix(p,turnHeader(q),u)
        a[2] += s*rise*sin(PI*u)
        return a
      },
      d,
    )
    if(f===back)path(car,'Pillar edge',seal,seq(92,t=>{
      const p=f((s+1)/2,t)
      p[0]-=10.55
      p[2]+=s*1.65
      return p
    }),2.36)
  }
  grid(
    car,
    'Cant rail',
    paint,
    114,
    24,
    (u, v) => {
      const p = roof(u, (s + 1) / 2)
      // The section rolls over from each pillar into the rain gutter.
      // Reduce the crown where the opening approaches the roof height.
      const foot = mix([-201, 1338, s * 486], rearEdges[s](1, 1), u)
      const a = mix(turnHeader(foot), p, v)
      const swell = 2.5 + 3.5 * smooth(min(u,1-u)/.132)
      a[2] += s * swell * sin(PI*v)
      return a
    },
    d,
  )
  cyl(car, 'Repeater', black, side(-939, 686), side(-939, 686, 2), 22).scale.x = 1.53
  cyl(car, 'Indicator', amber, side(-939, 686, 2), side(-939, 686, 5), 18).scale.x = 1.53
  grid(
    car,
    'Fender crown',
    paint,
    92,
    22,
    (u, v) => {
      let p = bonnet(u, (s + 1) / 2),
        x = L(p[0], L(-1570, -915, u), v)
      const top = belt(x),
        creases = sideCrease(x),
        w = width(x, top)
      const z = L(abs(p[2]) + 2.7, w - 3.3 * smooth((top - creases) / 44), v)
      return [x, L(p[1], top, v ** 3) + 5 * sin(PI * v), s * z]
    },
    up,
  )
}

// Running gear
buildWheels({ F, R, joint, add, cyl, mat, label, satin, steel, seal, graphite, dark, rub })
box(car, 'Floor pan', dark, [15, 245, 0], [1570, 85, 1260], 21)
// Tub clearance on both sides. The central boot pressing runs between the liners.
grid(
  car,
  'Cargo floor',
  dark,
  82,
  54,
  (u, v) => {
    const x = L(728, 1566, u),
      w = 359 + 220 * smooth((x - 1424) / 121)
    const z = w * (2 * v - 1)
    return [x, 519 - 217 * smooth((880 - x) / 152) + 4 * Math.cos(0.052 * z) * smooth((x - 880) / 93), z]
  },
  up,
).geometry.userData.mm = 2.4
box(car, 'Bulkhead', black, [-715, 586, 0], [78, 598, 1210], 24)

// Right hand drive instrument panel
let dash = group('Instrument panel'),
  dial = joint('Speedometer', [-332, 875, -329])
const coal = mat('Dash vinyl', 0x34383d, 0.69),
  denim = mat('Seat inserts', 0x777a7c, 0.96),
  lining = mat('Headliner', 0xbcb8ac, 0.86),
  scarlet = mat('Belt release', 0xcd3923, 0.46)
box(dash, 'Dash pad', coal, [-603, 791, 0], [364, 211, 1104], 56)
box(dash, 'Lower dash', dark, [-543, 702, 0], [225, 166, 1096], 40)
for (let s of [-1, 1]) {
  box(dash, 'Defrost grille', seal, [-714, 897, 322 * s], [48, 5, 342], 2)
  for (let j = -14; j <= 14; j++) box(dash, 'Defrost fin', dark, [-714, 900, 322 * s + j * 11], [44, 2, 3], 0)
}
let wheel = joint('Steering', [-170, 824, -337])
cyl(car, 'Column', black, [-484, 621, -337], [-170, 824, -337], 31)
box(car, 'Column cowling', coal, [-278, 754, -337], [143, 95, 123], 27).rotation.z = 0.57
const rimCurve = new T.CatmullRomCurve3(
  seq(84, (t) => V([-170, 824 + 178 * cos(t * tau), -337 + 178 * sin(t * tau)])).slice(1),
  true,
)
add(wheel, 'Steering rim', new T.TubeGeometry(rimCurve, 168, 16.5, 24, true), graphite)
wheel.rotation.z = 0.57
box(car, 'Gaiter plate', black, [-97, 360, 0], [167, 23, 141], 9)
cyl(car, 'Shifter', steel, [-88, 433, 0], [-65, 601, 0], 9)
box(car, 'Gear knob', graphite, [-65, 605, 0], [56, 67, 56], 24)
cyl(car, 'Handbrake', graphite, [296, 352, 0], [66, 419, 0], 17)
cyl(car, 'Button', satin, [66, 419, 0], [48, 424, 0], 9)
for (let s of [-1, 1]) {
  box(car, 'Floor mat', seal, [-329, 293, s * 321], [470, 13, 456], 6)
  for (let j = -11; j < 12; j++) box(car, 'Carpet rib', rub, [-334, 300, s * 321 + j * 17], [404, 5, 7], 2)
}
box(car, 'Rear bench', cloth, [815, 463, 0], [484, 161, 1103], 63)
box(car, 'Rear backrest', cloth, [1068, 739, 0], [159, 543, 1121], 72).rotation.z = -0.19
for (let s of [-1, 1]) {
  let z = s * 310
  box(car, 'Wheel house', dark, [1064, 482, s * 539], [664, 274, 198], 86)
  box(car, 'Seat base', coal, [113, 337, z], [377, 101, 421], 39)
  box(car, 'Cushion', cloth, [98, 444, z], [496, 145, 484], 66).rotation.z = -0.07
  box(car, 'Backrest', cloth, [304, 758, z], [146, 605, 483], 71).rotation.z = -0.18
  for (let h of [-1, 1]) {
    cyl(car, 'Headrest rail', chrome, [347, 1010, z + h * 78], [365, 1100, z + h * 78], 9)
    box(car, 'Runner', graphite, [93, 300, z + h * 159], [493, 26, 27], 7)
  }
  box(car, 'Headrest', cloth, [365, 1121, z], [129, 154, 269], 52).rotation.z = -0.12
  box(car, 'Buckle', black, [166, 481, s * 70], [53, 106, 44], 12).rotation.z = 0.25
  box(car, 'Release key', scarlet, [153, 533, s * 70], [37, 9, 31], 3).rotation.z = 0.25
  path(
    car,
    'B pillar trim',
    coal,
    [
      [214, 755, s * 596],
      [233, 935, s * 602],
      [280, 1322, s * 454],
    ],
    24,
    false,
    true,
  )
  box(car, 'Shoulder guide', black, [268, 1200, s * 508], [51, 75, 39], 14)
  grid(
    car,
    'Webbing',
    seal,
    5,
    44,
    (u, v) => [268 + 44 * (u - 0.5) + 68 * v, 1192 - 851 * v, s * (498 + 83 * sin(v * 1.78))],
    [0, 0, s],
  )
  box(car, 'Sun visor', lining, [-142, 1321, s * 291], [31, 158, 376], 14).rotation.z = -1.44
  for (let a of [33, 689])
    path(
      car,
      'Assist grip',
      warm,
      [
        [a, 1298, s * 483],
        [a + 22, 1273, s * 457],
        [a + 139, 1273, s * 457],
        [a + 158, 1298, s * 483],
      ],
      11,
      false,
      true,
    )
}
grid(
  car,
  'Headlining',
  lining,
  54,
  38,
  (u, v) => {
    let p = roof(u, v)
    p[1] -= 28 + 3 * cos((v - .5) * PI)
    return p
  },
  [0, -1, 0],
)
box(car, 'Dome light', ivory, [82, 1365, 0], [72, 21, 141], 9)
cyl(car, 'Mirror mount', graphite, [-216, 1335, 0], [-226, 1234, 0], 11)
box(car, 'Interior mirror', black, [-213, 1231, 0], [26, 67, 226], 12)
box(car, 'Mirror pane', chrome, [-198, 1231, 0], [6, 54, 213], 3)
box(car, 'Parcel shelf', cloth, [1307, 885, 0], [328, 34, 1148], 16)

// Transverse F8D installation
let motor = group('F8D MPFI'),
  brass = mat('Brass', 0xb08a4a, 0.33, 0.69),
  battery = mat('Battery case', 0x3ba24e, 0.32)

box(car, 'Firewall', paint, [-821, 720, 0], [69, 324, 1220], 21)
box(car, 'Crossmember', paint, [-1491, 660, 0], [98, 49, 1219], 12)
for (let j = -8; j <= 8; j++) {
  if (j % 2) cyl(car, 'Tie bar bolt', satin, [-1485, 679, j * 67], [-1485, 693, j * 67], 10, 6)
  else cyl(car, 'Core opening', voids, [-1499, 683, j * 67], [-1499, 686, j * 67], 16).scale.x = 0.6
}
for (let s of [-1, 1]) {
  box(car, 'Apron', paint, [-1124, 629, s * 539], [621, 55, 242], 26)
  box(car, 'Upper rail', paint, [-1166, 711, s * 621], [661, 43, 69], 18).rotation.z = 0.21
  grid(
    car,
    'Turret',
    paint,
    64,
    16,
    (u, v) => {
      const r = L(126, 87, smooth(v)),
        a = tau * u
      return [-981 + r * cos(a), 619 + 167 * v, s * 518 + r * sin(a)]
    },
    [-1, 0, 0],
  ).geometry.userData.mm = 2.1
  cyl(car, 'Turret crown', paint, [-981, 778, s * 518], [-981, 786, s * 518], 88, 64, 87)
  cyl(car, 'Top mount', dark, [-981, 779, s * 518], [-981, 798, s * 518], 57)
  cyl(car, 'Bearing', satin, [-981, 797, s * 518], [-981, 809, s * 518], 31)
  cyl(car, 'Stud', steel, [-981, 809, s * 518], [-981, 823, s * 518], 12, 6)
  for (let j = 0; j < 3; j++) {
    let a = (tau * j) / 3
    cyl(
      car,
      'Nut',
      steel,
      [-981 + 70 * cos(a), 784, s * 518 + 70 * sin(a)],
      [-981 + 70 * cos(a), 798, s * 518 + 70 * sin(a)],
      9,
      6,
    )
  }
  box(car, 'Hinge bracket', steel, [-864, 842, s * 511], [61, 71, 24], 6)
}
// The F8D assembly and cooler are built in the fitted bay by powertrain() and services().
// The battery below supplies the finish for the replacement B20 in buildAccessory().
box(car, 'Accumulator', black, [-1212, 613, 421], [243, 189, 165], 7)
box(car, 'Battery top', battery, [-1212, 714, 421], [252, 32, 171], 7)
let tag = label(car, '12 V', [-1254, 732, 456], 11, 1, ivory)
tag.rotation.y = PI / 2
tag.rotateX(-PI / 2)
box(car, 'Retainer', dark, [-1212, 735, 421], [28, 9, 201], 3)
for (let j = -2; j <= 3; j++)
  cyl(car, 'Cell cap', graphite, [-1231 + j * 37, 725, 421], [-1231 + j * 37, 733, 421], 12)
for (let s of [-1, 1]) {
  let x = -1212 + s * 92
  cyl(car, 'Terminal', steel, [x, 727, 369], [x, 753, 369], 14)
  path(
    car,
    'Battery lead',
    s > 0 ? red : rub,
    [
      [x, 746, 369],
      [x + 67 * s, 744, 355],
      [x + 82 * s, 615, 316],
      [-1095, 543, 311],
    ],
    9,
    false,
    true,
  )
}
for (let j = 0; j < 5; j++)
  path(
    car,
    'Hard line',
    j % 2 ? brass : dark,
    [
      [-928, 708, -320],
      [-899, 607, -242 + j * 25],
      [-861, 630 + j * 13, 18],
      [-871, 662 + j * 12, 331],
      [-954, 582, 406],
    ],
    4,
    false,
    true,
  )
for (let j = 0; j < 4; j++)
  path(
    car,
    'Loom',
    rub,
    [
      [-1129, 676, 211],
      [-958 + j * 11, 689, 275],
      [-890, 765, 330 + j * 15],
      [-855, 757, 119],
      [-891, 745, -91],
    ],
    6,
    false,
    true,
  )
path(
  car,
  'Exhaust downpipe',
  satin,
  [
    [-1234, 338, -105],
    [-1085, 210, -110],
    [300, 187, -87],
    [942, 218, -337],
    [1627, 218, -337],
  ],
  24,
  false,
  true,
)
cyl(car, 'Silencer', satin, [971, 245, -337], [1410, 245, -337], 72)
cyl(car, 'Tailpipe', steel, [1410, 217, -337], [1628, 217, -337], 28)
cyl(car, 'Pipe bore', voids, [1627, 217, -337], [1629, 217, -337], 24)

for (let s of [-1, 1]) {
  for (let n = 0; n < 2; n++) {
    let x = n == 0 ? F : R
    grid(
      car,
      'Dark liner',
      voids,
      76,
      16,
      (u, v) => [x + 319 * cos(PI * u), 261 + 325 * sin(PI * u), s * L(657, 355, v)],
      [0, -1, 0],
    )
    grid(
      car,
      'Inner arch',
      voids,
      54,
      20,
      (u, v) => [x + 330 * cos(u * PI), 240 + (31 + 332 * sin(u * PI)) * v, s * 379],
      [0, 0, s],
    )
  }
  box(car, 'Sill trim', graphite, [5, 276, s * 579], [1456, 26, 61], 10)
  box(car, 'Cargo trim', coal, [1339, 713, s * 566], [402, 359, 120], 56)
  for (let i = 0; i < 5; i++) box(car, 'Grille slot', seal, [1406, 692 + 13 * i, s * 504], [129, 6, 5], 2)
  path(
    car,
    'Opening seal',
    seal,
    [
      [-700, 377, s * 601],
      [-663, 309, s * 601],
      [-230, 308, s * 601],
      [154, 312, s * 601],
      [203, 370, s * 601],
      [190, 914, s * 615],
      [204, 1030, s * 579],
      [223, 1160, s * 533],
      [244, 1265, s * 493],
      [217, 1300, s * 469],
      [-168, 1298, s * 473],
      [-288, 1219, s * 527],
      [-643, 936, s * 613],
      [-698, 797, s * 609],
    ],
    11,
    true,
    true,
  )
  path(
    car,
    'Rear opening seal',
    seal,
    [
      [217, 371, s * 600],
      [267, 310, s * 600],
      [689, 310, s * 600],
      [761, 426, s * 600],
      [877, 558, s * 600],
      [1041, 619, s * 601],
      [1064, 880, s * 606],
      [951, 1259, s * 502],
      [889, 1301, s * 470],
      [340, 1301, s * 470],
      [275, 1249, s * 483],
      [222, 925, s * 600],
    ],
    10,
    true,
    true,
  )
}
box(car, 'Tailgate threshold', graphite, [1512, 526, 0], [103, 32, 884], 12)
box(car, 'Lock receiver', satin, [1511, 543, 0], [52, 16, 74], 6)
for (let i = 0; i < 4; i++)
  path(
    boot,
    'Defroster',
    graphite,
    seq(86,t=>{
      const [x,y,z]=back(.083+.834*t,.231+.132*i)
      return [x-3.35,y-2.86,z]
    }),
    .29,
  )

// Bumper mouldings swept around both fenders with recessed apertures
for (let e of [-1, 1]) {
  let g = group(e < 0 ? 'Front apron' : 'Rear apron'),
    fr = e < 0
  function skirt(u, v) {
    let w = (2 * u - 1) * 950,
      h = abs(w),
      s = Math.sign(w),
      edge = smooth((h - 561) / 300)
    let y = L(233 + 8 * bump(w / 380) + 14 * edge + 17 * smooth((h - 901) / 49), 530, v)
    let dx = cubic(
      [
        [225, 57],
        [239, 40],
        [257, 34],
        [275, 35],
        [308, 40],
        [363, 28],
        [424, 12],
        [438, 10],
        [444, 7],
        [468, 0],
        [490, 1],
        [511, 7],
        [525, 18],
        [530, 32],
      ],
      y,
    )
    const reach = fr
      ? cubic(
          [
            [300, 392],
            [312, 456],
            [331, 497],
            [366, 526],
            [403, 540],
            [422, 541],
            [432, 527],
            [444, 494],
          ],
          y,
        )
      : cubic(
          [
            [259, 238],
            [269, 261],
            [289, 277],
            [407, 309],
            [424, 308],
            [443, 280],
          ],
          y,
        )
    let dip = smooth((reach - h) / 32) * smooth((y - (fr ? 300 : 259)) / 20) * smooth((443 - y) / 22)
    let X = 1667.5 - dx - 24 * min(1, h / 585) ** 2 - (fr ? 81 : 42) * dip,
      Z = h
    if (h >= 585) {
      let a = (clamp((h - 585) / 205) * PI) / 2
      const [A, B, E] = archSpec(fr ? F : R)
      const wheelY = clamp((y - 266) / B)
      const end =
        abs(fr ? F : R) +
        A * pow(1 - wheelY ** E, 1 / E) +
        2 +
        7 * bump((y - 267) / 19) -
        7 * smooth((y - 465) / 66)
      const corner = 1498 - 10 * smooth((y - 300) / 135)
      const t = clamp((h - 790) / 160)
      X = L(1667.5 - dx - 24, corner, 1 - cos(a)) - 11 * sin(a) * cos(a) - (corner - end) * t + 9 * t ** 9
      // Turn the tip back into the wheel tub and wrap it under the rear lamp.
      Z = 585 + (135 - 0.54 * dx) * sin(a) - 13 * t * t - 16 * t ** 10
      if(!fr) X+=11*sin(a)**2*smooth((y-481)/49)
    }
    return [e * X, y, s * Z]
  }
  grid(g, 'Injection moulded wrap', graphite, 380, 98, skirt, [e, 0, 0])
  for (let v of [0, 1]) {
    grid(
      g,
      'Moulding return',
      graphite,
      164,
      8,
      (u, t) => {
        let p = skirt(u, v)
        p[0] -= e * 49 * t * (1 - smooth((abs(u - 0.5) - 0.29) / 0.1))
        p[2] *= 1 - 0.061 * t
        p[1] += (v ? 1 : -1) * sin(PI * t) * 3
        return p
      },
      up,
    )
  }
  for (let u of [0, 1])
    grid(
      g,
      'Bumper end',
      graphite,
      10,
      40,
      (t, v) => {
        let p = skirt(u, v)
        p[2] *= 1 - 0.228 * t
        p[0] -= e * 8 * (1 - Math.exp(-10 * t))
        return p
      },
      [0, 0, u * 2 - 1],
    )
  if (fr) {
    grid(g, 'Duct backing', voids, 75, 18, (u, v) => [-1578, 287 + 158 * v, (2 * u - 1) * 554], front)
    grid(
      g,
      'Cooling duct',
      voids,
      102,
      18,
      (u, v) => [-1607 + 15 * (2 * u - 1) ** 2, 321 + 99 * v, (u * 2 - 1) * (450 + 70 * v)],
      front,
    )
    for (let i = -6; i <= 6; i++) {
      const end = abs(i) > 4
      box(g, 'Intake rib', black, [-1612, end ? 339 : 370, 75 * i], [30, end ? 61 : 108, 10], 4)
    }
    path(
      g,
      'Slat',
      graphite,
      seq(65, (t) => [-1636 + 22 * (t * 2 - 1) ** 2, 365, 1040 * t - 520]),
      9,
    )
    for (let s of [-1, 1]) {
      let ind = (u, v) => {
        let a = roundUV(u, v, 0.091, 0.29)
        return [-1631 + 13 * a[0] - 5 * sin(a[1] * PI), 375 + 53 * a[1], s * (358 + 151 * a[0])]
      }
      path(g, 'Lamp surround', seal, ring(ind, 0.012), 5, true)
      grid(
        g,
        'Amber lens',
        amber,
        55,
        16,
        (u, v) => {
          let p = ind(u, v)
          p[0] -= 1.2 * sin(PI * u * 24)
          return p
        },
        front,
      )
      for (let z of [372, 500]) cyl(g, 'Lamp screw', steel, [-1619, 403, s * z], [-1637, 403, s * z], 3.3, 12)
    }
  }
  let x = fr ? 1641 : 1617
  // A flexible pressed frame follows local impact deformation across the plate.
  grid(
    g,
    'Plate holder',
    seal,
    72,
    20,
    (u, v) => {
      const [a, b] = roundUV(u, v, 0.019, 0.073)
      return [e * (x + 12), 298 + 128 * b, 483 * (a - 0.5)]
    },
    [e, 0, 0],
  ).geometry.userData.mm = 4.5
  grid(g, 'Plate', ivory, 60, 18, (u, v) => [e * (x + 16), 306 + 112 * v, 469 * (u - 0.5)], [e, 0, 0])
  label(g, 'KL 13 R 7474', [e * (x + 18), 362, 0], 46, e, seal)
  for (let s of [-1, 1])
    cyl(g, 'Plate screw', satin, [e * (x + 15), 389, s * 222], [e * (x + 19), 389, s * 222], 4)
}
function roundUV(u, v, rx = 0.085, ry = 0.13) {
  const x = max(0, 1 - min(u, 1 - u) / rx),
    y = max(0, 1 - min(v, 1 - v) / ry)
  const t = x * y > 0 ? 1 - max(x, y) / Math.hypot(x, y) : 0
  return [u - Math.sign(u - 0.5) * rx * x * t, v - Math.sign(v - 0.5) * ry * y * t]
}
let nose = group('Grille assembly')
const frontOptics = []
const edgePrism = mat('Prismatic edge channel', 0x8a9095, .235, .84)
function grille(u, v) {
  let t = 2 * u - 1
  return [-1621 + 7 * t * t + 3 * v, 551 + 110 * v, (357 + 39 * v) * t]
}
path(nose, 'Grille surround', graphite, ring(grille, 0.025), 7, true, true)
// Trim each diagonal exactly to the tapered window. Both roots terminate
// inside the rim, even on the two abbreviated outermost diamonds.
for (let d of [-1, 1])
  for (let i = -19; i <= 19; i++) {
    const c = i * 27 - 102 * d
    const lo = max(0, (-357 - d * c) / 243)
    const hi = min(1, (357 - d * c) / 165)
    if (hi - lo < .036) continue
    const pts = seq(Math.ceil(20 * (hi - lo)), t => {
      const v = L(lo, hi, t), z = c + d * v * 204
      return [-1624 + 7 * (z / (357 + 39 * v)) ** 2 + 3 * v, 551 + 110 * v, z]
    })
    path(nose, 'Mesh', graphite, pts, 2.05)
  }
path(
  nose,
  'Centre blade',
  graphite,
  seq(102, (t) => [-1629 + 8 * (t * 2 - 1) ** 2 + 11 * (t * 2 - 1) ** 24, 604, t * 752 - 376]),
  10,
)
path(
  nose,
  'Blade highlight',
  satin,
  seq(102, (t) => [-1639 + 8 * (t * 2 - 1) ** 2 + 15 * (t * 2 - 1) ** 24, 608, t * 744 - 372]),
  1.9,
)
function badge(g, x, y, z, scale = 1) {
  const outline = [
    [0, 36],
    [33, 13],
    [19, 5],
    [-6, 21],
    [-14, 16],
    [33, -14],
    [0, -36],
    [-33, -13],
    [-19, -5],
    [6, -21],
    [14, -16],
    [-33, 14],
  ]
  // A stamped ridge changes the highlight across each turn of the S.
  // Matching the six pairs of edge stations keeps the crown quad-based.
  const rail = [1, 0, 11, 10, 9, 8]
  const mesh = grid(g, 'S badge', chrome, 40, 12, (u, v) => {
    const k = min(4, Math.floor(5 * u))
    const t = .5 - .5 * cos(PI * (5 * u - k))
    const outer = mix(outline[rail[k]], outline[rail[k + 1]], t)
    const inner = mix(outline[k + 2], outline[k + 3], t)
    const [a, b] = mix(outer, inner, v)
    const crest = 1 - abs(2 * v - 1)
    return [a * scale, b * scale, 4.6 + 2.7 * crest + .25 * sin(PI * v)]
  }, [0, 0, 1])
  mesh.geometry.userData.mm = 3.95
  mesh.position.set(x, y, z)
  mesh.rotation.y = -PI / 2
}
badge(nose, -1640, 605, 0, 1.04)
for (let s of [-1, 1]) {
  let light = group('Headlamp ' + (s > 0 ? 'L' : 'R'))
  // The low beam and the small position bulb share one smoked enclosure.
  // Use the same curved face for the reflector, flutes and protective lens.
  function face(a, b, offset = 0) {
    let [u, v] = roundUV(a, b, 0.073, 0.116)
    const z = L(365 + 47 * v, 666 - 13 * v, u)
    return [
      -1617 + 41 * clamp(u) ** 2.5 + 8 * v - 12 * sin(PI * u) - 6 * sin(PI * v) - offset,
      540 + v * (160 + 3 * u),
      s * z,
    ]
  }
  // The lens keeps the fracture grid's 89 by 36 stations. Low relief
  // carries narrow vertical flutes under the clear perimeter land.
  let clear = (u, v) => {
    const land = smooth(min(u, 1 - u) * 12) * smooth(min(v, 1 - v) * 8)
    return face(u, v, 6 + land * (.164 * cos(44 * PI * u) + .066 * cos(18 * PI * v)))
  }
  grid(
    light,
    'Reflector housing',
    graphite,
    86,
    36,
    (u, v) => {
      const t = Math.hypot((u - 0.433) / 0.391, (v - 0.548) / 0.462)
      return face(u, v, -8 - 44 * (1 - smooth((t - 0.51) / 0.54)))
    },
    front,
  )
  path(
    light,
    'Seal',
    seal,
    ring((u, v) => face(u, v, 1), 0.018),
    5.4,
    true,
    true,
  )
  path(light, 'Moulded lip', black, ring(clear, 0.018), 2.6, true, true)
  frontOptics.push({ light, face, s })
  // Pressed parabolic reflector with fluted facets and a clipped
  // lower inboard corner to clear the pilot socket.
  function bowl(u, v) {
    const angle = u * tau,
      c = cos(angle),
      h = sin(angle)
    let k = L(0.123, 1, v) * pow(abs(c) ** 2.64 + abs(h) ** 2.64, -1 / 2.64)
    k *= 1 - 0.126 * bump((angle - 3.85) / 0.325)
    let x = 0.433 + c * 0.351 * k,
      y = 0.548 + 0.411 * h * k
    const flute = sin(22 * angle + .76 * v)
    const facet = v * (.76 * flute + .18 * flute ** 3 + .23 * cos(10 * v * PI))
    const r = 0.123 + 0.877 * v
    return face(x, y, -39 + 41 * r * r + facet)
  }
  grid(light, 'Scalloped reflector', optical, 200, 56, bowl, front)
  path(light, 'Chrome rim', chrome, seq(116, (t) => bowl(t, 1)).slice(1), 2.4, true)
  const [bx, by, bz] = face(0.433, 0.548)
  cyl(light, 'Lamp socket', seal, [bx + 45, by, bz], [bx + 34, by, bz], 13, 32)
  cyl(light, 'H4', lamp, [bx + 35, by, bz], [bx + 9, by, bz], 8, 26, 6.5)
  cyl(light, 'H4 tip', satin, [bx + 12, by, bz], [bx + 6, by, bz], 6.6, 28, 5)
  for (let d of [-1, 1]) {
    const foot = bowl(.75 + .089 * d, .64)
    const offset = d * s
    cyl(light, 'Bulb shield ferrule', satin, foot, [foot[0] - 2, foot[1], foot[2]], 2.55, 16)
    path(
      light,
      'Bulb shield support',
      chrome,
      [
        foot,
        [foot[0] - 4.8, foot[1] + 1, foot[2]],
        [bx + 6, by - 17, bz + 12 * offset],
        [bx + 4, by, bz + 8 * offset],
      ],
      1.16,
      false,
      true,
    )
  }
  grid(
    light,
    'Bulb cap',
    steel,
    42,
    16,
    (u, v) => {
      const r = 0.3 + 10 * v
      return [bx + 2 + 3 * v * v, by + r * sin(u * tau), bz + r * cos(u * tau)]
    },
    front,
  )
  for (let r of [0.13, 0.92]) path(light, 'Refractor', lamp, seq(100, (t) => bowl(t, r)).slice(1), 0.78, true)
  const [px, py, pz] = face(0.135, 0.179)
  // Drawn parabolic pilot cup, chrome flange, socket and domed W5W
  // capsule, set separately from the main reflector.
  const radial = (a, r, x) => [px + x, py + r * sin(tau * a), pz + s * r * cos(tau * a)]
  cyl(light, 'Pilot surround', seal, [px + 13, py, pz], [px + 8, py, pz], 23, 48)
  grid(light, 'Pilot', optical, 80, 12, (u, v) =>
    radial(u, 6 + 14 * v, 8.5 - 8.4 * v ** 1.8 + .32 * sin(tau * 12 * u) * v), front,
  ).geometry.userData.mm = .65
  path(light, 'Pilot rim', chrome, seq(64, u => radial(u, 20, .1)).slice(1), 1.36, true)
  path(light, 'Pilot retainer', black, seq(64, u => radial(u, 21.8, 1.3)).slice(1), 1.56, true)
  cyl(light, 'Pilot socket', satin, [px + 9, py, pz], [px + 2, py, pz], 6.8, 30)
  grid(light, 'W5W', lamp, 44, 9, (u, v) => {
    const a = .038 + 1.51 * v
    return radial(u, 6.4 * sin(a), 2 - 5.1 * cos(a))
  }, front).geometry.userData.mm = .55
  // Horizontal smoked prismatic lenses along the outside of the housing.
  for (let i = 0; i < 9; i++) {
    const row = 0.068 + i * 0.098
    grid(
      light,
      'Corner prism',
      i % 3 === 1 ? edgePrism : graphite,
      20,
      14,
      (u, v) => {
        const start = 0.793 - 0.114 * abs(0.6 - row) ** 1.7
        const [a, b] = roundUV(u, v, .087, .29)
        const ridge = 1.24 * sin(PI * b) + .57 * sin(4 * PI * b)
        return face(L(start, .963, a), row + .071 * b, .92 + ridge * smooth(min(a, 1 - a) * 9))
      },
      front,
    )
    path(
      light,
      'Prism filament',
      satin,
      seq(12, (t) => face(0.8 + 0.158 * t, row + 0.011, 2)),
      0.44,
    )
  }
  grid(light, 'Lens', lens, 88, 35, clear, front)
  for (let i = 1; i < 54; i++) {
    let a = i / 54
    path(
      light,
      'Diffuser',
      lens,
      seq(19, (v) => clear(a, 0.025 + 0.95 * v)),
      0.19,
    )
  }
  for (let i = 1; i < 15; i++)
    path(
      light,
      'Diffuser edge',
      lens,
      seq(37, (u) => clear(0.023 + 0.95 * u, i / 15)),
      0.17,
    )
  buildShoulder({ car, grid, tail, tailLamp, back, paint, rear, smooth, bump, mix, L, belt,
    sideCrease, width, sideEdge: rearEdges[s] }, s)
  grid(
    car,
    'Wheel house liner',
    voids,
    52,
    20,
    (u, v) => [F + 329 * cos(u * PI), 257 + (2 + 329 * sin(u * PI)) * v, s * 394],
    [0, 0, s],
  )
}
for (let s of [-1, 1]) {
  const z = 393 * s,
    x = 1584.8,
    left = s > 0
  const pad = box(boot, 'Badge backing', seal, [x, 813, z], [8, left ? 43 : 30, left ? 140 : 122], 3)
  pad.rotation.y = -s * .079
  pad.rotation.z = .12
  const legend = left ? ['MARUTI', 'SUZUKI'] : ['800 AC']
  legend.forEach((text, i) => {
    const l = label(boot, text, [x + 5, left ? 824 - i * 21 : 813, z], left ? 16.5 : 21, 1, steel)
    l.scale.x = left ? 1.48 : 1.16
    l.rotation.order = 'ZYX'
    l.rotation.y = PI / 2 - s * .079
    l.rotation.z = .12
    l.position.x -= .12 * (left ? 11 - i * 21 : 0)
  })
}

const ctx = {
  T,
  motor,
  car,
  joints,
  mat,
  add,
  box,
  cyl,
  path,
  grid,
  group,
  seq,
  ring,
  roundUV,
  mix,
  clamp,
  smooth,
  L,
  bump,
  V,
  up,
  front,
  rear,
  paint,
  steel,
  chrome,
  seal,
  black,
  voids,
  graphite,
  satin,
  plastic,
  signal,
  lamp,
  amber,
  lens,
  red,
  glass,
  optical,
  tailLamp,
  shellInset,
  back,
  width,
  bonnet,
  belt,
  cubic,
  cutX,
  bottom,
  archSpec,
  sideCrease,
  F,
  R,
  roof,
  hood,
  boot,
  dash,
  cloth,
  denim,
  dark,
  rub,
  label,
  coal,
  ivory,
}
buildBrakes(ctx)
buildLamps(ctx)
buildAprons({ ...ctx, grille })
buildWings(ctx)
formNose(ctx, grille, frontOptics)
formScuttle(ctx, wind)
const cowlJoins=formCowlCorners(ctx)
buildAccessory(ctx)
// Fit the outer shell and door trim together, before binding the moving parts.
trimCabin({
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
})

buildFittings(ctx)
overhead(ctx)
upholster(ctx)
seatRelief(car)
finishRear({ ...ctx, tail })
fitFiller(ctx)
sideHardware(ctx)
// Match the forward overhang measured from the side wireframe.
// Evaluate in assembled millimetres, then return each part to its hinge space.
car.updateMatrixWorld(true)
// Smooth residual from the end views after the first fit. Work in the
// assembled reference frame so adjacent frames, seams, seals and returns
// follow the same transverse stations. Leave the arches below the bumper,
// running gear, and centre of the cabin in their original coordinates.
const local = new T.Matrix4().makeScale(1000, 1000, 1000)
const slopeS = (t) => t > 0 && t < 1 ? 6 * t * (1 - t) : 0
car.traverse((o) => {
  if (
    !o.isMesh ||
    (/^Hinge /.test(o.name) && /^(Front|Rear) [LR]$/.test(o.parent.name)) ||
    o.userData.rigidBay ||
    o.parent.name == 'Front apron' ||
    o.name == 'Exhaust downpipe'
  )
    return
  let g = o.geometry,
    attr = g.attributes.position
  let m = local.clone().multiply(o.matrixWorld),
    inverse = m.clone().invert(),
    p = new T.Vector3()
  const fitShell =
    ![wheel, dial, dash, motor].includes(o.parent) && !/^(Column|Stalk|Switch stalk|12 V)/.test(o.name)
  // The fit is a local warp in assembled space. Carry authored hard edges
  // and smooth tube normals with its inverse transpose. Recalculating the
  // non-indexed bevels as separate triangles would leave faceted corners.
  const normals = !g.userData.quad && g.attributes.normal
  const normal = new T.Vector3()
  const toBody = normals && new T.Matrix3().getNormalMatrix(m)
  const toMesh = normals && new T.Matrix3().setFromMatrix4(m).transpose()
  let changed = false
  for (let i = 0; i < attr.count; i++) {
    p.fromBufferAttribute(attr, i).applyMatrix4(m)
    if (p.y <= 502 || (p.x >= -1190 && (p.y <= 524 || abs(p.z) < 255))) continue
    const a = (-1190 - p.x) / 422, b = (p.y - 502) / 25, c = (abs(p.z) - 255) / 252
    const inset = fitShell && p.y > 524 && c > 0 ? cubic(transverseResidual, p.y) : 0
    if (normals) {
      const dx = 1 - (54 / 422) * slopeS(a) * smooth(b)
      const dy = (54 / 25) * smooth(a) * slopeS(b)
      const dz = 1 - (inset / 252) * slopeS(c)
      const zy = inset ? -Math.sign(p.z) * smooth(c) *
        (cubic(transverseResidual, p.y + 0.05) - cubic(transverseResidual, p.y - 0.05)) * 10 : 0
      normal.fromBufferAttribute(normals, i).applyMatrix3(toBody)
      normal.x /= dx
      normal.z /= dz
      normal.y -= normal.x * dy + normal.z * zy
      normal.applyNormalMatrix(toMesh)
      normals.setXYZ(i, normal.x, normal.y, normal.z)
    }
    p.z -= Math.sign(p.z) * inset * smooth(c)
    p.x += 54 * smooth(a) * smooth(b)
    p.applyMatrix4(inverse)
    attr.setXYZ(i, p.x, p.y, p.z)
    changed = true
  }
  if (changed && g.userData.quad) g.computeVertexNormals()
})

buildChassis(ctx)
buildBIW(ctx)
fitBonnetHinges(ctx)
buildBonnetStay(ctx)
washerBranches(ctx)
seatRearFrame(ctx)
fitWheelhouseReturns(ctx)
powertrain(ctx)
services(ctx)
tankRelief(car)
fascia(ctx)
coverPostToe(ctx, wind)
hangFiller(ctx)
buildHatchStays(ctx)
rearLining(ctx)
giveThickness(car)
sideNormals(ctx, transverseResidual, flushLip)

finishSeams(ctx)
blendCowlCorners(cowlJoins, flushLip)

// Match the first tangent loop at the moving upper door edges.
function flushLip(panel, include) {
  const {index, attributes, userData} = panel.geometry
  const {gridCols, gridRows} = userData
  const first = 2*(userData.outerIndices ?? (gridCols-1)*(gridRows-1)*6)
  for(let t=first;t<index.count;t+=6*(userData.rimSegments||3)){
    const face=index.getX(t+1), lip=index.getX(t+2)
    if(include(face,gridCols)) attributes.normal.copyAt(lip,attributes.normal,face)
  }
}
for (const material of [glass, lens]) material.side = T.FrontSide
