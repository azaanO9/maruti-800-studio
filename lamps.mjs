import { combinationUnits } from './combination.mjs'
// Lamp coordinates are millimetres in the common, pre-fit body frame.
// Keep the original fracture-grid vertices in their original order.
import { Float32BufferAttribute } from 'three'

export function buildLamps(ctx) {
  const {
    car,
    mat,
    box,
    cyl,
    path,
    grid,
    seq,
    ring,
    mix,
    L,
    clamp,
    smooth,
    chrome,
    steel,
    satin,
    graphite,
    seal,
    black,
    voids,
    lamp,
    plastic,
  } = ctx
  const { sin, cos, PI, abs, hypot, min } = Math,
    tau = 2 * PI
  const reflector = mat('Vacuum aluminium', 0xc6cbd0, 0.22, 0.88)
  const brass = mat('Socket contacts', 0xb58e50, 0.32, 0.68)
  const cable = mat('Insulation', 0x61342a, 0.62)
  const bulb = mat('Bulb glass', 0xdad6c9, 0.09, 0.23, 0.32)
  // Share the perimeter vertices between face, rounded side walls and back.
  // The original grid provides the winding, including the reflected side.
  function casing(mesh, w, h, back, roll) {
    const g = mesh.geometry,
      p = g.attributes.position,
      n = p.count,
      stride = w + 1
    if (n !== (w + 1) * (h + 1)) throw Error(mesh.name + ' face dimensions changed')
    const pos = Array.from(p.array),
      uv = Array.from(g.attributes.uv.array)
    const idx = Array.from(g.index.array),
      winding = idx[1] === 1
    const vertex = (v, u, t) => {
      pos.push(...v)
      uv.push(u, t)
      return pos.length / 3 - 1
    }
    const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d)
    const edges = []
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        const a = j * stride + i,
          b = n + a
        vertex(back(i / w, j / h), i / w, j / h)
        if (i < w && j < h) {
          if (winding) quad(b, b + stride, b + stride + 1, b + 1)
          else quad(b, b + 1, b + stride + 1, b + stride)
        }
      }
    for (let i = 0; i < w; i++) edges.push(i)
    for (let j = 0; j < h; j++) edges.push(j * stride + w)
    for (let i = w; i > 0; i--) edges.push(h * stride + i)
    for (let j = h; j > 0; j--) edges.push(j * stride)
    if (!winding) edges.reverse()
    let last = edges
    for (const t of [0.014, 0.041, 0.092, 0.19, 0.31, 0.44, 0.57, 0.7, 0.81, 0.89, 0.95, 0.982, 1]) {
      const row = edges.map((k, i) => {
        if (t === 1) return k + n
        const a = pos.slice(k * 3, k * 3 + 3),
          b = pos.slice((k + n) * 3, (k + n) * 3 + 3)
        const u = uv[k * 2],
          v = uv[k * 2 + 1]
        return vertex(roll(mix(a, b, t), u, v, t), i / edges.length, t)
      })
      for (let k = 0; k < row.length; k++) {
        let j = (k + 1) % row.length
        quad(last[j], last[k], row[k], row[j])
      }
      last = row
    }
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.deleteAttribute('normal')
    g.computeVertexNormals()
    g.userData.closed = true
    g.userData.quad = true
  }

  // Quarter-turn bulb carriers, stepped weather boots, connectors
  // and short lengths of the harness up to the body bulkhead.
  function connector(g, s, p, d, r, main = false) {
    const at = (x, y = 0, z = 0) => [p[0] + x * d, p[1] + y, p[2] + s * z]
    const disc = (n, m, x, t, a, b = a, k = 32) => cyl(g, n, m, at(x), at(x + t), a, k, b)
    disc('Socket flange', black, -6, 9, r, r * 0.95)
    disc('Socket seal', seal, 2, 4, r * 0.9)
    if (main) {
      disc('Dust boot', seal, 4, 18, r * 0.9, r * 0.5, 48)
      for (let j = 0; j < 4; j++)
        disc(
          'Dust boot pleat',
          graphite,
          4 + j * 4.6,
          3.2,
          r * (0.96 - j * 0.112),
          r * (0.94 - j * 0.112),
          48,
        )
      for (let sign of [-1, 1]) {
        const t = sign * r
        box(g, 'Socket spring clip', satin, at(1, 0, t * 0.94), [7, 11, 5], 1)
        path(
          g,
          'Retainer spring',
          steel,
          [at(1, 0, t), at(6, 13, t * 0.83), at(15, 16, 0.44 * t), at(23, 10, 0.27 * t)],
          1.12,
          false,
          true,
        )
      }
      disc('Socket locking ring', plastic, 22, 5, r * 0.57)
    } else {
      disc('Bayonet', plastic, 5, 9, r * 0.73)
      for (let i = 0; i < 6; i++) {
        let a = (i * PI) / 3
        box(g, 'Grip lug', black, at(9, 0.74 * r * cos(a), 0.74 * r * sin(a)), [10, 4, 4], 1).rotation.x =
          s * a
      }
    }
    const t = main ? 27 : 14,
      k = main ? 1 : 0.67
    box(g, 'Lamp plug', graphite, at(t + 6), [16, 25 * k, 29 * k], 3)
    box(g, 'Plug latch', plastic, at(t + 4, 12 * k), [13, 4, 9 * k], 1)
    for (let i of main ? [-1, 0, 1] : [-1, 1]) {
      let z = i * k * 8
      cyl(g, 'Crimp sleeve', brass, at(t + 12, 0, z), at(t + 15, 0, z), 2.7 * k, 12)
      path(
        g,
        'Socket lead',
        i === 1 ? cable : seal,
        [
          at(t + 15, 0, z),
          at(t + 21, -1, z),
          at(t + 27, -6, z * 0.81),
          at(t + 30, -17, z * 0.44),
          at(t + 28, -29, z * 0.3),
        ],
        1.75 * k,
        false,
        true,
      )
    }
    path(
      g,
      'Harness sleeve',
      black,
      [at(t + 28, -28), at(t + 26, -40), at(t + 18, -49), at(t + 8, -54)],
      5 * k,
      false,
      true,
    )
  }

  function tab(g, p, d) {
    const [x, y, z] = p
    box(g, 'Mounting ear', black, [x, y, z], [36, 5, 26], 2.25)
    box(g, 'Ear stiffener', graphite, [x - 9 * d, y - 6, z], [14, 12, 13], 2)
    const q = (t) => [x + 8 * d, y + t, z]
    cyl(g, 'Bolt washer', satin, q(2), q(4), 7, 20)
    cyl(g, 'Hex bolt', steel, q(4), q(8), 4.8, 6)
    cyl(g, 'Captive nut', satin, q(-7), q(-2), 5.5, 6)
    cyl(g, 'Mount stud', graphite, q(-11), q(-7), 3, 12)
  }

  for (const s of [-1, 1]) {
    const head = car.getObjectByName('Headlamp ' + (s > 0 ? 'L' : 'R'))
    const cover = head.getObjectByName('Lens')
    cover.geometry.userData.mm = 2.1
    // Sample the existing lens, including its rounded corners, so that the
    // cast housing, seals and return channels stay registered to the face.
    const points = cover.geometry.attributes.position
    const face = (u, v, depth = 0) => {
      let a = clamp(u) * 88,
        b = clamp(v) * 35,
        i = min(87, Math.floor(a)),
        j = min(34, Math.floor(b))
      let k = 3 * (j * 89 + i)
      const get = (l) => [0, 1, 2].map((h) => L(points.array[l + h], points.array[l + h + 3], a - i))
      let p = mix(get(k), get(k + 267), b - j)
      p[0] += depth
      return p
    }
    const cast = (u, v) => {
      const p = face(u, v),
        q = face(0.5, 0.5)
      const r = hypot((u - 0.433) / 0.4, (v - 0.55) / 0.48)
      return [-1533 + 22 * u ** 2 + 10 * v + 20 * (1 - smooth(r)), L(p[1], q[1], 0.092), L(p[2], q[2], 0.075)]
    }
    const rolling = (p, u, v, t) => {
      let b = (1 - (2 * t - 1) ** 8) ** 0.5
      p[1] += (v === 1 ? 1.6 : 4.3) * (2 * v - 1) * b
      p[2] += s * 4.1 * (2 * u - 1) * b
      return p
    }
    casing(head.getObjectByName('Reflector housing'), 86, 36, cast, rolling)
    // A continuous rubber channel between polycarbonate and the cast rim.
    for (let k = 0; k < 4; k++) {
      const h = k % 2 === 0,
        side = k >= 2 ? 1 : 0
      const axis = h ? [0, 2 * side - 1, 0] : [0, 0, s * (2 * side - 1)]
      const channel = grid(
        head,
        'Lens channel',
        black,
        h ? 66 : 29,
        8,
        (a, t) => {
          const p = face(h ? a : side, h ? side : a, 2.8 + 13 * t)
          const offset = 1.48 * sin(PI * t)
          p[1] += axis[1] * offset
          p[2] += axis[2] * offset
          return p
        },
        axis,
      )
      channel.geometry.userData.mm = 2.6
    }
    path(
      head,
      'Inner lens bead',
      satin,
      ring((u, v) => face(0.03 + 0.94 * u, 0.048 + 0.904 * v, 4), 0.046),
      0.88,
      true,
    )
    path(
      head,
      'Retaining lip',
      plastic,
      ring((u, v) => face(0.014 + 0.972 * u, 0.022 + 0.956 * v, 7.6), 0.024),
      1.6,
      true,
    )
    // Bulb glass and a segmented inner throat inside the existing chrome bowl.
    const [x, y, z] = face(0.433, 0.548, 6)
    const center = (a, b = 0, c = 0) => [x + a, y + b, z + s * c]
    const throat = grid(
      head,
      'Reflector throat',
      chrome,
      64,
      8,
      (u, v) => {
        let r = 10.1 + 4 * v,
          a = tau * u
        return center(31 + 8 * v, r * sin(a), r * cos(a))
      },
      [-1, 0, 0],
    )
    throat.geometry.userData.mm = 0.8
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      cyl(
        head,
        'Socket indexing tooth',
        satin,
        center(32, 11 * cos(a), 11 * sin(a)),
        center(35, 11 * cos(a), 11 * sin(a)),
        1.3,
        8,
      )
    }
    head.getObjectByName('H4').material = bulb
    cyl(head, 'Quartz capsule', lamp, center(28), center(13), 2.4, 16, 1.7)
    for (let d of [-1, 1])
      path(
        head,
        'Filament leg',
        chrome,
        [center(34, 3 * d), center(27, 3 * d), center(20, 2 * d), center(18, 0)],
        0.48,
      )
    path(
      head,
      'Halogen filament',
      lamp,
      seq(65, (t) => center(15 + 10 * t, 2.5 * sin(14 * PI * t), 2.5 * cos(14 * PI * t))),
      0.38,
    )
    for (let a of [0.45, 0.81, 1.16, 2.12, 2.49, 2.91, 3.46, 4.05, 5.06, 5.56, 5.9]) {
      const bowl = head.getObjectByName('Scalloped reflector').geometry.attributes.position
      const k = Math.round((a / tau) * 200)
      path(
        head,
        'Facet seam',
        reflector,
        seq(15, (t) => {
          const i = k + 201 * Math.round(5 + 48 * t)
          return [bowl.getX(i) - 0.24, bowl.getY(i), bowl.getZ(i)]
        }),
        0.28,
      )
    }
    connector(head, s, cast(0.433, 0.55), 1, 37, true)
    connector(head, s, cast(0.135, 0.183), 1, 16)
    for (let u of [0.14, 0.83]) {
      let p = cast(u, 0.94)
      tab(head, [p[0] + 9, p[1] - 2, p[2]], 1)
      let [x, y, z] = cast(u, 0.51)
      cyl(head, 'Beam adjuster', plastic, [x - 6, y, z], [x + 14, y, z], 10, 20, 8)
      cyl(head, 'Adjuster drive', satin, [x + 14, y, z], [x + 20, y, z], 6, 6)
    }
    for (const a of [0.24, 0.41, 0.6, 0.76]) {
      const [x, y, z] = cast(a, 0.88)
      box(head, 'Case rib', graphite, [x - 4, y + 1, z], [10, 21, 2], 0.74)
    }
    for (const m of head.children) {
      m.userData.lampLayer = /^(Lamp ledge|Outer return|Lamp lower return|Headlamp brow|Brow return)$/.test(
        m.name,
      )
        ? 'body'
        : /^(Lens$|Diffuser|Moulded lip|Inner lens bead)/.test(m.name)
          ? 'glass'
          : /^(Scalloped|H4|Pilot|W5W|Chrome rim|Lamp socket|Bulb |Refractor|Corner prism|Prism filament|Reflector throat|Quartz|Filament|Halogen|Facet seam|Socket indexing)/.test(
                m.name,
              )
            ? 'optics'
            : 'housing'
    }
  }
  combinationUnits(ctx, { casing, connector, tab, reflector, bulb })
}
