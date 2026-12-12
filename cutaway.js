import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
// Illustrative slider-crank section. Engine dimensions in mm.
export function section() {
  const g = new T.Group(),
    pi = Math.PI
  g.scale.setScalar(0.0034)
  g.position.y = 0.472
  const metal = (color, metalness = 0.68, roughness = 0.33) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
  let silver = metal(0xc8c9ca),
    cast = metal(0x686e76),
    polished = metal(0xf3f1ec, 0.9, 0.18),
    black = metal(0x202429, 0.33),
    gold = metal(0xbb9038),
    ceramic = metal(0xe7e3dd, 0.08)
  function add(parent, geo, m, x, y, z) {
    let o = new T.Mesh(geo, m)
    o.position.set(x, y, z)
    o.castShadow = true
    o.receiveShadow = true
    parent.add(o)
    return o
  }
  function box(p, m, x, y, z, w, h, d, r = 2) {
    return add(p, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
  }
  function cyl(p, m, x, y, z, r, h, horizontal = false) {
    let o = add(p, new T.CylinderGeometry(r, r, h, 56), m, x, y, z)
    if (horizontal) o.rotation.x = pi / 2
    return o
  }
  let shaft = new T.Group(),
    camshaft = new T.Group(),
    sets = []
  g.add(shaft, camshaft)
  camshaft.position.y = 252
  box(g, black, 26, -80, 0, 109, 46, 275, 11)
  box(g, cast, 51, 90, 0, 25, 207, 287, 8)
  box(g, cast, 24, 205, 0, 80, 23, 285)
  for (let z of [-137, -45, 45, 137]) {
    box(g, cast, 12, 121, z, 97, 139, 9)
    box(g, cast, 0, 9, z, 111, 97, 12, 6)
    cyl(g, silver, 0, 0, z, 27, 13, true)
    cyl(shaft, polished, 0, 0, z, 17, 32, true)
    box(g, cast, 0, 235, z, 53, 57, 13, 6)
    cyl(g, silver, 0, 252, z, 16, 17, true)
  }
  for (let i of [0, 1, 2]) {
    let z = (i - 1) * 91,
      angle = [0, (4 * pi) / 3, (8 * pi) / 3][i],
      unit = new T.Group()
    unit.position.z = z
    shaft.add(unit)
    unit.rotation.z = angle
    let bore = add(g, new T.CylinderGeometry(34.25, 34.25, 126, 56, 1, true, 0, pi), cast, 0, 128, z)
    for (let y of [66, 190]) {
      let edge = add(g, new T.RingGeometry(34.25, 39, 50, 1, -pi / 2, pi), polished, 0, y, z)
      edge.rotation.x = pi / 2
    }
    for (let q of [-1, 1]) {
      box(g, cast, -13, 127, z + q * 38, 35, 128, 7, 1)
      box(unit, cast, 0, 6, q * 19, 36, 91, 12, 5)
      cyl(unit, cast, 0, -23, q * 19, 27, 14, true)
      cyl(unit, silver, 0, 36, q * 19, 15, 12, true)
    }
    cyl(unit, polished, 0, 36, 0, 12, 35, true)
    let slug = new T.Group()
    g.add(slug)
    slug.position.z = z
    cyl(slug, silver, 0, 6, 0, 33.96, 48)
    for (let h of [15, 21, 26]) cyl(slug, black, 0, h, 0, 34.1, 1.96)
    let pin = cyl(slug, cast, 0, 0, 0, 10, 70)
    pin.rotation.z = pi / 2
    let rod = new T.Group()
    g.add(rod)
    rod.position.z = z
    box(rod, silver, 0, 60, 0, 14, 120, 13)
    for (let h of [-6, 6]) box(rod, silver, h, 61, 0, 4, 111, 18, 1)
    cyl(rod, cast, 0, 0, 0, 19, 23, true)
    cyl(rod, polished, 0, 0, 0, 15, 24, true)
    let valves = []
    for (let s of [-1, 1])
      for (let row of [-1, 1]) {
        let valve = new T.Group()
        g.add(valve)
        valve.position.z = z + row * 14
        valve.position.x = s * 15
        cyl(valve, polished, 0, 218, 0, 3, 47)
        cyl(valve, silver, 0, 195, 0, 11, 4)
        cyl(valve, cast, 0, 240, 0, 10, 5)
        let pts = Array.from(
          { length: 86 },
          (_, j) => new T.Vector3(7 * Math.cos(j * 0.4), 213 + j * 0.29, 7 * Math.sin(j * 0.4)),
        )
        add(valve, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 100, 1.4, 8), black, 0, 0, 0)
        let lobe = new T.Group()
        camshaft.add(lobe)
        lobe.position.z = z + row * 14 + s * 5
        lobe.rotation.z = angle / 2 + (s < 0 ? (-3 * pi) / 4 : (-5 * pi) / 4)
        cyl(lobe, cast, 0, -3, 0, 12, 9, true).scale.y = 1.17
        valves.push(valve)
      }
    cyl(g, gold, -5, 211, z, 6, 20)
    cyl(g, ceramic, -5, 231, z, 5, 23)
    let flame = new T.MeshBasicMaterial({
      color: 0xffa11d,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    })
    let gas = cyl(g, flame, 0, 190, z, 33.5, 1)
    sets.push({ slug, rod, valves, gas, angle })
  }
  cyl(camshaft, polished, 0, 0, 0, 8, 319, true)
  for (let [o, r] of [
    [shaft, 19],
    [camshaft, 38],
  ]) {
    cyl(o, cast, 0, 0, 160, r, 21, true)
    cyl(o, polished, 0, 0, 172, 10, 7, true)
    for (let i = 0; i < r; i++)
      box(
        o,
        black,
        Math.cos((i * 2 * pi) / r) * r,
        Math.sin((i * 2 * pi) / r) * r,
        160,
        3,
        3,
        18,
        0.6,
      ).rotation.z = (i * 2 * pi) / r
  }
  for (let s of [-1, 1]) box(g, black, 30 * s, 125, 160, 4, 253, 19).rotation.z = -s * 0.074
  cyl(shaft, cast, 0, 0, -152, 65, 17, true)
  for (let i = 0; i < 40; i++)
    box(
      shaft,
      silver,
      Math.cos((i * pi) / 20) * 65,
      Math.sin((i * pi) / 20) * 65,
      -152,
      5,
      5,
      15,
      1,
    ).rotation.z = (i * pi) / 20

  let phase = 0
  g.update = (dt, rpm) => {
    phase = (phase + (dt * rpm * 2 * pi) / 3600) % (4 * pi)
    shaft.rotation.z = phase
    camshaft.rotation.z = phase * 0.5
    for (let { slug, rod, valves, gas, angle } of sets) {
      let a = (phase + angle) % (4 * pi),
        x = -36 * Math.sin(a),
        y = 36 * Math.cos(a)
      slug.position.y = y + Math.sqrt(120 ** 2 - x * x)
      rod.position.x = x
      rod.position.y = y
      rod.rotation.z = Math.asin(x / 120)
      gas.scale.y = 194 - slug.position.y - 30
      gas.position.y = 194 - gas.scale.y / 2
      gas.material.color.setHex(a < pi ? 0xff850a : a < 2 * pi ? 0x687079 : 0x52bbff)
      gas.material.opacity = a < pi ? 0.82 - (0.65 * a) / pi : 0.18
      valves.forEach(
        (o, i) =>
          (o.position.y =
            -8 * Math.max(0, Math.cos(a - (1.5 + Math.floor(i / 2)) * pi)) * (a > pi && a < 3 * pi ? 1 : 0)),
      )
    }
  }
  g.update(0, 0)
  return g
}
