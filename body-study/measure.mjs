import fs from 'node:fs'
import sharp from 'sharp'
const folder = process.argv[2] || process.env.TEMP
async function read(stem) {
  const file = fs.readdirSync(folder).find((f) => f.startsWith('codex-clipboard-' + stem))
  if (!file) throw new Error('Missing reference ' + stem + ' in ' + folder)
  const { data, info } = await sharp(folder + '/' + file)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return (x, y) => data[info.width * Math.round(y) + Math.round(x)]
}
const side = await read('db1a3421'),
  ends = await read('32248d20'),
  multi = await read('be02b41d')
const N = (n, f) => Array.from({ length: n }, (_, i) => f(i))
function median(vals) {
  const a = vals.filter(Number.isFinite).sort((a, b) => a - b)
  return a[Math.floor(a.length / 2)]
}
function ref(y, rear) {
  const cx = rear ? 993 : 339
  const py = 598 - (470 * y) / 1405
  const half = median(
    N(10, (j) => {
      let s = j < 5 ? 1 : -1,
        r = 253
      for (; r > 100; r--)
        if (ends(cx + s * r, py + (j % 5) - 2) > 47 && ends(cx + s * (r - 1), py + (j % 5) - 2) > 47) break
      return (720 * r) / 248
    }),
  )
  const pz = (rear ? 720 : 368) - (280 * y) / 1405
  const scale = (rear ? 155 : 162) / 720
  function code(z) {
    return median(
      N(18, (n) => {
        let v = multi(224 + (n < 9 ? 1 : -1) * scale * z + Math.floor((n % 9) / 3) - 1, pz + (n % 3) - 1)
        return v > 24 ? v : null
      }),
    )
  }
  return [y, Math.round(half), ...[0, 250, 400, 500, 560, 600, 640, 670].map(code)]
}
let output =
  'end,height_mm,half_width_mm,z_code_0,z_code_250,z_code_400,z_code_500,z_code_560,z_code_600,z_code_640,z_code_670\n'
for (let rear of [false, true]) {
  for (let y of [
    250, 285, 320, 365, 415, 460, 490, 510, 530, 555, 590, 620, 655, 680, 700, 715, 730, 750, 770, 795, 820,
    850, 875, 900, 930, 960, 1010, 1050, 1110, 1150, 1200, 1250, 1290, 1340, 1360, 1380,
  ]) {
    let row = [rear ? 'rear' : 'front', ...ref(y, rear)].join(',')
    output += row + '\n'
    console.log(row)
  }
}
fs.writeFileSync('body-study/end-sections.csv', output)
let features = []
for (let h of [805, 755, 700, 660, 620, 550, 520, 470, 410, 335, 300]) {
  const row = 636 - (h * 487) / 1405
  let edges = []
  for (let j = 175; j < 1180; j++) {
    let samples = N(7, (k) => side(j, row + k - 3))
    let v = median(samples)
    if (
      v < 75 &&
      median(N(7, (k) => side(j - 7, row + k - 3))) > 116 &&
      median(N(7, (k) => side(j + 7, row + k - 3))) > 116
    ) {
      if (!edges.length || Math.abs(edges.at(-1) - ((672 - j) * 3335) / 1136) > 15)
        edges.push(Math.round(((672 - j) * 3335) / 1136))
    }
  }
  console.log(h, edges)
  features.push([h, ...edges])
}
fs.writeFileSync('body-study/side-features.csv', features.map((r) => r.join(',')).join('\n'))
