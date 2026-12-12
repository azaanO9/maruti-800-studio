// Lamp coordinates are millimetres in the common, pre-fit body frame.
// Keep the original fracture-grid vertices in their original order.
import { Float32BufferAttribute, FrontSide } from 'three'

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
    tailLamp,
    amber,
    rear,
    chrome,
    steel,
    satin,
    graphite,
    seal,
    black,
    voids,
    lamp,
    plastic,
    red,
    signal,
  } = ctx
  const { sin, cos, PI, abs, hypot, min } = Math,
    tau = 2 * PI
  const ruby = mat('Ruby acrylic', 0xbb080b, 0.165, 0.12, 0.40)
  const clear = mat('Clear acrylic', 0xe5e8e6, 0.21, 0.34, 0.78)
  const reflector = mat('Vacuum aluminium', 0xc6cbd0, 0.22, 0.88)
  const brass = mat('Socket contacts', 0xb58e50, 0.32, 0.68)
  const cable = mat('Insulation', 0x61342a, 0.62)
  const bulb = mat('Bulb glass', 0xdad6c9, 0.09, 0.23, 0.32)
  const scarlet = mat('Stop optic', 0xbe0408, 0.15, 0.22, 0.5)
  // Tail and brake modes drive the same stop chamber. The amber and
  // clear compartments keep their own non-emissive materials.
  scarlet.emissive = signal.emissive
  ruby.side = scarlet.side = clear.side = FrontSide
  const garnet = mat('Reflector red', 0x6f0206, 0.22, 0.6)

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
    const comb = car.getObjectByName('Combination ' + s)
    const cover = head.getObjectByName('Lens')
    const tailCover = comb.getObjectByName('Prismatic cover')
    cover.geometry.userData.mm = 2.1
    tailCover.geometry.userData.mm = 1.8
    tailCover.material = ruby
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
      p[1] += 4.3 * (2 * v - 1) * b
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

    // Rear housing. The hatch edge is curved in both X and Z. Use the
    // exact same stations as the tail skin to keep the reveal continuous.
    const tf=(u,v,o=0)=>tailLamp(s,u,v,o)
    const rearCast = (u, v) => {
      const p = tf(u, v),
        left = abs(tf(0, v)[2]),
        right = abs(tf(1, v)[2])
      return [
        1486 + 12 * (2 * u - 1) ** 2 + 3 * cos(2 * PI * v),
        L(p[1], 657, 0.058),
        s * L(left + 10, right - 18, u),
      ]
    }
    const faceXY = (z, y, depth) => {
      const v = (y - 538) / (390 * 0.628)
      const left = abs(tf(0, v)[2]),
        right = abs(tf(1, v)[2])
      let p = tf((2 * Math.asin(clamp((z - left) / (right - left)))) / PI, v)
      p[0] -= depth
      return p
    }
    const sockets = [
      [598, 739, 27],
      [598, 654, 42],
      [520, 585, 17],
    ]
    const gasket = comb.getObjectByName('Gasket'),
      base = gasket.geometry.attributes.position
    for (let i = 0; i < base.count; i++) {
      const y = base.getY(i),
        z = abs(base.getZ(i))
      let recess = 0
      for (const [cz, cy, r] of sockets) {
        const t = hypot(z - cz, y - cy) / (r + 6)
        recess = Math.max(recess, 34 * (1 - smooth((t - 0.35) / 0.65)))
      }
      base.setX(i, base.getX(i) - recess)
    }
    gasket.material = garnet
    casing(gasket, 66, 65, rearCast, (p, u, v, t) => {
      const q = rolling(p, u, v, t)
      // The outboard flange returns inboard before meeting the quarter.
      q[2] -= s * 4.8 * u ** 3 * (1 - (2 * t - 1) ** 8) ** 0.5
      return q
    })
    const under = ring((u, v) => tf(0.022 + 0.958 * u, 0.036 + 0.932 * v, 1.8), 0.048)
    path(comb, 'Lens weld', red, under, 1.54, true)
    path(
      comb,
      'Rear case moulding',
      black,
      ring((u, v) => rearCast(u, v), 0.03),
      2.9,
      true,
    )
    const reverse = comb.getObjectByName('Reverse prismatic cover')
    reverse.material = clear
    // Keep the moulded reversing lens in front of the red combination lens.
    reverse.renderOrder=4
    reverse.geometry.userData.mm = 0.84
    const stripe = (u, v, o) => tf(0.043 + 0.78 * u, 0.109 + 0.159 * v, o)
    // Ease the two tight corners around the wrap without reindexing either fracture surface.
    function easeLens(mesh, w, h, xRadius, yRadius, evalPoint) {
      const geo = mesh.geometry,
        positions = geo.attributes.position
      for (let j = 0; j <= h; j++)
        for (let i = 0; i <= w; i++) {
          let u = i / w,
            v = j / h
          const x = clamp(1 - min(u, 1 - u) / xRadius),
            y = clamp(1 - min(v, 1 - v) / yRadius)

          v += Math.sign(0.5 - v) * y * yRadius * x * x * 0.24
          positions.setXYZ(j * (w + 1) + i, ...evalPoint(u, v))
        }
      geo.computeVertexNormals()
    }
    easeLens(tailCover, 88, 94, 0.075, 0.075, (a, b) =>
      tf(0.012 + 0.97 * a, 0.018 + 0.963 * b, 4.8 + 1.5 * sin(PI * b) + 0.024 * sin(54 * PI * b)),
    )
    easeLens(reverse, 80, 36, 0.063, 0.165, (a, b) => stripe(a,b,7.55+.085*sin(20*PI*b)))
    grid(
      comb,
      'Clear strip reflector',
      reflector,
      54,
      13,
      (u, v) => {
        const p = stripe(0.01 + 0.98 * u, 0.015 + 0.97 * v, 2.42 + 0.67 * sin(42 * PI * u))
        const t = hypot(abs(p[2]) - 520, p[1] - 585)
        p[0] -= 28 * (1 - smooth((t - 12) / 11))
        return p
      },
      rear,
    ).geometry.userData.mm = 0.69
    path(
      comb,
      'Reverse lamp rim',
      red,
      ring((u, v) => stripe(u,v,7.16),0.094),
      1.12,
      true,
    )
    for (let i = 1; i < 24; i++) {
      path(
        comb,
        'Reverse prism',
        reflector,
        seq(10, (t) => stripe(i / 24, 0.046 + 0.908 * t, 7.28)),
        0.43,
      )
    }
    // Fluted reflectors with raised optical rims, two red combination
    // cells and a smaller clear cell under the horizontal prismatic band.
    for (let [idx, [cz, cy, r]] of sockets.entries()) {
      const point = (u, v) => {
        const a = u * tau,
          t = L(0.21, 1, v)
        return faceXY(cz + r * t * cos(a), cy + r * t * sin(a), 22 - 24 * t * t + 0.32 * sin(14 * a) * t)
      }
      const dish = grid(
        comb,
        'Tail reflector',
        idx === 2 ? reflector : idx === 1 ? signal : amber,
        64,
        17,
        point,
        rear,
      )
      dish.geometry.userData.mm = 0.79
      for (const k of [0.11, 0.94]) {
        path(
          comb,
          'Stepped reflector bead',
          idx === 2 ? satin : garnet,
          seq(64, (t) => point(t, k)).slice(1),
          0.84,
          true,
        )
      }
      const at = (d) => faceXY(cz, cy, d)
      cyl(comb, 'Bulb ferrule', satin, at(31), at(16), r * 0.224, 24, r * 0.19)
      cyl(comb, 'Tail capsule', bulb, at(16), at(1.5), r * 0.158, 24, r * 0.18)
      cyl(comb, 'Tail filament', idx === 2 ? reflector : idx === 1 ? signal : amber, at(13), at(4), 2.1, 16)
      const v = (cy - 538) / (390 * 0.628),
        u = clamp((cz - abs(rearCast(0, v)[2])) / (abs(rearCast(1, v)[2]) - abs(rearCast(0, v)[2])))
      connector(comb, s, [rearCast(u, v)[0], cy, s * cz], -1, idx === 1 ? 22 : 15)
    }
    // The lower red reflex band is separate from the white reversing chamber.
    grid(comb,'Reflex panel',red,66,8,(u,v)=>tf(.05+.76*u,.037+.052*v,6.12+.16*cos(52*PI*u)),rear).geometry.userData.mm=.66
    for (const v of [.289,.694]) {
      path(comb,'Prism boundary',garnet,seq(72,u=>tf(.035+.925*u,v,4.9+1.5*sin(PI*v))),.55)
    }
    let cell = 0,
      flute = 0
    for (const m of comb.children) {
      if (m.name === 'Indicator lens') {
        m.material = cell++ === 0 ? ruby : scarlet
        m.geometry.userData.mm = 0.66
      }
      if (m.name === 'Round optic' && m.material === red) m.material = garnet
      if (m.name === 'Lens flute') m.material = flute++ < 21 ? amber : signal
    }
    // Inboard screw heads and rubber seats follow the sweep of the hatch gap.
    for (let [u, v] of [
      [0.075, 0.383],
      [0.085, 0.876],
      [0.88, 0.149],
    ]) {
      const p = (t) => tf(u, v, t)
      cyl(comb, 'Lens grommet', garnet, p(3.5), p(6.8), 5.4, 24)
      cyl(comb, 'Lens screw', satin, p(6.8), p(8.2), 3.8, 20, 3.35)
      for (let j of [-1, 1]) {
        const slot = box(comb, 'Screw recess', voids, p(8.23), [0.18, 0.8, 4.7], 0)
        slot.rotation.order = 'YXZ'
        slot.rotation.y = (-s * u * PI) / 2
        slot.rotation.x = (j * PI) / 4
      }
    }
    for (let v of [0.22, 0.72]) {
      let p = rearCast(0.88, v)
      tab(comb, [p[0] - 9, p[1], p[2]], -1)
    }
    for (const m of comb.children) {
      m.userData.lampLayer =
        /^(Reflex panel|Prism boundary|Prismatic cover|Reverse prismatic|Indicator lens|Round optic|Lens flute|Reverse prism|Lens weld|Reverse lamp rim|Lens screw|Lens grommet|Screw recess)/.test(
          m.name,
        )
          ? 'glass'
          : /^(Clear strip|Tail reflector|Stepped reflector|Bulb ferrule|Tail capsule|Tail filament)/.test(
                m.name,
              )
            ? 'optics'
            : 'housing'
    }
  }
}

