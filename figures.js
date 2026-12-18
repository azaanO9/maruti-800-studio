// Match assemblies, not OE numbers. Each tag carries a figure and a displacement in mm.
export function figure(group, n, u) {
  if(/^(Cabin felt|Luggage board|Sump shield|Mud flap|Mudguard|Filler tube)/.test(n))return null
  if (group.startsWith('Suspension • ')) {
    const s = /• .R /.test(group) ? -1 : 1
    if (/• F[LR] /.test(group) && !/drive shaft|tie rod/.test(group)) {
      if (/control arm/.test(group)) return [56, 0, -166, 0]
      if (/stabilizer/.test(group)) return [56, -125, -235, 0]
      if (/hub/.test(group)) return [56, 0, 0, s * 113]
      return [56, 0, /strut$/.test(group) ? 205 : /piston$/.test(group) ? 325 : 85, 0]
    }
    if (
      /• R[LR] hub/.test(group) &&
      /bearing|Bearing|Spindle|spindle|Cotter|Stepped|Thread end|Hub washer/.test(n)
    ) {
      const step = /race|Ball bearing/.test(n)
        ? 1
        : /spacer/.test(n)
          ? 2
          : /washer/.test(n)
            ? 4
            : /nut|Cotter/.test(n)
              ? 5
              : 0
      return [60, 0, 0, s * step * 100]
    }
    if (/rear axle/.test(group)) return [60, 0, 0, 0]
    if (/• R[LR] /.test(group) || group.endsWith('lateral locator')) {
      if (group.endsWith('coil')) return [57, 0, 158, 0]
      if (group.endsWith('trailing arm')) return [57, -172, -176, 0]
      if (group.endsWith('lateral locator')) return [57, 177, 166, 0]
      if (group.endsWith('hub')) return [57, 0, 0, 0]
      return [57, 125, 45, 0]
    }
    if (group.endsWith('crossmembers') && /Stabilizer|Front stabilizer|Bar saddle/.test(n))
      return [56, -125, -235, 0]
  }
  if (/^rearWheel/.test(u) && /Drum|Grease cap/.test(n))
    return [60, 0, 0, (u.endsWith('R') ? -1 : 1) * (/Grease cap/.test(n) ? 612 : /fixed/.test(n) ? 64 : 305)]
  if (/^Wing |^Wheelhouse F|^Repeater /.test(group))
    return [
      75,
      0,
      0,
      (group.endsWith('L') ? 1 : -1) *
        (group.startsWith('Wing') ? 240 : group.startsWith('Repeater') ? 373 : 0),
    ]
  if (group === 'Bonnet' || group === 'Bonnet stay') return [74, 0, /Hinge|striker|strip|Stay /.test(n) ? 166 : 317, 0]
  if (
    /^(Bonnet |Hinge bracket|Latch upright|Latch casing|Release cable|Clip fixing|Radiator carrier|Radiator lower)/.test(
      n,
    )
  )
    return [74, 0, 0, 0]
  if (
    /^BIW • (Front structure|Firewall)|Structure • front/.test(group) ||
    /^(Vent plenum|Wiper motor|Air inlet)/.test(n)
  )
    return [73, 0, /Plenum|Cowl|Vent|Air inlet|Wiper/.test(n) ? 236 : group.endsWith('Firewall') ? 92 : 0, 0]
  if (/^BIW • (Floor pan|Rear structure)|^Structure • (centre|rear)|Wheelhouse R/.test(group))
    return [76, 0, group.startsWith('Structure') ? -148 : group.startsWith('Wheelhouse') ? 155 : 0, 0]
  if (group === 'Instrument panel' || u === 'cluster' || /Gaiter|Gear knob|Shifter/.test(n)) {
    if (/Console|Gaiter|Gear knob|Shifter|Pocket end wall/.test(n)) return [80, 144, -96, 0]
    if (/Ashtray|12 V|Glove|Catch|Latch|Radio|Vent |Louvre|Air tab/.test(n)) return [80, 117, 0, 0]
    if (
      u === 'cluster' ||
      /Binnacle|Heater control|Slide grip|Position mark|Cable control|AC key|^A\/C/.test(n)
    )
      return [80, 95, 193, 0]
    return [80, 0, 0, 0]
  }
  return null
}
