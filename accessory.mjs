// Adapted from "Car Battery" by vinish.dev, CC BY 4.0.
// See accessory-source/CREDITS.txt for source, licence and changes.
import donor from './accessory-source/battery.json' with { type: 'json' }
export function buildAccessory({
  T,
  car,
  add,
  mat,
  box,
  cyl,
  path,
  label,
  steel,
  satin,
  seal,
  graphite,
  black,
}) {
  // The battery cradle needs a local recess in the inside of the front
  // left tub. Carry the same offset through the arch and crimp to retain
  // their shared seam. No change to the visible wing or tyre opening.
  const ease = (x) => {
    x = Math.max(0, Math.min(1, x))
    return x * x * (3 - 2 * x)
  }
  const well = car.getObjectByName('Wheelhouse FL')
  if (well)
    for (const o of well.children) {
      if (!['Wheel tub', 'Tub crimp', 'Inner arch'].includes(o.name)) continue
      const a = o.geometry.attributes.position
      for (let k = 0; k < a.count; k++) {
        const x = a.getX(k),
          y = a.getY(k),
          z = a.getZ(k)
        const weight = ease((225 - Math.abs(x + 1090)) / 85) * ease((y - 505) / 85) * ease((540 - z) / 155)
        a.setZ(k, z + 43 * weight)
      }
      o.geometry.computeVertexNormals()
    }
  const old = /^(Accumulator|Battery top|12 V|Retainer|Cell cap|Terminal|Battery lead)$/
  const lid = car.getObjectByName('Battery top').material
  for (const o of [...car.children])
    if (old.test(o.name)) {
      car.remove(o)
      o.geometry.dispose()
    }
  // Route the adjacent looms down the inboard edge of the battery tray.
  const looms = car.children.filter((o) => o.name === 'Loom')
  for (const [i, loom] of looms.entries()) {
    car.remove(loom)
    loom.geometry.dispose()
    path(
      car,
      'Loom',
      loom.material,
      [
        [-1129, 676, 211],
        [-1066, 661 - i * 10, 212],
        [-995, 652 + i * 10, 212],
        [-950 + i * 10, 689, 275],
        [-890, 765, 330 + i * 15],
        [-855, 757, 119],
        [-891, 745, -91],
      ],
      5,
      false,
      true,
    )
  }
  const start = car.children.length
  const red = mat('Positive terminal', 0xb4221c, 0.47),
    lead = mat('Lead post', 0x9e9e99, 0.47, 0.52)
  const labelStock = mat('Battery decal', 0xe8e4cc, 0.5)
  const finishes = {
    Battery_Case: ['Accumulator', black],
    Battery_Lid: ['Battery top', lid],
    Lead: ['Battery posts', lead],
    Terminal_Red: ['Terminal positive', red],
    Terminal_Black: ['Terminal negative', seal],
    Label_Panel: ['Battery side decal', labelStock],
  }
  // Nominal 197 × 129 × 227 mm B20 replacement, above the transaxle.
  const X = -1087,
    Y = 615,
    Z = 299
  for (const part of donor.parts) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(part.position, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(part.normal, 3))
    g.setIndex(part.index)
    g.userData.closed = part.closed
    const [name, m] = finishes[part.name]
    const o = add(car, name, g, m, [X, Y, Z])
    Object.assign(o.userData, { source: donor.credit, license: donor.licence, changes: donor.changes })
  }
  // The edge of the tray sits between two brackets on the inner wing.
  const bx = (name, m, p, d, r = 1.3) => box(car, 'Battery ' + name, m, p, d, r)
  const rod = (name, m, x, y0, y1, z, r, k = 16) =>
    cyl(car, 'Battery ' + name, m, [x, y0, z], [x, y1, z], r, k)
  bx('tray', graphite, [X, 610, Z], [223, 7, 159], 3)
  bx('mat', seal, [X, 614, Z], [204, 2, 135], 0.7)
  bx('clamp liner', seal, [X, 811.85, Z], [14, 10.4, 130], 1)
  bx('retaining bridge', graphite, [X, 819, Z], [19, 5, 164], 2)
  for (const s of [-1, 1]) {
    const z = Z + 75 * s
    bx('tray flange', graphite, [X + s * 105, 618, Z], [4, 15, 141])
    bx('tray bracket', graphite, [X + s * 77, 610, 379], [18, 8, 15])
    rod('tie rod', satin, X, 604, 836, z, 2.8)
    rod('clamp washer', satin, X, 821, 823, z, 7.3)
    rod('clamp nut', steel, X, 823, 829, z, 5.7, 6)
    rod('stud boot', black, X, 829, 836, z, 3.6)
    const x = X + s * 77.69,
      post = Z - 42.07,
      m = s < 0 ? red : seal
    bx('polarity', labelStock, [x, 842.2, post], [12, 0.8, 2], 0.3)
    if (s < 0) bx('polarity', labelStock, [x, 842.2, post], [2, 0.8, 12], 0.3)
    bx('cable boot', m, [x + 11 * s, 828, post], [25, 16, 19], 5)
    const harness =
      s < 0
        ? [
            [x, 828, post],
            [x - 34, 823, post],
            [x - 53, 788, post + 5],
            [-1235, 729, 277],
            [-1277, 657, 304],
            [-1283, 569, 295],
            [-1259, 532, 266],
          ]
        : [
            [x, 828, post],
            [x + 33, 828, post],
            [x + 58, 800, post + 10],
            [-941, 760, 304],
            [-964, 703, 365],
            [-983, 654, 409],
          ]
    path(car, 'Battery lead', m, harness, 6.1, false, true)
    cyl(car, 'Battery ferrule', satin, [x + 21 * s, 828, post], [x + 27 * s, 828, post], 7.6, 16)
  }
  // Service marks on the six moulded filler caps.
  for (let i = 0; i < 6; i++) {
    const x = X + ((-90 + 33 * i) * 197) / 284
    rod('vent plug', graphite, x, 812.3, 815, Z - 38.55, 6.25, 18)
    bx('vent slot', seal, [x, 815, Z - 38.55], [8, 0.5, 1.4], 0.17)
  }
  for (const s of [-1, 1]) bx('lid decal', labelStock, [X + s * 49, 807.19, Z + 40], [66, 0.7, 24], 0.33)
  if (label) {
    for (const [text, dx] of [
      ['12 V  35 Ah', -49],
      ['38B20R', 49],
    ]) {
      const tag = label(car, text, [X + dx, 807.95, Z + 40], 7, 1, black)
      tag.name = 'Battery rating'
      tag.rotation.set(-Math.PI / 2, 0, 0)
    }
    const side = label(car, '38B20R', [X, 712, Z + 65], 11, 1, black)
    side.name = 'Battery case marking'
    side.rotation.set(0, 0, 0)
  }
  for (const o of car.children.slice(start)) o.userData.rigidBay = true
}
