import * as T from 'three'

// Independent, horizontally reversed rear views. Keep the offscreen pass
// inexpensive by drawing the track without the high-poly cabin or body.
export function rearViews(r, scene, rig, meshes) {
  const surfaces = []
  for (let b of meshes) {
    const centre = b.name === 'Mirror pane'
    if (!centre && b.name !== 'Mirror glass') continue
    const side = centre ? 0 : b.part.endsWith('L') ? 1 : -1
    const width = centre ? 448 : 224,
      height = centre ? 112 : 144
    const camera = new T.PerspectiveCamera(centre ? 15 : 30, width / height, 0.12, 292)
    const texture = new T.WebGLRenderTarget(width, height, { type: T.HalfFloatType })
    const material = new T.MeshBasicMaterial({ map: texture.texture, side: T.DoubleSide, color: 0xe4ecf1 })
    const geo = b.mesh.geometry
    geo.computeBoundingBox()
    const bounds = geo.boundingBox
    let span = bounds.getSize(new T.Vector3()),
      uv = []
    for (let i = 0; i < b.base.length; i += 3) {
      uv.push((b.base[i + 2] - bounds.min.z) / span.z, (b.base[i + 1] - bounds.min.y) / span.y)
    }
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    surfaces.push({ b, camera, texture, material, side })
  }
  let next = -1
  return function refresh(show, time) {
    if (!show) {
      for (let { b, material } of surfaces) if (b.mesh.material === material) b.mesh.material = b.m
      next = -1
      return
    }
    if (time < next && time > next - 0.15) return
    next = time + 0.065
    const visible = rig.visible,
      auto = r.shadowMap.autoUpdate,
      previous = r.getRenderTarget()
    rig.updateMatrix()
    rig.visible = false
    r.shadowMap.autoUpdate = false
    try {
      for (let { b, camera, texture, material, side } of surfaces) {
        if (!b.mesh.visible || side === 1) continue
        camera.position.set(side ? -0.53 : -0.196, side ? 0.99 : 1.23, side * 0.741).applyMatrix4(rig.matrix)
        camera.lookAt(new T.Vector3(9, side ? -0.39 : 0.7, side * 3.09).applyMatrix4(rig.matrix))
        r.setRenderTarget(texture)
        r.render(scene, camera)
        b.mesh.material = material
      }
    } finally {
      r.setRenderTarget(previous)
      rig.visible = visible
      r.shadowMap.autoUpdate = auto
    }
  }
}
