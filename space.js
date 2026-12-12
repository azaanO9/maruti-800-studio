import * as T from 'three'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import soft from './studio_small_08_1k.hdr'
import air from './derelict_airfield_01_2k.hdr'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { hills, height } from './physics.mjs'
export function space(sc, r) {
  const studio = new T.Group(),
    yard = new T.Group(),
    land = new T.Group(),
    obstacles = new T.Group(),
    sh = new T.Group()
  sc.add(studio, yard, sh)
  yard.add(land)
  land.add(obstacles)
  let pm = new T.PMREMGenerator(r)
  function hdr(bytes) {
    let { data, width, height } = new RGBELoader().parse(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    )
    const map = new T.DataTexture(data, width, height, T.RGBAFormat, T.HalfFloatType)
    map.flipY = true
    map.minFilter = map.magFilter = T.LinearFilter
    map.mapping = T.EquirectangularReflectionMapping
    map.needsUpdate = true
    return map
  }
  const reflection = pm.fromEquirectangular(hdr(soft)).texture
  let skyMap, outdoor

  const sun = new T.DirectionalLight(0xfff7e9, 2),
    sky = new T.HemisphereLight(0xeff8ff, 0x807068, 0.42)
  sc.add(sun, sky)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.3, far: 24 })
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.radius = 4
  sun.shadow.normalBias = 0.003
  sun.shadow.bias = -0.00024
  let floor = new T.Mesh(
    new T.PlaneGeometry(155, 155),
    new T.ShadowMaterial({ opacity: 0.26, depthWrite: false }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  floor.position.y = -0.001
  sh.add(floor)
  const contactPatches = []
  function shadow(x, z, w, h, opacity) {
    let b = document.createElement('canvas')
    b.width = b.height = 256
    let ctx = b.getContext('2d'),
      gr = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    gr.addColorStop(0, 'black')
    gr.addColorStop(0.41, '#000b')
    gr.addColorStop(1, '#0000')
    ctx.fillStyle = gr
    ctx.fillRect(0, 0, 256, 256)
    let m = new T.Mesh(
      new T.PlaneGeometry(w, h, w > 2 ? 42 : 12, w > 2 ? 22 : 8),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(b),
        transparent: true,
        opacity,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    )
    m.rotation.x = -Math.PI / 2
    m.position.set(x, 0.001, z)
    m.frustumCulled = false
    sh.add(m)
    contactPatches.push({ m, opacity })
  }
  shadow(0, 0, 5.2, 2.25, 0.62)
  shadow(0, 0, 4.6, 1.93, 0.84)
  for (let x of [-1.09, 1.085]) for (let z of [0.61, -0.61]) shadow(x, z, 0.64, 0.37, 1)
  const shader = {
    ...Reflector.ReflectorShader,
    fragmentShader: Reflector.ReflectorShader.fragmentShader.replace(
      'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',
      `
 vec2 uv=vUv.xy/vUv.w;
 vec4 c=vec4(0.);
 for(int i=-3;i<=3;i++) for(int j=-2;j<=2;j++) c+=texture2D(tDiffuse,uv+vec2(float(j)*.003,float(i)*.006));
 c/=35.;gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a*.115);`,
    ),
  }
  let mirror = new Reflector(new T.PlaneGeometry(18, 18), {
    textureWidth: 384,
    textureHeight: 256,
    multisample: 0,
    shader,
  })
  mirror.rotation.x = -Math.PI / 2
  mirror.position.y = -0.005
  mirror.material.transparent = true
  mirror.material.depthWrite = false
  mirror.renderOrder = -4
  studio.add(mirror)
  let seed = 271829
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const mat = (color, roughness = 0.85) => new T.MeshStandardMaterial({ color, roughness })
  const white = mat(0xe3e3d6),
    amber = mat(0xf1ae18),
    orange = mat(0xd35e1a),
    rubber = mat(0x24272b),
    wall = mat(0xb0aeaa),
    steel = mat(0x545e62, 0.54),
    top = mat(0x7b7b72),
    panel = mat(0x404d54),
    glass = mat(0x2b424c, 0.21)
  const bolt = mat(0xaaaeb0, 0.34)
  bolt.metalness = 0.66
  const asphalt = mat(0xffffff, 0.95)
  // A seamless grain field with several spatial scales, coarse aggregate and repairs.
  function grain() {
    const n = 1024,
      pixels = new Uint8Array(n * n * 4),
      layers = []
    for (let period of [8, 24, 64, 200]) {
      let a = Float32Array.from({ length: period ** 2 }, () => rand() - 0.5)
      layers.push((i, j) => {
        let x = (i * period) / n,
          y = (j * period) / n,
          x0 = x | 0,
          y0 = y | 0,
          u = x - x0,
          v = y - y0,
          x1 = (x0 + 1) % period,
          row = y0 * period,
          next = ((y0 + 1) % period) * period
        return (
          (1 - v) * (a[row + x0] * (1 - u) + a[row + x1] * u) +
          v * (a[next + x0] * (1 - u) + a[next + x1] * u)
        )
      })
    }
    for (let i = 0, k = 0; i < n; i++)
      for (let j = 0; j < n; j++, k += 4) {
        let g =
          63 +
          (rand() - 0.5) * 48 +
          layers[0](i, j) * 8 +
          layers[1](i, j) * 5 +
          layers[2](i, j) * 5 +
          layers[3](i, j) * 14
        if (rand() < 0.04) g += rand() * 30
        pixels[k] = g
        pixels[k + 1] = g + 1
        pixels[k + 2] = g + 3
        pixels[k + 3] = 255
      }
    let m = new T.DataTexture(pixels, n, n)
    m.colorSpace = T.SRGBColorSpace
    m.wrapT = m.wrapS = T.RepeatWrapping
    m.magFilter = T.LinearFilter
    m.minFilter = T.LinearMipmapLinearFilter
    m.anisotropy = 4
    m.generateMipmaps = true
    m.needsUpdate = true
    return m
  }
  let tex = grain()
  asphalt.map = tex
  asphalt.bumpMap = tex
  asphalt.bumpScale = 0.002
  function tile(parent, m, x, y, z, w, h, d, rot = 0) {
    let o = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    o.position.set(x, y, z)
    o.rotation.x = rot
    parent.add(o)
    return o
  }
  let ground = new T.Mesh(new T.PlaneGeometry(238, 184), asphalt)
  ground.geometry.rotateX(-Math.PI / 2)
  mapAsphalt(ground.geometry)
  ground.receiveShadow = true
  land.add(ground)
  function mapAsphalt(g) {
    let { position: p, uv: t } = g.attributes
    for (let i = 0; i < p.count; i++) t.setXY(i, p.getX(i) / 6.1, p.getZ(i) / 6.1)
  }
  function stripe(parent, m, x, z, w, d, angle = 0, y = 0.002) {
    let g = new T.PlaneGeometry(w, d)
    g.rotateX(-Math.PI / 2)
    let o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    o.rotation.y = angle
    parent.add(o)
    return o
  }
  const shadowMat = new T.MeshBasicMaterial({
    color: 0x090e17,
    transparent: true,
    depthWrite: false,
    opacity: 0.28,
  })
  const wear = new T.MeshBasicMaterial({
    color: 0x140e06,
    transparent: true,
    depthWrite: false,
    opacity: 0.075,
  })
  for (let i = -4; i <= 4; i++) {
    let center = i * 8.55
    for (let side of [-1, 1]) {
      stripe(land, white, 0, center + side * 3.12, 160, 0.103)
      if (i === 0) stripe(land, amber, 0, center + side * 3.34, 160, 0.075)
      for (let j = -13; j <= 13; j++) stripe(land, white, j * 6, center + side * 1.93, 1.06, 0.065)
      for (let k = 0; k < 3; k++)
        stripe(land, wear, 0, center + side * (0.545 + k * 0.078), 160, 0.103 + k * 0.019, 0, 0.0007)
    }
  }
  for (let j = -78; j <= 78; j++) {
    let major = j % 5 === 0
    for (let s of [-1, 1])
      stripe(
        land,
        major ? amber : white,
        j,
        (major ? 2.76 : 2.94) * s,
        major ? 0.073 : 0.041,
        major ? 0.52 : 0.16,
      )
  }
  for (let i = 0; i < 15; i++) stripe(land, i % 2 ? white : rubber, 1.98, -2.8 + i * 0.4, 0.18, 0.4, 0, 0.002)
  for (let i = 0; i < 260; i++) {
    let x = rand() * 145 - 72,
      z = rand() * 72 - 36,
      yaw = (rand() - 0.5) * 0.36
    for (let j = 0; j < 2; j++) stripe(land, wear, x, z + j * 1.24, 1 + rand() * 7, 0.123, yaw, 0.001)
  }
  // Weathered concrete with a continuous alternating hazard band.
  function barrier(parent, x, z, w, d) {
    tile(parent, wall, x, 0.54, z, w * 2, 1.08, d * 2)
    tile(parent, top, x, 1.074, z, 2 * w + 0.004, 0.012, 2 * d + 0.004)
    tile(parent, panel, x, 0.097, z, 2 * w + 0.006, 0.194, 2 * d + 0.006)
    stripe(parent, shadowMat, x + 0.41, z - 0.32, w * 2 + 0.23, d * 2 + 0.28, 0, 0.004)
    for (let s of [-1, 1]) {
      tile(parent, rubber, x + (w + 0.003) * s, 0.772, z, 0.009, 0.41, 2 * d - 0.022)
      for (let n = -d + 0.245; n < d - 0.18; n += 0.466)
        tile(parent, amber, x + (w + 0.009) * s, 0.772, z + n, 0.008, 0.388, 0.205, 0.45 * s)
      tile(parent, rubber, x, 0.772, z + (d + 0.003) * s, 2 * w - 0.022, 0.41, 0.009)
      for (let n = -w + 0.245; n < w - 0.18; n += 0.466)
        tile(parent, amber, x + n, 0.772, z + (d + 0.009) * s, 0.205, 0.388, 0.008).rotation.z = s * 0.45
      for (let n = -d + 0.45; n < d - 0.12; n += 1.1) {
        tile(parent, top, x + (w + 0.002) * s, 0.37, z + n, 0.006, 0.34, 0.012)
        for (let h of [0.274, 0.445])
          tile(parent, steel, x + (w + 0.009) * s, h, z + n + 0.075, 0.009, 0.027, 0.027)
      }
    }
  }
  function post(parent, x, z, w, d) {
    // The outside dimensions below are the collider half extents, including padding.
    tile(parent, rubber, x, 0.61, z, w * 2, 1.22, d * 2)
    tile(parent, orange, x, 0.666, z, 2 * w + 0.001, 1.06, 2 * d + 0.001)
    for (let y of [0.272, 0.74, 1.042]) tile(parent, white, x, y, z, 2 * w + 0.003, 0.098, 2 * d + 0.003)
    tile(parent, steel, x, 0.067, z, 2 * w + 0.004, 0.134, 2 * d + 0.004)
    for (let s of [-1, 1])
      for (let q of [-1, 1])
        tile(parent, bolt, x + s * (w + 0.004), 0.071, z + q * (d - 0.054), 0.012, 0.029, 0.029)
    stripe(parent, shadowMat, x + 0.45, z - 0.355, 0.28, 1.29, 0.89, 0.004)
    for (let s of [-1, 1]) stripe(parent, amber, x + s * 0.31, z, 0.076, 0.52)
  }

  // Kerbs, rails, floodlit service sheds and garage bays outside the driving area.
  for (let s of [-1, 1]) {
    tile(land, wall, s * 80.5, 0.47, 0, 1, 0.94, 82)
    tile(land, wall, 0, 0.47, s * 40.5, 162, 0.94, 1)
    for (let i = -15; i <= 15; i++) {
      let x = i * 5.15
      tile(land, i % 2 ? white : orange, x, 0.35, s * 39.994, 5.149, 0.42, 0.016)
      tile(land, steel, x, 1.24, s * 40.15, 0.063, 2.48, 0.069)
      if (i % 4 === 0) {
        tile(land, steel, x, 4, s * 41, 0.146, 8, 0.146)
        tile(land, rubber, x, 8, s * 41, 2.7, 0.59, 0.23)
        for (let j = -2; j <= 2; j++) tile(land, white, x + j * 0.51, 8, s * 40.86, 0.44, 0.45, 0.04)
      }
    }
    for (let y of [1.67, 2.44]) tile(land, steel, 0, y, s * 40.15, 160, 0.062, 0.069)
    for (let i = -4; i <= 4; i++) {
      let x = i * 16,
        z = s * (49 + rand() * 4),
        h = 5 + rand() * 3.4
      tile(land, i % 2 ? panel : wall, x, h / 2, z, 15.94, h, 14)
      tile(land, rubber, x, h - 0.1, z, 16, 0.25, 14.4)
      tile(land, amber, x, h - 0.32, z - 7.1 * s, 15.98, 0.091, 0.06)
      for (let j = -3; j <= 3; j++) {
        tile(land, glass, x + j * 2, h - 0.97, z - 7.017 * s, 1.77, 0.77, 0.053)
        tile(land, steel, x + j * 2, h - 0.97, z - 7.06 * s, 0.046, 0.79, 0.053)
      }
      for (let j of [-4, 4]) {
        tile(land, steel, x + j, 1.6, z - 7.01 * s, 5.68, 3.2, 0.088)
        for (let k = 1; k <= 9; k++) tile(land, top, x + j, k * 0.33, z - 7.07 * s, 5.64, 0.033, 0.023)
        tile(land, white, x + j, 3.33, z - 7.36 * s, 6.22, 0.115, 0.94)
      }
    }
  }
  function batch(root) {
    let mats = new Map()
    for (let o of [...root.children])
      if (o.isMesh && o != ground) {
        if (!mats.has(o.material)) mats.set(o.material, [])
        o.updateMatrix()
        mats.get(o.material).push(o.geometry.applyMatrix4(o.matrix))
        root.remove(o)
      }
    for (let [m, geos] of mats) {
      let mesh = new T.Mesh(mergeGeometries(geos), m)
      mesh.receiveShadow = true
      root.add(mesh)
      for (let geo of geos) geo.dispose()
    }
  }
  batch(land)
  // Flexible tread-coloured ridges share the exact road-height function.
  // Painted triangular markings on the longer asphalt humps ramp with the mesh.
  const humpMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })
  function hump(x, z, w, d) {
    let compact = w < 0.65
    let g = new T.PlaneGeometry(2 * w, 2 * d, compact ? 38 : 84, Math.round(80 * d))
    g.rotateX(-Math.PI / 2)
    g.translate(x, 0, z)
    let p = g.attributes.position,
      col = new Float32Array(p.count * 3),
      c = new T.Color()
    for (let i = 0; i < p.count; i++) {
      let a = p.getX(i),
        b = p.getZ(i),
        rise = height(a, b)
      p.setY(i, rise + 0.001)
      let span = b - z + d,
        u = Math.abs(a - x) / w
      let color = 0x37383b
      if (compact) {
        color = Math.floor(span / 0.375) % 2 ? 0xeeb62b : 0x191a1b
        if (span % 0.375 < 0.012 || u > 0.88) color = 0x151619
      } else {
        let mark = Math.abs((span % 1.5) - 0.75)
        if (u > 0.9 || (u > 0.19 && u < 0.85 && mark < 0.67 * (0.85 - u))) color = 0xe6e4d3
        else if (u > 0.85) color = 0xe9ac2a
      }
      if (Math.abs(b - z) > d - 0.085) color = 0x2d2e30
      let value = 0.8 + 0.24 * rand()
      if (Math.abs(Math.abs(b) - 0.61) < 0.11) value *= 0.69
      c.setHex(color)
        .multiplyScalar(value)
        .toArray(col, i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3))
    g.computeVertexNormals()
    obstacles.add(new T.Mesh(g, humpMat))
    // Distance bars on both shoulders warn of the next ridge.
    for (let s of [-1, 1])
      for (let j of [0, 1, 2]) stripe(obstacles, white, x + w + 0.36 + j * 0.21, s * 2.43, 0.072, 0.61)
  }
  const count = 768
  let traces = new T.BufferGeometry(),
    tread = new Float32Array(count * 18),
    marks = new T.Mesh(
      traces,
      new T.MeshBasicMaterial({
        color: 0x171513,
        opacity: 0.29,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    )
  traces.setAttribute('position', new T.BufferAttribute(tread, 3).setUsage(T.DynamicDrawUsage))
  marks.frustumCulled = false
  land.add(marks)
  let last = [null, null, null, null],
    next = 0
  function trace(v, c, s) {
    let changed = false
    for (let i = 0; i < 4; i++) {
      if (v.loads[i] < 100 || v.slips[i] < 2.4) {
        last[i] = null
        continue
      }
      let a = i < 2 ? -1.09 : 1.085,
        b = i % 2 ? -0.61 : 0.61,
        x = v.x + a * c + b * s,
        z = v.z - a * s + b * c,
        prev = last[i]
      if (prev && Math.hypot(x - prev.x, z - prev.z) < 0.07) continue
      let y = (v.course == 'Bumps' ? height(x, z) : 0) + 0.008
      let p = [x + 0.058 * s, y, z + 0.058 * c],
        q = [x - 0.058 * s, y, z - 0.058 * c]
      if (prev && Math.hypot(x - prev.x, z - prev.z) < 2.8) {
        tread.set([...prev.p, ...prev.q, ...p, ...q, ...p, ...prev.q], 18 * next)
        next = (next + 1) % count
        changed = true
      }
      last[i] = { x, z, p, q }
    }
    if (changed) traces.attributes.position.needsUpdate = true
  }
  function init(v) {
    tread.fill(0)
    next = 0
    last.fill(null)
    traces.attributes.position.needsUpdate = true
    for (let o of obstacles.children) o.geometry.dispose()
    obstacles.clear()
    for (let [x, z, w, d] of v.boxes) (v.course == 'Mirror' ? post : barrier)(obstacles, x, z, w, d)
    if (v.course == 'Bumps') for (let [x, z, w, d] of hills) hump(x, z, w, d)
    batch(obstacles)
  }
  function shadowSurface(v, c = 1, s = 0) {
    // Car-local contact patches conform to humps while the vehicle moves.
    // A wheel with no contact carries almost no ambient floor darkening.
    for (let i = 0; i < contactPatches.length; i++) {
      let { m, opacity } = contactPatches[i]
      let p = m.geometry.attributes.position
      if (v?.course == 'Bumps') {
        for (let j = 0; j < p.count; j++) {
          let x = m.position.x + p.getX(j),
            z = m.position.z - p.getY(j)
          p.setZ(j, height(v.x + x * c + z * s, v.z - x * s + z * c) + 0.003)
        }
        p.needsUpdate = true
        m.userData.raised = true
      } else if (m.userData.raised) {
        for (let j = 0; j < p.count; j++) p.setZ(j, 0)
        p.needsUpdate = true
        m.userData.raised = false
      }
      m.material.opacity = opacity * (v && i >= 2 ? Math.max(0.04, Math.min(1, v.loads[i - 2] / 950)) : 1)
    }
  }
  function set(k, driving) {
    studio.visible = !driving
    yard.visible = driving
    floor.visible = !driving
    floor.material.opacity = k === 'Softbox' ? 0.048 : 0.21
    if (!driving) {
      sh.position.y = 0
      shadowSurface(null)
    }
    let i = driving ? 3 : ['Softbox', 'Sunset', 'Night'].indexOf(k)
    if (driving && !skyMap) {
      skyMap = hdr(air)
      outdoor = pm.fromEquirectangular(skyMap).texture
    }
    sc.background = driving ? skyMap : null
    sc.backgroundIntensity = 0.74
    sc.environment = driving ? outdoor : reflection
    sc.environmentIntensity = [0.83, 0.66, 0.32, 0.64][i]
    sc.environmentRotation.y = driving ? 0 : 1.6
    r.toneMappingExposure = [0.96, 0.99, 0.85, 0.96][i]
    sun.color.setHex([0xfff7ee, 0xffb16b, 0xadbfff, 0xffedcd][i])
    sun.intensity = [1.09, 2.8, 1.29, 2.25][i]
    sun.position.set(
      ...[
        [-4, 8, 3],
        [-6, 3, -4],
        [4, 5, 3],
        [-6, 8, 5],
      ][i],
    )
    sc.fog = driving ? new T.FogExp2(0xc2d5e0, 0.008) : null
    document.body.dataset.light = driving ? 'Yard' : k
    mirror.visible = k != 'Night' && !driving
  }
  function follow(v) {
    sc.backgroundRotation.y = sc.environmentRotation.y = -v.yaw
    yard.rotation.y = -v.yaw
    land.position.set(-v.x, 0, -v.z)
    let c = Math.cos(v.yaw),
      s = Math.sin(v.yaw)
    sun.position.set(-6 * c - 5 * s, 8, 5 * c - 6 * s)
    sh.position.y = 0.003
    shadowSurface(v, c, s)
    trace(v, c, s)
  }
  return { set, follow, init, sh, mirror, obstacles, land, floor }
}

