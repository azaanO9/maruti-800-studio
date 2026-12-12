// SI units. Local forward is -X and left is +Z. Local modelling units are mm.
const { hypot, abs, sign, cos, sin, atan2, PI, min, max, sqrt } = Math
const clip = (x, a, b) => min(b, max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t
const curve = [
  [0, 36],
  [850, 45],
  [1600, 53],
  [3000, 62],
  [3600, 61],
  [4500, 59],
  [5000, 56],
  [6000, 53.4],
  [6400, 0],
]
export function torque(rpm) {
  for (let i = 1; i < curve.length; i++)
    if (rpm <= curve[i][0]) {
      let [a, b] = curve[i - 1],
        [c, d] = curve[i]
      return lerp(b, d, (rpm - a) / (c - a))
    }
  return 0
}
// x, z, half length, half width, nominal rise, fractional flat top.
// The renderer and all four tire envelopes use the same profiles.
export const hills = [
  [-9, 0, 1.8, 3, 0.075, 0],
  [-18, 0, 0.48, 3, 0.055, 0.08],
  [-26, 1.2, 1.4, 1.2, 0.093, 0],
  [-32, -1.2, 1.4, 1.2, 0.093, 0],
  [-42, 0, 0.51, 3, 0.054, 0.15],
  [-44.8, 0, 0.51, 3, 0.054, 0.15],
  [-56, 0, 3.15, 3, 0.125, 0.54],
]
const rises = hills.map((h) => h[4])
export function setHumpScale(factor = 1) {
  let scale = Number.isFinite(factor) ? clip(factor, 0.5, 1.5) : 1
  hills.forEach((h, i) => (h[4] = rises[i] * scale))
}
export function height(x, z) {
  for (let [cx, cz, w, d, h, flat] of hills) {
    let a = abs(x - cx) / w,
      b = d - abs(z - cz)
    if (a < 1 && b > 0) {
      let end = clip(b / 0.35, 0, 1),
        phase = max(0, a - flat) / (1 - flat)
      return 0.5 * h * (1 + cos(PI * phase)) * end * end * (3 - 2 * end)
    }
  }
  return 0
}
export const obstructions = [
  [-54, -10, 2, 5],
  [-31, 13, 1, 4],
  [-12, -9, 2, 2],
  [14, 6, 1, 4],
  [-48, 22, 2, 3],
]
// A beam lattice with a plastic rest length and progressive strain limits.
// Rigid motion is integrated separately from local displacements.
const X = [-1.6675, -1.529, -1.35, -1.09, -0.84, -0.62, -0.25, 0.16, 0.54, 0.87, 1.085, 1.35, 1.54, 1.6675],
  Y = [0.2, 0.38, 0.55, 0.73, 0.91, 1.16, 1.405],
  Z = [-0.72, -0.52, -0.26, 0, 0.26, 0.52, 0.72]
const index = (i, j, k) => 3 * ((i * 7 + j) * 7 + k)
export class Cage {
  constructor() {
    this.rest = new Float32Array(X.length * 7 * 7 * 3)
    this.beams = []
    this.surface = []
    this.inside = new Uint8Array(this.rest.length)
    const active = (x, y, z) => {
      if (y > 0.56 && Math.abs(x) > 1.61) return false
      if (
        (y > 0.745 && x < -0.94) ||
        (y > 0.94 && (x < -0.62 || x > 1.36)) ||
        (y > 1.19 && (x < -0.27 || x > 1.18))
      )
        return false
      if (y >= 0.91 && Math.abs(z) > 0.55) return false
      return true
    }
    for (let i = 0; i < X.length; i++)
      for (let j = 0; j < 7; j++)
        for (let k = 0; k < 7; k++) {
          let a = index(i, j, k),
            x = X[i],
            y = Y[j],
            z = Z[k]
          this.rest.set([x, y, z], a)
          if (!active(x, y, z)) continue
          this.inside[a] = 1
          let height =
            x < -0.85
              ? 0.74 + (x + 1.67) * 0.235
              : x < -0.25
                ? 0.94 + (x + 0.85) * 0.83
                : x > 1.19
                  ? 1.41 - (x - 1.19) * 1.15
                  : 1.41
          if (
            y <= height + 0.025 &&
            (j < 3 || abs(x) < 1.61) &&
            (i == 0 || i == 13 || k == 0 || k == 6 || j == 0 || y > height - 0.2)
          )
            this.surface.push(a)
          for (let [di, dj, dk] of [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
            [1, 1, 0],
            [1, -1, 0],
            [0, 1, 1],
            [0, 1, -1],
            [1, 0, 1],
            [1, 0, -1],
            [1, 1, 1],
            [1, -1, -1],
            [1, 1, -1],
            [1, -1, 1],
          ]) {
            if (i + di >= X.length || j + dj < 0 || j + dj > 6 || k + dk < 0 || k + dk > 6) continue
            if (!active(X[i + di], Y[j + dj], Z[k + dk])) continue
            let b = index(i + di, j + dj, k + dk),
              l = hypot(X[i + di] - x, Y[j + dj] - y, Z[k + dk] - z)
            this.beams.push({
              a,
              b,
              l,
              base: l,
              yield: abs(x) > 1.07 ? 0.071 : 0.15,
              stiffness: abs(x) > 1.07 ? 1010 : y < 0.4 ? 1880 : 1550,
            })
          }
        }
    this.proxy = []
    for (let i = 0; i < this.rest.length; i += 3)
      if (!this.inside[i]) {
        let best = Infinity,
          target = 0
        for (let j = 0; j < this.rest.length; j += 3)
          if (this.inside[j]) {
            let d = hypot(
              this.rest[i] - this.rest[j],
              this.rest[i + 1] - this.rest[j + 1],
              this.rest[i + 2] - this.rest[j + 2],
            )
            if (d < best) {
              best = d
              target = j
            }
          }
        this.proxy.push([i, target])
      }
    this.p = this.rest.slice()
    this.v = new Float32Array(this.rest.length)
    this.anchor = this.p.slice()
    this.activity = 0
    this.damage = 0
    this.version = 0
  }
  hit(x, y, z, nx, nz, speed) {
    if (speed < 1.25) return
    let impulse = min(19, speed),
      radius = 0.29 + min(0.77, speed * 0.039)
    for (let i = 0; i < this.p.length; i += 3) {
      if (!this.inside[i]) continue
      let dx = this.p[i] - x,
        dy = this.p[i + 1] - y,
        dz = this.p[i + 2] - z
      let w = max(0, 1 - (dx * dx + 1.2 * dy * dy + dz * dz) / (radius * radius)) ** 2
      let k = w * impulse
      this.v[i] += nx * k
      this.v[i + 2] += nz * k
      this.v[i + 1] += k * ((this.rest[i + 1] > 0.53 ? 0.32 : -0.07) + 0.22 * sin(i * 91))
    }
    this.activity = 1.25
  }
  step(dt) {
    if (this.activity <= 0) return
    this.activity = max(0, this.activity - dt)
    const p = this.p,
      v = this.v,
      r = this.rest,
      a = this.anchor
    for (let i = 0; i < p.length; i++) {
      let d = p[i] - a[i],
        threshold = abs(r[i - (i % 3)]) > 1.07 ? 0.027 : 0.085
      if (abs(d) > threshold) a[i] += sign(d) * (abs(d) - threshold) * 0.59
      v[i] += dt * (-1260 * (p[i] - a[i]) - 21 * v[i])
    }
    for (let b of this.beams) {
      let i = b.a,
        j = b.b,
        x = p[j] - p[i],
        y = p[j + 1] - p[i + 1],
        z = p[j + 2] - p[i + 2],
        l = sqrt(x * x + y * y + z * z) + 1e-7
      let strain = (l - b.l) / b.l
      if (abs(strain) > b.yield)
        b.l = clip(b.l + (l - b.l - sign(strain) * b.yield * b.l) * 0.52, b.base * 0.33, b.base * 1.64)
      let rate = ((v[j] - v[i]) * x + (v[j + 1] - v[i + 1]) * y + (v[j + 2] - v[i + 2]) * z) / l
      let f = (dt * (b.stiffness * (l - b.l) + 8 * rate)) / l
      v[i] += x * f
      v[j] -= x * f
      v[i + 1] += y * f
      v[j + 1] -= y * f
      v[i + 2] += z * f
      v[j + 2] -= z * f
    }
    for (let i = 0; i < p.length; i++) {
      p[i] = clip(p[i] + v[i] * dt, r[i] - 0.78, r[i] + 0.78)
      this.damage = max(this.damage, abs(a[i] - r[i]))
      if (this.activity <= 0) v[i] = 0
    }
    for (let [i, j] of this.proxy)
      for (let k = 0; k < 3; k++) this.p[i + k] = r[i + k] + this.p[j + k] - r[j + k]
    this.version++
  }
  // Binding coefficients for trilinear interpolation. Shared by all render modes.
  bind(x, y, z) {
    let i = 0,
      j = 0,
      k = 0
    while (i < 12 && x > X[i + 1]) i++
    while (j < 5 && y > Y[j + 1]) j++
    while (k < 5 && z > Z[k + 1]) k++
    return [
      index(i, j, k),
      clip((x - X[i]) / (X[i + 1] - X[i]), 0, 1),
      clip((y - Y[j]) / (Y[j + 1] - Y[j]), 0, 1),
      clip((z - Z[k]) / (Z[k + 1] - Z[k]), 0, 1),
    ]
  }
}
export const dt = 1 / 240
// Unsprung wheel and compliant tire motion, in SI units. This is a
// deliberately reduced vehicle model, not a full finite-element car.
// Static load split and spring and tire coefficients are estimates.
const radius = 0.26,
  gravity = 9.81,
  unsprung = 19,
  cog = 1.09 - 2.175 * 0.42
// Arcade road-speed envelopes. No claim about gear or final drive ratios.
const limits = [0, 30, 50, 90, 111, 143]
function revs(speed, gear) {
  return Math.min(6450, 890 + (4910 * Math.abs(speed) * 3.6) / limits[Math.abs(gear)])
}
const inertia = 725
const zeros = () => [0, 0, 0, 0]
const travelSamples = [-0.16, -0.08, 0, 0.08, 0.16].map((x) => [x, radius - sqrt(radius ** 2 - x ** 2)])
function envelope(x, z, c, s) {
  let road = 0
  for (let [offset, loss] of travelSamples) road = max(road, height(x - offset * c, z + offset * s) - loss)
  return road
}
export class Vehicle {
  constructor(course = 'Barrier', speed = 0, offset = 0) {
    this.mass = 665
    this.x = this.yaw = this.rate = this.steer = this.v = 0
    this.z = offset
    this.u = speed / 3.6
    this.course = course
    this.gear = 1
    while (this.gear < 5 && this.u * 3.6 > limits[this.gear]) this.gear++
    this.rpm = revs(this.u, this.gear)
    this.shift = this.spin = this.clock = this.throttle = 0
    this.braking = false
    this.pitch = this.roll = this.heave = this.vp = this.vr = this.vh = 0
    this.compressions = zeros()
    this.loads = zeros()
    this.slips = zeros()
    this.spins = zeros()
    this.omega = zeros().fill(this.u / radius)
    this.hubY = zeros()
    this.hubSpeed = zeros()
    this.previousRoad = zeros()
    this.travelPeak = this.peakG = 0
    this.road = 1
    this.ax = this.ay = this.distance = 0
    this.contactIndex = 0
    this.repair()
    this.boxes =
      course == 'Barrier'
        ? [[-18, 0, 0.45, 3.8]]
        : course == 'Offset'
          ? [[-18, -1.67, 0.45, 1.67]]
          : course == 'Course'
            ? obstructions
            : course == 'Mirror'
              ? [
                  [-16, 0.967, 0.1, 0.19],
                  [-26, -0.967, 0.1, 0.19],
                ]
              : []
  }
  repair() {
    this.contacts = []
    this.lostMirrors = new Set()
    this.cage = new Cage()
    this.lastHit = -1
    this.crush = this.fault = this.impact = 0
    this.wheelDamage = zeros()
  }
  emit(x, y, z, nx, nz, speed, width, mirror = null) {
    this.contacts.push({
      id: ++this.contactIndex,
      time: this.clock,
      x,
      y,
      z,
      nx,
      ny: 0,
      nz,
      speed,
      width,
      mirror,
    })
    if (this.contacts.length > 32) this.contacts.shift()
  }
  powertrain(key) {
    let reverse = key.down && !key.up && this.u < 0.18
    this.braking = !!(key.brake || (key.down && this.u >= 0.18) || (key.up && this.u <= -0.18))
    let demand = this.braking ? 0 : key.up || reverse ? 1 : 0
    this.throttle += clip(demand - this.throttle, -dt * 12, dt * 6)
    if (reverse) this.gear = -1
    else if (this.gear < 0 && key.up) this.gear = 1
    let wheelSpeed = abs(this.omega[0] + this.omega[1]) * 0.5
    let rpm = revs(wheelSpeed * radius, this.gear)
    let target = max(890 + this.throttle * 700, rpm)
    this.rpm += dt * 14 * ((this.fault >= 1 ? 0 : min(target, 6550)) - this.rpm)
    this.shift -= dt
    if (this.gear > 0 && this.shift <= 0) {
      if (this.gear < 5 && abs(this.u) * 3.6 > limits[this.gear]) {
        this.gear++
        this.shift = 0.295
      } else if (this.gear > 1 && abs(this.u) * 3.6 < limits[this.gear - 1] * 0.64) {
        this.gear--
        this.shift = 0.23
      }
    }
    const pedal = this.braking ? 0 : this.throttle
    return (
      (torque(this.rpm) * pedal * (1 - this.fault) * sign(this.gear) -
        (1 - pedal) * Math.tanh(this.u) * min(9, rpm * 0.002)) *
      min(15.5, (this.rpm * PI) / 30 / max(1, wheelSpeed)) *
      0.85 *
      (this.shift > 0 ? 0.025 : 1)
    )
  }
  step(key = {}) {
    this.clock += dt
    let { u, v, rate, mass: m } = this,
      c = cos(this.yaw),
      s = sin(this.yaw),
      mu = clip(this.road, 0.1, 1.6)
    let steer = (key.turn || 0) * min(0.567, 1.42 / (1 + 0.19 * abs(u)))
    this.steer += clip(steer - this.steer, -dt * 1.59, dt * 1.59)
    let engine = this.powertrain(key)
    let long = -0.426 * u * abs(u) - m * 0.143 * Math.tanh(4 * u),
      lat = 0,
      moment = 0
    let sprung = m - 4 * unsprung,
      lift = 0,
      torquePitch = 0,
      torqueRoll = 0
    const old = this.compressions.slice()
    for (let i = 0; i < 4; i++) {
      let front = i < 2,
        A = front ? 1.09 : -1.085,
        arm = A - cog,
        B = (i % 2 ? -1 : 1) * (front ? 0.6075 : 0.6),
        staticLoad = m * gravity * (front ? 0.29 : 0.21)
      let x = this.x - A * c + B * s,
        z = this.z + A * s + B * c
      let road = this.course == 'Bumps' ? envelope(x, z, c, s) : 0,
        dam = this.wheelDamage[i]
      let h = this.hubY[i] - this.heave - A * this.pitch - B * this.roll
      let dh = this.hubSpeed[i] - this.vh - arm * this.vp - B * this.vr
      let antiRoll = (old[i] - old[i ^ 1]) * (front ? 3970 : 2250)
      let spring =
        (front ? 16100 : 13400) * h +
        (dh > 0 ? 930 : 1520) * dh +
        antiRoll +
        max(0, h - 0.064) * 119000 +
        min(0, h + 0.084) * 116000
      let tireDeflection = road - this.hubY[i],
        roadSpeed = (road - this.previousRoad[i]) / dt
      this.previousRoad[i] = road
      let normal = clip(staticLoad + tireDeflection * 150000 + 297 * (roadSpeed - this.hubSpeed[i]), 0, 25500)
      this.hubSpeed[i] += (dt * (normal - staticLoad - spring)) / unsprung
      this.hubY[i] += dt * this.hubSpeed[i]
      this.compressions[i] = h
      this.travelPeak = max(this.travelPeak, abs(h))
      this.loads[i] = normal
      lift += spring
      torquePitch += spring * arm
      torqueRoll += spring * B
      // Road-normal component along the ramp transfers energy out of the driveline.
      if (road > 0 && abs(roadSpeed) > 0) long -= normal * clip((roadSpeed * u) / (u * u + 1), -0.36, 0.36)
      let theta = front ? Math.atan(Math.tan(this.steer) / (1 - (B * Math.tan(this.steer)) / 2.175)) : 0
      theta += dam * sign(B) * 0.11
      let l = u - rate * B,
        t = v + rate * arm,
        ct = cos(theta),
        st = sin(theta),
        lv = l * ct + t * st,
        tv = t * ct - l * st
      let limit = mu * normal * (1 - 0.61 * dam) * clip(1.11 - (0.11 * normal) / staticLoad, 0.75, 1.12)
      // Semi-implicit rolling contact. Integrate wheel rotation separately so
      // unloaded wheels can spin and rear wheels can lock with the handbrake.
      const I = front ? 1.16 : 0.91
      let free = this.omega[i] + ((front ? engine * 0.5 : 0) * dt) / I
      let brakeMoment = (this.braking ? (front ? 544 : 292) : 0) + (!front && key.hand ? 833 : 0) + dam * 49
      let rolling = free - clip(free, (-brakeMoment * dt) / I, (brakeMoment * dt) / I)
      let stiffness = (front ? 23300 : 19700) / max(1.2, abs(lv))
      let force = ((rolling * radius - lv) * stiffness) / (1 + (dt * radius * radius * stiffness) / I)
      let slip = atan2(tv, max(abs(lv), 1.32))
      let lateral = -limit * Math.tanh(8.9 * slip) * (!front && key.hand ? 0.17 : 1)
      let scale = min(1, limit / (hypot(force, lateral) + 1e-6))
      force *= scale
      lateral *= scale
      let driven = free - (dt * force * radius) / I
      this.omega[i] = clip(driven - clip(driven, (-brakeMoment * dt) / I, (brakeMoment * dt) / I), -215, 215)
      this.spins[i] += this.omega[i] * dt
      this.slips[i] = hypot(this.omega[i] * radius - lv, tv)
      let a = force * ct - lateral * st,
        b = force * st + lateral * ct
      long += a
      lat += b
      moment += arm * b - B * a
    }
    this.ax = long / m
    this.ay = lat / m
    this.peakG = max(this.peakG, abs(lift) / (sprung * gravity))
    this.vh += (lift / sprung) * dt
    this.vp += (dt * (torquePitch + long * 0.405)) / 613
    this.vr += (dt * (torqueRoll + lat * 0.382)) / 212
    this.pitch += this.vp * dt
    this.roll += this.vr * dt
    this.heave += (this.vh - cog * this.vp) * dt
    this.u += this.ax * dt
    this.v += this.ay * dt
    this.rate += (moment * dt) / inertia
    // Rotate velocities through the yaw increment without adding Euler energy.
    let delta = this.rate * dt,
      f = this.u,
      b = this.v
    this.yaw += delta
    this.u = f * cos(delta) + b * sin(delta)
    this.v = b * cos(delta) - f * sin(delta)
    c = cos(this.yaw)
    s = sin(this.yaw)
    this.x += (-this.u * c + (this.v - this.rate * cog) * s) * dt
    this.z += (this.u * s + (this.v - this.rate * cog) * c) * dt
    this.spin = this.spins.reduce((sum, x) => sum + x, 0) * 0.25
    this.distance += abs(this.u) * dt
    for (let [x, z, w, h] of this.boxes)
      if (abs(this.x - x) < w + 2 && abs(this.z - z) < h + 2) this.contact(x, z, w, h, c, s)
    for (let n of [-1, 1]) {
      if (this.x * n > 78) this.contact(81 * n, 0, 1, 42, c, s)
      if (this.z * n > 38) this.contact(0, 41 * n, 81, 1, c, s)
    }
    this.cage.step(dt)
  }
  contact(bx, bz, w, h, c, s) {
    // A protruding mirror shears independently and does not stop the vehicle.
    for (let side of [-1, 1]) {
      let id = side > 0 ? 'L' : 'R'
      if (this.lostMirrors.has(id)) continue
      let x = -0.58,
        z = 0.798 * side
      let a = this.x + x * c + z * s - bx,
        b = this.z - x * s + z * c - bz
      let dx = w + 0.047 - abs(a),
        dz = h + 0.043 - abs(b)
      if (dx > 0 && dz > 0) {
        let mx = dx < dz ? sign(a) : 0,
          mz = dx < dz ? 0 : sign(b)
        let nx = mx * c - mz * s,
          nz = mx * s + mz * c
        let speed = (this.u - this.rate * z) * nx - (this.v - this.rate * (x + cog)) * nz
        if (speed > 1.45) {
          this.lostMirrors.add(id)
          this.emit(x, 0.989, z, nx, nz, speed, 0.082, id)
        }
      }
    }
    let left = Infinity,
      right = -Infinity
    let p = this.cage.p,
      deep = 0,
      nx,
      nz,
      cx = 0,
      cy = 0,
      cz = 0,
      num = 0
    for (let i of this.cage.surface) {
      let x = p[i],
        y = p[i + 1],
        z = p[i + 2],
        a = this.x + x * c + z * s - bx,
        b = this.z - x * s + z * c - bz
      let dx = w - abs(a),
        dz = h - abs(b),
        d = min(dx, dz)
      if (d <= 0) continue
      if (d > deep + 0.006) {
        left = Infinity
        right = -Infinity
        cx = cy = cz = num = 0
      }
      if (d >= deep - 0.006) {
        left = min(left, dx < dz ? b : a)
        right = max(right, dx < dz ? b : a)
        cx += x
        cy += y
        cz += z
        num++
      }
      if (d > deep) {
        deep = d
        nx = dx < dz ? sign(a) : 0
        nz = dx < dz ? 0 : sign(b)
      }
    }
    if (!num) return
    cx /= num
    cy /= num
    cz /= num
    let f = -nx * c + nz * s,
      l = nx * s + nz * c,
      arm = -(cx + cog) * l - cz * f,
      approach = -(f * this.u + l * this.v + arm * this.rate)
    this.x += nx * deep
    this.z += nz * deep
    if (approach < 0.01) return
    let dv =
      (approach * (1.045 + 0.13 * Math.exp(-approach * 0.22))) / (1 + (this.mass * arm * arm) / inertia)
    this.u += f * dv
    this.v += l * dv
    this.rate += (arm * dv * this.mass) / inertia
    let tangent = this.u * l - this.v * f
    let drag = clip(-tangent, -dv * 0.29, dv * 0.29)
    this.u += drag * l
    this.v -= drag * f
    if (approach > 1.25) {
      let width = clip(right - left, 0.03, 1.44)
      this.emit(cx, cy, cz, -f, l, approach, width)
      for (let i = 0; i < 4; i++) {
        let x = i < 2 ? -1.09 : 1.085,
          z = i % 2 ? -0.61 : 0.61
        let range = hypot(cx - x, max(0, abs(cz - z) - width * 0.45))
        if (range < 0.85)
          this.wheelDamage[i] = clip(
            this.wheelDamage[i] + (1 - range / 0.85) * max(0, approach - 4) * 0.094,
            0,
            1,
          )
      }
      this.lastHit = this.clock
      this.impact = max(this.impact, approach * 3.6)
      this.vp += f * dv * 0.072
      this.vr += l * dv * 0.14
      let head = abs(cz) < 0.24 && width > 1 && abs(f) > 0.89
      for (let i of head ? [-0.49, 0, 0.49] : [cz])
        this.cage.hit(cx, cy, i, -f, l, approach * (head ? 0.83 : 1))
      if (cx < -0.93) this.fault = min(1, this.fault + max(0, approach - 6) * 0.069)
    }
  }
}
