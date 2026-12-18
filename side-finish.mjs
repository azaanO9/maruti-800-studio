// Exterior hardware in assembled mm. Keep every moving part on its original
// hinge and leave the door glass independent for the regulator and damage rig.
export function sideHardware(ctx) {
  const {
    car, joints, width, cutX, grid, box, cyl, path, seq, mat, roundUV,
    seal, graphite, black, satin, chrome, voids, rear, cubic, smooth, L,
  } = ctx
  const { cos, sin, PI, abs, min, max, pow } = Math
  const silvering = mat('Mirror silvering', 0xc9d6e3, 0.105, 0.88)
  const trim = mat('Side protection rubber', 0x222426, 0.49, 0.045)
  const plate = (g, name, m, n, k, point, axis, gauge) => {
    const obj = grid(g, name, m, n, k, point, axis)
    obj.geometry.userData.mm = gauge
    return obj
  }

  for (const s of [1, -1]) {
    const id = s === 1 ? 'L' : 'R'
    const a = joints['Front ' + id], b = joints['Rear ' + id]
    const outward = [0, 0, s]
    const side = (x, y, d = 0) => [x, y, s * (width(x, y) + d)]

    // Fixed sealing lands sit beneath the two moving shut lines. They
    // stay on the aperture when the doors open.
    const backing = (name, count, f) => {
      plate(car, name, seal, 6, count, (u,v) => {
        const [x,y] = f(v)
        return side(x + (u-.5)*17, y, -14 + 2.4*sin(PI*u))
      },outward,1.8)
    }
    backing('Pillar foot packing', 12, v => {
      const y = 896 + 42*v
      return [y<910 ? cutX(0,y) : -684+1.06*(y-910),y]
    })
    backing('Quarter aperture packing', 36, v => [1084-126*v,929+408*v])

    // Carry the hidden lower edge of the rear card insert and welt up
    // over the raised door hem. Keep the upper edge and controls fixed.
    for (const o of b.children) {
      if (!['Door card inset', 'Door card welt'].includes(o.name)) continue
      const p = o.geometry.attributes.position
      for (let i=0; i<p.count; i++) {
        const x = p.getX(i), y = p.getY(i)
        p.setY(i, y + 76*smooth((x-710)/168)*(1-smooth((y-579)/155)))
      }
      o.geometry.computeVertexNormals()
    }

    // Roll the rubber up from a flat mounting foot. The long character line
    // above it belongs to the skin's cross section, never a tube over paint.
    for (const [body, left, right] of [[car.getObjectByName('Wing ' + id), -769, cutX(0, 430) - 8],
      [a, cutX(0, 430) + 8, cutX(1, 430) - 8],
      [b, cutX(1, 430) + 8, 737]]) {
      const span = right - left
      const rub = (u, v) => {
        const edge = min(1, 12 / span)
        const t = u < .2 ? L(0, edge, u / .2)
          : u > .8 ? L(1 - edge, 1, (u - .8) / .2) : L(edge, 1 - edge, (u - .2) / .6)
        const [i, j] = roundUV(t, v, 6.8 / span, .13)
        const y = 407 + j * 53
        const x = left + span * i + (body === a ? (cutX(0,y)-cutX(0,430))*(1-i)
          : body === b ? -16*i*(1-j) : (cutX(0,y)-cutX(0,430))*i)
        const r = min(i, 1-i) * span
        const relief = cubic([[0, 0], [.06, 5.3], [.17, 10.1], [.34, 11.6], [.7, 12.2],
          [.81, 11.3], [.89, 9.6], [.95, 4.3], [1, 0]], j)
        return side(x, y, .62 + relief*smooth(r / 9))
      }
      plate(body, 'Rub strip', trim, span < 90 ? 20 : 70, 22, rub, outward, 1.65)
    }

    // Concentric gasket, ferrule and keyed plug. Both barrels are retained
    // by the moving leaf, so an open door cannot leave a lock on the pillar.
    const barrel = (g, fuel, x, y, r) => {
      const axis = d => side(x, y, d)
      const stack = (name, m, z0, z1, r0, r1 = r0) =>
        cyl(g, name, m, axis(z0), axis(z1), r*r0, 40, r*r1)
      const key = fuel ? 'Fuel ' : 'Key '
      stack(key + 'grommet', seal, -4, 2.5, 1.09, 1.06)
      stack(fuel ? 'Fuel lock' : 'Key barrel', chrome, 2.45, 4.5, 1, .95)
      stack(key + 'rim', satin, 4.45, 5.3, .94, .845)
      stack(key + 'reveal', voids, 5.27, 5.6, .71)
      stack(key + 'plug', chrome, 5.57, 6, .657)
      box(g, fuel ? 'Fuel keyway' : 'Slot', seal, axis(6.04), [r*.24,r*.96,.7], .31)
      box(g, key + 'wafer', satin, [x-1.1,y+r*.13,axis(6.48)[2]], [1.4,r*.31,.6], .24)
    }
    barrel(a, false, 127, 708, 13.4)
    if (s > 0) barrel(car.getObjectByName('Quarter L'), true, 1373, 776, 10.8)

    for (const [leaf, x, y] of [[a, 76, 774], [b, 927, 784]]) {
      // A recessed cup with a rounded perimeter, a finger well and a raised
      // paddle. The handle face is pitched with the local shoulder of the skin.
      const mount = (p, q, d) => [x + p, y + q, s * (width(x, y) - q*.091 + d)]
      const pad = (name, m, w, h, rad, off, foot, rise, stock) => {
        plate(leaf, name, m, 38, 18, (u,v) => {
          const [i, j] = roundUV(u,v,rad / w,rad / h)
          const dx = (i-.5)*w, dy = (j-.5)*h
          const corner = Math.hypot(max(0,abs(dx)-w/2+rad),max(0,abs(dy)-h/2+rad))
          const land = max(0,rad-corner)
          const lip = Math.sqrt(max(0,1-(1-min(land/5.3,1))**2))
          return mount(dx, off+dy, foot + rise*lip + 1.25*(1-(2*i-1)**2))
        }, outward, stock)
      }
      pad('Handle pocket', seal, 146, 52, 9, 0, -13.8, 4.65, 2.1)
      pad('Handle recess', voids, 136, 35, 7.5, -5, -10, 1.45, 1.15)
      pad('Pull', black, 138, 31, 8.5, 8, -5.8, 8.6, 3.5)
      for (const dir of [-1,1]) {
        box(leaf, 'Handle pivot', graphite, mount(dir*59, 8,-7.4), [11,16,16], 3)
      }
      path(leaf, 'Handle ridge', graphite,
        seq(30,t => mount((t-.5)*126, 2, 2.9 + 1.25*(1-(2*t-1)**2))), 1.35)
    }

    // The visor, moulded return, recessed packing ring and silvered glass
    // share an aperture. A rounded superellipse keeps all four radii tangent.
    const turn = .19
    const at = (w, h, depth) => [
      -579 + cos(turn)*depth + sin(turn)*w,
      988 + h*(1+.00058*w) + .018*w,
      s*(760 + cos(turn)*w - sin(turn)*depth),
    ]
    const n = 4.4
    const section = (u, v) => {
      const p = sin(PI*(u-.5))*.65 + .7*(u-.5), q = sin(PI*(v-.5))*.65 + .7*(v-.5)
      const h = pow(abs(p), n), k = pow(abs(q), n)
      return [p*pow(1-k/2,1/n),q*pow(1-h/2,1/n),(1-h)*(1-k)]
    }
    plate(a, 'Mirror shell', black, 42, 32, (u,v) => {
      const [i,j,k] = section(u,v)
      return at(81.5*i,50*j,23-63*pow(k,.485))
    }, [-1,0,0], 2.15)
    const band = (name, m, profile, gauge) =>
      plate(a, name, m, 88, profile.length - 1, (u,v) => {
        const [x,y,d] = profile[Math.round(v*(profile.length-1))]
        const c = cos(2*PI*u), h = sin(2*PI*u)
        const r = pow(pow(abs(c),n)+pow(abs(h),n),-1/n)
        return at(x*r*c,y*r*h,d)
      }, [0,0,-s],gauge)
    band('Mirror rim', black, [[81,49.5,18],[81.5,50,22],[81.5,50.1,25],
      [81,49.8,29],[80.3,49,31.8],[79.2,48,33.6],[77.8,46.7,34.2],
      [76.6,45.6,34.1],[76,45,33.4],[75.4,44.5,30.9]], 1.1)
    band('Mirror bezel', seal, [[75.9,45,29],[75.9,45,31.7],[75.4,44.6,32.8],
      [74.3,43.45,33.15],[73.7,42.85,32.8],[73.3,42.5,32],[73.1,42.3,29.4]], .85)
    plate(a, 'Mirror glass', silvering, 28, 22, (u,v) => {
      const [i,j] = section(u,v)
      return at(74*i,43*j,31.6 - .76*i*i - .29*j*j)
    },rear,2.45)

    // Filleted sail foot and rubber pivot cuff. The foot stays behind when
    // the casing separates in a side impact.
    plate(a,'Sail panel',graphite,17,18,(u,v) => {
      const [i,j] = roundUV(u,v,.092,.085)
      return side(-635 + 88*j + (103-92*j)*i, 921 + 86*j, 2.4+4.2*sin(PI*i)*sin(PI*j))
    },outward,4.7)
    const stalk = (t) => [-587 + 12*t, 939 + 19*t, s*(648+86*t)]
    cyl(a, 'Mirror base', seal, stalk(0),stalk(.25),23,32,20)
    cyl(a, 'Mirror base', black, stalk(.19),stalk(.86),19.5,32,14.5)
    cyl(a, 'Mirror base', graphite, stalk(.82),stalk(1.05),15.5,32,17)
    cyl(a, 'Mirror pivot', seal, [-575,937,s*727],[-575,954,s*727],19,32,20.2)
    cyl(a, 'Mirror pivot', black, [-575,941,s*727],[-575,957,s*727],20.3,32,21.2)
  }
}

// Fit the original pressings to the back of each moulded wheelhouse.
// Work on the structural sheets after buildBIW, before skin thickness is
// applied, so an exploded body still shows the returns and the service holes.
export function fitWheelhouseReturns({ car, smooth, bump }) {
  car.traverse(o => {
    if (!o.isMesh || !o.parent.name.startsWith('BIW • ')) return
    if (!['Toe board and dash panel', 'Wheel tub to toe panel', 'Quarter inner closing panel',
      'D post to wheel tub', 'Luggage well and rear kick-up', 'Quarter glass divider inner',
      'A post hinge inner', 'A pillar foot gusset', 'B post reinforcement', 'Plenum trough'].includes(o.name)) return
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
      if (o.name === 'Plenum trough') {
        // The trailing upstand sits under the defrost grille.
        p.setY(i, y-14*smooth((x+737-27*(z/595)**2)/28))
      } else if (o.name === 'Toe board and dash panel') {
        const jog = smooth((Math.abs(z)-339)/56)
        p.setX(i, x + jog * (37*bump((y-410)/86) + 8*bump((y-453)/73)))
      } else if (o.name === 'Wheel tub to toe panel') {
        const toe = 13 * (1-smooth((y-257)/77)) * smooth((x+865)/92)
        p.setZ(i, z - Math.sign(z) * (19+16*bump((y-311)/107)+toe))
      } else if (o.name === 'A post hinge inner' || o.name === 'A pillar foot gusset') {
        // Keep the hinge landing fixed. Pull the upper hat section in under
        // the screen surround and leave room for the rain channel return.
        const slope = smooth((y-838)/118)
        const top = smooth((y-1220)/101)
        const foot = o.name === 'A pillar foot gusset' ? 11*smooth((y-883)/62) : 0
        p.setXYZ(i, x+29*slope, y-19*top-6*bump((y-944)/61), z-Math.sign(z)*(16*slope+9*top-foot))
      } else if (o.name === 'D post to wheel tub') {
        p.setY(i, y + 39*(1-smooth((x-1197)/126)))
      } else if (o.name === 'Luggage well and rear kick-up') {
        p.setZ(i,z-Math.sign(z)*57*bump((x-770)/49)*smooth((Math.abs(z)-373)/128))
      } else if (o.name === 'Quarter glass divider inner') {
        const shift = smooth((y-1175)/121)
        p.setXYZ(i,x-17*shift,y,z-Math.sign(z)*16*shift)
      } else if (o.name === 'B post reinforcement') {
        const glass = smooth((y-889)/72)
        const centre = 220 + 57*smooth((y-891)/459)
        p.setXYZ(i, x + glass*(.32*(centre-x)+16), y, z - Math.sign(z)*glass*11)
      } else {
        const high = 166 * (1 - smooth((x-1220)/270))
        p.setY(i, y + high * (1-smooth((y-514)/323)))
      }
    }
    o.geometry.computeVertexNormals()
  })
}

export function coverPostToe({car,dash,shellInset,smooth},wind) {
  // Turn the leading edge of the scuttle up to the inside screen bead and
  // back over the plenum flange, stopping short of the defrost slots.
  const panel = dash.getObjectByName('Scuttle trim').geometry
  const p = panel.attributes.position, { gridCols:w, gridRows:h } = panel.userData
  const span = wind(1,.044)[2]
  for (let i=0; i<w; i++) {
    const z = Math.abs(p.getZ(i)), outer = smooth((z-392)/99)
    const end = 1-smooth((z-555)/27)
    const t = (z + shellInset(927)*smooth((z-255)/252))/span
    const [x,y] = wind(.5+.5*t,.044)
    const dx = x+6.8-p.getX(i), dy = y-5.8-p.getY(i)
    for(let j=0; j<h; j++) {
      const v=j/(h-1), n=j*w+i
      const lip = end*(1-smooth(v/.7))
      const fold = smooth(v/.6)*(1-smooth((v-.8)/.2))
      p.setX(n,p.getX(n)+lip*dx+outer*20*smooth(v/.94))
      p.setY(n,p.getY(n)+lip*dy+outer*7.8*fold)
    }
  }
  panel.computeVertexNormals()

  for (const s of [-1,1]) {
    // Wrap the garnish behind the screen's inner bead. The extra width
    // at the foot covers the gusset and the return on the cowl pressing.
    const garnish = car.children.find(o => o.name === 'Headlining pillar garnish'
      && o.geometry.attributes.position.getZ(0) * s > 0)
    const { gridCols:cols, gridRows:rows } = garnish.geometry.userData
    const pts = garnish.geometry.attributes.position
    for (let j=0; j<rows; j++) {
      const k = j*cols, y = pts.getY(k)
      const reach = smooth((y-888)/42)*(1-smooth((y-1210)/80))
      let t = (y-900)/416
      for (let l=0; l<3; l++) t += (y+4.6-wind(.5+.466*s,t)[1])/416
      const [x,,z] = wind(.5+.466*s,t)
      const dx = x+8-pts.getX(k), dz = z-s*(2+shellInset(y))-pts.getZ(k)
      for (let i=0; i<cols; i++) {
        const u=i/(cols-1), h=k+i
        const cover = 16*(1-smooth((y-897)/30))*smooth(u/.25)
        pts.setX(h,pts.getX(h)+dx*reach*(1-smooth(u/.30)))
        pts.setZ(h,pts.getZ(h)+dz*reach*(1-smooth(u/.165))-s*cover)
      }
    }
    garnish.geometry.computeVertexNormals()
  }
}

// A narrow pressing is crossed obliquely by the quads fanning around an
// arch. Sample the tangent of the actual styling section across that band,
// excluding the rolled panel returns. Keep the first lip normals tangent
// where two pieces of the same door meet along the waist.
export function sideNormals(ctx, residual, flushLip) {
  const { car, joints, smooth, width, cubic, belt, cutX, archSpec, F, R } = ctx
  const { abs, hypot, min } = Math
  const z = (x,y) => width(x,y) - cubic(residual,y)
  const fair = (n,k,x,y,s,blend,radius) => {
    const a = (z(x-2,y)-z(x+2,y))*.25
    const slope = t => (z(x,y-radius*t)-z(x,y+radius*t))/(2*radius*t)
    const b = radius<5 ? slope(1) : .21*slope(.67)+.34*slope(1.43)+.27*slope(2.18)+.18*slope(3.18)
    const f = blend/hypot(a,b,1), q = 1-blend
    const X = n.getX(k)*q + f*a, Y=n.getY(k)*q+f*b, Z=n.getZ(k)*q+s*f
    const mag = hypot(X,Y,Z)
    n.setXYZ(k,X/mag,Y/mag,Z/mag)
  }
  for (const s of [-1,1]) {
    const id = s>0 ? 'L' : 'R'
    for (const name of ['Wing', 'Front', 'Rear']) {
      const g = name==='Wing' ? car.getObjectByName('Wing '+id) : joints[name+' '+id]
      const skin = g.getObjectByName(name==='Wing' ? 'Wing' : name+' skin')
      const geo = skin.geometry, {gridCols:w, gridRows:h} = geo.userData
      const {position:p, normal:n} = geo.attributes
      const axle = name==='Rear' ? R : F
      const [ax,ay,e] = archSpec(axle)
      for (let k=0; k<w*h; k++) {
        const y=p.getY(k)
        if(y<422 || y>519) continue
        const x=p.getX(k)
        const shut = name==='Wing' ? cutX(0,y)-x : name==='Rear' ? x-cutX(1,y)
          : min(x-cutX(0,y),cutX(1,y)-x)
        const rho = ((abs(x-axle)/(ax+27))**e + ((y-266)/(ay+27))**e)**(1/e)
        const blend = smooth((y-422)/26)*(1-smooth((y-497)/22))
          *smooth((shut-8)/12)*smooth((rho-1.005)/.028)
        if(blend>0)fair(n,k,x,y,s,blend,6.9)
      }
      if (name==='Wing') continue
      const frame = g.getObjectByName('Window surround')
      const {position:P,normal:N}=frame.geometry.attributes
      const {gridCols:cols,gridRows:rows}=frame.geometry.userData
      for(let k=0;k<cols*rows;k++) {
        const x=P.getX(k), y=P.getY(k), gap=y-belt(x)
        if(gap>9)continue
        const at = name==='Front' ? 0 : 1
        const shut = min(x-cutX(at,y),cutX(at+1,y)-x)
        fair(N,k,x,y,s,smooth((shut-4)/14)*(1-smooth((gap-2)/7)),3.5)
      }
      flushLip(skin,k=>k>=w*(h-1))
      flushLip(frame,k=>k<cols && P.getY(k)<belt(P.getX(k))+3)
    }
  }
}
