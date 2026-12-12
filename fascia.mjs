// Manual 844-74E-I pp 26, 32, 36. Face seen from +X. Local right is -Z.
export function fascia(c) {
  const {
    group,
    dash,
    car,
    joints,
    box,
    path,
    mat,
    cyl,
    graphite,
    ivory,
    chrome,
    black,
    satin,
    seal,
    dark,
    coal,
    steel,
    label,
    voids,
  } = c
  const meter = group('Instrument cluster'),
    duct = group('HVAC • air distribution'),
    dial = joints.Speedometer
  const red = mat('Vermilion', 0xe64828, 0.47),
    blue = mat('Cold air', 0x2d93b9, 0.47),
    mark = mat('Ivory ink', 0xfaf5e1, 0.53),
    green = mat('Indicator', 0x367e58, 0.52),
    grey = mat('ABS pebble', 0x434749, 0.73)
  const { PI, sin, cos } = Math
  for (let o of dash.children.slice())
    if (
      !/^(Dash pad|Lower dash|Passenger shelf|Passenger tray|Bin lip|Glovebox|Catch|Latch|Defrost fin|Defrost grille)$/.test(
        o.name,
      )
    )
      dash.remove(o)
  dial.clear()
  const text = (g, str, x, y, z, size = 6, m = mark) => label(g, str, [x, y, z], size, 1, m)
  const face = (g, n, m, x, y, z, w, h, t = 5, r = 2) => box(g, n, m, [x, y, z], [t, h, w], r)
  function ax(g, n, m, x, y, z, r, d) {
    return cyl(g, n, m, [x, y, z], [x + d, y, z], r)
  }
  function bar(g, n, m, x, y, z, theta, start, len, w) {
    const k = start + len / 2
    face(g, n, m, x, y + k * cos(theta), z + k * sin(theta), w, len, 1, 0.3).rotation.x = theta
  }
  // Meter hood, separate end cheeks, carrier and four captive screws.
  const Y = 883,
    Z = -329
  face(dash, 'Binnacle base', coal, -444, 865, -315, 438, 174, 131, 24)
  face(dash, 'Binnacle brow', grey, -394, 967, -315, 440, 24, 163, 10)
  face(meter, 'Cluster shell', graphite, -367, 887, Z, 344, 151, 38, 13)
  face(meter, 'Gauge bezel', grey, -346, 887, Z, 338, 143, 7, 3)
  face(meter, 'Printed gauge plate', voids, -342, 887, Z, 326, 130, 4)
  for (let s of [-1, 1])
    for (let t of [-1, 1]) ax(meter, 'Bezel screw', steel, -344, 887 + 66 * s, Z + t * 159, 3, 4)
  for (let i = 0; i <= 70; i++) {
    const a = 2.22 - (i * 3.79) / 70
    bar(meter, 'Scale graduation', mark, -339, Y, Z, a, i % 5 ? 58 : 54, i % 5 ? 3 : 7, i % 5 ? 0.74 : 1.5)
    if (i % 10 === 0) text(meter, String(i * 2), -338, Y + 43 * cos(a), Z + 43 * sin(a), 7.5)
  }
  face(meter, 'Odometer well', grey, -339, 901, Z, 57, 12, 2)
  for (let [i, n] of [...'058742'].entries()) {
    face(meter, 'Number wheel', ivory, -337.4, 901, Z + 22.5 - i * 9, 8, 10, 1, 0.2)
    text(meter, n, -336.4, 901, Z + 22.5 - i * 9, 6.3, black)
  }
  text(meter, 'km', -338, 912, Z, 4.8)
  text(meter, 'km/h', -338, 872, Z - 37, 6)
  dial.position.set(-334, Y, Z)
  dial.rotation.x = 2.22
  face(dial, 'Speed needle', red, -334, Y + 24, Z, 2.1, 66, 1.7, 0.5)
  ax(dial, 'Pointer hub', satin, -335, Y, Z, 5, 4)
  for (let i = 0; i < 2; i++) {
    const y = 917 - 60 * i,
      z = Z + 111
    face(meter, 'Gauge recess', grey, -339, y, z, 71, 42, 2)
    face(meter, 'Auxiliary scale', black, -337, y, z, 68, 39, 2)
    for (let j = -4; j <= 4; j++)
      face(meter, 'Auxiliary graduation', j === 4 && i ? red : mark, -335, y + 11, z + j * 6, 4, 4, 1, 0.25)
    text(meter, i ? 'C' : 'E', -335, y - 1, z + 25, 7)
    text(meter, i ? 'H' : 'F', -335, y - 1, z - 25, 7)
    text(meter, i ? 'TEMP' : 'FUEL', -335, y - 7, z, 5)
    bar(meter, 'Gauge pointer', ivory, -333, y - 16, z, i ? 0.24 : -0.41, 0, 30, 1.7)
  }
  for (let [i, str] of ['HI', 'BAT', 'OIL', 'P', '(!)', 'ENG'].entries()) {
    const y = 928 - 22 * Math.floor(i / 2),
      z = Z - 99 - 31 * (i % 2)
    face(meter, 'Annunciator pocket', grey, -338, y, z, 30, 21, 3)
    face(meter, 'Warning lens', black, -336, y, z, 26, 18, 2)
    text(meter, str, -334, y, z, 6.7, i ? red : blue)
  }
  for (let s of [-1, 1]) {
    let z = Z + 66 * s
    face(meter, 'Indicator bar', green, -338, 938, z, 13, 5, 2)
    for (let d of [-1, 1])
      face(meter, 'Indicator head', green, -338, 938 + 3 * d, z + s * 6, 9, 4, 1).rotation.x = s * d * 0.8
  }
  const clear = mat('Gauge acrylic', 0xbecdd2, 0.16, 0.15)
  clear.transparent = true
  clear.opacity = 0.09
  clear.depthWrite = false
  face(meter, 'Cluster lens', clear, -328, 887, Z, 326, 128, 2, 0.9)
  // Upper switch column between centre outlets and instrument pod.
  face(dash, 'Heater control bezel', graphite, -355, 878, -123, 55, 157, 53, 7)
  face(dash, 'AC key', black, -325, 937, -123, 37, 19, 8)
  text(dash, 'A/C', -320, 937, -123, 7)
  for (let i = 0; i < 2; i++) {
    let z = -112 - 20 * i
    face(dash, 'Cable control track', voids, -327, 869, z, 7, 90, 5)
    face(dash, 'Slide grip', grey, -319, 851 + i * 33, z, 16, 9, 15)
    for (let j = 0; j < 5; j++)
      face(dash, 'Position mark', i ? mark : j < 2 ? red : blue, -325, 830 + j * 20, z + 7, 4, 2, 2, 0.4)
  }
  face(dash, 'Hazard switch', red, -338, 791, -176, 33, 18, 22, 4)
  text(dash, '!', -326, 791, -176, 10)
  for (let i = 0; i < 2; i++) face(dash, 'Column switch blank', seal, -380, 706, -456 - 46 * i, 35, 49, 31, 5)
  function vent(y, z, w, x) {
    face(dash, 'Vent surround', grey, x, y, z, w + 8, 78, 50, 8)
    face(dash, 'Vent throat', voids, x + 23, y, z, w, 66, 10, 4)
    for (let d = -2; d <= 2; d++)
      face(dash, 'Louvre', coal, x + 29, y + 11 * d, z, w - 7, 4, 14, 1.6).rotation.z = 0.24
    face(dash, 'Air tab', graphite, x + 37, y, z, 26, 8, 10)
  }
  for (let s of [-1, 1]) {
    vent(813, s * 560, 88, -413)
    vent(804, 14 + s * 51, 91, -385)
    for (let i = 0; i < 5; i++)
      box(dash, 'Side defroster', seal, [-533, 894, s * (510 + i * 14)], [90, 5, 7], 2)
  }
  face(dash, 'Centre fascia', grey, -415, 765, 14, 225, 303, 76, 18)
  face(dash, 'Centre upper cubby', voids, -375, 871, 14, 194, 49, 5)
  face(dash, 'Cubby lip', coal, -369, 848, 14, 199, 9, 20)
  face(dash, 'Radio aperture rim', graphite, -370, 709, 14, 205, 75, 21)
  face(dash, 'Radio delete plate', black, -358, 709, 14, 180, 52, 6)
  face(dash, 'DIN inset', coal, -354, 709, 14, 150, 35, 4)
  for (let z of [-67, 95]) ax(dash, 'Radio fastener', satin, -355, 709, z, 4, 4)
  face(dash, 'Ashtray pocket', black, -368, 648, 43, 123, 41, 24, 6)
  face(dash, 'Ashtray lid', coal, -354, 648, 43, 111, 31, 10, 4)
  face(dash, 'Ashtray grip', satin, -349, 653, 43, 67, 4)
  ax(dash, '12 V rim', satin, -377, 648, -52, 19, 19)
  ax(dash, '12 V lighter', black, -358, 648, -52, 15, 16)
  face(dash, 'Fuse panel', graphite, -483, 603, -496, 132, 81, 41, 7)
  for (let j = 0; j < 8; j++) face(dash, 'Blade fuse', j % 2 ? red : blue, -461, 610, -445 - j * 14, 9, 18, 5)
  face(dash, 'Fuse cover', coal, -453, 604, -496, 126, 70, 10)
  face(dash, 'Bonnet release lever', black, -400, 637, -569, 52, 21, 43, 4)
  cyl(dash, 'Dash support tube', steel, [-623, 740, -596], [-623, 740, 596], 19)
  for (let z of [-531, -281, 172, 533]) cyl(dash, 'Carrier tab', satin, [-625, 740, z], [-799, 767, z], 12)
  // Figure 80A: glove lid pivots, lower stay, ashtray carrier and open console.
  for (const side of [-1, 1]) {
    const z = 319 + side * 137
    cyl(dash, 'Glove lid hinge pin', steel, [-421, 606, z - 24], [-421, 606, z + 24], 5)
    face(dash, 'Lid hinge', graphite, -431, 613, z, 49, 26, 13)
    face(dash, 'Ashtray guide', satin, -415, 656, 43 + side * 53, 6, 17, 81)
    face(dash, 'Panel mounting bracket', steel, -522, 687, side * 105, 13, 146, 41)
    ax(dash, 'Lower panel screw', satin, -390, 632, 14 + side * 93, 5, 6)
    const wall = face(dash, 'Console cheek', coal, -248, 387, side * 99, 9, 92, 264, 4)
    wall.rotation.z = -0.16
    box(dash, 'Console mounting ear', graphite, [-198, 355, side * 105], [42, 5, 31], 2)
    cyl(dash, 'Console fixing', satin, [-198, 354, side * 111], [-198, 362, side * 111], 5, 6)
  }
  face(dash, 'Console channel', graphite, -201, 352, 0, 195, 9, 293, 4)
  face(dash, 'Forward console pocket', voids, -282, 361, 0, 181, 12, 134, 4)
  face(dash, 'Pocket end wall', coal, -346, 424, 0, 194, 127, 13, 5)
  face(dash, 'Facia lower strut', coal, -394, 546, 0, 205, 137, 37, 10)
  face(dash, 'Blank accessory panel', graphite, -369, 550, 0, 172, 86, 25, 7)
  face(dash, 'Lower cubby recess', voids, -354, 550, 0, 150, 63, 6)
  box(dash, 'Console lip', coal, [-346, 515, 0], [38, 8, 175], 3)
  for (let z of [-106, -7, 92]) ax(dash, 'Stay fastener', steel, -363, 500, z, 4, 7)
  // Air handling and cable controls behind the fascia.
  box(duct, 'Heater case', graphite, [-619, 683, 30], [187, 193, 226], 25)
  box(duct, 'Heater matrix', satin, [-608, 698, 16], [72, 126, 173], 7)
  box(duct, 'Evaporator box', coal, [-624, 672, 215], [174, 171, 137], 15)
  ax(duct, 'Blower scroll', black, -735, 676, 358, 99, 165)
  ax(duct, 'Blower motor', satin, -576, 676, 358, 53, 63)
  box(duct, 'Recirculation flap', grey, [-652, 785, 354], [115, 14, 155], 6).rotation.z = 0.21
  const hose = (n, r, ...p) => path(duct, n, graphite, p, r, false, true)
  hose('Plenum intake', 49, [-764, 860, 350], [-694, 825, 354], [-644, 757, 354])
  for (let s of [-1, 1]) {
    hose(
      'Side register duct',
      30,
      [-632, 749, 42 * s],
      [-593, 817, 203 * s],
      [-563, 823, 502 * s],
      [-432, 813, 560 * s],
    )
    hose('Screen duct', 28, [-644, 744, 45 * s], [-700, 798, 182 * s], [-714, 876, 311 * s])
    box(duct, 'Demist funnel', black, [-711, 878, 311 * s], [44, 39, 301], 14)
    hose('Floor outlet', 30, [-603, 646, 60 * s], [-537, 599, 99 * s], [-495, 566, 141 * s])
    hose('Centre register', 33, [-565, 701, 45 * s], [-488, 774, 45 * s], [-402, 804, 14 + 51 * s])
    hose('Control cable', 3, [-346, 875, -123 + 10 * s], [-518, 849, -161 + 10 * s], [-592, 704, -81])
    hose(
      'Heater pipe',
      11,
      [-669, 689, 35 * s],
      [-831, 645, 35 * s],
      [-915, 579, 30 * s],
      [-1067, 565, 46 * s],
    )
  }
}
