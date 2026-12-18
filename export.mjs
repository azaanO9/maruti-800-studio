import { car, joints, paint } from './model.mjs'
import { poseBonnetStay } from './bonnet.mjs'
import { poseHatchStays } from './hatch-stays.mjs'
import { paintAtlas, localCoordinates } from './paint-uv.mjs'
import { classify, explosion } from './parts.js'
import * as T from 'three'
import fs from 'node:fs'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
car.updateMatrixWorld()
const ao = fs.readFileSync('shade.bin')
let offset = 0
const source = new WeakMap()
const rig = { units: 'metres', up: 'Y', forward: '-X', pivots: {}, parts: {}, materials: {} }
rig.linkages = { bonnetStayTurn: joints['Bonnet stay'].userData.lock }
for (const [key, node] of Object.entries(joints)) {
  rig.pivots[key] = { at: node.getWorldPosition(new T.Vector3()).toArray(),
    q: node.getWorldQuaternion(new T.Quaternion()).toArray() }
}
car.traverse((o) => {
  if (!o.isMesh) return
  let joint = null
  for(let g=o.parent;g && g!==car;g=g.parent) if(joints[g.name]===g) joint=g.name
  const [unit,layer] = classify(o)
  const shift = explosion({unit,layer}).map(n=>n/1000)
  source.set(o,{label:o.name,joint,unit,layer,shift})
  let a = new Uint8Array(o.geometry.attributes.position.count * 3)
  for (let i = 0; i < a.length; i += 3) a[i] = a[i + 1] = a[i + 2] = ao[offset++]
  o.geometry.setAttribute('color', new T.BufferAttribute(a, 3, true))
  o.material.vertexColors = true
})
if (ao.length != offset) throw Error('Rebake shade.bin')

// Classify after baking, since the AO stream follows the author's original
// traversal order. All inserted folders have an identity transform. In
// particular a door joint, wheel knuckle or hatch keeps its own local pivot.
const areas = new Map()
const folder = (parent, name) => {
  const key = parent.id + '/' + name
  if (!areas.has(key)) {
    const part = new T.Group()
    part.name = name
    parent.add(part)
    areas.set(key, part)
  }
  return areas.get(key)
}
const clean = (s) => s.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '')
car.userData.credit =
  'Car Battery by vinish.dev, https://vinish.dev/free-3d-models/car-parts, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ . Resized, recoloured and fitted with leads and retaining hardware.'
const collections = [
  'Body shell',
  'Doors and lids',
  'Bumpers and grille',
  'Lamps',
  'Running gear',
  'Engine bay',
  'Cabin',
  'BODY_IN_WHITE',
  'FRONT_SUSPENSION',
  'REAR_SUSPENSION',
  'STEERING_SYSTEM',
  'TRANSMISSION_AND_DRIVETRAIN',
  'BRAKING_SYSTEM',
  'ELECTRICAL_SYSTEM',
  'HVAC_SYSTEM',
  'FUEL_AND_EXHAUST',
]
const root = car.children.slice()
const [
  body,
  doors,
  aprons,
  lights,
  rolling,
  engine,
  cabin,
  biw,
  frontSus,
  rearSus,
  steering,
  transmission,
  braking,
  electrical,
  hvac,
  fuel,
] = collections.map((n) => folder(car, n))
const aliases = new Map([
  ['Front apron', 'Front bumper'],
  ['Rear apron', 'Rear bumper'],
  ['Combination 1', 'Tail lamp L'],
  ['Combination -1', 'Tail lamp R'],
])

function groupFor(name) {
  if (/^(BIW |Structure |Wheelhouse)/.test(name)) return biw
  if (name.startsWith('Suspension'))
    return name.includes('crossmembers') ? rolling : /• F/.test(name) ? frontSus : rearSus
  if (name.startsWith('Steering')) return steering
  if (name.startsWith('5MT')) return transmission
  if (name.startsWith('Brake')) return braking
  if (name === 'Instrument cluster') return cabin
  if (name === 'Cooling system' || name === 'Accessories') return engine
  if (name.startsWith('Electrical')) return electrical
  if (name.startsWith('HVAC')) return hvac
  if (/^(Fuel delivery|Exhaust system)/.test(name)) return fuel
  if (/^(Front |Rear )[LR]$|^Bonnet( stay)?$|^Hatch stay |^Tailgate$|^Fuel flap$/.test(name)) return doors
  if (/^(Steer |Axle |Suspension |Structure )/.test(name)) return rolling
  if (/^(Steering|Instrument panel|Speedometer)$/.test(name)) return cabin
  if (/^(Headlamp|Combination|Tail lamp|Repeater)/.test(name)) return lights
  if (/^(Front apron|Rear apron|Grille)/.test(name)) return aprons
  if (/^(F8D|Engine)/.test(name)) return engine
  return body
}
const centre = new T.Vector3()
function shellGroup(o) {
  let n = o.name
  o.geometry.computeBoundingBox()
  o.geometry.boundingBox.getCenter(centre).applyMatrix4(o.matrixWorld)
  let side = centre.z > 0 ? 'L' : 'R',
    axle = centre.x < 0 ? 'Front' : 'Rear',
    corner = axle + ' ' + side
  let dest = (g, part) => folder(g, part)
  if (/^(Rocker|Hinge bracket|Hatch hinge|Vent plenum|Pinch weld)/.test(n))
    return dest(biw, 'Closures and flanges')
  if (/^(Column|Switch stalk|Stalk )/.test(n)) return dest(steering, 'Column controls')
  if (/^(Brake |Master cylinder|Handbrake)/.test(n)) return dest(braking, 'Actuation')
  if (/^(Terminal|Battery |Accumulator|Wiper motor)/.test(n)) return dest(electrical, 'Battery and supply')
  if (/^(Roof|Rain channel|Drip seam|Cant rail|Pillar|Post|B pillar)/.test(n))
    return dest(biw, 'Roof and pillars')
  if (/^(Window surround|Weatherstrip|Rubber bead|Safety glass)$/.test(n))
    return dest(body, centre.x < 0 ? 'Windscreen' : 'Quarter glass ' + side)
  if (/^(Vent plenum|Air inlet|Pivot|Wiper|Blade|Cowl corner)/.test(n)) return dest(body, 'Cowl and wipers')
  if (/^(Wing|Fender crown|Rub strip)/.test(n)) return dest(body, 'Fender ' + side)
  if (/^(Quarter|Fuel flap|Fuel lock|Corner cap)/.test(n)) return dest(body, 'Rear quarter ' + side)
  if (/^(Hatch |Tailgate |Lock receiver)/.test(n)) return dest(body, 'Hatch surround')
  if (/^(Rocker|Sill |Opening seal|Rear opening seal)/.test(n)) return dest(body, 'Sill and jambs ' + side)
  if (/^(Arch |Wheel tub|Wheel house|Inner arch|Dark liner|Mud flap)/.test(n))
    return dest(body, 'Wheel well ' + corner)
  if (/^(Repeater|Indicator)/.test(n)) return dest(lights, 'Side repeater ' + side)
  if (/^(Strut|Spring|Shock|Damper|Suspension)/.test(n)) return dest(rolling, 'Suspension ' + corner)
  if (/^(Axle beam|Chassis rail|Crossmember|Floor pan|Cargo floor|Bulkhead)/.test(n))
    return dest(body, 'Understructure')
  if (/^(Tailpipe|Pipe bore|Silencer|Exhaust)/.test(n)) return dest(rolling, 'Exhaust system')
  if (
    /^(Column|Switch stalk|Stalk |Pedal|Clutch|Brake$|Throttle$|Centre tunnel|Gaiter|Shifter|Gear knob|1 3|2 4 R|Handbrake|Button)/.test(
      n,
    )
  )
    return dest(cabin, 'Driving controls')
  if (/^(Rear bench|Rear backrest|Rear insert|Rear stripe)/.test(n)) return dest(cabin, 'Rear bench seat')
  if (
    /^(Seat |Cushion|Backrest|Centre insert|Side bolster|Outer bolster|Headrest|Runner|Woven stripe|Buckle|Release key|Shoulder guide|Webbing)/.test(
      n,
    )
  )
    return dest(cabin, 'Front seat ' + side)
  if (
    /^(Floor mat|Carpet rib|Sun visor|Assist grip|Headlining|Dome light|Mirror |Interior mirror|Parcel shelf|Cargo trim|Grille slot)/.test(
      n,
    )
  )
    return dest(cabin, 'Trim and fittings')
  if (/^(Radiator|Cooling fin|Filler neck|Warning|Reservoir|Coolant)/.test(n)) return dest(engine, 'Cooling')
  if (/^(Accumulator|Battery |12 V|Retainer|Cell cap|Terminal|Loom)/.test(n))
    return dest(engine, 'Battery and wiring')
  if (/^(Brake |Master cylinder|Hard line)/.test(n)) return dest(engine, 'Hydraulics')
  if (
    /^(Bay floor|Firewall|Core opening|Tie bar|Apron|Upper rail|Turret|Top mount|Bearing|Stud|Nut|Hinge bracket)/.test(
      n,
    )
  )
    return dest(engine, 'Engine compartment')
  return dest(body, 'Fixed fittings')
}
function subgroup(g, n) {
  const k = g.name
  if (/^(Headlamp |Tail lamp )/.test(k)) {
    if (
      /^(Lens$|Prismatic cover|Inner lens|Reverse prism|Diffuser|Indicator lens|Lens flute|Round optic|Moulded lip|Lens weld)/.test(
        n,
      )
    )
      return 'Lens'
    if (
      /^(Scalloped|H4|W5W|Chrome rim|Bulb |Pilot |Corner prism|Quartz|Tail reflector|Tail capsule|Tail filament|Stepped reflector|Refractor|Facet seam|Reflector throat|Halogen)/.test(
        n,
      )
    )
      return 'Optics'
    return 'Housing and fittings'
  }
  if (/^(Front|Rear) bumper$/.test(k)) {
    if (/^(Crash |Beam |Stay (box|flange))/.test(n)) return 'Impact beam'
    if (/^(Amber|Lamp)/.test(n)) return 'Indicators'
    if (/^(Duct |Radiator|Slat|Intake rib)/.test(n)) return 'Intake'
    if (/^(Plate( holder| screw| backing| stay)?$|KL )/.test(n)) return 'Number plate'
    return 'Moulding'
  }
  if (/^(Front |Rear )[LR]$/.test(k)) {
    if (/Mirror|Sail panel/.test(n)) return 'Mirror'
    if (/Window|Safety glass|Weatherstrip|Rubber bead|Divider|B pillar/.test(n)) return 'Window assembly'
    if (/Door card|Armrest|Pocket liner|Release|Winder|Crank|Lock pin/.test(n)) return 'Interior trim'
    if (/Hinge|Handle|Pull|Barrel|Key barrel|Slot/.test(n)) return 'Hardware'
    return 'Metalwork'
  }
  if (/^(Steer|Axle) [LR]$/.test(k)) {
    if (/Rotor|Caliper|Drum/.test(n)) return 'Brake'
    if (/Radial tire|Herringbone|Sidewall|^.$/.test(n)) return 'Tyre'
    if (/Seat|Lug|Thread|Cap|cap|Carrier/.test(n)) return 'Hub and lugs'
    return 'Steel rim'
  }
  if (k == 'Instrument panel')
    return /Heater|Fan|Slider|Selector|Temperature|Blanks|Legend|AC|A\/C|Vent |Louvre|Adjuster|Radio|FM|Receiver|Volume|Preset|Display/.test(
      n,
    )
      ? 'Ventilation and audio'
      : /Binnacle|Pod|Cluster|Auxiliary|Mark|Pointer|Speed|Graduation|Odometer|Tell tale|^\d|km\/h/.test(n)
        ? 'Instruments'
        : 'Dashboard'
  if (k == 'F8D MPFI')
    return /Transaxle|Gearbox/.test(n)
      ? 'Transmission'
      : /HT |Distributor|Plug/.test(n)
        ? 'Ignition'
        : /Intake|Injector|Fuel|Plenum|Throttle|Bellows|Filter|Airbox/.test(n)
          ? 'Induction'
          : 'Engine assembly'
  if (k == 'Tailgate')
    return /Window|Weatherstrip|Rubber bead|glass|Defroster/.test(n) ? 'Rear window' : 'Hatch'
  return null
}
// The original joints and their names remain available to downstream scripts.
for (let item of root) {
  if (item.name === 'Suspension • crossmembers') {
    for (const o of item.children.slice())
      folder(o.position.x < 0 ? frontSus : rearSus, 'Crossmembers and brackets').add(o)
    item.removeFromParent()
    continue
  }
  if (item.isMesh) {
    shellGroup(item).add(item)
    continue
  }
  groupFor(item.name).add(item)
  item.name = aliases.get(item.name) || item.name
  for (let part of item.children.slice()) {
    if (!part.isMesh) continue
    const layer = part.userData.lampLayer
    let name = layer && layer !== 'body'
      ? ({glass: 'Lens', optics: 'Optics', housing: 'Housing and fittings'})[layer]
      : subgroup(item, part.name)
    if (name) folder(item, item.name + ' ' + name).add(part)
  }
}
// Give each leaf a stable, unique component name, independent of unrelated
// meshes being added elsewhere. A slash on a tyre is a moulded glyph.
const serial = new Map(), leafNames = new Set(),
  objGroups = new Map()
car.traverse((o) => {
  if (!o.isMesh) return
  const family = o.parent.name
  let n = o.name == '/' ? 'Slash' : o.name
  if (n.length == 1 && /Tyre/.test(family)) n = 'Lettering ' + n
  if (/^(Steer|Axle) [LR]/.test(family)) n = n == 'Seat' ? 'Lug seat' : n
  const base = clean(family + ' ' + n),
    number = (serial.get(base) || 0) + 1
  serial.set(base, number)
  // Keep serials at the end of Blender's 63-byte object names.
  const short = base.length>58 ? base.slice(0,26)+'_'+base.slice(-31) : base
  let ordinal = number
  do { o.name=short+'_'+String(ordinal++).padStart(2,'0') } while(leafNames.has(o.name))
  leafNames.add(o.name)
  const groups = []
  for (let g = o.parent; g && g != car; g = g.parent) groups.unshift(clean(g.name))
  objGroups.set(o, groups.join('__'))
  const m=o.material
  rig.parts[o.name]={...source.get(o),path:groups,material:m.name}
  rig.materials[m.name]={color:m.color.toArray(),metal:m.metalness,rough:m.roughness,opacity:m.opacity,coat:m.clearcoat||0,coatRough:m.clearcoatRoughness||0}
})
car.updateMatrixWorld(true)
console.log('Collections', collections.join(', '))
fs.writeFileSync('Type3-Assembly.json',JSON.stringify(rig,null,1)+'\n')
paintAtlas(car, paint)
localCoordinates(car, paint)

const cadFile = fs.openSync('Type3-mm.obj', 'w')
fs.writeSync(
  cadFile,
  '# Type 3 MPI | mm | X rear, Y right, Z up | Battery by vinish.dev CC BY 4.0, modified, see GUIDE.md\nmtllib Type3.mtl\n',
)
let file = fs.openSync('Type3.obj', 'w'),
  mats = new Set(),
  count = 0,
  q = 0,
  t = 0,
  i = 1,
  texID = 1,
  normalID = 1,
  bounds = new T.Box3()
fs.writeSync(
  file,
  '# Maruti Suzuki 800 Type 3\n# Car Battery by vinish.dev - https://vinish.dev/free-3d-models/car-parts - CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ - resized, recoloured and fitted.\n# Units are metres. +Y up, -X forward. L/R from the driver seat.\nmtllib Type3.mtl\n',
)
car.traverse((o) => {
  if (!o.isMesh) return
  count++
  if (!o.name.includes('Mirror')) bounds.expandByObject(o, true)
  let g = o.geometry,
    a = g.attributes.position,
    index = g.index?.array || Array.from({ length: a.count }, (_, j) => j),
    out = ['o ' + o.name, 'g ' + objGroups.get(o), 'usemtl ' + o.material.name.replaceAll(' ', '_')],
    vec = new T.Vector3(),
    map = new Map(),
    ids = [],
    textures = [],
    texMap = new Map(),
    normals = [],
    normalMap = new Map(),
    normalMatrix = new T.Matrix3().getNormalMatrix(o.matrixWorld)
  mats.add(o.material)
  for (let j = 0; j < a.count; j++) {
    let xyz = vec
      .fromBufferAttribute(a, j)
      .applyMatrix4(o.matrixWorld)
      .toArray()
      .map((x) => x.toFixed(7))
      .join(' ')
    if (xyz.includes('NaN')) throw Error(o.name)
    if (!map.has(xyz)) {
      map.set(xyz, i++)
      out.push('v ' + xyz)
    }
    ids.push(map.get(xyz))
  }
  // Split normals are written per face corner so sharp folds remain sharp
  // without splitting the editable position topology at every UV seam.
  for (let j = 0; j < a.count; j++) {
    let n = vec.fromBufferAttribute(g.attributes.normal, j).applyNormalMatrix(normalMatrix)
    if (n.lengthSq() < 0.5) n.set(0, 1, 0)
    let key = n
      .toArray()
      .map((x) => x.toFixed(6))
      .join(' ')
    if (!normalMap.has(key)) {
      normalMap.set(key, normalID++)
      out.push('vn ' + key)
    }
    normals.push(normalMap.get(key))
  }
  // Wavefront UVs have bottom-left origin. Use independent indices so
  // seam duplicates in the render buffers don't split the editable mesh.
  const uv=g.attributes.uv
  for (let j=0;j<a.count;j++) {
    const u=uv.getX(j),v=1-uv.getY(j)
    if(!Number.isFinite(u+v))throw Error('Invalid UV on '+o.name)
    const key=u.toFixed(8)+' '+v.toFixed(8)
    if(!texMap.has(key)){
      texMap.set(key,texID++)
      out.push('vt '+key)
    }
    textures.push(texMap.get(key))
  }
  for (let j = 0; j < index.length;) {
    let quad =
      g.userData.quad || g.type == 'TubeGeometry' || g.type == 'BoxGeometry' || g.type == 'RoundedBoxGeometry'
    let face = quad ? (g.userData.quad ? [0, 1, 2, 5] : [0, 1, 4, 2]) : [0, 1, 2]
    if (g.type == 'CylinderGeometry' && j < g.groups[0].count) {
      quad = true
      face = [0, 1, 4, 2]
    }
    let vertices = []
    const seen = new Set()
    for (let k of face) {
      const corner = index[j + k],
        position = ids[corner]
      if (!seen.has(position)) {
        seen.add(position)
        vertices.push(position + '/' + textures[corner] + '/' + normals[corner])
      }
    }
    if (vertices.length >= 3) {
      out.push('f ' + vertices.join(' '))
      if (vertices.length == 4) q++
      else t++
    }
    j += quad ? 6 : 3
  }
  const mm = out.map((row) => {
    if (!/^v[n]? /.test(row)) return row
    const [kind, x, y, z] = row.split(' '),
      d = kind === 'v' ? 1000 : 1
    return [kind, ...[x, -z, y].map((a) => (a * d).toFixed(d === 1 ? 6 : 4))].join(' ')
  })
  fs.writeSync(cadFile, mm.join('\n') + '\n')
  fs.writeSync(file, out.join('\n') + '\n')
})
fs.closeSync(file)
fs.closeSync(cadFile)
fs.writeFileSync(
  'Type3.mtl',
  [...mats]
    .map(
      (m) =>
        'newmtl ' +
        m.name.replaceAll(' ', '_') +
        '\nKd ' +
        m.color.clone().convertLinearToSRGB().toArray().join(' ') +
        '\nKs ' +
        m.color.toArray().map(channel=>(.04*(1-m.metalness)+channel*m.metalness).toFixed(5)).join(' ') +
        '\nNs ' + Math.min(1000,Math.max(1,2/Math.max(.0001,m.roughness**4)-2)).toFixed(3) +
        '\nPr ' + m.roughness +
        '\nPm ' + m.metalness +
        (m.clearcoat ? '\nPc ' + m.clearcoat + '\nPcr ' + m.clearcoatRoughness : '') +
        '\nillum ' + (m.transparent?4:2) +
        '\nd ' +
        m.opacity +
        '\n',
    )
    .join('\n'),
)
console.log(bounds, count, q, t)
let clips = []
function cycle(name, list) {
  let tracks = list.map(([k, axis, angle]) => {
    let o = joints[k],
      base = o.quaternion.clone(),
      to = base.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(...axis), angle))
    return new T.QuaternionKeyframeTrack(
      o.uuid + '.quaternion',
      [0, 1.05, 2.35, 3.4],
      [...base.toArray(), ...to.toArray(), ...to.toArray(), ...base.toArray()],
    )
  })
  // Preserve the rigid support lengths and moving sockets when a DCC
  // or a glTF player opens a lid without the live linkage solver.
  if(name === 'Bonnet' || name === 'Tailgate') {
    const bonnet=name==='Bonnet'
    const links=(bonnet ? ['Bonnet stay'] : ['Hatch stay barrel L','Hatch stay rod L',
      'Hatch stay barrel R','Hatch stay rod R']).map(key=>({key,o:joints[key],p:[],q:[]}))
    const t=[], count=96
    const sample=(time,u)=>{
      joints[name].rotation.z=u*list[0][2]
      if(bonnet)poseBonnetStay(joints)
      else poseHatchStays(joints)
      t.push(time)
      for(const {o,p,q} of links) {
        p.push(...o.position.toArray())
        q.push(...o.quaternion.toArray())
      }
    }
    for(let i=0;i<=count;i++)sample(1.05*i/count,i/count)
    for(let i=0;i<=count;i++)sample(2.35+1.05*i/count,1-i/count)
    for(const {o,key,p,q} of links){
      tracks.push(new T.QuaternionKeyframeTrack(o.uuid+'.quaternion',t,q))
      if(!key.includes(' rod ')) tracks.push(new T.VectorKeyframeTrack(o.uuid+'.position',t,p))
    }
  }
  clips.push(new T.AnimationClip(name, -1, tracks))
}
for (let k of ['Front L', 'Front R', 'Rear L', 'Rear R'])
  cycle(k, [[k, [0, 1, 0], k.endsWith('L') ? -1.06 : 1.06]])
for (let k of ['Bonnet', 'Tailgate']) cycle(k, [[k, [0, 0, 1], k == 'Bonnet' ? -1.12 : 1.51]])
cycle('Fuel flap', [['Fuel flap', [0, 1, 0], -1.23]])
cycle('Turn left', [
  ['Steer L', [0, 1, 0], 0.23],
  ['Steer R', [0, 1, 0], 0.204],
  ['Steering', [1, 0, 0], -2.95],
])
const exporter = new GLTFExporter()
exporter.register(() => ({
  writeMesh(mesh, definition) {
    definition.name = mesh.name
  },
}))
let glb = await exporter.parseAsync(car, { binary: true, animations: clips })
fs.writeFileSync('Type3.glb', Buffer.from(glb))
