const sharp = require('sharp'),
  fs = require('fs')
async function read(id) {
  let file = fs.readdirSync(process.env.TEMP).find((n) => n.startsWith('codex-clipboard-' + id))
  let {
    data,
    info: { width: w },
  } = await sharp(process.env.TEMP + '/' + file)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return (x, y) => data[y * w + x]
}
;(async () => {
  let side = await read('db1a3421'),
    ends = await read('32248d20')
  let yTop = (x) => {
    for (let y = 142; y < 552; y++)
      if (side(x, y) > 45 && side(x, y + 1) > 45 && side(x, y + 2) > 45) return y
    return 636
  }
  let vals = []
  for (let x = 110; x < 1240; x += 15)
    vals.push([Math.round(((672 - x) * 3335) / 1136), Math.round(((636 - yTop(x)) * 1405) / 487)])
  const { car } = await import('../model.mjs'),
    T = await import('three')
  car.updateMatrixWorld(true)
  let diff = [],
    top = []
  for (let [x, y] of vals.reverse()) {
    let high = -Infinity
    car.traverse((o) => {
      if (!o.isMesh || o.name.includes('Mirror')) return
      let v = o.geometry.attributes.position,
        p = new T.Vector3()
      for (let i = 0; i < v.count; i++) {
        p.fromBufferAttribute(v, i).applyMatrix4(o.matrixWorld)
        if (Math.abs(p.x * 1000 - x) <= 6) high = Math.max(high, p.y * 1000)
      }
    })
    if (Number.isFinite(high)) {
      diff.push(Math.round(high - y))
      top.push([x, y, Math.round(high), Math.round(high - y)])
    }
  }
  console.log(
    'Outline x, sheet h, model h, delta',
    JSON.stringify(top.filter((x, i) => i % 4 == 0 || Math.abs(x[3]) > 30)),
  )
  console.log(
    'Sample count and mean absolute delta',
    diff.length,
    diff.reduce((a, x) => a + Math.abs(x), 0) / diff.length,
  )
  fs.writeFileSync(
    'checks/outline.csv',
    'x_mm,reference_top_mm,model_top_mm,difference_mm\n' + top.map((a) => a.join(',')).join('\n'),
  )
  for (let c of [339, 993]) {
    let out = []
    for (let y = 138; y <= 525; y += 14) {
      let x = c + 172
      while (x < c + 252 && ends(x, y) > 46) x++
      out.push([Math.round(((598 - y) * 1405) / 470), Math.round(((x - c) * 720) / 248)])
    }
    console.log('Section', JSON.stringify(out))
  }
})()
