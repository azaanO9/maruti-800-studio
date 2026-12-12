// Audit the serialized OBJ faces, independently of the Three.js meshes.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const readline = require('node:readline')
;(async function checkTopology() {
  const stream = readline.createInterface({ input: fs.createReadStream('Type3.obj'), crlfDelay: Infinity })
  const counts = { objects: 0, faces: 0, edgePairs: 0, boundary: 0, nonManifold: 0, winding: 0, collapsed: 0 }
  const errors = []
  let current,
    edges = new Map(),
    vertices = 0,
    base = 0
  function finish() {
    if (!current) return
    let faults = 0
    for (const [id, value] of edges) {
      if (value === 3) {
        counts.edgePairs++
        continue
      }
      faults++
      if (value === 1 || value === 2) counts.boundary++
      else if (value === 4 || value === 8) counts.winding++
      else counts.nonManifold++
    }
    if (faults) errors.push([current, faults])
    edges.clear()
  }
  for await (const line of stream) {
    if (line.startsWith('o ')) {
      finish()
      counts.objects++
      current = line.slice(2)
      base = vertices
    } else if (line.startsWith('v ')) vertices++
    else if (line.startsWith('f ')) {
      const corners = line
        .slice(2)
        .split(' ')
        .map((pair) => parseInt(pair, 10) - base)
      assert(corners.length === 3 || corners.length === 4)
      counts.faces++
      for (let i = 0; i < corners.length; i++) {
        const a = corners[i],
          b = corners[(i + 1) % corners.length]
        assert(a > 0 && a + base <= vertices)
        if (a === b) counts.collapsed++
        const key = Math.min(a, b) * 0x100000 + Math.max(a, b)
        const previous = edges.get(key) || 0
        edges.set(
          key,
          previous === 0
            ? a < b
              ? 1
              : 2
            : previous <= 2
              ? previous === (a < b ? 1 : 2)
                ? previous * 4
                : 3
              : 16,
        )
      }
    }
  }
  finish()
  const results = { counts, errors }
  fs.writeFileSync('checks/topology.json', JSON.stringify(results, null, 2) + '\n')
  console.log(counts, errors.slice(0, 10))
  assert.equal(counts.objects, require('./asset-results.json').obj.objects)
  assert.equal(errors.length + counts.collapsed, 0)
})()
