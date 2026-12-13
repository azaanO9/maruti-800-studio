import { fascia } from './fascia.mjs'
import { services } from './services.mjs'
import { powertrain } from './powertrain.mjs'
import { buildBIW } from './monocoque.mjs'
import { buildFittings } from './fittings.mjs'
import { buildBrakes } from './brakes.mjs'
import { buildChassis } from './chassis.mjs'
import { buildLamps } from './lamps.mjs'
import { buildWings } from './wings.mjs'
import { buildAprons } from './aprons.mjs'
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
  return add(g, n, new T.TubeGeometry(curve, smooth ? pts.length * 5 : pts.length, r, 8, loop), m)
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
let hood = joint('Bonnet', [-915, 901, 0]),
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
for (let i = 0; i < 4; i++) {
  let a = seq(96, (t) => (i < 2 ? bonnet(i, t) : bonnet(t, i - 2)))
  path(hood, 'Rolled edge', paint, a, 2.1)
  path(
    hood,
    'Shut line',
    seal,
    a.map(([x, y, z]) => [x, y - 2, z]),
    3.6,
  )
}
grid(
  hood,
  'Inner pressing',
  paint,
  48,
  54,
  (u, v) => {
    let p = bonnet(0.046 + 0.94 * u, 0.016 + 0.968 * v)
    p[1] -= 12 + 7 * sin(PI * v)
    return p
  },
  [0, -1, 0],
)
for (let s of [-1, 1])
  for (let k of [0, 1]) {
    let f = (u, v) => {
      let [x, y, z] = bonnet(0.12 + 0.39 * k + 0.32 * u, 0.5 + s * (0.052 + 0.362 * v))
      return [x, y - 19, z]
    }
    path(hood, 'Pressed reinforcement', paint, ring(f, 0.17), 12, true)
  }
for (let z of [-263, 263]) {
  let [x, y] = bonnet(0.76, (1 + z / 605) / 2)
  box(hood, 'Washer nozzle', black, [x, y + 3, z], [22, 9, 13], 4)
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
grid(car, 'Roof', paint, 124, 86, roof, up)
// Rounded perimeter in surface coordinates
function ring(f, r = 0.08) {
  let pts = []
  for (let k = 0; k < 4; k++) {
    let a = (k * tau) / 4,
      x = k == 0 || k == 3 ? 1 - r : r,
      y = k < 2 ? 1 - r : r
    for (let j = 0; j < 6; j++) {
      let b = a + (j * PI) / 10
      pts.push(f(x + r * cos(b), y + r * sin(b)))
    }
    let p = [x + r * cos(a + PI / 2), y + r * sin(a + PI / 2)]
    for (let j = 1; j < 20; j++)
      pts.push(f(p[0] + ((1 - 2 * r) * -cos(a) * j) / 20, p[1] - ((1 - 2 * r) * sin(a) * j) / 20))
  }
  return pts
}
function pane(g, f, dir, pad = 0.065) {
  // Evaluate the perimeter in parameter space. Interpolating across the
  // curved belt in XYZ left small triangular openings between stations.
  const uvRing = ring((u,v)=>[u,v], g===boot ? 0.002 : 0.006)
  const inner = ring((u, v) => f(L(pad, 1 - pad, u), L(pad, 1 - pad, v)), 0.085)
  function sample(a, u) {
    let i = (u * a.length) | 0
    return a[i % a.length].map((x, k) => L(x, a[(i + 1) % a.length][k], u * a.length - i))
  }
  grid(
    g,
    'Window surround',
    paint,
    g===boot ? 500 : 200,
    12,
    (u,v)=>{
      const coords = sample(uvRing,u)
      const rim = f(...coords)
      const inside=sample(inner,u)
      return rim.map((x,i)=>L(x,inside[i],v)+dir[i]*(g===boot ? 1.45 : 2.4)*sin(v*PI))
    },
    dir,
  )
  path(g, 'Weatherstrip', seal, inner, 8, true)
  path(
    g,
    'Rubber bead',
    graphite,
    inner.map((p) => p.map((x, i) => x + dir[i] * 7)),
    2.7,
    true,
  )
  grid(
    g,
    'Safety glass',
    glass,
    44,
    26,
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
  return p
}
pane(car, wind, front, 0.042)
grid(
  car,
  'Vent plenum',
  paint,
  26,
  112,
  (u, v) => {
    let p = mix(bonnet(1, v), wind(v, 0), u)
    p[1] += 2.5 * sin(PI * u)
    return p
  },
  up,
)
path(
  car,
  'Cowl seal',
  graphite,
  seq(102, (t) => bonnet(1, t)),
  2.5,
)
for (let s of [-1, 1]) {
  for (let j = 0; j < 20; j++) {
    let z = s * (92 + 16 * j),
      p = mix(bonnet(1, (1 + z / 612) / 2), wind((1 + z / 641) / 2, 0), 0.48)
    box(car, 'Air inlet', seal, [p[0], p[1] + 3, z], [32 + 17 * (z / 398) ** 2, 3, 7], 2)
  }
  let z = s * 276
  const w = (a, b) => {
    let p = wind(0.5 + a / 1290, b)
    p[0] -= 11
    p[1] += 7
    return p
  }
  let pivot = w(z - 199, 0.018)
  cyl(car, 'Pivot', black, pivot, [pivot[0] - 13, pivot[1] + 7, pivot[2]], 15)
  path(car, 'Wiper arm', black, [pivot, w(z - 119, 0.059), w(z + 20, 0.093)], 7, false, true)
  path(
    car,
    'Blade',
    seal,
    seq(25, (t) => w(z - 237 + 474 * t, 0.085 + 0.018 * sin(t * PI))),
    5.8,
  )
  for (let q of [-1, 1])
    path(
      car,
      'Wiper stay',
      graphite,
      [w(z, 0.099), w(z + q * 100, 0.116), w(z + q * 206, 0.09)],
      4,
      false,
      true,
    )
}
const back = (u, v) => {
  let t = u * 2 - 1,
    p = mix([1553 - 49 * t * t, 919 + 9 * t * t, t * 626], roof(1, u), v)
  p[0] += (32 - 11 * t * t) * sin(PI * v)
  p[2] += 18 * t * sin(PI * v)
  return p
}
pane(boot, back, rear, 0.071)
function tail(u, v) {
  const t = 2 * u - 1,
    y = L(538, 919 + 9 * t * t, v)
  // Re-entrant lens corners, lock ledge and the lower turned edge are part
  // of the skin, preserving the silhouette as the hatch rotates.
  const z = cubic(
    [
      [538, 452],
      [550, 450],
      [590, 455],
      [650, 471],
      [719, 498],
      [755, 519],
      [772, 535],
      [781, 554],
      [786, 574],
      [789, 612],
      [793, 625],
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
  const rim = 1553-49*t*t+(919+9*t*t-y)*(.64+.18*t*t)
  return [L(reach,rim,smooth((y-875)/43)), y, t*z]
}
const lampHeight = 390*.628
function tailLamp(s,u,v,offset=0){
  const p=tail((s+1)/2,v*.628), angle=u*PI/2
  const edge=abs(p[2])+4.6
  const wrap=width(1536,p[1])-3.8
  return [1536+(p[0]-1536+offset)*cos(angle), p[1], s*L(edge,wrap+offset,sin(angle))]
}
grid(boot, 'Liftgate', paint, 140, 196, tail, rear)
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
grid(
  boot,
  'Hatch lining',
  dark,
  32,
  16,
  (u, v) => {
    let p = tail(0.03 + 0.94 * u, 0.054 + 0.88 * v)
    p[0] -= 48
    return p
  },
  front,
)
for (let i of [0, 1])
  grid(
    boot,
    'Hatch return',
    paint,
    7,
    196,
    (u, v) => {
      let p = tail(i, v)
      p[0] -= u * 53 + 1.4 * (1-u) * smooth((v-.61)/.016)
      return p
    },
    [0, 0, 2 * i - 1],
  )
// Rolled edge tucked behind the catch. Bridge the inner flange to the
// trim panel so the rear horizon cannot show through below the hatch.
grid(boot,'Hatch lining flange',paint,118,8,(u,v)=>{
  const [x,y,z]=tail(u,0)
  return [x-31-20*v,y+24*v,z*(1-.024*v)]
},[0,-1,0])
grid(car,'Tailgate sill seal',seal,112,7,(u,v)=>{
  const [x,,z]=tail(u,0)
  return [x-4+13*v,518+19*v,z*1.032]
},rear)
// The lettering ledge is stamped into the liftgate surface above.
grid(
  boot,
  'Lock escutcheon',
  graphite,
  30,
  21,
  (u, v) => [1604 + 2 * sin(PI * v)-2*(2*u-1)**2, 709 + 60 * v, (2 * u - 1) * (32 + 11 * v)],
  rear,
)
box(boot, 'Latch', black, [1598, 741, 0], [12, 53, 61], 10)
cyl(boot, 'Cylinder', chrome, [1604, 743, 0], [1609, 743, 0], 13)
box(boot, 'Keyway', voids, [1610, 743, 0], [2, 14, 3], 0)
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
      return tip + d * t * ((1 - Math.exp(-t * 4)) / (1 - Math.exp(-4))) ** (g === b ? 1.94 : 1.15)
    }
    let surf = (u, v) => {
      let x = L(x0, x1, u),
        y
      // Three fixed-point passes keep the arch intersection on both the
      // measured shutline and the curved lower edge of the door.
      for (let k = 0; k < 3; k++) {
        y = L(low(x), belt(x), v)
        let [l, r] = limits(y)
        x = stretch(l, r, u)
      }
      y = L(low(x), belt(x), v)
      const handleX = g === a ? 92 : 927,
        handleY = g === a ? 774 : 784
      const pocket =
        g == a || g == b
          ? 21.6 * Math.exp(-pow((x - handleX) / 92, 6) - pow((y - handleY) / 42, 4)) +
            8 * bump((x - handleX) / 77) * bump((y - handleY + 28) / 34)
          : 0
      const d = y - sideCrease(x),
        edge = min(u, 1 - u) * (x1 - x0)
      const pressed = 1.8 * bump(d / 5) - 2.1 * bump((d - 7) / 10) - 3.3 * smooth(d / 44)
      const barrel = 0.9 * sin(PI * u) * sin(PI * v)
      return side(x, y, pressed + barrel - pocket - 2.4 * bump(edge / 7) - 2.3 * bump((y - low(x)) / 6))
    }
    grid(g, n, paint, Math.ceil((x1 - x0) / 4), 112, surf, d)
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
          g===b && i===1 ? pts : pts.map(([x, y, z]) => [x, y, z - s * 2]),
          g===b && i===1 ? 2.6 : 3.35,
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
      let x = g === a ? 92 : 927,
        handleY = g === a ? 774 : 784
      grid(
        g,
        'Door card',
        plastic,
        54,
        40,
        (u, v) => {
          let [x, y, z] = surf(u, v)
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
          return [x, y, L(z, s * 610, v)]
        },
        up,
      )
      grid(
        g,
        'Door lower fold',
        paint,
        g===b ? 254 : 96,
        12,
        (u, v) => {
          let [x, y, z] = surf(u, 0)
          // Roll the inner hem into the door, away from the tyre.
          const lip = g===b ? smooth((x-667)/62)*v : 0
          return [x-26*lip*clamp((1085-x)/310),y+31*lip*clamp((y-266)/270),L(z,s*610,v)]
        },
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
      box(g, 'Handle pocket', seal, side(x, handleY, -13), [147, 51, 17], 8)
      box(g, 'Pull', black, side(x, handleY + 8, -6), [139, 30, 21], 8)
      box(g, 'Handle ridge', graphite, side(x, handleY + 2, 3.7), [132, 4, 3.3], 1.3)
      if (g == a) {
        cyl(g, 'Key barrel', chrome, side(x + 49, 708, -10), side(x + 49, 708, 2), 14)
        box(g, 'Slot', seal, side(x + 49, 708, 3), [4, 16, 2], 1)
      }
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
    let l = max(-766, limits(430)[0] + 8),
      r = min(732, limits(430)[1] - 8)
    if (l < r) {
      path(
        g,
        'Press line',
        paint,
        seq(92, (t) => side(L(l, r, t), 483, 2.4)),
        2.3,
      )
      grid(g, 'Rub strip', graphite, 90, 5, (u, v) => side(L(l, r, u), 407 + 53 * v, 1.7), d)
    }
    if (l < r)
      grid(
        g,
        'Rub strip',
        graphite,
        64,
        14,
        (u, v) =>
          side(
            L(l, r, u),
            407 + 53 * v,
            1 + 12 * pow(sin(PI * v), 0.46) * smooth((min(u, 1 - u) * (r - l)) / 10),
          ),
        d,
      )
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
  grid(car,'Rocker end return',graphite,11,14,(u,v)=>{
    const y=205+61*v
    return [752-3*sin(PI*v),y,s*L(width(752,y),506,u)]
  },rear)
  for (let x of [-715, 214]) box(car, 'Post', paint, [x, 577, s * 601], [58, 653, 80], 19)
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
        const [x,y,z]=edge(1,t)
        return [x+2.9,y,z-s*2]
      }),
      2.64,
    )
  path(
    b,
    'Divider',
    black,
    seq(26, (v) => line(235, 1081, 294, 955)(0.754, 0.056 + 0.888 * v)),
    8,
  )
  path(
    car,
    'Rain channel',
    paint,
    seq(92, (t) => roof(t, (s + 1) / 2)),
    8,
  )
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
    grid(
      car,
      'Pillar',
      paint,
      20,
      56,
      (u, v) => {
        let p = f((s + 1) / 2, v),
          q = f===back? line(1087,1490,961,1140)(1,v) :
            side(L(x1, x2, v)+17*v**8,L(belt(x1),1339,v),-6)
        if(f===back){
          // Flush lap under the rear window frame. Keep the gasket behind
          // the painted surface, so it is visible only with the lid raised.
          p[2]-=s*1.25
          p[0]+=.18
          return mix(p,q,u).map((x,i)=>x+(i===2?s*5:i===0?2:0)*sin(PI*u))
        }
        return mix(p, q, u).map((x, i) => x + (i == 2 ? s * 11 : 0) * sin(PI * u))
      },
      d,
    )
    path(car,'Pillar edge',f===back?seal:paint,seq(68,t=>{
      const p=f((s+1)/2,t)
      if(f===back){p[0]-=10.55;p[2]+=s*1.65}
      return p
    }),f===back?2.36:7)
  }
  grid(
    car,
    'Cant rail',
    paint,
    90,
    16,
    (u, v) => {
      let p = roof(u, (s + 1) / 2)
      return mix([L(-201, 1119, u), 1338, s * 486], p, v).map(
        (x, i) => x + (i == 2 ? s * 6 : 0) * sin(PI * v),
      )
    },
    d,
  )
  grid(
    a,
    'Sail panel',
    graphite,
    13,
    17,
    (u, v) => side(-632 + 98 * v + (0.999 - v) * 100 * u, 920 + 84 * v, 3),
    d,
  )
  cyl(a, 'Mirror base', black, [-591, 923, s * 625], [-579, 962, s * 738], 19)
  box(a, 'Mirror shell', black, [-579, 989, s * 759], [82, 104, 162], 39).rotation.y = s * 0.19
  box(a, 'Mirror bezel', seal, [-541, 989, s * 752], [22, 94, 143], 11).rotation.y = s * 0.19
  box(a, 'Mirror glass', chrome, [-531, 989, s * 750], [6, 80, 125], 3).rotation.y = s * 0.19
  cyl(car, 'Repeater', black, side(-939, 686), side(-939, 686, 2), 22).scale.x = 1.53
  cyl(car, 'Indicator', amber, side(-939, 686, 2), side(-939, 686, 5), 18).scale.x = 1.53
  if (s == 1) {
    path(
      car,
      'Fuel flap',
      seal,
      ring((u, v) => side(1256 + 151 * u, 683 + 142 * v, 1), 0.16),
      1.8,
      true,
    )
    grid(
      car,
      'Fuel door',
      paint,
      36,
      32,
      (u, v) => {
        const [a, b] = roundUV(u, v, 0.16, 0.16)
        return side(1256 + 151 * a, 683 + 142 * b, 1.7)
      },
      d,
    )
    cyl(car, 'Fuel lock', chrome, side(1373, 776), side(1373, 776, 6), 11)
    box(car, 'Fuel keyway', seal, side(1373, 776, 6), [2, 11, 2], 0.5)
  }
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
  grid(
    car,
    'Cowl corner',
    paint,
    22,
    20,
    (u, v) =>
      mix(
        mix(bonnet(1, (s + 1) / 2), wind((s + 1) / 2, 0), u),
        side(-915 + 233 * u, belt(-915 + 233 * u), -3.3 * u),
        v,
      ),
    up,
  )
}

// Running gear
for (let s of [-1, 1])
  for (let x of [F, R]) {
    let z = s * (x == F ? 607.5 : 600),
      g = joint((x == F ? 'Steer ' : 'Axle ') + (s > 0 ? 'L' : 'R'), [x, 260, z])
    let p = (a, r, h) => [x + r * sin(a), 260 + r * cos(a), z + s * h],
      disc = (n, m, r, h, k) => cyl(g, n, m, p(0, 0, h), p(0, 0, k), r, 80)
    function lathe(n, m, points) {
      grid(
        g,
        n,
        m,
        112,
        points.length - 1,
        (u, v) => {
          let [r, h] = points[Math.round(v * (points.length - 1))]
          return p(tau * u, r, h)
        },
        [0, -1, 0],
      )
    }
    lathe('Radial tire', rub, [
      [150, -57],
      [165, -66],
      [198, -74],
      [224, -73],
      [243, -69],
      [252, -62],
      [257, -54],
      [257, 54],
      [252, 62],
      [243, 69],
      [224, 73],
      [198, 74],
      [165, 66],
      [150, 57],
    ])

    for (let j = -2; j <= 2; j++) {
      let verts = [],
        inds = []
      for (let i = 0; i < 78; i++) {
        let base = verts.length / 3
        for (let h of [-1, 1])
          for (let edge of [-1, 1])
            for (let t of [-1, 1]) {
              let a = ((i + 0.18 * (j % 2) + 0.37 * t + edge * Math.sign(j) * 0.17) * tau) / 78
              verts.push(...p(a, 257 - abs(j) * 1.5 + 3 * h, j * 24 + edge * 10))
            }
        for (let [a, b, c, d] of [
          [0, 1, 3, 2],
          [4, 6, 7, 5],
          [0, 4, 5, 1],
          [2, 3, 7, 6],
          [0, 2, 6, 4],
          [1, 5, 7, 3],
        ])
          inds.push(...(s > 0 ? [a, b, c, a, c, d] : [a, d, c, a, c, b]).map((t) => t + base))
      }
      let geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
      geo.setIndex(inds)
      geo.computeVertexNormals()
      geo.userData.quad = true
      add(g, 'Herringbone', geo, rub)
    }
    for (let r of [170, 176, 223, 229])
      lathe('Sidewall bead', rub, [
        [r - 2, 72],
        [r, 75],
        [r + 2, 72],
      ])
    for (let [msg, offset] of [
      ['145/70 R12', -0.36],
      ['RADIAL', 2.92],
    ]) {
      for (let [j, ch] of [...msg].entries())
        if (ch != ' ') {
          let a = offset + j * 0.077,
            t = label(g, ch, p(a, 200, 74), 11, 1, rub)
          t.rotation.order = 'ZXY'
          t.rotation.y = s > 0 ? 0 : PI
          t.rotation.z = -a
        }
    }
    if (x == F) {
      disc('Rotor', steel, 113, -39, -20)
      box(g, 'Caliper', dark, p(1, 96, -29), [56, 75, 40], 9)
    } else disc('Drum', dark, 114, -36, 19)
    disc('Carrier', dark, 64, -42, 47)
    lathe('Rim barrel', satin, [
      [142, -63],
      [151, -63],
      [154, -54],
      [153, 55],
      [159, 62],
      [157, 69],
      [151, 71],
      [146, 61],
      [139, 47],
      [138, 43],
    ])
    lathe('Rolled rim', steel, [
      [151, 70],
      [154, 73],
      [158, 70],
    ])
    lathe('Dish', satin, [
      [102, 43],
      [98, 46],
      [93, 54],
      [84, 59],
      [74, 62],
      [66, 62],
      [61, 59],
      [43, 60],
      [34, 62],
      [28, 62],
    ])
    for (let i = 0; i < 12; i++) {
      let a = (tau * i) / 12
      let pt = (t, v, off = 0) => {
        let c = cos(t * tau),
          d = sin(t * tau),
          w = 1 / max(abs(c), abs(d))
        return p(
          a + L(c * 0.146, (c * w * PI) / 12, v),
          120 + L(d * 12, d * w * 18, v),
          43 - 4 * bump(v / 0.16) + off,
        )
      }
      grid(g, 'Pierced vent', satin, 32, 8, (u, v) => pt(u, v), [0, 0, s])
      grid(g, 'Drawn flange', dark, 32, 5, (u, v) => pt(u, 0, -11 * v), [0, 0, s])
    }
    cyl(g, 'Valve', seal, p(0.26, 136, 42), p(0.26, 142, 74), 4, 12)
    for (let i = 0; i < 4; i++) {
      let a = (tau * i) / 4
      cyl(g, 'Seat', black, p(a, 57, 57), p(a, 57, 64), 16)
      cyl(g, 'Lug', chrome, p(a, 57, 63), p(a, 57, 78), 11, 6)
      cyl(g, 'Thread', dark, p(a, 57, 78), p(a, 57, 80), 6, 12)
    }
    disc('Grease cap', steel, 35, 55, 70)
    disc('Cap crown', satin, 29, 70, 80)
  }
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
  dial = joint('Speedometer', [-339, 890, -337])
const trim = mat('Gunmetal trim', 0x505357, 0.53, 0.2),
  coal = mat('Dash vinyl', 0x34383d, 0.69),
  denim = mat('Seat inserts', 0x777a7c, 0.96),
  lining = mat('Headliner', 0xbcb8ac, 0.86),
  scarlet = mat('Belt release', 0xcd3923, 0.46),
  blue = mat('Cold', 0x0097c3, 0.4)
box(dash, 'Dash pad', coal, [-603, 791, 0], [364, 211, 1240], 56)
box(dash, 'Lower dash', dark, [-543, 702, 0], [225, 166, 1160], 40)
box(dash, 'Passenger shelf', voids, [-411, 831, 328], [34, 118, 376], 17)
box(dash, 'Passenger tray', plastic, [-390, 780, 328], [83, 49, 394], 22)
box(dash, 'Glovebox', plastic, [-418, 675, 319], [51, 153, 386], 19)
box(dash, 'Catch', seal, [-392, 707, 319], [13, 35, 94], 5)
box(dash, 'Latch', black, [-385, 710, 319], [14, 18, 84], 3)
box(dash, 'Bin lip', plastic, [-411, 895, 335], [42, 19, 356], 8)
for (let s of [-1, 1]) {
  box(dash, 'Defrost grille', seal, [-714, 897, 322 * s], [48, 5, 342], 2)
  for (let j = -14; j <= 14; j++) box(dash, 'Defrost fin', dark, [-714, 900, 322 * s + j * 11], [44, 2, 3], 0)
}
box(dash, 'Pod', coal, [-465, 883, -337], [229, 198, 425], 45)
box(dash, 'Binnacle', black, [-367, 887, -337], [55, 171, 401], 26)
box(dash, 'Cluster face', seal, [-348, 886, -337], [15, 144, 377], 7)
for (let z of [-477, -197]) {
  cyl(dash, 'Auxiliary bezel', dark, [-342, 869, z], [-336, 869, z], 33)
  for (let j = -3; j <= 3; j++)
    box(
      dash,
      'Mark',
      ivory,
      [-334, 868 + 25 * cos(j * 0.34), z + 25 * sin(j * 0.34)],
      [2, 5, 2],
      0,
    ).rotation.x = j * 0.34
  cyl(dash, 'Pointer', scarlet, [-332, 862, z], [-332, 887, z + 10], 1.5, 8)
}
cyl(dash, 'Speed bezel', plastic, [-343, 890, -337], [-338, 890, -337], 73, 80)
cyl(dash, 'Speed face', ivory, [-338, 890, -337], [-336, 890, -337], 67, 96)
for (let j = 0; j <= 32; j++) {
  let t = (j * 4.58) / 32 - 2.29
  box(
    dash,
    'Graduation',
    black,
    [-335, 890 + 61 * cos(t), -337 - 61 * sin(t)],
    [1, j % 4 ? 4 : 9, 1.7],
    0,
  ).rotation.x = -t
  if (j % 4 == 0) label(dash, String(j * 5), [-333, 890 + 49 * cos(t), -337 - 49 * sin(t)], 7, 1, black)
}
label(dash, 'km/h', [-333, 867, -337], 6, 1, black)
box(dash, 'Odometer', seal, [-333, 911, -337], [4, 12, 47], 1)
label(dash, '058742', [-329, 911, -337], 6, 1, ivory)
cyl(dial, 'Needle', scarlet, [-324, 890, -337], [-324, 946, -337], 1.7, 12, 0.65)
cyl(dial, 'Boss', seal, [-332, 890, -337], [-320, 890, -337], 7)
dial.rotation.x = 2.29
for (let i = -2; i <= 2; i++)
  box(dash, 'Tell tale', i == 0 ? red : graphite, [-333, 848, -337 + i * 13], [4, 8, 10], 1)
box(dash, 'Centre stack', plastic, [-422, 753, 0], [102, 315, 246], 32)
for (let z of [-559, -59, 59, 557]) {
  let x = abs(z) > 200 ? -394 : -363
  box(dash, 'Vent bezel', trim, [x - 10, 830, z], [36, 85, 111], 11)
  box(dash, 'Vent cavity', voids, [x + 8, 830, z], [8, 69, 102], 4)
  for (let j = -3; j <= 3; j++) box(dash, 'Louvre', dark, [x + 15, 830 + j * 9, z], [13, 4, 96], 2)
  for (let q of [-1, 1]) box(dash, 'Vent support', black, [x + 15, 830, z + q * 31], [10, 62, 3], 1)
  box(dash, 'Adjuster', satin, [x + 23, 830, z + 12], [7, 10, 22], 2)
}
box(dash, 'Heater surround', dark, [-369, 731, 0], [27, 108, 215], 12)
for (let [z, y, r] of [
  [65, 731, 37],
  [-72, 700, 19],
]) {
  cyl(dash, 'Fan dial', seal, [-357, y, z], [-337, y, z], r)
  box(dash, 'Selector', graphite, [-332, y, z], [13, 14, r * 1.7], 6).rotation.x = 0.71
  for (let i = -3; i <= 3; i++)
    box(dash, 'Legend', ivory, [-336, y + (r - 4) * cos(i * 0.45), z + (r - 4) * sin(i * 0.45)], [2, 3, 3], 0)
}
for (let y of [739, 764]) {
  box(dash, 'Slider slot', voids, [-354, y, -31], [8, 12, 113], 2)
  box(dash, 'Slider', plastic, [-340, y, y == 739 ? -59 : 3], [24, 14, 19], 4)
}
for (let s of [-1, 1]) box(dash, 'Temperature', s < 0 ? red : blue, [-351, 751, -31 + s * 27], [4, 4, 54], 0)
box(dash, 'AC button', seal, [-348, 702, 1], [14, 23, 38], 4)
label(dash, 'A/C', [-339, 702, 1], 8, 1, ivory)
box(dash, 'Blanks', dark, [-355, 640, 0], [32, 43, 214], 6)
box(dash, 'Radio mount', coal, [-387, 514, 0], [165, 141, 248], 21)
box(dash, 'Receiver', seal, [-300, 538, 0], [29, 71, 218], 7)
box(dash, 'Display', voids, [-284, 545, -5], [5, 27, 126], 2)
label(dash, 'FM  98.3', [-280, 545, -5], 11, 1, ivory)
for (let z of [-87, 83]) cyl(dash, 'Volume', satin, [-289, 538, z], [-273, 538, z], 17)
for (let j = -3; j <= 3; j++) box(dash, 'Preset', plastic, [-280, 519, j * 17], [9, 9, 13], 2)
let wheel = joint('Steering', [-170, 824, -337])
cyl(car, 'Column', black, [-484, 621, -337], [-170, 824, -337], 31)
box(car, 'Column cowling', coal, [-278, 754, -337], [143, 95, 123], 27).rotation.z = 0.57
path(
  wheel,
  'Steering rim',
  graphite,
  seq(120, (t) => [-170, 824 + 178 * cos(t * tau), -337 + 178 * sin(t * tau)]).slice(1),
  16.5,
  true,
)
box(wheel, 'Horn pad', coal, [-148, 822, -337], [86, 117, 180], 40)
box(wheel, 'Inset', dark, [-104, 826, -337], [5, 20, 80], 2)
label(wheel, 'MARUTI', [-100, 826, -337], 10, 1, satin)
wheel.rotation.z = 0.57
for (let s of [-1, 1]) {
  box(wheel, 'Spoke', coal, [-171, 793, -337 + s * 119], [39, 51, 128], 16).rotation.x = s * 0.32
  cyl(car, 'Switch stalk', seal, [-282, 765, -337 + s * 40], [-238, 820, -337 + s * 202], 9)
  cyl(car, 'Stalk end', graphite, [-249, 806, -337 + s * 161], [-234, 822, -337 + s * 214], 16)
  for (let j = 0; j < 3; j++)
    box(car, 'Stalk mark', ivory, [-223, 820, -337 + s * (182 + j * 6)], [2, 9, 2], 0)
}
for (let j = 0; j < 3; j++) {
  let z = -215 - j * 123
  cyl(car, 'Pedal arm', dark, [-598, 675, z], [-485, 412, z], 9)
  let p = box(
    car,
    ['Clutch', 'Brake', 'Throttle'][j],
    rub,
    [-478, 401, z],
    [20, j == 2 ? 106 : 59, j == 2 ? 44 : 77],
    8,
  )
  p.rotation.z = 0.3
  for (let i = -2; i <= 2; i++)
    box(car, 'Pedal grip', black, [-467 - i * 3, 401 + i * 10, z], [4, 4, j == 2 ? 36 : 68], 1)
}
box(car, 'Centre tunnel', dark, [140, 303, 0], [863, 109, 164], 46)
box(car, 'Gaiter plate', black, [-97, 360, 0], [167, 23, 141], 9)
for (let i = 0; i < 6; i++)
  box(car, 'Gaiter fold', seal, [-97 + i * 1.6, 372 + i * 12, 0], [131 - i * 16, 19, 117 - i * 13], 9)
cyl(car, 'Shifter', steel, [-88, 433, 0], [-65, 601, 0], 9)
box(car, 'Gear knob', graphite, [-65, 605, 0], [56, 67, 56], 24)
let mark = label(car, '1 3', [-68, 640, 0], 7, 1, ivory)
mark.rotation.set(0, 0, 0)
mark.rotateY(PI / 2)
mark.rotateX(-PI / 2)
let lowmark = label(car, '2 4 R', [-57, 640, 0], 6, 1, ivory)
lowmark.rotation.copy(mark.rotation)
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
  box(car, 'Rear insert', denim, [990, 745, z], [32, 434, 394], 14).rotation.z = -0.19
  box(car, 'Seat base', coal, [113, 337, z], [377, 101, 421], 39)
  box(car, 'Cushion', cloth, [98, 444, z], [496, 145, 484], 66).rotation.z = -0.07
  box(car, 'Seat insert', denim, [62, 505, z], [396, 36, 317], 17).rotation.z = -0.07
  box(car, 'Backrest', cloth, [304, 758, z], [146, 605, 483], 71).rotation.z = -0.18
  box(car, 'Centre insert', denim, [232, 760, z], [28, 490, 314], 13).rotation.z = -0.18
  for (let h of [-1, 1]) {
    box(car, 'Side bolster', cloth, [251, 746, z + h * 176], [149, 547, 112], 55).rotation.z = -0.18
    box(car, 'Outer bolster', cloth, [86, 492, z + h * 183], [438, 98, 112], 43).rotation.z = -0.07
    cyl(car, 'Headrest rail', chrome, [347, 1010, z + h * 78], [365, 1100, z + h * 78], 9)
    box(car, 'Runner', graphite, [93, 300, z + h * 159], [493, 26, 27], 7)
  }
  for (let j = -7; j <= 7; j++) {
    let m = j % 3 ? cloth : trim
    box(car, 'Woven stripe', m, [218, 757, z + j * 18], [2, 444, 3], 0).rotation.z = -0.18
    box(car, 'Woven stripe', m, [61, 523, z + j * 18], [345, 2, 3], 0).rotation.z = -0.07
    box(car, 'Rear stripe', m, [974, 741, z + j * 18], [2, 389, 3], 0).rotation.z = -0.19
  }
  box(car, 'Headrest', cloth, [365, 1121, z], [129, 154, 269], 52).rotation.z = -0.12
  box(car, 'Buckle', black, [166, 481, s * 70], [53, 106, 44], 12).rotation.z = 0.25
  box(car, 'Release key', scarlet, [153, 533, s * 70], [37, 9, 31], 3).rotation.z = 0.25
  path(
    car,
    'B pillar trim',
    coal,
    [
      [207, 755, s * 576],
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
    p[1] -= 21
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
  alloy = mat('Cast aluminium', 0x85888a, 0.49, 0.76),
  brass = mat('Brass', 0xb08a4a, 0.33, 0.69),
  battery = mat('Battery case', 0x3ba24e, 0.32),
  poly = mat('HDPE', 0xe5d9b1, 0.53),
  yellow = mat('Service', 0xf1b526, 0.4)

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
  box(car, 'Hinge bracket', steel, [-893, 842, s * 557], [87, 71, 31], 8)
}
box(motor, 'Crankcase', dark, [-1150, 510, -109], [304, 286, 367], 31)
box(motor, 'Sump', black, [-1150, 343, -109], [255, 83, 353], 29)
box(motor, 'Cylinder head', alloy, [-1148, 635, -109], [248, 122, 361], 16)
box(motor, 'Valve cover', satin, [-1162, 708, -109], [194, 67, 353], 22)
box(motor, 'Timing cover', graphite, [-1160, 572, -320], [208, 349, 69], 32)
for (let j = -8; j <= 8; j++) box(motor, 'Rocker rib', alloy, [-1164, 743, -109 + j * 18], [146, 11, 6], 2)
cyl(motor, 'Oil filler', seal, [-1214, 732, -214], [-1214, 765, -214], 35)
box(motor, 'Oil cap grip', yellow, [-1214, 766, -214], [13, 8, 49], 3)
box(motor, 'Transaxle', alloy, [-1136, 487, 208], [263, 217, 306], 62)
for (let j = 0; j < 6; j++) box(motor, 'Gearbox rib', satin, [-1136, 487, 124 + j * 27], [275, 232, 8], 3)
cyl(motor, 'Distributor', alloy, [-1147, 665, 56], [-1147, 665, 166], 50)
cyl(motor, 'Distributor cap', black, [-1147, 665, 166], [-1147, 665, 207], 54)
for (let i = -1; i <= 1; i++) {
  let z = -109 + i * 94
  cyl(motor, 'Plug boot', seal, [-1258, 663, z], [-1289, 701, z], 16)
  path(
    motor,
    'HT lead',
    rub,
    [
      [-1289, 701, z],
      [-1302, 746, z + 29],
      [-1216 + i * 25, 749, 125],
      [-1147 + 28 * i, 695, 221],
      [-1147 + 28 * i, 681, 193],
    ],
    6,
    false,
    true,
  )
  path(
    motor,
    'Exhaust branch',
    alloy,
    [
      [-1241, 599, z],
      [-1323, 585, z],
      [-1344, 477, -105 + 42 * i],
      [-1234, 338, -105],
    ],
    27,
    false,
    true,
  )
  path(
    motor,
    'Intake runner',
    alloy,
    [
      [-1032, 618, z],
      [-997, 691, z],
      [-956, 722, z],
    ],
    32,
    false,
    true,
  )
  cyl(motor, 'Injector', dark, [-996, 710, z], [-980, 756, z], 14)
  for (let x of [-1238, -1082]) cyl(motor, 'Cover fastener', steel, [x, 725, z], [x, 742, z], 8, 6)
}
box(motor, 'Plenum', alloy, [-942, 728, -118], [125, 91, 347], 33)
for (let j = -8; j <= 8; j++) box(motor, 'Plenum rib', satin, [-942, 773, -118 + j * 16], [89, 8, 7], 3)
cyl(motor, 'Fuel rail', steel, [-1000, 748, -284], [-1000, 748, 58], 10)
cyl(motor, 'Throttle body', alloy, [-956, 741, 49], [-956, 741, 149], 45)
path(
  motor,
  'Intake duct',
  black,
  [
    [-956, 741, 137],
    [-1060, 768, 185],
    [-1191, 769, 119],
    [-1212, 781, -216],
    [-1178, 732, -394],
  ],
  40,
  false,
  true,
)
for (let i = 0; i < 10; i++)
  cyl(motor, 'Bellows', rub, [-1210, 780, -100 - i * 13], [-1210, 780, -106 - i * 13], 44)
box(motor, 'Filter housing', black, [-1116, 683, -400], [165, 101, 151], 17)
for (let i = 0; i < 6; i++) box(motor, 'Airbox rib', graphite, [-1171 + i * 21, 733, -400], [6, 9, 124], 3)
box(car, 'Radiator', black, [-1420, 510, 171], [65, 271, 664], 14)
for (let i = 0; i < 55; i++) box(car, 'Cooling fin', satin, [-1387, 508, i * 11 - 137], [8, 228, 4], 0)
cyl(car, 'Filler neck', alloy, [-1420, 637, 273], [-1420, 681, 273], 26)
cyl(car, 'Radiator cap', steel, [-1420, 682, 273], [-1420, 693, 273], 36)
cyl(car, 'Warning', yellow, [-1420, 693, 273], [-1420, 696, 273], 23)
path(
  motor,
  'Upper radiator hose',
  rub,
  [
    [-1418, 613, 269],
    [-1345, 691, 252],
    [-1294, 686, 137],
    [-1192, 622, 89],
  ],
  23,
  false,
  true,
)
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
box(car, 'Reservoir', poly, [-1311, 683, -526], [203, 141, 98], 22)
cyl(car, 'Coolant cap', yellow, [-1320, 752, -526], [-1320, 767, -526], 31)
cyl(car, 'Brake servo', black, [-847, 698, -333], [-914, 698, -333], 92)
cyl(car, 'Master cylinder', satin, [-914, 698, -333], [-1030, 698, -333], 26)
box(car, 'Brake reservoir', poly, [-957, 797, -352], [103, 68, 72], 13)
cyl(car, 'Brake cap', black, [-950, 830, -352], [-950, 846, -352], 32)
cyl(car, 'Wiper motor', black, [-884, 799, -193], [-884, 799, -327], 40)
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
      [201, 914, s * 606],
      [255, 1271, s * 473],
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
  path(
    car,
    'Hatch gasket',
    seal,
    [
      [1134, 1310, s * 476],
      [1264, 1176, s * 511],
      [1453, 918, s * 580],
      [1497, 813, s * 571],
      [1493, 750, s * 511],
      [1501, 606, s * 436],
      [1503, 537, s * 404],
    ],
    13,
    false,
    true,
  )
}
for (let [x, z, y] of [
  [-1148, -123, 657],
  [-1126, 258, 488],
]) {
  cyl(motor, 'Dipstick', brass, [x, y, z], [x - 74, y + 100, z - 65], 3)
  path(
    motor,
    'Dipstick loop',
    yellow,
    seq(33, (t) => [x - 74, y + 115 + sin(t * tau) * 15, z - 65 + cos(t * tau) * 11]).slice(1),
    3.6,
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
grid(
  nose,
  'Nose support',
  paint,
  106,
  28,
  (u, v) => {
    let t = 2 * u - 1
    const recess = 54 * smooth((abs(t) - 0.495) / 0.148) * smooth(v * 7) * smooth((1 - v) * 8)
    return [-1593 + 36 * t * t + recess, 530 + v * (155 + 20 * t * t), t * 667]
  },
  front,
)
grid(
  nose,
  'Upper nose lip',
  paint,
  110,
  16,
  (u, v) => {
    let p = bonnet(0, u),
      t = 2 * u - 1
    const q = mix([-1604 + 28 * t * t, 656 + 41 * smooth((abs(t) - 0.6) / 0.13), t * 578], p, v)
    q[0] -= 5.4 * sin(v * PI)
    q[1] -= 3.3 * v
    return q
  },
  front,
)
function grille(u, v) {
  let t = 2 * u - 1
  return [-1621 + 13 * t * t + 3 * v, 551 + 110 * v, (357 + 39 * v) * t]
}
grid(
  nose,
  'Lower pressed reveal',
  paint,
  114,
  14,
  (u, v) => [-1618 + 13 * (2 * u - 1) ** 2, 522 + 30 * v, 744 * (u - 0.5)],
  front,
)
grid(nose, 'Grille opening', voids, 78, 18, grille, front)
path(nose, 'Grille surround', graphite, ring(grille, 0.048), 7, true)
for (let d of [-1, 1])
  for (let i = -18; i <= 18; i++) {
    let pts = []
    for (let j = 0; j <= 24; j++) {
      let v = j / 24,
        z = i * 26 + d * (v - 0.5) * 166
      if (abs(z) < 355 + 39 * v) pts.push([-1624 + 13 * (z / 375) ** 2, 551 + 110 * v, z])
    }
    if (pts.length > 1) path(nose, 'Mesh', graphite, pts, 2.6)
  }
path(
  nose,
  'Centre blade',
  graphite,
  seq(70, (t) => [-1629 + 14 * (t * 2 - 1) ** 2, 604, t * 748 - 374]),
  10,
)
path(
  nose,
  'Blade highlight',
  satin,
  seq(70, (t) => [-1639 + 14 * (t * 2 - 1) ** 2, 608, t * 748 - 374]),
  1.9,
)
function badge(g, x, y, z, scale = 1) {
  let shape = new T.Shape(),
    outline = [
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
  for (let [i, [a, b]] of outline.entries()) shape[i ? 'lineTo' : 'moveTo'](a * scale, b * scale)
  shape.closePath()
  let mesh = add(
    g,
    'S badge',
    new T.ExtrudeGeometry(shape, { depth: 4, bevelSize: 1.6, bevelThickness: 1.5, bevelSegments: 3 }),
    chrome,
    [x, y, z],
  )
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
  let clear = (u, v) => face(u, v, 6)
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
  )
  path(light, 'Moulded lip', black, ring(clear, 0.018), 2.6, true)
  grid(
    light,
    'Outer return',
    paint,
    26,
    38,
    (u, v) => {
      let p = face(1, v),
        y = 532 + 189 * v
      let q = mix(p, [-1570, y, s * (width(-1570, y) - 2.4)], u)
      q[0] -= 4 * sin(PI * u)
      q[2] += s * 4 * sin(PI * u)
      return q
    },
    [0, 0, s],
  )
  grid(
    light,
    'Headlamp brow',
    paint,
    78,
    20,
    (u, v) => {
      let p = face(u, 1),
        b = bonnet(0, 0.5 + s * 0.5 * min(1, abs(p[2]) / 578))
      const w = clamp((abs(p[2]) - 578) / 96)
      let q = mix(p, [b[0] + 1 - 7 * w, b[1] - 2 + 15 * w ** 3 + 4 * sin(PI * w), p[2]], v)
      q[0] -= 4 * sin(PI * v)
      return q
    },
    up,
  )
  // Close the reveal underneath the lenses to the bumper top.
  grid(
    light,
    'Lamp ledge',
    paint,
    78,
    12,
    (u, v) => {
      let a = face(u, 0, 4)
      return [a[0] - 2 + 2 * v, 540 - 15 * v, a[2]]
    },
    front,
  )
  grid(
    light,
    'Brow return',
    paint,
    32,
    8,
    (u, v) => {
      let p = bonnet(0, (s + 1) / 2),
        x = L(p[0], -1570, u)
      return [
        x + 1,
        L(710, L(717, belt(x), u ** 3) + 5 * sin(PI * u), v),
        s * (578 + u * (width(-1570, belt(-1570)) - 578)),
      ]
    },
    front,
  )
  grid(
    light,
    'Lamp lower return',
    paint,
    82,
    6,
    (u, v) => {
      let a = face(u, 0, 4)
      return [a[0] - 1 + 33 * v, 526 - 3 * v, a[2]]
    },
    up,
  )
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
    let facet = 0.59 * sin(15 * angle + 0.84 * v) * v + 0.105 * cos(8 * v * PI)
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
    path(
      light,
      'Bulb shield support',
      chrome,
      [
        [bx + 1, by - 39, bz + 34 * d * s],
        [bx + 4, by - 16, bz + 11 * d * s],
        [bx + 4, by, bz + 8 * d * s],
      ],
      1.22,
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
  cyl(light, 'Pilot surround', seal, [px + 11, py, pz], [px + 2, py, pz], 24, 48)
  cyl(light, 'Pilot', satin, [px + 2, py, pz], [px - 1, py, pz], 20, 48, 16)
  cyl(light, 'W5W', lamp, [px, py, pz], [px - 3, py, pz], 10)
  // Horizontal smoked prismatic lenses along the outside of the housing.
  for (let i = 0; i < 14; i++) {
    const row = 0.068 + i * 0.065
    grid(
      light,
      'Corner prism',
      i % 3 === 0 ? plastic : graphite,
      15,
      6,
      (u, v) => {
        let a = 0.793 - 0.114 * abs(0.6 - row) ** 1.7
        return face(L(a, 0.963, u), row + 0.047 * v, 0.8 + 1.74 * sin(PI * v))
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
  // wraparound rear combination lamps
  let rearLamp = group('Combination ' + s)
  const tf=(u,v,o=0)=>tailLamp(s,u,v,o)
  grid(rearLamp, 'Gasket', seal, 66, 65, (u, v) => tf(u, v), rear)
  path(
    rearLamp,
    'Outer seal',
    seal,
    ring((u, v) => tf(u,v,1.4),.046),
    2.48,
    true,
  )
  // Close off the space underneath the combination light and roll
  // the backing lip around the outboard edge to meet the bumper.
  grid(rearLamp,'Lower mounting lip',graphite,80,9,(u,v)=>{
    const [x,y,z]=tf(u,0,-1.4)
    return [x+5*v*cos(u*PI/2),y-16*v,z+s*4*v*sin(u*PI/2)]
  },rear)
  grid(rearLamp,'Lower mounting shelf',graphite,80,8,(u,v)=>{
    const [x,y,z]=tf(u,0,-1.4)
    return [x+5*cos(u*PI/2)+42*v,y-12+5*v,z+s*4*sin(u*PI/2)]
  },up)
  // At the outer corner a red perimeter wraps around the quarter panel.
  // The horizontal clear strip and circular lens are both moulded into it.
  grid(
    rearLamp,
    'Prismatic cover',
    red,
    88,
    94,
    (u, v) => {
      const [a, b] = roundUV(u, v, 0.04, 0.08)
      return tf(0.012 + 0.97 * a, 0.018 + 0.963 * b, 4 + 1.5 * sin(b * PI) + 0.17 * sin(PI * b * 54))
    },
    rear,
  )
  grid(
    rearLamp,
    'Reverse prismatic cover',
    steel,
    80,
    36,
    (u, v) => {
      const [a, b] = roundUV(u, v, 0.06, 0.17)
      return tf(0.043 + 0.78 * a, 0.109 + 0.159 * b, 6.5 + sin(b * PI * 20) * 0.6)
    },
    rear,
  )
  // Project circular facets onto the curved lens in model space, with
  // the lateral coordinate held constant as the inner edge sweeps outward.
  const facet=(z,y,o)=>{
    const v=(y-538)/lampHeight
    const left=abs(tf(0,v)[2]), right=abs(tf(1,v)[2])
    return tf(2/PI*Math.asin(clamp((z-left)/(right-left))),v,o)
  }
  for (let [cy, r, col] of [
    [739, 27, amber],
    [654, 42, signal],
  ]) {
    const optic = (u, v) => {
      const a = u * tau,
        k = 0.5 + r * v
      return facet(
        598 + k * cos(a),
        cy + k * sin(a),
        2.8 + 1.45 * (1 - v * v) + 0.1 * cos(16 * a) * v + 0.09 * cos(9 * PI * v),
      )
    }
    grid(rearLamp, 'Indicator lens', col, 88, 30, optic, rear)
    for (let r of [0.973, 0.899])
      path(rearLamp, 'Round optic', r > 0.92 ? red : col, seq(78, (t) => optic(t, r)).slice(1), .92, true)
    for (let j = -10; j <= 10; j++) {
      let y = (j * r) / 11,
        half = sqrt(r * r - y * y)
      path(
        rearLamp,
        'Lens flute',
        cy === 739 ? amber : signal,
        seq(24, (t) => {
          const x = half * (2 * t - 1)
          return facet(598 + x, cy + y, 3.01+1.45*(1-(x*x+y*y)/(r*r)))
        }),
        0.48,
      )
    }
  }
  grid(
    car,
    'Corner cap',
    paint,
    54,
    96,
    (u, v) => {
      // Run the outboard edge along the exact quarter-panel boundary.
      // At the lamp, start on the seal. At the top, finish on the C-pillar.
      const a=tf(u,1)
      const h=tail((s+1)/2,.628+.372*v)
      const atBelt = smooth((h[1]-belt(1536))/(928-belt(1536)))
      const edge = 1536-46*atBelt
      const y = min(h[1],belt(edge))
      const d = y-sideCrease(edge)
      const stamp=1.8*bump(d/5)-2.1*bump((d-7)/10)-3.3*smooth(d/44)
      const outZ=width(edge,y)+stamp-2.4*bump((1536-edge)/7)
      const x=h[0]+.18
      const z=abs(h[2])-1.25
      const angle=u*PI/2
      const corner=[
        L(x,edge,1-cos(angle)),
        L(h[1],y,u),
        s*L(z,outZ,sin(angle))
      ]
      const pillar=[L(x,edge,u)+2*sin(PI*u),corner[1],s*(L(z,outZ,u)+5*sin(PI*u))]
      const skin=mix(corner,pillar,smooth((v-.57)/.43))
      return mix(skin,[a[0],h[1],a[2]],smooth(u/.25)*(1-smooth(v/.132)))
    },
    rear,
  )
  grid(
    car,
    'Wheel house liner',
    voids,
    52,
    20,
    (u, v) => [F + 329 * cos(u * PI), 257 + (2 + 329 * sin(u * PI)) * v, s * 394],
    [0, 0, s],
  )
  box(car, 'Hatch hinge', graphite, [1171, 1360, s * 352], [55, 19, 58], 7)
}
for (let s of [-1, 1]) {
  const z = 393 * s,
    x = 1589,
    left = s > 0
  const pad = box(boot, 'Badge backing', seal, [x, 813, z], [8, left ? 43 : 30, left ? 140 : 122], 3)
  pad.rotation.y = s * 0.077
  const legend = left ? ['MARUTI', 'SUZUKI'] : ['800 AC']
  legend.forEach((text, i) => {
    const l = label(boot, text, [x + 5, left ? 824 - i * 21 : 813, z], left ? 16.5 : 21, 1, steel)
    l.scale.x = left ? 1.48 : 1.16
    l.rotation.y = PI / 2 + s * 0.077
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
buildAprons(ctx)
buildWings(ctx)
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
// Match the forward overhang measured from the side wireframe.
// Evaluate in assembled millimetres, then return each part to its hinge space.
car.updateMatrixWorld(true)
// Smooth residual from the end views after the first fit. Work in the
// assembled reference frame so adjacent frames, seams, seals and returns
// follow the same transverse stations. Leave the arches below the bumper,
// running gear, and centre of the cabin in their original coordinates.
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
const local = new T.Matrix4().makeScale(1000, 1000, 1000)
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
  let changed = false
  for (let i = 0; i < attr.count; i++) {
    p.fromBufferAttribute(attr, i).applyMatrix4(m)
    if (p.y <= 502 || (p.x >= -1190 && (p.y <= 524 || abs(p.z) < 255))) continue
    if (fitShell && p.y > 524 && abs(p.z) > 255) {
      const inset = cubic(transverseResidual, p.y) * smooth((abs(p.z) - 255) / 252)
      p.z -= Math.sign(p.z) * inset
    }
    let delta = 54 * smooth((-1190 - p.x) / 422) * smooth((p.y - 502) / 25)
    p.x += delta
    p.applyMatrix4(inverse)
    attr.setXYZ(i, p.x, p.y, p.z)
    changed = true
  }
  if (changed && g.userData.quad) g.computeVertexNormals()
})

buildChassis(ctx)
buildBIW(ctx)
powertrain(ctx)
services(ctx)
fascia(ctx)
giveThickness(car)

// Match paint normals across the moving joint while leaving every panel
// independently hinged. The fixed patch inherits the tangent of the lid
// along its inner edge, fading to its own curvature over the shoulder.
// Carry the finish around the first support loop of a flush edge.
// The second loop still shades the inside wall when the hatch opens.
function flushLip(panel, include) {
  const {index, attributes, userData} = panel.geometry
  const {gridCols, gridRows} = userData
  const first = (gridCols-1)*(gridRows-1)*12
  for(let t=first;t<index.count;t+=18){
    const face=index.getX(t+1), lip=index.getX(t+2)
    if(include(face,gridCols)) attributes.normal.copyAt(lip,attributes.normal,face)
  }
}
function matchHatchEdge(panel, lid, start, end, span, column=0) {
  const {gridRows: rows, gridCols: cols} = panel.geometry.userData
  const outer = panel.geometry.attributes.normal
  const source = lid.geometry.attributes.normal
  const a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3()
  for(let j=0;j<rows;j++){
    const t = L(start,end,j/(rows-1))
    const lo = Math.floor(t)
    a.fromBufferAttribute(source,lo*span+column)
    b.fromBufferAttribute(source,Math.ceil(t)*span+column)
    a.lerp(b,t-lo).normalize()
    for(let i=0;i<=5;i++){
      const k=j*cols+i
      n.fromBufferAttribute(outer,k).lerp(a,1-smooth(i/5)).normalize()
      outer.setXYZ(k,n.x,n.y,n.z)
    }
  }
}
const hatchSkin = boot.getObjectByName('Liftgate')
const hatchFrame = boot.getObjectByName('Window surround')
flushLip(hatchFrame,(i,cols)=>i<cols)
flushLip(hatchSkin,(i,cols)=>i>=123*cols)
for(const panel of car.children) {
  if(!panel.isMesh || !['Corner cap','Pillar'].includes(panel.name)) continue
  const p=panel.geometry.attributes.position
  if(p.getX(0)<0)continue
  flushLip(panel,(i,cols)=>i%cols===0)
  const left=p.getZ(0)>0
  if(panel.name==='Corner cap'){
    const col=left?140:0
    matchHatchEdge(panel,hatchSkin,196*.628,196,141,col)
  } else {
    matchHatchEdge(panel,hatchFrame,left?400:250,left?500:150,1)
  }
}
for (const material of [glass, lens]) material.side = T.FrontSide
