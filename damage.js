import * as T from 'three'
import { bindMaterial } from './crash-skin.js'
import { height } from './physics.mjs'
const { cos, sin, abs, min, max, hypot, PI } = Math
const V = T.Vector3
function seeded(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
}

// Fracture paths live in the glazing's own parametric coordinates. Re-evaluate
// their positions on the bent sheet so they stay attached as the cage settles.
function fracture(b, energy, seed, u0, v0) {
  const g = b.mesh.geometry,
    w = b.columns,
    h = b.rows
  if (w < 2 || h < 2 || h % 1) throw Error('Invalid glazing grid ' + b.part)
  const dist = (i, j) => new V().fromArray(b.base, i * 3).distanceTo(new V().fromArray(b.base, j * 3))
  const W = dist(0, w - 1),
    H = dist(0, w * (h - 1)),
    lamp = b.tag != 'window',
    R = lamp ? min(W, H) * 0.65 : 224
  const hole = lamp && energy > 10 ? min(0.42, (energy - 8) * 0.028) * R : 0
  const jag = (a) => hole * (0.93 + 0.1 * sin(a * 9) + 0.14 * sin(a * 5 + 0.4) + 0.09 * sin(a * 14 + seed))
  const local = (u, v) => [(u - u0) * W, (v - v0) * H]
  const rand = seeded(seed),
    pts = [],
    tri = [],
    col = []
  function line(a, b, t) {
    let dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = hypot(dx, dy) || 1,
      n = pts.length
    if (hole && hypot(...b) < jag(Math.atan2(b[1], b[0]))) return
    for (let [q, k] of [
      [a, -1],
      [a, 0.22],
      [a, 1],
      [b, -1],
      [b, 0.22],
      [b, 1],
    ]) {
      let u = u0 + (q[0] + (k * t * dy) / l) / W,
        v = v0 + (q[1] - (k * t * dx) / l) / H
      let x = T.MathUtils.clamp(u, 0, 0.999999) * (w - 1),
        y = T.MathUtils.clamp(v, 0, 0.999999) * (h - 1)
      let i = Math.floor(x),
        j = Math.floor(y),
        f = x - i,
        e = y - j
      pts.push([j * w + i, (1 - f) * (1 - e), f * (1 - e), (1 - f) * e, f * e])
      if (k < 0) col.push(0.004, 0.009, 0.016)
      else if (k < 1) col.push(0.15, 0.22, 0.28)
      else col.push(0.81, 0.935, 1)
    }
    for (let i = n; i < n + 2; i++) tri.push(i, i + 1, i + 3, i + 3, i + 1, i + 4)
  }
  let count = 6 + Math.floor(min(13, energy * 0.78)),
    prev = [],
    first
  for (let i = 0; i < count; i++) {
    let a = (2 * PI * (i + rand() * 0.62)) / count,
      p = [0, 0],
      row = [p],
      m = 7 + Math.floor(rand() * 11)
    for (let j = 1; j <= m; j++) {
      let r = j * R * 0.103 * (1 + (0.42 * rand()) / j),
        t = a + ((rand() - 0.5) * 0.55) / j
      let q = [r * cos(t), r * sin(t)]
      line(p, q, (lamp ? 1.42 : 1.73) * (1 - (0.57 * j) / m))
      if (j > 1 && rand() < 0.2) {
        let d = t + (rand() > 0.5 ? 1 : -1) * (0.46 + rand() * 0.52),
          f = q
        for (let k = 0; k < 4; k++) {
          let e = [f[0] + R * 0.088 * cos(d), f[1] + R * 0.088 * sin(d)]
          line(f, e, lamp ? 0.46 : 0.72)
          f = e
          d += 0.45 * (rand() - 0.5)
        }
      }
      if (prev[j] && rand() < 0.55 / (1 + j * 0.18)) line(q, prev[j], lamp ? 0.57 : 0.75)
      if (i === count - 1 && first[j] && rand() < 0.31) line(q, first[j], 0.69)
      row.push(q)
      p = q
      if (u0 + q[0] / W < 0 || u0 + q[0] / W > 1 || v0 + q[1] / H < 0 || v0 + q[1] / H > 1) break
    }
    if (!i) first = row
    prev = row
  }
  let saved = g.index
  if (hole) {
    const a = saved.array,
      ix = []
    // The original ordered grid and its inverse inner layer are followed
    // by the rolled edge. Excise matching cells, then bridge exposed edges.
    const N = w * h,
      F = 6 * (w - 1) * (h - 1),
      cut = new Map()
    for (let i = 0; i < F; i += 6) {
      const id = a[i],
        u = id % w,
        v = Math.floor(id / w)
      const [x, y] = local((u + 0.5) / (w - 1), (v + 0.5) / (h - 1))
      if (u > 0 && v > 0 && u < w - 2 && v < h - 2 && hypot(x, y) < jag(Math.atan2(y, x))) {
        const ids = [id, a[i + 1], a[i + 2], a[i + 5]]
        for (let j = 0; j < 4; j++) {
          const a = ids[j],
            b = ids[(j + 1) % 4]
          if (!cut.delete(b * N + a)) cut.set(a * N + b, [a, b])
        }
      } else {
        for (const start of [i, i + F]) for (let j = 0; j < 6; j++) ix.push(a[start + j])
      }
    }
    for (let i = 2 * F; i < a.length; i++) ix.push(a[i])
    for (const [a, b] of cut.values()) ix.push(a, b, b + N, a, b + N, a + N)
    g.setIndex(ix)
  }
  let geo = new T.BufferGeometry(),
    attr = new T.Float32BufferAttribute(new Float32Array(pts.length * 3), 3)
  geo.setAttribute('position', attr)
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setIndex(tri)
  let m = new T.MeshBasicMaterial({
    side: 2,
    toneMapped: false,
    vertexColors: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  m.name = 'Fracture edges'
  let mesh = new T.Mesh(geo, m)
  mesh.name = b.part + ' • fracture'
  mesh.frustumCulled = false
  b.mesh.add(mesh)
  function follow() {
    const p = g.attributes.position.array,
      n = g.attributes.normal.array
    let out = 0,
      lift = lamp ? 2.4 : 1.8
    for (let [idx, a, d, e, f] of pts) {
      for (let k = 0; k < 3; k++) {
        const i = idx * 3 + k,
          j = i + w * 3
        attr.array[out++] =
          (p[i] + lift * n[i]) * a +
          (p[i + 3] + lift * n[i + 3]) * d +
          (p[j] + lift * n[j]) * e +
          (p[j + 3] + lift * n[j + 3]) * f
      }
    }
    attr.needsUpdate = true
    geo.boundingSphere = null
  }
  follow()
  return {
    mesh,
    m,
    follow,
    dispose() {
      if (hole) g.setIndex(saved)
      mesh.removeFromParent()
      geo.dispose()
      m.dispose()
    },
  }
}

export function createDamage(env, meshes, glassSound) {
  const debris = [],
    extras = [],
    changes = [],
    detached = new Map(),
    failed = new Set(),
    notes = []
  let last = 0,
    time = 0,
    version = -1
  const fragment = new T.TetrahedronGeometry(1)
  const shardMaterials = [0xb7d9e3, 0x354048, 0xf8fdff, 0xa32013].map(
    (color) => new T.MeshStandardMaterial({ color, metalness: 0.61, roughness: 0.18 }),
  )
  const parts = (k) => meshes.filter((b) => b.part === k)
  function restore(b) {
    let m = b.m,
      visible = b.mesh.visible
    changes.push(() => {
      if (b.m !== m) b.m.dispose()
      b.m = b.mesh.material = m
      b.mesh.visible = visible
    })
  }
  function spawn(v, o, x, y, z, dx, dy, dz, size, spin) {
    const s = sin(v.yaw),
      c = cos(v.yaw)
    o.position.set(v.x + c * x + s * z, y, v.z - s * x + c * z)
    o.rotation.y = v.yaw
    env.land.add(o)
    debris.push({ o, vel: new V(dx * c + dz * s, dy, dz * c - dx * s), size, spin, age: 0 })
  }
  function scatter(v, x, y, z, amount, rear = false) {
    const rand = seeded(last + 89)
    for (let i = 0; i < amount; i++) {
      let r = 0.005 + 0.016 * rand()
      let o = new T.Mesh(fragment, shardMaterials[rear && i % 2 ? 3 : i % 3])
      o.scale.set(r, r * 0.19, r * (0.4 + rand()))
      spawn(
        v,
        o,
        x,
        y,
        z,
        (x < -0.9 ? -1 : 1) * rand() * 2.4 - v.u * 0.26,
        rand() * 3 - 0.65,
        (rand() - 0.31) * 4 * Math.sign(z),
        r * 0.21,
        10 + rand() * 18,
      )
    }
  }
  function detach(v, id, speed) {
    let key = 'mirror' + id
    if (failed.has(key)) return
    failed.add(key)
    v.lostMirrors.add(id)
    const group = new T.Group(),
      s = id === 'L' ? 1 : -1
    let center = new V(-0.575, 0.989, 0.756 * s)
    for (let b of parts(key)) {
      restore(b)
      b.mesh.visible = false
      // Snapshot the displaced shell. Later body deformation must not move this debris.
      if (b.name === 'Mirror glass') continue
      const o = new T.Mesh(b.mesh.geometry.clone(), b.m)
      o.scale.setScalar(0.001)
      o.position.copy(b.mesh.parent.position).multiplyScalar(0.001).sub(center)
      o.castShadow = true
      group.add(o)
    }
    detached.set(key, group)
    spawn(v, group, ...center.toArray(), 0.7 - v.u * 0.31, 1.2, s * min(3, speed * 0.12), 0.056, 11 * s)
    scatter(v, ...center.toArray(), 18)
    notes.push(id + ' mirror detached')
    glassSound(0.76)
  }
  function shatter(v, key, speed, hitZ = 0) {
    if (failed.has(key) || !parts(key).length) return
    failed.add(key)
    const id = key.at(-1),
      side = id === 'L' ? 1 : -1,
      head = key.startsWith('lens'),
      tail = key.startsWith('tail')
    const title = head
      ? id + ' headlamp'
      : tail
        ? id + ' tail lamp'
        : key === 'wind'
          ? 'Windscreen'
          : key === 'hatch'
            ? 'Rear glass'
            : key.slice(4) + ' glass'
    let seed = 439 * last + (side + 2) * 133
    for (let b of parts(key)) {
      const u =
        key === 'wind' || key === 'hatch'
          ? T.MathUtils.clamp(0.51 + hitZ * 0.65, 0.16, 0.84)
          : 0.46 + sin(seed) * 0.11
      extras.push(fracture(b, speed, seed++, u, head || tail ? 0.54 : 0.27))
    }
    notes.push(title + (speed > 10 && (head || tail) ? ' shattered' : ' cracked'))
    if (head || tail) {
      if (speed > 7)
        for (let b of [...parts((head ? 'front' : 'back') + id), ...parts(key)]) {
          if (!b.m.emissive || /brow|return/i.test(b.name)) continue
          restore(b)
          let m = b.m.clone()
          if (b.gpu) bindMaterial(m)
          m.emissive.set(0)
          if (!m.transparent) m.color.multiplyScalar(0.48)
          if (/^Diffuser/.test(b.name) && speed > 10) b.mesh.visible = false
          b.mesh.material = b.m = m
        }
      scatter(v, head ? -1.61 : 1.57, 0.63, side * 0.52, Math.floor(min(32, speed * 1.55)), tail)
    }
    glassSound(min(1, speed / 11))
  }
  function contact(v, e) {
    if (e.mirror) {
      detach(v, e.mirror, e.speed)
      return
    }
    const end = abs(e.x) > 1.15,
      front = e.x < 0
    if (end && e.speed > 3.72) {
      for (let s of [-1, 1]) {
        const dist = abs(s * 0.525 - e.z) - e.width / 2
        if (dist < 0.155)
          shatter(v, (front ? 'lens' : 'tail') + (s > 0 ? 'L' : 'R'), e.speed * (1 - max(0, dist) * 2))
      }
      if (e.speed > 12.6) shatter(v, front ? 'wind' : 'hatch', e.speed, e.z)
    } else if (!end && e.speed > 7.8) {
      const side = e.z > 0 ? 'L' : 'R'
      if (abs(e.x + 0.58) < 0.25 + e.width * 0.5) detach(v, side, e.speed)
      shatter(v, 'side' + (e.x < 0.17 ? 'Front ' : 'Rear ') + side, e.speed)
    }
  }
  function update(v) {
    let elapsed = max(0, min(0.12, v.clock - time))
    time = v.clock
    for (let e of v.contacts)
      if (e.id > last) {
        last = e.id
        contact(v, e)
      }
    if (version !== v.cage.version) {
      for (let a of extras) a.follow()
      version = v.cage.version
    }
    for (let d of debris) {
      if (d.age > 5) continue
      d.age += elapsed
      let p = d.o.position,
        a = d.vel
      for (let t = elapsed; t > 0; t -= 0.008) {
        const step = min(0.008, t)
        a.y -= 9.81 * step
        p.addScaledVector(a, step)
        let y = d.size + (v.course === 'Bumps' ? height(p.x, p.z) : 0)
        if (p.y < y) {
          p.y = y
          let scale = abs(a.y) > 0.6 ? 0.73 : Math.exp(-8 * step)
          a.y = abs(a.y) > 0.6 ? -a.y * 0.35 : 0
          a.x *= scale
          a.z *= scale
          d.spin *= scale
        }
        d.o.rotation.x += d.spin * step
        d.o.rotation.z += 0.66 * d.spin * step
      }
    }
  }
  function reset() {
    for (let d of debris) {
      d.o.removeFromParent()
      for (let o of d.o.children) o.geometry.dispose()
    }
    for (let e of extras) e.dispose()
    for (let fn of changes) fn()
    changes.length = notes.length = extras.length = debris.length = 0
    failed.clear()
    detached.clear()
    last = time = 0
    version = -1
  }
  function push(v, p, o) {
    const part = meshes.find((b) => b.mesh === o)?.part || ''
    if (part.startsWith('mirror') || part.startsWith('foot')) {
      detach(v, part.at(-1), 7)
      return true
    }
    if (/^(wind|hatch|side|tail|lens)/.test(part)) {
      shatter(v, part, 8, p.z)
      return true
    }
    return false
  }
  return { extras, notes, reset, push, update, failed, detached }
}
