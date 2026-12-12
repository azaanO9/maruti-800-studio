import * as T from 'three'
import { renderPoint, spans, residuals } from './datums.mjs'
export function survey(rig, draw) {
  const root = new T.Group(),
    select = document.getElementById('datum'),
    info = document.getElementById('reading')
  rig.add(root)
  const residual = residuals(),
    segment = new T.Mesh(
      new T.CylinderGeometry(0.005, 0.005, 1, 16),
      new T.MeshBasicMaterial({ depthTest: false, depthWrite: false }),
    )
  root.add(segment)
  segment.renderOrder = 120
  const labels = [0, 1].map(() => {
    const marker = new T.Mesh(new T.SphereGeometry(0.019, 20, 14), segment.material)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const tag = new T.Sprite(
      new T.SpriteMaterial({ map, depthTest: false, depthWrite: false, transparent: true }),
    )
    tag.scale.setScalar(0.144)
    tag.position.y = 0.099
    tag.renderOrder = 121
    root.add(marker)
    marker.add(tag)
    marker.renderOrder = 120
    return [marker, canvas.getContext('2d'), map]
  })
  select.add(new Option('Service dimensions', ''))
  spans.forEach(([a, b, d], i) =>
    select.add(
      new Option(
        (i < 17 ? '9-19' : '9-20') +
          '   ' +
          a +
          ' – ' +
          b +
          '   ·   ' +
          d +
          ' mm' +
          (Math.abs(residual[i]) > 1 ? '   *' : ''),
        i,
      ),
    ),
  )
  select.onchange = () => {
    root.visible = select.value !== ''
    info.textContent = ''
    if (root.visible) {
      const i = +select.value,
        [a, b, d] = spans[i],
        r = residual[i]
      const [p, q] = [a, b].map((k) => new T.Vector3(...renderPoint(k)).multiplyScalar(0.001))
      segment.position.copy(p).lerp(q, 0.5)
      segment.scale.y = p.distanceTo(q)
      segment.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize())
      const col = Math.abs(r) > 0.5 ? '#ff833c' : '#aadb13'
      segment.material.color.set(col)
      labels.forEach(([marker, ctx, map], j) => {
        marker.position.copy(j ? q : p)
        ctx.clearRect(0, 0, 128, 128)
        ctx.fillStyle = '#101614'
        ctx.beginPath()
        ctx.arc(64, 64, 56, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = col
        ctx.lineWidth = 6
        ctx.stroke()
        ctx.fillStyle = 'white'
        ctx.textAlign = 'center'
        ctx.font = 'bold 76px Arial'
        ctx.fillText(j ? b : a, 64, 89)
        map.needsUpdate = true
      })
      info.textContent =
        'Fit ' +
        (d + r).toFixed(2) +
        ' mm  ·  Δ ' +
        (r > 0 ? '+' : '') +
        r.toFixed(2) +
        ' mm' +
        (Math.abs(r) > 0.5 ? '  ·  Check diagonal' : '  ·  Estimated registration')
    }
    draw()
  }
  root.visible = false
  return (active) => {
    select.parentElement.hidden = !active
    select.value = ''
    select.onchange()
  }
}
