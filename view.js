import { impactInspector } from './impact-inspector.js'
import { survey } from './survey.js'
import { mountShowcase } from './showcase.js'
import { catalog, paired, matches, explosion } from './parts.js'
import { rearViews } from './mirrors.js'
import { surfaceFinish, reflectorFinish, combinationFinish } from './finish.js'
import { plan, elevations, setupPlan, dimensions, probePoint } from './dimensions.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { section } from './cutaway.js'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { car, joints as J, paint, lamp, signal, optical } from './model.mjs'
import { poseHatchStays } from './hatch-stays.mjs'
import { poseBonnetStay } from './bonnet.mjs'
import { batches3D as meshes, beamView, deform, installCrashSkin, runningGear } from './assemble.js'
import { createAudio } from './audio.js'
import { createDamage } from './damage.js'
import { Vehicle, dt, setHumpScale } from './physics.mjs'
import { space } from './space.js'
const $ = (id) => document.getElementById(id),
  sc = new T.Scene(),
  perspective = new T.PerspectiveCamera(32, 1, 0.009, 310)
let cam = perspective
const r = new T.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
})
document.body.prepend(r.domElement)
r.toneMapping = T.ACESFilmicToneMapping
r.shadowMap.enabled = true
r.shadowMap.type = T.PCFSoftShadowMap
const c = new OrbitControls(cam, r.domElement)
c.minDistance = 0.085
c.maxDistance = 19
c.zoomToCursor = true
c.maxPolarAngle = Math.PI * 0.548
const env = space(sc, r),
  beams = beamView(),
  rig = new T.Group()
sc.add(rig)
rig.add(car, beams)
surfaceFinish(meshes)
reflectorFinish(meshes, optical)
combinationFinish(meshes)
installCrashSkin()
const mirrors = rearViews(r, sc, rig, meshes)
beams.visible = false
const cut = section()
sc.add(cut)
cut.visible = false
const views = {
  Hero: [-4.12, 1.252, 3.61, 0, 0.686, 0, 31],
  Side: [0, 0.75, 5.69],
  Front: [-4.25, 0.85, 0],
  Rear: [4.25, 0.87, 0],
  Quarter: [4.51, 1.85, -3.9],
  Top: [0, 6.64, 0.001],
  Rim: [-1.39, 0.43, 1.76, -1.09, 0.28, 0.61, 40],
  Cabin: [0.245, 1.105, 0.006, -0.49, 0.797, 0.007, 83],
  Driver: [0.187, 1.125, -0.329, -1.25, 0.957, -0.329, 78],
  Engine: [-2.07, 2.05, 0.41, -1.145, 0.64, 0, 55],
  F8D: [-2.35, 1.29, 0.92, 0, 0.75, 0, 40],
  Chase: [5.82, 2.43, 0, -1.5, 0.56, 0, 57],
  Orbit: [-4.1, 1.51, 4.52, 0, 0.68, 0, 40],
  Wheelcam: [-1.84, 0.45, 2.11, -1.1, 0.355, 0.61, 43],
  Nose: [-2.79, 0.82, 0.154, -1.45, 0.61, 0, 46],
  Sidecam: [0, 1.14, 6.61, 0, 0.74, 0, 44],
}
let selected = '',
  frameOnly = false
function poseLids() {
  poseBonnetStay(J)
  poseHatchStays(J)
}
let dirty = true,
  driving = false,
  showBeams = false,
  kview = 'Hero',
  light = 'Softbox',
  paused = false,
  slow = false,
  v = new Vehicle(),
  acc = 0,
  last = performance.now(),
  dent = false
const keys = new Set(),
  state = {},
  controls = {},
  hint =
    'Drag to orbit   ·   Right drag to pan   ·   Scroll to zoom   ·   Double-click to focus   ·   H to hide controls'
$('hint').innerText = hint
function size() {
  // Preserve sub-pixel highlights and thin gaps on standard displays.
  // Bound supersampling for high-DPI screens and keep the track at 1x.
  const budget = navigator.deviceMemory <= 4 || innerWidth < 800 ? 1800000 : 3700000
  const scale = Math.max(1, Math.sqrt(budget/(innerWidth*innerHeight)))
  r.setPixelRatio(driving ? Math.min(devicePixelRatio,1) :
    Math.min(Math.max(devicePixelRatio,1.45), 1.8, scale))
  r.setSize(innerWidth, innerHeight)
  let presenting = document.body.classList.contains('tour'),
    small = innerWidth <= 800 && (innerHeight > 520 || innerHeight > innerWidth),
    hidden = document.body.classList.contains('hide') || presenting,
    ui = hidden || small ? 0 : innerWidth > 1130 ? 294 : innerWidth < 801 ? 212 : 246
  if (cam === plan) {
    setupPlan(kview, ui, small && !hidden)
    dirty = true
    return
  }
  cam.aspect = innerWidth / innerHeight
  let target = views[kview],
    fov = target[6] || 32
  let available = Math.max(0.4, (innerWidth - ui) / innerHeight)
  cam.fov = Math.min(
    110,
    (2 *
      Math.atan(
        Math.tan((fov * Math.PI) / 360) * Math.max(1, (driving || fov > 50 ? 1.1 : 1.43) / available),
      ) *
      180) /
      Math.PI,
  )
  cam.setViewOffset(
    innerWidth,
    innerHeight,
    ui * 0.5,
    presenting ? innerHeight * 0.078 : small && !hidden ? innerHeight * 0.143 : hidden ? 0 : 9,
    innerWidth,
    innerHeight,
  )
  cam.updateProjectionMatrix()
  dirty = true
}
function view(k) {
  if (driving && review.active) {
    if (k === 'Driver' || k === 'Chase' || dent) endReview()
    else review.leavePart()
  }
  if (selected) clearComponent()
  kview = k
  rearTestPanel()
  probePoint()
  if (driving || !elevations.includes(k)) $('measure').classList.remove('on')
  const drawing = $('measure').classList.contains('on')
  cam = drawing ? plan : perspective
  cam.zoom = 1
  c.object = cam
  c.enableRotate = !drawing
  c.minZoom = 0.35
  c.maxZoom = 25
  cam.up.set(0, 1, 0)
  cut.visible = k == 'F8D'
  $('cut').hidden = !cut.visible
  rig.visible = !cut.visible
  $('hint').innerText = cut.visible
    ? 'F8D · 68.5 mm bore × 72 mm stroke · Firing order 1–3–2 · 1/60 speed · Illustrative section'
    : driving
      ? 'W A S D to drive · C for camera · R to reset'
      : hint
  let [x, y, z, a = 0, b = 0.681, d = 0] = views[k]
  if (drawing) {
    if (k === 'Top') {
      cam.up.set(0, 0, -1)
      z = 0
    } else {
      y = b = 0.6
    }
    $('hint').textContent =
      'Orthographic  ·  Click two surfaces to measure  ·  Esc to clear  ·  Width excludes mirrors'
  }
  cam.position.set(x, y, z)
  c.target.set(a, b, d)
  c.update()
  size()
  c.enabled = !dent && (!driving || k == 'Orbit' || k == 'Sidecam' || k == 'Nose' || k == 'Wheelcam')
  if (!driving && k == 'Engine' && !state.Bonnet) controls.Bonnet.click()
  if (!driving && k != 'Engine' && state.Bonnet && state.auto) {
    controls.Bonnet.click()
    state.auto = false
  }
  if (!driving && k == 'Engine') state.auto = true
  env.sh.visible = !cut.visible
  env.mirror.visible = cam !== plan && !cut.visible && !driving && surface == 'Paint' && light != 'Night'
  if (cut.visible && surface != 'Paint') $('modes').firstChild.click()
}
const clay = new T.MeshStandardMaterial({ color: 0x989ea1, vertexColors: true, roughness: 0.77, side: 2 }),
  normal = new T.MeshNormalMaterial({ side: 2 }),
  depth = new T.ShaderMaterial({
    side: 2,
    uniforms: { center: { value: 5 } },
    vertexShader:
      'varying float v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader:
      'varying float v;uniform float center;void main(){gl_FragColor=vec4(vec3(clamp(.48+(center-v)*.27,0.,1.)),1.);}',
  })
const ghost = new T.MeshStandardMaterial({
  color: 0xc2e7ef,
  transparent: true,
  opacity: 0.095,
  roughness: 0.4,
  depthWrite: false,
})
const setSurvey = survey(rig, () => {
  dirty = true
})
let loose = false,
  picked = null,
  solo = false
function scatter(b, amount) {
  const geo = b.mesh.geometry,
    p = geo.attributes.position
  if (!amount && !b.saved) return
  if (!b.saved) b.saved = p.array.slice()
  if (!amount) {
    p.array.set(b.saved)
    b.saved = null
  } else {
    const v = new T.Vector3(),
      o = b.mesh.parent,
      inv = o.quaternion.clone().invert()
    for (const m of b.members) {
      m.box.getCenter(v).applyQuaternion(o.quaternion).add(o.position)
      v.y -= 661
      v.multiplyScalar(0.59 * amount)
      v.addScaledVector(m.box.getCenter(new T.Vector3()).sub(b.center), 0.24 * amount)
      v.applyQuaternion(inv)
      for (let j = m.first * 3, end = j + 3 * m.length; j < end; j += 3) {
        p.array[j] = b.saved[j] + v.x
        p.array[j + 1] = b.saved[j + 1] + v.y
        p.array[j + 2] = b.saved[j + 2] + v.z
      }
    }
  }
  p.needsUpdate = true
  geo.computeBoundingBox()
  geo.computeBoundingSphere()
  b.wire.geometry.boundingSphere = geo.boundingSphere
}
$('loose').onclick = () => {
  loose = !loose
  $('loose').classList.toggle('on', loose)
  arrange()
}

function unpick() {
  if (picked) {
    const b = picked.batch
    b.mesh.geometry.setDrawRange(0, Infinity)
    b.wire.geometry.setDrawRange(0, Infinity)
  }
  picked = null
  solo = false
  $('memberbox').hidden = true
}
$('single').onclick = () => {
  if (!picked) return
  solo = !solo
  const { batch: b, item: i } = picked
  b.mesh.geometry.setDrawRange(solo ? i.start : 0, solo ? i.count : Infinity)
  b.wire.geometry.setDrawRange(solo ? i.line : 0, solo ? i.lineCount : Infinity)
  $('single').textContent = solo ? 'Back to assembly' : 'Isolate part'
  arrange(false)
}
let surface = 'Paint'
function mode(k) {
  if (selected && k === 'Beams') $('views').firstChild.click()
  surface = k
  for (let { mesh, wire, m, unit } of meshes) {
    mesh.material = { Clay: clay, Normal: normal, Depth: depth, Grid: clay }[k] || m
    if (
      selected === 'xray' &&
      /^(shell|biw|wing|quarter|hood|frontDoor|rearDoor|hatch|interior|seats|roofTrim|nose|back|grille|head|tail)/.test(
        unit,
      )
    )
      mesh.material = ghost
    wire.visible = k == 'Grid'
  }
  clay.polygonOffset = k == 'Grid'
  clay.polygonOffsetFactor = 1
  clay.polygonOffsetUnits = 1
  if (k != 'Paint' && cut.visible) $('views').firstChild.click()
  env.mirror.visible = cam !== plan && !cut.visible && !driving && light != 'Night' && k == 'Paint'
  if (selected) {
    env.mirror.visible = false
    env.sh.visible = false
    env.floor.visible = false
  }
  car.visible = !showBeams && k != 'Beams'
  beams.visible = !car.visible
  if (beams.visible) beams.update(v.cage)
  document.body.dataset.light = driving ? 'Yard' : beams.visible ? 'Beams' : light
  dirty = true
}
function clearComponent() {
  unpick()
  setSurvey(false)
  loose = false
  $('loose').classList.remove('on')
  for (let b of meshes) scatter(b, 0)
  if (selected === 'xray') {
    selected = ''
    mode(surface)
  }
  selected = $('component').value = ''
  $('explode-controls').hidden = true
  $('access').hidden = false
  $('travel').value = 0
  v.compressions.fill(0)
  for (const b of meshes) {
    b.mesh.position.set(0, 0, 0)
    b.mesh.visible = b.tag !== 'rub' || $('strips').classList.contains('on')
  }
  c.maxPolarAngle = Math.PI * 0.548
  env.floor.visible = !driving
}
function typeOfUnit() {
  return selected.replace(/[LR]$/, '')
}
function arrange(resetAngle = false) {
  if (!selected) return
  const type = typeOfUnit(),
    side = selected.endsWith('R') ? -1 : 1
  const [title, direction, axis] = catalog[type]
  const frac = +$('spread').value / 100
  $('gap').value = Math.round(100 * frac) + '%'
  const box = new T.Box3(),
    points = []
  for (const b of meshes) {
    const m = b.mesh
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
    if (!b.center) b.center = m.geometry.boundingBox.getCenter(new T.Vector3())
    scatter(b, selected === 'assembly' && loose && !solo ? frac : 0)
    m.visible =
      (!solo || picked?.batch === b) &&
      matches(selected, b) &&
      (b.tag !== 'rub' || $('strips').classList.contains('on'))
    if (!m.visible) continue
    if (selected.startsWith('fig')) {
      const [id, x, y, z] = b.fig
      const exposed = id === Number(selected.slice(3))
      m.position.set(x, y, z).multiplyScalar(exposed ? frac : 0)
    } else if (selected === 'assembly') m.position.set(...explosion(b)).multiplyScalar(frac)
    else if (selected === 'transmission')
      m.position.set(0, b.layer === 2 ? 215 * frac : 0, (b.layer === 2 ? 2.7 : b.layer) * 245 * frac)
    else if (selected === 'power') m.position.z = b.unit === 'transmission' ? frac * (350 + b.layer * 130) : 0
    else if (axis) m.position.set(axis[0], axis[1], side * axis[2]).multiplyScalar(frac * b.layer)
    else m.position.set(0, 0, 0)
    m.updateWorldMatrix(true, false)
    const g = m.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    const { min, max } = solo ? picked.item.box : g.boundingBox
    for (let x of [min.x, max.x])
      for (let y of [min.y, max.y])
        for (let z of [min.z, max.z]) {
          const p = new T.Vector3(x, y, z).applyMatrix4(m.matrixWorld)
          points.push(p)
          box.expandByPoint(p)
        }
  }
  if (box.isEmpty()) throw Error('Empty assembly ' + selected)
  const dir = resetAngle
    ? new T.Vector3(direction[0], direction[1], direction[2] * side).normalize()
    : cam.position.clone().sub(c.target).normalize()
  const right = new T.Vector3().crossVectors(cam.up, dir).normalize(),
    up = dir.clone().cross(right)
  const yScale =
    Math.tan((cam.fov * Math.PI) / 360) *
    (innerWidth <= 800 && !document.body.classList.contains('hide') ? 0.49 : 0.755)
  const xScale = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * (innerWidth <= 800 ? 0.86 : 0.65)
  box.getCenter(c.target)
  let distance = 0.125
  for (const p of points) {
    const v = p.sub(c.target)
    distance = Math.max(
      distance,
      v.dot(dir) + Math.max(Math.abs(v.dot(right)) / xScale, Math.abs(v.dot(up)) / yScale),
    )
  }
  cam.position.copy(c.target).addScaledVector(dir, distance)
  c.update()
  dirty = true
}
for (const [key, [name]] of Object.entries(catalog)) {
  if (paired.test(key))
    for (const side of ['L', 'R']) $('component').add(new Option(name + ' · ' + side, key + side))
  else $('component').add(new Option(name, key))
}
$('component').onchange = () => {
  const key = $('component').value
  if (surface === 'Beams') $('modes').firstChild.click()
  $('views').firstChild.click()
  if (!key) return
  selected = $('component').value = key
  rearTestPanel()
  for (const k in controls) {
    controls[k].classList.remove('on')
    state[k] = false
    J[k].rotation.set(0, 0, 0)
  }
  poseLids()
  $('windows').classList.remove('on')
  $('windows').textContent = 'Front windows ↓'
  windowDrop = 0.01
  windows(1)
  $('steer').value = 0
  $('steer').oninput()
  runningGear(v, 0)
  $('access').hidden = true
  $('explode-controls').hidden = false
  setSurvey(key === 'biw')
  $('loose').hidden = key !== 'assembly'
  const travel = key === 'suspension' || key.endsWith('Axle')
  $('travel-wrap').hidden = !travel
  $('travel').value = 0
  $('stroke').value = '0 mm'
  $('spread').value = key === 'assembly' ? 76 : key.startsWith('fig') ? 65 : 0
  $('space-wrap').hidden = key !== 'assembly' && !catalog[typeOfUnit()][2]
  $('info').innerText = key.startsWith('fig')
    ? 'Figure study · Drag separation to reassemble. Click a part to isolate it.'
    : key === 'biw'
      ? 'Stamped shell · Select a part to isolate it.'
      : key === 'transmission'
        ? 'Separate the case and gear envelopes. Tooth counts are unknown.'
        : key === 'power'
          ? 'Crank → clutch → gear shafts → differential → front hubs.'
          : travel
            ? 'Move the hubs to inspect spring and damper travel.'
            : key === 'structure'
              ? 'Bumper beams, crush boxes, rails and sill connections. Illustrative layout.'
              : key === 'battery'
                ? 'Adapted from Car Battery by vinish.dev, CC BY 4.0.'
                : 'Click a part to identify it. Double-click to zoom.'
  $('views').firstChild.classList.remove('on')
  c.maxPolarAngle = Math.PI
  mode(surface)
  arrange(true)
}
$('spread').oninput = () => arrange()
$('restore').onclick = () => $('views').firstChild.click()
$('refit').onclick = () => arrange(true)
$('travel').oninput = () => {
  const value = +$('travel').value
  $('stroke').value = value + ' mm'
  v.compressions.fill(value / 1000)
  dirty = true
}
function buttons(id, choices, fn, radio = true) {
  for (let [i, k] of choices.entries()) {
    let b = document.createElement('button')
    b.textContent = k
    $(id).append(b)
    if (!i && radio) b.className = 'on'
    if (id == 'parts') controls[k] = b
    b.onclick = () => {
      if (radio) for (let a of $(id).children) a.className = ''
      b.classList.toggle('on')
      fn(k, b.classList.contains('on'))
      dirty = true
    }
  }
}
buttons('views', Object.keys(views).slice(0, 11), view)
$('measure').onclick = () => {
  $('measure').classList.toggle('on')
  if (!elevations.includes(kview)) $('views').children[1].click()
  else view(kview)
}
buttons('modes', ['Paint', 'Grid', 'Clay', 'Depth', 'Normal', 'Beams'], mode)
buttons(
  'parts',
  ['Front L', 'Front R', 'Rear L', 'Rear R', 'Bonnet', 'Tailgate'],
  (k, on) => {
    if (cut.visible) $('views').firstChild.click()
    if (cam === plan) probePoint()
    state[k] = on
    if (k == 'Bonnet') state.auto = false
  },
  false,
)
controls['Fuel flap'] = $('fuelFlap')
$('fuelFlap').onclick = () => {
  if (cut.visible) $('views').firstChild.click()
  if (cam === plan) probePoint()
  state['Fuel flap'] = $('fuelFlap').classList.toggle('on')
}
buttons('light', ['Softbox', 'Sunset', 'Night'], (k) => {
  light = k
  env.set(k, false)
  mode(surface)
})
buttons('cameras', ['Chase', 'Orbit', 'Driver', 'Sidecam', 'Wheelcam', 'Nose'], view)
for (let [name, color] of Object.entries({
  'Superior white': '#e5e6df',
  'Icy blue': '#89adc4',
  'Bright red': '#aa161c',
  'Silky silver': '#939ca4',
  'Crystal gold': '#bfaa89',
})) {
  let b = document.createElement('button')
  $('paint').append(b)
  b.style.background = color
  b.title = name
  b.ariaLabel = name
  b.onclick = () => {
    paint.color.set(color)
    $('color').value = color
    for (let a of $('paint').children) a.classList.toggle('on', b == a)
  }
}
let custom = document.createElement('input')
custom.type = 'color'
custom.id = 'color'
custom.title = 'Custom paint'
$('paint').append(custom)
custom.oninput = () => {
  paint.color.set(custom.value)
  for (let b of $('paint').children) b.className = ''
}
$('finish').onclick = (e) => {
  const matte = e.target.classList.toggle('on')
  paint.roughness = matte ? 0.845 : 0.19
  paint.clearcoat = matte ? 0.04 : 0.68
  paint.clearcoatRoughness = matte ? 0.75 : 0.139
}
$('lamps').onclick = (e) => {
  let on = e.target.classList.toggle('on')
  lamp.emissive.setHex(on ? 0xffedbe : 0)
  optical.emissive.copy(lamp.emissive).multiplyScalar(2.4)
}
// Each optical chamber is a separate mesh and material. Light only the
// selected reflectors, both on the car and in the separated parts view.
const rearSwitches = [...$('rearTests').querySelectorAll('button')]
const rearOptics = new Map(meshes.filter(b => b.unit.startsWith('tail'))
  .map(b => [b.originalMaterial.name, b.originalMaterial]))
let flashEpoch = 0, lastFlash = false
function rearTestPanel() {
  $('rearTests').hidden = !(selected ? /^tail[LR]$/.test(selected)
    : kview === 'Rear' || kview === 'Quarter')
  if ($('rearTests').hidden) for (const b of rearSwitches) {
    b.classList.remove('on')
    b.setAttribute('aria-pressed','false')
  }
}
for (const b of rearSwitches) b.onclick = () => {
  const on = b.classList.toggle('on')
  b.setAttribute('aria-pressed',String(on))
  if (b.id === 'turnTest' && on) flashEpoch = performance.now()
  dirty = true
}
const testing = id => $(id).classList.contains('on')
function tailLighting(braking, reversing, blink) {
  signal.emissive.setHex(braking ? 0xff0702 : lamp.emissive.getHex() ? 0x9b0205 : 0)
    .multiplyScalar(braking ? 2.45 : 1.25)
  rearOptics.get('Turn reflector').emissive.setHex(blink ? 0xff5701 : 0).multiplyScalar(2.74)
  rearOptics.get('Reversing parabola').emissive.setHex(reversing ? 0xffe7bf : 0).multiplyScalar(2.5)
}
let windowDrop = 0
$('windows').onclick = (e) => {
  let lower = e.target.classList.toggle('on')
  e.target.innerText = lower ? 'Front windows ↑' : 'Front windows ↓'
}
function windows(elapsed) {
  let target = $('windows').classList.contains('on') ? 1 : 0
  if (windowDrop == target) return
  dirty = true
  windowDrop += Math.sign(target - windowDrop) * Math.min(Math.abs(target - windowDrop), elapsed * 1.1)
  for (let { mesh, tag, base } of meshes)
    if (tag == 'window' && mesh.parent.name.startsWith('Front')) {
      let g = mesh.geometry,
        p = g.attributes.position.array,
        sign = mesh.parent.position.z > 0 ? 1 : -1
      for (let j = 0; j < p.length; j += 3) {
        let drop = Math.min(402 * windowDrop, base[j + 1] - 113)
        p[j + 1] = base[j + 1] - drop
        p[j + 2] =
          base[j + 2] + sign * (drop * (0.29 + 0.000245 * (base[j + 1] - 300)) - 0.000133 * drop * drop)
      }
      mesh.visible = windowDrop < 1
      g.attributes.position.needsUpdate = true
      g.boundingSphere = null
    }
}
$('save').onclick = async () => {
  let b = $('save'),
    was = paused
  pause(true)
  b.disabled = true
  b.innerText = 'Saving…'
  try {
    let root = new T.Group()
    root.userData.credit =
      'Car Battery by vinish.dev, CC BY 4.0. https://vinish.dev/free-3d-models/car-parts https://creativecommons.org/licenses/by/4.0/ Resized, recoloured and fitted.'
    rig.updateMatrixWorld(true)
    for (let { mesh, m } of meshes.concat(effects.extras))
      if (mesh.visible) {
        // Keep the GPU-only binding out of glTF, without copying vertex data.
        let geometry = mesh.geometry
        if (geometry.attributes.impactBind) {
          const g = new T.BufferGeometry()
          g.setIndex(geometry.index)
          for (const [key, attr] of Object.entries(geometry.attributes))
            if (key !== 'impactBind') g.setAttribute(key, attr)
          geometry = g
        }
        let o = new T.Mesh(geometry, m)
        o.name = mesh.parent.name + ' ' + mesh.name + ' ' + m.name
        if (mesh.parent.userData.link) o.geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
        else mesh.matrixWorld.decompose(o.position, o.quaternion, o.scale)
        root.add(o)
      }
    let data = await new GLTFExporter().parseAsync(root, { binary: true })
    let a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }))
    a.download = '800-' + v.course + '-' + Math.round(v.impact) + 'kmh.glb'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  } finally {
    b.disabled = false
    b.innerText = 'Save deformed GLB'
    if (!was) pause(false)
  }
}
$('strips').onclick = (e) => {
  let on = e.target.classList.toggle('on')
  for (let b of meshes) if (b.tag == 'rub') b.mesh.visible = on && matches(selected, b)
}
$('steer').oninput = () => ($('deg').textContent = $('steer').value + '°')
$('hide').onclick = () => {
  $('hide').textContent = document.body.classList.toggle('hide') ? 'Show UI' : 'Hide UI'
  size()
}
function ray(e) {
  if (driving) deform(v.cage, false, true)
  cam.updateMatrixWorld(true)
  rig.updateMatrixWorld(true)
  let test = new T.Raycaster()
  test.setFromCamera({ x: (2 * e.clientX) / innerWidth - 1, y: 1 - (2 * e.clientY) / innerHeight }, cam)
  return test.intersectObjects(
    meshes.filter((b) => b.mesh.visible && b.mesh.layers.test(cam.layers)).map((b) => b.mesh),
    false,
  )[0]
}
const press = new T.Vector2()
r.domElement.addEventListener('pointerdown', (e) => press.set(e.clientX, e.clientY))
r.domElement.addEventListener('click', (e) => {
  if (review.active && e.detail === 1 && !dent) {
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 5 || !rig.visible) return
    review.pick(ray(e)?.object)
    return
  }
  if (selected && !solo && car.visible && e.detail === 1) {
    const h = ray(e),
      b = h && meshes.find((b) => b.mesh === h.object)
    const item = b?.members.find((i) => h.faceIndex * 3 >= i.start && h.faceIndex * 3 < i.start + i.count)
    if (item) {
      picked = { batch: b, item }
      $('memberbox').hidden = false
      $('single').textContent = 'Isolate part'
      $('info').textContent = item.label
    }
  }
  if (cam === plan && car.visible && e.detail === 1) {
    probePoint(ray(e))
    dirty = true
  }
})
r.domElement.ondblclick = (e) => {
  if (!c.enabled || !car.visible) return
  let hit = ray(e)
  if (hit) {
    if (cam === plan) cam.position.add(hit.point.clone().sub(c.target))
    c.target.copy(hit.point)
    if (cam === plan) {
      cam.zoom *= 1.9
      cam.updateProjectionMatrix()
    } else cam.position.lerp(c.target, 0.64)
    c.update()
  }
}
function setDent(on) {
  dent = on
  $('dent').classList.toggle('on', on)
  c.enabled =
    !on && (!driving || kview == 'Orbit' || kview == 'Sidecam' || kview == 'Nose' || kview == 'Wheelcam')
  r.domElement.style.cursor = on ? 'crosshair' : ''
  $('hint').innerText = driving
    ? on
      ? 'Click the body to apply an inward impulse   ·   Push panel again to orbit'
      : 'W A S D to drive   ·   Space to brake   ·   P to pause   ·   C for camera   ·   R to reset'
    : hint
}
$('dent').onclick = () => {
  if (review.active) endReview()
  if (!dent) {
    if (showBeams) $('beams').click()
    $('cameras').children[1].click()
  }
  setDent(!dent)
}
r.domElement.addEventListener('pointerdown', (e) => {
  if (!dent) return
  let hit = ray(e)
  if (!hit) return
  let p = rig.worldToLocal(hit.point.clone()),
    dir = hit.point.clone().sub(cam.position)
  dir.y = 0
  dir.normalize()
  if (effects.push(v, p, hit.object)) {
    dirty = true
    return
  }
  v.cage.hit(p.x, p.y, p.z, dir.x, dir.z, 11.5)
  if (paused) {
    for (let j = 0; j < 300; j++) v.cage.step(dt)
    deform(v.cage, false, true)
  }
  dirty = true
})
function pause(on) {
  if (on) {
    deform(v.cage, false, true)
    for (const crack of effects.extras) crack.follow()
  }
  paused = on
  if (!on) {
    endReview()
    setDent(false)
    env.obstacles.visible = true
    $('inspect').classList.remove('on')
  }
  if (driving && !on)
    $('hint').innerText =
      'W A S D to drive   ·   Space to brake   ·   P to pause   ·   C for camera   ·   R to reset'
  $('pause').classList.toggle('on', on)
  $('pause').textContent = paused ? 'Resume' : 'Pause'
  dirty = true
}
function endReview(keepHidden = false) {
  review.close()
  env.obstacles.visible = !keepHidden
  $('inspect').classList.remove('on')
  dirty = true
}
$('inspect').onclick = () => (review.active ? endReview() : inspectImpact(false))
$('checkParts').onclick = () => inspectImpact(true)
$('resumeDrive').onclick = () => pause(false)
function inspectImpact(pullFirst) {
  if (showBeams) $('beams').click()
  if (frameOnly) chassisView(false)
  pause(true)
  setDent(false)
  $('cameras').children[1].click()
  if (v.course === 'Mirror') {
    cam.position.set(0.64, 1.27, 2.11)
    c.target.set(-0.53, 0.94, 0.54)
    c.update()
  }
  if (v.course == 'Offset') {
    cam.position.z *= -1
    c.update()
  }
  env.obstacles.visible = false
  review.open(v, pullFirst)
  $('inspect').classList.add('on')
  $('hint').innerText = 'Paused with obstacles hidden   ·   Drag to examine the damage   ·   Resume to drive'
}
$('pause').onclick = () => pause(!paused)
$('slow').onclick = () => {
  slow = !slow
  $('slow').classList.toggle('on', slow)
}
function chassisView(keep) {
  frameOnly = keep
  $('rails').classList.toggle('on', keep)
  for (const b of meshes) {
    const seen = !keep || matches('structure', b) || matches('suspension', b) || b.unit.includes('Wheel')
    b.mesh.traverse((child) => child.layers.set(seen ? 0 : 2))
  }
  dirty = true
}
$('rails').onclick = () => {
  if (review.active) endReview(true)
  if (showBeams) $('beams').click()
  chassisView(!frameOnly)
}
$('beams').onclick = () => {
  if (review.active) endReview(true)
  if (frameOnly) chassisView(false)
  showBeams = !showBeams
  if (showBeams) setDent(false)
  $('beams').classList.toggle('on', showBeams)
  mode('Paint')
}
$('launch').oninput = () => ($('launchval').textContent = $('launch').value + ' km/h')
$('grip').oninput = () => ($('gripval').textContent = $('grip').value + '%')
function respawn(speed = 0) {
  endReview()
  keys.clear()
  acc = 0
  effects.reset()
  setHumpScale(+$('scale').value / 100)
  v = new Vehicle($('course').value, speed)
  deform(v.cage, true)
  rig.rotation.set(0, 0, 0)
  rig.position.y = 0
  env.init(v)
  env.sh.position.y = 0
  pause(false)
  if (driving) env.follow(v)
  mode(surface)
  dirty = true
}
$('course').onchange = () => {
  let k = $('course').value
  $('hump').hidden = k != 'Bumps'
  $('launch').value = k == 'Bumps' ? 35 : k == 'Mirror' ? 45 : k == 'Course' ? 0 : 50
  $('launch').oninput()
  respawn()
}
$('scale').oninput = () => ($('scaleval').textContent = $('scale').value + '%')
$('scale').onchange = () => respawn()
$('go').onclick = () => {
  setDent(false)
  respawn(+$('launch').value)
}
$('repair').onclick = () => {
  endReview()
  effects.reset()
  v.repair()
  deform(v.cage, true)
  dirty = true
}
function switchMode(on) {
  endReview()
  if (selected) clearComponent()
  chassisView(false)
  driving = on
  showBeams = false
  $('beams').className = ''
  document.body.classList.toggle('driving', on)
  $('showroom').classList.toggle('on', !on)
  $('track').classList.toggle('on', on)
  setDent(false)
  for (let k in controls) {
    state[k] = false
    controls[k].className = ''
    J[k].rotation.set(0, 0, 0)
  }
  if ($('windows').classList.contains('on')) $('windows').click()
  windowDrop = 0.01
  windows(1)
  $('steer').value = 0
  $('steer').oninput()
  env.set(light, on)
  $('modes').firstChild.click()
  respawn()
  $(on ? 'cameras' : 'views').firstChild.click()
}
$('track').onclick = () => switchMode(true)
$('showroom').onclick = () => switchMode(false)
$('reset').onclick = () => {
  if (driving) {
    setDent(false)
    respawn()
    return
  }
  for (let b of document.querySelectorAll('#finish.on,#lamps.on,#strips.on')) b.click()
  $('light').firstChild.click()
  $('paint').firstChild.click()
  switchMode(false)
}
for (let b of $('pad').children) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    keys.add(b.dataset.key)
    b.classList.add('on')
  }
  b.onlostpointercapture = () => {
    keys.delete(b.dataset.key)
    b.classList.remove('on')
  }
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    if (review.active) review.leavePart()
    probePoint()
    dirty = true
  }
  if (e.code == 'KeyH' && !e.repeat) $('hide').click()
  if (!driving) return
  if (review.active && e.target.matches('select,input,button') && /^(Arrow|Space)/.test(e.code)) return
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
  keys.add(e.code)
  if (e.repeat) return
  if (e.code == 'KeyP') pause(!paused)
  if (e.code == 'KeyR') $('reset').click()
  if (e.code == 'KeyC') {
    let a = [...$('cameras').children]
    a[(a.findIndex((b) => b.className == 'on') + 1) % a.length].click()
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  keys.clear()
  if (driving && Math.abs(v.u) > 0.05) pause(true)
})
const audio = createAudio($('sound'))
const effects = createDamage(env, meshes, audio.breakGlass)
const review = impactInspector({
  scene: sc,
  rig,
  env,
  meshes,
  controls: c,
  effects,
  redraw: () => {
    dirty = true
  },
})
function telemetry() {
  $('suspension').hidden = v.course !== 'Bumps'
  $('peaks').textContent = Math.round(v.travelPeak * 1000) + ' mm  /  ' + v.peakG.toFixed(2) + ' g'
  for (let i = 0; i < 4; i++) {
    let travel = Math.round(v.compressions[i] * 1000)
    let row = $('wheel' + i)
    row.querySelector('output').textContent =
      v.loads[i] <= 1 && v.clock > 0.06 ? 'Lift' : (travel > 0 ? '+' : '') + travel
    row.querySelector('i').style.transform = 'translateX(' + T.MathUtils.clamp(travel * 0.35, -44, 44) + 'px)'
  }
  let notes = effects.notes.slice()
  for (let i = 0; i < 4; i++)
    if (v.wheelDamage[i] > 0.18) notes.push(['FL', 'FR', 'RL', 'RR'][i] + ' suspension')
  if (v.fault >= 1) notes.push('Engine stalled')
  else if (v.fault > 0.12) notes.push('Power reduced')
  if (!notes.length && v.cage.damage > 0.001) notes.push('Body deformation')
  $('failure').hidden = !notes.length
  $('damage').textContent = notes.join('  ·  ')
}
$('cycle').onclick = (e) => {
  e.target.textContent = e.target.classList.toggle('on') ? 'Cycle' : 'Start'
}
$('rev').oninput = () => ($('revval').textContent = $('rev').value + ' rpm')
function frame(t) {
  requestAnimationFrame(frame)
  let elapsed = Math.min(0.1, (t - last) / 1000)
  last = t
  showcase(elapsed)
  let cycling = cut.visible && $('cycle').className == 'on'
  const flash = !driving && testing('turnTest') && (t-flashEpoch+720)%720 < 360
  if (flash !== lastFlash) {
    lastFlash = flash
    dirty = true
  }
  if (cycling) cut.update(elapsed, +$('rev').value)
  if (!cycling && !dirty && (!driving || paused)) return
  dirty = false
  if (driving) {
    let held = (a, b) => keys.has(a) || keys.has(b)
    let control = {
      up: held('KeyW', 'ArrowUp'),
      down: held('KeyS', 'ArrowDown'),
      turn: +held('KeyA', 'ArrowLeft') - held('KeyD', 'ArrowRight'),
      hand: keys.has('Space'),
    }
    v.road = +$('grip').value / 100
    if (!paused) {
      acc += elapsed * (slow ? 0.25 : 1)
      while (acc >= dt) {
        v.step(control)
        acc -= dt
      }
    }
    env.follow(v)
    rig.position.y = v.heave
    rig.rotation.set(-v.roll, 0, -v.pitch)
    deform(v.cage, false, paused)
    effects.update(v)
    if (frameOnly) chassisView(true)
    telemetry()
    if (beams.visible) beams.update(v.cage)
    tailLighting(v.braking || control.hand, v.gear < 0, false)
    $('speed').textContent = Math.round(Math.abs(v.u) * 3.6)
    $('gear').textContent = v.gear < 0 ? 'R' : v.gear
    $('rpm').textContent = Math.round(v.rpm)
    $('time').textContent = v.clock.toFixed(1)
    $('impact').textContent = v.impact ? v.impact.toFixed(1) + ' km/h' : '—'
    $('def').textContent = Math.round(v.cage.damage * 1000) + ' mm'
    if (kview == 'Driver') {
      rig.updateMatrix()
      cam.position.set(0.187, 1.125, -0.329).applyMatrix4(rig.matrix)
      cam.lookAt(new T.Vector3(-1.25, 0.957, -0.329).applyMatrix4(rig.matrix))
    }
  } else {
    windows(elapsed)
    tailLighting(testing('stopTest'), testing('backTest'), flash)
    for (let k in controls) {
      let axis = k == 'Bonnet' || k == 'Tailgate' ? 'z' : 'y',
        target = state[k]
          ? k == 'Bonnet'
            ? -1.12
            : k == 'Tailgate'
              ? 1.51
              : k === 'Fuel flap'
                ? -1.23
                : k.endsWith('L')
                  ? -1.06
                  : 1.06
          : 0,
        o = J[k].rotation
      if (Math.abs(target - o[axis]) > 0.002) {
        dirty = true
        o[axis] += (target - o[axis]) * (1 - Math.exp(-elapsed * 10))
      } else o[axis] = target
    }
  }
  audio.update(v, {
    active: driving && !paused,
    throttle: keys.has('KeyW') || keys.has('ArrowUp'),
    hand: keys.has('Space'),
    inside: kview === 'Driver',
    slow,
  })
  poseLids()
  runningGear(v, driving ? v.steer : (+$('steer').value * Math.PI) / 180)
  depth.uniforms.center.value = cam.position.distanceTo(c.target)
  mirrors(driving && kview === 'Driver' && !showBeams, v.clock)
  dimensions(cam, kview)
  // Recover depth precision between adjacent flanges at showroom
  // distance while retaining the original near plane in the cabin.
  if (cam === perspective) {
    const near = driving || selected ? 0.009 :
      T.MathUtils.clamp((cam.position.length()-2.58)*0.12,0.009,0.185)
    if (cam.near !== near) {
      cam.near = near
      cam.updateProjectionMatrix()
    }
  }
  r.render(sc, cam)
  if (!window.ready) $('load').hidden = true
  window.ready = true
}
c.addEventListener('change', () => (dirty = true))
for (let name of ['resize', 'input', 'click', 'pointerup'])
  window.addEventListener(name, () => (dirty = true))
window.onresize = size
$('paint').firstChild.click()
$('strips').click()
switchMode(false)
if (location.hash === '#impact') $('track').click()
if (location.hash === '#rear')
  document.getElementById('views').children[Object.keys(views).indexOf('Rear')].click()
const showcase = mountShowcase({ c, size, draw: () => (dirty = true) })
window.lab = {
  get vehicle() {
    return v
  },
  get stats() {
    return r.info.render
  },
  get cam() {
    return cam
  },
  effects,
  meshes,
  controls: c,
  get selected() {
    return selected
  },
  keys,
  rig,
}
requestAnimationFrame(frame)