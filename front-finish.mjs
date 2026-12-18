import { bonnetRows } from './bonnet.mjs'
// Work in the same unwarped millimetre frame as the other pressings.
// The four lamp returns share every corner. Sample the wing itself for
// the outer register so revisions to its crease cannot open another gap.
export function formNose(ctx, grille, optics) {
  const { car, grid, path, seq, front, up, paint, seal, bonnet, mix, L, smooth, clamp } = ctx
  const { PI, abs, sin } = Math
  const nose = car.getObjectByName('Grille assembly')

  // Return the perimeter of the inner bonnet pressing to the back of the
  // outer sheet. Each corner shares the same two parameter-space stations.
  for (const edge of [0, 1, 2, 3]) {
    const side = edge % 2
    const section = (a, t) => {
      const [u, v] = edge < 2 ? [side, a] : [a, side]
      const u0 = 0.046 + 0.94 * u
      const v0 = 0.016 + 0.968 * v
      const p = bonnet(L(u0, 0.026 + 0.968 * u, t), L(v0, 0.008 + 0.984 * v, t))
      p[1] -= L(12 + 7 * sin(PI * v), 0.76, smooth(t))
      return p
    }
    const normal = edge < 2 ? [side * 2 - 1, -0.35, 0] : [0, -0.35, side * 2 - 1]
    grid(
      ctx.hood,
      'Inner pressing return',
      paint,
      edge < 2 ? bonnetRows[1] : bonnetRows[0],
      12,
      section,
      normal,
    ).geometry.userData.mm = 0.82
  }

  function lid(z) {
    const p = bonnet(0, 0.5 + z / 1156)
    return [p[0] + 1, p[1] - 4.1, z]
  }
  function lip(u, t) {
    const a = grille(u, 1)
    const stop = lid(a[2])
    const p = mix(a, stop, t)
    p[0] = L(a[0], stop[0], t ** 4.1) - 1.25 * sin(t * PI) ** 2
    return p
  }
  function sill(u, t) {
    const [x, , z] = grille(u, 0)
    return [x + 2.8 * (1 - t) - 1.3 * sin(t * PI), 527 + 24 * t, z]
  }
  grid(nose, 'Upper nose lip', paint, 96, 24, lip, front)
  grid(nose, 'Lower pressed reveal', paint, 96, 12, sill, front)
  // Fold the top edge back to the radiator support. The seal stays with
  // the front panel when the bonnet swings open.
  grid(
    nose,
    'Nose support flange',
    paint,
    144,
    10,
    (u, t) => {
      const [x, y, z] = lid(1156 * (u - 0.5))
      return [x + 33 * t, y - 7.8 * smooth(t) + 1.3 * sin(PI * t), z]
    },
    up,
  )
  path(
    nose,
    'Bonnet landing seal',
    seal,
    seq(132, (t) => {
      const [x, y, z] = lid(1156 * (t - 0.5))
      return [x + 1.85, y + 1.12, z]
    }),
    1.67,
  )

  for (const { s, light, face } of optics) {
    const wing = car.getObjectByName('Wing ' + (s > 0 ? 'L' : 'R'))
    const side = (s + 1) / 2
    function leadingEdge(name) {
      const g = wing.getObjectByName(name).geometry
      const { gridRows, gridCols } = g.userData
      const verts = g.attributes.position.array
      return (v) => {
        const a = v * (gridRows - 1)
        const k = Math.min(gridRows - 2, Math.floor(a))
        const base = 3 * k * gridCols
        return [0, 1, 2].map((j) => L(verts[base + j], verts[base + j + 3 * gridCols], a - k))
      }
    }
    const tip = leadingEdge('Wing')
    const crown = leadingEdge('Fender crown')
    const brow = (u) => {
      if (u <= 0.68) return lid(s * L(396, 578, u / 0.68))
      if (u < 0.7) return mix(lid(s * 578), crown(0), (u - 0.68) / 0.02)
      const t = (u - 0.7) / 0.3
      return mix(crown(t), tip(1), 0.5 * smooth((t - 0.9) * 10))
    }
    const edge = (v) => mix(tip(v), crown(1), 0.5 * smooth((v - 0.97) / 0.03))
    const bottom = (u) => {
      const a = mix(sill(side, 0), tip(0), u)
      a[0] -= 24.5 * sin(PI * u)
      if (u < 0.22) a[0] = L(a[0], profile(a[1], a[2]), 1 - smooth(u / 0.22))
      return a
    }
    const inner = (v) => {
      if (v <= 0.125) return sill(side, v / 0.125)
      if (v <= 0.75) return grille(side, (v - 0.125) / 0.625)
      return lip(side, (v - 0.75) / 0.25)
    }
    // Match the grille reveal's cross-section across the narrow bridge
    // beside each optical unit. The return rolls under the lens gasket.
    function profile(y, z) {
      if (y > 661) {
        const a = 0.5 + z / 792
        return lip(a, clamp((y - 661) / (lid(z)[1] - 661)))[0]
      }
      if (y >= 551) {
        const v = (y - 551) / 110
        return grille(0.5 + z / (714 + 78 * v), v)[0]
      }
      return sill(0.5 + z / 714, clamp((y - 527) / 24))[0]
    }
    function surround(name, count, uv, boundary, normal) {
      const mesh = grid(
        light,
        name,
        paint,
        count,
        14,
        (a, t) => {
          const [u, v] = uv(a)
          const lamp = face(u, v, 1.8)
          const stop = boundary(a)
          const p = mix(lamp, stop, t)
          const r = sin(PI * t)
          const out = smooth((u - 0.81) / 0.19)
          p[0] -= r * (1.2 + 2.45 * v + 1.4 * out)
          p[2] += s * r * out * 0.22 * abs(stop[2] - lamp[2])
          if (u < 0.22) {
            const blend = smooth(t / 0.39) * (v === 0 ? smooth((1 - t) / 0.28) : 1)
            p[0] = L(p[0], profile(p[1], p[2]), (1 - smooth(u / 0.22)) * blend)
          }
          return p
        },
        normal,
      )
      mesh.geometry.userData.mm = 0.95
      mesh.userData.lampLayer = 'body'
    }
    surround('Headlamp brow', 100, (a) => [a, 1], brow, front)
    surround('Outer return', 112, (a) => [1, a], edge, [0, 0, s])
    surround('Lamp ledge', 88, (a) => [a, 0], bottom, front)
    surround('Brow return', 96, (a) => [0, a], inner, front)
    const fold = grid(
      light,
      'Lamp lower return',
      paint,
      88,
      6,
      (u, t) => {
        const [x, y, z] = bottom(u)
        return [x + 31 * t, y - 3 * t, z - s * 6 * t]
      },
      up,
    )
    fold.userData.lampLayer = 'body'
  }
}

// Two twenty-slot banks in the cowl pressing. The outer rectangles of
// adjacent cells are welded, the flanged inner loops roll through to the
// underside. Every slot is clear through the metal to the air box below.
export function formScuttle(ctx, wind) {
  const { T, car, bonnet, roundUV, mix, add, grid, up, paint, voids, seal, path, seq, L, smooth } = ctx
  const { sin, PI, abs } = Math
  function at(u, z, depth = 0) {
    const v = 0.5 + z / 1220
    const p = mix(bonnet(1, v), wind(v, 0), u)
    // Land the end of the press exactly on the folded wing edge.
    const edge=ctx.smooth((Math.abs(z)-578)/32)
    p[0] += 3.4 * (1 - u) ** 2 * (1-edge)
    p[1] += 2.5 * sin(PI * u) - depth - 1.2 * (1 - u) ** 5 * (1-edge)
    p[2]+=Math.sign(z) * 2.7 * edge * (1-u)**2
    return p
  }
  const nodes = new Map(),
    pos = [],
    uv = [],
    indices = []
  const node = (u, z, d) => {
    const key = [u, z, d].map((a) => Math.round(a * 1e6)).join('/')
    if (!nodes.has(key)) {
      nodes.set(key, pos.length / 3)
      pos.push(...at(u, z, d))
      uv.push(u, 0.5 + z / 1220)
    }
    return nodes.get(key)
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d)
  const nx = 18,
    nz = 6,
    gauge = 1.04
  ctx.cowlEdge=(s,u)=>at(u,610*s)
  const loop = []
  for (let i = 0; i < nx; i++) loop.push([i / nx, 0])
  for (let i = 0; i < nz; i++) loop.push([1, i / nz])
  for (let i = nx; i > 0; i--) loop.push([i / nx, 1])
  for (let i = nz; i > 0; i--) loop.push([0, i / nz])
  const closeSides = (a, b) => {
    quad(node(0, a, 0), node(0, a, gauge), node(0, b, gauge), node(0, b, 0))
    quad(node(1, a, 0), node(1, b, 0), node(1, b, gauge), node(1, a, gauge))
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      const z = s * (92 + 16 * i)
      const radius = 3.1 / (at(0.84, z)[0] - at(0.13, z)[0])
      let prev
      for (const [margin, half, depth] of [
        [0, 8, 0],
        [0.098, 4.95, 0],
        [0.117, 3.64, 0.45],
        [0.13, 3.12, 1.42],
        [0.13, 3.12, 2.69],
        [0.112, 4.12, 2.69],
        [0.108, 4.2, 1.75],
        [0.089, 4.95, gauge],
        [0, 8, gauge],
      ]) {
        const ring = loop.map(([x, y]) => {
          const [u, v] = margin ? roundUV(x, y, radius, 0.44) : [x, y]
          return node(margin + u * (1 - margin * 2.14), z + half * (2 * v - 1), depth)
        })
        if (prev)
          ring.forEach((id, k) => {
            const j = (k + 1) % ring.length
            quad(prev[k], id, ring[j], prev[j])
          })
        prev = ring
      }
      for (let j = 0; j < nz; j++) closeSides(z - 8 + (16 * j) / nz, z - 8 + (16 * (j + 1)) / nz)
    }
  }
  for (const [a, b] of [
    [-610, -404],
    [-84, 84],
    [404, 610],
  ]) {
    const n = Math.ceil((b - a) / 6)
    for (let j = 0; j < n; j++) {
      const lo = L(a, b, j / n),
        hi = L(a, b, (j + 1) / n)
      closeSides(lo, hi)
      for (let i = 0; i < nx; i++) {
        const u = i / nx,
          w = (i + 1) / nx
        quad(node(u, lo, 0), node(u, hi, 0), node(w, hi, 0), node(w, lo, 0))
        quad(node(u, lo, gauge), node(w, lo, gauge), node(w, hi, gauge), node(u, hi, gauge))
      }
    }
  }
  for (let i = 0; i < nx; i++) {
    const u = i / nx,
      w = (i + 1) / nx
    quad(node(u, -610, 0), node(w, -610, 0), node(w, -610, gauge), node(u, -610, gauge))
    quad(node(u, 610, 0), node(u, 610, gauge), node(w, 610, gauge), node(w, 610, 0))
  }
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  g.userData = { quad: true, closed: true }
  add(car, 'Vent plenum', g, paint)
  path(
    car,
    'Cowl seal',
    seal,
    seq(122, (t) => {
      const [x, y, z] = at(0, 1220 * (t - 0.5), 0.9)
      const inset=2.3*(1-smooth((abs(abs(z)-535)-5)/22))
      return [x - 1.26 + inset, y, z]
    }),
    2.25,
  )
  for (const s of [-1, 1]) {
    grid(
      car,
      'Air inlet',
      voids,
      18,
      56,
      (u, v) => {
        const depth = 1 + 7.8 * (1 - (2 * u - 1) ** 8) * (1 - (2 * v - 1) ** 18)
        return at(u, s * (71 + 347 * v), depth)
      },
      up,
    ).geometry.userData.mm = 1.35
  }
  fitWipers(ctx, at, wind)
}

// Three levels of pressed links take the arm load into four claws. Follow
// the glass curvature at the rubber, backing spring and each saddle.
function fitWipers(ctx, at, wind) {
  const { car, cyl, grid, path, seq, graphite, seal, black, satin, mix, L } = ctx
  const { PI, sin } = Math
  const axis = [-0.63, 0.78, 0]
  for (const s of [-1, 1]) {
    const z = s * 276
    function blade(t, h, width = 0) {
      const u = 0.5 + (z - 233 + 466 * t) / 1290
      const v = 0.089 + 0.009 * sin(t * PI) - 0.006 * t + width / 670
      const p = wind(u, v)
      return [p[0] + h * axis[0], p[1] + h * axis[1], p[2]]
    }
    function strip(name, m, length, f, depth) {
      grid(car, name, m, length, 4, (u, v) => f(u, 2 * v - 1), axis).geometry.userData.mm = depth
    }
    grid(
      car,
      'Blade',
      seal,
      70,
      5,
      (t, v) => blade(t, 0.4 + v * 6.7, v * 0.9),
      [1, 1, 0],
    ).geometry.userData.mm = 1.6
    strip('Blade backing', graphite, 68, (t, w) => blade(t, 8.6, w * 3.6), 2.3)
    path(
      car,
      'Blade spring',
      black,
      seq(42, (t) => blade(t, 6.36, -3.2)),
      1,
    )
    for (const dir of [-1, 1]) {
      const middle = 0.5 + 0.256 * dir
      strip(
        'Wiper stay',
        graphite,
        30,
        (u, w) => blade(middle + 0.175 * (2 * u - 1), 10.6 + 6.8 * sin(PI * u), 3.36 * w),
        2.25,
      )
      for (const q of [-1, 1]) {
        const a = middle + 0.175 * q
        strip('Wiper claw', black, 6, (u, w) => blade(a + (u - 0.5) * 0.022, 11.5, w * 4.25), 5.4)
      }
      strip(
        'Wiper bridge',
        black,
        28,
        (u, w) => blade(L(middle, 0.5, u), 17.8 + 6.1 * sin(0.5 * PI * u), 4.3 * w),
        3.45,
      )
      cyl(car, 'Wiper saddle', graphite, blade(middle, 15, -5), blade(middle, 15, 5), 4.3, 20)
      cyl(car, 'Wiper rivet', satin, blade(middle, 15, -5.45), blade(middle, 15, 5.45), 1.78, 12)
    }
    // Register the pivots to the two wiper drive posts in the bulkhead.
    const station = s > 0 ? 73 : -451
    const foot = at((s > 0 ? 34 : 89) / (41 + 105 * (station / 610) ** 2), station)
    const base = (h, d = 0) => [foot[0] - h * 0.36, foot[1] + h * 0.93, foot[2] + d]
    cyl(car, 'Pivot boot', seal, base(-4), base(7), 13, 28, 11.7)
    cyl(car, 'Pivot', black, base(5), base(20), 9.3, 28, 11)
    cyl(car, 'Pivot washer', graphite, base(19), base(21), 9.3, 24)
    cyl(car, 'Pivot nut', black, base(20), base(25), 7, 6)
    const link = (u, w) => {
      const p = mix(base(18), blade(0.5, 25), u)
      p[0] += 0.75 * w - 7 * sin(PI * u)
      p[1] += 0.66 * w + 5 * sin(PI * u)
      return p
    }
    strip('Wiper arm', graphite, 36, (t, w) => link(t, (5.7 - 1.8 * t) * w), 4.6)
    strip('Wiper arm heel', black, 10, (t, w) => link(0.21 * t, w * 7.2), 8.4)
    cyl(car, 'Wiper hinge pin', satin, link(0.185, -7.8), link(0.185, 7.8), 1.9, 16)
    strip(
      'Wiper hook',
      black,
      14,
      (t, w) => blade(0.5 + (t - 0.5) * 0.065, 27 + sin(t * PI), w * 6),
      8.4,
    )
    cyl(car, 'Wiper centre pin', graphite, blade(0.5, 22, -6.6), blade(0.5, 22, 6.6), 3.2, 20)
  }
}

// The pin is below the scuttle. A curved inner leaf clears the rear edge
// of the bonnet while opening. Register the BIW brackets to the pivot
// after the shell's transverse correction, as for the other hard points.
export function fitBonnetHinges(ctx) {
  const { car, hood, grid, cyl, steel, graphite, satin, mix } = ctx
  const { x: X, y: Y } = hood.position
  let carrier
  car.traverse((o) => {
    if (o.name === 'Bonnet lower hinge') {
      o.position.set(X - 10, Y - 20, o.position.z)
      carrier = o.parent
    }
    if (o.name === 'Bonnet hinge pin') {
      o.position.set(X, Y, o.position.z)
      o.geometry.scale(0.8, 1, 0.8)
    }
    if (o.name === 'Bonnet hinge strap') {
      o.position.set(-963 - X, 871.5 - Y, o.position.z)
      o.rotation.z = 0.16
    }
  })
  const curve = (a, b, c, d, t) =>
    mix(mix(mix(a, b, t), mix(b, c, t), t), mix(mix(b, c, t), mix(c, d, t), t), t)
  const leaf = (t) =>
    t < 0.5
      ? curve([X, Y], [X - 2, Y - 57], [-867, 814], [-903, 821], 2 * t)
      : curve([-903, 821], [-939, 828], [-946, 854], [-953, 875], 2 * t - 1)
  for (const s of [-1, 1]) {
    const axis = (z) => [X, Y, z * s]
    cyl(carrier, 'Bonnet hinge bush', graphite, axis(489), axis(506), 8.65, 26)
    const eye = grid(hood, 'Bonnet hinge eye', steel, 48, 7, (u,v) =>
      [X+8.45*Math.cos(2*Math.PI*u),Y+8.45*Math.sin(2*Math.PI*u),s*(510+8*v)], [-1,0,0])
    eye.geometry.userData.mm=2.42
    cyl(carrier, 'Bonnet hinge circlip', satin, axis(519), axis(521), 6.65, 24)
    const link = grid(
      hood,
      'Bonnet hinge link',
      steel,
      50,
      6,
      (t, v) => {
        t=.025+.975*t
        const [x, y] = leaf(t),
          a = leaf(t - 0.0001),
          b = leaf(t + 0.0001)
        const dx = b[0] - a[0],
          dy = b[1] - a[1]
        const scale = ((v - 0.5) * (13 + 3 * t)) / Math.hypot(dx, dy)
        return [x - dy * scale, y + dx * scale, s * 515]
      },
      [0, 0, s],
    )
    link.geometry.userData.mm = 4.65
    const seat = ctx.box(
      hood,
      'Bonnet hinge reinforcement',
      ctx.paint,
      [-963, 879.2, 499 * s],
      [86, 9.4, 44],
      3,
    )
    seat.rotation.z = 0.152
    for (const x of [-989, -935]) {
      const y = 871.5 + (x + 963) * Math.tan(0.16) - 4
      cyl(hood, 'Bonnet strap washer', graphite, [x, y + 1, 498 * s], [x, y - 2, 498 * s], 7.3, 24)
      cyl(hood, 'Bonnet strap bolt', satin, [x, y - 1.8, 498 * s], [x, y - 6.4, 498 * s], 5.7, 6)
    }
  }
}
