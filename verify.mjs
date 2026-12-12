import { Vehicle, dt, hills, height, setHumpScale } from './physics.mjs'
import assert from 'node:assert/strict'

const run = (course, speed, seconds, controls = {}, setup = () => {}) => {
  let v = new Vehicle(course, speed)
  setup(v)
  let roll = 0,
    yaw = 0,
    free = false
  for (let i = 0; i < seconds / dt; i++) {
    v.step(typeof controls === 'function' ? controls(v) : controls)
    roll = Math.max(roll, Math.abs(v.roll))
    yaw = Math.max(yaw, Math.abs(v.yaw))
    if (v.loads.some((x) => x === 0)) free = true
    for (let a of [
      v.x,
      v.z,
      v.roll,
      v.pitch,
      v.heave,
      v.u,
      v.v,
      v.rate,
      v.rpm,
      ...v.loads,
      ...v.spins,
      ...v.compressions,
    ])
      assert.ok(Number.isFinite(a), course + ' must stay finite')
    assert.ok(Math.abs(v.roll) < 0.75 && Math.abs(v.pitch) < 0.75, 'excessive attitude')
    assert.ok(v.loads.every((x) => x >= 0))
  }
  assert.ok(v.cage.p.every(Number.isFinite))
  return { v, roll, yaw, free }
}
const level = run('Course', 0, 2).v
assert.ok(Math.abs(level.loads.reduce((a, b) => a + b) - level.mass * 9.81) < 0.0001)
assert.ok(Math.abs(level.distance) < 1e-7)
const accel = run('Course', 0, 4, { up: true }).v
assert.ok(accel.u > 8 && accel.gear >= 2 && accel.loads[2] > level.loads[2])
const reverse = run('Course', 0, 2, { down: true }).v
assert.ok(reverse.gear === -1 && reverse.u < -2)
const left = run('Course', 0, 2, { turn: 1, up: true })
const right = run('Course', 0, 2, { turn: -1, up: true })
assert.ok(left.yaw > 0.25 && left.roll > 0.01 && Math.abs(left.v.z + right.v.z) < 0.001)
function stopDistance(mu) {
  const v = new Vehicle('Flat', 60)
  v.road = mu
  for (let i = 0; i < 15 / dt && v.u > 0.2; i++) v.step({ brake: true })
  assert.ok(v.u <= 0.2 && v.loads[0] > level.loads[0])
  return v.distance
}
const dry = stopDistance(1),
  slippery = stopDistance(0.45)
assert.ok(slippery > dry * 1.4)
console.log('Model braking distance (m)', { dry, slippery })
for (let [x, z, w, , h] of hills) {
  assert.ok(Math.abs(height(x, z) - h) < 1e-6)
  assert.ok(height(x + w, z) < 1e-6)
}
for (let scale of [0.5, 1, 1.5]) {
  setHumpScale(scale)
  let { v, roll, free } = run('Bumps', 55, 4.5)
  assert.ok(v.travelPeak > 0.015 && roll > 0.005)
  if (scale >= 1) assert.ok(free, 'short obstacle should unload a wheel')
  assert.ok(!v.contacts.length)
  console.log('Bumps', { scale, travel: v.travelPeak, peakG: v.peakG, roll })
}
setHumpScale(1)
const { v: mirrors } = run('Mirror', 45, 3.3)
assert.deepEqual(
  mirrors.contacts.map((m) => m.mirror),
  ['L', 'R'],
)
assert.ok(mirrors.impact === 0 && mirrors.cage.damage === 0)
const { v: head } = run('Barrier', 50, 3.6)
const { v: slow } = run('Barrier', 25, 5)
const { v: fast } = run('Barrier', 90, 3.6)
const offset = run('Offset', 50, 3.6)
assert.ok(head.contacts[0].width > 1 && head.contacts[0].nx > 0.99)
assert.ok(Math.abs(head.yaw) < 0.01 && offset.yaw > 0.2)
assert.ok(head.cage.damage > slow.cage.damage && fast.cage.damage > head.cage.damage)
assert.ok(fast.fault === 1 && fast.rpm < 1)
assert.ok(fast.wheelDamage.some((x) => x > 0.25))
console.log(
  'Frontal permanent displacement (m)',
  [slow, head, fast].map((v) => v.cage.damage),
)
head.repair()
assert.ok(head.cage.damage === 0 && head.fault === 0 && head.contacts.length === 0)
console.log('Vehicle checks passed')
