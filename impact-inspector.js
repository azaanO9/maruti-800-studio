import * as T from 'three'
import { catalog } from './parts.js'

const $ = (id) => document.getElementById(id)
const names = {
  wind: 'Windscreen',
  mirror: 'Door mirror',
  shell: 'Body shell',
  biw: 'Inner panels',
  cast: 'Engine block',
  mounts: 'Engine mounts',
  aux: 'Accessories',
  rack: 'Steering rack',
  seats: 'Seats',
  interior: 'Cabin trim',
  roofTrim: 'Roof trim',
  internals: 'Engine internals',
}

function keyOf(b) {
  if (b.part === 'wind' || /^mirror[LR]$/.test(b.part)) return b.part
  return b.unit
}
function label(key) {
  const type = key.replace(/[LR]$/, '')
  const title = names[type] || catalog[type]?.[0] || type
  return title + (type === key ? '' : key.endsWith('R') ? ' · Right' : ' · Left')
}
function travelSquared(b) {
  if (!b.weights) return 0
  const p = b.mesh.geometry.attributes.position.array,
    r = b.base
  let peak = 0
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] - r[i],
      y = p[i + 1] - r[i + 1],
      z = p[i + 2] - r[i + 2]
    peak = Math.max(peak, x * x + y * y + z * z)
  }
  return peak
}

export function impactInspector({ scene, rig, env, meshes, controls, effects, redraw }) {
  const panel = $('damageReview'),
    select = $('damagedPart'),
    slide = $('pullDistance')
  const holder = new T.Group(),
    offset = new T.Vector3()
  scene.add(holder)
  const groups = new Map(),
    byMesh = new Map()
  for (const b of meshes) {
    const key = keyOf(b)
    if (!groups.has(key)) groups.set(key, { key, title: label(key), items: [] })
    const group = groups.get(key)
    group.items.push(b)
    byMesh.set(b.mesh, group)
  }
  let chosen = null,
    solo = false,
    original = false,
    saved,
    available = []
  const temporary = []
  function restore() {
    if (!chosen) return
    holder.clear()
    for (const g of temporary) g.dispose()
    temporary.length = 0
    for (const b of chosen.items) b.mesh.traverse((child) => child.layers.set(0))
    const debris = effects.detached.get(chosen.key)
    if (debris) debris.visible = true
    rig.visible = env.land.visible = env.sh.visible = true
    scene.background = saved.background
    controls.maxPolarAngle = saved.polar
  }
  function leavePart() {
    if (!chosen) return
    restore()
    controls.object.position.copy(saved.eye)
    controls.target.copy(saved.target)
    controls.update()
    chosen = null
    select.value = ''
    $('partReview').hidden = true
    $('reviewHelp').textContent = 'Select a part or click it on the car.'
    redraw()
  }
  function close() {
    leavePart()
    panel.hidden = true
    document.body.classList.remove('reviewing')
  }
  function open(v, pullFirst = false) {
    leavePart()
    rig.updateMatrixWorld(true)
    available = []
    for (const group of groups.values()) {
      const { key, items } = group
      let max = 0,
        broken = ''
      for (const b of items) {
        max = Math.max(max, travelSquared(b))
        if (effects.failed.has(b.part)) {
          if (b.part.startsWith('mirror')) broken = 'Detached'
          else if (b.part.startsWith('lens') || b.part.startsWith('tail'))
            broken = b.mesh.geometry.index === b.originalIndex ? 'Cracked lens' : 'Shattered lens'
          else broken = 'Cracked glass'
        }
      }
      const i = ['frontWheelL', 'frontWheelR', 'rearWheelL', 'rearWheelR'].indexOf(key)
      if (i >= 0 && v.wheelDamage[i] > 0.18) broken = 'Suspension shifted'
      if (key === 'motor' && v.fault > 0.12) broken = v.fault >= 1 ? 'Engine stalled' : 'Power reduced'
      group.peak = Math.sqrt(max)
      group.fault = broken
      if (broken || group.peak >= 2) available.push(group)
    }
    available.sort((a, b) => Number(!!b.fault) - Number(!!a.fault) || b.peak - a.peak)
    select.replaceChildren(new Option('Whole vehicle', ''))
    for (const g of available) select.add(new Option(g.title, g.key))
    $('reviewCount').textContent = available.length
    select.disabled = !available.length
    $('reviewHelp').textContent = available.length
      ? 'Select a part or click it on the car.'
      : 'No broken parts or mesh shifts of 2 mm or more.'
    panel.hidden = false
    document.body.classList.add('reviewing')
    $('drivepanel').scrollTop = 0
    if (pullFirst && available.length) choose(available[0])
    redraw()
  }
  function pull() {
    const amount = Number(slide.value)
    holder.position.copy(offset).multiplyScalar(amount / 1000)
    $('pullValue').textContent = amount + ' mm'
    redraw()
  }
  function draw(fit) {
    if (!chosen) return
    restore()
    rig.updateMatrixWorld(true)
    const box = new T.Box3()
    holder.position.set(0, 0, 0)
    holder.updateMatrixWorld(true)
    const debris = effects.detached.get(chosen.key)
    if (debris) debris.visible = false
    for (const b of chosen.items) {
      const m = b.mesh
      m.traverse((child) => child.layers.set(2))
      if (
        !m.visible &&
        !(debris && b.name !== 'Mirror glass') &&
        !(original && (debris || /^Diffuser/.test(b.name)))
      )
        continue
      // Copies are display-only. Original mesh transforms and fractured
      // indices stay with the simulation and its GLB exporter.
      let geometry = m.geometry
      if (original && b.weights) {
        geometry = new T.BufferGeometry()
        geometry.setAttribute('position', new T.BufferAttribute(b.base, 3))
        geometry.setAttribute('normal', new T.BufferAttribute(b.norm, 3))
        geometry.setAttribute('color', m.geometry.attributes.color.clone())
        geometry.setIndex(b.originalIndex.clone())
        temporary.push(geometry)
      }
      const o = new T.Mesh(geometry, original ? b.originalMaterial : b.m)
      o.matrixAutoUpdate = false
      o.matrix.copy(m.matrixWorld)
      o.renderOrder = m.renderOrder
      o.castShadow = m.castShadow
      o.receiveShadow = true
      if (!original)
        for (const a of effects.extras)
          if (a.mesh.parent === m) {
            const crack = a.mesh.clone(false)
            crack.layers.set(0)
            o.add(crack)
          }
      holder.add(o)
      box.expandByObject(o)
    }
    if (box.isEmpty()) {
      leavePart()
      return
    }
    rig.visible = env.land.visible = env.sh.visible = !solo
    if (solo) scene.background = new T.Color(0x374044)
    controls.maxPolarAngle = solo ? Math.PI : saved.polar
    $('isolateDamage').classList.toggle('on', solo)
    $('isolateDamage').textContent = solo ? 'Show car' : 'Isolate'
    $('compareDamage').classList.toggle('on', original)
    $('compareDamage').textContent = original ? 'Show damage' : 'Show original'
    $('compareDamage').hidden = !chosen.items.some((b) => b.weights)
    $('partState').textContent = original ? 'Original mesh' : chosen.fault || 'Deformed'
    $('shiftValue').textContent = chosen.peak >= 0.5 ? Math.round(chosen.peak) + ' mm' : '—'
    const center = box.getCenter(new T.Vector3())
    const key = chosen.key
    if (/^(head|nose|grille|motor|cooling|wind)/.test(key)) offset.set(-1, 0.25, 0)
    else if (/^(tail|hatch|back)/.test(key)) offset.set(1, 0.22, 0)
    else if (/[LR]$/.test(key)) offset.set(0, 0.15, key.endsWith('R') ? -1 : 1)
    else offset.set(0, 1, 0)
    offset.normalize()
    pull()
    if (fit) {
      const camera = controls.object
      const target = center.clone().add(holder.position)
      if (!solo) target.lerp(center, 0.28)
      let side = key.endsWith('R') ? -1 : 1
      const dir = new T.Vector3(center.x > 0.38 ? 1 : -1, 0.46, side * 0.85)
      if (/^(head|tail|wind|hatch)/.test(key)) dir.z *= 0.48
      if (/(Door|mirror|Wheel|wing|quarter)/.test(key)) dir.x *= 0.44
      if (key.startsWith('mirror')) dir.x = 0.95
      if (key === 'hood') dir.y = 1.15
      const radius = box.getSize(new T.Vector3()).length() * 0.5
      const halfFov = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect))
      const range = Math.max(0.35, (radius * 1.22 + (solo ? 0 : 0.37)) / Math.sin(halfFov))
      camera.position.copy(target).addScaledVector(dir.normalize(), range)
      controls.target.copy(target)
      controls.update()
    }
    redraw()
  }
  function choose(group) {
    leavePart()
    if (!group) return
    chosen = group
    $('reviewHelp').textContent = 'Drag to orbit · Scroll to zoom'
    saved = {
      background: scene.background,
      eye: controls.object.position.clone(),
      target: controls.target.clone(),
      polar: controls.maxPolarAngle,
    }
    solo = original = false
    slide.value = 450
    select.value = group.key
    $('partReview').hidden = false
    draw(true)
  }
  select.onchange = () => choose(groups.get(select.value))
  $('isolateDamage').onclick = () => {
    solo = !solo
    draw(true)
  }
  $('compareDamage').onclick = () => {
    original = !original
    draw(false)
  }
  $('refitPart').onclick = leavePart
  slide.oninput = () => {
    const prior = holder.position.clone()
    pull()
    const shift = holder.position
      .clone()
      .sub(prior)
      .multiplyScalar(solo ? 1 : 0.72)
    controls.target.add(shift)
    controls.object.position.add(shift)
    controls.update()
  }
  return {
    open,
    close,
    leavePart,
    get active() {
      return !panel.hidden
    },
    pick(mesh) {
      if (panel.hidden || solo) return
      const group = byMesh.get(mesh)
      if (group && available.includes(group)) choose(group)
      else if (group) $('reviewHelp').textContent = group.title + ' · No recorded damage'
    },
  }
}
