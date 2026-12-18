const fs = require('node:fs')
const readline = require('node:readline')
const assert = require('node:assert/strict')
const validator = require('gltf-validator')
;(async () => {
  const glb = fs.readFileSync('Type3.glb')
  const { issues, info } = await validator.validateBytes(glb)
  const gltf = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString())
  console.log(
    'GLB validation',
    issues.numErrors,
    issues.numWarnings,
    info.totalTriangleCount,
    info.animationCount,
    issues.messages.filter((x) => x.severity < 2).slice(0, 3),
  )
  assert.equal(issues.numErrors + issues.numWarnings, 0)
  assert.equal(info.animationCount, 8)
  assert.deepEqual(gltf.animations.map(x => x.name), [
    'Front L', 'Front R', 'Rear L', 'Rear R', 'Bonnet', 'Tailgate', 'Fuel flap', 'Turn left'
  ])
  let names = gltf.nodes.filter((n) => n.mesh !== undefined).map((n) => n.name)
  assert.equal(new Set(names).size, names.length)
  const groups = gltf.nodes[gltf.scenes[gltf.scene].nodes[0]].children.map((i) => gltf.nodes[i].name)
  assert.equal(groups.length, 16)
  for (let clip of gltf.animations) {
    const moves = clip.channels.filter(ch=>ch.target.path==='translation')
    const shifts = moves.map(ch=>gltf.nodes[ch.target.node].name.replaceAll('_',' ')).sort()
    assert.deepEqual(shifts,clip.name==='Bonnet'?['Bonnet stay']:
      clip.name==='Tailgate'?['Hatch stay barrel L','Hatch stay barrel R']:[])
    const rotations = clip.channels.filter(ch=>ch.target.path==='rotation')
    assert.equal(rotations.length,clip.name==='Bonnet'?2:clip.name==='Tailgate'?5:clip.name==='Turn left'?3:1)
    assert.equal(rotations.length+moves.length,clip.channels.length)
  }
  const input = readline.createInterface({ input: fs.createReadStream('Type3.obj'), crlfDelay: Infinity })
  let V = 0,
    N = 0,
    UV = 0,
    Q = 0,
    T = 0,
    count = 0,
    max = 0
  const materials = new Set(
    fs
      .readFileSync('Type3.mtl', 'utf8')
      .split(/\r?\n/)
      .filter((l) => l.startsWith('newmtl '))
      .map((l) => l.slice(7)),
  )
  for await (let line of input) {
    if (line.startsWith('v ')) {
      assert(
        line
          .split(' ')
          .slice(1)
          .every((k) => Number.isFinite(Number(k))),
      )
      V++
    }
    if (line.startsWith('vn ')) N++
    if (line.startsWith('vt ')) {
      const uv=line.slice(3).split(' ').map(Number)
      assert(uv.length===2 && uv.every(Number.isFinite))
      UV++
    }
    if (line.startsWith('o ')) count++
    if (line.startsWith('usemtl ')) assert(materials.has(line.slice(7)))
    if (!line.startsWith('f ')) continue
    let indices = line
      .slice(2)
      .split(' ')
      .map((pair) => {
        const [v, u, n] = pair.split('/').map(Number)
        assert(v > 0 && v <= V && u > 0 && u <= UV && n > 0 && n <= N)
        return v
      })
    assert.equal(new Set(indices).size, indices.length)
    if (indices.length === 4) Q++
    else {
      assert.equal(indices.length, 3)
      T++
    }
  }
  assert.equal(count, names.length)
  assert(Q > 550000)
  const result = {
    glb: {
      errors: issues.numErrors,
      warnings: issues.numWarnings,
      triangles: info.totalTriangleCount,
      animations: gltf.animations.map((a) => a.name),
      collections: groups,
      meshes: names.length,
    },
    obj: {
      objects: count,
      materials: materials.size,
      positions: V,
      normals: N,
      textureCoordinates: UV,
      quads: Q,
      triangles: T,
      quadPercent: +((100 * Q) / (Q + T)).toFixed(2),
    },
  }
  console.log(result)
  fs.writeFileSync('checks/asset-results.json', JSON.stringify(result, null, 2) + '\n')
})()
