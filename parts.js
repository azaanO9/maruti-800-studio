// Classification happens on the source objects, before material batching.
// Every batch belongs to a single service assembly and a single depth layer.
export function classify(o) {
  const g = o.parent.name,
    n = o.name
  if (g.startsWith('BIW'))
    return [
      /felt|Luggage board/.test(n) ? 'interior' : 'biw',
      g.includes('Front') ? -1 : g.includes('Rear') ? 1 : 0,
    ]
  if (
    /^(Roof|Pillar|Post|Rocker|Cant rail|B pillar pressing|B pillar pinch|Rain channel|Drip seam|Vent plenum|Hinge bracket|Hatch hinge|Pinch weld)/.test(
      n,
    ) &&
    !g.startsWith('Front ') &&
    !g.startsWith('Rear ')
  )
    return ['biw', /^(Roof$|Drip seam)/.test(n) ? 3 : 0]
  if (g === 'Steering system') return ['steering', 0]
  if (g === 'Instrument cluster' || g === 'Speedometer')
    return ['cluster', g === 'Speedometer' ? 1 : /shell|bezel/i.test(n) ? -1 : /lens/i.test(n) ? 2 : 0]
  if (g.startsWith('HVAC')) return ['air', g.includes('air distribution') ? 0 : -1]
  if (g === 'Electrical' || /^(Wiper motor|Loom)/.test(n)) return ['electric', 0]
  if (g === 'Accessories') return ['aux', 0]
  if (g === 'Fuel flap') return ['quarterL', 1]
  if (g === 'Quarter L' && n.startsWith('Filler ')) return ['quarterL', 0]
  if (
    g === 'Cooling system' ||
    /^(Radiator$|Radiator cap|Cooling fin|Reservoir|Coolant cap|Filler neck)/.test(n)
  )
    return ['cooling', 0]
  if (g === 'Fuel delivery') return ['fuel', 0]
  if (g === 'Exhaust system' || /^(Tailpipe|Pipe bore|Exhaust branch)/.test(n)) return ['exhaust', 0]
  if (g.startsWith('Brake') || /^(Brake cap|Master cylinder|Brake servo|Brake reservoir)/.test(n))
    return ['lines', 0]
  if (g.startsWith('5MT'))
    return ['transmission', g.endsWith('case') ? 2 : g.endsWith('clutch') ? -1 : g.endsWith('shafts') ? 1 : 0]
  if (g.startsWith('F8D •'))
    return [
      g.endsWith('casting') ? 'cast' : g.endsWith('mounts') ? 'mounts' : 'internals',
      g.endsWith('valve train') ? 1 : g.endsWith('timing') ? -0.48 : 0,
    ]
  const end = g.endsWith(' R') || g.endsWith(' RR') || g.endsWith(' FR') || g.endsWith(' -1') ? 'R' : 'L'
  const layer = o.userData.lampLayer
  if (layer && layer !== 'body')
    return [(g.startsWith('Headlamp') ? 'head' : 'tail') + end, { glass: 1, optics: 0, housing: -1 }[layer]]
  if (g.endsWith('apron')) {
    const beam = /^(Crash |Beam |Stay (box|flange))/.test(n)
    return [
      g.startsWith('Front') ? 'nose' : 'back',
      beam
        ? -2
        : /^(Duct |Radiator )/.test(n)
          ? -1
          : /^(Amber |Lamp )/.test(n)
            ? 1
            : /^Plate( holder| screw| backing| stay)?$|^KL /.test(n)
              ? 1.6
              : 0,
    ]
  }
  if (g.startsWith('Grille'))
    return [
      'grille',
      /^(Radiator |Grille support|Nose support)/.test(n)
        ? -1
        : /^(Badge|S badge|Blade|Centre blade)/.test(n)
          ? 1
          : 0,
    ]
  if (/^(Wing |Repeater |Wheelhouse F|Quarter |Wheelhouse R)/.test(g)) {
    const f = /^(Wing |Repeater |Wheelhouse F)/.test(g)
    return [
      (f ? 'wing' : 'quarter') + end,
      g.startsWith('Wheelhouse') ? -1 : g.startsWith('Repeater') || /^Fuel/.test(n) ? 1 : 0,
    ]
  }
  if (g === 'Bonnet stay') return ['hood', -1]
  if (g.startsWith('Hatch stay ') || n.startsWith('Hatch stay ')) return ['hatch', 0]
  if (g === 'Bonnet') return ['hood', /^(Inner|Pressed|Stay |Washer (union|branch|cross|hose|tee|hinge))/.test(n) ? -1 : /Washer/.test(n) ? 0.56 : 0]
  if (g === 'Tailgate')
    return [
      'hatch',
      /^(Hatch lining|Hatch pull|Hatch latch)/.test(n)
        ? -1
        : /^(Safety|Defroster|Badge|MARUTI|SUZUKI|800|Lock |Cylinder|Keyway)/.test(n)
          ? 1
          : 0,
    ]
  if (/^(Front|Rear) [LR]$/.test(g))
    return [
      (g.startsWith('Front') ? 'frontDoor' : 'rearDoor') + end,
      /^(Door card|Armrest|Pocket|Release|Winder|Crank|Lock pin)/.test(n)
        ? -1
        : /^(Safety glass|Weatherstrip|Rubber bead|Divider)/.test(n)
          ? -0.42
          : /^(Handle|Pull|Key |Slot|Rub strip)/.test(n)
            ? 0.63
            : /^(Mirror|Sail)/.test(n)
              ? 1.05
              : 0,
    ]
  if (/^(Steer|Axle) [LR]$/.test(g))
    return [
      (g.startsWith('Steer') ? 'frontWheel' : 'rearWheel') + end,
      /^(Caliper|Drum fixed)/.test(n)
        ? -1.45
        : /^(Rotor|Drum|Carrier)/.test(n)
          ? -1
          : /^(Radial|Herringbone|Sidewall|.$)/.test(n)
            ? 0.88
            : /^(Lug|Seat|Thread|Grease|Cap)/.test(n)
              ? 1.55
              : 0,
    ]
  if (g.startsWith('Structure')) return ['structure', g.includes('front') ? -1 : g.includes('rear') ? 1 : 0]
  if (g.startsWith('Suspension') && /^Rack /.test(n)) return ['rack', 0]
  if (g.startsWith('Suspension'))
    return ['suspension', g.endsWith('crossmembers') ? (o.position.x < 0 ? -1 : 1) : 0]
  if (g === 'F8D MPFI')
    return [
      'motor',
      /^(Intake|Injector|Fuel|Plenum|Throttle|Bellows|Filter|Airbox)/.test(n)
        ? 1
        : /^(Transaxle|Gearbox)/.test(n)
          ? -1
          : 0,
    ]
  if (
    /^(Instrument panel|Speedometer|Steering)$/.test(g) ||
    /^(Column|Switch stalk|Stalk |Pedal|Clutch|Brake$|Throttle$|Centre tunnel|Gaiter|Shifter|Gear knob|1 3|2 4 R|Handbrake|Button)/.test(
      n,
    )
  )
    return [
      'controls',
      g === 'Steering' || /^(Preset|Volume|Legend|Adjuster|Louvre|Catch|Fan dial|Slider$|AC button)/.test(n)
        ? 1
        : 0,
    ]
  if (/^(Accumulator|Battery |Terminal)/.test(n))
    return ['battery', /tray|mat/.test(n) ? -1 : /clamp|retaining|tie rod|lead|boot/.test(n) ? 1 : 0]
  if (
    /^(Seat |Cushion|Backrest|Centre insert|Side bolster|Outer bolster|Headrest|Runner|Woven stripe|Buckle|Release key|Shoulder guide|Webbing|Rear bench|Rear backrest|Rear insert|Rear stripe)/.test(
      n,
    )
  )
    return ['seats', 0]
  if (/^(Sun visor|Assist grip|Headlining|Dome light|Mirror |Interior mirror)/.test(n)) return ['roofTrim', 0]
  if (/^(Floor pan|Cargo floor|Floor mat|Carpet rib|Parcel shelf|Cargo trim|Grille slot|Sill trim)/.test(n))
    return ['interior', 0]
  return ['shell', 0]
}
export const catalog = {
  biw: ['Body-in-white', [-1, 0.8, 1.35]],
  xray: ['Transparent body', [-1, 0.5, 1.4]],
  underside: ['Underbody', [-0.36, -1.8, 0.67]],
  power: ['Drive path', [-1, 0.69, 0.67], [0, 0, 238]],
  internals: ['F8D internals', [-1, 0.47, 0.62], [0, 137, 0]],
  transmission: ['Clutch & five-speed', [-1, 0.74, 0.69], [0, 0, 183]],
  steering: ['Steering system', [1, 0.83, 0.51]],
  lines: ['Brakes & lines', [0.7, -1.3, 0.7]],
  electric: ['Electrical harness', [0.95, 0.8, 1.45]],
  air: ['HVAC & AC circuit', [1, 0.7, -0.62]],
  cooling: ['Engine cooling', [-1, 0.56, 0.58]],
  fuel: ['Fuel delivery', [1, 0.77, 1.26]],
  exhaust: ['Exhaust', [1, 0.52, 1.4]],
  cluster: ['Instrument cluster', [1, 0.04, 0.01], [36, 0, 0]],
  fig56: ['56 · Front struts', [-1, 0.53, 0.85], [0, 1, 0]],
  fig57: ['57A · Coil suspension', [-0.81, 0.54, 1], [0, 1, 0]],
  fig60: ['60 · Rear axle & drums', [1, 0.5, 0.87], [0, 1, 0]],
  fig73: ['73 · Cowl & aprons', [-1, 0.74, 1], [0, 1, 0]],
  fig74: ['74 · Bonnet & latch', [-1, 0.82, 0.85], [0, 1, 0]],
  fig75: ['75 · Fenders', [-0.86, 0.54, 1], [0, 1, 0]],
  fig76: ['76A · Floor pressings', [-0.96, 1.15, 1], [0, 1, 0]],
  fig80: ['80A · Instrument panel', [1, 0.48, -0.48], [0, 1, 0]],
  assembly: ['Exploded vehicle', [-1, 0.61, 1]],
  head: ['Headlamp', [-1, 0.38, 1], [-137, 0, 0]],
  tail: ['Tail lamp', [1, 0.4, 1], [134, 0, 0]],
  nose: ['Front bumper', [-1, 0.7, 0.58], [-182, 0, 0]],
  back: ['Rear bumper', [1, 0.65, 0.51], [205, 0, 0]],
  grille: ['Grille', [-1, 0.48, 0.5], [-135, 0, 0]],
  wing: ['Front fender', [-0.61, 0.4, 1], [0, 0, 270]],
  quarter: ['Rear quarter', [0.61, 0.42, 1], [0, 0, 252]],
  frontDoor: ['Front door', [0.9, 0.3, 1], [0, 0, 324]],
  rearDoor: ['Rear door', [0.9, 0.3, 1], [0, 0, 324]],
  hood: ['Bonnet', [-1, 0.86, 0.68], [0, 291, 0]],
  hatch: ['Tailgate', [1, 0.46, 0.85], [310, 0, 0]],
  frontWheel: ['Front wheel', [-1, 0.27, 1], [0, 0, 197]],
  rearWheel: ['Rear wheel', [1, 0.27, 1], [0, 0, 197]],
  frontBrake: ['Front brake', [-0.63, 0.45, 1], [0, 0, 174]],
  rearBrake: ['Rear brake', [-0.62, 0.4, 1], [0, 0, 245]],
  suspension: ['Suspension', [-0.74, 0.48, 1]],
  frontAxle: ['Front suspension', [-1, 0.28, 0.51]],
  rearAxle: ['Rear suspension', [1, 0.29, 0.51]],
  structure: ['Crash structure', [-1, 0.67, 1.1]],
  cabin: ['Cabin', [0.59, 1.04, 1]],
  controls: ['Dashboard & controls', [1, 0.42, -0.11], [154, 0, 0]],
  motor: ['Engine & transaxle', [-1, 0.62, 0.61], [0, 209, 0]],
  battery: ['Battery', [-0.8, 0.66, 0.93], [0, 141, 0]],
}
export const paired =
  /^(head|tail|wing|quarter|frontDoor|rearDoor|frontWheel|rearWheel|frontBrake|rearBrake)$/
export function matches(key, b) {
  const { unit: u, layer: l } = b
  if (!key || key === 'assembly') return true
  if (key.startsWith('fig')) {
    const id = Number(key.slice(3)),
      ref = b.fig?.[0]
    if (id === 57) return ref === 57 || (ref === 60 && u === 'suspension')
    if (id === 60) return ref === 60 || (ref === 57 && b.mesh.parent.name.endsWith('hub'))
    if (id === 73) return ref === 73 || (ref === 75 && l === -1) || (ref === 74 && /^Radiator/.test(b.name))
    return ref === id
  }
  if (key === 'xray') return true
  const well = /^(wing|quarter)/.test(u) && l === -1
  if (key === 'biw') return u === 'biw' || u === 'structure' || well
  if (key === 'underside') return !/^(seats|controls|cluster|interior|roofTrim)/.test(u)
  if (key === 'power')
    return (
      (['internals', 'transmission'].includes(u) &&
        !(u === 'transmission' && l === 2) &&
        !b.mesh.parent.name.includes('rear')) ||
      /• F[LR] (drive shaft|hub)/.test(b.mesh.parent.name) ||
      (u.startsWith('frontWheel') && l === -1)
    )
  if (key === 'steering')
    return (
      u === 'rack' ||
      u === 'steering' ||
      b.mesh.parent.name === 'Steering' ||
      /• F[LR] (tie rod|hub)/.test(b.mesh.parent.name) ||
      /^Rack|^Column/.test(b.name)
    )
  if (key === 'lines') return u === 'lines' || (u.includes('Wheel') && l <= -1) || /^Handbrake/.test(b.name)
  if (key === 'electric') return ['electric', 'battery', 'aux'].includes(u)
  if (key === 'motor')
    return ['motor', 'cast', 'mounts', 'internals', 'transmission', 'aux', 'cooling'].includes(u)
  if (key === 'controls') return u === 'controls' || u === 'cluster'
  if (key.includes('Brake')) return u === key.replace('Brake', 'Wheel') && l <= -1
  if (key === 'structure') return u === key || (['nose', 'back'].includes(u) && l === -2)
  if (key === 'cabin')
    return (
      ['controls', 'cluster', 'seats', 'interior', 'roofTrim'].includes(u) || (/DoorR/.test(u) && l === -1)
    )
  if (key === 'suspension' || key.endsWith('Axle')) {
    if (u === 'rack' || u === 'steering') return key !== 'rearAxle'
    if (u === 'suspension') {
      const name = b.mesh.parent.name
      if (key === 'suspension') return true
      if (l !== 0) return l === (key === 'frontAxle' ? -1 : 1)
      const isFront = /• F/.test(name)
      return isFront === (key === 'frontAxle')
    }
    return u.includes('Wheel') && l <= -1 && (key === 'suspension' || u.startsWith(key.slice(0, -4)))
  }
  return key === u
}

export function explosion({ unit: u, layer: l }) {
  const side = u.endsWith('R') ? -1 : 1
  if (/Wheel/.test(u)) return [0, -314, side * (634 + 136 * l)]
  if (/Door/.test(u)) return [u.startsWith('front') ? -125 : 120, 40, side * (860 + 154 * l)]
  if (/^(wing|quarter)/.test(u)) return [u.startsWith('wing') ? -263 : 250, 370, side * (720 + 241 * l)]
  if (/^(head|tail)/.test(u)) return [(u.startsWith('head') ? -1 : 1) * (642 + 167 * l), 301, side * 207]
  if (u === 'nose' || u === 'back') return [(u === 'nose' ? -1 : 1) * (1008 + 134 * l), 0, 0]
  if (u === 'grille') return [-636, 284, 0]
  if (u === 'hood') return [-270, 840 + 213 * l, 0]
  if (u === 'hatch') return [702 + 213 * l, 654, 0]
  if (['internals', 'cast', 'mounts', 'transmission', 'aux', 'cooling'].includes(u))
    return [-235, 370, l * 170 + (u === 'transmission' ? 485 : 0)]
  // Lift the roof and keep the headlining below the outer skin.
  // The seats stay between the B-pillars throughout the full slide.
  if (u === 'biw' && l === 3) return [0, 992, 0]
  if (u === 'roofTrim') return [0, 788, 0]
  if (u === 'seats') return [0, 218, 0]
  if (u === 'cluster' || u === 'controls') return [42, 120, 0]
  if (u === 'motor' || u === 'battery') return [-235, 370, 0]
  if (u === 'structure' || u === 'suspension') return [0, -314, 0]
  return [0, 0, 0]
}
