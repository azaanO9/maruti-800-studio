import { Quaternion, Vector3 } from 'three'

// Reconstructed hard points in fitted body millimetres. The upper ball lies
// on the moving window reinforcement, the lower one on the fixed D-post.
// A little over 192 mm of travel leaves both the piston and its guide inside
// the tube throughout the existing 1.51-rad tailgate sweep.
export const hatchStay = {
  upper: [1266, 1214, 428],
  lower: [1410, 927, 503],
  gland: 274,
  piston: 282,
}
const vec = (...p) => new Vector3(...p)
const sides = [[1, 'L'], [-1, 'R']]
const signed = (a, s) => vec(a[0], a[1], s * a[2])

// Both joints have identity rotations in the closed assembly, so crash
// binding, service offsets and the unanimated export stay in body axes.
const axis = vec(), rest = vec()
export function poseHatchStays(joints) {
  const hinge = joints.Tailgate
  for (const [, id] of sides) {
    const barrel = joints['Hatch stay barrel ' + id], rod = joints['Hatch stay rod ' + id]
    const { socket, direction } = barrel.userData
    barrel.position.fromArray(socket).applyQuaternion(hinge.quaternion).add(hinge.position)
    axis.subVectors(barrel.position, rod.position).normalize()
    barrel.quaternion.setFromUnitVectors(rest.fromArray(direction), axis)
    rod.quaternion.copy(barrel.quaternion)
  }
}

// Read the actual stamping triangles after the transverse fit. The hat
// section of the fixed post and the glass channel have different profiles.
function plateSeat(mesh, col, row, du, dv) {
  const { attributes, userData } = mesh.geometry, w = userData.gridCols
  const point = (i, j) => vec().fromBufferAttribute(attributes.position, j * w + i)
    .applyMatrix4(mesh.matrixWorld).multiplyScalar(1000)
  return (u, v) => {
    const a = col + du * (u - 0.5), b = row + dv * (v - 0.5)
    const i = Math.floor(a), j = Math.floor(b), s = a - i, t = b - j
    const p = point(i, j), q = point(i + 1, j + 1)
    const r = s > t ? point(i + 1, j) : point(i, j + 1)
    return p.multiplyScalar(1 - Math.max(s, t)).addScaledVector(q, Math.min(s, t))
      .addScaledVector(r, Math.abs(s - t))
  }
}
function bracket(ctx, parent, s, pin, seat, upper) {
  const { grid, cyl, roundUV, satin, steel, graphite } = ctx
  const name = 'Hatch stay ' + (upper ? 'upper ' : 'lower ')
  const normal = (u, v) => {
    const a = seat(u + 0.025, v).sub(seat(u - 0.025, v))
    const b = seat(u, v + 0.025).sub(seat(u, v - 0.025))
    const n = a.cross(b).normalize()
    return n.z * s < 0 ? n : n.negate()
  }
  const face = (u, v) => seat(u, v).addScaledVector(normal(u, v), 2.2)
  const plate = grid(parent, name + 'mount', graphite, 24, 10, (u, v) =>
    face(...roundUV(u, v, 0.135, 0.34)).toArray(), normal(0.5, 0.5).toArray())
  plate.geometry.userData.mm = 2.7
  for (const u of [0.155, 0.845]) {
    const p = face(u, 0.5), n = normal(u, 0.5)
    const h = a => p.clone().addScaledVector(n, a).toArray()
    cyl(parent, name + 'washer', satin, h(-0.8), h(1), 5.9, 18, 5.6)
    cyl(parent, name + 'bolt', steel, h(0.7), h(4), 4.7, 6)
    cyl(parent, name + 'bolt chamfer', steel, h(3.8), h(4.4), 4.72, 6, 4.05)
  }
  const hz = z => [pin.x, pin.y, pin.z + s * z]
  const base = seat(0.5, 0.5), neck = vec(...hz(16))
  // Two shoulders pressed into the bracket carry the ball stud. Its axis
  // points inboard, leaving the socket free to turn as the lid rises.
  cyl(parent, name + 'pedestal', graphite, base.toArray(), neck.toArray(), 9.1, 20, 7)
  cyl(parent, name + 'stud boss', graphite, hz(18), hz(13.5), 7.2, 20, 6.7)
  cyl(parent, name + 'stud nut', satin, hz(13.7), hz(10.7), 6, 6)
  cyl(parent, name + 'stud', steel, hz(11), hz(2), 3.85, 18, 3.4)
}

function strut(ctx, side, id, upper, lower) {
  const { group, joints, cyl, grid, seal, graphite, satin, chrome, black } = ctx
  const { gland, piston } = hatchStay
  const unit = name => (joints[name + id] = group(name + id))
  const barrel = unit('Hatch stay barrel '), rod = unit('Hatch stay rod ')
  const shaft = (g, name, mat, a, b, r, r2 = r) =>
    cyl(g, 'Hatch stay ' + name, mat, [0, a, 0], [0, b, 0], r, 24, r2)
  // Open bores, rolled hems and an annular rod scraper. No scaling is used
  // on either half of the mechanism.
  function sleeve(name, mat, a, b, r, bore) {
    const shell = grid(barrel, 'Hatch stay ' + name, mat, 28, 4, (u, v) => {
      const t = u * Math.PI * 2
      return [r * Math.cos(t), -a - v * (b - a), r * Math.sin(t)]
    }, [-1, 0, 0])
    shell.geometry.userData.mm = r - bore
  }
  for (const [g, d] of [[barrel, -1], [rod, 1]]) {
    const z = a => [0, 0, side * a]
    cyl(g, 'Hatch stay socket', graphite, z(-6.7), z(6.7), 9.55, 24)
    cyl(g, 'Hatch stay socket crown', graphite, z(-6.55), z(-8.2), 9.52, 24, 7.7)
    cyl(g, 'Hatch stay socket lip', graphite, z(6.55), z(7.9), 9.54, 24, 8.2)
    cyl(g, 'Hatch stay retainer', satin, z(-8.1), z(-8.9), 5, 20, 4.5)
    cyl(g, 'Hatch stay retainer button', seal, z(-8.7), z(-9.55), 3.1, 20, 2.8)
    shaft(g, 'eye neck', graphite, d * 6, d * 17, 7, 5.9)
    shaft(g, 'eye collar', black, d * 16.8, d * 20, 6.4)
  }
  shaft(barrel, 'weld cap', graphite, -19.5, -24, 6.4, 9.6)
  shaft(barrel, 'end plug', graphite, -23.9, -27.5, 9.64)
  sleeve('pressure tube', graphite, 27, gland - 9, 9.55, 8.05)
  sleeve('rolled end', black, 28.8, 32, 9.89, 9.3)
  sleeve('neck crimp', black, gland - 17.8, gland - 15.1, 9.85, 9.25)
  sleeve('guide', graphite, gland - 9.5, gland - 4, 9.83, 4.4)
  sleeve('guide ring', satin, gland - 4.4, gland - 2.6, 8.85, 4.35)
  sleeve('wiper seal', seal, gland - 2.9, gland, 6.92, 4.14)
  shaft(rod, 'locknut', satin, 19.8, 23.2, 5.8, 5.2)
  shaft(rod, 'piston rod', chrome, 22.8, piston - 3, 4)
  shaft(rod, 'piston', satin, piston - 6, piston, 7.45)
  const direction = upper.clone().sub(lower).normalize()
  const orientation = new Quaternion().setFromUnitVectors(vec(0, 1, 0), direction)
  for (const g of [barrel, rod]) {
    for (const o of g.children) {
      o.position.applyQuaternion(orientation)
      o.quaternion.premultiply(orientation)
    }
    g.position.copy(g === barrel ? upper : lower)
  }
  barrel.userData.socket = upper.clone().sub(ctx.boot.position).toArray()
  barrel.userData.direction = direction.toArray()
}

export function buildHatchStays(ctx) {
  const { car, boot } = ctx
  car.updateMatrixWorld(true)
  const channel = boot.getObjectByName('Hatch window reinforcement')
  const posts = []
  car.traverse(o => { if (o.name === 'Rear aperture return') posts.push(o) })
  for (const [s, id] of sides) {
    const upper = signed(hatchStay.upper, s), lower = signed(hatchStay.lower, s)
    const post = posts.find(o => plateSeat(o, 14, 8, 1, 1)(0.5, 0.5).z * s > 0)
    bracket(ctx, car, s, lower, plateSeat(post, 14, s > 0 ? 8.5 : 2.5, 1.50, 0.76 * s), false)
    bracket(ctx, boot, s, upper, plateSeat(channel, s > 0 ? 403 : 161, 9, s * 8.7, 2.55), true)
    strut(ctx, s, id, upper, lower)
  }
}
