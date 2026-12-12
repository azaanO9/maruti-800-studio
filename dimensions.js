import * as T from 'three'
// Dimension witnesses use the nominal, closed vehicle's design datums, in m.
// They are projected through the actual camera on every zoom or pan.
const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
svg.setAttribute('id', 'dimensions')
document.body.prepend(svg)
let samples = []
const info = document.createElement('div')
info.id = 'probe'
info.hidden = true
document.body.append(info)
export function probePoint(hit) {
  if (!hit || samples.length === 2) samples = []
  if (hit) samples.push(hit.point.clone())
}
export const plan = new T.OrthographicCamera(-2, 2, 1, -1, 0.01, 30)
export const elevations = ['Side', 'Front', 'Rear', 'Top']
export function setupPlan(view, ui, small) {
  const end = view === 'Front' || view === 'Rear'
  const W = innerWidth,
    H = innerHeight
  const span = Math.min((W - ui) / (end ? 2.48 : 4.25), H / (small ? 3.79 : 3.05))
  plan.left = -W / 2 / span
  plan.right = -plan.left
  plan.top = H / 2 / span
  plan.bottom = -plan.top
  plan.setViewOffset(W, H, ui * 0.5, small ? H * 0.132 : 0, W, H)
  plan.updateProjectionMatrix()
}
export function dimensions(cam, view) {
  info.hidden = cam !== plan || !samples.length
  if (cam !== plan) {
    svg.style.display = 'none'
    return
  }
  svg.style.display = 'block'
  cam.updateMatrixWorld(true)
  const W = innerWidth,
    H = innerHeight
  const top = view === 'Top',
    end = view === 'Front' || view === 'Rear'
  const pt = (x, y) => {
    let p = (
      top
        ? new T.Vector3(x, 0.7, -y)
        : end
          ? new T.Vector3(0, y, view === 'Rear' ? -x : x)
          : new T.Vector3(x, y, 0)
    ).project(cam)
    return [((p.x + 1) * W) / 2, ((1 - p.y) * H) / 2]
  }
  let lines = '',
    labels = ''
  const path = (a, b) => {
    lines += 'M' + a.join(' ') + ' L' + b.join(' ') + ' '
  }
  const style = document.body.dataset.light
  function mark(a, b, lo, hi, d, text, vertical = false) {
    const map = (x, y) => (vertical ? pt(y, x) : pt(x, y))
    let p = map(a, d),
      q = map(b, d),
      x = (p[0] + q[0]) / 2,
      y = (p[1] + q[1]) / 2
    path(map(a, lo), p)
    path(map(b, hi), q)
    path(p, q)
    for (let m of [p, q]) path([m[0] - 4, m[1] + 4], [m[0] + 4, m[1] - 4])
    const wide = text.length * 7.15 + 18
    labels +=
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ') rotate(' +
      (vertical ? -90 : 0) +
      ')"><rect rx="4" x="' +
      -wide / 2 +
      '" y="-11" width="' +
      wide +
      '" height="22" fill="#14212b"/><text y="4" fill="#f2f8fc" text-anchor="middle" font-size="12" font-weight="600">' +
      text +
      '</text></g>'
  }
  if (top) {
    mark(-1.6675, 1.6675, 0, 0, -1.062, '3335 mm')
    mark(-0.72, 0.72, 1.04, 1.04, 1.86, '1440 mm', true)
  } else {
    let x = end ? 0.72 : 1.6675
    mark(-x, x, 0.36, 0.36, -0.325, end ? '1440 mm' : '3335 mm')
    mark(0, 1.405, x * 0.77, end ? 0 : 0.38, x + 0.21, '1405 mm', true)
    if (end) {
      let front = view === 'Front',
        a = front ? 0.6075 : 0.60
      mark(-a, a, 0.24, 0.24, -0.145, front ? '1215 mm' : '1200 mm')
    } else mark(-1.09, 1.085, 0.26, 0.26, -0.145, '2175 mm')
  }
  if (samples.length) {
    const fmt = (m) => (m * 1000).toFixed(1)
    let prev = null
    let text = '<div class=cap>Surface probe · mm</div>'
    for (let [i, p] of samples.entries()) {
      const q = p.clone().project(cam)
      const px = [((q.x + 1) * W) / 2, ((1 - q.y) * H) / 2]
      const depth = top
        ? 1.405 - p.y
        : view === 'Side'
          ? 0.72 - p.z
          : view === 'Rear'
            ? 1.6675 - p.x
            : p.x + 1.6675
      const name = i ? 'B' : 'A'
      text +=
        '<div><b>' +
        name +
        '</b> &nbsp;X ' +
        fmt(p.x) +
        ' &nbsp;Y ' +
        fmt(-p.z) +
        ' &nbsp;Z ' +
        fmt(p.y) +
        '</div>'
      text +=
        '<div>Setback from ' +
        { Side: 'left', Front: 'front', Rear: 'rear', Top: 'roof' }[view] +
        ' plane &nbsp;<output>' +
        fmt(depth) +
        '</output></div>'
      if (prev)
        labels +=
          '<path d="M' +
          prev.join(' ') +
          ' L' +
          px.join(' ') +
          '" fill="none" stroke="#233b46" stroke-width="3"/><path d="M' +
          prev.join(' ') +
          ' L' +
          px.join(' ') +
          '" fill="none" stroke="#ccf268" stroke-width="1.5"/>'
      labels +=
        '<circle cx="' +
        px[0] +
        '" cy="' +
        px[1] +
        '" r="5" fill="#ccf268" stroke="#182835" stroke-width="2"/><text x="' +
        (px[0] + 7) +
        '" y="' +
        (px[1] - 7) +
        '" fill="#ccf268" font-weight="700" stroke="#182835" stroke-width="3" paint-order="stroke">' +
        name +
        '</text>'
      prev = px
    }
    if (samples.length === 2)
      text +=
        '<div>Straight-line distance &nbsp;<output>' +
        fmt(samples[0].distanceTo(samples[1])) +
        ' mm</output></div>'
    info.innerHTML = text
  }
  svg.innerHTML =
    '<path fill="none" stroke="' +
    (['Beams', 'Night'].includes(style) ? '#dde6ef' : '#2a4458') +
    '" stroke-opacity=".76" d="' +
    lines +
    '"/>' +
    labels
}
